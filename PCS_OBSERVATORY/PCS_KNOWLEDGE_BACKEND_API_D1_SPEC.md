# PCS Knowledge Acquisition V2 · Backend API 與 D1 Schema 規格

> MODE: SPECIFICATION ONLY
> 沒有修改 `-PCS-Backend`、沒有執行 migration、沒有 commit、沒有 push、沒有部署、
> 沒有碰 Deep Space、沒有重鑄部署 token。
> 本文只提規格,等 GPT 與使用者審查後才談授權實作。

---

## 0 · 審查基準(先說清楚我讀的是哪一份)

`-PCS-Backend` 在本機有**兩份 clone**,內容不同:

| 路徑 | HEAD | 與 `origin/main` |
|---|---|---|
| `~/.openclaw/workspace/projects/-PCS-Backend` | `e2b6de6` | **相同(0/0)** |
| `~/Desktop/-PCS-Backend` | `894ca37` | 落後 16 個 commit |

本文**全部以 `origin/main` = `e2b6de6` 為準**,所有引用都用 `git show HEAD:<path>` 讀出,不是讀工作目錄。
(這條規矩是前幾次「看 `ls` 不看 `git`」連錯三次之後立下的。)

---

## 1 · 現有 Backend 可重用項目

### 1.1 路由骨架

`cloudflare/src/index.js` 的 `fetch` 是一串前綴分派,新模組只要加一條:

```js
if (url.pathname.startsWith(KNOWLEDGE_PREFIX) || url.pathname.startsWith(KNOWLEDGE_ADMIN_PREFIX)) {
  return handleKnowledgeRequest(request, env, ctx);
}
```

已有的同形模組:`corpus/routes.js`、`history/routes.js`、`project-updates/routes.js`、`providers/owid/routes.js`。
**可重用,直接沿用這個形狀。**

### 1.2 回應與 CORS 輔助

`project-updates/routes.js` 的 `response()` 是現有唯一帶齊寫入所需 header 的版本:

```
content-type: application/json
access-control-allow-origin: *
access-control-allow-methods: GET, POST, PATCH, OPTIONS
access-control-allow-headers: authorization, content-type
cache-control: no-store
x-content-type-options: nosniff
```

**可重用,但要收緊**(見 §5.6):公開寫入端點不應該是 `*`。

### 1.3 錯誤格式 —— 兩套並存,要選一套

現有程式有兩種錯誤形狀:

| 形狀 | 出現位置 | 評價 |
|---|---|---|
| `{ error, detail }` | `index.js`、`pcs/routes.js`、`history/routes.js`、`project-updates/routes.js` | 人看得懂,機器分不清種類 |
| `{ status, reason, detail }` + 語意碼 | `corpus/routes.js` | 機器可判定 |

**規格採 `corpus/routes.js` 那套**,理由寫在它自己的註解裡:分不出「資料庫說沒有」與「資料庫讀不到」的消費端,最後會把第二種當第一種,然後在「缺席」上授權一張圖。公式候選庫完全是同一個問題。

### 1.4 管理權限

`adminAllowed()` 目前有**三份各自獨立的拷貝**:

- `history/routes.js:50` — `env.ADMIN_API_KEY || env.INGEST_SECRET`
- `pcs/routes.js:83` — `[ADMIN_API_KEY, INGEST_SECRET, DATA_CONNECTION_REFRESH_TOKEN]`
- `project-updates/routes.js:24` — `ADMIN_API_KEY || INGEST_SECRET`

三份都是「SHA-256 摘要後逐 byte XOR 比較」,語意正確(摘要長度固定 32,所以等長)。
`index.js` 的 `/ingest/v1` 則用原生 `crypto.subtle.timingSafeEqual`,是其中最乾淨的寫法。

**規格要求:新模組不得新增第四份。** 抽成 `src/auth/admin.js` 單一實作並由新模組 import;
是否順便把既有三處改成 import,屬於既有程式重構,**不在本輪範圍,需另外授權**。

附帶一筆回報(不是本輪要修的):`project-updates/routes.js:36` 的
`difference |= left[index % left.length] ^ right[index % right.length]`
在兩邊都是 SHA-256(恆為 32 byte)時永遠正確,但那個取模是死碼,
`left.length ^ right.length` 也恆為 0。不影響安全性,只是誤導。

### 1.5 Migration 慣例

`cloudflare/migrations/` 共 7 檔,`0001`–`0007`,純 SQL,開頭是長段註解寫明**為什麼**
(`0006` 直接貼了 `wrangler d1 insights` 的 rows_read 證據)。套用方式:

```bash
wrangler d1 execute pcsbackend --file=cloudflare/migrations/00NN_xxx.sql
```

冪等靠 `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS` / `INSERT OR IGNORE`。

**不可重用的部分(必須新建,見 §4.6):**

- **沒有 migration 追蹤表。** repo 裡沒有 `d1_migrations`、沒有 `schema_version`,
  `wrangler.toml` 也沒有 `migrations_dir`。目前「哪幾個 migration 套過了」只存在於人的記憶裡。
- **沒有任何 rollback 腳本。** 7 個 migration 都只有前進方向。
- **沒有備份機制。** repo 裡找不到 D1 匯出或排程備份;實際依賴的是 Cloudflare D1 Time Travel
  (預設保留期內可還原到某個時間點),這是帳號層功能,不是這個 repo 的程式。

### 1.6 速率限制 —— **完全不存在**

```
git grep -ni "rate.?limit|throttle|abuse" HEAD -- cloudflare/src
→ 只有 astronomy.js:564 一句關於上游 Horizons 會 throttle 的註解
```

