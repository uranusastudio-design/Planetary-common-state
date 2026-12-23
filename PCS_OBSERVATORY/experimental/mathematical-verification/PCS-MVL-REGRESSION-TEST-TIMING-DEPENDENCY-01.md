# REGRESSION_TEST_TIMING_DEPENDENCY

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

    status      KNOWN_TEST_DEFECT / FIX_PENDING_AUTHORIZATION
    found       2026-12-22, during the U5 regression run
    caused by   not U5. Pre-existing, unchanged since the design baseline.
    fixed       no. This document proposes a design and implements nothing.

Two cases in `counterexample-search.test.mjs` treat **how fast the machine
is** as a condition for **whether the code is correct**. They pass on a
loaded machine and fail on an idle one. That is the wrong way round, and it
is not a reproducible test.

## 1. The two cases

| # | line | name |
|---|---|---|
| 1 | `counterexample-search.test.mjs:147` | `the wall clock ends a run that overruns, and names the stage` |
| 2 | `counterexample-search.test.mjs:198` | `a normal run leaves no residual process and reports what it used` |

**Correction to the first report of this defect.** Both were initially
described as the 50 ms deadline problem. That is wrong: they have two
different mechanisms, and the distinction changes the fix.

## 2. Case 1 — the 50 ms deadline

    const runner = createSympyRunner(VENV, { wallClockSeconds: 0.05, graceSeconds: 30 });
    const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });
    assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);

The test asserts that a **trivial identity** cannot be decided within 50 ms.
Whether that holds depends entirely on the machine:

    at load average 4.52   status = TRUE_ON_STATED_DOMAIN   -> FAILS
    at load average 36     status = BUDGET_EXHAUSTED        -> passes

The assertion is about the budget mechanism. The input is a claim SymPy
answers in well under 50 ms when nothing else is competing for the CPU.

## 3. Case 2 — the 250 ms sampling interval

    const runner = createSympyRunner(VENV);              // DEFAULT_BUDGET
    const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });
    assert.ok(r.resources.peakRssBytes > 0);

`DEFAULT_BUDGET.memorySampleMs` is **250**, and RSS is sampled by a
`setInterval` at that period. The observed failing run took **about 210 ms**,
so **no sample ever landed** and `peakRssBytes` stayed 0.

`sympy-runner.mjs` says this itself, in the note it attaches to every result:

    peakRssBytes is the highest value SAMPLED, not the highest value reached.

The module is honest; the test asserts something the module does not
promise for a run shorter than one sampling interval. Measured directly,
with a run that lasted 1176 ms, the same path reports
`peakRssBytes = 57786368` — the sampler works, it simply had no chance to
fire.

## 4. Evidence

| file | what |
|---|---|
| `u5-acceptance/raw/timing-failure-lowload.out` | both cases failing, load average 4.52, captured |
| commit `889b6b92` | the earlier run at load average 36, where case 2 alone failed |

**The high-load run was observed but not captured to a file.** It is
recorded in a commit message and in this document, and it is not presented
as a preserved raw output. GPT's instruction forbids raising machine load to
obtain a PASS, so it was not reproduced to collect one.

## 5. Not caused by U5

| check | result |
|---|---|
| `git diff 74cd016d HEAD -- counterexample-search.test.mjs` | empty |
| `git diff 74cd016d HEAD -- execution_budget.py` | empty |
| `git diff 47471533 HEAD -- sympy-runner.mjs` | empty |
| imports of any U5 module in that test file | none |

The file imports `checkWithSympy` and `CHECK_STATUS` from `proof-check.mjs`
and nothing from `proof-dependency.mjs`, `proof-step.mjs`,
`expression-guard.mjs`, `obligation-check.mjs` or `proof-audit.mjs`.

## 6. The suite already knows

`counterexample-search.test.mjs:165`, three lines below case 1, asks the
same timing question and guards it:

    // A grace period far longer than the child's own clock, so if this comes
    // back BUDGET_EXHAUSTED it was the child's doing, not the hard kill.
    if (r.status === CHECK_STATUS.BUDGET_EXHAUSTED) {

That case passes under both loads. Cases 1 and 2 assert unconditionally.
The pattern needed was available in the same file.

## 7. Proposed fix — design only, not implemented

### Case 1 — an injectable clock, or a deliberate overrun

Either is sound; the first is preferable.

**a. Injectable clock.** `createSympyRunner` takes an optional `now()` and
the budget is evaluated against it. A test supplies a clock that advances
past the deadline on its first read, so the overrun is *decided by the test*
rather than by the CPU. No real time passes and the test is deterministic.

**b. A workload that cannot finish in time.** Replace the trivial identity
with a child that provably overruns — a test-only subprocess that sleeps —
so the deadline is crossed by construction. Simpler, still wall-clock-bound,
but the margin is no longer a question of machine speed.

### Case 2 — assert what the module promises

Three options, in order of preference:

**a.** Take one RSS sample at child start, before the interval timer. Then
`peakRssBytes > 0` holds for any run that started at all, and the assertion
becomes true by construction rather than by luck. This changes
`sympy-runner.mjs`, which is **not authorized**.

**b.** Give the test a runner with `memorySampleMs` small enough that a
sample lands, and assert the sampling interval in force — the file already
has a case doing exactly that at line 270.

**c.** Assert `peakRssBytes >= 0` together with the sampling note, and test
the non-zero case separately with a workload long enough to be sampled.

Option (a) is the real fix and needs its own authorization because it
touches the runner. Options (b) and (c) are test-only.

### Explicitly rejected

- relaxing the assertions to make them pass
- skipping the cases
- raising machine load to obtain a PASS
- reporting 371/373 as 373/373

## 8. Impact

`371 / 373` in the MVL suite, and `529 / 531` across the main regression.
Neither number is rounded up anywhere in the U5 records. The two cases
concern the execution-budget test harness; no U5 result depends on them, and
no frozen engine behaviour is in question.

## 9. What is owed

A fix for case 2 option (a) touches `sympy-runner.mjs`, which is part of the
frozen U1-U2 surface. A fix for case 1 option (a) adds a seam to the same
file. **Neither may be made without Alvin's explicit authorization**, and
U5's acceptance does not carry it.
