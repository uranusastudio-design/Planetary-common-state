# PCS-MVL CHANGELOG

## 0.6.0 — 2026-12-20 · U1 原始定義域保存

Alvin 於 2026-12-20 授權 U1 本地實作。修掉一個假陽性,並且修的是產生它的
那個缺口,不是那一個案例。

**缺陷**:`main()` 直接拿 `sympy.simplify(expr)` 的結果下判定。`simplify`
回答的是它已經改寫過的那個式子。`(x**2-1)/(x-1)` 約分成 `x+1`,左式在
x = 1 未定義這件事跟著約掉,PCS 於是在實數上蓋章 `TRUE_ON_STATED_DOMAIN`。
從 `simplify` 到判定之間,沒有任何一步問過兩側在宣告定義域上是否有定義。

**新增** `domain_analysis.py`,在**化簡前的原始樹**上執行:

- D_valid = D_declared ∩ D_lhs ∩ D_rhs,四層分開記錄。
- 走訪原始 AST 收集每個運算的要求:除零、根號與分數次方、對數、反三角
  (asin/acos/atanh/acosh)、三角奇點(tan/sec/cot/csc/tanh/coth)。未登錄
  定義域規則的函數一律記為 unknown,不猜。
- 結構解析刻意使用**無假設符號**,宣告定義域只作為待交集的集合進入分析。
  帶上 `positive=True` 時 `sqrt(x**2)` 在建構階段就已經變成 `x`,偶次根的
  要求在任何人記錄它之前就消失了。`evaluate=False` 出於同一個理由。
- **`None` 不等於 `EmptySet`。**`is_empty` 回 None 一律落到
  `DOMAIN_NOT_ESTABLISHED`,絕不當成「沒有排除點」。
- 無限排除集有裁定,不是聳肩:`tan` 的奇點是 ImageSet 的 Union,它與實數
  交集的 `is_empty` 是 None;改問子集關係就能定案。

**三個新狀態**(GPT 2026-12-20 裁定):

| 狀態 | 語意 |
|---|---|
| `UNDEFINED_IN_STATED_DOMAIN` | 已**證實**宣告定義域內存在未定義點 |
| `DOMAIN_NOT_ESTABLISHED` | 尚無法確定定義域完整性 —— 不是缺陷,也不是清白 |
| `BUDGET_EXHAUSTED` | 僅宣告名稱;實際資源控制屬於 U2,本輪不碰 |

判定順序:`FALSE_WITH_WITNESS` > 已證實缺陷 > `TRUE_ON_STATED_DOMAIN` /
`DOMAIN_NOT_ESTABLISHED` > `UNDECIDED`。已證實的缺陷不等 `simplify` 完成
才成立,所以它蓋過 `UNDECIDED`;但不蓋過 `FALSE`,被駁倒是更強的結論。

**Witness 路徑**:宣告定義域內的未定義點回傳 `UNDEFINED_IN_STATED_DOMAIN`,
以結構方式判斷(substituted tree 裡的 `nan` / `zoo`),不形成浮點數、不用
`nan` 的普通數值比較代替。精確 witness 檢查未更動。

子模組以絕對路徑載入(`spec_from_file_location`),不碰 `sys.path` ——
`-I` 把腳本目錄擋在外面,正是為了讓論文旁邊放的假 `sympy.py` 進不來。

測試 196 項全過(既有 184 + 新增 12)。未推送、未部署、未安裝 Lean。
`CAP-04` 維持 `NOT_ESTABLISHED`:U1 修的是一個缺口,不是一項能力。

## 0.5.0 — 2026-12-18 · PCS-RH-001 材料發布（CC BY 4.0）

Alvin 於 2026-12-18 授權 CC BY 4.0。三個 PCS 自有的原始 JSON 連同重現結果
進入 repo，收在 `experiments/PCS-RH-001/`：

```
experiments/PCS-RH-001/
  original/      三個原始 JSON，原始位元組，未重新格式化
  reproduction/  reproduction-results.json（由 reproductions/ 移入）
  manifest.json  引擎版本、參數、捨入模式、雜湊、警告、狀態
  SHA256SUMS     所有檔案的校驗和
  LICENSE        CC BY 4.0，並寫明它**不**涵蓋什麼
  README.md      怎麼重跑、重跑出什麼、那不代表什麼
```

### 授權的邊界

`LICENSE` 把排除項寫在正文而不是附註：

1. **arXiv:2611.38136v2（Baiying Liu）不在授權範圍內，也不在這個目錄裡。**
   `PCS-RH-001-5D.json` 只記了 `source.url` 與 `source.section = 2.1`，
   以及那個構造選出的有限整數清單。整數是算術事實，不是表達；
   它們所實例化的構造是作者的。
2. **授權不是保證**。RH、GRH、Proposition 47.1 三項均記為
   `NOT_ESTABLISHED`。允許複製這些檔案，不等於宣稱它們建立了任何事。

### 新增測試（+7，共 88）

`experiment-materials.test.mjs` 守住發布物本身：

