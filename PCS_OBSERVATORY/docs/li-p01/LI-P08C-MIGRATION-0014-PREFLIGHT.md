# LI-P08C:0014 production 預檢

2026-11-21（台北）。**只做預檢,沒有執行 migration。**
對 production 的查詢全部是 SELECT;會寫入的部分在**本機複本**上做,production 沒有被動過。

驗收 SQL `cloudflare/preflight/0014_verify.sql`(九項,全部 SELECT),
測試 `test/migration-0014-preflight.test.js`。

## 一、與現有 schema 相容

production 唯讀查詢(2026-11-21):

| 檢查 | 結果 |
|---|---|
| `d1_migrations` 最後套用 | `0013_event_correction_audit.sql`(2026-11-18) |
| `pcs_events` 已有 `first_seen_at` / `collection_batch_id`? | 沒有 |
| `pcs_data_snapshots` 已有? | 沒有 |
| `pcs_collection_batches` 已存在? | 沒有 |
| 三個新索引名稱已被占用? | 沒有 |

**沒有名稱衝突**,四條 `ALTER TABLE ADD COLUMN` 與一條 `CREATE TABLE` 都不會撞到現有物件。

## 二、不改變既有欄位語意

0014 只有 `CREATE TABLE`、`ALTER TABLE ... ADD COLUMN`、`CREATE INDEX`。
**沒有 `UPDATE`、沒有 `DROP`、沒有重寫任何既有欄位**(`collection-lineage.test.js` 有測試擋住)。
新欄位都是 nullable、沒有 DEFAULT,所以既有的讀取路徑一行都不會變。

另外查過:全庫四個 view(`latest_state`、`v_latest_state`、`v_latest_residuals`、
`v_latest_forecast`)**沒有一個參照** `pcs_events` 或 `pcs_data_snapshots`,
它們讀的是 `pcs_state`、`pcs_residuals`、`pcs_forecasts`。加欄位不可能弄壞 view。

## 三、歷史資料維持 NULL

在本機複本上實測:先建立與 production 相同的建表語句與六個索引、寫入一筆事件與一筆快照,
再套 0014 —— 兩筆既有列的 `first_seen_at` 與 `collection_batch_id` **都是 NULL**。

驗收 SQL 第 4 項直接把它寫成斷言:
`pcs_events` 與 `pcs_data_snapshots` 裡 `first_seen_at` 或 `collection_batch_id`
不為 NULL 的列數必須是 **0**。不是 0 就代表有東西寫進了它不可能知道的血緣 ——
那正是 0014 要防的事。

(現況列數:`pcs_events` 55,194、`pcs_data_snapshots` 62,540。)

## 四、索引與唯一性

套 0014 之後,本機複本上六個既有索引全在,加上三個新的,共九個(另加兩個
PRIMARY KEY 的 `sqlite_autoindex`)。其中 `idx_pcs_events_coalesce_time` 是
**運算式索引**,是最可能在表格重寫時出問題的一個 —— 它在 0014 之後與 rollback 之後都完好。

驗收 SQL 逐一點名那六個索引,不是只數數量,所以改名或掉一個都會被抓到。

## 五、Rollback 可行 —— 實測過,而且會掉資料

在本機複本上完整跑過一次:套 0014 → 寫入一筆批次與一筆帶血緣的事件 → 跑 rollback。

**結果:8 條指令全部成功。** 四個欄位消失、`pcs_collection_batches` 消失、
六個既有索引完好、兩筆事件列都還在。

**但是血緣全沒了。** 那筆 `first_seen_at = 2026-11-21T00:00:01.842Z` 與
`collection_batch_id` 在 rollback 後無處可尋,批次登記表整張消失。
rollback 檔案第一段就寫著這件事,實測確認它是真的:

> **rollback 保住資料列,毀掉血緣。** 0014 之後記錄的所有擷取時刻與批次,
> 跑一次 rollback 就沒了,而且沒有辦法用舊的表格形狀保留它們。

## 六、Rollback 的成本風險(GPT 特別要查的那一項)

SQLite 的 `DROP COLUMN` 會**重寫整張表**。rollback 有四條 `DROP COLUMN`:

| 表 | 列數 | DROP COLUMN 次數 | 重寫列數 |
|---|---:|---:|---:|
| `pcs_data_snapshots` | 62,540 | 2 | 125,080 |
| `pcs_events` | 55,194 | 2 | 110,388 |
| | | | **235,468** |

D1 免費方案是 **每日 100,000 列寫入**(2026-09-01 起超過就直接回錯誤)。
production 目前 `rows_written_24h = 24,757`,**餘裕只剩約 75,000 列**。

所以如果 D1 把 DDL 的表格重寫算進 `rows_written`,**這個 rollback 會在跑到一半時失敗。**

**這一點沒有量到**:本機 D1 對 DDL 不回報 `rows_read` / `rows_written`,
而要在 production 量就得真的跑一次 rollback —— 那正是本輪禁止的事。
標 `NOT_MEASURED`。

