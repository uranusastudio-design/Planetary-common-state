# PCS × Lean 4 · A1–A5 交付報告
**2026-10-20 · STATUS: PROPOSED / NOT FROZEN · Phase A 本機,沒有部署**

> 任務書第 7 項十個驗收項目,逐項回答。第 8、9 項(產品路徑、真實瀏覽器)**Phase A 沒有東西上線,照實空白**。

---

## 1 · 本機環境實際驗證

**今天執行的輸出**,不是讀 `verification.log`:

```
elan 4.2.4 · Lean 4.35.0 (eb6cafb7) · Lake 5.0.0-src+eb6cafb
toolchain leanprover/lean4:v4.35.0 · Mathlib 56a00585
```

完整值:Lean commit `eb6cafb7290e8bd5f2937522d8d804f58f02bafc`,Mathlib rev `56a005855ea17e0b0958f73ec801ae140b0a1679`。

**乾淨 PATH 下 `command -v lean` 找不到任何東西** —— 全域沒被動過。
**沒有重裝、沒有升級、沒有改 PATH 或 Claude 設定。**

## 2 · 新增的檔案

| 檔案 | 是什麼 |
|---|---|
| `pcs-lean-environment.js` | A1 · 描述環境,描述不出來就拒絕 |
| `pcs-lean-adapter.js` | A2–A3 · 六個狀態、模板、公理守衛、見證比對 |
| `pcs-lean-run.mjs` | 唯一啟動子行程的地方 |
| `lean/PcsVerify/PauliB0.lean` | A4 · 五個 Pauli 定理 |
| `pcs-lean-adapter.test.mjs` | A5 · 28 支正反見證 |

既有檔案**一個都沒改**。沒有部署、沒有頁面、沒有重鑄 token。

## 3 · Formula Explorer 診斷

**`NOT ESTABLISHED` 不是錯誤,不是資料庫斷線。** 它是 `pcs-formula-explorer-view.js:111` 的**一列標題**,底下列 `card.missingOrUnresolved`。

六種要區分的狀態,實際上:**三種擠在同一列、一種永遠到不了(語料沒接上 Explorer)、一種不存在(形式驗證從沒被提過)**。空白輸入走 `沒有輸入` 分支,**跟任何後端無關**。

修正屬於 A6,**會動到線上畫面,沒碰**。

## 4 · Pauli 形式化與 proof artifact

`lean/PcsVerify/PauliB0.lean`,在 `Matrix (Fin 2) (Fin 2) ℂ` 上:

```lean
def X : Matrix (Fin 2) (Fin 2) ℂ := !![0, 1; 1, 0]
def Z : Matrix (Fin 2) (Fin 2) ℂ := !![1, 0; 0, -1]
def Y : Matrix (Fin 2) (Fin 2) ℂ := !![0, -Complex.I; Complex.I, 0]

theorem X_mul_X                : X * X = 1
theorem Z_mul_Z                : Z * Z = 1
theorem Z_mul_X_eq_neg_X_mul_Z : Z * X = -(X * Z)
theorem Y_eq_I_smul_X_mul_Z    : Y = Complex.I • (X * Z)
theorem X_mul_Y_eq_I_smul_Z    : X * Y = Complex.I • Z
```

**編譯輸出(exit=0,零警告零錯誤):**

```
'PcsVerify.X_mul_X'                depends on axioms: [propext, Classical.choice, Quot.sound]
'PcsVerify.Z_mul_Z'                depends on axioms: [propext, Classical.choice, Quot.sound]
'PcsVerify.Z_mul_X_eq_neg_X_mul_Z' depends on axioms: [propext, Classical.choice, Quot.sound]
'PcsVerify.Y_eq_I_smul_X_mul_Z'    depends on axioms: [propext, Classical.choice, Quot.sound]
'PcsVerify.X_mul_Y_eq_I_smul_Z'    depends on axioms: [propext, Classical.choice, Quot.sound]
```

**沒有 `sorryAx`。** 執行器端對端:

```
B0.ZX_ANTI   FORMALIZATION_UNCONFIRMED
  theorem   PcsVerify.Z_mul_X_eq_neg_X_mul_Z
  axioms    propext, Classical.choice, Quot.sound
  witnesses agree · evidence merged: false
```

### 路上修的三件,全部從實際輸出讀到,不是憑記憶

