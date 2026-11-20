# LI-P05 交付 4 · `published_at` 不可變與更正稽核

> 2026-11-18(台北)。後端 commit `d356fb3`。**2026-11-19 已套用遷移並部署 —— 見文末紀錄。**

## 缺口

`PATCH /api/events/:id` 的可編輯欄位清單包含 `published_at` ——
而 `D_I,pub` 正是從這個欄位量延遲的。一次管理端編輯可以改寫一筆已經記錄的觀測,
**而且不留痕跡**。

這不是從故障發現的,是寫上一輪報告時自己翻出來的,GPT 要求處理。

## 先查:發生過嗎?沒有

設計修法之前先量。快照的 id 在寫入時就把當下的 `published_at` 編進去了:

```
event:<event_id>:<published_at at ingest>
```

所以即使快照內容後來被精簡,這個證據仍在 id 裡。

```
有快照的 NOAA 事件                           51,146
current published_at 對不上任何一個快照 id        0
```

**一筆都沒有被改寫過。** 洞是真的,但從來沒有人掉進去 —— 這正是補起來最好的時機,
因為不需要處理任何既有的污染。

## 契約

```
pcs_events.published_at 與 observed_event_time 是「來源值」。
它們在擷取時寫入一次,之後 API 永遠不可編輯。
提出的更正記在 pcs_event_corrections,放在來源值旁邊。
量測序列繼續讀來源值。
```

**更正是一項關於紀錄的主張,不是對紀錄的取代。**

為什麼是這兩個欄位而不是全部:它們是 `D_I,pub` 與 `t_onset` 直接量測的對象。
改標題不會改變任何已記錄的數字,改這兩個會。

## 實作

```js
export const IMMUTABLE_SOURCE_FIELDS = Object.freeze(["published_at", "observed_event_time"]);
```

`patchEvent`:
1. 先把 body 裡碰到不可變欄位的部分寫成稽核列;
2. `UPDATE` 只跑剩下的欄位;
3. 回應帶上 `corrections_recorded`,讓送出的人知道發生了什麼 —— 不是靜默忽略。

稽核列:`event_id`、`field`、`source_value`、`proposed_value`、`reason`、`actor`、
`status`、`created_at`。

三個刻意的決定:

- **提議值等於現存值 → 不是更正**,不寫列。
- **沒給理由 → `reason` 記 null**,不編一個出來。
- **`source_value` 取自資料列當下的值**,不是取自請求 —— 稽核的是資料庫說什麼,
  不是送出者說資料庫是什麼。

守門測試直接從 `routes.js` 原始碼讀出 `patchEvent` 的欄位過濾條件,
確認 `!IMMUTABLE_SOURCE_FIELDS.includes(key)` 還在。日後有人把它拿掉,測試會紅。

`migrations/0013_event_correction_audit.sql` —— 純新增,不 DROP、不 ALTER `pcs_events`。

## 順帶:那 962 列其實已經是修訂紀錄

今天做快照去重複時發現:`pcs_events` 用 `INSERT OR IGNORE` 寫入,事件列保留**第一版**;
而警報的修訂版帶著新的 `sent` 會成為**新的一列快照**。
全庫有 **962 列**這樣的快照,它們的 payload 是 PCS 唯一持有的修訂後文字。

**PCS 其實一直在記錄 NOAA 的修訂,只是記在一個沒有人當成修訂紀錄在讀的地方。**
回填時已經把這 962 列原封不動留下。要不要把它們接進 `pcs_event_corrections`
當成來源端修訂(相對於管理端更正)的歷史,是下一個可以談的題目 —— 本輪沒有做。

**對應啟動條件 3 的另一半(歷史稽核機制):完成,等驗收。**

---

## 套用與部署紀錄(2026-11-19 台北)

Alvin 授權後執行,並逐項檢查:

| 項目 | 結果 |
|---|---|
| `0012_li_history_sampling_policy.sql` | 已套用;`d1_migrations` 有紀錄 |
| `0013_event_correction_audit.sql` | 已套用;`d1_migrations` 有紀錄 |
| 六欄唯一性鍵 | `UNIQUE(observation_date, region_id, source_id, definition_version, sampling_policy_version, ingest_schema_version)` — 已生效 |
| 新欄位 | `sampling_policy_version`/`_fingerprint`/`sampling_completeness`、`alert_identity_contract`、`alert_count`、`row_count`、`first_observed_version_count`、`segment_divergence_count` 全部存在 |
| 索引重建 | `idx_li_history_date`、`idx_li_history_series` 都回來了;`pcs_event_corrections` 有 `idx_event_corrections_event` |
| `pcs_event_corrections` 結構 | 九欄如設計(`status` 預設 `RECORDED`) |
| 測試 | 453 通過 / 0 失敗 / 2 跳過(`npm test` 全套) |
| 部署 | Worker 版本 `13fe2598-f454-4ad5-92ac-bd8405e3867f`,backend commit `34a77e8` |
| 線上檢查 | `/api/system-status`、`/api/pcs/residual-state`、`/api/evidence-explorer` 皆 HTTP 200 |

未做:沒有寫入任何 `pcs_event_corrections` 列(那要真的改一筆事件),
沒有改擷取取樣(`ACTIVE_SAMPLING_POLICY` 仍是 `noaa_active_top100_6x_daily`),
沒有解除 `L_I` / `F_theta` 的 HOLD。

---

## 更正(2026-11-19,LI-P06B 查證後)

上面「順帶:那 962 列其實已經是修訂紀錄」一節說它們是 NOAA 的修訂,
**那是錯的**。原文保留,不靜默覆寫。

那 962 列是 **GDACS 896 筆與 USGS 66 筆**,涵蓋 68 個事件,不含任何 NOAA 列。
NOAA 的改版以新的事件 id 存在(`alert-identity.js` 量到 53,586 列 / 24,746 個 base),
要稽核 NOAA 的修訂得走那條路,不是這一條;而且 51,682 筆 NOAA 快照已在
2026-11-18 的回填中清空 payload,這套比對對 NOAA 已不可重現。

「PCS 其實一直在記錄來源的修訂,只是記在一個沒有人當成修訂紀錄在讀的地方」
這句話本身成立,只是記錄的是 GDACS 與 USGS,不是 NOAA。

接進 `pcs_event_corrections` 的構想,LI-P06B 已給出否定的理由:
來源端修訂與管理端更正是兩件事,不得等同;而且這 962 列裡有 894 列
(92.9%)PCS 保留的欄位一個都沒變,把它們寫成修訂紀錄會把供應方的
刷新節奏記成修訂。`pcs_event_corrections` 至今仍是 **0 列**。

另見 D5 末尾關於回填造成的 22 列血緣缺口。完整稽核見
`LI-P06B-SOURCE-REVISION-AUDIT.md`。
