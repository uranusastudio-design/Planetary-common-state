# 逐來源科學驗收 · 第 1 組 · `global-temperature` × `co2`

> 2026-11-04 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準採用 GPT 2026-11-04 指定的四軸(DATA / GEOMETRY / MAPPING / ANALYSIS_READY),
> 對應他列的 P0-A:**全球氣溫距平 × CO₂**。
>
> 證據取自正式 Worker `/api/layers`,快照 `retrieved_at = 2026-11-04T07:29:56Z`,
> 以及正式站 `index.html` 的實際 DOM。

## 結論先講

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P0-A) |
|---|---|---|---|---|
| `global-temperature` | **PASS** | **BLOCKED** | **PASS(但畫面上沒拒絕)** | **CONDITIONAL** |
| `co2` | **PASS** | **PASS** | **PASS** | **CONDITIONAL** |

P0-A **可以做**,但只能以這個名字做:

> 全球月均氣溫距平(GISTEMP v4,基準 1951–1980) × **Mauna Loa 單站**
> 乾空氣 CO₂ 莫耳分率

**不能**叫「全球溫度 × 全球 CO₂」。那是這一組唯一的科學風險,下面說明。

---

## `global-temperature`

### DATA_READY — PASS

```
provider     NASA GISS
dataset      GISTEMP v4 global monthly surface temperature anomaly
endpoint     https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv
value        1.38 °C anomaly
baseline     1951–1980
observation  2026-09(月資料)
uncertainty  GISTEMP v4 observational uncertainty ensemble
data_state   OBSERVED
quality_flag provider_published_global_anomaly
```

`DELAYED` 在這裡是 provider 的發布節奏,不是擷取失敗 —— GISTEMP 一個月發一次,
最新一期就是 2026-09。**這個字仍然同時蓋住兩件事**(見下)。

### GEOMETRY_READY — BLOCKED

這個量是**全球平均**,沒有自己的幾何。但 API 回報:

```
spatial_data_available   true
spatial_resolution       "global mean"
visualization.layer      MODIS_Terra_Land_Surface_Temp_Day_TES
```

勾選「Global Temperature」時畫出來的是 **MODIS 地表溫度**,
一個**不同的物理量**。系統自己寫了兩次:

> `map_semantics`:The companion Cesium raster is MODIS land-surface
> temperature and **must not be interpreted as this global anomaly**.
>
> `semantic_note`:The raster is land-surface temperature, not current
> 2 m weather temperature and not the GISTEMP global anomaly.

**資料層是誠實的。** 但 `spatial_data_available: true` 這個布林值對這個來源
是誤導的 —— 它成立的理由是「有一張圖」,不是「這個量有幾何」。

### MAPPING_READY — PASS,但畫面上沒有拒絕

依 GPT 的定義,MAPPING_READY 是「能宣告如何進入某個 SPACE,**或清楚拒絕並
指出原因**」。拒絕的理由寫得很清楚,所以資料層 PASS。

**但那句拒絕在畫面上預設是看不到的。** 乾淨載入後實測:

```
未展開時看得到的全部文字:
  Global Temperature   DELAYED · NASA GISS · 1.38 °C anomaly   Provider metadata

<details> 預設展開: false
未展開時含警告: false
```

`co2` 與 `ndvi` 一樣,三個都是 `details.open = false`。

(第一次量到「預設展開 true」是錯的 —— 我上一個呼叫自己把它打開了。
重新載入、不碰它,才量到 false。)

### ANALYSIS_READY(P0-A)— CONDITIONAL

時間軸對得上:**雙方都是月資料,最新都是 2026-09。**
`time_series_available: true`。

條件見下方共同段落。

---

## `co2`

### DATA_READY — PASS

```
provider     NOAA GML
dataset      Mauna Loa monthly mean CO2
endpoint     https://gml.noaa.gov/webdata/ccgg/trends/co2/co2_mm_mlo.csv
value        426.07 ppm
observation  2026-09(月資料)
uncertainty  NOAA reported monthly mean uncertainty: 0.23 ppm
std_dev      0.51 ppm
quality_flag provider_published_monthly_mean_dry_air_mole_fraction
trend        not_calculated_by_pcs
```

