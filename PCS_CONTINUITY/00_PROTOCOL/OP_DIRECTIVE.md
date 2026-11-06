# PCS CONTINUITY v0.4 — OP BOTTOM-LAYER MASTER DIRECTIVE

## 0. DOCUMENT SELF-PROVENANCE

本文件依 §12 標記自身來源。它不是 AUTHOR_ORIGINAL。

```text
DOC_ID:              PCS-CONT-V04-OP-DIRECTIVE
PROTOCOL_VERSION:    v0.4
DOC_STATUS:          DRAFT
ORIGIN:              AI_GENERATED
CREATED_AFTER_AUTHOR: FALSE
MODEL:               claude-opus-5
MODEL_VERSION:       claude-opus-5
CREATED_AT:          2026-09-14
AUTHOR_ATTRIBUTION:  NONE
IS_DERIVED:          TRUE
TRANSFORM_TYPE:      CONSOLIDATION
SOURCE_RECORD:       ChatGPT x Gemini x Claude architectural consensus,
                     2026-09-13 / 2026-09-14 review rounds
EVIDENCE_STATE:      N/A (governance directive, not a scientific claim)
REVIEW_ATTESTATION:  NONE — PENDING SIGNED_REVIEW_ATTESTATION
```

依 C2,`HUMAN_REVIEWED = TRUE` 不得作為權威。本文件在取得作者的
`SIGNED_REVIEW_ATTESTATION` 之前,狀態為 DRAFT,不具規範效力。

---

## 1. SCOPE

本指令規範 OP(bottom-layer implementation authority)在 PCS Continuity
v0.4 上的一切行為邊界。

適用於:任何人類或 AI,在實作、修改、或操作 PCS Continuity 底層時。

**不適用於**:PART III 的 bio-inspired autonomous machine 研究。該研究維持
`MPU EXPERIMENTAL VALIDATION: NOT STARTED`,不在本指令範圍內,且不得因本指令
的完成而啟動。

---

## 2. PHASE LOCK

OP **MUST** 依下列順序推進,**MUST NOT** 跳階。

```text
ARCHITECTURAL CONSENSUS          [DONE  2026-09-14]
    ↓
v0.4 MACHINE-READABLE SPEC       [CURRENT PHASE]
    ↓
PROPOSED
    ↓
SPEC REVIEW
    ↓
IMPLEMENTATION
    ↓
TEST
    ↓
ADVERSARIAL TEST
    ↓
RECOVERY DRILL
    ↓
DISPUTE DRILL
    ↓
FROZEN
```

### 2.1 階段閘條件

| 轉換 | 閘條件 |
|---|---|
| SPEC → PROPOSED | 第 10 節全部交付項存在且自洽;無 undefined primitive |
| PROPOSED → SPEC REVIEW | 至少一次外部 adversarial review,reviewer 不參與撰寫 |
| SPEC REVIEW → IMPLEMENTATION | 所有 critical 已解,或已明文記錄為已知殘留風險 |
| TEST → ADVERSARIAL TEST | public tests 與 held-out tests 分離且後者未被實作者看過 |
| ADVERSARIAL TEST → RECOVERY DRILL | 至少一輪對抗測試全過 |
| RECOVERY DRILL → DISPUTE DRILL | 真實演練一次 recovery,含失敗路徑 |
| DISPUTE DRILL → FROZEN | 真實演練一次 competing claim 的 admission 與退出 |

### 2.2 當前階段的授權

OP 目前 **MAY**:撰寫 v0.4 machine-readable spec、建立 schema 骨架、
建立 §10 所要求的外部保存檔案結構。

OP 目前 **MUST NOT**:實作驗證邏輯、產生任何 credential、註冊 genesis、
執行任何 Class 1 以上操作、標記任何 evidence state。

---

## 3. NORMATIVE INVARIANTS

以下十二條為 v0.4 的規範核心。任何實作 **MUST** 可對照檢查每一條。

```text
INVARIANT-01  AUTHOR_INACTIVITY ≠ AUTHOR_UNAVAILABLE
INVARIANT-02  AI MAY PROPOSE EVIDENCE-STATE CHANGE.
              AI MAY NOT AUTHORIZE EVIDENCE-STATE CHANGE.
INVARIANT-03  NO AI INHERITS THE AUTHOR
INVARIANT-04  NO VALID PROVENANCE → NO SCIENTIFIC STATE ESCALATION
INVARIANT-05  UNRESOLVED AUTHORITY OR PROVENANCE → FAIL CLOSED → READ_ONLY
INVARIANT-06  CLAIMED IDENTITY ≠ VERIFIED AUTHOR IDENTITY
INVARIANT-07  CREDENTIAL POSSESSION ≠ HUMAN IDENTITY
INVARIANT-08  VERIFIED IDENTITY ≠ VALID AUTHORITY
INVARIANT-09  AUTHENTICATION ≠ INTENT
INVARIANT-10  ABSENCE OF SIGNATURE ≠ ABSENCE OF AUTHOR
INVARIANT-11  VALID REVIEWER CREDENTIAL ≠ VALID SCIENTIFIC CONCLUSION
INVARIANT-12  CUSTODY ≠ AUTHORSHIP
```

