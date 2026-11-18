# R2 · 事件分類契約與三面板查詢契約

> 2026-11-16 · 依 GPT 當日裁示 R2。**規格與契約程式已寫、測試已過、未部署、未接上任何面板。**
> 產物:`cloudflare/data/event-taxonomy.json`、`cloudflare/src/pcs/event-taxonomy.js`、
> `cloudflare/test/event-taxonomy.test.js`(10 測試)

## GPT 的要求

> **不得將前端六種主題與後端六種 event_type 硬做一對一映射。**
> 建議建立 Event Taxonomy Mapping,將「事件類型」「觀測主題」「異常判定」拆成獨立欄位。
>
> 三個面板使用一致的國家識別、來源狀態、時間語意及查詢契約。
> **零筆資料、來源故障、尚未擷取與不支援必須可區分。**

---

## 一、現況:五套詞彙,各自回答不同問題

| 在哪 | 詞彙 |
|---|---|
| 人口面板晶片 | POPULATION / GATHERING / TRANSPORT / URBAN / EVENT / ANOMALY |
| 大型聚集紀錄 | POLITICAL / CIVIC / FESTIVAL / MUSIC / SPORTS / OTHER |
| 事件串流選單 | Earth system / Climate / Astronomy / Satellite / Research(**寫死在 HTML**) |
| D1 `category` | earth_system(52,820)/ civilization(1)/ climate(1) |
| D1 `event_type` | other(37,957)/ flood / heatwave / cyclone / wildfire / earthquake / drought / volcano |

**它們不是同一個軸的不同說法,是不同的軸。** 硬做一對一會逼出
「SPORTS 算不算 ANOMALY」這種沒有人在問的問題。

---

## 二、根因:71.9% 的 `other` 不是缺資料,是沒抽取

```js
function classifyAlert(event) {
  if (text.includes("heat"))  return "heatwave";
  if (text.includes("flood")) return "flood";
  if (text.includes("fire"))  return "wildfire";
  if (text.includes("hurricane")||text.includes("cyclone")||text.includes("typhoon")) return "cyclone";
  return "other";
}
```

**來源的 `properties.event` 有 72 種值,而這個函式只認得四個關鍵字。**

```
NOAA 標題可解析成來源事件類型   52,642 / 52,735 = 99.8%
相異類型                        72 種
最大的五種  Small Craft Advisory 18,250 · Gale Warning 4,341
            Special Weather Statement 3,391 · Severe Thunderstorm Warning 1,912 · Wind Advisory 841
```

### 還有一個欄位被放錯地方

```js
why_it_matters: p.severity || null,
```

CAP 的 `severity`(Extreme/Severe/Moderate/Minor/Unknown)被存進
`why_it_matters` —— 一個給人看的自由說明欄位。

**所以畫面上那個「WHY PCS FLAGGED IT: Minor」,
顯示的是來源的嚴重度,卻掛在一個宣稱「PCS 為何標記它」的標題下。
PCS 沒有做那個判斷。**

---

## 三、契約:四個軸,互相獨立

| 軸 | 意義 | 證據等級 | 現況 |
|---|---|---|---|
| `source_event_type` | **來源自己叫它什麼**。事實,永不推定 | `SOURCE_DECLARED` | **被丟棄**(只經過 classifyAlert) |
| `phenomenon` | PCS 的物理現象詞彙 | `INFERRED_FROM_SOURCE_EVENT_NAME` | 四個關鍵字 |
| `observation_domain` | 屬於哪個觀測領域 | `PCS_ASSIGNED_PER_INGESTER` | 寫死 |
| `alert_level` | **來源說它多嚴重**。不是 PCS 的判斷 | `SOURCE_DECLARED` | 存進 `why_it_matters` |
| `anomaly` | 相對基準是否異常 | `NOT_PRESENT` | **任何地方都沒有這個欄位** |

### 三條硬規則(有測試強制)

1. **名稱沒說現象的,就沒有現象。**
   `Special Weather Statement`(3,391 筆)回空陣列 + `UNMAPPED_PENDING_REVIEW`,
   **不回 `other`** —— `other` 讀起來像一個分類,它其實是分類的缺席。
2. **一個事件可以有多個現象。**
   `Coastal Flood Advisory` → `["flood","marine"]`。
   逼它只能有一個,就會對其中一個說謊。
3. **`anomaly` 回 `NOT_SUPPORTED`,不回 `false`。**
   回 `false` 等於 PCS 做了一個它沒做的判定。
   **ANOMALY 那個晶片在現有資料下永遠不可能有內容** —— 這是事實,不是 bug。

### 現象軸的覆蓋

```
72 種來源類型  →  提議映射 59 種 / 48,898 筆 = 92.9%
                  未映射   13 種 /  3,744 筆 = 7.1%
```

**未映射清單(等裁示,不自己補):**

| 類型 | 筆數 | 為什麼沒映射 |
|---|---:|---|
| Special Weather Statement | 3,391 | 名稱沒有說任何現象 |
| Hazardous Seas Warning | 174 | 同上 |
| Tropical Cyclone Local Statement | 69 | 同上 |
| Dense Smoke Advisory | 45 | 同上 |
| Heavy Freezing Spray Warning | 33 | 同上 |
| Fire Warning | 4 | 規則要求 `fire weather`/`red flag`,未放寬到單字 `fire` |
| Extreme Wind Warning | 3 | 規則要求 `high wind`/`wind advisory`,未放寬 |
| 其餘 6 種 | 25 | |

