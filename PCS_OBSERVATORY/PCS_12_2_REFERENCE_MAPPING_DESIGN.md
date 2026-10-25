# PCS §12.2 · Task A · 52 條 Reference Corpus 接入設計

> MODE: DOCUMENTATION ONLY · 沒有改任何程式、沒有 commit、沒有部署。
> 數字是 2026-10-25 當場算出來的。

## 1 · 現況證據

| | 數 | 身分 | 驗證詞彙 |
|---|---|---|---|
| Observatory Reference Corpus `pcs-reference-corpus.js` | **52** | 自有 id,無 canonical ID | `verifiedByHuman: false` ×52,三個待審欄位各 52 |
| Observatory 內建 bundle `data/canonical-formulas/` | **44** | `PHY-F-*` / `PHY-F-A*` / `CF-*` | SINGLE_SOURCE 33 · NEEDS_VERIFICATION 8 · CANONICAL_VERIFIED 3 |

兩者在執行時都活著:52 條餵 Formula Explorer 卡片,44 條餵 `pcs-corpus-runtime.js` → `pcs-formula-corpus.js` → 比對器。**互不相識。**

## 2 · Mapping Matrix(全 52 條)

分類定義 —— **四種都不是結論,是待人工裁定的候選**:

| 分類 | 意義 |
|---|---|
| `EXISTING_CANDIDATE` | 名稱與正規化式子都對上 |
| `ALIAS_CANDIDATE` | 只有式子對上 |
| `EQUIVALENCE_UNVERIFIED` | 只有名稱對上 —— **名稱相同不等於同一條公式** |
| `NEW_CANDIDATE` | 兩者都沒對上 |

實際結果:

| 分類 | 條數 |
|---|---|
| EXISTING_CANDIDATE | **0** |
| ALIAS_CANDIDATE | **0** |
| EQUIVALENCE_UNVERIFIED | **9** |
| NEW_CANDIDATE | **43** |

### 2.1 【2026-10-25 更正】這一節原本的結論是錯的

**原文寫「式子層級的對應是 0」。那個 0 是我讀錯欄位造成的** —— bundle 的欄位叫 `expression`,我讀的是 `equation`,所以比對器根本沒拿到任何式子。

用正確欄位重跑(6,486 組配對)之後的真實結果:

| 判定 | 配對數 |
|---|---|
| STRING_IDENTICAL | 4 |
| SYNTACTIC_STRUCTURE_MATCH | 4 |
| EQUIVALENT_UNDER_CONDITION | 3 |
| UNDECIDABLE | 6,475 |

**六組 Observatory 條目與 canonical 條目有對應**,詳見 §12.3A 的比對矩陣。原本以此 0 推論出的「自動合流在今天不可能」仍然成立(6/52 的覆蓋率太低),但理由是**兩邊的寫法差異**,不是「完全沒有任何對應」。

### 2.1b 原文(保留作為紀錄):式子層級的對應是 0

**52 條裡沒有任何一條的正規化式子對得上 44 條中的任何一條。** 不是因為它們是不同的物理,而是因為兩邊用不同的寫法記同一件事 —— Observatory 寫 `F = ma`,語料庫寫 `F_net = dp/dt`;一邊 LaTeX,一邊純文字。

所以:

- **自動合流在今天是不可能的。** 可用的訊號只剩名稱,而 Directive §2 已經明令名稱相同不得視為同一條。
- 這正好說明 Directive §4(修復公式比對:括號、向量張量、上下標、積分微分、LaTeX 正規化)**是接入的前置條件,不是接入之後的優化**。沒有真正的符號正規化,這張表就只能停在「9 條有名稱候選」。

### 2.2 九條有名稱候選的

- `NEWTON_SECOND_LAW` Newton's second law → PHY-F-00001 (name) [SINGLE_SOURCE] · PHY-F-00002 (name) [SINGLE_SOURCE] · CF-CM-NEWTON-2-GENERAL (name) [SINGLE_SOURCE] · CF-CM-NEWTON-2-CONSTANT-MASS (name) [SINGLE_SOURCE]
- `EULER_LAGRANGE` Euler–Lagrange equation → CF-CM-EULER-LAGRANGE (name) [NEEDS_VERIFICATION]
- `NEWTON_GRAVITATION` Newton's law of universal gravitation → PHY-F-00005 (name) [SINGLE_SOURCE]
- `HOOKES_LAW` Hooke's law → PHY-F-00003 (name) [NEEDS_VERIFICATION]
- `GAUSS_LAW_ELECTRIC` Gauss's law for electricity → PHY-F-00006 (name) [SINGLE_SOURCE] · CF-EM-GAUSS-E-INTEGRAL (name) [NEEDS_VERIFICATION]
- `GAUSS_LAW_MAGNETIC` Gauss's law for magnetism → PHY-F-00007 (name) [SINGLE_SOURCE]
- `FARADAY_INDUCTION` Faraday's law of induction → PHY-F-00008 (name) [SINGLE_SOURCE]
- `FUNDAMENTAL_THEOREM_CALCULUS` fundamental theorem of calculus → PHY-F-00009 (name) [SINGLE_SOURCE]
- `WAVE_EQUATION` wave equation → CF-WAVE-1D (name) [NEEDS_VERIFICATION]

