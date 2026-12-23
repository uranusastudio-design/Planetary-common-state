# G-U7-01 · Two more load-dependent regression tests

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Found:** 2026-12-22 (Asia/Taipei), during the U7 acceptance run
**Status:** RECORDED — not repaired in U7
**Class:** the same defect as `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02.md`,
in two tests that document did not cover.

---

## 1 · What happened

The full MVL suite was run twice during U7, with the same code both times.

| Run | Load average | Wall clock | Result |
| --- | --- | --- | --- |
| First, machine otherwise idle | **3.78** | — | **422 / 422** |
| Second, during a 5 GB mathlib download | **32.78** | ~15 min | **420 / 422** |
| Third, after the download finished | **3.69** | **92.6 s** | **422 / 422** |

The third run is the one recorded as U7's regression result. Its raw output is
`u7-acceptance/raw/mvl-regression.out`, with the load average captured before
and after the run inside that same file. The second run is preserved separately
as `u7-acceptance/raw/mvl-regression-under-load.out`.

The wall-clock column is the measurement that makes the diagnosis concrete: a
load average roughly ten times higher produced a suite roughly ten times
slower, and at that speed two SymPy stages ran past their budgets. Nothing
about the engine's logic differed between the runs.

Two tests failed in the second run and in no other:

```
proof-local.test.mjs
  N08 a step verified over INTEGER does not discharge the same step over REAL (L08)
    48557 ms   expected 'FALSE_WITH_WITNESS'   actual 'BUDGET_EXHAUSTED'

shared-contract.test.mjs
  each relation head is decided by its own semantics
    100749 ms  expected { lhs: '0', rhs: '0' }   actual null
```

Both took tens of seconds. Both are SymPy calls that did not finish inside the
execution budget.

## 2 · Why this is not an engine defect

`BUDGET_EXHAUSTED` is the engine behaving **correctly**. A stage that cannot
finish inside its budget must refuse to assert a result, and that refusal is
precisely what `execution_budget.py` exists to produce. A `null` where a parsed
relation was expected is the same refusal arriving one layer up.

Nothing was computed wrongly. The engine declined to compute, said so, and the
tests asserted the completed verdict.

## 3 · Why it is still a defect

It is a defect **of the tests**, and it is the same one as `…-02`: a test whose
pass depends on the machine finishing fast enough is not a deterministic test.
`…-02` identified and repaired two such tests in
`counterexample-search.test.mjs`. These are two different tests, in two
different files, that the earlier repair did not reach — found only because the
machine was put under ten times the load during this run.

That is worth stating plainly: **the earlier repair fixed the two cases that
were known, not the class.** A suite can be deterministic at load 3 and
non-deterministic at load 33, and nothing in the repair established which of the
remaining 420 tests are in which category.

## 4 · What was NOT done

- The two tests were **not** re-run quietly until they passed and the quiet run
  reported as the result. Both runs are recorded, with their load averages, in
  `u7-acceptance/raw/mvl-regression-under-load.out` and
  `u7-acceptance/raw/mvl-regression.out`.
- No assertion was relaxed.
- No budget was widened.
- The failures were not skipped or marked expected.

## 5 · What a repair would require

The pattern `…-02` established: replace a wall-clock-sensitive assertion with
one that controls the thing being measured. For these two it means either
giving the test an explicitly sized budget that the assertion is written
against, or asserting the pair *(verdict | BUDGET_EXHAUSTED)* and checking the
budget record — which is weaker, and should only be chosen deliberately.

Neither is U7 work and neither is authorized by U7's scope. This record exists
so the decision is made rather than inherited.

## 6 · Open question for FINAL

`FINAL-F` calls for independent reproduction from a clean worktree. That run
should be made on a **quiet machine, with the load average recorded**, and the
same suite should also be run under deliberate load, so the report states which
of the two it is. A pass rate quoted without the load it was measured at is not
a reproducible number.
