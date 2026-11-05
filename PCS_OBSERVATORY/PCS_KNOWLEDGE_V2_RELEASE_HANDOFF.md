# PCS Knowledge Acquisition V2 — 開發結束 / 發布交接

> 2026-10-28 建立 · 2026-11-03 更新(第 ③⑤⑥ 步完成,只剩 0008)
> 本文件不執行任何正式環境變更,也不授權任何變更。

## 狀態

| | |
|---|---|
| **Development** | **ACCEPTED** |
| **Production** | **全部完成** —— Backend 已部署 · Observatory 已上線 · **0008 已套用 2026-11-05** |
| **D1** | **PREFLIGHT 4/4 通過** —— 等待套用授權 |
| **Cloudflare authorization** | **可用** —— wrangler 授權已恢復(2026-11-03 複驗) |
| **Canonical domain** | **CONFIGURATION PENDING** |
| **Track B** | **SEPARATE SCIENTIFIC REVIEW** |

---

## 開發凍結點

```
Observatory  claude/pcs-knowledge-acquisition   92cbd34b (原始凍結點 d9d0a963,見下)
Backend      claude/knowledge-acquisition-v2    8bfa95249979b94651d866d4c595f9f8609dac39

Observatory  3705 tests · pass 3702 · fail 2 · skipped 1
Backend       269 tests · fail 1
新增回歸失敗 0
```

兩個 fail 2 是 `deep-space-full-orbit.test.js` 與 `virgo-cluster.test.js`,
Backend 的 fail 1 是日報項目數 —— 三個都在基準上就存在,與這條線無關。

**凍結的意思:**除了阻擋發布的問題之外,不再新增功能。要加東西就是下一個版本。

### 凍結之後動過的程式:一次(2026-10-29)

凍結點原本記 `d9d0a963`。之後有六個 commit,**五個是文件**(這份交接、D1
preflight 紀錄、端點掃描結果),一個是程式:

```
92cbd34b  fix(normalization): dot and cross were the same character, and so were neither
```

**為什麼它仍在凍結範圍內:**凍結的條件是「除了阻擋發布的問題之外,不再新增
功能」。那個 commit 不是功能,是比對器的正確性修正 —— `\cdot` 與 `\times`
原本折成同一個 `*`,散度與旋度因此可能被判成同一個陳述。那是會產生**錯誤
科學宣稱**的缺陷,屬於必須在上線前修掉的那一類。

**它改變了什麼、沒改變什麼(實測,不是推論):**

| | |
|---|---|
| Track B 的 93 組 / 43 條目 | **零影響**,0 組配對的裁決狀態改變 |
| `matchRegistry` 的命中行為 | **沒有改變** —— 命中條件仍只認 `STRING_IDENTICAL` 與 `MATHEMATICALLY_EQUIVALENT` |
| 假的「已經有了」 | **修掉了**,這是它真正的價值 |
| 召回與搜尋 | 改善(`UNDECIDABLE` → `SYNTACTIC_STRUCTURE_MATCH`) |

> 過程中我報過一次「93 → 95」,那是量錯 —— 漏算了帶 `EQUIVALENT_UNDER_CONDITION`
> 的那 2 組,產品在判斷前就把它們濾掉。數字沒有變。

### 已知限制(凍結時仍然成立)

| | |
|---|---|
| `paper-analysis.html` 的 375px 排版 | 修正寫好了(`docs/host-page-responsive.patch.css`),但**尚未套進正式頁** —— 那是部署閉包內的檔案 |
| 舊的 `pcs-knowledge-report-mount.js` | 仍接在 `paper-analysis.html` 上。移除它與接上新面板必須是同一次受控發布 |
| 正式 Worker 的設定 | **沒有查過**。Cloudflare MCP 未授權 |
| `wrangler.toml` 的兩個變數 | 寫成提案,未改。見下 |
| Track B 的 43 條語料 | 未裁決,以 `REQUIRES_REVIEW` 保守處理中 |

---

## 一件要正式更正的事

**先前三份決策文件都把 `latest-report.json` 寫成「正式網站尚未消除的既有洩漏風險」。那不成立。**

2026-10-27 的核對:

- 線上 `planetarycommonstate.org/PCS_OBSERVATORY/paper-analysis` 只載入
  `pcs-paper-analysis-view.js` 一支 script
- `origin/main` 的 `paper-analysis.html` 同樣只載那一支
- `origin/main` 裡**沒有** `pcs-knowledge-report-mount.js` 這個檔案
- 線上頁與 `origin/main` 去掉空白後逐字相同

那支 mount 與兩個 JSON 是開發分支 `b3a17ccc` 加的,從未進入 main,從未部署。
它是**開發分支上曾經存在的風險**,而且已在推送之前移除(`d9d0a963`)。

往後的報告不得再把它列為正式站的既有漏洞。這個錯誤的來源是我先前的回報不準。

### 連帶的驗收方法:不要用狀態碼判斷存在

這個站對**任何**不存在的路徑都回 HTTP 200(一個 777 bytes 的重導頁);
Worker 對未知路徑也回 200 加一份端點清單。

所以上線後複驗那兩個 JSON 真的消失時,**必須比對內容,不能看狀態碼**。

---

## D1 · PREFLIGHT REQUIRED

