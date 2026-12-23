# PCS-MVL · Deterministic Regression Test Repair

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status** `REPAIRED`
**Supersedes** `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-01.md`, which recorded the
defect and its fix design while the fix itself was `FIX_PENDING_AUTHORIZATION`.
Document 01 stays as written and is not edited; this one records what was done.
**Base commit** `a4da0be7`
**Authorization** Alvin, 2026-12-22
**Scope** tests and test infrastructure only. No production module changed.

---

## 1. What was wrong

Two tests in `counterexample-search.test.mjs` decided whether they passed by
measuring how fast this machine happened to be.

| | defect one | defect two |
|---|---|---|
| test | `the wall clock ends a run that overruns, and names the stage` | `a normal run leaves no residual process and reports what it used` |
| mechanism | a 50 ms wall-clock budget against `Eq(sin(x)**2+cos(x)**2, 1)` | `DEFAULT_BUDGET.memorySampleMs` is 250 ms; the run took about 210 ms |
| at load 36 | simplify was slow enough — PASS | a sample landed — PASS |
| at load 4.52 | simplify finished first — `TRUE_ON_STATED_DOMAIN`, FAIL | no sample landed, `peakRssBytes` 0, FAIL |
| what broke | nothing. The budget worked | nothing. The sampler worked |

Both tests asserted a correct contract through an incorrect premise. Neither
failure was caused by U5: `git diff 74cd016d HEAD` is empty for
`counterexample-search.test.mjs` and `execution_budget.py`, `git diff 47471533
HEAD` is empty for `sympy-runner.mjs`, and no U5 module is imported by either
path.

The second defect is the more dangerous of the two, and the reason it gets a
test of its own rather than a fix. `peakRssBytes = 0` does not mean a process
used no memory. It means **no sample was taken**. A resource report that does
not keep those two apart will eventually be read as a measurement of nothing,
and PCS has resource reporting in places where that reading would matter.

## 2. What was done

### The injection point, and why no engine was touched

`createSympyRunner(pythonPath, options)` spawns `pythonPath` with
`['-I', sympy_check.py]`. The first parameter is already the interpreter path,
so a **launcher script** passed there stands in for the interpreter, ignores
the runner's argv, and `exec`s the venv Python on a controllable worker.

`exec` is load-bearing: it replaces the shell's image without forking, so the
pid the parent samples, deadlines and checks for residue is the worker's own
pid. A launcher that *spawned* instead would leave the parent measuring an
idle shell, and the residual-process assertion would be watching the wrong
process.

Nothing is monkey-patched, no module is modified, and no production code
learns that a test exists. The seam was already in the signature.

### New files

| file | what it is |
|---|---|
| `test-support/budget-worker.py` | the controllable worker. Imports the **real** `execution_budget.py` by path and arms the **real** `Budget`; only the workload is substituted |
| `test-support/worker-launcher.mjs` | writes a launcher per mode into `mkdtemp`, and removes them |
| `test-repair/run-mutations-round3.sh` | the six mutations below, reproducible |

The worker's completion verdict carries `basis: TEST_WORKER_FIXED_VERDICT` and
an `establishes` field reading *"nothing mathematical … It is not evidence
that any claim holds and not evidence that any claim fails."* No production
path emits that value, so a fixture can never be read as a result.

### The tests, 18 → 23

**A. Wall clock.** One test became three.

1. `the wall clock ends a run that overruns, and names the stage` — a worker
   that burns a busy loop for **6 s against a 0.5 s budget**, a twelvefold
   margin the test chooses. A slower machine overruns harder. Asserts
   `BUDGET_EXHAUSTED` / `WALL_CLOCK`, the named stage, `killedBy: null`,
   `residualProcess: false`, both halves of the `establishes` language, and
   that the reason is **not** `WALL_CLOCK_HARD` — against a 30 s grace, a hard
   kill would mean the child's own clock never fired.
2. `a run that finishes inside its budget is not reported as exhausted` — the
   positive control. Same worker, same runner, duration zero. Without it, an
   assertion chain ending in `BUDGET_EXHAUSTED` could be satisfied by a worker
   that always exhausts.
3. `a child that ignores its deadline is killed, and leaves nothing behind` —
   驗證程序終止及清理. A worker that arms no budget and sleeps 60 s against a
   2 s hard deadline. Asserts `WALL_CLOCK_HARD`, `killedBy`,
   `residualProcess: false`, `hardDeadlineSeconds: 2`, and that a killed
   child's silence yields nothing mathematical.

A busy loop, not a sleep, in case 1: `sleep` is interruptible and the handler
firing during it is the easy case. A stage computing flat out when its
deadline lands is the case the production code is built for.

**B. RSS sampling.** One test became three, separating the three questions it
had been asking at once.

1. `a normal run leaves no residual process` — clean exit only, still against
   the **real** SymPy backend. The RSS assertion is gone from it.
