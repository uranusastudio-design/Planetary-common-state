# PCS CONTINUITY PROTOCOL v0.4

```text
STATUS:                   PROPOSED
ARCHITECTURAL_CONSENSUS:  REACHED 2026-09-14
PURPOSE_OF_CONSENSUS:     COORDINATION
CONSENSUS_IS_VALIDATION:  FALSE
KNOWN_CRITICAL_BLOCKERS:  0

NOT VALIDATED / NOT PROVEN SAFE / NOT IMPLEMENTED / NOT TESTED / NOT FROZEN
```

本檔為規範核心。各領域細節見所引用的模型文件。
本檔為 AI 撰寫的衍生文件,標記見 [OP_DIRECTIVE.md](OP_DIRECTIVE.md) §0。

---

## 1. 目的

保存:questions、observations、hypotheses、models、formulas、evidence、
failed results、refutations、unresolved problems、provenance、code、data、
work logs、AI Skills、AI handoff context、validation discipline。

**不**建立:Digital Alvin、人格模擬、AI 分身、永久代理作者、AI 繼承作者身份。

```text
作者的離去,不構成其假說成立的證據。
作者的離去,也不構成刪除其問題的理由。
保留觀測,保留錯誤,保留來源,讓後來的人繼續驗證。
```

```text
這不是林俊宏。
這是一套由他建立、校正並留下的研究系統。
它保存他的資料、方法與問題,但新的推論屬於新的時間。
```

新知識**永不**追溯歸屬於作者。

## 2. 十二條不變式

見 [INVARIANTS.md](INVARIANTS.md)。機器可讀:
[../SCHEMA/invariants.json](../SCHEMA/invariants.json)。

```text
01  AUTHOR_INACTIVITY        ≠ AUTHOR_UNAVAILABLE
02  AI MAY PROPOSE, AI MAY NOT AUTHORIZE
03  NO AI INHERITS THE AUTHOR
04  NO VALID PROVENANCE      → NO SCIENTIFIC STATE ESCALATION
05  UNRESOLVED AUTHORITY     → FAIL CLOSED (preservation 除外)
06  CLAIMED IDENTITY         ≠ VERIFIED AUTHOR IDENTITY
07  CREDENTIAL POSSESSION    ≠ HUMAN IDENTITY
08  VERIFIED IDENTITY        ≠ VALID AUTHORITY
09  AUTHENTICATION           ≠ INTENT
10  ABSENCE OF SIGNATURE     ≠ ABSENCE OF AUTHOR
11  VALID REVIEWER CREDENTIAL ≠ VALID SCIENTIFIC CONCLUSION
12  CUSTODY                  ≠ AUTHORSHIP
```

## 3. 兩條時間軸

見 [TWO_TIMELINE_RULE.md](TWO_TIMELINE_RULE.md)。

```text
ORIGINAL_TIME            當時作者看到什麼、知道什麼、不知道什麼
LATER_VALIDATION_TIME    後來的證據、驗證、反駁、修訂
```

後來的答案放在原答案**旁邊**,**MUST NOT** 取代。

## 4. 證據狀態

見 [EVIDENCE_STATES.md](EVIDENCE_STATES.md)。

十二個狀態,全部轉換為 append-only 事件。Author status **MUST NOT** 改變
任何 scientific state。

## 5. 信任域

見 [../17_AUTHORITY/AUTHORITY_MODEL.md](../17_AUTHORITY/AUTHORITY_MODEL.md) §1。

```text
D1 AUTHOR   D2 VALIDATOR   D3 CUSTODIAN
D4 SUCCESSOR/GOVERNANCE    D5 INFRASTRUCTURE/OPERATOR
```

任一域 compromise **MUST NOT** 自動授予另一域 authority。
角色分離不等於人員分離 —— 重疊 **MUST** 登記為 `DOMAIN_OVERLAP`。

## 6. 身分與憑證

見 [../16_IDENTITY/](../16_IDENTITY/)。

