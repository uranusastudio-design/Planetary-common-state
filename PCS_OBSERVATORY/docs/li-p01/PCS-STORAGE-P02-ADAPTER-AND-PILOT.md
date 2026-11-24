# PCS-STORAGE-P02:緊急程序、儲存轉接器、10 列試驗清單

2026-11-24（台北）。**只有設計、唯讀預檢與隔離測試。** 沒有搬移、沒有刪除、
沒有部署、沒有新增 R2 binding、沒有新增欄位、沒有碰 0014 / 0015、沒有動 Earth Layers。

- Task A `cloudflare/src/pcs/storage-emergency-protocol.js`(8 條測試)
- Task B `cloudflare/src/pcs/storage-adapter.js`(17 條測試,含 GPT 指定的 12 項)
- Task C `cloudflare/scripts/pilot-manifest.mjs`,清單 `evidence/PCS-STORAGE-P02-PILOT-MANIFEST.json`

---

## Task A:緊急程序 V0

`PCS-STORAGE-EMERGENCY-PROTOCOL-V0`,狀態 **`DRAFT_PENDING_AUTHORIZATION`**。
五個層級的 `authorized` **全部是 false**,有測試擋住 —— 一份能自己執行的草案不是草案。

| 容量 | 層級 | 做什麼 |
|---|---|---|
| 85%(425 MB) | `WARN` | 每日盤點;發出預警並指名最大來源 |
| 90%(450 MB) | `HUMAN_REVIEW` | 人工審查搬移計畫與寫入負擔 |
| 95%(475 MB) | `CRISIS` | 執行**已授權**的外部化,最大來源優先;邏輯釋出與實體大小分開回報 |
| 98%(490 MB) | `PROTECT_COLLECTION` | 擷取與原始證據保存優先於一切 |
| 100%(500 MB) | `EXHAUSTED` | 當事故處理:寫入失敗、讀取繼續;恢復服務前先記錄缺口 |

**保護順序**(GPT 的原則):保住已握有的科學證據 → 繼續採集 →
維持既有 API 與科學視圖 → 減少不必要的儲存負擔 → 評估分層與空間重用。

**永不:** 自動刪除歷史科學資料、未記錄觀測缺口就暫停寫入、
把整庫 Time Travel 當預設回滾、靜默刪除孤兒物件。

「不能靜默停止觀測」寫成了程式而不是文字:`pauseProposal()` 少了
`raw_preserved_elsewhere`、`observation_gap`、`resume_procedure` 任何一項就回
**不可受理**,並說明理由是「那會變成靜默停止觀測」。

候選措施五項,**沒有一項是刪除**,全部標 `deletes_data: false`,
數字取自 P01 盤點。升級付費方案也列在裡面 —— 不列它,
會讓這些選項看起來只能從資料裡擠。

---

## Task B:PCS Universal Storage Adapter

D1 存 metadata 與血緣,R2 存以內容定址的不可變 payload。
**不是 wildfire 專用** —— Earth Layers、L_I 證據、Deep Space、4D Viewer 都能照各自契約接入。

### 讀取是三態,不是兩態

| 狀態 | 意思 |
|---|---|
| `INLINE` | 還在 D1,跟以前一模一樣 |
| `EXTERNAL` | 在 R2,以雜湊引用 |
| `UNAVAILABLE` | **知道它存在,但現在取不到**(物件遺失 / 逾時 / 取用失敗 / 雜湊不符 / binding 不存在) |
| `ABSENT` | 這一列本來就沒有 payload |

**`UNAVAILABLE` 與 `ABSENT` 必須分開,而且有測試把它們釘在一起比對。**
把讀取失敗回成空內容,等於把儲存故障說成「當時什麼都沒觀測到」——
那是把工程問題變成科學主張。

### 安全論證就是順序

先寫 R2 物件 → 讀回並比對雜湊 → 才清 D1 的 inline。
任何一步失敗就停在原地。所以崩潰只會留下**孤兒物件**(浪費,無害)
或**沒被引用的雜湊**(無害),**永遠不會留下指向空物件的資料列**。

R2 key 就是內容雜湊,所以重複搬移寫同一個 key、得到同一個物件。
續跑條件是 `payload IS NOT NULL AND payload_r2_key IS NULL`,天然可續。

### 十二項隔離測試(全過,另加 5 條)

