# PCS × Lean 4 + Mathlib · 實作與部署計畫
**2026-10-20 · STATUS: PLAN / NOT FROZEN · 還沒寫任何 adapter**

> 任務書第 7 項要求「先回短計畫,再實作」。這是計畫。
> 第 1、2 項要求的現場檢查已經做完,結果在下面,**不是引用既有紀錄**。

---

## 1 · 本機 Lean 環境:確認存在,而且現在跑得起來

路徑確實存在:
`/Users/alvin/Documents/Codex/2026-10-17/referenced-chatgpt-conversation-this-is-an/outputs/lean-environment`

**今天實際執行的輸出**(不是讀 `verification.log`):

```
elan 4.2.4 (227caca13 2026-08-25)
Lean (version 4.35.0, arm64-apple-darwin24.6.0,
      commit eb6cafb7290e8bd5f2937522d8d804f58f02bafc, Release)
Lake version 5.0.0-src+eb6cafb (Lean version 4.35.0)
```

| | |
|---|---|
| `LeanSmoke/lean-toolchain` | `leanprover/lean4:v4.35.0` |
| Mathlib rev | `56a005855ea17e0b0958f73ec801ae140b0a1679` |
| 快取 | `mathlib-cache/` 9,031 項 |
| **全域汙染** | **無。乾淨 PATH 下 `command -v lean` 找不到東西** |

啟用方式是 `source activate.sh`,只設 `ELAN_HOME` / `PATH` / `MATHLIB_CACHE_DIR`,**只影響當前 shell**。
→ 任務書「不得改動全域 PATH 或 Claude 設定」這條,**現狀本來就符合,我也不會去動它**。

既有 `verify.sh` 會跑版本、兩個定理、`lake build`,而且 `#print axioms` 顯示只用 `propext / Classical.choice / Quot.sound`,**沒有 `sorryAx`**。

**沒有重裝任何東西。**

---

## 2 · Formula Explorer 的 `NOT ESTABLISHED` —— 診斷

**它不是錯誤,不是資料庫斷線,也不是「這個數學不成立」的判定。**

`pcs-formula-explorer-view.js:111` 把它當成**一列的標題**,底下列出 `card.missingOrUnresolved` ——
也就是 **PCS 對這個輸入「沒能建立起來的事情」的清單**。

來源只有 `pcs-formula-card.js:127-138` 那四個 push:

| 任務書要求區分的狀態 | 現況實際發生什麼 | 問題 |
|---|---|---|
| **Empty input** | `s.parsed` false → 列出「PCS 讀不出這個輸入的結構 · **沒有輸入**」 | ⚠️ 跟解析失敗**擠在同一列** |
| **Parse failure** | 同上,只是後面接 `malformedDetail` | ⚠️ 同上 |
| **Successful structural analysis** | 候選條目列在另一列 | ✅ |
| **No corpus match** | **做不到** —— `pcs-reference-corpus.js` **根本沒有接上 Explorer** | ❌ 永遠不會出現 |
| **Unsupported relation** | `CONDITIONAL_QUESTION` → 列「這是一個自然語言的條件問題」 | ✅ 但也在同一列 |
| **Formal verification not performed** | **完全不存在** —— Explorer 從來沒有提過形式驗證 | ❌ |

**結論:六種狀態裡有三種擠在同一列、一種永遠到不了、一種不存在。**
看起來像一個錯誤,其實是**一列把五件不同的事混著印**。

照任務書「不得從空白輸入推論資料庫斷線」—— 空白輸入走的是 `沒有輸入` 那一條,
**跟任何資料庫、語料、後端都無關**。

---

## 3 · 一個必須先更正的前提(影響 Axis A 裁定)

GPT 的 Axis A 裁定要我以「甲」那套七狀態為主軸。**我去查了,那七個並不是一套。**

| 狀態 | 實際在哪 |
|---|---|
| `LITERAL_MATCH` | `pcs-c5r-alignment.js` |
| `NOTATION_NORMALIZED_MATCH` | `pcs-c5r-alignment.js` |
| `ALGEBRAIC_EQUIVALENT` | **不存在於這個倉庫** |
| `CONDITIONED_EQUIVALENT` | **不存在於這個倉庫** |
| `STRUCTURAL_MATCH` | `pcs-formula-alignment.js` |
| `NO_CORPUS_MATCH` | `pcs-formula-alignment.js` |
| `UNREADABLE_RELATION` | `pcs-formula-alignment.js` |

