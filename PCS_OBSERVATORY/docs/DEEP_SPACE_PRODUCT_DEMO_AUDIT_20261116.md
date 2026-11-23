# Deep Space 商品 DEMO 盤點與驗收契約

日期：2026-11-16（Asia/Taipei）
盤點基準：`c5188d75af2a3cb81eb00dfba611f34c1162a5d2`
狀態：**盤點完成；主要本地修復已完成；完整版 DEMO 尚未通過完整驗收。未推送、未部署。**

Deep Space 已有大量可搜尋與可繪製資料。第一版 DEMO 的主要缺口是現有資料的連接、座標與時間說明、失敗恢復，以及完整使用流程的驗收。不能把已有星團、星雲或宇宙網資料再列為「完全沒有」，也不能把目錄筆數、影像、物理三維位置與時間演化當成同一種完成度。

本文的「完整版 DEMO」指已接納來源範圍內的完整使用體驗：進入 Deep Space → 選擇尺度 → 搜尋名稱或精確 ID → 查看來源與正確數據 → 定位可支持的三維位置或天球方向 → 返回與切換 → 遇到載入失敗仍能恢復。它不代表收錄全宇宙、完整 SIMBAD／NED，或所有來源都具備距離、影像及運動解。

## 本次範圍與保護邊界

使用者要求 Scientific Cartography 先凍結，並以商品原則盤點及完成 Deep Space DEMO。Deep Space 可以在本地修復與驗證；先前暫停發布的指示仍有效。

| 項目 | 契約 |
| --- | --- |
| 可觀察目標 | 已有來源資料能經搜尋、選取、顯示、定位與返回流程使用；數據能力和限制符合實際來源 |
| 本輪允許修改 | Deep Space manager、canonical 搜尋及圖層、canonical 資料卡、相關產生器與未被釘選的衍生索引、針對性測試、稽核文件；必要的 Deep Space 快取引用與完整性紀錄 |
| 凍結內容 | 整個 `scientific-cartography/`、218 個註冊產品、12 個外部輸入指紋；一般 Observation Body、已凍結 Earth 功能、入口頁、CMI 致敬頁及節慶效果 |
| 共用檔規則 | 不以修復 Deep Space 為理由改寫 Earth 的 `app.js` 或其凍結基準；`index.html` 若需更新，只改本輪 Deep Space 模組引用 |
| 數據規則 | 保留來源 ID、候選／確認狀態、曆元、單位、出處、誤差與缺值；缺距離不補假距離，目錄點不宣稱是影像或立體輪廓 |
| 停止條件 | 本地修復與驗證結果可供審查；不推送、不部署、不發布環境。任何未通過的門檻逐項保留，不以修改凍結基準掩蓋 |

Scientific Cartography 接受版本為 `c6d87faa078192ac7175379fc556fc29d02e9ea7`，目錄樹為 `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b`；在本次盤點基準中未變。凍結規則及輸入清單見 [`../cartography-freeze.json`](../cartography-freeze.json)，檢查器在儲存庫根目錄的 `scripts/verify-cartography-freeze.py`。後續不能為了讓測試通過而重新建立 Cartography 基準。

## 修復前實際庫存

以下數字來自基準版本的實際 shard、ID 比對與 `canonical-catalog-layer.js` 的 `prepare()`，不是直接照抄功能宣告。機器證據見 [`inventory.json`](../test-results/deep-space-demo-audit-20261116/inventory.json)。本輪修復後應另存結果，保留這份修復前基準。

