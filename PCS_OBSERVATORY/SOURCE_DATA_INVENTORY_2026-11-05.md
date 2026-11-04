# 來源清單 · 有資料 / 沒資料 · 2026-11-05

> **唯讀盤點。這份文件不建議撤掉任何東西 —— 撤或換是 Alvin 的決定。**
> 它只把每一個來源歸到三堆裡,並附上判斷的依據。
>
> 證據:正式 Worker `/api/layers`、`/api/ocean`、`/api/population-baseline`、
> `/api/regional/observation`,快照 2026-11-04 至 11-05。

## 判準

| 分類 | 意思 |
|---|---|
| **A · 有數值** | PCS 手上有可以拿去計算的數字 |
| **B · 只有圖** | 只有 provider 畫好的圖磚,PCS 沒有像元值 |
| **C · 沒有資料** | 連圖都沒有,或上游持續失敗 |

**B 不是壞掉。** 一張誠實的圖對 LEVEL 1–2 是完整的;它只是到不了 LEVEL 3。

---

## A · 有數值(10 個)

| 來源 | 值 | 性質 |
|---|---|---|
| `global-temperature` | 1.38 °C 距平 | 全球月均 · 時間序列 · 基準 1951–1980 |
| `co2` | 426.07 ppm | Mauna Loa 單站 · 月 · 不確定度 0.23 ppm |
| `sea-level` | 80.98 mm | 全球平均 · 時間序列 · 無幾何(設計如此) |
| `tropical-cyclones` | 0 活躍風暴 | **零是資料** · 附 NHC GIS 連結 |
| `wildfire` | 5000 偵測點 | **是上限,不是數量** —— 見下 |
| `aviation` | 2510 架 | 降級由 ADSB.lol 供應(OpenSky 回 HTTP 522) |
| `air-quality-composition` | 8 取樣點 × PM2.5/臭氧 | CAMS 模式預報 |
| `marine-sst` | 42,414 個 `thetao` | Copernicus 預報 · 深度 0.494 m |
| `marine-currents` | 84,828 個 `uo`/`vo` | 同上 · **前端沒有入口** |
| `marine-sea-level` | `sla` | **停在 2026-05-15,約 6 個月前** |

### `wildfire` 的 5000 要特別看

```
source_row_count   47754      provider 回傳的筆數
returned_count     5000       PCS 保留的筆數
quality_flag       firms_nrt_detection_points_capped_5000
```

**89.5% 被截掉了。** 截斷有宣告(寫在 `quality_flag` 與 `details` 裡),
但畫面上顯示的 `5000` 讀起來像「有 5000 處火點」,實際意思是
「至少 47,754 處,我們只留了 5000」。

它的 `uncertainty` 也寫得很好:
「每一個點是一次衛星偵測,不是燃燒面積,也不是一個獨立的火災事件。」

### `sea-ice` 不在這一堆,但不是缺陷

`value: null` 而 `unit: "million km²"` —— 看起來像有單位沒有值,
但 `details.hemispheres` 裡有南北兩半球各自的數字。
**一個分兩半球的量本來就沒有單一純量**,所以 null 是對的。
(我一開始把它當成缺陷,查了之後收回。)

---

## B · 只有圖,沒有數值(8 個)

| 來源 | 圖的來源 | 為什麼沒有數值 |
|---|---|---|
| `precipitation` | GIBS IMERG 30 分鐘率圖 | `granule_metadata_observed_measurement_not_downloaded` |
| `ndvi` | GIBS MOD13Q1 16 天合成 | 同上 |
| `clouds` | OpenWeather PNG | `provider_png_tile_validated` |
| `rain` | OpenWeather PNG | 同上 |
| `temperature` | OpenWeather PNG | 同上 |
| `wind` | OpenWeather PNG | 同上 · 向量場但只有合成圖 |
| `sentinel-true-color` | Sentinel 代理圖磚 | 頁面側,不在 `/api/layers` |
| `sentinel-ndvi` / `sentinel-no2` | 同上 | 同上 |

