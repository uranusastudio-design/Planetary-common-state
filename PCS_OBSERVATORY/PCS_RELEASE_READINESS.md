# PCS Knowledge V2 — 上線準備稽核

> 2026-10-27 · MODE: READ-ONLY PRODUCTION AUDIT + DEVELOPMENT FIXES
> 正式環境未動:未部署、未套 migration、未推 main、未改任何正式設定、未讀任何 Secret 值

## 先更正一件我們三個人都講錯的事

**那個「仍然掛在線上頁面的舊 latest-report.json mount」不存在。**

我直接讀了線上那一頁的原始碼:

```
https://planetarycommonstate.org/PCS_OBSERVATORY/paper-analysis
它載入的 script 只有一支:./pcs-paper-analysis-view.js?v=lean-roundtrip-v46-f14fd6d3
```

核對版控:

| | |
|---|---|
| `origin/main` 的 `paper-analysis.html` | 只載一支 script,**沒有** knowledge mount |
| `origin/main` 有沒有 `pcs-knowledge-report-mount.js` | **沒有這個檔案** |
| 線上頁 vs `origin/main` | 去掉空白後**逐字相同** |

那支 mount、`latest-report.json` 與 `pending.json` 是**我自己這條分支**加的
(`b3a17ccc`),從來沒有進過 main,也從來沒有部署過。

所以風險的方向是反的:**正式站現在沒有洩漏;洩漏會在這條分支上線時被製造出來。**
這三份先前的決策文件都把它寫成「線上的既有風險、要優先處理」,是錯的。

### 但那兩個檔案確實不能上線

它們已經 commit 在這條分支,而且裝著個別內容:

```
latest-report.json   documentId x4 · expression x3 · spanId x3 · 含 DEMO-RMSNORM
pending.json         expression x4 · documentId x2 · spanId x2 · 含 DEMO-RMSNORM
```

一旦 merge + 部署,它們就會變成
`/PCS_OBSERVATORY/data/knowledge-acquisition/*.json`,公開、無存取控制。

**另外:網站對任何不存在的路徑都回 HTTP 200**(778 bytes 的重導頁)。所以
「curl 回 200」不能用來判斷某個檔案在不在線上 —— 要看回應內容。我自己第一次
就是這樣判錯的。

---

## RELEASE READY / BLOCKED

| # | 項目 | 狀態 | 卡在誰 |
|---|---|---|---|
| 1 | 正式環境 Secret | **BLOCKED** | Alvin 自己設 `PCS_SUBMITTER_KEY` |
| 2 | 正式 D1 套 0008 | **BLOCKED** | 備份 + 核對 schema + Alvin 核准 |
| 3 | 面板與安全替換 | **READY(開發版已完成)** | 動部署閉包要 Alvin 授權 |
| 4 | 受控部署與上線後驗收 | **BLOCKED** | 前三項的下游 |
| A | 瀏覽器驗收補完 | **DONE** | — |
| B | Wrangler 本機行為稽核 | **DONE** | — |
| B′ | 正式 Worker 設定唯讀核對 | **BLOCKED** | Cloudflare MCP 未授權,要 Alvin 跑 `/mcp` |
| C | 發布執行順序 | **DONE**(見下) | — |

---

## A · 瀏覽器驗收補完

上一輪缺的兩種狀態,這一輪在隔離 Worker + 真瀏覽器裡實跑。

### Submission rejected

**先發現一個缺口:畫面沒有說出是哪一條規則擋的。**

`pcs-public-submission.mjs` 的檔頭寫著「拒絕要說出是哪一條規則擋的,否則使用者
只會再試一次」。後端照做了 —— 它回的每一筆 `rejected` 都帶 `reason`,超長的
那種還帶 `length` 與 `limit`:

```json
{ "reason": "EXPRESSION_TOO_LONG", "length": 2404, "limit": 2000 }
```

是畫面把它丟掉了,只說「沒有任何一條被接受」。那句承諾在最後一哩斷掉。

已修。`renderRejections()` 畫出每一筆被擋的式子、擋它的規則、以及後端給的
數字;不認得的規則代碼照原樣保留,不假裝看得懂。**兩種結果都畫** —— 一次提交
可以有的接受有的被擋,只在全部被擋時才說理由,等於讓部分失敗安靜消失。