| 資料／能力 | 修復前實測 | 商品呈現與適用限制 |
| --- | ---: | --- |
| Canonical 索引 | 169,943 個不同 ID | 包含天體、事件、候選、誤判與 TCE；不能宣稱是 169,943 個不同實體天體 |
| 索引分段 | CORE 15,164；GALAXIES 1,728；KEPLER 66,272；COMPACT 32,518；COSMIC_WEB 54,261 | 名稱、別名、精確 ID 與來源分類均須可追溯 |
| 星團／星協 | 球狀 261；疏散 2,388；星協 64 | 已有索引與目錄點位；星協完整成員及運動資料仍缺 |
| 星雲類 | 行星狀 130；H II 150；其他星雲 94；反射 38；發射 8；暗星雲 2 | 目錄中心點與有限角尺寸不能當成已驗證三維形狀；DSS2 人工參考輪廓須保留原標示 |
| Canonical 目錄天球圖 | 13,666 個方向標記 | 是現有目錄圖層的實際接納數，不是所有 Deep Space renderer 的總數 |
| 額外銀河系物理標記 | 2,022（球狀 157、疏散 1,865） | 使用已有距離的目錄物件；不是全專案的三維物件總量 |
| 宇宙網常駐 canonical 子集 | 54,261 | 48,041 星系、2,686 群／團、2,306 絲狀結構、1,228 空洞；常駐繪製仍受分層與尺度限制 |
| 宇宙網精確 ID archive | 669,772 列 | 星系 576,493、群 77,858、絲狀結構 15,421；與常駐子集重疊，不可相加為獨立物件總數，也不是完整 SDSS |
| 凍結 Cartography 來源列 | 44,608 | 其中 314 列在 Deep Space canonical 中找不到同一 ID，造成返回連結斷裂 |
| Roman 本地查詢快照 | 2026-08-31、0 筆 | 只能描述該次本地查詢，不證明 2026-11-16 官方仍無可用科學資料 |

`rendererPresent` 和 `focusCapable` 是 manifest 宣告，不能代替實際 renderer／距離資格檢查。例如已搜尋到的 NGC／IC 星系若缺可接納距離，應提供天球方向定位，而不是亮起物理三維 Focus。

尺度架構已有 10 個宇宙尺度路由，涵蓋銀河系、銀心、麥哲倫系統、本星系群、鄰近星系群、室女座、拉尼亞凱亞、局部宇宙網、宇宙網與可觀測宇宙。銀心與麥哲倫系統共用銀河系 runtime 的不同 view；這不等於已具備各自完整的成員目錄。

## 已重現缺陷與本輪修復順序

| 優先序／單元 | 修復前證據 | 修復範圍與通過條件 | 目前狀態 |
| --- | --- | --- | --- |
| P0／DS-01：來源身分與返回 | 4 筆 HEASARC 中子星來源列、310 筆 Green 超新星遺跡列，在凍結製圖頁存在，卻不在 canonical；瀏覽器返回顯示 unavailable。精確搜尋也未比較一般 `pcsObjectId` | 只補 Deep Space 索引與查找；314 個原 ID 全部可解析；保留候選、來源與角度資格；製圖頁完全不變 | 已修復；見下方修復後驗證 |
| P0／DS-02：座標與時間語義 | NGC 7789 的 RA −0.666°、NGC 7790 的 RA −0.387° 被排除；2,017 筆 Cantat-Gaudin J2015.5 座標被統一標成 J2000。瀏覽器在 Local Group、Cosmic Web、Observable Universe 顯示可操作時間滑桿及 `EVOLVED · EPHEMERIS_PROPAGATED` | 在消費端正規化有效 RA，原始輸入不變；每筆保留真實座標框架、曆元與精度。靜態／光錐資料不聲稱星曆推進；太陽系原有時間能力保留 | 已修復；見下方修復後驗證 |
| P1／DS-03：失敗恢復 | 隔離瀏覽器令 Local Cosmic Web 來源回覆 503，按 Retry 後尺度變成 Nearby，錯誤被隱藏 | 重試仍針對原尺度；來源恢復後成功，不可默默跳到另一資料集；不適用的 Reduced 不偽裝成降級成功 | 已修復；見下方修復後驗證 |
| P1／DS-04：無距離物件可用 | angular-only 搜尋結果可開資料卡，但物理 Focus 反灰且無明確天球定位動作；資料卡將 position precision 當 coordinate frame | 提供正確方向的天球定位與選取提示；物理 Focus 仍依距離資格；資料卡分開框架、曆元、精度、確認狀態 | 已修復；見下方修復後驗證 |
| P1／DS-05：完整使用流程 | 本輪初始探測只有 3 個靜態尺度、一次重試、一次返回、390 px 控制列溢位檢查 | 桌面／手機、搜尋與清除、尺度切換、返回、鍵盤、來源失敗／恢復、關閉重開均有可重跑證據；保持單一 Cesium Viewer | 針對性瀏覽器驗收通過；完整產品門檻仍有下列未驗項目 |

