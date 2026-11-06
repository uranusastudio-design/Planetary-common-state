# PCS Knowledge Acquisition V2 — Backend 實作報告

> MODE: ISOLATED BACKEND DEVELOPMENT
> 未部署 · 未對正式 D1 執行 migration · 未推送任何分支 · 未碰 Deep Space · 未重鑄 token

| | |
|---|---|
| Backend 權威來源 | `~/.openclaw/workspace/projects/-PCS-Backend`(= `origin/main`) |
| 基準 | `e2b6de6`(開工前已驗:0/0 與 remote 同步、工作區乾淨、在 main) |
| 開發分支 | `claude/knowledge-acquisition-v2`,一個 commit `3aab45b`,**未推** |
| Observatory 分支 | `claude/pcs-knowledge-acquisition`,**未推** |
| 規格 | `PCS_KNOWLEDGE_BACKEND_API_D1_SPEC.md`(已更正一處,見 §6) |

---

## 1 · 交付內容

### Backend(`claude/knowledge-acquisition-v2`)

```
cloudflare/migrations/0008_knowledge_acquisition_candidates.sql   8 張表、11 個索引
cloudflare/migrations/0008_rollback.sql                           可執行回滾 + 安全論證
cloudflare/src/knowledge/routes.js                                6 個端點
cloudflare/src/knowledge/store.js                                 D1 版待審區
cloudflare/src/knowledge/rate.js                                  三層原子限流
cloudflare/src/knowledge/identity.js                              HMAC 假名
cloudflare/src/auth/admin.js                                      單一管理權杖檢查
cloudflare/src/knowledge/vendor/*                                 5 支 Observatory 模組
cloudflare/scripts/vendor-knowledge-modules.mjs                   vendoring + --check
cloudflare/test/knowledge-submission.test.js                      28 項
cloudflare/test/knowledge-two-users.test.js                        pass 兩使用者/審查/報告
cloudflare/test/knowledge-vendor-drift.test.js                     漂移與 form-key 對齊
cloudflare/test/helpers/d1-sqlite.mjs                             node:sqlite 上的 D1 介面
cloudflare/src/index.js                                           一條前綴分派 + 窗口清理
cloudflare/wrangler.toml                                          nodejs_compat + secret 名稱
```

### Observatory(`claude/pcs-knowledge-acquisition`)

```
pcs-exploratory-preview-view.js      探索性預覽 + 逐條資格清單
pcs-exploratory-preview.test.mjs     20 項
```

**刻意沒有做的事:沒有把視圖掛上 `paper-analysis.html`。** 隔離開發就是隔離 ——
掛上去會動到線上畫面,那要你點頭。掛載只需要一個 `<div>` 與一支 mount 檔,
你核准後再做。

---

## 2 · 測試紀錄(測試、確認、commit 分開執行)

| 範圍 | 基準 `e2b6de6` | 分支 `3aab45b` | 新增失敗 |
|---|---|---|---|
| Backend `node --test test/*.test.js` | 220 · pass 219 · **fail 1** | 266 · pass 265 · **fail 1** | **0** |
| Observatory `node --test` | 3604 · pass 3601 · fail 2 | 3624 · pass 3621 · fail 2 | **0** |

**Backend 那一支失敗是基準就有的,不是我造成的。** 我在
`e2b6de6` 開了一個 detached worktree 單獨跑它確認過:

```
test/intelligence-layers.test.js:222
✖ daily brief produces ten deduplicated publication items …
  actual { brief_items: 12 } / expected { brief_items: 10 }
```

Observatory 那兩支是 Deep Space 自己的(`deep-space-full-orbit.test.js:7`、
`virgo-cluster.test.js:19`),同樣基準就有。

---

## 3 · Migration 與回滾演練(本機隔離 D1,未碰正式庫)

### 3.1 套用

```
wrangler d1 execute pcsbackend --local --file=schema.sql                  ✓
wrangler d1 execute pcsbackend --local --file=migrations/0001…0007        ✓(0003 例外,見下)
wrangler d1 execute pcsbackend --local --file=migrations/0008_…           ✓
```

### 3.2 回滾演練(在套了完整 schema 的庫上)

| | 回滾前 | 回滾後 |
|---|---|---|
| 表總數 | 38 | **31** |
| `knowledge_*` 表 | 7 | **0** |
| `pcs_variables` | 14 | **14** |
| `pcs_sources` | 12 | **12** |
| `pcs_regions` | 1 | **1** |
| `pcs_schema_version` | 8 筆 | **7 筆(0001–0007 保留)** |