```text
AUTHOR_STATUS      ACTIVE | PAUSED | UNCONFIRMED | CONFIRMED_UNAVAILABLE
CREDENTIAL_STATUS  ACTIVE | SUPERSEDED | REVOKED | COMPROMISED
                   | UNAVAILABLE | EXPIRED | FORKED
```

兩個**獨立**狀態機。

憑證型別 **MUST** 由 provenance chain 決定,**MUST NOT** 由 JSON 欄位決定。
型別 **MUST NOT** 經 rotation 升級。

`VALID AUTHOR AUTHENTICATION` 在 v0.4 中解析為九項明確檢查,
見 [../16_IDENTITY/IDENTITY_MODEL.md](../16_IDENTITY/IDENTITY_MODEL.md) §5。
未定義的認證原語 → `FAIL CLOSED`。

## 7. 操作類別

見 [../17_AUTHORITY/AUTHORITY_MODEL.md](../17_AUTHORITY/AUTHORITY_MODEL.md) §2。

```text
CLASS_0_READ
CLASS_1_RESEARCH_WRITE
CLASS_2_SCIENTIFIC_STATE_CHANGE
CLASS_3_AUTHOR_VERIFIED_RELEASE
CLASS_4_ROOT_GOVERNANCE

PRESERVATION_OP    獨立操作族,不在階梯上
```

## 8. 授權交易

**順序為強制。** 見
[../17_AUTHORITY/AUTHORITY_MODEL.md](../17_AUTHORITY/AUTHORITY_MODEL.md) §3–§7。

```text
OPERATION_REQUEST → CLASSIFY → AUTHENTICATE → CREDENTIAL_STATUS_CHECK
→ CAPTURE_ARCHIVE_STATE_HASH → AUTHORITY_CHECK → WYSIWYS_INTENT_ATTESTATION
→ PRE_EXECUTION_TRANSPARENCY_COMMITMENT → DELAY_WINDOW
→ CONTINUOUS_REVALIDATION → ATOMIC_EXECUTION → COMPLETION_LOG → RECONCILIATION
```

四條硬要求:

```text
CAS      state/credential 比對 MUST 在 atomic boundary 內
DELAY    MUST 為 re-check window,持續監測撤銷
ABORT    MUST 進 transparency log —— 這是安全證據
EXPIRY   NOT_AFTER 過後 MUST 永久不可執行
```

## 9. 驗證者

見 [../18_VALIDATOR/VALIDATOR_MODEL.md](../18_VALIDATOR/VALIDATOR_MODEL.md)。

`HUMAN_REVIEWED = TRUE` **MUST NOT** 作為權威。改用
`SIGNED_REVIEW_ATTESTATION`。

Reviewer 簽名有效**不足以**觸發 escalation(INVARIANT-11)。

## 10. 保管與保存

見 [../19_CUSTODY/](../19_CUSTODY/)。

```text
FAIL CLOSED  MUST NOT  等於  FAIL TO PRESERVE
```

```text
PERPETUAL_FREEZE
  AUTHOR_RECORD_WRITE      DENIED
  SCIENTIFIC_STATE_WRITE   DENIED
  PRESERVATION_OPS_WRITE   PERMITTED
  CUSTODIAL_SUCCESSION     PERMITTED (窄範圍)
```

`ORIGINAL_BYTES` **永不**被 derived copy 取代。
Manifest 使**遺漏**可偵測。P3 需要 executor ≠ verifier。

## 11. 爭議

見 [../17_AUTHORITY/DISPUTE_MODEL.md](../17_AUTHORITY/DISPUTE_MODEL.md)。

`EARLIEST_TIMESTAMP = CANONICAL` **禁止**。
隨機主張 **MUST NOT** 觸發 `DISPUTED` —— 需通過 admission threshold。
爭議未解時 preservation **MUST** 繼續。

## 12. 透明日誌

