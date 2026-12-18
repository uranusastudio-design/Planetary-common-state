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

### 已下載並解析(2026-12-18,Alvin 授權後執行)

| 項目 | 值 |
|---|---|
| 封存檔 | 864,297 bytes,gzip |
| 封存檔 sha256 | `f5e50d9399344ae094ecc863701eaf37b4943ed74b631dee0f85d1b6b2299528` |
| 內容 | `00README.json` + `RH_Dirichlet_short.tex`,兩個檔 |
| TeX | 2,653,827 bytes,58,488 行 |
| TeX sha256 | `8b109d67d37f1e22d9c20a624fb6080af75d964f201aa0a97f16d30edb9f9723` |
| 編譯器 | pdflatex,TeX Live 2025(`00README.json` 自述) |
| 內嵌指令掃描 | 58,489 行,**0 命中** |

**論文本文不進 repo。** `PCS_OBSERVATORY/` 是公開 serve 的,arXiv 的
nonexclusive-distrib 授權是給 arXiv 散布的權利,沒有給我轉發權。
`papers/arxiv-2611.38136v2.manifest.json` 只收雜湊、結構與引用邊,
每一個命題物件的 `latex` 欄位寫的是 `[withheld: N characters at line L]`,
測試會檢查這件事(`build-paper-manifest.test.mjs`)。

### 結構普查

| 項目 | 數 |
|---|---|
| part / section / subsection | 6 / 52 / 208 |
| theorem / proposition / lemma | 1 / 39 / 40(共 80,全部有 label) |
| proof 環境 | 56 |
| 編號方程環境 | 118 |
| 唯一 label | 678(`sec:` 377、`eq:` 215、`lem:` 40、`prop:` 39、`part:` 6、`thm:` 1) |
| 文件內引用 | `\ref` 2,151、`\eqref` 578、`\cite` 9 |
| 參考文獻 | 84 篇 |
| 未解析的引用 | **0** |

主定理 `thm:rh` 在第 82 行:

> For every q ≥ 1 and every Dirichlet character χ modulo q, L(s,χ) is zero-free
> in Re s > 1/2, with the simple pole of the principal character at s = 1
> permitted. Every zero in 0 < Re s < 1 has real part 1/2.

**這條主張正好是本實驗室現在可以逐點檢查的那一種** —— `dirichlet.mjs` 的
`L(s,χ)` 對任意模 q 的任意特徵可算,`counterexample.mjs` 掃矩形區域量實部。
那不會證明它,但會讓它可以被反駁。

### 兩個值得注意、但還不是結論的數字

**一、80 條命題對 56 個 proof 環境,25 條沒有緊接的 `\begin{proof}`。**
`thm:rh` 是其中之一 —— 而論文自己說後面某節完成它的證明。
所以「沒有緊接的 proof 環境」**不等於「沒有證明」**,這 25 條要逐條讀過才能說話。
清單在 manifest 的 `statementsWithoutAttachedProof`。

**二、84 篇參考文獻,全文只用了 9 次 `\cite`,涵蓋 8 個 key**
(`AlpogeLean`、`AmitsurCharpoly`、`AxiomMathDedekindERH`、`LiThetaCohomology`、
`LiuClassicalRH`、`LiuDedekindERH`、`RubinGauss`、`SernauLean`)。
其餘 76 筆是否在正文以人名提及、還是根本沒被用到,**尚未查**。

### 依賴圖目前的狀態,以及它現在還不能說什麼

建出 120 個節點、82 條邊(32 條命題→命題、50 條命題→方程)。

manifest 的 `parserLimitations` 寫了八條,其中三條最重要:

- 這篇論文**沒有任何 `definition` / `axiom` / `assumption` 環境**,定義寫在散文裡。
  所以圖裡沒有自立根節點,`unrootedChains` 等於節點數 —— 那是**解析器的限制**,
  不是「這篇論文有 120 條無根論證」。
- `derivationBreaks = 65` 是因為所有命題的狀態都還是 `NOT_RUN`。
  在跑過檢查、設過狀態之前,這個數字沒有意義。
- 只有出現在命題本體或其緊接證明裡的引用才成為邊。寫在周圍散文裡的依賴看不見,
  所以 **82 條是真實結構的下界,不是量測值**。

---

## 2. GPT 的三個實驗材料 —— `SOURCE_HOLD` 已解除，材料已發布

**2026-12-18 更新：** 三個檔已由 Alvin 轉交、雜湊逐位元核對通過，`SOURCE_HOLD`
解除。Alvin 於同日授權 CC BY 4.0，材料連同重現結果收在
`experiments/PCS-RH-001/`，原始位元組未重新格式化。以下為當時的原始記錄。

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
| 1 | 完整論文內容解析 | **結構層完成**(80 命題、82 邊、0 未解析引用);數學內容層未做 |
| 2 | 逐條公式與命題索引 | **完成** —— 80 條全部登錄,附行號與證明附著狀態 |
| 3 | 逐條推導依賴 | **部分** —— 82 條邊,已明示是下界 |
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

## 5. 還缺的

1. ~~下載 TeX 原始檔~~ —— 2026-12-18 已授權並完成。
2. ~~三個 PCS-RH-001 材料檔~~ —— 2026-12-18 已取得、已核雜湊、已重現,見 CHANGELOG 0.4.0。原文如下:

   **三個 PCS-RH-001 材料檔** —— GPT 已從 ChatGPT 檔案庫取回,打包成
   `PCS-RH-001-original-materials.zip`,**等 Alvin 轉交原始位元組**。
   宣告的 SHA-256:

   | 檔 | sha256 |
   |---|---|
   | `PCS-RH-001-5D.json` (3,295 B) | `c32099425e998e8c9955d0be36d9bafffaf354baff2073c3abb7c7ab110e03ce` |
   | `PCS-RH-001-symmetry-control.5d.json` (1,627 B) | `346c3de7f9523c3d163946dfb1a80c9c7a0ce41f6531f46ecd73e83de6f5f428` |
   | `PCS-RH-001-engine-results.json` (1,543 B) | `5c0788b53bfb814369b1bcd02e18b93c493b542cf0837f4c89548fbd82be687d` |

   收到後核對原始位元組與雜湊,通過才解除 `SOURCE_HOLD`。
   **取得材料不等於重現完成**:原始 JSON 不覆寫,用既有引擎重跑,
   另存 `reproduction-results`,不為了對上歷史結果調參。
3. 25 條無緊接證明的命題要逐條讀過。
4. 76 筆未以 `\cite` 引用的參考文獻要查是否在散文中被使用。