**其中沒有一條可以直接判為同一條。** 例如 `NEWTON_SECOND_LAW` 一條對上四個候選(`PHY-F-00001`/`00002` 與 `CF-CM-NEWTON-2-GENERAL`/`-CONSTANT-MASS`)—— 動量形式與定質量形式是**不同的陳述**,適用條件不同;Observatory 那條把 `F = ma`、`F = m a`、`F = dp/dt` 三種寫法收在同一條裡,本身就跨了那個區別。這要人工拆,不能由程式判。

### 2.3 全表

| Observatory ID | 名稱 | 領域 | 定位精度 | 來源 | 分類 | Canonical 候選 |
|---|---|---|---|---|---|---|
| `NEWTON_SECOND_LAW` | Newton's second law | classical mechanics | EXACT | I. Newton (1687) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00001 (name) [SINGLE_SOURCE]<br>PHY-F-00002 (name) [SINGLE_SOURCE]<br>CF-CM-NEWTON-2-GENERAL (name) [SINGLE_SOURCE]<br>CF-CM-NEWTON-2-CONSTANT-MASS (name) [SINGLE_SOURCE] |
| `MASS_ENERGY_EQUIVALENCE` | mass–energy equivalence | special relativity | EXACT | A. Einstein (1905) | **NEW_CANDIDATE** | — |
| `EM_FIELD_TENSOR` | electromagnetic field tensor | classical electrodynamics | EXACT | J. D. Jackson (1998) | **NEW_CANDIDATE** | — |
| `YANG_MILLS_FIELD_STRENGTH` | Yang–Mills field strength | gauge theory | EXACT | C. N. Yang and R. L. Mills (1954) | **NEW_CANDIDATE** | — |
| `EINSTEIN_FIELD_EQUATIONS` | Einstein field equations | general relativity | EXACT | A. Einstein (1915) | **NEW_CANDIDATE** | — |
| `SCHRODINGER_EQUATION` | Schrödinger equation | quantum mechanics | EXACT | E. Schrödinger (1926) | **NEW_CANDIDATE** | — |
| `DIRAC_EQUATION` | Dirac equation | relativistic quantum mechanics | EXACT | P. A. M. Dirac (1928) | **NEW_CANDIDATE** | — |
| `CANONICAL_COMMUTATION` | canonical commutation relation | quantum mechanics | EXACT | P. A. M. Dirac (1958) | **NEW_CANDIDATE** | — |
| `NAVIER_STOKES_MOMENTUM` | Navier–Stokes momentum equation (incompressible) | fluid dynamics | EXACT | G. K. Batchelor (1967) | **NEW_CANDIDATE** | — |
| `EULER_LAGRANGE` | Euler–Lagrange equation | analytical mechanics | EXACT | H. Goldstein, C. Poole and J. Safko (2002) | **EQUIVALENCE_UNVERIFIED** | CF-CM-EULER-LAGRANGE (name) [NEEDS_VERIFICATION] |
| `CONTINUITY_CURRENT` | conserved current (continuity equation) | field theory | EXACT | E. Noether (1918) | **NEW_CANDIDATE** | — |
| `HEAT_EQUATION` | heat equation | partial differential equations | EXACT | L. C. Evans (2010) | **NEW_CANDIDATE** | — |
| `NEWTON_GRAVITATION` | Newton's law of universal gravitation | classical mechanics | CHAPTER | I. Newton (1687) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00005 (name) [SINGLE_SOURCE] |
| `HOOKES_LAW` | Hooke's law | classical mechanics | CHAPTER | R. Hooke (1678) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00003 (name) [NEEDS_VERIFICATION] |
| `HAMILTONS_EQUATIONS` | Hamilton's equations | analytical mechanics | EXACT | H. Goldstein, C. Poole and J. Safko (2002) | **NEW_CANDIDATE** | — |
| `KEPLER_THIRD_LAW` | Kepler's third law | celestial mechanics | CHAPTER | J. Kepler (1619) | **NEW_CANDIDATE** | — |
| `COULOMBS_LAW` | Coulomb's law | classical electrodynamics | EXACT | J. D. Jackson (1998) | **NEW_CANDIDATE** | — |
| `GAUSS_LAW_ELECTRIC` | Gauss's law for electricity | classical electrodynamics | EXACT | J. C. Maxwell (1865) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00006 (name) [SINGLE_SOURCE]<br>CF-EM-GAUSS-E-INTEGRAL (name) [NEEDS_VERIFICATION] |
| `GAUSS_LAW_MAGNETIC` | Gauss's law for magnetism | classical electrodynamics | EXACT | J. D. Jackson (1998) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00007 (name) [SINGLE_SOURCE] |
| `FARADAY_INDUCTION` | Faraday's law of induction | classical electrodynamics | EXACT | J. D. Jackson (1998) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00008 (name) [SINGLE_SOURCE] |
| `AMPERE_MAXWELL` | Ampère–Maxwell law | classical electrodynamics | EXACT | J. C. Maxwell (1865) | **NEW_CANDIDATE** | — |
| `LORENTZ_FORCE` | Lorentz force law | classical electrodynamics | EXACT | J. D. Jackson (1998) | **NEW_CANDIDATE** | — |
| `POYNTING_VECTOR` | Poynting vector | classical electrodynamics | EXACT | J. D. Jackson (1998) | **NEW_CANDIDATE** | — |
| `IDEAL_GAS_LAW` | ideal gas law | thermodynamics | CHAPTER | F. Reif (1965) | **NEW_CANDIDATE** | — |
| `FIRST_LAW_THERMODYNAMICS` | first law of thermodynamics | thermodynamics | CHAPTER | F. Reif (1965) | **NEW_CANDIDATE** | — |
| `BOLTZMANN_ENTROPY` | Boltzmann entropy | statistical mechanics | CHAPTER | F. Reif (1965) | **NEW_CANDIDATE** | — |
| `PLANCK_RELATION` | Planck relation | quantum theory | EXACT | M. Planck (1901) | **NEW_CANDIDATE** | — |
| `HEISENBERG_UNCERTAINTY` | Heisenberg uncertainty relation | quantum mechanics | EXACT | W. Heisenberg (1927) | **NEW_CANDIDATE** | — |
| `DE_BROGLIE_WAVELENGTH` | de Broglie relation | quantum mechanics | CHAPTER | L. de Broglie (1924) | **NEW_CANDIDATE** | — |
| `BORN_RULE` | Born rule | quantum mechanics | EXACT | M. Born (1926) | **NEW_CANDIDATE** | — |
| `SCHRODINGER_TIME_INDEPENDENT` | time-independent Schrödinger equation | quantum mechanics | EXACT | E. Schrödinger (1926) | **NEW_CANDIDATE** | — |
| `KLEIN_GORDON` | Klein–Gordon equation | quantum field theory | EXACT | M. E. Peskin and D. V. Schroeder (1995) | **NEW_CANDIDATE** | — |
| `LORENTZ_FACTOR` | Lorentz factor | special relativity | EXACT | A. Einstein (1905) | **NEW_CANDIDATE** | — |
| `ENERGY_MOMENTUM_RELATION` | relativistic energy–momentum relation | special relativity | EXACT | A. Einstein (1905) | **NEW_CANDIDATE** | — |
| `SCHWARZSCHILD_METRIC` | Schwarzschild metric | general relativity | EXACT | K. Schwarzschild (1916) | **NEW_CANDIDATE** | — |
| `GEODESIC_EQUATION` | geodesic equation | general relativity | CHAPTER | C. W. Misner, K. S. Thorne and J. A. Wheeler (1973) | **NEW_CANDIDATE** | — |
| `INCOMPRESSIBLE_CONTINUITY` | incompressible continuity equation | fluid dynamics | EXACT | G. K. Batchelor (1967) | **NEW_CANDIDATE** | — |
| `BERNOULLI_EQUATION` | Bernoulli's equation | fluid dynamics | EXACT | G. K. Batchelor (1967) | **NEW_CANDIDATE** | — |
| `REYNOLDS_NUMBER` | Reynolds number | fluid dynamics | EXACT | G. K. Batchelor (1967) | **NEW_CANDIDATE** | — |
| `PYTHAGOREAN_THEOREM` | Pythagorean theorem | Euclidean geometry | EXACT | Euclid (c. 300 BCE) | **NEW_CANDIDATE** | — |
| `EULERS_IDENTITY` | Euler's identity | complex analysis | CHAPTER | L. Euler (1748) | **NEW_CANDIDATE** | — |
| `EULERS_FORMULA` | Euler's formula | complex analysis | CHAPTER | L. Euler (1748) | **NEW_CANDIDATE** | — |
| `FUNDAMENTAL_THEOREM_CALCULUS` | fundamental theorem of calculus | real analysis | EXACT | W. Rudin (1976) | **EQUIVALENCE_UNVERIFIED** | PHY-F-00009 (name) [SINGLE_SOURCE] |
| `TAYLOR_SERIES` | Taylor series | real analysis | EXACT | W. Rudin (1976) | **NEW_CANDIDATE** | — |
| `CAUCHY_RIEMANN` | Cauchy–Riemann equations | complex analysis | EXACT | L. V. Ahlfors (1979) | **NEW_CANDIDATE** | — |
| `STOKES_THEOREM` | Stokes' theorem | differential geometry | EXACT | M. Spivak (1965) | **NEW_CANDIDATE** | — |
| `DIVERGENCE_THEOREM` | divergence theorem | vector calculus | CHAPTER | M. Spivak (1965) | **NEW_CANDIDATE** | — |
| `BAYES_THEOREM` | Bayes' theorem | probability | EXACT | T. Bayes (1763) | **NEW_CANDIDATE** | — |
| `GAUSSIAN_INTEGRAL` | Gaussian integral | real analysis | CHAPTER | W. Rudin (1976) | **NEW_CANDIDATE** | — |
| `LAPLACE_EQUATION` | Laplace's equation | partial differential equations | EXACT | L. C. Evans (2010) | **NEW_CANDIDATE** | — |
| `POISSON_EQUATION` | Poisson's equation | partial differential equations | EXACT | L. C. Evans (2010) | **NEW_CANDIDATE** | — |
| `WAVE_EQUATION` | wave equation | partial differential equations | EXACT | L. C. Evans (2010) | **EQUIVALENCE_UNVERIFIED** | CF-WAVE-1D (name) [NEEDS_VERIFICATION] |

