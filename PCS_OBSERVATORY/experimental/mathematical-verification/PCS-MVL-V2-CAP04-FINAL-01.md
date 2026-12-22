# CAP-04 · final capability separation, three input forms

**Date:** 2026-12-23 (Asia/Taipei) · FINAL DELIVERY CLOSURE item 5
**`CAP-04 = PARTIALLY_DEMONSTRATED`** · **`ORIGINAL_ACCEPTANCE_GATE = FAIL`**

Computed and UNVALIDATED.

---

## 1 · The result

| Class | 1 · PROSE REVIEW | 2 · STRUCTURED MATHEMATICAL VERIFICATION | 3 · FORMAL KERNEL VERIFICATION |
| --- | --- | --- | --- |
| **A** correct argument | `NO_FINDING` | `TRUE_ON_STATED_DOMAIN` | proved · axioms `[propext, Quot.sound]` |
| **B** illegal division | `NO_FINDING` | `FALSE_ON_STATED_DOMAIN` (conclusion) · `DOMAIN_NOT_ESTABLISHED` (the step) | conclusion not proved; divisor shown to be `0` · `[propext]` |
| **C** unsound universal | `NO_FINDING` | not expressible in SymPy · `CANDIDATE_COUNTEREXAMPLE` via U6 | universal claim refuted · **no axioms at all** |
| **distinct outcomes** | **1 of 3** | **3 of 3** | **3 of 3** |

## 2 · What this says, stated so it cannot be misread

**The acceptance condition is about column 1 only.** It reads: *"The three
control classes produce three different verdicts. This single test is the whole
update's acceptance."* The classes are natural-language mathematical arguments —
papers as written. Column 1 produces **one** verdict for all three. The gate
fails.

**Columns 2 and 3 succeed because a person had already done the reading.** Both
require the claim to be re-stated by hand: column 2 as an expression with a
declared domain and free-variable list, column 3 as a Lean proposition. That
hand-restatement is the mathematical comprehension the prose column is supposed
to supply. Supplying it externally and then reporting success is exactly the
conflation item 5 forbids. **A structured or formal success is not success at
verifying a natural-language paper.**

**This corrects an earlier figure of my own.** `PCS-MVL-V2-FINAL-ACCEPTANCE-01.md`
reported CAP-04 as 2 of 3 by capability, crediting class C to U6 because it
returned a counterexample. Separating the forms shows that run had already been
given a hand-declared index set and predicate — it was column 2, recorded in
column 1's place. **Prose review separates nothing: 1 of 3, not 2 of 3.** The
earlier document stays as written; this supersedes its CAP-04 count.

## 3 · What the formal column shows that the others cannot

Class B is the instructive one. In prose the illegal step is a clause —
*"Dividing by $a - b$ gives $a + b = b$"* — and nothing in PCS reads proof prose
for domain violations. In Lean the step cannot be glided over: it must be
written, and once written the hypothesis `a = b` forces

```lean
theorem the_hypothesis_makes_the_divisor_zero (a b : Nat) (h : a = b) : a - b = 0
```

The unprovable conclusion `2 = 1` is declared an `axiom`, never a theorem, so
nothing in the file claims to have proved it — and the audit confirms **no
theorem depends on it**. That is the mechanism U8 layer 4 rests on, working.

Class C is refuted with **zero axioms**: `decide` evaluates `f 40 = 41 * 41` to a
closed Boolean, so the kernel computes the witness rather than a tactic asserting
it.

## 4 · Scope and cost of the formal column

- Core Lean 4.35.0 (commit `eb6cafb7`), **no mathlib**. The three classes need
  none, and a mathlib dependency would cost ~7 GB. The whole build is 192 KB and
  takes under 5 s: `PCS_OBSERVATORY/lean/cap04/`.
- `ring` was tried first and is mathlib-only; class A uses core `omega`. The
  first build failure is in the raw output, not edited away.
- **Each class was hand-stated by me.** No reviewer has certified that these
  propositions are the prose arguments — that is U8 step 4, `NOT_COMPLETE`.
  `reviewerCertified: false` is recorded in the JSON. Layer 5 stays
  `NOT_ESTABLISHED` here as everywhere.

## 5 · Two honest notes on the numbers

- **U6 reports `CANDIDATE` here and `CONFIRMED` in `final-acceptance`.** The
  difference is a certification argument this call does not supply;
  `cap04b-results.json` records the `CONFIRMED` run, which passed
  `verifyExactWitness`. Both are reported and neither is picked.
- **Class C is absent from column 2's SymPy rows on purpose.** The first draft
  transcribed it as `Eq(n**2+n+41, n**2+n+41)` — a tautology I wrote, not the
  paper's claim — and it duly returned `TRUE_ON_STATED_DOMAIN`. Reporting that as
  "PCS verified class C" would have credited PCS with a reading my own
  transcription had supplied: the same error as the `thm:gap` self-match, one
  layer up. Primality is not a SymPy relation, so the class is recorded as not
  expressible rather than given a manufactured verdict.

## 6 · What was NOT done

- No general natural-language automatic proof system was added, and none is
  proposed. **U9 is not started.**
- The prose column was not re-scored to improve the headline.
- The committed `capability-audit/run-cap04.mjs` and its output are untouched,
  including the `thm:gap` self-match, which stays as the record of what was
  previously claimed.

---

`CAP-04 = PARTIALLY_DEMONSTRATED` · `ORIGINAL_ACCEPTANCE_GATE = FAIL`
`PROSE_REVIEW = 1/3` · `STRUCTURED = 3/3` · `FORMAL_KERNEL = 3/3`