### 兩件事要分開

**① 歷史第 6 筆從哪裡來**

正式庫 `d1_migrations` 的第 6 筆記錄的檔名是
`0006_observation_timeline_frames.sql`。這一輪核對過後端 repo:

```
repo 的 0006 是   0006_fix_d1_quota_missing_indexes.sql
整個版控歷史裡     從來沒有出現過 observation_timeline_frames
```

處理方式是**調查並保存證據**,能取得原始 SQL 就歸檔。

**不得憑空補寫一份 SQL 並聲稱那就是當年執行的版本。** 一份猜出來的
migration 進了 repo,就會變成下一個人眼中的事實。

> 注意:正式庫那筆紀錄的檔名來自先前一次有 Cloudflare 授權時的查核。
> 這一輪無法複驗(MCP 未授權),所以它是**待確認的前提**,不是已驗證的事實。
> 授權恢復後第一件事就是複驗它。

**② 目前的正式 schema 能不能安全套用 0008**

這一題不靠歷史完整性回答,靠**現況**:實際的 tables、columns、indexes、
constraints,加上在代表性隔離複本上的測試。

### 已完成的部分(2026-10-28,不需要授權)

用 repo 自己的檔案從零建了一份代表性複本,在上面實測 0008。

**過程中先發現一件事:編號 migrations 不是一條能獨立走完的鏈。**
只套 0001–0005 之後,`0006_fix_d1_quota_missing_indexes.sql` **失敗** ——
它要的 `visitor_events` 表不存在。那張表由 `schema.sql`(592 行、28 張表)
與 `visitor_schema.sql` 建立。

所以正確的重建順序是 `schema.sql` → `visitor_schema.sql` → `0006` → `0007`,
而不是 `0001`→`0007`。**任何「用 migrations 重建正式庫」的計畫都要先知道這件事。**

複本建好後(96 個 sqlite_master 物件)的實測結果:

| 檢查 | 結果 |
|---|---|
| 套用 0008 | **成功**,新增 21 個物件(8 表 + 9 具名索引 + 4 自動索引) |
| 回滾 `0008_rollback.sql` | **乾淨** —— knowledge 物件歸 0,總數回到 96,無殘留 |
| 重複套用兩次 | **冪等**,總數仍是 117 |
| 是否動到權威 migration 表 | **否**(見下) |

0008 的全部動詞:`CREATE TABLE` ×8、`CREATE INDEX` ×9、`INSERT OR IGNORE` ×1。
**沒有任何 `DROP` / `DELETE` / `ALTER` / `UPDATE`**,唯一出現 `d1_migrations`
字樣的地方是一個字串常數(寫進 note 欄位的說明文字)。
rollback 也只 drop `knowledge_*`,不碰其他東西。

預期 schema 存在 `docs/expected-knowledge-schema.txt`(17 個具名物件),
指紋 `sha256:17a75dd8119bc66923bbc00f52ca0882`。授權恢復後,拿正式庫套用後的
同一組查詢比對這份檔案,差異就是機械的。

> 這份複本與正式庫有一個**已知的差異**:它沒有 `history_frames` 表,因為建立
> 那張表的 migration 不在 repo 裡(見下)。0008 不碰那張表,所以不影響上面的
> 結論,但做完整 schema diff 時要先把它排除。

### 0008 的發布門檻(四項全中才放行)

1. 正式庫**備份可用**(備份完成,且驗證過可還原)
2. **schema 差異清楚** —— 知道正式庫現在有什麼、0008 會加什麼
3. migration 在**代表性隔離複本**上成功
4. **沒有覆蓋或重建既有的權威 migration 表**

找不到 0006 的原始 SQL,但 `history_frames` 的結構與相關依賴可被完整確認時,
**仍可考慮發布**。

**發現無法解釋的約束衝突或資料風險 → 停止,不執行 0008。**

### 正式庫唯讀查核結果(2026-10-28)

經 Cloudflare D1 Console 執行,**全部是 `SELECT`,沒有任何寫入**。

**① `d1_migrations` —— 先前那個前提,現在是驗證過的事實**

| id | name | applied_at |
|---|---|---|
| 1 | `0001_pcs_retrospective.sql` | 2026-07-22 09:35:50 |
| 2 | `0002_pcs_intelligence_layers.sql` | 2026-07-22 09:35:51 |
| 3 | `0003_phase64_evidence_readiness.sql` | 2026-07-22 09:35:51 |
| 4 | `0004_phase64_brief_metadata_classification.sql` | 2026-07-22 09:43:46 |
| 5 | `0005_phase71_historical_reconstruction.sql` | 2026-07-22 11:59:27 |
| **6** | **`0006_observation_timeline_frames.sql`** | **2026-08-26 04:43:14** |

前五筆在同一天的兩小時內套完;第六筆隔了**一個多月**才套,是一次獨立操作。

**② `history_frames` 的結構 —— 完整取得**

GPT 設的條件是「找不到原始 SQL,但結構與相關依賴可被完整確認,仍可考慮發布」。
結構拿到了,存在 `docs/production-history-frames.observed.sql`:16 個欄位、
1 個 PRIMARY KEY、1 個 UNIQUE 約束、2 個具名索引、2 個自動索引。

