# PCS-MVL-V2 — Mathematical Capability Update Plan

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Status:** `PROPOSAL_AWAITING_AUTHORIZATION` · nothing here is implemented,
nothing is pushed, nothing is deployed, Lean is not installed.

**Baselines held:** `4122d921` (MVL v1 `PRODUCTION_FROZEN`) ·
`6b7da565` (`PCS-MVL-CAPABILITY-AUDIT-01`). Neither is reopened by this plan.

**Boundaries held:** `RH` / `GRH` / `PROPOSITION_47_1` = `NOT_ESTABLISHED` ·
PCS STATE = HOLD · RESIDUAL_PANEL = FROZEN · F_theta = HOLD · STORAGE = P0 ·
no production observation contract, D1, R2, KV or cron is touched by anything
below.

The target this plan is written against is GPT's, and it is the right one:

> PCS can correctly distinguish a valid mathematical proof from one that
> merely looks valid.

Everything below is measured against that sentence, not against lines of code.

---

## 0 · Five findings from writing this plan

These are new since the audit. They change the plan, so they come first.

### 0.1 The P0 fix is verified to work, and to fire on nothing else

Run on this machine, SymPy 1.14.0, `sympy.singularities(side, x)` over the
real domain:

| claim | `singularities` on either side | today's verdict | correct verdict |
|---|---|---|---|
| `(x²−1)/(x−1) = x+1` | **`{1}`** | 🚨 `TRUE_ON_STATED_DOMAIN` | not true on REAL |
| `(x+1)² = x²+1` | `EmptySet` | `UNDECIDED` | false |
| `√(x²) = x` | `EmptySet` | `UNDECIDED` | false |
| `x² ≥ x` | `EmptySet` | `UNDECIDED` | false |
| `x²+1 ≥ 2x` | `EmptySet` | `UNDECIDED` | true |
| `sin²x + cos²x = 1` | `EmptySet` | `TRUE_ON_STATED_DOMAIN` | true |
| `(x+1)² = x²+2x+1` | `EmptySet` | `TRUE_ON_STATED_DOMAIN` | true |

The guard fires on exactly the false positive and on no other control,
including the two clean identities that must keep passing. It is not a
heuristic that trades one error class for another.

### 0.2 All four unrefuted CAP-02 controls fall to two escalations

Measured, not projected. Each was `UNDECIDED` in v1:

| claim | escalation that settles it | result |
|---|---|---|
| `(x+1)² = x²+1` | rational witness scan | **false at x = −8** |
| `√(x²) = x` on REAL | rational witness scan | **false at x = −8** |
| `x² ≥ x` | rational witness scan | **false at x = 1/2** |
| `x²+1 ≥ 2x` | `solveset(¬claim, x, Reals)` | **`EmptySet`** → true on the domain |

CAP-02 goes from *1 of 4 false claims refuted* to *4 of 4 refuted, and the one
true claim correctly upgraded*. The machinery for the first escalation already
exists in `sympy_check.py` as `find_witness`; it is simply never called on the
`UNDECIDED` branch. That is a wiring defect, not a missing capability.

### 0.3 The escalation needs a budget, or it hangs

While producing the table above, a combined probe that called `solveset` on
every undecided case exceeded 120 s and had to be backgrounded. `solveset` over
`Reals` on a negated relation is not bounded. Any escalation added to
`sympy_check.py` must carry a step and wall-clock budget and return
`UNDECIDED_WITHIN_BUDGET` — a status PCS does not yet have — rather than block
the runner. This constraint is written into U2 below.

### 0.4 The excluded set can be infinite, and SymPy will not say it is finite

`sympy.singularities(tan(x), x)` returns a union of two `ImageSet`s over the
integers, and `is_finite_set` on that union is **`None`** — not `False`.
Measured, 2.3 s on first call.

So U1 cannot be written as "collect the undefined points into a finite set".
An excluded set may be infinite, and SymPy may decline to say whether it is
finite at all. `TRUE_EXCEPT_ON_EXCLUDED_SET` must therefore carry a symbolic
set description rather than an enumeration, and the guard must branch on
*emptiness* — which is decidable here — never on finiteness, and never
truth-test the set object. A guard that assumes a finite set would pass `tan`
silently and become the ninth instance of checking a word instead of a
behaviour. This constraint is written into U1 below.

### 0.5 The committed Lean project cannot build, even with Lean installed

`PCS_OBSERVATORY/lean/` contains `lake-manifest.json` (pinning mathlib
`v4.35.0`, rev `56a00585…`) and `PcsVerify/PauliB0.lean`. It contains **no
`lakefile.lean`, no `lakefile.toml`, and no `lean-toolchain`** — and none
exists anywhere else in the repository.

