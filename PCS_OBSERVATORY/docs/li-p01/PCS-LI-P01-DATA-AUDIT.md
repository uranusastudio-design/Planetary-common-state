# PCS–LI–P01 · 事件資料管道驗收

> 2026-11-16 · **唯讀。** 沒有改任何程式、沒有部署、沒有碰正式資料庫結構。
> 全部數字取自正式 D1 與正式 Worker 端點,查詢時間 06:38–06:55 UTC。
> 畫面上的 3,837 與 20 筆只當待核對參考,未被當成已驗證筆數。

## 一句話回答五個問題

| | 問題 | 答案 |
|---|---|---|
| 1 | 事件資料真的持續進入後端嗎? | **部分是。** 兩條主線持續,一條斷,兩條靜止但正確 |
| 2 | 區域與事件分類正確嗎? | **否。** 區域沒有標準化,畫面分類晶片有五個是空的 |
| 3 | 哪些來源已驗證 | 見下表。ACLED **FAIL**,TDX **PARTIAL** |
| 4 | L_I 四個觀測量能算嗎? | **一個可算、一個部分、兩個不可算**,見第六節 |
| 5 | 還缺什麼 | 時間語意分離、區域 ID、歷史基準,見第七節 |

---

## 二、A1 · 來源與資料管道

**兩條完全不同的管道,前端把它們畫在同一個面板裡。**

```
管道 A(D1)      NOAA / GDACS / USGS  →  排程擷取  →  pcs_events 表  →  /api/events
管道 B(KV)      Ticketmaster / GDELT / ACLED / TDX / 人工登錄
                 →  每小時 cron  →  KV 快取  →  /api/mass-gatherings(讀時合併)
```

### 逐一驗收

| 來源 | 管道 | 筆數 | 最後寫入 | 判定 |
|---|---|---:|---|---|
| **NOAA National Weather Service** | D1 | 52,735 | **0.6 小時前** | **PASS** |
| **Ticketmaster Discovery API** | KV | 200 | **06:00:45Z(38 分前)** | **PASS** |
| **GDELT 2.0** | KV | 3,134 | 06:00:45Z | **PASS** |
| **ACLED** | KV | **0** | — | **FAIL** `ACLED_OAUTH_UPSTREAM_ERROR` |
| **TDX(人類移動)** | KV | 418 | 06:00:45Z | **PARTIAL** `status: STALE` |
| **USGS Earthquake** | D1 | 36 | 168.6 小時前 | **PASS(見下)** |
| **GDACS** | D1 | 49 | 90.6 小時前 | **NOT YET VERIFIED** |
| 人工登錄(curated) | KV | 0 | — | 空,非故障 |

### USGS 七天沒資料不是故障

PCS 接的是 **`significant_day.geojson`** —— USGS 的「重大事件」精選饋送,不是全部地震。
實測上游:**過去一週 M4.5+ 有 116 筆,M6.0+ 是 0 筆。**
所以七天沒有新列,是上游真的沒有重大事件。**PASS。**

### GDACS 無法在單次觀察內判定

90.6 小時沒有新列。GDACS 只在災害達到警報等級時發布,
**我沒有辦法在一次觀察裡分辨「沒有災害」與「擷取停了」。**
依規則標 **NOT YET VERIFIED**,不宣稱持續同步。

### 最後成功同步時間:部分可追蹤

`pcs_scheduled_runs` 有紀錄:

```
0 */6 * * *    461 次   最後 2026-11-16T06:01:56  (0.7h 前)
45 23 * * *    116 次   最後 2026-11-15T23:47:00  (7.0h 前)
15 0 * * *      21 次   最後 2026-11-16T00:20:08  (6.4h 前)
30 1 * * 1      14 次   最後 2026-11-15T01:31:37  (29.2h 前,週排程)
*/15 * * * *   102 次   最後 2026-08-31           ← 已退役,wrangler.toml 裡沒有了
狀態:completed 704 · failed 10
```

**但每小時那條 cron(`0 * * * *`)沒有任何執行紀錄。**
`index.js:641` 在它命中時提早分支,沒有走到寫入 `pcs_scheduled_runs` 的那一段。
而那條 cron 正是餵 Ticketmaster / GDELT / ACLED / TDX 的那一條。

**後果:管道 B 的四個來源沒有可查的同步紀錄。**
目前只能靠各自快取裡的 `retrieved_at` 間接證明它跑過。

---

## 三、A2 · 區域與地理

### 問題 1 · 沒有標準化規則 —— **FAIL**

`/api/mass-gatherings` 的 3,334 筆裡有 **175 個相異的國家字串**,而且格式混用:

```
US · IN · UK · NI · IS · FR · CH · IR          ← GDELT,ISO-2 風格
New Zealand · United States Of America          ← Ticketmaster,完整名稱
```

