# PCS Knowledge V2 — Step 3 開發版 UI 驗收

> 2026-10-27 · 隔離環境(本機 wrangler dev + 本機 D1 + 測試 secret)· 真瀏覽器
> 正式環境未動:未部署、未套正式 migration、未推 main、未重鑄部署 token

## 回報的七項

| | 判定 | |
|---|---|---|
| 1 CSS / Desktop / Mobile | **面板 PASS · 宿主頁面 FAIL(既有)** | 面板在 375px 零個元素溢出;`paper-analysis.html` 本身在同寬度下文字重疊,正式頁同樣如此 |
| 2 科學判定標籤 | **PASS** | 四種判定各有自己的句子,測試禁止它們互相代替 |
| 3 錯誤狀態 | **部分 PASS** | 七種全部有畫面與測試;其中五種在真瀏覽器裡實跑,限流與被拒絕只有單元測試 |
| 4 隱私與安全 | **PASS** | 送出前 0 個後端請求;共享彙總與 `/report` 零個禁止欄位;B 看不到 A 的工作階段 |
| 5 真瀏覽器 E2E | **PASS** | User A 新建、User B 關聯同一候選、D1 直查核對 |
| 6 新增回歸失敗 | **0** | 3702 tests · fail 2 · 兩支都是 Deep Space 基準既有 |
| 7 正式接入前還缺什麼 | 見最後一節 | 三項需要你核准的操作,加一項頁面層的工作 |

---

## 這一輪抓到的最嚴重的一件事

**提交控制器在瀏覽器裡從來沒有能運作過,而它的 18 個測試全部通過。**

`pcs-submit-controller.js` 匯入 `pcs-public-submission.mjs`,而後者第一行是

```js
import { createHash } from "node:crypto";
```

ESM 的頂層 import 會在模組求值**之前**解析。所以那一行讓整支模組在瀏覽器裡
載不進來 —— 不是「呼叫到那個函式才壞」,是整條 import 鏈在頁面載入時就斷掉。
控制器的測試在 Node 裡跑,`node:crypto` 解析得到,於是 18 個測試全綠。

那些測試證明的是「這段邏輯對」,不是「這段邏輯在它要跑的地方跑得起來」。
這跟先前 `crypto.subtle.timingSafeEqual` 那次是同一個形狀,只是方向相反:
一個只在生產環境存在,一個只在測試環境存在。

**修法:** `createHash` 只被 `submitterId()` 用到,而那個函式在產品程式裡
**沒有任何一處呼叫** —— 後端用自己的 `src/knowledge/identity.js`(HMAC + Web
Crypto,帶 salt_version),那份註解還明寫它刻意不用這一支。所以:

- `submitterId()` 搬到 `pcs-public-submission-id.mjs`(Node 專用)
- `Buffer.byteLength(x, "utf8")` 換成 `new TextEncoder().encode(x).length`
  —— 同樣的 UTF-8 位元組數,但瀏覽器與 Worker 都有
- 共用模組因此在瀏覽器、Node、Worker 三邊都載得進來
- 後端 vendored 副本已同步重新產生,byte-identical 契約沒有斷

後端測試 269 / fail 1,那一個是基準就有的日報項目數,與此無關。

---

## 1 · 面板視覺

做完的:

- **長 LaTeX 不再撐破版面。** `\oint_S\mathbf{E}\cdot d\mathbf{A}=Q/\varepsilon_0`
  在斷行規則眼裡是一個「字」,沒有空格可斷。`.kp-expression` 先前漏了
  `overflow-wrap`,現在所有裝公式的容器都是 `anywhere` + `min-width: 0`。
- 斷點從單一 30rem 改成 **48rem + 30rem 兩層**。Paper Analysis 的欄位在平板
  直向就只剩一欄寬,數字與標籤在那個寬度已經開始擠。
- 可信度差別不靠顏色:待審卡片用虛線邊框與縮排,單色列印下仍然認得出來。

