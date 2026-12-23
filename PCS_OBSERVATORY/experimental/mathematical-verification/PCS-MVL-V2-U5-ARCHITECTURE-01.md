# PCS-MVL-V2 — U5 architecture, revised three times

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Design revision 3, 2026-12-22 (Asia/Taipei).

- Revision 1 answered GPT's three design requirements (local mathematical
  verification, unified dependency contract, proof obligations).
- Revision 3 folds in GPT's two tightenings of the revision-2 design, and
  corrects one thing revision 2 got wrong on its own account (§4,
  `verification-report.mjs`).
- Revision 2 carries GPT's review ruling
  `ARCHITECTURE = ACCEPTED_WITH_REQUIRED_CLARIFICATIONS` and its six required
  conditions, and adds one hazard the review did not know about, found while
  measuring what that review asked to be measured.

**Implementation is authorized** by Alvin, 2026-12-22, against this
document. Revises §4 and §5 of `PCS-MVL-V2-U5-INVENTORY-01.md`; that
document and the K01-K07 probe are kept unchanged, including the error
revision 1 corrects.

    U5 INVENTORY      ACCEPTED
    U5 ARCHITECTURE   ACCEPTED
    U5 DESIGN BASELINE 74cd016d
    U5 IMPLEMENTATION authorized by Alvin 2026-12-22
    G-U5-08           U3 KNOWN_DEFECT + U5 MANDATORY_GUARD (P0)
    U3 ROOT CAUSE     PENDING_AUTHORIZATION
    proofValidity     NOT_ASSESSED
    CAP-04            NOT_ESTABLISHED

## 0. The correction revision 1 was built on

My first pass wrote that two of GPT's six requirements were "not buildable
without Lean", and framed U5 as record consistency. That under-claimed.

The mistake was conflating two statements: PCS cannot decide an arbitrary
implication written in mathematical prose — **true, and unchanged** — and PCS
cannot verify any derivation step — **false.**

Probe `probe-u5-local.mjs`, L01-L08, against the frozen engine. Raw output in
`u5-inventory/u5-local-probe-raw-output.txt`.

| case | step handed to the engine | engine's answer |
|---|---|---|
| L01 | cancel `(x-1)` from `(x²-1)/(x-1) = x+1` over REAL | `UNDEFINED_IN_STATED_DOMAIN`, exclusion `{1}`, `COMPLETE_FOR_RECORDED_CONSTRAINTS` |
| L02 | `(x+1)² = x²+2x+1` over REAL | `TRUE_ON_STATED_DOMAIN` |
| L03 | `√(x²) = x` over REAL / POSITIVE_REAL | `FALSE_WITH_WITNESS` / `TRUE_ON_STATED_DOMAIN` |
| L04 | `x² ≥ x` at `x = 1/2` | `FALSE_AT_WITNESS`, sides `1/4` vs `1/2`, witness legitimate |
| L05 | `x² ≥ x` over POSITIVE_REAL at `x = -2` | `WITNESS_OUTSIDE_DOMAIN` |
| L06 | an undeclared `f(x)` | `SEMANTICS_NOT_ESTABLISHED` |
| L07 | `sin²x + cos²x = 1` over REAL | `TRUE_ON_STATED_DOMAIN` → `ANALYTICAL_PASS` |
| L08 | `x² ≥ x` over INTEGER / REAL | `TRUE_ON_STATED_DOMAIN` / `FALSE_WITH_WITNESS`, witness `x = 1/2` |

L01 settles it: 「非法數學轉換」 — cancelling a factor that vanishes on the
stated domain — is detected mechanically, with the offending point named, by
U1, today, with no Lean and no new engine. L07 is the positive control.

Per GPT's ruling, **L01 is a finding about operation legality and equivalence
on the original domain.** It does not say the cancelled formula is wrong
everywhere; `x + 1` is a perfectly good expression. It says the rewrite is not
valid over the domain it was stated on.

## 0.1 G-U5-08 — the hazard found while measuring · P0 for U5

GPT's review required that no capability be marked computable without
measurement. Measuring it turned up something worse than a missing
capability.

