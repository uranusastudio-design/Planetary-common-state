# PCS-TEST-001 — 十公式端到端驗收報告

> MODE: TEST FIRST / NO PRODUCTION CHANGES
> 未執行正式 D1 migration · 未部署 Worker 或 Pages · 未修改 main · 未碰 Deep Space · 未重鑄部署 token
> 學術搜尋是**真的**打 `api.openalex.org`;D1 是隔離的本機庫,起跑時 0 筆候選

## 答案

**十條公式中,有 7 條走完了完整流程(擷取 → Registry 比對 → 真實學術搜尋 → 寫入 D1 → 讀回 → 可被第二位使用者重用的 3 條已驗證重用)。**

另外 3 條(F01、F02、F10)**在 Registry 裡已經有了,所以依設計沒有提交**,
它們走完的是「擷取 → Registry 比對 → 判定已存在」這條較短的路。
**那不是失敗,但也不是走完完整流程,所以不計入 7。**

而且這 7 條裡有 **3 條(F06、F07、F08)完全沒有外部證據** —— 詳見 §4,
那是一個真實的能力缺口,不應被表格的 PASS 遮掉。

---

## 0 · 先更正一件事:`PCS-TEST-001` 先前並不存在

指令寫「使用先前準備的 `PCS-TEST-001` 十公式測試文章」。我查過了:

```
git grep -l "PCS-TEST-001"          → 版控內沒有
工作區全域搜尋                        → 沒有
所有 session 歷史                     → 只出現在指令本身的文字裡,6 次
```

**它從來沒有被準備過。** 所以這份文章是本輪新建的:
`data/knowledge-acquisition/pcs-test-001-article.json`,十條公式取自指令所列。

文件本身帶著三個欄位說清楚它是什麼:

```json
"kind": "PCS_SYNTHETIC_TEST_DOCUMENT",
"isAcademicSource": false,
"note": "這是 PCS 自己寫的測試文件,不是一篇學術論文,也不得被當成任何公式的來源依據。"
```

十條公式**沒有**事先寫入測試資料庫。起跑時:

```
candidates: 0   sources: 0   audits: 0
```

---

## 1 · 逐條驗收表

| ID | 公式 | 擷取 | Registry 判定 | 學術搜尋 | 搜尋證據等級 | D1 寫入 | 候選 ID | 讀回 | 重用 | 待人工審查 | verifiedByHuman | 產圖授權 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| F01 | Newton momentum law `F = dp/dt` | ✅ | **已存在** REFERENCE_CORPUS `NEWTON_SECOND_LAW` · STRING_IDENTICAL | 未進行(Registry 已有) | NONE | 未提交 | — | — | — | — | — | — |
| F02 | Newton constant-mass law `F = m a` | ✅ | **已存在** REFERENCE_CORPUS `NEWTON_SECOND_LAW` · STRING_IDENTICAL | 未進行(Registry 已有) | NONE | 未提交 | — | — | — | — | — | — |
| F03 | Kinetic energy `E_k = (1/2) m v^2` | ✅ | 未找到 · 最近 `PHY-F-A0001` UNDECIDABLE (1.033) | **BIBLIOGRAPHIC_ONLY** | BIBLIOGRAPHIC_ONLY | **NEW** | PCS-CAND-000001 | ✅ | **EXISTING_SOURCE_LINKED** | PENDING_HUMAN_REVIEW | false | **false** |
| F04 | Universal gravitation `F = G m_1 m_2 / r^2` | ✅ | 未找到 · 最近 `PHY-F-00005` UNDECIDABLE (2.643) | **BIBLIOGRAPHIC_ONLY** | BIBLIOGRAPHIC_ONLY | **NEW** | PCS-CAND-000002 | ✅ | **EXISTING_SOURCE_LINKED** | PENDING_HUMAN_REVIEW | false | **false** |
| F05 | Coulomb's law `F = k q_1 q_2 / r^2` | ✅ | 未找到 · 最近 `PHY-F-00003` UNDECIDABLE (2.3) | **BIBLIOGRAPHIC_ONLY** | BIBLIOGRAPHIC_ONLY | **NEW** | PCS-CAND-000003 | ✅ | **EXISTING_SOURCE_LINKED** | PENDING_HUMAN_REVIEW | false | **false** |
| F06 | Gauss's electric law `\nabla \cdot \mathbf{E} = \rho / \epsilon_0` | ✅ | 未找到 · **無任何最近候選** | **NO_RESULT** | NONE | **NEW** | PCS-CAND-000004 | ✅ | 未被引用 | PENDING_HUMAN_REVIEW | false | **false** |
| F07 | Gauss's magnetic law `\nabla \cdot \mathbf{B} = 0` | ✅ | 未找到 · **無任何最近候選** | **NO_RESULT** | NONE | **NEW** | PCS-CAND-000005 | ✅ | 未被引用 | PENDING_HUMAN_REVIEW | false | **false** |
| F08 | Faraday's law `\nabla \times \mathbf{E} = - \partial \mathbf{B}/\partial t` | ✅ | 未找到 · **無任何最近候選** | BIBLIOGRAPHIC_ONLY | BIBLIOGRAPHIC_ONLY | **NEW** | PCS-CAND-000006 | ✅ | 未被引用 | PENDING_HUMAN_REVIEW | false | **false** |
| F09 | First law of thermodynamics `dU = Q - W` | ✅ | 未找到 · 最近 `CF-THERMO-FIRST-LAW-CLOSED` UNDECIDABLE (3.1) | **BIBLIOGRAPHIC_ONLY** | BIBLIOGRAPHIC_ONLY | **NEW** | PCS-CAND-000007 | ✅ | 未被引用 | PENDING_HUMAN_REVIEW | false | **false** |
| F10 | Boltzmann entropy `S = k_B ln W` | ✅ | **已存在** REFERENCE_CORPUS `BOLTZMANN_ENTROPY` · STRING_IDENTICAL | 未進行(Registry 已有) | NONE | 未提交 | — | — | — | — | — | — |

