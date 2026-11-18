# GPT 裁示 · LI-P05 驗收與 LI-P06 授權

> 2026-11-19(台北)。向 GPT 回報 0012 / 0013 套用與部署結果後取得。
> 回報內容見 `LI-P05-D6/D7/D8` 文末的「套用與部署紀錄」。

## 裁定:LI-P05 **CONDITIONAL PASS**

> 「Schema 與部署驗收通過;尚未完成效能及事件修正流程驗證。」

他明講這是**依回報裁定,尚未獨立查核 production D1**。

| 項目 | 裁定 |
|---|---|
| 0012、0013 migrations | PASS(回報) |
| 六欄唯一性鍵 | PASS(回報) |
| 新增八個欄位 | PASS(回報) |
| 三個索引恢復 | PASS(回報) |
| `pcs_event_corrections` 九欄 | PASS(回報) |
| 測試 453 / 0 / 2 | PASS(回報) |
| Worker `13fe2598` | 已部署(回報) |
| 三支 API HTTP 200 | PASS(**連通性**) |
| 事件修正實際寫入 | NOT TESTED |
| 246 筆 Cron CPU 實測 | PENDING |
| D1 `batch()` 子請求計數 | PENDING |

> 「HTTP 200 只證明端點可回應,不等於資料語意或完整性已通過驗證。」

他認定這一輪最重要的成果是:**L_I 的保存結構已能支援不同取樣政策並存,而且沒有提前啟用尚未驗證的新政策。**

## 三項 HOLD 維持不變

1. **`ACTIVE_SAMPLING_POLICY`** 仍是 `noaa_active_top100_6x_daily`。
   「新政策可以登記,但不能因為 schema 已完成就自動切換。現有截斷限制仍須明確揭露。」
2. **L_I HOLD**。「目前建立的是資訊殘差的資料基礎設施,還不是已驗證的資訊殘差指標。」
3. **F_θ HOLD**。「不得因為 L_I 的資料庫遷移成功,就恢復 PCS 合成指標。」

## LI-P06 授權的三項工作

### LI-P06A · 時間來源與資料血緣

四個欄位,**不能互相替代**:

| 欄位 | 意義 |
|---|---|
| `source_published_at` | 來源正式發布時間 |
| `first_seen_at` | PCS 第一次觀測到該來源版本的時間 |
| `persisted_at` | PCS 實際持久化時間 |
| `collection_batch_id` | 同一批擷取的識別碼 |

> 「尤其 `source_published_at` 不能用 `first_seen_at` 補造。來源未提供時,應明確記錄缺失。」

### LI-P06B · 962 筆 SOURCE_REVISION(唯讀)

**`SOURCE_REVISION` ≠ `ADMIN_CORRECTION`** —— 來源自行修訂不等於管理員修改。
要做:可追溯的分類、前後版本差異、來源證據、無法判定項目。
禁止:「因為事件數量多,就直接推論資料品質差或資訊殘差高」。

### LI-P06C · C_I 參考組成(他說這是下一輪最重要的科學工作)

候選參考向量:

```
C_I(t) = [ C_latency(t), C_revision(t), C_coverage(t), C_consistency(t) ]
```

- **Latency**:資料從來源發布到 PCS 可使用的延遲
- **Revision**:來源版本修訂行為
- **Coverage**:觀測涵蓋程度與取樣完整性
- **Consistency**:來源、事件與保存紀錄的一致性

> 「這只是 C_I 候選研究結構,不是已核准的 L_I 公式。」
> 每個分量仍須定義**分母、觀測窗口、缺失處理、方向性與參考基準**。
> 「`alert_count`、`row_count` 或 962 筆修訂事件,都不能直接當成資訊殘差。」

### 順序上的前置條件

> 「在變更擷取政策之前,先完成 246 筆 bounded window 的 Cron CPU 實測與 D1 `batch()` 子請求計數確認。」

## 限制(逐條照抄)

- 不切換 `ACTIVE_SAMPLING_POLICY`。
- 不解除 L_I HOLD。
- 不解除 F_theta HOLD。
- 不寫入 production `pcs_event_corrections` 測試資料。
- 不對 962 筆 SOURCE_REVISION 進行自動修正。
- 不以 SOURCE_REVISION 數量直接計算資訊殘差。
- 不自行部署新的 production migration 或 Worker。
- 不自行發布合成指標。
- 本輪先完成設計、唯讀證據及隔離測試,提交人工審查。

## 回報格式(每項工作都要列)

已確認事實 / 尚未確認事項 / 使用的資料與版本 / 科學及工程限制 / 測試結果 / 是否需要人工授權。

> 「不得將設計完成宣稱為 production implementation completed。」

## 他的結語

> 「LI-P05 的價值不是讓 L_I 更快出現數字,而是讓我們開始有能力區分
> 『地球事件真的改變了』與『觀測來源或資料版本改變了』。
> 這兩者如果沒有分開,未來 L_I 就很容易把資料系統的變動誤判成地球系統本身的資訊變動。」