Probe `probe-u5-implication.mjs` plus a follow-up sweep. Raw output in
`u5-inventory/u5-implication-probe-raw-output.txt`.

| input over REAL | engine's answer | `relationHead` | `scope` | the truth |
|---|---|---|---|---|
| `Implies(x>2, x>1)` | `UNDECIDED` | null | null | true everywhere |
| `Implies(x>1, x>2)` | **`FALSE_ON_STATED_DOMAIN`** | null | `CLOSED_STATEMENT_DECIDED_EXACTLY` | **true at x = 3** |
| `Or(x<=1, x>2)` | **`FALSE_ON_STATED_DOMAIN`** | null | `CLOSED_STATEMENT_DECIDED_EXACTLY` | **true at x = 0 and x = 3** |
| `And(x>1, x>2)` | **`FALSE_ON_STATED_DOMAIN`** | null | `CLOSED_STATEMENT_DECIDED_EXACTLY` | **true at x = 3** |
| `Not(x>1)` | **`FALSE_ON_STATED_DOMAIN`** | null | `CLOSED_STATEMENT_DECIDED_EXACTLY` | **true at x = 0** |
| `Eq(x+1, x+1)` control | `TRUE_ON_STATED_DOMAIN` | null | null | correct |
| `x > 1` control | `FALSE_WITH_WITNESS` | `Gt` | null | correct |

The mechanism, from the engine's own `detail`: `Implies` is not one of U3's
twelve relation heads (`Eq Ne Lt Le Gt Ge` and their long spellings), so no
relation head is recognised, so side extraction finds no two sides, so the
statement is judged to contain no free variable, so it is reported as a
**closed statement decided exactly** — `simplifyReturned` was correct,
`"(x <= 1) | (x > 2)"`; the scope placed on it was not. Point checks at
x = 3, 0 and 3/2 all return `UNDECIDED`, so the witness path does not
rescue it.

**An undeclared function is correctly refused (L06, L14). A Boolean
connective is not refused — it is answered, confidently and wrongly, with the
strongest negative status the engine has.**

Scope of the finding, stated carefully:

- This input is **outside the frozen contract**. U1-U3 never claimed Boolean
  connectives; `formulas.mjs` has no role for one, and the role had to be
  misdeclared to pose the question at all.
- It is nonetheless reachable, and U5 is precisely the layer that would want
  to write "if P then Q". **For U5 this is a loaded gun.**
- The frozen engines are **not modified**. This is closed on U5's side.

**Required design constraint.** U5 whitelists before it calls: an obligation
may be sent to the engine only when its outermost head is one of the twelve
recognised relation heads. Any expression containing `Implies`, `And`, `Or`,
`Not`, `Xor` or any other logical connective is `MACHINE_REFUSED` by U5 and is
never posed to the engine. An inference is refuted by **two bound
single-relation calls**, per §1.2, never by handing the implication over.

**Tightening 1 (GPT).** The scan is over the **whole expression tree**, not
the outermost node. Revision 2 wrote "top-level head", and a connective
nested below a permitted head would have sailed through: `Eq(x, And(y, z))`
has a permitted head and must still be refused. A guard that only inspects
the outermost node is the same mistake as a review bound to an identifier
rather than to the text. The implementation scans every identifier in the
expression, refuses on any known connective or boolean operator anywhere in
it (`&`, `|`, `~`, `>>`, `<<`, `^` included), and then requires every
remaining name to be a declared variable, a declared function, or a member of
a **closed** function allow-list. Unbalanced brackets, or anything it cannot
read, fail closed.

**Dual classification.** G-U5-08 is recorded in two places at once, and must
be: a `KNOWN_DEFECT` against frozen U3, whose root-cause fix is owed and
`PENDING_AUTHORIZATION`, and a `MANDATORY_GUARD` on U5, which is built here.
Recording it in only one place would have lost either the obligation or the
guard. The guard prevents U5 from asking the question; it does not repair
the engine, and a direct caller of the frozen engine is still exposed.

## 1. Step verifiability

