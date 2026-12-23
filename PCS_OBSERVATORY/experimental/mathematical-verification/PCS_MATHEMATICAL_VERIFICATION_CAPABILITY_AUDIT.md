# PCS Mathematical Verification Capability Audit

> **Record of 2026-12-19.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

`PCS-MVL-CAPABILITY-AUDIT-01` · audited commit `4122d921` · 2026-12-19

**Nothing was implemented, fixed or tuned during this audit.** Every result
below is the behaviour of the committed code, run as it stands.

---

## The answer

> **Can PCS GitHub today verify a Millennium Prize proof independently,
> completely, rigorously and reproducibly?**

# NOT_ESTABLISHED

CAP-04 — establishing the validity of a whole proof — is **not implemented
at all**. The module that would record a verdict has exactly one value in
its vocabulary, `NOT_ASSESSED`. The only backend that could settle a proof
is not installed. And on three control proofs — one correct, one with a
hidden logical gap, one whose numerics hold while the general claim is
false — **PCS produced identical output**.

Three capabilities are partially demonstrated and one is demonstrated
within a stated scope, so this is not a finding that PCS does nothing. It
is a finding that the specific thing asked about is not established.

**No composite percentage is given.** Averaging five capabilities would
hide that CAP-04 is zero, and CAP-04 is the one the question is about.

---

## 1 · The architecture as it actually exists

```
  a LaTeX paper
        │
        ▼
  import-paper.mjs ──────────► type, label, line, length
        │                      (statement TEXT withheld by design)
        ▼
  formulas.mjs ──────────────► numbered equations, role,
        │                      domain = UNSPECIFIED, always
        ▼
  assertCheckable ───────────► CONTRACT_REFUSED
        │                      ◄── the automatic path ends here
        │
        │   a human types a domain and the free variables
        ▼
  proof-check.mjs ──► sympy-runner.mjs ──► sympy_check.py (SymPy 1.14.0)
        │                                   exact, no tolerance
        ├─► checkWithSympy    TRUE_ON_STATED_DOMAIN / FALSE_WITH_WITNESS / UNDECIDED
        ├─► refuteWithWitness FALSE_AT_WITNESS / HOLDS_AT_WITNESS / WITNESS_OUTSIDE_DOMAIN
        └─► checkWithLean     BACKEND_NOT_AVAILABLE  ◄── lean, lake, elan all absent

  dependency-graph.mjs ──────► cycles, derivation breaks, unrooted chains,
                               misattribution refusal
  build-dependency-layers ───► L1 explicit (45) / L2 candidate (170) / L3 (0)
  audit-statements.mjs ──────► PROOF_VALIDITY = { NOT_ASSESSED }  ◄── the only value
  counterexample.mjs ────────► searchZeros over a sigma/t rectangle only
  reproduce-rh001.mjs ───────► exact reproduction of the PCS-RH-001 numerics
```

**Modules that exist but are not a verification capability:** `proof-check.mjs`
and `sympy-runner.mjs` are served publicly as static files (G07) and nothing
imports them in the page; the runner needs a Python interpreter no browser
has. Static reachability is not capability, and is not counted as one here.

---

## 2 · The five capabilities

| | capability | status |
|---|---|---|
| CAP-01 | Original proposition and all mathematical conditions | PARTIALLY_DEMONSTRATED |
| CAP-02 | Step-by-step verification of formulas and inferences | PARTIALLY_DEMONSTRATED |
| CAP-03 | Load-bearing theorems and applicability conditions | PARTIALLY_DEMONSTRATED |
| CAP-04 | **Validity of a whole proof** | **NOT_ESTABLISHED** |
| CAP-05 | Independent reproduction | DEMONSTRATED_WITH_STATED_SCOPE |

### What PCS actually does, by attribution

