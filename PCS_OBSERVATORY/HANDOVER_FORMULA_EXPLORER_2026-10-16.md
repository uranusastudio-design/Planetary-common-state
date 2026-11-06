# 接手文件 · Formula & Model Explorer 最小路徑

**寫給被喚醒的那個 session。** 不必重讀對話,也不必重讀四份簡報 ——
要做的事、邊界、檔名、API 形狀全在這裡。

**喚醒的 session 沒有網路、沒有瀏覽器、沒有測試執行。**
所以:**寫模組與證人、commit,不跑測試、不推送、不做 D14。**
測試與驗收留給互動窗。

---

## 一、只做這一件事

```
輸入 → 保留原文 → 語法解析 → Research Card → 接既有標本連結
```

**這條路不被任何裁定擋。** 其餘七項都擋著(見 `TASK_EVOLUTION_PLAYER_2026-10-16.md`
的五題裁定),**不要動它們**。

特別是:

- **不要碰 Gap Mapping**(第 5 題未裁定,風險最高)
- **不要建參考語料**(第 4 題未裁定)
- **不要動任何凍結頁面**
- **不要建通用求解器**

---

## 二、新檔案(兩個,其餘全部重用)

### `pcs-formula-input.js`

```js
export const EXPRESSION_ORIGIN = {
  USER_PROVIDED_EXPRESSION: "USER_PROVIDED_EXPRESSION",  // 簡報指定的名字
};

// 原文永遠保留,永不改寫
export function userExpression({ raw, notation, enteredAt }) → {
  kind: "USER_EXPRESSION",
  raw,                      // 一字不動
  notation,                 // "LATEX" | "PLAIN" | "NATURAL_LANGUAGE"
  origin: USER_PROVIDED_EXPRESSION,
  // 四件它不是
  isSourceEvidence: false,
  isVerifiedObservation: false,
  isEstablishedReference: false,   // 要引用才是,這一層不給
  isProof: false,
}

// 語法,只有語法。符號、運算子、變數、結構、已述條件。
export function parseSyntax(expr) → {
  kind: "EXPRESSION_SYNTAX",
  symbols: [],              // F, μ, ν, ∂, A …
  operators: [],            // ∂, −, +, [,] …
  structures: [],           // ANTISYMMETRIC_DERIVATIVE_PAIR, COMMUTATOR, …
  statedConditions: [],     // 輸入裡寫明的條件
  parsed: true|false,
  malformed: null | "為什麼",
  // 最重要的一行
  meaningDerived: false,    // 永遠 false。語法不產生意義。
}
```

**`parseSyntax` 絕不呼叫 `meaningFromShape()`** —— 那個函式會丟錯,而且應該繼續丟。
邊界:**語法 PCS 可以讀,意義 PCS 必須引用。** 這一層只做前者。

### `pcs-formula-card.js`

```js
export function formulaResearchCard({ expression, syntax, candidates = [] }) → {
  kind: "FORMULA_RESEARCH_CARD",
  // 八欄,對齊論文 research card 的欄位名,不另開一套
  question: null,                    // 自然語言輸入時才有
  sourceReference: null,             // 這條路沒有來源 → null,不是空字串
  expression: expression.raw,
  statedConditions: syntax.statedConditions,
  candidateEntryIds: [],             // 來自 registry,空陣列是合法答案
  visualizationParameters: [],
  missingOrUnresolved: [],
  evidenceClassification: "USER_PROVIDED_EXPRESSION",
  // 三條口號做成欄位,測試抓得到
  structuralMatchIsNotEquivalence: true,
  visualizationIsNotProof: true,
  narrowingIsNotSolving: true,
}
```

**候選字典條目怎麼來:** 這一版**只用結構對結構**,不做語義宣稱。
例如 `ANTISYMMETRIC_DERIVATIVE_PAIR` 這個結構出現 → 可以提出
「字典裡 VECTOR_FIELD 這個條目的結構與此相容」,**但必須寫成
「結構相容」而不是「這是電磁場」**。後者要等第 4 題。

---

## 三、重用什麼(不要重寫)

| 已有 | 用途 |
|---|---|
| `pcs-paper-mathematics.js` | `symbolRecord` · `formulaInspection`(四欄) · `dimensionalCheck` |
| `pcs-paper-binding.js` | `MAPPING_CHECK` M01–M08 · `PA_BIND_*` 八種結果 |
| `pcs-specimen-link.js` | `specimenLink()` —— **Phase A 已上線的那條線,直接接** |
| `pcs-figure-verdict.js` | 四個正交呈現欄位 |
| `pcs-primitive-registry.js` | 24 條目 · 17 個 `preview` |

**M01 是 Term,M02 是 Semantic sense,而 M01 不能代替 M02** —— 這條規則已經在
PA-08 裡,Explorer 直接用,不要重建。

---

## 四、必寫的證人

檔名 `pcs-formula-input.test.mjs` / `pcs-formula-card.test.mjs`。

四個範例,各一個正面:

```
F = ma
G_{μν} + Λg_{μν} = (8πG/c⁴)T_{μν}
F_{μν} = ∂_μ A_ν − ∂_ν A_μ
F_{μν} = ∂_μ A_ν − ∂_ν A_μ + [A_μ, A_ν]
```

**第三與第四必須產生不同的 `structures`**(後者多一個 `COMMUTATOR`),
而且**兩者都不得宣稱任何物理身分**。那是這一版最重要的一對證人。

三個負面:

1. **格式錯誤** → `parsed: false` · `malformed` 說明原因 · **不猜**
2. **不支援的結構** → 候選為空陣列,並說清楚是 PCS 的能力缺口,
   **不是輸入錯**(對照 `NO_SPECIMEN_YET` 的 `aboutTheSource: false`)
3. **缺條件** → 進 `missingOrUnresolved`,**不補**

再加兩個守門:

4. `parseSyntax` 任何路徑都不呼叫 `meaningFromShape`(可用 grep 證人)
5. 卡片的 `evidenceClassification` 永遠不會是 `SOURCE_EVIDENCE`

---

## 五、接線(最後一步)

卡片上的候選條目 → `specimenLink({ primitive })` → `Open dictionary specimen`。

**完全重用 Phase A,一行新邏輯都不要寫。** 連結照樣不帶任何數值。

---

## 六、做完之後

```
commit,不推。
留給互動窗:node --test、?v= 重鑄、D14 四個範例的真實瀏覽器驗收。
```

報告分四欄:**implemented / tested / deployed / human-accepted**,
**不要合併** —— 前三個綠而第四個沒發生,是這週最常誤報的組合。

---

## 七、現在的基準

```
origin/main = 2f7f3907 · 未推 0 · 3140 測試 0 失敗
線上活著:論文卡 → 17 個檢視器 · DICTIONARY SPECIMEN 橫幅 · 兩條軸
```

五題裁定、十六項清單,全在 `TASK_EVOLUTION_PLAYER_2026-10-16.md`。
