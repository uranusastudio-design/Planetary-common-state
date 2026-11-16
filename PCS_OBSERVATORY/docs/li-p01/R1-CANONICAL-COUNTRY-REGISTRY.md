# R1 · 全球國家識別層 · 對照表與衝突清單

> 2026-11-16 · 依 GPT 當日裁示 R1。**唯讀產出,沒有覆寫任何來源資料、沒有部署。**
> 產物:[`cloudflare/data/country-registry.json`](../../../-PCS-Backend-knowledge-v2/cloudflare/data/country-registry.json)(84 KB)

## GPT 裁示的要點(我據以執行的)

> **PCS 必須建立全球統一的國家識別層,但不能把國家、地理區域與事件分類混成同一套識別碼。**
>
> 最需要先修正的是 GDELT 的國家代碼…**這是資料身分錯誤,優先度高於任何新面板功能。**
>
> **LI 必須排在全球區域與事件資料治理完成之後**,否則 LI 的計算會繼承錯誤的國家、事件類型與時間語意。

他另外設了四條我在執行時守住的界線:

1. **座標只能作為異常偵測與輔助驗證,不能取代正式國家代碼對照。**
2. **不要用 bounding box 取代國界。**
3. **選單不得只依當前事件資料動態產生** —— 要分「可選取」與「目前有資料」。
4. **科索沃、西撒哈拉等不強制映射,不由 PCS 自行裁定政治地位。**

---

## 一、對照表的出處

```
source_url   https://raw.githubusercontent.com/datasets/country-codes/master/data/country-codes.csv
retrieved_at 2026-11-16
row_count    249
evidence     OFFICIAL_CROSSWALK
```

**映射由這份對照表決定,不由座標決定。** 座標只寫進衝突項目的
`coordinate_hint`,並明確標 `use: "ANOMALY_DETECTION_ONLY"`。

---

## 二、結果

```
來源識別值                     174   (GDELT 163 個 FIPS + Ticketmaster 11 個國名)
已映射                         165   覆蓋 3,227 / 3,314 筆事件 = 97.4%
去重後、目前有資料的國家        156
選單可選國家                   249   ← 完整 ISO 目錄,不是只有有資料的
未映射                           9   87 筆事件
```

**GPT 說的那一點成立:175 不是國家數。** 去重之後是 **156**。

### 選單行為(依裁示第 3 條)

| 狀態 | 數量 | 畫面應該 |
|---|---:|---|
| 可選取 | **249** | 全部列出 |
| 目前有資料 | **156** | 可標示筆數 |
| 可選但零筆 | **93** | **顯示「零筆」,不是「不存在」** |

---

## 三、未映射的 9 個 —— 等裁示,我沒有自己決定

座標中心僅供人工辨識,**不是映射依據**。

| 狀態 | 來源 | 原始值 | 筆數 | 座標中心 | 備註 |
|---|---|---|---:|---|---|
| `REVIEW_REQUIRED` | Ticketmaster | `Great Britain` | 46 | 51.8N 0.5W | 官方檔案 **26 個名稱欄位沒有一個叫 Great Britain**;ISO 名稱是 United Kingdom of Great Britain and Northern Ireland。**名稱比對不得自動升級為 VERIFIED**,故未映射 |
| `AMBIGUOUS` | GDELT | `NL` | 20 | 52.3N 5.2E | 對照表給兩個候選 `BQ` / `NL` |
| `NO_ISO_EQUIVALENT` | GDELT | `RI` | 7 | 44.1N 20.8E | |
| `NO_ISO_EQUIVALENT` | GDELT | `WE` | 4 | 31.8N 35.2E | |
| `NO_ISO_EQUIVALENT` | GDELT | `RB` | 4 | 44.8N 20.5E | |
| `NO_ISO_EQUIVALENT` | GDELT | `OS` | 3 | 51.2N 13.7E | |
| `NO_ISO_EQUIVALENT` | GDELT | `KV` | 1 | 42.6N 21.0E | |
| `NO_ISO_EQUIVALENT` | GDELT | `GZ` | 1 | 31.4N 34.4E | |
| `NO_ISO_EQUIVALENT` | GDELT | `OC` | 1 | 10.0S 70.0E | 座標在印度洋,不像陸地實體 |

