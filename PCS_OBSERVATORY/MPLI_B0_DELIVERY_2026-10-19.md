# MPLI · B0 — Delivery Report
**2026-10-19 · STATUS: PROPOSED / NOT FROZEN · 沒有部署,沒有碰頁面,沒有重鑄 token**

> 照 GPT 的 Section E 九項交付。B0 做完的是**代數核心**,不是圖像語言。

---

## E1 · 新增的檔案(改動的:零)

| 檔案 | 是什麼 |
|---|---|
| `pcs-mpli-algebra.js` | Algebra Verification Layer · 精確 2×2 複數運算 |
| `pcs-mpli-diagram.js` | Typed Diagram AST |
| `pcs-mpli-rules.js` | Rewrite Rule Registry |
| `pcs-mpli-b0.test.mjs` | 35 支正反見證 |

**既有檔案一個都沒改。** 沒有動凍結圖元,沒有動 `MATCH_STRENGTH`,沒有碰任何 `.html`。

---

## E2 · 數學定義與約定

向量空間 `H = C²`,標準基底 `|0⟩, |1⟩`。

```
X = [[0, 1], [1, 0]]        Z = [[1, 0], [0, -1]]
Y = [[0, -i], [i, 0]]       I = [[1, 0], [0, 1]]
```

**Y 採標準約定 `Y = iXZ`。這條約定是寫出來的,不是假設的** —— 換一個 Y 約定,五條裡有兩條會變。

**精確性:** 元素是**高斯整數**(`a + bi`,a、b 為整數)。I、X、Y、Z 及其任何乘積都落在這個環裡,所以 **B0 不用浮點、不做捨入**。非整數輸入**直接拒絕**:

> `B0 arithmetic is exact over the Gaussian integers · 0.5 + 0i is not one of them · a non-integer entry would have to be rounded, and a rounded check is not a verification`

---

## E3 · 正向見證(5/5 嚴格相等)

| id | 主張 | 結果 |
|---|---|---|
| `X2` | `X² = I` | STRICT_EQUAL |
| `Z2` | `Z² = I` | STRICT_EQUAL |
| `ZX_ANTI` | `ZX = -XZ` | STRICT_EQUAL |
| `Y_DEF` | `Y = iXZ` | STRICT_EQUAL |
| `XY` | `XY = iZ` | STRICT_EQUAL |

## E4 · 反向見證

| 測試 | 期望 | 實際 |
|---|---|---|
| `ZX = XZ`(漏號) | 拒絕,並指出漏掉的因子 | `EQUAL_UP_TO_PHASE` · phase `-1` · **holds false** · 「the claim omits a factor of -1」 |
| `Y = XZ`(漏 i) | 拒絕 | phase `-i` · holds false |
| 同一句改成 phase-insensitive | 成立,**但結果仍不是 STRICT_EQUAL** | 分開記 |
| 沒宣告 phase 敏感性 | **throw** | 「an undeclared phase is how a required factor goes missing」 |
| `X = I` | `NOT_EQUAL`,**不是** equal-up-to-phase | ✅ |
| 零矩陣 | **不得**回報成「對任何東西都 equal up to phase」 | `A_ZERO_MATRIX_HAS_NO_PHASE` |

**關於反向見證我修過自己一個錯,留著:** 我原本斷言 `Y` vs `XZ` 的漏掉因子是 `i`。**是 `-i`** —— `Y = iXZ` 所以 `XZ = -iY`。**程式是對的,我的斷言是錯的。**

---

## E5 · 兩個介面

### Typed Diagram AST
`WIRE_TYPE`(QUBIT)· `NODE_KIND`(INPUT/OUTPUT/OPERATOR/SCALAR)· `PORT_DIRECTION` · `port()` · `provenance()` · `node()` · `edge()` · `diagram()` · `operatorWord()`

型別檢查在建構時做:邊必須**從 OUT 到 IN**、線型別相同、**同一個 port 不得接兩次**。不合格的圖**帶著 errors 回傳,不丟掉** —— 工作區要能把哪裡錯給人看。

兩個硬守衛:
- **`provenance()`:只有 `SOURCE_DERIVED` 可以帶 `documentId`。** 其他身分帶 documentId → throw「would be a fabricated source」;`SOURCE_DERIVED` 沒有 documentId → throw「a source nobody can find」。**MPLI 一律用 `USER_PROVIDED_EXPRESSION`,直到裁定 ② 落定。**
- **`equivalenceFromAppearance()` 永遠 throw** ——「two diagrams looking alike is not a mathematical relation between them · **NO EQUIVALENCE FROM VISUAL GEOMETRY**」

