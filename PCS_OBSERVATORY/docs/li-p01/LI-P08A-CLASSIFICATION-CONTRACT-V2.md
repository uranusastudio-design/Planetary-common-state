# LI-P08A:分類契約 v2 —— 改用「有效時間」判斷

2026-11-20（台北）。設計與隔離測試,沒有接進擷取路徑,沒有套遷移,沒有部署。
模組 `cloudflare/src/pcs/change-classification.js`,測試 `test/change-classification.test.js`(17 條)。

## v1 答不出來的那一題

我在 Task B 的規則是看欄位名字:GDACS 的 `latitude` 屬於「描述現狀」,所以它變了就是演變。
GPT 指出這條規則蓋不住他舉的例子,他是對的:

| 情形 | 正確答案 | v1 的答案 |
|---|---|---|
| 颱風位置從 10:00 的 A 變成 **11:00** 的 B | 事件演變 | 演變 ✓ |
| 颱風位置從 10:00 的 A 變成 **10:00** 的 B | **來源重新分析 → 修訂** | 演變 ✗ |

同一個欄位、同一個來源,答案相反。**只有值的有效時間能分開它們。**
有一條測試直接把這個反例跑過 v1 與 v2,證明 v1 會答錯、v2 會答對。

v1 沒有刪掉,標成 `SUPERSEDED` 並保留 —— LI-P06B 與 Task A 是用它算的,結果要能重現。

## v2 的三個輸入

- `event_valid_time` —— 這個值在世界上何時為真
- `source_revision_time` —— 供應方何時最後動過這筆記錄
- `observation_semantics` —— 這個欄位在做哪一種陳述

`observation_semantics` 分五種:`STATE_AT_VALID_TIME`(某一刻的狀態樣本)、
`HISTORICAL_FACT`(已經發生的事,有效時間不會前進)、`EVENT_DESCRIPTOR`(描述整個事件,
放不進時間軸)、`PCS_DERIVED`、`UNDECLARED`。

**兩個時鐘在三個來源的位置:**

| 來源 | 有效時間 | 修訂時間 | 瞬時? |
|---|---|---|---|
| GDACS | `end_time`(GDACS `todate`) | `published_at`(`datemodified`) | 否 |
| USGS | 無(震源時刻不會前進) | `published_at`(`updated`) | **是** |
| NOAA | 無(CAP 訊息是一次發布) | `published_at`(CAP `sent`) | **是** |

**GDACS 的有效時間 PCS 本來就有。** `todate` 被 `gdacs.js` 解析成 `end_time`,
而 `jobs.js` 的保留規則是「事件列放不下的就放進快照」,所以 **896 筆 GDACS 快照全部帶著 `end_time`**。
這條規則不只適用於未來的資料,對已經存起來的語料就能跑。

## 判斷順序

1. 有人工更正 → `ADMIN_CORRECTION`
2. 原始位元組相同、輸出也相同 → `SOURCE_REFRESH`
3. 原始位元組相同、輸出不同 → **必須有 PCS 端版本變動**才判 `INGEST_TRANSFORMATION`;
   `parser_version` 與 `ingest_schema_version` 都沒動就是 `UNRESOLVED`
   (基礎:「相同位元組、相同程式卻產生不同輸出,來源與已知的 PCS 變動都解釋不了」)
4. 只有 PCS 自撰欄位變動 → 同樣要 parser 版本動過才算 PCS 的
5. 任何 `HISTORICAL_FACT` 欄位變動 → `SOURCE_CONTENT_REVISION`(過去被重新量測)
6. `UNDECLARED` 或 `EVENT_DESCRIPTOR` 變動 → `UNRESOLVED`
7. 只有狀態欄位變動,看有效時間:**前進 → 演變;不動 → 修訂;倒退或不明 → UNRESOLVED**

第 7 點的「不明 → UNRESOLVED」就是 GPT 加的那一刀。v1 在這裡會憑欄位名字答演變。

## 拿 896 筆重跑的結果

以 LI-P06B 的 GDACS 語料逐筆對前一筆重放(鏈首排除,因為事件列沒有有效時間的欄位),
854 步:

| | 步數 |
|---|---:|
| 沒有欄位變動,有效時間也沒動(只有 `datemodified` 動) | **673** |
| 沒有欄位變動,有效時間前進(同樣狀態、新的觀測窗口) | **128** |
| 狀態變動 + 有效時間前進 → `EVENT_EVOLUTION` | **49** |
| 歷史欄位變動 → `SOURCE_CONTENT_REVISION` | **2** |
| 只有描述性欄位變動 → `UNRESOLVED` | 2 |
| **狀態變動 + 有效時間不動** | **0** |

兩件事值得記下來。

**第一,673 步裡狀態沒動、有效窗口也沒動,只有 `datemodified` 在動。**
LI-P06B 是從延遲分布推斷「`datemodified` 是刷新時鐘」,現在有效時間直接把它看出來了 ——
**兩個獨立的證人指向同一件事。**

**第二,那條判修訂的分支在真實資料上一次都沒有觸發。** 53 個有內容變動的步驟,
有效時間**全部**前進,沒有任何一次「狀態變了、有效時間站著不動」。
所以 v2 的修訂分支目前**只有反例測試在撐**,沒有實測支持。
這一點寫進模組的常數裡(`valid_time_unchanged_with_state_change: 0`),有測試檢查它被誠實回報。

## 反例測試

GPT 要求「確保分類器不會將事件演化誤判為來源修訂」。測試涵蓋兩個方向:

- 演變不得被誤判成修訂:有效時間前進時必須回 `EVENT_EVOLUTION`
- 修訂不得被誤判成演變:有效時間不動時必須回 `SOURCE_CONTENT_REVISION`,
  而且同一組輸入餵給 v1 會得到 `EVENT_EVOLUTION`(把 v1 的錯誤固定下來,避免有人以為兩者等價)
- 有效時間缺一邊、兩邊都缺、或倒退 → 一律 `UNRESOLVED`
- 有效時間前進**不能**把 `UNDECLARED` 的欄位洗成演變
- 瞬時事件即使時鐘前進也仍然是修訂(地震沒有「現狀」)

## 尚未做

`event_valid_time` / `source_revision_time` / `observation_semantics` 目前是**邏輯契約**,
依 GPT 的裁示沒有新增任何資料庫欄位。GDACS 的 `region` / `title` 維持 `UNDECLARED`,
等 LI-P08B 查證官方定義。模組沒有被任何檔案 import,有測試擋住。

不執行 0014 或 0015、不修改 production D1、不部署、不啟用新取樣政策、
不推測回填歷史 `first_seen_at`、不解除 `L_I` 或 `F_theta` 的 HOLD。
