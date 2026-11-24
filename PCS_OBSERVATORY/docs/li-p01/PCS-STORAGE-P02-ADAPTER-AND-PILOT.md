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

---

## GPT 裁示後的補強(2026-11-24)

裁示:**採第二組,7,085,835 bytes 的十列**,並接受偏離原本的 1.95 MB 估算 ——
理由是我沒有為了符合估算而選資料,而是依實際分布與可偵測性重新選樣。
2.00 MB 那組**保留為後續一般性測試候選**。

他同時附了三件事,全部已經補進程式。

### 一、這個樣本不具代表性 —— 寫進清單,不只寫進文件

`sample_standing`:

```
kind: DELIBERATELY_LARGE_HISTORICAL_ENGINEERING_SAMPLE
statistically_representative: false
may_not_be_used_for: 估計全庫的平均回收效率
```

**不得拿這十列推估全庫。** 清單與 `storage-pilot-gates.js` 兩邊都有,並有測試。
另外列了一份 `FORBIDDEN_CONCLUSIONS`,寫明這個試驗**無論結果如何都不能推出**的四個結論,
第一條就是「容量危機已解除」。

### 二、Gate 1 與 Gate 2 之間的那段時間 —— 這是我原本漏掉的

我原本的並行保護只涵蓋**搬移當下**。但 Gate 1 與 Gate 2 之間可能隔好幾天,
中間的改動我沒有處理。GPT 指出來,補了兩層:

**第一層,比對凍結的雜湊。** `migrateRow` 多了 `expectedHash`,
來自**清單凍結時**的雜湊而不是當下重算的。對不上就在 `HASH` 這一步停住,
連複製都不做 —— 那已經不是 Gate 1 驗證過的那一列。

**第二層,把守衛放進 SQL 本身。** 在 JavaScript 裡比對雜湊,
只證明「讀取當下沒變」,不證明「UPDATE 落地時沒變」。所以:

```sql
UPDATE pcs_data_snapshots
   SET payload = NULL, payload_r2_key = ?2, payload_hash = ?3, payload_bytes = ?4
 WHERE id = ?1 AND payload = ?5
```

列變了就比對不到,`changes` 是 0 —— 那是**拒絕,不是成功**,
`interpretClear()` 明確這樣判。

這個寫法可行是因為 D1 的限制剛好容得下:綁定參數是字串,
**字串/列的上限是 2,000,000 bytes**,而 **100,000 bytes 的上限是 SQL 文字**不是綁定值。
試驗裡最大的 payload 是 895,234 bytes,放得下。超過 2 MB 的列會被
`interpretClear()` 擋掉並說明原因。

### 三、兩關驗收寫成會失敗的程式,不是文件裡的核對表

| 驗收項目 | Gate 1 | Gate 2 |
|---|---|---|
| R2 物件寫入 | 10 個 | 已存在並**重新確認** |
| SHA-256 | 10/10 | **清除前再確認一次** |
| D1 資料列修改 | **0** | 最多 10 列,不得擴大 |
| 自清單凍結後未被修改 | — | 必須通過 |
| 條件式 UPDATE | — | 必須使用 |
| 外部讀取能力 | 不影響現行讀取 | **必須先完成部署驗收** |
| 實體容量回收 | 不適用 | **實測並記錄,不預設結果** |

`gate1Acceptance()` 在 `d1_rows_written !== 0` 時直接不通過 ——
**寫了一列 D1 的 Gate 1 就不是 Gate 1**,其他做對了也一樣。

`gate2Acceptance()` 把回收**記錄下來但不當成通過條件**:
`database_size` 完全沒動照樣可以通過,回報
`NO_IMMEDIATE_SHRINK — this is not a failed migration`;
但 `database_size` 沒有記錄則**不通過**。空間重用一律回
`UNDETERMINED_UNTIL_LATER` —— 那只能在後續的正常寫入裡看見。

`reclamationVerdict()` 用 11/18 回填當刻度:釋放 67.1 MB、回收 3.1 MB,
回報 `PARTIAL — 5%`,而不是「失敗」或「成功」。

### 四、清單跑了第二次,十列完全相同

為了確認那十列在這段期間沒有變,我重跑了一次產生器,
**十個 id、十個 SHA-256、十個長度與第一次逐項相同**。

---

**現在的狀態:Gate 1 `PENDING_HUMAN_AUTHORIZATION`、Gate 2 `BLOCKED_UNTIL_GATE_1_PASS`。**
GPT 明講「本裁示只批准樣本選擇與驗收設計,不構成 production 操作授權」。

Gate 1 真要跑,需要的只有 **R2 bucket 與 binding** ——
不需要新欄位的 migration,也不需要部署讀取 Worker(那兩樣是 Gate 2 的前置)。

