# C · 第 1 步 · 佇列唯讀快照 —— 以及一個我要收回的機制說明

> 2026-11-05 · **唯讀。** 沒有改任何程式、沒有部署、沒有碰正式資料庫、
> 沒有觸發任何重建。
>
> 依 GPT 2026-11-05 的 C 執行限制第 1、2 項。
> 快照:[`docs/history-queue-snapshot-2026-11-05.json`](docs/history-queue-snapshot-2026-11-05.json)

## 先收回昨天那段機制說明

我昨天寫的是:

> 挑到最舊的工作(25 天範圍)→ 開始跑 → 超出 Worker 執行時間 → 被殺 →
> 回收成 ERROR、retry 仍是 0 → 隔天再挑到同一個。

**那是推論,而今天的證據否定了它。** 20 筆工作全部:

```
cursor_date             null
processed_days          0
provider_request_count  0      ← 連一次 provider 請求都沒發出過
max_provider_requests   20
updated_at              2026-09-03T00:17:15.169Z   ← 兩個月沒動
```

**`provider_request_count` 全部是 0。** 它們不是「範圍太大跑不完」——
**它們從來沒有發出過任何一次請求。**

而且 `executeReconstructionJob` 的第一件事(`reconstruction.js:448`)
就是:

```sql
UPDATE history_reconstruction_jobs
SET status='RUNNING', started_at=COALESCE(started_at,?),
    failure_reason=NULL, updated_at=?
WHERE id=?
```

**只要排程有碰過這些工作,`updated_at` 就會變。** 它沒變。

**所以排程這兩個月根本沒有在處理佇列裡的任何一筆。**
我昨天說的「每天挑到同一個」是錯的。

---

## 但同時,重建今天確實跑了

`provider_coverage` 的 `last_completed_at`:

```
pcs_daily_brief_items   2026-11-05T00:16:42Z   ← 今天
pcs_events              2026-11-05T00:17:37Z   ← 今天
pcs_data_snapshots      2026-09-10
pcs_evidence_ledger     2026-09-10
pcs_provider_status     2026-09-10
USGS 地震目錄            2026-07-22
```

而 `history_provider_status` 這張表**只由 `executeReconstructionJob`
內部寫入**(`reconstruction.js:466 / 471 / 473`,全檔只有這三處)。

**所以重建函式今天跑了,而且成功處理了兩個 provider。**

---

## 兩件事同時成立,中間缺一塊

```
A  重建函式今天 00:16 跑過      ← 有 provider status 新紀錄
B  佇列裡 20 筆自 9/3 沒被碰過   ← updated_at 全部凍結
```

**它跑的是另一個工作,而那個工作不在 `current_reconstruction_jobs` 裡。**
那個清單只列 `QUEUED / RUNNING / PAUSED_LIMIT / ERROR`,
所以它很可能是一個**每天建立、當天結束(COMPLETED 或其他狀態)**的工作。

**但如果它每天都在跑,`latest_reconstructed_day` 為什麼還是 2026-07-22?**

這一塊我無法從原始碼推定。**三個候選解釋,我不選邊:**

1. 每天新建的工作從 `start = MAX(date_utc) = 2026-07-22` 開始列舉,
   第一天就是 07-22(已經存在的那天),耗掉請求額度後結束 ——
   **永遠在重做同一天。**
2. 那個工作處理了日子但 `history_days` 的寫入條件沒滿足,
   所以 `date_utc` 的最大值沒有前進。
3. 挑選條件(`retry_count < 2`,而 retry 全是 0)應該會命中那 20 筆,
   卻顯然沒有 —— 表示實際部署的程式與我讀的 `a337a57` 不同。

**第 3 點要特別標出來:** 我讀的是分支上的原始碼,
**不是正式 Worker 實際跑的那一版。** 兩者可能不同。

---

## 所以要查的,是 D1 裡的實際列

GPT 要的「完整狀態轉移」不在 API 的回應裡。以下全部是 **`SELECT`,
唯讀,不改任何東西**:

### Q1 · 完整的工作表(含已完成的)

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 execute pcsbackend --remote --command "SELECT status, COUNT(*) AS n, MIN(requested_at) AS first, MAX(requested_at) AS last, MAX(updated_at) AS last_update FROM history_reconstruction_jobs GROUP BY status ORDER BY n DESC;"
```

**這一條最關鍵** —— 如果有 COMPLETED 的工作而且 `last_update` 是最近的,
那就證實了「每天有另一個工作在跑」。

### Q2 · 最近被碰過的工作

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 execute pcsbackend --remote --command "SELECT id, status, start_date, end_date, cursor_date, processed_days, provider_request_count, retry_count, requested_at, started_at, completed_at, updated_at FROM history_reconstruction_jobs ORDER BY updated_at DESC LIMIT 10;"
```

### Q3 · `history_days` 到底有哪幾天

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 execute pcsbackend --remote --command "SELECT date_utc, reconstruction_status, created_at, updated_at FROM history_days ORDER BY date_utc;"
```

只有六列,**而且會顯示它們是什麼時候被寫的** ——
如果 `updated_at` 是最近的,那就是解釋 1(永遠在重做同一天)。

### Q4 · 最近的 provider status 是掛在哪一天底下

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler d1 execute pcsbackend --remote --command "SELECT s.provider, s.dataset, s.runtime_status, s.completed_at, d.date_utc FROM history_provider_status s LEFT JOIN history_days d ON d.id = s.history_day_id ORDER BY s.completed_at DESC LIMIT 15;"
```

**這一條會直接回答「今天跑的那次,處理的是哪一天」。**
如果 `date_utc` 是 2026-07-22,解釋 1 就成立。

(欄位名 `history_day_id` 是我從 `recordProviderStatus(env, historyDay.id, …)`
推的,如果報錯就用 `SELECT * FROM history_provider_status LIMIT 1;` 看實際欄位。)

---

## 第 2 步(可恢復性)還沒開始

GPT 要的第 2 項是「先以唯讀方式檢查缺漏日期的來源資料與既有原始成品
是否仍可取得」。

**在第 1 步的矛盾解開之前,那個檢查的意義會打折** ——
因為如果解釋 1 成立(系統一直在重做 07-22),那「補不回來」就不是
provider 的問題,而是 PCS 自己從來沒有嘗試過 07-22 之後的任何一天。

**先把 Q1–Q4 跑完,再決定第 2 步怎麼做。**

---

## 本輪的紀律檢查

* 沒有觸發任何重建、沒有改任何工作狀態
* 沒有刪除任何東西(GPT:**不得直接清掉那 20 筆,它們是故障證據**)
* 快照已存檔
* **而且我收回了一段已經寫進 commit 訊息的機制說明** ——
  昨天那份診斷的結論(歷史卡住、要修)仍然成立,
  **但它給的原因是錯的**,正確的原因目前**未知**。
