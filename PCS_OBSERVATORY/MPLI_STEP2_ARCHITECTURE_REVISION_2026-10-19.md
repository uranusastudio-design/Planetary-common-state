# MPLI · Step 2 架構修訂 —— 獨立工具
**2026-10-19 · STATUS: ARCHITECTURE REVISION / NOT FROZEN · 提案人 Claude · 採納人 (空)**

> 這份取代先前「MPLI 嵌在 Paper Analysis 或 Formula Explorer 裡」的假設。
> 交付順序第一項:**先修架構計畫,指出可重用與要新建,再做 scaffold。**

---

## 1 · 這次變更改了什麼

| | 舊假設 | 新要求 |
|---|---|---|
| 入口 | 從論文分析或公式瀏覽器進去 | **從 PCS 導覽直接開** |
| 依賴 | 可以依賴上游 UI | **沒有任何模組可以依賴 Paper Analysis UI 才能運作** |
| 測試 | 跟著頁面走 | **代數引擎必須能 headless 跑** |

最低獨立工作流,**不開論文、不開 Explorer、不開 PDF**:

```
OPEN MPLI → INPUT EXPRESSION → PARSE → GENERATE TYPED DIAGRAM
→ SELECT SUPPORTED RULE → VERIFY TRANSFORMATION → VIEW RESULT → EXPORT
```

---

## 2 · 七個元件:可重用 vs 要新建

| # | 元件 | 狀態 | 證據 |
|---|---|---|---|
| 1 | **Algebra Verification Engine** | ✅ **已完成(B0)** | `pcs-mpli-algebra.js` · 35 支測試全 headless,**零 DOM、零 Paper Analysis 依賴** |
| 2 | **Typed Diagram AST** | ✅ **已完成(B0)** | `pcs-mpli-diagram.js` · 同上 |
| 3 | **Rewrite Rule Registry** | ✅ **已完成(B0)** | `pcs-mpli-rules.js` · 3 可用 / 2 BLOCKED |
| 4 | **Provenance & Transformation History** | ⚠️ **一半** | provenance 有;**transformation history 還沒串成鏈** |
| 5 | **Import / Export Adapter** | ❌ 要新建 | 連同版本化資料契約 |
| 6 | **Diagram Renderer** | ❌ 要新建 | **但底層可重用**,見 §3 |
| 7 | **MPLI Workspace UI** | ❌ 要新建 | 獨立頁面 `mpli.html` |

**B0 剛好已經滿足「headless」與「不依賴 Paper Analysis UI」兩條** —— 不是先見之明,是還沒寫到 UI。這一點讓架構變更**沒有讓 B0 白做**。

---

## 3 · Renderer 可以重用什麼,不能重用什麼

Step 1 盤點的結論仍然成立:**幾何標本不是圖像代數語言。**

| 可重用 | 為什麼 |
|---|---|
| `pcs-geometry-svg.js` 的**繪圖機制** | 它是真的 SVG 輸出層,`rendererCoverage()` 自己報 33 宣告 / 23 支援 |
| `pcs-card-layout.js` 的**版面契約** | 包含「放不下往下延,卡上寫 `⌄ more below · nothing was dropped`」 |
| `pcs-math-structure-schema.js` 的**出處結構** | `provenance` / `relation` / `entity` / `failureTrace` |

| **不可重用** | 為什麼 |
|---|---|
| 那 23 種 kind 當作圖像代數的詞彙 | **typed node / port / string / charge label 一個都不在裡面** |
| 17 個 primitive viewer 當作 MPLI 的畫布 | 它們承載幾何標本;**形狀像不等於語義在** |

所以 Renderer 是**新模組,用舊的 SVG 輸出層**,不是把既有 viewer 改造。

---

## 4 · 第一個要裁的點:origin 名稱衝突

資料契約要求三種:

```
USER_PROVIDED_EXPRESSION · SOURCE_BOUND_EXPRESSION · DICTIONARY_SPECIMEN
```

B0 裡我寫的是:

```
USER_PROVIDED_EXPRESSION · PCS_CONSTRUCTED · SOURCE_DERIVED
```