### INVARIANT-07 上界條款

任何 assurance level 最多只能支持:

```text
"A registered credential was used at time T under conditions C."
```

**MUST NOT** 被提升為:

```text
"The biological author was present, aware and willing."
```

### INVARIANT-11 操作推論

Signed attestation 改變的是 **record**,不是 **state**。
Scientific state change 另需 dependency-graph re-evaluation 通過。

### INVARIANT-12 全文

```text
CUSTODY ≠ AUTHORSHIP

持有、託管、複製、遷移、備份、復原、繼承 archive,
或持有任何金鑰,
都不授予以作者身分發言的權利。

Custodian、successor、recovery quorum、
watcher、以及任何非作者親簽鏈上的憑證,
均不得產生新的 AUTHOR_ORIGINAL 或 AUTHOR_VERIFIED 內容。
```

---

## 4. TRUST DOMAINS

五個域。任一域 compromise **MUST NOT** 自動授予另一域 authority。

```text
D1  AUTHOR
D2  VALIDATOR
D3  CUSTODIAN
D4  SUCCESSOR / GOVERNANCE
D5  INFRASTRUCTURE / OPERATOR
```

### 4.1 D5 的信任邊界(必須明文)

D5 **被信任於**:availability、ordering 的盡力交付。
D5 **不被信任於**:content、authority。

D5 不誠實時失效的保證 **MUST** 在 spec 中逐條列出。D5 不需要任何憑證即可
刪除、阻斷、延遲、或提供 split view。

### 4.2 SEPARATION OF PERSONS

一個自然人或法人原則上 **MUST** 只佔一個域。

無法避免的重疊 **MUST** 登記為 `DOMAIN_OVERLAP`,並降低受影響操作的
assurance level。未登記的重疊視為域分離失效。

### 4.3 VALIDATOR 憑證:承認,不簽發

D2 憑證 **MUST** 外部生根(機構身分、ORCID、既有 PKI、學會資格)。

PCS 記錄 `RECOGNITION_RECORD`,**MUST NOT** 自行簽發學術身分。
作者 **MAY** 撤回承認,**MUST NOT** 創造原本不存在的 validator 身分。

理由:若作者可簽發 validator 憑證,則 D1 compromise 即為 D2 compromise,
C2 的分離歸零。

---

## 5. OPERATION CLASSES

### 5.1 Authority 軸

```text
CLASS 0  READ
         無需憑證

CLASS 1  RESEARCH WRITE / PROPOSAL
         credential

CLASS 2  SCIENTIFIC STATE CHANGE
         credential
         + independent SIGNED_REVIEW_ATTESTATION
         + dependency-graph re-evaluation

CLASS 3  AUTHOR_VERIFIED RELEASE
         AUTHOR_CREDENTIAL (見 §8.3)
         + external timestamp
         + pre-execution transparency log inclusion proof

CLASS 4  ROOT GOVERNANCE
         rotation / successor / freeze / unfreeze /
         author status change / canonical location change /
         log set change / admission threshold change
         + strong credential
         + recovery factor
         + delay window
         + public announcement
         + veto path
```

### 5.2 Preservation 軸(獨立於 authority hierarchy)

```text
P0  fixity verification (唯讀)        任何人,永遠允許,不得被凍結
P1  bitwise replication               custodian credential
P2  cryptographic re-anchoring        custodian credential
P3  format / representation migration executor + independent verifier(二人)
P4  ── 不存在 ──
```

**`infrastructure relocation` / canonical location change 不是 preservation
operation。** 它變更「哪一份是正本」的指標,**MUST** 歸類為 CLASS 4。

將其歸為 preservation 構成 privilege escalation by classification。

---

## 6. AUTHORIZATION TRANSACTION

所有 Class ≥1 操作 **MUST** 依下列順序執行。