---

## Gate 1 證據保存(2026-11-24,GPT 第二次裁示後)

裁示:**Gate 1 的驗收證據必須以獨立檔案進版控,與凍結的 manifest 配對,
不能只留在對話或報告裡。** 他同時確認架構判斷正確:
**Gate 1 不應為了留下稽核紀錄而寫入 D1,否則就破壞了 Gate 1 自己的隔離契約。**

模組 `cloudflare/src/pcs/gate1-evidence.js`、產生器 `scripts/gate1-run.mjs`、
12 條測試 `test/gate1-evidence.test.js`。全套 581 通過 / 0 失敗 / 2 跳過。

### 查到一件事,而且它改變了檔案要放哪裡

GPT 說「放私有研究 repository,不要放公開的 Observatory」。我去查了實際情形:

| | |
|---|---|
| `Planetary-common-state` repo | **PRIVATE** |
| `-PCS-Backend` repo | **PRIVATE** |
| `planetarycommonstate.org/PCS_OBSERVATORY/docs/li-p01/…` | **HTTP 200** |

**repo 是私有的,但那個目錄是被網站服務出去的。**
所以 LI-P01 以來寫在 `PCS_OBSERVATORY/docs/li-p01/` 的 39 份文件
(含這份、含 10 列清單與它們的 SHA-256)**現在都在公開網址上拿得到**。

後端 repo 沒有 `assets` 也沒有 `site` 指令,裡面沒有任何檔案被服務出去。
**所以證據放後端 repo 的 `cloudflare/storage-pilot/`。**
這一條連同查證結果寫進 `EVIDENCE_LOCATION` 常數,有測試。

> 既有那 39 份文件要不要搬,是 Alvin 的決定,本輪沒有動。

### 四份配對檔案

```
cloudflare/storage-pilot/
  gate1-manifest.json          凍結的十列,凍結後不再編輯
                               sha256 867f74b4a1916ad7…(6,225 bytes)
  runs/<run_id>/
    gate1-evidence.json        由執行產生,不得手寫
    gate1-attestation.md       同一組事實,給人看的
    SHA256SUMS                 上面三份的校驗
```

`runs/` **現在是空的** —— Gate 1 還沒有被授權,所以不應該存在任何證據檔案。

### 不能造假,是程式上的不能

- `result` 是**從每一列推導出來的**,不是傳進去的。測試直接掃過產生器原始碼,
  確認 `PASS` 這個字**從來沒有被字面指派**過。
- 十個裡過九個 → 驗證器把 `PASS` 否決並改判 `PARTIAL`,而且說出
  「result says PASS; 9/10 objects verified」。
- **`d1_writes_evidence` 必須說出零是怎麼確定的,不能只宣告。**
  填 `"none"` 會被擋下 —— 那正是裁示裡「不得只填入宣告值」。
- 產生器**預設拒絕執行**:沒有 `--authorization` 回 `REFUSED`,
  有授權但沒有 bucket 也回 `REFUSED`。授權後的路徑**刻意沒有實作** ——
  bucket 還不存在,先把程式寫好只會增加被誤觸的機會。
- `--dry-run` 產生的檔案帶 `dry_run: true` 與
  `not_evidence: "produced without writing any object"`,而且**驗證器會拒絕它**。
  本輪沒有把任何 dry-run 檔案提交進 `runs/` —— 在證據目錄裡放一份長得像證據的東西,
  正是要避免的那種混淆。

### 失敗的執行要留著

`RUN_RETENTION`:每一次執行都保留,**不得刪掉 FAIL 或 PARTIAL 只留重跑成功的那份**。
理由寫在常數裡:「一次搬移試了三次才成,跟一次就成,是兩個不同的事實。」
每次執行有自己的 `run_id` 與自己的目錄。並且記下 commit hash ——
**版控提供可追溯性,不等於不可竄改。**

### Gate 2 必須消費證據,而不是信任它

`gate2EvidencePreconditions()` 要五項同時成立才准清除 inline:
儲存的 Gate 1 證據通過驗證、十個物件現在仍存在、十個雜湊現在仍相符、
D1 的 payload 仍符合凍結時的雜湊、以及 Alvin 對 Gate 2 的獨立授權。
缺一項就拒絕。常數裡那句是:
**「a stored PASS records a past moment; Gate 2 re-checks the present one.」**

### 狀態

Gate 1 `PENDING_HUMAN_AUTHORIZATION`、Gate 2 `BLOCKED_UNTIL_GATE_1_PASS`。
本輪只建 schema、產生器、驗證器與隔離測試,**沒有產生任何正式證據**。