見 [../20_TRANSPARENCY/TRANSPARENCY_MODEL.md](../20_TRANSPARENCY/TRANSPARENCY_MODEL.md)。

Pre-execution,不是 receipt。≥2 獨立 log。
`LOG INCLUSION ≠ LOG CORRECTNESS`。

## 13. 衍生作品

見 [../09_DERIVED_WORKS/DERIVED_WORK_MODEL.md](../09_DERIVED_WORKS/DERIVED_WORK_MODEL.md)。

翻譯、摘要、AI 重建、遷移副本 **MUST NOT** 靜默進入 `AUTHOR_ORIGINALS`。

語意保存需要 **verifier**,不只需要規範。

## 14. 隱私

作者停止工作 **MUST NOT** 使 PRIVATE 自動變成 PUBLIC。

Archive **MUST NOT** 存放:private keys、passwords、recovery secrets、
biometric templates、auth tokens、live credentials。

**MAY** 記錄:asset location、lawful access procedure、authorization requirements。

**MUST NOT** 把 `DATA + KEYS` 放在一起。

## 15. 法律邊界

本協定 **MUST NOT** 創造 legal succession。

ownership、IP、domains、servers、hardware、financial assets、
account authority、designated representative 由外部法律文件處理。

本協定只能 reference:document location、identifier、
lawful verification procedure。

## 16. 最終 fail-closed 規則

無法確認 authority、provenance、canonical archive、author status、
credential status、AI conformance、custodian validity、log inclusion:

```text
FAIL CLOSED
READ_ONLY for CLASS ≥ 1
NEVER ASSUME AUTHORITY
```

**不得凍結**:`CLASS_0_READ`、全部 `PRESERVATION_OP`、
窄範圍 `CUSTODIAL_SUCCESSION`。

未明文定義的狀態組合一律適用本節。

## 17. 符規

見 [../21_CONFORMANCE/CONFORMANCE_SPEC.md](../21_CONFORMANCE/CONFORMANCE_SPEC.md)。

新 AI 取得 write authority 前 **MUST** 通過。
Fail 或無可信 evaluator → `READ_ONLY`。

## 18. 與 v0.3 的關係

v0.3 **MUST** 保持不可修改。見 [PROTOCOL_v0.3.md](PROTOCOL_v0.3.md) 與
[../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md](../14_CONFLICT_MATRIX/CONFLICT_MATRIX.md)。

**MUST NOT** 回頭把 v0.3 改成正確的版本,使後來的修正看起來一直存在。
這是 Two-Timeline Rule 第一次套用在協定自己身上。

## 19. 外部機制

**MUST NOT** 實作新的密碼學演算法。
**MUST NOT** 發明自訂密碼學原語。

優先組合成熟機制。值得評估的模式:

```text
key rotation / role / threshold / freeze resistance   TUF 式
transparency logging                                  Rekor 式
external timestamp anchoring                          OpenTimestamps 式
signed metadata / Merkle proofs                       既有標準
```

這些是**參考模式,不是自動依賴**。

引入生產依賴前 **MUST** 記錄:why、version、threat model、failure mode、
offline behavior、replacement path。

理由:rotation fork、revocation race、split-view、backdating、threshold
濫用、freeze attack —— 這些問題已被研究二十年。PCS 自行負責的是上層獨有
語意:Evidence State、Two-Timeline、Authority Boundary、Conflict Matrix、
`CUSTODY ≠ AUTHORSHIP`。

## 20. 狀態階梯

見 [STATUS.md](STATUS.md)。

```text
DRAFT → PROPOSED → REVIEWED → IMPLEMENTED → TESTED
→ ADVERSARIALLY_TESTED → RECOVERY_DRILL_PASS → DISPUTE_DRILL_PASS → FROZEN
```

`FROZEN` **MUST NOT** 在真實的 recovery drill 與 dispute drill 之前發生。

檔案存在 **MUST NOT** 被當作通過任何 gate 的依據。