`UK` 不是 ISO-3166-1 alpha-2(應為 `GB`);`NI` 在該標準裡是尼加拉瓜,
但 GDELT 的脈絡下也可能指北愛爾蘭 —— **沒有任何地方記錄它採用哪一套。**

### 問題 2 · `ALL REGIONS` 不對應任何後端區域資料 —— **FAIL**

前端 `app.js:6239`:

```js
if (region !== "all" && (row.region || row.country || "") !== region) return false;
```

選項由 `replaceFilterOptions()` 從**收到的原始字串**去重產生。
所以那個下拉選單就是那 175 個混格式字串,**不是區域分類**。
切換後確實只顯示該字串的事件,**但「美國」會散在 `US` 與
`United States Of America` 兩個選項裡,互相看不到對方。**

### 問題 3 · PCS 已經有第二套區域詞彙

`src/regional.js` 的 `REGIONAL_PROFILES` 有 21 個帶 bounding box 的區域,
`/api/regional/observation` 與證據探索器都在用。
**兩套區域詞彙並存,彼此不相通。**

### 問題 4 · 地理欄位缺漏(不是解析錯誤)

| 來源 | 無座標 | 無城市 | 無國家 |
|---|---:|---:|---:|
| GDELT | 0 | **3,134(全部)** | 0 |
| Ticketmaster | 21 | 20 | 20 |

`pcs_events` 那邊更極端:**52,822 筆裡 52,739 筆沒有座標**(99.84%)。
NOAA 的 `region` 是郡名/海域名串成的自由文字,**不是幾何**。

畫面上的 `DATA PENDING` 對應的是**來源沒有給城市**,
不是前端解析失敗 —— 這一點與猜測相反,已查證。

---

## 四、A3 · 事件分類

### 好的部分:來源分類有分開保存 —— **PASS**

```
event_type      PCS 分類   POLITICAL 2,887 · CIVIC 259 · OTHER 138 · FESTIVAL 42 · MUSIC 6 · SPORTS 2
event_subtype   來源分類   CAMEO 141 / CAMEO 145 / CAMEO 140 / Miscellaneous …
```

兩者分開,沒有互相覆蓋。

### 壞的部分:畫面上的七個晶片有五個永遠是空的 —— **FAIL**

`app.js` 的 `populationEventKind()`:

```js
if (row.record_type === "mobility") return "transport";
if (category.includes("population")) return "population";
if (category.includes("transport")) return "transport";
if (category.includes("urban"))      return "urban";
if (category.includes("anomaly"))    return "anomaly";
if (category.includes("event"))      return "event";
return "gathering";                                    // ← 其餘全部落這裡
```

它比對的是 `category`(CAMEO 代碼或 Ticketmaster 分類名)。
**沒有任何一筆的 category 含有 population / urban / anomaly / event 字樣**,
所以 POPULATION / URBAN / ANOMALY / EVENT 四個晶片對事件列永遠篩不出東西,
TRANSPORT 只對 TDX 的移動紀錄有效,**其餘 3,334 筆全部歸到 GATHERING。**

**畫面上的分類詞彙(POPULATION/GATHERING/TRANSPORT/URBAN/EVENT/ANOMALY)
與後端的 `event_type`(POLITICAL/CIVIC/FESTIVAL/MUSIC/SPORTS/OTHER)是兩套不同的詞彙,
而且沒有定義過映射。**

### GPT 點名的兩個陷阱:後端都做對了 —— **PASS**

```js
start_time: localStart(event)   // 取自 dates.start,不是 onsale
attendance: null                // 未知就是 null
```

`status: "onsale"` 是另一個欄位,畫面也標著 `STATUS`,沒有混用。
畫面的 `Attendance UNKNOWN` 來自 `populationEventScale()`,**不是 0**。

**我一度誤判:** 我先看到四筆 Ticketmaster 的 `start_time` 都是
`2026-11-16T06:30:00Z`,判斷是被擷取時間覆蓋。**那是抽樣巧合** ——
奧克蘭 19:30 NZDT 與拉斯維加斯 22:30 PST 在 UTC 下確實同一刻。
實際分布是分散的(10:00Z×24、15:00Z×15、14:00Z×14…)。**收回該判斷。**

### 真正的時間問題在 NOAA —— **這一項影響 L_I**

抽樣四筆最新的:

```
Dense Fog Advisory     published 2026-11-15T20:41-07:00   observed 2026-11-15T20:41-07:00
Winter Storm Watch     published 2026-11-15T19:32-08:00   observed 2026-11-18T04:00-08:00  ← 未來
```

全表統計:

```
observed_event_time 晚於 created_at(入庫時仍在未來)   14,125 筆 = 26.8%
observed_event_time 早於或等於 created_at              38,609 筆
published_at 晚於 created_at                               415 筆
```

