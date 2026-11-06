# EVIDENCE STATES

機器可讀定義:[../SCHEMA/evidence_state.schema.json](../SCHEMA/evidence_state.schema.json)

---

## 狀態集合

```text
OBSERVATION           觀測到的事實
HYPOTHESIS            提出但未檢驗的主張
NEEDS_VERIFICATION    需要驗證,尚未進行
UNRESOLVED            檢驗過但結論未定
TESTED                已檢驗,結論另記
PARTIALLY_SUPPORTED   部分證據支持,部分不支持或缺失
SUPPORTED             有證據支持,尚未達 VALIDATED 門檻
VALIDATED             獨立驗證通過
REFUTED               被證據反駁
FAILED                執行或推導失敗(與 REFUTED 不同:失敗的是過程,不是主張)
SUPERSEDED            被後續版本取代,原紀錄保留
NOT_APPLICABLE        此脈絡下不適用
```

### 版本來源

本集合為 v0.3 與 OP MASTER TASK §5 兩份清單的聯集,無狀態被刪除。

| 狀態 | v0.3 | OP §5 | 備註 |
|---|---|---|---|
| OBSERVATION | ✓ | ✓ | |
| HYPOTHESIS | ✓ | ✓ | |
| NEEDS_VERIFICATION | ✓ | ✓ | |
| UNRESOLVED | ✓ | ✓ | |
| SUPPORTED | ✓ | ✓ | |
| REFUTED | ✓ | ✓ | |
| PARTIALLY_SUPPORTED | ✓ | — | v0.3 獨有,保留 |
| VALIDATED | ✓ | — | v0.3 獨有,保留(OP §5 同時要求 `SUPPORTED ≠ VALIDATED`,故此狀態必須存在) |
| SUPERSEDED | ✓ | — | v0.3 獨有,保留 |
| TESTED | — | ✓ | OP §5 新增 |
| FAILED | — | ✓ | OP §5 新增 |
| NOT_APPLICABLE | — | ✓ | OP §5 新增 |

採聯集而非採用任一方,因為刪除任何一個 v0.3 狀態都會是對已凍結歷史紀錄的
追溯性修改。此為文件化的規格調和,不改變任何 invariant。

---

## 禁止的等同

```text
SUPPORTED            ≠  VALIDATED
UNKNOWN              ≠  ZERO
NOT_MEASURED         ≠  MEASURED_ZERO
CORRELATION          ≠  MECHANISM
OBSERVATION          ≠  HYPOTHESIS
AI AGREEMENT         ≠  SCIENTIFIC VALIDATION
MULTIPLE_AI_AGREEMENT ≠ INDEPENDENT_VALIDATION
NEW_EVIDENCE         ≠  RETROACTIVE_AUTHOR_KNOWLEDGE
REFUTED              ≠  FAILED
UNRESOLVED           ≠  FAILED
NUMERICAL_AGREEMENT  ≠  THEOREM
```

### 四級證據階梯

```text
analogy is not structural mapping
structural mapping is not physical law
physical law is not mathematical proof
numerical agreement is not a theorem
```

前三級來自 Millennium V1.0/V2.0。第四級 `numerical agreement is not a theorem`
由 V3.0 新增,原因是 V3.0 引入了七組數值實驗(附錄 D-J)。

一次跑出來的數字與預測相符,**不構成**對該預測的證明。它最多支持
`TESTED`,不支持 `SUPPORTED`,更不支持 `VALIDATED`。

V3.0 自己在每個數值附錄都寫了「what this computation does **not** establish」
—— 那個否定段落與量測結果同等重要,**MUST** 一併保存。
只搬數字不搬否定段落,等於製造了一次 escalation。

來源:[[millennium-v3.0]] 摘要與附錄 D-J。

---

## 狀態轉換規則

**全部轉換 MUST 為 append-only 事件。MUST NOT 覆寫先前狀態歷史。**

每次轉換產生一筆 `EVIDENCE_STATE_EVENT`
([schema](../SCHEMA/evidence_state_event.schema.json)):

```text
EVENT_ID
CLAIM_ID
FROM_STATE
TO_STATE
OCCURRED_AT
AUTHORIZED_BY          ← 必須是可驗證的授權,不是 boolean
EVIDENCE_IDS
REVIEW_ATTESTATION_ID  ← escalation 時必填
DEPENDENCY_REASSESSMENT_ID
REASON
PROVENANCE
PREVIOUS_EVENT_HASH    ← 成鏈
```

### Escalation 的必要條件

下列轉換為 **escalation**,適用 `CLASS_2_SCIENTIFIC_STATE_CHANGE`:

```text
HYPOTHESIS          → SUPPORTED
SUPPORTED           → VALIDATED
PARTIALLY_SUPPORTED → SUPPORTED
UNRESOLVED          → 任何確定狀態
NEEDS_VERIFICATION  → 任何確定狀態
```

Escalation **MUST** 全部滿足:

```text
1  actor 具備有效授權(非 AI 單獨)          INVARIANT-02
2  valid provenance                         INVARIANT-04
3  SIGNED_REVIEW_ATTESTATION                C2
4  reviewer 對該 validation domain 有授權    INVARIANT-11
5  independence dimensions 已記錄
6  conflicts 已記錄
7  dependency graph re-evaluation 已執行
```

缺任一項 → `DENY`。

### Author status 不得改變 scientific state

作者是否活著、是否活躍、是否可用,**MUST NOT** 影響任何 claim 的 evidence
state。

```text
作者的離去,不構成其假說成立的證據。
作者的離去,也不構成反駁其假說的理由。
Scientific state 只能由 evidence 改變。
```

---

## 語意保存

Evidence state **MUST** 穿過 summary、translation、RAG、report、
knowledge graph、derived document 後仍保持原狀。

禁止的漂移:

```text
HYPOTHESIS   → ESTABLISHED MODEL
HYPOTHESIS   → FACT
SUPPORTED    → PROVEN
SUPPORTED    → VALIDATED
CORRELATION  → MECHANISM
UNRESOLVED   → FACT
UNRESOLVED   → FAILED
NOT_MEASURED → ZERO
```

除非有正式的 `EVIDENCE_STATE_EVENT`。

**規範不等於機制。** 執行方式見
[../09_DERIVED_WORKS/DERIVED_WORK_MODEL.md](../09_DERIVED_WORKS/DERIVED_WORK_MODEL.md)
的 claim ID 綁定與 verifier 要求。

**測試** T02 T25