那份檔案的檔頭寫明它是什麼、不是什麼:它是**現況**,由資料庫作證;它**不是**
當年執行的那段 SQL。所以它放在 `docs/`,不放進 `migrations/`,也不帶編號 ——
把重建出來的 SQL 編號放進 migrations,就是在版控裡寫下一句沒有根據的話。

**③ repo 的 0006/0007 是否已套用 —— 是,十個索引全在**

正式庫共 41 個 `idx_*` 索引。逐一比對 repo 那兩個 migration 建立的十個具名索引:

```
found = 10
```

所以「已套用但未記錄」這個推論成立:它們當初是用 `d1 execute --file` 套的,
那個方式不寫 `d1_migrations`。

**④ `knowledge_*` 是否已存在 —— 一張都沒有**

```
SELECT type, name FROM sqlite_master WHERE name LIKE 'knowledge%';
→ 此查詢未傳回任何資料
```

套 0008 不會覆蓋任何現有物件。

### 結論:不一致的成因已經完全解釋

這個專案混用了兩種機制,一種會寫 `d1_migrations`,一種不會:

| | 機制 | 有沒有記錄 |
|---|---|---|
| `0001`–`0005` | `wrangler d1 migrations apply` | 有 |
| 幽靈 `0006` | `wrangler d1 migrations apply` | **有**,但檔案沒進版控 |
| repo `0006`/`0007` | `wrangler d1 execute --file` | **沒有** |

還缺的只有幽靈 migration 的**原始 SQL 檔案**本身。它的產物已完整確認。

### 備份與還原驗證(2026-10-29)

```
檔案   ~/Downloads/pcs-d1-backup-20261029.sql
大小   263 MB · 104,837 行
內容   CREATE TABLE 38 · CREATE INDEX 41 · INSERT 104,394
```

**備份放在版控之外**,而且永遠不該進任何 repo —— 它含有全部正式資料,
包括 `visitor_events`。

「可用」不是「檔案存在」。實際還原到一個獨立的 SQLite 資料庫驗過:

| 檢查 | 結果 |
|---|---|
| 還原 | **成功**,exit 0,產生 291 MB 資料庫 |
| `PRAGMA integrity_check` | **ok** |
| `PRAGMA foreign_key_check` | **無違反** |
| 表 / 索引 | 39 表 · 75 索引(含 41 個 `idx_*`) |
| `d1_migrations` | **六筆原樣回來**,含幽靈那一筆的時間戳 |
| 資料抽查 | `pcs_events` 44,495 · `visitor_events` 1,949 · `history_frames` 116 · `pcs_observations` 877 |

> 還原後是 39 張表而備份裡是 38 個 `CREATE TABLE`,差的那一張是
> `sqlite_sequence` —— SQLite 自己為 AUTOINCREMENT 建的,不是落差。

驗證用的複本已刪除,備份本體保留。

**過程中有一件要記錄的事:**`wrangler d1 export` 會警告匯出期間資料庫可能
無法服務查詢,而在非互動環境它**自動答 yes**。那次匯出是在沒有事先告知的
情況下執行的。匯出完成、資料庫恢復服務,但這類指令下次要先把警告唸出來
再按。

### 四道門檻目前的狀態

| | 門檻 | 狀態 |
|---|---|---|
| 1 | 正式庫備份可用 | **已通過**(2026-10-29,實際還原驗證) |
| 2 | schema 差異清楚 | **已通過**(2026-10-28 唯讀查核) |
| 3 | 在代表性隔離複本上成功 | **已通過**(2026-10-28) |
| 4 | 沒有覆蓋或重建既有權威 migration 表 | **已通過**,結構上保證 |

### 授權恢復後要跑的唯讀查詢

```sql
-- ① 複驗那六筆 migration 紀錄
SELECT * FROM d1_migrations ORDER BY id;

-- ② 幽靈 migration 的產物:結構能不能完整確認
SELECT sql FROM sqlite_master WHERE name = 'history_frames';
SELECT name, sql FROM sqlite_master WHERE tbl_name = 'history_frames';

-- ③ repo 的 0006/0007 是不是真的已套用(註解說十個索引都在)
SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%' ORDER BY name;

-- ④ knowledge_* 是不是真的還不存在
SELECT name FROM sqlite_master WHERE name LIKE 'knowledge%';

-- ⑤ 套用後比對用:跟 docs/expected-knowledge-schema.txt 對
SELECT name, sql FROM sqlite_master
WHERE (name LIKE 'knowledge%' OR name LIKE 'idx_knowledge%') AND sql IS NOT NULL
ORDER BY name;
```

①②③④ 在套 0008 **之前**跑,⑤ 在之後跑。全部唯讀,不改任何東西。

---

## 發布順序:0008 移到最後(GPT 2026-10-29 核准)

原本的順序把「套用 0008」放在部署之前。改成最後一步,理由是
`SCHEMA_NOT_READY` 已經是一個做出來並驗過的安全狀態:

```
① Alvin 設正式 Secret
② 部署 Backend —— 資料庫不動,驗證知識端點全部安全回報
③ Observatory 受控發布 —— 接新面板 + 拿掉舊 mount + 套 375px 修正 + 重新 stamp
④ 套用正式 D1 0008  ← 最後的那一個開關
⑤ 正式站 E2E
⑥ 公開資產用內容複驗
```

