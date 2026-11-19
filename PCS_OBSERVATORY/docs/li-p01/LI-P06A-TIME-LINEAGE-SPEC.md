# LI-P06A 交付 · 時間來源與資料血緣規格

> 2026-11-19(台北)。**設計 + 唯讀證據 + 隔離測試。**
> 未套用遷移、未部署、未改擷取程式、未寫入 production D1。
> 後端檔案:`src/pcs/collection-lineage.js`、`migrations/0014_event_time_lineage.sql`(**未套用**)、
> `rollback/0014_rollback.sql`、`test/collection-lineage.test.js`。

GPT 2026-11-19 的要求:
> 「四個時間／批次概念不能互相替代。尤其 `source_published_at` 不能用 `first_seen_at` 補造。來源未提供時,應明確記錄缺失。」

---

## 一、已確認事實

全部由 production D1 唯讀查詢與原始碼確認,2026-11-19。

### 1.1 四個概念,現在只存在兩個

| 概念 | 現況 | 證據 |
|---|---|---|
| `source_published_at` | **已存在,名字不對** —— `pcs_events.published_at` | `jobs.js:198` `published_at: p.sent` |
| `persisted_at` | **已存在,名字不對** —— `pcs_events.created_at` | D1 預設 `strftime(...,'now')`,在 INSERT 當下 |
| `first_seen_at` | **不存在** | 擷取程式從未讀取回應完成的時刻 |
| `collection_batch_id` | **不存在** | 整個 schema 沒有任何批次識別 |

兩個已存在的欄位**內容是對的,只是名字誤導**。改名會動到凍結的讀取端,所以規格的做法是:
把對應關係寫進 `collection-lineage.js` 的 `EXISTING_COLUMN_MAPPING`,遷移只補真正缺的兩個。
有一條測試擋住「再加一個 `source_published_at` 欄位」—— 一個概念兩個欄位就是它們日後走散的方式。

### 1.2 現在正在發生的替代

`D_I,pub` 的定義是 `created_at − published_at`(`information-residual.js`),
也就是 **`persisted_at` − `source_published_at`**。它把 PCS 自己的寫入佇列算進了來源的延遲。

量到的佇列大小(2026-10-20 起,125 個 ≥50 列的 NOAA 批次):

```
同一批次內 created_at 的跨度:  最小 10 秒   最大 108 秒   平均 51 秒
```

對中位 ~5,900 秒的延遲而言約 0.2–1.8%。**但它不是雜訊**:
它由一則警報在批次裡的順位決定(`insertOfficialEvent` 每則循序發三個 D1 語句),
與警報本身無關。排在第 100 位的警報,延遲被系統性地加上約一分鐘。

### 1.3 兩個時鐘,兩種格式,從不相等

```
pcs_events.created_at        2026-11-19T12:01:20Z        ← SQLite strftime,秒
pcs_data_snapshots.retrieved_at  2026-11-19T12:01:20.152Z ← JS toISOString,毫秒
```

3,353 組比對中**字串相等者 0 筆**,實際差距 0–1 秒。兩者都是持久化時間,
名字裡的 "retrieved" 並不是取得時間 —— 它在 HTTP 回應之後、事件 INSERT 之後才被寫。
**目前 PCS 沒有任何一欄記錄「PCS 拿到這批位元組的時刻」。**

### 1.4 來源發布時間帶的是來源時區,不是 UTC

```
published_at = '2026-11-19T01:40:00-08:00'
```

`Date.parse` 讀得對,但任何 `substr(published_at,1,10)` 的日界切法都會錯。
現行 `readDay` 是用 `created_at` 切日界 —— 也就是**連「哪一天」都是用 `persisted_at` 在代打 `source_published_at`**。

### 1.5 約 1,315 列來自排程解釋不了的批次

NOAA 列出現在這些 UTC 時刻,而 `wrangler.toml` 的 cron 不產生它們:

```
01:16  03:16  04:46  10:01  13:16  13:46  17:31  17:46  21:01  21:16  21:31  21:46  22:01  22:16
```

(只計每個時刻 >50 列者,合計約 1,315 列;更小的批次沒計入。)
這些列身上**沒有任何欄位說明它們從何而來**。它們可能是手動 admin refresh,
但資料本身無法證實。這正是 `collection_batch_id` 要關上的缺口。

### 1.6 批次邊界無法從時鐘還原

一次執行會橫跨分鐘標籤(`00:00` / `00:01` / `00:02` 是同一次),
而 `00` 時段同時有 `0 */6` 與 `15 0` 兩條 cron,產生兩批但混在同一小時。
再加上 `INSERT OR IGNORE`,每批實際寫入列數 ≠ 取得列數
(`00:01` 批常只有 20–60 列,因為 `23:45` 已看過)。
**用時鐘分群還原批次是做不到的。**

---

## 二、規格

### 2.1 四個欄位

