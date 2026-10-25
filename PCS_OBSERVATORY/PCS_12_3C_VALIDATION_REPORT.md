# PCS §12.3C · 驗收報告

> MODE: CONTROLLED VALIDATION · 獨立分支。未 commit、未推 main、未部署、未更新 R2、未覆寫正式 bundle。
> 所有結論都可由相同輸入重現,指令附在各節。

## 先更正一個數字:是 47 條,不是 46 條

上一輪我說「46 條未對應」。**正確是 47 條。**

6 是**條目對**(entry-pair),其中牛頓第二定律一條對上兩筆 canonical。去重後有式子層級證據的是 **5 個 Observatory 條目**,所以 52 − 5 = **47**。

---

## TASK 1 — bundle 可重現性驗收

重新產生候選 bundle 並與現行正式 bundle 逐項比較:

```
node scripts/canonical-formula-loader.mjs --corpus ~/公式/physics-mathematics-corpus --out /tmp/bundle-candidate
```

| 檔案 | 位元組完全相同 |
|---|---|
| `formulas-0001.json` | **是** |
| `relations.json` | **是** |
| `manifest.json` | 否(差異見下) |

| 關鍵欄位 | 現行 → 候選 | |
|---|---|---|
| `formula_count` | 44 → 44 | 相同 |
| `authorization_eligible` | 3 → 3 | **相同** |
| `relation_count` | 17 → 17 | 相同 |
| `families` | `{canonical_v2:19, cf_family:25}` → 同 | 相同 |
| `dangling_relations` | 13 → 13 | 相同 |

**公式內容、ID、排序、來源、驗證狀態、產圖授權完全一致**;44 筆逐筆 JSON 比對差異為 0,ID 順序完全相同。

`manifest.json` 的差異**僅有**:新增 `corpus_commit`、`commit_authority`、`corpus_working_tree_dirty`、`corpus_inputs`、`corpus_inputs_hash` 五個 provenance 欄位,外加 `generated_at` 的時間戳改變。

**時間戳不是 provenance metadata**,我把它單獨列出:它是既有欄位,每次產生必然改變。除此之外沒有任何非 provenance 的差異。

**判定:差異未超出 provenance metadata。但我沒有覆寫正式 bundle** —— 受控更新是你的決定。

## TASK 2 — 動態資產守衛驗收

`validateDynamicAssets()` 對 18 筆逐一檢查 sha256、依賴路徑、來源 commit、以及是否仍可達:

```
checked 18 · problems [] · ok true
```

變更偵測以**注入 reader** 在隔離環境模擬,不碰任何真實檔案,而且測的是正式執行時的同一段程式:

| 模擬 | 結果 |
|---|---|
| 對其中一個資產加一行 | `UNAPPROVED_DEPENDENCY_CHANGE`,點名該檔,`was ≠ now`,**且只報這一個** |
| 依賴圖變空(資產不再被任何東西載入) | 18 筆全部 `NO_LONGER_REACHED` —— 不再可達會被回報,不會被遺忘 |

**未修改 Deep Space 凍結資產、未重鑄任何 token。** 81 條基準數量不變,且測試斷言沒有檔案同時出現在兩份紀錄裡。

### 你指出的那個區別,寫進程式了

守衛的回傳值帶兩個欄位:

```
hashProves:        內容與已記錄的內容一致
hashDoesNotProve:  來源可信、內容科學正確,或整份紀錄未被一起替換
```

這不是註解,是結果物件的一部分,並有測試斷言它存在。

## TASK 3 — 47 條未對應條目的逐條分析

分類方法可重現,且**刻意保守**:候選必須先通過名稱相似度閘門(已排除 `law` / `equation` / `theorem` 這類通用字,否則庫侖定律會跟虎克定律配對),再比對運算結構與符號重疊。

