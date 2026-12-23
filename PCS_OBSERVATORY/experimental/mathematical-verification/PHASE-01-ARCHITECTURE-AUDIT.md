# PCS-MVL-01 · PHASE 01 · Architecture Audit

> **Record of 2026-12-18.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

盤點日期 2026-12-18 · 分支 `feature/pcs-mvl-01`(由 `origin/main` `cf885509` 開出)
作業方式:讀碼 + 實際執行測試,不是讀文件摘要。

---

## 0. 盤點前先更正一件事

任務書給的檢查路徑是
`PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/`。

**這棵樹存在於 `main`,但不存在於我接到任務時所在的分支
`claude/pcs-knowledge-acquisition`** —— 那條分支在實驗樹進 main 之前就切出去了。
在那條分支上做這個任務,盤點會對著一棵不存在的樹寫。

所以 `feature/pcs-mvl-01` 從 `origin/main` 開,不是從原分支接。

---

## 1. 現有能力:實測清單

### 1.1 檔案與規模

| 位置 | 檔案 | 行數 |
|---|---|---|
| `geometric-evolution/expression.mjs` | 安全十進位運算式語言 | 205 |
| `geometric-evolution/engine.mjs` | `runExperiment()` 實驗執行器 | 149 |
| `geometric-evolution/geometry.mjs` | 17 種幾何基元 | 322 |
| `geometric-evolution/analysis.mjs` | 幾何量測、演化、比較、漸近 | 310 |
| `geometric-evolution/time.mjs` | 時間網格 + 播放時鐘 | 55 |
| `geometric-evolution/worker.mjs` | Worker 封裝 | 5 |
| `geometric-evolution/export.mjs` | JSON / CSV / SVG / PNG + SHA-256 | 102 |
| `geometric-evolution/lab.mjs` | 實驗室 UI | 449 |
| `geometric-evolution/vendor/decimal.mjs` | decimal.js 10.6.0(MIT,有 provenance.json) | 4,914 |
| `pcs-gef/registry.mjs` | GEF 12 屬性 schema + 10 條公式 | 484 |
| `pcs-gef/scenes.mjs` | 無 DOM 的幾何演化計算 | 555 |
| `data/canonical-formulas/` | canonical_v2 語料庫,44 筆 | — |

### 1.2 測試覆蓋(本機實跑,2026-12-18)

```
geometric-evolution/*.test.mjs   139 tests   139 pass   0 fail
pcs-gef/gef.test.mjs              19 tests    19 pass   0 fail
```

逐檔:analysis 21、engine 20、astronomy 15、geometry 15、expression 11、
celestial-seed 11、relation-display 10、experiments 9、export 8、history 8、
time 6、renderer 3、astronomy-history 2。

**這是本任務的回歸基準線。** PHASE 06 必須回到這個數字。

### 1.3 運算能力與限制(從程式碼讀出,非推測)

`expression.mjs` `createContext({precision})`:

- 精度 **20–512 位有效數字**(`LIMITS.minPrecision` / `maxPrecision`),
  `Decimal.ROUND_HALF_EVEN`,`maxE 9e15`。
- 支援函數:`sin cos tan asin acos atan atan2 sinpi cospi sqrt abs exp ln log
  log10 floor ceil min max pow if`。
- 運算式預算:4,096 字元、512 節點、深度 64、4,096 次運算。
- 禁止識別字:`__proto__ prototype constructor eval Function globalThis window
  document process require import Infinity NaN undefined`。沒有 `eval`,沒有
  屬性存取,AST 建完即 `Object.freeze`。

`engine.mjs` `RESOURCE_BUDGET`:objects 128、vertexEvaluations 200,000、
retainedVertices 200,000、sequenceTerms 2,048、inputBytes 262,144。
`time.mjs` `MAX_SAMPLES` 4,096。

### 1.4 這個引擎已經做對、MVL 不該重做的事

這不是客套話,是不重寫核心的實際理由:

1. **誤差不被吞掉。** 加法若把非零加數整個吸收 → `PRECISION_LOSS` 丟出,
   不是悄悄回傳原值。乘除若下溢 → `UNDERFLOW`,不替換成 0。
2. **未定義就是未定義。** `0^0`、負數開根號、`tan` 太靠近極點、
   `atan2(0,0)` 各有專屬錯誤碼,沒有一個回傳「近似值」。
3. **不連續不被跨越。** `engine.mjs` 的 `possibleTimeDiscontinuity()` 會從 AST
   找出 `if` / `floor` / `ceil` / `tan` / `%` / 含 t 的分母,命中就設
   `discontinuityStatus = UNRESOLVED_BETWEEN_SAMPLES`,導數與連線在斷點處切斷。