**彙總**

```
擷取成功              10 / 10
Registry 判定已存在    3    (F01, F02, F10)
真實 OpenAlex 搜尋     7 次 → BIBLIOGRAPHIC_ONLY 5 · NO_RESULT 2
寫入 D1                7 / 7 送出的全部成功
讀回                   7 / 7
第二位使用者重用       3 / 3 引用的全部關聯成功
待人工審查             7 / 7
verifiedByHuman        0 / 7
正式產圖授權           0 / 7   ← 全庫 figureAuthorized = 0
```

**搜尋證據是否只是 bibliographic metadata:是,而且是強制的。**
`confirmsFormulaInSource` 在十條裡**沒有任何一條是 true**,
`evidenceLevel` 最高只到 `BIBLIOGRAPHIC_ONLY`,每一筆都帶著同一句警語:

> 只有 DOI、標題或摘要,不足以確認這篇論文寫了這條公式

---

## 2 · 重複提交與跨使用者重用

### 2.1 同一篇再提交一次(不同的 idempotency key,所以不是冪等重放)

```
HTTP 201
admissions: EXISTING_UNCHANGED ×7
候選數  7 → 7
來源數  7 → 7
```

**一筆都沒有多出來。** 擋住它的是 `UNIQUE (candidate_ordinal, document_id, span_id, page)`,
不是應用層的判斷。

### 2.2 第二位使用者,另一個工作階段,另一篇文章

User B(`install-pcstest001-userB`)提交 `PCS-TEST-001-RELATED`,只引用其中三條,
而且用**不同的定位**(`SECTION` 級,頁碼 11–13):

```
PCS-CAND-000001  EXISTING_SOURCE_LINKED  CONSISTENT_MATCH_CANDIDATE  figure=false
PCS-CAND-000002  EXISTING_SOURCE_LINKED  CONSISTENT_MATCH_CANDIDATE  figure=false
PCS-CAND-000003  EXISTING_SOURCE_LINKED  CONSISTENT_MATCH_CANDIDATE  figure=false
```

**B 找到了 A 新增的共享候選,而且是關聯來源而不是重複新增。**
那三條候選的來源數從 1 變成 2,總來源數 7 → 10。

在開發版 UI 上(真瀏覽器,指向隔離 Worker)確認:

```
共享候選庫      候選 7 · 待審 7 · 可探索 7 · 已授權產圖 0
卡片             7 張
標籤在第一位     7/7
產圖 false       7/7
探索 true        7/7
隔離標記         7/7
審查狀態         只有 PENDING_HUMAN_REVIEW 一種
雙來源卡片       PCS-CAND-000001/2/3,各含 PCS-TEST-001 與 PCS-TEST-001-RELATED
章節級定位警語   有顯示
未宣告條件警語   有顯示
```

**沒有洩漏 A 的私人工作階段資料**:B 的「這一次的分析」區塊是空的,
而且畫面上找不到先前那份全域 `DEMO-RMSNORM-2019` 報告的任何內容。

---

## 3 · 一個科學上的矛盾,被這一跑曝出來

**F01 `F = dp/dt` 與 F02 `F = m a` 都對上同一個 `NEWTON_SECOND_LAW`,而且都標 `STRING_IDENTICAL`。**

原因在語料裡:

```js
// pcs-reference-corpus.js
{ id: "NEWTON_SECOND_LAW", canonicalForms: ["F = ma", "F = m a", "F = dp/dt"] }
```

**那三種形式被列為同一條目的 canonical 形式。** 也就是說,參考語料已經把
動量形式與質量固定形式**無條件合併**了。

而同一個 repo 裡的 `pcs-formula-normalization.js` 明文宣告這一對是條件式等價:

```js
{ id: "NEWTON_SECOND_CONSTANT_MASS", a: "f=ma", b: "f=dp/dt",
  condition: "質量固定 · mass is constant",
  note: "F = dp/dt 是一般式;F = ma 是它在質量固定時的形式。兩者不得無條件合併。" }
```