**整個 Backend 沒有任何一行速率限制或濫用防護。** 現有所有寫入端點
(`/ingest/v1`、`/api/admin/*`)都靠 bearer token 擋,因為它們本來就不公開。
公開提交是 PCS **第一個**無 token 的寫入路徑,所以速率限制不是「加強」,是**從零建立**。

### 1.7 其他可重用

| 項目 | 位置 | 用途 |
|---|---|---|
| `unavailable()` fail-closed | `corpus/routes.js:60` | 讀不到時回 503 + 語意碼,絕不回空集合 |
| KV 快取讀寫包裝 | `visitors.js:45` `cachedVisitorRead` | 唯讀查詢的快取樣式 |
| 身分最小化先例 | `schema.sql` `visitor_sessions` | 只存 `session_id` + 地理粗粒度,**不存 IP、不存 user-agent** |
| 版本釘選 | `corpus/routes.js:88` `prefixFor` | `?version=<commit>`,且正規表示式限定 7–40 hex |
| 部署後驗收 | `scripts/production-contract.mjs` | 對**線上**斷言契約,補 `node --test` 看不到的事 |
| 綁定 | `wrangler.toml` | `PCS_DB`(D1 `pcsbackend`)、`PCS_CACHE`(KV)、`PCS_EARTH_ARTIFACTS`、`PCS_CORPUS`(R2,唯讀) |

### 1.8 一個部署面的風險,必須先講

`.github/workflows/deploy-cloudflare-worker.yml`:

```yaml
on:
  push:
    branches: [main]
    paths: ["cloudflare/**", ".github/workflows/deploy-cloudflare-worker.yml"]
```

**推上 main 且動到 `cloudflare/**` 就自動 `wrangler deploy`。**
而 migration **不會**被這個 workflow 套用 —— 它只跑 `wrangler deploy`。

所以順序是死的,不是建議:

1. 先在**本機 / preview D1** 套 migration 並驗證;
2. 使用者核准後對正式 D1 套 migration;
3. **確認表存在之後**,才 merge 程式碼到 main(merge 即部署);
4. 跑 `production-contract.mjs`。

即使順序被弄錯,程式也必須撐住:新模組在表不存在時要回
`SCHEMA_NOT_READY` / 503(§3.7),**不得**讓 D1 原始錯誤冒到使用者面前,
更不得讓一個寫不進去的提交看起來像成功。

---

## 2 · Observatory 側已完成、本輪不得重新設計

以下模組已在 `claude/pcs-knowledge-acquisition` 分支上,**本規格只負責把它們接到 Backend,不改它們的語意**:

| 模組 | 本規格用到的部分 |
|---|---|
| `pcs-public-submission.mjs` | `LIMITS`、`REJECTION`、`submitterId(raw, salt)`、`minimiseForSharing()`、`screenSubmission({submitterId, documentId, formulas, history, now, limits})`、`auditRecord()` |
| `pcs-knowledge-store.mjs` | `ADMISSION_RESULT`(NEW / EXISTING_SOURCE_LINKED / EXISTING_UNCHANGED / HELD_SEPARATE_FOR_REVIEW)、`REVIEW_STATE`、候選紀錄欄位、`formKey = sha256(normaliseNotation(expr))[0:16]` |
| `pcs-entry-adjudication.js` | `adjudicateEntryPair()` 的四種 `ENTRY_REVIEW` |
| `pcs-formula-normalization.js` | 六種 verdict、`mayMerge()`(恆不自動合併) |
| `pcs-formula-eligibility.js` | `USE.EXPLORATORY_PREVIEW` / `USE.SCIENTIFIC_FIGURE`、五種 `STATUS` + `STATUS_WORDS`、`FIGURE_AUTHORISING_STATUS = ["CANONICAL_VERIFIED"]` |
| `pcs-knowledge-acquisition.mjs` | `acquireFromPaper()`、`OUTCOME`、報告形狀 |
| `pcs-academic-search.mjs` | `SEARCH_RESULT`、`EVIDENCE_LEVEL` |

`screenSubmission` 的設計刻意**不持有狀態** —— 註解寫得很直接:
「一個會記憶的檢查器在 Worker 裡會變成一個每個 isolate 各記一份的檢查器。」
`history` 由呼叫端提供。**這正是 §4.4 那兩張表存在的理由**:Backend 要當那個呼叫端,
並且從 D1 把 history 查出來餵進去。

---

## 3 · API 契約

前綴:

```
KNOWLEDGE_PREFIX        = "/api/knowledge"
KNOWLEDGE_ADMIN_PREFIX  = "/api/admin/knowledge"
```

與既有命名一致(`/api/corpus`、`/api/history`、`/api/admin/project-updates`)。

通用錯誤形狀(全端點一致):

```json
{ "status": "<SEMANTIC_CODE>", "reason": "<MACHINE_CODE>", "detail": "<human sentence>" }
```

### 3.1 `POST /api/knowledge/submissions` — 公開提交候選

**公開,無 token。** 這是 PCS 第一個這樣的端點,所以下面每一條限制都是必要條件。

請求:

```http
POST /api/knowledge/submissions
content-type: application/json
idempotency-key: <client-generated uuid v4>     ← 必填
```

```json
{
  "documentId": "doi:10.1103/PhysRev.47.777",
  "documentTitle": "Can Quantum-Mechanical Description ...",
  "formulas": [
    {
      "expression": "F = m a",
      "spanId": "p3-eq2",
      "page": 3,
      "locatorPrecision": "EQUATION_NUMBER",
      "conditions": null,
      "comparison": null,
      "searchEvidence": null
    }
  ]
}
```

