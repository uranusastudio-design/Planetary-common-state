# G-U7-01 · closure attempt

**Date:** 2026-12-23 (Asia/Taipei) · **Head at start:** `7ad8bb0e`
**Final status: OPEN — mitigated, mitigation UNVERIFIED against the real trigger**
**The defect level is NOT downgraded.**

> **Seen again · 2026-12-24.** In a run of four parallel lanes on the same Mac, at
> load 24 and with 12 GB swapped out, a third test did it: "an inverse
> trigonometric bound is an excluded set" (`domain-preservation.test.mjs`) needed
> 26.6 s against a budget of 20 s and got `BUDGET_EXHAUSTED`. The same commit
> passed all of its tests on a Linux machine that was not busy. The engine behaved
> correctly and gave no verdict. The test was not given more time. **Still OPEN.**
> Output: `cross-platform-01/raw/regression/macos-busy-*.out`.

FINAL DELIVERY CLOSURE item 3. Computed and UNVALIDATED.

---

## 1 · Defect definition (read from the original record, unchanged)

Two regression tests assert a completed SymPy verdict while running at the
shipped `DEFAULT_BUDGET` of 20 s wall clock. At load average 32.78, during a
5 GB mathlib download, the two stages took 48.6 s and 100.7 s, exceeded that
budget, and the engine returned `BUDGET_EXHAUSTED`:

| Test | File | Expected | Got |
| --- | --- | --- | --- |
| N08 a step verified over INTEGER does not discharge the same step over REAL | `proof-local.test.mjs` | `FALSE_WITH_WITNESS` | `BUDGET_EXHAUSTED` |
| each relation head is decided by its own semantics | `shared-contract.test.mjs` | `{lhs:'0', rhs:'0'}` | `null` |

`BUDGET_EXHAUSTED` is the engine behaving correctly. The defect is of the
**tests**: what they examine is the mathematics (INTEGER against REAL, `Gt`
against `Ge`), not the resource contract, and their pass depended on the machine
finishing fast enough.

## 2 · Reproduction — ATTEMPTED AND FAILED

This is the finding of this closure, and it corrects the original record.

| Run | Load average | Result |
| --- | --- | --- |
| original failure, during a 5 GB download | 32.78 | **2 failed** |
| **repaired**, 18 CPU spinners on 6 cores | 46.38 → 70.59 | 26 / 26 |
| **unrepaired control**, same spinners | 66.70 → **109.55** | **26 / 26** |

**The unrepaired control passed at load 109.55 — more than three times the load
average at which the defect appeared.** Synthetic CPU load does not reproduce
G-U7-01.

Load average is therefore not the operative variable, and the original record's
attribution to it is incomplete. The original failure happened while 5 GB was
downloaded and unpacked; the plausible trigger is disk and network I/O
contention starving the SymPy child of progress, which a CPU spinner does not
imitate. **This is a hypothesis, not a measurement** — nothing here establishes
the mechanism, and the only observation of the failure remains that one run.

`PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-03.md` is left exactly as written.
Its diagnosis is superseded on this one point by this document, not overwritten.

## 3 · Impact

| Question | Answer |
| --- | --- |
| Does it affect the engine? | **No.** Nothing is computed wrongly; the engine declines to compute and says so. |
| Does it affect any verification result? | **No.** No mathematical claim depends on it. |
| Does it affect release? | **Yes**, as a stated limitation. A pass rate from this suite is not reproducible without recording machine conditions — and which conditions matter is now known to be unestablished. |
| Is it in U7's scope? | The two tests belong to U5's and U3's test files, not U7's. Repairing a test file is test-infrastructure work, which the standing authorization covers, and `…-02` set the precedent by repairing `counterexample-search.test.mjs` the same way. |

## 4 · Mitigation applied

Following `…-02`'s pattern — size the budget the assertion is written against,
and state the margin:

```js
const G_U7_01_BUDGET = Object.freeze({ wallClockSeconds: 180 });
```

| | quiet cost | margin at 20 s (shipped) | margin at 180 s |
| --- | --- | --- | --- |
| N08 | 0.57 – 0.70 s | ~28× | **~257×** |
| each relation head | 1.26 – 2.84 s | ~7× | **~63×** |

The observed failure needed roughly a 70× slowdown.

**What was NOT done:** no assertion was relaxed — the expected verdicts are
byte-identical; the shipped `DEFAULT_BUDGET` is unchanged, so no production path
is affected and the resource contract keeps its own tests at the default; no test
was skipped or marked expected; the failures were not re-run quietly until they
passed.

Before-fix copies and diffs: `final-delivery/raw/*.before-g-u7-01`,
`final-delivery/raw/g-u7-01-*.diff`.

## 5 · The mitigation had no test behind it — mutation m2

A mutation making `createSympyRunner` ignore its options entirely —

```js
const budget = { ...DEFAULT_BUDGET, ...options };   →   { ...DEFAULT_BUDGET };
```

— **SURVIVED the whole suite.** Nothing asserted that a budget passed in is the
budget used. Under that mutation this repair would have silently reverted to the
20 s default with every test still green. **A repair whose mechanism no test
exercises is not a repair, it is a hope.**

Closed by a new case in `counterexample-search.test.mjs`, asserting that an
overridden wall clock is the deadline actually armed
(`resources.hardDeadlineSeconds`) and that a runner given no options still gets
the shipped default. **Re-run against the mutation: now CAUGHT**, 6 failures,
including the new case by name. `sympy-runner.mjs` was restored byte-identical.

## 6 · A second defect this closure exposed — hardcoded venv paths

When the session scratchpad was cleared, **seven test files** were found to
carry a bare absolute path to a venv inside it:

```js
const VENV = '/private/tmp/claude-501/s/.../scratchpad/mvl-venv/bin/python';
```

With that path gone, every SymPy-dependent test in those files goes to **SKIP**
— and the suite still reports green. `search-index-set.test.mjs` already read
`MVL_PYTHON`; the other six did not. All seven now do, with the literal kept as
a fallback so recorded runs stay reproducible on the machine that made them.

This bears directly on CAP-05: the 439/439 clean-extraction pass ran on the same
machine with that exact absolute path present. It was a weaker result than it
looked, and reproduction kind 5 (clean dependency installation) would have
caught it. Before-copies: `final-delivery/raw/venv-path/*.before`.

## 7 · Why this is OPEN and not FIXED

**The mitigation is unverified against the real trigger.** The defect did not
reproduce, so there is no run in which the repair is observed to prevent a
failure that would otherwise occur. 26/26 after the change, at load 70, is
consistent with the repair working and equally consistent with the condition
being absent — as the control at load 109 shows.

1. **Raising a threshold is not removing a dependency.** A machine starved far
   enough still fails here. The margin is an argument about the direction of an
   inequality, as `…-02` limit 5 conceded, not a proof.
2. **Only the two named tests were repaired.** The siblings in both files still
   run at `DEFAULT_BUDGET` and are equally exposed. **The class remains open**,
   and nothing yet establishes which other tests belong to it.

## 8 · What would close it

A reproduction harness that starves **I/O** rather than CPU — a large concurrent
read/write against the same volume — run against the unrepaired control to
confirm failure and against the repair to confirm prevention. Until a run exists
in which the control fails and the repair passes, this stays OPEN.

---

`G-U7-01 = OPEN` · `RELEASE_IMPACT = STATED_LIMITATION` · computed and UNVALIDATED.