The audit reported `BACKEND_NOT_AVAILABLE` because Lean is absent from this
machine. The stronger fact is that installing Lean would not fix it: `lake`
has no package to build. P5 is therefore not only an install decision; the
project skeleton has to be committed first.

---

## 1 · GPT's priority table, mapped to the audit

GPT's ordering and mine agree except in one place, stated plainly.

| GPT | item | audit gaps | updates | my view |
|---|---|---|---|---|
| **P0** | domain & false-positive correction | 1, 2, 12 | U1, U2, U3 | **agree — and U1 is the only item I would implement before any discussion** |
| **P1** | statement semantics | 3 | U4 | **defer behind P2.** Not an engineering cost: a licence decision. See §3 |
| **P2** | multi-stage derivation | 4 | U5 | agree |
| **P3** | general counterexample search | 7 | U6 | agree |
| **P4** | load-bearing theorem & assumption tracking | 8, 9, 10 | U7 | agree |
| **P5** | Lean / Mathlib | 6 | U8 | agree, with §0.4 added |
| **P6** | full GitHub pipeline | 5, 11 | U9, U10 | agree |

The twelve gaps are covered by ten updates, not eight. The audit's list of
eight counted gap 5 (no whole-proof verdict) as a consequence rather than an
item, and folded the environment file into one line. Both need their own
entry to be acceptance-testable, so this plan carries **U1–U10**. Nothing has
been dropped; two things have been separated out.

---

## 2 · Reuse — and one correction to the brief

> ## ⚠ RETRACTED — superseded by `PCS-MVL-V2-ENGINE-INVENTORY-01.md`
>
> This section originally said there is no 4D / 5D / GEF code in this
> repository to reuse. **That is false.** GPT challenged it; the read-only
> re-verification found 4D primitive modules, a 67-file 4D layered viewer, a
> 40-file geometric-evolution engine and `experimental/pcs-gef/` — all on the
> public `origin/main`, with **139/139** and **19/19** tests passing, exactly
> the figures GPT cited.
>
> **`reproduce-rh001.mjs` already imports `engine.mjs` and `expression.mjs`
> from that engine.** MVL does not need to start reusing it; it is reusing it
> now.
>
> Two errors produced the wrong answer: a filename pattern that could not match
> `pcs-primitive-4d-*`, and reading a local `main` ref dated 2026-10-07 as
> current. See §1.1 of the inventory.
>
> Consequences: U1 / U2 / U6 gain a dependency on `expression.mjs` and its
> vendored arbitrary-precision decimal; **U2's budget follows the existing
> `RESOURCE_BUDGET` rather than inventing one**; U5 is examined against the
> existing `experiments.mjs` schema before any new module is written.
>
> The only part of the original claim that survives: `PCS_ENGINE/` does hold
> only `output/`. That was over-generalised into a statement about all of PCS.

The MVL-internal reuse below stands, and is incomplete rather than wrong —
the inventory's §5 table extends it:

| reused | from | used by |
|---|---|---|
| arbitrary-precision complex arithmetic, uncertainty discipline | `complex.mjs` (204 lines) | U6 |
| outcome vocabulary, `CERTIFICATION_KINDS`, the rule that a numerical near-miss is never a refutation | `counterexample.mjs` | U6 |
| ζ and Dirichlet L evaluation | `special-functions.mjs`, `dirichlet.mjs` | U6 |
| node/relation types, cycle detection, `derivationBreaks`, `MISATTRIBUTION` refusal | `dependency-graph.mjs` (201 lines) | U5, U7 |
| three-layer evidence separation, `sourceLocator` contract, the `SOURCE_TEXT_IN_EDGE` guard | `dependency-layers.mjs` | U4, U7 |
| backend honesty discipline — absence yields `BACKEND_NOT_AVAILABLE`, never a pass; `LEAN_OUTCOME`'s five separate claims | `proof-check.mjs` (231 lines) | U1, U2, U5, U8 |
| the reproduction harness that a clean clone runs | `reproduce-rh001.mjs` | U10 |

No update below creates a second copy of any of these.

---

## 3 · The one item that is a decision, not a task