量到的(375 × 812,真瀏覽器):

```
viewport 375 · scrollWidth 375 · 橫向捲軸 無 · .kp-panel 底下溢出元素 0
```

**沒有做、而且不是我造成的:** `paper-analysis.html` 本身在 375px 下文字重疊。
我在**正式頁**(未接新面板)上用同一個寬度複驗過,重疊同樣存在 —— 那一頁
從來沒有為手機排過版。修它要動部署閉包內的檔案,屬於 Step 4。

這一項因此**不寫成 PASS**:面板是乾淨的,它所在的那一頁不是。

---

## 2 · 科學判定

四種判定,四句話,測試斷言「四種情況不得畫出相同的句子」:

| | 畫面上說的 |
|---|---|
| `STRING_IDENTICAL` | 與資料庫裡的某一式逐字相同 |
| `EQUIVALENT_UNDER_CONDITION` | 在一個明確寫出的條件下才是同一個陳述 |
| `REQUIRES_REVIEW` | 這個條目整體的身分尚未裁決 —— 沒有人比對過它收錄的各種形式 |
| `UNDECIDABLE` | 目前判不出等價關係 —— 這是 PCS 的能力邊界,不是結論 |

重點不是標籤本身,是**順序**。形式層級(精確的那件事)照常說「逐字相同」,
但只要條目身分不是無條件的,緊接著就是一句

> 形式相同不等於這個條目收錄的所有形式彼此等價

它有自己的行,不是 hover 才看得到的小字 —— 那句話正是讀者會自己補上的
那一句,所以畫面要先把它否掉。同時列出對上的是哪一式、還有哪幾式沒裁決。

---

## 3 · 七種狀態

| | 畫面 | 真瀏覽器實跑 |
|---|---|---|
| Loading | ✓ | ✓ |
| Empty | ✓ | ✓ |
| Backend unavailable | ✓ | ✓(停掉 Worker) |
| Schema not ready | ✓ | ✓(丟掉知識庫的表) |
| Rate limited | ✓ | ✗ 只有單元測試 |
| Submission rejected | ✓ | ✗ 只有單元測試 |
| Submission successful | ✓ | ✓ |

**補了一個缺口:Loading 先前根本不存在。** 掛載是 await 完才畫,所以慢的
後端換來一塊空白 —— 而空白與「待審區沒有候選」在畫面上是同一個東西。

**讀不到(Worker 停掉):**

```
.kp-unavailable × 2 · 說「讀不到」· 不說「沒有人提交過」
候選數字:一個都沒有畫,連 0 都沒有
```

**還沒開放(表被丟掉):**

```
.kp-not-ready × 2 · 說「還沒有開放」· 不說「讀不到」· reasons: SCHEMA_NOT_READY ×2
```

這兩種分開,是因為它們對使用者的意思相反:一個重試沒有用,一個重試可能
就好了。寫成同一句,人只會一直按重新整理。

途中修掉我自己的兩個缺口:

- 我本來把 `HTTP 503` 當成「還沒開放」。**那是猜的** —— 代理、CDN、重啟中的
  Worker 都會回 503。能分辨的資訊在回應主體的 `status` 欄位裡,而
  `loadSharedReport` 在讀它之前就丟掉了。修在源頭。
- 同一個 bug 在 `loadCandidates` 也有,而且後果更明顯:面板的兩半讀兩個端點,
  只修一半的話,同一次故障會在同一個畫面上出現「還沒有開放」加「讀不到」
  兩句互相矛盾的話,而讀的人沒辦法知道哪一句是真的。

**提交失敗的那一路(真瀏覽器,Worker 已停):**

```
outcome          UNAVAILABLE
畫面             送不出去 —— 這是「連不上」,不是「被拒絕」,也不是「已送出」
宣稱已接受?     否
工作階段報告     newCandidates 0 · persistError "Failed to fetch"
原文進 sessionStorage?  否
```

---

## 4 · 隱私與安全

