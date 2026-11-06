# PCS Knowledge Acquisition V2 — 最終驗收

> MODE: IMPLEMENT + TEST + VERIFY
> 未部署 · 未對正式 D1 執行任何寫入 · 未推送 main · 未碰 Deep Space · 未重鑄部署 token
> 正式 D1 只做過 `SELECT`,逐筆回報的 `rows_written` 皆為 0

## 結論

| 階段 | 判定 | 一句話 |
|---|---|---|
| **PHASE 1** Git 安全與推送 | **PASS(Backend)/ BLOCKED(Observatory)** | Backend 已推;Observatory 因 Cloudflare Pages 會為任何分支建**公開可讀**的 preview 而停住 |
| **PHASE 2** Backend API + 隔離 D1 | **PASS** | 真 workerd + 真 D1,兩使用者、併發、限流、去重、失敗回應全部實測 |
| **PHASE 3** UI + 端到端驗收 | **PASS(開發環境)** | 真瀏覽器、兩個分頁、隔離 Backend 走完 Analysis → Search → Database → Reuse |

**Analysis → Search → Database → Reuse 是否真的接通了:是**,在隔離環境裡,有真實寫入與讀回證據(§3)。

**是否具備正式上線條件:否。** 三件事還沒做,而且其中一件不是我能做的(§6)。

---

## 1 · PHASE 1 · Git 安全與推送

### 1.1 基準與結果

| | Backend | Observatory |
|---|---|---|
| Repo | `-PCS-Backend` | `Planetary-common-state` |
| 分支 | `claude/knowledge-acquisition-v2` | `claude/pcs-knowledge-acquisition` |
| 指令預期 HEAD | `3aab45b` | `4c4c303f` |
| 實際 HEAD | **`9747b3f`** | 見 §5 |
| 推送 | **已推** | **未推** |
| `main` | `e2b6de6`,未動 | 未動 |

HEAD 與指令預期不同,是因為指令本身要求的兩項修正各自產生一個新 commit(不改寫歷史):

```
e2b6de6  baseline
3aab45b  feat(knowledge): 公開提交服務
217fc79  fix: vendor manifest 不再記本機絕對路徑
9747b3f  fix: 正式庫早就有 migrations 表,而我那張在說謊
```

### 1.2 絕對路徑(已修)

`vendor-manifest.json` 原本記了 `/Users/alvin/...`。現在記一個標籤 `Planetary-common-state/PCS_OBSERVATORY`。

**單純刪掉那個欄位會把 drift 檢查悄悄關掉** —— 它原本就是從那裡找 Observatory 的,而一個會跳過的檢查比沒有檢查更糟。解析改到執行時(`PCS_OBSERVATORY_DIR` → 兄弟目錄 → 跳過並說出要設什麼)。

驗證不是讀程式碼推論:指向真 checkout 時 10/10 全跑;**故意在 vendored 檔案注入一行,套件變紅;還原後恢復**。另加兩支守衛測試:manifest 不得含絕對路徑或家目錄;解析成功時必須落在真的 Observatory 上(五支模組都在)。

### 1.3 OpenAlex mailto(保留)

照使用者決定保留,且**沒有擴散** —— Backend 整個目錄 grep 不到任何 email。全分支重掃無金鑰、無 token、無私鑰。

### 1.4 Backend GitHub Actions

```
deploy-cloudflare-worker.yml   on.push.branches: [main] + paths: cloudflare/**
ingest-copernicus-marine.yml   workflow_dispatch + schedule
ingest-worldpop-population.yml workflow_dispatch
```

推分支後查證:最近五筆 run 全是 `main` 上的排程 ingest,最新一筆**早於**我的推送時間。deploy workflow 未觸發。Worker 最新部署時間仍是 2026-09-09。

### 1.5 Observatory Cloudflare Pages(BLOCKED 的原因)

查到的事實,四項都有答案:

| 問題 | 答案 | 依據 |
|---|---|---|
| Production branch | **`main`** | 所有 Production deployment 都標 `main` |
| 非生產分支會自動建 Preview? | **會** | `claude/gpt-document-integration-ec7802` 有 5 個 Preview deployment |
| Preview 公開可存取? | **是,無任何驗證** | 匿名 `curl` 打既有 preview URL → **HTTP 200 + 完整頁面** |
| 能否排除本分支的 Preview? | 技術上可以(Pages branch control),但 `wrangler pages` 沒有改專案設定的指令 |

專案 `pcs-observatory`,Git Provider = Yes,網域含 `planetarycommonstate.org`。