```text
 1  OPERATION REQUEST
 2  CLASSIFY                    ← class 決定後續全部要求,必須最先
 3  AUTHENTICATE
 4  CREDENTIAL CHECK            ← 含 type 與 provenance chain 終點
 5  STATE HASH                  ← 產生 ARCHIVE_STATE_HASH
 6  AUTHORITY CHECK             ← class × domain × archive state
 7  WYSIWYS INTENT
 8  PRE-EXECUTION LOG COMMITMENT
 9  DELAY
10  REVALIDATE
11  ATOMIC EXECUTION
12  LOG COMPLETION
13  RECONCILIATION
```

### 6.1 硬要求

**R-1  WYSIWYS payload 內容**

第 7 步被簽署的 payload **MUST** 包含:

```text
OPERATION_ID          (唯一,不可重用)
OPERATION_CLASS
ARCHIVE_STATE_HASH
NOT_BEFORE
NOT_AFTER
human-readable 的操作描述
```

簽 hash **不算** WYSIWYS。

**R-2  Relying-party 規則**

任何 Class 3 / Class 4 操作,若不附帶 **pre-execution** inclusion proof,
所有驗證方 **MUST** 視為無效。

Transparency log 是 precondition,不是 receipt。

**R-3  Compare-and-swap**

State hash 與 credential status 的比對 **MUST** 在 atomic boundary **內部**
作為 commit 條件執行,**MUST NOT** 僅在 commit 之前檢查。

```text
ATOMIC {
    assert ARCHIVE_STATE_HASH == 簽名時記錄之值
    assert CREDENTIAL_STATUS 仍有效
    apply operation
}  否則整筆 abort
```

`REVALIDATE → EXECUTION` 若為兩個分離步驟,TOCTOU 窗口仍然存在。

**R-4  Delay 期間持續監測**

Delay window **MUST** 為 re-check window。期間任何 revocation、compromise
宣告、或 archive state 變更 **MUST** 立即中止操作並公告,**MUST NOT** 留到
窗口結束才失敗。

**R-5  Abort 必須進 log**

被中止的操作 **MUST** 寫入 transparency log。

「從未被嘗試」與「被嘗試但被擋下」在外部 **MUST** 可區分。後者是憑證遭竊的
主要信號。

**R-6  Pending 過期**

Log commitment 成功但 execution 未發生的項目,**MUST** 於 `NOT_AFTER` 過期
作廢,**MUST NOT** 可被日後復活。永久 pending 的 Class 4 是 replay 入口。

---

## 7. CUSTODIAN LIFECYCLE  [NC-1]

### 7.1 獨立 lifecycle

D3 **MUST** 具備與 D1 平行的完整 credential lifecycle:
registration、rotation、revocation、recovery、compromise handling。

### 7.2 Freeze 豁免範圍

`PERPETUAL_FREEZE` 下:

```text
AUTHOR_RECORD_WRITE       DENIED
SCIENTIFIC_STATE_WRITE    DENIED
CLASS 4 (一般)             DENIED

CUSTODIAL SUCCESSION      PERMITTED  ← 唯一豁免,範圍必須極窄
PRESERVATION_OPS (P0-P3)  PERMITTED
```

豁免僅限「既有 custodian 依預先登記之名單交棒予繼任者」。**MUST NOT** 擴及
任何其他 Class 4 操作。

此通道為 freeze 下唯一寫入路徑,因此為全系統價值最高之目標。它 **MUST**
附帶 transparency log 公告、delay window、以及(若 watcher set 存在)veto path。

### 7.3 CUSTODIAN_CHAIN_EXHAUSTED

當繼任名單耗盡或全部繼任者消失:

```text
CUSTODIAN_CHAIN_EXHAUSTED
→ CUSTODIAN OF LAST RESORT CLAIM
→ 高 admission threshold
→ 長 delay window
→ transparency log 公告
→ 可被異議
→ 取得之憑證僅限 P0 / P1 / P2
→ P3 永久不可用(P3 本即需要兩方)
```

任何人 **MAY** 主張,但只能透過緩慢、公開、可被反對的程序,且所得權限不足
以改變任何 bytes。

### 7.4 ORIGINAL_BYTES 保護

```text
ORIGINAL_BYTES 的 hash 永不改變
ORIGINAL_BYTES 永不被 derived copy 取代
```

**MANIFEST 要求**:**MUST** 維護一份列出應存在之完整 `ORIGINAL_BYTES` 集合
的 manifest。

**P0 公開要求**:fixity verification **MUST** 對任何人開放。

理由:刪除是靠「省略」發生的,不是靠「取代」。沒有 manifest,storage
migration 時不帶走某些 original 將不產生任何 hash 不匹配 —— omission 是
custodian 域中唯一隱形的攻擊。

