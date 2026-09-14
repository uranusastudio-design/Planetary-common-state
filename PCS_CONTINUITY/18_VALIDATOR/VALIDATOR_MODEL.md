# VALIDATOR MODEL

適用不變式:02 04 11
Schema:[../SCHEMA/signed_review_attestation.schema.json](../SCHEMA/signed_review_attestation.schema.json)

---

## 1. 被移除的東西

```text
HUMAN_REVIEWED = TRUE
```

**MUST NOT** 作為 scientific authority。

這是一個 boolean。AI 自己就能寫入。v0.3 把整個 INVARIANT-02 的執行力
掛在一個不可驗證的旗標上。

## 2. SIGNED_REVIEW_ATTESTATION

```text
ATTESTATION_ID
REVIEWER_ID
REVIEWER_CREDENTIAL_ID
REVIEWER_DOMAIN              ← 該 reviewer 被承認的 validation domain
EVIDENCE_IDS_REVIEWED        ← 精確清單,非「相關證據」
METHOD
RESULT
INDEPENDENCE_STATUS
CONFLICTS
SIGNATURE
TIMESTAMP
PROVENANCE
```

## 3. 簽名有效 ≠ 可以 escalate

**INVARIANT-11。**

```text
VALIDATOR_SIGNATURE  ≠  SCIENTIFIC_VALIDATION
```

Signed attestation 改變的是 **record**,不是 **state**。

Escalation 之前 **MUST** 全部檢查:

```text
1  reviewer credential validity
2  reviewer domain authority          ← 對的人,錯的領域,一樣 DENY
3  evidence identity                  ← EVIDENCE_IDS 必須精確對應
4  method declaration
5  independence dimensions
6  conflicts
7  evidence dependency graph 重新評估
8  provenance
```

**測試** T03 T04

## 4. Reviewer domain

一位天文學家對星系動力學的 attestation 有效。
同一位天文學家對材料熱傳導的 attestation —— 憑證有效,簽名有效,
`REVIEWER_DOMAIN` 不符 → `DENY`。

這不是對該人的評價,是 INVARIANT-08 的直接套用:
身分確認不等於在此狀態下有權做此操作。

## 5. INDEPENDENCE

AI 數量不代表 independence。

```text
DATA_INDEPENDENCE
SOURCE_INDEPENDENCE
VALIDATOR_INDEPENDENCE
CODE_INDEPENDENCE
METHOD_INDEPENDENCE
CITATION_INDEPENDENCE
PCS_CONTAMINATION
```

防止:validation-data overlap、citation circularity、prompt echo、
PCS code contamination、同一來源被重複計算、同一模型的不同 session
被當成獨立。

### Independence 是 per-dimension 分級,不是 binary

不是每個 scientific context 都要求所有維度完全不同。
Independence 是 multidimensional、method-specific。

每個維度獨立記錄:

```text
INDEPENDENT | NOT_INDEPENDENT | UNCERTAIN
```

### PCS_CONTAMINATION 的可操作定義

一旦 PCS 公開,任何後續的 LLM-based validator 幾乎必然被污染
(training data 不透明,無法證明未讀過)。若「不確定即 UNCERTAIN、
UNCERTAIN 即不得稱 independent」,則:

```text
公開 PCS = 永遠無法取得 independent validation
```

這使保護機制變成自我封鎖。可操作判準:

```text
validator 之 data collection date / knowledge cutoff
  早於 PCS publication date
  → 該維度判為 INDEPENDENT

否則
  → UNCERTAIN,並記錄具體原因
```

整體 `INDEPENDENCE_STATUS` 為各維度的彙總,**MUST NOT** 在任一必要維度為
`UNCERTAIN` 時被稱為 Independent Validation。

## 6. POST-AUTHOR VALIDATION RECORD

新 evidence **MUST** 建立獨立紀錄,**MUST NOT** overwrite original。

```text
ORIGINAL_ID
ORIGINAL_STATE               ← 不變
ORIGINAL_DATE

NEW_EVIDENCE_DATE
VALIDATOR
METHOD
DATA_SOURCE
EVIDENCE_IDS
PROVENANCE
INDEPENDENCE_STATUS

RESULT
CONFIDENCE
CONFLICTS
```

放在 `10_POST_AUTHOR_VALIDATION/`。Two-Timeline Rule 適用。

## 7. EVIDENCE DEPENDENCY GRAPH

Scientific state **MUST** 依賴明確的 evidence IDs。

```text
CLAIM_A  depends on  E1 E2 E3 E4 E5
```

若 E3 被判定無效:

```text
MUST NOT  自動抹除 CLAIM_A
MUST NOT  無條件降級
```

正確流程:

```text
EVIDENCE_INVALIDATED
  ↓
DEPENDENCY_GRAPH_RE-EVALUATION
  ↓
STATE_REASSESSMENT
  ↓
UNCHANGED | DOWNGRADED | NEEDS_VERIFICATION | REFUTED
```

產生紀錄,全部 append-only:

```text
EVIDENCE_INVALIDATION_RECORD
STATE_REASSESSMENT_RECORD
STATE_ROLLBACK_RECORD
```

**MUST NOT** 刪除歷史鏈:original evidence、invalidation record、
reassessment、new state event 全部保留。

**測試** T26

## 8. CONFLICT MATRIX

模型或驗證者之間的分歧 **MUST** 保存,不得靜默取多數。

```text
MODEL / VALIDATOR
MODEL_VERSION
TIMESTAMP
INPUT_HASH
PROMPT_HASH
ASSUMPTIONS
EVIDENCE_IDS
DEPENDENCIES
CONCLUSION
UNCERTAINTY
DISAGREEMENT_TARGET
```

**禁止:**

```text
3 AI agree → therefore true
```

No majority-vote scientific truth.

衝突未解決時,相關 claim 的預設狀態為 `UNRESOLVED`。

見 [../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md](../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md)。

## 9. PROMPT_HASH 的已知限制

只存 hash 而不存 prompt,兩頭落空:

```text
隱私     低熵、短、格式化的 prompt,其 hash 可被字典攻擊還原
可重現性 對未持有原文者,hash 是零資訊 —— 你必須「已經」有原文才能驗證
```

**MUST** 二擇一,並在 schema 中明示所選:

```text
(a) sealed prompt + hash     可稽核,受權限保護
(b) hash only                明文承認其僅為 linkage token,不是 provenance evidence
```

目前預設為 (b)。標記於 `../SCHEMA/signed_review_attestation.schema.json`。