**對 26.8% 的 NOAA 列來說,`observed_event_time` 不是觀測時間,
是警報宣告的生效/開始時刻,而且在入庫當下還沒發生。**

---

## 五、A4 · 重複與版本

```
pcs_events 總列數            52,822
相異 id                      52,822       ← 沒有完全重複的列
相異 source_url                 122       ← URL 是饋送位址,不是單筆識別
NOAA 列數                    52,735
NOAA 相異警報基底(去版本)   24,511       ← 平均每則警報 2.15 列
```

NOAA 的 id 形如 `noaa-urn:oid:2.49.0.1.840.0.<sha1>.<part>.<version>`,
**同一則警報的更新會以新的版本號另存一列。**

**這是 `U_I`(更新率)唯一現成的原始素材。** 但目前沒有任何欄位
把「這是第 N 版」解析出來,也沒有保存版本之間的差異。

**我在這裡也錯過一次:** 我先用 `substr(id,1,58)` 分組,得到「同一警報 70 版」。
那是把雜湊切斷造成的假象。用 `rtrim(id,'0123456789.')` 重算才是 24,511。

---

## 六、L_I 四個觀測量目前能不能算

| | 觀測量 | 能算嗎 | 擋住的是什麼 |
|---|---|---|---|
| **B1** | `D_I` 資訊延遲 | **部分** | 只有「入庫 − 發布」可算;「入庫 − 事件發生」對 26.8% 的 NOAA 列會是負數,因為那個欄位是未來的生效時刻 |
| **B2** | `C_I` 完整率 | **可算** | 欄位齊備度查得到,但**必要欄位清單尚未定義**,分母沒有依據 |
| **B3** | `U_I` 更新率 | **部分** | NOAA 有版本可數;KV 那四個來源每小時整批覆寫,**無法分辨有效更新與重抓** |
| **B4** | `A_I` 來源分歧 | **不可算** | 沒有任何兩個來源描述同一事件的同一物理量。GDELT 與 Ticketmaster 不重疊;NOAA 與 GDACS 沒有共用事件識別 |

`z_I` 標準化殘差 **全部 UNAVAILABLE** —— 沒有任何歷史基準 `μ_I,k` 與尺度 `s_I,k` 存在。

---

## 七、建立第一階段 L_I 還缺什麼

1. **時間語意分離**(擋住 B1)
   目前一個 `observed_event_time` 同時承載「已觀測到的事件時刻」與
   「警報宣告的未來生效時刻」。必須拆開,否則延遲是負數。
2. **必要欄位清單**(擋住 B2)
   依來源與事件類型事先定義,且不得事後更動。
3. **有效更新的判準與版本保存**(擋住 B3)
   KV 整批覆寫沒有保留前一版,無法分辨內容變更與重抓。
4. **可比較的來源配對**(擋住 B4)
   現況零組。需要先有跨來源的事件識別,才談得上分歧。
5. **歷史基準**(擋住 z_I)
   `μ_I,k` / `s_I,k` 需要按區域與事件類型累積,目前一筆都沒有。
6. **每小時 cron 的執行紀錄**(影響整個 A4 的可驗證性)
   管道 B 的四個來源目前沒有可查的同步紀錄。

---

## 八、判定總表

| 項目 | 判定 |
|---|---|
| A1 NOAA → D1 | **PASS** |
| A1 Ticketmaster → KV | **PASS** |
| A1 GDELT → KV | **PASS** |
| A1 ACLED → KV | **FAIL**(OAuth 上游錯誤,PARADE 分類因此 BROKEN_PIPELINE) |
| A1 TDX → KV | **PARTIAL**(STALE) |
| A1 USGS → D1 | **PASS**(上游七天確實無重大事件,已實測) |
| A1 GDACS → D1 | **NOT YET VERIFIED** |
| A2 地理標準化 | **FAIL**(175 個混格式字串) |
| A2 `ALL REGIONS` 對應後端 | **FAIL**(字串比對,非區域分類) |
| A2 `DATA PENDING` 語意 | **PASS**(確為來源缺值,非解析錯誤) |
| A3 來源分類分開保存 | **PASS** |
| A3 畫面分類晶片 | **FAIL**(七個裡五個對事件永遠為空) |
| A3 onsale 未被當成事件時間 | **PASS** |
| A3 未知參與人數未被當成零 | **PASS** |
| A3 NOAA 時間語意 | **FAIL**(26.8% 的「觀測時間」在未來) |
| A4 重複事件 | **PASS**(無完全重複列) |
| A4 版本保存 | **PARTIAL**(NOAA 有版本號,無差異紀錄;KV 無版本) |
| A4 最後同步時間可追蹤 | **PARTIAL**(每小時 cron 無紀錄) |
| A4 前端資料來自真實後端 | **PASS**(已對正式端點逐一核對) |

**沒有任何一項是靠前端顯示 CONNECTED 判定的。**