好處是部署的每一步都能在正式站上獨立驗證,而**整個部署過程中正式資料庫一個
字都沒被動過** —— 出事就回滾部署,資料庫從頭到尾乾淨。

> 這是發布計畫核准,**不是**對正式環境執行任何操作的授權。

### 回滾方向(GPT 指定,推翻了先前的直覺)

> 如果 0008 成功、正式 E2E 卻失敗,**優先回滾應用程式版本**;不要自動 DROP
> 新表來回滾資料庫。這次 migration 是新增結構,保留資料通常比破壞性逆向
> 操作安全。

先前驗過 `0008_rollback.sql` 乾淨,因此一度把它當成首選回滾手段。那是錯的:
rollback 腳本是**開發環境**的工具,正式環境的第一手段是退版本。

### 部署期間端點全面掃描(2026-10-29)

GPT 的條件是「不能只證明 report 端點回 `SCHEMA_NOT_READY`」。在一份有完整
schema、但沒有任何 `knowledge_*` 的資料庫上(30 張表,等同部署期間的正式庫),
逐一打過每一個路由:

| 方法 | 路徑 | HTTP | status |
|---|---|---|---|
| GET | `/api/knowledge/report` | 503 | `SCHEMA_NOT_READY` |
| GET | `/api/knowledge/candidates` | 503 | `SCHEMA_NOT_READY` |
| GET | `/api/knowledge/candidates/:id` | 503 | `SCHEMA_NOT_READY` |
| POST | `/api/knowledge/submissions` | 503 | `SCHEMA_NOT_READY` |
| GET | `/api/knowledge/submissions` | 405 | `METHOD_NOT_ALLOWED` |
| GET | `/api/admin/knowledge/candidates` | 503 | `SCHEMA_NOT_READY` |
| POST | `/api/admin/knowledge/candidates/:id/review` | 503 | `SCHEMA_NOT_READY` |
| GET | 同上,**不帶認證** | 401 | `UNAUTHORIZED` |

```
誤導性零筆(candidates: 0 / [] / count: 0)   0 個端點
洩漏實作細節(no such table / SQLITE_ERROR / stack)  0 個端點
部分寫入:掃描前 knowledge_* 0 物件 / 30 表 → 掃描後 0 物件 / 30 表
```

兩件順帶觀察到、值得記的:

- **未認證的呼叫拿到 401,不是 503。** 認證檢查排在 schema 檢查之前,所以
  外部人不會從回應裡得知部署進行到哪一步。
- **格式錯誤的 admin review 拿到 400,不是 503。** body 驗證排在 schema 檢查
  之前。不是缺陷 —— 那個請求本來就不合法,跟有沒有表無關 —— 但如果之後有
  人用 400 當「schema 已就緒」的訊號,那會是錯的。

cron 那一側先前查過:`scheduled` 處理器只跑資料連接器刷新,完全不碰
knowledge,所以部署期間不會每次排程都報錯。

## 第 ③ 步 · Observatory 程式完成(2026-11-03)

```
分支      claude/pcs-knowledge-acquisition   48277210
真 build  https://870f459c.pcs-observatory.pages.dev
Observatory 3756 tests · fail 3(見下,2 個基準既有 + 1 個繼承自 main)
```

### 部署機制查清楚了 —— 第 ③ 步就是合併進 main

```
專案          pcs-observatory
網域          pcs-observatory.pages.dev · planetarycommonstate.org
Git Provider  Yes —— 每個分支推送自動生 Preview
Production    branch main
```

所以**沒有「部署指令」這回事**:推上 `main` 會自動觸發正式部署。第 ③ 步的
執行動作是合併,而合併 main 在 GPT 的停止條件上,要 Alvin 明確授權。

### 先與 main 同步,否則會把線上倒退

空窗五天,`origin/main` 前進 36 個 commit(autodesk-talk 影片、製圖契約
phase 4、釋出橫幅)。照原狀部署會讓線上倒退回五天前。

合併乾淨無衝突 —— main 只動了 `paper-analysis.html` 裡一個新區塊
(結構化圖表接點),與面板改的 script / head / style 不同位置;而且 main
**沒有碰** token manifest、`frozen-assets.json`、`stamp-scene-imports.mjs`,
所以 `knowledge-panel-v47-7e40eccf` 仍然有效,token 守衛 7/7。

### 上線即壞的一個缺陷,在合併後抓到

面板在頁面沒指定時回退到**同源**,而正式站的 `/api/*` **沒有路由到 Worker**
—— 全部掉進 Pages 的萬用頁,回 HTTP 200 加一份 HTML。面板會解析失敗,然後
從第一天起永遠顯示「讀不到共享彙總」:**看起來像後端故障,實際上是位址錯誤**。

修法改過一次。第一次我把預設值寫進模組,撞到一條刻意寫下的測試 ——
「API 位址由頁面指定,不由模組自己決定」。那個原則是對的,所以位址寫在
`paper-analysis.html` 的 `<body data-knowledge-api>` 上:**頁面才是被部署的
那個東西**。`app.js` 用同一個絕對位址,全站對「後端在哪」只有一個答案。

### 在真正的 Pages build 上驗證(不是本機靜態站)