- 三個原始檔的 SHA-256 必須等於 GPT 轉交前宣告的值（硬編碼在測試裡）
- `SHA256SUMS` 與 `manifest.json` 的雜湊必須跟實際檔案一致，且不得漏列
- manifest 必須留著 RH / GRH / Proposition 47.1 = `NOT_ESTABLISHED`
  與 `precisionCrossCheckIndependence: PARTIAL`
- LICENSE 必須點名排除那篇論文
- 原始檔裡不得出現 LaTeX（`\begin{`、`\cite{`…）—— 漏出論文文本的暗號
- README 必須寫著怎麼重跑與怎麼校驗雜湊

`reproduce-rh001.test.mjs` 的「材料在就跑」跳過條件拿掉了：材料已在 repo，
現在每次都真的重跑並比對紀錄。

### 狀態

MVL 88/88、geometric-evolution 139/139、pcs-gef 19/19。未推送。
正式推送與公開發布仍待 Alvin 獨立授權。

## 0.4.0 — 2026-12-18 · PCS-RH-001 原始材料重現

### 材料完整性

三份原始 JSON 由 Alvin 從 GPT 的對話下載,解壓到獨立空目錄後逐檔算雜湊,
**三個全部與 GPT 宣告的 SHA-256 逐位元相符**,大小也相符(3,295 / 1,627 / 1,543 bytes)。
`SOURCE_HOLD` 解除。原始檔不覆寫、不修改。

### 重現結果(`reproduce-rh001.mjs`,用既有引擎,沒有寫第二套)

| 項目 | 原始 | 重現 |
|---|---|---|
| engineStatus | COMPLETE | COMPLETE |
| samples | 99 | 99 |
| invalidSamples | 0 | 0 |
| precision | 50 位 | 50 位 |
| 診斷範圍 | 20,000–1,000,000 | 同 |
| 四列 ΔR | —— | **逐位元完全相同(53 位全中)** |
| 兩條路線差 | 0 | 0 |
| 控制實驗三點 | 0 / 0.1616 / 0 | **完全相同** |
| DISCONTINUITY_NOT_RESOLVED | 有 | 有 |
| 對 70 位最大差 | 3.41032658064261825668e-53 | **3.41032658064261825668e-53**(21 位全中,在 x=960000) |

### 一個要講清楚的刻度

5D 檔的 Y 座標內建 `1000*(...)`,而 results 檔記的是 ΔR 本身 ——
5D 檔自己的 limitations 寫「Y=1000*(R(x)-R(20000))」。
所以除以 1000 是**讀它宣告的約定,不是為了對上結果調參數**。
記錄裡寫了 `declaredYScale`、出處原句與這段說明,測試會檢查這三樣都在。

### 這次重現不建立什麼

- 不建立 Proposition 47.1、RH 或 GRH 成立。這裡一個字都沒碰到它們。
- 不建立原始計算正確。同一個引擎跑兩次一致是**可重現,不是正確**。
- 70 位交叉核對標 `independence: PARTIAL` —— 兩次用同一個引擎、同一個
  decimal.js,只差精度。那量的是精度敏感度,不是演算法獨立性。
- 控制多項式的偏心零點不反駁 RH/GRH,也不反駁那篇論文。

測試 81 項全過。

---

## 0.3.0 — 2026-12-18 · GPT 的兩條數學更正

### 一、secant 步長只是診斷,不是誤差界

GPT:「下一步 secant 步長很小,不代表真實零點一定落在該誤差範圍內。」對。
兩次精度通道用的是同一份程式碼與同一個無界診斷,所以「兩次都一樣」是跟自己一致。

- `UNCERTAINTY_KINDS` —— `NUMERICAL_UNCERTAINTY_ESTIMATE`(收斂診斷)與
  `CERTIFIED_ROOT_ENCLOSURE`(有數學依據的包圍區域)分開,各自寫明
  `establishes` / `doesNotEstablish`。搜尋產出的每一個零點都帶前者的標籤。
- `CONFIRMED_COUNTEREXAMPLE` 現在需要 `certification`。沒有認證,
  **不論數字多乾淨,天花板就是 `CANDIDATE_COUNTEREXAMPLE`**。
  認證必須帶 `kind`、一個不依賴數值門檻的 `certifies(zero)`,
  以及一段寫出數學依據的 `justification` —— 三者缺一即 `INVALID_CERTIFICATION`。
- 控制實驗用 `EXACT_ALGEBRAIC`:手寫線性因式的根是字面值,實部不必量。
  zeta 與 Dirichlet L 沒有這種根 —— 這正是真實反例無法用這條路認證的原因。
  測試同時斷言:拿掉認證,同一組數字只到 CANDIDATE。

### 二、ζ(3) 與 ζ(1/2) 不是閉式驗證

GPT:「ζ(3) 與 ζ(1/2) 的高精度參考值核對不宜稱為閉式驗證。」對 ——
這兩個數沒有已知閉式,我比的是別人發表的十進位展開。

