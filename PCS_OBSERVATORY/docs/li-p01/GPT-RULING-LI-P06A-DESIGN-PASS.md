# GPT 裁示 · LI-P06A DESIGN PASS,0014 暫緩,LI-P06B 放行

> 2026-11-19(台北)。回報前置量測與 LI-P06A 規格後取得。
> 回報依據:`LI-P06-PRECONDITION-CPU-AND-SUBREQUESTS.md`、`LI-P06A-TIME-LINEAGE-SPEC.md`。

## 裁定

**LI-P06A:DESIGN PASS。0014 遷移、擷取路徑修改、production 部署暫不授權。LI-P06B 可以繼續。**

他明講「依 Claude 提供的測試與量測報告裁定;尚未獨立重現」。

| 項目 | 裁定 |
|---|---|
| Cron CPU 隔離量測 | PASS(**估計模型**) |
| D1 逐句子請求分析 | PASS(計算) |
| D1 `batch()` 行為 | **DOCUMENTED,未實測** |
| 時間欄位語意盤點 | PASS |
| 0014 純增量設計 | DESIGN PASS |
| 測試 466 / 0 / 2 | PASS(回報) |
| Production migration | **NOT AUTHORIZED** |
| 擷取路徑修改 | **NOT AUTHORIZED** |

### 他對 CPU 與 batch 的保留

> 「這是**假資料庫環境下的 CPU 模型**,不是 production Cron 的端到端實測。因此可以支持下一階段設計,不能據此保證正式環境永遠低於 10 ms。」

> 「不能把『使用 batch 就能解決全部限制』當成已驗證事實。Rows read、rows written、批次大小、交易失敗處理仍要獨立檢查。」

同意的部分:**目前沒有足夠理由為了這項工作升級付費方案。**

---

## LI-P06A 的補充要求(七項)

1. **保留 `EXISTING_COLUMN_MAPPING`**,不新增與既有欄位語意重複的實體欄位。
2. **明確定義 `first_seen_at` 的記錄時點、精度及批次語意** ——
   > 「需要明確規定時間是在**發出請求、收到回應,還是完成解析**時記錄。若要代表首次取得,應選擇取得來源回應的明確邊界,並記錄時間精度。」
3. **區分來源時間語意**,新增來源契約欄位(本輪不要求加 production D1 欄位):
   ```
   source_time_semantics = SENT | UPDATED | UNKNOWN
   ```
   > 「不能因為 `published_at` 在 NOAA 代表 CAP sent,就把所有來源的 `published_at` 都宣告為 source publication time。」
4. **54,159 筆歷史的 `first_seen_at` 與 `collection_batch_id` 維持 NULL,不得推測回填。**
   歷史資料仍可用於符合其原始語意的描述分析,但不得納入需要 `first_seen_at` 的延遲分解序列。
5. **約 1,315 筆無法還原擷取出處的紀錄標示 `PROVENANCE_UNRESOLVED`** ——
   「不應直接推定為異常寫入或管理員修正」。
6. **延遲必須拆成兩段**,而且兩者都不是單純的「來源延遲」:
   ```
   D_source→seen    = t_first_seen − t_source
   D_seen→persisted = t_persisted  − t_first_seen
   ```
   > 「如果來源時間實際代表最後更新,必須另外命名,不能混進相同的參考序列。」
7. **狀態標籤**:`batch()` 標 `DOCUMENTED_NOT_RUNTIME_VERIFIED`;CPU 模型標 `ISOLATED_ESTIMATE`,不得宣稱 production Cron 已驗證。

---

## LI-P06B 授權:962 筆 SOURCE_REVISION 唯讀稽核

> 「需要把它設計成一份**可以讓人類真正審查的科學證據報告**,而不只是統計 962 筆。」

### 每筆至少要有的欄位

Event identity / Source ID / Source event identifier /
Previous version / Revised version /
Previous source timestamp / Revised source timestamp /
Previous payload hash / Revised payload hash /
Changed fields / Evidence reference /
Classification / Confidence · limitations

### 分類必須四分

```
SOURCE_REVISION | ADMIN_CORRECTION | INGEST_TRANSFORMATION | UNRESOLVED
```

- 不得將來源版本修訂等同於管理員修改。
- 不得直接以 `SOURCE_REVISION` 數量推導 `L_I`。

### 報告必須回答

- 962 筆總量核對與分類統計。
- 可追溯的前後版本差異。
- 無法還原來源證據的紀錄。
- 來源修訂時間與 PCS 持久化時間的語意差異。
- **目前資料是否足以支持 `C_I` revision 候選分量。**
- 明確列出不可識別、不可比較、不可計算的項目。

**所有操作僅限唯讀。**

---

## 仍未授權 / 保持不變

- Production migration `0014`
- 修改 `jobs.js` 擷取路徑
- 部署新的 Worker
- 切換 `ACTIVE_SAMPLING_POLICY`(維持 `noaa_active_top100_6x_daily`)
- 解除 `L_I` HOLD
- 解除 `F_theta` HOLD

**下一個決策點**:LI-P06B 完成後,先審 SOURCE_REVISION 的可識別性與資料品質,再進入 C_I 參考組成。不得直接進入 `L_I` 正式計算。

---

## 他的科學判斷

> 「PCS 原本記錄了資料**何時被保存**,卻沒有可靠地記錄資料**何時第一次被 PCS 取得**。
> 這兩個時間差異,會讓資料擷取、處理佇列、來源修訂與取樣頻率混在同一個延遲數字裡。」

> 「`L_I` 的研究不能只問『資訊變動了多少』,還必須問:究竟是**觀測對象改變、來源更新、PCS 擷取延遲,還是資料保存機制**造成的變化?」

> 「這次 LI-P06A 的成果非常重要,但它還是**資料測量能力的建設**,不是 `L_I` 已完成定義。」
