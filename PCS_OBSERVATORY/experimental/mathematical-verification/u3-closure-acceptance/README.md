# U3 closure acceptance — F01–F06

GPT's fourth and final external set, specified after candidate `47471533` and
run against it read-only. The candidate was not modified.

| file | what it is |
|---|---|
| `run-f01-f06.mjs` | the runner, relocatable, reads `MVL_PYTHON` |
| `f01-f06-raw-output.txt` | the run on `47471533`: 6 of 6 |

## Result

    F01  Eq((x**2-4)/(x-2), x+2)  at x = 2  ->  UNDEFINED_IN_STATED_DOMAIN
    F02  Eq((x**2-4)/(x-2), x+2)  at x = 3  ->  HOLDS_AT_WITNESS
    F03  Ne(0/(x-3), 1)           at x = 3  ->  UNDEFINED_IN_STATED_DOMAIN
    F04  Eq(x+2, 4)               at y = 2  ->  UNDECIDED, witness refused
    F05  Eq(x+y, 3)               at x = 1  ->  UNDECIDED, partial assignment
    F06  Eq((x-100003)**2, 0)     REAL      ->  FALSE_WITH_WITNESS at x = -8

## Why F01 and F03 are the pair that matters

They establish the undefined point from OPPOSITE representations, and neither
representation alone answers both:

    F01  (x**2-4)/(x-2)   evaluated keeps the quotient  | raw tree unreadable
    F03  0/(x-3)          evaluated collapses to 0      | raw keeps the quotient

`establishedOn` in the evidence names which one answered: `EVALUATED_STRUCTURE`
for F01, `UNSIMPLIFIED_STRUCTURE` for F03. This is the direct evidence for
P0-A of the close-out - that the two structures are kept because the
correspondence between them is the contract, not because either is preferred.

## F06 and the sampling prohibition

x = -8 gives (-100011)**2, which is not 0, so the universal claim is refuted
with a legitimate verified point. `scope` is absent and no universal failure
is asserted: the claim is TRUE at x = 100003, and nothing here says otherwise.
The candidate list does not contain 100003 and was never consulted for a
global verdict.

## On what the engine does NOT sample

Checked in both directions for this acceptance:

  * global FAILURE - `_fails_everywhere` is called by no status path; its
    definition is its only mention in the file, asserted by a test.
  * global TRUTH - reached only by `simplify` returning True with U1's domain
    ESTABLISHED, or by `EMPTY_NEGATION_SOLUTION_SET`, which additionally
    requires the solution set to be complete (a ConditionSet restates the
    question and does not qualify). Neither samples.

The candidate points are used for two things only: proposing a witness, and
recovering or verifying one. Both are existential claims checked at a point.
