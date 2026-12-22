# U3 controlled reopen · G-U5-08 · evidence

Raw output for `PCS-MVL-V2-U3-REOPEN-G-U5-08-01.md`.

    engine before      git archive HEAD, extracted to a separate directory
    python             mvl-venv/bin/python — 3.14.7, SymPy 1.14.0, mpmath 1.3.0
    node               v24.18.0
    platform           Darwin 25.6.0 (arm64)
    date               2026-12-22 (Asia/Taipei)

| file | what it is |
|---|---|
| `probe-g-u5-08.mjs` | the probe: six connective forms, seven positive controls |
| `raw/g-u5-08-before-fix.out` | run against the pristine committed engine |
| `raw/g-u5-08-outermost-only.out` | the intermediate state, outermost form fixed, nested still wrong |
| `raw/g-u5-08-after-fix.out` | both forms refused, controls unchanged |
| `raw/u3-root-fix.diff` | the fix: 153 insertions, 0 deletions |
| `raw/mvl-regression-after-u3-fix.out` | 381 / 381 |
| `raw/hist/*.out` | the 102 controls, all eight families |
| `raw/mutation-r1.out`, `-r2`, `-r3` | the earlier rounds, re-run unchanged |
| `raw/mutation-round4.out` | this fix's four mutations, 4 / 4 caught |
| `run-mutations-round4.sh` | the round-4 script |

The intermediate file is kept on purpose. It is the evidence that the first
fix was incomplete, and that the nested form was found by testing rather than
by assertion.

Reproduce:

    export MVL_PYTHON=/path/to/mvl-venv/bin/python
    node --test --test-concurrency=1 *.test.mjs
    zsh u3-reopen/run-mutations-round4.sh
