# Layer 數據串接盤點 · 2026-11-03

> 量測對象:正式站 `https://pcs-observatory.pages.dev/PCS_OBSERVATORY/`
> 與正式 Worker `https://pcs-backend.uranusastudio.workers.dev`
> 後端快照 `generated_at` = `2026-11-03T12:38:56.622Z`(`cache_status: hit`,齡 255 秒)
>
> 本文件只記錄量到的東西,不改任何設定,也不授權任何變更。

## 一句話的答案

**沒有全部串上,而且這是寫在系統自己的狀態裡的 ——
`/api/layers` 的 `status` 就是 `partial`。**

但「沒有全部串上」不等於「壞掉」。下面把三種情況分開:接上而且在動、
**刻意沒接**、以及真的斷掉。

---

## 一、總表:`/api/layers` 的 16 個資料來源

後端自己的健康統計:

```
total 16 · ok 11 · error 4 · partial 1 · auth_required 0
```

| id | provider | retrieval | runtime | 觀測資料齡 | 備註 |
|---|---|---|---|---|---|
| clouds | OpenWeather | LATEST | AVAILABLE | 0 d | |
| rain | OpenWeather | LATEST | AVAILABLE | 0 d | |
| temperature | OpenWeather | LATEST | AVAILABLE | 0 d | |
| wind | OpenWeather | LATEST | AVAILABLE | 0 d | |
| precipitation | NASA GES DISC | LATEST | AVAILABLE | 0.2 d | IMERG Early 半小時 |
| sea-ice | NOAA / NSIDC | LATEST | AVAILABLE | 1.5 d | |
| tropical-cyclones | NOAA NHC | LIVE | AVAILABLE | — | |
| wildfire | NASA FIRMS | LIVE | AVAILABLE | 0.3 d | |
| global-temperature | NASA GISS | **DELAYED** | DELAYED | 63.5 d | 月資料,最新到 2026-09 |
| co2 | NOAA GML | **DELAYED** | DELAYED | 63.5 d | 月資料 |
| ndvi | NASA MODIS | **DELAYED** | DELAYED | 34.5 d | |
| sea-level | NOAA LSA | LIVE | **METADATA_ONLY** | 625.2 d | 見下 |
| air-quality-composition | Open-Meteo / CAMS | LIVE | **METADATA_ONLY** | 0 d | 見下 |
| shipping | NOAA Marine Cadastre | **PARTIAL** | PARTIAL | — | 見下 |
| aviation | OpenSky + ADSB.lol | **PARTIAL** | AVAILABLE | 0 d | 見下 |
| satellite-observations | CelesTrak | **STALE** | STALE | **−1.7 d** | 見下 |

`DELAYED` 不是故障。GISTEMP 與 NOAA GML 的 CO₂ 都是**月資料**,provider
自己就是一個月發一次;63.5 天的齡對應「最新一期是 2026-09」。要判斷它
是否真的落後,標準應該是「比 provider 已發布的最新一期舊」,不是「比今天舊」。
**這個區別目前沒有寫在程式裡**,所以 `DELAYED` 這個字現在同時蓋住了
「provider 還沒發新的」與「我們沒抓到」兩件事。

### 刻意沒接的(不是故障)

這三層的 `failure_reason` 寫得很清楚,是設計決定:

* **`sea-level`** —— 「全球平均值沒有誠實的點位或網格幾何,因此只綁在
  observation / evidence API 上。」所以 `spatial_data_available: false`、
  沒有 renderer、沒有勾選框。625 天的資料齡是 provider 的
  publication lag(NOAA 自己標示 experimental / non-operational)。
* **`air-quality-composition`** —— 「adapter 提供可追溯的 CAMS 模式取樣
  以供 readiness 之用;沒有觀測網格可畫。」模式輸出不冒充觀測,所以不給圖層。
* **`shipping`** —— 「沒有可持續的匿名公開即時船位 API。」沒有船位就不畫船。

這三個是 PCS 一直以來的那條線:**畫不出誠實的東西就不畫**。它們不該被
算成「待修」。

### 真的斷掉的

* **`satellite-observations`** —— CelesTrak 回 **HTTP 403**,狀態 `STALE`,
  目前供應的是上一次成功的快取。
  另外一件事值得記下來:它的 `observation_time` 比快照時間**晚 1.7 天**
  (資料齡是負的)。TLE 的 epoch 本來就可以略為未來,所以這不一定是錯,
  但「未來的觀測時間」目前沒有任何檢查會攔它。
* **`aviation`** —— OpenSky 的 OAuth 請求 aborted,系統降級到 ADSB.lol
  並繼續供應(`runtime: AVAILABLE`、`retrieval: PARTIAL`)。降級本身運作
  正常,但主要 provider 是斷的。

---

## 二、前端:正式站上有 25 個圖層控制項

```
global-temperature · sea-level · precipitation · tropical-cyclones · wildfire
co2 · air-quality-composition · ndvi · sea-ice · shipping · aviation
satellite-observations · clouds · rain · temp · wind
sentinel-true-color · sentinel-ndvi · sentinel-no2
marine-sst · marine-sea-level · owid-population · population-baseline
regional-earthquakes · regional-coastal
```

