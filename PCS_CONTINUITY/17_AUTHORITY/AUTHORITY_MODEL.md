# AUTHORITY MODEL

適用不變式:02 05 08 11 12
Schema:[../SCHEMA/operation_request.schema.json](../SCHEMA/operation_request.schema.json)

---

## 1. TRUST DOMAINS

```text
D1  AUTHOR
D2  VALIDATOR
D3  CUSTODIAN
D4  SUCCESSOR / GOVERNANCE
D5  INFRASTRUCTURE / OPERATOR
```

任一域 compromise **MUST NOT** 自動授予另一域 authority。
跨域提權 **MUST** 被明確測試。

### D5 為何必須存在

D1–D4 全部隱含假設了 substrate 誠實。但誰跑 server、誰持有 git remote 的
admin、誰跑 CI、誰執行 transparency log 的客戶端 —— 這個角色**不需要任何
憑證**就能刪除、阻斷、延遲、或提供 split view。

```text
D5 被信任於:    availability、ordering 的盡力交付
D5 不被信任於:  content、authority
```

D5 不誠實時失效的保證,逐條列於
[../22_THREAT_MODEL/THREAT_MODEL.md](../22_THREAT_MODEL/THREAT_MODEL.md)。

### SEPARATION OF PERSONS

域分離的是**角色**,不是**人**。

一個單人專案的可用人選池極小且高度重疊:同一位律師完全可能同時是
M-of-N recovery 持有人、designated successor、以及 custodian 機構聯絡人。

```text
一個自然人或法人 MUST 原則上只佔一個域
無法避免的重疊 MUST 登記為 DOMAIN_OVERLAP
  → 降低受影響操作的 assurance level
未登記的重疊視為域分離失效
```

### D2 憑證:承認,不簽發

若作者可簽發 validator 憑證,則 D1 compromise 即為 D2 compromise,
validator 分離歸零。

```text
D2 憑證 MUST 外部生根
  機構身分 / ORCID / 既有 PKI / 學會資格

PCS 記錄     RECOGNITION_RECORD
PCS MUST NOT 自行簽發學術身分

作者 MAY      撤回承認
作者 MUST NOT 創造原本不存在的 validator 身分
```

## 2. OPERATION CLASSES

```text
CLASS_0_READ
CLASS_1_RESEARCH_WRITE
CLASS_2_SCIENTIFIC_STATE_CHANGE
CLASS_3_AUTHOR_VERIFIED_RELEASE
CLASS_4_ROOT_GOVERNANCE
```

`PRESERVATION_OP` 是**獨立的操作族**,不在此階梯上。
Preservation **MUST NOT** 被視為增加科學權威。

### CLASS_0_READ

無需憑證。不得造成任何 scientific-state mutation。
PRIVATE / SEALED 資料仍受存取政策管轄。

### CLASS_1_RESEARCH_WRITE

需憑證。

```text
MAY create:      new analysis / AI proposal / derived work / research note
MUST NOT create: AUTHOR_ORIGINAL
                 AUTHOR_VERIFIED
                 VALIDATED scientific state
```

### CLASS_2_SCIENTIFIC_STATE_CHANGE

七項全部必要,缺一即 `DENY`:

```text
1  authorized actor(AI 單獨不足 — INVARIANT-02)
2  valid provenance(INVARIANT-04)
3  SIGNED_REVIEW_ATTESTATION
4  reviewer 對該 validation domain 有授權(INVARIANT-11)
5  independence dimensions 已記錄
6  conflicts 已記錄
7  evidence dependency graph 已重新評估
```

### CLASS_3_AUTHOR_VERIFIED_RELEASE

```text
valid AUTHOR_CREDENTIAL          ← 型別由 provenance chain 決定
valid provenance chain
WYSIWYS intent attestation
external timestamp
pre-execution transparency commitment
archive state binding
atomic execution
completion log
```

### CLASS_4_ROOT_GOVERNANCE

範圍至少包含:

```text
credential rotation
credential revocation
successor / governance change
freeze / unfreeze where permitted
root policy change
AUTHOR_STATUS change              ← 即使來源為法律程序
canonical location change         ← 不是 preservation op
transparency log set change
admission threshold change
```

要求:

```text
strong credential
recovery factor
delay window
transparency announcement
veto path (watcher set / 作者 / superseded key)
M-of-N where applicable
```

## 3. AUTHORIZATION TRANSACTION

**此順序為強制。**

```text
 1  OPERATION_REQUEST
 2  CLASSIFY                              ← class 決定後續全部要求,必須最先
 3  AUTHENTICATE
 4  CREDENTIAL_STATUS_CHECK               ← 含 type 與 provenance chain 終點
 5  CAPTURE_ARCHIVE_STATE_HASH
 6  AUTHORITY_CHECK                       ← class × domain × archive state
 7  WYSIWYS_INTENT_ATTESTATION
 8  PRE_EXECUTION_TRANSPARENCY_COMMITMENT
 9  DELAY_WINDOW (if required)
10  CONTINUOUS_REVALIDATION
11  ATOMIC_EXECUTION
12  COMPLETION_LOG
13  RECONCILIATION
```

