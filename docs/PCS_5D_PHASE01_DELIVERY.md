# PCS 5D Geometric Evolution Laboratory — Phase 01 驗收交付

2026-11-30（Asia/Taipei）。分支 `codex/5d-geometric-evolution-lab`，基底 `155f718eb596fd7a63bfa5d31a0123ce9936f3d5`。

本機實作與自動驗證已完成，等待人工驗收。2026-11-30 使用者追加「直接推送部署 我才能驗收」，因此發布範圍擴為推送隔離分支及 Cloudflare Pages 驗收預覽；正式 production 與 FORMAL_FREEZE 仍不在本次發布步驟內。預覽網址與對應提交由本輪 PR 及部署驗證紀錄提供。

## 開啟與操作

同一個既有 Viewer 頁面新增 **4D SPACETIME / 5D EVOLUTION**。本機預覽：

`http://localhost:8765/PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`

若工作區重啟使預覽停止，可執行：

```bash
cd /workspace/Planetary-common-state
python -m http.server 8765 --bind 127.0.0.1
```

選擇 **5D EVOLUTION** → 選一個實驗 → 在研究工具調整方程、幾何或時間 → 按 **Run experiment / 計算**。時間軸只播放已計算的樣本。選回 **4D SPACETIME** 可回到原本天文視圖。這個網址是工作區本機服務，並非公開部署；不支援工作區轉接的用戶端可在本機 checkout 執行上述指令。

實際 Chromium 畫面：[桌面](evidence/pcs-5d-phase01/desktop.png)、[390 px 手機](evidence/pcs-5d-phase01/mobile.png)。

## 交付內容

| 交付項目 | 實作／紀錄 |
|---|---|
| Geometric Evolution Engine V0.1 | 獨立純數學引擎、安全 parser、17 種 primitive 類型、複合變換、顯式遞迴。 |
| 4D／5D 整合 | 既有頁面上的延遲載入切換、獨立 Worker、可收合雙語工具及觸控操作。 |
| Mathematical Experiment Library | 圓與橢圓、螺旋、Lissajous、旋轉三角形、多頻率疊圖、四面體形變、等比收斂／發散、黃金比例、準週期結構、離散數列；全部可修改。 |
| Extended Time Controller | 正負時間、科學記號、可配置 Decimal 精度、四種取樣方式、正反播放／單步／循環。無固定科學年份上限。 |
| Geometry Analysis | 距離／角度／面積／體積／中心／方向／法向量，曲率與變化率；分開三維與投影結果；有限重現、宣告頻率比、受限解析漸近分析。 |
| 歷史與匯出 | 七種獨立歷史圖層、顯示資源預算、JSON／CSV／SVG／PNG 與可重現 manifest。 |
| 文件 | [Stage A 盤點](PCS_5D_STAGE_A_AUDIT.md)、[架構](PCS_5D_ARCHITECTURE.md)、[數學與回歸驗收](PCS_5D_ACCEPTANCE_REPORT.md)、[效能](PCS_5D_PERFORMANCE_REPORT.md)、[科學限制](PCS_5D_SCIENTIFIC_LIMITATIONS.md)、[變更檔案 manifest](evidence/pcs-5d-phase01/changed-files.json)。 |

## 驗證摘要

- 5D 數學／引擎測試：**97 / 97 PASS**。
- 原有 4D 資料與科學測試：**45 / 45 PASS**。
- cache／dependency／deployment closure 檢查：**30 / 30 PASS**。
- 5D、原 orbital、archive 三組實際瀏覽器驗證：**PASS**。
- 32 個 Viewer runtime 資產雜湊檢查與 Scientific Cartography freeze 檢查：**PASS**。
- 相同 128 物件、64 樣本，在 `10`、`1e9`、`1e100` 跨度下皆產生 8,192 個輸出頂點，沒有逐年迴圈。

這些是本機工程與數學案例驗證；不是獨立數學同行審查或使用者人工驗收。有限數值取樣不能證明無窮極限、精確週期或連續包絡；解析能力與精度限制詳見限制文件。

## 保護範圍與後續

原 4D renderer、science/data adapter、archive 程式與科學來源未修改。完整 Scientific Cartography、Phase 10 comparison contract、Observation Body 凍結功能和既有返回資料路徑保留。暫停中的 Deep Space source UI 工作仍在原獨立分支；本交付未混入該工作。

Level 14 的 Mpc/h、Level 15 的 Mpc 及紫色泡泡位置／半徑／跨層比例仍未在本輪驗證。5D 第一階段只接納 `PURE_MATHEMATICS`；沒有增加真實天體長期外推。

下一個門檻是依[人工驗收案例](PCS_5D_ACCEPTANCE_REPORT.md#人工驗收清單待執行)操作驗收預覽或本機版本並確認結果。`PREVIEW_DEPLOYMENT = AUTHORIZED`；維持 `HUMAN_ACCEPTANCE = PENDING`、`FORMAL_FREEZE = NO`、`PRODUCTION_DEPLOYMENT = HOLD`。
