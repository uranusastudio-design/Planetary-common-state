# Layer Registry · Phase B · Deep Space 的 9 層

> 2026-11-04 · **唯讀盤點**。沒有修改任何 Deep Space 檔案,沒有碰凍結基準,
> 沒有部署。範圍依 GPT 2026-11-03 的核准:建立身份與關聯對照,先不實作。
>
> 接續 [LAYER_DATA_WIRING_SURVEY_2026-11-03.md](LAYER_DATA_WIRING_SURVEY_2026-11-03.md)
> —— 那一份盤的是地球側 25 個控制項 / 16 個來源,這 9 層當時完全在盤點之外。

## 最重要的一件事:它們是另一種串接

地球側的圖層打後端 proxy,後端再去打 provider;狀態是「現在抓不抓得到」。

**Deep Space 不打任何 API。** 這 9 層吃的是 repo 裡的靜態 JSON
(`assets/deep-space/` 下 193 個檔案),隨程式一起版控、一起部署。

所以:

* `/api/layers` 的 `ok 11 / error 4 / partial 1` **永遠不會涵蓋它們**,
  而這不是缺口 —— 把它們塞進那個端點是錯的做法。
* 它們不會「上游掛掉」,只會「資產與程式對不上」。
* 它們的 `runtime_status` 語意應該是另一組,不能沿用 `DELAYED`/`STALE`。

這一點直接影響 Registry 的設計:**來源類型(live provider / vendored asset)
必須是 Registry 的一個欄位**,否則狀態詞彙會被迫共用,重蹈 `DELAYED` 同時
蓋住兩件事的覆轍。

---

## 身份對照表

| layer | 全域 | 資產家族 | 載入者 |
|---|---|---|---|
| `galaxy-groups-layer` | `PCSGalaxyGroups` | `phase-4a/` | 自己 fetch |
| `virgo-cluster-layer` | `PCSVirgoCluster` | `phase-4b/` | 自己 fetch |
| `laniakea-layer` | `PCSLaniakea` | `phase-4c/` + `local-cosmic-web/` | 自己 fetch(3 個檔) |
| `local-cosmic-web-layer` | `PCSLocalCosmicWeb` | `local-cosmic-web/` + `phase-4c/` | 自己 fetch |
| `cosmic-web-layer` | `PCSCosmicWeb` | `phase-4d/` | 自己 fetch(樣板字串) |
| `observable-universe-layer` | `PCSObservableUniverse` | `phase-4e/` + `phase-4f/` | 自己 fetch(樣板字串) |
| `local-group-layer` | `PCSLocalGroup` | `phase-3/` | 自己 fetch(2 個檔) |
| `milky-way-layer` | `PCSMilkyWay` | `phase-3/` + 3 個模型目錄 | 自己 fetch(6 處) |
| `compact-transient-layer` | `PCSCompactTransientLayer` | `compact-transient/`(11 個目錄) | **別人餵** —— `deep-space.js` / `deep-space-routing.js` 載入,這一支是純算繪,吃 `PCSCompactObjectSpatial` |

九支都是 IIFE 掛全域,**零 `import`、零 `export`** —— 不是 ES module。
這跟知識庫面板那一套(ES module + `?v=` 閉包)是兩種載入模型,Registry
要能同時描述。

全部由 `index.html` 載入,**沒有獨立的 Deep Space 頁面**。

`phase-4d` / `4e` / `4f` 各自帶一個 `source-contract.json`,是出處契約。

---

## 串接驗證:程式寫死的筆數 vs 磁碟上的資產

這 9 層有一個地球側**沒有**的機制:載入時比對筆數,對不上就 `throw`。
例如 `laniakea-layer.js`:

```js
if(bundle.contextGroupCount!==2387||bundle.sourceGroupCount!==5224)
  throw new Error("Phase 4C catalog count mismatch");
```

這等於每一層自己帶著一份串接合約。我把全部 16 個這種斷言抓出來,
逐一對照磁碟上的 JSON:

| layer | 檢查 | 期望 | 實際 |
|---|---|---|---|
| galaxy-groups | `groupCount` | 77 | **77** |
| | `galaxyCount` | 456 | **456** |
| | `renderableGalaxyCount` | 228 | **228** |
| laniakea | `contextGroupCount` | 2387 | **2387** |
| | `sourceGroupCount` | 5224 | **5224** |
| | `voxelCount` | 4079 | **4079** |
| | `voxels.length` | 4079 | **4079** |
| | `basin.voxelCount` | 4079 | **4079** |
| local-cosmic-web | `watersheds.length` | 6 | **6** |
| | `vectorCount` | 2387 | **2387** |
| local-group | `recordCount` | 102 | **102** |
| | `records.length` | 102 | **102** |
| milky-way | `recordCount` | 199 | **199** |
| | `records.length` | 199 | **199** |
| virgo-cluster | `galaxyCount` | 1589 | **1589** |
| | `memberCount` | 1028 | **1028** |
| | `possibleMemberCount` | 561 | **561** |

**16 / 16 全部相符。Deep Space 這 9 層在資料層面是完整串接的,沒有一條斷線。**

### 測試覆蓋

九層全部有測試,共 **18 個測試檔**:

```
cosmic-web           3    milky-way            5
laniakea             3    compact-transient    2
galaxy-groups        1    local-cosmic-web     1
local-group          1    observable-universe  1
virgo-cluster        1
```

---

## 這一層盤點對 Registry 設計的四個結論

1. **來源類型要成為欄位。** `live_provider` 與 `vendored_asset` 的狀態語意
   不同,不能共用一組詞彙。
2. **筆數合約值得往地球側推廣。** Deep Space 每一層自帶「少一筆就 throw」
   的檢查;地球側沒有任何等價物。這是現成的、已證明有效的做法。
3. **載入模型有兩種。** IIFE 掛全域(Deep Space)與 ES module 加 `?v=` 閉包
   (知識庫面板)。Registry 若只描述其中一種,另一種就會變成例外。
4. **數量不該被要求相等 —— 這次盤點就是證據。** 9 個 layer 對應 193 個
   資產檔、11 個 compact-transient 目錄、18 個測試檔。這些數字沒有一個
   應該等於另一個。(GPT 2026-11-03 糾正過我把「對照」寫成「相加」。)

---

## 與凍結基準那兩支紅燈的關係

`deep-space.js` 與 `milky-way-kepler.js` 的凍結基準目前對不上,在 `main`
上也紅。它們都在 `b4494556`(expand phase 5 scientific coverage)之後移動過。

**這次盤點沒有碰它們,也沒有重設任何基準** —— 依 GPT 的指示:

> 不能為了讓測試變綠就直接更新 hash;也不能因為 hash 不同就直接還原功能。

本次盤點提供的新資訊是:**那兩支所屬的資料層是乾淨的**(16/16 筆數相符)。
所以紅燈的原因不在資產,在程式本體與基準的時間差。這把調查範圍縮小了一半。

`deep-space.js` 同時是 `compact-transient-layer` 的載入者,所以它的任何
變動都會影響那 11 個目錄的供應路徑 —— 調查時要一起看。

---

## 盤點過程中我犯的兩個方法錯,記下來

1. **用 BASE × 檔名的笛卡兒積去猜路徑** —— 組出 12 筆「檔案不存在」,
   全部是幻影。一個模組有多個 BASE 常數時,不能假設每個檔名都配每個 BASE。
2. **把 `registry.recordCount` 對到 `catalog-metadata.json`** —— 實際上
   `registry` 是第一個 fetch 回來的 `local-group-galaxies.json`。
   追變數的來源,不要照檔名猜。

第二個錯一度讓我以為有一筆不符(15 中 1 錯)。追了變數之後是 16/16。
**先報的那個 1 是我的錯,不是系統的。**

另外:`cosmic-web` 與 `observable-universe` 一開始被我判成「自己不 fetch」,
因為我的正則只抓雙引號字串,而它們用樣板字串。