備份步驟照規格跑過,匯出 1 筆候選與 1 筆來源後才回滾。

### 3.3 約束實測(不是看程式碼推論,是真的打它)

```
UPDATE knowledge_candidates SET grants_figure_authorization = 1
  → CHECK constraint failed: grants_figure_authorization = 0
UPDATE knowledge_candidates SET verified_by_human = 1
  → CHECK constraint failed: verified_by_human = 0
INSERT 重複 (candidate, document, span, page)
  → UNIQUE constraint failed: …candidate_ordinal, …document_id, …span_id, …page
```

### 3.4 EXPLAIN QUERY PLAN(全部六條查詢)

```
form_key 查詢            SEARCH USING INDEX idx_knowledge_candidates_form_key
審查佇列 + 游標          SEARCH USING INDEX idx_knowledge_candidates_state_ordinal
來源存在性               SEARCH USING COVERING INDEX (candidate, document, span, page)
批次讀來源               SEARCH USING COVERING INDEX (candidate_ordinal=?)
冪等鍵查詢               SEARCH USING INDEX (idempotency_key=?)
24h 報告彙總             SEARCH USING INDEX idx_knowledge_audit_at + TEMP B-TREE FOR GROUP BY
```

**沒有一條 `SCAN`。** 兩個 `USE TEMP B-TREE` 原本都在,處理如下:

- 批次讀來源原本有 `ORDER BY id`,在**成長最快的那張表**上造成排序暫存樹。
  已把 `ORDER BY` 移到 JS(列數受 `limit` 上限約束),查詢降為純覆蓋索引搜尋,
  EXPLAIN 重跑確認消失。
- 報告彙總的 `GROUP BY outcome` 仍有暫存樹。**保留並說明理由**:
  範圍是 24 小時窗口,分組基數是 2–3,加索引不會消掉它。這是有意識接受,不是漏掉。

---

## 4 · GPT 要求的那項修正:限流原子性

**要求:** D1 的限流計數必須是原子性的,不能先 SELECT 再 UPDATE;無法證明跨請求
併發有效就不能宣稱具備嚴格全域限流。

**做法:** 三個計數器全部是單一語句,決策只讀 `RETURNING` 回來的值:

```sql
INSERT INTO knowledge_submission_rate (submitter_id, salt_version, window_start, submissions)
VALUES (?1, ?2, ?3, 1)
ON CONFLICT (submitter_id, salt_version, window_start)
  DO UPDATE SET submissions = submissions + 1
RETURNING submissions
```

`src/knowledge/rate.js` 整個檔案沒有一處 SELECT-then-UPDATE。
測試用兩個不先讀的並行遞增證明:結果必為 `[1, 2]`,不得遺失也不得重複。

**能宣稱什麼:**

- 全站窗口**是**嚴格全域限制 —— 每次遞增原子,被告知在額度內的請求在它自己
  那次 commit 的瞬間確實在額度內。
- 沒有任何遞增會遺失。

**不能宣稱什麼(寫在 `rate.js` 檔頭,不是藏在這裡):**

- 計數器算的是**嘗試**,不是成功寫入。D1 沒有互動式交易,被拒的嘗試無法回退遞增。
  對限流器而言這是對的方向(fail closed),但它**不是已存候選數,不得當成那個報**。
- 窗口是**固定窗口不是滑動窗口**。跨窗邊界短時間最壞可達名目上限的 2 倍。
  滑動窗口要逐請求時間戳列,這個取捨沒有換。
- **`installId` 不是人。** 清掉瀏覽器資料就換一個身分,所以 per-submitter 計數
  是減速丘。真正的天花板是全站窗口 —— 這就是它存在的理由。

所以:**「嚴格全域限流」只對全站窗口成立,對「每個人」不成立,因為這裡沒有
任何東西能分辨人。**

另外一條同等重要的誠實話:真正擋住重複寫入的是 §3.3 那條 UNIQUE,不是計數器。
計數器擋量,UNIQUE 擋重複。

---

## 5 · 隱私與安全(逐項對照指令)