推那條分支會產生一個**公開可讀**的 preview,內含 paper analysis、Lean、MPLI、探索性視圖與全部設計文件。這不符合「不得公開未授權研究內容」,所以停住。改 Pages 專案設定不在授權範圍內,也不是我該代為決定的事。

---

## 2 · PHASE 2 · Backend API + 隔離 D1

### 2.1 正式 D1 唯讀檢查:發現三件與程式不符的事

**正式庫有一張 `d1_migrations` 表**(wrangler 自己的),repo 裡沒有,`wrangler.toml` 也沒設 `migrations_dir` —— 所以從程式讀是看不到的。它記了 6 筆:

```
1  0001_pcs_retrospective.sql                     2026-07-22
2  0002_pcs_intelligence_layers.sql               2026-07-22
3  0003_phase64_evidence_readiness.sql            2026-07-22
4  0004_phase64_brief_metadata_classification.sql 2026-07-22
5  0005_phase71_historical_reconstruction.sql     2026-07-22
6  0006_observation_timeline_frames.sql           2026-08-26   ← repo 裡沒有這個檔案
```

1. **第 6 筆的檔名在整個 backend git 歷史裡都不存在**,但它的產物 `history_frames` 表在正式庫裡。
2. **repo 自己的 `0006` / `0007` 已經套用了** —— 那 10 個索引全部存在於正式庫 —— 但**沒有被記錄**,因為它們是用 `d1 execute --file` 套的,那個方式不留紀錄。
3. 正式庫還有 9 張不在 `schema.sql` 裡的表(`pcs_forecasts`、`pcs_indicators`、`pcs_models`、`pcs_residuals`、`pcs_state`、`projects`、`visitors`、`visitor_stats`、`history_frames`)。**正式庫 ≠ repo schema。**

`knowledge_*` 與任何 schema version 表:**0 張**,所以 0008 尚未套用到正式庫。

### 2.2 我的 0008 有一段是錯的(已修)

初版建了 `pcs_schema_version` 並補登 0001–0007。那在正式庫上是**假的**:它會聲稱「版本 6 = `0006_fix_d1_quota_missing_indexes.sql`」,而正式庫的 #6 是另一個檔案。而且它重複了一張已經存在的權威表。

**版本表裡的假陳述比沒有版本表更糟,因為下一個人會相信它。**

改成 `knowledge_schema_version`,只宣告自己這一筆,並在註解與 note 欄位裡寫明 `d1_migrations` 才是 0001–0007 的權威、且它與 repo 不一致。回滾一併移除它,**不碰 `d1_migrations`** —— 有一支測試把一筆 `d1_migrations` 列擺進去,斷言回滾後它還在。

### 2.3 隔離環境的實測

真 `wrangler dev --local`(workerd + 本機 D1 binding + 測試 secret),全程不碰正式環境。

| 項目 | 結果 |
|---|---|
| 0008 套用 | 8 張表、11 個索引 |
| CHECK 實測 | `grants_figure_authorization = 1` → `CHECK constraint failed`;`verified_by_human` 同 |
| UNIQUE 實測 | 重複 `(candidate, document, span, page)` → `UNIQUE constraint failed` |
| EXPLAIN(6 條查詢) | **全部 `SEARCH USING INDEX`,沒有一條 `SCAN`** |
| 回滾演練(完整 schema 上) | 表 38 → 31;`knowledge_*` 7 → 0;`pcs_variables`/`pcs_sources`/`pcs_regions` 一行不變 |
| 回滾演練(有資料) | 24 筆候選 → 0,備份先匯出 |

**原子限流 —— 最強的那個證據:**

10 個併發請求送同一條式子,回傳的 `repeats` 是 **1,2,3,4,5,6,7,8,9,10 —— 每個整數恰好出現一次**。沒有遺失、沒有重複。前 3 個通過(上限 3),後 7 個以 `REPEATED_SUBMISSION` 被拒。資料庫事後只有 **1 條候選、1 筆來源**。

| 失敗案例 | 實測結果 |
|---|---|
| 每小時上限(20) | 第 21、22 次 → `429` + `scope: SUBMITTER` + `Retry-After: 1105` |
| 全站上限 | → `429` + `scope: SITE`,且 per-submitter 計數器**一次都沒被動** |
| 超大 payload | 374,691 bytes → `413`,**body 未被解析**(測試故意送不可解析的 body:順序錯了會得到 `MALFORMED_BODY`) |
| 重複提交 | `EXISTING_UNCHANGED`,候選與來源都不增加 |
| 冪等重放 | 回原本的 `candidateId`,不新增列,**不耗額度** |
| 缺 idempotency-key | `BAD_REQUEST` / `MISSING_IDEMPOTENCY_KEY` |
| 壞 installId | `BAD_REQUEST` / `INVALID_INSTALL_ID` |
| schema 缺失 | 三個端點全部 `503 SCHEMA_NOT_READY` / `MIGRATION_NOT_APPLIED` |
| 缺 HMAC 密鑰 | `503 IDENTITY_KEY_MISSING`,**不退回不加鹽的雜湊** |
| 管理無 token / 錯 token / 對 token | `401` / `401` / `200` |
| 非核准 Origin | 不回 `access-control-allow-origin` |