| 分類 | 條數 |
|---|---|
| INSUFFICIENT_EVIDENCE | **40** |
| MATHEMATICAL_FORM_DIFFERENCE | **5** |
| SYMBOL_NOTATION_DIFFERENCE | **1** |
| TYPOGRAPHIC_DIFFERENCE | **1** |
| PHYSICAL_CONDITION_DIFFERENCE | **0** |

### 七條有候選的,逐條證據

| Observatory | 最接近的 canonical | 分類 | Observatory 式 | Canonical 式 | 理由 |
|---|---|---|---|---|---|
| `YANG_MILLS_FIELD_STRENGTH` | CF-QFT-YANG-MILLS-LAGRANGIAN | **MATHEMATICAL_FORM_DIFFERENCE** | `F_μν = ∂_μ A_ν - ∂_ν A_μ + ig [A_μ, A_ν]` | `L = (1/(4g^2)) ∫ Tr F ∧ *F` | 運算結構不同(+-= vs */=^∫) —— 可能是同一物理的不同數學形式,也可能是不同陳述 |
| `NAVIER_STOKES_MOMENTUM` | CF-PDE-NAVIER-STOKES-MOMENTUM | **MATHEMATICAL_FORM_DIFFERENCE** | `\rho(\partial v/\partial t + v \cdot \nabla v)` | `(∂/∂t) u_i + Σ_{j=1}^{n} u_j (∂u_i/∂x_j) = ν Δ` | 運算結構不同(*+++-/=^ vs ++-///==) —— 可能是同一物理的不同數學形式,也可能是不同陳述 |
| `EULER_LAGRANGE` | CF-CM-EULER-LAGRANGE | **SYMBOL_NOTATION_DIFFERENCE** | `d/dt(\partial L/\partial \dot{q}) - \partial L` | `d/dt(∂L/∂qdot_i) - ∂L/∂q_i = 0` | 運算結構相同,符號重疊 86%,差別在寫法 |
| `NEWTON_GRAVITATION` | PHY-F-00005 | **MATHEMATICAL_FORM_DIFFERENCE** | `F = G m1 m2 / r^2` | `F = -G m1 m2 r_hat / r^2` | 運算結構不同(/=^ vs -/=^) —— 可能是同一物理的不同數學形式,也可能是不同陳述 |
| `HAMILTONS_EQUATIONS` | CF-CM-HAMILTON-Q | **MATHEMATICAL_FORM_DIFFERENCE** | `dq/dt = ∂H/∂p, dp/dt = -∂H/∂q` | `qdot_i = ∂H/∂p_i` | 運算結構不同(-////== vs /=) —— 可能是同一物理的不同數學形式,也可能是不同陳述 |
| `GAUSS_LAW_ELECTRIC` | PHY-F-00006 | **TYPOGRAPHIC_DIFFERENCE** | `div E = rho / epsilon_0` | `div E = rho/epsilon0` | 符號序列相同,差別只在分隔或排版 |
| `FUNDAMENTAL_THEOREM_CALCULUS` | PHY-F-00009 | **MATHEMATICAL_FORM_DIFFERENCE** | `int_a^b f'(x) dx = f(b) - f(a)` | `d/dx integral_a^x f(t)dt = f(x)` | 運算結構不同(-=^ vs /=^) —— 可能是同一物理的不同數學形式,也可能是不同陳述 |

### 關於 PHYSICAL_CONDITION_DIFFERENCE = 0

**這個分類目前無法成立,而不是沒有案例。** Observatory 的 52 條**沒有 conditions 欄位** —— 它們有 citation 與 `whatItDoesNotSay`,但沒有結構化的適用條件。canonical 那一側有(例如 `closed system`、`system boundary and transfer conventions specified`)。**一邊沒有欄位,就無法做條件層級的比較。**

**但案例確實存在,而且自動閘門漏掉了它:**

```
Observatory  FIRST_LAW_THERMODYNAMICS   dU = δQ - δW
Canonical    CF-THERMO-FIRST-LAW-CLOSED dU = δQ + δW
             "First law for a closed system, work-on-system convention"
```

**一個是「系統對外作功」,一個是「外界對系統作功」。** 符號完全相同、運算結構幾乎相同,差別是一個正負號 —— 而那個正負號是**約定,是物理**。這正是 `PHYSICAL_CONDITION_DIFFERENCE` 該收的案例,卻因為名稱相似度(去除通用字後 `{thermodynamics}` vs `{work, on, convention}` 交集為 0)被閘門擋掉。

**我沒有為了讓它出現而放寬閘門。** 放寬會把庫侖/虎克那種假配對一起放進來。這是分類器目前的真實限制。

### 另一個同樣形狀的限制

`YANG_MILLS_FIELD_STRENGTH` 被配到 `CF-QFT-YANG-MILLS-LAGRANGIAN`,但語料庫裡其實有 `CF-QFT-YANG-MILLS-CURVATURE` 才是真正的對應 —— 名稱相似度 0.22,低於閘門。**名稱閘門在兩邊命名習慣不同時會選錯對象。**

### 40 條 INSUFFICIENT_EVIDENCE

領域分布:量子力學 6 · 古典電動力學 4 · 偏微分方程 4 · 狹義相對論 3 · 廣義相對論 3 · 流體 3 · 複分析 3 · 熱力學 2 · 其餘各 1–2。

`MASS_ENERGY_EQUIVALENCE`、`EM_FIELD_TENSOR`、`EINSTEIN_FIELD_EQUATIONS`、`SCHRODINGER_EQUATION`、`DIRAC_EQUATION`、`CANONICAL_COMMUTATION`、`CONTINUITY_CURRENT`、`HEAT_EQUATION`、`KEPLER_THIRD_LAW`、`COULOMBS_LAW`、`AMPERE_MAXWELL`、`POYNTING_VECTOR`、`IDEAL_GAS_LAW`、`FIRST_LAW_THERMODYNAMICS`、`BOLTZMANN_ENTROPY`、`PLANCK_RELATION`、`HEISENBERG_UNCERTAINTY`、`DE_BROGLIE_WAVELENGTH`、`BORN_RULE`、`SCHRODINGER_TIME_INDEPENDENT`、`KLEIN_GORDON`、`LORENTZ_FACTOR`、`ENERGY_MOMENTUM_RELATION`、`SCHWARZSCHILD_METRIC`、`GEODESIC_EQUATION`、`INCOMPRESSIBLE_CONTINUITY`、`BERNOULLI_EQUATION`、`REYNOLDS_NUMBER`、`PYTHAGOREAN_THEOREM`、`EULERS_IDENTITY`、`EULERS_FORMULA`、`TAYLOR_SERIES`、`CAUCHY_RIEMANN`、`STOKES_THEOREM`、`DIVERGENCE_THEOREM`、`BAYES_THEOREM`、`GAUSSIAN_INTEGRAL`、`LAPLACE_EQUATION`、`POISSON_EQUATION`、`WAVE_EQUATION`

**這 40 條不代表它們是新公式**,只代表 44 條語料庫裡沒有名稱上足夠接近的候選。其中多數(薛丁格、狄拉克、愛因斯坦場方程、馬克士威四式…)在語料庫裡根本還沒收錄 —— 這是**語料庫的覆蓋範圍問題,不是比對器的問題**。

## 未解決

1. Observatory 條目**缺 conditions 欄位**,使 `PHYSICAL_CONDITION_DIFFERENCE` 無法自動判定。
2. 名稱閘門在命名習慣不同時會選錯對象(Yang–Mills)或完全漏掉(熱力學第一定律)。
3. 正式 bundle 尚未更新 provenance(等授權)。
4. 18 個模組已有基準與偵測,**尚未納入閉包**(需全站重鑄,待協調)。
5. Deep Space 兩支測試仍失敗。
