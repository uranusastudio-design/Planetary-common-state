# LI-P05 交付 2 · 穩定警報 ID 與首次觀測版本契約

> 2026-11-18(台北)。後端 commit `d356fb3`。**2026-11-19 已套用遷移並部署 —— 見文末紀錄。**
> 全部量測為唯讀查詢。

## 他留下的那個問題

裁示說觀測單位是「警報」而不是「警報版本」,但上一輪報告裡浮現第三種單位,
他的裁示沒有分到那一層:

> 13,641 列 / 11,616 個(警報, 分段)/ 4,388 個警報 base ——
> **「警報」是指 base 還是 (base, 分段)?**

## 答案:base。而且資料說得很乾脆

NOAA 的 id 拆解為

```
noaa-urn:oid:2.49.0.1.840.0.<40 位十六進位訊息摘要>.<分段>.<版本>
\________________ 68 字元:base ________________/
```

全庫 53,586 列,**全部可解析**:

| 單位 | 數量 |
|---|---:|
| base | 24,746 |
| (base, 分段) | 49,050 |
| (base, 分段, 版本) | 53,586 |

**6,668 個 base 帶一個以上的分段,最多 43 個。** 其中:

| | 數量 | 佔多分段 base |
|---|---:|---:|
| 所有分段共用同一個 `sent` | **6,663** | **99.9%** |
| 分段之間區域不同 | 6,643 | 99.6% |
| 分段之間 onset 不同 | 3,082 | 46.2% |
| 分段之間 `sent` 不同 | **5** | 0.08% |

**分段是同一則訊息、同一個發布時刻下的不同區域區塊。** 把分段當成觀測,
等於把同一個發布時間餵進樣本最多 43 次 —— 正是裁示要禁止的加權。

## 契約(`noaa_alert_base_v1`)

```
alert_id       := substr(id, 1, 68)
t_published    := 該 base 所有列中最早的 sent
t_first_ingest := 該 base 所有列中最早的 created_at
d_j            := t_first_ingest − t_published
version_state  := FIRST_VERSION_OBSERVED   若最早收錄那列的版本 = 1
                  FIRST_OBSERVED_VERSION   否則
```

**合併是安全的,這一點有量過。** base 內部的收錄時間極度集中:
4,450 個 base 中,最大時間跨度 **44 秒**,超過 60 秒的 **0 個**。
一則警報從來不會被截斷機制拆到兩次擷取之間,所以它的「首次收錄時間」沒有歧義。

### FIRST_OBSERVED_VERSION:5.96%,不是 10.6%

以 base 為單位,31 天 4,450 則警報:

| | 數量 | |
|---|---:|---:|
| 最早收錄即為版本 1 | 4,185 | 94.0% |
| 最早收錄已是改版後 | **265** | **5.96%** |

比上一輪的 10.6% 低,因為那是以 (base, 分段) 計的 —— 一則警報只要最早那一列是版本 1
就算數。這 265 則**標記而不回推**:真正的首次發布時間不可得,假裝知道就是捏造觀測。

### 那 5 個分段 `sent` 不一致的 base

取最早的 `sent`,並寫入 `segment_divergence_count`。不平均、不丟棄。
程式區分「版本更新帶來較晚的 sent」(正常)與「同一版本的不同分段 sent 不一致」(異常),
只有後者算異常。

## 順手抓到的一個現行缺陷:U_I 高估 4.6 倍

`updateRate` 原本以 base 分組、數**相異 id** 當版本數。
那會把區域區塊當成更新。31 天窗口:

| | |
|---|---:|
| 原本算出的「更新數」 | **9,391** |
| 真正的版本更新數 | **2,024** |
| 高估 | **4.64 倍** |

正確定義:更新 = 同一個 **(base, 分段)** 出現更高的版本。已修正並加測試。
`updateRate` 只被未排程的每日工作使用,沒有任何線上頁面讀它,不涉及任何凍結。

## 實作

- `src/pcs/alert-identity.js` —— 契約本身,十條測試。
- `src/pcs/information-residual.js` —— `updateRate` 改以 (base, 分段) 計版本。
- `src/pcs/li-daily-observation.js` —— C_I、D_I,pub、組成全部改以**合併後的警報**計算;
  每日列新增 `alert_count`、`row_count`、`first_observed_version_count`、
  `segment_divergence_count`、`alert_identity_contract`。
- 沒有 `t_published` 的警報**仍然進分母**,記為 `missing_timestamp`。
  第一版我把它過濾掉了 —— 那會讓它同時從分子和分母消失,等於沒發生過。測試擋下了。

**對應啟動條件 1(警報識別與首次觀測版本規則凍結):程式與測試完成,等核准凍結。**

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