`sea-ice` 與 `population-baseline` 兩者有圖**也**有數值,算在 A 的精神裡,
但 `population-baseline` 是 `MODELLED_POPULATION_ESTIMATE` 且
`analysis_status: NOT_ENABLED`。

---

## C · 沒有資料(2 個)

### `shipping`

```
data_state    UNAVAILABLE
source_type   html_dataset_catalog
quality_flag  metadata_only
value         null
```

**它抓的是一個資料集目錄的 HTML 頁面,不是船位。**
`failure_reason` 說得很直接:沒有可持續的匿名公開即時船位 API。

另一條線 `/api/maritime`(AISstream)也是空的:

```
status        ERROR
auth_status   NOT_CONFIRMED
vessel_count  0
cache_status  EMPTY
```

**兩條路都沒有資料。**

### `satellite-observations`

```
data_state    UNAVAILABLE
quality_flag  provider_timeout     ← 11-05
              (11-03 時是 Provider returned HTTP 403)
value         null
```

CelesTrak 持續失敗,而且**兩次失敗的理由不同**(403 → timeout),
表示不是單一設定問題。目前供應的是上一次成功的快取。

另外 11-03 量到它的 `observation_time` 比快照時間**晚 1.7 天**。
TLE 的 epoch 可以略為未來,所以不一定是錯,但沒有任何檢查會攔它。

---

## 你要決定的:撤掉、換掉、還是留著標清楚

我不建議,只把選項與代價列出來。

### `shipping`

| 選項 | 代價 |
|---|---|
| 撤掉控制項 | 畫面少一層;`/api/layers` 的 16 變 15,對照表要更新 |
| 換來源 | 公開免費的即時 AIS 幾乎都有授權或額度限制;AISstream 已接但 `auth_status: NOT_CONFIRMED` —— **可能只差一把金鑰** |
| 留著 | 現在已經是停用狀態,不會誤導 —— 但它佔著一個名字 |

**先查 AISstream 那把金鑰的狀態,再決定撤不撤。** 如果只是沒設定,
撤掉就太早了。

### `satellite-observations`

| 選項 | 代價 |
|---|---|
| 撤掉 | 深空那條線未來可能要用軌道資料 |
| 換來源 | Space-Track 要帳號;CelesTrak 的 403 很可能是 User-Agent 或頻率問題,**先試改 UA 比換來源便宜** |
| 留著標清楚 | 目前供快取,畫面已停用 |

**建議先排除 403 的原因再談換來源** —— 兩次錯誤不同,但都還沒被診斷過。

### `marine-sea-level`(停在 5 月)

這一個跟上面兩個不同:**資料管線是通的,只是沒有新資料進來。**
要查的是排程有沒有在跑,不是換來源。而且它現在在正式站上
**可勾選、未停用**,所以使用者會看到一份 6 個月前的資料而不知道。

**這是這份清單裡我認為最該先處理的一筆** —— 其他兩個已經停用了,
這一個還開著。

---

## 一個跨所有來源的問題:`value` 裝了四種東西

| 來源 | `value` | 實際是什麼 |
|---|---|---|
| `co2` | 426.07 | **物理量**(ppm) |
| `global-temperature` | 1.38 | **物理量**(°C 距平) |
| `tropical-cyclones` | 0 | **事件計數** |
| `wildfire` | 5000 | **被截斷後的筆數** |
| `aviation` | 2510 | **物件計數** |
| `air-quality-composition` | 8 | **取樣點數量**,不是濃度 |

同一個欄位,有時是測到的量,有時是東西的個數。
**Registry 需要把「觀測值」與「盤點計數」分成兩個欄位** ——
否則任何自動化的交叉分析都會把 8 當成一個濃度。

---

## 數字總結

```
A 有數值      10
B 只有圖       8
C 沒有資料     2
```

加上頁面側的 `owid-population`、`regional-earthquakes`、`regional-coastal`
與 `population-baseline`(四者端點都實測通過),以及 Deep Space 的 9 層
(16/16 筆數合約相符)。

**整體狀況比「`/api/layers` 說 partial」好得多** —— 真正沒有資料的只有 2 個,
而其中 1 個可能只差一把金鑰。
