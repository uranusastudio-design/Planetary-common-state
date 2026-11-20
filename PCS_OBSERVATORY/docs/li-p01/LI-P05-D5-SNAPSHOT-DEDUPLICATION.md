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

---

## 2026-11-18 執行紀錄

**部署**:後端 version `2c5c0461`。五條排程不變,`li-daily-observation.js` 沒有被任何地方
引用,隨程式一起上線但不會執行。線上唯一改變的是 `jobs.js` 寫快照的那一行。

**第一批回填**:2,000 列,`rows_read` 12,597,`rows_written` 2,000,耗時 144 ms。

| | 回填前 | 第一批後 |
|---|---:|---:|
| payload 文字總量 | 70,470,188 | **68,006,193**(−2.46 MB) |
| `database_size` | 396,259,328 | **396,238,848**(−20 KB) |
| 帶 `source_record` 的列 | 688 | **688** |

### D1 不會把空間還回來

這就是前面說「還沒有被觀測過」的那件事,答案是**不會**。邏輯上少了 2.46 MB,
檔案只少了 20 KB —— 那 20 KB 多半還是其他活動的雜訊。SQLite 在沒有 VACUUM 的情況下
把頁面標記為空閒,但不縮檔;D1 不提供 VACUUM。

這**不代表回填白做**。空出來的頁面會被之後的寫入重複使用,所以預期的效果不是
「396 MB 降到 326 MB」,而是「**396 MB 停在那裡不動一陣子**」,直到約 63 MB 的
空閒頁面被新資料填滿為止。以目前每日約 2.0 MB 的成長推算,大約是一個月的緩衝,
而且儀表板上的數字不會下降。

**我先前在本文件裡寫的「回填後約 326 MB」是錯的,已由這次測量推翻。**
正確的說法是:回填買到的是時間,不是空間,而且買到的時間看不見。

### 回填完成(2026-11-18)

十一批跑完,共 **51,131 列**,與事前算出的數字完全相同。

| | 回填前 | 完成後 |
|---|---:|---:|
| payload 文字總量 | 70,470,188 | **3,342,204**(−67.1 MB) |
| 精簡過的列 | 0 | **51,131** |
| 保留原狀的修訂列 | — | **962** |
| 帶 `source_record` 的列 | 688 | **688** |
| `database_size` | 396,259,328 | **393,142,272** |

一列沒丟。剩下的 47 KB `event_summary` 全部落在那 962 列修訂紀錄裡 —— 正是刻意不動的部分。

**檔案縮了 3.1 MB。** 67.1 MB 的邏輯空間裡,只有 3.1 MB 真的還給檔案系統,其餘約 64 MB
成為可重複使用的空閒頁面。第一批之後的結論要修正一半:不是完全不縮,但縮的比例約 5%。

線上驗證:`/api/evidence-explorer` 以一筆 NOAA 事件查詢,回傳 200,payload 正好是
`{data_state, source_record}`,完整 CAP 記錄(event / sent / onset / expires / ends /
severity / urgency / certainty / message_type / status)都在,provider、dataset、
endpoint、觀測時間一律來自資料列本身的欄位,沒有受影響。

**現況:393 MB / 500 MB(78.6%),約 64 MB 空閒頁面,每日成長約 1.5 MB。**
在空閒頁面被填滿之前,儀表板上的數字幾乎不會動。

---

## 更正(2026-11-19,LI-P06B 查證後)

上面「那 962 列不是壞資料 ⋯⋯ 修訂版帶著新的 `sent` 會成為新的一列快照」這段的
**來源判斷是錯的**。原文保留,不靜默覆寫;以下是更正。

那 962 列裡 **NOAA 一筆也沒有**,而且不可能有。NOAA 的 id 自己帶版本號
(`base.segment.version`),改版會成為**另一個事件 id**,事件列與快照一起新增、
彼此一致,永遠不會出現「快照與事件列不符」。全庫 51,682 筆 NOAA 官方快照
對 51,682 個事件 id,一對一。

實際組成:**GDACS 896 列、USGS 66 列,共 68 個事件**,2026-07-23 至 2026-11-17。
這兩個來源的 id 跨改版不變,所以 `INSERT OR IGNORE` 把事件列釘在第一版,
而每一個新的來源時刻都成為新的一列快照。

另外,**回填的比對條件有十個欄位,不含 `latitude` / `longitude`**。
GDACS/USGS 共 108 列被判定為逐字相同而清空 payload,其中 86 列是每個事件的
第一筆快照(與事件列同義、可從事件列重建),**剩下 22 列不是**。
那 22 列當時是否帶著改過的座標,現在查不回來。這是資料血緣的缺口,
**22 是受影響紀錄的上限,不是已證實的座標修訂次數。**

完整稽核見 `LI-P06B-SOURCE-REVISION-AUDIT.md`。