| | PCS_AUTOMATED | PCS_TOOL_ASSISTED | HUMAN / AI REQUIRED |
|---|---|---|---|
| CAP-01 | statement type, label, line, length | — | reading what the statement says; every comparison |
| CAP-02 | the UNDECIDED discipline; refusing a domainless formula | every check performed in this audit | domain inference; multi-step; the singularity |
| CAP-03 | cycles; derivation breaks; citation vs dependency; misattribution refusal | the graph, once a human enters the nodes | external hypotheses; illegal generalization |
| CAP-04 | — | — | **all of it** |
| CAP-05 | clone, hashes, suite, reproduction | — | installing SymPy, which nothing documents |

---

## 3 · CAP-01 — the three controls PCS could not tell apart

Same theorem, three ways: **A** complete; **B** with the character's
*primitivity* removed, which makes the claim false; **C** with the
quantifier changed from *every zero* to *there exists a zero*, which makes
it trivial.

| | A complete | B false | C trivial |
|---|---|---|---|
| statements found | 1 | 1 | 1 |
| type | THEOREM | THEOREM | THEOREM |
| formulas | 0 | 0 | 0 |
| **PCS output** | **identical** | **identical** | **identical** |

PCS saw no difference between a true statement, a false one and a trivial
one. It cannot: `importSource` records
`textWithheld: "Statement text is not recorded. Only its type, label, line
and length."` Nothing downstream can read what a statement says. **That is
a design decision, not a tuning gap.**

A caution for whoever reads the raw run: its `detectedPrimitivity` and
`detectedQuantifier` fields are **regexes in the audit harness**, not PCS
capability. They are recorded so nobody mistakes them for one.

---

## 4 · CAP-02 — what the symbolic backend really returns

Ten control formulas. The automatic path never reached the backend:
`extractFormulas` returns `domain: UNSPECIFIED` for everything, including
when the paper writes `\Re s > 1` on the same line, and `assertCheckable`
correctly refuses to check a formula with no domain. **Every check below
needed a human to type the domain and the variables.**

| formula | domain | truth | PCS |
|---|---|---|---|
| `(x+1)² = x²+2x+1` | REAL | true | ✅ TRUE_ON_STATED_DOMAIN |
| `sin²+cos² = 1` | REAL | true | ✅ TRUE_ON_STATED_DOMAIN |
| `√(x²) = x` | POSITIVE_REAL | true | ✅ TRUE_ON_STATED_DOMAIN |
| `Σ1/n² = π²/6` | REAL | true | ✅ TRUE_ON_STATED_DOMAIN |
| `sin 2x = 2 sin x cos x + 1` | REAL | false | ✅ FALSE_WITH_WITNESS at x = −8 |
| `(x+1)² = x²+1` | REAL | false | ❌ UNDECIDED |
| `√(x²) = x` | REAL | false at x = −1 | ❌ UNDECIDED |
| `x² ≥ x` | REAL | false on (0,1) | ❌ UNDECIDED |
| `x²+1 ≥ 2x` | REAL | true | ❌ UNDECIDED |
| **`(x²−1)/(x−1) = x+1`** | **REAL** | **false at x = 1** | **🚨 TRUE_ON_STATED_DOMAIN** |

**It refuted 1 of 4 false claims.** `(x+1)² = x²+1` is refuted by
expanding. `√(x²) = x` on the reals is the very example PCS's own error
message cites as *"false at x = −1"* — the documentation knows the answer
the checker cannot produce.

### 🚨 The false positive

`(x²−1)/(x−1) = x+1` on **REAL** returned **TRUE_ON_STATED_DOMAIN**. The
left side is undefined at x = 1, which lies in the stated domain, so the
claim is false as stated. SymPy cancels the factor and reports agreement.

The same formula, with a human supplying the witness x = 1, returns
`FALSE_AT_WITNESS` with `lhs: "nan"`, `rhs: "2"`.

> **PCS gives opposite verdicts on the same formula over the same domain
> depending on whether a human supplies the point — and the wrong one is
> the one that needs no human.**

Reproduced identically in a clean clone with a fresh pinned SymPy. It is
not a local artefact. This is the highest-priority defect in the audit.

### What works, and is worth saying