1. **`import Mathlib` 跑超過 17 分鐘沒結束** → 收窄成五個
2. **`Mathlib.Data.Matrix.Notation` 不存在於這份 Mathlib** → `!![a,b;c,d]` 在 `Mathlib.LinearAlgebra.Matrix.Notation`。失敗訊息是 `object file ... does not exist`,不是型別錯誤
3. **`Mathlib.Data.Complex.Basic` 已棄用** → 庫要求改 `Mathlib.Basic.Complex.Basic`;另有三處 `Matrix.mul_fin_two` 是未使用的 simp 參數,linter 指名

**還有一件值得記的:** 清乾淨之前那一輪,**五個定理全部通過型別檢查、公理全乾淨,但 `exit=1`**(兩個 `No goals to be solved` —— `simp` 已經關掉目標,我多寫的 `norm_num` 沒事做)。
**adapter 照樣判 `LEAN_REJECTED`。** 守衛沒有因為「看起來對」放水。

## 5 · 正反見證(28 支,無需 Lean 在場)

**正向:** 環境描述、版本逐欄解析、模板指向真實檔案中的定理、五模板對應五條代數關係、乾淨公理被接受、逐定理解析公理行、兩見證一致且 `evidenceMerged: false`。

**反向:** 環境描述不出來 → 拒絕且**不碰 Lean**(測試斷言 `exec` 沒被呼叫)· 版本字串解析不出 → `UNDESCRIBABLE` 不給預設 · `sorryAx` → `SORRY_PRESENT` · 授權集外公理 → 指名 · **完全沒報公理 → 拒絕** · 退出碼非零 → `LEAN_REJECTED` 並保留編譯器原文 · 逾時 → `NOT_FORMALIZED`(**跟 rejected 不同**)· 無模板 → `UNSUPPORTED` 並列出有哪些 · 任意原始碼 → throw · `AUTOMATED` 想確認對應 → throw · 已確認的不能再確認一次。

另有一支遍歷三種結果斷言 **`provesOpenProblem` 全為 false**。

## 6 · 可重現指令

```sh
source /Users/alvin/Documents/Codex/2026-10-17/referenced-chatgpt-conversation-this-is-an/outputs/lean-environment/activate.sh
cd /Users/alvin/Documents/Codex/2026-10-17/referenced-chatgpt-conversation-this-is-an/outputs/lean-environment/LeanSmoke
lake env lean <PCS_OBSERVATORY>/lean/PcsVerify/PauliB0.lean
```

或 `node pcs-lean-run.mjs`(全部)/ `node pcs-lean-run.mjs B0.ZX_ANTI`(單一)。
每個結果自帶 `reproduce` 欄位印出這串。

## 7 · 既有迴歸測試

**3359 支 · pass 3358 · fail 0 · skipped 1。** 照 R4,這是 Claude 的測試紀錄,**不等於獨立核驗**。

## 8 · 產品路徑驗證

**無。Phase A 沒有部署。**

## 9 · 真實瀏覽器證據

**無。Phase A 沒有頁面。**

## 10 · 剩下的限制與人工驗收狀態

| | |
|---|---|
| **全部五條的狀態** | **`FORMALIZATION_UNCONFIRMED`** —— 編譯器能到的天花板 |
| **`LEAN_CHECKED`** | **需要一個人讀過兩邊陳述,並寫下自己的一句話。** `AUTOMATED` 會 throw |
| **human-accepted** | **PENDING。Alvin 什麼都還沒驗收** |

**執行隔離的誠實申報:** `pcs-lean-run.mjs` 固定指令、固定目錄、從零建環境、牆鐘逾時、關 stdin。
**但它不是容器,也不是沙箱** —— 它是一個擁有使用者檔案權限的普通行程,所以只指向這個 repo 裡提交過的定理檔。
**任意原始碼是被 adapter 拒絕,不是被這個執行器關住。** 說它是沙箱,就是 PCS 其他部分存在來拒絕的那種說法。

**Lean 證明的是那個檔案裡寫出來的 X、Z、Y 滿足那五個等式。**
**它沒有證明那五個定理就是 MPLI 那五條關係所說的事。** 那是另一個問題。

Phase B(上線)與 Phase C(遠端)**都沒有開始**。
Cloudflare Pages **沒有、也不會被說成在跑 Lean 編譯器**。

---

*A1–A5 做完。A6 動畫面,等 Alvin。*