相容性、外部取回、逐位元組相等、API 回應相等、雜湊不符拒絕、物件遺失、
R2 逾時(有上限,不會掛住)、重複搬移只產生一個物件、中斷搬移不留懸空引用、
**搬移期間的並行讀取永遠看得到 payload**(因為 inline 最後才清)、
恢復與重試(`restorePlan()` 會在 D1 空間或寫入配額不足時**拒絕**)、
並行修改保護(列在複製期間變了,條件清除會拒絕,而且**已驗證的物件保留不刪**)。

另外:Gate 1 的 `COPY_VERIFY` 模式確實不碰 D1(測試讓 `clearInline` 一被呼叫就拋錯);
截斷的讀取在雜湊之前就被長度攔下;孤兒只回報不刪除;
以及一條測試確認 **`wrangler.toml` 裡沒有 `PCS_STORAGE`** —— 加 binding 是獨立授權項目。

### 需要但尚未存在的東西

| 項目 | 狀態 |
|---|---|
| R2 bucket `pcs-storage` + binding `PCS_STORAGE` | **未設定**,獨立授權 |
| `payload_hash` / `payload_r2_key` / `payload_bytes` 三個欄位 | **未建立**,要自己的 migration(**不得用 0014 或 0015**) |
| 部署讀取外部層的 Worker | **未部署**,獨立授權 |

---

## Task C:10 列試驗清單

清單在 `evidence/PCS-STORAGE-P02-PILOT-MANIFEST.json`,狀態 `PENDING_HUMAN_AUTHORIZATION`。

### 選法改了一次,因為第一個選法量不到東西

你估的是「10 列 × 平均 195 KB ≈ 1.95 MB」。按「最舊的十列」去選,
實際拿到的是 **10,074 bytes** —— 七月的 wildfire 回應幾乎是空的(617–1,593 B),
八月才長到平均 300 KB。所以我把三種選法都算出來擺上去:

| 選法 | 十列合計 |
|---|---:|
| 最舊的十列 | 10,074 B |
| **最舊的、>100 KB 且超過 30 天**(採用) | **7,085,835 B** |
| 最接近 195 KB 平均、超過 30 天 | 1,997,840 B |

第三種正好是你估的 1.95 MB。**但我建議第二種,理由是可偵測性:**

資料庫每天長約 4.29 MB。**1.95 MB 比一天的成長還小**,
用 `database_size` 根本分不出那是回收還是當天沒長那麼多。
7.09 MB 是 **1.65 天的成長量、檔案的 1.71%** —— 仍然不大,
但至少在雜訊之上。清單裡把這段寫成 `detectability` 欄位,
結論是 `MEASURABLE_WITH_CARE`。

**要講清楚的是:邏輯釋出量永遠是精確的,難看見的是實體回收。**
即使這 7 MB 完全沒有讓檔案縮小,那也是一個有意義的結果 ——
它會告訴我們空閒頁面的行為,而不是告訴我們搬移失敗了。

### 選出來的十列

2026-08-21 至 08-26,**三個月前**,220,902 至 895,234 bytes,
十個 SHA-256 **全部相異**(所以不是十份重複內容)。
最新的 wildfire 快照是 2026-11-24T06:00,與試驗對象相距三個月 ——
沒有任何現行畫面會去讀它們。

每一列都有:id、`retrieved_at`、位元組長度、SHA-256、候選 R2 key。
長度是讀回來實際比對過的,`LENGTH()` 與實讀不符就直接中止產生清單。

### 成本與恢復

| | |
|---|---:|
| R2 Class A 寫入 | 10 |
| R2 Class B 讀取 | 10(讀回驗證) |
| **Gate 1 的 D1 寫入** | **0** |
| Gate 2 的 D1 寫入 | 10 列(另加索引的額外列) |

**Gate 1 完全不碰 D1,所以沒有東西需要還原。** Gate 2 的還原是從 R2 寫回 inline,
而 `restorePlan()` 會先檢查 D1 的剩餘空間與當日寫入配額,不夠就拒絕。
**還原過程不刪除 R2 物件。** 整庫 Time Travel 明確拒絕當作回滾手段 ——
它會把搬移之後的所有觀測一起丟掉。

---

## 現在等什麼

Gate 1(複製並驗證)狀態 **`PENDING_HUMAN_AUTHORIZATION`**。
Gate 2 狀態 **`BLOCKED_UNTIL_GATE_1_PASS`**,而且還要再一次授權。

在 Alvin 明確授權之前,這一輪到此為止。

## 本輪沒有做

不搬移、不刪除、不部署、不加 binding、不加欄位、不執行 0014 或 0015、
不動 Earth Layers、不解除 `L_I` 或 `F_theta` 的 HOLD。
