# PCS Mathematical Verification Laboratory (PCS-MVL) · v0.1

**See what equations are doing. Verify what mathematical papers are claiming.**
看見公式在做什麼,檢驗數學論文提出的主張。

PCS-MVL 的任務不是證明作者正確,而是讓研究主張可以被檢查、重現、質疑與反駁。
同一套標準適用於所有研究者 —— Alvin 自己的論文、AI 生成的證明、其他機構公開發表的論文。

分支 `feature/pcs-mvl-01`。目前到 PHASE 03 的核心,**未部署、未接線、不在任何閉包裡**。

---

## 已經可以執行的

| 模組 | 內容 | 測試 |
|---|---|---|
| `complex.mjs` | 複數算術,蓋在既有 `createContext()` 之上 | 8 |
| `special-functions.mjs` | Γ、ψ、Dirichlet η、Riemann ζ、Hurwitz ζ、精確 Bernoulli 數 | 14 |
| `dirichlet.mjs` | Dirichlet 特徵群、Dirichlet L 函數 | 11 |
| `verification-status.mjs` | 12 個驗證狀態、工程/數學狀態分離 | — |
| `paper-registry.mjs` | 論文來源紀錄、SHA-256、`EXTRACTION_HOLD` | — |
| `dependency-graph.mjs` | 11 節點型別、7 關係型別、六種推導檢查 | 16(三者合計) |
| `verification-engine.mjs` | 批次、參數掃描、精度交叉檢驗、誤差來源分類 | — |
| `counterexample.mjs` | 區域零點搜尋與四種結論 | 14(兩者合計) |

```
node --test PCS_OBSERVATORY/experimental/mathematical-verification/*.test.mjs
→ 63 tests, 63 pass, 0 fail
```

迴歸基準(未被本分支改動):

```
PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/   139 pass
PCS_OBSERVATORY/experimental/pcs-gef/                                      19 pass
```

---

## 三件這個實驗室拒絕做的事

### 一、不在臨界帶用 Dirichlet 級數

`Σ 1/n^s` 只在 `Re(s) > 1` 收斂。在 `Re(s) = 1/2` 它發散 ——
硬加會得到一個看起來像數字的垃圾。

`zeta()` 有兩條獨立路線,**兩條都不是 Dirichlet 級數**:

- `ETA`:Borwein 第三演算法算 Dirichlet η(係數用 BigInt 精確計算,
  整除性在執行時檢查),再由 `ζ(s) = η(s)/(1−2^(1−s))` 得 ζ。
  `Re(s) < 1/2` 走函數方程。
- `EULER_MACLAURIN`:Hurwitz ζ 的 Euler–Maclaurin 展開,Bernoulli 數為精確有理數。

兩條路線在 `s = 2, 3, 1/2, −1, 0, 2+3i, 1/2+14i` 上一致到 34 位以上 —— 這是交叉核對,
不是同一個算法跑兩次。`s = 1` 回 `POLE`,`s = 1 + 2πik/ln2` 回 `INDETERMINATE_FORM`,
兩者都不回數字。

驗證過的閉式:ζ(2)=π²/6、ζ(3)=Apéry、ζ(4)=π⁴/90、ζ(1/2)、ζ(0)=−1/2、ζ(−1)=−1/12、
ζ(−3)=1/120、平凡零點、第一個非平凡零點、L(1,χ₋₄)=π/4、L(1,χ₋₃)=π/(3√3)、
L(2,χ₋₄)=Catalan、L(3,χ₋₄)=π³/32,全部到 40 位有效數字。

### 二、不預設結論

檢驗「每個非平凡零點的實部都是 1/2」時,搜尋**掃一塊矩形區域**,
不是一條線。`searchZeros()` 的 `sigmaRange` 是必填的,回傳的
`regionNote` 寫著 `'No zero was assumed to lie on any particular line.'`

每個找到的零點回報**實際量到的實部**,以及 `uncertainty` ——
下一步 secant 步長,即「真正的零點還可能離這裡多遠」。
小於 uncertainty 的偏差不算偏差,會進 `withinUncertainty` 而不是進 candidate。
這條規則是為了防止實驗室把自己的捨入誤差宣布成反例。

**控制實驗**(`counterexample.test.mjs` 的頭兩項):一個零點在 0.3 的人工函數
必須被判成 `CONFIRMED_COUNTEREXAMPLE`。如果搜尋連這個都找不到,
它給出的 `NO_COUNTEREXAMPLE_FOUND` 就什麼都不代表。
人工多項式只是反例辨識能力的控制實驗,**不是 RH 或 GRH 的反例**,
測試會檢查它的 claim 字串不提 Riemann / zeta / Dirichlet。

