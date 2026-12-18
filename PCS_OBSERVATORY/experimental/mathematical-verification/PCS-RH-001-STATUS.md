# PCS-RH-001 · 來源核對與目前狀態

日期 2026-12-18 · 分支 `feature/pcs-mvl-01`

---

## 1. 外部論文 —— `SOURCE_VERIFIED`

2026-12-18 由瀏覽器實讀 `https://arxiv.org/abs/2611.38136v2`,下列每一項都是頁面上讀到的,
不是從記憶補的:

| 欄位 | 值 |
|---|---|
| Title | On a complete written proof of the Generalized Riemann Hypothesis for Dirichlet L-Functions |
| Authors | Baiying Liu |
| Submitted | v1 2026-11-27 18:52:49 UTC(721 KB) |
| This version | v2 2026-12-01 18:50:33 UTC(844 KB) |
| Subjects | Number Theory (math.NT);Representation Theory (math.RT) |
| DOI | `10.48550/arXiv.2611.38136` |
| License | arXiv nonexclusive-distrib 1.0 |
| Source formats | PDF 與 **TeX source**(`/src/2611.38136v2`) |

摘要全文(逐字):

> In this paper, we show that every nontrivial zero of any Dirichlet L-function has real part 1/2.
> The proof follows Sernau's shorter arrangement of the Alpöge construction. We provide a complete
> written account of the proof, relying solely on results from the existing mathematical literature,
> without reference to any part of the Lean formalization.

Comments 欄另記:這份是 v1 的黎曼猜想檔案的推廣,兩者都在 2026-11-27 完成,
並先發布於 `hexagonmath.org`。

### 兩件對驗證計畫直接相關的事

**一、TeX 原始檔可取得。** 依任務書「優先使用原始 LaTeX 來源;PDF 數學公式解析不得直接
視為完全正確」,解析走 TeX,不走 PDF。`paper-registry.mjs` 已經把這條做成程式規則:
沒有原文引述的 `PDF_TEXT_LAYER` 擷取會被強制成 `EXTRACTION_HOLD`。

**二、Lean 對這篇論文不是驗證通道。** 論文自己聲明不依賴 Lean 形式化。
因此第十一節的 Lean 檢查,無論編譯成功或失敗,都不構成對這篇論文主張的驗證或反駁。
Lean 介面仍值得建(給其他論文用),但**不得用它的結果代表這一篇的狀態**。
這一點寫進報告,不略過。

### 尚未做的事

**論文內容尚未下載。** 844 KB 的 TeX 原始檔是一次對外下載,
依安全規則需要明確授權。來源欄位、雜湊、授權與擷取時間的紀錄結構已經寫好並測過
(`registerPaper()`),等指示就能執行。

---

## 2. GPT 的三個實驗材料 —— `SOURCE_HOLD`

全 repo 搜尋,一個都沒有:

```
PCS-RH-001-5D.json
PCS-RH-001-symmetry-control.5d.json
PCS-RH-001-engine-results.json
```

依任務書「由 Alvin 或 GPT 提供,**不得捏造內容替代**」—— 標 `SOURCE_HOLD`。
沒有生成替代檔,也沒有從 GPT 留下的數字回推檔案內容。

GPT 第一輪留下的數值記為**待重現的回歸基準**,在我獨立跑出來之前不當作已驗證事實:

| 項目 | GPT 第一輪 | 目前狀態 |
|---|---|---|
| Engine status | COMPLETE | 未重現 |
| Samples | 99 | 未重現 |
| Invalid samples | 0 | 未重現 |
| Precision | 50 significant digits | 引擎支援(20–512) |
| Diagnostic range | 20,000 – 1,000,000 | 未重現 |
| Max difference vs 70-digit | ≈ 3.41 × 10⁻⁵³ | 未重現 |

`verification-engine.mjs` 的 `precisionConvergence()` 與 `independentCrossCheck()`
就是為了重現最後一列而寫的:50 位對 70 位的差,要以兩者同意的位數回報,
不以高精度印出的位數回報。

---

## 3. 目前可以獨立做、也已經做了的部分

PCS-RH-001 的材料未到,但論文主張的**數學對象**已經可以在這裡計算:

- Dirichlet 特徵群:模 1–200 全部驗證 `|（Z/qZ)*| = φ(q)`,特徵數 = φ(q),正交性成立,
  完全可乘性在 `q = 5, 8, 12, 15` 上逐對檢查。
- Dirichlet L 函數:`L(1,χ₋₄) = π/4`、`L(1,χ₋₃) = π/(3√3)`、`L(2,χ₋₄) = Catalan`、
  `L(3,χ₋₄) = π³/32`,全部到 40 位。主特徵在 `s = 1` 回 `POLE`。
- 臨界帶內的零點搜尋:在矩形 `σ ∈ [0.2, 0.8]`、`t ∈ [12, 23]` 上找到 ζ 的前兩個
  非平凡零點,實部是**量出來的**,不是假設的。
- 控制實驗:零點在 `σ = 0.3` 的人工函數被正確判成 `CONFIRMED_COUNTEREXAMPLE`。

也就是說,等材料到,第五、九、十二項(高精度數值、反例搜尋、核心解析不等式的數值檢查)
有可執行的工具在等它們。

---

## 4. 任務書第十二節十二項的目前狀態

| # | 項目 | 狀態 |
|---|---|---|
| 1 | 完整論文內容解析 | `HOLD` —— 待授權下載 TeX 原始檔 |
| 2 | 逐條公式與命題索引 | 結構已寫(`paper-registry.mjs`),內容待 1 |
| 3 | 逐條推導依賴 | 結構已寫(`dependency-graph.mjs`),內容待 1 |
| 4 | 重現可執行的數學公式 | 工具就緒,目標公式待 1 |
| 5 | PCS 高精度數值計算 | **可執行**,見上 |
| 6 | 4D / 5D 幾何分析 | 既有引擎就緒,未接上複數函數 |
| 7 | 定義域、邊界與奇點檢查 | **可執行** —— 每個函數值都帶這三項宣告 |
| 8 | 反例搜尋 | **可執行**,含控制實驗 |
| 9 | 核心解析不等式 | 待 1 |
| 10 | 有限結果延伸至無窮的依據 | 待 1 |
| 11 | 無法驗證的引理與推導 | 結構已寫(`unverifiedLemmas` / `derivationBreaks`),內容待 1 |
| 12 | 完整論文驗證報告 | 報告產生器**未寫** |

**不得只驗證第 2.1 節後宣稱整篇論文已經通過** —— `summarise()` 不產生綜合分數,
`paperIsProved()` 永遠回 `false`,這條規則寫在程式裡而不是只寫在文件裡。

---

## 5. 要你裁定的兩件事

1. **下載 arXiv:2611.38136v2 的 TeX 原始檔(844 KB)** —— 一次對外下載,需要明確同意。
2. **三個 PCS-RH-001 材料檔** —— 由你或 GPT 提供;在那之前它們維持 `SOURCE_HOLD`。
