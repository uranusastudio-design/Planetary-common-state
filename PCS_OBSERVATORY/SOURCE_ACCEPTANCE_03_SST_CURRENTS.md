# 逐來源科學驗收 · 第 3 組 · 海表溫度 × 海洋流動(P0-C)

> 2026-11-05 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準:GPT 2026-11-04 的四軸,與 P0-C 的必要條件
> 「明確的海域、時間、深度及向量參考系」。
>
> 證據:正式 Worker `/api/ocean`、`/api/layers`,與正式站 DOM。

## 結論先講:這一組跟前兩組完全不同

GPT 預期這組可能要標 `DATA_REQUIRED`。**不用。資料在,而且是目前最好的一組。**

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P0-C) |
|---|---|---|---|---|
| `marine-sst` | **PASS** | **PASS** | **PASS** | **NOT_ENABLED** |
| `marine-currents` | **PASS** | **PASS** | **BLOCKED** | **NOT_ENABLED** |

前兩組的 `BLOCKED` 是「沒有數值,算不了」。
**這一組是「數值齊了、格點對齊了,但開關是關的」。** 性質完全不同。

---

## 來源在第三個地方,不在那 16 個裡

`/api/ocean` 是獨立端點,**不在 `/api/layers` 的 16 個來源裡**:

```
provider  Copernicus Marine Service
status    LIVE
auth      PASS
arch      OFFICIAL_TOOLBOX_SCHEDULED_INGESTION_TO_PRIVATE_R2
storage   Cloudflare R2(非公開 bucket)· manifest: marine/latest.json
```

**不是圖磚代理 —— 是用 Copernicus 官方 toolbox 排程下載、存進私有 R2 的
真實資料成品。** 三個 dataset:

| id | 變數 | 成品 | valid_time |
|---|---|---|---|
| `marine-sst` | `thetao` | 337 KB `.json.gz` | 2026-11-13T00:00Z |
| `marine-currents` | `uo`, `vo` | 184 KB `.json.gz` | 2026-11-12T23:00Z |
| `marine-sea-level` | `sla` | 109 KB `.json.gz` | **2026-05-15T00:00Z** |

所以 Phase B 的對照表還少了一個族 ——
**`/api/ocean` 的 3 個 dataset,一個都不在 42 筆裡。**

---

## 為什麼說這是最好的一組

兩邊**來自同一個 Copernicus 產品**:

```
product        GLOBAL_ANALYSISFORECAST_PHY_001_024
depth          0.4940249919891357 m   ← 兩邊完全相同
緯度覆蓋        −80 … 90
經度覆蓋        −180 … 179.9167
格點數          42414 ← 兩邊完全相同
quality        OFFICIAL_TOOLBOX_SUBSET_DOWNSAMPLED_WITHOUT_INTERPOLATION
mock_count     0
```

**同一深度、同一格網、同樣 42414 個點、而且明確宣告「降採樣但不內插」。**

GPT 說的「不得自行內插、重採樣」—— 這裡不只沒做,還把沒做這件事寫進
`quality` 欄位當成資料的一部分。

### 數值本身通過物理合理性

```
thetao   42414 個值   −1.891 … 32.782 °C
uo       42414 個值   −1.449 … 1.523 m/s
vo       42414 個值   −1.594 … 1.411 m/s
real_value_count   SST 42414 · 流場 84828
```

海水冰點約 −1.9 °C,最低值 −1.891 落在正確的那一側;表層流速上限
約 1.5 m/s 也在合理範圍。**這不是佔位數字。**

---

## 四個必須宣告的落差

### 一、這是預報,不是觀測

```
data_class   FORECAST
valid_time   2026-11-13 / 2026-11-12  ← 比今天(11-05)晚 7–8 天
```

**系統標得很誠實**(`FORECAST` 寫在 `data_class` 上),但任何用到它的
交叉分析都必須把這三個字帶著。P0-C 的產出不能被說成「觀測到的海洋熱
分布」。

### 二、時間語意不同:日平均 vs 逐時瞬時

```
marine-sst        temporal_resolution  P1D    valid 2026-11-13T00:00Z
marine-currents   temporal_resolution  PT1H   valid 2026-11-12T23:00Z
```

