# 52 條參考語料 · 多形式條目稽核

> MODE: READ-ONLY AUDIT
> 沒有改語料 · 沒有改判定 · 沒有部署 · 沒有碰正式 D1
> 這份報告是**分流與第一輪判斷**,不是結論。語料是人收錄的,最終分類由你與 GPT 定。

## 一句話

**牛頓第二定律不是唯一的一個。它是唯一**被偵測到**的那一個** ——
因為只有它有人手寫過條件式等價宣告,所以只有它會讓比對器說出
`EQUIVALENT_UNDER_CONDITION`。

依我的第一輪判斷,52 條裡**另有 8 個條目把兩件不同的事收成了同一條**,
再加 9 個是需要宣告定義才等價的。其餘是記號差異。

---

## 1 · 為什麼這件事不能自動判

`compare()` 對兩種完全不同的情況回**同一個答案**:

```
"E = mc^2"  vs  "E = mc²"                      → UNDECIDABLE   (上標寫法)
"G + Λg = κT"  vs  "G = 8πG/c⁴ T"              → UNDECIDABLE   (有沒有宇宙常數)
```

`UNDECIDABLE` 是比對器的**能力邊界**,不是結論 —— 這句話一直寫在
`COMPARISON_MEANING` 裡。它誠實,但也因此把「看不懂的排版」與
「可能是兩個不同的陳述」裝進同一個桶子。

所以 `pcs-corpus-form-audit.mjs` 不下判定,它做分流。
分流用的字形放寬**只活在那支腳本裡**,刻意沒有放進
`pcs-notation-representations.js`:放寬正規化會讓「只是排版」那一桶變大,
而每一筆被放進那一桶的真實物理差異,就從此不會有人再看它一眼。
**稽核可以寬,產品不行。**

## 2 · 機器分流的結果

52 條、123 組形式對,其中 108 組「非無條件相同」:

| 分桶 | 數量 | 意思 |
|---|---|---|
| `DECLARED_CONDITIONAL` | 2 | 已經有人手寫過條件式等價宣告(牛頓) |
| `SPELLING_PRODUCT_LAYER` | 13 | 產品的表示法層就認得出是同一條,召回不會漏 |
| `SPELLING_AUDIT_ONLY` | 29 | 只有字形差異,但產品的表示法層目前認不出來 |
| `NEEDS_HUMAN_REVIEW` | 64 | 字形放寬後符號內容仍不同 —— 交給人 |

那 64 組分布在 **29 個條目**。下面是我對這 29 個的第一輪分類。

---

## 3 · A 類:同一條目收了兩件不同的事(8 個)

**這一類與牛頓同形,而且其中一兩個比牛頓更要緊。**

| 條目 | 兩種形式 | 差在哪 |
|---|---|---|
| **`EINSTEIN_FIELD_EQUATIONS`** | `G_μν + Λ g_μν = κ T_μν`<br>`G_μν = 8πG/c⁴ T_μν` | **有沒有宇宙常數 Λ。** 這是兩個不同的場方程,不是兩種寫法 |
| **`FUNDAMENTAL_THEOREM_CALCULUS`** | `∫_a^b f'(x) dx = f(b) − f(a)`<br>`d/dx ∫_a^x f(t) dt = f(x)` | **微積分基本定理的第二部分與第一部分,是兩個定理** |
| **`KEPLER_THIRD_LAW`** | `T² = (4π²/GM) a³`<br>`T² ∝ a³` | 等式 vs 正比關係。後者不含常數,是較弱的陳述 |
| **`BORN_RULE`** | `P = \|ψ\|²`<br>`P(x) = \|ψ(x)\|²` | 機率 vs 機率**密度**。量綱不同 |
| **`FIRST_LAW_THERMODYNAMICS`** | `dU = δQ − δW`<br>`ΔU = Q − W`<br>`dU = dQ − dW` | 微分 vs 積分形式;而且 `δ` vs `d` 是**非恰當微分**的記號,那是物理不是排版 —— 第三式等於認可一個記號錯誤 |
| **`CANONICAL_COMMUTATION`** | `[x, p] = iℏ`<br>`[x_i, p_j] = iℏ δ_ij` | 標量 vs 分量形式。後者多帶了「不同分量對易為零」這個資訊 |
| **`YANG_MILLS_FIELD_STRENGTH`** | `… + [A_μ, A_ν]`<br>`… + ig [A_μ, A_ν]` | 耦合常數約定不同 |
| **`POYNTING_VECTOR`** | `S = (1/μ₀) E×B`<br>`S = E × H` | **只在真空或線性介質中相等。** 這是條件式等價,跟牛頓同一類 |

## 4 · B 類:需要宣告定義才等價(9 個)

這一類兩式確實等價,但要**先承認一個定義**。沒有宣告,
`UNDECIDABLE` 就是誠實的答案。

