# U3 second external acceptance — T01–T24

GPT's second set of external control cases, specified after candidate
`bf3aa1a3` was fixed, and run against it.

| file | what it is |
|---|---|
| `run-t01-t24.mjs` | the runner, relocatable, reads `MVL_PYTHON` |
| `t01-t24-before-fix-raw-output.txt` | the run on `bf3aa1a3`: 22 of 24 |
| `t01-t24-after-fix-raw-output.txt` | the same cases on the shared contract |

Per GPT's ruling of 2026-12-21 these are now DEVELOPMENT REGRESSION cases and
no longer carry external acceptance weight.

## What the before-file contains

    T22  Ne(1/x, 0)  at x = 0   ->  HOLDS_AT_WITNESS
    T23  Eq(2, 3)    at x = 7   ->  FALSE_AT_WITNESS, witness {"x": "7"}

T22 called an undefined point a satisfied one: SymPy returns BooleanTrue for
`Ne(1/x, 0)`, so the parsed expression had no `.lhs` for the undefined check
to look at, and substituting into True gave True. The main path answered
UNDEFINED_IN_STATED_DOMAIN on the same claim - one engine, two paths, two
contradictory answers.

T23 reported a refutation at a point that does not occur in the claim, with
`witnessLegitimacy.legitimate` sitting at false in the same result and an
`establishes` line saying the claim failed there.

Both came from the same place: each decision path re-derived the statement
from `expr.lhs` / `expr.rhs`, which a collapsed relation does not have.