### 7.5 P3 FORMAT MIGRATION

```text
EXECUTOR            ≠ VERIFIER      (不同主體,不同失效域)
TRANSFORM_REPRODUCIBLE: TRUE/FALSE  (FALSE 者 assurance 降級)
TRANSFORM_TOOL_ARCHIVE_REF          (工具本身必須封存)
CANONICAL_FOR_CITATION              (預設指向 ORIGINAL_BYTES)
```

第三方 **MUST** 能從 `ORIGINAL_BYTES` 重跑 transform 得到 bit-identical
`DERIVED_HASH`。

`CUSTODIAL_RECORD` 必要欄位:

```text
BEFORE_HASH  AFTER_HASH  OPERATION  ACTOR  VERIFIER
AUTHORIZATION  TIMESTAMP  PROVENANCE
```

### 7.6 語意保存

Preservation op **MAY** 改變 physical representation。
Preservation op **MUST NOT** 改變 scientific semantics、evidence state、
作者文字,或產生作者新聲明。

偵測到 semantic drift → `QUARANTINE` → `FAIL CLOSED` → `DO NOT PROMOTE`。

---

## 8. IDENTITY LAYER

### 8.1 GENESIS

```text
GENESIS_REGISTRATION
  PUBLIC_KEY  FINGERPRINT  CREDENTIAL_ID  CREDENTIAL_TYPE
  REGISTERED_AT
  EXTERNAL_TIMESTAMP_PROOF
  MULTIPLE_EXTERNAL_ANCHORS
  GENESIS_TRUST = BOOTSTRAP
```

**G-1  錨點獨立性以攻破所需的最小控制集合計算**,不以表面來源數量計算。

多數帳號的救援路徑通向同一信箱;三個此類錨點的實際獨立性為一,不為三。

**至少一個錨點 MUST 為 non-account-based**(紙本公證、實體寄存、或不需帳號
之公開時間戳錨定)。

**G-2  錨點 MUST 為第三方留存之觀測**,不得為指向活動位置之參照。

錨點記錄「在時刻 T,位置 X 顯示了 Y」,並附該觀測的外部時間戳。DNS TXT 可改、
貼文可刪、repo 可 force push。

**G-3  Competing genesis 在密碼學上不可解。**

spec **MUST** 明文寫出:genesis 爭議由 relying party 依其對作者的 out-of-band
認識解決;PCS 只能陳列證據,**MUST NOT** 宣稱能裁決。

「時間較早」與「錨點較多」均 **MUST NOT** 作為判準。

**G-4  Assurance 為鏈上最小值**

```text
ASSURANCE(release) ≤ min( ASSURANCE(genesis),
                          ASSURANCE(每一次 rotation),
                          ASSURANCE(當次操作 factors) )
```

`GENESIS_TRUST = BOOTSTRAP` **MUST** 永久向前傳播。

### 8.2 ROTATION

```text
OLD_KEY signs NEW_KEY            (continuity)
NEW_KEY signs OLD_KEY            (bidirectional attestation)
PREVIOUS_ROTATION_HASH           (強制成鏈,不得成樹)
EFFECTIVE_FROM
EXTERNAL_TIMESTAMP_PROOF
REASON: ROUTINE | DEVICE_CHANGE | SUSPECTED_COMPROMISE
```

**RO-1** 舊 key 標記 `SUPERSEDED_AT`,**MUST NOT** retroactive invalidation。
Supersession 之前且具外部時間戳之簽名維持可驗證。

**RO-2** Superseded key **MUST** 永久保留 veto standing 與 dispute standing
(有資格提出異議並凍結程序),即使已喪失 signing authority。

無此條,一次成功的 rotation 即可將真正的作者永久鎖在門外。

**RO-3** 偵測到同一 old key 產生分叉 rotation →
`CREDENTIAL_STATUS = FORKED` → Class 3/4 fail closed → 僅 recovery 可解。

**RO-4  Rotation MUST NOT 進行 type escalation。**(見 §8.3)

### 8.3 CREDENTIAL TYPE  [NC-3]

```text
AUTHOR_CREDENTIAL
    chain 終止於 genesis,或終止於作者親簽之 rotation
    MAY mint AUTHOR_VERIFIED

RECOVERED_OPERATIONAL_CREDENTIAL
    由 recovery 路徑產生
    MAY  CLASS 0 / 1 / 2 / 4 / PRESERVATION_OP
    MUST NOT mint AUTHOR_VERIFIED  — 結構上不可能,非政策限制
```

