# U6 · evidence

Raw output for `PCS-MVL-V2-U6-ACCEPTANCE-01.md`.

    node               v24.18.0
    python             mvl-venv/bin/python — 3.14.7, SymPy 1.14.0, mpmath 1.3.0
    platform           Darwin 25.6.0 (arm64)
    date               2026-12-22 (Asia/Taipei)
    load average       3.71 at the regression run

| file | what it is |
|---|---|
| `raw/u6-acceptance.out` | the 16 U6 cases, 16 / 16 |
| `raw/mvl-regression.out` | the full MVL suite, 397 / 397 |
| `raw/mutation-u6.out` | 12 mutations, 12 caught |
| `raw/hist/*.out` | the 102 historical controls, 0 differing lines |
| `run-mutations-u6.sh` | the mutation script |

U6-01 through U6-15 need no Python; the acceptance case is exact integer
arithmetic. Only U6-16, the integration case, reaches the backend.

Reproduce:

    node --test --test-concurrency=1 search-index-set.test.mjs
    zsh u6-acceptance/run-mutations-u6.sh