每個 diagram 都帶 `languageClaim: GENERIC_OPERATOR_DIAGRAM` 與 `isJaffeLiuChargedString: false`。

### Rewrite Rule Registry
每條規則十個必填欄位(六個文件欄位 + status + 版本 + 樣式 + 替換),少一個就 throw。

**3 條可用 · 2 條 BLOCKED**

| id | status | source |
|---|---|---|
| `PAULI.XX_TO_I` | ALGEBRA_VERIFIED | Nielsen & Chuang (2010) §2.1.3 |
| `PAULI.ZZ_TO_I` | ALGEBRA_VERIFIED | 同上 |
| `PAULI.ZX_TO_XZ` | ALGEBRA_VERIFIED · **UP_TO_PHASE,expectedPhase −1** | 同上 |
| `JAFFE_LIU.PARAISOTOPY` | **BLOCKED** | 「definitions not yet read」 |
| `JAFFE_LIU.BRAID` | **BLOCKED** | 「inventing a braid rule is explicitly forbidden until the source is read」 |

**可用的三條引的是教科書約定,不是 Jaffe–Liu。** 有一支測試專門擋這件事:`assert !/Jaffe|Liu/.test(r.source)`。說成 Jaffe–Liu 支持,正是 `REFERENCE CITATION ≠ RULE PROOF` 禁止的那種混淆。

**R3 兩軸分開:** 被拒絕的嘗試 `verdict` 是 **`null`**,不是 `UNSUPPORTED_REPRESENTATION`,而且 `producedNode: false` / `changedOriginal: false`。測試明文斷言這兩件不同。

**R2:** `promoteToProven()` 永遠 throw ——「a single passing case is not one」。任何被接受的改寫 `isProvenEquivalence: false`、`isJaffeLiuVerified: false`。

---

## E6 · 獨立代數證據

不經過模組的斷言表,直接乘出來:

```
X·X  = [[1, 0], [0, 1]]
Z·Z  = [[1, 0], [0, 1]]
Z·X  = [[0, 1], [-1, 0]]
X·Z  = [[0, -1], [1, 0]]      →  Z·X = -X·Z  ✓
Y    = [[0, -i], [i, 0]]      →  Y = i·X·Z   ✓
X·Y  = [[i, 0], [0, -i]]      →  X·Y = i·Z   ✓
```

測試裡另有一支**不讀 `B0_RELATIONS` 清單**、自己用 `mMul`/`mScale` 重算五條的案例 —— 這樣清單寫錯時測試會紅,而不是跟著錯。

**每次 `applyRule` 都重算一次代數,不信任註冊表。** 規則的替換若與自己的算術不符,在這裡就被擋下,不會到產品。

---

## E7 · 迴歸測試

**3229 支 · pass 3228 · fail 0 · skipped 1** —— 今天跑的,B0 新增 35 支。

照 R4:**這是 Claude 的測試紀錄,不等於獨立核驗,也不讓任何引用變成 `verifiedByHuman: true`。**

## E8 · 產品路徑證據

**無。B0 沒有部署,沒有頁面,沒有重鑄 token。** `Production Reachable` 與 `Real Browser Evidence` 兩欄照實空白。

---

## E9 · B1 還缺的來源驗證

1. **原文沒讀** —— Jaffe–Liu《Planar Para Algebras, Reflection Positivity》與《Holographic Software for Quantum Networks》
2. **電荷約定與定向沒記錄**
3. **相位因子與可容許的 isotopy 沒記錄**
4. **確切的頁/式/圖編號沒有**
5. 因此兩條 charged-string 規則**維持 `BLOCKED`**,不得當成已接受的變換

**B0 成功只證明:PCS 有了第一個代數核心,而且它通過自己的測試案例。**
**不證明:PCS 實作了 Jaffe–Liu 圖像語言。** 這句話寫在 `b0Scope()` 的輸出裡,頁面沒辦法只印前半句。

---

## E10 · 要 Alvin 批准的

| | |
|---|---|
| 1 | **B0 本身的 human acceptance**(目前 PENDING) |
| 2 | **要不要進 B1** —— 需要讀原文,而我沒有那兩篇 |
| 3 | 四個原有待裁定仍 PENDING,**documentId 仍不得偽造** |
| 4 | B0 **要不要上線**。我的建議是**先不要**:它還沒有使用者看得到的介面,上線只會多一個沒人能用的入口 |

---

*代數核心做完了。圖像語言還沒有,而且我不會假裝有。*
