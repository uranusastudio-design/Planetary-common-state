# PCS-GEF · Geometric Evolution Framework (demo v0.1)

以幾何呈現公式的結構，以演化呈現公式的規律。這個資料夾是 PCS-GEF 的第一版：
一個 12 屬性的幾何演化層（registry），加上一個可操作的示範頁。

開啟：在 `PCS_OBSERVATORY/` 起一個靜態伺服器，瀏覽 `/experimental/pcs-gef/`。
每條公式有深連結，例如 `#GEF-AG-WEIERSTRASS`。

## 檔案

| 檔案 | 內容 |
|---|---|
| `registry.mjs` | 12 屬性 schema（`pcs-gef-entry-v0.1`）、10 條公式、演化軸類型、語料庫連結規則 |
| `scenes.mjs` | 不碰 DOM 的幾何與演化計算；每個 scene 帶可執行的驗證（`checks`） |
| `demo.mjs` · `index.html` · `gef.css` | 示範頁：畫布、滑桿、播放、12 屬性面板、語料庫卡片 |
| `build-5d-library.mjs` | 把引擎模板生成到 5D 實驗室（`pcs-gef-experiments.mjs`） |
| `gef.test.mjs` | `node --test`：結構、語料庫完整性、全部驗證、與 5D 引擎交叉比對、5D 複本不漂移 |

## 12 屬性

Formula · Definition · Geometry · Evolution · Dimension · Domain · Boundary ·
Symmetry · Invariant · Limit · Interaction · Validation

演化不一定是物理時間：`TIME`、`PARAMETER`、`ITERATION`、`LIMIT`、`INTERPOLATION`、
`SCALE`、`PRECISION`。

## 和既有系統的關係

- **canonical 公式庫（`data/canonical-formulas/`）只讀不寫。** 連到語料庫的條目必須逐字
  重複語料庫的 expression（測試會擋漂移）；來源、條件、驗證狀態在頁面上即時從 bundle
  讀取（`pcs-corpus-runtime.js`）。
- **用途是 `EXPLORATORY_PREVIEW`，不是 `SCIENTIFIC_FIGURE`**（`pcs-formula-eligibility.js`）。
  頁面上的圖是純數學構造，不是語料庫公式的正式科學圖。
- **不在語料庫的公式標 `NEEDS_SOURCE`**，不替它編造出處。
- **超出語料庫條件的探索要寫在條目上**（`beyondCorpusConditions`），頁面在那個區域會亮警示。
- **5D 引擎（`../pcs-4d-layered-viewer/geometric-evolution/`）**：9 條公式附有
  `pcs-geometric-experiment-v0.1` 模板，測試用引擎的 50 位有效數字結果比對頁面的浮點計算。
- **接進 5D 實驗室**：4D 分層檢視器的 5D EVOLUTION →「Pure mathematics / 純數學」實驗選單
  有一組「PCS-GEF · 公式幾何演化」。條目頁的「在 5D 實驗室開啟」連到
  `../pcs-4d-layered-viewer/?mode=5d&domain=mathematics&experiment=<id>`，也可下載 JSON 匯入。
  反方向：檢視器頁首有固定入口「看見公式在做什麼 / See what formulas do ↗」（用本頁的標題命名）；實驗選單選到 PCS-GEF 模板時，
  旁邊出現「在 PCS-GEF 開啟這條公式」，連到 `../pcs-gef/#<id>`。定義一經修改，選單變回自訂，
  這個連結就收起來。兩者都只是超連結，不是 import。
  檢視器是隔離發布的頁面（`verify-release.mjs` 不准從資料夾外 import），所以模板以生成檔
  `geometric-evolution/pcs-gef-experiments.mjs` 複製進去；`gef.test.mjs` 擋漂移。
  4D SPACETIME（Scientific Cartography 的 218 個觀測產品，凍結）不接。

## 加一條公式

1. 在 `scenes.mjs` 寫一個 scene（回傳 `view / shapes / readouts / status`）和它的 `checks`。
2. 在 `registry.mjs` 加一個條目，12 個屬性都要填；`validation` 的每一項指向一個 check。
3. 若語料庫有這條公式，`corpus.relation = SAME_FORMULA`，`formula.display` 逐字照抄語料庫。
4. 能用 5D 引擎表達就附 `engine` 模板；不能就寫 `engine: null` 加上原因。
5. 有模板的話，重產 5D 實驗室的複本並重記檢視器的發布清單：
   `node PCS_OBSERVATORY/experimental/pcs-gef/build-5d-library.mjs`，再
   `node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/verify-release.mjs --write`。
6. `node --test PCS_OBSERVATORY/experimental/pcs-gef/gef.test.mjs`