| 欄位 | 回答什麼問題 | 由誰寫 | NOAA 來源 | 可為 NULL |
|---|---|---|---|---|
| `source_published_at` | 來源說它什麼時候發布這個版本 | adapter,逐字複製 | CAP `<sent>` | **是** |
| `first_seen_at` | PCS 什麼時候持有這個版本的位元組 | 批次,回應解析完讀一次時鐘 | 該批的 `response_at`,批內每列相同 | 否 |
| `persisted_at` | 這一列什麼時候進 D1 | 資料庫,INSERT 當下 | `pcs_events.created_at` | 否 |
| `collection_batch_id` | 哪一次擷取產生這一列 | 批次 | 每次 HTTP 請求一個 id | 否 |

**`first_seen_at` 是批次層級的,不是每列的。** PCS 是一次看到那 100 則的,
給每列一個不同的 `first_seen_at` 會是捏造精度。

**只有 `source_published_at` 可以是 NULL**,而且 NULL 的意思是「來源沒給」。
其餘三個是 PCS 對自己這次執行的事實,PCS 不可能不知道。

### 2.2 禁止的替代(寫成可執行的守衛)

`assertLineage(candidate, batch)` 比對的是**值**,不是意圖:

- `source_published_at === batch.first_seen_at` → 拒絕,訊息直接說「用 PCS 自己的時鐘補了缺的發布時間」。
- 沒有 `collection_batch_id` → 拒絕。
- 批次沒有 `first_seen_at` → 拒絕。
- `source_published_at` 是 NULL → **通過**。缺失就記缺失,這是誠實的紀錄。

### 2.3 延遲的分解

```
decomposeDelay({source_published_at, first_seen_at, persisted_at})
  → source_to_pcs   = first_seen_at − source_published_at
    pcs_write_queue = persisted_at  − first_seen_at
```

沒有 `first_seen_at` 時回 `UNAVAILABLE`,**不會用 `persisted_at` 近似**。
回傳值帶一句固定註記:`source_to_pcs` 裡仍含 PCS 的取樣節奏,它不是來源的傳輸延遲。

### 2.4 批次登記表 `pcs_collection_batches`

`collection_batch_id` 單獨存在沒有用,要能查回那次擷取是什麼:

```
id, source_id, endpoint,
trigger (cron | manual_admin | backfill), cron_expression,
requested_at, first_seen_at, http_status,
records_received, records_after_cap, records_written,
sampling_policy_version, ingest_schema_version, lineage_contract,
failure_reason, created_at
```

`records_received` 與 `records_after_cap` 分開,截斷量因此成為每批記錄在案的事實,
而不是事後從外部重新量測的推估。`trigger` 讓第 1.5 節那些列從此有出處。

### 2.5 遷移(`0014`,**未套用**)

**純增量**:新增一張表、四個欄位、三個索引。不 DROP、不 UPDATE 任何既有列。
兩條測試守住這件事。

**既有 54,159 列 NOAA 事件在兩個新欄位上維持 NULL。**
這是真話:那個資訊當初沒有被記錄,也無法重建(NOAA 的 alert 封存只回溯六天,
對上四個月的歷史)。**這些列永遠不能併進做延遲分解的序列。**

---

## 三、尚未確認事項

- `first_seen_at` 要在擷取程式的哪一行讀取 —— 規格說「回應解析完、任何寫入之前」,但程式尚未改。
- 批次登記表的寫入成本:每批多一次 INSERT,對 1,000 子請求上限的影響未量。
- `retrieved_at` 的毫秒格式要不要統一成秒 —— 會動到既有列,本輪不碰。
- GDACS / USGS 的 `published_at` 語意不同(見下),是否要分欄仍未決。

## 四、科學及工程限制

- **`published_at` 在不同來源不是同一個量。** NOAA 是 CAP `sent`(此版本的發布);
  GDACS 與 USGS 都是 `updated`(紀錄的最後修改)。跨來源的 `D_I,pub` 目前在比較兩種不同的東西。
  規格把這件事寫進 `SOURCE_PUBLISHED_AT_SEMANTICS` 並以測試固定,**本輪只記錄,不修正**。
- **分解之後 `source_to_pcs` 仍不是來源的傳輸延遲。** 它主要由 6 小時 cron 與 100 筆截斷決定。
  換句話說,`first_seen_at` 把寫入佇列從延遲裡拿掉,**但拿不掉取樣節奏**。
- **既有 125 天歷史無法回溯分解。** 新舊序列在這一點上不可比。
- 本規格不碰 `L_I`、不碰 `F_theta`、不碰 `ACTIVE_SAMPLING_POLICY`。

## 五、測試結果

```
test/collection-lineage.test.js    13 通過 / 0 失敗
全套 npm test                      466 通過 / 0 失敗 / 2 跳過
```

其中四條是 GPT 那句話的直接守衛:禁止用 PCS 時鐘補發布時間、缺失必須通過、
無批次即拒絕、無 `first_seen_at` 時回 UNAVAILABLE 而非近似。

## 六、是否需要人工授權

**需要,三處:**

1. 套用 `0014`(production schema 變更)。
2. 修改 `jobs.js` 的擷取路徑以寫入批次與 `first_seen_at`(會動到擷取程式)。
3. 部署。

在那之前,GPT 排在更前面的前置條件尚未完成:
**246 筆 bounded window 的 Cron CPU 實測、D1 `batch()` 子請求計數。**

> 本輪為設計完成,**不是 production implementation completed**。