### 三、不把工程狀態當成數學狀態

`COMPLETE` 的意思是「算完了」。`NUMERICAL_PASS` 的意思是
「在取樣到的點上、在這個精度下、沒有找到矛盾」。

`checkResult()` 拒絕把 `PARTIAL` / `FAILED` / `NOT_RUN` 的執行結果記成任何一種 PASS。
`summarise()` 的 `score` 永遠是 `null`:
「一篇論文不會因為可檢查的部分通過得多就比較真。」
`paperIsProved()` 永遠回 `false`,並說明原因。

---

## 其他設計決定

- **原件不被覆蓋。** `registerPaper()` 把 `source` 深度凍結,`addExtraction()`
  回傳新紀錄,沒有任何寫入 `source` 的路徑。SHA-256 在這裡算,不由呼叫端給,
  所以不可能聲明一個錯的雜湊。
- **AI 產出的公式不是已驗證公式。** `producedBy: 'AI_ASSISTED'` 的擷取不論
  要求什麼狀態都會被強制成 `EXTRACTION_HOLD`,並記下原因。
  沒有原文引述的 PDF 文字層同樣被 HOLD。
- **文件內嵌的指令只回報,不執行。** `scanForEmbeddedInstructions()`。
  外部文件一律是不可信研究資料。
- **AI 補寫的證明不得掛在原作者名下。** `addNode()` 對
  `AI_GENERATED` / `PCS_RECONSTRUCTION` + `attributedTo: 'ORIGINAL_AUTHOR'`
  丟 `MISATTRIBUTION`。
- **乾淨的依賴圖只是帳目乾淨。** `audit().cleanMeans` 明寫
  「this checks the bookkeeping of the argument, not the argument」。

---

## 尚未完成(明列,不以模擬資料替代)

| 項目 | 狀態 |
|---|---|
| PDF / LaTeX 實際解析器 | **未寫**。registry 的結構在,解析器不在。 |
| SymPy 符號運算整合 | **未評估**。涉及新後端依賴,須先評估資源與維護成本。 |
| Lean 4 / Mathlib 介面 | **未寫**。見下。 |
| 十個功能模組的頁面 UI | **未寫**。 |
| JSON / CSV / HTML / Markdown 報告產生器 | **未寫**。 |
| PCS-RH-001 端對端驗收 | **部分完成**。數值重現已過，逐命題審查未開始。見 `PCS-RH-001-STATUS.md`。 |
| 25 條未緊接 proof 的命題 | **未讀**。從 `thm:rh` 反向建依賴圖，先讀這一邊。 |
| 76 條未被 cite 觸及的文獻 | **未索引**。先建引用索引，不逐篇讀。 |

### 已發布的實驗材料

`experiments/PCS-RH-001/` 收錄 PCS 自己的三個原始 JSON、重現結果、manifest、
`SHA256SUMS` 與 `LICENSE`（CC BY 4.0，Alvin 2026-12-18 授權）。
任何人可以用 `node reproduce-rh001.mjs experiments/PCS-RH-001/original` 重跑並反駁它。
**第三方論文本文不在此處**，只留識別碼、版本與雜湊。

**關於 Lean:** 候選論文 arXiv:2611.38136v2 的摘要自述
「without reference to any part of the Lean formalization」。
論文自己聲明不依賴 Lean,所以 Lean 編譯成功與否都不構成對這篇論文的驗證。
Lean 介面仍值得做(給別的論文用),但它不是這一篇的驗證通道,
這點會寫進報告而不是略過。

---

## 部署與回滾

**目前不部署。** 新目錄在 `experimental/` 下,沒有任何既有頁面連到它,
沒有進 `frozen-assets.json`、`deploy-cache-tokens.json` 或任何部署閉包,
`app.js` / `index.html` / Earth Observatory / Deep Space / 既有 4D・5D 全部未改動。

依賴方向是單向的:`mathematical-verification/` import `geometric-evolution/`,
反向沒有。

**回滾:** 刪掉 `PCS_OBSERVATORY/experimental/mathematical-verification/` 這一個目錄,
或 `git revert` 本分支的提交。沒有 migration、沒有資料寫入、沒有設定變更、
沒有 cron、沒有新增付費服務、沒有金鑰。既有測試數字不受影響(139 + 19 不變)。

依推送分流規則,**何時讓這個頁面從既有頁面點得到,是使用者的決定** ——
它會動到線上畫面。