2. `RSS is measured when the run outlives a sample interval` — 64 MiB held
   resident for 1.5 s, sampled every 25 ms, roughly sixty samples inside the
   allocation. Asserts the peak exceeds **32 MiB**, not merely zero: a few
   hundred kilobytes would be one stray sample from before the allocation,
   which is exactly what the old assertion accepted.
3. `a run shorter than one sample interval reports no sample, not zero memory`
   — the defect itself, now a test. Sampler at 600 000 ms, worker exits at
   once, `peakRssBytes` is **0**. The assertion is **not** that memory was
   zero. It is that the result carries, beside the zero,
   `memoryEnforcement: PARENT_RSS_SAMPLING_THEN_KILL`,
   `memoryHardLimit: false`,
   `memorySpikeBetweenSamplesGuaranteedCaught: false` and the note
   *"the highest value SAMPLED, not the highest value reached … never as a
   guaranteed ceiling"* — so an unsampled run cannot be turned into a
   measurement.

Nothing claims the sampled peak is a real peak or a hard ceiling. GPT's
requirements B5 and B6 are satisfied by asserting the contract that says so.

## 3. Verification

Load average is recorded because it is the confounder under repair.

| check | result |
|---|---|
| repaired file, serial, ×4 at load 3.1–3.2 | **23 / 23** every run |
| full MVL regression, serial, load 3.42 | **378 / 378** |
| geometric-evolution | 139 / 139 |
| PCS-GEF | 19 / 19 |
| 4D layered viewer | 45 / 45 |
| U5 專項 (`proof-step` + `proof-local`) | 44 / 44 |
| mutation rounds 1 + 2, re-run | 18 distinct, 17 caught, 1 survived — unchanged |
| mutation round 3, this repair | **6 / 6 caught** |
| 102 historical controls, all eight families re-run | substantively identical |
| `u5-acceptance/SHA256SUMS` | 12 / 12 OK |
| U1–U4 frozen implementation | byte-identical to `47471533` and `2d9e81d5` |

Main regression total: **378 + 139 + 19 = 536 / 536**, up from 529 / 531.
The five new tests are counted in the total; nothing was omitted to keep an
older figure.

### The 102 historical controls

Every family was re-run from its committed probe script and compared to the
U5-closure evidence after normalising timestamps, hashes and timings:

```
c01-c09  0 differing lines     v01-v12  0 differing lines
s01-s18  0 differing lines     g01-g12  0 differing lines
t01-t24  0 differing lines     h01-h13  0 differing lines
f01-f06  timing only           j01-j08  0 differing lines
```

F01–F06's five differing lines are a `"ms"` field (202 vs 189 and so on) that
the normaliser's pattern did not cover. No status, witness, basis or verdict
differs anywhere.

### Round 3 in full

```
caught  an unsampled run reads as one byte, not as nothing
caught  the sampler never records what it saw
caught  the hard deadline fires but is not attributed
caught  every run is reported as a parent kill
caught  the stage is never recorded
caught  the overrun margin is cut to nothing
```

The last one is a mutation of the **repair**, not of the engine: cutting the
overrun margin from 6 s to 0.4 s must make the test fail. It does. That is the
evidence that the twelvefold margin is carrying the determinism, and that the
test was not merely rewritten until it passed.

Running them restored every mutated file; `git diff` over
`sympy-runner.mjs` and `execution_budget.py` is empty.

## 4. Limits of this repair

1. **A deterministic test of the budget is not a proof that the budget is
   correct.** It establishes that the shipped wall-clock path fires, reports a
   stage and leaves no residue under a condition the test controls. It says
   nothing about any condition the test did not set.
2. **The substituted workload is not mathematics.** These five cases exercise
   the resource contract, not SymPy. The mathematics is covered by the other
   373 cases, which still run against the real `sympy_check.py`.
3. **The memory ceiling is still not a hard limit.** Nothing here changed
   that. RLIMIT_AS and RLIMIT_DATA remain refused on this platform, RLIMIT_CPU
   remains ineffective, and a spike that rises and falls inside one sample
   interval is still neither seen nor caught.
   *Corrected 2026-12-24: the refusal is what macOS does below about 415 GiB.
   Linux accepts and enforces both at 1 GiB, and `RLIMIT_CPU` fires on both. See
   `PCS-MVL-V2-CROSS-PLATFORM-01.md`.*
4. **`peakRssBytes` is still the sampled maximum.** The repair makes the
   distinction testable. It does not make the measurement complete.
5. **Determinism is argued, not proved.** The margins are twelvefold,
   thirtyfold and unbounded-in-the-safe-direction, and a slower machine can
   only strengthen each condition. That is a structural argument about the
   direction of the inequality, not a formal proof that no scheduler could
   defeat it.

`proofValidity = NOT_ASSESSED` · `CAP-04 = NOT_ESTABLISHED`

— Recorded 2026-12-22 (Asia/Taipei). Computed and UNVALIDATED.
