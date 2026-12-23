# PCS-MVL-V2 — U4 formal acceptance and freeze

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

> **Amended 2026-12-23.** `verification-report.mjs` was reopened on Alvin's
> authorization for CROSS-01 and CROSS-02: the report believed a binding, and
> evidence, written by its caller. See `PCS-MVL-V2-CROSS-REVIEW-01.md`. Refrozen the
> same day on his 「重新凍結」. The record below is kept as written.

Authorized by Alvin on 2026-12-22 (Asia/Taipei), on GPT's final technical
ruling of the same date. This document is the acceptance record. It does not
change implementation or test contracts.

## Status

    U1  IMPLEMENTATION_FROZEN
    U2  IMPLEMENTATION_FROZEN
    U3  IMPLEMENTATION_FROZEN
    U4  IMPLEMENTATION_FROZEN
    U4 ACCEPTANCE = ACCEPTED_WITH_DECLARED_LIMITATIONS
    U5            = NOT_STARTED
    CAP-04        = NOT_ESTABLISHED

Frozen implementation baseline: **`2d9e81d5`**, on `feature/pcs-mvl-01`.
Not pushed. Not deployed. This identifies an accepted development baseline;
it does not attest to a deployed version, and the values the modules compute
are UNVALIDATED.

GPT's ruling records that it did not independently execute `2d9e81d5` or read
the source. What it accepted is this record of what was run here.

## The commit chain, kept whole

| commit | what it is |
|---|---|
| `47471533` | U3 implementation baseline |
| `c46a6468` | U3 freeze evidence |
| `d1b4f0f0` | U4 inventory |
| `afe65f14` | U4 initial candidate (phase 1) |
| `9ae12806` | H-series failure evidence, 8/13, kept before the fix |
| `f97ea762` | U4 corrected candidate |
| `3e901112` | J-series failure evidence, 5/8, kept before the fix |
| `2d9e81d5` | U4 final implementation baseline |

No candidate was rewritten and no failing run was overwritten. The before-fix
raw outputs sit beside their fixes in `u4-external-acceptance/` and
`u4-final-acceptance/`.

## What U4 established

The evidence chain from a paper to a sentence about that paper, each link
recomputed at the gate rather than trusted from the caller:

    source           content, version, SHA-256, licence
    extraction       bound to source id + version + hash, with a locator
    transcription    original and machine representations, each hashed
    semantics        domain, assumptions, free and bound variables,
                     parameters, quantifiers AND THEIR ORDER, scope,
                     boundary and initial conditions, applicability limits
    review evidence  reviewer, method, structured scope, bound to BOTH
                     content hashes and the semantics snapshot
    execution        the actual expression, domain and assumptions handed to
                     the engine, the engine's identity, its raw result
    attribution      recomputed from all of the above, with a publication
                     whitelist over what may be written out

Three decisions carry the weight.

**Bytes, not meaning.** `HASH_RULE` hashes the exact UTF-8 bytes with no
normalisation, because any normalisation able to equate two spellings of a
formula is a judgement about mathematical meaning, and PCS has no engine that
can make one. Two spellings of the same formula are treated as different
transcriptions. This under-claims; it never over-claims.

**Array order is kept.** `SEMANTIC_SNAPSHOT_RULE` sorts object keys for a
stable hash but preserves array order, because quantifier order is
mathematical content. Sorting it would make "for all x there exists y" and
"there exists y for all x" hash alike, which is the error the binding exists
to prevent.

**The report derives its own status.** `reportStatusFor` maps the engine's raw
status to the report vocabulary, and `prepareItems` refuses a caller-supplied
status that disagrees with the derived one. `FALSE_WITH_WITNESS` becomes
`CONFIRMED_COUNTEREXAMPLE` only when the existing evidence gate certifies the
witness; otherwise it is a candidate. A caller may not name the mathematical
verdict.

## The seven contract defects, closed

| id | what it was | found by |
|---|---|---|
| D-U4-01 | eligibility forged by a caller-supplied verdict | H01-H13 |
| D-U4-02 | source hash recorded and never checked against content | H01-H13 |
| D-U4-03 | extraction not bound to source version | H01-H13 |
| D-U4-04 | review evidence not bound to the transcribed text | H01-H13 |
| D-U4-05 | partial review scope read as whole-statement review | H01-H13 |
| D-U4-06 | another formula's result attributed to the paper | J01-J08 |
| D-U4-07 | semantics replaced under a matching transcription | J01-J08 |

J02 is the one worth remembering. The engine answered
`TRUE_ON_STATED_DOMAIN` over the integers and `FALSE_WITH_WITNESS` with
x = 1/2 over the reals. **Both answers were correct.** U4 attributed the
integer-domain result to a claim whose reviewed domain was the reals. The
mathematics was never wrong; the evidence attribution was.

## Regression at the frozen baseline

    MVL                   329 / 329
    geometric-evolution   139 / 139
    PCS-GEF                19 /  19
    engineering total     487 / 487, zero failures

    4D layered viewer      45 /  45, billed separately, as ruled, so that
                                     the historical regression count is not
                                     silently changed