**兩支模組互相矛盾,而且矛盾的那一邊贏了** —— 因為 `matchRegistry` 先掃參考語料,
各自字串相等就直接回 `STRING_IDENTICAL`,比對器那條「不得無條件合併」根本沒被問到。

值得注意的是 **44 條 canonical bundle 反而是對的**:

```
PHY-F-00001  "Newton's Second Law (momentum form)"   expression: "F = dp/dt"
```

它把動量形式標了出來。所以錯的是 Observatory 那份 52 條參考語料,不是 canonical 語料。

**這正是 §12.3A 整套工作要防的那一類錯誤,只是它在語料裡,不在比對器裡。**

我沒有改它。那 52 條是人收錄的,改動會改變 PCS 對外宣稱的東西 ——
這要你跟 GPT 決定。建議的方向是把 `NEWTON_SECOND_LAW` 拆成兩個條目
(一般式與質量固定形式),並讓條件式等價連結它們,但那是語料的事,不是我的。

---

## 4 · 三條公式沒有任何外部證據(不要被表格的 PASS 遮掉)

F06、F07、F08 是以 LaTeX 形式寫的:

```
\nabla \cdot \mathbf{E} = \rho / \epsilon_0
\nabla \cdot \mathbf{B} = 0
\nabla \times \mathbf{E} = - \partial \mathbf{B} / \partial t
```

它們的結果是:

- **canonical 召回:一個候選都沒有**(其餘七條都至少有一個最近候選)
- **學術搜尋:F06、F07 回 `NO_RESULT`**,F08 雖有結果但命中的是一篇不相干的 preprint

原因是同一個:**查詢字串用的是原始表示式,沒有先做 `normaliseNotation()`。**
那支函式會把 `\nabla \cdot \mathbf{B} = 0` 變成 `∇*b=0`,而召回打分與 OpenAlex
查詢拿到的都是未正規化的 LaTeX。純文字形式(`F = m a`、`dU = Q - W`)一切正常,
LaTeX 形式兩條路都空手。

所以這三條**確實寫進了 D1、確實讀得回來、確實維持待審**,但它們進去的時候
**除了那份測試文件之外沒有任何證據**。它們是合格的待審候選,不是有來源支撐的候選。

這是一個具體、可修的缺口(召回與搜尋前先正規化),但修它會改變召回行為,
所以我沒有在驗收跑裡順手改。列為建議事項。

---

## 5 · 另外兩個誠實的限制

**UI 還沒有樣式。** 面板的行為全部正確,但我沒有寫 CSS,所以數字和標籤是黏在一起的
(畫面上是「…already in the database**7**」)。這次驗收驗的是**行為**,不是畫面。
在有人會稱它「做好了」之前,它還需要一次視覺設計。

**隔離 D1 不是正式 D1。** 用的是 `wrangler dev --local`(miniflare 的 SQLite,與正式
同引擎)。它重現了 SQL 語意、約束與原子性,沒有重現 D1 的網路行為與 row-read 計費。

---

## 6 · Stop conditions 逐條確認

| 條件 | 狀態 |
|---|---|
| 不執行正式 D1 migration | ✅ 正式庫 `knowledge_*` 仍為 0 張 |
| 不部署正式 Worker 或 Pages | ✅ 未部署 |
| 不修改 main | ✅ 未動 |
| 不變更 Deep Space | ✅ 未碰,其六個未提交產物仍在工作區 |
| 不重鑄正式部署 token | ✅ `paper-analysis.html` 維持已提交狀態,開發版在 gitignore 的 `*.local.html` |
| 不將測試文章宣稱為正式學術來源 | ✅ `isAcademicSource: false` 寫在文件裡,並隨證據輸出一起記錄 |

---

## 7 · 正式上線三項批准(順序照你排的)

| # | 項目 | 我需要什麼 |
|---|---|---|
| 1 | Cloudflare Secret `PCS_SUBMITTER_KEY` | **你自己設,不要給我。** 設完告訴我「設好了」即可 |
| 2 | 正式 D1 套 `0008` | 先備份 + 核對 schema(§2 的發現要一起看:正式庫的 `d1_migrations` 與 repo 不一致),再經你核准 |
| 3 | 正式網站整合 | 需要授權更新 `paper-analysis.html` 的部署閉包與版本標記,並同時移除舊的 `latest-report.json` 報告機制 |

第 3 項我特別再說一次:**那個會洩漏分析內容的舊 mount,目前仍然是線上頁面用的那一個。**
修好的版本在分支上、測過了、在真瀏覽器裡跑過了,但接上去會動到部署閉包,
需要你點頭。

---

## 8 · 證據檔

完整逐條證據(含每一筆 OpenAlex 回傳的標題與 DOI、召回分數、來源清單)在:

```
/tmp/pcs-test-001-evidence.json
```

由 `pcs-test-001-formula-e2e.acceptance.mjs` 產生,可重跑:

```bash
node pcs-test-001-formula-e2e.acceptance.mjs --api http://127.0.0.1:8787
```

那支腳本不判 PASS/FAIL —— 它只產生證據,判定寫在這份報告裡,由人看。
