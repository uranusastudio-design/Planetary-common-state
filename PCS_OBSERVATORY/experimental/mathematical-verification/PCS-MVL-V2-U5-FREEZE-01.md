# PCS-MVL-V2 — U5 formal acceptance and freeze

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

> **Amended 2026-12-23.** One sentence in `proof-audit.mjs` changed, with its
> comment: it called `verification-report.mjs` unmodified, and that file has been
> reopened. See `PCS-MVL-V2-CROSS-REVIEW-01.md`. Refrozen the same day.

Authorized by Alvin on 2026-12-22 (Asia/Taipei): 「完成 U5 回歸驗收及凍結」,
within the standing authorization to carry PCS-MVL V2 through to U8. This
document is the acceptance record. It changes no implementation and no test
contract.

## Status

    U1  IMPLEMENTATION_FROZEN
    U2  IMPLEMENTATION_FROZEN
    U3  IMPLEMENTATION_FROZEN        — G-U5-08 root cause outstanding, see below
    U4  IMPLEMENTATION_FROZEN
    U5  IMPLEMENTATION_FROZEN
    U5 ACCEPTANCE = ACCEPTED_WITH_DECLARED_LIMITATIONS
    U6            = NOT_STARTED
    U7            = NOT_STARTED
    U8            = NOT_STARTED
    proofValidity = NOT_ASSESSED
    CAP-04        = NOT_ESTABLISHED

Frozen implementation baseline: **`a4da0be7`**, on `feature/pcs-mvl-01`.
The deterministic test repair `161f3f62` follows it and changes no U5 module;
U5's frozen surface is the five modules as they stood at `a4da0be7`.

Not pushed. Not deployed. This identifies an accepted development baseline.
It does not attest to a deployed version, and every value these modules
compute is UNVALIDATED.

## What is frozen

| module | what it is |
|---|---|
| `proof-dependency.mjs` | edge kinds, scope coverage, the discharge contract |
| `proof-step.mjs` | the 18-entry obligation catalogue, 8 inference rules, step construction |
| `expression-guard.mjs` | the whole-tree connective and function allow-list — the G-U5-08 guard |
| `obligation-check.mjs` | step outcomes, refutation kinds, `refuteInference` |
| `proof-audit.mjs` | hypothesis discharge, structural audit, step reports |

Frozen with them: `proof-step.test.mjs` (29 cases), `proof-local.test.mjs`
(15 cases), and the acceptance evidence in `u5-acceptance/`, `u5-mutation/`
and `u5-inventory/`.

### The invariants the freeze protects

1. **There is no `promote()`.** A `CANDIDATE_DEPENDENCY` never becomes a
   `CONFIRMED_DEPENDENCY` without a named human reviewer, a date, and at least
   thirty characters of reasoning. A tool cannot be the reviewer.
2. **A finite sample never covers a universal assertion.** The `COVERS` table
   maps `FINITE_SAMPLE` to `{FINITE_SAMPLE, SINGLE_POINT}` and nothing wider.
3. **`NOT_ESTABLISHED` is not a near miss of `COVERED`** and the contract says
   so in the field itself.
4. **Obligations are generated, never accepted from a caller**, and no empty
   obligation set passes. An unrecognised rule yields exactly one
   never-dischargeable obligation.
5. **A caller-supplied discharge verdict is refused.** With no execution
   verifier available the discharge fails closed.
6. **The guard scans the whole tree**, not the outermost relation head.
7. **`proof-audit.mjs` composes `verification-report.mjs`; it does not extend
   it.** The U4 frozen reporter is called, unmodified, and the U5 statuses are
   translated into its vocabulary on the way in.

## The commit chain, kept whole

| commit | what it is |
|---|---|
| `2d9e81d5` | U4 final implementation baseline |
| `bf581234` | U4 freeze evidence |
| `74cd016d` | U5 design baseline (architecture revision 3) |
| `3250f9a7` | U5 phases 1–4 |
| `889b6b92` | U5 phases 5–7, 42 acceptance cases |
| `beee2b4c` | the mutation run, and the hole it found in the tests |
| `a4da0be7` | U5 closure evidence and four documents — **frozen baseline** |
| `161f3f62` | deterministic regression test repair (tests only) |

No candidate was rewritten. No failing run was overwritten. The before-fix
raw outputs stay beside their fixes.

## Acceptance evidence

| check | result | where |
|---|---|---|
| U5 專項 | 44 / 44 | `proof-step.test.mjs`, `proof-local.test.mjs` |
| mutation rounds 1–2 | 18 distinct, 17 caught, 1 survived | `u5-mutation/` |
| mutation round 3 | 6 / 6 caught | `test-repair/` |
| MVL regression, serial | **378 / 378** | `test-repair/raw/mvl-regression-after.out` |
| geometric-evolution | 139 / 139 | |
| PCS-GEF | 19 / 19 | |
| 4D layered viewer | 45 / 45 | |
| main regression total | **536 / 536** | up from 529 / 531 |
| 102 historical controls | substantively identical, all eight families | `test-repair/raw/hist/` |
| SHA-256 manifests | 12 / 12 and 18 / 18 | `u5-acceptance/`, `test-repair/` |
| U1–U4 frozen implementation | byte-identical to `47471533`, `2d9e81d5` | |

The two regression failures that stood at the conditional acceptance are
repaired, by a deterministic test rather than by a relaxed assertion, and
recorded in `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02.md`. The five new
tests are counted in the totals above.

## Declared limitations, carried into the freeze

1. **`proofValidity = NOT_ASSESSED`.** U5 checks the *structure* of a
   multi-step argument: whether each step's obligations are discharged, whether
   the order is sound, whether a scope was widened, whether a hypothesis was
   left open. It does not decide whether the mathematics is true.
2. **The surviving mutation.** The `EMPTY_OBLIGATION_SET` assertion is
   unreachable: nine terminal branches each push at least one obligation, and
   the `switch` is total through its `default`. The primary evidence is that
   control-flow analysis. A 348-input probe is **supplementary** and is not a
   formal proof over all possible inputs.
3. **G-U5-08 is guarded, not fixed.** A logical connective still receives a
   confident wrong status inside frozen U1–U3. U5 refuses such an expression
   at the gate, so no U5 path consumes the wrong answer. The root cause in U3
   remains outstanding and is owed before any public-release acceptance.
4. **A passing test suite is not a verified proof checker.** 99.6% became 100%
   by repairing two tests that were measuring the machine. That is a statement
   about the tests, not about mathematical verification capability.
5. **CAP-04 stays `NOT_ESTABLISHED`.** The three control classes do not yet
   produce three different verdicts. U6 and U8 are the remaining conditions.
6. **Nothing here has been independently executed or read by a second party.**
   GPT accepted a record of what was run on this machine.

— Recorded 2026-12-22 (Asia/Taipei). Computed and UNVALIDATED.
