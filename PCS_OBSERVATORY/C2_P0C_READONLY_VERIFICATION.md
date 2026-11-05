# C2 · P0-C 唯讀驗收 · 第一步

> 2026-11-05 · **唯讀。** 沒有改 production、沒有部署、
> 沒有動 Deep Space 凍結資產、**沒有碰 `analysis_status`**。
>
> 依 GPT 2026-11-05 的 C2 要求。他最硬的一條是:
> **「不以相同格點數代替逐點對齊證據。」**

## 結論先講

**外面驗得到的,全部通過。真正能證明逐點對齊的那份東西,外面拿不到。**

`/api/ocean` 的成品存在私有 R2(`bucket_public: false`),
而 Backend **沒有任何公開路由提供成品位元組** ——
`readMarine()` 只回 manifest。所以 GPT 要的格點索引對齊證據,
需要一次對 R2 的唯讀讀取,指令在本文件最後,**要 Alvin 自己跑**。

同時查到一個外面就看得見的缺口:**這兩個 dataset 沒有單位欄位。**

---

## 一、外面驗得到的七項,逐項通過

快照 2026-11-05(與 11-04 的那一份比對過,見下)。

| 項目 | `marine-sst` | `marine-currents` | 判定 |
|---|---|---|---|
| 變數名 | `thetao` | `uo`, `vo` | 一致於 CMEMS 命名 |
| 深度 | `0.49402499198913574` | `0.49402499198913574` | **逐位元相同** |
| 緯度覆蓋 | −80 … 90 | −80 … 90 | 相同 |
| 經度覆蓋 | −180 … 179.9167 | −180 … 179.9167 | 相同 |
| 格點數 | 42,414 | 42,414(×2 分量) | 相同 |
| product | `GLOBAL_ANALYSISFORECAST_PHY_001_024` | 同左 | 相同 |
| `quality` | `OFFICIAL_TOOLBOX_SUBSET_DOWNSAMPLED_WITHOUT_INTERPOLATION` | 同左 | 相同 |
| `mock_count` | 0 | 0 | 無假資料 |
| `data_class` | `FORECAST` | `FORECAST` | 同類 |

### 成品完整性有宣告

```
sst       marine/sst/20261105T070227Z.json.gz
          337,568 bytes · gzip · sha256 83890249336ebf82…
          metadata_key: marine/sst/20261105T070227Z.metadata.json

currents  marine/currents/20261104T195506Z.json.gz
          184,103 bytes · gzip · sha256 042795c6e4d805c2…
          metadata_key: marine/currents/20261104T195506Z.metadata.json
```

**每一份成品都有自己的 sha256 與一個獨立的 metadata 檔。**
這是 PCS 目前出處記錄最完整的一條線。

---

## 二、一小時的時間差是系統性的,不是偶然

兩天的快照:

| 日期 | `marine-sst` `valid_time` | `marine-currents` `valid_time` | 差 |
|---|---|---|---|
| 11-04 | 2026-11-13 **00:00**Z | 2026-11-12 **23:00**Z | 1 小時 |
| 11-05 | 2026-11-14 **00:00**Z | 2026-11-13 **23:00**Z | 1 小時 |

**兩天都正好差一小時,而且兩天都往前推了一天。** 所以這不是某次排程
的偶然,是兩個產品的時間定義造成的固定落差:

```
sst       temporal_resolution  P1D    日平均,標在當日 00:00
currents  temporal_resolution  PT1H   逐時瞬時,標在前一日 23:00
```

**日平均 vs 逐時瞬時。** 配對時必須宣告用的是哪一種時間對應關係 ——
是把 23:00 的瞬時流場當成那一日的代表,還是只取時間最近的一格。
**這是分析契約要寫的事,不是資料的缺陷。**

---

## 三、外面就看得見的缺口:沒有單位

`/api/ocean` 的 dataset 物件有 27 個欄位,**沒有一個是單位**。

```
統計量       thetao  −1.8910307884216309 … 32.684452056884766
            uo      −1.7333984375 … 1.7978515625
            vo      −1.5380859375 … 1.3466796875
```

從數值範圍可以**推測** thetao 是 °C(若是 K 會是 271–306)、
uo/vo 是 m/s —— **但那是推測,不是宣告。**

對照 `/api/layers`:那邊**有** `unit` 欄位(`co2` 是 `ppm`、
`global-temperature` 是 `°C anomaly`)。

**所以 PCS 裡最適合做計算的那條線,反而是唯一沒有宣告單位的。**

這一筆直接對應 C1 規格的 `measurement_value: { value, unit, uncertainty }`
—— 而且它比我在 C1 寫的更急:**沒有單位的數值不能進任何交叉分析。**