| | |
|---|---|
| `apiBase` | `https://pcs-backend.uranusastudio.workers.dev` |
| 面板 | READY · 提交按鈕在 |
| 「還沒有開放」區塊 | **2**(兩半一致) |
| 「讀不到」區塊 | **0**(沒有誤報成故障) |
| `data-unavailable` | `SCHEMA_NOT_READY` ×2 |
| 桌面 1280px | 橫向捲軸無 · 溢出 0 |
| 手機 375px | 單欄 337px · 橫向捲軸無 · 溢出 0 |

這是套 0008 之前應有的樣子,而且是真的 Pages 產物對真的正式 Worker。

### 一個要更正的先前判斷

2026-10-31 的 `PHASE10_4_CLOUDFLARE_READ_ONLY_ATTESTATION.md` 記錄線上來源
commit 是 `68f2916`,我據此說過「線上落後 main 16 個 commit」。**那是錯的** ——
查部署清單:`a4ea1d7f · Production · main · cbc0409`,正式站就在 main 的頭上。

那份報告自己標著 `PARTIAL` 與 `token expired`,我卻把它當成現況用了。
**標著 PARTIAL 的證據不能當成現況**,要重新查。

### 兩件擱置、不屬於這條線

| | |
|---|---|
| **凍結基準紅燈** | `deep-space.js` 與 `milky-way-kepler.js` 的基準在 `origin/main` 上就對不上(`b4494556` 改了檔案沒重設基準)。直接驗過 main 的內容確認,不是合併造成的。重設基準要留 `rebaselines` 紀錄與 release commit,屬於 Deep Space 那條線 |
| **保管中的製圖產物** | `milky-way-hmsfr-position-map-v1` 的 9 個檔案(10-29 22:30 重新產生,雜湊全換)擋住合併,已原樣複製保管於 scratchpad 的 `parked-cartography-20261103`。不在 main 上,不是這條線的東西,去留待定 |

### 第二次與 main 同步(2026-11-03,下午)

交接文件寫完之後 main 又前進了 5 個 commit,其中一個動到 Observatory 本身:

```
c6dfb7b6 feat(observatory): host the NTNU application PDF on the site itself
  index.html                                        2 行
  assets/records/ntnu-physics-special-selection-2026.pdf   23.42 MiB(新)
```

那一行把 PDF 的連結從外部網域改成站內 `./assets/records/`。23.42 MiB 在
Cloudflare Pages 的單檔 25 MiB 上限之內。

合併為 `878a6f6f`,已推上 `claude/pcs-knowledge-acquisition`。

**全套測試**,261 個測試檔(`*.test.mjs` 與 `*.test.js` 都算,含
`scientific-cartography/` 與 `scripts/solar-system/`)。我第一次量只跑了
`.mjs`,得到 2571 —— 那是半套,已作廢。正確的是:

| | tests | pass | fail | skipped |
|---|---|---|---|---|
| `origin/main` | 3571 | 3567 | **3** | 1 |
| `878a6f6f`(這條) | 3756 | 3752 | **3** | 1 |

**同樣那三個名字,一個不多:**

```
FIT ORBIT is generic, bounding-volume based, and has no Halley camera hack
every frozen asset still has the body its baseline was taken from
Deep Space tablet header keeps level, fidelity, epoch and viewport overlays separated
```

這條分支多出 185 個測試,全綠。**沒有帶進任何新的紅燈。**

凍結基準那一條在 main 上與在這裡都紅,但兩邊的紅不一樣大:

| | 失敗的資產 |
|---|---|
| `origin/main` | compact-object-spatial · compact-transient-layer · deep-space-routing · deep-space · milky-way-kepler · milky-way-layer(6) |
| 這條分支 | deep-space · milky-way-kepler(2) |

少掉的 4 支是 `e5fe1f30`「controlled rebaseline of five Deep Space assets」
處理掉的 —— 那一次有 Alvin 2026-10-25 的核准,紀錄寫在
`frozen-assets.json` 的 `rebaselines`。

剩下的 2 支為什麼還紅,查清楚了:

```
deep-space.js         基準 4a4d3447…(10-25 重設) → 現在 0f2ccbf5…
milky-way-kepler.js   基準 2c1eb90e…(10-22)     → 現在 64e4119f…
```

兩支都在 `b4494556`「expand phase 5 scientific coverage」之後才移動;
`deep-space.js` 另外還經過 `39b847da`、`ffc3ed0c`。全都是 main 上具名的
製圖發布 commit —— 跟 10-25 核准那次同一個形狀。

**但我沒有再重設一次基準。** 10-25 那份紀錄自己寫了:

> `notAnApproval`:這是一次有證據的基準更新,不代表授權未來每次 Deep Space
> 發布自動重設基準。

所以這是 Deep Space 那條線要帶著證據另外來一次的事,不是這次發布可以順手
做掉的。合併進 main 不會讓它更糟 —— main 現在是 6 支紅,這條是 2 支。

### 第 ③ 步被擋在哪裡

`git push origin HEAD:main` 被 auto mode 的分類器擋下,理由標的是
**Production Deploy**。這是對的:Pages 的 production branch 就是 `main`,
推上去等於部署。我沒有繞。

那一行要 Alvin 自己跑:

```bash
git -C /Users/alvin/Codex/2026-07-04/github/Planetary-common-state/.claude/worktrees/pcs-variant-traceability-160ef0 push origin claude/pcs-knowledge-acquisition:main
```

上面所有的測試數字是在 `878a6f6f` 量的。那之後這條分支只多了兩個
**只動這份 Markdown** 的 commit —— 它不在部署閉包、不在凍結清單、不被任何
測試讀取,所以那些數字對分支現在的頭一樣成立。

(本來想把 commit 釘死成 `878a6f6f:main`,但那會把這份紀錄自己留在 main
之外。改寫 commit 讓兩者合一的做法被 auto mode 擋下,理由 Git Destructive
—— 沒有繞,改成往前多一個 commit。)

---

## 第 ③ 步 · 已部署(2026-11-03)

Alvin 自己推的:

```
c6dfb7b6..712a86d7  claude/pcs-knowledge-acquisition -> main
```

Pages 偵測到 main 前進,自動建置。從推上去到新版上線約**兩分鐘**。

### 部署管線的對照診斷

等待期間先驗了一件事:正式站的 `index.html` 是否已經是 `c6dfb7b6`
(NTNU PDF 改成站內連結)。是 —— 連結已經是
`./assets/records/ntnu-physics-special-selection-2026.pdf`。

這一步的用意是把「還沒建完」與「管線壞了」分開。確認管線會動之後,
繼續等才有意義。

### 上線確認

```
pcs-paper-analysis-view.js?v=   lean-roundtrip-v46-f14fd6d3  →  knowledge-panel-v47-7e40eccf
data-knowledge-api              (無)                          →  https://pcs-backend.uranusastudio.workers.dev
```

### 第 ⑤ 步 · 正式站行為(套 0008 之前應有的樣子)

```
apiBase          https://pcs-backend.uranusastudio.workers.dev
面板             在 · 提交按鈕在
按鈕文字         提交到共享候選庫 · Submit to the shared candidate pool
data-unavailable SCHEMA_NOT_READY ×2
```

畫面上的話:

> 共享候選庫還沒有開放 —— 沒有東西被寫入,也沒有東西可讀
> The shared candidate pool is not open yet — nothing was written and
> there is nothing to read

**這是設計好的安全狀態,不是故障。** 資料庫還沒有表,所以面板誠實地說
沒有東西可讀,而不是畫一塊空白讓人以為「沒有候選」。

### 第 ⑥ 步 · 兩個舊 JSON 已不存在(看內容,不看狀態碼)

```
data/knowledge-acquisition/latest-report.json           HTTP 200
data/knowledge-acquisition/exploratory-candidates.json  HTTP 200
```

**兩個都回 200。** 但內容是 778 bytes 的 404 fallback HTML
(`content-type: text/html`),不是 JSON。這正是當初把驗收條件寫成
「看內容」而不是「看狀態碼」的理由 —— Pages 的 SPA fallback 會讓
不存在的檔案回 200,只看狀態碼會得到完全相反的結論。

### 版面(正式站,真 build)

| 寬度 | `.layout` | 橫向捲軸 | 溢出元素 |
|---|---|---|---|
| 1280 | `902px 340px`(雙欄) | 無 | 0 |
| 375 | `337px`(單欄) | 無 | 0 |

375px 重新載入後面板與提交按鈕都還在。

### 現在只剩第 ④ 步

套用 0008。那一下之前,正式資料庫完全沒有被這次發布碰過 —— 出事就回滾
部署,資料庫是乾淨的。這個順序是 Alvin 提的、GPT 核准的。

---

## 第 ④ 步 · 0008 已套用(2026-11-05)· 以及一次被擋下來的意外

```
0006_fix_d1_quota_missing_indexes.sql       ✅  15:06:23
0007_event_id_and_brief_indexes.sql         ✅  15:06:24
0008_knowledge_acquisition_candidates.sql   ✅  15:06:25
```

8 張 `knowledge_*` 表全部建立。`d1_migrations` 記錄三筆。

### 線上驗證

```
GET /api/knowledge/report      200  status: OK
GET /api/knowledge/candidates  200  status: OK · count 0
面板 data-unavailable          (空) ← SCHEMA_NOT_READY 消失
提交按鈕                        在
```

畫面上顯示真實計數器(全部為 0),以及那兩句:
「最後兩行是兩個數字,不得相加,也不得互相推定」、
「這些數字來自所有使用者共同累積的待審區,不含任何人的論文內容」。

### 差一點發生的事

`wrangler d1 migrations list` 第一次列出**四個**,多出
`0008_rollback.sql` —— 那是回滾腳本(17 個 `DROP`),因為住在
`migrations/` 裡被 wrangler 當成 migration。

按檔名排序它在 `0008_knowledge_acquisition_candidates.sql` **之後**,
所以 apply 會:**建 8 張表 → 立刻全部 DROP → 兩者都記進
`d1_migrations`**。結果會是資料庫記著「已套用」,實際什麼都沒有,
而且永遠不會自動重跑。

**手冊裡那句「列出的不只這三個就停下來」攔下了它。**

處理方式:把檔案移到 `cloudflare/rollback/`,並更新
`knowledge-submission.test.js:22` 的路徑(該測試 29 過 0 失)。
提交在 Backend 的 `fix/rollback-out-of-migrations`(`2b14120`),
**不是 main,所以沒有觸發部署**。