| 指令要求 | 做法 | 測試 |
|---|---|---|
| 輸入大小 | `content-length` 在 `JSON.parse` **之前**擋。測試故意送不可解析的 body:若順序錯了會得到 `MALFORMED_BODY` 而非 `413` | ✓ |
| 欄位白名單 | 允許清單(非拒絕清單),伺服器端**重跑一次**,不信任前端的 minimiser | ✓ |
| 身分最小化 | HMAC-SHA256(Worker 密鑰, `installId`) 截 24 hex。**不存 IP、不存原始 installId、不存 user-agent** | ✓(斷言資料庫 dump 不含原值) |
| 鹽/密鑰保存 | `PCS_SUBMITTER_KEY` 為 Worker secret;`wrangler.toml` 只列名稱。缺密鑰 → `503 IDENTITY_KEY_MISSING`,**不退回不加鹽的雜湊** | ✓ |
| 密鑰輪替 | 每一列都帶 `salt_version`;輪替後舊列可讀可審計,新舊假名連結被切斷(這是目的) | ✓ |
| 速率/濫用 | 三層:`content-length` → 全站窗口 → per-submitter 窗口 → per-formula 重複 | ✓ |
| 原文不入庫 | 前端 minimise + 伺服器白名單 + `contains_user_content CHECK (= 0)` + `rejected_reasons_json` 只存碼 | ✓(斷言 `response_json` 不含原文) |
| 管理權杖不入前端 | `/api/admin/knowledge/*` 需 `ADMIN_API_KEY`,因此**審查介面只能是本機工具**。這是架構限制,不是提醒 | ✓(401 測試) |
| 伺服器不執行使用者內容 | 只做長度、控制字元、字串正規化、sha256。測試斷言 vendored 模組不含 `eval`/`new Function`/`fetch`/`node:fs` | ✓ |

**CORS** 收緊到 `https://planetarycommonstate.org` + `KNOWLEDGE_ALLOWED_ORIGINS`
可設的核准來源。唯讀端點維持 `*`(與 `/api/corpus` 一致)。
說清楚:**這不是安全邊界**,Origin 可偽造;真正的限制是大小檢查與原子計數器。

---

## 6 · 實作時查出來、與規格不符的四件事

### 6.1 我規格裡寫錯了一句(已更正)

初版寫「`mayMerge()` 恆為否」。**錯的。** `pcs-formula-normalization.js` 的
`mayMerge()` 對 `STRING_IDENTICAL` 與 `MATHEMATICALLY_EQUIVALENT` 回傳 **true**。
恆為否的是 `pcs-entry-adjudication.js` 的 `mayAutoMerge()`。兩支名字相近,我混了。

實質結論不變,但**理由必須換掉**:不存在自動合併路徑,是因為候選入庫走條目裁定,
而 Worker 裡沒有任何一行呼叫 `mayMerge` —— 不是因為那支函式永遠說不行。
已寫成測試釘住,並在 `store.js` 加了一條「不得出現 mayMerge」的斷言。

### 6.2 `pcs-entry-adjudication.js` 的 import 帶 `?v=`,無法原樣進 Worker

```js
import { COMPARISON } from "./pcs-formula-normalization.js?v=lean-roundtrip-v46-f14fd6d3";
```

Node 容忍這個查詢字串,esbuild(打包 Worker 的那個)不解析它。
所以「逐位元原樣 vendoring」對這一支不成立。

做法:vendoring 腳本**只做這一種轉換**(去掉相對 import 的 `?v=`),
兩邊雜湊都記進 manifest,並由測試斷言**恰好只有這一支需要轉換**,
另外四支逐位元相同。漂移變成一個會紅的測試,而不是某天的驚喜。

### 6.3 `crypto.subtle.timingSafeEqual` 在 Node 不存在

那是 Workers 對 WebCrypto 的擴充(`index.js` 的 `/ingest/v1` 已在用)。
我第一版 `admin.js` 用了它,結果**在 `node --test` 下那支函式根本測不到**,
一打就 `TypeError`。改成手寫常數時間比較 —— 可攜,而且既有三份拷貝正是這樣寫的。

這件事本身是個教訓:一個只能在生產環境跑的安全函式,等於一個沒被測過的安全函式。

### 6.4 migration `0003` 不是冪等的

```
wrangler d1 execute pcsbackend --local --file=migrations/0003_phase64_evidence_readiness.sql
→ ERROR  duplicate column name: latitude
```

它做 `ALTER TABLE … ADD COLUMN latitude`,而 `schema.sql` 已經有那一欄。
重跑必錯,而**在沒有 migration 追蹤表的情況下,沒有任何東西阻止誰重跑它**。

