# MPLI · Step 1 — Inventory and Feasibility Report
**2026-10-19 · STATUS: REPORT ONLY · 沒有寫任何引擎,沒有改任何凍結圖元**

> 交付順序第一項。照 GPT 給的五欄證據標準記,**五項不能互相推導**。
> `Code Present` · `Test Evidence` · `Production Reachable` · `Real Browser Evidence` · `Human Accepted`
>
> **這份報告裡所有的「現況」都是 Claude 的觀測,不是獨立核驗。** Human Accepted 全欄空白或 PENDING,照裁定不補成 PASS。

---

## 0 · 先更正一件 Alvin 問到的事

問:「播放鍵也都好了?」**答:沒有都好。** 實測(非回想):

| | |
|---|---|
| 兩支 PCS script 都掛上的頁面 | **17 / 17** |
| **實際會長出播放鍵(transport)的** | **12 / 17** |

沒有的五個,以及當初寫在能力表裡的理由:

| 頁面 | level | 為什麼沒有 |
|---|---|---|
| `point-cloud` | LEVEL_0_NONE | 三個滑桿沒一個是時鐘。**點集沒有順序,動畫會替它發明一個** |
| `vector` | LEVEL_0_NONE | 唯一的滑桿是箭頭大小 |
| `vector-field` | LEVEL_0_NONE | 三個控制項全在「怎麼畫箭頭」。**掃描需要場真正擁有的參數** |
| `4d-point-state` | LEVEL_0_NONE | **第四個分量不是時間,除非來源這樣說** |
| **`mesh`** | LEVEL_0_NONE | `sub` 是真的標本參數,但掃描它看起來像「曲面隨時間自己變細」· **`rulingNeeded: true`** |

前四個是**刻意不給**:給了就是發明一個不存在的時鐘。第五個擋在**裁定 ①**。

**Level 2(來源演化)一行都還沒寫。** 它擋在手動輸入身分的裁定後面。

---

## 1 · 既有字典(含凍結條目)

| 項目 | 數 | 狀態 |
|---|---|---|
| `PRIMITIVES_3D` | **16** | FROZEN |
| `REPRESENTATION_LAYER_4D` | 第 17 條 `4D.REPRESENTATION.POINT_STATE` | **FROZEN v1.0** |
| nD 條目(尚無標本) | 7 | `NO_SPECIMEN_YET` |

每條凍結條目綁死四個檔案:`module` / `renderer` / `acceptance` / `preview`。
→ **MPLI 不得改動其中任何一個的語義。** 這是 Step 1 要回報的第一條邊界。

---

## 2 · Paper Analysis 接點

`pcs-paper-*.js` 共 **8 支**:`anchor` · `binding` · `claims` · `evidence` · `ingestion` · `mathematics` · `referents` · `structure`。

其中與 MPLI 直接相關:
- **`pcs-paper-binding.js`** — PA-08 語義綁定,BIND_STATUS 8 種、GATE G01–G07、MAPPING_CHECK M01–M08。**MPLI 的「圖像對應到哪一條來源」必須走這裡,不得另開一條路**
- **`pcs-paper-mathematics.js`** — `meaningFromShape()` 永遠 throw。**這條直接支持 GPT 的 Axis A 裁定:標準形是方法與證據,不是結論**
- **`pcs-paper-evidence.js`** — `silenceScopeRecord`,沒有足夠範圍不給 SOURCE_SILENT

## 3 · Formula Explorer 接點

`pcs-formula-input.js`(`userExpression` 保留原文不改寫、`parseSyntax` 每條路徑都回 `meaningDerived: false`)
`pcs-formula-card.js`(八欄卡、`structuralCandidates`、`MATCH_STRENGTH`)
`pcs-formula-explorer-view.js`(線上那一塊)
`pcs-reference-corpus.js`(今天交的 13 筆提案)

**衝突回報:** `MATCH_STRENGTH` 現在有 `ESTABLISHED_REFERENCE` 這個槽,註解寫著「Needs the reference corpus. Ruling 4.」。照 GPT 的裁定,它**不該**由標準形比對直接填滿 —— 要改成 Axis A 的欄位(`canonicalCollision` / `matchedEntryIds` / `normalizationMethod` / `assumptions` / `corpusCoverage`)。**這是我今天交的語料提案需要改的地方,我沒有自己改,等裁定落定。**

