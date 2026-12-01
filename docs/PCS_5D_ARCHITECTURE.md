# PCS 5D Geometric Evolution Laboratory V0.1 — Architecture

2026-11-30（Asia/Taipei）。資料模式：`PURE_MATHEMATICS`。模型版本：`0.1.0`。

5D 是 PCS 自定義的幾何演化研究架構，不是物理學的第五個時空維度。本機實作在既有 `PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/` 中加入模式切換；沒有新增網站頁面。

2026-12-01 擴充：同一 5D 容器新增預設的 Celestial data 子模式，以獨立 `astronomy.mjs` 接入原 4D 已驗證來源，`astronomy-lab.mjs`／`astronomy.css` 提供 UI。純數學引擎仍獨立。天體模式的資料契約、時間限制、匯出保護與發布授權詳見 [天體資料整合](PCS_5D_CELESTIAL_INTEGRATION.md)。以下原數學架構仍適用於 Pure mathematics 子模式。

## 模組與資料流

以下路徑均相對於 Viewer 的 `geometric-evolution/` 目錄。

| 模組 | 責任與界線 |
|---|---|
| `expression.mjs` | 白名單數學語法、不可變 AST、Decimal 運算、定義域及精度錯誤；不使用 `eval`、JavaScript property access 或任意函式呼叫。 |
| `vendor/decimal.mjs` | decimal.js 10.6.0，MIT。來源、取得時間、檔案雜湊與授權另存 `vendor/provenance.json`、`DECIMAL-LICENCE.md`。 |
| `geometry.mjs` | 點、線、面、體建構與模型空間變換。輸入定義不變，輸出 Decimal 字串座標及拓撲。 |
| `time.mjs` | 有限正負時間網格、線性／對數／分段／自適應初始取樣，以及只操作樣本索引的播放控制器。 |
| `engine.mjs` | `parseExperiment` admission、`runExperiment` 純計算入口、多物件與遞迴數列、取樣細化、診斷與資源預算。可在 Node 獨立測試。 |
| `analysis.mjs` | 三維／投影幾何量、有限差分變化率與曲率、兩時刻重現、宣告頻率比、受限的解析漸近分析。 |
| `experiments.mjs` | 十個可修改實驗；模板唯讀，使用者取得獨立副本。 |
| `worker.mjs` | 把引擎計算放入專用 Worker；傳回結果或具名錯誤。UI 可終止計算。 |
| `history.mjs` | 七種歷史圖層、時間區間、樣式與繪圖預算；不覆寫完整計算結果。 |
| `renderer.mjs` | Canvas 2D 上的四元數正交三維投影；先 Decimal 正規化，再轉 binary64 繪圖。鏡頭不是科學計算來源。 |
| `export.mjs` | 原子快照、科學內容 SHA-256、JSON／CSV／SVG／PNG 與重現資訊。 |
| `lab.mjs`、`lab.css` | 雙語研究面板、輸入／錯誤狀態、播放與匯出操作。樣式侷限於實驗室與模式列。 |
| `mode-switch.mjs` | 延遲載入實驗室、4D／5D 切換與停用生命週期。 |

```mermaid
flowchart LR
  U[可編輯實驗定義] --> W[Worker]
  W --> E[獨立 Engine]
  T[時間網格與精度] --> E
  M[安全數學 Parser] --> E
  E --> G[原始計算座標與幾何量]
  G --> H[歷史圖層與顯示取樣]
  H --> R[正交三維 Renderer]
  C[Camera] --> R
  G --> X[可重現匯出]
  R --> X
```

## 實驗契約

`pcs-geometric-experiment-v0.1` 明確宣告模式、單位、精度、參數、物件、時間與分析條件。數學數值使用十進位字串；`u` 是使用者定義的座標單位，時間預設無因次。不同座標單位的物件拒絕直接比較。

```json
{
  "schemaVersion": "pcs-geometric-experiment-v0.1",
  "name": "Signed-time circle",
  "mode": "PURE_MATHEMATICS",
  "unit": "u",
  "precision": 80,
  "parameters": {"frequency": "1"},
  "objects": [{
    "id": "point-a", "type": "point", "unit": "u",
    "coordinates": ["cospi(2*frequency*t)", "sinpi(2*frequency*t)", "0"],
    "layer": {"visible": true, "opacity": 1, "color": "#9ae3bf", "order": 0}
  }],
  "time": {"start": "-10", "end": "10", "samples": 129, "method": "LINEAR"},
  "analysis": {
    "mode": "FINITE_DOMAIN", "timeA": "0", "timeB": "1", "tolerance": "1e-20",
    "frequencies": {"point-a": "frequency"}
  }
}
```

