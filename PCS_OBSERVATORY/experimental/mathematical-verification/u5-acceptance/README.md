# U5 acceptance evidence — raw outputs and provenance

Preserved 2026-12-22 (Asia/Taipei) on Alvin's authorization, from a session
scratchpad that had already been cleared once that day. Nothing here is
edited; `SHA256SUMS` covers every file.

## Environment

    repository   Planetary-common-state, branch feature/pcs-mvl-01
    HEAD         beee2b4c  (evidence produced at this commit)
    baseline     74cd016d  (U5 design baseline, independent worktree)
    node         v24.18.0
    python       SymPy 1.14.0, mpmath 1.3.0, Python 3.14.7
    MVL_PYTHON   a venv rebuilt after the scratchpad was cleared; the same
                 SymPy and mpmath versions as before the clear
    platform     Darwin 25.6.0 arm64

## What each file is

| file | command | run at |
|---|---|---|
| `raw/run-c01-c09.out` | `node u2-acceptance/run-c01-c09.mjs` | HEAD `beee2b4c` |
| `raw/run-s01-s18.out` | `node u3-external-acceptance/run-s01-s18.mjs` | HEAD |
| `raw/run-t01-t24.out` | `node u3-second-acceptance/run-t01-t24.mjs` | HEAD |
| `raw/run-v01-v12.out` | `node u3-final-acceptance/run-v01-v12.mjs` | HEAD |
| `raw/run-f01-f06.out` | `node u3-closure-acceptance/run-f01-f06.mjs` | HEAD |
| `raw/run-g01-g09.out` | `node u4-acceptance/run-g01-g09.mjs` | HEAD |
| `raw/run-h01-h13-after.out` | `node u4-external-acceptance/run-h01-h13-after.mjs` | HEAD |
| `raw/run-j01-j08-after.out` | `node u4-final-acceptance/run-j01-j08-after.mjs` | HEAD |
| `raw/baseline-c01-c09.out` | the same C script | baseline `74cd016d` |
| `raw/baseline-g01-g09.out` | the same G script | baseline `74cd016d` |
| `raw/timing-failure-lowload.out` | `node --test counterexample-search.test.mjs` | HEAD, load average 4.52 |
| `probe-reachability.mjs` | the 348-input probe of §B | HEAD |

Every run used `MVL_PYTHON=<venv>/bin/python`.

## The one thing to read first

    c2bb144264f3cb341f490620dc263af9ca62a158c51f05fcdf64ec3a3c4270b7  baseline-g01-g09.out
    c2bb144264f3cb341f490620dc263af9ca62a158c51f05fcdf64ec3a3c4270b7  run-g01-g09.out

The same hash. G01-G12 at the U5 design baseline and at HEAD are
**byte-identical**, which settles the attribution question for that round
without reading a diff at all.

## What is NOT here

No historical failure evidence was copied, moved or overwritten. The stored
outputs of every earlier round stay where they were written, in
`u2-acceptance/`, `u3-*/` and `u4-*/`. This directory holds only the
2026-12-22 re-runs and the two baseline runs made to attribute their
differences.