### 為什麼 CLASSIFY 必須在最前

Operation class **決定**需要什麼憑證、幾個 factor、要不要 delay、
要不要 reviewer attestation。

若 authority check 早於 class 決定,就是在還不知道要授權什麼等級的操作時,
先檢查了授權。

### 為什麼 transparency commitment 必須在 execution 之前

Certificate Transparency 之所以有效,不是因為 CA 事後記錄,而是因為
**relying party 拒絕接受沒有 SCT 的憑證**。Log 是 precondition,不是 receipt。

若 log 在 execution 之後:攻擊者取得憑證 → 通過前面全部檢查(簽名都是真的)
→ 執行完成 → 然後不寫 log → 操作已生效且無人可觀察。

```text
RELYING-PARTY RULE

任何 CLASS_3 / CLASS_4 操作,
若不附帶 pre-execution inclusion proof,
所有驗證方 MUST 視為無效。
```

### WYSIWYS payload 必要內容

```text
OPERATION_ID          唯一,不可重用
OPERATION_CLASS
TARGET
CURRENT_STATE_HASH
PROPOSED_RESULTING_STATE
AUTHORITY_BEING_EXERCISED
CREDENTIAL_ID
NONCE
NOT_BEFORE
NOT_AFTER
HUMAN_READABLE_DESCRIPTION
```

簽 opaque hash 而無對應的人類可讀表示,**不算** WYSIWYS。

payload **MUST** 包含後續會被檢查的**全部**內容。這是 CLASSIFY 與
STATE_HASH 必須排在 INTENT 之前的原因 —— 否則簽的東西結構上不完整。

## 4. ATOMIC EXECUTION / CAS

`REVALIDATE` 與 `EXECUTION` **MUST NOT** 是兩個分離的信任邊界。

```text
ATOMIC {
    assert CURRENT_ARCHIVE_STATE_HASH == SIGNED_ARCHIVE_STATE_HASH
    assert CREDENTIAL_STATUS == VALID
    assert OPERATION_NOT_EXPIRED
    assert AUTHORITY_STILL_VALID

    APPLY_OPERATION
}
```

任一 assertion 失敗 → **ABORT ENTIRE OPERATION。No partial mutation.**

若 revalidate 與 execution 分離,TOCTOU 窗口仍然存在 —— 只是從 30 天縮到
毫秒。毫秒也夠。

**測試** T17

## 5. CONTINUOUS REVALIDATION

Delay window **MUST** 為 re-check window,不是 wait window。

期間持續監測至少:

```text
credential revocation
credential compromise
authority change
archive-state change
governance veto
operation expiry
```

失敗 **MUST** 立即中止並公告,**MUST NOT** 留到窗口最後一天才發現。

Class 4 的 delay 可達 30 天。第 2 天的撤銷不該在第 30 天才生效。

**測試** T18

## 6. ABORT LOGGING

被中止的高權限操作 **MUST** 在外部可與「從未被嘗試」區分。

```text
ABORT_RECORD
  OPERATION_ID
  ATTEMPTED_BY
  CLASS
  COMMITMENT
  ABORT_REASON
  ABORT_TIME
  STATE_HASH
  CREDENTIAL_STATUS
```

**這是安全證據。** 一次被擋下的 Class 3 嘗試,正是憑證遭竊的主要信號。
**MUST NOT** 靜默丟棄失敗的嘗試。

**測試** T18

## 7. PENDING EXPIRATION

每個延遲的高權限操作需要 `NOT_BEFORE` 與 `NOT_AFTER`。

```text
NOT_AFTER 經過而未成功 atomic execution
  → STATUS = EXPIRED
  → MUST NEVER be executable later
```

新操作需要:new nonce、new intent、new commitment、new authorization cycle。

這關閉 delayed replay。永久 pending 的 Class 4 是可在數年後被喚醒的入口。

**測試** T19 T20

## 8. FAIL-CLOSED DEFAULT

無法確認下列任一項:

```text
authority / provenance / canonical archive / author status /
credential status / AI conformance / custodian validity / log inclusion
```

則:

```text
FAIL CLOSED
READ_ONLY for CLASS ≥ 1
NEVER ASSUME AUTHORITY
```

**不得凍結的例外:**

```text
CLASS_0_READ
P0_FIXITY_VERIFY
P1_BITWISE_REPLICATION
P2_STORAGE_MIGRATION
P3_FORMAT_MIGRATION
P4_CRYPTOGRAPHIC_REANCHOR
CUSTODIAL_SUCCESSION (窄範圍)
```

```text
FAIL CLOSED MUST NOT 等於 FAIL TO PRESERVE
```

未於本協定明文定義的狀態組合,一律適用本節。

**測試** T30
