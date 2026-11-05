# C · 第 2 步 · 可恢復性 —— 什麼都沒有丟

> 2026-11-05 · 全部由正式 D1 的唯讀 `SELECT` 取得。
> **沒有改任何東西、沒有觸發重建、沒有部署、沒有碰佇列。**

## 結論

**歷史完全可以補回來。一天都沒有丟。**

而且 GPT 與我都問錯了問題 —— 我們以為要去問外部 provider 的檔案還在不在。
**不用。那五個預設來源全部是 PCS 自己的資料庫表。**

同時,真正的效能根因也在這一步查出來了,而且**不是我前面說的任何一個**。

---

## 一、那五個 provider 不是外部來源

```
pcs-daily-brief-store       dataset: pcs_daily_brief_items
pcs-event-store             dataset: pcs_events
pcs-snapshot-store          dataset: pcs_data_snapshots
pcs-evidence-ledger-store   dataset: pcs_evidence_ledger
pcs-provider-status-store   dataset: pcs_provider_status

authentication_requirement: "D1 binding"
```

**重建不是去外面抓資料,是把 PCS 自己已經存下來的列,
依日期重新打包成歷史。**

所以「補不補得回來」只取決於一件事:**那些源表裡還有沒有那些日子的列。**

---

## 二、有,而且很多

| 源表 | 總筆數 | 最早 | 最晚 | **2026-07-22 之後** |
|---|---|---|---|---|
| `pcs_daily_brief_items` | 1,022 | 2026-07-17 | **2026-11-05** | **981** |
| `pcs_data_snapshots` | **54,257** | 2026-07-17 | **2026-11-05** | **53,615** |
| `pcs_evidence_ledger` | 2 | 2026-07-17 | 2026-07-17 | 0 |
| `pcs_provider_status` | 24 | 2026-11-05 | 2026-11-05 | 24 |

**53,615 筆 snapshot 與 981 筆 daily brief,
完整覆蓋 2026-07-23 到今天。**

`evidence_ledger` 只有 2 筆(從來就很少),
`provider_status` 只有今天的 24 筆(看起來有定期清理)。

### 所以 GPT 那個「可能不可逆」的前提被推翻了

他的裁示寫著:

> C 優先是因為**可能持續失去歷史覆蓋範圍**,不是因為已證明資料不可恢復。

**現在證明了:沒有在失去。** 源資料是 PCS 自己的,一直好好地在長。
卡住的只是「把它打包成歷史」這個步驟。

**這降低了 C 的急迫性** —— 但沒有取消它,理由見第四節。

---

## 三、真正的效能根因:一個用不到索引的查詢,掃一張每天變大的表

`ingestStoredSnapshots`(第三個 provider,也就是每天死在的那一個)跑的是:

```sql
SELECT s.*, e.region
FROM pcs_data_snapshots s
LEFT JOIN pcs_events e ON e.id = s.event_id
WHERE date(s.retrieved_at) = date(?)
ORDER BY s.retrieved_at, s.id
LIMIT 500
```

而 `pcs_data_snapshots` 上唯一的索引是:

```sql
CREATE INDEX idx_pcs_data_snapshots_event_time
  ON pcs_data_snapshots (event_id, retrieved_at DESC)
```

**兩個問題疊在一起:**

1. **前導欄是 `event_id`** —— 查詢只篩時間,這個索引用不上
2. **`date(s.retrieved_at)` 把欄位包在函式裡** —— 就算有時間索引也走不了

所以每天它都要**掃過 54,257 列**,對每一列呼叫一次 `date()`,
再做一次 `LEFT JOIN`。

### 而且這張表每天變大

```
2026-07-23 到 2026-11-05   56 天   新增 53,615 列   ≈ 每天 958 列
```

**每天多掃 958 列。** 這就是真正的自我強化迴圈 ——
**不是那一天變大(那是錯的),是它要掃的那張表變大。**

我前面猜「失敗在養胖自己」時,猜對了形狀,**猜錯了是哪張表。**

---

## 四、所以 C 還是要修,但理由換了

**不是因為資料在流失** —— 資料沒有流失。

**是因為:**

1. **每天跑一次 54,257 列的全表掃描**,而且每天多 958 列 ——
   這是每日浪費的運算,而且會越來越慢
2. **歷史功能實際上是停擺的** —— 對外宣稱有歷史重建,
   而它兩個月沒有產出任何一天
3. **那 30 筆工作永遠輪不到** —— 佇列是死的

**但它不再是「每天失去一點不可逆的東西」。** 這一點要更正給 GPT。

---

## 五、修復規格更新(未實作,未授權)

前一版我寫的是「把重建切成可完成的片段」。
**有了這一步的證據,修法更便宜也更準確:**

### A · 改寫那個條件(程式,一行)

```sql
-- 現在
WHERE date(s.retrieved_at) = date(?)
-- 改成
WHERE s.retrieved_at >= ?1 AND s.retrieved_at < ?2    -- 當日起訖的 ISO 字串
```

**讓它可以走索引。** 同樣的寫法要套用到其他四個 ingester
(`pcs_daily_brief_items`、`pcs_evidence_ledger`、`pcs_provider_status`
都用了同樣的 `date(欄位) = date(?)` 寫法)。

### B · 補一個時間索引(D1 migration,**要授權**)

```sql
CREATE INDEX IF NOT EXISTS idx_pcs_data_snapshots_retrieved_at
  ON pcs_data_snapshots (retrieved_at);
```

**A 沒有 B 仍然是全表掃描。兩個要一起。**

### C · 排程路徑遞增 `retry_count`(程式,一行)

讓卡住的工作最終會被跳過,後面 30 筆才有機會。**這是止血,先做。**

### D · 退役那一筆 `end_date = 2026-07-22` 的工作

**不是刪除** —— 依 GPT,它是故障證據。標記為已取代即可。

**建議順序:C(止血)→ A + B(治本)→ D(清場)。**

---

## 六、我在這件事上的更正總表

| 次 | 我說的 | 實際 |
|---|---|---|
| 1 | 25 天範圍跑不完 | 那些工作一次都沒被執行過 |
| 2 | 排程沒在處理佇列 | 有,處理的是 API 看不到的那一筆 |
| 3 | 七月的 RUNNING 工作擋住(方向對) | 死因說錯 |
| 4 | 那一天每天多兩筆,失敗在養胖自己 | 那一天是靜止的 |
| 5 | 要去問 provider 檔案還在不在 | **provider 就是 PCS 自己** |

**第 5 次錯的代價最大** —— 如果照原本的想法做,
我會去逐一查十幾個外部 provider 的檔案 API,**而答案一直在自己的資料庫裡。**

---

## 七、沒有做的

* 沒有碰那 31 筆工作(1 RUNNING + 30 ERROR)
* 沒有建立任何索引、沒有改任何查詢
* 沒有觸發任何重建
* 沒有部署
