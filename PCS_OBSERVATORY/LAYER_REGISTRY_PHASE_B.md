# Layer Registry · Phase B · 對照表

> 2026-11-04 · **唯讀**,沒有改任何執行期程式,沒有部署。
> 依 GPT 2026-11-03 核准的範圍:建立身份與關聯對照,先不實作守衛。
>
> 資料檔 [`layer-registry-correspondence.json`](layer-registry-correspondence.json)
> 由 [`layer-registry-correspondence.gen.mjs`](layer-registry-correspondence.gen.mjs) 產生,可重跑。

## 結果:四組數字全部對上,零個無法解釋

原本的問題是「33 / 25 / 16 / 9 對不起來,而且沒有東西會在它們分叉時出聲」。
查完之後,**它們本來就不該相等,而且每一筆都有著落。**

### 25 個前端控制項 = 13 + 12

```js
const weatherCapabilityIds = new Set(["clouds","rain","temperature","wind"]);
const earthScienceLayers = layers.filter(l => !weatherCapabilityIds.has(l.id));
```

* **13 個寫死在 `index.html`** —— 與 `WEATHER_LAYER_CONFIG`(11)
  加 `REGIONAL_LAYER_CONFIG`(2)完全吻合。
* **12 個由 `/api/layers` 產生** —— 16 個來源扣掉那 4 個已經有寫死控制項的。

16 − 4 = 12,12 + 13 = 25。**數字沒有剩下。**

### 33 筆舊驗收紀錄 = 25 + 5 + 3

| | 筆數 | |
|---|---|---|
| 對應今日的控制項 | 25 | |
| 程式標記圖層 | 5 | `visitor-locations` · `visitor-heat` · `visitor-network` · `user-location` · `moon-landing-sites` |
| 判定不以圖層實作 | 3 | `nasa-smap` · `alerts-hazards` · `coastal-sea-surface-temperature`(由 `regional-coastal` 提供) |

那 5 個程式標記圖層**不是過期的紀錄** —— 它們在 `app.js` 裡都還在,只是沒有
勾選框,是程式直接畫上去的覆蓋層。我一開始把它們歸進「對不上」,那是分類
錯誤,不是系統有問題。

**2026-09-05 之後新增的只有一個:`air-quality-composition`。**

### 控制項為什麼會是灰的 —— 規則查到了

```js
checkbox.disabled = !config || blocked;
blocked = ["AUTH_REQUIRED","ERROR","UNAVAILABLE","METADATA_ONLY"].includes(layer.runtime_status);
```

2026-11-03 實測灰掉的 5 個(`sea-level`、`air-quality-composition`、
`shipping`、`aviation`、`satellite-observations`)**全部是
`cesium_renderer_available: false`**,也就是 `!config` 這一支成立。

`blockedStatuses` 那一支今天**沒有單獨生效過**。先前我說「UI 沒有假裝」是對的,
但當時我不知道是哪一條規則讓它不假裝 —— 現在知道了,而且它是可推導的,
不是巧合。

### 9 個 Deep Space 圖層

它們是 `vendored_asset`,不打 API,16 筆後端來源與它們無關。詳見
[LAYER_REGISTRY_PHASE_B_DEEP_SPACE.md](LAYER_REGISTRY_PHASE_B_DEEP_SPACE.md)。

---

## 對照表的 42 筆

```
live_provider        25    有控制項、吃即時 provider
programmatic_marker   5    無控制項,app.js 直接畫
not_a_layer           3    判定不以圖層實作
vendored_asset        9    Deep Space,吃版控內的靜態資產
```

每一筆記的是:執行期 id、來源類型、控制項從哪來、對應的後端來源 id、
是否被 `/api/layers` 涵蓋、2026-09-05 的驗收結論。

**這張表只記對應關係。** 它不定義狀態機、不發佈給執行期讀取、不取代任何
現有登記表 —— 那些是 Phase C 的事。

---

## 一個還沒做的事:ID 從來沒有被配發過

`PCS_DATA_REGISTRY/DATA_SOURCE_SCHEMA.md` 的第一個欄位寫著:

> Dataset ID — Stable identifier assigned by the PCS registry.

**但沒有任何東西發過那個 ID。** 那份登記表 208 行,全部是
「Potential Dataset」「Potential Providers」「Future PCS Variables」——
它記的是 PCS 可能會用什麼,跟跑著的系統沒有一條線相連。
`PCS_VARIABLE_REGISTRY` 的 20 個領域目錄也一樣。

所以目前這張對照表用的是**既有的執行期識別碼**(`global-temperature`、
`sentinel-ndvi`、`laniakea-layer` …),不是新發的 ID。

要不要真的開始配發 ID、把規劃側與執行側接起來,是一個比對照表大的決定,
**本輪不做**,留給 Alvin 與 GPT 裁示。

---

## Phase C 的驗收計畫(規格,未實作)

一個測試,三個斷言:

1. **產生規則不變** —— 從 `index.html` 數出的寫死控制項數、從 `app.js`
   讀出的 `weatherCapabilityIds`,與對照表記的 13 / 4 相符。
2. **沒有孤兒** —— 對照表裡每一筆 `live_provider` 都能在 `/api/layers`
   或靜態 config 找到來源;每一個來源都能找到對應的控制項或明確的不對應理由。
3. **Deep Space 的筆數合約仍然成立** —— 16 個寫死的筆數斷言對照磁碟資產,
   全數相符(2026-11-04 實測 16/16)。

第 1、3 項離線可跑;第 2 項需要一次 `/api/layers` 的唯讀取得。

### 建議的狀態詞彙(GPT 2026-11-03 訂,本輪未實作)

```
AVAILABLE · DEGRADED · DELAYED · UNAVAILABLE · INTENTIONALLY_DISABLED
```

加上一條這次盤點長出來的要求:**`sourceClass` 必須是獨立欄位**。
`live_provider` 與 `vendored_asset` 的狀態語意不同,共用一組詞彙就會重蹈
`DELAYED` 同時蓋住「provider 還沒發新的」與「我們沒抓到」的覆轍。

---

## 我在這一輪犯的一個分類錯

把 5 個程式標記圖層報成「舊紀錄對不上」。它們一直都在,只是我用「有沒有
勾選框」當成「是不是圖層」。

**控制項的有無,不等於圖層的有無** —— 這正是對照表要有 `control.present`
與 `sourceClass` 兩個獨立欄位的理由。錯誤本身變成了設計的依據。
