# C · 根因找到了 · 一個七月的工作擋住了全部

> 2026-11-05 · 證據:Alvin 執行的三條唯讀 `SELECT`(正式 D1)。
> **沒有改任何東西、沒有觸發重建、沒有刪除任何工作。**

## 結論

**有一個 2026-07-22 建立的工作,狀態永遠是 `RUNNING`,
而且它的 `requested_at` 比其他所有工作都早。
排程每天都選到它、跑它、它死掉、隔天再選到它。**

**它的 `end_date` 是 `2026-07-22`** —— 所以**就算它成功,
歷史也永遠不會前進到七月以後。**

```
id            history-job:27fa49514fefb2d38253:…
status        RUNNING
start_date    2026-07-01
end_date      2026-07-22        ← 這一行是關鍵
cursor_date   2026-07-22
processed_days 21
retry_count   0
requested_at  2026-07-22T12:02:14.551Z    ← 比那 20 筆都早
updated_at    2026-11-05T00:16:39.515Z    ← 今天
```

---

## 一、我先前看不到它,是因為 API 把它切掉了

`/api/history/status` 的 `current_reconstruction_jobs` 是
`ORDER BY requested_at DESC LIMIT 20`。

**這個工作是最舊的,所以在 `DESC` 排序裡排在最後,被 `LIMIT 20` 砍掉。**

我前兩份診斷都只看到那 20 筆,所以兩次都推錯機制。
**真正在跑的那一個,從來沒出現在我的證據裡。**

---

## 二、每天發生的事(現在完全對得上)

`runScheduledHistoryReconstruction()` 的順序:

```
1  回收    UPDATE … SET status='ERROR' WHERE status='RUNNING' AND updated_at < now-2h
           → 這個工作昨天 00:16 更新,已超過 2 小時 → 被翻成 ERROR

2  挑選    SELECT … WHERE status IN ('QUEUED','PAUSED_LIMIT','ERROR')
                      AND retry_count < 2
                 ORDER BY requested_at ASC LIMIT 1
           → 它的 requested_at 是 07-22T12:02,全表最早 → 永遠是它

3  執行    processReconstructionJob → executeReconstructionJob
           第 448 行立刻 SET status='RUNNING', updated_at=now

4  列舉    enumerateDates(cursor_date='2026-07-22', end_date='2026-07-22')
           → 只有一天:2026-07-22

5  處理    跑該天的 5 個 provider …… 然後死在中途(見下)
           status 留在 RUNNING,cursor 不動

6  隔天    回到第 1 步
```

**這就是為什麼 `history_provider_status` 裡每一天的 `date_utc` 都是
2026-07-22。** 系統不是卡住不動 —— 它每天都在**成功地重做同一天**。

---

## 三、它死在哪裡:第三個 provider

每天只留下 **2 筆** provider 紀錄,而工作宣告 5 個:

```
00:16:42  pcs_daily_brief_items   SUCCESS
00:17:37  pcs_events              SUCCESS     ← 相隔 55 秒
(然後沒有了)
```

而另外三個的最後成功時間:

```
pcs_data_snapshots     2026-09-10
pcs_evidence_ledger    2026-09-10
pcs_provider_status    2026-09-10
```

**2026-09-10 之前,五個都跑得完;之後就再也過不了第二個。**

所以不只是「工作擋住了」,還有**第三個 provider
(`pcs-snapshot-store` → `ingestStoredSnapshots`)在 9/10 之後開始
拖垮整次執行**。

兩個 provider 花了 55 秒,第三個把剩下的執行時間用完 ——
Worker 被殺,`status` 留在 `RUNNING`。

**這一段是推論,不是證明。** 證據是「每天只有 2 筆」與
「三個的最後成功日同為 9/10」,但我沒有執行期的記錄能證明它是逾時
而不是拋例外。要確定需要看 Worker 的日誌。

---

## 四、`retry_count` 為什麼永遠是 0(這一次是真的)

```
回收那段      UPDATE … SET status='ERROR' …        沒有碰 retry_count
排程執行      processReconstructionJob(env, id)     直接呼叫
遞增那一行    retry_count=retry_count+1             只在 resumeReconstructionJob 裡
```

**排程走的是不遞增的那條路。** 所以 `retry_count < 2` 永遠成立,
這個工作永遠有資格被選中。

**我第一份診斷說對了這一點,但把它套在錯的工作上。**

---

## 五、三個互相咬住的缺陷

| | 缺陷 | 後果 |
|---|---|---|
| **1** | `end_date = 2026-07-22` 的工作成為永久最舊 | 就算成功,歷史也不前進 |
| **2** | 排程路徑不遞增 `retry_count` | 它永遠不會因重試用完而被跳過 |
| **3** | 第三個 provider 在 9/10 之後吃掉執行時間 | 它永遠跑不完,永遠留在 `RUNNING` |

**三個任拿掉一個,迴圈就會斷:**

* 修 1 → 它完成或被退役,換下一個工作(但下一個 `end_date` 也是八月)
* 修 2 → 它重試兩次後被跳過,換下一個
* 修 3 → 它當天就跑完 2026-07-22,`cursor` 前進……
  **但 `end_date` 還是 07-22,所以下次會建新工作** —— 這條才真正解凍

**最乾淨的順序是 3 → 2 → 1。**

---

## 六、我要再次收回的東西

這是同一件事的**第三版**機制說明。前兩版都錯:

| 版本 | 我說的 | 錯在哪 |
|---|---|---|
| 第一版 | 每天挑到那 20 筆裡最舊的,25 天範圍跑不完 | 那 20 筆的 `provider_request_count` 全是 0,從沒被跑過 |
| 第二版 | 排程根本沒在處理佇列 | 它有在處理 —— 處理的是我看不到的第 21 筆 |
| **第三版(本篇)** | 一個七月的 RUNNING 工作永久擋住 | **有 D1 的實際列為證** |

**錯的根源是同一個:我用 `/api/history/status` 的 20 筆當成全部,
而那是 `LIMIT 20` 的結果。** API 的回應不是資料庫。

這跟我在 C1 規格裡寫的 T5(兩個端點的映射完整、
映射不到的欄位要具名列出,不得靜默丟棄)是同一類問題 ——
**而這次是我自己踩的。**

---

## 七、給 GPT 的回報要點

他要求的第 1 項(唯讀快照)與「查清 ERROR 工作如何重新進入排程選取」
**已完成,而且答案是:它們從來沒有進入過。** 擋路的是第 21 筆。

他特別提醒的「**可能有其他程序重新啟動它們**」——
**沒有其他程序。** 是同一個排程,選到的一直是另一個工作。

**他說「不得直接清掉那 20 筆」現在更有道理了:**
那 20 筆根本不是故障的原因,它們是**受害者**。真正要處理的是第 21 筆。

---

## 八、還沒做的

* **第 2 步(可恢復性檢查)** —— 現在可以做了,而且問題變清楚了:
  **PCS 從來沒有嘗試過 2026-07-23 以後的任何一天。**
  所以「補不回來」要問的不是「PCS 試過但失敗」,
  而是「provider 的檔案現在還在不在」。
* **沒有碰任何東西。** 第 21 筆仍是 `RUNNING`,20 筆仍是 `ERROR`。
* `history_days` 那條查詢(Q3)還沒跑 ——
  它會顯示那六天的 `reconstruction_status`,可以確認 07-22 是否始終未完成。
