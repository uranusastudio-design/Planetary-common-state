# 面板上還沒接通的那幾格 · 為什麼 · 2026-11-06

> 唯讀診斷。沒有改任何程式、沒有部署。
> 證據:正式 Worker `/api/domain-readiness`、`/api/residual-readiness`、
> `planetarycommonstate.org` 上的引擎檔,以及這個分支的原始碼。

## 一句話

**那幾格裡只有兩格是真的沒有資料。其他全部是接線問題 ——
而最大的一個是:`PCS_ENGINE/` 裡沒有程式。**

---

## 一 · SPACE UNAVAILABLE —— 它沒有斷,是前端對不到它

後端現在說:

```
space_environment   connected 1/1
noaa-swpc           ingestion_connected: YES   status: live
                    observation_time: 2026-11-06T11:22:34Z   ← 今天
```

**資料是活的。** 畫面說 UNAVAILABLE 是兩個原因疊在一起。

### 原因 1 · 引擎檔說它是 "Planned",而程式沒有這個分支

```
PCS_ENGINE/output/latest_state.json   (2026-09-02)
  Space Environment: "Planned"
```

`pcs-domain-map.js:resolveDomainStatus()` 只認
connected / partial / waiting / delayed,
**`Planned` 四個 `some()` 全不中,落到最後一行 `return "UNAVAILABLE"`。**

### 原因 2 · 即時資料本來該蓋掉它,但永遠蓋不到

`pcs-analysis-core.js:224` 的對應規則:

```js
const pcsD = PCS_DOMAINS.find((d) =>
  d.id === domain.id || d.engineIds.some((eid) => eid.toLowerCase() === domain.id.toLowerCase()));
```

`engineIds` 是為**引擎檔**寫的 —— Title Case 加空格(`"Space Environment"`)。
但這裡拿去對的是 **API 的 snake_case**(`space_environment`)。

```
"space environment"  ===  "space_environment"   →   false
```

我把這條規則拿真實的 API domain id 跑過一遍:

```
atmosphere              -> atmosphere          ✓
ocean                   -> ocean               ✓
cryosphere              -> cryosphere          ✓
biosphere               -> biosphere           ✓
hydrology               -> land                ✓
geosphere               -> land                ✓
energy                  -> human_activity      ✓
infrastructure          -> human_activity      ✓
human_system            -> **對不到**
food                    -> **對不到**
space_environment       -> **對不到**
planetary_common_state  -> **對不到**
```

**七個節點裡,SPACE 是唯一一個沒有任何 API domain 對得到的。**
所以它永遠停在引擎檔那個兩個月前的 `"Planned"`。

### 同一條規則下的另外兩個問題

**`human_system` 與 `food` 也對不到。** 但它們的節點被兄弟蓋掉了,
所以看不出來 —— HUMAN ACTIVITY 收到的是 energy 與 infrastructure,
BIOSPHERE 收到的是 biosphere。**`human_system`(3/3)與 `food`(2/2)
的狀態從來沒有進過畫面。**

**而且那個迴圈是後寫覆蓋,不是彙總:**

```js
domains.forEach((domain) => { … newStatus[pcsD.id] = status; });
```

LAND 最後顯示的是 geosphere(hydrology 被蓋掉),
HUMAN ACTIVITY 顯示的是 infrastructure(energy 被蓋掉)。
**一個節點標 LIVE,只代表排在最後那一個 API domain 是 LIVE。**

---

## 二 · Observations PARTIAL (13/24) —— 少的 11 個是誰

```
total 24 · endpoints_reachable 21 · ingestion_connected 13 · probe_only 11
```

**有擷取路徑的 13 個:**
noaa-nws-alerts、openweather-maps、modis-ndvi、nasa-gibs、nsidc-sea-ice、
usgs-earthquakes、owid、worldpop、nasa-smap、gdacs、copernicus-marine、
pcs-state、noaa-swpc

**只探活、沒有擷取的 11 個:**

| 來源 | 領域 | 端點 |
|---|---|---|
| open-meteo-forecast | atmosphere | 通 |
| noaa-oisst | ocean | 通 |
| copernicus-land | biosphere | **不通** |
| eia-open-data | energy | 通 |
| ember | energy | 通 |
| crop-monitor | food | 通 |
| fao | food | 通 |
| smithsonian-volcano | geosphere | 通 |
| world-bank | human_system | 通 |
| glofas | hydrology | 通 |
| openstreetmap | infrastructure | **不通** |

**9 個端點是通的,只是沒有人去接。** 真正連端點都不通的只有兩個。

### 這一列與上面七個方塊用的是兩把不同的尺

七個方塊的 LIVE 來自 `ds.status`,而 `ds.status` 是**端點通不通**。
這一列數的是**有沒有擷取路徑**。

```
open-meteo-forecast   ingestion_connected: false   status: "live"
```

**同一份 payload,方塊說 live,骨幹說沒接。** 兩邊都沒說謊,
但方塊用的是比較弱的那個宣稱。

---

## 三 · S(t) NOT VALIDATED —— 這一格是對的

```
latest_state.json → pcs_state: {
  "status": "prototype",
  "value": 0.8319419987066607,
  "source": "Preserved existing prototype state; aggregation engine does not compute PCS state."
}
```

**有一個數字,但它是原型值,而程式刻意不顯示它。**
這是設計,不是故障。

---

## 四 · R(t) NOT CONFIGURED 與 Λ(t) UNAVAILABLE —— 寫死的