`trend: not_calculated_by_pcs` 值得記一筆:**PCS 沒有自己算趨勢線**,
也沒有假裝有。這正是 GPT 說的「不得自行內插、補值、推定」。

### GEOMETRY_READY — PASS

```
kind       station
latitude   19.5362
longitude  -155.5763
altitude   3397 m
station    Mauna Loa Observatory (MLO)
value_type station observation
```

一個真實的測站點位,就是這個量誠實的幾何。而且它自己帶著警告:

> `spatial_warning`:This station value is **not a global CO₂ surface**.

**跟 `global-temperature` 對照起來,問題就清楚了:**
兩個來源的 `spatial_data_available` 都是 `true`,但意思完全不同 ——
`co2` 的 true 是「有真實點位」,`global-temperature` 的 true 是
「有一張不相干的圖」。

**同一個欄位,兩個意思。這跟 `DELAYED` 是同一種病。**

---

## P0-A 的條件:兩邊的「全球」不對稱

GPT 列的必要條件是「同一時間頻率、基準期與 CO₂ 定義」。逐項:

| 條件 | 狀況 |
|---|---|
| 同一時間頻率 | **滿足** —— 雙方月資料,最新都是 2026-09 |
| 基準期 | 溫度是相對 1951–1980 的距平;CO₂ 是絕對 ppm,沒有基準期。**種類不同,不是缺陷,但必須宣告** |
| CO₂ 定義 | **這裡是風險** |

**溫度是全球陸海平均,CO₂ 是單一測站。**

Mauna Loa 是公認的全球背景 CO₂ 參考站,所以這個比較在科學上站得住 ——
**但它是一個不對稱,必須寫出來,不能預設。** 把它稱作「全球 CO₂」,
就是用一個站冒充一個全球場,跟拿 MODIS 地表溫度冒充 GISTEMP 距平是同一個錯。

所以 P0-A 的判定是 **CONDITIONAL PASS**:可以做,但圖和文字都必須把
「Mauna Loa 單站」這五個字帶著。

---

## 這一組查出來的三個缺口

### 一、警告預設看不見(影響 LEVEL 3)

三句關鍵警告(`map_semantics`、`semantic_note`、`spatial_warning`)
全部存在、全部正確、**全部在預設關閉的 `<details>` 裡**。

對 LEVEL 1 OBSERVATION 來說這也許夠。**對 LEVEL 3 CROSS ANALYSIS 不夠** ——
防止誤用的那句話,被收在要點一下才看得到的地方。

### 二、`spatial_data_available` 是一個欄位兩個意思

`co2: true` = 有真實點位 · `global-temperature: true` = 有一張不同量的圖。
Registry 需要把它拆成兩個欄位:**這個量自己的幾何** 與 **伴隨的圖層產品**。

### 三、`DELAYED` 仍然同時蓋住兩件事

這兩個來源的 `DELAYED` 都是「provider 還沒發新的」,不是「我們沒抓到」。
判準應改成與 provider 的發布週期比對,而不是與今天比對。

---

## 未做、留給裁示

* **沒有改任何東西。** 上面三個缺口都只是記錄。
* 沒有為了讓 ANALYSIS_READY 變綠而內插、重採樣、補值或換觀測變數。
* Canonical Dataset ID **沒有配發**。依 GPT 的指示,先做
  `Runtime Source ID → 候選 Dataset ID` 的對照,而且注意
  一個 provider 可能提供多個 dataset、一個 layer 可能用多個 dataset ——
  不能把 16 個來源 ID 當成 16 個 Dataset ID。

下一組依 GPT 的順序是 **P0-B:MODIS 地表溫度 × NDVI**。
那一組是真正的空間疊圖,條件(同一地理範圍、季節、解析度、品質遮罩)
比這一組嚴格。