本輪先修已有來源的主要流程。反灰不一律等於程式錯誤：TDE 的來源契約尚未滿足、GW 的 HEALPix 機率圖未實作，以及 Roman 尚未接納實際科學觀測，均需明確原因與下一步，不能只移除 disabled。

## 尚需接入或另行驗證的資料

| 項目 | 已有內容 | 下一個可驗證成果 |
| --- | --- | --- |
| 星協 | 64 個索引項目 | 有版本與授權的成員目錄、成員資格和運動來源；避免將交叉匹配當成確定成員 |
| 星雲／超新星遺跡 | 中心方向、部分目錄角尺寸及人工參考輪廓；Green 310 列已有本地來源 | 先接通現有來源；若加入輪廓或影像，另驗證 WCS、範圍與來源誤差，不以中心點推造形狀 |
| 銀心／麥哲倫系統 | 參考錨點、有限匹配物件與參考圖 | 獨立成員清單、來源支持的距離／自行／徑向速度；參考圖需獨立 WCS 驗證才可宣稱精準疊圖 |
| AGN／類星體／TDE | 尚未接納完整來源；TDE 明列 SOURCE_GAP | 選定可取得、可再散布的版本，保存候選／確認狀態、事件時間、定位、紅移／距離與交叉身分規則 |
| SIMBAD／NED | 已有部分來源目錄／查詢快照 | 定義增量範圍、配額、快照、別名去重與衝突保留；沒有證據時不宣稱全服務索引 |
| Rubin | 保留來源接點，尚無本地接納的實際資料產品 | 核對當前官方產品、權限與授權後，完成一個真實資料產品的來源→正規化→圖層驗收 |
| Roman | 舊 MAST 查詢快照為 0；地面測試／模擬與科學觀測有分流 | 重新查官方可用性、記錄查詢日期與參數；只有真實科學觀測可標為 observed，模擬保留獨立標籤 |
| GW | 391 筆事件 metadata | 接納來源 HEALPix 機率分布並核對可信區間；不得把概率定位畫成確定天體位置 |
| 宇宙網搜尋 | 常駐子集與 669,772 列精確 ID archive | 驗證 archive 搜尋／懶載入／返回路徑；若擴大統一索引，保存來源鍵及覆蓋限制，避免重複計數 |

上述來源擴充需要真實來源可用性證據。本輪程式修復不等於這些資料已完成接入；外部尚無接納資料與內部程式缺陷應分開追蹤。

## DEMO 驗收門檻

| 門檻 | 通過條件 |
| --- | --- |
| 資料身分 | 精確 ID 不換成另一筆物件；同名多結果可選；全部凍結 Cartography 返回 ID 可解析 |
| 正確呈現 | 可繪圖者確實有圖；缺距離者可看方向；候選、模型距離、觀測、重建、參考輪廓、靜態資料各自標示；未知值仍為未知 |
| 時間 | 控制列只對有驗證時間能力的目前尺度生效；不能把光錐／靜態目錄標為共同時刻的星曆推進 |
| 恢復 | 503、缺檔、慢回覆與切換中請求完成不會覆寫新選擇；重試留在使用者指定尺度 |
| 操作 | 桌面與 390 px 手機皆可完成搜尋、定位、返回、關閉再開；鍵盤可到達必要動作，控制列無水平溢位 |
| 生命週期 | 重複開關與尺度切換不新增 Viewer，不留下過期選取或失效控制 |
| 凍結完整性 | Cartography 樹及 12 個外部來源指紋完全相同；既有凍結行為測試未被刪除或弱化 |
| 發布完整性 | 修改模組的快取 token、內容雜湊與變更鏈一致；共用版本的既存完整性錯誤已獨立解決 |
| 正式可見 | 本地通過不算已上架；只有重新取得發布授權、部署後在正式 URL 驗證，才能宣告正式 DEMO 完成 |