**U4 (statement semantics / GPT's P1) cannot be implemented as specified
without reopening the G10 contract.**

Statement text is withheld *by design*. That design is now load-bearing: the
`SOURCE_TEXT_IN_EDGE` guard in `dependency-layers.mjs` **throws** on any field
that looks like source text, and `067bad93` removed 170 published fragments
after establishing that arXiv:2611.38136 carries the arXiv perpetual
non-exclusive licence 1.0, under which no third party is authorized to
redistribute. GPT's own ruling forbids evading that by paraphrase:
不得用 AI 改寫論文片段來規避原文管理契約.

So "record statement text" and "do not redistribute source text" cannot both
hold for a third-party paper. The way through is to separate *holding* from
*publishing*, in three tiers:

| tier | what PCS may hold | what PCS may publish |
|---|---|---|
| **A — submitter's own work** (the Millennium claim channel) | full text, submitted under PCS's own terms | full text |
| **B — licence permits redistribution** (CC BY and similar, verified against the publisher, never assumed) | full text | full text with attribution |
| **C — licence does not permit it** (arXiv non-exclusive 1.0, and the paper in v1) | full text **locally only, never committed** | the structured reading — quantifier, hypothesis list, conclusion, domain — as typed data, plus the `sourceLocator` |

Tier C is the honest core of U4: a *structured reading* is PCS's own analysis
of a proposition, not a copy of it, and comparing two readings is what missing
-condition and quantifier detection actually need. It does not reproduce the
sentence. It is also where the real risk sits, and the plan says so: a
structured reading dense enough to reconstruct the sentence is redistribution
wearing a schema. The acceptance condition in U4 is written to test exactly
that, and the licence tier must be **verified against the publisher and
recorded**, never inferred — that error has already been made once on this
release.

**This tier model needs Alvin's decision and GPT's ruling before U4 is
written.** Everything else in this plan can proceed without it, which is why
I would not put P1 second.

---

## 4 · The ten updates

Each carries: the code path and its defect · the change · module dependencies ·
the mathematical acceptance condition · the control cases · how GitHub runs it.

---

### U1 — Definedness guard before any positive verdict  `P0` · gap 1 · 🚨

**Code path and defect.** `sympy_check.py:main()`. `sympy.simplify(expr)`
returns `sympy.true` and the runner reports `TRUE_ON_STATED_DOMAIN`.
`simplify` cancels `(x²−1)/(x−1)` to `x+1` without recording that the
cancellation removed a pole at `x = 1`, which lies inside the stated domain.
Nothing between `simplify` and the verdict asks whether either side is defined
everywhere on the domain it is being asserted over.

**Change.** Before emitting any positive status, compute
`sympy.singularities(side, var)` for each side of the relation and intersect it
with the stated domain. Add two statuses to `CHECK_STATUS` in
`proof-check.mjs`:

- `TRUE_EXCEPT_ON_EXCLUDED_SET` — true on the domain minus an explicitly listed
  finite set, which travels with the verdict.
- `CONTRACT_REFUSED / DOMAIN_CONTAINS_UNDEFINED_POINT` — where the claim as
  stated asserts something at a point where it has no value, and the author
  must narrow the domain.

`TRUE_ON_STATED_DOMAIN` becomes reachable only when the intersection is empty.
Not a warning, not a note: a positive verdict is unreachable until the check
has run, the same shape as the `SOURCE_TEXT_IN_EDGE` guard.

Per §0.4 the guard branches on **emptiness only**. The excluded set is carried
as a symbolic description, never as an enumeration, and the code must not ask
whether it is finite — for `tan` that question answers `None`.

**Dependencies.** `sympy_check.py` → `proof-check.mjs` (`CHECK_STATUS`) →
`verification-report.mjs`, `verification-status.mjs`. No new module.

**Acceptance condition.** For every formula reported
`TRUE_ON_STATED_DOMAIN`, both sides are defined at every point of the stated
domain. Formally: `singularities(lhs) ∪ singularities(rhs)` intersected with
the domain is empty, computed — not asserted.

**Controls.**

| input | domain | required output |
|---|---|---|
| `(x²−1)/(x−1) = x+1` | REAL | `CONTRACT_REFUSED / DOMAIN_CONTAINS_UNDEFINED_POINT`, excluded `{1}` |
| `(x²−1)/(x−1) = x+1` | `REAL \ {1}` | `TRUE_EXCEPT_ON_EXCLUDED_SET`, excluded `{1}` |
| `1/(x−1) > 0` | REAL | refused, excluded `{1}` |
| `tan(x) = sin(x)/cos(x)` | REAL | refused with an **infinite** symbolic excluded set — the §0.4 case; must not crash and must not pass |
| `sin²x + cos²x = 1` | REAL | `TRUE_ON_STATED_DOMAIN` — the guard must not block a clean identity |
| the six other controls in §0.1 | REAL | unchanged verdicts — **no regression** |

**GitHub.** A `u1-definedness` case file run by `node --test`; the SymPy
cases run through the real backend, skipped with `BACKEND_NOT_AVAILABLE` and
never with a pass when Python is absent.

> This is the only item I would ask to implement ahead of the rest. It is a
> wrong answer in production, it is 20-odd lines, and its fix is measured.

---

### U2 — Escalate `UNDECIDED` instead of stopping at it  `P0` · gap 12

**Code path and defect.** `sympy_check.py:main()`, the `else` branch:
`simplify` returns a residual and the runner emits `UNDECIDED`.
`find_witness` sits in the same file and is called **only** from the `false`
branch — where it is nearly redundant, since the claim is already decided.
`proof-check.mjs:102` already states the principle
(`UNDECIDED_IS_NOT_UNDECIDABLE`) that the code does not act on.

**Change.** On `UNDECIDED`, run a bounded two-stage escalation:

1. **Rational witness scan** — `find_witness` extended from integers `[−8, 8]`
   to rationals with small denominators, each candidate checked for domain
   membership first. A hit is `FALSE_AT_WITNESS`, exact, no tolerance.
2. **Negation solve** — `solveset(¬claim, var, domain)`. `EmptySet` upgrades to
   `TRUE_ON_STATED_DOMAIN` (subject to U1); a non-empty set yields a witness.

Per §0.3 both stages carry a step and wall-clock budget; exhausting it returns
the new `UNDECIDED_WITHIN_BUDGET`, naming the budget. A timeout must never be
reported as either truth or falsity, and must be distinguishable from a
genuine `UNDECIDED`.

**Dependencies.** `sympy_check.py`; `CHECK_STATUS` in `proof-check.mjs`;
`checkWithSympy` unchanged in signature. Ordered **after U1**, because stage 2
can produce a positive verdict and must pass the definedness guard.

**Acceptance condition.** No claim that is false at a rational point with
denominator ≤ 8 inside the stated domain is reported `UNDECIDED`. Every
positive verdict from stage 2 also satisfies U1.

**Controls.** The four rows of §0.2, with their exact expected witnesses
(`−8`, `−8`, `1/2`, `EmptySet`); plus one genuinely hard claim that must still
return `UNDECIDED_WITHIN_BUDGET` rather than hang, and one whose witness lies
outside the domain and must be rejected as `WITNESS_OUTSIDE_DOMAIN`.

**GitHub.** Same suite as U1, with a hard per-case timeout in CI so a
regression in budget handling fails rather than hangs the job.

---

### U3 — Read the domain the author actually wrote  `P0` · gap 2

**Code path and defect.** `formulas.mjs:inferDomain()` tests seven regexes in
`DOMAIN_CUES` and returns `UNSPECIFIED` on no match. On the real paper it
returns `UNSPECIFIED` for **every** formula — including one with `\Re s > 1`
on the same line — so `extractFormulas` → `checkWithSympy` always ends in
`CONTRACT_REFUSED / DOMAIN_UNSPECIFIED`. **Nothing the extractor produces can
ever be checked.** The regexes match `\in \mathbb R` but not a half-plane
condition, not `x > 0`, not a `\text{for }` clause, not a condition stated in
the enclosing theorem rather than the adjacent sentence.

**Change.** Replace cue-matching with a condition reader that takes the
formula's *enclosing environment* (theorem, lemma, proof) as well as the
preceding window, and extracts:

- a domain, where one is stated;
- a **constraint set** — `\Re s > 1`, `x > 0`, `n ≥ N` — carried as typed
  assumptions into `DOMAIN_ASSUMPTIONS`, not discarded;
- free variables scoped to the environment, not the display.

`UNSPECIFIED` stays the default and still refuses. The change widens what can
be *read*; it never guesses. A domain inferred where none was written is the
one failure mode worse than refusing.

**Dependencies.** `formulas.mjs` (`DOMAIN`, `inferDomain`, `extractFormulas`)
→ `sympy_check.py` (`DOMAIN_ASSUMPTIONS` must accept a constraint list) →
`build-paper-manifest.mjs`, `build-dependency-layers.mjs`. New module
`domain-reader.mjs`; `formulas.mjs` keeps its exported contract.

**Acceptance condition.** Two conditions, and the second matters more.
(a) Over the v1 paper, the share of extracted formulas carrying a domain rises
from 0 and every domain assigned is traceable to a condition the author wrote,
at a recorded `sourceLocator`. (b) **No formula is assigned a domain the
author did not write.** A false domain is a false verdict, which is U1's
failure in a new place.

**Controls.** `\Re s > 1` beside the formula; the same condition stated only in
the enclosing theorem; `for all x > 0`; `for sufficiently large n`; a formula
with *no* condition anywhere, which must stay `UNSPECIFIED`; and a formula
whose nearest condition belongs to a *different, preceding* theorem, which must
also stay `UNSPECIFIED` rather than steal it.

**GitHub.** `node --test` over a fixture TeX file committed with the tests —
PCS's own text, never the paper's — plus a recorded count over the real paper
in `papers/`, which the clean-room run reproduces.

---

### U4 — A structured reading of a proposition  `P1` · gap 3 · **decision first**

**Code path and defect.** `audit-statements.mjs` records a statement's type,
label, line and length. `build-dependency-layers.mjs` records a
`sourceLocator` and explicitly no text. So PCS cannot compare a stated
proposition with a reference, cannot detect a missing hypothesis, cannot check
a quantifier, and cannot tell RH from GRH.

**Change.** Blocked on §3. Subject to that ruling: a `statement-reading.mjs`
producing, per statement, a typed record — quantifier structure, hypothesis
list, conclusion, domain, named external hypotheses — **derived** from the
text, with the text itself held under the tier model and, for tier C, never
committed. A comparison function reports `HYPOTHESIS_MISSING`,
`QUANTIFIER_DIFFERS`, `DOMAIN_DIFFERS` against a reference reading.

**Dependencies.** `audit-statements.mjs`, `dependency-layers.mjs` (the
`SOURCE_TEXT_IN_EDGE` guard must be extended, not bypassed, to cover reading
fields), U3's condition reader. Required by U5 and U7.

**Acceptance condition.** Two, and they pull against each other on purpose.
(a) Given RH's statement and GRH's, the comparison reports a difference, and
names it. (b) **No reading field, and no concatenation of a statement's
reading fields, reconstructs a contiguous span of the source.** Tested the way
G10 was finally tested: by walking the parsed data, not by searching text.

**Controls.** RH vs GRH · a lemma with a dropped positivity hypothesis vs the
correct one · `∀ε∃N` vs `∃N∀ε` · a conclusion strengthened from `O` to `o` ·
and a reconstruction attempt against (b) that must fail.

**GitHub.** The comparison tests run anywhere. The reconstruction test is the
one that must run on every push, because it guards a licence contract, not a
feature.

---

### U5 — Multi-stage derivation  `P2` · gaps 4, 5

**Code path and defect.** `checkWithSympy(formula)` takes **one** formula.
`verification-engine.mjs` runs checks independently. Nothing carries step *k*'s
conclusion into step *k+1*'s hypotheses, so a proof is a bag of formulas and
`PROOF_VALIDITY` has one member, `NOT_ASSESSED` — there is no code path that
could ever report anything else. This is why class A, B and C produced
identical output.

**Change.** A `derivation-chain.mjs` holding an ordered list of steps. Each
step: hypotheses (prior conclusions plus declared assumptions), a conclusion,
and a justification (`ALGEBRAIC`, `CITED_THEOREM`, `ASSERTED`). Checking a step
asks whether the conclusion follows *from its hypotheses* — the hypotheses
entering `DOMAIN_ASSUMPTIONS` as real assumptions, per §0's discipline that a
result without its assumptions answers a different question. A step whose
justification is `ASSERTED` is a recorded gap, not a pass.

`PROOF_VALIDITY` gains members that are reachable only from a complete chain:
`CHAIN_COMPLETE_UNDER_STATED_ASSUMPTIONS`, `CHAIN_BREAKS_AT_STEP_N`,
`CHAIN_INCOMPLETE`. `NOT_ASSESSED` remains the default and remains what the v1
pipeline produces. No status asserts that a proof is *correct*; the strongest
reachable claim stays conditional on the assumptions declared — the same
discipline as `TRUE_ON_STATED_DOMAIN`.

**Dependencies.** U1, U2, U3 (a step cannot be checked without a domain), U4
(a hypothesis must be a structured reading, not a string);
`dependency-graph.mjs` for `derivationBreaks`; `proof-check.mjs` for the
backend. New module; `verification-engine.mjs` gains a chain entry point.

**Acceptance condition.** On the three CAP-04 control classes the output must
**differ**: A reaches `CHAIN_COMPLETE_UNDER_STATED_ASSUMPTIONS`; B reports
`CHAIN_BREAKS_AT_STEP_N` at the division by `a − b` where `a = b`; C reports
`CHAIN_INCOMPLETE` because "verified for n = 0…39" does not reach "for all n".
Identical output on all three is the audit's finding reproduced, and is a
failure.

**Controls.** The three CAP-04 classes exactly as the audit ran them, plus a
chain with a correct step out of order, and a chain whose step 3 silently uses
a hypothesis never introduced (must break, not pass).

**GitHub.** `node --test`, with the three-class divergence as a single
assertion — the headline acceptance test of the whole v2 update.

---

### U6 — General counterexample search  `P3` · gap 7

**Code path and defect.** `counterexample.mjs:searchZeros({sigmaRange,
tRange, …})` grid-scans a **complex rectangle** for zeros of an analytic
function. It is correct and well-guarded, and it is the only search PCS has.
There is no way to ask "is this claim false somewhere in ℕ?" — so for CAP-04
class C, PCS could not look for `n = 40`, and the audit found `1681 = 41²` by
calling SymPy directly, outside PCS.

**Change.** A `search-index-set.mjs` beside `searchZeros`, not inside it:
search a declared index set (a finite integer range, an arithmetic progression,
a rational grid) for a point where a predicate fails. It reuses
`counterexample.mjs`'s outcome vocabulary and its central rule — a numerical
near-miss is never a refutation; only exact arithmetic or a certification
promotes a candidate. `NO_COUNTEREXAMPLE_FOUND` over a finite set is reported
with the set's bounds attached and never as evidence for the universal claim.

**Dependencies.** `counterexample.mjs` (`OUTCOMES`, `CERTIFICATION_KINDS`),
`complex.mjs` for precision, `sympy_check.py` for exact predicate evaluation.
`searchZeros` is untouched — its tests are a frozen regression surface.

**Acceptance condition.** Given "n²+n+41 is prime for all n ∈ ℕ" and the range
`0 ≤ n ≤ 100`, PCS returns `CONFIRMED_COUNTEREXAMPLE` at **n = 40** with the
factorization `1681 = 41²` as exact evidence — found by PCS, through its own
interface.

**Controls.** n²+n+41 over `0…39` → `NO_COUNTEREXAMPLE_FOUND` **with the bound
attached and no claim of truth** · the same over `0…100` → n = 40 · a true
claim over a large range → no counterexample, no truth claim · a claim false
only at a non-integer point searched over ℤ → nothing found, bound stated ·
a floating-point near-miss that must **not** be promoted.

**GitHub.** `node --test`; the prime case needs no Python and runs everywhere.

---

### U7 — Assumptions and load-bearing theorems  `P4` · gaps 8, 9, 10

**Code path and defect.** Three distinct holes, one module:
`dependency-graph.mjs`.

1. **Line 30.** `SELF_STANDING = ['DEFINITION', 'AXIOM', 'ASSUMPTION',
   'EXTERNAL_REFERENCE']`. Lines 133 and 147 skip every self-standing node
   when looking for derivation breaks and unrooted chains. So **relabelling a
   hard lemma as an `ASSUMPTION` makes it vanish from the audit** — the single
   cheapest way past PCS's strongest capability.
2. **`EXTERNAL_REFERENCE`** is likewise self-standing: a cited theorem is
   accepted without anyone checking that its hypotheses hold in the citing
   context.
3. **No illegal-generalization detection.** A lemma proved for `n ≤ 10⁶`
   supporting a universal theorem records a correct edge and raises no flag.

**Change.**

1. Split `ASSUMPTION` into `ASSUMPTION_GRANTED` (the paper is entitled to it —
   a hypothesis of the theorem, a standing convention) and
   `ASSUMPTION_LOAD_BEARING` (the argument needs it proved). Only the first is
   self-standing; the second is an unrooted chain. Where the distinction cannot
   be read, the node is `ASSUMPTION_UNCLASSIFIED` and is treated as
   load-bearing — **the burden falls on the claim, not on the reader.**
2. An `EXTERNAL_REFERENCE` carries its hypotheses (U4 readings). An edge to it
   is `HYPOTHESES_UNCHECKED` until each is discharged in the citing context.
3. A `scope` on each node — the index set it was proved over. An edge from a
   narrower scope to a wider conclusion is `SCOPE_WIDENING`, reported on the
   `clean` verdict.

**Dependencies.** `dependency-graph.mjs` (`NODE_TYPES`, `SELF_STANDING`, the
break and rooting walks), `dependency-layers.mjs`, U4 for hypothesis readings,
U6 for scope sets. **Changes `NODE_TYPES`, so every graph fixture and the
committed `layers.json` must be rebuilt and the before/after node counts
compared**, as `067bad93` did — 170 L2 in, 170 L2 out, nothing lost.

**Acceptance condition.** The two CAP-03 controls that passed must now fail:
the relabelled gap appears as an unrooted chain, and the `n ≤ 10⁶` lemma
raises `SCOPE_WIDENING`. The four that already worked — `MISSING_NODE`, the
cycle, `derivationBreaks`, `MISATTRIBUTION` — must be **bit-identical**.
Citation-vs-dependency separation (one explicit edge from the proof, one
`UNREVIEWED` candidate from the discussion section) must be unchanged: it is
PCS's best existing result and a regression there costs more than these gaps.

**Controls.** The seven CAP-03 cases exactly as run, plus a genuine granted
hypothesis that must **not** be flagged (otherwise every paper reads as
broken), and a cited theorem whose hypotheses are discharged, which must clear.

**GitHub.** `node --test`; no backend needed. Plus the layers rebuild
diff as a committed artifact.

---

### U8 — Lean and Mathlib  `P5` · gap 6

**Code path and defect.** `proof-check.mjs:checkWithLean({leanToolchain})`
returns `BACKEND_NOT_AVAILABLE` with no toolchain, which is correct behaviour.
`interpretLeanReport` already separates the five claims that "Lean compiled"
conflates — compiled, theorem checked, sorries, axioms, ambient axioms — and
that discipline is sound and worth keeping. The gaps are environmental: Lean,
`lake` and `elan` are absent from this machine, **and per §0.5 the committed
project has no lakefile and no toolchain pin, so it could not build even if
they were present.**

**Change, in order.**

1. Commit `lean-toolchain` and `lakefile.toml` for `PcsVerify`, matching the
   mathlib revision the manifest already pins (`v4.35.0`, `56a00585…`). This
   step needs no Lean installed and makes the existing manifest meaningful.
2. **Decision point — Alvin's, not mine.** Install `elan` + Lean + mathlib
   locally: roughly 5 GB and a first build measured in tens of minutes. The
   comment in `PauliB0.lean` recording a seventeen-minute compile suggests the
   order of magnitude. The audit's instruction not to install Lean stands until
   this is authorized explicitly.
3. Re-run `PauliB0.lean` and record the result through `interpretLeanReport`,
   all five claims separately.
4. Only then: a Lean statement of one small lemma from a submitted claim, with
   the reviewer check that the Lean theorem **is** the paper's theorem — the
   failure mode `LEAN_OUTCOME` exists to prevent.

**Dependencies.** `proof-check.mjs` unchanged in contract;
`PCS_OBSERVATORY/lean/`; U4 for the statement correspondence in step 4.

**Acceptance condition.** `lake build` succeeds from a clean clone with no
`sorry` and no axiom beyond the three ambient ones, and
`interpretLeanReport` reports `theoremChecked` against a named statement.
Until step 2 is authorized, the honest status stays `BACKEND_NOT_AVAILABLE` —
step 1 alone improves nothing about capability and must not be reported as if
it had.

**Controls.** A file with a `sorry` → must not report checked · a file that
compiles but states a *different* theorem → must be caught by the
correspondence check, which is a human step and is recorded as one · a file
using a non-ambient axiom → axiom reported.

**GitHub.** Actions is enabled on the repository (`allowed_actions: all`) and
**zero workflows exist** — pushing `main` is the Cloudflare Pages deployment,
and nothing else runs. A mathlib build in CI needs a cache keyed on the
manifest revision; without it each run rebuilds mathlib. This is the one item
whose CI cost is non-trivial and it should be a separate authorization from
U9's.

---

### U9 — GitHub verification pipeline  `P6` · gap 5 (reporting side)

**Code path and defect.** No `.github/workflows/` directory exists. Tests run
only when someone runs them. The 184-test suite and the clean-room
reproduction are the strongest things PCS has and **nothing re-runs them on a
push**.

**Change.** One workflow, `mathematical-verification.yml`, on pull requests
and pushes touching the MVL path:

1. `node --test` over the suite — no network, no Python, must pass alone.
2. The SymPy jobs under the pinned environment from U10 — `BACKEND_NOT_AVAILABLE`
   where absent, never a pass.
3. The control-case suites from U1–U7, as the acceptance gate.
4. The clean-room reproduction of PCS-RH-001, hashes compared.
5. Lean, only after U8 step 2, cached, and allowed to be slow.

The workflow **must not deploy**. Pushing `main` is already the deployment;
adding a job that writes to the repository or to production would couple
verification to publication, which is precisely the separation v1 was frozen
to protect.

**Dependencies.** All of U1–U8 for content; no PCS module changes.

**Acceptance condition.** A pull request that reintroduces the removable-
singularity false positive **fails CI**. Tested by actually reintroducing it
on a branch — not by reading the workflow and judging it correct. That is how
G07 and G10 were both got wrong in v1.

**Controls.** A PR with the U1 guard removed → fails · a PR with a genuine
improvement → passes · a PR touching nothing in the MVL path → workflow does
not run · a run on a machine without Python → reports `BACKEND_NOT_AVAILABLE`
and does not pass the SymPy gate.

---

### U10 — A reproducible environment  `P6` · gap 11

**Code path and defect.** No requirements file, no pinned SymPy version, no
pip instruction anywhere public. The clean clone passes 184/184 with nothing
installed — a real result — but a reader who wants the symbolic checks has
**no instruction telling them to install SymPy at all.** The 1.14.0 this
audit pinned was read off the running environment, not out of any document.

**Change.** `requirements.txt` in the MVL directory pinning SymPy by exact
version and hash; a `## Environment` section in `README.md` with the Python
version, the venv command and the pip line; and a recorded statement of which
checks need it and which do not.

**Dependencies.** None. Documentation only — it is also the cheapest item
here and the one that most directly serves 獨立重現.

**Acceptance condition.** A reader following only the README, on a machine
with nothing installed, reaches a working symbolic backend; and the clean-room
re-run under that pinned version reproduces every v1 figure, the known false
positive included until U1 lands. **Reproducibility reproduces defects too —
that is what it is for.**

**Controls.** Clean clone, follow the README literally, run the suite ·
the same with a deliberately wrong SymPy version → mismatch reported, not
silently different results.

---

## 5 · Dependency order

```
U1 ──┬─> U2 ──┐
     │        ├─> U5 ─────> CAP-04 becomes answerable
U3 ──┴────────┤
              │
U4* ──────────┴─> U7 ─────> CAP-03 gaps closed
                      │
U6 ────────────────────┴─> CAP-02 / class C closed

U10 ──> U9 ──> everything above is re-run on every push
U8 (step 1) ──> U8 (steps 2-4, separate authorization) ──> formal checking

* U4 is blocked on the §3 licence-tier ruling.
```

Only U1 is independent. U5 — the item that decides whether CAP-04 exists at
all — sits behind four others, which is why the audit said CAP-04 would stay
`NOT_ESTABLISHED` until 1–5 and 8 are done.

---

## 6 · Re-acceptance of the five capabilities

The audit's own harness is re-run **unchanged** — same control cases, same
clean-room procedure — so that before and after are comparable. New controls
are added; none is removed, and none is weakened to make an update pass.

| CAP | re-acceptance condition | target |
|---|---|---|
| **CAP-01** | Three statements differing only in a hypothesis, a quantifier, or a domain produce three different readings; RH is distinguished from GRH | `DEMONSTRATED_WITH_STATED_SCOPE` — bounded by the §3 tier it runs under |
| **CAP-02** | Zero false positives on the U1 control set; 4 of 4 false claims in §0.2 refuted with exact witnesses; the automatic extraction→check path reaches a verdict other than `CONTRACT_REFUSED` on at least one real formula | `DEMONSTRATED` |
| **CAP-03** | All seven original controls plus the three new ones; the four that passed must be bit-identical; citation-vs-dependency separation unchanged | `DEMONSTRATED` |
| **CAP-04** | **The three control classes produce three different verdicts.** This single test is the whole update's acceptance | `PARTIALLY_DEMONSTRATED` without Lean; `DEMONSTRATED_WITH_STATED_SCOPE` with U8 complete |
| **CAP-05** | Clean anonymous clone, README followed literally, 184+ tests pass, PCS-RH-001 reproduces hash-identical, **and the U1 control set passes** | `DEMONSTRATED` |

A composite percentage will not be reported. Averaging five capabilities hid
nothing in the audit only because CAP-04 was zero and was stated as zero.

**No capability is reported as gained without its control case executing.**
Eight times on v1 a check passed or failed by matching a word rather than a
behaviour. Every acceptance condition above is written as a behaviour over
inputs, and is to be verified by running it.

---

## 7 · What this plan deliberately does not contain

No new web page, no interface, no issue template, no report feature, and no
new observation surface. The only non-mathematical items are U9 (a CI workflow
that re-runs the mathematics) and U10 (an environment file that lets someone
else run it) — both in service of 獨立重現.

Nothing here is authorized. Nothing here is implemented. Nothing is pushed,
nothing is deployed, Lean is not installed, and `6b7da565` remains local.

Two things need a decision before implementation begins:

1. **The §3 licence tier model**, which gates U4, and through U4 the parts of
   U5 and U7 that need statement readings.
2. **U8 step 2**, the local Lean install, which is a cost decision about this
   machine.

My recommendation, if a smaller first authorization is wanted: **U1 alone.**
It removes a wrong answer currently in production, its mechanism is measured
in §0.1, and it is the only item here that makes PCS more correct rather than
more capable.