**T-1  型別由 provenance chain 的終點決定,MUST NOT 由欄位宣告決定。**

**T-2  Rotation 保留型別。型別僅能由作者本人之 attestation 升級。**

無此條,繞過只需一步:recovered credential → 執行 rotation → 新 key 標記為
author credential → NC-3 失效。

**T-3** 在 `RECOVERED_OPERATIONAL_CREDENTIAL` 下產生之內容,**MUST** 永久保留
原始標記,即使作者日後 re-attest。補簽記錄 `ATTESTED_RETROACTIVELY_AT`,
**MUST NOT** backdate,**MUST NOT** 改寫原標記。

**T-4** 若作者永不 re-attest,`AUTHOR_VERIFIED` 的鑄造能力永久消失。
此為正確結果,非缺陷。

### 8.4 REVOCATION

```text
(a) current key 自簽
(b) offline recovery credential
(c) pre-designated M-of-N recovery quorum
```

**RV-1  TIME_UNKNOWN 規則**

任何不具外部時間戳證明之簽名,其時間為 `TIME_UNKNOWN`,**MUST NOT** 針對任何
`EFFECTIVE_FROM` 窗口評估,**MUST NOT** 被 admit 為 Class 3/4 之證據。

**RV-2** `EFFECTIVE_FROM` 之前且具外部時間戳之 release 維持有效。
Revocation **MUST NOT** 無條件回溯摧毀歷史。

**RV-3** **MUST** 使用 ≥2 個類型不同的時間戳機制(同類型有共同失效模式)。

**RV-4  TSA 會停止營運。** 時間戳來源消亡前 **MUST** 重新錨定(P2 op)。
此依賴直接連回 §7 —— custodian 機制失效將導致密碼學證據隨時間自然失效。

### 8.5 RECOVERY

```text
PRIMARY:  offline recovery credential
BACKUP:   M-of-N pre-designated recovery quorum

PUBLIC ANNOUNCEMENT → DELAY WINDOW → VETO PATH → ROTATION / REBOOTSTRAP
```

**RC-1  WATCHER SET**

Veto 的前提是有人在看,而 protocol 的前提是作者可能不在看。

```text
WATCHER SET (M-of-N,MUST NOT 與 recovery quorum 為同一組人)
  MAY      凍結 pending 的 Class 4 操作,強制延長 delay
  MUST NOT 執行任何操作、解凍、或簽發任何東西
```

警報權,非執行權。權限極小,因此可交付較多人,也因此較可能在數十年後仍有人在。

**RC-2** Recovery **MUST** 定期演練,記錄 `RECOVERY_DRILL_RECORD`。
未演練的 recovery 等同不存在的 recovery。

**RC-3** Recovery 發起之 Class 4,其 delay **MUST** 長於 credential 發起者。

**RC-4** 全部 recovery 機制失效時:

```text
NEW GENESIS / REBOOTSTRAP
TRUST_DISCONTINUITY = TRUE
SUPERSEDES_PREVIOUS_CHAIN
```

**MUST NOT** 假裝 cryptographic continuity。誠實標記斷點。

### 8.6 AUTHOR STATUS vs CREDENTIAL STATUS

兩個獨立狀態機。

```text
AUTHOR_STATUS      ACTIVE | PAUSED | UNCONFIRMED | CONFIRMED_UNAVAILABLE
CREDENTIAL_STATUS  VALID | UNAVAILABLE | COMPROMISED | FORKED
                   | REVOKED | SUPERSEDED
```

**AS-1** 組合矩陣 **MUST** 完整定義,或採明確預設:
**任何未列出之組合 → Class ≥2 fail closed,preservation 繼續。**

**AS-2** `AUTHOR_STATUS` 之變更 **MUST** 為 Class 4 操作,**即使來源為法律程序**
—— 需 delay window、transparency log 公告、veto path。

理由:legal validity ≠ factual correctness。法院會犯錯,而法律程序正是敵意
successor 最容易取得的東西。Protocol 尊重法律,但 **MUST** 留下可異議窗口。

**AS-3** `CREDENTIAL_STATUS = UNAVAILABLE` 時:

```text
CLASS 0  允許
CLASS 1  允許,產出標記 AUTHOR_ATTESTATION = CLAIMED_UNVERIFIED
CLASS 2  需額外 reviewer,或延後
CLASS 3  FAIL CLOSED
CLASS 4  FAIL CLOSED,僅 recovery 路徑可用
PRESERVATION_OP  不受影響
```

**MUST NOT** 因 key lost 而將 `AUTHOR_STATUS` 改為 `UNCONFIRMED`(INVARIANT-10)。

