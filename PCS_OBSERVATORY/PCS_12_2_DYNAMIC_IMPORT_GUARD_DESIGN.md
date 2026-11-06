# PCS §12.2 · Task C · 動態 import 守衛覆蓋設計

> MODE: DOCUMENTATION ONLY · 沒有改任何程式、沒有 commit、沒有部署。

## 1 · 現況證據

兩道既有守衛各自只看一半:

| 守衛 | 看什麼 | 看不到什麼 |
|---|---|---|
| 部署閉包 | `<script src>` 與**靜態** `from "./x.js"` 的遞移閉包 | 動態 `import("./x.js")` |
| 凍結資產基準 | 81 個已知在閉包外的檔案的 sha256 | 清單上沒有的檔案 |

`research-workspace-runtime.js`(**凍結資產**,由 `index.html` 與 `generic-model-space.html` 載入)用動態 import 進入四個入口:

```js
import("./pcs-production-unification.js?v=binding-17-switcher-v2")
import("./pcs-corpus-runtime.js?v=corpus-wiring-v1")
import("./pcs-formula-wiring.js?v=corpus-wiring-v1")
import("./pcs-figure-pipeline.js")                    ← 連 ?v= 都沒有
```

從這四個入口遞移走下去(同時追靜態與動態 import):

- **可達模組 50 個**
- **兩道守衛都看不到的 18 個**:
  `pcs-corpus-runtime.js` · `pcs-figure-pipeline.js` · `pcs-find-in-pcs.js` · `pcs-formula-alignment.js` · `pcs-formula-corpus.js` · `pcs-formula-wiring.js` · `pcs-geometry-primitives.js` · `pcs-geometry-svg.js` · `pcs-integrated-visual-model.js` · `pcs-mathematical-sketch.js` · `pcs-observation-matching.js` · `pcs-phenomenon-signature.js` · `pcs-point-cloud-binding.js` · `pcs-production-unification.js` · `pcs-representation-binding.js` · `pcs-source-classification.js` · `pcs-source-numeric-data.js` · `pcs-structural-scientific-figures.js`

**生產語料的整條鏈都在這 18 個裡面**(`pcs-corpus-runtime.js` → `pcs-formula-corpus.js` → `pcs-formula-alignment.js`)。也就是說:§12.3 要動的程式,正好全部落在目前沒有守衛的區域。

### 1.1 三種 token 混在一起

- 手寫凍結:`?v=corpus-wiring-v1`、`?v=binding-17-switcher-v2`、`?v=source-section-offset-v1`
- 部署 token:17 個圖元一律 `?v=lean-roundtrip-v46-f14fd6d3`
- **完全沒有**:`import("./pcs-figure-pipeline.js")`

第三種最危險:它連快取破除都沒有,改了必定靠 CDN 自然過期。

## 2 · 可重用的既有功能

- `content-hash-assets.mjs` 已有 `withoutVersions()`、逐檔內容雜湊、葉子優先的遞移雜湊與環處理 —— **守衛要的計算已經寫好了**,缺的只是依賴解析的覆蓋面。
- `frozen-assets.json` 已有基準 + `rebaselines` 證據記錄(舊雜湊、新雜湊、發布 commit、diffstat)。
- `deployment-closure-coverage.test.mjs` 已有「新增未納管資產即失敗」的棘輪。

## 3 · 真正缺少的:一個把兩種 import 一起走的解析器

建議新增 `dependency-closure.mjs`,單一職責是「從入口走出一張完整的可執行資產圖」,並且**對每條邊標明它是怎麼被發現的**:

| 邊的種類 | 可靜態解析 | 處置 |
|---|---|---|
| `<script src="./x.js">` | 是 | 納入 |
| `from "./x.js"` | 是 | 納入 |
| `import("./x.js")` 字串字面值 | 是 | **納入(目前缺的就是這個)** |
| `import(variable)` / `import(join(...))` | **否** | **列為 `UNRESOLVABLE_DYNAMIC_IMPORT`,明確標為未覆蓋風險** |

最後一列是 Directive 特別要求的:**不得宣稱已完整保護**。目前 `scripts/` 底下有 8 處非字面值動態 import(`render-geometry-sketches.mjs`、`figure-pipeline-report.mjs`、`phase-l-acceptance.mjs` 等),它們是建置期腳本而非瀏覽器資產,但解析器仍應把它們列出來,而不是當作不存在。

## 4 · 守衛必須能分辨的四種狀態

| 狀態 | 判定 | 行為 |
|---|---|---|
| `APPROVED_DEPENDENCY_CHANGE` | 內容變了,且 `rebaselines` 有對應證據(舊/新雜湊、發布 commit、diffstat) | 通過 |
| `UNAPPROVED_DEPENDENCY_CHANGE` | 內容變了,沒有證據 | **失敗**,點名檔案與兩條出路 |
| `BASELINE_MISMATCH` | 基準與 `rebaselines` 記錄的 `rebaselinedHash` 不一致 | **失敗** —— 有人改了基準卻沒留紀錄 |
| `MISSING_SOURCE_EVIDENCE` | 可達、但既不在閉包、也不在凍結清單 | **失敗**(新資產棘輪) |

第三種是這次設計新增的:現有棘輪只比對「檔案 vs 基準」,不比對「基準 vs 證據」。`rebaselines` 一旦可以被改而不被發現,整套證據就失去意義。(註:此條已在 2026-10-25 的受控重新納管中以測試落實,此處納入正式設計。)

## 5 · 建議實作方案(不在本輪執行)

1. 寫 `dependency-closure.mjs`:輸入 HTML 入口,輸出 `{ nodes, edges, unresolvable }`,每條邊帶 `kind` 與 `token`。
2. `deployedGraph()` 改為呼叫它,使閉包同時涵蓋動態入口;閉包從 85 擴大,凍結清單相應縮小。
3. 對 `unresolvable` 產生一份**明示的未覆蓋清單**,並讓測試斷言這份清單只能縮短、不能變長。
4. 三種 token 收斂到內容雜湊(`content-hash-assets.mjs --write`),**但那會改到 Deep Space 共用的頁面,需另行核准**。
5. 在此之前,至少讓 `import("./pcs-figure-pipeline.js")` 這種**無 token** 的入口在測試中失敗 —— 那是最便宜、風險最低的一步。

## 6 · 驗收條件

- 四個動態入口及其遞移依賴(50 個模組)全部落在閉包或凍結清單之一,**18 個無守衛者歸零**。
- 新增一個無 token 的動態 import → 測試失敗。
- 改動 `rebaselines` 裡任一筆而不改對應基準 → 測試失敗。
- 非字面值動態 import 的清單存在且被斷言,**不得以「已完整覆蓋」描述**。
- 既有凍結守衛不得關閉或削弱;81 條基準不得因此重設。

## 7 · 風險與限制

- 把 18 個檔案納入閉包會**改變部署 token 的 digest**,等於一次全站 token 重鑄,必須與 Deep Space 協調時間。
- `import(variable)` 永遠無法靜態保證;這是語言特性,不是工具缺陷。設計上只能**列出並承認**。
- 本文件所有數字來自本機靜態掃描,**未經真瀏覽器驗證**;回訪快取情境的驗收仍待隔離環境。

## 8 · 不得修改的既有規則

- 凍結守衛不得關閉、不得加永久例外清單。
- 基準移動必須有證據(舊雜湊、新雜湊、發布 commit、diffstat)。
- `--write` 不得自動改凍結基準。
- 無法靜態解析者,一律列為未覆蓋風險,不得宣稱已保護。