真瀏覽器量到的:

```
outcome       NOTHING_ACCEPTED
data-rejection EXPRESSION_TOO_LONG
畫面           表示式太長 · The expression is too long   2404 / 2000
共享候選       0(沒有東西被寫入)
橫向捲軸       無(2404 字元的式子沒有撐破版面)
```

3 條回歸測試釘住:理由要出現、數字要出現、部分拒絕不得被成功的那一半蓋掉。

### Rate limited

用 API 把同一個 `installId` 推到每小時 20 次上限(第 19 次回 HTTP 429 ·
`RATE_LIMIT_EXCEEDED` · `scope=SUBMITTER`),然後在真瀏覽器裡按真的按鈕:

```
outcome    RATE_LIMITED
畫面       你這個時段的提交次數已達上限 · 稍後再試
宣稱已接受? 否
長得像連不上? 否
```

說的是「你這個時段」而不是全站 —— scope 正確。後端沒有送
`retryAfterSeconds`,畫面就不畫那一行,不自己編一個數字。

**過程中我自己犯的一個錯,值得記下:**前 19 次 API 全部回 400,我在迴圈裡只印
狀態碼沒印 body,以為是 payload 形狀錯。實際的 body 寫得很清楚 ——
`MISSING_IDEMPOTENCY_KEY`,冪等鍵要 8–128 字元,我用了 4 個字元的。
後端的錯誤訊息是對的,是我沒讀。

### 375px 宿主頁面

**成因查到了,而且不是重疊,是擠壓。**

```css
.layout { display: grid; grid-template-columns: minmax(0, 1fr) 340px; }
```

整頁 **0 個 `@media`**。側欄在每一個寬度都索取 340px,所以 375px 下主欄被算成
`0px`,內容溢出到側欄底下 —— 看起來像文字互相重疊。

最小修正四行,存在 `docs/host-page-responsive.patch.css`,已套進開發版:

```css
@media (max-width: 820px) {
  .layout { grid-template-columns: minmax(0, 1fr); }
  .stage { border-right: 0; border-bottom: 1px solid rgba(89,214,255,.18); min-height: 0; }
}
```

前後對照(真瀏覽器量的,不是看截圖):

| | 修正前 | 修正後 |
|---|---|---|
| 375px 的 `grid-template-columns` | `0px 340px` | `337px`(單欄) |
| 375px 幾何重疊數 | 5 | **0** |
| 1024px 的 `grid-template-columns` | `646px 340px` | `646px 340px`(未變) |

桌面版一個像素都沒動。**這個 patch 還沒套進 `paper-analysis.html`** ——
那是部署閉包內的檔案,屬於第 4 步。

---

## B · Wrangler 設定稽核

### 本機行為:實測,不是推測

GPT 要求用實際版本驗證。**wrangler 4.110.0**,控制實驗(只靠 `.dev.vars`,
不帶任何 `--var`):

```
.dev.vars 寫了 9 個鍵
Worker 實際綁定   6 個 —— 正好是 [secrets].required 裡那 6 個
被安靜丟掉的      ADMIN_API_KEY · KNOWLEDGE_ALLOWED_ORIGINS · INGEST_SECRET
```

行為確認:CORS 預檢回 204 但**不帶任何 `Access-Control-Allow-*`**,瀏覽器判定
失敗,提交流程打不通。

官方文件證實這是設計行為,而且給了我先前只能推測的那一半:

> **Local development** — 定義 `secrets` 後,`wrangler dev` 只載入
> `secrets.required` 列出的鍵,其餘一律排除。
>
> **Deploy** — `wrangler deploy` 會驗證 `required` 裡每一個 secret 都已設定在
> Worker 上,**缺少就讓部署失敗**。

所以把 `INGEST_SECRET` 加進 `required` 而正式環境沒設,會讓部署直接掛掉。
我先前拒絕順手加,理由現在是文件,不是我的猜測。

### 兩個變數應該分開處理 —— GPT 的分法是對的