### 同時缺的還有(C1 已列)

* `vector_reference_frame` —— `uo`/`vo` 依 CF 慣例是東向/北向,
  但沒有任何一句話宣告。**GPT 指定這是開啟 P0-C 前要補的那一項。**
* `measurement_height` / 深度基準 —— 有 `depth: 0.494 m`,
  但沒說是相對海面還是模式層中心。

---

## 四、外面驗不到的四項,以及為什麼

GPT 要求確認「格點索引、遮罩、降採樣規則、向量方向」。這四項都在
成品檔裡,而成品檔在私有 R2:

```js
// providers/marine.js
async function getR2Json(env, key) {
  const object = await env?.PCS_EARTH_ARTIFACTS?.get(key);
  …
}
```

```js
// pcs/routes.js
if (path === "/api/ocean") return response(await readMarine(env));
```

**`readMarine()` 只回 manifest,沒有任何路由把成品的位元組吐出來。**
全檔搜尋 marine 相關路由:只有 `/api/ocean` 一條。

所以:

| 要驗的 | 能不能從外面驗 |
|---|---|
| 格點索引是否逐點對應 | **不能** —— 需要成品的座標陣列 |
| 遮罩(陸地/無效像元如何標示) | **不能** |
| 降採樣規則的實際作法 | **不能** —— 只有一句 `quality` 字串 |
| 向量方向約定 | **不能,而且也沒有宣告** |

**「兩邊都是 42,414」不構成逐點對齊的證據** —— 這正是 GPT 說的那句話。
兩個不同的子集也可以剛好有一樣的點數。

---

## 五、要 Alvin 跑的唯讀指令

**影響:純讀取。** 不寫入、不刪除、不改設定、不影響正式站。
只會從 R2 下載兩份成品與兩份 metadata 到本機。
(R2 讀取會產生極小的操作費用,無其他副作用。)

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler r2 object get pcs-earth-artifacts/marine/sst/20261105T070227Z.metadata.json --file=/tmp/pcs-sst.metadata.json --remote
```

```bash
cd /Users/alvin/Desktop/-PCS-Backend-knowledge-v2/cloudflare && npx wrangler r2 object get pcs-earth-artifacts/marine/currents/20261104T195506Z.metadata.json --file=/tmp/pcs-currents.metadata.json --remote
```

**先只拿 metadata 兩份。** 它們應該就帶著格點定義與變數描述 ——
如果夠用,就不必下載 337 KB + 184 KB 的成品本體。

拿到之後把兩個檔案給我,我做逐點比對並寫成 C2 第二步。

### 注意:檔名會變

這兩個 key 是 2026-11-05 當下的。**排程每天會產生新的 key**
(11-04 的 sst 是 `20261104T064328Z`,11-05 已經是 `20261105T070227Z`)。
要用最新的,先跑:

```bash
curl -s https://pcs-backend.uranusastudio.workers.dev/api/ocean | python3 -c "import sys,json; d=json.load(sys.stdin)['datasets']; [print(x['id'], x['artifact']['metadata_key']) for x in d]"
```

---

## 六、本輪沒有做、也不會做的

* **`analysis_status` 維持 `NOT_ENABLED`。** 依 GPT:
  「不得直接改為 ENABLED;需提供測試結果及開關影響範圍,等待 Alvin 核准。」
* 沒有做任何描述性統計計算 —— 那是 GPT 說的「第二步:隔離環境分析」。
* 沒有推導熱通量、能量交換或因果關係。GPT 的話記在這裡:
  **「海表溫度與表層洋流速度本身不足以直接推導完整海洋熱輸送。」**
* 沒有拿 `thetao` 最低值 −1.891 °C 當成資料正確性的驗證。
  GPT 糾正過我:那是合理性線索,**冰點還受鹽度與壓力影響**。

---

## 七、目前的 P0-C 判定

```
DATA_READY       PASS(但缺單位宣告 → 見下)
GEOMETRY_READY   PASS(覆蓋與深度一致;逐點對齊未驗)
MAPPING_READY    SST PASS · CURRENTS BLOCKED(PENDING_VECTOR_FIELD)
ANALYSIS_READY   NOT_ENABLED,且在補齊三項宣告前不應開啟
```

**開啟前必須補的三項:**

1. `unit` —— 兩個 dataset 都沒有
2. `vector_reference_frame` —— `uo`/`vo` 的方向約定
3. 時間對應關係 —— 日平均 vs 逐時瞬時要寫進分析契約

**這三項都是宣告,不是資料。** 資料本身目前看起來是好的。
