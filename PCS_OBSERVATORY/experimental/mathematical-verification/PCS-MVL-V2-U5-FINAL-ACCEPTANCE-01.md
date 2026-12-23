# PCS-MVL-V2 — U5 final acceptance

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

2026-12-22 (Asia/Taipei). Assembled on Alvin's authorization to preserve the
evidence, write the closure documents and commit locally — documents and
acceptance evidence only, no code and no test changes.

    U5 IMPLEMENTATION   COMPLETE
    U5 ACCEPTANCE       CONDITIONALLY_ACCEPTED   (GPT, 2026-12-22)
    U5 FREEZE           HOLD
    design baseline     74cd016d
    evidence baseline   beee2b4c
    proofValidity       NOT_ASSESSED
    CAP-04              NOT_ESTABLISHED
    U3 REOPEN           NOT_AUTHORIZED
    U6                  NOT_STARTED
    LEAN                NOT_AUTHORIZED
    PUSH                NOT_AUTHORIZED
    DEPLOY              NOT_AUTHORIZED

**U5 is not frozen.** The tests passing is not a freeze.

## 1. The seven phases

| # | phase | module | gaps closed |
|---|---|---|---|
| 1 | unified dependency contract | `proof-dependency.mjs` | G-U5-02, 05, 06 |
| 2 | ProofStep and generated obligations | `proof-step.mjs` | G-U5-07 |
| 3 | engine-input whitelist | `expression-guard.mjs` | **G-U5-08** |
| 4 | computed obligations, bound executions | `obligation-check.mjs` | — |
| 5 | scope source, completeness, escalation | `proof-audit.mjs` | G-U5-01 |
| 6 | hypothesis discharge | `proof-audit.mjs` | G-U5-03 |
| 7 | structural checks and the step report | `proof-audit.mjs` | — |

G-U5-04 is not a phase; it is closed only to the extent that
`NONE_RECORDED` and `OUT_OF_SCOPE` make absence countable.

Phase 3 precedes phase 4 in the code as well as in the schedule: a step
records `mayReachTheEngine`, and every computed obligation passes
`guardExpression` before `execute()` is called.

## 2. Files

    A  proof-dependency.mjs     330   phase 1
    A  proof-step.mjs           440   phase 2
    A  expression-guard.mjs     234   phase 3
    A  obligation-check.mjs     609   phase 4
    A  proof-audit.mjs          368   phases 5-7
    A  proof-step.test.mjs      440+  M, P, and the Q cases needing no engine
    A  proof-local.test.mjs     263   N and the Q cases needing the engine
    A  u5-mutation/             4 files, the mutation run and its raw output
    M  PCS-MVL-V2-U5-ARCHITECTURE-01.md   revision 3
    M  CHANGELOG.md, MODULE-STATUS.md

Commits since the design baseline:

    3250f9a7  feat(u5): phases 1-4, and the design revision that survived
              losing its own worktree
    889b6b92  feat(u5): phases 5-7, 42 acceptance cases, and three errors
              the tests found in me
    beee2b4c  test(u5): the mutation run, and the hole it found in my own tests

## 3. U5 acceptance matrix — 44 / 44

| series | cases | result |
|---|---|---|
| M, structural | 11 | 11 |
| N, local mathematics against the frozen engine | 8 | 8 |
| P, attribution | 6 | 6 |
| Q, GPT's required additions and tightenings | 16 | 16 |
| file totals | `proof-step.test.mjs` 29 + `proof-local.test.mjs` 15 | **44** |

The N series reproduces L01-L08 against the frozen engine. Q02 is the
positive control that matters: premise `HOLDS_AT_WITNESS`, conclusion
`FALSE_AT_WITNESS`, both executions `BOUND`, verdict `REFUTED_INFERENCE`.
Q01 is the same shape at a point where the premise does not hold, and
establishes nothing.

## 4. Historical controls — 102, attributed

See `PCS-MVL-V2-U5-HISTORICAL-ATTRIBUTION-01.md`.