時間只差一小時,**但一個是日平均、一個是逐時瞬時**。這跟第 2 組
「瞬時 LST vs 16 天合成 NDVI」是同一類問題,只是小得多 ——
小到容易被忽略,所以更要寫下來。

### 三、向量參考系沒有被宣告

`uo` / `vo` 依 CF 慣例是東向、北向分量,但 **PCS 的紀錄裡找不到任何
一句話說明這件事**。欄位只有變數名。

GPT 把「向量參考系」列為 P0-C 的必要條件之一。
**目前是靠慣例,不是靠宣告。** 這是這一組唯一真正的規格缺口。

### 四、同產品、不同版本

```
marine-sst        dataset_version 202406
marine-currents   dataset_version 202211
```

同一個 product 底下的兩個 dataset 版本差了一年半。不一定是問題,
但交叉分析時必須記錄,不能假設兩邊的處理鏈相同。

---

## `marine-currents`:有資料、沒有任何入口

```
renderer_status   PENDING_VECTOR_FIELD
wmts              null
前端控制項         不存在
```

正式站 25 個控制項裡只有 `marine-sst` 與 `marine-sea-level`,
**沒有 `marine-currents`**。

所以現況是:**84,828 個真實流速值,每天排程下載、存進 R2、通過
artifact 驗證,然後沒有任何人看得到。** 不是壞掉,是渲染器還沒做
(向量場要畫箭頭或流線,跟畫一張 PNG 圖磚是兩回事)。

這是 MAPPING_READY 判 BLOCKED 的理由,也是 Registry 需要的一個狀態:
**「資料就緒、呈現未就緒」跟「資料不可用」不是同一件事。**

---

## `marine-sea-level` 順手查到的:停在 5 月

```
valid_time   2026-05-15T00:00:00Z
```

**比今天舊了約 6 個月**,而它在正式站上是一個可以勾選、沒有被停用的
控制項。這是 P1-F(海平面 × 海溫)的來源之一,那一組現在就有一個
已知問題。

(這一筆是順手發現的,不在本輪範圍,沒有深入查。)

---

## ANALYSIS_READY 為什麼是 `NOT_ENABLED` 而不是 `BLOCKED`

```
/api/ocean            analysis_status  NOT_ENABLED
marine-sst            analysis_status  NOT_ENABLED
marine-currents       analysis_status  NOT_ENABLED
```

**這個字是系統自己選的,而且選得對。** 資料具備了做交叉分析的條件
(同格網、同深度、無內插、有統計量),但這個能力沒有被打開。

跟第 2 組對照:

| | 為什麼不能算 |
|---|---|
| P0-B(LST × NDVI) | **沒有數值** —— 只有 provider 畫好的 PNG |
| P0-C(SST × 流場) | **有數值、已對齊,但功能未啟用** |

**P0-C 是目前唯一一組「只差打開」的交叉分析。** 要動它之前,還差上面
那四個宣告 —— 尤其是向量參考系。

---

## 給 Registry 的追加需求(本輪不實作)

1. **`/api/ocean` 的 3 個 dataset 要納入對照表** —— 現在 42 筆裡一個都沒有。
2. **`data_class` 要是一等欄位** —— `OBSERVED` / `FORECAST` / `REANALYSIS`
   / `MODELLED` 不能混。這一組是 `FORECAST`,`co2` 是 `OBSERVED`,
   兩者不能用同一個「可用」來描述。
3. **向量量需要 `vector_reference_frame` 欄位。** 純量不需要,向量不能沒有。
4. **呈現就緒要與資料就緒分開記。** `marine-currents` 是
   `artifact_status: PASS` + `renderer_status: PENDING_VECTOR_FIELD`
   —— 這兩個欄位的組合正是 Registry 該學的形狀,它已經在 `/api/ocean`
   裡了,只是沒有被推廣到別處。

---

## 下一組

P0 三組做完了。依序是 **P1-D:降雨 × 溫度 × 風場**。
三個來源都在 `/api/layers` 的 16 個裡(`precipitation`、`temperature`、
`wind`),而且都是 `AVAILABLE` —— 會是第一組「三方」的檢查。
