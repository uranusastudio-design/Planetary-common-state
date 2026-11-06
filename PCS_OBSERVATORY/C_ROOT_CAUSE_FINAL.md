# C · 歷史停在七月 · 最終根因

> 2026-11-05 · 全部由正式 D1 的唯讀 `SELECT` 取得。
> **沒有改任何東西、沒有觸發重建、沒有刪除任何工作、沒有部署。**

## 人話版

PCS 有一個補歷史的排程。**七月二十二號那天它在處理那一天時被中斷,
沒有收尾,那一天的狀態就永遠停在「處理中」。**

之後每天半夜它醒來,看到有一件沒做完的工作,就去做那一件 ——
**永遠是同一件,永遠是七月二十二號。** 做到第三個資料源就被 Cloudflare
的執行時間限制砍掉,狀態留在「處理中」,隔天再來一次。

**重複了 56 天。** 而後面排隊的 30 件工作,永遠輪不到。

---

## 證據鏈(五條唯讀查詢)

### 1 · 工作表的全貌

```
COMPLETED    2   原始批次(2026-07-22T12:03 完成)
ERROR       30   最後更新 2026-09-03T00:17:15(一次性回收)
RUNNING      1   最後更新 2026-11-05T00:16:39  ← 今天
```

那個 `RUNNING` 的工作:

```
start_date      2026-07-01
end_date        2026-07-22        ← 就算成功,歷史也不會前進到七月以後
cursor_date     2026-07-22
processed_days  21
retry_count     0
requested_at    2026-07-22T12:02:14.551Z    ← 全表最早
```

### 2 · 它每天都被選中,因為它最舊

```sql
-- 回收(reconstruction.js:525)
UPDATE … SET status='ERROR' WHERE status='RUNNING' AND updated_at < now-2h
-- 挑選(reconstruction.js:534)
SELECT … WHERE status IN ('QUEUED','PAUSED_LIMIT','ERROR') AND retry_count < 2
     ORDER BY requested_at ASC LIMIT 1
```

它昨天 00:16 被更新,今天已超過 2 小時 → 回收成 ERROR →
`requested_at` 全表最早 → **必定被選中**。

而排程呼叫的是 `processReconstructionJob`,**不是** `resumeReconstructionJob`
—— 後者才有 `retry_count+1`。所以 `retry_count` 永遠是 0,
`< 2` 永遠成立。

### 3 · 它每天都在處理同一天

```
2026-11-05 00:17  →  date_utc 2026-07-22
2026-11-04 00:19  →  date_utc 2026-07-22
…連續八天都一樣…
```

### 4 · 它死在第三個資料源 —— 而且是被砍,不是出錯

2026-07-22 那一天的全部 provider 紀錄:

| dataset | 筆數 | 最後 |
|---|---|---|
| Earthquake Catalog FDSN | 1 | 2026-07-22 |
| `pcs_daily_brief_items` | **81** | 2026-11-05 00:16:42 |
| `pcs_events` | **76** | 2026-11-05 00:17:37 |

**`pcs_data_snapshots`、`pcs_evidence_ledger`、`pcs_provider_status`
在這一天一筆都沒有 —— 連失敗紀錄都沒有。**

程式裡每個 provider 不論成功(471)、不可用(466)、或拋例外(473)
**都會寫一筆**。沒有任何紀錄,只有一個解釋:

> **Worker 在走到第三個 provider 的記錄之前就被終止。**
> 是執行時間用完,不是程式出錯。

`81` 與 `76` 的差距(5 次)也表示有時連第二個都沒跑完。

### 5 · 為什麼是這一天

| date_utc | snapshots | 五個 provider 跑完了嗎 |
|---|---|---|
| 2026-07-17 | 37 | 是 |
| 2026-07-18 | 61 | 是 |
| 2026-07-19 | 72 | 是(2026-09-03) |
| 2026-07-20 | 67 | 是(2026-09-04) |
| 2026-07-21 | 75 | 是(2026-09-05) |
| **2026-07-22** | **192** | **否** |

**其他五天平均 62.4,這一天是 3.1 倍** —— 因為它是原始大批重建執行的
那一天,寫了兩輪(07-22 寫 98 筆、07-23 寫 94 筆)。

