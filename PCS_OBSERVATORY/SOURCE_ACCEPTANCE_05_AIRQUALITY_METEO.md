# 逐來源科學驗收 · 第 5 組 · 空氣品質 × 氣象條件(P1-E)

> 2026-11-05 · **唯讀**。沒有改 production、沒有部署、沒有動 Deep Space 凍結資產。
> 判準:GPT 2026-11-04 的四軸,與 P1-E 的必要條件
> 「污染物種類、測站位置、時間及測量高度」。

## 結論

| | DATA | GEOMETRY | MAPPING | ANALYSIS (P1-E) |
|---|---|---|---|---|
| `air-quality-composition` | **PASS** | **PASS** | **PASS** | **BLOCKED** |
| 氣象側(`temperature`/`wind`/`rain`/`clouds`) | **BLOCKED** | PASS | PASS | **BLOCKED** |

**擋住的原因跟前面四組都不同:兩邊是不同種類的東西。**
空氣品質是 **8 個有數值的點**,氣象是 **4 張沒有數值的圖**。
8 個點對不上 4 張圖 —— 這不是對齊問題,是沒有東西可以對齊。

---

## `air-quality-composition` 其實做得很好

它在第 1 輪盤點時被我歸進「刻意沒接」,那個歸類是對的,但當時我沒看到
它**有真實數值**:

```
data_state    MODELLED_FORECAST
provider      Open-Meteo / CAMS
dataset       CAMS European and global air-quality model blend
variables     pm2_5, ozone        單位 μg/m³
sample_count  8
observation   2026-11-04T16:00:00Z(全部 8 點同一時刻)
```

八個宣告過的取樣點與當時的值:

| 位置 | PM2.5 | 臭氧 |
|---|---|---|
| 25.0, 121.6(台北) | 49.7 | 31 |
| 35.7, 139.7(東京) | 11.8 | 45 |
| 51.5, −0.1(倫敦) | 6.6 | 49 |
| −33.9, 151.2(雪梨) | 4.8 | 36 |
| 40.7, −74.0(紐約) | 16.8 | 51 |
| −23.6, −46.6(聖保羅) | 14.1 | **228** |
| 1.4, 103.8(新加坡) | 8.2 | 67 |
| −1.3, 36.8(奈洛比) | 11.3 | 54 |

它的誠實程度是目前最高的幾個之一:

> `coverage_limitation`:CAMS values are **modelled forecasts** at declared
> sample locations, **not in-situ global observations**.
>
> `failure_reason`:The adapter supplies traceable CAMS model samples for
> readiness; **no observation raster renderer is claimed**.
>
> `uncertainty`:Model uncertainty and local representativeness are
> **not quantified by PCS**.

**三句話分別交代了:這是模式不是觀測、不宣稱有觀測網格、不確定度沒有量化。**
這正是 GPT 要的那種宣告。

### 聖保羅的 228 μg/m³ 值得看一眼

其他七點的臭氧在 31–67 μg/m³,聖保羅是 **228**,高出 3–4 倍。
CAMS 的預報出現這種值不是不可能,但這是我在這批數字裡唯一想標起來的一筆。
**我沒有判定它錯** —— 只是如果之後要拿這組做分析,這一點應該先被看過。

---

## GPT 的四個條件

| 條件 | 結果 |
|---|---|
| 污染物種類 | **滿足** —— `pm2_5`、`ozone`,單位 μg/m³ 都在 |
| 測站位置 | **滿足,但名字要改** —— 見下 |
| 時間 | **半滿足** —— 有時刻,但 `time_series_available: false` |
| 測量高度 | **不滿足** —— 完全沒有宣告 |

### 「測站」其實不是測站

端點請求的座標與回傳的座標不一樣:

```
請求   latitude=25.03   longitude=121.56
回傳   latitude=25      longitude=121.600006
```

模式把取樣點**吸附到自己最近的格點**上,差了約 0.03–0.04 度(數公里)。

所以這八個點是**模式格點取樣**,不是觀測站。`spatial_resolution` 寫得很對:

> eight declared representative locations; **not a global observation grid**

但 GPT 的條件寫的是「測站位置」—— 這一條要以「模式取樣點」通過,
不能以「測站」通過。**差別在於:測站有儀器與場址誤差,格點取樣有
模式誤差與代表性誤差,兩者的不確定度來源完全不同。**

### 測量高度:又一次

跟 P1-D 的 `temperature` 完全一樣的缺口。污染物濃度隨高度變化很大,
而 PCS 沒有任何欄位說這是地面、2 公尺、還是模式最低層。

**這是連續第二組在同一個地方卡住,所以它不是個案,是缺一個欄位。**

---

## 氣象側:P1-D 已經證明過

`temperature`、`wind`、`rain`、`clouds` 四層都是 OpenWeather 的 PNG 圖磚:
`value: null`、`unit: null`、`time_series_available: false`、
`temporal_resolution: "provider current map"`。

要把 8 個點的 PM2.5 跟一張風場的圖放在一起算相關性,
**必須先能從那張圖取出那 8 個位置的風速值** —— 而那正是圖磚做不到的事。

---

## 這一組對 Registry 的追加需求

1. **`measurement_height` 欄位。** P1-D 與 P1-E 連續兩組卡在這裡。
2. **取樣點要與測站分開。** `sample_point`(模式格點)vs `station`
   (實體測站)不是同一種幾何,不確定度來源不同。
3. **`value` 欄位現在裝著四種不同的東西** —— 見清單文件。

---

## 下一組

**P1-F:海平面 × 海溫。** 已知問題:`marine-sea-level` 的 `valid_time`
停在 **2026-05-15**(約 6 個月前),而它在正式站上是可勾選、未停用的。
另外 `/api/layers` 裡還有一個 `sea-level`(NOAA 全球平均,`METADATA_ONLY`),
所以那一組要先決定用哪一個「海平面」。
