# C2 · 補齊四項宣告 · 變更規格(未實作)

> 2026-11-05 · **規格,沒有改任何程式、沒有部署。**
> 對象是 Backend 的擷取管線,不是 Observatory。
> 提交給 Alvin 與 GPT 審,核准後才動。

## 一句話

**那四項宣告不需要新資料 —— 上游本來就有,是 PCS 在擷取時丟掉的。**

---

## 一、根因:`attrs` 在 `ingest.py` 裡出現 0 次

成品不是 Worker 產生的,是 `marine_ingestion/ingest.py` 產生的,
由 `.github/workflows/ingest-copernicus-marine.yml` **每 6 小時**跑一次
(`cron: "23 */6 * * *"`)。

它用 xarray 讀 NetCDF:

```python
data = working[variable]
...
grids[variable], stats[variable] = _finite_grid(data.values)
```

**`data.values` 取了,`data.attrs` 一次都沒有取。**
全檔搜尋 `attrs`:**0 次命中。**

而 CF 慣例的 NetCDF 變數屬性裡就帶著:

```
units          "m s-1"  /  "degrees_C"
standard_name  eastward_sea_water_velocity
               northward_sea_water_velocity
               sea_water_potential_temperature
```

**`standard_name` 直接就是向量方向的宣告。** 我昨天用五條洋流實證出來的
「`uo` 正 = 東向」,上游本來就寫在那裡,只是沒被讀。

## 二、而且有第二條現成的路

`cloudflare/src/providers/marine.js` 裡的 `normalize()`
**已經在從 Copernicus STAC 讀單位**:

```js
const variable = p["cube:variables"]?.[definition.variable] || …;
unit: variable.unit || null,
value_range: variable.valueMin != null && variable.valueMax != null ? […] : null,
grid_resolution: `${longitude.step ?? "?"}° x ${latitude.step ?? "?"}°`,
```

但它只被 `refreshMarine()` 用,而 `/api/ocean` 走的是
`readMarine() → readProcessedMarine()`,回的是 R2 manifest。

**所以單位在兩個地方都伸手可及,兩條路都沒有接到 API 的回應上。**

---

## 三、要改什麼

### 3.1 `marine_ingestion/ingest.py`

在組 artifact 的地方(目前第 119–136 行)加入每個變數的宣告:

```python
declarations = {
    v: {
        "units": working[v].attrs.get("units"),
        "standard_name": working[v].attrs.get("standard_name"),
        "long_name": working[v].attrs.get("long_name"),
    }
    for v in product.variables
}
```

artifact 新增四個鍵:

```python
"schema_version": 2,
"variable_declarations": declarations,
"crs": "EPSG:4326",                    # 經緯度規則格網
"time_basis": "mean" | "instantaneous", # 由 temporal_resolution 決定
```

**`crs` 不是猜的:** 本機驗證過經緯度是嚴格 1.0 度等距的規則地理格網
(171 × 360,−80…90 / −180…179)。但寫入前仍應從 NetCDF 的
`grid_mapping` 或 STAC 確認,不要以我的量測為唯一依據。

**`time_basis`:** `P1D` 是日平均 → `mean`;`PT1H-i` 的 `-i` 是
instantaneous → `instantaneous`。這一項解釋了那個固定一小時的落差。

### 3.2 `cloudflare/src/providers/marine.js` —— **這裡有一個會炸的地方**

```js
if (manifest?.schema_version !== 1 || products.length !== 3 || …) return null;
```

**寫死了 `!== 1`。** manifest 升到 2 的那一刻,`readProcessedMarine()`
會回 null,`/api/ocean` 整個失效。

必須先改成接受兩者:

```js
if (![1, 2].includes(manifest?.schema_version) || products.length !== 3 || …) return null;
```

**而且這一行要先部署,再讓擷取管線產生 v2。** 順序反了就是一次停機。

同時把新欄位透到 manifest 條目上(`unit`、`vector_reference_frame`、
`crs`、`time_basis`),讓 `/api/ocean` 吐得出來。

### 3.3 `marine_ingestion/test_ingest.py`(57 行)

加三個測試:

```
v2 的 artifact 一定有 variable_declarations,且每個變數都有 units
向量產品(kind=VECTOR_GRID)的 standard_name 必須含方向字樣
schema_version 必須是 2
```

---

## 四、部署順序(不能顛倒)

```
1  改 marine.js 的 schema_version 守門 → 接受 1 與 2 → 部署 Worker
2  等一次 /api/ocean 確認仍正常(此時 manifest 還是 v1)
3  改 ingest.py → schema_version 2 + 四個新欄位
4  等下一次排程(最多 6 小時)或手動觸發
5  驗 /api/ocean 是否吐出新欄位
6  舊的 v1 成品留在 R2 不動 —— 它們是歷史紀錄
```

**第 1 步與第 3 步之間可以停任意久,系統都是正常的。**
反過來則會有最長 6 小時的 `/api/ocean` 失效。

---

## 五、風險

| | |
|---|---|
| **`/api/ocean` 失效** | 只在順序顛倒時發生。照上面的順序做就不會 |
| **`attrs` 可能是空的** | 若上游沒給 `units`,`declarations` 會是 null —— 那時應該**讓測試紅**,不是填一個猜的值 |
| **`crs` 寫錯** | 要從 NetCDF/STAC 確認,不以我的量測為唯一依據 |
| **歷史成品** | 不改、不重跑。v1 的成品永遠是 v1 |

---

## 六、這份規格沒有處理的

* **時間對應關係的分析契約。** `time_basis` 只是把事實記下來
  (一個是日平均、一個是逐時瞬時);**要怎麼配對仍然是科學決定**,
  不是欄位能解決的。那一項要 GPT 裁示。
* **`analysis_status` 不動。** 四項補完之後要不要開,是另一個決定。
* **`marine-currents` 的渲染器。** `PENDING_VECTOR_FIELD` 跟本規格無關。

---

## 七、為什麼這份值得先做

六輪驗收長出八個 Registry 欄位需求。這一份是其中**三個**
(`unit`、`vector_reference_frame`、`crs`)在**一個資料來源上的具體實作**,
而且:

* 不需要新的資料來源
* 不需要新的擷取管線
* 上游的值本來就在,只是沒被讀
* 改動集中在兩個檔案加一個測試檔

**如果連這一個最乾淨的來源都補不起來,那八個欄位就只是文件。**
