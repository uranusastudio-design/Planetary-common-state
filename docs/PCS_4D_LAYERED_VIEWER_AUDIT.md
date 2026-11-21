# PCS 4D Layered Scientific Viewer — 第一輪盤點與設計

日期：2026-11-18（Asia/Taipei）  
規格：使用者提供的「PCS DEEP SPACE — 4D LAYERED SCIENTIFIC CARTOGRAPHY / Orbital Intersection & Encounter Analysis / V1」。  
基準：`6022744bc60cbf458a5fb8294f5367a9e6d4f8a7`；隔離分支 `codex/pcs-4d-layered-viewer-audit`。  
交付狀態：**第一輪盤點與設計完成；功能未實作，科學與人工驗收未完成，未推送、未部署。**

## 1. 任務契約與凍結邊界

本輪只新增本文件及 `docs/evidence/pcs-4d-layered-viewer-audit/` 的唯讀查核證據。輸入為現有程式、不可變科學產品、使用者規格及官方來源查詢；輸出為可追溯的盤點、設計、來源接納判定與測試計畫。停止條件是五項第一輪交付可供審查，不啟動 viewer 實作。

新規格涉及 Scientific Cartography 的未來能力，但本輪僅授權盤點、規格與設計，**不是解除整個製圖功能凍結**。`AGENTS.md` 的 Observation Body、Scientific Cartography 及其餘凍結繼續有效。不改正式入口、Phase 10 契約、原始 artifacts、來源 hash、registry、快取 token 或凍結基準；不執行產品生成器。

使用者提供的驗收狀態原樣保留：HA-02A PASS；HA-02B PASS（唯讀畫面核對）；HA-03 PENDING；HA-04 PENDING；HUMAN_ACCEPTANCE PROVISIONAL_PASS；FORMAL_FREEZE NO；PHASE_11 NOT_STARTED。本輪測試不升級這些狀態，也不將新 viewer 命名或宣告為 Phase 11。

接續基線：本地保有 `482fbf78` 與 `6022744b`。本次聊天前一輪 GitHub 查詢兩筆 SHA 找不到，遠端 main 為 `fd86ddfa`；沒有做遠端合併，也不由本地狀態推定正式版本。前一輪實測 canonical 170,257、製圖返回缺口 0（原 314 筆已修復），本輪不修改相關資料。

Level 14 的 Mpc/h、Level 15 的 Mpc、紫色泡泡的位置／半徑／跨層級比例仍為未驗證，與本輪太陽系軌道分析分開。不可藉新 viewer 的 AU 比例驗證，宣稱宇宙尺度也通過。

## 2. 現有能力與重用判定

以下路徑除另註外均相對 `PCS_OBSERVATORY/`；結論來自讀取程式及產品，不以功能名稱推定能力。