提交按鈕是**兩段式,而且第一段不可略過**:

```
第一次按 → 只顯示將要送出什麼、什麼留在這台機器上,不發任何請求
第二次按 → 真的送出
```

真瀏覽器量到的:

```
stage              CONFIRM
會送出             DT/Dt = \kappa \nabla^2 T + Q_T
定位精度           EQUATION_NUMBER
不會送出(3)       passage · claim text · voice/modality reading
此刻對後端的提交請求數   0
```

最後一行是這一段的重點。`withheld` 如果只在送出之後才出現,它就不是一個
承諾,是一份事後通知。

其餘:

- 共享彙總區塊**沒有**式子、沒有 documentId
- `/api/knowledge/report` 的回應跑過禁止欄位掃描:**零個**
  (`expression`/`documentId`/`spanId`/`passage`/`submitterId`/`installId`)
- B 的分頁:`sessionStorage` 是空的,畫面說「這個工作階段還沒有跑過分析」
- 式子只出現在**待審預覽卡**上,而那正是它該帶來源與定位的地方
- 預覽卡:標籤是第一個元素、兩個資格分開兩行、產圖欄位 `不可以`
- D1 直查:`verified_by_human 0 · grants_figure_authorization 0 · is_canonical 0`
- D1 直查原文:`0` 筆命中

---

## 5 · 真瀏覽器 E2E

隔離 Worker(127.0.0.1:8787)+ 本機 D1,靜態站 127.0.0.1:8080,兩個獨立分頁。

**User A** — 提交 Boussinesq 溫度輸運式,帶式號:

```
outcome ACCEPTED · admission NEW · candidateId PCS-CAND-000001
locatorPrecision EQUATION_NUMBER
共享候選 1 · 已授權產圖 0
```

D1 直查那一列:

```
expression        DT/Dt = \kappa \nabla^2 T + Q_T
normalised_form   dt/dt=κ∇^2t+q_t
review_state      PENDING_HUMAN_REVIEW
verified_by_human 0 · grants_figure_authorization 0 · is_canonical 0
來源              doi:10.5281/zenodo.pcs-ns-t01 · page 3
```

**page 3 有進去**,而那正是先前修掉的那個 bug:`analysePassage` 收了 `page`
然後丟掉,頁碼只活在 `spanId` 字串裡。現在由呼叫端傳入。

**User B** — 另一個分頁、另一份文件、同一條式子、**不填式號**:

```
locatorPrecision EXISTING → PAGE          (證據階梯按實際證據降級)
outcome ACCEPTED · admission EXISTING_SOURCE_LINKED
candidateId PCS-CAND-000001               (同一筆,沒有新建)
共享候選 仍然 1
來源 2 筆:
  doi:10.5281/zenodo.pcs-ns-t01     · p.3  · user_asserted:…:3:1
  doi:10.1017/pcs-boussinesq-review · p.17 · user_asserted:…:17:1
```

跨使用者重用成立,去重成立,而 B 全程看不到 A 的工作階段內容。

---

## 6 · 測試

```
Observatory  3702 tests · pass 3699 · fail 2 · skipped 1
fail 2 = deep-space-full-orbit.test.js · virgo-cluster.test.js(基準既有)
新增回歸失敗 0

Backend      269 tests · fail 1(基準既有的日報項目數)
```

中途有 4 個失敗需要說明,因為它們看起來像我造成的,**而它們的成因值得記下**:

閉包守衛(`dependency-closure` / `deployment-closure-coverage`)全部變紅。
成因是守衛用 `readdirSync(".")` 盤點工作目錄,而我的開發版頁面
`paper-analysis.local.html` 被算成第 25 個頁面。那個檔案被 `.gitignore` 擋在
版控外,**永遠不會被部署**,所以 CI 與其他檢出不受影響 —— 把它移開,守衛
立刻 24/24 全綠。

