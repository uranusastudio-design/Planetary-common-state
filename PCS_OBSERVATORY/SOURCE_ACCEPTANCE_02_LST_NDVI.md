# 逐來源科學驗收 · 第 2 組 · MODIS 地表溫度 × NDVI(P0-B)

> 2026-11-04 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準:GPT 2026-11-04 指定的四軸,與 P0-B 的必要條件
> 「同一地理範圍、季節、解析度與品質遮罩」。
>
> 證據:正式 Worker `/api/layers`(`retrieved_at 2026-11-04T07:29:56Z`)
> 與 `app.js` 原始碼。

## 結論先講

**P0-B 可以到 LEVEL 2(疊圖),到不了 LEVEL 3(交叉分析)。**

而且不是因為壞掉,是因為 **PCS 手上根本沒有這兩個量的數值** ——
兩邊都是 provider 算好、畫好的 PNG 圖磚。看得到,算不了。

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P0-B) |
|---|---|---|---|---|
| MODIS LST(掛在 `global-temperature` 下) | **PASS** | **PASS** | **PASS** | **BLOCKED** |
| `ndvi` | **PASS** | **PASS** | **PASS** | **BLOCKED** |

---

## 一件先講清楚的事:這張 LST 不屬於它掛著的那一層

MODIS 地表溫度沒有自己的來源條目。它是 `global-temperature` 的
`visualization`,而 `global-temperature` 的**值**是 GISTEMP 全球距平。

所以 P0-B 的「地表溫度」在 Registry 裡**沒有身分**。要做這組交叉分析,
第一件事是把這張圖從 `global-temperature` 底下獨立出來,成為自己的來源。

這正是第 1 組查到的「`spatial_data_available` 一個欄位兩個意思」的後果 ——
一張不屬於該變數的圖,被掛在那個變數的空間欄位上。

---

## 兩邊的規格

| | MODIS LST | NDVI |
|---|---|---|
| GIBS layer | `MODIS_Terra_Land_Surface_Temp_Day_TES` | `MODIS_Terra_L3_NDVI_16Day` |
| 產品 | MOD21 LST Day (TES) | MOD13Q1 NDVI 16-day |
| 平台 | Terra | Terra |
| 單位 | K | unitless NDVI |
| matrix set | `GoogleMapsCompatible_Level7` | `GoogleMapsCompatible_Level9` |
| 最大層級 | **7** | **9** |
| 時間性質 | 單日 | **16 天合成** |
| 原生解析度 | (未宣告) | 250 m |
| 品質遮罩 | **未宣告** | **已宣告** |
| PCS 手上的數值 | 無 | 無(`value: null`,`unit: null`) |

### 好的一面:同平台、同服務、同投影

兩者都是 **MODIS/Terra**、都走 NASA GIBS WMTS、都是 EPSG:3857。
同一顆衛星、同一套圖磚服務 —— 作為疊圖的基礎,這是相當乾淨的起點。

NDVI 那一側的品質遮罩還寫得特別好:

> `quality_mask`:Provider-rendered fill, invalid, and unavailable pixels
> are transparent; **no PCS interpolation is applied.**

**這正是 GPT 要求的那條線,而且已經在了。**

---

## 四個不滿足的條件

### 一、解析度不同 —— 最大層級 7 vs 9

NDVI 可以放大到第 9 層,LST 只到第 7 層。疊在一起放大時,**LST 會被
拉伸兩級**,而畫面上沒有任何東西說「這裡開始是放大的,不是觀測到的」。

GPT 的「同一解析度」條件:**不滿足。**

### 二、時間各走各的,沒有任何東西讓它們對齊

`app.js` 的 `resolveGibsDefinition()` 對每一層各自去問 GIBS,
取**那一層自己的** `<Default>` 時間:

```js
const observationTime = directXmlChildText(time, "Default");
url = `${tileBaseUrl}/${gibsLayer}/default/${encodedTime}/${matrixSet}/{z}/{y}/{x}.png`;
```

