# LI-P05 交付 3 · `sampling_policy_version` 設計

> 2026-11-18(台北)。後端 commit `d356fb3`。**未部署、未啟用排程、未改 D1。**

## 設計原則:版本不是宣告出來的,是算出來的

一個寫在旁邊的版本字串會和它描述的東西脫節。改了 cron 卻忘了改版本,
兩段不可比較的樣本就會被接成一條線,而且**沒有任何東西會報錯**。

所以這裡的作法反過來:

1. **政策就是參數本身**,不是一個名字。
2. **id 是那組參數的名字**。
3. **指紋由參數算出**(FNV-1a 32 bit)。
4. **守門測試從實際程式讀出參數**,與政策比對,不一致就讓建置失敗。

```js
export const SAMPLING_DIMENSIONS = [
  "endpoint", "per_run_cap", "ordering", "pagination", "run_cron", "observation_unit",
];
```

只有「決定哪些紀錄進入樣本」的欄位在裡面。送出的標頭、重試次數、
事後怎麼聚合,都不在 —— 它們不改變樣本的成員。

## 守門測試

| 測試 | 讀什麼 | 不一致時 |
|---|---|---|
| 指紋 | 政策參數 | 失敗,要求命名新的政策 id |
| 每批上限 | `jobs.js` 的 `slice(0, N)` | 失敗 |
| 排程 | `wrangler.toml` 的 `crons` | 失敗 |

**改 cron 而不改 `sampling_policy_version`,測試會紅。** 這就是整個設計的重點。

### 一個被測試逼出來的事實修正

`wrangler.toml` 有五條 cron,但 `index.js:641` 把 `"0 * * * *"` 導向 FIRMS 分支,
**它從來不會執行 NOAA 擷取**。所以 NOAA 的取樣間隔是四條 cron、每日 6 次,不是五條。
寫守門測試時才發現要把這條排除掉,否則測試會對著一個錯的排程清單比對。

## 兩個已命名的政策

| | `noaa_active_top100_6x_daily` | `noaa_active_complete_bounded` |
|---|---|---|
| 狀態 | **使用中** | 提案,未部署 |
| 每批上限 | 100 | 無(改以寫入預算設界) |
| 完整性契約 | `LEGACY_TOP_100_TRUNCATED` | `COMPLETE_OR_BOUNDED_PAGINATED` |
| 指紋 | `d4b76f06` | `70caa1ed` |

現行政策的已知偏差直接寫在政策裡,不是寫在註腳:
「保留最新的;整個事件型別會落在樣本之外。」
並附上實測:2026-11-17 活躍 502、PCS 持有 110(21.9%);
2026-11-18 活躍 491、持有 203(41.3%)。

## 四層版本的可比較性

```js
readingsComparable(a, b)   // 四層全部相同才可比較,並回報哪幾層不同
```

```
formula_version         z 公式、方向、統計定義
calculation_version     去重、時間解析、聚合方式
sampling_policy_version cron、擷取頻率、每批上限、分頁策略
ingest_schema_version   原始欄位保留與資料結構
```

他說「長期應讓 `sampling_policy_version` 成為獨立且必要的可比較性條件」——
這裡直接做成長期版本:它是**唯一性鍵的一部分**,不是旁邊的一欄。
同一天在兩種取樣政策下的兩次讀數是**兩筆讀數**,資料表必須放得下兩筆。

`migrations/0012_li_history_sampling_policy.sql` 把唯一鍵從五欄改為六欄。
SQLite 不能改表級 UNIQUE,所以要重建表 —— **只有在表是空的時候才安全**。
遷移檔開頭寫了套用前必須先跑的驗證:

```sql
SELECT COUNT(*) FROM li_observation_history;   -- 必須是 0
```

**不是 0 就停手**:重建會丟掉讀數,而且代表 30 天鐘已經開始了。

**對應啟動條件 3 的一半(取樣政策版本機制):完成,等驗收。**