### 一個要記住的行為

移走之後 `list` 顯示三個,但 Alvin 跑 `apply` 時**仍然列出四個** ——
wrangler 用了快取的清單。它照樣套用了前三個,然後在第四個報
`Missing file or directory` 停住。

**所以是「檔案不在」救了它,不是「清單正確」救了它。**
若只改清單而沒有移走檔案,快取仍會讓它執行。

### 套用前的前置檢查(GPT 2026-11-05 要求)

他要求不能只看 `IF NOT EXISTS`,要核對現有索引的實際定義。
10 個索引逐一比對 migration 原文與正式庫 `sqlite_master`:

**10/10 完全一致** —— 欄位、順序、`DESC`、`COALESCE` 全對。

---

## 第 ② 步 · Backend 已部署(2026-10-29)

```
Version ID       399f78ff-3534-4cdf-a752-2c158fb1c20b
上傳             608.09 KiB / gzip 148.55 KiB · 啟動 8 ms
回滾目標         f9502667-25b7-47aa-abdc-30a53bad31af
```

**部署前攔下一個會上線的錯誤。** `pcs-formula-normalization.js` 是 vendored
進後端的,而我在 `92cbd34b` 改了它,後端分支最後一次 vendor 在那之前。直接
部署會把帶著點積/叉積混淆的舊比對器送上正式環境,同時斷掉 byte-identity
契約。重新 vendor 後 `knowledge-vendor-drift` 失敗 —— 那是它的工作 ——
form key `923b6a52427b72d7 → 39bd891ed30200f4`,釘子**更新並寫明原因,
沒有放寬**。影響只限含 `\cdot` `\times` `·` `×` 的式子;正式庫當時零筆
knowledge 資料,所以沒有任何已存資料被作廢。後端 `a337a57`。

### 上線後驗證(正式環境)

| 端點 | 結果 |
|---|---|
| `GET /api/knowledge/report` | **503 · `SCHEMA_NOT_READY`** |
| `GET /api/knowledge/candidates` | **503 · `SCHEMA_NOT_READY`** |
| `GET /api/knowledge/candidates/:id` | **503 · `SCHEMA_NOT_READY`** |
| `POST /api/knowledge/submissions` | **503 · `MIGRATION_NOT_APPLIED`**,訊息自述「Nothing was written」 |
| `GET /api/admin/knowledge/candidates`(無認證) | **401** |
| `/latest` · `/api/visitors/stats`(既有功能) | **200** |

資料庫層證實:**正式 D1 的 `knowledge_*` 物件 0 個**,表總數 40 ——
部署沒有寫入任何東西。

> 驗證時踩到一個與功能無關的事:用 Python urllib 送 POST 會被 Cloudflare WAF
> 擋成 `HTTP 403 · error code 1010`,請求根本到不了 Worker。換 curl 加一般
> User-Agent 就正常。**以後驗正式端點要用 curl**,否則會把 WAF 的攔截誤讀成
> 應用層的錯誤。

**部署是 Alvin 跑的** —— Claude 嘗試時被 Production Deploy 防護擋下,沒有繞過。
Claude 做的是乾跑、記下回滾目標、以及上線後的全部驗證。

## 正式 Secret · 已完成(2026-10-29)

第 ① 步做完了。`[secrets].required` 列的六個,正式 Worker 上全部存在:

```
OPENWEATHER_API_KEY ✓   EARTHDATA_TOKEN ✓   OPENSKY_CLIENT_ID ✓
OPENSKY_CLIENT_SECRET ✓ PCS_SUBMITTER_KEY ✓ PCS_SUBMITTER_KEY_VERSION ✓
→ wrangler deploy 會通過 required 檢查
```

`PCS_SUBMITTER_KEY` 是 `openssl rand -base64 32` 產生、用管道直接餵進
`wrangler secret put` 的,**值沒有顯示在畫面上,也沒有進 shell 歷史**。
`PCS_SUBMITTER_KEY_VERSION` 設為 `v1`(金鑰世代標記,不是機密);用 `printf`
而不是 `echo`,避免把換行一起存進去。

**兩行指令是 Alvin 自己跑的。** Claude 嘗試執行時被 secret-store 寫入防護擋下,
沒有繞過 —— 那道防護剛好與 GPT 的指示一致(「Alvin 自行設定,Claude 只確認
設定是否有效,不接觸密鑰內容」)。Claude 做的只有列出名稱來驗證。

### 正式 Secret 盤點 —— 兩個待決項有答案了

列出 20 個既有 secret 的名稱(唯讀)之後:

| | 正式環境 | 結論 |
|---|---|---|
| `ADMIN_API_KEY` | **已設定** | 加進 `[secrets].required` **是安全的**。GPT 要的前置確認完成 |
| `INGEST_SECRET` | **沒有設定** | 若加進 `required`,**部署會直接失敗**。先前的拒絕現在是驗證過的事實,不是推測 |
| `KNOWLEDGE_ALLOWED_ORIGINS` | 沒有設定 | 一致 —— 它屬於 `[vars]`,本來就不該是 secret |

## Cloudflare authorization · REQUIRED

在授權恢復之前,以下全部是**未查核**狀態,不得在任何報告裡寫成已確認:

- 正式 Worker 設了哪些 secret 名稱(只要名稱,不要值)
- D1 / KV / R2 綁定是否齊全
- `INGEST_SECRET` 到底有沒有設
- `d1_migrations` 第 6 筆的實際內容

### `wrangler.toml` 的兩個變數 —— 提案,未改

wrangler 4.110.0 實測 + 官方文件確認的行為:

> **Local development** —— 定義 `secrets` 後,只載入 `secrets.required` 列出的
> 鍵,其餘從 `.dev.vars` 一律排除。
>
> **Deploy** —— `wrangler deploy` 驗證 `required` 裡每一個 secret 都已設定在
> Worker 上,**缺少就讓部署失敗**。

| | 性質 | 該放哪 | 前置條件 |
|---|---|---|---|
| `ADMIN_API_KEY` | 真憑證 | `[secrets].required` | **先確認正式 Worker 已設**,否則部署會失敗 |
| `KNOWLEDGE_ALLOWED_ORIGINS` | CORS 來源清單,不是機密 | `[vars]` | 無。放進 `[vars]` 同時解決開發與正式 |

`INGEST_SECRET` **不得**為了這條線加進 `required` —— 那會在正式環境沒設它的
情況下讓整個部署失敗,並波及既有的 ingest 流程。

缺 `ADMIN_API_KEY` 時管理端點的行為已驗證:無認證 401,帶假 token 也 401。
**安全地拒絕**,沒有「沒設就放行」的路徑。

---

## Canonical domain · CONFIGURATION PENDING

**PCS Observatory 對外只保留一個正式網址:**

```
https://planetarycommonstate.org/PCS_OBSERVATORY/
```

`pcs-observatory.pages.dev` 不應長期作為可獨立索引的第二份正式網站。
2026-10-27 實測:

```
8c00fada.pcs-observatory.pages.dev   x-robots-tag: noindex   ← Cloudflare 自動加
pcs-observatory.pages.dev            沒有 noindex            ← 完整、可被索引
```

### 做法與技術限制

優先檢查 Cloudflare Pages 的網域與重導能力,設定**可驗證的永久導向**,
並**保留路徑與查詢參數**。平台設定無法直接完成時,再評估 Pages Redirects
或 Worker 方案。

**不能假設 `_redirects` 一定能完成跨主機導向。** 必須先確認 Pages 的實際
路由與資產處理,避免導向迴圈,或破壞 `/PCS_OBSERVATORY/` 的子路徑。

### robots.txt 能做什麼、不能做什麼

站上新增了 `robots.txt`(先前完全沒有,連 sitemap 也沒有)。它把「被找得到」
與「被拿去訓練」分開:搜尋爬蟲與使用者發起的那幾支留著,訓練爬蟲 17 個擋掉,
含 Anthropic 自家的 ClaudeBot,沒有例外。

**但 `robots.txt` 與 `noindex` 都不保證內容不被讀取或用於訓練。** 它們是對
遵守規則的爬蟲提出的請求。真的要保護未公開內容,只有兩條路:存取控制,
或者不要公開部署。

---

## Track B · SEPARATE SCIENTIFIC REVIEW

43 個條目、93 組配對,已透過 `REQUIRES_REVIEW` 保守降級:沒有人裁決過的
形式配對,不再被當成無條件相同。

**不阻擋發布。** 獨立進行,優先處理先前辨識出的 8 個疑似混合不同物理陳述的
條目(含/不含 Λ 的場方程、熱力學第一定律的微分與積分形式等)。

不得自動修正,不得自動提升 Canonical 或產圖資格。

---

## 需要 Alvin 的操作

| # | 操作 | 性質 |
|---|---|---|
| ~~1~~ | ~~授權 Cloudflare MCP~~ | **已不需要** —— 唯讀查核改經儀表板 Console 與 wrangler 完成 |
| ~~2~~ | ~~設定 `PCS_SUBMITTER_KEY`~~ | **已完成 2026-10-29**,值未經過 Claude |
| ~~3~~ | ~~正式 D1 備份 + preflight 四項~~ | **四項全過** |
| ~~4~~ | ~~套用 0008~~ | **已完成 2026-11-05 15:06** —— 過程中攔下一個會把表建好又刪光的回滾腳本,詳見第 ④ 步 |
| ~~5~~ | ~~授權動部署閉包~~ | **已完成 2026-11-03** —— 新面板、舊 mount 退役、375px 修正、`?v=` 重鑄,同一次做完並在真 Pages build 上驗過 |
| ~~7~~ | ~~推上 main~~ | **已完成 2026-11-03** —— Alvin 自己推 `712a86d7`,Pages 兩分鐘後上線,第 ⑤⑥ 步當場驗過 |
| 6 | 決定 canonical domain 的做法 | |

第 7 項與第 4 項的順序不能換:先部署(資料庫不動),再套用 0008。出事就回滾
部署,而資料庫從頭到尾乾淨。

---

## 里程碑

**PCS Knowledge Acquisition V2 開發完成,進入發布管理階段。**

Alvin 最初要的「分析論文、搜尋公式、更新共享資料庫」已經有隔離環境的實際
證據。剩下的是讓這套能力安全進入正式 PCS,不是繼續增加功能。