**它是整批裡最大的一天,而它正好是最後一天。**

而且 9/3 到 9/10 期間,排程**一天推進一天**(07-19 → 07-20 → 07-21)
全部五個 provider 都跑得完。**走到 07-22 才卡住。**

---

## 我在這件事上錯了四次,全部列出來

| 版本 | 我說的 | 被什麼推翻 |
|---|---|---|
| 一 | 25 天範圍跑不完,每天挑到那 20 筆裡最舊的 | 那些工作 `provider_request_count` 全是 0 |
| 二 | 排程根本沒在處理佇列 | 它有 —— 處理的是我看不到的那一筆 |
| 三 | 一個七月的 RUNNING 工作擋住全部 | **方向對了**,但我說「每天死在不特定的地方」 |
| 四 | 那一天每天多兩筆,失敗在養胖自己 | `history_snapshots` 只有 07-22 與 07-23 兩天寫入,**之後一筆都沒加** |

**前三次錯的共同根源:我把 `/api/history/status` 回的 20 筆當成全部。**
那是 `ORDER BY requested_at DESC LIMIT 20` —— 最舊的被砍掉,
而最舊的就是兇手。實際上有 **33 筆**工作。

**第四次錯的根源不同:我從一個比例(3.1 倍)反推出一個機制,
而沒有先去查那個比例是怎麼來的。**

---

## 修復(規格,未實作,未授權)

三個缺陷,**任一個修好都會斷掉迴圈**,但要全修才不會復發:

### A · 那一天太大,單次執行吃不下

**改動最小、最直接。** 目前的 `PAUSED_LIMIT` + `cursor_date` 機制
只在**天與天之間**存檔(`reconstruction.js:453`),
**一天之內的 provider 迴圈沒有存檔點。**

需要:provider 層級的 cursor,讓「做到第 2 個 provider」可以被記住。

### B · 排程路徑不遞增 `retry_count`

```js
// 排程(reconstruction.js:540)
const execution = await processReconstructionJob(env, incomplete.id);
// 應走 resumeReconstructionJob,或在回收那段 UPDATE 加 retry_count+1
```

修了之後,卡住的工作重試兩次就會被跳過,**後面 30 筆才有機會**。

### C · `end_date = 2026-07-22` 的工作是歷史殘留

就算它跑完,歷史也只到七月。**要讓它完成並退場**,不是讓它永遠重試。

**建議順序:B → A → C。** 先讓它能被跳過(止血),
再讓它能跑完(治本),最後退役那一筆。

**C 的「退場」不是刪除。** 依 GPT:那些工作是故障證據,
應封存或標記為已取代,不得直接刪。

---

## 回答 GPT 的兩個提醒

**「可能有其他程序重新啟動它們」** —— 沒有。只有那一條排程,
而它選到的一直是同一筆。

**「不得直接清掉那 20 筆」** —— 更有道理了,而且實際是 **30 筆**。
它們**不是**故障的原因,是**受害者** —— 從來沒有被執行過一次。

---

## 第 2 步(可恢復性)現在可以問對問題了

原本的問法是「漏掉的那些天補不補得回來」。現在知道:

**PCS 從來沒有嘗試過 2026-07-23 以後的任何一天。**

所以要問的是:**provider 那邊 2026-07-23 以後的檔案現在還在不在。**
而 `/api/history/status` 的 `known_limitations` 已經列出 12 項
`SOURCE_UNAVAILABLE` / `NOT_ARCHIVED` —— 那份清單就是答案的一半,
剩下一半要逐一去問 provider。

**那一步要唯讀地對 provider 查詢,不碰正式佇列。**

---

## 九、進度(2026-11-06 更新)

| | 狀態 |
|---|---|
| **索引(0009)** | **已套用正式庫 2026-11-06 03:55:52** |
| **程式修正** | 已寫、**已驗證**,在 `fix/rollback-out-of-migrations`(`59ee6d8`) |
| **部署** | **還沒** —— 修正尚未生效 |

### 索引已在正式庫

```
idx_pcs_data_snapshots_retrieved_at  ON pcs_data_snapshots (retrieved_at)
d1_migrations  0009_history_reconstruction_time_index.sql  2026-11-06 03:55:52
```

