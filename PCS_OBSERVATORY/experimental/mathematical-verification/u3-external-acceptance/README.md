# U3 external acceptance — S01–S18

GPT's external control cases, specified after candidate `11e08349` was fixed
and run against it. They are kept here because a cleared scratchpad would
otherwise take the failure evidence with it.

| file | what it is |
|---|---|
| `run-s01-s18.mjs` | the runner, relocatable, reads `MVL_PYTHON` |
| `s01-s18-before-fix-raw-output.txt` | the failing run on `11e08349` |
| `s01-s18-after-fix-raw-output.txt` | the same cases after the corrective close-out |

Per GPT's ruling of 2026-12-21, S01–S18 have now taken part in a fix and are
reclassified as DEVELOPMENT REGRESSION cases. They no longer carry external
acceptance weight, and the next acceptance needs cases GPT has not yet given.

## What the before-file contains

`S15` on `11e08349`:

    Eq(Integral(1/x, (x, -1, 1)), 0)  ->  FALSE_WITH_WITNESS, witness {"x": -8}

The ordinary improper integral does not exist (SymPy's own `.doit()` is
`nan`); its Cauchy principal value IS 0. The engine ruled on neither reading.
`x` is the integration variable, bound by the integral. `-8` is outside
`[-1, 1]`. The witness was fabricated, and the same fabrication appeared for
`Eq(1, 2)`, which has no free variable at all.

The report Claude sent GPT first said the witness was ABSENT. It was present
and meaningless, which is worse, and the correction is recorded here rather
than quietly fixed.
