# WORK LOG — v0.4 BOTTOM-LAYER FOUNDATION

```text
DATE:        2026-09-14
TASK:        OP MASTER TASK — PCS CONTINUITY v0.4 bottom-layer spec & foundation
PHASES:      A repository audit
             B human-readable spec
             C machine-readable schemas
             D state machines / authority rules
             E adversarial fixtures + harness
             F run tests
             G work log + explicit-path commit + push
BASE_SHA:    d9a7b2bf6360a1088887460f4614d73d724e6922
BRANCH:      claude/pcs-continuity-independent-review-fa985e
ORIGIN:      AI_GENERATED (claude-opus-5)
IS_DERIVED:  TRUE
```

---

## PHASE A — REPOSITORY AUDIT

```text
Root subsystems found:  Apps/ PCS_ENGINE/ PCS_OBSERVATORY/ docs/ artifacts/ assets/
Continuity files found: NONE
  - no PROTOCOL, SCHEMA, MODEL_REGISTRY, EVIDENCE_LEDGER,
    UNRESOLVED_REGISTRY, AI_HANDOFF, DATA_PROVENANCE anywhere in the repo
  - grep for INVARIANT / LAST_AUTHOR_VERIFIED / PERPETUAL_FREEZE matched
    only unrelated observatory documents
Test convention:  node --test, ESM, node:test + node:assert/strict
                  (matches PCS_OBSERVATORY/*.test.js)
Node:             v24.18.0
No root package.json; no CI workflows.
```

**Audit finding:** v0.4 sec.10 (model-independent continuity) was **unmet at the
start of this task**. The protocol existed only inside AI conversation context —
the exact failure mode it forbids. This task's primary value is moving it to disk.

## PHASE B — SPECIFICATION

新增 17 份規格 + 14 份導覽 README。全部為衍生文件,標記見
`00_PROTOCOL/OP_DIRECTIVE.md` sec.0。

```text
00_PROTOCOL/     PROTOCOL_v0.4  INVARIANTS  EVIDENCE_STATES
                 TWO_TIMELINE_RULE  OP_DIRECTIVE  STATUS  PROTOCOL_v0.3(placeholder)
16_IDENTITY/     IDENTITY_MODEL  CREDENTIAL_MODEL  RECOVERY_MODEL
17_AUTHORITY/    AUTHORITY_MODEL  DISPUTE_MODEL
18_VALIDATOR/    VALIDATOR_MODEL
19_CUSTODY/      CUSTODY_MODEL  PRESERVATION_MODEL
20_TRANSPARENCY/ TRANSPARENCY_MODEL
09_DERIVED_WORKS/DERIVED_WORK_MODEL
14_CONFLICT_MATRIX/CONFLICT_MATRIX
22_THREAT_MODEL/ THREAT_MODEL
21_CONFORMANCE/  CONFORMANCE_SPEC
08_UNRESOLVED/   UNRESOLVED_REGISTRY   (10 open items)
07_AI_HANDOFF/   AI_HANDOFF
```

## PHASE C — SCHEMAS

23 個 JSON 檔(21 個 schema + evidence_state + invariants.json)。
全部通過 `JSON.parse`。涵蓋 OP MASTER TASK sec.51 全部條目。

## PHASE D — STATE MACHINES

```text
AUTHOR_STATUS       4 states,獨立
CREDENTIAL_STATUS   7 states,獨立
CANONICAL_STATUS    含 DISPUTED 與退出路徑
EVIDENCE_STATE      12 states,append-only 事件
CREDENTIAL_TYPE     6 types,由 provenance chain 推導
未列出的組合         fail closed for CLASS>=1,preservation 繼續
```

## PHASE E — ADVERSARIAL HARNESS

```text
21_CONFORMANCE/engine/   types credential authority preservation semantic dispute status index
21_CONFORMANCE/fixtures/ credentials.js   (35 個 TEST_ONLY 標記)
21_CONFORMANCE/conformance.test.js        T01-T30 + 8 STRUCT + T12b
```

引擎是**參考模型**,不是實作。不含任何密碼學;簽章以 fixture 布林值模擬,
因為本測試集檢驗的是授權邏輯與順序。`STATUS.md` 的 `IMPLEMENTED = NO` 仍成立。