4. **自適應細分誠實標示未認證。** `'Adaptive refinement checks midpoint chord
   error only. It is not a certified error bound'`。
5. **有限不冒充無限。** 每個結果都帶
   `'Finite sampling cannot prove limits, exact recurrence or periodicity.'`
6. **匯出可重現。** `stableJSON` 鍵排序 + SHA-256,顯示投影與科學資料分離,
   CSV 會替會被試算表當公式的字串加前綴撇號。

MVL 的驗證狀態語彙必須**繼承**這套態度,不是另立一套寬鬆的。

### 1.5 既有語彙(直接沿用,不另造)

`pcs-formula-eligibility.js`:`USE.EXPLORATORY_PREVIEW` / `SCIENTIFIC_FIGURE`,
`STATUS.VERIFIED / PENDING_CANDIDATE / CONDITIONAL_MATCH /
RELATED_NOT_PROVEN_EQUIVALENT / UNDECIDABLE`,正式產圖唯一通道
`CANONICAL_VERIFIED`。

`data/canonical-formulas/` canonical_v2 紀錄已有:`conditions[].status`、
`sources[].locator_status`、`verification_status`、`dimension_status`。
manifest 自己寫著 `"No locator, condition, source or verification status was
added by PCS."` —— 論文節點 schema 照這個形狀長,不發明平行欄位。

---

## 2. 缺口:MVL 需要而現在沒有的

| # | 缺口 | 嚴重度 | 既有可用部分 |
|---|---|---|---|
| G1 | **沒有複數。** `expression.mjs` 是實數域;`sqrt(-1)` 丟 `DOMAIN`。 | 阻斷 | `createContext().D`(decimal.js clone)可直接拿來做複數分量 |
| G2 | **沒有特殊函數。** 無 Γ、無 ζ、無 η、無 Dirichlet 特徵、無 L 函數。 | 阻斷 | 無 |
| G3 | **沒有論文物件。** 沒有 paper / theorem / lemma 的資料結構,沒有 PDF/LaTeX 解析。 | 阻斷 | canonical_v2 紀錄形狀、`buildExport` 的 SHA-256 與 provenance 寫法 |
| G4 | **沒有推導依賴圖。** GEF 有 `relations.json` 但那是公式間關係,不是證明依賴。 | 阻斷 | `relations.json` 的 dangling 檢查寫法 |
| G5 | **沒有批次。** `runExperiment` 一次跑一個實驗,沒有 sweep / 多精度交叉。 | 可補 | `runExperiment()` 本身純 CPU,可直接迴圈 |
| G6 | **沒有符號運算。** | 可延後 | `parseExpression()` 已產出凍結 AST,可作為符號層入口 |
| G7 | **沒有 Lean。** | 可延後(先做本地 CLI adapter) | 無 |
| G8 | **沒有反例搜尋。** | 可補 | `analysis.mjs` 的 `compareGeometry` 容差寫法 |

---

## 3. 由盤點決定的三個設計裁決

### 裁決一:複數做成既有 context 的擴充,不是第二套引擎

任務書寫「不建立重複的數學運算引擎」,也寫「複數如超出能力可用獨立 adapter
串接 mpmath」。這兩句會打架 —— 除非複數是**蓋在 `createContext()` 之上**的。

做法:`complex.mjs` 以 `createContext({precision}).D` 為唯一數值型別,
複數是一對 `D`。精度、捨入、`PRECISION_LOSS` / `UNDERFLOW` / `OVERFLOW` 的
行為全部繼承,不另設。

**這不是 adapter,是同一個引擎的複數層。** mpmath 之類外部引擎留在後面做
獨立交叉核對用,而且結果必須標 `engine: EXTERNAL`,不冒充 PCS 原生。

### 裁決二:臨界帶的 ζ 不准用 Dirichlet 級數

任務書第七節明文禁止。`sum 1/n^s` 只在 `Re(s) > 1` 收斂;在 `Re(s) = 1/2`
它發散,硬加會得到一個看起來像數字的垃圾。

實作用 **Borwein 交錯級數算 Dirichlet η**,再由
`ζ(s) = η(s) / (1 − 2^(1−s))` 得 ζ —— η 的交錯級數在 `Re(s) > 0` 收斂,
Borwein 加速有明確誤差上界。`Re(s) ≤ 0` 走函數方程。
`s = 1` 是極點,回 `POLE`,不回數字。
`1 − 2^(1−s) = 0`(即 `s = 1 + 2πik/ln2`)回 `INDETERMINATE_FORM`。

