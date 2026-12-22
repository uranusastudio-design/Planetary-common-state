# U5 inventory probe — K01 to K07

Read-only survey run on 2026-12-22 (Asia/Taipei) at baseline `bf581234`, over
the frozen U1-U4 implementation `2d9e81d5`. Authorized by Alvin as the
inventory step; U5 implementation is NOT authorized and none was written.

`probe-u5.mjs` imports `dependency-graph.mjs`, `dependency-layers.mjs` and
`verification-status.mjs` and calls them. It writes no file and modifies no
module. `u5-probe-raw-output.txt` is its unedited output.

Test strings are PCS's own — `PCS-TEST-BODY-ALPHA` through `ZETA`. No
third-party paper text appears in this directory.

## What each case asked, and what it found

| case | question | finding |
|---|---|---|
| K01 | does a theorem resting on `NUMERICAL_PASS` report a derivation break? | no — `derivationBreaks: []` · G-U5-01 |
| K02 | can a caller declare `ANALYTICAL_PASS` with no evidence? | yes, with `evidence: []` · G-U5-02 |
| K03 | is a cited theorem checked against its own hypotheses? | no — `EXTERNAL_REFERENCE` is self-standing · G-U5-03 |
| K04 | can an unrecorded hidden assumption be detected? | no, by construction · G-U5-04 |
| K05 | may a tool write a logical dependency? | `dependency-graph` yes, `dependency-layers` `NOT_A_READER` · G-U5-05 |
| K06 | does having premises of its own excuse an unverified premise? | yes for `derivationBreaks`; `unverifiedLemmas` still catches it · G-U5-06 |
| K07 | is a proof step representable anywhere? | no — the smallest unit is a statement · G-U5-07 |

## The finding behind the findings

K01 is the one to read first. `NUMERICAL_PASS` carries its own sentence —
*"That the claim holds at unsampled points, or anywhere at all as a theorem"* —
and the function that consumes it counts it as a discharged premise anyway.
The vocabulary is right and the wiring contradicts it.

K02 is D-U4-01 and D-U4-06 surviving in a module the U4 fix never reached,
because nothing in the U4 chain imports `dependency-graph.mjs`.

K05 is why §5.0 of the inventory exists: `dependency-layers.mjs` forbids a
tool from writing a confirmed dependency, `dependency-graph.mjs` accepts one
from anyone, and `derivationBreaks` then reasons over those edges. U5 must not
be built over two contradictory graphs.

K07 is structural and everything else is downstream of it. There is no object
for one inference step, so there is nowhere to record what justifies it.

## What this probe does NOT establish

That the gaps listed are the only ones. That closing them would verify a
proof. That PCS can decide whether one step follows from another — it cannot,
and the inventory proposes no engine that would.

See `PCS-MVL-V2-U5-INVENTORY-01.md` for the gap analysis and the proposed
architecture. `CAP-04 = NOT_ESTABLISHED`.

## Second probe — L01 to L08, local mathematical verification

Added 2026-12-22, same day, after GPT sent the first pass back. `probe-u5.mjs`
asked what the structural modules do; `probe-u5-local.mjs` asks what the
FROZEN ENGINE decides when it is handed a proof step rather than a
paper-level claim. Raw output in `u5-local-probe-raw-output.txt`.

    MVL_PYTHON=<venv python> node probe-u5-local.mjs

| case | step | engine's answer |
|---|---|---|
| L01 | cancel `(x-1)` from `(x²-1)/(x-1) = x+1` over REAL | `UNDEFINED_IN_STATED_DOMAIN`, exclusion `{1}` |
| L02 | `(x+1)² = x²+2x+1` over REAL | `TRUE_ON_STATED_DOMAIN` |
| L03 | `√(x²) = x` over REAL / POSITIVE_REAL | `FALSE_WITH_WITNESS` / `TRUE_ON_STATED_DOMAIN` |
| L04 | `x² ≥ x` at `x = 1/2` | `FALSE_AT_WITNESS`, sides `1/4` vs `1/2` |
| L05 | `x² ≥ x` over POSITIVE_REAL at `x = -2` | `WITNESS_OUTSIDE_DOMAIN` |
| L06 | an undeclared `f(x)` | `SEMANTICS_NOT_ESTABLISHED` |
| L07 | `sin²x + cos²x = 1` over REAL | `TRUE_ON_STATED_DOMAIN` → `ANALYTICAL_PASS` |
| L08 | `x² ≥ x` over INTEGER / REAL | `TRUE_ON_STATED_DOMAIN` / `FALSE_WITH_WITNESS` |