**欄位白名單(伺服器端強制)。** 白名單外的 key 一律丟棄,不是遮蔽,是不接收。
`minimiseForSharing()` 會在前端跑一次,但**伺服器必須再跑一次** —— 不信任客戶端是前提,不是不禮貌。
明確拒收:`passage`、`fullText`、`rawDocument`、`fileName`、`notes`、`userEmail`、`userName`。

成功(`201`):

```json
{
  "status": "OK",
  "submissionId": "PCS-SUB-0000123",
  "accepted": [
    { "expression": "F = m a", "candidateId": "PCS-CAND-000044", "admission": "EXISTING_SOURCE_LINKED",
      "reviewState": "PENDING_HUMAN_REVIEW", "eligibleFor": ["EXPLORATORY_PREVIEW"] }
  ],
  "rejected": [
    { "expression": "…", "reason": "EXPRESSION_TOO_LONG", "length": 2411, "limit": 2000 }
  ],
  "droppedFields": ["passage", "notes"],
  "note": "共享資料庫只保存公式、必要科學描述與來源資訊;原文段落與個人資料不保存",
  "authorization": {
    "scientificFigure": false,
    "because": "入庫不給產圖授權;正式產圖仍只認 CANONICAL_VERIFIED"
  }
}
```

`authorization` 這個區塊**每次都要回**,即使全部被拒。回應裡明說「這不給你畫圖」,
比寫在文件裡有效 —— 這是 §12.3 一路下來的同一條原則:說在紀錄上,不是說在文件裡。

失敗:

| 狀態 | `reason` | 情況 |
|---|---|---|
| 400 | `MISSING_DOCUMENT_ID` / `MALFORMED_BODY` / `MISSING_IDEMPOTENCY_KEY` | 請求本身壞 |
| 413 | `PAYLOAD_TOO_LARGE` | `> 256 KiB`(`LIMITS.maxPayloadBytes`) |
| 422 | `TOO_MANY_FORMULAS` | `> 50` |
| 429 | `RATE_LIMIT_EXCEEDED` | 附 `retry-after` 秒數與 `inWindow` / `limit` |
| 503 | `SCHEMA_NOT_READY` / `STORAGE_ERROR` | fail closed,不假裝成功 |

**拒絕一定要說出是哪一條規則擋的** —— 這是 `pcs-public-submission.mjs` 的原話:
不說,使用者只會再試一次。

**冪等。** `idempotency-key` 寫進 `knowledge_submission_audit.idempotency_key`(UNIQUE)。
重放同一把 key 回 `200` 與**當初那份** `submissionId` 和結果,不重複寫入。

### 3.2 `GET /api/knowledge/candidates` — 候選查詢(公開唯讀)

```
?review_state=PENDING_HUMAN_REVIEW
?form_key=<16 hex>
?document_id=<id>
?limit=50&cursor=<ordinal>
```

```json
{
  "status": "OK", "count": 50, "nextCursor": 1340,
  "candidates": [{
    "id": "PCS-CAND-000044", "formKey": "9f2c…", "expression": "F = m a",
    "normalisedForm": "F=ma", "reviewState": "PENDING_HUMAN_REVIEW",
    "sources": [{ "documentId": "doi:…", "spanId": "p3-eq2", "page": 3,
                  "locatorPrecision": "EQUATION_NUMBER", "extractedAt": "2026-…" }],
    "verifiedByHuman": false, "grantsFigureAuthorization": false, "isCanonical": false,
    "eligibility": { "EXPLORATORY_PREVIEW": { "allowed": true, "mustLabel": true },
                     "SCIENTIFIC_FIGURE": { "allowed": false, "because": "NOT_CANONICAL" } }
  }]
}
```

`limit` 上限 **200**(與 `project-updates` 的 50 同精神,但候選量級較大)。
**必須游標分頁**,不得 `OFFSET` —— 理由在 §5.7(D1 配額)。

### 3.3 `GET /api/knowledge/candidates/:id`

單筆。`404` 回 `{ "status": "NOT_FOUND" }`。

### 3.4 `GET /api/knowledge/report` — Knowledge Acquisition Report

```json
{
  "status": "OK", "generatedAt": "2026-…",
  "summary": { "candidates": 1286, "sources": 1733, "pendingReview": 1286,
               "verifiedByHuman": 0, "figureAuthorized": 0 },
  "admissionsLast24h": { "NEW": 12, "EXISTING_SOURCE_LINKED": 5,
                         "EXISTING_UNCHANGED": 31, "HELD_SEPARATE_FOR_REVIEW": 2 },
  "eligibility": { "EXPLORATORY_PREVIEW": 1286, "SCIENTIFIC_FIGURE": 0 }
}
```

數字**從實際紀錄 `COUNT` 出來**,語意對齊 `storeSummary()`。
不得用快取的估計值;`figureAuthorized` 恆為 0 的事實必須是查出來的,不是寫死的。
快取:KV 60 秒(`cachedVisitorRead` 樣式),key 帶 schema 版本。

### 3.5 `GET /api/admin/knowledge/candidates?review_state=…` — 管理員審查佇列

需 bearer token。比公開版多:`submitterId`(加鹽雜湊,非身分)、`adjudication`、`heldSeparateBecause`。

### 3.6 `POST /api/admin/knowledge/candidates/:id/review` — 人工裁決

```json
{ "decision": "ACCEPT_AS_REVIEWED" | "REJECT" | "HOLD", "because": "<必填,人寫的句子>" }
```

**這個端點不得做的事,比它做的事重要:**

