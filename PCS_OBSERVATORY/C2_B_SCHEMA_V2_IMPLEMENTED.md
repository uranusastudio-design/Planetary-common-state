# C2 · 乙 · 四項宣告已實作(未部署)

> 2026-11-06 · 對應 [`C2_SCHEMA_V2_CHANGE_SPEC.md`](C2_SCHEMA_V2_CHANGE_SPEC.md)。
> **程式寫完、測試過;沒有部署、沒有合併、沒有碰正式資料。**

## 一句話

**那四項宣告上游本來就有。** `ingest.py` 讀了 `data.values`,
**一次都沒有讀 `data.attrs`** —— CF 的 `units` 與 `standard_name` 被丟在地上。

`standard_name` 就是 `eastward_sea_water_velocity`。
**我花一天用五條洋流實證出來的向量慣例,上游一直寫在那裡。**

---

## 一、兩個 commit,順序不能顛倒

| | commit | 動到 | 什麼時候生效 |
|---|---|---|---|
| **① 守門** | `1fb3e67` | `cloudflare/src/providers/marine.js` | **部署 Worker** 的那一刻 |
| **② 管線** | `4369ef1` | `marine_ingestion/ingest.py` + workflow | **合併後下一次排程**(最多 6 小時) |

**① 必須先上線。** 反過來就是最長 6 小時的 `/api/ocean` 失效。

而 ① **今天不改變任何行為** —— 線上 manifest 還是 v1,還是回 `LIVE`。

---

## 二、守門那一行,與證明它抓得到停機

```js
// 之前
if (manifest?.schema_version !== 1 || …) return null;
// 現在
const SUPPORTED_MANIFEST_SCHEMAS = [1, 2];
if (!SUPPORTED_MANIFEST_SCHEMAS.includes(manifest?.schema_version) || …) return null;
```

**我把守門改回舊的那一行,跑新測試:**

```
✖ Marine serves a schema_version 2 manifest instead of falling back to NOT_REFRESHED
  actual:   'NOT_REFRESHED'
  expected: 'LIVE'
```

**`NOT_REFRESHED` 就是停機的樣子。** 測試抓得到,不是裝飾。

### 同時多回報兩個欄位

```js
manifest_schema_version: manifest.schema_version,
declaration_status: declarationState(products),   // DECLARED / NOT_DECLARED
```

`DECLARED` 的條件是**每個產品的每個變數都有 `units`** ——
所以今天的 v1 會誠實地回 `NOT_DECLARED`。

---

## 三、管線補的四項 —— 以及「猜」與「宣告」的分界

| 欄位 | 從哪裡來 | 來源沉默時 |
|---|---|---|
| `variable_declarations` | NetCDF 的 `units` / `standard_name` / `long_name` / `cell_methods` | `null`,且 `declaration_status: INCOMPLETE_UPSTREAM_ATTRS` |
| `crs` | 先找 `grid_mapping`,再找全域屬性 | `EPSG:4326` 但標記 `ASSUMED_REGULAR_LATITUDE_LONGITUDE_GRID` |
| `time_basis` | CF 的 `cell_methods`(`time: mean` / `time: point`) | 退到 dataset id 的 `-m` / `-i` 後綴,並記在 `time_basis_source` |
| `vector_reference_frame` | 兩個 `standard_name` 同時出現 eastward 與 northward | **`null`** —— 不猜 |

**每一項都附來源。** `crs` 那個「假設」被標成假設,不是宣告 ——
這是規格第五節要求的(「不要以我的量測為唯一依據」)。

`time_basis` 回答的是那個固定一小時的落差:
**日平均與逐時瞬時不是同一個量**,現在它寫在欄位裡。

---

## 四、規格沒寫到、但會出事的兩件

### 4.1 `load_previous` 也寫死了 `== 1`

```python
return value if value.get("schema_version") == 1 else None
```

manifest 升到 2,**這一行會讓它把自己的上一份成品視為不存在**,
三個產品全部重抓一次。不是故障,但是一次不必要的全量重跑。

### 4.2 更糟的:v1 的條目會被搬進 v2 的 manifest

重用條件只看 `valid_time` 與 `sha256`。所以升版後第一次跑,
**一個沒有宣告的 v1 條目會被原封不動放進一個宣告自己是 v2 的 manifest。**

修法:重用時要求 `previous_product["schema_version"] == 2`。
**那三個產品各重抓一次,之後就一直重用。**

---

## 五、`test_ingest.py` 從來沒有被執行過

```
grep -rln "test_ingest" .github/workflows/   →  沒有命中
```

四個測試躺在 repo 裡兩個月,**沒有任何 CI 跑它們。**
既然 v2 要靠它們守,擷取 workflow 現在會在**向官方服務認證之前**先跑:

```yaml
- name: Run ingestion tests before touching the official service
  working-directory: marine_ingestion
  run: python -m unittest discover -p "test_*.py" -v
```

---

## 六、測試結果

```
marine_ingestion   10 tests   OK          (原本 4 個,新增 6 個)
cloudflare         272 tests · pass 269 · fail 1 · skipped 2
```

`fail 1` 是 `brief_items 12 vs 10` —— **與交接文件記錄的基準完全相同。**
新增三個 marine 測試(272 = 原本 269 + 3),**零個新紅燈。**

---

## 七、我沒有驗證、也驗不了的一件

**我沒有確認上游的 NetCDF 真的帶著那些 `attrs`。**

要確認得下載一份 NetCDF,那需要 Copernicus 的帳密 —— 我不碰。
我是依 CF 慣例推定的,而 Copernicus Marine 遵循 CF。

**但程式沒有押在這個推定上:**
來源有宣告 → `declaration_status: PASS`;來源沉默 → `INCOMPLETE_UPSTREAM_ATTRS`
加一堆 `null`。**兩條路都有測試。**

**第一次 v2 跑完,`/api/ocean` 的 `declaration_status` 就是答案。**
如果是 `INCOMPLETE_UPSTREAM_ATTRS`,那表示 Copernicus 這個產品沒給 ——
那時要去 STAC 那條路拿(`normalize()` 已經在讀 `variable.unit`),
**不是在這裡填一個猜的值。**

---

## 八、剩下的

* **`analysis_status` 不動。** 四項補完要不要開 P0-C,是另一個決定。
* **時間配對的科學決定。** `time_basis` 只把事實記下來,怎麼配對要 GPT 裁示。
* **R2 裡的 v1 成品不動。** 它們永遠是 v1,是歷史紀錄。