## 4 · 研究卡 schema 與出處處理

- `pcs-card-layout.js` — 版面契約(含那個第四選項:放不下往下延,卡上寫 `⌄ more below · nothing was dropped`)
- `pcs-formula-card.js` — 八欄
- **`pcs-math-structure-schema.js` —— 這支是 MPLI 最大的可重用資產**

它已經有:`DIMENSION_KIND` · `ENTRY_KIND` · `SUPPORT_STATUS` · `CONTEXT_SCOPE` · `PREDICATE` · `STRUCTURE_TYPE` · `DISPLAY_STATE`,以及 `provenance()` · `relation()` · `entity()` · `structure()` · `failureTrace()` + `FAILURE_STAGE`。
**帶出處的結構化數學層已經存在,MPLI 不必從零打造。**

---

## 5 · 2D / 3D / 4D 渲染能力

### 2D —— 有,而且比我預期的多
**`pcs-geometry-svg.js`**:宣告 33 種 kind,**支援 23**,不支援 10
(`ANGLE` `BOUNDARY` `ELLIPSE` `INTERSECTION` `LINE` `PLANE` `PROJECTION` `SCALAR_FIELD` `SPHERE` `VECTOR_FIELD`)。
`rendererCoverage()` 會自己報這個數字 —— **覆蓋率是程式自己說的,不是我數的**。

搭配 **`pcs-mathematical-sketch.js`**(`sceneSpec` → `buildSketch` → `extractFeatures`),2D 這條管線是通的。

### 3D / 4D
16 個 `pcs-primitive-*-render.js` + `pcs-math-renderer-3d.js` + `pcs-math-renderer-nd.js` + 4D 四支。

---

## 6 · GPT 指名要看的五件事 —— 回答

### 6.1 17 個 viewer 哪些真的能承載圖像代數語義?

**初步判斷:一個都不能,原樣的話。**

理由不是它們不好,是**軸不對**。17 個 viewer 承載的是**幾何標本**(球、錐、等值面),它們的參數是幾何量。圖像代數要的是 **typed nodes / ports / strings / charge labels** —— 這些在 23 種支援的 SVG kind 裡**一個都沒有**。

最接近的三個,以及為什麼仍然不夠:

| 條目 | 接近在哪 | 為什麼不夠 |
|---|---|---|
| `STREAMLINE_TUBE` | 是「弦」的形狀 | 沒有 typed port,也沒有電荷標籤;**形狀像不等於語義在** |
| `BRANCHING` / `CONVERGENCE`(SVG kind) | 有分叉與匯流的拓樸 | 是描述現象的形狀詞,不是代數組合子 |
| `pcs-math-structure-schema` 的 `relation()` | 有主詞/謂詞/受詞 + 出處 | 是**關係**不是**圖**;沒有平面佈局與可改寫性 |

**這正是 GPT 要我回答的那句「而不只是畫出相似的形狀」。答案是:相似的形狀有,語義沒有。**

### 6.2 要不要獨立的 typed diagram AST / rewrite-rule registry / 代數驗證層?

**三個都要,而且三個都不存在。** 我搜過 `rewriteRule` / `REWRITE` / `astNode` / `AST` —— **在非測試的 PCS 模組裡零命中**。

| 要新增 | 為什麼不能沿用 |
|---|---|
| typed diagram AST | `mathematical-sketch` 的 `sceneSpec` 是**畫面**規格,沒有型別與接口 |
| rewrite-rule registry | 完全不存在。而且 GPT 要求每條規則帶六個欄位(定義/定義域與對應域/適用條件/代數驗證方法/來源/已知限制) |
| 代數驗證層 | 沒有矩陣運算。`matrix` 的命中都是**版面重建**(`pcs-matrix-layout-reconstruction.js`)與論文結構,**不是線性代數** |

最後一條最要緊:**Step 3 要求「用獨立計算的矩陣或代數結果驗證」,而 PCS 現在算不出 Pauli 算符的乘積。** 這是本次最大的缺口。

### 6.3 第一個 Jaffe–Liu 案例

**還不能指定。** 我沒有讀過原始論文,而且照老規矩我不從二手敘述推規則。
`REFERENCE CITATION ≠ RULE PROOF`(GPT 今天加的那條)直接適用:**文獻提到某種圖像語言,不代表我實作的那條改寫規則得到它支持。**