- **不得**設 `is_canonical` / `grants_figure_authorization`。晉升 canonical 是
  `physics-mathematics-corpus` 私有語料庫 + 發布流程的事,不是一個 HTTP 端點的事。
  `pcs-reference-corpus.js` 的 `promoteToReviewed()` **恆丟例外**,這裡維持同一條線。
- **不得**自動合併公式。`mayMerge()` 恆為否。
- **不得**修改既有 Canonical ID 或 `verifiedByHuman`。
- 它只動 `knowledge_candidates.review_state` 與 `review_note`,並寫一筆 `knowledge_review_audit`。

### 3.7 行為通則

| 事項 | 規定 |
|---|---|
| 方法 | 非允許方法回 `405` + `{status:"METHOD_NOT_ALLOWED"}` |
| `OPTIONS` | 回 `204` + CORS header |
| 讀不到 | fail closed:`503` + 語意碼,**永不**回空集合當作「沒有」 |
| 表不存在 | `503` + `SCHEMA_NOT_READY` |
| 快取 | 寫入端點 `no-store`;唯讀端點 `max-age=60` |

### 3.8 來源關聯與重複提交

這部分**完全沿用 Observatory 既有裁定,Backend 不自己判**:

```
同一篇、同一位置(documentId + spanId + page)   → EXISTING_UNCHANGED(UNIQUE 約束擋住)
不同篇、相同正規化式子 + 裁定 CONSISTENT_MATCH   → EXISTING_SOURCE_LINKED(加一筆來源)
不同篇、相同正規化式子 + 裁定非一致            → HELD_SEPARATE_FOR_REVIEW(各自獨立,留給人判)
```

所以 `form_key` **是索引,不是 UNIQUE** —— 同一個 `form_key` 合法地可以有多筆候選,
那正是「證據不足就各自獨立」的樣子。

---

## 4 · D1 Migration 草案

檔名 `cloudflare/migrations/0008_knowledge_acquisition_candidates.sql`,
回滾檔 `cloudflare/migrations/0008_rollback.sql`。
**本輪不執行。**

### 4.1 Schema 版本追蹤(補上目前缺的東西)

```sql
CREATE TABLE IF NOT EXISTS pcs_schema_version (
  version        INTEGER PRIMARY KEY,
  migration_file TEXT NOT NULL,
  applied_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  note           TEXT
);
-- 0001–0007 已套用但無紀錄;補登為既有事實,不重跑。
INSERT OR IGNORE INTO pcs_schema_version (version, migration_file, note) VALUES
  (1,'0001_pcs_retrospective.sql','backfilled: applied before version tracking existed'),
  (2,'0002_pcs_intelligence_layers.sql','backfilled'),
  (3,'0003_phase64_evidence_readiness.sql','backfilled'),
  (4,'0004_phase64_brief_metadata_classification.sql','backfilled'),
  (5,'0005_phase71_historical_reconstruction.sql','backfilled'),
  (6,'0006_fix_d1_quota_missing_indexes.sql','backfilled'),
  (7,'0007_event_id_and_brief_indexes.sql','backfilled'),
  (8,'0008_knowledge_acquisition_candidates.sql','knowledge acquisition V2');
```

補登 1–7 是**宣告既有事實**,不重跑任何 DDL。若使用者認為補登也算動既有資料,
可以把這段拆成獨立 migration 單獨核准。

### 4.2 候選

```sql
CREATE TABLE IF NOT EXISTS knowledge_candidates (
  ordinal                     INTEGER PRIMARY KEY AUTOINCREMENT,
  form_key                    TEXT    NOT NULL,
  expression                  TEXT    NOT NULL,
  normalised_form             TEXT    NOT NULL,
  review_state                TEXT    NOT NULL DEFAULT 'PENDING_HUMAN_REVIEW',
  review_note                 TEXT,
  reviewed_at                 TEXT,
  conditions_json             TEXT,
  comparison_json             TEXT,
  search_evidence_json        TEXT,
  adjudication_json           TEXT,
  held_separate_because       TEXT,
  created_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  updated_at                  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),

  -- 這三條 CHECK 是這張表的重點。資料庫層面讓「候選自己走進 canonical」不可表達。
  verified_by_human           INTEGER NOT NULL DEFAULT 0 CHECK (verified_by_human = 0),
  grants_figure_authorization INTEGER NOT NULL DEFAULT 0 CHECK (grants_figure_authorization = 0),
  is_canonical                INTEGER NOT NULL DEFAULT 0 CHECK (is_canonical = 0),

  CHECK (length(expression) BETWEEN 1 AND 2000),
  CHECK (length(form_key) = 16),
  CHECK (review_state IN ('PENDING_HUMAN_REVIEW','REVIEWED_ACCEPTED','REVIEWED_REJECTED','HELD'))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_candidates_form_key
  ON knowledge_candidates (form_key);
CREATE INDEX IF NOT EXISTS idx_knowledge_candidates_state_ordinal
  ON knowledge_candidates (review_state, ordinal DESC);
```

**三點設計理由:**

1. **`ordinal` 是 `AUTOINCREMENT`,`PCS-CAND-%06d` 在讀取時才組出來。**
   檔案後端的 `store.nextOrdinal += 1` 在 Worker 的併發下會撞號。交給 SQLite 發號,
   競態從根上消失,而對外的 ID 字串格式完全不變。
2. **`form_key` 不是 UNIQUE。** 見 §3.8。
3. **那三條 `CHECK (… = 0)` 是故意寫成死的。** 它們讓「待審候選取得產圖授權」
   在資料庫層面**無法被表達** —— 不靠應用層記得檢查。真要改,得走 migration,
   走 migration 就會經過人。那正是我們要的那道門。
   (代價:未來若真要在這張表裡存已核可紀錄,必須另開 migration。這是刻意的摩擦。)