External and development control cases:

    U1-U3 historical      69 / 69    C, S, T, V, F — all five outputs
                                     byte-identical to their baselines,
                                     timings aside
    U4 G01-G12            12 / 12    u4-acceptance/
    U4 H01-H13            13 / 13    u4-external-acceptance/
    U4 J01-J08             8 /  8    u4-final-acceptance/
    U4 cumulative         33 / 33

These are three different kinds of number and are not interchangeable:
development regression, external acceptance, and post-fix re-verification.
A test count is not a capability proof. Across the U3 and U4 rounds, external
control cases found fifteen defects that the suites did not — every one of
them in code whose tests were green at the time, and seven of those in a
module written to be a gate.

## Two errors of mine, recorded

**A gate that became a wall.** I first counted the VERIFICATION layer whenever
a transcription was present, so a paper that had simply not been computed yet
read as one computed wrongly. J03's own baseline went to HOLD. The layer is
now counted only when an execution is offered, and the requirement falls on
`attributeResult` and `buildReport`, where results actually appear.

**A warning that ate the other warning.** The unbound-result sentence
replaced the incomplete-contract sentence, so a report with both problems
reported one. Caught by a test pinning the old wording. Both are now
concatenated.

Two fixtures were corrected rather than the gates: G01 paired an extraction
about zeros with a transcription about `x**2 >= x`, which is D-U4-03 itself,
and G01 and H12 both lacked the semantics binding once it existed. Each
correction is dated in place. No frozen-feature test was removed or weakened.

A surviving mutation is also recorded: removing the gate's `reviewCoverage`
and `reviewIsBoundToContent` checks left 20 pass / 0 fail, because the
record-level downgrade masked them. Two tests were added that build
transcription objects by hand, bypassing `transcriptionRecord`; the same
mutation then produced 2 failures.

## Declared limitations

These are the reason the acceptance reads ACCEPTED_WITH_DECLARED_LIMITATIONS
and not ACCEPTED.

1. **A matching hash is byte equality, not mathematical correctness.** Nothing
   here establishes that a recorded domain, assumption or quantifier order is
   the right one.
2. **Human review is not independent confirmation by PCS.**
   `pcsIndependentlyConfirmed` is `false` in every record, and the report
   names what PCS did not do.
3. **A structured semantic record is not semantic understanding.** The marks
   are read as given. No aspect is derived from another and no sentence is
   parsed.
4. **Automatic quantifier and scope analysis is not built.**
5. **General LaTeX semantic equivalence is not built.** A mis-transcribed
   formula is checked faithfully as the wrong claim.
6. **PDF mathematical extraction remains HOLD.**
7. **FORMAL_PROOF is unavailable.** Lean and Mathlib are not installed; their
   installation needs its own authorization.
8. **`wasExecutedHere` is an in-process identity check.** These are ordinary
   JavaScript objects. The check does not survive serialisation, and
   serialisation must never be allowed to restore in-process execution trust.
9. **There is no cryptographic execution attestation and no security
   sandbox.** The whitelist governs what PCS writes out; it cannot govern a
   program that reads this repository's files itself.
10. **The load correlation is measured, not controlled.** Four MVL tests took
    26-35 s and failed at machine load 10-20 with parallel files each spawning
    python, and passed 38/38 when their three files ran alone; earlier, three
    V cases returned `BUDGET_EXHAUSTED` at load 80 and answered in 0.7-1.4 s
    at load 6.86. The association is recorded. Other performance factors have
    NOT been ruled out and no per-resource measurement was taken. This is not
    a controlled experiment and must not be written as one.
11. **Full verification of a paper's proof is not established.** `CAP-04` is
    `NOT_ESTABLISHED`. Nothing here verifies a Millennium Prize claim or any
    proof of comparable depth, and no result in this module should be cited as
    doing so.

The honest summary of the residual risk: a reviewer who signs a review they
did not perform punches through the whole chain, and no code in this process
can detect it.

## Scope of this freeze

Frozen: the U4 implementation at `2d9e81d5` and its test contracts. Do not
remove or weaken a test in this directory to make a later change pass.

Not frozen: U5 through U10, none of which is started. U5 is where multi-step
proofs, inference dependency, illegal transformations, and the leap from
finitely many cases to an infinite claim are first addressed.

A future change to the frozen implementation needs an explicit user
instruction targeting U4.

Recorded 2026-12-22 (Asia/Taipei). Values computed and UNVALIDATED.

## Controlled reopen, 2026-12-23 (G-REL-01)

`source-contract.mjs` and `execution-record.mjs` were reopened on Alvin's
instruction, because their `node:crypto` import stopped the public page from
running in any browser. Only the source of the SHA-256 changed. The reopened
modules answer every scenario byte for byte as `2d9e81d5` does. See
`PCS-MVL-V2-G-REL-01-CLOSURE-01.md`. U4 is `REFROZEN_AFTER_CONTROLLED_REOPEN`.