測試環境的 headless Chromium／SwiftShader 可以驗證流程與狀態，不能代替實體手機或使用者顯卡的效能承諾。效能門檻應先在指定設備與網路條件量測，再訂可重現的上限。

## 既存發布阻擋與證據限制

在未修改 `app.js` 的 `c5188d75` 基準，`deployment-closure-coverage.test.mjs` 已有 2 項失敗：`app.js` 的正規化內容雜湊與 `frozen-assets.json` 不符。`c5188d75`（作者 uranusastudio-design，region and type selectors for the evidence explorer）引入此差異：其父版本為已記錄的 `3f2418bc…`，該提交變成 `58aa584c…`，本輪沒有改動 `app.js`。這是共用版本的既存完整性問題，不能藉這輪 Deep Space 修復重新簽認 Earth 檔案。Deep Space 自己的快取紀錄仍須正確；發布前由相關變更負責範圍查明並處理共用差異。

初始 `deep-space-full-orbit.test.js` 另有一項過寬的靜態比對（本輪已將禁止硬編碼相機常數的檢查限定於軌道計算與取景函式，保留全部軌道斷言，6 項通過）：它在整份 manager 禁止 `1920` 等數字，誤中麥哲倫參考圖的圖片尺寸。這不構成軌道相機執行缺陷證據；本輪未改變軌道科學計算來迎合該字串檢查。

修復前相關測試已通過：cosmic archive 7、cosmic web 9、compact spatial 13、Roman discovery 3、Roman observation 13、cache tokens 4、dependency closure 14。這些結果只證明各自覆蓋範圍。過往不同版本、舊站點與 2026-08 的截圖，不代替目前版本的完整流程驗收。

修復前瀏覽器探測已重現上列時間、重試與返回問題；390 px 控制列 `scrollWidth=clientWidth=375`，該狀態無水平溢位。這一項通過不代表所有頁面、物件卡或手機操作已通過。

## 可重跑檢查

以下命令從儲存庫根目錄執行。新結果應使用獨立檔名保存，避免覆寫修復前 `inventory.json`。

```sh
python scripts/verify-cartography-freeze.py
python scripts/test_cartography_freeze.py
PCS_AUDIT_COMMIT=482fbf78de45ddf51c36f5a58cd30436fca3d165 node scripts/audit-deep-space-demo.mjs PCS_OBSERVATORY/test-results/deep-space-demo-audit-20261116/inventory-after.json
node --check PCS_OBSERVATORY/deep-space.js
cd PCS_OBSERVATORY
node --test deep-space-demo-product.test.js unified-object-card.test.js canonical-object-search.test.js canonical-catalog-layer.test.js cartography-catalog-return.test.mjs
node --test deep-space-temporal-evolution.test.js deep-space-routing.test.js compact-object-spatial.test.js
node --test deploy-cache-tokens.test.js dependency-closure.test.mjs deployment-closure-coverage.test.mjs
cd ..
git diff --check
```

瀏覽器驗證需安裝 Playwright、Chromium 與 Cesium 1.120 本地測試資產。隔離測試只注入測試瀏覽器的來源回覆，不改產品或正式來源：

```sh
PCS_AUDIT_EVIDENCE=/tmp/pcs-deep-demo-browser-after PCS_CESIUM_DIR=/tmp/pcs-cesium/package/Build/Cesium NODE_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules node PCS_OBSERVATORY/deep-space-demo-audit.acceptance.cjs
```

本輪主要修復已完成，實際執行結果列於下方。完整產品驗收及正式上架狀態各自記錄，不能由本地通過推定正式可見。

## 修復後數據與交付狀態