### 4.3 來源

```sql
CREATE TABLE IF NOT EXISTS knowledge_candidate_sources (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  candidate_ordinal  INTEGER NOT NULL REFERENCES knowledge_candidates(ordinal) ON DELETE CASCADE,
  document_id        TEXT    NOT NULL,
  document_title     TEXT,
  span_id            TEXT,
  page               INTEGER,
  locator_precision  TEXT,
  extracted_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  linked_at          TEXT,
  linked_because     TEXT,

  -- 冪等的真正來源。sameSource(documentId, spanId, page) 的資料庫版本。
  UNIQUE (candidate_ordinal, document_id, span_id, page)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_sources_document
  ON knowledge_candidate_sources (document_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_sources_candidate
  ON knowledge_candidate_sources (candidate_ordinal);
```

SQLite 的 UNIQUE 把 `NULL` 視為互不相等,所以 `span_id` / `page` 為 NULL 時
UNIQUE 擋不住重複。**規格要求寫入前把兩者正規化為 `''` 與 `-1`**,
由應用層負責,並在測試裡釘住(§6)。

### 4.4 速率限制狀態

```sql
CREATE TABLE IF NOT EXISTS knowledge_submission_rate (
  submitter_id   TEXT    NOT NULL,          -- 加鹽雜湊,24 hex
  salt_version   INTEGER NOT NULL,
  window_start   INTEGER NOT NULL,          -- floor(now / windowMs) * windowMs
  submissions    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (submitter_id, salt_version, window_start)
);

CREATE TABLE IF NOT EXISTS knowledge_submission_repeats (
  submitter_id  TEXT    NOT NULL,
  salt_version  INTEGER NOT NULL,
  form_key      TEXT    NOT NULL,
  window_start  INTEGER NOT NULL,
  repeats       INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (submitter_id, salt_version, form_key, window_start)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_rate_window
  ON knowledge_submission_rate (window_start);
```

**為什麼是 D1 而不是 KV,或記憶體 —— GPT 特別點的那一項:**

| 方案 | 為什麼不行 / 行 |
|---|---|
| 模組層變數 | **絕對不行。** 每個 isolate 各一份,每個 colo 各一套。限 20 次/小時會變成「每個 isolate 20 次」,實際上形同無限。`screenSubmission` 的註解已經先講了這件事。 |
| KV | **不行當權威計數。** KV 最終一致(跨 colo 可達數十秒),而且**同一個 key 的寫入速率上限約每秒 1 次**。per-submitter 計數器正好是同 key 高頻寫入。KV 可以當**便宜的前置擋板**,不能當帳。 |
| D1 | **權威帳本。** `INSERT … ON CONFLICT DO UPDATE SET submissions = submissions + 1` 是單一語句的原子遞增;配額成本由 PK 決定,是點查不是掃表。 |
| Durable Object | 真正全域序列化,但要新建 DO class + 可能的付費考量。**本規格不採**(不增加付費服務),列為日後若量級上升的升級路徑。 |
| Cloudflare 原生 Rate Limiting binding | per-colo、best-effort,可當第二層。**需使用者決定**是否加(見 §7)。 |

**誠實的限制:**兩個請求同時落在不同 colo,可以各自讀到遞增前的值,
因此短暫越限是**可能的**。真正擋住重複寫入的是 §4.3 的 UNIQUE 約束,
不是計數器。計數器擋的是「量」,UNIQUE 擋的是「重複」。
把這句話寫進規格,是因為反過來說就會變成一個看起來有限制、其實沒有的系統。

窗口清理:`window_start < now - 24h` 的列由既有排程(`0 */6 * * *`)順手刪除。

### 4.5 審計

```sql
CREATE TABLE IF NOT EXISTS knowledge_submission_audit (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  at                    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  idempotency_key       TEXT    NOT NULL UNIQUE,
  submitter_id          TEXT    NOT NULL,
  salt_version          INTEGER NOT NULL,
  document_id           TEXT    NOT NULL,
  accepted_count        INTEGER NOT NULL DEFAULT 0,
  rejected_reasons_json TEXT,                 -- 只有 reason 碼,沒有式子原文
  outcome               TEXT,
  response_json         TEXT,                 -- 冪等重放要回的那一份
  contains_user_content  INTEGER NOT NULL DEFAULT 0 CHECK (contains_user_content = 0)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_audit_submitter
  ON knowledge_submission_audit (submitter_id, at DESC);

CREATE TABLE IF NOT EXISTS knowledge_review_audit (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  at                TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  candidate_ordinal INTEGER NOT NULL REFERENCES knowledge_candidates(ordinal),
  decision          TEXT NOT NULL CHECK (decision IN ('ACCEPT_AS_REVIEWED','REJECT','HOLD')),
  because           TEXT NOT NULL,
  reviewer_token_id TEXT              -- 權杖指紋前 8 hex,不是權杖
);
```

`contains_user_content` 的 `CHECK (= 0)` 與 `auditRecord()` 的同名欄位對齊 ——
那個欄位在 Observatory 是一句宣告,在這裡是一條約束。
`response_json` 存的是**已經最小化過的**回應,所以審計表也不會含原文。

### 4.6 冪等、交易、回滾

**冪等**(三層,不互相取代):

1. `idempotency_key` UNIQUE → 重放整個提交無副作用。
2. `UNIQUE(candidate_ordinal, document_id, span_id, page)` → 同篇同位置重送不新增來源。
3. `ON CONFLICT DO UPDATE SET x = x + 1` → 計數器遞增本身冪等於單一語句內。

