# PCS 5D — 天體資料幾何演化與正式站發布

2026-12-01（Asia/Taipei）。既有 Phase 01 數學版提交 `eb6ba8da` 的後續交付。

使用者指出正式站沒有 5D，且幾何演化必須能帶入天體資料。本次擴充同頁的 5D 模式，預設進入 **Celestial data / 天體資料**；**Pure mathematics / 純數學** 保留原有十個實驗。使用者已要求正式站發布，因此本輪發布授權包含 PR #20 合併與 production 部署；人工科學驗收及 FORMAL_FREEZE 不因部署而自動完成。

## 已接入資料

重用原 4D 的 `data.mjs` 和 `science.mjs` admission/comparison 契約，不改寫原始科學產品。17 個可用來源：Sun、Mercury、Venus、Earth、Mars、Jupiter、Saturn、Uranus、Neptune、Ceres、Pluto、Eris、Haumea、Makemake、2I/Borisov、3I/ATLAS、1P/Halley。

這些是經來源／座標／hash 驗證的星曆或模型推導樣本，標示 `EPHEMERIS_MODEL`；不是直接觀測。月球保留 `FRAME_CONFLICT`，2026 ED138 保留來源待補狀態。Scientific Archive 的其他產品保留既有 4D archive 功能；不把缺少相容三維軌道與共同 epoch 的 catalog 或投影產品強行混入此比較。

可勾選多個天體、帶入目前 4D 選取、調整分析順序，建立各時刻的幾何關係。前兩點計算距離，前三點計算角度及三角形面積，前四點計算四面體體積，全部選取點計算未加權幾何中心。連線／面只是數學關係，不表示實體結構、力或碰撞。可同時顯示全部 17 個相容天體。

## 資料與時間界線

- `astronomy.mjs` 是獨立、可在 Node 測試的接入與分析模組。先核對來源已 admission、canonical ID 唯一、frame/origin/time scale/units 相容，再取完全相同的已儲存 epoch。
- 座標逐一取自原樣本，保持 `String(number)` 的原值；更高 Decimal 精度不增加原始資料精度。鏡頭與歷史圖層只影響顯示。
- 天文時間軸只列共同的已儲存 UTC 樣本。沒有插值、補值、重採樣、傳播或外推。純數學的 `1e100`／無窮分析不套用到天體資料。
- `frame.epoch` 保留真實 ISO UTC 標籤；內部 `t` 是相對參考 epoch 的 nominal UTC calendar-day offset，用於排序與取樣幾何差分，不宣稱已轉換為 TT、TDB 或 SI elapsed time。
- 變化率明示為每 nominal UTC calendar day 的模型樣本有限差分，不是觀測速度，也不是來源的 AU/TDB-day state-vector velocity。原 velocity 及其時間尺度另行完整保留。
- 缺失座標保持 `UNDEFINED`；不跨越來源缺樣、分段或無效樣本連線／求導。精度不足的重現／導數分析保持 `INCONCLUSIVE`，有效座標仍可呈現。
- 每個選取來源的版本、取得時間或明示缺失原因、provenance hash、有效區間、品質、誤差／限制、授權及完整原樣本保存在結果 `sources`。

## UI、匯出與重現

`astronomy-lab.mjs`／`astronomy.css` 提供天體選擇、分析順序、UTC 範圍與兩時刻比較、播放控制、七種歷史圖層、來源檢視及四種匯出。既有 renderer 重用於天體座標，加入當前天體名稱；圖面與 SVG 明示 `EPHEMERIS MODEL` 及 UTC。

JSON／CSV／SVG／PNG 保留科學 hash 和來源追溯。CSV 以實際 epoch 作 time 欄，另列座標原點、時間尺度、資料模式及內部 offset 單位。匯入天體 JSON 時只接受選取／時間設定，核對當前來源 hashes，再由已驗證來源重新計算；不採信匯入的座標。匯出 eligibility 使用深度凍結結果及私有 WeakSet，序列化 JSON 不會因自行填寫模式或 hash 而取得 admission。

兩種 5D 子模式延遲載入；離開時停止計時器、來源載入與繪圖。返回 4D 保留既有天體、鏡頭、圖層、時間範圍與來源 hash。原 4D renderer/data/science 和凍結 Cartography 檔案維持不變。

## 驗證與發布紀錄

新增接入測試涵蓋 17 個真實 pinned 來源／Halley、hash 失敗、錯誤 frame/time/units、超出範圍、非共同 epoch、缺樣、差分、結果不可變、匯出資格及 tolerance 下溢。全部 5D 單元測試目前為 **115／115 PASS**；另有獨立的 adapter/export/renderer 審查，未發現阻擋發布的問題。

瀏覽器驗收腳本 `geometric-evolution/astronomy.browser.acceptance.cjs` 檢查天體接入、所有樣本座標與來源一致、相機不變性、UTC 時間軸、四種匯出、匯入重現／錯誤來源拒絕、全部 17 天體、桌面／手機及模式切換。原數學 browser suite 改為明確選取純數學子模式，其原有數學與操作斷言保留。

本機最終驗證與可重跑指令保存在 [驗證證據目錄](evidence/pcs-5d-celestial/README.md)：[5D 單元 115／115](evidence/pcs-5d-celestial/5d-unit.tap)、[原 4D 單元 45／45](evidence/pcs-5d-celestial/4d-regression.tap)、[完整性檢查 30／30](evidence/pcs-5d-celestial/release-guards.tap)、[Cartography 凍結檢查](evidence/pcs-5d-celestial/cartography-freeze.json) 均通過；[原 4D 檔案 15 項位元組保留](evidence/pcs-5d-celestial/source-preservation.json) 及 [35 項執行資產清單](evidence/pcs-5d-celestial/runtime-release.json) 也通過。[天體瀏覽器 10 情境](evidence/pcs-5d-celestial/celestial-browser/report.json)、[純數學瀏覽器 13 情境](evidence/pcs-5d-celestial/mathematics-browser/report.json)、[原軌道瀏覽器](evidence/pcs-5d-celestial/4d-orbital-browser.json) 和 [Archive 瀏覽器](evidence/pcs-5d-celestial/4d-archive-browser.json) 皆 PASS 且無 page errors。[桌面畫面](evidence/pcs-5d-celestial/celestial-browser/desktop.png) 與 [手機畫面](evidence/pcs-5d-celestial/celestial-browser/mobile.png) 為實際本機 Chromium 擷取。歷史圖層的 UTC 界線在縮小時間範圍後仍保留，並有額外兩項單元測試及瀏覽器回歸檢查。

最終測試／發布狀態依本輪 PR 和 `docs/evidence/pcs-5d-celestial/` 紀錄；部署成功後仍需使用者實際驗收。既有 Level 14 Mpc/h、Level 15 Mpc 和紫色泡泡比例項目不在本次驗證範圍。

HUMAN_ACCEPTANCE = PENDING。FORMAL_FREEZE = NO。PRODUCTION_DEPLOYMENT = AUTHORIZED_BY_USER。