可以先說的只有邊界:候選必須是**有限維、帶電荷弦、Pauli 算符**,而且**約定與改寫規則能忠實實作**。選定之前我不會寫 Step 2。

### 6.4 Axis A 與 Axis B 怎麼串而不混淆結論?

建議:**用一個不下結論的接合件**。

```
Axis A（比對）→ alignmentVerdict + 證據欄位
                        │
                  不蘊含、不升級
                        ▼
Axis B（變換）→ transformationVerdict + relationType/ruleId/conditions/phaseFactor
```

硬規則三條:
1. **Axis A 的任何值都不得自動產生 Axis B 的值**,反之亦然
2. `PROVEN_EQUIVALENCE` 只能由獨立證明依據填,**不得由「圖片看起來相同」或 `canonicalFormEqual` 升級**
3. GPT 指出五狀態少了「已解析但規則檢查明確失敗」—— 建議**不要**塞進 `UNSUPPORTED_REPRESENTATION`,改成獨立的**操作結果** `REJECTED` 帶原因,與五個判定狀態分開存

### 6.5 哪些整合被四項待裁定擋住?

| 待裁定 | 擋住 MPLI 的什麼 | 可否獨立進行 |
|---|---|---|
| ② **手動輸入身分** | 圖像結果回接 Paper Analysis | **擋住**。但 GPT 給了出路:MPLI 用 `USER_PROVIDED_EXPRESSION` 身分,**絕不偽造論文來源** → Step 2 可做,Step 4 的 Paper Analysis 那一半要等 |
| ③ **參考語料與引用格式** | Axis A 的欄位長相 | **部分擋住**。Axis B 可先做 |
| ④ **Gap Mapping 證據與標示** | Step 4 接 Gap Mapping | **擋住** |
| ① **Level 0 外殼 / mesh** | 與 MPLI 無關 | 可獨立 |

**結論:Step 2(2D 工作區本體)可以在裁定之前做;Step 4 的三個接點有兩個被擋。**

---

## 7 · 現況證據表(五欄)

| 項目 | Code | Test | Prod 可達 | 真實瀏覽器 | Human Accepted |
|---|---|---|---|---|---|
| Formula & Model Explorer | ✅ | ✅ | ✅ | ✅ 七例 0 禁用詞 | **PENDING** |
| 標本連結 59 條 × 17 | ✅ | ✅ | ✅ | ✅ | **PENDING** |
| DICTIONARY SPECIMEN 橫幅 | ✅ | ✅ | ✅ | ✅ | **PENDING** |
| Camera Orbit 編碼 | ✅ | ✅ | ✅ | ✅ | **PENDING** |
| Level 1 掃描 | ✅ | ✅ | ✅ **12/17** | ⚠️ **只走過 isosurface 一頁** | **PENDING** |
| PA-08 語義綁定 | ✅ | ✅ | — 無頁面 | — | — |
| 參考語料 13 筆 | ✅ | ✅ 22 支 | ❌ 未接頁面 | ❌ | **PENDING** |
| Level 2 來源演化 | ❌ | ❌ | ❌ | ❌ | — |
| 八欄研究卡 / Gap Mapping | ❌ | — | — | — | — |
| **MPLI 全部** | ❌ | ❌ | ❌ | ❌ | — |

**測試:3194 · pass 3193 · fail 0 · skipped 1** —— 今天跑的,**列為 Claude 的測試紀錄,不等於已獨立核驗**。

**D14.1:** Level 1 那一列的「真實瀏覽器」只走過 **isosurface 一頁**,所以能宣稱的只有那一頁。**另外 11 頁沒走過,就不宣稱。**

---

## 8 · 我沒有做的事(範圍誠實申報)

- 沒有讀 Jaffe–Liu 原始論文
- 沒有逐支讀完 145 支 `pcs-*.js`,本報告的結論建立在**匯出清單、註冊表、能力表與針對性搜尋**上
- 沒有跑線上頁面驗證這份 inventory(**這份報告本身是 Code Present 層級的證據,不是 Real Browser 層級**)
- 沒有寫任何 MPLI 程式,沒有改任何凍結圖元,沒有重鑄 token

---

*等範圍確認。照裁定,現在不寫引擎。*