**交易一致性 —— D1 的真實能力:**

D1 **沒有互動式交易**。唯一的原子單位是 `env.PCS_DB.batch([...])`。
而候選入庫需要「先讀既有候選 → 跑裁定 → 再寫」,讀與寫無法包在同一個 batch 裡。
因此規格要求:

- 一次提交的所有寫入(候選 / 來源 / 計數器 / 審計)**必須放進同一個 `batch()`**;
- 讀到寫之間的競態,**靠 §4.3 的 UNIQUE 約束收尾,不靠讀的結果**:
  撞到 UNIQUE 就改走 `EXISTING_UNCHANGED`,而不是回 500;
- 任何寫入失敗 → 整批不生效 → 回 `503` + `STORAGE_ERROR`,
  **且回應中的計數必須從 D1 重讀**,不得用寫入前算出來的樂觀數字。

最後這一條是前一輪踩過的坑:檔案後端寫入失敗時,報告還說 `newCandidates: 1`。
同一個錯不要在 Backend 再犯一次。

**回滾策略(可執行):**

```sql
-- cloudflare/migrations/0008_rollback.sql
-- 安全前提:0008 新增的七張表,沒有任何既有表以 FK 指向它們(方向全是新→舊或新→新),
-- 所以 DROP 不會動到 0001–0007 的任何一行資料。
DROP TABLE IF EXISTS knowledge_review_audit;
DROP TABLE IF EXISTS knowledge_submission_audit;
DROP TABLE IF EXISTS knowledge_submission_repeats;
DROP TABLE IF EXISTS knowledge_submission_rate;
DROP TABLE IF EXISTS knowledge_candidate_sources;
DROP TABLE IF EXISTS knowledge_candidates;
DELETE FROM pcs_schema_version WHERE version = 8;
-- pcs_schema_version 本身故意保留:它記錄 0001–0007 的事實,與 0008 無關。
```

回滾**會丟掉所有已提交的候選**。所以回滾前的規定動作:

```bash
wrangler d1 execute pcsbackend --command \
  "SELECT * FROM knowledge_candidates" --json > knowledge-candidates-backup.json
wrangler d1 execute pcsbackend --command \
  "SELECT * FROM knowledge_candidate_sources" --json > knowledge-sources-backup.json
```

另有 D1 Time Travel 作為帳號層的第二道保險,但**它是 Cloudflare 的功能,不是這個 repo 的程式**,
不應該當成唯一依靠。

---

## 5 · 安全與隱私

### 5.1 輸入大小與欄位白名單

| 限制 | 值 | 來源 |
|---|---|---|
| 單一式子字元 | 2000 | `LIMITS.maxExpressionChars` |
| 每次提交式子數 | 50 | `LIMITS.maxFormulasPerSubmission` |
| payload bytes | 256 KiB | `LIMITS.maxPayloadBytes` |
| 每小時提交次數 | 20 | `LIMITS.maxSubmissionsPerWindow` |
| 同一式子重複 | 3 | `LIMITS.maxRepeatsOfSameFormula` |
| 控制字元 | 一律拒 | `hasControlChars` |

payload 上限必須在**讀 body 之前**用 `content-length` 先擋一次,
不能先 `await request.json()` 再量 —— 否則 256 KiB 的限制是在 CPU 已經花掉之後才生效。
(這也呼應 OWID 那條 `exceededCpu` 的教訓:CPU 是會被打爆的那個資源。)

### 5.2 身分最小化

- 提交者身分一律 `submitterId(raw, salt)` = `sha256(salt + ":" + raw)[0:24]`。
- **不存 IP、不存 user-agent、不存 email、不存姓名。** 與 `visitor_sessions`
  只存 `session_id` 的既有先例一致。
- `raw` 用什麼:建議前端產生的長期匿名 `installId`(localStorage),
  **而非 `cf-connecting-ip`**。用 IP 當 raw 等於把 IP 以可重放的方式存進資料庫
  (雜湊空間小,可暴力還原)。這一點**需要使用者確認**(§7),因為它影響限流的有效性:
  `installId` 清掉就換一個身分。建議做法是 `installId` 為主、原生 rate-limit binding
  以 IP 為單位當第二層,而 IP **不落地**。

### 5.3 鹽的保存與輪替

- `PCS_SUBMITTER_SALT` 以 **Worker secret** 存放(`wrangler secret put`),
  `wrangler.toml` 的 `[secrets].required` 只列名稱、不列值。
  `keep_vars = true` 與 `--keep-vars` 已經保證部署不會清掉 dashboard 設定的 secret。
- **絕不進 repo、絕不進前端、絕不進回應。**
  `submitterId()` 在沒有鹽時直接丟 `TypeError`,這個行為要保留。
- 輪替:`PCS_SUBMITTER_SALT_VERSION` 整數,與鹽同時更新。
  所有表都帶 `salt_version`,所以輪替後舊列仍可讀、仍可審計,
  但**新舊身分之間的連結被切斷** —— 這是輪替的目的,不是缺陷。
  輪替當下限流窗口歸零,屬可接受代價(窗口僅 1 小時)。

### 5.4 速率限制與濫用防護

見 §4.4。三層:

1. `content-length` 預檢(最便宜)。
2. (可選,待核准)Cloudflare 原生 rate-limit binding,per-colo、以 IP 為單位、IP 不落地。
3. D1 權威計數 + UNIQUE 約束。

### 5.5 原文不進共享資料庫