**因此我的建議是:0014 一旦套用,就不要 rollback。**
四個欄位全是 NULL 的 nullable 欄位,SQLite 的記錄格式連尾端 NULL 都不會存,
留著幾乎不佔空間;要撤回的正確做法是**停止寫入**,不是把欄位刪掉。
rollback 腳本留著是為了真的需要回到舊形狀的那一天,不是常規手段。

## 七、備份與還原路徑

D1 的備份是 **Time Travel**,永遠開著、不另計費。但有三件事要先知道:

1. **免費方案只能回溯 7 天**(付費方案才是 30 天)。
2. 還原是**整個資料庫就地覆寫**,不是只還原某幾欄。所以用 Time Travel 撤回 0014,
   會**連同套用之後新進的所有觀測一起丟掉** —— 以 NOAA 每天約 436 筆計,
   隔一天才還原就丟掉約 436 筆真實觀測。
3. 每個資料庫 10 分鐘內最多 10 次還原。

**結論:對 0014 而言,SQL rollback 比 Time Travel 更合適** ——
前者只毀血緣,後者連資料一起毀。兩者都不該是第一選擇。

套用前請先執行並記下:

```bash
npx wrangler d1 time-travel info pcsbackend
```

(2026-11-21 的 bookmark 是 `0000172c-00000010-0000512a-74eb2443c58226e87f4922b5dbda42a5`,
但它每分鐘都在前進,套用前要重新取一次。)

## 八、套用後的唯讀驗收

`cloudflare/preflight/0014_verify.sql`,九項全部 SELECT:

1. `d1_migrations` 有紀錄
2. 四個新欄位都在
3. 批次登記表十七欄
4. **歷史列沒有任何被憑空寫入的血緣(必須為 0)**
5. 六個既有索引逐一點名確認
6. 三個新索引都在
7. 列數與套用前相同
8. 凍結欄位沒被動(NOAA 的 `published_at` 仍然有值,`created_at` 範圍不變)
9. 沒有 view 參照這兩張表

執行:

```bash
npx wrangler d1 execute pcsbackend --remote --file=preflight/0014_verify.sql
```

有測試確認這份檔案裡沒有任何 `INSERT` / `UPDATE` / `DELETE` / `DROP` / `ALTER` / `CREATE`,
而且它不在 `migrations/` 底下,wrangler 不會把它當遷移跑掉。

## 九、`jobs.js` 未啟用時的預期行為

**套 0014 之後,線上什麼都不會變。**

- 四個新欄位**永遠是 NULL**,因為沒有任何程式碼寫它們
- `pcs_collection_batches` **永遠是空的**
- 沒有新的 API、沒有新的查詢、沒有新的讀寫
- `first_seen_at` 仍然不存在於任何實際資料,所以 `decomposeDelay` 依舊回 UNAVAILABLE
- Task B 的 0015 仍然 BLOCKED

Gate 1 單獨完成**不會產生任何資料**。這是 GPT 指出的那個區別,實測與程式碼檢查都確認了。

## 十、Gate 2(啟用擷取路徑)之前還要補的測試

1. `jobs.js` 在哪一個時點取 `first_seen_at` —— 必須是回應解析完成、寫入之前,一次時鐘
2. 同一批的每一列共用同一個 `first_seen_at` 與 `collection_batch_id`
3. `INSERT OR IGNORE` 被忽略時,批次的 `records_written` 不可以把它算進去
4. 重試時不可以產生第二個批次 id,或者必須明確記成第二次擷取
5. 擷取失敗時批次列仍要寫入,帶 `failure_reason`,而不是整批消失
6. 每筆多一句 D1 之後的子請求計數(必須走 `batch()`)
7. **索引的寫入成本**:D1 文件說寫入被索引的欄位會多算一列,
   `collection_batch_id` 有索引,所以每筆事件的寫入列數會變成 2 —— 要重算每日寫入量
8. 新欄位開始有值之後,重跑 `0014_verify.sql` 第 4 項會**預期不為 0** ——
   那時要換成「只有新列有血緣、歷史列仍為 NULL」的版本

## 順帶量到、要進 P08D 的數字

`wrangler d1 info` 2026-11-21:

| | |
|---|---:|
| `database_size` | **407 MB** / 500 MB |
| `rows_read_24h` | 1,229,258(上限 5,000,000,用 24.6%) |
| `rows_written_24h` | 24,757(上限 100,000,用 24.8%) |
| 資料表數 | 48 |

11/18 量到的是 393 MB,三天後是 407 MB。那比先前文件寫的「每天約 1.5 MB」快不少。
`database_size` 會因為空閒頁面而跳動,所以不能用兩個點就下結論 ——
**這要在 P08D 的儲存成長敏感度分析裡正式量。** 但它已經足以說一件事:
0015 的證據保存層把原文放 R2 而不是 D1,這個決定比原先想的更必要。

## 本輪沒有做

不執行 0014、不執行 0015、不修改 production D1、不改 `jobs.js`、不部署、
不切換取樣政策、不解除 `L_I` 或 `F_theta` 的 HOLD。