**這 87 筆事件沒有被丟掉。** 它們保留原始識別碼、名稱與幾何,
在選單上應歸入「未對應」而不是消失 —— 依裁示「不能因為沒有 ISO 對應就把事件丟掉」。

**`Great Britain` 這一筆最值得注意:** 它是最大的一塊(46 筆),
而且它**不是政治爭議,是名稱比對缺口**。只要核准一條
`Great Britain → GB` 的別名,證據等級標成
`INFERRED_PENDING_REVIEW` 或人工核可後的 `OFFICIAL_CROSSWALK`,就能解掉。
**但那要你核准,我不自己加。**

---

## 四、FIPS 當成 ISO 會錯成什麼(已映射部分的實證)

| 原始 | FIPS 實際 | canonical | 若誤當 ISO | 影響筆數 |
|---|---|---|---|---:|
| `CH` | 中國 | `CN` | 瑞士 | 70 |
| `NI` | 奈及利亞 | `NG` | 尼加拉瓜 | 131 |
| `IS` | 以色列 | `IL` | 冰島 | 72 |
| `AU` | 奧地利 | `AT` | 澳洲 | 8 |
| `SW` | 瑞典 | `SE` | 史瓦帝尼(SZ)/無 | 13 |
| `UK` | 英國 | `GB` | (非 ISO 代碼) | 136 |

**光這六個就是 430 筆事件會被標到錯的國家。**

---

## 五、檔案結構

```json
{
  "crosswalk":  { "source_url": "...", "retrieved_at": "...", "row_count": 249,
                  "evidence_type": "OFFICIAL_CROSSWALK" },
  "canonical_standard": "ISO 3166-1 alpha-2",
  "source_mappings": [
    { "source": "GDELT", "raw_country_code": "CH", "raw_code_system": "FIPS_10_4",
      "canonical_country_id": "CN", "canonical_name": "China",
      "mapping_basis": "OFFICIAL_CROSSWALK", "mapping_status": "MATCHED",
      "mapping_version": "v1", "event_count": 70 }
  ],
  "conflicts": [ { "...": "...", "coordinate_hint": { "use": "ANOMALY_DETECTION_ONLY" } } ],
  "countries":  [ { "canonical_country_id": "JP", "name": "Japan",
                    "selectable": true, "has_data": true, "event_count": 12 } ]
}
```

**原始值、原始代碼系統、來源與映射證據全部保留,沒有任何欄位被覆寫。**

---

## 六、還沒做的(依 GPT 核准的順序)

| 階段 | 內容 | 狀態 |
|---|---|---|
| **R1** | canonical country registry | **本文件。對照表與衝突清單已產出,等裁示 9 個例外** |
| **R2** | 事件分類映射契約 + 三面板查詢契約 | 未開始 |
| **R3** | ACLED OAuth 獨立診斷 | 未開始 |
| **LI-P02** | 四個資訊殘差 | **排在 R1/R2 之後**(GPT 明確要求) |

### R1 尚未做的兩件

* **把 registry 接上後端** —— 需要在 `/api/mass-gatherings` 的每筆事件加上
  `canonical_country_id`,**不覆寫 `country`**。要你核准才改程式。
* **`COUNTRY_MEMBERSHIP` 與 `SPATIAL_INTERSECTION` 分開** ——
  依裁示,國家歸屬與矩形命中是兩種關聯,不得互相冒充。
  目前 `placeEvent()` 只做後者。

---

## 七、等核准的三件

1. **`Great Britain → GB`** 的別名(46 筆,最大一塊,非政治爭議)
2. **`NL` 選 `NL` 還是 `BQ`**(對照表給兩個候選)
3. **其餘 7 個特殊實體**的呈現方式 —— 依裁示不強制映射,
   但畫面上要怎麼讓它們「可被查到而不被歸錯國」,需要你與 GPT 定
