# 逐來源科學驗收 · 第 6 組 · 海平面 × 海溫(P1-F)

> 2026-11-05 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準:GPT 2026-11-04 的四軸,與 P1-F 的必要條件
> 「海平面基準、海域、時間尺度與資料定義」。

## 結論

**`DATA_REQUIRED`。** 不是因為沒有海平面資料 —— 有兩份,而且都是好的。
是因為**現有的海溫與現有的海平面,屬於不同種類的產品,配不起來。**

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P1-F) |
|---|---|---|---|---|
| `sea-level`(NOAA 全球平均) | **PASS** | **BLOCKED**(設計如此) | **PASS** | **BLOCKED** |
| `marine-sea-level`(Copernicus SLA) | **PASS** | **PASS** | **PASS** | **BLOCKED** |
| `marine-sst` | **PASS** | **PASS** | **PASS** | **BLOCKED** |

---

## 第一件事:有兩個「海平面」,要先選

### `sea-level` —— NOAA 衛星測高,全球平均

```
value          80.98 mm(相對 1990 基準)
coverage       66°S–66°N
missions       TOPEX/Poseidon · Jason-1 · Jason-2 · Jason-3 · Sentinel-6MF
annual_signal  retained(年週期訊號保留,未移除)
gia_correction false(未做冰後回彈修正)
temporal       約 10 天;provider 發布可能延遲
uncertainty    NOAA 標示為 experimental、non-operational
```

**基準寫得很完整** —— 相對 1990、年訊號保留、未做 GIA 修正。
GPT 要的「海平面基準」這一條,這個來源是四個候選裡寫得最清楚的。

但它是**全球平均**,`failure_reason` 說得明白:

> A global mean has no truthful point or raster geometry.

所以它的 `GEOMETRY_READY` 是 BLOCKED,而且**那是設計,不是缺陷** ——
跟 `global-temperature` 同一個形狀。

### 一個要分清楚的狀態

```
retrieval_status   LIVE          ← 今天抓成功了
observation_time   2025-02-16    ← 但資料是 20 個月前的
```

**PCS 抓得很正常,是 provider 自己的檔案沒有前進。**
`LIVE` 描述的是擷取動作,不是資料的新鮮度 —— 這跟 `DELAYED` 同時蓋住
兩件事是同一種病,只是方向相反:這次是**狀態看起來比資料好**。

### `marine-sea-level` —— Copernicus 海面高度距平場

```
variables        sla
real_value_count 43,866
statistics       −0.904 … 1.03
data_class       REANALYSIS
product          SEALEVEL_GLO_PHY_L4_MY_008_047
dataset          cmems_obs-sl_glo_phy-ssh_my_allsat-l4-duacs-0.125deg_P1D
valid_time       2026-05-15
renderer_status  LIVE_WMTS
```

這是一個**真正的場**,四萬多個值,有 WMTS 可畫。

---

## 我昨天說錯的一件事,更正

昨天我把 `marine-sea-level` 停在 5 月列為「清單裡最該先處理的一筆」,
理由是「資料管線是通的,只是沒有新資料進來」。

**那個判斷不完整。**

產品 id 裡的 `_MY_` 是 multi-year —— 這是一個**延遲時間再分析**
(DUACS delayed-time)產品。這類產品的發布本來就落後數個月,
**六個月的落差大部分是產品的性質,不是管線壞掉。**

所以真正的問題比我說的窄,但沒有消失:

> **畫面上沒有任何地方說它是延遲再分析。**
> 使用者看到一個可勾選、未停用的圖層,拿到 2026-05-15 的資料,
> 而沒有東西告訴他這是正常的。

要處理的是**那句說明**,不是排程。

---

## 為什麼配不起來:三個不一致

把 `marine-sst` 與 `marine-sea-level` 並排:

| | `marine-sst` | `marine-sea-level` |
|---|---|---|
| `data_class` | **FORECAST** | **REANALYSIS** |
| `valid_time` | 2026-11-13 | **2026-05-15** |
| 緯度覆蓋 | −80 … 90 | −89.9375 … 89.9375 |
| 經度覆蓋 | −180 … 179.9167 | −179.9375 … 179.9375 |
| 格點數 | **42,414** | **43,866** |
| product | `GLOBAL_ANALYSISFORECAST_PHY_001_024` | `SEALEVEL_GLO_PHY_L4_MY_008_047` |
| 深度 | 0.494 m | null(表面量,正確) |