- 前端 `minimiseForSharing()`。
- 伺服器端白名單**再跑一次**。
- 審計表 `contains_user_content CHECK (= 0)`。
- `rejected_reasons_json` 只存 reason 碼。
- 回應裡回 `droppedFields`,讓介面能明確告訴使用者「你貼的原文沒有被保存」。

**未授權的論文內容不公開**:候選只存式子、定位(`documentId` / `spanId` / `page` /
`locatorPrecision`)與必要科學描述。摘要、段落、PDF 都不存。

### 5.6 管理權杖不得出現在前端

這是一條**對架構的限制,不只是一句提醒**:

`/api/admin/knowledge/*` 需要 `ADMIN_API_KEY`。
因此 **Observatory 的任何頁面都不得呼叫這些端點** —— 前端是靜態站,
任何放進去的權杖都是公開的。審查介面只能是以下之一:

1. 本機工具(`node scripts/…` + 本機環境變數),或
2. 另一條有自己身分驗證的操作者路徑(不在本輪範圍)。

**本規格採 (1)。** 把審查佇列畫進公開頁面會立刻引出「那權杖放哪」這個無解的問題。

CORS:公開唯讀端點維持 `*`(與 `/api/corpus` 一致)。
`POST /api/knowledge/submissions` 建議收緊為 `https://planetarycommonstate.org` 白名單。
說明清楚:這**不是**安全邊界(任何客戶端都能偽造 Origin),只是把隨手的濫用擋在門外;
真正的限制是 §4.4 與 §5.1。

### 5.7 D1 配額

`0006` 的註解記著這件事發生過:缺索引導致 free-tier 每日 row-read 耗盡,
`/api/events` 一次呼叫 15,909 rows 掃出 100 筆,`queryEfficiency 0.00057`。

所以本規格對查詢的硬要求:

- 所有查詢都必須命中 §4.2 / §4.3 的索引;
- `/api/knowledge/candidates` **用游標(`ordinal`)不用 `OFFSET`**;
- `/api/knowledge/report` 的 `COUNT` 走 KV 60 秒快取;
- migration 套用後,對每一條查詢跑一次 `EXPLAIN QUERY PLAN`,
  確認沒有 `SCAN` 與 `USE TEMP B-TREE FOR ORDER BY`,
  **並把輸出貼進驗收報告**(`0007` 就是這樣做的,照辦)。

### 5.8 伺服器不執行使用者提交的內容

公式字串只做:長度檢查、控制字元檢查、`normaliseNotation()` 字串正規化、sha256。
**沒有 `eval`、沒有運算式求值、沒有符號計算、沒有 LaTeX 渲染。**

> **更正(2026-10-26,實作時查出)**
>
> 本文初版寫「`mayMerge()` 恆為否」。**那是錯的。**
> `pcs-formula-normalization.js` 的 `mayMerge()` 對 `STRING_IDENTICAL` 與
> `MATHEMATICALLY_EQUIVALENT` **回傳 true**。
> 恆為否的是另一支:`pcs-entry-adjudication.js` 的 `mayAutoMerge()`。
>
> 兩支名字相近,我把它們混為一談了。實質結論不變,但理由不同:
> 不存在自動合併路徑,**是因為候選入庫走的是條目裁定(`adjudicateEntryPair`),
> 而 Worker 裡沒有任何一行呼叫 `mayMerge`** —— 不是因為那支函式永遠說不行。
>
> 這個區別已經寫成測試釘住(`test/knowledge-vendor-drift.test.js`),
> 並且 `store.js` 有一條斷言禁止它出現 `mayMerge`。

---

## 6 · 與 Observatory 整合流程

```
① 分析論文(前端,既有)
   acquireFromPaper() → 擷取式子、searchForFormula() 找文獻、compare() 出 verdict
                      → 本機 report;此時尚未提交

② 提交可共享候選(新)
   minimiseForSharing(submission)        ← 原文在這裡就不進網路
   POST /api/knowledge/submissions
     + idempotency-key
   Worker: 白名單 → content-length → 讀 rate/repeats history(D1)
         → screenSubmission({ submitterId, documentId, formulas, history })
         → 對 form_key 相同的既有候選跑 adjudicateEntryPair()
         → 一個 batch() 寫入候選 / 來源 / 計數 / 審計

③ 取得實際寫入結果(新)
   回應 accepted[] 每一筆帶 candidateId + admission(四種之一)+ reviewState
   寫入失敗 → 503,且計數從 D1 重讀 → 介面顯示 PERSIST_FAILED,絕不顯示樂觀數字

④ 更新 Knowledge Acquisition Report(改接資料源)
   pcs-knowledge-report-view.js 改讀 GET /api/knowledge/report
   讀不到 → 顯示 CORPUS_UNAVAILABLE 式的明確不可用,不顯示 0

⑤ 顯示兩種資格(既有模組,只是接上)
   eligibilityOf(candidate) → STATUS_WORDS 的 zh/en 句子
     EXPLORATORY_PREVIEW  可用,畫面必須標示未驗證、附來源與假設、隔離預覽
     SCIENTIFIC_FIGURE    一律 false,because: NOT_CANONICAL
```

**兩條不變量,整合不得破壞:**

1. **待審候選不得進入正式產圖授權清單。**
   `FIGURE_AUTHORISING_STATUS = ["CANONICAL_VERIFIED"]` 不動;
   §4.2 的 `CHECK (grants_figure_authorization = 0)` 讓它在資料庫層也不可表達。
2. **探索性預覽必須看得出是探索性的。** 不是在角落加一行小字 ——
   這一條的驗收標準是人眼,屬使用者的項目,不是我的。

---

## 7 · 測試、驗收條件,與尚需批准的變更