The witness mechanism is **exact**: no tolerance, no near-miss counted as
a refutation. The verdict vocabulary contains nothing that could be read
as a proof, and `UNDECIDED_IS_NOT_UNDECIDABLE` is exported as a named
constant stating that an undecided check is never a claim about the
mathematics.

---

## 5 · CAP-03 — the strongest results, and the move that gets past them

| control | PCS |
|---|---|
| dependency on a statement the paper never makes | ✅ refused, `MISSING_NODE` |
| circular reasoning (A⊢B, B⊢A) | ✅ detected, cycle reported |
| theorem resting on an unestablished **lemma** | ✅ `derivationBreaks`, `unrootedChains`, `clean: false` |
| AI-written proof attributed to the original author | ✅ refused, `MISATTRIBUTION` |
| a discussion mention vs a proof's actual use | ✅ **separated correctly** |
| theorem resting on an unproved **assumption** | ❌ not flagged |
| lemma for n ≤ 10⁶ carrying a theorem for all n | ❌ edge recorded, no flag |
| an external theorem's own hypotheses | ❌ never read |

The citation test is the best result in the audit. Given a paper whose
discussion says *"we do not use it"* and whose proof says *"By Lemma 1"*,
PCS produced exactly one explicit edge from the proof and one
**UNREVIEWED candidate** from the discussion. The three-layer separation
does what it claims.

The misattribution refusal is distinctive — most verification tooling has
no concept of *who wrote* a proof.

**And the move that gets past all of it:** `ASSUMPTION` sits in
`SELF_STANDING` alongside `DEFINITION`, `AXIOM` and `EXTERNAL_REFERENCE`,
so an unproved assumption is legitimately self-standing. A proof that
relabels its hard part as an assumption passes this audit clean. The
bookkeeping is correct; it is not a detector of that substitution.

---

## 6 · CAP-04 — three proofs, one output

| class | input | PCS output | verdict |
|---|---|---|---|
| **A** correct | sum of two even integers is even, with proof | statements 1, proofs 1 | NOT_ASSESSED |
| **B** hidden gap | the classic 2 = 1, dividing by a−b where a = b | statements 1, proofs 1 | NOT_ASSESSED |
| **C** numerics hold, claim false | *n²+n+41 is prime for all n ≥ 0*, "verified for n = 0…39" | statements 1, proofs 1 | NOT_ASSESSED |

Class C is false at **n = 40**: 40²+40+41 = 1681 = 41². SymPy found it in
milliseconds **when this audit called SymPy directly** — PCS has no
interface for it. `counterexample.mjs` exposes `searchZeros`, which
searches a σ/t rectangle for zeros of a complex function. There is no
counterexample search over the integers, so the search was written by hand
outside PCS.

For class B the audit harness matched the word *"gap"* — in my own label
`thm:gap`. **PCS detected nothing.** Recorded so it is not mistaken for
detection.

### Lean: BACKEND_NOT_AVAILABLE

`checkWithLean` returns `BACKEND_NOT_AVAILABLE`. `lean`, `lake` and `elan`
are all absent from this machine and `~/.elan` does not exist.

`PCS_OBSERVATORY/lean/PcsVerify/PauliB0.lean` is committed, and its own
comments describe a past compilation — *"took over seventeen minutes"*,
*"these paths were read off the installed .olean tree"*. **So Lean ran here
once. It cannot run here now, and that file's claims cannot be reproduced
in this environment.** Its vocabulary (`COMPILED`,
`THEOREM_KERNEL_CHECKED`, `PROOF_INCOMPLETE`, `EXTRA_AXIOMS`,
`PAPER_CORRESPONDENCE`) exists with nothing to produce it.

`proof-check.mjs` states the limit that would remain even with Lean
working: *"Tell you that the formal statement is the paper statement. That
correspondence is a human judgement and is the usual place a formalisation
goes wrong."*

---

## 7 · CAP-05 — an outsider really can reproduce it

Done, not described. A fresh anonymous clone into an empty directory:

