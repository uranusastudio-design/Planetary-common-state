# 逐來源科學驗收 · 第 4 組 · 降雨 × 溫度 × 風場(P1-D)

> 2026-11-05 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準:GPT 2026-11-04 的四軸,與 P1-D 的必要條件
> 「時間窗、空間網格、降雨累積定義」。
>
> 證據:正式 Worker `/api/layers`(`retrieved_at 2026-11-04T16:48:29Z`)、
> 正式站 DOM、與 `app.js`。

## 先選對「溫度」

P1-D 問的是天氣系統裡熱與流動的關係,所以這裡的溫度是 **2 公尺氣溫**,
不是 GISTEMP 全球距平、也不是 MODIS 地表溫度。`global-temperature` 自己的
`semantic_note` 就寫著它配的那張圖「**不是**目前的 2 m 氣溫」。

所以這一組用的是 OpenWeather 的 `temperature`。**但下面會看到,
PCS 從來沒有宣告過它到底是幾公尺高的什麼溫度。**

## 結論

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P1-D) |
|---|---|---|---|---|
| `precipitation` | **PASS** | **PASS** | **PASS** | **BLOCKED** |
| `temperature` | **BLOCKED** | **PASS** | **PASS** | **BLOCKED** |
| `wind` | **BLOCKED** | **PASS** | **PASS** | **BLOCKED** |

三個在畫面上都是 `AVAILABLE`。**「可以顯示」跟「可以分析」之間的落差,
這一組是目前最大的。**

---

## `precipitation` — 來源乾淨,但手上沒有數值

```
provider      NASA GES DISC
dataset       GPM IMERG Early Half-Hourly V07
granule_id    …3IMERG.20261104-S113000-E115959.0690.V07C.HDF5
observation   2026-11-04T11:30:00Z
temporal      30 minutes
spatial       0.1 degree
raster        IMERG_Precipitation_Rate_30min · mm/hr · 最大層級 6
value / unit  null / null
quality_flag  granule_metadata_observed_measurement_not_downloaded
```

granule id 自己帶著時間窗(`S113000-E115959` = 11:30:00–11:59:59),
**這是這一組唯一一個有明確時間窗的來源。**

但跟 NDVI 一樣:**granule 的中介資料拿到了,量測值沒有下載。**

---

## `temperature` 與 `wind` — 不是資料,是圖

```
provider      OpenWeather
dataset       Weather Maps 1.0 Temperature / Wind
endpoint      /tiles/openweather/{temperature|wind}/{z}/{x}/{y}.png
upstream      temp_new / wind_new
source_type   raster_tile
value / unit  null / null
temporal      "provider current map"
time_series   false
spatial       "256 px Web Mercator tiles"
quality_flag  provider_png_tile_validated
uncertainty   "Tile service does not publish per-pixel uncertainty"
```

`provider_png_tile_validated` 把事情講得很老實:**驗過的是「有一張 PNG
回來」,不是任何數值。** `uncertainty` 那一句也一樣誠實。

但有三件事讓它們連 DATA_READY 都過不了:

### 一、沒有時間窗,而且連時間序列都沒有

```
temporal_resolution   "provider current map"
time_series_available  false
```

「provider 目前的地圖」不是一個時間窗。而天氣系統的分析**本質上是
時間解析的** —— 沒有時間窗、也不能回溯,P1-D 想問的「熱與流動的
時空關係」就無從問起。

### 二、`observation_time` 不是觀測時間

```
wind   observation_time  2026-11-04T16:48:32.000Z
       retrieved_at      2026-11-04T16:48:29.192Z
```

**觀測時間比擷取時間晚 2.8 秒。** 觀測不可能發生在擷取之後 ——
所以這個欄位裝的是「圖磚被驗證的時刻」,不是資料有效的時刻。

`temperature` 的兩個時間相差 10 分鐘,看起來正常,但既然 `wind` 證明
了這個欄位的語意是錯的,`temperature` 的那個數字也不能當成觀測時間用。

### 三、`spatial_resolution` 寫的是圖磚尺寸,不是解析度

```
spatial_resolution   "256 px Web Mercator tiles"
```

256 px 是一張圖磚的像素數。**實際的地面解析度隨 zoom 與緯度變動**
(赤道 zoom 1 約 78 km/px,zoom 6 約 2.4 km/px),而這件事沒有被記錄。

---

## GPT 的三個必要條件,逐項

