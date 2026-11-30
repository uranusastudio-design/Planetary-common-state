# PCS 5D Phase 01 — Geometry Analysis & Regression Report

2026-11-30（Asia/Taipei）。這是本機自動驗證與工程檢視紀錄，人工驗收仍待執行。證據位於 [pcs-5d-phase01](evidence/pcs-5d-phase01/)。使用者後續已授權推送及部署驗收預覽；正式 production 維持 HOLD。

## Stage 驗收紀錄

| Stage | 交付與實際檢查 | 狀態 |
|---|---|---|
| A：盤點與 baseline | 檢查原 renderer、時間、圖層、資料與匯出；45 項原測試、orbital/archive 瀏覽器及 production 位元組比對。[盤點紀錄](PCS_5D_STAGE_A_AUDIT.md)保留實作前證據。 | PASS |
| B：獨立引擎 | Node 中不依賴 DOM 的 parser、primitive、transform、十個實驗與序列；驗證拒絕任意 JavaScript、定義域及精度錯誤。 | PASS |
| C：時間／分析／歷史 | 正負 `1e100`、樣本獨立性、解析幾何案例、曲率收斂、有限／無窮模式分開、歷史 budget 與原始資料不變。 | PASS |
| D：同頁 UI | 十個實驗逐一透過真實 UI 求值；相機／圖層不改座標；手機無水平溢出、真實雙觸點 pinch；切換後原 4D 狀態與科學 hash 不變，5D 停止持續工作。 | PASS |
| E：交付驗證 | 97 項新測試、45 項原測試、30 項 closure 檢查；三組瀏覽器、四種匯出及 JSON 重現、效能量測、freeze 與 runtime hash。 | PASS |
| 人工／發布 | 尚未由使用者驗收；本輪不執行正式發布或凍結。 | PENDING / HOLD |

## 數學正確性與錯誤處理

| 驗證主題 | 比對與結果 |
|---|---|
| 基本幾何 | 3–4–5 距離、已知角度、三角形面積及單位四面體體積與解析值相符。 |
| 退化幾何 | 共線三角形面積／共面四面體體積為零；未定義的法向量或方向明確標示，不補造向量。 |
| 幾何變換 | 平移、指定中心／軸旋轉、鏡射、剪切、矩陣及複合順序；剛體維持體積，縮放符合行列式；球／橢球頂點符合隱式方程。另以 9 個新增案例確認隱含時間變換、巢狀複合變換與 metadata 不會被誤快取為靜態。 |
| 方程安全 | 拒絕任意 JS、property access、assignment、非白名單呼叫、危險 key 及過量巢狀表達式；piecewise 分支只計算被選中的分支。 |
| 時間與精度 | `±1e100` 保留 Decimal 字串；足夠精度可保留大位移中的小差；不足精度／相位／溢位／下溢報錯。`sinpi`／`cospi` 支援先約週期，切線極點不冒充有限大值。 |
| 取樣與不連續 | 未定義值不補零；分段邊界和偵測到的未解決不連續不跨接線或導數 stencil；自適應取樣有明確預算及未認證誤差限制。 |
| 變化率與曲率 | 非均勻三點差分與二次函數解析導數比對；圓的曲率在細化時趨向解析值。有限差分仍標示 APPROXIMATE。 |
| 幾何重現 | 絕對座標／平移／旋轉／鏡射手性／縮放相似分開；投影相似不升格為三維等價；有限比較不證明精確週期。 |
| 頻率比 | 只計算明示的模型頻率定義與比值；不從有限樣本推定週期，不把近似比值當作有理性證明。 |
| 無窮模式 | 支援的常數／多項式／有理式等使用解析結構；係數採精確有理運算避免四捨五入消掉首項；不支援的方程維持 INCONCLUSIVE。 |
| 匯出 | 原子快照、鏡頭獨立 hash、精確字串 CSV、SVG metadata、PNG manifest；瀏覽器下載後重新匯入並重算，座標 frames 完全一致。 |

詳細案例名稱及實際 TAP 結果：[5D 97 項](evidence/pcs-5d-phase01/5d-unit.tap)、[原 4D 45 項](evidence/pcs-5d-phase01/4d-regression.tap)、[30 項 guard](evidence/pcs-5d-phase01/release-guards.tap)。

## 瀏覽器與保護範圍

[5D browser report](evidence/pcs-5d-phase01/5d-browser.json) 包含 13 組操作情境、十個實驗結果、效能資料與零 page errors。[Orbital](evidence/pcs-5d-phase01/orbital-browser.json) 與 [Archive](evidence/pcs-5d-phase01/archive-browser.json) 原驗收亦通過。

原始 `viewer.mjs`、`science.mjs`、`data.mjs`、archive 模組、來源與 Phase 10 artifacts 未修改。入口 HTML 僅增加模式列、5D 容器、4D 包覆容器與 scoped CSS／mode script。`verify-release.mjs` 擴充檢查新 module／Worker 依賴路徑，保留資產完整性要求。新 runtime manifest 共 32 項，不含 Node 測試／benchmark。

Scientific Cartography freeze verifier 核對接受基底 `c6d87faa078192ac7175379fc556fc29d02e9ea7`、tree `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b` 及 12 個外部 pin 通過。沒有重設任何既有 freeze baseline。

## 重跑方式

在 repository 根目錄：

```bash
cd PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer
node --test geometric-evolution/*.test.mjs
node --test *.test.mjs
node geometric-evolution/lab.browser.acceptance.cjs
node browser.acceptance.cjs
node archive.browser.acceptance.cjs
node geometric-evolution/performance.benchmark.mjs
node verify-release.mjs
cd ../..
node --test deploy-cache-tokens.test.js dependency-closure.test.mjs deployment-closure-coverage.test.mjs
cd ..
python scripts/verify-cartography-freeze.py
git diff --check
```

瀏覽器腳本使用工作區既有 `playwright` 與 `/usr/bin/chromium`。Node 量測環境及結果另見[效能報告](PCS_5D_PERFORMANCE_REPORT.md)。測試不推送或部署。

## 人工驗收清單（待執行）

1. 於原 Viewer 選取 4D 天體、時間與圖層，切到 5D，再切回核對狀態。
2. 逐一操作十個實驗；修改方程和參數，確認必須重新計算才可匯出。
3. 建立三角形與四面體，核對已知距離、面積和體積；旋轉鏡頭確認數值不變。
4. 設定負時間與 `1e100` 範圍，分別調整樣本數、精度及播放速率；核對限制訊息與樣本數。
5. 輸入 `1/t`，確認 t = 0 明確無定義、圖形不跨接；比較有限模式與正／負無窮分析。
6. 操作七種歷史圖層與兩時刻重現；檢查單位、投影標示、數值證據／解析狀態。
7. 匯出四種格式並重新匯入 JSON；核對科學內容 hash 與設定可重現。
8. 在實際桌面和手機操作旋轉、平移、縮放、雙指及收合工具；記錄裝置與可用性問題。

目前自動測試不能替代使用者的實際裝置驗收或獨立數學審查。`FORMAL_FREEZE = NO`；`PRODUCTION_DEPLOYMENT = HOLD`。
