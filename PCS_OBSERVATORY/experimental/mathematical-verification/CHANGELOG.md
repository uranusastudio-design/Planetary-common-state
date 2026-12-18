# PCS-MVL CHANGELOG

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