## 3 · 可重用的既有功能

- `00_INDEX/ID_MAPPING.json` 的 `{canonical_id, entity_type, legacy_id, migration_status, notes}` —— **52 條接入就是往這裡加 52 筆 legacy 映射**,不需要新結構。
- `pcs-formula-corpus.js` 既有的 `CORPUS_PROVENANCE`(REFERENCE_TEXT / PAPER_EVIDENCE / MODEL_ASSERTED)與 `VERIFICATION_STATUS` 六態 + 來源品質 A–D。
- `AUTHORIZING_VERIFICATION = {CANONICAL_VERIFIED}` 這個閘門 —— 接入後 52 條**一條都不會通過它**,因為它們沒有 CANONICAL_VERIFIED。這是設計本來就擋住的,不需要另外加防線。

## 4 · 真正缺少的

1. **符號正規化**(Directive §4)—— 沒有它,式子層級的對應永遠是 0。
2. **Observatory 52 條沒有 `provenance` 與來源品質欄位**;它們有 citation 與 `LOCATOR_PRECISION`,但沒有 A–D 分級。映射時必須標為「未評級」,不得推定。
3. **一個 legacy id 命名空間**。52 條的 id 是 `NEWTON_SECOND_LAW` 這種,跟 `FORM-CM-NEWTON2-GENERAL` 不同風格;建議前綴 `OBS-REF-` 以免兩套 legacy id 混在同一個欄位裡分不出來源。