第一個相同,後兩個對不上,而且 **`DICTIONARY_SPECIMEN` 我根本沒有** —— 它正是「標本 vs 來源」那條線在 MPLI 裡的落點。

### 我的提案:**origin 用他的三個,把 `PCS_CONSTRUCTED` 降成另一個維度**

`PCS_CONSTRUCTED` 跟那三個不是同一類問題。它回答的是「**這個節點是誰算出來的**」,不是「**這個表達式從哪來**」。

一次改寫的結果,origin **仍然是它輸入的 origin**(使用者打的就是使用者打的),另外帶一條 `derivedBy` 記錄規則鏈。把它塞成第四個 origin,就會變成:使用者輸入的東西被改寫一次之後,**身分被洗成 PCS 自己的** —— 那正是「不得把標本自動升格」的同一種錯誤,只是方向相反。

所以:

| 欄位 | 值 |
|---|---|
| `origin` | `USER_PROVIDED_EXPRESSION` / `SOURCE_BOUND_EXPRESSION` / `DICTIONARY_SPECIMEN` |
| `identity` | 依 origin 而定:**只有 SOURCE_BOUND 可以有 `documentId`;只有 DICTIONARY_SPECIMEN 可以有 `entryId`** |
| `derivedBy` | 規則鏈(可空)。**改寫不改 origin** |

三條守衛照 B0 既有那條的形狀寫成**型別錯誤**:
- 非 `SOURCE_BOUND_EXPRESSION` 帶 `documentId` → throw(偽造來源)
- `SOURCE_BOUND_EXPRESSION` 沒有 `documentId` → throw(沒人找得到的來源)
- **非 `DICTIONARY_SPECIMEN` 帶 `entryId` → throw**;`DICTIONARY_SPECIMEN` 帶 `documentId` → throw(**標本升格成來源**)

---

## 5 · 五個進入點與它們現在的真實狀態

規格明文:**連不上的要標 `PENDING` 或 `UNSUPPORTED`,不准模擬。**

| | 入口 | 狀態 | 為什麼 |
|---|---|---|---|
| A | PCS 導覽直接開 | **要建** | `mpli.html` 還不存在 |
| B | 從 Formula & Model Explorer | **要建** | Explorer 已在線上,接點存在 |
| C | 從 Paper Analysis | **PENDING** | 擋在手動輸入身分裁定(②)。**documentId 不得偽造** |
| D | 接 Mathematical Gap Mapping | **PENDING** | 擋在裁定 ④ |
| E | 匯出到相容 Primitive Viewer | **UNSUPPORTED(目前)** | §3:沒有一個 viewer 能承載圖像代數語義。**標 UNSUPPORTED 而不是做一個假的匯出** |

C 和 D 會在 UI 上**顯示為 PENDING 並說明擋在哪一條裁定**,不是灰掉也不是假裝可用。

---

## 6 · 下一步實作順序(提案)

1. **provenance 改成 §4 的三 origin + identity + derivedBy**,連同三條守衛與反向測試
2. **transformation history** —— 把改寫串成可追溯的鏈(元件 4 的另一半)
3. **版本化資料契約 + Import/Export Adapter**,含 round trip 測試
4. **Diagram Renderer**(新模組,用 `pcs-geometry-svg.js` 的輸出層)
5. **`mpli.html` Workspace UI**,五個入口狀態照 §5 顯示
6. D13 / D14 —— **上線才做,而且只宣稱走過的那幾頁**

**1 和 2 不碰頁面、不重鑄 token**,照推送規則可以先做。
**4、5 會動到線上畫面,等 Alvin。**

---

## 7 · 守住的邊界(一條都沒鬆)

`Axis A ⊥ Axis B` · 標準形比對不會自動變成圖像語言的證明 · 視覺相似不會變成數學等價 · 被拒絕的改寫保留原始數學狀態 · **B0 是第一個計算基準,B1 的 charged-string 規則在來源定義核實之前維持 BLOCKED** · **不得擴張成通用量子計算引擎** · 不改任何凍結圖元 · human acceptance 沒有 Alvin 明示不得標 PASS

---

*等裁定 §4。1 和 2 我可以先做。*