| 條目 | 兩種形式 | 要先宣告的定義 |
|---|---|---|
| `IDEAL_GAS_LAW` | `PV = nRT` / `PV = NkT` | `N = n·N_A`、`R = N_A·k` |
| `COULOMBS_LAW` | `F = k q₁q₂/r²` / `F = q₁q₂/(4πε₀r²)` | `k ≡ 1/(4πε₀)` |
| `LORENTZ_FACTOR` | `1/√(1 − v²/c²)` / `(1 − β²)^(−1/2)` | `β ≡ v/c` |
| `REYNOLDS_NUMBER` | `ρvL/μ` / `vL/ν` | `ν ≡ μ/ρ` |
| `PLANCK_RELATION` | `E = hν` / `E = ℏω` | `ω = 2πν`、`ℏ = h/2π` |
| `SCHWARZSCHILD_METRIC` | `2GM/rc²` / `r_s/r` | `r_s ≡ 2GM/c²` |
| `BOLTZMANN_ENTROPY` | `W` / `Ω`、`k` / `k_B` | 同一個量的兩個符號 |
| `DE_BROGLIE_WAVELENGTH` | `λ = h/p` / `p = h/λ` | 代數重排,**無條件**等價 —— 比對器判不出來而已 |
| `LORENTZ_FORCE` | `q(E + v×B)` / `qE + qv×B` | 分配律,**無條件**等價 |

最後兩筆值得特別看:它們是真的無條件等價,只是 `compare()` 沒有對應的
具名重寫規則(目前只有 `EQUALITY_SYMMETRY` 一條)。那是**比對器的缺口**,
不是語料的問題。

## 5 · C 類:記號約定(12 個)

`HAMILTONS_EQUATIONS`(`dq/dt` vs `q̇`)、`CAUCHY_RIEMANN`(`∂u/∂x` vs `u_x`)、
`KLEIN_GORDON`(`□` vs `∂^μ∂_μ`)、`LAPLACE_EQUATION` 與 `POISSON_EQUATION`
(`∇²` vs `Δ`)、`INCOMPRESSIBLE_CONTINUITY`(`v` vs `u`)、
`ENERGY_MOMENTUM_RELATION`(展開寫法)、`BERNOULLI_EQUATION`(`constant` vs `C`)、
`AMPERE_MAXWELL`、`HEISENBERG_UNCERTAINTY`、`TAYLOR_SERIES`、`DIVERGENCE_THEOREM`。

這一類不需要人判物理,但它們說明一件事:
**產品的表示法層目前只處理向量算子與希臘字母**,上下標、`√`/`sqrt`、
`∫`/`int`、`Σ`/`sum`、組合附加符號都還認不出來。
那會讓召回漏掉 —— 跟高斯定律當初漏掉是同一個毛病,只是換了字元。

---

## 6 · 我沒有做的事,以及為什麼

**沒有改語料。** A 類那 8 個條目是不是該拆開、B 類那 9 個該不該補定義宣告,
都會改變 PCS 對外宣稱的東西。那 52 條是人收錄的。

**沒有把上面的分類寫進 `FORM_CONDITIONS`。** 寫進去等於用我的物理判斷
取代人工審查,而這個模組的整個設計就是為了不讓那件事發生。
上一輪牛頓那三條之所以可以寫,是因為 **12.3A 指令裡人已經寫過那個條件**,
我只是把它放到可以被機器讀的位置,而且 basis 標成
`PCS_INFERRED_PENDING_REVIEW` 而不是 `SOURCE_STATED`。

**沒有把稽核的字形放寬搬進產品。** 理由在 §1。

---

## 7 · 建議的下一步(等你與 GPT 決定)

照我判斷的輕重排:

1. **`EINSTEIN_FIELD_EQUATIONS` 與 `FUNDAMENTAL_THEOREM_CALCULUS` 先處理。**
   前者是有無 Λ 的兩個方程,後者是兩個定理 —— 這兩筆被當成同一條目引用時,
   錯得最明顯。
2. **`FIRST_LAW_THERMODYNAMICS` 的 `dU = dQ − dW` 建議移除。**
   `δ` 是非恰當微分的記號,寫成 `d` 在熱力學裡是錯的。這一筆不是「另一種寫法」。
3. **`POYNTING_VECTOR` 補條件宣告**,做法與牛頓完全相同(只在線性介質相等)。
4. **B 類九筆補定義宣告**,`FORM_CONDITIONS` 的結構已經能承載。
5. **`DE_BROGLIE` 與 `LORENTZ_FORCE` 應該加具名重寫規則**到
   `REWRITE_RULES`(代數重排、分配律),那會讓它們從 `UNDECIDABLE` 升到
   `MATHEMATICALLY_EQUIVALENT` —— 那是**比對器**的改進,不動語料。
6. 表示法層補上下標與數學符號,降低 C 類造成的召回漏失。

重跑這份稽核:

```bash
node pcs-corpus-form-audit.mjs          # 逐條
node pcs-corpus-form-audit.mjs --json   # 證據檔
```