**隱私:** 整庫 dump 搜不到 `MUST NEVER BE STORED`、`private`、`epr.pdf`、`a@example.com`、原始 `install-userA`。

### 2.4 這一輪抓到自己兩個測試方法上的錯

**第一個,我一度交出了一個空的證據。** 我先前報告「管理端點 401 通過」,但當時 `ADMIN_API_KEY` **根本沒有進到 Worker** —— 它回 401 是因為完全沒設 admin key,不是因為 token 比對失敗。那個測試什麼都沒測到。

原因是我在 `wrangler.toml` 的 `[secrets]` 下加了一個 `knowledge = [...]` 鍵,wrangler 拒絕它(`Unexpected fields found in secrets field`),而**後果不是大聲失敗,是 `.dev.vars` 整份停止注入**。改用它支援的 `required` 欄位後重測,正確 token 200、錯誤 token 401 —— 這次才是真的在測比較。

**第二個,`crypto.subtle.timingSafeEqual` 在 Node 不存在**(那是 Workers 對 WebCrypto 的擴充)。我第一版 `admin.js` 用了它,結果在 `node --test` 下那支安全函式一打就 `TypeError`。改成手寫常數時間比較。**一個只能在生產環境跑的安全函式,等於一個沒被測過的安全函式。**

---

## 3 · PHASE 3 · UI + 真瀏覽器端到端

### 3.1 先修掉一個會洩漏的機制

原本 Paper Analysis 掛的是 `pcs-knowledge-report-mount.js`,它讀
`./data/knowledge-acquisition/latest-report.json` —— **一個提交進版本庫、由靜態主機
服務給每一位訪客的單一檔案,而且裡面有 `documentId` 與 `expression`。**

今天那個檔案裡只有 DEMO 資料,所以今天沒有洩漏。但機制本身是:**任何一次真實分析
寫進那個路徑,那個人正在讀的論文與擷取到的式子就變成全站公開內容。** 它還有第二個
毛病:A 剛跑完,B 打開頁面看到的是 A 的報告,並且會合理地以為那是自己的。

報告因此拆成兩種,範圍寫在 DOM 屬性上,永遠不混:

```
SHARED   ← GET /api/knowledge/report   只有數字,沒有任何一條式子、沒有 documentId
SESSION  ← sessionStorage              只在這個分頁;白名單過濾;離開就沒了
```

**共享的沒有內容,有內容的不共享。** 另有一道執行時檢查
(`sharedReportIsContentFree`):若後端哪天開始回傳 `documentId` / `expression` /
`installId` 等欄位,面板**整塊不畫**並說明原因,而不是小心地畫出來 —— 畫出來等於
替一次洩漏背書。

### 3.2 真瀏覽器、兩個分頁、隔離 Backend

靜態站 `127.0.0.1:8788`,隔離 Worker `127.0.0.1:8787`,兩個獨立分頁(各自的 sessionStorage)。

**User A**(真實跨來源 `POST`,`HTTP 201`):

```
PCS-CAND-000001  NEW   F = m a                      figure: false
PCS-CAND-000002  NEW   \nabla \cdot \mathbf{B} = 0  figure: false
droppedFields: ["notes","passage"]        authorization.scientificFigure: false
```

A 的面板:共享 2 / 待審 2 / 可探索 2 / **已授權產圖 0**;本次分析新發現 2;
兩張卡片的標籤都是**第一個子元素**、`data-isolated="true"`、產圖 false、探索 true;
DOM 裡搜不到 `MUST NOT BE STORED` 或 `private note`。

**User B**(另一個分頁,`HTTP 201`):

```
PCS-CAND-000001  EXISTING_SOURCE_LINKED  F = m a   review: CONSISTENT_MATCH_CANDIDATE
PCS-CAND-000003  NEW                     p = m v
```

