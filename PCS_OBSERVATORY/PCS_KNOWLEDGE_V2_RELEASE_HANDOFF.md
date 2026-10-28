# PCS Knowledge Acquisition V2 — 開發結束 / 發布交接

> 2026-10-28 · 開發凍結點
> 本文件不執行任何正式環境變更,也不授權任何變更。

## 狀態

| | |
|---|---|
| **Development** | **ACCEPTED** |
| **Production** | **NOT RELEASED** |
| **D1** | **PREFLIGHT REQUIRED** |
| **Cloudflare authorization** | **REQUIRED** |
| **Canonical domain** | **CONFIGURATION PENDING** |
| **Track B** | **SEPARATE SCIENTIFIC REVIEW** |

---

## 開發凍結點

```
Observatory  claude/pcs-knowledge-acquisition   d9d0a9639ce6e7af23d89cd59f1bd48536318f6d
Backend      claude/knowledge-acquisition-v2    8bfa95249979b94651d866d4c595f9f8609dac39

Observatory  3705 tests · pass 3702 · fail 2 · skipped 1
Backend       269 tests · fail 1
新增回歸失敗 0
```

兩個 fail 2 是 `deep-space-full-orbit.test.js` 與 `virgo-cluster.test.js`,
Backend 的 fail 1 是日報項目數 —— 三個都在基準上就存在,與這條線無關。

**凍結的意思:**除了阻擋發布的問題之外,不再新增功能。要加東西就是下一個版本。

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

### 四道門檻目前的狀態

| | 門檻 | 狀態 |
|---|---|---|
| 1 | 正式庫備份可用 | **待 Alvin** |
| 2 | schema 差異清楚 | **待授權** —— 預期側已備妥,缺正式側 |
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
| 1 | 授權 Cloudflare MCP(`/mcp`) | 解開所有唯讀查核 |
| 2 | 設定 `PCS_SUBMITTER_KEY` 與 `PCS_SUBMITTER_KEY_VERSION` | 值不經過 Claude |
| 3 | 正式 D1 備份 + preflight 四項 | 全中才放行 0008 |
| 4 | 核准套用 0008 | |
| 5 | 授權動部署閉包 | 接新面板 + 拿掉舊 mount + 套 375px 修正 + 重新 stamp `?v=`,**同一次** |
| 6 | 決定 canonical domain 的做法 | |

第 1 項做完之後,第 3 項的大部分查核我可以先跑完,讓第 4 項不是盲著做。

---

## 里程碑

**PCS Knowledge Acquisition V2 開發完成,進入發布管理階段。**

Alvin 最初要的「分析論文、搜尋公式、更新共享資料庫」已經有隔離環境的實際
證據。剩下的是讓這套能力安全進入正式 PCS,不是繼續增加功能。