## PHASE F — TESTS RUN

```bash
node --test PCS_CONTINUITY/21_CONFORMANCE/*.test.js
```

```text
tests 39   pass 39   fail 0   cancelled 0   skipped 0   todo 0
duration_ms 175.985083
```

### 首次執行的兩個失敗 — 引擎缺陷,非測試錯誤

**T08 失敗** `CAS_FAILED:credential_valid`
CAS 在 atomic boundary 內用了比 step 4 更嚴格的憑證規則,
使 `CREDENTIAL_STATUS = UNAVAILABLE` 下合法的 CLASS_1 寫入被誤拒。
修正:抽出 `credentialUsableFor(status, cls)`,step 4 與 CAS 共用同一條規則。

**T23 失敗** `INSUFFICIENT_CREDENTIAL_FOR_ROOT_GOVERNANCE`
CLASS_4 的憑證型別閘不允許 CUSTODIAN,但 custodial succession 正是
custodian 在 freeze 下唯一的寫入通道 —— NC-1 修正的核心。
且 chain exhaustion 應先於憑證型別檢查:沒有前任的交棒在結構上就不是交棒,
與誰來申請無關。
修正:succession 的 permitted 型別改為 `[CUSTODIAN, AUTHOR, GOVERNANCE]`,
exhaustion 檢查提前。

兩者都是規格與參考模型之間的落差,由測試發現。測試未被修改以配合引擎。

## PHASE G — COMMIT

```text
Staging:  explicit path only — git add PCS_CONTINUITY
          no git add . / no git add -A
Secret scan: NO_SECRETS_FOUND
             (private keys, passwords, api keys, tokens, ghp_, sk-*)
Fixtures:    all labelled TEST_ONLY / NON_PRODUCTION
Scope:       0 files changed outside PCS_CONTINUITY/
             PCS_OBSERVATORY, docs, Apps, assets, artifacts untouched
```

---

## 已知的規格調和 — 文件化,非靜默變更

**EVIDENCE_STATES 清單分歧**

v0.3 與 OP MASTER TASK sec.5 的狀態集合不同:

```text
v0.3 獨有:   PARTIALLY_SUPPORTED  VALIDATED  SUPERSEDED
OP sec.5 獨有: TESTED  FAILED  NOT_APPLICABLE
```

採**聯集**(12 個狀態),無狀態被刪除。

理由:刪除任何一個 v0.3 狀態會是對已凍結歷史紀錄的追溯性修改。
另外 OP sec.5 本身要求 `SUPPORTED != VALIDATED`,但未把 VALIDATED 列入清單 ——
該狀態必須存在,否則該要求無意義。

此調和不改變任何 invariant。記於 `00_PROTOCOL/EVIDENCE_STATES.md`。

**PRESERVATION 操作命名**

採 OP sec.32 命名(P0 fixity / P1 bitwise / P2 storage / P3 format),
並新增 `P4_CRYPTOGRAPHIC_REANCHOR`(hash agility 與 TSA 消亡需要它,
且它不屬於前四者任何一項)。

`infrastructure relocation` 未被列為 preservation op —— 它變更 canonical
指標,歸 CLASS_4。

**TRUST DOMAINS 數量**

OP sec.7 列 4 個域。本規格列 5 個,新增
`D5 INFRASTRUCTURE / OPERATOR`。

理由:前四域全部隱含假設 substrate 誠實。持有 git remote admin 或執行
transparency log 客戶端的角色不需任何憑證即可刪除、阻斷、延遲、
或提供 split view。不命名它,就無法陳述它不誠實時哪些保證失效。

---

## ARCHITECTURE_CONFLICT_FOUND

```text
NO
```

上述三項為規格層調和,均未要求改變任何已同意的 invariant。

## 未完成

```text
PROTOCOL_v0.3.md 正文     PENDING AUTHOR ACTION (OP TASK-001)
外部 adversarial review   NOT STARTED
生產實作                  NOT STARTED
Genesis registration      NOT PERFORMED  (本任務明確禁止)
Recovery quorum           NOT CONFIGURED (本任務明確禁止)
Watcher set               NOT CONFIGURED
PART III robot / MPU      NOT STARTED
```
