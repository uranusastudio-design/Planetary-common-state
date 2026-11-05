# Layer Registry · C1 · 八個欄位規格

> 2026-11-05 · **規格,未實作。** 沒有改任何程式、沒有部署、
> 沒有動 Deep Space 凍結資產。
>
> 依 GPT 2026-11-05 的裁示:C1 先完成欄位 schema、語意約束、相容性策略
> 與測試規格;C2(P0-C)、C3(三時間序列)之後再做。
>
> 每一個欄位都來自六輪逐來源驗收實際撞到的牆,附出處。

---

## 零、先講一個本輪才量到的事實:兩個端點幾乎沒有共同語言

```
/api/layers 的 layer 物件    39 個欄位
/api/ocean  的 dataset 物件  27 個欄位
兩邊同名的                    6 個
```

同名的只有:`id` · `dataset` · `provider` · `retrieved_at` ·
`spatial_resolution` · `temporal_resolution`。

**其餘都是各自發明的。** 而且同一個概念有兩個名字:

| 概念 | `/api/layers` | `/api/ocean` |
|---|---|---|
| 資料是觀測還是模式 | `data_state`<br>`OBSERVED` / `MODELLED_FORECAST` / `UNAVAILABLE` | `data_class`<br>`FORECAST` / `REANALYSIS` |
| 資料有效的時刻 | `observation_time` · `latest_observation_time` | `valid_time` |
| 狀態 | `runtime_status` · `retrieval_status` | `status` · `artifact_status` · `renderer_status` · `analysis_status` |
| 品質 | `quality_flag` | `quality` |
| 數值 | `value` · `unit` | `statistics` · `component_counts` · `real_value_count` · `variables` |
| 出處 | `license` · `endpoint`(散落) | `provenance`(結構化物件) |

### 相容性策略:以 `/api/ocean` 的形狀為準

這不是偏好,是觀察:**`/api/ocean` 已經具備 GPT 要求的那些拆分** ——
狀態分四個、`data_class` 獨立、`provenance` 結構化、
`real_value_count` 與 `statistics` 分開。

所以 Registry 的欄位定義**向 `/api/ocean` 對齊**,再把 `/api/layers`
映射過去;而不是反過來,也不是另發明第三套。

---

## 一、`source_class` —— 來源屬於哪條路

```
列舉  live_provider | vendored_asset | programmatic_marker | not_a_layer
```

| 值 | 意思 | 例 |
|---|---|---|
| `live_provider` | 每次向上游取得 | `co2` · `marine-sst` |
| `vendored_asset` | 版控內的靜態資產,隨程式部署 | Deep Space 9 層 |
| `programmatic_marker` | 程式直接畫,沒有控制項 | `visitor-heat` |
| `not_a_layer` | 判定不以圖層實作 | `nasa-smap` |

**出處:**Deep Space 盤點。那 9 層吃 193 個靜態 JSON,
`/api/layers` 的 `ok 11 / error 4 / partial 1` 永遠不會涵蓋它們 ——
而那不是缺口,是另一種串接。**狀態詞彙不能共用。**

**約束:**`vendored_asset` 不得出現 `retrieval_status`;
`live_provider` 不得缺 `provenance.endpoint`。

---

## 二、`data_class` —— 這是觀測還是算出來的

```
列舉  OBSERVED | REANALYSIS | ANALYSIS | FORECAST | MODELLED | DERIVED | UNAVAILABLE
```

**取代**現行的 `data_state` 與 `data_class` 兩個名字。
現行兩套詞彙不相交:`OBSERVED`/`MODELLED_FORECAST`/`UNAVAILABLE`
對上 `FORECAST`/`REANALYSIS` —— 沒有任何一個值在兩邊都存在。

**出處:**P1-F。`marine-sst` 是 `FORECAST`、`marine-sea-level` 是
`REANALYSIS`,兩者的相關性算得出數字,但那個數字混合了預報誤差與
同化誤差。**兩者都顯示為「可用」是不夠的。**

**約束(GPT 2026-11-05 的跨欄位規則):**
每一個交叉分析**必須宣告它用的是原始值、統計值、再分析值還是預報值**。
這條由 `data_class` 加時間欄位共同約束,**不需要第九個欄位**。

兩個 `data_class` 不同的來源要進同一個分析,必須在分析契約裡具名,
不得靜默配對。

---

## 三、拆 `spatial_data_available` —— 變數的幾何 vs 伴隨的圖層產品

現行是一個布林,**同時被三種意思用**:

| 來源 | `true` 的理由 |
|---|---|
| `co2` | 有真實測站點位 |
| `air-quality-composition` | 有 8 個模式格點取樣 |
| `global-temperature` | **有一張不同物理量的圖**(MODIS 地表溫度) |