### 程式修正的測試結果(撤回先前「未驗證」的標註)

先前 commit 訊息寫「這個工作目錄沒有 node_modules,所以本次改動沒有被
測試覆蓋到」。**已補做:`npm install` 之後跑全套。**

```
tests 269 · pass 266 · fail 1 · skipped 2
```

唯一的失敗是 `daily brief produces ten deduplicated publication items` ——
**與交接文件記錄的基準(Backend fail 1,日報項目數)完全相同。**

**三項改動帶來零個新紅燈。**

### 還差一步:部署

索引單獨沒有作用 —— `WHERE col >= ? AND col <= ?` 那六處要上線,
查詢才走得到它。在那之前,排程每天仍然是全表掃描。

部署之後,下一次 `15 0 * * *` 的排程(UTC 00:15)就會用新的查詢跑。

### 一個操作上的觀察

這個 session 兩次吃到 wrangler 的瞬間 `code: 7403
(account not authorized)`,兩次重試都立刻成功。

**判準:7403 連續兩次才算授權問題;一次只是雜訊。**
看到它不需要重新登入。

---

## 十、已部署(2026-11-06 05:20 UTC)

| | 狀態 |
|---|---|
| **索引(0009)** | 已套用 2026-11-06 03:55:52 |
| **程式修正** | **已部署正式 Worker** `6feca733-23f5-4b03-86ab-d8b06193f99a` |
| **驗證** | **要等下一次排程** `2026-11-07 00:15 UTC` |

```
Uploaded pcs-backend (8.78 sec)
Deployed pcs-backend triggers (11.06 sec)
  schedule: 15 0 * * *        ← 歷史重建
Current Version ID: 6feca733-23f5-4b03-86ab-d8b06193f99a
```

### 部署的內容(對原始碼的最終確認)

```
date(欄位) = date(?) 的殘留     0 處
dayBounds() 的綁定參數          12 個(6 處述詞 × 起訖)
排程呼叫                        resumeReconstructionJob(env, incomplete.id)   第 544 行
```

### 部署前的基準(今天 00:17 那一輪仍是舊程式)

```
ERROR       30   retry_count 0–0   last_update 2026-09-03T00:17:15.169Z
COMPLETED    2   retry_count 0–0   last_update 2026-07-22T12:03:20.182Z
RUNNING      1   retry_count 0–0   last_update 2026-11-06T00:17:01.629Z   ← 今天
```

`/api/history/status` 仍然是 `latest_reconstructed_day: 2026-07-22`。
**這是正確的** —— 部署在 05:20,今天的排程 00:17 已經跑完了。

### 明天要驗的三件事(依重要性)

| | 查什麼 | 代表什麼 |
|---|---|---|
| **1** | 那 30 筆的 `retry_count` 有沒有從 0 變動 | **佇列不再死鎖** —— 最關鍵 |
| **2** | `latest_reconstructed_day` 有沒有離開 `2026-07-22` | 那一天終於做完 |
| **3** | `history_days` 有沒有新的 `date_utc` | 歷史真的在長 |

**第 1 點比第 2 點重要。** 第 2 點只證明那一天通了;
第 1 點證明即使它再次失敗,後面 30 筆也會輪到。

### 為什麼不手動觸發驗證

`POST /api/admin/history/reconstruct` 存在,但要 `ADMIN_API_KEY` /
`INGEST_SECRET`。**我不碰那個密鑰。** 等 cron 自己跑,
反正只差 19 小時,而且 cron 跑的才是真正要修的那條路徑。

### 版本號更正

Alvin 在 05:2x 又按了一次 `wrangler deploy`。**兩次是同一份程式碼** ——
`Total Upload 608.37 KiB / gzip 148.58 KiB` 位元組相同。

```
6feca733-23f5-4b03-86ab-d8b06193f99a   我按的
69f33f33-9332-4c18-9a93-5fde64f2c71e   ← 線上現在這一個
```

Cloudflare 每次 `deploy` 都發新的 Version ID,**內容沒變也會發**。
明天驗收時以 `69f33f33` 為準。