**整份 `event-taxonomy.json` 的 `status` 是 `PROPOSED_AWAITING_APPROVAL`,
每一筆映射都是 `PROPOSED`,核准前不得當成已定。**

---

## 四、三面板查詢契約

三個面板**問不同的問題,但必須用同一套識別與狀態**。

### 共用的查詢參數

| 參數 | 值域 | 說明 |
|---|---|---|
| `country` | ISO 3166-1 alpha-2 或 `all` | **R1 的 canonical ID**,不是原始字串 |
| `regional_profile` | 21 個矩形之一或 `all` | 與 `country` **分開**,不互相冒充 |
| `source_event_type` | 來源自己的值 | 事實軸,直接可查 |
| `phenomenon` | PCS 現象詞彙 | 多值,`any` 語意 |
| `observation_domain` | earth_system / climate / civilization | |
| `alert_level` | 來源宣告的 severity | 非 PCS 判斷 |
| `window_start` / `window_end` | UTC 半開區間 | |
| `time_basis` | `published` / `received` / `onset` | **必須指定是哪個時間**,見下 |

### 時間語意(四個,不得混用)

```
t_onset      來源宣告的生效/開始時刻,可為未來   ← 26.8% 的 NOAA 列在入庫時仍是未來
t_published  來源發布時刻
t_received   PCS 寫入時刻
t_updated    PCS 最後更新時刻
```

**沒有 `t_event`(實際發生時刻)。任何面板都不得宣稱有。**

### 國家歸屬與矩形命中是兩種關聯

```
COUNTRY_MEMBERSHIP    來源的國家宣告,經 R1 對照表轉成 canonical ID
SPATIAL_INTERSECTION  座標落在某個 REGIONAL_PROFILE 矩形內
```

**一個事件落在某個矩形內,不代表它在該矩形涵蓋的每個國家內。**
(GPT:不要用 bounding box 取代國界。)

### 每個面板回答什麼

| 面板 | 必須回答 | 主要用的軸 |
|---|---|---|
| **Population / Large-scale Events** | 哪裡、何時、什麼、規模、來源 | country · source_event_type · 時間 |
| **PCS Analysis / Alert Explanation** | 哪些觀測或警報支持這項描述、有哪些限制 | alert_level · 證據等級 · 時間語意 |
| **Event Interpretation Workspace** | 如何分類、比對、追蹤、提出待驗證解釋 | 四個軸全部 + 資料狀態 |

### 空結果的四種狀態(必須可區分)

```
HAS_DATA              有資料
ZERO_IN_SCOPE         查過了,這個範圍內真的沒有
SOURCE_UNAVAILABLE    連接器故障            ← ACLED 現在就是這個
NOT_INGESTED          從來沒擷取過
NOT_SUPPORTED         這個來源回答不了這個軸  ← ANOMALY 軸永遠是這個
```

**ACLED 壞掉時,PARADE 不得顯示成「沒有遊行發生」。**
這一條有測試強制。

---

## 五、回歸測試(10 項,全過)

| | 鎖住什麼 |
|---|---|
| T1 | 名稱沒說現象 → 空陣列,**不是 `other`** |
| T2 | 一個事件可以多現象(coastal flood = flood + marine) |
| T3 | 現象永遠標 `INFERRED`,不得標成宣告 |
| T4 | 未知的來源類型 → `UNKNOWN_SOURCE_EVENT_TYPE`,不是空 |
| T5 | severity 是來源宣告;標題後綴只是次要訊號;`pcs_judgement` 保持 null |
| T6 | 來源沒給 severity,**不得從標題取得一個** |
| T7 | `anomaly` 回 `NOT_SUPPORTED`,**不回 `false`** |
| T8 | 四種空狀態彼此不相等;**故障 ≠ 零筆** |
| T9 | 四個軸互相獨立,且不共用同一個證據等級 |
| T10 | 整份分類表是 `PROPOSED`;未映射清單**不得為空** |

**T1、T7、T8 是硬性的** —— 它們擋的不是計算錯誤,是把不知道說成知道。

```
cloudflare  371 測試 · fail 0
```

---

## 六、沒有做的 / 等核准

* **沒有接上任何面板。** 契約程式是純函式,沒有被 `routes.js` 消費。
* **沒有改 `classifyAlert()`** —— 改它會改變 52,735 列既有資料的 `event_type` 語意。
* **沒有動 `why_it_matters`** —— 那是既有消費端在讀的欄位。
* 13 種未映射的現象,等裁示。
* 前端晶片要換成哪一軸、或要不要保留,**是會動到線上畫面的決定,等你按。**

## 七、R2 之後

| | |
|---|---|
| **R3** | ACLED OAuth 獨立診斷(GPT:不得以其他來源冒充) |
| **LI-P02** | 四個資訊殘差,**排在 R1/R2 資料語意穩定之後** |