| round | cases | re-run versus stored |
|---|---|---|
| S01-S18, T01-T24, V01-V12, H01-H13, J01-J08 | 75 | identical |
| F01-F06 | 6 | timing-only |
| C01-C09 | 9 | substantive, attributed to `751a1da9` (U3) |
| G01-G12 | 12 | substantive, attributed to `f97ea762` (U4) |

Independent worktree at `74cd016d`: `baseline-g01-g09.out` and
`run-g01-g09.out` share one SHA-256, and C01-C09 differs from the baseline
only in elapsed milliseconds. K01-K07 and L01-L15 re-run clean.

No historical output was overwritten.

## 5. Mutation testing — 17 / 18

See `PCS-MVL-V2-U5-MUTATION-CLOSURE-01.md`.

    Total 18    Killed 17    Survived 1

Round 1 found a hole in the tests, not the code: nothing was testing what
makes a scope mark usable, which is GPT's required condition 3. Q05b and
Q05c closed it.

The survivor is the `EMPTY_OBLIGATION_SET` assertion, established
unreachable by a nine-branch control-flow analysis, with a 348-input probe
as **supplementary** corroboration — not a formal proof over all inputs. It
is a redundant defensive assertion, not load-bearing today, kept with its
future risk written down.

## 6. Regression

| suite | result |
|---|---|
| MVL | **371 / 373** |
| geometric-evolution | 139 / 139 |
| PCS-GEF | 19 / 19 |
| **main regression total** | **529 / 531** |
| 4D layered viewer, billed separately | 45 / 45 |

Run with `node --test --test-concurrency=1`. The two failures are the
timing-dependent cases of §8; they are not rounded away anywhere.

## 7. Frozen-engine integrity

| check | result |
|---|---|
| `git diff 47471533 HEAD` over `domain_analysis.py`, `sympy_check.py`, `sympy-runner.mjs`, `semantic_fidelity.py`, `proof-check.mjs` | empty |
| `git diff 2d9e81d5 HEAD` over `source-contract.mjs`, `execution-record.mjs`, `verification-report.mjs`, `paper-registry.mjs` | empty |
| before-fix raw outputs versus their own baselines | unchanged |
| commits reachable | 11 |

U5's step report **composes** `verification-report.mjs`; it does not extend
it. Revision 2 of the architecture said "extended", which would have
violated 不修改 U1–U4 凍結實作 in the document that records the constraint.
The same applies to `verification-status.mjs`: U5's outcome vocabulary is
translated into the frozen reporter's inside the new module.

## 8. Known limitations and the defect awaiting direction

1. **`REGRESSION_TEST_TIMING_DEPENDENCY`** — two cases in
   `counterexample-search.test.mjs` treat machine speed as a correctness
   condition. `KNOWN_TEST_DEFECT / FIX_PENDING_AUTHORIZATION`; a fix design
   is written and nothing is implemented. Not caused by U5.
2. **G-U5-08 root cause** — the frozen engine still answers confidently and
   wrongly for a logical connective. U5's guard stops U5 from asking; it
   does not repair the engine, and a direct caller remains exposed. U3 stays
   frozen; the fix is `PENDING_AUTHORIZATION`, owed at the latest before U8
   public-release acceptance.
3. **The surviving mutation** — a redundant defensive assertion, with the
   risk recorded for anyone editing `generateObligations`.
4. **Fourteen capability limitations** of §7 of the architecture stand
   unchanged, `CAP-04 = NOT_ESTABLISHED` among them.
5. **No formal proof capability.** Lean is not installed. A verified step is
   reported as `ANALYTICAL_PASS`, never `FORMAL_PASS`.
6. **Test pass rates are not verification capability.** 529/531 says the
   suite runs; it says nothing about whether any paper's proof is correct.
7. **GPT has not independently read this code or these outputs.** Every
   figure here was produced in this session and is reported for review.

## 9. Evidence index

`u5-acceptance/SHA256SUMS` covers eleven raw outputs and the reachability
probe; `u5-acceptance/README.md` records the environment, the command and
the commit for each. `u5-mutation/mutation-raw-output.txt` holds the
mutation run with round 1 intact.

## 10. State at submission

    HEAD                             beee2b4c -> this commit
    working tree                     clean
    commits ahead of origin/main     24 -> 25
    remote branches containing HEAD  0