我沒有靠「記得測試前先刪掉它」解決,而是讓守衛不盤點它:新增
`isDeployablePage()`,三處共用。理由寫在那個函式旁邊 —— 一個因為永遠不可能
上線的檔案而變紅的守衛,最糟的不是它是假的,是它**訓練人忽略守衛**。

---

## 7 · 正式接入前還缺什麼

### 需要你核准的三項(未變)

1. **正式環境 Secret** —— 你自己設 `PCS_SUBMITTER_KEY` 與
   `PCS_SUBMITTER_KEY_VERSION`,設完跟我說一聲就好,不要給我。
2. **正式 D1 套 0008** —— 要先備份、核對 schema,而且上一輪那個發現要一起看:
   正式庫的 `d1_migrations` 與 repo 不一致,第 6 筆的檔名在 repo 裡不存在。
3. **動部署閉包** —— 接上新 mount、拿掉舊 `latest-report.json` mount、重新
   stamp 整條 `?v=`、重鑄部署 token。**這三件必須是同一次發布**,不能只做一半。

### 這一輪發現、需要你或 GPT 決定的

**A. `wrangler.toml` 的 `[secrets].required` 漏了程式實際會讀的兩個變數。**

`ADMIN_API_KEY` 與 `KNOWLEDGE_ALLOWED_ORIGINS` 被 `src/knowledge/routes.js` 與
`src/auth/admin.js` 讀取,但沒有宣告在 `required` 裡,所以 `.dev.vars` 裡寫了
也不會注入到 Worker。後果在開發環境是具體的:CORS 預檢回 204 卻不帶任何
`Access-Control-Allow-*` 標頭,瀏覽器判定失敗,整個提交流程打不通。

這是 **main 上就有的既有狀況**(我查過 `origin/main` 的 `wrangler.toml`),
不是我這條分支造成的。

我**沒有修**,理由是我不敢猜:`required` 可能讓正式部署在缺少某個 secret 時
直接失敗,而我沒有 Cloudflare 授權去確認正式環境有沒有設 `INGEST_SECRET`。
這一輪改用命令列 `--var` 繞過,只影響本機。

**B. `paper-analysis.html` 的手機版版面。**

既有缺陷,正式頁同樣存在。要修就要動閉包內的檔案,屬於 Step 4 的範圍。

### 不是我的

- 凍結資產守衛在 `origin/main` 上對五個 Deep Space 檔案是紅的
- Deep Space 的兩支基準測試失敗
- migration `0003` 不具冪等性

---

## 這一輪動到的檔案

```
新增  pcs-knowledge-submit-control.js        提交按鈕(兩段式)
新增  pcs-public-submission-id.mjs           Node 專用的 submitterId
新增  pcs-knowledge-panel-states.test.mjs    七種狀態 + 四種判定,13 個測試
改    pcs-public-submission.mjs              移除 node:crypto 與 Buffer
改    pcs-knowledge-panel-view.js            判定顯示、提交結果、讀取中、還沒開放
改    pcs-knowledge-panel-mount.js           先畫讀取中;掛上提交按鈕
改    pcs-knowledge-session.js               非 2xx 時讀主體;條目身分欄位進白名單
改    pcs-exploratory-preview-view.js        非 2xx 時讀主體;還沒開放與讀不到分開
改    pcs-knowledge-panel.css                公式斷行、判定、提交、兩層斷點
改    dependency-closure.mjs                 isDeployablePage()
改    content-hash-assets.mjs                共用同一個判準
改    deployment-closure-coverage.test.mjs   共用同一個判準
改    pcs-public-acquisition.test.mjs         submitterId 改從新模組匯入
改    pcs-knowledge-panel.test.mjs            假 DOM 補 addEventListener
```

後端(`claude/knowledge-acquisition-v2`,未推):vendored 副本重新產生。

未提交、也不該提交:`paper-analysis.local.html`(gitignore)、Deep Space 工作區
那六個 `milky-way-hmsfr-position-map-v1/*`。
