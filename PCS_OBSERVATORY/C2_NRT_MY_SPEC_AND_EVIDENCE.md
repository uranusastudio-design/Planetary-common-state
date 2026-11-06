# NRT/MY 雙產品規格 · 以及三個從官方 STAC 查到的答案

> 2026-11-06 · 依 GPT 當日裁示第二項。
> **程式與測試已寫;沒有部署、沒有合併、沒有碰 production。**

## 他問的三件,官方 STAC 全部有答案

### 一 · `err_*` 到底是什麼統計量 —— 他要求不准假設

```
err_sla     standardName: "sea_surface_height_above_sea_level standard_error"
            name:         "Formal mapping error"              unit: m

err_ugosa   standardName: "surface_geostrophic_eastward_sea_water_velocity_
                           assuming_sea_level_for_geoid standard_error"
            name:         "Formal mapping error on zonal geostrophic velocity anomalies"

err_vgosa   同上,meridional
```

**是 CF 的 `standard_error` 修飾詞,而且官方的人話名稱是
「Formal mapping error」** —— DUACS 最佳內插的形式製圖誤差,
**不是觀測值的標準差。**

他那句「不能看到 `err_` 就一律當成標準差」是對的,
而答案比「標準差」更具體:**它是內插方法自己的誤差估計。**

### 二 · CRS —— 他問能不能升級,答案是可以

**三個現用產品的 STAC 全部宣告了:**

```
cube:dimensions.latitude.reference_system  = 4326
cube:dimensions.longitude.reference_system = 4326
geospatial_lat_units = degrees_north    geospatial_lon_units = degrees_east
```

他說「STAC 只有 `cube:variables` 的單位的話,仍不足以證明 EPSG:4326」——
**對,但 STAC 給的不只是單位,是維度上的 `reference_system`。**
那是一個座標參考系的宣告。

**所以 `crs` 可以從 `INFERRED` 升到 `STAC_METADATA`** ——
但需要讓擷取管線去讀 STAC,那是新的上游相依,**要你核准**。
本輪只把詞彙改對,值仍是 `INFERRED`,並在 `detail` 裡寫明升級路徑。

### 三 · `time_basis` —— 他說不准從 P1D 推,查完證實他是對的

```
MY sea-level   time_coverage_duration P1D   admp_sample_period day
SST            time_coverage_duration —     admp_sample_period day
Currents       time_coverage_duration —     admp_sample_period hour
時間統計方法的宣告：三個產品都「無」
```

**三個產品一個都沒有宣告時間統計方法。** 只有取樣週期。

這正是他要的區分:

> 若只找到每日取樣頻率,就只記錄取樣頻率,
> **不把它升格為時間統計方法。**

---

## 已實作(schema v3,未部署)

### 時間拆成兩欄

```
time_sampling    {"value": "P1D",  "evidence": "INFERRED",   "detail": "..."}
time_statistic   {"value": null,   "evidence": "UNDECLARED", "detail": "..."}
```

**而且我自己原本那兩個推定也被降級了。** v2 裡 sst 寫 `time_basis: mean`、
currents 寫 `instantaneous`,來源是 dataset id 的 `-m` / `-i`。
**現在它們的 `evidence` 是 `INFERRED`,`detail` 寫著
「not stated by the source」。**

### 五個證據等級(他指定的詞彙)

```
CF_ATTRIBUTE  PRODUCT_DOCUMENTATION  STAC_METADATA  INFERRED  UNDECLARED
```

`crs`、`time_sampling`、`time_statistic` 三欄都用同一套,有測試強制。

### 相容性

`marine.js` 的守門接受 `[1, 2, 3]`。測試逐一驗 v1/v2/v3 都還讀得出來 ——
**R2 裡留著每一份舊成品,只認最新 schema 等於讓整段歷史讀不到。**

```
marine_ingestion   14 tests  OK      (4 → 10 → 14)
cloudflare        275 · pass 273 · fail 0 · skipped 2
```

---

## 查的時候撞到一件沒人提過的:同一層,兩條路用不同變數

| 路徑 | 變數 | `standardName` |
|---|---|---|
| `marine.js:6`(STAC / 後備) | `utotal,vtotal` | `surface_sea_water_x_velocity`(**格網相對**) |
| `ingest.py:45`(R2 成品 / 主路徑) | `uo,vo` | `eastward_sea_water_velocity`(**地理方向**) |

**`x/y velocity` 與 `eastward/northward` 不是同一種宣告。**
前者是格網相對,後者是地理方向。

正常情況下 `readMarine()` 優先走 R2,所以線上供的是 `uo/vo`。
**但 R2 成品失效時會掉到 STAC 後備 —— 那時宣告的是另一個向量參考系。**

**這正是 `vector_reference_frame` 這個欄位存在的理由,
而它今天就在程式裡。** 兩條路要對齊,但那會動到 `refreshMarine()`,
**本輪不改,列為待裁示。**

---

## 給 GPT 的雙產品規格(待核准)

| 欄位 | NRT | MY(現用) |
|---|---|---|
| `data_class` | `OBSERVATION_BASED_ANALYSIS` | `REANALYSIS` |
| `processing_mode` | `NEAR_REAL_TIME` | `DELAYED_TIME_MULTI_YEAR` |
| `forecast` | false | false |
| dataset | `..._nrt_allsat-l4-duacs-0.125deg_P1D_202506` | `..._my_allsat-l4-duacs-0.125deg_P1D_202411` |
| 時間範圍 | 2024-07-01 → 今天 | 1993-01-01 → 2026-05-15 |
| 誤差欄位 | `err_sla` / `err_ugosa` / `err_vgosa`(formal mapping error) | 無 |
| 額外變數 | `adt`、`ugos/vgos`、`ugosa/vgosa`、`flag_ice` | 無 |
| 用途 | 近期狀態 | 長期趨勢與基準 |

**兩份不得互相覆蓋**(他的明確要求)。接合成長期序列要另行驗證
產品一致性與系統性差異 —— **本規格不做那件事。**

`OBSERVATION_BASED_ANALYSIS` 是 **PCS 自己的分類**,
不聲稱 Copernicus 官方使用同一個名稱。

---

## 還沒做的

* **擷取 NRT** —— 要加第四個產品到 `PRODUCTS`,要你核准
* **讀 STAC 把 `crs` 升級** —— 新的上游相依,要你核准
* **兩條路的向量變數對齊** —— 待裁示
* **部署** —— GPT 明寫目前不授權新增 production 變更