物件可附獨立參數、圖層與依序套用的 `transforms`。動態座標／變換以 `t` 求值；曲線與曲面另使用 `u`、`v`。參數由安全數學引擎求值。遞迴物件顯式保存初始值、下一項方程、項數與空間嵌入定義，不枚舉無窮數列。

結果 `pcs-geometric-evolution-v0.1` 包含原始實驗、模型／函式庫版本、精度與捨入方式、完整樣本、單位、分析狀態、診斷與限制。解析 AST 可以快取；求值結果不跨時間快取。只有不含時間依賴的物件可重用靜態計算，仍受儲存預算限制。共用判定器也檢查膨脹、收縮、振盪、未指定角度的旋轉及巢狀複合變換的隱含時間依賴；使用者填寫 STATIC 不能覆蓋實際動態行為。

## 科學與顯示隔離

模型的 Translation／Rotation 等操作是明示的數學實驗定義；鏡頭旋轉、平移、縮放及圖層樣式只影響呈現。`TRUE_3D`、`PROJECTED_2D` 與 `DISPLAY_SPACE` 不混用。距離、角度、面積、體積各保留自己的單位，不合成任意指標。

時間範圍、樣本數／間隔、播放速度、精度分別設定。引擎直接在選定時間求值；播放只選擇既有結果。`ASYMPTOTIC_ANALYSIS` 保留象徵性的正／負無窮方向，畫面中的有限診斷區間不是無窮的替代值。

歷史圖層包括 Current、Historical、Accumulated、Trails、Envelope、Time Gradient、Periodic Comparison。每層可獨立設定顯示、透明度、顏色、線寬、順序、鎖定與時間區間。繪圖簡化只作用於衍生的顯示資料；匯出保留完整計算內容與簡化限制。

## UI 與生命週期

初始模式仍為 4D。只有選取 5D 才載入 `lab.mjs`、建立實驗室及啟動計算。原 4D DOM 以容器隱藏保留，天體、鏡頭、圖層、時間範圍與樣本選擇不重建；進入 5D 時暫停 4D 播放。

離開 5D 時暫停時間控制器、終止 Worker、取消動畫 frame 並解除活躍的尺寸觀察。已計算結果可留在記憶體供返回使用，不持續運算。輸入變更會標示結果待更新，重新計算前停用匯出，防止匯出混合新設定與舊結果。

研究工具可收合。桌面保持中央空間視圖；390 px 手機版先呈現視圖與時間軸，工具位於下方。支援滑鼠、鍵盤與雙指縮放；紅外線、專用手勢硬體、全息投影與多視圖同步僅保留未來擴充界線，未實作驅動。

## 匯出與重現

JSON 包含完整實驗和結果。CSV 保留座標字串、幾何量／狀態／單位，附同一科學 manifest。SVG 內嵌 metadata；PNG 附 manifest。科學 hash 不含鏡頭或圖層樣式，因此改變視角不會改變科學內容識別。快照在非同步 hashing 前取得，避免匯出期間 UI 變動導致不一致。

匯入 JSON 的實驗定義後，使用同版本 Engine、decimal.js 與精度重新計算；瀏覽器驗收已比對 Decimal frames 完全一致。PNG／SVG 是投影圖像，幾何分析應使用完整座標資料。

純數學引擎拒絕非 `PURE_MATHEMATICS` admission。新增的獨立天體 adapter 可接納已驗證的 `EPHEMERIS_MODEL`，並保留原資料有效範圍。`OBSERVED_ASTRONOMY`、`PHYSICAL_SIMULATION`、`COMPARATIVE_OVERLAY` 尚未開放；沒有天文軌道外推、引力模型或觀測資料轉換。

PRODUCTION_DEPLOYMENT = AUTHORIZED_BY_USER（後續明示要求正式站）。FORMAL_FREEZE = NO。
