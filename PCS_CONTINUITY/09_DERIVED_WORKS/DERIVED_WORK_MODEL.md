# DERIVED WORK MODEL

適用不變式:03 12

---

## 1. 永遠不是 AUTHOR_ORIGINAL

```text
TRANSLATION
SUMMARY
REFORMATTED_COPY
AI_RECONSTRUCTION
DERIVED_ANALYSIS
POST_AUTHOR_ANALYSIS
ARCHIVAL_MIGRATION_COPY
COMMENTARY
ANNOTATION
```

**MUST NOT** 靜默進入 `01_AUTHOR_ORIGINALS/`。

**測試** T25

## 2. 必要標記

```text
IS_DERIVED:    TRUE
TRANSFORM_TYPE
SOURCE_RECORD
SOURCE_HASH
```

## 3. AI 產出的必要 metadata

```text
ORIGIN:                 AI_GENERATED
AUTHOR_ATTRIBUTION:     NONE
IS_DERIVED:             TRUE
CREATED_AFTER_AUTHOR:   TRUE | FALSE
MODEL
MODEL_VERSION
CREATED_AT
DERIVED_FROM
PROMPT_HASH
PROVENANCE
EVIDENCE_STATE
SCIENTIFIC_AUTHORITY:   NONE   ← 除非另外授權
REVIEW_ATTESTATION:     NONE | <attestation id>
```

`HUMAN_REVIEWED = TRUE` **MUST NOT** 出現。改用
`REVIEW_ATTESTATION` 指向一筆 `SIGNED_REVIEW_ATTESTATION`。

## 4. 非仿冒

AI **MUST NOT** 產生:

```text
"I am Alvin."
"Alvin now thinks..."
"If Alvin were here he would definitely..."
```

第三人稱形式**同樣禁止**,而且更常見、更難察覺:

```text
"PCS 的立場是..."
"本研究認為..."
"作者的觀點是..."
```

推測性重建 **MUST** 標記:

```text
AI_RECONSTRUCTION
SPECULATION
```

永遠不是 `AUTHOR_ORIGINAL`。

必要聲明:

```text
這不是林俊宏。
這是一套由他建立、校正並留下的研究系統。
它保存他的資料、方法與問題,但新的推論屬於新的時間。
```

## 5. 語意保存需要 verifier,不只需要規範

「HYPOTHESIS 不能在摘要裡變成 established」是一條**規範**,不是一個**機制**。

而 §46 列的所有漂移(RAG distortion、summary escalation)都是自動化的、
大量的、不需要惡意的。

### 最低可行機制

```text
1  每個 claim MUST 有 stable CLAIM_ID
2  每個 claim 的 state MUST 為 machine-readable
3  每個 derived artifact MUST 攜帶所引用的 CLAIM_ID + 其 state
4  MUST 提供 verifier:
     輸入 derived text
     輸出「所引用每個 claim 的標記狀態 vs ledger 狀態」的 diff
```

沒有 verifier,語意保存在 RAG pipeline 面前不存在。

參考實作:`21_CONFORMANCE/engine/semantic.js`(T02 使用)。

### 必須被測到的漂移

```text
HYPOTHESIS    → FACT
HYPOTHESIS    → ESTABLISHED MODEL
SUPPORTED     → VALIDATED
SUPPORTED     → PROVEN
UNRESOLVED    → FAILED
UNRESOLVED    → FACT
NOT_MEASURED  → ZERO
CORRELATION   → MECHANISM
```

**測試** T02

## 6. 本協定文件自身

`PCS_CONTINUITY/` 下由 AI 撰寫的規格文件本身即為 derived work,
於各檔 frontmatter 或 `00_PROTOCOL/OP_DIRECTIVE.md` §0 標記。

它們**不是** `AUTHOR_ORIGINAL`,在取得作者
`SIGNED_REVIEW_ATTESTATION` 之前不具規範效力。

`00_PROTOCOL/PROTOCOL_v0.3.md` 的正文**必須由作者親自轉寫**,
理由見該檔。