| 條件 | 結果 |
|---|---|
| 時間窗 | **不滿足** —— 只有 `precipitation` 有(30 分鐘 granule);OpenWeather 兩層沒有時間窗,也沒有時間序列 |
| 空間網格 | **不滿足** —— 0.1° vs 兩個未宣告實際解析度的 Web Mercator 圖磚,沒有共同網格 |
| 降雨累積定義 | **不滿足,而且是性質上的** —— 見下 |

### 「降雨累積」在 PCS 裡不存在

圖層是 `IMERG_Precipitation_Rate_30min`,單位 **mm/hr** ——
那是**率**,不是累積量。系統裡沒有任何地方定義過累積視窗。

要得到累積量,必須把率對時間積分,那需要真正的像元值 ——
而 `quality_flag` 已經說了那些值沒有下載。

所以這一條不是「忘了寫」,是**那個量目前根本不存在於 PCS**。
依 GPT 的規則,不得為了通過驗收自行積分或推定,所以這裡就記成缺口。

---

## 兩個這一組查到的缺陷

### 一、畫面上寫著「Provider unavailable」,但 provider 好好的

正式站上 `temperature` 與 `wind` 的狀態列:

```
Temperature   Provider unavailable · AVAILABLE · observed … ; retrieved …
Wind          Provider unavailable · AVAILABLE · observed … ; retrieved …
```

查了來源 —— `app.js:4067`:

```js
source.textContent = `${config?.provider || "Provider unavailable"} · ${status}…`;
```

**那是 `config.provider` 不存在時的替代字串。** `WEATHER_LAYER_CONFIG`
的條目沒有 `provider` 欄位,而後端明明回報 `provider: "OpenWeather"`。

所以畫面在一個**正常運作**的圖層上,印出一句讀起來像上游掛掉的話。
這是這幾輪裡第一個「畫面說的比實際更糟」的例子 ——
前面幾個都是反過來(畫面說得比實際更有把握)。

### 二、唯一叫「Temperature」的那一層,語意宣告最少

`global-temperature` 有 `value_semantics`、`map_semantics`、`baseline_period`。
`co2` 有 `spatial_warning`、`value_type`、`trend: not_calculated_by_pcs`。

`temperature` 有:`upstream_product: "temp_new"`。

**沒有說是幾公尺高、沒有說是氣溫還是別的、沒有說是瞬時還是平均。**
全站文字搜尋「2 m」/「2m」:**0 處命中。**

名字最短、最像常識的那一個,是宣告最少的那一個。

---

## 給 Registry 的追加需求(本輪不實作)

1. **`observation_time` 必須能被檢查。** 觀測時間晚於擷取時間,現在沒有
   任何東西會出聲(這跟第 1 組 `satellite-observations` 的「未來觀測時間」
   是同一個缺口,現在有第二個案例了)。
2. **`spatial_resolution` 要區分「圖磚尺寸」與「地面解析度」。**
   `256 px Web Mercator tiles` 不是解析度。
3. **向量量的參考系(P0-C 提過)在這裡再次出現** —— `wind` 是向量場,
   同樣沒有宣告參考系,而且連分量都沒有,只有一張合成的 PNG。
4. **靜態 config 的 13 個控制項缺 `provider` 欄位**,導致上面那句
   「Provider unavailable」。後端已經有這個資訊。

---

## 四組做完的總結

| 組 | 能到哪一層 | 擋住的原因 |
|---|---|---|
| P0-A 溫度 × CO₂ | LEVEL 3(有條件) | 全球 vs 單站的不對稱要宣告 |
| P0-B LST × NDVI | LEVEL 2 | 沒有數值,只有 PNG |
| P0-C SST × 洋流 | **LEVEL 3 只差打開** | `analysis_status: NOT_ENABLED` |
| P1-D 降雨 × 溫度 × 風 | LEVEL 1–2 | 沒有數值、沒有時間窗、沒有共同網格 |

**一個清楚的分界出現了:**

* 走 **R2 成品**那條路的(`/api/ocean`)—— 有數值、有統計量、有格點數,
  可以分析。
* 走 **圖磚代理**那條路的(GIBS、OpenWeather)—— 只有圖,看得到算不了。

這不是品質差別,是**架構差別**。要讓更多組進 LEVEL 3,需要的是把更多
來源接上「排程下載成品」那條路,而不是改進圖磚。

---

## 下一組

**P1-E:空氣品質 × 氣象條件。** `air-quality-composition` 在第 1 輪盤點時
是 `METADATA_ONLY`,`failure_reason` 寫著「adapter 提供可追溯的 CAMS 模式
取樣以供 readiness 之用;沒有觀測網格可畫」—— 所以那一組大概會是
「模式 vs 觀測」能不能放在一起的問題。