| | 性質 | 該放哪 | 動作 |
|---|---|---|---|
| `ADMIN_API_KEY` | 真的敏感憑證 | `[secrets].required` | **先確認正式 Worker 已設**,再加進 required;否則部署會失敗 |
| `KNOWLEDGE_ALLOWED_ORIGINS` | CORS 來源清單,不是機密 | `[vars]` | 放進 `[vars]` 就同時解決開發與正式,且無部署風險 |

我把這兩項**寫成提案而沒有改** `wrangler.toml`:它們改變 `wrangler deploy` 會
推上去的東西,而 GPT 這一段明寫「不變更正式設定」。開發環境這一輪用命令列
`--var` 繞過,只影響本機。

### 缺 ADMIN_API_KEY 時管理端點是否安全拒絕 —— 是

```
無認證            → HTTP 401
帶一個假 token    → HTTP 401
```

變數不存在時**一律拒絕**,沒有「沒設就放行」的路徑。

### B′ 正式 Worker 唯讀核對 — BLOCKED

四個 Cloudflare MCP 伺服器需要授權(`/mcp`),現在無法連線。所以以下這些
**我沒有查過,也不會假裝查過**:

- 正式 Worker 已設定哪些 secret 名稱(只要名稱,不要值)
- 正式 Worker 的 D1 / KV / R2 綁定是否齊全
- 正式環境是否已設 `INGEST_SECRET`

這一項要 Alvin 授權後才能補。

---

## C · 正式發布執行順序

每一步都要 Alvin 個別點頭。前一步沒驗完不進下一步。

1. **Secret readiness** — Alvin 自己設 `PCS_SUBMITTER_KEY` 與
   `PCS_SUBMITTER_KEY_VERSION`。設完只要說一聲,不要給我值。我只確認
   「設了沒」,方法是看部署是否通過 required 驗證。
2. **正式 D1 preflight** — 先備份。核對 schema。**上一輪那個發現要一起看:
   正式庫的 `d1_migrations` 與 repo 不一致,第 6 筆的檔名在 repo 裡不存在。**
   這件事沒解決之前不要套 0008。
3. **經核准套用 0008** — 套完立刻驗 `knowledge_*` 八張表與索引都在。
4. **經核准部署 Backend** — 部署前把 `ADMIN_API_KEY` 的 required 決定做完
   (見 B)。部署後驗 `/api/knowledge/report` 回 `OK` 而不是 `SCHEMA_NOT_READY`。
5. **同一次受控 Observatory 發布**,四件事必須一起做,不得只做一半:
   - 接上 `pcs-knowledge-panel-mount.js`
   - 拿掉 `pcs-knowledge-report-mount.js` 那一行
   - **刪掉 `data/knowledge-acquisition/latest-report.json` 與 `pending.json`**
     —— 它們裝著個別內容,部署後會變成公開 URL
   - 套進 `docs/host-page-responsive.patch.css` 那四行
6. **重新 stamp 整條 `?v=` 與部署 token** — `frozen-assets.json` 與兩支守衛測試
   也要跟著更新(`deployment-closure-coverage.test.mjs` 目前仍斷言舊 mount 在)。
7. **正式站 E2E 驗收** — 真 API、真 D1、提交、去重、跨使用者重用;以及回滾檢查。
8. **公開資產複驗** — 部署後用**內容**而不是狀態碼確認那兩個 JSON 真的不在了
   (網站對不存在的路徑回 200)。

---

## 測試

```
Observatory  3705 tests · pass 3702 · fail 2 · skipped 1
fail 2 = deep-space-full-orbit.test.js · virgo-cluster.test.js(基準既有)
新增回歸失敗 0
```

## 這一輪動到的檔案

```
改  pcs-knowledge-panel-view.js         renderRejections():擋它的規則與後端給的數字
改  pcs-knowledge-panel.css             被擋清單的樣式
改  pcs-knowledge-panel-states.test.mjs 3 條回歸測試
新  docs/host-page-responsive.patch.css 宿主頁面 375px 的最小修正(尚未套進正式頁)
新  PCS_RELEASE_READINESS.md            這份
```

未提交:`paper-analysis.local.html`(gitignore)、Deep Space 那六個產物(沒碰)。
