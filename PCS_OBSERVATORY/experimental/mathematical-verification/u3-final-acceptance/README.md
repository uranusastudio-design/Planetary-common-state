# U3 final bounded external acceptance — V01–V12

GPT's third and last external set, specified after candidate `751a1da9` and
run against it read-only.

| file | what it is |
|---|---|
| `run-v01-v12.mjs` | the runner, relocatable, reads `MVL_PYTHON` |
| `v01-v12-before-fix-raw-output.txt` | the run on `751a1da9`: V01-V06 and V10 as expected, three defects |
| `v01-v12-after-fix-raw-output.txt` | the same cases after the contract closure |

Per GPT's ruling of 2026-12-21 these are now DEVELOPMENT REGRESSION cases and
no longer carry external acceptance weight.

## What the before-file contains

    V07  Eq(x/x, 1)      at x = 0  ->  UNDECIDED / CLAIM_HAS_NO_FREE_VARIABLE
    V08  Ne(x/x, 2)      at x = 0  ->  UNDECIDED / CLAIM_HAS_NO_FREE_VARIABLE
    V09  Ge(0*(1/x), 0)  at x = 0  ->  UNDECIDED / CLAIM_HAS_NO_FREE_VARIABLE
    V11  Eq(x+1, 2)      at y = 1  ->  NOT_PARSED, "KeyError: 'y'"
    V12  Eq(x+y, 2)      at x = 1  ->  UNDECIDED, legitimate: true

D-U3-06. `x/x` parses to the constant 1 and `0*(1/x)` to 0, so the shared
statement's sides held no free symbol and no point could bear on the claim.
The condition x != 0 was gone before anything could ask about it. The main
path answered UNDEFINED_IN_STATED_DOMAIN on the same claims, because the
domain analysis has parsed structurally since U1 - the two paths disagreed
again, this time from auto-simplification inside a side rather than from the
relation head.

D-U3-07. The irrelevant witness was correctly refused, but by an uncaught
dictionary lookup, and NOT_PARSED blames the author's formula for a defect in
the offer. The formula reads fine.

L-6. The partial assignment did not invent y and did not claim a numerical
witness, but `legitimate: true` reads as "this is a witness" to anyone who
does not also read `status`.

## The one thing the before-file does NOT contain

Three cases first returned BUDGET_EXHAUSTED at the 25 s hard deadline under a
machine load of 80. Re-run at load 6.86 they took 0.7-1.4 s. That was
contention, not logic, and the file here is the quiet-machine run.

## On `_fails_everywhere`

Instrumented over eight claims including V01-V04, the sampling branch was
never reached: a legitimate verified witness is accepted first, and an
undefined candidate is skipped by both the recovery and the sample. That is
eight probes and a structural argument, NOT a proof of unreachability - which
is why GPT's ruling forbids the promotion outright instead of asking for one.
