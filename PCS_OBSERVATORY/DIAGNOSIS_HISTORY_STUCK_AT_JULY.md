# 歷史為什麼停在七月 · 診斷

> 2026-11-05 · **唯讀。** 沒有改任何程式、沒有部署、沒有碰正式資料庫。
> 證據:正式端點 `/api/history/status` 與 Backend 原始碼
> (`~/Desktop/-PCS-Backend-knowledge-v2` @ `a337a57`)。

## 結論

**排程每天都有跑,而且成功了一部分。卡住的是歷史重建那一支,
原因是一個佇列死鎖 —— 同一個工作被無限次重試,而重試次數永遠是 0。**

```
earliest_reconstructed_day   2026-07-17
latest_reconstructed_day     2026-07-22
available_day_count          6
```

---

## 一、先排除:排程沒有停

`/api/history/status` 的 `provider_coverage` 顯示排程確實天天在跑:

```
pcs_daily_brief_items   last_completed  2026-11-05T00:16:42Z   ← 今天
pcs_events              last_completed  2026-11-05T00:17:37Z   ← 今天
```

**Worker 的每日 00:15 cron 正常執行,而且其中一部分成功。**

但同一份報告裡:

```
pcs_data_snapshots      last_completed  2026-09-10
pcs_evidence_ledger     last_completed  2026-09-10
pcs_provider_status     last_completed  2026-09-10
USGS 地震目錄            last_completed  2026-07-22   ← 最後一次成功
```

**所以不是「排程壞了」,是同一次排程裡有些成功、有些從某個日期起就再也沒成功。**

---

## 二、佇列裡的 20 個工作,全部長一樣

```
jobCount   20
全部 status        ERROR
全部 retry_count   0
全部 start_date    2026-07-22        ← 最後一個成功的日子
end_date           2026-08-16, 08-17, 08-18, 08-19, 08-20, 08-21 …
                   (每天的 cron 各建一個,end 就是那天)
全部 failure       "Reclaimed: stuck in RUNNING past worker execution window"
全部 updated_at    2026-09-03T00:17:15.169Z   ← 全部同一瞬間
```

`updated_at` 全部相同,是因為 2026-09-03 那次部署新增了「回收卡住的工作」
那段邏輯,一口氣把累積的 RUNNING 全部翻成 ERROR。

---

## 三、死鎖的機制

### 挑工作:永遠挑最舊的那一個

`reconstruction.js:534-538`

```sql
SELECT id FROM history_reconstruction_jobs
WHERE status IN ('QUEUED','PAUSED_LIMIT','ERROR') AND retry_count < ?
ORDER BY requested_at ASC LIMIT 1
```

最舊的那一個是 **2026-08-16 建的**,範圍 `2026-07-22 → 2026-08-16`,
**25 天**。

### 回收:把它翻回 ERROR,但不動 `retry_count`

`reconstruction.js:525-528`

```sql
UPDATE history_reconstruction_jobs
SET status='ERROR',
    failure_reason='Reclaimed: stuck in RUNNING past worker execution window',
    updated_at=?
WHERE status='RUNNING' AND updated_at < ?     -- 超過 2 小時
```

**這一段沒有 `retry_count`。**

### 而遞增 `retry_count` 的那一行,排程路徑走不到

`reconstruction.js:504`

```js
await env.PCS_DB.prepare(
  "UPDATE … SET status='QUEUED', retry_count=retry_count+1, … WHERE id=?")
```

那一行在**手動 resume** 的進入點裡(前面還有
`if (retry_count >= HISTORY_MAX_RETRIES && status==='ERROR') return 409`)。

但排程路徑是 `reconstruction.js:540`:

```js
const execution = await processReconstructionJob(env, incomplete.id);
```

**直接呼叫,繞過了那個遞增。**

### 所以每天發生的事

```
00:15  挑到最舊的工作(25 天範圍)
       開始跑 → 超出 Worker 執行時間 → 被殺
隔天    回收邏輯看到它 RUNNING 超過 2 小時 → 翻成 ERROR,retry_count 仍是 0
00:15  retry_count 0 < 上限 → 又挑到同一個 → 又被殺
```

**這個迴圈已經跑了約兩個月。** 證據就是 20 個工作的 `retry_count` 全部還是 **0**
—— 如果遞增有作用,它們早就撞到上限被跳過了。

而且因為永遠挑**最舊的**,**後面 19 個工作永遠輪不到。**

---

## 四、兩個互相加強的原因

| | |
|---|---|
| **A · 範圍太大** | 最舊那個工作要重建 25 天,單次 cron 跑不完。現在已經累積到 `2026-07-22 → 今天` 超過 100 天 |
| **B · 重試次數不遞增** | 所以 A 永遠不會因為「重試用完」而被跳過 |

**只修 A 不修 B:** 工作會完成,但如果再遇到任何一次超時,又會進入同樣的迴圈。

**只修 B 不修 A:** 最舊的工作會在撞到上限後被跳過,換下一個 —— 但下一個範圍更大,一樣跑不完,於是 20 個依序全部耗盡重試,歷史仍然推不動。

**兩個要一起修。**

---

## 五、修正的形狀(規格,未實作)

1. **回收時遞增 `retry_count`** ——
   在 525-528 那段 UPDATE 加上 `retry_count=retry_count+1`。
   一行。
2. **把重建切成可完成的片段** ——
   讓單次 cron 只處理 N 天(例如 3–7 天),用既有的
   `PAUSED_LIMIT` + `cursor_date` 機制接續。
   那個機制**已經存在**(`reconstruction.js:454`),只是目前的工作範圍
   一開始就太大,還沒走到檢查點就被殺了。
3. **先清掉那 20 個殭屍工作** —— 它們的 `end_date` 都是八月的日期,
   現在重建到八月中沒有意義。保留最新的一個、把範圍改成
   「從 2026-07-22 開始,一次 N 天」。

**第 1 項是程式,第 3 項要動正式資料庫** —— 後者要你授權,
而且要先備份(跟 0008 同一個等級的動作)。

---

## 六、順帶澄清:`history_frames` 是另一張表

`/api/history/status` 的六天來自 **`history_days`**,
不是我 10-28 讀過 DDL 的 `history_frames`。

**`history_frames` 在整個 Backend 原始碼裡出現 0 次** ——
沒有任何程式讀它或寫它。這與當時查到的「它的 migration 是幽靈檔案」
一致:那張表存在於正式庫、有 DDL、但現在的程式不碰它。

**兩件事不要混在一起:**

* `history_frames` —— 孤兒表,無程式引用
* `history_days` —— 現役,被重建工作寫入,**卡在七月**

---

## 七、這跟 C3 的關係

C3 的結論是「PCS 沒有保留時間序列」。現在多一層:

**PCS 有一套重建歷史的機制,設計完整(工作佇列、游標、重試、
回收卡住的工作),但它從 2026-07-22 之後就沒有再前進過。**

所以不是「沒有做歷史」,是「做了,然後卡住了兩個月而沒有人看到」。

**而且沒有任何東西會因此出聲** —— 這跟 Registry 需要的
`data_freshness` 欄位是同一個缺口:`/api/history/status` 誠實地回報了
`latest_reconstructed_day: 2026-07-22`,但沒有人在看。