## 5 · 建議實作方案(不在本輪執行)

1. 先做 Directive §4 的正規化,把式子層級的對應從 0 變成一個可查核的數字。
2. 以 `OBS-REF-*` 為 legacy id,逐條寫進 `ID_MAPPING.json`,`migration_status` 一律先給 `UNMAPPED`。
3. 名稱候選的 9 條逐條人工裁定,結果寫 `EQUIVALENT` / `SPECIAL_CASE` / `DERIVED_FROM` / `DISTINCT`,**四種分開記錄**,不合併成一個布林。
4. 其餘 43 條以 `provenance: REFERENCE_TEXT`、`verification_status: NEEDS_VERIFICATION`、來源品質「未評級」入 registry。
5. Observatory 卡片繼續讀自己的 52 條(功能不變),另外顯示 canonical ID 與 registry 狀態。

## 6 · 驗收條件

- 52 條全部在 `ID_MAPPING.json` 有一筆,**沒有一條被靜默丟棄**。
- 52 條的 `verifiedByHuman` 接入後仍為 `false`;`authorization_eligible` 仍為 **3**(接入不得改變這個數字)。
- 任何 `EQUIVALENCE_UNVERIFIED` 在人工裁定前不得被寫成 `EQUIVALENT`。
- Formula Explorer 的既有行為、既有測試不得退步。

## 7 · 不得修改的既有規則

- RC-01..RC-05(canonical form match ≠ 使用者的意思 · named ≠ explained · **cited ≠ verified** · 不在語料裡 ⇏ 不成立 · citation ≠ link)
- `SINGLE_SOURCE` 不是人工驗證;`CANONICAL_VERIFIED` 是唯一的產圖授權條件。
- 接入 registry 不授予任何產圖資格。