這正是新增 `pcs_schema_version` 要防的那一類問題。
**不是我該修的**(屬既有 migration),但它會影響「正式庫目前到底在哪個狀態」
這個問題,所以列在這裡等你跟 GPT 決定。

---

## 7 · API 契約(實作後的最終形狀)

```
POST   /api/knowledge/submissions                        公開,需 idempotency-key
GET    /api/knowledge/candidates?review_state&form_key&document_id&cursor&limit
GET    /api/knowledge/candidates/PCS-CAND-000044
GET    /api/knowledge/report
GET    /api/admin/knowledge/candidates                   需 ADMIN_API_KEY
POST   /api/admin/knowledge/candidates/{id}/review       需 ADMIN_API_KEY
```

**每一次提交回應都帶這一段,包含全部被拒的時候:**

```json
"authorization": {
  "scientificFigure": false,
  "because": "Admission into the pending area grants labelled exploratory use only; a scientific figure still requires CANONICAL_VERIFIED."
}
```

**審查端點不做的事,比它做的事重要:** 它只動 `review_state` 與 `review_note`,
`verified_by_human` / `grants_figure_authorization` / `is_canonical`
根本不在那條 UPDATE 裡 —— 就算寫進去,CHECK 也會拒絕。測試斷言一筆
`ACCEPT_AS_REVIEWED` 之後那三個欄位全部還是 false,產圖資格仍為不可。

---

## 8 · 兩使用者情境(已跑,程式層)

| 情境 | 結果 |
|---|---|
| 兩人分析不同論文 | 各自入庫,每條都有可回溯定位,兩個假名互異且皆非原始 installId |
| 兩人引用同一條式子 | **一條候選、兩筆來源**,且記錄了「為什麼被關聯」 |
| 一人耗盡額度 | 另一人不受影響(`429` vs `201`) |
| 全站觸頂 | 回 `429 scope: SITE`,且 per-submitter 計數器**一次都沒被動** |
| 重複提交 | `EXISTING_UNCHANGED`,候選與來源都不增加 |
| 併發同式子 | 輸的那次由 UNIQUE 收尾,回 `EXISTING_UNCHANGED` 而不是 500 |
| 冪等重放 | 回原本的答案與原本的 `submissionId`,不新增列,**不耗額度** |
| 寫入失敗 | `503`,候選數 0,**回應裡沒有樂觀數字** |
| schema 缺失 | `503 SCHEMA_NOT_READY` + `MIGRATION_NOT_APPLIED`,明說「這不是一次成功的提交」 |
| 游標分頁 | 走完 7 筆,無重複,無 `OFFSET` |

**§7.3 的「正式網站驗收」仍未做** —— 那要部署,而部署沒有被授權。

---

## 9 · 尚待你與 GPT 決定

| # | 項目 | 性質 |
|---|---|---|
| 1 | 推送 `claude/knowledge-acquisition-v2` 到私有 remote | 不影響線上畫面,但那是你的 repo,等你一句話 |
| 2 | **對正式 D1 套用 0008** | 不可逆 |
| 3 | 設 `PCS_SUBMITTER_KEY` / `PCS_SUBMITTER_KEY_VERSION` | **你自己設,我不碰任何憑證** |
| 4 | merge 到 main(= 自動部署 Worker) | 會動到線上 |
| 5 | `wrangler.toml` 加 `nodejs_compat` | 已查:`src/` 沒有任何程式分支判斷 `process`/`Buffer`/`require` 的存在,故為純增加。但它是全 Worker 設定 |
| 6 | `pcs_schema_version` 補登 0001–0007 | 宣告既有事實;可拆成獨立核准 |
| 7 | `0003` 不冪等要不要修 | 既有 migration,不在本輪範圍 |
| 8 | 既有三份 `adminAllowed()` 是否收斂到 `src/auth/admin.js` | 既有程式重構,預設**不做** |
| 9 | 把探索性視圖掛上 `paper-analysis.html` | 會動到線上畫面 |
| 10 | 是否加 Cloudflare 原生 rate-limit binding 當第二層 | 需確認不觸及付費 |

---

## 10 · 一句話

所有使用者都能提交公式,PCS 會持續累積並可用於標示清楚的探索性分析;
而正式科學產圖的那道門,一寸都沒有被碰到 —— 因為那道門現在是資料庫的
`CHECK (… = 0)`,不是一句承諾。
