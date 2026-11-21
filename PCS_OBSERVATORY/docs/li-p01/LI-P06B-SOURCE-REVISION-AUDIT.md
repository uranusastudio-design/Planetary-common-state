# LI-P06B:962 筆修訂紀錄的唯讀稽核

2026-11-19（台北）。全程唯讀:一句 SELECT,沒有任何寫入。
生成工具 `cloudflare/scripts/audit-source-revisions.mjs`,測試 `test/source-revision-audit.test.js`(9 條)。
逐列證據 `evidence/LI-P06B-REVISION-STEPS.md`,統計 `evidence/LI-P06B-SUMMARY.json`。

GPT 的要求是「可以讓人類真正審查的科學證據報告,而不只是統計 962 筆」。
下面每一個數字都附得出列。

---

## 先更正一件事:這 962 筆不是 NOAA

LI-P05-D5 與 D8 把它們寫成「NOAA 警報的修訂版帶著新的 `sent` 成為新快照」。**那個解釋是錯的。**

| 來源 | 修訂列 | 事件數 |
|---|---:|---:|
| GDACS | 896 | 42 |
| USGS Earthquake Hazards Program | 66 | 26 |
| NOAA National Weather Service | **0** | — |

NOAA 一筆都沒有,而且不可能有:NOAA 的 id 自己帶版本號,改版會變成**另一個事件 id**,
事件列與快照列一起新增、彼此一致,永遠不會出現「快照與事件列不符」。
全庫 51,682 筆 NOAA 官方快照對 51,682 個事件 id —— 一對一。

真正會落進這 962 的是 **id 跨改版不變的來源**:GDACS 的 `gdacs-FL-1104081`、
USGS 的 `usgs-nc75417557`。這種 id 再次送達時,`pcs_events` 的 `INSERT OR IGNORE` 擋住了
更新(事件列永遠停在第一版),而快照 id 含 `published_at`,於是新增一列。

**所以這份稽核真正的範圍是:GDACS 與 USGS,68 個事件,2026-07-23 至 2026-11-17。**

---

## 總對帳

962 筆全部對上,沒有無法歸戶的列。

| 分類 | 筆數 | 佔比 |
|---|---:|---:|
| `UNRESOLVED` | **894** | 92.9% |
| `SOURCE_REVISION` | **67** | 7.0% |
| `INGEST_TRANSFORMATION` | **1** | 0.1% |
| `ADMIN_CORRECTION` | **0** | 0% |

`ADMIN_CORRECTION` 是 0 不是「沒查」:`pcs_event_corrections` 全表 **0 列**。
0013 建好的管理端更正機制從未被使用過,所以沒有任何一筆修訂是人為宣告的。

**894 筆 UNRESOLVED 的意思要說清楚**:不是資料壞了,是 PCS 保留的欄位**一個都沒有變**。
只有來源時刻動了。PCS 對這些來源沒有保留供應方原始記錄(`source_record` 在 962 筆裡
**全部是 null** —— CAP 原文保留是 NOAA 專屬的 v2 擷取),所以「供應方悄悄改了別的欄位」
與「供應方只是重新發布了同一份記錄」在 PCS 手上**無法區分**。只能標 UNRESOLVED。

---

## 可追溯的版本差異:68 筆

### GDACS 自己帶版本號,藏在網址裡

`https://www.gdacs.org/report.aspx?eventid=1104081&episodeid=17&eventtype=FL`

`episodeid` 就是 GDACS 的修訂計數器。896 筆 GDACS 列**全部**解得出 episode。

| | 筆數 |
|---|---:|
| episode 前進,且內容有變 | **62** |
| episode 未動,但內容有變 | **2** |
| episode 未動,只有時刻變 | **832** |

**832 筆(92.9%)是 GDACS 在同一個 episode 上反覆更新時間戳。**
GDACS 的 `published_at` 取自 `datemodified`(見 `src/providers/gdacs.js:57`),是一個
「最後修改」時鐘,不是發布時刻。它會動,記錄不必跟著動。

**那 2 筆 episode 沒前進卻改了內容的,是這份稽核最該被人看的兩列:**

- `gdacs-DR-1027450` episode 12:乾旱事件的國家清單多了 Kenya,
  `observed_event_time` 從 2026-06-21 往前改到 **2026-05-21**(事件起算日提早一個月),
  代表座標移動約 1,000 公里。episode 沒變。
- `gdacs-EQ-1573141` episode 1741837:警戒等級 **Red(3)降為 Orange(2)**。episode 沒變。

**結論:GDACS 的 episodeid 不是可靠的修訂鍵。** 用它判斷「有沒有改」會漏掉實質變更。

### USGS 完全沒有版本識別