每個函數必須隨值帶出:定義域、奇點、分支選擇、收斂條件、所用算法、
截斷誤差、已知限制。**沒有這些欄位的數值不算結果。**

### 裁決三:工程狀態與數學狀態是兩個欄位,不是一個

`runExperiment()` 已經回 `status: 'COMPLETE' | 'PARTIAL'` —— 那是**工程**狀態,
意思是算完了。MVL 不覆用這個欄位表達數學判定。

`COMPLETE` + `NUMERICAL_PASS` 同時成立,也只代表「在所取樣點上沒找到矛盾」。
不得產生單一綜合分數。

---

## 4. 來源核對(任務書第十二節)

### 4.1 外部論文 —— 已核實

2026-12-18 由瀏覽器實讀 `arxiv.org/abs/2611.38136v2`:

- 標題:*On a complete written proof of the Generalized Riemann Hypothesis for
  Dirichlet L-Functions*
- 作者:Baiying Liu
- v1 2026-11-27 18:52:49 UTC(721 KB);v2 2026-12-01 18:50:33 UTC(844 KB)
- 分類:math.NT;math.RT
- DOI `10.48550/arXiv.2611.38136`
- 授權:arXiv nonexclusive-distrib 1.0
- **TeX 原始檔可取得**(`/src/2611.38136v2`)—— 依任務書「優先使用原始 LaTeX
  來源」,解析走 TeX,不走 PDF。

摘要自述兩件對驗證計畫直接相關的事:證明「follows Sernau's shorter
arrangement of the Alpöge construction」,以及「without reference to any part of
the Lean formalization」。後者表示**第十一節的 Lean 檢查對這篇論文不是驗證通道**
—— 論文自己聲明不依賴 Lean,所以 Lean 編譯成功與否都證不了這篇的主張。
這點要寫進報告,不是略過。

狀態:`SOURCE_VERIFIED`。

### 4.2 GPT 的實驗材料 —— 不在 Repository

`PCS-RH-001-5D.json`、`PCS-RH-001-symmetry-control.5d.json`、
`PCS-RH-001-engine-results.json`:**全 repo 搜尋,一個都沒有。**

依任務書「由 Alvin 或 GPT 提供,不得捏造內容替代」——
標 `SOURCE_HOLD`,不生成替代檔,不從 GPT 留下的數字回推檔案內容。

GPT 第一輪留下的數值(99 samples、0 invalid、50 digits、診斷範圍
20,000–1,000,000、對 70 位獨立計算最大差約 3.41 × 10⁻⁵³)記為**待重現的回歸基準**,
在我自己獨立跑出來之前不當作已驗證事實。

---

## 5. 最小更新方案

**不動**:`geometric-evolution/` 全部九個模組、`pcs-gef/`、
`data/canonical-formulas/`、Earth Observatory、Deep Space、現有 4D / 5D 頁面。
新目錄 `PCS_OBSERVATORY/experimental/mathematical-verification/` 單向 import
既有模組,既有模組不 import 它。

**新增**(每個都附 `node --test`):

| 模組 | 責任 |
|---|---|
| `verification-status.mjs` | 12 個狀態、工程/數學分離規則 |
| `paper-registry.mjs` | 論文來源紀錄、SHA-256、`EXTRACTION_HOLD`、原件不可被解析結果覆蓋 |
| `dependency-graph.mjs` | 11 種節點、7 種關係、循環/未定義變數/缺失前提/未驗證引理/推導斷點 |
| `complex.mjs` | 複數算術(蓋在 `createContext().D` 上) |
| `special-functions.mjs` | Γ、η、ζ、Dirichlet 特徵、Dirichlet L、函數方程 |
| `verification-engine.mjs` | 批次、sweep、多精度交叉、誤差來源分類 |
| `counterexample.mjs` | 反例搜尋與四種結論 |
| `report.mjs` | JSON / CSV / Markdown / HTML 報告 |
| `index.html` + `mvl.mjs` + `mvl.css` | 十個功能模組的頁面 |

**部署**:新頁面在 `experimental/` 下,不接進線上導覽,不改 `app.js`,
不進任何既有閉包,不動 `frozen-assets.json` / `deploy-cache-tokens.json`。
依推送分流規則,何時讓它從既有頁面點得到是使用者的決定。

---

## 6. 本階段沒做的事

- 沒有解析論文內容(PHASE 02)。
- 沒有評估 SymPy / Lean 的實際安裝成本(PHASE 04 前必須先評估,因為會新增後端依賴)。
- 沒有跑 PCS-RH-001(材料未到,見 4.2)。
- 沒有推送、沒有部署。
