# U4 phase 1 acceptance — G01–G12

GPT's approved matrix, extended with three compatibility rows the ruling
required (G10–G12).

| file | what it is |
|---|---|
| `run-g01-g09.mjs` | the runner; relocatable, reads `MVL_PYTHON` |
| `g01-g12-raw-output.txt` | the run against the phase-1 candidate |

## The rows

| id | control | checks |
|---|---|---|
| G01 | full contract, correct transcription | attribution `WITHIN_EVIDENCE_SCOPE` |
| G02 | `x != 1` dropped in transcription | attribution `FORBIDDEN` |
| G03 | CAP-01 control B, primitivity removed | `HOLD`, semantics layer unmet |
| G04 | CAP-01 control C, quantifier weakened | `HOLD`, capability still NOT_ESTABLISHED |
| G05 | nested quantifier order swapped | scope analysis still NOT_ESTABLISHED |
| G06 | v1 and v2 of the same paper | different hashes, versions kept apart |
| G07 | a DOI that resolves to nothing | `IDENTIFIER_ONLY`, `resolved: false` |
| G08 | arXiv non-exclusive licence | redistribute `NOT_ESTABLISHED`, text unpublishable |
| G09 | equivalence declared with no evidence | downgraded, reason recorded |
| G10 | exploratory computation | still refutes `x**2 >= x` at x = 1/2 |
| G11 | four legitimate single formulas | still classify as FORMULA |
| G12 | source text in a published artefact | no original text in `source` or `eligibility` |

## What G04 and G05 do NOT establish

Both pass, and neither means PCS detected anything about a quantifier.

G04's control has its quantifier weakened from "every non-trivial zero" to
"there exists a non-trivial zero". PCS did not notice. What it noticed is that
NOBODY RECORDED a quantifier, and it held the attribution for that reason. If
a person had recorded the weakened quantifier faithfully, the contract would
have been complete and the gate would have passed it.

G05 is the honest one. The contract is complete — a reviewer recorded the two
quantifiers, with a scope, with evidence — and the recorded ORDER is swapped
from the original. The gate passes it, because the gate reads the record and
the record is internally consistent. PCS did not find the swap and cannot.

    quantifier / scope / LaTeX semantic equivalence ANALYSIS = NOT_ESTABLISHED
    correctly HOLDING a claim whose semantics are unrecorded = accepted

These are two verdicts and they stay two. A gate that refuses well is not an
engine that reads well, and no passing row above may be written up as PCS
having gained quantifier analysis.

## What the baseline was

The audit of 2026-12-18 ran CAP-01's three controls — complete, false,
trivial — through the import and extraction path and got IDENTICAL output for
all three. That measurement stands. G03 and G04 do not overturn it; they add a
gate that stops the identical output from being ATTRIBUTED to the author's
claim. The reading problem is untouched and is still the reason CAP-04 is
NOT_ESTABLISHED.

A caution carried forward from the audit, because it is the easiest thing in
that evidence to misread: `detectedPrimitivity` and `detectedQuantifier` in
the CAP-01 raw run are regexes in the audit harness, not PCS capability.