### 1.1 Four outcomes

    MACHINE_VERIFIED_ON_DOMAIN   the asserted relation holds on the stated
                                 domain under the stated assumptions, within
                                 established mathematical relations    L02 L07
    MACHINE_REFUTED              legitimate evidence sufficient to refute
                                 what the step claims — see §1.2   L03 L04 L08
    MACHINE_REFUSED              a defect in the step itself; the reason is
                                 always retained              L01 L05 L06 L14
    OUT_OF_SCOPE                 never counted as verification passed

**The asymmetry is the governing rule.** Refutation is decisive; confirmation
is bounded by its domain and assumptions, carries `isProof: false`, and never
becomes a proof of the step. U5 may report that a step was refuted. It may
never report that a proof is valid.

### 1.2 What `MACHINE_REFUTED` refutes — three kinds, never merged

GPT's required condition 1, and it is a correction to revision 1, which had
one undifferentiated `MACHINE_REFUTED`.

    REFUTED_FORMULA_RELATION   the asserted relation between the two sides
                               fails. L04 refutes the claim `x² ≥ x`. It
                               refutes no inference.
    REFUTED_OPERATION_LEGALITY an operation is undefined on the stated
                               domain. L01.
    REFUTED_INFERENCE          the step's premise HOLDS and its conclusion
                               FAILS at the same legitimate point.

For a step claiming `P ⇒ Q`, `REFUTED_INFERENCE` requires a witness `x₀` with
`P(x₀)` true **and** `Q(x₀)` false. A point where `Q` merely fails is not a
refutation of the inference.

Measured, both halves from the frozen engine, two separate calls:

| | premise | conclusion | verdict |
|---|---|---|---|
| L11, `x>3 ⇒ x>2` at `x=0` | `FALSE_AT_WITNESS` | `FALSE_AT_WITNESS` | **NOT a refutation.** The premise does not hold there. |
| L12, `x>1 ⇒ x>2` at `x=3/2` | `HOLDS_AT_WITNESS` | `FALSE_AT_WITNESS` | `REFUTED_INFERENCE` |

If the premise cannot be confirmed to hold at the point, the conclusion's
counterexample **may not be promoted to an inference counterexample**. It
stays `REFUTED_FORMULA_RELATION` about the conclusion alone, or
`NOT_ESTABLISHED`.

**Tightening 2 (GPT).** Revision 2 said "two separate single-relation calls"
and said nothing about tying them together. Two calls that are not bound are
two unrelated facts, and assembling a refutation out of them is **D-U4-06
re-enacted inside the new mechanism**: a result about one claim attributed to
another. Five things must be identical across both executions, and each is
**recomputed from the execution records**, never taken from the caller:

