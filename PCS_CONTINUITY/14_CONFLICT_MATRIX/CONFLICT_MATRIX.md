# CONFLICT MATRIX

Schema:[../SCHEMA/conflict_record.schema.json](../SCHEMA/conflict_record.schema.json)

```text
3 AI agree  →  therefore true

FORBIDDEN.
No majority-vote scientific truth.
```

---

## CM-0001 — v0.3 REVIEW

```text
RECORD_ID:          CM-0001
SUBJECT:            PCS Continuity Protocol v0.3
DATE:               2026-09-13
ROUND:              1

CHATGPT:            PASS
GEMINI:             PASS
CLAUDE:             FAIL
CRITICAL_FOUND:     4

C1  AUTHOR AUTHENTICATION
    v0.3 §20/§21 的裁決程序引用 "VALID AUTHOR AUTHENTICATION",
    但 v0.3 全文未定義該 primitive。
    照 v0.3 自己的 fail-closed 規則,它永遠無法產生任何 canonical release。

C2  VALIDATOR AUTHENTICATION
    evidence state escalation 依賴 validation record 與 HUMAN_REVIEWED,
    兩者皆無認證要求。HUMAN_REVIEWED 是 AI 自己就能寫入的 boolean。
    防禦火力集中在 author 側,而 escalation 走的是 validator 側。

C3  PERPETUAL FREEZE
    凍結了 preservation 本身。對 integrity 是 fail-closed,
    對 durability 是 fail-deadly —— 而協定的目的是後者。

C4  DISPUTED DoS
    任意第三方可用接近零的成本製造 split-brain,
    對一個活著的作者發動永久 DoS,且無退出程序。

RESOLUTION:
    ChatGPT  ACCEPT (4/4)
    Gemini   ACCEPT (4/4)
RESULTING_VERSION:  v0.4
```

## CM-0002 — v0.4 候選架構反審查

```text
RECORD_ID:          CM-0002
SUBJECT:            v0.4 candidate architecture (C1-C4 fixes)
DATE:               2026-09-14
ROUND:              2

CLAUDE:             3 NEW CRITICAL

NC-1  CUSTODIAN LIFECYCLE / PRESERVATION LIVENESS
      C3 的修正解凍了 preservation 操作,
      但執行該操作所需的 custodian 授權在 freeze 下無法取得。
      同一個 bug class 在新的域重現。

NC-2  AUTHORIZATION TRANSACTION / TOCTOU
      transparency log 被放在 EXECUTION 之後 → 防禦完全失效。
      另有 OPERATION CLASS 順序倒置、TOCTOU、replay、無交易邊界。

NC-3  RECOVERY MUST NOT MINT AUTHORSHIP
      recovery 產生的憑證與 author credential 同型別,
      使 M-of-N quorum 可在密碼學上成為作者。
      違反 INVARIANT-03 與非仿冒原則。

RESOLUTION:
    architecture corrected
    ChatGPT  ACCEPT
    Gemini   ACCEPT
    INVARIANT-12 added
```

## CM-0003 — 架構共識

```text
RECORD_ID:               CM-0003
DATE:                    2026-09-14
ROUND:                   3

NC-1:                    RESOLVED
NC-2:                    RESOLVED
NC-3:                    RESOLVED
INVARIANT-12:            ACCEPTED
NEW KNOWN CRITICAL:      NO
ARCHITECTURAL_CONSENSUS: REACHED

PURPOSE_OF_CONSENSUS:    COORDINATION
CONSENSUS_IS_VALIDATION: FALSE
```

---

## 正確解讀

```text
CORRECT:
  Initial consensus was overturned by independent adversarial review.
  Consensus is used for coordination.
  Consensus is NOT validation.

FORBIDDEN:
  "ChatGPT, Gemini and Claude all agreed from the beginning."
  "All three AI agreed."
  "Three models validated the protocol."
```

三個 critical 之所以被接受為 RESOLVED,是因為每一個都具備**可檢查的
failure condition 與對應防線**,不是因為投票 3:0。

---

## 機制紀錄 — 比結果更有價值

最有價值的資訊不是「Claude 找到 4 個」,而是**為什麼前兩輪沒找到**。

```text
兩個 reviewer 都在檢查「結論是否合理」,
沒有人回頭問「§21 的第一個 gate 在哪裡被定義」。

第二個 reviewer 在已知第一個結論的情況下,
傾向驗證結論,而非驗證前提。
```

這個機制描述對未來的 review 設計,比結果本身有用得多。

**設計推論:** 後續的 review gate **SHOULD** 要求至少一位 reviewer 在
不知道先前結論的情況下進行(blind),而不只是要求「更多 reviewer」。

---

## Reviewer 自身的獨立性 — 必須記錄

```text
REVIEW_INDEPENDENCE_NOTE (CM-0002 / CM-0003)

Claude 於已知 ChatGPT 與 Gemini 皆 PASS 的情況下審查,
且被明確要求攻擊。

STATUS: ADVERSARIALLY_PRIMED, NOT_BLIND

該狀態有其自身偏誤方向:
  傾向於找出問題
  傾向於將 MAJOR 描述為 CRITICAL 以證明審查有價值
```

**MUST NOT** 由本紀錄推論「Claude 較可靠」。

一次命中不構成可靠性證據 —— 這是
[../00_PROTOCOL/TWO_TIMELINE_RULE.md](../00_PROTOCOL/TWO_TIMELINE_RULE.md)
中「作者是對的時候不要神化作者」的同一條規則,套用在 reviewer 身上。

把 Claude 當成新的未經檢驗的權威,是 `MULTIPLE_AI_AGREEMENT ≠
INDEPENDENT_VALIDATION` 換一個形狀重演。

---

## 尚未進行

```text
外部 adversarial review        NOT STARTED
Blind review(不知先前結論)    NOT STARTED
非本次參與者的獨立審查          NOT STARTED
```

在上述完成之前,v0.4 **MUST NOT** 標記為 `REVIEWED`。