| 功能 | 已查核證據 | 重用方式與缺口 |
|---|---|---|
| Temporal Evolution | `deep-space-temporal-evolution.js` 的 `classify/stateAt/trajectory` | 已有主天體、部分小天體及星際天體 evaluator；靜態與光錐資料會拒絕時間演化。僅能經接納 adapter 唯讀使用；available 不等於符合新分析契約。 |
| State vector | 同上；`scientific-cartography/temporal-product-engine.mjs` | 有 AU 位置、AU/day 速度、frame、provenance、部分有效域。缺速度拒絕 STATE_VECTOR。不可從播放速率產生速度。 |
| 時間與星曆 | `solar-system-core.js`、`deep-space-ephemeris.js` | 已有 UTC→TDB、NAIF LSK 有效期檢查、Hermite／linear cache evaluation。是明示模型計算，不是原始觀測；新 sample-only 管道不能偷偷呼叫插值。 |
| Temporal products | `scientific-cartography/output/temporal-4d-v1/registry.json`、`build-temporal-products.mjs` | 17 個天體、68 個產品，四類 EPOCH_STATE / MULTI_EPOCH_STATE / TRAJECTORY / STATE_VECTOR；讀既有檔，禁止重建覆寫。trajectory 預設 64 個 evaluator 樣本。 |
| XY 正交圖 | `temporal-product-engine.mjs:addDisplayCoordinates` | 科學 XYZ 與 display coordinates 分開；目前時間產品是固定 XY_ORTHOGRAPHIC，不是自由三維 viewer。 |
| XZ／YZ／多方位 | `scientific-cartography/multiview-engine.mjs`、`solar-system-context-engine.mjs`、`sequence-viewer.js` | 已有剛體鏡頭基底、正負軸診斷視角及正交序列，軸向視角對應 XY/XZ/YZ；序列播放改變視角，不代表天體隨科學時間運動。不是任意連續拖曳的多軌道分析工作區。 |
| 互動 3D | `scientific-cartography/nearby-stars-3d-viewer.js` | 近星位置已可旋轉、縮放、選點（Canvas 投影）。因此不能說整個 Cartography 沒有 3D；但它是固定來源的近星分布，不具本規格多軌道／接近事件分析。 |
| Layer Overlay | `scientific-cartography/workspace-ui.mjs`、`index.html` | Halley XY SVG 已有 orbit、relationship、object、label 顯示／透明度控制；其他來源也有局部 overlay。缺通用 L01–L10 管理器、鎖定、排序及分析依賴。 |
| Phase 10 | `scientific-cartography/cross-object-temporal-comparison-engine.mjs`、`temporal-analysis-workspace.mjs` | 可重用不可變產品身分與追溯欄位；原契約只做 RAW_DESCRIPTIVE_ONLY，不是 frame/origin 安全的軌道比較 gate。新分析不能擴張既有 COMPARABLE 語義。 |
| 匯出 | `build-temporal-products.mjs`、`temporal-analysis-workspace.mjs`、gallery | temporal 家族已有 JSON/CSV/SVG；其他 chart 家族有 PNG/PDF。Phase 10 有 comparison JSON。不能宣稱每種產品均有全部格式；新 viewer 須另建匯出 manifest 與 PNG 路徑。 |
| Registry／來源 | gallery、temporal registry、demo catalog、來源 manifest、`cartography-freeze.json` | 114 舊 gallery 產品與 68 temporal 產品是分開的 registry；全凍結範圍為 218 註冊產品，不可混算。精確 canonical ID 與返回契約可沿用。 |

### 2.1 必須先處理的接納風險

1. `temporalRegistryContract` 將時間標成 `UTC_ISO_8601`，而 evaluator 有 TDB 的 state timeStandard；trajectory scientific payload 沒有獨立的 time_standard 欄位。這可能是「輸入 UTC epoch、內部 TDB 評估」，不能直接判作數值錯誤，也不能直接當成已完成時間核對。新 adapter 必須驗證原始時間映射、LSK 版本與有效期；缺證據拒絕分析，原 artifact 不變。
2. 既有 Hermite／linear 評估及 64 點 trajectory 是模型衍生資料。新時間軸預設只走已存樣本；連續推算必須經獨立、明示、驗證過的模型管道，不能因為既有函式存在就默默啟用。
3. `majorState` 有有效域，部分 small-body/interstellar 回傳缺統一的 validatedDomain；需從真實 dataset metadata 核對，不能拿三個成功 epoch 當全期間有效。
4. Phase 10 validator 未要求 origin/frame，且部分 adapter 使用宣告式 hash fallback。新軌道 gate 須要求可驗證的實際 bytes hash 及完整物理語義，不沿用寬鬆 placeholder。
5. 太陽系 context 明確排除 Earth-centered Moon；新多物件分析也必須比對原點，不可只看 AU 或 J2000 字樣。
6. `multiview-engine.mjs` 含 `node:crypto` 及 CF4 專屬方法；可重用其投影數學與離線驗證，但不能直接把整個 Node 模組 import 到瀏覽器。不得為抽取函式而改凍結檔。

## 3. 4D Layer Manager 架構（設計，尚未實作）

建議新路徑：`PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`，獨立本地入口，不從正式頁載入。現有 frozen products 只讀；新的 source snapshot 與輸出放本實驗目錄的獨立版本中，不能寫回 scientific-cartography。

資料流：

```text
唯讀 source artifacts → ArtifactReader／hash verification
                     → ScientificAdmissionGate → Immutable ScientificStore
                                                ├→ AnalysisWorker → ResultStore
                                                └→ DisplayAdapter → Renderer
LayerManager + CameraController + SampleTimeline ────────────────┘
ScientificStore + ResultStore + display manifest → ExportService
```