66 筆 USGS 列裡沒有任何版本欄位,`source_record` 也是 null。4 筆有內容變動:

| 事件 | 變動 |
|---|---|
| `nc75417557` | 震央描述 4 km N → **3 km N** of San Leandro;起時 +0.040 s |
| `us6000tlrj` | 269 km SSE of Dunhuang → **270 km WSW of Yanglong**(重新定位 12.7 km);起時 −1.183 s |
| `us7000tgrk` | 起時 +0.906 s |
| `us6000tgb9` | 更名為「2026 Uto, Japan Earthquake」(USGS 原文尾端帶一個不斷行空格) |

這四筆是地震複審的結果,科學上是真的修訂。但 **PCS 無法說出它們是第幾版**,
只能說「PCS 握有的前一份 → PCS 握有的後一份」。

### 變動欄位分布(67 筆 SOURCE_REVISION)

`latitude` 64、`source_url` 62、`longitude` 61、`region` 25、`title` 23、`event_summary` 23、
`observed_event_time` 5、`why_it_matters` 2。

座標變動要分開讀:USGS 的 3 筆是**重新定位**(0.45 / 6.5 / 12.7 公里),
GDACS 的 61 筆中位數 **220 公里**、最大 2,997 公里 —— 那是颱風在移動、乾旱範圍在擴張,
**不是更正**。同一個欄位在兩個來源有兩種意思,不能合併成一條序列。

---

## 沒有可回溯來源證據的紀錄

1. **894 筆 UNRESOLVED** —— 前述。PCS 有兩個時刻、沒有兩份記錄。
2. **73 個 GDACS episode 從未被 PCS 擷取。** 62 次 episode 前進裡有 22 次跳號
   (跳 2 到 23 不等)。PCS 握有的 episode 轉換是 62 / 135 = **45.9%**。
   中間那 73 版發生過什麼,PCS 沒有資料,也不可能回填。
3. **22 列在 2026-11-18 的回填中被抹掉。** 回填的比對條件有十個欄位,
   **不含 latitude / longitude**。GDACS/USGS 共 108 列被判定為重複而清空 payload;
   其中 86 列是每個事件的第一筆快照(與事件列同義,可從事件列重建),
   **剩下 22 列不是**。它們當時是否帶著改過的座標,現在已經無法查證 —— payload 沒了。
   這是 PCS 自己造成的缺口,上限 22 列,無法量測,只能標出來。
4. **NOAA 的修訂無法用這套方法查。** 51,682 筆 NOAA 快照全部在回填中被清空,
   現在只剩 `{data_state, source_record}`。NOAA 的改版本來就以新事件列存在
   (`alert-identity.js` 量到 53,586 列 / 24,746 個 base),要稽核得走那條路,不是這條。

---

## 來源修訂時刻 與 PCS 持久化時刻 的語意差別

這兩個時刻在資料表裡只差一個欄位,意思差很遠。

| | 欄位 | 誰的時鐘 | 取自哪個來源欄位 |
|---|---|---|---|
| 來源修訂時刻 | `payload.published_at` | 供應方 | GDACS = `datemodified`(`providers/gdacs.js:57`)、USGS = `updated`(`pcs/jobs.js:224`),兩者語意都是 **UPDATED**,不是 SENT |
| PCS 持久化時刻 | `pcs_data_snapshots.retrieved_at` | PCS 的寫入當下 | 含排程間隔,再加 PCS 自己的寫入佇列 |

量到的落差(962 筆全體):中位數 **6.1 分鐘**,p90 241 分鐘,最大 5,709 分鐘(95 小時)。
只看 67 筆真修訂:中位數 **200.5 分鐘**(3.3 小時),p90 1,319 分鐘。

**兩個中位數差 33 倍,這件事本身就是證據。**
時刻變但內容不變的那 894 筆,落差只有 6 分鐘 —— 也就是說那個時間戳是在 PCS 來抓之前
不久才被動過的,它跟著供應方的刷新節奏走,不跟著記錄的內容走。
而真正改了內容的,PCS 平均要 3.3 小時後才看見,那是取樣間隔決定的。

三件必須講明的限制:

- `retrieved_at` 是 **PCS 寫入的時刻**,不是 PCS 第一次握有那批位元組的時刻。
  兩者之間隔著解析與寫入佇列(LI-P06A 量到同批最多 108 秒)。`first_seen_at` 正是為此而設,
  而 0014 尚未套用,所以**這 962 筆沒有任何一筆有 `first_seen_at`**。
- 上面所有落差都是 `D_update_to_seen` 的粗估版本,語意是 UPDATED,
  **不可以**與 NOAA 的 `D_source_to_seen`(SENT)併成同一條序列。這是 LI-P06A 已經寫進
  `decomposeDelay` 的 `comparable_series: false`。