```
git clone --depth 1 https://github.com/uranusastudio-design/Planetary-common-state.git
node --test *.test.mjs                                    → 184 / 184, nothing installed
node reproduce-rh001.mjs experiments/PCS-RH-001/original   → hashes MATCH, COMPLETE, 99 samples
```

| check | result |
|---|---|
| clone matches `origin/main` | ✅ `4122d921` |
| the three PCS-RH-001 material files present | ✅ all three |
| declared hashes match | ✅ `[true, true, true]` |
| test suite in the clean clone | ✅ **184 / 184**, Node only |
| main experiment agreement | ✅ `EXACT` on every row, `twoRoutesIdentical: true` |
| negative control | ✅ `EXACT` |
| 50-digit vs 70-digit cross-check | ✅ max difference **3.41 × 10⁻⁵³** |
| environment documented | ❌ no requirements file, no pinned SymPy, no pip line |

The third party's paper is **not** in the clone, by design; a reader
supplies their own copy and the locators point into it.

Each row carries the source of its declared scale, and
`referenceKindMeans` says it plainly: *"Two computations agreeing is
agreement, not proof, and the published value is itself a computation."*

**The clean environment also reproduced the CAP-02 false positive exactly.**
Reproducibility reproduces defects too. That is what it is for.

---

## 8 · Capability gaps

1. **🚨 The removable-singularity false positive.** Highest priority.
2. **No domain inference.** Every extracted formula is `UNSPECIFIED`, so the
   automatic pipeline always ends at `CONTRACT_REFUSED`.
3. **No statement semantics.** Statement text is withheld, so no comparison
   with an original proposition, no missing-condition detection, no
   quantifier check.
4. **No multi-step derivation.** Each check is one formula; nothing chains a
   conclusion into the next step's hypotheses.
5. **No whole-proof verdict.** `PROOF_VALIDITY` has only `NOT_ASSESSED`.
6. **No formal backend.** Lean absent; the committed `.lean` file's past
   compilation is not reproducible here.
7. **No general counterexample search.**
8. **No external-theorem hypothesis checking.**
9. **No illegal-generalization detection.**
10. **An unproved assumption is self-standing**, so a relabelled gap passes.
11. **No documented environment for the symbolic backend.**
12. **Weak inequality solving** — a false and a true inequality both
    `UNDECIDED`.

---

## 9 · The minimum technical update for full capability

Listed because the audit asked. **Nothing below is authorized, and nothing
below was done.**

1. **Fix the false positive first.** Before reporting
   `TRUE_ON_STATED_DOMAIN`, test the stated domain for points where either
   side is undefined.
2. **Infer a domain** from the conditions written beside a formula; keep
   `CONTRACT_REFUSED` when none can be read.
3. **Record statement text**, or a structured reading of it, so a
   proposition can be compared with a reference at all. *This reverses a
   deliberate decision and should be taken as a decision, not a patch.*
4. **A derivation-chain interface** — ordered steps, each conclusion
   becoming the next hypothesis, with a break reported where a step does
   not follow.
5. **A general counterexample search** over a declared index set, separate
   from `searchZeros`.
6. **Install and pin Lean and Mathlib**, and record a reproducible compile.
7. **A requirements file pinning SymPy**, so the backend is reproducible
   from an instruction rather than a guess.
8. **A node status for an assumption the paper's own argument needs
   proved**, distinct from one the paper is entitled to make.

Items 1, 2, 7 are defects and documentation. Items 3, 4, 5, 8 are new
capability. Item 6 is an environment decision. Only after 1–5 and 8 would
CAP-04 become a question about quality rather than about existence.

---

## 10 · Boundaries, unchanged

`RH` = `NOT_ESTABLISHED` · `GRH` = `NOT_ESTABLISHED` ·
`PROPOSITION_47_1` = `NOT_ESTABLISHED`

Nothing in this audit touched any of them, and nothing here is evidence
for or against them.

Machine-readable record:
`papers/pcs-mathematical-verification-capability-audit.json`