拆成:

```
variable_geometry      none | point | station | sample_points | grid | swath
companion_product      null | { kind, product, units, semantic_note }
```

**出處:**P0-A 與 P0-B。`global-temperature` 的值是全球距平,
配的圖是地表溫度,程式自己寫了兩句 `map_semantics` / `semantic_note`
說不能混為一談 —— 但那兩句在**預設關閉的 `<details>` 裡**。

**約束:**`companion_product` 存在且其物理量與主變數不同時,
`semantic_note` **必填**,而且**不得只存在於摺疊區**(見測試規格)。

---

## 四、`maximum_level` —— 視覺解析度上限,不是科學解析度

```
visual_maximum_level   整數(圖磚層級)
```

**必須明確標示為視覺限制**,不得被當成資料的空間解析度。

**出處:**P0-B。MODIS LST 最大層級 **7**、NDVI **9**。疊在一起放大到
第 8–9 層時,LST 被拉伸兩級,而畫面上沒有任何東西說
「這裡開始是放大的,不是觀測到的」。

**約束:**兩層疊圖且 `visual_maximum_level` 不同時,放大超過較小者
必須出聲。

### 同時要整理 `spatial_resolution`

現行是自由文字,13 個不同的值,而且**混了四種意思**:

```
地面解析度   "250 m" · "0.1 degree" · "375 m detection"
聚合層級     "global mean" · "global mean, 66°S–66°N"
圖磚尺寸     "256 px Web Mercator tiles"      ← 這不是解析度
記錄性質     "storm advisory" · "reported aircraft positions"
             "historical track archive" · "orbital element per active object"
```

拆成 `ground_resolution`(含單位的結構)、`aggregation`、
`record_granularity` 三者,自由文字保留在 `spatial_resolution_text`
供顯示。

---

## 五、時間 —— 一個 timestamp 不夠

GPT 要求分開五種,本規格採用:

```
observation_time        觀測/有效時刻(瞬時)
observation_end_time    合成或累積期間的結束(無則 null)
forecast_valid_time     預報有效時刻(data_class=FORECAST 時必填)
source_published_time   上游發布該筆資料的時刻(可得時)
retrieved_at            PCS 取得的時刻
```

**出處三則,都是實測:**

1. **P1-D** —— `wind` 的 `observation_time` 比 `retrieved_at`
   **晚 2.8 秒**。觀測不可能發生在擷取之後,所以那個欄位裝的是
   **圖磚被驗證的時刻**。
2. **P0-B** —— NDVI 是 16 天合成,LST 是瞬時。系統有算
   `observationEndTime`,但**沒有拿它擋不對齊的疊圖**。
3. **P1-F / 三時間序列** —— NOAA `sea-level` 的 `retrieval_status`
   是 `LIVE`(今天確實抓成功),但 `observation_time` 是 2025-02-16。
   **狀態描述擷取動作,不是資料新鮮度。**

**約束(硬):**

```
observation_time ≤ retrieved_at          違反即為錯誤,必須出聲
data_class=FORECAST 時允許 forecast_valid_time > retrieved_at
observation_end_time 存在時必須 ≥ observation_time
```

第一條如果早就存在,`wind` 那 2.8 秒與 `satellite-observations`
那「未來 1.7 天」都會被攔下來。

---

## 六、`vector_reference_frame` —— 向量不能沒有參考系

```
vector_reference_frame  null(純量)
                      | { components: [...], convention, positive_direction, crs }
```

**出處:**P0-C 與 P1-D。`marine-currents` 的 `uo`/`vo` 依 CF 慣例是
東向、北向分量,**但 PCS 的紀錄裡沒有任何一句話說明這件事** ——
靠慣例,不是靠宣告。`wind` 更徹底:向量場,但只有一張合成 PNG,
連分量都沒有。

**約束:**`variables` 含向量分量時此欄必填。
**這是 GPT 指定 P0-C 開啟前要補的那一項。**

---

## 七、`measurement_height` —— 連續兩組卡在同一個地方

```
measurement_height  null | { value, unit, datum }
                    datum: surface | sea_level | model_level | ellipsoid
```

**出處:**P1-D 與 P1-E。

* `temperature` 只有 `upstream_product: "temp_new"` —— 沒說幾公尺高、
  沒說是氣溫還是別的。全站搜尋「2 m」**0 處命中**。
* `air-quality-composition` 的濃度隨高度變化很大,同樣沒有宣告。

**兩組連續卡在同一處,所以不是個案,是缺一個欄位。**

---

## 八、拆 `value` —— 觀測值 vs 盤點計數