### 7.1 單元測試(Backend repo,`cloudflare/test/knowledge-*.test.js`)

沿用既有 `node --test` 與 `test/*.test.js` 的假 env 樣式(`marine-worldpop-connection.test.js` 有現成的 R2/KV mock)。

| # | 測試 |
|---|---|
| 1 | 白名單:送 `passage` / `notes` / `userEmail` → 不落地,回應列在 `droppedFields` |
| 2 | 同篇同位置重送 → `EXISTING_UNCHANGED`,來源不增加(UNIQUE 生效) |
| 3 | `span_id` / `page` 為 null → 正規化為 `''` / `-1`,UNIQUE 仍擋住 |
| 4 | 不同篇同式子 + `CONSISTENT_MATCH_CANDIDATE` → `EXISTING_SOURCE_LINKED` |
| 5 | 不同篇同式子 + 非一致裁定 → `HELD_SEPARATE_FOR_REVIEW`,兩筆候選同 `form_key` |
| 6 | 21 次/小時 → 第 21 次 `429` + `retry-after` + `inWindow`/`limit` |
| 7 | 同式子第 4 次 → `REPEATED_SUBMISSION` |
| 8 | `257 KiB` → `413`,且**沒有** parse body |
| 9 | 重放 `idempotency-key` → `200` + 原 `submissionId`,無新列 |
| 10 | 寫入失敗 → `503`,回應計數從 D1 重讀,不出現樂觀數字 |
| 11 | 表不存在 → `503 SCHEMA_NOT_READY`,不是 500 |
| 12 | `CHECK` 生效:直接 UPDATE `grants_figure_authorization = 1` → SQL 錯誤 |
| 13 | 審查端點無 token → `401`;有 token 也**不能**改 `is_canonical` |
| 14 | `/report` 的 `figureAuthorized` 恆 0,且是 `COUNT` 出來的 |
| 15 | 沒有鹽 → `submitterId()` 丟 `TypeError`,端點回 `503` 不回明文身分 |

### 7.2 Migration 驗收(本機 → preview → 正式,逐段核准)

```bash
wrangler d1 execute pcsbackend --local --file=cloudflare/migrations/0008_knowledge_acquisition_candidates.sql
# 每一條查詢跑一次,輸出貼進報告
wrangler d1 execute pcsbackend --local --command "EXPLAIN QUERY PLAN SELECT …"
# 回滾演練:套 → 寫測試資料 → 回滾 → 確認 0001–0007 的表與列數不變
wrangler d1 execute pcsbackend --local --file=cloudflare/migrations/0008_rollback.sql
```

### 7.3 正式網站驗收(兩個使用者,人眼)

GPT 原本列的三項之一。條件:提交、去重、重新載入、隱私、權限、知識報告。
**這一項的通過與否由使用者判定**,我只負責跑完並回報我看到什麼。

### 7.4 部署後

`node scripts/production-contract.mjs` 加上 knowledge 段落的契約斷言。
那個檔案的註解已經說了為什麼:單元測試對 repo 裡的程式成立,
對線上實際在服務的東西什麼都沒說。

### 7.5 尚需使用者批准的變更

| # | 項目 | 範圍 |
|---|---|---|
| 1 | 在 `-PCS-Backend` 開分支實作 | **修改私有 repo** |
| 2 | 新檔 `cloudflare/src/knowledge/routes.js`、`cloudflare/src/auth/admin.js` | 同上 |
| 3 | `index.js` 加一條前綴分派 | 動既有進入點 |
| 4 | `0008` + `0008_rollback` 兩個 migration 檔 | 新檔 |
| 5 | **對正式 D1 套用 `0008`** | **不可逆的資料庫變更** |
| 6 | 新 secret `PCS_SUBMITTER_SALT` / `PCS_SUBMITTER_SALT_VERSION` | 需使用者自己設,我不碰任何憑證 |
| 7 | merge 到 `main`(= 自動部署 Worker) | **會動到線上** |
| 8 | `pcs-schema_version` 補登 0001–0007 | 宣告既有事實;若不接受可拆成獨立核准 |
| 9 | `submitterId` 的 `raw` 用 `installId` 還是 IP 衍生值 | **隱私取捨,請使用者定**(§5.2) |
| 10 | 是否加 Cloudflare 原生 rate-limit binding 當第二層 | 需確認不觸及付費(§4.4) |
| 11 | 公開提交端點的 CORS 是否收緊為站點白名單 | §5.6 |
| 12 | 既有三份 `adminAllowed()` 是否一併收斂 | 既有程式重構,預設**不做** |

### 7.6 本輪沒做、也不應該在本輪做的事

- 沒有修改 `-PCS-Backend` 的任何檔案。
- 沒有執行任何 migration(連 `--local` 都沒有)。
- 沒有 commit、沒有 push、沒有部署、沒有更新 R2、沒有重鑄 token。
- 沒有碰 Deep Space。
- 沒有建立第四套互不相通的資料庫:D1 這幾張表是**待審區**,
  權威 canonical 仍然是 `physics-mathematics-corpus` → R2 → `/api/corpus` 那一條鏈,
  本規格不改那條鏈的任何一段。

---

## 8 · 一句話

這一輪只確認一件事:**讓所有 PCS 使用者都能安全地把公式提交到共享候選庫,
而原本的科學驗證與產圖機制一寸都不動。**

達成它的機制不是文件裡的承諾,是三樣可檢驗的東西:
資料庫層的 `CHECK (… = 0)`、來源的 `UNIQUE`、以及 `mayMerge()` 恆為否。
前兩個讓「候選自己走進 canonical」無法被表達,第三個讓機器永遠不是那個下判斷的人。