- `reference-values.mjs` —— `CLOSED_FORM` / `DECIMAL_EXPANSION` / `ZERO_LOCATION`
  三類分開。`CLOSED_FORM` 沒寫 `identity` 就拒絕(沒有閉式的東西填不進來),
  `DECIMAL_EXPANSION` 沒寫 `provenance` 也拒絕,兩者同時出現算衝突。
- `tally()` 的 `combinedTotal` 永遠是 `null`:三種證據加總會蓋掉它們的差別。

### 三、PCS-RH-001 材料檔

GPT 已從檔案庫取回三份原始 JSON 並給出 SHA-256,由 Alvin 轉交。
在原始位元組到手並核對雜湊之前,材料維持 `SOURCE_HOLD`。
**取得材料不等於數值已重現** —— 重現要用既有引擎重跑,另存
`reproduction-results`,不覆寫原始 `engine-results`。

測試 75 項全過。既有引擎 139/139 不動。

---

## 0.2.0 — 2026-12-18 · 論文來源與結構層

### 新增

- `build-paper-manifest.mjs` —— LaTeX 結構解析器。找出命題環境與其緊接的證明,
  建依賴圖,輸出 manifest。**不記錄論文本文**:每個命題物件的 `latex` 欄位寫的是
  `[withheld: N characters at line L]`,測試會檢查這件事。
- `papers/arxiv-2611.38136v2.manifest.json` —— arXiv:2611.38136v2 的結構清冊。
  雜湊、結構普查、依賴圖審計、八條 `parserLimitations`、25 條無緊接證明的命題清單。
- `build-paper-manifest.test.mjs` —— 7 項測試(合計 70)。

### 關於 manifest 裡的數字

`unrootedChains = 120`、`derivationBreaks = 65`、`unverifiedLemmas = 80`
**不是對這篇論文的指控**,是解析器與未執行狀態的產物。
這篇論文沒有任何 `definition` / `axiom` / `assumption` 環境,定義寫在散文裡,
所以圖裡沒有自立根節點。`parserLimitations` 把八條都寫在 manifest 本體裡,
任何引用這些數字的人都會先讀到它們。

### 論文本文的處置

TeX 原始檔下載到 scratchpad 的獨立空目錄,**不進 repo**。
`PCS_OBSERVATORY/` 是公開 serve 的,arXiv 的 nonexclusive-distrib 1.0
是給 arXiv 散布的權利,沒有給 PCS 轉發權。

---

## 0.1.0 — 2026-12-18 · PHASE 01 audit, PHASE 02/03 core

分支 `feature/pcs-mvl-01`,自 `origin/main` `cf885509` 開出。

### Added
- `PHASE-01-ARCHITECTURE-AUDIT.md` — 既有能力實測盤點、八項缺口、三個設計裁決。
- `complex.mjs` — 複數算術,建在既有 `createContext()` 的 Decimal 之上;
  20 位保護位數;分支選擇明文宣告。
- `special-functions.mjs` — 精確 Bernoulli 數(BigInt 有理數)、Spouge Γ、
  Euler–Maclaurin ψ 與 Hurwitz ζ、Borwein η、Riemann ζ(兩條獨立路線 + 函數方程)。
- `dirichlet.mjs` — (Z/qZ)* 分解與離散對數表、全部 φ(q) 個特徵(精確單位根指數)、
  導手與宇稱、Hurwitz 分解法的 Dirichlet L 函數、s=1 的 digamma 閉式。
- `verification-status.mjs` — 4 個執行狀態、12 個驗證狀態、每個狀態的
  「不代表什麼」、禁止綜合分數。
- `paper-registry.mjs` — 論文來源紀錄、SHA-256、原件不可覆寫、
  AI 擷取強制 `EXTRACTION_HOLD`、內嵌指令掃描(只回報)。
- `dependency-graph.mjs` — 11 節點型別、7 關係型別、循環 / 未定義變數 /
  缺失前提 / 未驗證引理 / 推導斷點 / 無根鏈 六種檢查、署名保護。
- `verification-engine.mjs` — 批次、參數掃描、同意位數、精度收斂、
  獨立交叉核對、六種誤差來源分類。
- `counterexample.mjs` — 區域零點搜尋(非單線)、不確定度估計、四種結論。
- `README.md`、`PCS-RH-001-STATUS.md`、`CHANGELOG.md`。
- 63 項新測試,全部通過。

### Changed
- 無。既有檔案一個都沒有修改。

### Not done
- PDF / LaTeX 解析器、SymPy、Lean、頁面 UI、報告產生器、PCS-RH-001 端對端驗收。
  理由與阻斷點見 `README.md` 與 `PCS-RH-001-STATUS.md`。

### Regression
```
geometric-evolution   139 pass / 0 fail   (未改動,與開分支前相同)
pcs-gef                19 pass / 0 fail   (未改動)
mathematical-verification  63 pass / 0 fail   (新增)
```

### Deployment
未部署。不在任何閉包、不在 `frozen-assets.json`、不在 `deploy-cache-tokens.json`、
沒有任何既有頁面連入。回滾 = 刪除該目錄或 revert 本分支。
