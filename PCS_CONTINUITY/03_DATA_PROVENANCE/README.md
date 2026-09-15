# 03_DATA_PROVENANCE

資料與結果的來源鏈。沒有有效 provenance 的東西不得支撐任何 state escalation
(`INVARIANT-04`)。

---

## 現有內容

### `millennium-v3-appendix-l.provenance.json`

60 筆第三方既有結果,來自 [[millennium-v3.0]] 附錄 L
(*Provenance and attribution of results*),七題各一張表。

```text
Poincaré 8 · Navier–Stokes 8 · Yang–Mills 8 · Hodge 7
Riemann 11 · BSD 7 · P vs NP 11
```

其中 3 筆標記 `TEXTBOOK_LEVEL` —— 論文自己註明「standard material for which a
single originating reference is hard to identify」。這個限定詞必須隨資料傳遞,
不得升格成 primary attribution。

**擷取狀態**

```text
method:              VISION_READ
verification_status: NEEDS_VERIFICATION
complete:            false   (L.8 L.9 尚未轉寫)
```

是由閱讀渲染後的 PDF 頁面轉寫的,**不是**從 PDF 文字層解析。下游使用前必須核對原文。
依 `pcs-math-structure-schema.js` 的語彙,這是 `EXTRACTION_INCOMPLETE`,不是已驗證的解析。

---

## 擷取 V3.0 時的已知陷阱

V3.0 在**同一章的相鄰兩節**同時放了兩種東西:

```text
§x.7  Explicit derivation    第三方定理,citations 放在它們支撐的那一步  → EXPLICIT / DERIVED
§x.8  Structural alignment   作者自己的對應,依 §3.3 評級              → INFERRED
```

`pcs-math-relation-extraction.js` 是設計來擷取**別人**論文的。若擷取器不分辨
§x.7 與 §x.8,**作者自己的 mapping 會被當成有來源支撐的事實入庫**,接著
`pcs-structural-scientific-figures.js` 會把它畫進圖 —— 而 schema 明文禁止:

```js
/** How strongly the source backs a claim. Figures may only use EXPLICIT/DERIVED. */
```

那會是語意提升發生在機器裡:作者自己的論文,被作者自己的管線升級。
沒有攻擊者,純自傷。

**附錄 L 就是解法。** 用它當 support status 的權威,不要讓擷取器自己猜 ——
論文寫得很清楚:

> The purpose of the table is to let the reader separate prior results from
> this work's contribution (Chapter 2) line by line.

---

## 入庫規則

```text
§x.2  Core mathematical formula   → EXPLICIT(七題的標準陳述)
§x.7  Explicit derivation         → EXPLICIT / DERIVED,依附錄 L 判定
§x.8  Structural alignment        → INFERRED,必須連 §3.3 級別與「升級條件」一起存
§x.9  Mathematical boundary       → 進 ../08_UNRESOLVED/
附錄 D–J measured results          → 必須連同「what this does not establish」一起
                                    不得單獨入庫(NUMERICAL_AGREEMENT ≠ THEOREM)
附錄 K.8 Table K.1                 → 兩軸狀態表:pure-mathematical status vs alignment level
附錄 L                             → 本檔。最先入庫,當其他判定的依據
```

### Table K.1 的讀法(論文自己的警告)

> The right column reports the **highest** level appearing in each chapter's
> alignment table, not a level attained by all of that chapter's correspondences;
> every chapter also contains Level D entries, which by the rule of Section 3.3
> carry no inference.
>
> The two columns are **uncorrelated**. Poincaré is solved on the left yet reaches
> only B on the right; P versus NP is entirely open on the left yet reaches A.

入庫時 **MUST NOT** 只取右欄而丟掉這兩段。單獨的「最高等級」會被讀成該章的整體等級。

---

## 待辦

```text
L.8 Algorithms underlying the numerical appendices   未轉寫
L.9 Remarks                                          未轉寫
附錄 L 全表對原文核對                                  NEEDS_VERIFICATION
§x.8 structural alignment 擷取                        未開始(須標 INFERRED)
摘要提到的「三處被評級機制抓出的假對應」                 未擷取 → 應進 ../11_REFUTATIONS/
```

最後一項最有價值:那是框架抓到自己的錯誤,是罕見的正面證據,證明這套評級真的會擋東西。