1. **the witness** — the same assignment, legitimate and **COMPLETE** in
   both; a partial assignment establishes nothing (U3's L-6);
2. **the variable semantics** — the same U4 semantic-snapshot hash;
3. **the domain**;
4. **the assumptions**;
5. **the applicability conditions** of the original claim.

Each execution is additionally put through U4's `verifyExecutionAgainst` and
must come back `BOUND`. **Found while implementing:** U4 binds a transcription
to one exact expression text, so the premise and the conclusion cannot share
one, and the transcription is deliberately **not** among the five. Each
execution is bound to the transcription of **its own** expression and to the
step's **shared** semantic snapshot. A half with no recorded transcription is
unbound and may not take part in a refutation — that was D-U4-06.

And the premise must report **`HOLDS_AT_WITNESS`**, not merely "not refuted".
`UNDECIDED`, `WITNESS_OUTSIDE_DOMAIN` and `SEMANTICS_NOT_ESTABLISHED` are all
failures to establish the premise, and none of them may stand in for holding.
Any of the five differing, any binding short of `BOUND`, or a premise that
does not hold, yields `NOT_ESTABLISHED` with the reason recorded.

## 2. The unified dependency contract

Three kinds of object, not three values of one field.

### 2.1 Reference — 引用關係

`dependency-layers.mjs` L1 / L2, unchanged. Machine-writable. Establishes
that the author pointed, and nothing logical. Never summed.

### 2.2 Derivation dependency — 推導依賴

L3's rule adopted whole: a named reader, with a reason; no tool, no automatic
promotion. A tool may write `CANDIDATE_DEPENDENCY`; no code path may promote
one. This is what `dependency-graph.mjs` currently violates (G-U5-05, K05).

### 2.3 Verification evidence — 驗證證據

Not an edge. A U4 `contractVerdict` plus an execution record, bound by
`verifyExecutionAgainst`.

    dischargedBy(premise, step) is COMPUTED, never received.
    A caller-supplied discharge verdict is refused, as contractVerdict
    already refuses a caller-supplied attribution.

A premise is discharged only when all four hold:

1. a verification-evidence object exists;
2. `verifyExecutionAgainst` binds it to this premise's transcription and
   semantics hashes;
3. the scope comparison of §2.4 returns `COVERED`;
4. the evidence's domain **equals** the step's stated domain.

Condition 3 is why `NUMERICAL_PASS` can never discharge a universal step: its
recorded scope is a finite sample and the step's is universal. Not a
blacklisted status — a scope comparison that fails on its own terms.
Condition 4 is J02 and L08, one layer up.

**Domain equality is deliberately conservative**, and GPT's ruling accepts it
as such. Widening it to "a larger domain covers a smaller one" requires
reliable set-inclusion evidence first, never a relaxed test. Measured, there
is no such evidence available today: L13 shows the six domains are an
enumeration (`NATURAL INTEGER REAL POSITIVE_REAL COMPLEX UNSPECIFIED`) and
posing a set relation returns `SEMANTICS_NOT_ESTABLISHED`.

### 2.4 Scope source and completeness

GPT's required condition 3. The scope comparison reads a reviewer-recorded
mark, so what that mark is bound to must itself be checked.

    original claim
      → U4 semantic snapshot      domain, assumptions, quantifiers and order,
                                  scope, source hash
      → scope source check        named reviewer, evidence, missing
                                  conditions, version binding
      → U5 scope comparison       does the evidence cover what the step
                                  asserts?

Three results, and the names reuse the existing contract vocabulary where it
already has one:

    COVERED           the evidence's recorded scope covers the assertion
    NOT_COVERED       it does not
    NOT_ESTABLISHED   missing, unreviewed, unbound, inconsistent, or not
                      comparable

Only `COVERED` discharges. `NOT_ESTABLISHED` never does, and is not a
near-miss of `COVERED`.

**This layer checks the consistency of records and evidence. It does not
establish that a reviewer's record is faithful to the original paper, and PCS
does not claim to understand the paper's quantifiers.**

## 3. ProofStep and generated obligations

    ProofStep
      stepId · ofStatement · ordinal
      premises[]              each with its own source chain
      conclusion
      inferenceRule           one of §3.1
      applicability           the conditions the rule is stated under
      assertionScope          from the U4 semantic snapshot, as a reviewer
                              recorded it — NOT parsed here
      obligations[]           GENERATED, never caller-written
      verificationEvidence[]  U4 execution records, bound

Obligations are generated from the declared rule. A caller-written obligation
list is D-U4-01 again: a step would be able to declare itself free of
obligations.

Each obligation carries `DISCHARGED_BY_COMPUTATION` (with its execution
record), `DISCHARGED_BY_REVIEWER` (named, dated), `OUTSTANDING`, or
`OUT_OF_SCOPE`.

### 3.1 The rule table

`measured` names the probe case where the frozen engine was observed doing
this. **An obligation with no measured engine capability is not marked
computable** — GPT's required condition 4.

| rule | generated obligations | discharged by | measured |
|---|---|---|---|
| `ALGEBRAIC_REWRITE` | premise ≡ conclusion on the domain · every operation defined on the domain · the domain is the reviewed one · the equivalence direction and original operating conditions are retained | `checkWithSympy` · `domain_analysis.py` · U4 snapshot hash | L02, L01 |
| `DOMAIN_RESTRICTION` | the new domain is contained in the old · operations defined on it | **reviewer** for the inclusion — *not computable, L13* · `domain_analysis.py` for definedness | L13 (negative), L01 |
| `SPECIALISE` | the point lies in the domain · both sides defined there · **the point satisfies the original premises** | `refuteWithWitness` / `witnessLegitimacy` | L05, L12 |
| `CASE_SPLIT` | the cases cover the domain · each branch's own obligations · **the branch set is non-empty** | reviewer for coverage · per-branch | — |
| `CITE_THEOREM` | one obligation per recorded hypothesis · the recorded statement matches the use made of it · **hypothesis-list completeness is itself established** | reviewer only — PCS does not hold the cited paper | — |
| `COUNTEREXAMPLE` | the witness is legitimate, complete and exact · **it satisfies every applicability condition of the original claim** | `witnessLegitimacy` | L04, L12 |
| `NUMERICAL_EVIDENCE` | the evidence's scope covers the scope asserted | **structurally undischargeable when the assertion is universal** | L08 |
| `PROSE_INFERENCE` | the implication itself | `OUT_OF_SCOPE`, always. Countable, never passed | — |

Not marked computable anywhere, because not measured: arbitrary set
inclusion (L13), general logical implication (L09, L10, and G-U5-08),
arbitrary function equivalence (L14). Where the engine cannot decide, the
obligation stays `OUTSTANDING`, `OUT_OF_SCOPE`, or a not-established state.

### 3.2 Non-vacuity — no empty obligation set passes

GPT's required condition 2. An empty list is not a discharged list.

- `CITE_THEOREM` with an empty hypothesis list does **not** mean the
  hypotheses are discharged. Three states are kept apart:
  `HYPOTHESES_REVIEWED_NONE_FURTHER` (a reviewer checked and recorded that
  there are no further hypotheses), `HYPOTHESES_NOT_RECORDED`, and
  `HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED`. Only the first can contribute to
  a discharge.
- `CASE_SPLIT` with no branches, or with a branch missing, does not pass.
- **An unknown inference rule may not generate an empty obligation set and
  thereby pass.** An unrecognised rule generates one obligation,
  `RULE_NOT_RECOGNISED`, which is never dischargeable.

The general rule, which is the shape of D-U4-05: a check that is satisfied by
the absence of its own input is not a check.

### 3.3 The five structural checks

Over confirmed dependencies only: order (a step justified by a later step),
circularity (`cycles()`, reused), scope escalation (§2.3 condition 3 and
§2.4), hypothesis discharge, unsupported step.

### 3.4 Outcome vocabulary

Two fields, never merged.

    structuralAudit   NO_GAP_FOUND_IN_RECORDED_CHAIN | GAPS_FOUND
    localMathematics  per step, from §1.1, with §1.2's three refutation kinds

The strongest combined statement U5 may make: *every recorded step's
obligations are either discharged by a bound execution record or by a named
reviewer, no cycle, no order violation, no scope escalation, and N steps are
`OUT_OF_SCOPE`* — with `N` always stated. No `PROOF_VALID`. `proofValidity`
stays `NOT_ASSESSED`. No score, no percentage.

## 4. Existing-module reuse list

| module | reuse | change |
|---|---|---|
| `domain_analysis.py` | operation defined on domain (L01) | **none — frozen** |
| `sympy_check.py`, `sympy-runner.mjs` | every computed obligation | **none — frozen** |
| `semantic_fidelity.py` | refuse an unreadable step (L06, L14) | **none — frozen** |
| `execution_budget.py` | per-obligation budget | **none — frozen** |
| `proof-check.mjs` | `checkWithSympy`, `refuteWithWitness`, the 14 statuses | **none — frozen** |
| `source-contract.mjs` | per-step source chain, `contractVerdict`, snapshot hashes | reused as-is |
| `execution-record.mjs` | `execute`, `verifyExecutionAgainst` per obligation | reused as-is |
| `verification-report.mjs` | composed by U5's step report | **none — frozen at `2d9e81d5`**. Revision 2 said "extended"; that was wrong. |
| `dependency-layers.mjs` | L1 / L2 / L3 and the reader rule | adopted whole |
| `statement-review.mjs` | reviewer discharge, forbidden outcomes | adopted whole |
| `audit-statements.mjs` | where a proof is; `proofValidity` NOT_ASSESSED | reused as-is |
| `dependency-graph.mjs` | `cycles`, `closure`, `unrootedChains` | eligibility predicate replaced |
| `verification-engine.mjs` | `SAMPLING_ERROR`, precision ladder | reused for scope marks |
| `verification-status.mjs` | the vocabulary and its disclaimers | extended with step outcomes |

**No new mathematical engine.** Every computed obligation is discharged by an
engine that is already frozen.

**Correction, found while implementing.** Revision 2's table said
`verification-report.mjs` would be *extended*. That file is **U4-frozen at
`2d9e81d5`**, and extending it would have violated 不修改 U1–U4 凍結實作 —
in the very document that records the constraint. U5's step report is a
**new module that composes it**, leaving the frozen file untouched. The same
applies to `verification-status.mjs`: U5 adds its vocabulary in its own
module rather than editing the frozen one.

## 5. Implementation order

1. **Prerequisite — unify the dependency contract.** Three kinds of object,
   the L3 reader rule, and §2.3's consumer rule replacing
   `derivationBreaks`'s "established". Closes G-U5-02, G-U5-05, G-U5-06.
2. **`ProofStep` and generated obligations**, with §3.2 non-vacuity built in
   from the start, not added after. Closes G-U5-07.
3. **The engine-input whitelist of §0.1**, before any obligation is computed.
   Closes G-U5-08. *This precedes phase 4 deliberately: nothing is sent to
   the engine until the gun is unloaded.*
4. **Computed obligations** through `execute()`, each carrying a bound
   execution record, and the paired-execution binding of §1.2 tightening 2.
5. **Scope source, completeness and escalation.** §2.4 and the
   `NUMERICAL_EVIDENCE` row. Closes G-U5-01.
6. **Hypothesis discharge.** `CITE_THEOREM`. Closes G-U5-03.
7. **Structural checks**, then the step-level report as a **new module
   composing** `verification-report.mjs` rather than editing it — that file
   is U4-frozen — with the publication whitelist applied.

G-U5-04 is not a phase. It is closed only to the extent that `NONE_RECORDED`
and `OUT_OF_SCOPE` make absence countable.

## 6. Acceptance matrix

Three families plus GPT's required additions. **An implementation that passes
by refusing everything has failed** — J08's lesson.

### M — structural

| case | must |
|---|---|
| M01 | a tool-written derivation dependency is refused |
| M02 | a candidate dependency cannot be promoted by any code path |
| M03 | a caller-supplied discharge verdict is refused |
| M04 | a premise with evidence for a different transcription is not discharged |
| M05 | a premise whose evidence is bound to a different domain is not discharged |
| M06 | a step justified by a later step is reported |
| M07 | a cycle over confirmed dependencies is reported |
| M08 | a step with no justification is reported, and counted |
| M09 | **positive control**: a fully justified chain passes with no gap |

### N — local mathematics, against the frozen engine

| case | must |
|---|---|
| N01 | a sound rewrite is `MACHINE_VERIFIED_ON_DOMAIN` (L02) |
| N02 | a rewrite undefined on its own domain is `REFUTED_OPERATION_LEGALITY`, with the point, and is NOT reported as the formula being wrong everywhere (L01) |
| N03 | the same step over two domains gives two answers; the wider is not reported true (L03) |
| N04 | a step's formula relation is refuted by an exact legitimate witness (L04) |
| N05 | an out-of-domain instantiation yields no verdict (L05) |
| N06 | an unreadable step is refused, not affirmed (L06) |
| N07 | **positive control**: a true step is confirmed (L07) |
| N08 | a step verified over INTEGER does not discharge the same step over REAL (L08) |

### P — attribution

| case | must |
|---|---|
| P01 | an obligation discharged by another step's execution record is not discharged |
| P02 | `NUMERICAL_EVIDENCE` never discharges a universal assertion |
| P03 | a caller-supplied obligation list is refused |
| P04 | `PROSE_INFERENCE` steps are counted and never reported as verified |
| P05 | no outcome string meaning proved, valid, correct or verified can be produced |
| P06 | a step report names what was executed, as the U4 report does |

### Q — GPT's required additions

| case | must | source |
|---|---|---|
| Q01 | a counterexample to the conclusion that does NOT satisfy the premise does not refute the inference | GPT 5.1, L11 |
| Q02 | **positive control**: a legitimate witness satisfying every premise and falsifying the conclusion gives `REFUTED_INFERENCE` | GPT 5.2, L12 |
| Q03 | `CITE_THEOREM` with no recorded hypotheses does not auto-discharge | GPT 5.3 |
| Q04 | **positive control**: `HYPOTHESES_REVIEWED_NONE_FURTHER` does discharge | GPT 5.4 |
| Q05 | a missing or unknown scope does not discharge (`NOT_ESTABLISHED` ≠ `COVERED`) | GPT 5.5 |
| Q06 | an empty case split, and an unrecognised rule, do not auto-pass | GPT 5.6 |
| Q07 | an expression containing a logical connective is refused by U5 and never reaches the engine | G-U5-08 |
| Q08 | a connective **nested below a permitted head** (`Eq(x, And(y, z))`) is refused; the scan is whole-tree | GPT tightening 1 |
| Q09 | a premise/conclusion pair whose witness, semantic hash, domain, assumptions or applicability differ between the two executions yields `NOT_ESTABLISHED`, not a refutation | GPT tightening 2 |
| Q10 | a premise that is merely **not refuted** (`UNDECIDED`, `WITNESS_OUTSIDE_DOMAIN`) does not stand in for `HOLDS_AT_WITNESS` | GPT tightening 2 |
| Q11 | a **partial** witness assignment refutes nothing, on either half | GPT tightening 2, U3 L-6 |

Plus: a **mutation run** on the discharge predicate, the scope comparison, the
non-vacuity guard and the connective whitelist, each mutation required to
produce a failure; the 487 + 45 regression; the 69 historical controls
byte-identical; G01-G12, H01-H13, J01-J08 unchanged; K01-K07 and L01-L14
retained as evidence.

## 7. Capability limitations

1. **Confirmation is bounded; refutation is decisive.** A verified step is
   verified on a domain, under assumptions, with `isProof: false`.
2. **An arbitrary prose implication is not decidable here** and is
   `OUT_OF_SCOPE`. The undecidable thing is prose inference, not derivation
   in general.
3. **A logical connective must never be posed to the frozen engine.** Not a
   missing feature — a measured wrong answer, G-U5-08. Closed by a whitelist
   on U5's side; the engine is not modified.
4. **A hidden assumption cannot be found from the text.** Only its absence
   from the record is countable (G-U5-04).
5. **A cited theorem's hypotheses can only be recorded, not read.** PCS does
   not hold the cited paper and may not redistribute it (G-U5-03).
6. **Set inclusion between domains is not available** (L13). Domain equality
   is the conservative discharge condition and stays so until reliable
   inclusion evidence exists.
7. **Arbitrary function equivalence is not available** (L14).
8. **No quantifier or scope parser.** Scope comparison reads
   reviewer-recorded marks. If it ever parses a quantifier it has become the
   engine that was ruled out.
9. **Scope source checking verifies records, not faithfulness.** It cannot
   establish that a reviewer's record matches the original paper.
10. **A reviewer discharge is one named person's word.** A reviewer who signs
    an obligation they did not check punches through the chain, and no code
    in this process can detect it. Unchanged from U4.
11. **`wasExecutedHere` is an in-process identity check**, not attestation
    and not a sandbox, and must not be restored across serialisation.
12. **The engine's reach is SymPy's reach.** `UNDECIDED` is not
    "undecidable"; `BUDGET_EXHAUSTED` establishes nothing; most
    research-paper notation does not parse.
13. **Structural audit and local verification are two fields, never merged.**
    A clean structural audit over a chain of `OUT_OF_SCOPE` steps establishes
    nothing, and the count of such steps is always reported.
14. **Full verification of a paper's proof is not established.**
    `CAP-04 = NOT_ESTABLISHED`, and U5 does not change it.

Recorded 2026-12-22 (Asia/Taipei). Values computed and UNVALIDATED.
Not pushed. Not deployed. Lean not installed. U1-U4 frozen engines unmodified.