- ScientificStore：canonical ID、product ID、原始 hash、來源版本／URL／取得時間／授權、frame/origin、位置單位、速度單位、epoch、time scale、時間表示法、有效域、誤差、quality flags、limitations、data level。深層不可變資料或隔離副本；不得只依賴淺層 Object.freeze。
- AdmissionGate：拒絕非有限數、缺 ID／hash、未知原點／frame／時間語義、不相容單位或超出有效域。經批准的轉換另產新 derived artifact，記錄方法版本、輸入輸出 hash、誤差與核對證據。`UTC`、`TT`、`TDB` 和 `BJD` 的語義不可互換；BJD 不是單純更名 JD。
- Scientific Layer Manager：每層 `{id,name,visible,opacity,locked,displayOrder,sourceRef,coordinateFrame,timeDependency,dataQuality,exportEligibility}`；opacity 範圍 0–1 對應 UI 0–100%。來源／品質欄位只讀。鎖定後拒絕改可見性、透明度、順序及選取編輯，解鎖操作仍可用；無論鎖定與否，都沒有科學座標拖曳 API。
- 排序：控制同深度標記、標籤與透明層的合成優先度，不覆寫真實三維深度。不能把「移到最上層」偽裝成物體移近。分析依賴不隨顯示開關刪除，錯誤／provenance 提示不能被隱藏到造成誤導。
- `SCHEMATIC_EDIT_MODE`：V1 不提供。未來若加入，只改獨立 display transform，顯著標示 NOT SCIENTIFIC POSITION，禁用科學距離分析／科學座標匯出。
- Renderer：可使用專案現有 Cesium 技術，但應在獨立頁建立 renderer；不接管正式 Observation Body Viewer。CPU/worker 的 double precision 計算是科學來源，GPU float buffers 僅供繪圖。

| 層 | 內容及接納條件 |
|---|---|
| L01 Celestial Objects | 已接納同 epoch 的位置；無共同樣本時明示該物件 unavailable。 |
| L02 Orbital Trajectories | 原始樣本點；連線只標示 sample connectivity，不能當來源連續軌道。不同 frame 分開視圖或拒絕疊合。 |
| L03 Velocity Vectors | 合格 state vector；箭頭比例標成 AU/day 對應顯示長度，缺值不畫。 |
| L04 Coordinate Grid | 指定 frame/origin/units 的參考格，不是觀測資料。 |
| L05 Orbital Nodes | 指定參考平面的節點與傾角，帶模型／取樣限制。 |
| L06 Intersection Candidates | 僅 PROJECTED_CROSSING；附投影與深度差，不能標成碰撞。 |
| L07 Minimum Distance | 幾何最小距離與各自參數／時刻；樣本或模型語義清楚分列。 |
| L08 Temporal Encounters | 共同時間事件／候選、有效區間、方法、相對速度及不確定性。 |
| L09 Scientific Labels | ID、單位、時間、限制；標籤排版可動，天體座標不動。 |
| L10 Source & Provenance | 來源、原始／衍生 hash、授權、品質、版本、取得時間；每次匯出必帶 metadata，即使畫面圖層隱藏。 |

### 3.1 Camera 與 timeline

Free orbit 支援 360° yaw、穿越極點的穩定 quaternion 旋轉、pan、zoom、reset。XY=+Z、XZ=−Y、YZ=+X 的 preset 與 Top/Front/Side 別名需在 UI 同時列出軸向。Object Follow/Centered 只變 view target，不改 source origin；匯出保留兩者。Multi-object framing 由可見合格科學 bounds 決定。

預設 PHYSICAL_LINEAR、正交投影；透視模式標明 projection，尺度尺限指定參考平面。任何非線性縮放只能標 SCHEMATIC，分析依然只讀科學座標，不能拿螢幕像素距離當科學結果。相機、層順序與視窗尺寸不得改科學 hash。

SampleTimeline 提供 play/pause、slider、前後步進、epoch 選擇、播放速率、範圍與 reset。預設停在已存真實樣本 epoch，顯示 time scale；遇到無樣本時間顯示 unavailable，不做 nearest-time 偷換、不 hold 舊位置冒充現在。播放速率僅控制畫面等待時間。不同 cadence 可各看原樣本，但 encounter 只使用精確共同時間；沒有共同時間就拒絕。範圍是資料及驗證有效域的交集。

## 4. Orbital Intersection / Encounter 計算設計