**量測注意事項:**第一次量到的是 13 個。那是錯的 —— 前 16 個控制項要等
後端回應才畫出來,我在第 8 秒量,太早。這個面板是動態重繪的,所以任何
一次 DOM 快照都要在完全載入之後才算數。

### 前端與後端對得起來

頁面上被**停用(灰掉、按不下去)**的正好 5 個:

```
sea-level · air-quality-composition · shipping · aviation · satellite-observations
```

這 5 個,正是後端說「沒有可畫的空間資料」或「STALE」的那 5 個。
**UI 沒有假裝。** 畫不出來的東西在畫面上就是按不下去,不是給一個空圖層
讓人以為自己看到了什麼。

`temperature` 在頁面上的控制項 id 是 `temp`,capability id 才是
`temperature` —— 這是既有的 provider alias,不是缺漏。

---

## 三、`/api/layers` 沒有涵蓋的 9 層,逐一實測

總表只管 16 個來源。頁面上另外 9 層走別的端點,**不在那張健康統計裡**,
所以要分開驗。全部實測通過:

| 層 | 端點 | 結果 |
|---|---|---|
| sentinel-true-color | `/tiles/sentinel/true_color/{z}/{x}/{y}.png` | 256×256 · 冷 12.4 s |
| sentinel-ndvi | `/tiles/sentinel/ndvi/…` | 256×256 · 141 ms |
| sentinel-no2 | `/tiles/sentinel/no2/…` | 256×256 · 141 ms |
| marine-sst / marine-sea-level | WMTS(lazy) | 控制項在、未停用 |
| owid-population | `/api/layers` | 200 |
| population-baseline | `/api/population-baseline` | 200 · `LIVE` |
| population-baseline 圖磚 | `/api/population-baseline/tiles/{z}/{x}/{y}.png` | 256×256 · 冷 5.8 s |
| regional-earthquakes / regional-coastal | `/api/regional/observation?region=taiwan` | 200 · 320 KB · 12 ms |

### 量測過程中我自己犯的三個錯,記下來免得再犯

1. **用 `fetch` 量圖磚** —— 四條全部 `Failed to fetch`。那是 CORS,不是
   端點壞掉。Cesium 是用 `<img>` 載圖磚,量法要跟著用法。
2. **七條同時打同一個網域** —— 瀏覽器每網域約 6 條連線,多出來的在排隊,
   顯示成「逾時」。
3. **把冷快取當成故障** —— `rain` 連續三次 18 秒逾時,第四次 2.7 秒成功;
   `wind` 兩次逾時、第三次 10.6 秒成功;`sentinel-true-color` 一次 ERROR、
   一次逾時、第三次 12.4 秒成功。**冷的要 10–18 秒,熱的 11–38 ms。**

第 3 點是這次唯一一個「對使用者有感」的發現:第一次打開某個圖層,
可能要等十幾秒才看得到東西,而畫面上沒有任何東西說「正在回源抓」。

---

## 四、對不起來的地方

### `marker-layer-acceptance.json` 已經過期兩個多月

那份登記表最後更新是 **2026-09-05**(`7f0270c2`),驗收報告
`test-results/earth-viewer*/` 是 **2026-08-26**。中間經過 Deep Space
3C / 4 / 5、製圖雙軌、知識庫 V2。

它有 **33 筆**,今天的現況是 **25 個前端控制項 / 16 個後端來源**。
三個數字互不相同,而且沒有任何東西會在它們分叉時出聲。

### Deep Space 的圖層完全不在這套盤點裡

`cosmic-web-layer` · `galaxy-groups-layer` · `laniakea-layer` ·
`local-cosmic-web-layer` · `local-group-layer` · `milky-way-layer` ·
`observable-universe-layer` · `virgo-cluster-layer` ·
`compact-transient-layer`

這 9 支有自己的資料來源與自己的測試,但 `/api/layers`、
`marker-layer-acceptance.json`、`test-results/earth-viewer*` 都不管它們。
**「所有 layer 的數據都串上了嗎」這個問題,目前沒有一個地方能一次回答。**

---

## 五、建議的下一步(按代價排序,未執行)

1. **把冷快取的等待講出來** —— 圖層第一次載入時顯示「正在向 provider 取得」,
   不要讓畫面十幾秒沒有反應。改動小,對使用者最有感。
2. **把 `DELAYED` 拆成兩個意思** —— 「provider 還沒發新的」與「我們沒抓到」
   不該共用一個字。判準改成與 provider 的發布週期比對。
3. **攔未來的觀測時間** —— `observation_time` 晚於 `generated_at` 時出聲。
   現在 `satellite-observations` 是 −1.7 天,沒有人會知道。
4. **重做一次 layer 驗收,並把 Deep Space 納進來** —— 讓 33 / 25 / 16
   這三個數字變成一個數字,而且在分叉時會有測試紅燈。這是裡面最大的一塊。
5. **CelesTrak 403** —— 需要決定是換來源、加 User-Agent、還是接受長期
   `STALE` 並在畫面上說清楚。

第 4 項的代價明顯最高,而且它跟 Deep Space 那條線的凍結基準紅燈
(`deep-space.js`、`milky-way-kepler.js`)是同一片地。兩件事一起做比
分開做便宜。