B 的面板:共享 3 / 待審 3 / 可探索 3 / **已授權產圖 0**;
**B 的「本次分析」是空的**(「這個工作階段還沒有跑過分析」)—— A 的工作階段沒有外洩;
`PCS-CAND-000001` 顯示**兩筆來源**:A 的 EPR(式號級)與 B 的 Principia(章節級),
章節級那筆附上「指得出出處,指不出哪一式」。全部 `PENDING_HUMAN_REVIEW`、產圖全 false。

**這就是 Analysis → Search → Database → Reuse 真正接通的證據:B 檢索到了 A 的提交,
而且是關聯來源而不是重複新增。**

### 3.3 失敗案例(真瀏覽器)

| 案例 | 結果 |
|---|---|
| 學術搜尋失敗 | `TIMEOUT` 可見,證據等級 `NOT_DECLARED` 逐條顯示 —— 不是留白 |
| 寫入失敗後 UI 不得宣稱成功 | 警告排在數字**之前**(`persistWarningBeforeNumbers: true`),文字為「下面的項目沒有被保存」 |
| Backend 不可用 | 面板仍然畫出來;共享區說「讀不到」並帶 `data-unavailable="Failed to fetch"`;**連一個 0 的列都不畫** |

### 3.4 在真瀏覽器裡抓到一個我自己的 bug

Worker 停掉後,**預覽區顯示「沒有人提交過」** —— 但真正的原因是「讀不到」。
`loadCandidates` 特意回傳 reason 來區分這兩件事,而我在掛載層用 `: []` 把它丟掉了。
這正是我整輪都在防的那一類混淆,只是換了個位置。

已修:reason 一路傳到視圖,讀不到時說讀不到,而且**不宣告任何候選數,連 0 都不行**。
加了兩支測試(視圖層與掛載層),並回到瀏覽器確認修好。

---

## 4 · 科學閘門(逐條)

| 要求 | 實測 |
|---|---|
| 待審候選可供**明確標示**的探索性分析 | 標籤是卡片第一個元素;`mustLabel: true`;`data-isolated="true"` |
| Canonical 不得被公開提交修改 | 公開端點完全沒有寫 canonical 的路徑;審查端點那三個欄位不在 UPDATE 裡 |
| `verifiedByHuman` 不得自動變 true | `CHECK (verified_by_human = 0)`,實測 SQL 錯誤 |
| `grantsFigureAuthorization` 保持 false | `CHECK (= 0)`,實測 SQL 錯誤;每次提交回應都明說 false |
| 正式產圖維持獨立閘門 | `FIGURE_AUTHORISING_STATUS = ["CANONICAL_VERIFIED"]` 未動 |
| 不得自動合併 | 候選入庫走 `adjudicateEntryPair`(`mayAutoMerge()` 恆 false);`store.js` 有一條斷言禁止出現 `mayMerge` |

**人工審查的實測**,一筆 `ACCEPT_AS_REVIEWED` 之後:

```
state = REVIEWED_ACCEPTED        note = 核對過 EPR p.3 式(2),式子與定位相符
verified = False   figure = False   canonical = False   figure 資格 = False
```

無理由 → `REASON_REQUIRED`;`MAKE_CANONICAL` → `INVALID_DECISION`。
**審查記錄一個人的判斷,不授予任何資格。**

---

## 5 · 測試數量與新增失敗

| 範圍 | 基準 | 現在 | 新增失敗 |
|---|---|---|---|
| Backend `node --test test/*.test.js` | `e2b6de6` 220 · pass 219 · **fail 1** | 269 · pass 268 · **fail 1** | **0** |
| Observatory `node --test` | 3604 · pass 3601 · **fail 2** | 3643 · pass 3641 · **fail 2** | **0** |

既有失敗照實列出,沒有為求全綠改動不相關測試:

- Backend:`test/intelligence-layers.test.js:222`(daily brief 12 筆 vs 10)——
  在 `e2b6de6` 開 detached worktree 單獨跑過,基準就有。
- Observatory:`deep-space-full-orbit.test.js:7`、`virgo-cluster.test.js:19` ——
  Deep Space 自己的,基準就有,我沒有碰那條線。

### 5.1 一度出現 5 個新失敗,以及為什麼不是用放寬守衛解決的

把新模組接進 `paper-analysis.html` 之後,凍結資產與部署閉包守衛開火,新增 5 個失敗。
追到根因:**那個開發版頁面被當成第 25 個頁面掃到了**(`pages: 25, expected 24`),
而新模組因此被算進「頁面可執行但不在閉包內」。

要正當納入,必須把它們放進閉包或 `OFF_GRAPH`,而 `OFF_GRAPH` 的檔案「each off-graph
file is a root, and its closure comes with it」—— 會動到 digest,也就是**重鑄部署
token**,那是這份指令明文禁止的。