新分析契約暫名 `pcs-orbital-analysis-v1`，與 `pcs-cross-object-temporal-comparison-contract-v1` 並存、不取代。所有結果包含輸入 ID/hash、method/version、parameters、frame/origin、units、time representation/scale、有效範圍、計算精度／收斂狀態、uncertainty、quality、limitations、source/license 與輸出 hash。

### A. 二維投影交叉

在固定 XY/XZ/YZ 正交投影上，以 robust orientation predicate 判斷有界樣本線段交叉；處理平行、共線、重複點與端點，固定去重規則。輸出兩段 source indices、投影交點、線段參數及各自深度。若線段僅為連樣本的顯示線，標 `PROJECTED_CROSSING / DISPLAY_POLYLINE_CANDIDATE`，不將線性內點新增為科學樣本。Camera 改變可以改投影候選，但不能改 XYZ 或 3D 距離結論。

### B. 三維幾何最小距離

- 預設只對已存有限點集枚舉／精確空間索引求 `min ||rA_i-rB_j||`，允許 i、j 時間不同。名稱 `SAMPLED_GEOMETRIC_MINIMUM`；它是連續最小值的候選上界，不是精確 MOID，也不是已證明的連續軌跡最小值。
- 如來源本身明確定義有界 piecewise-linear 幾何，才可用 segment–segment constrained minimization，處理退化點、平行線及端點，報 `POLYLINE_GEOMETRIC_MINIMUM`。不得默默將時間樣本改定義為連續物理軌道。
- 標準橢圓 MOID 是獨立、後續能力：僅對相同慣性 frame/origin、指定 epoch 的合格 osculating ellipses 使用經同儕方法與獨立基準驗證的全域軌道幾何 solver；需涵蓋週期參數域的 stationary points 與退化情形。單一起點 local optimizer、64 點網格或有限時間軌跡均不合格。未選定並驗證 solver 前，狀態 `MOID_METHOD_NOT_VALIDATED`，不輸出 MOID。

### C. 同時間接近

- sample-only 路徑在精確共同時刻計算 d(t)，用相鄰有效樣本判定 `SAMPLED_TEMPORAL_MINIMUM_CANDIDATE`；端點標 `BOUNDARY_MINIMUM`，缺口兩側不連成事件。只可保證已查樣本的最小值，不能聲稱漏失事件為零或稱為連續 closest-approach time。
- 未來明示 MODEL_DERIVED 管道：先驗證既有 evaluator、時間轉換、導數與有效域，才可對 `g(t)=(rA-rB)·(vA-vB)` 做分段 bracket/refinement；檢查端點、平坦區、相切根、局部極值與多事件。記錄步長、容差、最大迭代、模型／採樣誤差及可能漏檢，失敗不輸出「已驗證全域最小」。本輪不啟用或實作此管道。
- 輸出 object A/B、共同時刻或候選 bracket、separation、可用時的 relative velocity vector/magnitude、frame/origin、time scale、source/hash、limitations。不得由接近推定碰撞；碰撞機率還需尺寸、共變異數與專門模型，V1 不提供。

### 速度、交點與傾角

相對速度只在同 frame/origin/time 的有效 state vectors 相減。數值微分不是預設 fallback；若未來採用，需明確 stencil、實際時間間距、誤差／收斂與獨立速度基準，跨缺口或只有位置時拒絕。

指定參考平面法向量 n，求平面穿越且以 v·n 正負區分升／降交點；樣本幾何只標候選。使用同原點的 h=r×v，傾角為 acos(clamp(h·n/(|h||n|)))；h 或 n 退化則 unavailable。這是相對所選參考平面的瞬時軌道幾何，不可把任意天體的位置串都稱為 Kepler orbit。

### 4.1 匯出設計

Scientific JSON 為 authoritative result；CSV 含相同 ID、epoch、time scale、單位與精度，另附完整 manifest；SVG 含投影、相機／尺度、圖層、metadata；PNG 是畫面產物，配同名 JSON sidecar，不把 raster 當數值來源。Comparison Contract 匯出新軌道 gate 結果及原產品引用，原 Phase 10 契約只讀另附。

科學輸出與 display manifest 分開 hash；固定 key canonicalization、數字序列化與精度規範，不能直接沿用只處理頂層 keys 的序列化方式來保證巢狀 provenance 完整。逐格式驗證能重讀所有巢狀欄位與資料列。隱藏圖層不刪 scientific result；「只匯出可見」須另標 presentation subset。

## 5. 2026 ED138 官方來源與可接入性