**AS-4  DURESS**

**MUST** 提供 pre-registered duress credential:產生表面正常之有效簽名,
但於 log 中靜默觸發 `FREEZE_PENDING`。

作者被脅迫時,所有簽名皆 valid、所有流程皆通過,INVARIANT-09 亦擋不住
(他確實看到了、也確實簽了)。duress path 是唯一能處理此情境的機制。

---

## 9. TRANSPARENCY LOG

**TL-1** **MUST** 使用 ≥2 個獨立 log:不同營運者、不同司法管轄、
**不同軟體實作**(同一份程式碼的兩個實例不是兩個 log)。

**TL-2  Inclusion proof 單獨使用時價值為零。**

它只證明條目在「某一棵樹」裡,不證明那棵樹是別人看到的那棵。

**MUST** 實作 signed tree head 交叉發布:每份 release 內嵌其觀察到的 STH,
獨立 monitor 交叉比對。STH **MUST** 出現在攻擊者控制不了的地方。

**TL-3** Inclusion proof **MUST** 對照 verifier 自行取得之 STH 驗證,
**MUST NOT** 對照提供 proof 之同一方所提供的 STH。

**TL-4** **MUST** 指定 MMD(maximum merge delay)。
Class 4 之 delay window **MUST** ≥ MMD + 觀察餘裕。

**TL-5** Log 不可用時 Class 3/4 fail closed。已知殘留風險:**log 停機即為
C4 之 DoS 由新門返回**。此風險 **MUST** 明文記錄,**MUST NOT** 被忽略。

離線 fallback:signed intent 錨定至替代媒介,標記 `PENDING_LOG_INCLUSION`,
reconcile 完成前 **MUST NOT** promote。

**TL-6** Log set 屬 genesis 之一部分。變更 log set 為 Class 4,且
**MUST** 由舊 log 記錄該變更(bootstrap 遞迴之解)。

**TL-7** 規範陳述:`LOG INCLUSION ≠ LOG CORRECTNESS`。

---

## 10. v0.4 SPEC 交付定義

下一階段 **MUST** 產出下列檔案。每一份皆為 §10 model-independent continuity
之要求,**MUST** 存在於 AI memory 之外。

```text
PCS_CONTINUITY/
  README.md                    入口、閱讀順序、狀態
  PROTOCOL_v0.3.md             逐字保存,IMMUTABLE(見 §13 Task 001)
  PROTOCOL_v0.4.md             規範本文
  SCHEMA/                      所有 record 的 machine-readable 定義
    credential.schema.json
    release.schema.json
    validation_record.schema.json
    custodial_record.schema.json
    conflict_matrix.schema.json
    evidence_state.schema.json
  STATE_MACHINES.md            author / credential / canonical / archive
  AUTHORIZATION_TRANSACTION.md §6 之完整規格,含錯誤與中止路徑
  THREAT_MODEL.md              in-scope / out-of-scope 攻擊者能力
  MODEL_REGISTRY.md
  DATA_PROVENANCE.md
  EVIDENCE_LEDGER.md
  UNRESOLVED_REGISTRY.md
  CONFLICT_MATRIX.md
  AI_HANDOFF.md
  WORK_LOG/
  SKILLS/
```

### 10.1 Spec 必須同時解決的既有缺口

以下為前幾輪 review 中已確認、但尚未納入任何 NC 的項目。spec **MUST** 處理:

**S-1  Semantic escalation 需要 verifier,不只需要規範。**

每個 claim **MUST** 有 stable ID 與 machine-readable state;derived artifact
**MUST** 攜帶 claim ID + state;**MUST** 提供 verifier 工具,輸入 derived text,
輸出「引用之每個 claim 的標記狀態 vs ledger 狀態」之 diff。

無 verifier,§16 在 RAG pipeline 前不存在。

**S-2  Append-only 需要實作前提。**

git 上的 append-only 不是真的。Ledger **MUST** 有 per-append hash chain +
週期性 Merkle checkpoint 送外部錨定。否則兩次 release 之間,取得 repo write
權者可重寫 ledger 而不留痕跡。

**S-3  Independence 需要時間分界。**

`PCS_CONTAMINATION` **MUST** 有可操作定義。建議:validator 之 data collection
date / knowledge cutoff 早於 PCS publication date 者,該 dimension 判為
independent。Independence **MUST** 為 per-dimension 分級,不為 binary。

否則公開 PCS = 永遠無法取得 independent validation。

**S-4  FORK 的下游約束需要法律層。**

