# U4 final external acceptance — J01–J08

GPT's eight limited controls, run read-only against candidate `f97ea762`.
Nothing in this round modified the candidate.

**Result: 5 of 8. HOLD.** J01, J02 and J03 fail, on two defects that are the
fifth layer GPT asked about in section 2 — and it is not implemented.

| file | what it is |
|---|---|
| `run-j01-j08.mjs` | the runner; relocatable, reads `MVL_PYTHON` |
| `j01-j08-raw-output.txt` | the full run |

Self-authored test strings only. The canary `PCS-RESTRICTED-CANARY-7f3a21`
was invented here; no text from any paper whose redistribution is
unestablished appears in this directory.

| id | verdict |
|---|---|
| J01 replace the executed formula | **FAIL** — D-U4-06 |
| J02 same formula, different domain | **FAIL** — D-U4-06 |
| J03 semantics changed after the review | **FAIL** — D-U4-07 |
| J04 content missing, only the hash | PASS |
| J05 forged eligibility and capability | PASS |
| J06 incomplete structured scope | PASS |
| J07 unauthorised text through the export path | PASS |
| J08 complete contract, engine actually run | PASS |

## D-U4-06 · a result is not bound to the proposition it is reported under

This is the layer section 2 named, and it is absent rather than weak.

    reviewed proposition : x**2 >= x
    actually executed    : y**3 >= 7*y     witness y = -8
    report               : WITHIN_EVIDENCE_SCOPE, aboutTheOriginalClaim: true

Three facts, each checked against the artefacts and not inferred:

1. `items` are caller-supplied `{ check, status }` pairs. Nothing connects an
   item to `transcription.machineReadableRepresentation`, and neither
   `buildReport` nor `attributeResult` reads that field at all.
2. The engine result does not carry the expression it ran on. It has
   `domainUsed` and `assumptionsUsed`, faithfully; it has no `sympy`, `latex`,
   `input`, `expression` or `proposition` field. So the binding cannot even be
   reconstructed after the fact from a result in hand.
3. The engine status is translated into the report vocabulary
   (`FALSE_WITH_WITNESS` → `CONFIRMED_COUNTEREXAMPLE`) **by the caller**, and
   nothing checks the translation either.

J02 is the sharper half, because it is a wrong answer rather than a missing
field:

    reviewed domain : REAL        -> x**2 >= x is FALSE, witness x = 1/2
    executed domain : INTEGER     -> x**2 >= x is TRUE

The semantic record says REAL. The computation ran over the integers. The
report carries `ANALYTICAL_PASS` attributed to the author's claim, and no code
compares `semantics.domain` with `result.domainUsed`. The engine recorded the
domain it used correctly; the report never looks.

## D-U4-07 · the review is bound to the text, not to the semantics

    same source, same extraction, same transcription, same signed review
    only semantics.domain swapped: REAL -> COMPLEX
    attribution: WITHIN_EVIDENCE_SCOPE -> WITHIN_EVIDENCE_SCOPE

`transcriptionRecord` hashes `originalRepresentation` and
`machineReadableRepresentation`, which closed D-U4-04. It does not hash the
semantic record the reviewer was looking at, and the SEMANTICS layer checks
only that each field is RECORDED, never which value was recorded. So domain,
assumptions and quantifiers can be replaced wholesale after a review and the
establishment carries over.

This is the same mistake as D-U4-04, one field short of where it was fixed.

## What the four passing cases do and do not show

J04–J07 confirm the previous round's fixes hold: a hash with no content is
`NOT_PERFORMED`, a forged verdict is refused at all three entry points, a
partial review holds the statement, and the canary reaches no export surface.
J08 is the positive control and it genuinely runs the engine — `x**2 >= x`
over the reals, `FALSE_WITH_WITNESS` at x = 1/2, certified, no score, evidence
named as `HUMAN_REVIEW` by `A. Reviewer`, capability still NOT_ESTABLISHED.
The gate is not passing by refusing everything.

None of this is mathematical capability. CAP-04 remains NOT_ESTABLISHED.

## Mutation evidence, from the fix round

Recorded when the fix was written, not re-run here (this round modifies no
code). Two mutations were introduced into `source-contract.mjs` and the suite
re-run:

    mutation 1: hashVerification forced to 'MATCHES'
      -> contract-integrity.test.mjs  19 pass / 1 fail
         ✖ D-U4-02: a recorded hash that does not match the content fails the source layer

    mutation 2: the gate's reviewCoverage and reviewIsBoundToContent checks removed
      -> first attempt: 20 pass / 0 fail   (SURVIVED — the gate-level checks
         were untested; the record-level downgrade masked them)
      -> after two tests were added: 20 pass / 2 fail
         ✖ D-U4-05: the gate re-reads coverage, so a hand-made record cannot
           smuggle a partial review past it
         ✖ D-U4-05: the gate also re-reads the content binding

Both were restored from a copy taken before the mutation, and the suite
returned to green. The first surviving mutation is kept on the record because
it is the reason two of the tests exist.

## Trust boundary, restated

- A matching hash is not mathematical correctness. It says two byte strings
  are the same string.
- A human review record is not PCS independent confirmation, and reports now
  say so in words.
- A complete structured scope is not a correct review. It says which aspects
  someone claims to have looked at.
- The `WeakSet` identity check is neither a sandbox nor a credential. It does
  not survive serialisation.
- The publication whitelist governs what PCS writes out. It cannot govern a
  program that reads the repository's files itself.

Quantifier analysis, scope analysis and general LaTeX semantic equivalence:
NOT_ESTABLISHED.

---

## After the fix: 8 of 8

`run-j01-j08-after.mjs`, output in `j01-j08-after-fix-raw-output.txt`. Every
computation now goes through `execute()`, which records what it handed the
frozen engine; the engine itself is untouched.

| id | before | after |
|---|---|---|
| J01 | FAIL | PASS — the report names `y**3 >= 7*y` and refuses to attribute it |
| J02 | FAIL | PASS — INTEGER unbound, REAL bound, both from the same contract |
| J03 | FAIL | PASS — domain swap AND quantifier reorder both lose the review |
| J04–J08 | PASS | PASS |

J03 is checked twice on purpose: a domain swap and a **quantifier reorder**.
The reorder is the one a sorted serialisation would have missed, and it is why
array order is preserved in the snapshot rule.

### One correction found on the way

The first re-run had J03's own baseline reading HOLD. The cause was mine: I
had counted the execution layer whenever a transcription was present, which
reads "this claim has not been computed yet" as "this claim was computed
wrongly". A contract without a computation is not a failed contract. The layer
is now counted only when an execution is offered, and the requirement to have
one falls where results actually appear — `attributeResult` and `buildReport`.
A gate that refuses a paper for not having been checked yet has become a wall.

### A regression in the explanation, also found and fixed

The unbound-result warning initially REPLACED the incomplete-contract warning,
so a report with both problems reported one. Both are now said. A test pinned
the old sentence and caught it.

## Remaining limitations

- A matching hash is byte equality, not mathematical correctness.
- The execution record shows what was handed to the engine. It does not show
  that the engine is right.
- `wasExecutedHere` is a WeakSet identity check. It does not survive JSON and
  is not a cryptographic attestation or a sandbox.
- A person who signs a review they did not perform still defeats the whole
  chain, and no code in this process can detect it.
- Quantifier analysis, scope analysis, general LaTeX semantic equivalence:
  NOT_ESTABLISHED.
