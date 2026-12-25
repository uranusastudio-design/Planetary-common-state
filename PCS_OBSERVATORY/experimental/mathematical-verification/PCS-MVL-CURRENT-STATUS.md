# PCS-MVL · current status

**Updated:** 2026-12-25 (Asia/Taipei). This is the one page that says what is true
now. Every other record describes the day it was written.

PCS 可以做數學運算、找反例、檢查引用與推論的帳目，也能在本機用 Lean 檢查 PCS 自己寫的命題。
**它沒有驗證過任何一篇論文的證明，也不能說明任何千禧年難題是否已經解決。**

```
ENGINEERING_VERSION                 = REOPENED
RELEASE_SCOPE                       = LIMITED_ENGINEERING_RELEASE
DEPLOYMENT_STATUS                   = PENDING
PRODUCTION_ACCEPTANCE               = PENDING
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
G-REL-01                            = CLOSED
G-U7-01                             = OPEN
U8_STEP_4                           = NOT_COMPLETE
```

V2 was reopened on 2026-12-25 to read more papers, and these statuses describe that
version. It is Amendment 13 of `PCS-MVL-V2-FREEZE-RECORD-01.md`. The release before it,
`25fc5134`, is deployed, accepted and frozen, as Amendment 12 says.

## The research axis

`PCS-MVL-V2-RESEARCH-AXIS-01.md`: geometry, time t and temperature T, set against the
seven Millennium problems. It is V2 maintenance on Alvin's instruction, not U9 and not
V3. It changes no status above. That the seven share an origin is `NOT_ESTABLISHED`.

## Units

U1 to U8 are `IMPLEMENTATION_FROZEN`. U9 and V3 have not been started.

## Capabilities

| | Status | What is missing |
| --- | --- | --- |
| CAP-01 | `DEMONSTRATED_WITH_STATED_SCOPE` | |
| CAP-02 | `PARTIALLY_DEMONSTRATED` | third criterion not met: **0 of 67** formulas from a real paper reached a verdict unaided |
| CAP-03 | `DEMONSTRATED` | |
| CAP-04 | `PARTIALLY_DEMONSTRATED` | the original gate is **FAIL**: in prose, 1 of 3 test proofs is judged correctly |
| CAP-05 | `PARTIALLY_DEMONSTRATED` | see `PCS-MVL-V2-CAP05-FINAL-01.md`; no outside academic reviewer has reproduced this |
| U8 step 4 | `NOT_COMPLETE` | a named human must certify that a Lean statement is the paper's statement |
| full proof of a paper in prose | `NOT_ESTABLISHED` | |

**About the 67.** Older records say these formulas had a "declared domain". Nobody
declared it. `inferDomain()` in `formulas.mjs` guessed it from words near the
formula, such as "sufficiently large". The other 2,802 of 2,869 had no such words. The
result is unchanged: 0 of 67.

## Which records are in force

| Record | For |
| --- | --- |
| `PCS-MVL-V2-FREEZE-RECORD-01.md` | the frozen release, newest amendment first |
| `PCS-MVL-V2-CROSS-REVIEW-01.md` · `PCS-MVL-V2-CROSS-PLATFORM-01.md` | the findings CROSS-01 to CROSS-08 and what was done |
| `PCS-MVL-V2-CLAIMED-PAPERS-01.md` · `PCS-MVL-V2-CLAIMED-PAPERS-02.md` | the papers PCS has read, and what reading them repaired |
| `PCS-MVL-V2-CAP04-FINAL-01.md` · `PCS-MVL-V2-CAP05-FINAL-01.md` | the two partial capabilities |
| `PCS-MVL-V2-G-U7-01-CLOSURE-01.md` · `PCS-MVL-V2-U8-STEP4-01.md` | what is still open |
| `PCS-MVL-V2-MUSE-ACCEPTANCE-01.md` | how someone else can test this |
| `PCS-MVL-V2-FINAL-DELIVERY/` | the guides, and the index of all 22 items |
| `PCS-RH-001-STATUS.md` | the review of one paper: 4 of 27 statements read |
| `PCS-MVL-V2-CLAIMED-PAPERS-01.md` | the papers that claim a Millennium problem: what PCS could and could not say, and the eight defects of PCS they brought to light |
| `PCS-MVL-V2-RESEARCH-AXIS-01.md` | the research axis: what is supported, what is refuted, what cannot be said |
| `PCS-MVL-PRIVACY-EXCEPTION-01.md` · `PRIVACY-ACCEPTANCE.md` · `ROLLBACK.md` | privacy, and how to take the page back out |
| `README.md` · `CHANGELOG.md` · `MODULE-STATUS.md` | overview and history |

Every other record in this folder starts with the line "Record of" and its date.
Its statuses and counts are those of that day and are kept as they were.
`records.test.mjs` checks this.

Values computed and **UNVALIDATED**.