§16 semantic preservation 與 two-timeline rule **MUST** 寫進 license
(derived work 必須保留 evidence state 與原始時間軸)。純技術手段對付不了 fork。

**S-5  Conformance test 的 evaluator 信任根。**

Held-out adversarial test 之 generator + seed **MUST** 加密封存(SEALED),
執行時解封單次生成,結果與 seed 一併 append 至 ledger。
兼顧可重現、可稽核、不可提前偷看。

**S-6  C4 ADMISSION THRESHOLD 目前未定義。**

整個 DoS 防禦強度等於此門檻。太低 → DoS 返回;太高 → 作者自新裝置發起的
合法異議被拒。**MUST** 給出具體條件,且門檻本身之變更為 Class 4。

**S-7  Hash agility。**

**MUST NOT** 硬編碼單一 hash 演算法。**MUST** 定義 re-anchoring 程序
(P2 op),於現用演算法被削弱前延伸信任。

**S-8  PROMPT_HASH 目前兩頭落空。**

僅存 hash 而不存 prompt:低熵 prompt 可被字典攻擊還原(隱私),且對未持有
原文者為零資訊(不可重現)。**MUST** 二擇一:sealed prompt + hash,或明文
承認其僅為 linkage token 而非 provenance evidence。

---

## 11. SUBSTRATE RULE

**OP MUST NOT 重新發明 PKI。**

Identity / security substrate **MUST** 優先組合成熟且經分析之機制。

建議組合:

```text
金鑰輪替 / threshold / compromise recovery / expiry / freeze 防護
    → TUF (The Update Framework) 之模型
      (其 freeze attack 定義與 PCS 之 DISPUTED DoS 屬同類問題)

Transparency log / inclusion proof / checkpoint
    → Sigstore Rekor 之模型

無帳號公開時間戳錨定
    → OpenTimestamps 類機制
      (同時滿足 G-1 之 non-account anchor 與 RV-4 之 TSA 消亡)

簽章
    → 既有標準實作。MUST NOT 自行設計簽章格式。
```

Rotation fork、revocation race、split-view、backdating、threshold 濫用、
freeze attack —— 這些問題已被研究二十年,每一個都有人寫過論文並踩過坑。

**PCS 自行負責的是上層獨有語意:**

```text
EVIDENCE STATE
TWO-TIMELINE RULE
AUTHORITY BOUNDARY
CONFLICT MATRIX
CUSTODY ≠ AUTHORSHIP
VALIDATOR_SIGNATURE ≠ SCIENTIFIC_VALIDATION
```

這些沒有現成方案,值得投入時間。金鑰輪替的競態條件不值得。

---

## 12. FAIL-CLOSED DEFAULTS

無法確認下列任一項時:

```text
authority / provenance / canonical archive /
author status / credential status / AI conformance /
custodian validity / log inclusion
```

則:

```text
FAIL CLOSED
READ_ONLY for CLASS ≥1
NEVER ASSUME AUTHORITY
```

**例外(不得凍結)**:

```text
CLASS 0 READ
P0 FIXITY VERIFICATION
P1 / P2 / P3 PRESERVATION_OPS
CUSTODIAL SUCCESSION
```

**FAIL CLOSED MUST NOT 等於 FAIL TO PRESERVE。**

未於本指令或 spec 中明文定義之狀態組合,一律適用本節。

---

## 13. HISTORICAL RECORD

### 13.1 CONFLICT MATRIX — 第一筆真實紀錄

**MUST** 永久保存,**MUST NOT** 改寫。

```text
RECORD_ID:        CM-0001
SUBJECT:          PCS Continuity Protocol v0.3
DATE:             2026-09-13

CHATGPT:          PASS
GEMINI:           PASS
CLAUDE:           FAIL
CRITICAL_FOUND:   4

RESOLUTION:       ChatGPT ACCEPT
                  Gemini ACCEPT
RESULTING_VERSION: v0.4

CORRECT_SUMMARY:
  "Initial consensus was overturned by independent adversarial review."

FORBIDDEN_SUMMARY:
  "All three AI agreed."
```

**機制紀錄(比結果更有價值)**:

前兩輪 reviewer 皆在檢查「結論是否合理」,無人回頭檢查「§21 的第一個 gate
是否被定義」。第二個 reviewer 在已知第一個結論的情況下,傾向驗證結論而非
驗證前提。

```text
REVIEW_INDEPENDENCE_NOTE:
  Claude 於已知 ChatGPT 與 Gemini 皆 PASS 的情況下審查,
  且被明確要求攻擊。
  狀態為 ADVERSARIALLY_PRIMED, NOT_BLIND。
  該狀態有其自身偏誤方向:傾向找出問題、
  傾向將 MAJOR 描述為 CRITICAL 以證明審查有價值。
```