| 檢查項目 | 修復前 | 修復後 |
| --- | ---: | ---: |
| Canonical 不重複 ID | 169,943 | 170,257 |
| 凍結製圖頁返回缺失 ID | 314 | 0 |
| Canonical 目錄天球標記 | 13,666 | 13,978 |
| 額外銀河系物理標記 | 2,022 | 2,024 |
| 宇宙網精確 ID archive | 669,772 | 669,772（未新增、與常駐資料重疊） |

新增的 310 個 Green 遺跡保留方向與來源角尺寸；4 個 HEASARC 來源列保留候選／確認分類。它們不新增任何虛構距離。兩個原先被排除的疏散星團只在顯示端將負 RA 換算到 0–360°，原始凍結輸入逐位元組相同。

天球圖現在支援搜尋結果的選取標記與鍵盤定位；只有具備可用物理位置的資料才可啟用物理 Focus。資料卡將座標框架、曆元、分點與精度分開，未知觀測曆元不套用 J2000；來源更新日期也不再借用太陽系同步時間。宇宙網 archive 額外明列其來源赤道座標分點，避免以精度字串冒充框架。

Core 目錄和 Green SNR 的載入結果彼此獨立：其中一個來源失敗時，其餘已取得資料仍可顯示，並標示不完整覆蓋。Local Cosmic Web 重試會重讀原尺度；只有具有精簡資料來源的尺度顯示 Reduced 動作。

生成器重跑可得到相同輸出，且在寫檔前會拒絕任何改變 Cartography 釘選 canonical shard 的產出。這是本輪衍生索引整合的一致性驗證，不是對所有上游天文數值的獨立科學認證。

### 本輪驗收結果

- 本地程式／資料提交：`482fbf78de45ddf51c36f5a58cd30436fca3d165`。只保存在本地，未推送。
- 18 個相關測試檔共 **176／176** 項通過，含精確 ID、全部 314 個來源返回、模型距離與方向區分、來源失敗、曆元、相機和時間回歸。結果見 [`tests-after.json`](../test-results/deep-space-demo-audit-20261116/tests-after.json)。
- Cartography 凍結檢查通過：原目錄樹和 12 個外部輸入不變；凍結檢查器的 4 項隔離測試通過。另有 3 個既有 Cartography 整合測試檔通過，未改寫任何凍結測試。
- 瀏覽器通過 8 個尺度路由、Local Cosmic Web 的 503→重試成功、兩個凍結製圖來源返回、NGC 7789 精確 ID 與 J2015.5 資料卡、手機天球定位、鍵盤焦點、清空搜尋、關閉重開和單一 Viewer。關閉後 primitive 數由 1 回到 1；未捕捉到未處理的頁面錯誤。見 [`browser-after.json`](../test-results/deep-space-demo-audit-20261116/browser-after.json)。
- 390 px 已測控制列沒有水平溢位；候選中子星／Green 遺跡只啟用天球定位，物理 Focus 保持停用，沒有加入距離。NGC 7789 有來源距離，物理 Focus 可用。
- 修改模組的個別快取與依賴檢查 **18／18** 通過。整體發布完整性 **10／12**，剩餘 2 項是上述既存 `app.js` 差異，並未改基準讓它變綠。見 [`release-checks.json`](../test-results/deep-space-demo-audit-20261116/release-checks.json)。

瀏覽器證據來自隔離的本地 Chromium／SwiftShader、使用本地 Cesium 1.120、阻擋無關外部服務，必要時以既有初始化介面掛接 viewer。它驗證本輪 Deep Space 路徑，不替代正式站的完整啟動、所有語言／所有手機畫面、實體設備效能、全部來源斷線排列或每筆物件的人眼驗收。

**交付判定：凍結、盤點及本輪主要流程修復完成；完整版商品 DEMO 與正式上架仍未完成。** 後續先清除共用版本的發布完整性差異、補完端到端與設備驗收，再依前述資料表逐一接納外部來源。暫停發布指示仍有效。