全程式搜尋共用時間、時間對齊的機制:**0 處命中。**

所以兩張圖是「各自最新的一天」,不是「同一天」。疊起來看到的是
兩個不同時刻,而畫面不會說。

系統有一條時間軸 UI(`data-timeline-action`),但那是 PCS 歷史影格的
重播,`resolveGibsDefinition` 不理會它。

**GPT 的「同一季節」條件:不滿足 —— 連同一天都不保證。**

### 三、一個是瞬時,一個是 16 天合成

這一點系統**有**建模:

```js
if (config.compositeDays) {
  const end = new Date(observationTime);
  end.setUTCDate(end.getUTCDate() + config.compositeDays - 1);
  observationEndTime = end.toISOString();
}
```

NDVI 有起訖區間,LST 只有一個時刻。**差異被記錄了,但沒有被調和** ——
拿一天的地表溫度去對一段 16 天的植被合成,這個落差必須宣告。

### 四、品質遮罩只有一邊有

NDVI 宣告了。LST 什麼都沒宣告 —— 雲遮、無效像元怎麼處理,PCS 不知道,
使用者也看不到。

**GPT 的「品質遮罩」條件:半滿足。**

---

## 為什麼 ANALYSIS_READY 是 BLOCKED,而且不是補一補就好

`ndvi` 的欄位:

```
value            null
unit             null
uncertainty      null
quality_flag     granule_metadata_observed_measurement_not_downloaded
```

**那個 quality_flag 把話講得很白:granule 的中介資料拿到了,
實際的量測值沒有下載。** LST 那一側同樣 —— 它只是一張 GIBS 的 PNG。

所以目前能做的是「把兩張圖疊起來看」,不是「計算兩個場之間的相關性」。
要到 LEVEL 3,**必須真的取得像元值**(MOD13Q1 與 MOD21 的 granule),
那是一個新的資料擷取工作,不是現有管線調個參數。

這也正好印證 GPT 那句話:

> 允許共同觀察的範圍,可以大於允許數學運算的範圍。

**LEVEL 2 成立,LEVEL 3 不成立,而這不是失敗,是能力邊界。**

---

## 我沒能驗到的一件事

我想從畫面讀出兩張圖**實際解析到的日期**,沒有成功:

* 在正式站勾選兩個圖層 —— 面板會自己重畫並把勾選重設(第 2 次嘗試仍然
  `checked: false`),`Map observation time` 停在佔位字串
  「Resolved from provider when loaded」。
* 直接抓 GIBS 的 `WMTSCapabilities.xml` —— **32 秒逾時中止**。

所以「兩張圖日期不同」這個結論**是從原始碼得到的,不是從執行期量到的**。
原始碼的證據很直接(各自取自己的 `<Default>`、零個對齊機制),但這個區別
要寫清楚:**我證明了沒有對齊機制,我沒有量到當下的兩個日期。**

---

## 給 Registry 的三個欄位需求(本輪不實作)

1. **圖層產品要能獨立於變數存在。** MODIS LST 現在沒有身分,只能寄生在
   `global-temperature` 底下。
2. **`maximum_level` 要進 Registry,而且疊圖時要檢查。** 兩層最大層級不同
   就該在放大超過較小者時出聲。
3. **時間要分三種記:** 瞬時觀測時刻 / 合成區間起訖 / 擷取時刻。
   現在 `observationEndTime` 只有合成產品有,而且沒有被用來擋不對齊的疊圖。

---

## 下一組

依 GPT 的順序是 **P0-C:海表溫度 × 大氣／海洋流動**。他已經預告過:

> 如果目前沒有合適的海洋資料來源,就應列為 `DATA_REQUIRED`,
> 不能拿其他圖層冒充。

現有的 `marine-sst` 與 `marine-sea-level` 都是頁面側的 WMTS,
**不在 `/api/layers` 的 16 個來源裡**,所以那一組很可能一開始就卡在
「有沒有可用的來源」這一關。
