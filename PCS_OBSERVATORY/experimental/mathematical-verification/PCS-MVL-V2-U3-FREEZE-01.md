# PCS-MVL-V2 — U3 formal acceptance and freeze

> **Record of 2026-12-21.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Authorized by Alvin on 2026-12-21 (Asia/Taipei). This document is the
acceptance record. It does not change implementation or test contracts.

## Status

    U1  IMPLEMENTATION_FROZEN
    U2  IMPLEMENTATION_FROZEN
    U3  IMPLEMENTATION_FROZEN
    U3 ACCEPTANCE = ACCEPTED_WITH_DECLARED_LIMITATIONS
    CAP-04        = NOT_ESTABLISHED

Frozen implementation baseline: **`47471533`**, on `feature/pcs-mvl-01`.
Not pushed. Not deployed. This identifies an accepted development baseline;
it does not attest to a deployed version, and the values the modules compute
are UNVALIDATED.

## What U3 established

One `Statement`, built from the source text, used by both decision paths and
nothing else about the claim:

    source text            fidelity to what the author wrote
    unsimplified structure the conditions the claim was stated under
    evaluated structure    the object SymPy computes with

Both structures are consulted, because neither alone is sufficient:
`x/x` keeps `x != 0` only in the unsimplified one, and `(x**2-1)/(x-1)`
keeps it only in the evaluated one. `evaluate=False` is a tool and not a
proof of fidelity - `Eq` still collapses `sqrt(x)*sqrt(x) = x` with the flag
set - so the correspondence between the three is the contract, not any single
parse flag.

Six relation heads are compared by their own semantics, asked of
`(lhs - rhs)`'s assumptions rather than by constructing a relation object,
which is how a constructor gets its chance to collapse the question.

One evidence gate, shared: legal assignment, completeness, the original
operation being defined at the point, and an exact decision are four separate
questions with four separate answers.

## The five acceptance criteria

| criterion | result |
|---|---|
| the original claim is not silently rewritten | met |
| the two decision paths share one semantic contract | met |
| six relation operations correctly distinguished | met |
| an illegitimate witness or undefined operation yields no false verdict | met |
| every verdict has consistent and traceable evidence | met |

## Regression at the frozen baseline

    MVL                   266 / 266
    geometric-evolution   139 / 139
    PCS-GEF                19 /  19
    total                 424 / 424, zero failures

External control cases, 69 in all, every raw output stored in this directory:

    C01-C09   u2-acceptance/, u3-acceptance/           9 / 9
    S01-S18   u3-external-acceptance/                 18 / 18
    T01-T24   u3-second-acceptance/                   24 / 24
    V01-V12   u3-final-acceptance/                    12 / 12
    F01-F06   u3-closure-acceptance/                   6 /  6

Per GPT's rulings, S, T and V are reclassified as development regression
cases after taking part in a fix; they no longer carry external acceptance
weight.

## Defects found and corrected, with their evidence kept

| id | what it was | found by |
|---|---|---|
| D-U3-01 | a divergent integral refuted by a fabricated point | S01-S18 |
| D-U3-02 | a witness run passing the gate with no record at all | S01-S18 |
| D-U3-03 | `Ne(1/x, 0)` at x = 0 reported as holding | T01-T24 |
| D-U3-04 | witness legitimacy computed, recorded, not enforced | T01-T24 |
| D-U3-05 | my causal account of S15, wrong twice | my own trace |
| D-U3-06 | the original structure lost to algebraic cancellation | V01-V12 |
| D-U3-07 | an irrelevant witness refused by a bare `KeyError` | V01-V12 |
| L-6 | a partial assignment described as a legitimate witness | V01-V12 |

Each failing run is stored beside its fix. No candidate was rewritten; the
chain from `4122d921` to `47471533` is twelve commits, all retained.

D-U3-05 is a correction to MY OWN reporting, not to the engine. I twice gave
GPT a mechanism for S15 that the evidence did not support - first object
identity, then `is_eq` swallowing a numerical exception. Traced with `_n2`
instrumented, `_n2` is never called and nothing is raised or swallowed:
`Integral(1/x, (x, -1, 1)).is_zero` returns `False`, SymPy's assumption
system asserting that an unevaluated divergent integral is not zero, and
`is_eq` returns at its first branch. Across its neighbours it is the only one
that answers at all. The retraction sits above the old account in
`semantic_fidelity.py` rather than in place of it.

## Declared limitations

These are the reason the acceptance reads ACCEPTED_WITH_DECLARED_LIMITATIONS
and not ACCEPTED.

1. Convergence, integral existence, differentiability and bound-variable
   semantics are REFUSED, not established. A claim resting on one of them
   returns `SEMANTICS_NOT_ESTABLISHED`, which says nothing about whether it
   holds.
2. A declared function carries an arity and no domain.
3. Quantifier scope is U4's work and is not begun.
4. The semantic scan reads the SymPy text. LaTeX-to-SymPy fidelity is outside
   U3 entirely, so a mis-transcribed formula is checked faithfully as the
   wrong claim.
5. Universal failure is established only by the existing domain-analysis and
   negation-solution-set routes. A claim that is false at every point but not
   reducible by them stays `UNDECIDED`. Finite sampling may not promote
   itself, by contract, whether or not that branch is reachable.
6. Three V cases returned `BUDGET_EXHAUSTED` at the 25 s deadline under a
   machine load of 80 and 0.7-1.4 s at load 6.86. The association with load
   is measured; other performance factors have NOT been ruled out, and no
   per-resource measurement was taken.
7. `CAP-04` is `NOT_ESTABLISHED`. Nothing here verifies a Millennium Prize
   claim or any proof of comparable depth, and no result in this module
   should be cited as doing so.

## Scope of this freeze

Frozen: the U3 implementation at `47471533` and its test contracts. Do not
remove or weaken a test in this directory to make a later change pass.

Not frozen: U4 through U10, none of which is started. Lean and Mathlib are
not installed and their installation needs its own authorization.

A future change to the frozen implementation needs an explicit user
instruction targeting U3.

Recorded 2026-12-21 (Asia/Taipei). Values computed and UNVALIDATED.