### 一、時間差六個月,而且不可能對齊

一個是**未來八天的預報**,一個是**六個月前的再分析**。
這不是「等一等就對上了」—— 兩者永遠不會在同一個時刻相遇,
因為它們屬於不同的產品線。

### 二、格網不同

兩邊的 `spatial_resolution` 都寫「approximately 1 degree compact derivative」,
但**格點數不同(42,414 vs 43,866),覆蓋範圍也不同**。

要放在同一個計算裡就必須重新網格化 —— 而 GPT 明確禁止:

> 不得為了通過驗收自行內插、重採樣、補值。

所以這條路在規則上就是關的,除非先有獨立、可審查的重網格方法規格。

### 三、資料類別不同

`FORECAST` × `REANALYSIS` 的相關性,算得出數字,但那個數字的意思
很難說清楚 —— 它混合了模式預報誤差與再分析的同化誤差。
**這正是 GPT 把 `data_class` 要求成一等欄位的理由。**

---

## 所以 P1-F 缺的是什麼

**不是海平面,是一份時間與格網對得上的海溫。**

Copernicus 本身有再分析系列的海溫產品;PCS 目前只接了
`GLOBAL_ANALYSISFORECAST`(預報)那一支。要做 P1-F,需要新增一個
**再分析海溫 dataset**,與 `SEALEVEL_GLO_PHY_L4_MY_008_047` 同期。

依 GPT 的規則,這要標成 **`DATA_REQUIRED`**,而不是拿現有的預報海溫
冒充。

### 另一條更便宜的路

`sea-level`(NOAA 全球平均,時間序列)× `co2` 或 `global-temperature`
——**三個都是全球平均的時間序列**,基準都寫清楚了,不需要任何重網格。

這不是 GPT 列的六組之一,但它是**現有資料真的支援的全球尺度交叉分析**。
如果 P0-A 要擴成三個量,這是現成的。

(唯一的問題是 NOAA 那份停在 2025-02,要先確認 provider 那邊的情況。)

---

## 六組做完的總表

| 組 | 能到哪一層 | 擋住的原因 |
|---|---|---|
| P0-A 溫度 × CO₂ | **LEVEL 3(有條件)** | 全球 vs 單站的不對稱要宣告 |
| P0-B LST × NDVI | LEVEL 2 | 沒有數值,只有 PNG |
| P0-C SST × 洋流 | **LEVEL 3 只差打開** | `analysis_status: NOT_ENABLED` |
| P1-D 降雨 × 溫度 × 風 | LEVEL 1–2 | 沒數值、沒時間窗、沒共同網格 |
| P1-E 空氣品質 × 氣象 | LEVEL 1 | 8 個點對不上 4 張圖 |
| P1-F 海平面 × 海溫 | **DATA_REQUIRED** | 預報 vs 再分析,差六個月與一套格網 |

**六組裡只有一組(P0-C)是資料齊了只差打開。**
一組(P0-A)可以做但要帶著宣告。其餘四組缺的都是同一類東西:
**真正的數值、共同的時間窗、共同的格網。**

---

## 累積下來,Registry 要的欄位(本輪不實作)

這六輪一共長出八個欄位需求,都來自實際撞到的牆:

| 欄位 | 第幾組撞到 |
|---|---|
| `source_class`(live provider / vendored asset) | Deep Space |
| `data_class`(OBSERVED / FORECAST / REANALYSIS / MODELLED) | P0-C · **P1-F** |
| 變數自己的幾何 vs 伴隨的圖層產品(拆 `spatial_data_available`) | P0-A · P0-B |
| `maximum_level` 與疊圖時的檢查 | P0-B |
| 三種時間(瞬時 / 合成區間 / 擷取) | P0-B · P1-D |
| `vector_reference_frame` | P0-C · P1-D |
| `measurement_height` | P1-D · P1-E |
| 觀測值 vs 盤點計數(拆 `value`) | 清單 |

**沒有一個是憑空想的,每一個都有至少一組撞到的紀錄。**