```js
// pcs-analysis-core.js:193-194
PIPELINE.rt = "NOT CONFIGURED";
PIPELINE.lambda = "UNAVAILABLE";
```

**沒有任何東西在算它們。** 那兩個字串是常數,不是量出來的狀態。

---

## 五 · L̇(t) PARTIAL (2) 與 L(t) HOLD

來源是 `PCS_ENGINE/output/residual_state_step07.json`:

| 座標 | 狀態 | 值 | 來源 |
|---|---|---|---|
| **L_T** 熱 | ACTIVE | 9.218 | GISTEMP v4 LOTI,`source_timestamp 2026-07-01` |
| **L_C** 化學 | ACTIVE | 3.647 | Mauna Loa CO2 去季節化,`2026-07-01` |
| **L_S** 結構 | MISSING_INPUT | — | 北極海冰面積(NSIDC G02135) |
| **L_F** 流動 | MISSING_INPUT | — | RAPID AMOC 翻轉輸送 |

```
registered_coordinate_order  [L_T, L_C, L_S, L_F]
vector_order                 [L_T, L_C]           → PARTIAL (2)
```

`L(t)` HOLD 的理由寫得很清楚,而且是對的:

> Scalar compression operator F_theta is not calibrated;
> no learned or optimized weighting is approved before the
> equal-weight baseline is computed and tested.

---

## 六 · 最大的那一個:`PCS_ENGINE` 裡沒有程式

```
PCS_ENGINE/
  output/latest_state.json            2026-09-02T16:10:48Z
  output/residual_state_step07.json   2026-09-03T06:20:42Z
  output/regions/
```

**就這樣。沒有產生器,沒有腳本,而且整個 repo 沒有 `.github/`。**
最後一次更新是 `42fb45ba`(2026-09-03),用手 commit 進去的。

所以 **S(t)、L̇(t)、L(t)、以及七個方塊的初始狀態,
全部來自兩個兩個月前的靜態檔,而且沒有任何東西能重新產生它們。**

---

## 七 · 而那份兩個月前的檔,有一句話現在是錯的

`L_S` 不能算的理由寫著:

> **NSIDC Sea Ice Index is not connected in this codebase
> (no adapter, no ingestion job).**

**但今天的 `/api/domain-readiness` 說:**

```
nsidc-sea-ice   cryosphere   ingestion_connected: YES
                status: live   observation_time: 2026-11-06T11:23:31Z
```

**有 adapter,有擷取,今天早上還在更新。**
那句話在 2026-09-03 可能是真的,**今天不是了。**

**這是整份診斷裡最可能動得了的一格** ——
如果 L_S 的輸入其實已經在了,`vec L(t)` 會從 2 變成 3。
**但要先確認「PCS 的 sea-ice 圖層」等不等於「NSIDC Sea Ice Index v4 月度北極面積」**,
那是 L_S 公式要的量(`z_S = (I_ref(month) - I(t)) / s_S(month)`,1981-2010 月氣候值)。
**我沒有驗這一步,不能直接宣告它可以開。**

---

## 八 · 兩套登記表對 L_S 的定義不一樣

| 來源 | L_S / structural 需要什麼 |
|---|---|
| `residual_state_step07.json` | **北極海冰面積**(NSIDC G02135 月度) |
| Backend `RESIDUAL_REQUIREMENTS.structural` | **ndvi、wildfire、tropical-cyclones** |

**同一個座標名字,兩個不同的定義。**
`/api/residual-readiness` 把兩份合在一起回,所以回應裡會出現
「missing: `ndvi`」旁邊配一句關於海冰的理由 —— 那不是錯字,
**是兩套詞彙被疊在同一個欄位裡。**

**要先裁定 L_S 到底是什麼,才談得上接它。**

---

## 九 · 兩個順帶看到的

**可用範圍 2026-07-17 — 2026-07-22** 是歷史重建死鎖,
已修已部署,等 2026-11-07 00:15 UTC 的排程驗收。

**「Global scale active for Moon.」而上面寫 SCALE Planet / REGION Earth** ——
那一行來自 `app.js:3440`,寫的是
`celestialTargetConfig[activeCelestialTargetId].displayName`,
跟 PCS 情境面板讀的是**兩個互不相干的狀態變數**。
所以「現在在看哪個天體」在畫面上有兩個答案。
**我只從程式判斷,沒有在瀏覽器複現。**

---

## 總結:哪些是「沒資料」,哪些是「沒接線」

| 格子 | 真正的原因 | 類別 |
|---|---|---|
| SPACE UNAVAILABLE | 字串對不上 + 兩個月前的檔說 "Planned" | **接線** |
| Observations 13/24 | 9 個端點通但沒人接,2 個端點不通 | **接線**(2 個是資料) |
| S(t) NOT VALIDATED | 原型值,刻意不顯示 | **設計** |
| R(t) NOT CONFIGURED | 寫死的常數 | **沒有實作** |
| Λ(t) UNAVAILABLE | 寫死的常數 | **沒有實作** |
| L̇(t) PARTIAL (2) | L_S、L_F 缺輸入,而 L_S 那句話已過期 | **接線** |
| L(t) HOLD | F_theta 未校準 | **設計,正確** |

**真正「沒有資料」的只有 RAPID AMOC(L_F)與兩個不通的端點。
其餘全部是接線、過期的靜態檔,或刻意的保守狀態。**
