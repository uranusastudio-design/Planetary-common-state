# Deterministic regression test repair · evidence

Raw output for `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02.md`.

Environment for every run in `raw/`:

    base commit     a4da0be7 (see raw/base-commit.txt)
    node            v24.18.0
    python          /private/tmp/.../mvl-venv/bin/python — 3.14.7, SymPy 1.14.0, mpmath 1.3.0
    platform        Darwin 25.6.0 (arm64)
    date            2026-12-22 (Asia/Taipei)
    load average    3.1 – 3.4 throughout, recorded in mvl-regression-after.out

| file | what it is |
|---|---|
| `counterexample-search.test.mjs.before` | the file as it stood at `a4da0be7`, with both defective tests intact |
| `raw/counterexample-search.test.mjs.diff` | the repair, 142 insertions / 9 deletions |
| `raw/repaired-serial.out` | the repaired file alone, 23 / 23 |
| `raw/mvl-regression-after.out` | the full MVL suite, serial, 378 / 378 |
| `raw/mutation-round1-recheck.out` | rounds 1 and 2 re-run unchanged: 13 caught, 1 survived |
| `raw/mutation-round2-recheck.out` | 5 caught, plus the survivor re-tested as a control |
| `raw/mutation-round3.out` | this repair's six mutations, 6 / 6 caught |
| `raw/hist/*.out` | all eight historical-control families, re-run |
| `run-mutations-round3.sh` | the round-3 script, so the six mutations can be repeated |

The pre-repair failure evidence is NOT here and was not rewritten: it stays
where it was recorded, in `u5-acceptance/raw/timing-failure-lowload.out`.

Reproduce:

    cd PCS_OBSERVATORY/experimental/mathematical-verification
    export MVL_PYTHON=/path/to/mvl-venv/bin/python
    node --test --test-concurrency=1 *.test.mjs
    zsh test-repair/run-mutations-round3.sh

`--test-concurrency=1` matters. Parallel workers are the load the original
defect was sensitive to.
