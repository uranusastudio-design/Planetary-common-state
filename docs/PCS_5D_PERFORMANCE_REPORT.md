# PCS 5D Phase 01 — 本機效能量測

日期：2026-11-30（Asia/Taipei）。模型版本 `0.1.0`。本報告記錄隔離開發分支的實測，production 未部署；`PRODUCTION_DEPLOYMENT = HOLD`、`FORMAL_FREEZE = NO`，人工驗收待完成。

## 環境與方法

Node `v24.22.1`、Linux x64、AMD EPYC 9V74，執行環境回報 3 個 logical CPUs。引擎測量開始時間為 2026-11-30 17:26:44（Asia/Taipei）；瀏覽器測量為同日 17:26:19–17:26:39。這組數據取自最後數值修正後的版本。

`performance.benchmark.mjs` 逐一執行十個實驗，再以相同精度、物件與樣本數比較三種時間跨度。時間來自單次執行的 wall-clock 計時，包含該次程序負載與快取狀態，沒有以多次測量估計信賴區間。Chromium 的 Worker／呈現時間另行量測，不能把 Node 計算時間當成瀏覽器 FPS，也不能把這次結果視為所有手機的延遲保證。

原始證據：[引擎效能 JSON](evidence/pcs-5d-phase01/performance.json)、[瀏覽器驗收 JSON](evidence/pcs-5d-phase01/5d-browser.json)。

## 時間跨度與工作量

條件：128 個點、140 位十進位有效數字、64 個時間樣本。方程式使用 `t/span`，所以三次實驗比較相同形狀在不同有限參數區間上的計算。歷史量測開啟全部七種圖層。

| 時間跨度 | 計算時間 ms | 歷史建構 ms | 輸出樣本 | 完整輸出頂點 | 顯示頂點預算 |
|---|---:|---:|---:|---:|---:|
| `10` | 467.7 | 387.2 | 64 | 8,192 | 12,000 |
| `1e9` | 423.0 | 281.0 | 64 | 8,192 | 12,000 |
| `1e100` | 426.4 | 288.2 | 64 | 8,192 | 12,000 |

三個跨度均完成。樣本數沒有隨時間跨度逐年增加；這證明本測例的工作量由設定的樣本數與幾何複雜度控制。這不表示任何方程式在 `1e100` 都能可靠求值：三角函數相位、指數溢位、奇點及精度不足仍須分別處理。

歷史建構每次明確回報 `DISPLAY_RESOURCE_LIMIT`，在 12,000 個顯示頂點預算後省略 20,897 個 drawing items。drawing item 與頂點是不同計數；省略只影響畫面，完整 8,192 個計算頂點仍保留於結果與匯出。

## 內建實驗

| 實驗 ID | 時間 ms | 時間樣本 | 輸出頂點 |
|---|---:|---:|---:|
| `circle-ellipse` | 227.9 | 97 | 6,402 |
| `helix` | 128.8 | 129 | 129 |
| `lissajous` | 380.2 | 193 | 193 |
| `rotating-triangle` | 294.7 | 97 | 291 |
| `frequency-overlay` | 929.2 | 193 | 579 |
| `tetrahedron-deformation` | 731.4 | 97 | 388 |
| `geometric-growth` | 86.5 | 97 | 194 |
| `golden-ratio` | 722.7 | 193 | 965 |
| `quasiperiodic` | 359.7 | 257 | 257 |
| `discrete-sequence` | 1,101.3 | 49 | 1,568 |

全部為 `COMPLETE`。與時間無關的物件使用靜態幾何快取；圓／橢圓實驗重用 96 次、黃金比例實驗重用 192 次。快取仍計入保留與輸出頂點預算，不會藉由重用繞過記憶體限制。

## 瀏覽器與生命週期

真實 Chromium 測例使用 128 個物件、64 個樣本、`1e9` 時間跨度：

- Worker 計算到首次呈現：**452 ms**。
- 相機操作後等待兩個呈現 frame：**50.9 ms**；這是測試程序的兩個 frame 延遲，並非持續 FPS 量測。
- 完整輸出：8,192 個頂點；診斷記錄 8,320 次頂點計算，包含有限時間重現比較的額外求值。
- 累積歷史：12,000 個顯示頂點，明確省略 6,224 個 drawing items；完整 64 個來源 frame 保留。
- 390 px 行動版無水平溢出；實際兩指觸控事件完成 pinch，滑鼠拖曳與 Fit 通過。
- 首次選擇 5D 前不載入實驗室模組；切回 4D 後停止 5D 計時器、Worker 與繪圖排程。既有 4D 相機、圖層、選取、時間區間與來源雜湊保留。

## 可重現指令與範圍

從 repository 根目錄執行：

```bash
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/performance.benchmark.mjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/geometric-evolution/lab.browser.acceptance.cjs
```

第二個指令需要 Playwright 與 `/usr/bin/chromium`；目前工作區具備這兩項。輸出預設寫入 `/workspace/pcs-5d-verification/`，可用 `PCS_5D_PERFORMANCE`、`PCS_5D_EVIDENCE` 指定位置。瀏覽器測試自行啟動及關閉本機 HTTP server，沒有發布網站。

本次未量測長時間記憶體浸泡、真實手機硬體、不同瀏覽器引擎或 512 位精度下所有最大資源組合。這些不由本次單次實測推定為已通過。數學正確性與來源保護另見驗收報告；效能改善不能取代其驗收。