**Why this probe exists: to record that I got the first pass wrong.**
`PCS-MVL-V2-U5-INVENTORY-01.md` §4 says two of GPT's six requirements are
"not buildable without Lean", and frames U5 as record consistency. L01 refutes
that directly — an illegal cancellation over a domain containing the vanishing
point is detected mechanically, with the point named, by U1, today. The
capability I reported as absent was already frozen in the repository.

That document is kept unrevised, error included. The revision is in
`PCS-MVL-V2-U5-ARCHITECTURE-01.md`.

L07 is the positive control: the engine is not producing these by refusing
everything.

## Third probe — L09 to L15, implication and the capability boundary

Added 2026-12-22 after GPT's architecture review, which required that no
capability be marked computable without measurement, and that refuting
`P ⇒ Q` need a witness satisfying `P`. Raw output in
`u5-implication-probe-raw-output.txt`.

    MVL_PYTHON=<venv python> node probe-u5-implication.mjs

| case | question | finding |
|---|---|---|
| L09 | can an implication be posed? | `UNDECIDED`, `relationHead: null` |
| L10 | a false implication | `FALSE_ON_STATED_DOMAIN` — **wrong, see L15** |
| L11 | conclusion fails where the premise does not hold | both `FALSE_AT_WITNESS`; NOT an inference refutation |
| L12 | premise holds and conclusion fails at the same point | `HOLDS_AT_WITNESS` + `FALSE_AT_WITNESS` — this pair is what a legitimate inference refutation needs |
| L13 | set inclusion between domains | `SEMANTICS_NOT_ESTABLISHED`; the six domains are an enum, there is no inclusion question to ask |
| L14 | equivalence of two undeclared functions | `SEMANTICS_NOT_ESTABLISHED` — refused, not answered |
| L15 | the Boolean-connective sweep | **G-U5-08** |

### G-U5-08

`Implies`, `Or`, `And` and `Not` all come back `FALSE_ON_STATED_DOMAIN` with
scope `CLOSED_STATEMENT_DECIDED_EXACTLY`. Every one of them is TRUE somewhere
on REAL: `Or(x<=1, x>2)` at x = 0 and x = 3, `And(x>1, x>2)` at x = 3,
`Not(x>1)` at x = 0, `Implies(x>1, x>2)` at x = 3.

The mechanism is in the engine's own `detail`. None of these is one of U3's
twelve relation heads, so no head is recognised, so side extraction finds no
two sides, so the statement is judged to contain no free variable, and is
reported as a closed statement decided exactly. `simplifyReturned` was
correct — `"(x <= 1) | (x > 2)"` — the scope placed on it was not. Point
checks at x = 3, 0 and 3/2 all return `UNDECIDED`, so the witness path does
not rescue it.

An undeclared function is correctly refused (L06, L14). **A Boolean
connective is not refused; it is answered, confidently and wrongly, with the
strongest negative status the engine has.**

The input is outside the frozen contract — `formulas.mjs` has no role for a
Boolean combination and the role had to be misdeclared to pose it at all. It
is nonetheless reachable, and U5 is exactly the layer that wants to write "if
P then Q".

**The frozen engines are not modified.** U5 closes this on its own side with
a whitelist: an obligation reaches the engine only when its top-level head is
one of the twelve recognised relation heads, and an inference is refuted by
two separate single-relation calls (L11 / L12), never by handing the
implication over. See `PCS-MVL-V2-U5-ARCHITECTURE-01.md` §0.1 and §1.2.

`CAP-04 = NOT_ESTABLISHED`.