現行一個欄位裝兩種東西:

| 來源 | `value` | 實際是 |
|---|---|---|
| `co2` | 426.07 | 物理量(ppm) |
| `global-temperature` | 1.38 | 物理量(°C 距平) |
| `tropical-cyclones` | 0 | 事件計數 |
| `wildfire` | 5000 | **被截斷後的筆數** |
| `aviation` | 2510 | 物件計數 |
| `air-quality-composition` | 8 | **取樣點數量**,不是濃度 |

依 GPT 的指示拆成:

```
measurement_value   { value, unit, uncertainty } | null | 多值時為 null
record_count        { returned, source_total, capped } | null
structured_values   多值資料的位置(如 details.hemispheres)
```

**出處兩則:**

* `wildfire` —— `source_row_count: 47754`、`returned_count: 5000`,
  **89.5% 被截掉**。`5000` 讀起來像「有 5000 處火點」。
* `sea-ice` —— `value: null` 而 `unit: "million km²"`。
  我一開始報成缺陷,查了之後收回:南北半球各自的數字在
  `details.hemispheres` 裡。GPT 裁定應標為
  **結構化多值資料,不是資料缺失** —— 這就是 `structured_values`。

**約束:**`measurement_value` 為 null 時,`record_count` 或
`structured_values` 至少有一個不為 null,否則就是真的沒有資料。

---

## 九、狀態要分開記(從 `/api/ocean` 沿用)

```
retrieval_status   擷取動作成功了嗎
artifact_status    成品完整嗎
renderer_status    畫得出來嗎
analysis_status    允許拿去算嗎
data_freshness     資料本身新不新     ← 新增,與 retrieval_status 分開
```

**出處:**`marine-currents` 是 `artifact_status: PASS` +
`renderer_status: PENDING_VECTOR_FIELD` —— **84,828 個真實流速值,
前端沒有任何入口。** 「資料就緒、呈現未就緒」跟「資料不可用」
不是同一件事,而這個組合**已經在 `/api/ocean` 裡了**,只是沒推廣。

`data_freshness` 是本輪新增的,理由是 NOAA `sea-level`:
`LIVE` + 20 個月前的觀測。

---

## 十、測試規格(未實作)

每個新欄位都要有相容性與回歸測試。分四組:

### T1 · 列舉值封閉

`source_class`、`data_class`、`variable_geometry`、`datum`
只能取規格列出的值。出現未知值即失敗。

### T2 · 時間不變量

```
observation_time ≤ retrieved_at                        每一筆
observation_end_time ≥ observation_time                存在時
forecast_valid_time > retrieved_at 僅限 data_class=FORECAST
```

**這組測試今天就會抓到 `wind` 的 2.8 秒。**

### T3 · 條件必填

```
companion_product 的物理量 ≠ 主變數  → semantic_note 必填
variables 含向量分量                 → vector_reference_frame 必填
measurement_value = null            → record_count 或 structured_values 必填
source_class = live_provider        → provenance.endpoint 必填
```

### T4 · 畫面不得把必要警告藏起來

**這一條是給人看的,不是給 schema 看的。**

凡 `semantic_note` 必填的來源,該句必須在**預設可見**的 DOM 裡,
不得只存在於 `details.open = false` 之內。

**出處:**P0-A 實測 —— 三句關鍵警告
(`map_semantics`、`semantic_note`、`spatial_warning`)
全部正確、全部存在、**全部預設看不到**。

### T5 · 兩個端點的映射完整

`/api/layers` 的每一個來源都能映射到 Registry 的欄位;
`/api/ocean` 的每一個 dataset 也是。映射不到的欄位要具名列出,
不得靜默丟棄。

**目前已知:兩邊 39 vs 27 個欄位、只有 6 個同名** ——
這組測試的第一版就是把那張映射表釘住。

---

## 不在本規格裡的

* **Canonical Dataset ID 不配發。** 依 GPT:先做
  `Runtime Source ID → 候選 Dataset ID` 的對照,而且注意
  一個 provider 可能多個 dataset、一個 layer 可能多個 dataset。
* **不改任何現有 API。** 這份是 Registry 自己的 schema,
  相容性策略是映射,不是改造上游。
* **第九個欄位不設。** GPT 指出「用的是原始值/統計值/再分析值/預報值」
  可由 `data_class` 加時間欄位共同約束。

---

## 下一步

C2:P0-C 的唯讀驗收。GPT 指定的要求裡,最硬的一條是:

> **不以相同格點數代替逐點對齊證據。**

所以下一輪要做的是:把 `marine-sst` 與 `marine-currents` 的成品真的
取下來,比對格點索引是否逐點對應,而不是只看兩邊都是 42,414。