`pcs-formula-alignment.js` 的 `ALIGNMENT` **只有三個值**,另外有
`CONDITION_MATCH`(MATCHED / UNVERIFIED / FAILED / NOT_APPLICABLE)和
`PAPER_SCOPE`(六個),那是**論文那條線**在用的,不是使用者輸入這條。

而且 —— **GPT 自己之前查過同一件事**。「重建教科書物理數學庫」那條對話裡的 provenance audit 寫著
`ALGEBRAIC_EQUIVALENT` 與 `CONDITIONED_EQUIVALENT` 是 `NOT_FOUND`,
「那四個字串從未進入這個倉庫的任何 commit」。

**我當時照著「甲是正解,它分三層所以比我細」接受了裁定,而那三層有兩層是不存在的。**
這要先定清楚,否則 Lean 的 `ALGEBRAICALLY_VERIFIED` 會接到一個空槽上。

---

## 4 · 實作計畫

### Phase A · 本機(不碰線上)

| # | 做什麼 | 不碰頁面 |
|---|---|---|
| A1 | `pcs-lean-environment.js` —— 讀 `activate.sh`、回報版本與 Mathlib rev,**驗不到就拒絕,不猜** | ✅ |
| A2 | `pcs-lean-adapter.js` —— 結構化驗證請求 → 模板 → Lean 原始碼 → 執行 → 結構化結果 | ✅ |
| A3 | **六個驗證狀態**(見下)+ `LEAN_CHECKED` 的完整留存欄位 | ✅ |
| A4 | B0 Pauli 形式化:`X²=I`、`Z²=I`、`ZX=-XZ`、`Y=iXZ`、`XY=iZ` 在 Mathlib `Matrix (Fin 2) (Fin 2) ℂ` 上 | ✅ |
| A5 | 正反見證 + `#print axioms` 守衛:**拒絕 `sorry`/`admit`/未授權公理** | ✅ |
| A6 | **Explorer 診斷修正** —— 把那一列拆成有名字的狀態 | ⚠️ 動頁面 |

### 六個狀態(任務書指定,不合併)

```
ALGEBRAICALLY_VERIFIED      B0 精確矩陣算過(已有)
LEAN_CHECKED                Lean 編譯通過,且形式化對應已確認
LEAN_REJECTED               Lean 拒絕
FORMALIZATION_UNCONFIRMED   Lean 過了,但「定理是否忠實表達原主張」沒人確認 ← 預設
NOT_FORMALIZED              沒送驗
UNSUPPORTED                 超出模板能力
```

**最要緊的一條,照任務書原文:**
> *A successful Lean compilation does not automatically prove that the generated theorem correctly represents the user's original mathematical claim.*

所以編譯成功的**預設是 `FORMALIZATION_UNCONFIRMED`**,
要升到 `LEAN_CHECKED` 必須另外有「形式化對應」的人工核對紀錄 ——
跟 `sourceSupportStatus` 的 `CONFIRMED` 同一個形狀:**證據不是狀態名字給的**。

### 執行隔離(任務書第 3 項)

- 只跑 **adapter 自己產生的**模板化定理,不跑任意輸入
- 固定工作目錄、`timeout`、關閉網路、不繼承使用者環境變數
- **任意來源的 Lean 程式碼一律 `UNSUPPORTED`**,要放行必須 Alvin 明示

### Phase B · 上線(等批准)

MPLI UI 顯示驗證結果 + **唯讀**的 proof artifact,走現有 `?v=` 管線。
**Cloudflare Pages 不會、也不得被說成在跑 Lean 編譯器** —— 它只送靜態的、已產生的結果。

### Phase C · 遠端服務

**先不評估。** 架構與安全審查之前不碰,不開任何執行端點。

---

## 5 · 我現在要的裁定

1. **第 3 節那個前提** —— `ALGEBRAIC_EQUIVALENT` / `CONDITIONED_EQUIVALENT` 不存在。Axis A 要照實改成三狀態,還是要新建那兩層?
2. **A6 會動到線上畫面**(Explorer 那一列拆開)。A1–A5 不會。要我先做 A1–A5 嗎?

---

*環境驗過了,診斷做完了,引擎一行都還沒寫。*