- 鏈首那一步比的是「事件列 → 第一筆快照」。事件列的 `created_at` 是持久化時刻,
  不是來源時刻,所以鏈首的落差不具備與後續步驟相同的意義,已在證據表中逐列標註。

---

## 這些資料夠不夠支撐 C_I 的 revision 分量?

**不夠。現在不行。** 四個理由,每一個都足以單獨否決:

1. **數的是供應方的刷新節奏,不是修訂。** 962 筆裡 894 筆沒有任何內容變動。
   直接把 962 當修訂次數,量到的是 GDACS `datemodified` 多久動一次。
2. **覆蓋率 45.9%,而且有偏。** 73 個 episode 沒進來。漏掉的不是隨機抽樣 ——
   更新密集的大事件更容易在兩次取樣之間連跳好幾版,所以愈重要的事件漏得愈多。
3. **分母不存在。** 修訂率要有「總共發布了幾版」當分母。
   GDACS 可以從 episode 跳號推出下界(135),USGS **完全無法** ——
   沒有版本號、沒有原始記錄。兩個來源不同構,不能加總。
4. **只有兩個來源、68 個事件。** 全庫 54,000 筆事件裡,佔 0.13%。
   NOAA 那 99.8% 走的是完全不同的修訂路徑,不在這套量測之內。

**可以先做、而且不需要新授權的替代做法**:把 GDACS 的 episode 跳號當成一個
**覆蓋率下界指標**(PCS 握有 62 / 135 版),標 UNVALIDATED、只對 GDACS 成立、不入合成指標。
它回答的是「PCS 漏看了多少次更新」,不是「來源改了幾次」—— 後者 PCS 目前答不出來。

---

## 明確列出:哪些無法識別、無法比較、無法計算

**無法識別**
- USGS 的任何一筆修訂是第幾版(無版本欄位、無原始記錄)。
- 894 筆 UNRESOLVED 的來源端到底有沒有改(無原始記錄可比對)。
- 2026-11-18 被抹掉的那 22 列原本帶著什麼(payload 已覆寫,上限 22)。
- 73 個未擷取的 GDACS episode 的內容。
- 全部 962 筆的 `first_seen_at`(欄位尚未存在;0014 未套用)。

**無法比較**
- GDACS/USGS 的 `D_update_to_seen` 與 NOAA 的 `D_source_to_seen`(語意不同,SENT ≠ UPDATED)。
- GDACS 的座標變動與 USGS 的座標變動(前者是事件移動,後者是重新定位)。
- 鏈首步驟與鏈中步驟的落差(鏈首的基準是持久化時刻)。
- 回填前後的 NOAA 快照(原文已清空,比對條件已不可重現)。

**無法計算**
- 任何來源的修訂率(分母不存在)。
- 修訂幅度的統計量(樣本 67 筆,跨兩個不同構來源)。
- `C_I` 的 revision 分量(上一節四項)。
- 修訂的偵測延遲分布(`retrieved_at` 混入 PCS 寫入佇列,`first_seen_at` 尚未存在)。

---

## 本輪沒有做、也沒有被授權的事

不套用 0014、不修改 `jobs.js`、不部署、不寫入 `pcs_event_corrections`、
不把這 962 筆接進任何指標、不解除 `L_I` 或 `F_theta` 的 HOLD、不切換取樣政策。
這份報告是設計與唯讀證據,**不是 production implementation completed**。

建議下一步交人工審查:(a) 上面那條 GDACS 覆蓋率下界指標要不要做;
(b) 要不要為 GDACS/USGS 保留原始記錄(等同把 NOAA 的 v2 擷取推廣到這兩個來源),
因為沒有它,894 筆 UNRESOLVED 永遠是 UNRESOLVED。

---

## 更正(2026-11-20,LI-P08B 查證後)

上面「沒有可回溯來源證據的紀錄」第 2 點寫:
「中間那 73 版發生過什麼,PCS 沒有資料,**也不可能回填**。」

**後半句錯了。** GDACS 自己有逐 episode 的封存:
`gdacs.org/contentdata/resources/{type}/{eventid}/rss_{eventid}_{episode}.xml`。
2026-11-20 逐一測過那 73 版,**73 / 73 回 HTTP 200,每一筆都是完整記錄**。

正確的說法是:那 73 版是 PCS **沒去拿**,不是拿不到。對 GDACS 而言是**取樣缺口**,
不是證據缺口。對 USGS 仍然成立 —— USGS 沒有版本識別,也沒有對應的封存。

封存檔另外帶著逐版的 `pubDate`(真正的發布時刻),而 PCS 用的 `geteventlist`
端點只給 `datemodified`。詳見 `LI-P08B-GDACS-OFFICIAL-SEMANTICS.md`。