所以處理方式是:**把 `paper-analysis.html` 還原到已提交狀態**,開發版留在
`/tmp/pcs-dev-page/`(repo 外,且 `*.local.html` 已進 `.gitignore`)。守衛回到 32/32,
全套回到基準的 2 個失敗。

**代價要說清楚:§3.1 那個會洩漏的機制,目前仍然掛在正式頁面上。** 修好的程式在分支
上、測過了、在真瀏覽器裡跑過了,但把它接上正式頁面會動到部署閉包,需要你核准。
這是 §6 的第 3 項。

---

## 6 · 正式上線前還需要使用者核准的事

| # | 項目 | 性質 |
|---|---|---|
| 1 | **設 `PCS_SUBMITTER_KEY` / `PCS_SUBMITTER_KEY_VERSION`** | 你自己設,我不碰任何憑證 |
| 2 | **對正式 D1 套用 0008** | 不可逆 |
| 3 | **把 `pcs-knowledge-panel-mount.js` 接上 `paper-analysis.html`** | 會動到部署閉包 → 需要重新 stamp `?v=` 與重鑄部署 token |
| 4 | merge 到 `main`(= 自動部署 Worker) | 會動到線上 |
| 5 | `wrangler.toml` 加 `nodejs_compat` | 已查 `src/` 無任何程式分支判斷 `process`/`Buffer`/`require`,故為純增加 |
| 6 | Observatory 分支推送 | 需先處理 Pages 的公開 preview(§1.5) |
| 7 | CORS 核准來源清單的最終內容 | 目前預設只有 `https://planetarycommonstate.org` |
| 8 | 既有 migration `0003` 不冪等要不要修 | 既有程式,不在本輪範圍 |
| 9 | 既有三份 `adminAllowed()` 是否收斂 | 既有重構,預設不做 |
| 10 | 是否加 Cloudflare 原生 rate-limit binding 當第二層 | 需確認不觸及付費 |

---

## 7 · 已知限制(不是待辦,是這套東西現在的真實能力邊界)

**限流能宣稱與不能宣稱的:**

- 全站窗口**是**嚴格全域限制,每次遞增原子,被告知在額度內的請求在它自己 commit
  的瞬間確實在額度內。§2.3 的 1–10 全出現一次是這件事的直接證據。
- 計數器算的是**嘗試**,不是成功寫入。D1 沒有互動式交易,被拒的嘗試無法回退遞增。
  對限流器是對的方向(fail closed),但**它不是已存候選數,不得當成那個報**。
- 固定窗口不是滑動窗口,跨窗邊界短時間最壞可達名目上限的 2 倍。
- **`installId` 不是人。** 清掉瀏覽器資料就換一個身分,所以 per-submitter 計數是
  減速丘。真正的天花板是全站窗口。
- 真正擋住重複寫入的是 UNIQUE 約束,不是計數器。計數器擋量,UNIQUE 擋重複。

**其他:**

- 隔離測試用的是 `wrangler dev --local` 的 D1(miniflare 的 SQLite,與正式同引擎),
  **不是正式 D1**。它重現了 SQL 語意與約束,沒有重現 D1 的網路行為、row-read 計費
  與真正的平行度。§2.3 的併發是真 HTTP 併發,不是負載測試。
- 共享的**候選清單**本來就會公開式子與定位(那是共享候選庫的目的)。
  `sharedReportIsContentFree` 守的是**報告**端點,那一支只有數字。
  原文、筆記、檔名、email 兩者都沒有。
- `/api/knowledge/report` 的 24 小時彙總查詢仍有一個 `TEMP B-TREE FOR GROUP BY`。
  範圍是 24 小時窗口、分組基數 2–3,加索引不會消掉它 —— 有意識接受,不是漏掉。
- 「正式網站驗收」仍未做,因為它需要部署,而部署沒有被授權。
- 提交按鈕尚未接到 Paper Analysis 的分析流程上;§3.2 的提交是在頁面環境裡用
  `fetch` 發出的真實跨來源請求,也就是那個按鈕將來要做的事。

---

## 8 · 一句話

所有使用者都能提交公式,PCS 會持續累積並可用於**標示清楚的**探索性分析;
正式科學產圖的那道門一寸都沒有被碰到 —— 因為那道門現在是資料庫的
`CHECK (… = 0)`,不是一句承諾。

而上線前還缺的那三件事,兩件需要你的憑證與核准,一件需要動部署閉包。
在那之前,**這套東西還沒有正式上線條件**。