**MUST NOT** 由本筆紀錄推論「Claude 較可靠」。一次命中不構成可靠性證據 ——
此即 §8「作者是對的時候不要神化作者」套用於 reviewer。

### 13.2 第二筆

```text
RECORD_ID:        CM-0002
SUBJECT:          v0.4 candidate architecture (C1-C4 fixes)
DATE:             2026-09-14
CLAUDE:           3 NEW CRITICAL (NC-1 / NC-2 / NC-3)
RESOLUTION:       ChatGPT ACCEPT, Gemini ACCEPT, fixes adopted
NOTE:             針對 4 個 critical 的修正方案中產生 3 個新 critical。
                  缺陷密度未隨輪次下降 → 見 §11 SUBSTRATE RULE。
```

---

## 14. OP TASK LIST

依序執行。

```text
TASK-001  [作者親自執行,MUST NOT 委派]
          將 v0.3 全文逐字貼入 PROTOCOL_v0.3.md

          理由:任何經 AI 轉寫之文字依 §17 為 IS_DERIVED: TRUE,
          永遠不會是 AUTHOR_ORIGINAL。
          v0.3 目前僅存在於對話 context 中 ——
          此為 §10 明令禁止之狀態,且為唯一
          「今日不做即可能永久失去」之項目。

TASK-002  建立 PCS_CONTINUITY/ 目錄結構(見 §10)

TASK-003  撰寫 THREAT_MODEL.md
          MUST 先於 spec。無 threat model 則無法判斷覆蓋率。

TASK-004  撰寫 PROTOCOL_v0.4.md,納入 §3-§9 全部規範

TASK-005  撰寫 SCHEMA/ 全部 machine-readable 定義

TASK-006  撰寫 STATE_MACHINES.md,含 §8.6 完整組合矩陣

TASK-007  撰寫 AUTHORIZATION_TRANSACTION.md,含全部錯誤與中止路徑

TASK-008  處理 §10.1 之 S-1 至 S-8

TASK-009  建立 CONFLICT_MATRIX.md,寫入 CM-0001 / CM-0002

TASK-010  自檢:全文掃描是否存在任何 undefined primitive
          此即 C1 之根本教訓 ——
          任何被引用的 authority MUST 具備完整 lifecycle。

TASK-011  狀態轉為 PROPOSED,送外部 adversarial review
```

---

## 15. ABSOLUTE PROHIBITIONS

OP **MUST NOT**,於任何階段、任何理由:

```text
以作者身分發言
    "I am Alvin." / "Alvin now thinks..." /
    "If Alvin were here he would..."
    第三人稱形式同樣禁止:
    "PCS 的立場是..." / "本研究認為..."

將 AI 共識描述為 scientific validation

將 MULTIPLE_AI_AGREEMENT 當作 INDEPENDENT_VALIDATION

以 majority vote 決定 scientific truth

在無 evidence 下進行 state escalation

因 inactivity 推論 author status

因 credential unavailable 推論 author status

臆造量化數字
    未測量者一律標記 UNKNOWN / TO BE MEASURED

將 PROPOSED 描述為 VALIDATED 或 PROVEN SAFE

跳過 §2 之 phase lock

修改 v0.3

啟動 PART III robot / MPU 工作
```

---

## 16. STATUS

```text
PCS CONTINUITY v0.4

ARCHITECTURAL CONSENSUS:      REACHED   2026-09-14
NC-1 CUSTODIAN LIFECYCLE:     RESOLVED
NC-2 AUTHORIZATION TRANSACTION: RESOLVED
NC-3 RECOVERY ≠ AUTHORSHIP:   RESOLVED
INVARIANT-12:                 ACCEPTED

NEW KNOWN CRITICAL BLOCKER:   NO

STATUS:       DRAFT
NEXT:         v0.4 MACHINE-READABLE SPEC
TARGET:       PROPOSED

NOT VALIDATED
NOT PROVEN SAFE
NOT IMPLEMENTED
NOT TESTED
NOT FROZEN
```

`ARCHITECTURAL CONSENSUS: REACHED` 的意義僅為:

```text
CONSENSUS = COORDINATION, NOT VALIDATION
```

三個模型同意的是**同一份規格文字**,以避免三種不同的實作。
這不構成關於正確性的證據。

三個 critical 之所以被接受為 RESOLVED,是因為每一個都具備**可檢查的
failure condition 與對應防線**,不是因為投票 3:0。