本地 `PCS_OBSERVATORY` 的 JSON/CSV/Markdown 搜尋未找到 `2026 ED138` 或候選 packed 字串；這是本快照未命中，不宣稱其他遠端 registry 一定沒有。未分配新 canonical ID。

來源查核原始回覆及 URL、UTC 取得時間、SHA-256 收在 [evidence](evidence/pcs-4d-layered-viewer-audit/audit-manifest.json)。下載檔是盤點證據，**不代表已接納到產品來源**。

| 官方來源 | 實測 | 判定 |
|---|---|---|
| [MPC 名稱查詢](https://minorplanetcenter.net/db_search/show_object?object_id=2026+ED138) | 執行環境 tunnel 403；網頁工具亦無法取得 | MPC 正式身分、designation/別名交叉核對未完成；不是「官方沒有物件」。 |
| [JPL SBDB API](https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=2026%20ED138&full-prec=true&cov=mat) | tunnel 403；網頁工具亦無法取得 | SBDB 精確 SPK 身分、共變異數未完成核對。 |
| [JPL Horizons](https://ssd.jpl.nasa.gov/api/horizons.api?format=text&COMMAND=%272026%20ED138%27&MAKE_EPHEM=%27NO%27) | HTTP 200；解析到該名稱，Rec #50663869、JPL#2，solution date 2026-10-29；API v1.2 | 已有可查 JPL 軌道解；Rec # 不直接當作已驗證 canonical SPK ID。 |
| Horizons VECTORS | HTTP 200；2026-11-18 至 11-20 TDB、1 day、3 筆有限 XYZ/VXYZ；Sun center、J2000 ecliptic、ICRF 指定、AU-D、GEOMETRIC、NONE aberration | 有限查詢區間可取得模型星曆；不是直接觀測、不是完整有效域或精度證明。查詢 URL 與完整 header 保留在 evidence。 |

Horizons 元素摘要：epoch JD 2460858.5 TDB、a≈42.913143 AU、e≈0.14142431、i≈24.456961°，IAU76/J2000 heliocentric ecliptic osculating elements。這只是來源摘要；不推算與 Neptune／Pluto／Eris 交錯。回覆含 `+COV` 也不代表本次取得了 covariance matrix；RMS/OCC 不等於位置誤差或 encounter uncertainty。來源 header 的 MOID 欄位不能用來替代指定天體配對的比較。

**接納狀態：SOURCE_PENDING；JPL_AVAILABLE、MPC_IDENTITY_PENDING、COVARIANCE_PENDING、LICENSE_REVIEW_PENDING、VALIDITY_PENDING。** 來源頁未在本輪取得明確再散布條款，授權不能虛填；保留官方來源與查詢紀錄，正式整合前核實條款。

Neptune、Pluto (`sbdb:20134340`)、Eris (`sbdb:20136199`) 已在既有 temporal 來源範圍，但其現成產品 epoch 為 2026-06 至 08；不能直接拿來和這次 11 月 ED138 probe 算同步接近。後續需驗證共同有效域，取得相同時刻／frame/origin 的獨立版本資料，不改凍結 snapshot。其他 TNO 也逐一通過同 gate；無資料時不建立假軌道。

## 6. 隔離執行與測試計畫

可安全隔離的依據：既有 JSON artifacts 可直接唯讀載入；Phase 10 模組及產品保持原樣；新入口可放 experimental 路徑，不需改正式頁。若後續發現必須改 frozen engine、contract、pinned source 或正式部署設定才可實作，停止該部分並回報，不能 rebaseline 掩蓋差異。

| 優先度／階段 | 允許工作與可觀察通過條件 |
|---|---|
| Critical／本輪 | 完成此盤點、來源查核、設計與 baseline evidence；只改 docs。 |
| Critical／後續 S1 | 來源 adapter、嚴格時間／frame/origin gate、不可變 store；未知資訊明確拒絕，hash 與 frozen source 相符；不做畫面。 |
| High／S2 | 獨立 viewer、L01–L10 狀態管理、camera、sample timeline；控制器不改資料、手機／鍵盤操作可驗。 |
| High／S3 | sampled crossing／幾何 minimum／共同樣本 encounter 三種獨立結果與匯出；模型 continuous pipeline 保持停用直到通過專屬驗證。 |
| High／S4 | 回歸、人工案例與完整證據包；再決定未來整合範圍，不部署、不宣告凍結。 |

### 6.1 TEST-01–10 的具體證據

下列是待實作的驗收設計，**不是目前已通過十項功能驗收**。合成解析測試資料只放 tests/fixtures，明標 TEST_SYNTHETIC，不能註冊為科學來源或匯出成觀測。

| 測試 | 自動／人工通過條件 |
|---|---|
| TEST-01 | 全角度 camera、pan/zoom/follow 前後 source bytes 與 canonical scientific hash 相同；人工檢查軸向與比例尺。 |
| TEST-02 | 全層 toggle/opacity/order/lock 組合不改科學結果；鎖定操作被拒絕，metadata 仍在匯出。 |
| TEST-03 | XY 相交、z 分離的解析 fixture，只產 PROJECTED_CROSSING；3D 距離非零；共線／端點情形另測。 |
| TEST-04 | 不同時間通過同位置的 fixture：幾何距離可為零、共同時刻距離非零；驗證時間索引與標籤；不輸出 MOID。 |
| TEST-05 | UTC/TT/TDB、BJD/epoch、frame、origin、units、有效域逐項不相容拒絕；已驗證轉換須有輸入輸出 hash，否則不可放行。 |
| TEST-06 | 解析 state vector 的箭頭與向量分量一致、相對速度符號正確；零速度／無速度／未驗證微分拒絕；平面節點方向與傾角可核對。 |
| TEST-07 | 缺樣本、缺來源、NaN、過期時間轉換、來源失敗不補值；時間軸顯示 unavailable；未進入模型管道不得插值。 |
| TEST-08 | JSON/CSV round-trip 對科學結果逐列比對，SVG/PNG 參考同結果 hash；嵌套 provenance 與 sidecar 完整。 |
| TEST-09 | 用原 registry 的 Earth+Mars 得 COMPARABLE_WITH_LIMITATIONS / RAW_DESCRIPTIVE_ONLY；契約檔 bytes hash 不變，原 UI/browser regression 不變。 |
| TEST-10 | 原 Kepler-75+Earth 仍 NOT_COMPARABLE，保留 flux/position、時間等拒絕理由；不因新分析門檻改變原 UI。 |

人工案例：桌面任意視角及多物件 framing、390 px 手機旋轉／圖層排序、鍵盤與焦點、播放遇資料缺口、下載後核對原始值、投影交叉與同時接近分開閱讀、ED138 pending 提示及來源失敗恢復。每例記錄 commit、輸入 hash、操作、預期／實際、截圖與 reviewer；未執行保持 PENDING。

### 6.2 本輪實際驗證

- 4 個既有測試檔合計 **28/28 PASS**：cross-object-temporal-comparison、temporal-product-engine、temporal-product-integration、deep-space-temporal-evolution。見 [baseline-tests.log](evidence/pcs-4d-layered-viewer-audit/baseline-tests.log)。
- 另外載入真實 registry 與 Kepler-75 metadata 執行原 compareSelection：Earth+Mars = COMPARABLE_WITH_LIMITATIONS；Kepler-75+Earth = NOT_COMPARABLE。見 [phase10-verdicts.json](evidence/pcs-4d-layered-viewer-audit/phase10-verdicts.json)。這是契約回歸，不代替重新執行瀏覽器驗收。
- `python scripts/verify-cartography-freeze.py` PASS：基準 `c6d87faa`、tree `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b`、12 個外部 pins 不變。
- 前輪已知發布完整性 2 項 `app.js` hash 差異仍未處理；本輪沒有更動 app.js 或重新簽認它。這與 viewer 設計缺口分開追蹤，不能由本輪 28 項通過推定可以發布。

重跑（儲存庫根目錄）：

```sh
node --test PCS_OBSERVATORY/scientific-cartography/cross-object-temporal-comparison.test.mjs PCS_OBSERVATORY/scientific-cartography/temporal-product-engine.test.mjs PCS_OBSERVATORY/scientific-cartography/temporal-product-integration.test.mjs PCS_OBSERVATORY/deep-space-temporal-evolution.test.js
python scripts/verify-cartography-freeze.py
git diff --check
```

第一輪五項交付均在本文：現況與重用 (§2)、Layer Manager (§3)、分析設計 (§4)、ED138 (§5)、隔離與驗收 (§6)。下一個依賴是來源／時間語義接納 gate；目前不進入實作，不推送或部署。
