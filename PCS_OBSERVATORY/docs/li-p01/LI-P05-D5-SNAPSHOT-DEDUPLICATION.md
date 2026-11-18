# LI-P05-D5 — NOAA 快照去重複

2026-11-18 · 後端 commit `4e108df` · **程式已改、測試通過、尚未部署,回填尚未執行**

## 問題

`insertOfficialEvent` 寫快照時存的是

```js
JSON.stringify({ ...candidate, data_state: "OBSERVED" })
```

而 candidate 的每一個鍵,除了 `source_record`,都已經是 `pcs_events` 的具名欄位。
同一段文字在同一個資料庫裡存了兩次,相鄰的兩列。

實測(2026-11-18,`quality_flag='OFFICIAL_PROVIDER_RECORD'`):

| | |
|---|---:|
| 列數 | 52,093 |
| payload 文字總量 | **70.5 MB** |
| 其中 `event_summary`(CAP 完整描述) | 31.6 MB |
| 有 `source_record` 的列 | 688 |
| `source_record` 總量 | **218 KB** |

資料庫 396 MB / 500 MB。這 70 MB 裡真正只存在於快照的,是 218 KB。

## 修法

排除清單寫成「`pcs_events` 的欄位」,不是「NOAA 的欄位」。

```js
export function officialSnapshotPayload(candidate) {
  const kept = { data_state: "OBSERVED" };
  for (const [key, value] of Object.entries(candidate || {})) {
    if (EVENT_ROW_COLUMNS.has(key) || value === undefined) continue;
    kept[key] = value;
  }
  return kept;
}
```

**為什麼用通用規則**:GDACS 的 candidate 帶著 `provider`、`provider_event_id`、
`raw_event_type` 和 **`end_time`** —— 這四個欄位在 `pcs_events` 裡沒有位置,
只存在於 payload。照 NOAA 的欄位硬寫排除清單,會把 GDACS 的結束時間一起刪掉,
而且不會有任何測試發現。有一條測試直接從 `INSERT` 語句把欄位清單讀回來比對,
日後新增欄位不會悄悄漏掉。

對 C_I 沒有影響:C_I 讀 `source_record` 和事件列本身的欄位,不讀 payload 的其他欄位。
ingest 版本仍是 v2,LI 序列不會分裂。七條新測試,全套 428 通過、0 失敗。

## 回填:不是全部都能刪

原本預期舊列是純重複。實測後**不是**:

| | 列數 | payload |
|---|---:|---:|
| 每一個重複欄位都與事件列逐字相同 | **51,131** | **69.7 MB** |
| 至少一個欄位不同 | **962** | 0.8 MB |

962 列不是壞資料。`pcs_events` 用 `INSERT OR IGNORE` 寫入,所以事件列保留的是
**第一版**;而快照 id 含 `published_at`,修訂版帶著新的 `sent` 會成為**新的一列快照**。
那 962 列的 payload 是 PCS 唯一持有的修訂後文字。全部 962 列都是 `published_at` 不同
—— 其他欄位的差異(標題 141、區域 132、網址 194、onset 35)都落在這 962 列之內。

因此回填腳本是**有條件的**:只處理逐字相同的 51,131 列,962 列原封不動。
`scripts/backfill-official-snapshot-payloads.sh`,分批 2,000 列,每批印出 `size_after`。

**這 962 列正好是 GPT 第三項交付物(`published_at` 不可變性與修訂稽核)要處理的東西。**
PCS 確實記錄了警報的修訂,只是記在一個沒有人當成修訂紀錄在讀的地方。

## 預期效果

| | 現在 | 回填後 |
|---|---:|---:|
| 資料庫 | 396 MB(79.2%) | 約 326 MB(65.2%) |
| 每日成長 | 約 2.0 MB | 約 1.5 MB |

只做這一項,離 500 MB 的時間從 52 天延長到約 115 天。FIRMS 那 107 MB 在 Earth Layers
凍結範圍內,沒有動。

## 尚未做、需要授權的三件事

1. **部署** `4e108df` 到 production。
2. **執行回填**(寫入 51,131 列;免費方案每日寫入上限 100,000 列,夠用但會用掉一半)。
3. 回填第一批之後讀 `size_after`,確認 D1 真的把空間還回來 —— 這件事還沒有被觀測過,
   第一批就是這個測量。若沒有下降,回填只是停止繼續成長,不會回收。

這三件之前,線上行為完全沒有改變。
