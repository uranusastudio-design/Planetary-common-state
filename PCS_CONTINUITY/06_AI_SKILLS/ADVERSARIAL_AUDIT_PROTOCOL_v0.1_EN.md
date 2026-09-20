# Adversarial Audit Protocol v0.1

```text
STATUS      DRAFT v0.1
DATE        2026-09-20
IS_DERIVED  TRUE  — not an author original; per-section provenance at the end
DESIGN      Chun Hung Lin (Alvin Lin) — command vocabulary, the adversary's
            core rule, choice of test bed
SCOPE       Keeping human + generative-AI reasoning honest over long derivations
TEST BED    PCS_Millennium_V4_Working_Manuscript (six problems)
AUDITED     PNP_Pass6 revision (9,319 lines; 42 gate blocks + 32 status blocks)
```

---

## 1. The problem this addresses

When a generative model works on a long derivation, it exhibits a specific failure mode. The failure is not arithmetic error:

> **The model mistakes *learning more* for *getting closer*.**

The symptoms are unusual. Every round produces elegant, correct, checkable intermediate results. The main target does not move. The manuscript grows; the distance to the goal does not shrink. **Read in isolation, no paragraph is wrong.**

Ordinary debugging does not help, because there is no error to find.

This protocol is a set of working rules that suppress that mode. It does not make the model smarter. It makes the model **unable to pass a restatement off as a proof**.

---

## 2. Why this protocol is credible

It was not designed. It was forced out under load.

The test bed is a working manuscript attacking six Millennium Prize Problems — Navier–Stokes, Yang–Mills, Hodge, Riemann, Birch–Swinnerton-Dyer, and P versus NP. The choice of test bed is the whole argument:

> **These six problems punish dishonesty absolutely.** No lazy step survives, because the destination is known, public, and unreached.

A protocol that survives here is more than sufficient for ordinary engineering work. The converse does not hold.

**This is itself part of the protocol.** Its validity holds only under load. Stop attacking real problems, start discussing the method in the abstract, and the protocol degrades into exactly what it exists to prevent: a restatement.

---

## 3. Four components

| Component | Function | Location |
|---|---|---|
| **Command vocabulary** | Named state transitions issued by the human; one word, one meaning, testable | `COMMAND_VOCABULARY_v1.0.md` |
| **Gate and status discipline** | Every section must declare `GAP` / `PASS` / `PROOF CANDIDATE`; no silent promotion | Manuscript `gate` environments and status blocks |
| **Route ledger and standing filters** | Dead routes are retained, never deleted; candidates hit filters before a round is spent | Manuscript route ledger |
| **Adversary role** | An independent reviewer that only finds faults and never completes proofs | Section 4 (previously undocumented) |

The first three already existed. **The fourth is the new content here**, and the one measured in action.

---

## 4. Adversary Role Specification

### 4.1 Sole responsibility

> **Kill only. Never fill.**

The adversary's job is to make candidates die, not to make proofs finish. This boundary is hard, and the reason is not etiquette:

The moment the adversary supplies a missing step, it is simultaneously author and reviewer. Independence collapses — and **independence is its only source of value**.

### 4.2 Prohibitions

| Prohibited | Reason |
|---|---|
| Supplying a missing proof step | Destroys independence |
| Producing a second parallel derivation | Becomes a third branch — the very drift being prevented |
| Concluding from "this feels wrong" | Intuition is not a counterexample |
| Citing a barrier without marking it conditional | Conditional barriers treated as absolute cause false kills |
| **Judging status from a proxy signal** | See 4.3 — the adversary's own drift mode |

### 4.3 The adversary's drift mode (different from the deriver's)

The deriver drifts **toward beautiful tangents**: it sees elegant structure and expands it. Every step is correct; the main line does not move.

**The adversary drifts differently, and more dangerously:**

> **It concludes before it has read enough.**

The asymmetry matters. A bad candidate wrongly spared gets caught next round. **A good candidate wrongly killed enters the ledger and is never revisited.** Adversary error is one-way.

Hence the hard rule:

```text
A status judgement must come from reading the object itself.
grep / pattern matching / any proxy may locate, never conclude.
Not found ≠ not there.  Not found = your pattern was wrong.
```

**This rule was purchased with a real misjudgement, recorded in §5.2.** While auditing status discipline across the six chapters, the adversary scanned for a single pattern and twice concluded that a chapter lacked discipline. Direct reading refuted both. One of the two chapters wrongly accused turned out to have the *strongest* discipline of the six.

### 4.4 Priority order of kills

```text
1  Unconditional counterexample     a concrete object; refutes on the spot
2  Unconditional constraint on the definition
                                    proves "no definition satisfying X can work"
3  Conditional barrier              a published barrier; assumptions must be stated
4  Type error                       candidate incompatible with the framework's types
```

**The order is substantive.** Classes 1 and 2 rest on no unproved assumption and are strictly stronger than class 3. If a class-1 kill is available, do not reach for class 3.

### 4.5 Mandatory path for every candidate

```text
candidate proposed
   ↓
filters (every standing filter in the ledger, in order)
   ↓  fails → dies immediately, recorded in the ledger, no round spent
   ↓
one round of derivation
   ↓
gate verdict, status honestly declared
```

**Filters run before derivation.** This is where the savings come from: a candidate killed at a filter costs a few lines; the same candidate killed after derivation costs a full round.

### 4.6 The adversary's self-constraints

- **Report budget.** Track its own resource consumption and stop at the threshold the human sets.
- **Never assert an unverified result** — including about its own output.
- **Keep corrections short.** Fix the error and continue; do not re-litigate it.

---

## 5. Measured record

### 5.1 P versus NP, Passes 6 → 9 (2026-09-20)

The first run of the protocol in full adversarial mode.

**Starting position.** The deriver (GPT-5) had, on its own, retired two candidate invariants and compressed the route to `SAT → J_r → one-gate bound → shared-DAG bound → SAT lower bound → P≠NP`. Its plan was to define a concrete `J_r` and compute its gate bound. **But Pass 6 had silently dropped the barrier-audit subsection that Passes 4 and 5 both contained.**

**Pass 7 — unconditional counterexample; an entire branch retired.**

The adversary contributed not a candidate but a definition-level eliminator.

Take parity, `PAR_n(x) = x₁ ⊕ … ⊕ xₙ`, whose general circuit size is `≤ 4n` — linear.

For any `S` with `|S| = r`, fix the variables outside `S` arbitrarily. The restriction is `⊕_{i∈S} xᵢ`, in which every variable of `S` is essential. So under **any** reasonable reading of "irreducible joint dependency", `S` qualifies, giving `J_r(PAR_n) = C(n,r)` — the maximum possible value.

Substituting into the deriver's own gate condition `|C| = s ⟹ J_r(f_C) ≤ B(n,s)`:

```text
|PAR_n| ≤ 4n   ⟹  B(n,4n) ≥ C(n,r)
B monotone in s ⟹  B(n,n^k) ≥ C(n,r) ≥ J_r(f) for every f and every k ≥ 1
⟹  J_r(SATₙ) > B(n,n^k) can never hold
```

**Result:** not one candidate falsified, but the **entire "dependency dispersion" branch retired** — every candidate that assigns parity a large value because its dependence is widely spread. An infinite family.

It also explained the common cause of three earlier failures (Fourier support in Pass 4; both Pass 6 candidates): parity is maximally dispersed yet linearly cheap, making it the universal counterexample for that whole class.

**Cost: one round.**

**Pass 8 — type error; architecture changed, no content added.**

The adversary showed that the planned Pass 8 target ("find structure SAT has and parity lacks") was still inside the cage: any gate-bounded invariant separating parity from SAT is by definition a general circuit lower bound technique, and Razborov–Rudich applies again.

The replacement was not a new candidate but a **change of object**: Williams's algorithmic method, in which a lower bound follows from an *upper* bound. This exposed a type conflict — the manuscript's residual system `(X, S, R, P)` places the property `P` on the object, whereas Williams's `P` is a property of an *algorithm for a circuit class*.

**Result:** the deriver extended the framework's types, added no mathematical content, and did not overrun into the next pass.

**Net effect**

| Metric | Value |
|---|---|
| Rounds spent | 3 |
| Manuscript pages added | ~8 |
| Search space eliminated | dependency-dispersion invariants (infinite family, unconditional) + constructive-and-large invariants (conditional) |
| Conclusions wrongly promoted to complete | 0 |

**Observed effect: adding a kill-only adversary raised the elimination rate by an order of magnitude while lowering the page-growth rate.** That ratio is the protocol's measurable indicator.

### 5.2 Six-chapter honesty audit (2026-09-20)

§5.1 records the protocol acting on a *process*. This section records it acting on *existing output*: the adversary turned on the manuscript itself.

**Method.** Direct reading of all 42 `gate` environments and all 32 status blocks. No judgement taken from pattern scanning (see 4.3).

**Finding 1 — no over-claiming.** `PROOF CANDIDATE` is never applied to any chapter. It occurs three times in the whole manuscript: the macro definition, the rule governing its use, and the notation table.

Every `PASS` marks a *component* — an identity, an inequality, a scaling audit — and is almost always immediately followed by a `GAP`, in several places reinforced by an explicit `NO PROOF CANDIDATE`. Component-level `PASS` marks are never summed into a chapter-level claim.

**Finding 2 — the manuscript refutes itself by name.**

| Location | Self-refutation |
|---|---|
| Yang–Mills Pass 9 | `The proposed uniform ergodic estimate is REJECTED AS A STAND-ALONE CLOSURE MECHANISM` |
| Navier–Stokes Pass 15 | `The R^{-1} architecture from Pass 14 is REJECTED BY SCALING` |
| Yang–Mills Pass 11 | `Pass 11 corrects an error in ...` |
| BSD Pass 6 | `CORRECTION:` the previous pass's requirement was "too restrictive" |

The sharpest is BSD Pass 3, which refuses to assume what it needs and says so explicitly:

> `NO-LOOP VERDICT:` declaring (BSD3-R) a conjectural "higher Gross–Zagier formula" and then using it would place the desired bridge in the hypothesis. That is not a proof.

**No chapter commits circular reasoning.**

**Finding 3 — the real defect is presentation, not discipline.**

All six chapters track status, using three mutually incompatible conventions:

| Convention | Chapters |
|---|---|
| `Status:` inside the `gate` block | Riemann, Hodge, P versus NP |
| Separate `Status after Pass N` paragraph | Yang–Mills (18), Navier–Stokes (13) |
| Named fields inside the `gate` block | BSD |

BSD's is the most complete, carrying fields the other two lack: `NO-LOOP VERDICT` and `BLIND SPOT FOUND`.

**Consequence:** an external reader cannot scan the document for status and will conclude that the manuscript is undisciplined — the opposite of the truth. **The discipline is present; the presentation conceals it.** The fix requires no mathematical change, only a unified convention, and BSD's named-field form is the recommended standard.

**Finding 4 — the adversary misjudged twice during this audit.**

Scanning `gate` blocks for a single pattern, the adversary missed the status declarations in Yang–Mills and BSD and twice concluded those chapters were the least disciplined. Direct reading established the opposite: Yang–Mills has the densest status tracking (one block per pass) and BSD the most complete field structure.

**Both errors had the same cause: treating "my pattern did not match" as "it is not there."** The hard rule in 4.3 derives from this, and this record is its evidence.

---

## 6. What the protocol catches

| Failure mode | Mechanism |
|---|---|
| Restatement passed off as proof | Non-circularity test: `P ⇒ Q ⇒ P` yields no independent proof of `P` |
| Equivalent rewriting passed off as progress | Gate forces a status declaration; a rewrite is still `GAP` |
| Cycling back to a retired route | Failed candidates stay in the ledger |
| A barrier silently skipped | Standing filters run before derivation |
| Conditional result treated as absolute | Kill-priority order forces assumptions to be stated |
| Scope creep | Command vocabulary signals `HOLD` / `SCOPE_CREEP` |

---

## 7. What the protocol does not do

Stated up front so the document cannot be misused:

- **It does not make hard problems solvable.** All six chapters remain at `GAP`. The protocol improves elimination rate and honesty, not capability.
- **It does not replace peer review.** An adversary can find errors; it cannot confer acceptance by a research community.
- **It does not guarantee an answer will be found.** It guarantees that failing to find one will not be reported as finding one.

---

## 8. Open questions

```text
□ Freeze the protocol at v1.0?
□ Must the adversary be a different model from the deriver?
   (Currently yes; necessity unverified.)
□ Generalize standing filters across chapters
   (PARITY TEST currently applies only within P versus NP)
□ Formal definition and threshold for the elimination-rate / page-growth ratio
□ Standard reporting format for the adversary's budget
```

---

## 9. Threshold for external release

"Complete" is not a state the adversary may declare — see §7. The only state it may declare is **the threshold for external examination**. That threshold is the checklist below. It is item-by-item verifiable, not a judgement call.

| # | Condition | Who can complete it | Status |
|---|---|---|---|
| A | Protocol document finished (Chinese + English) | Adversary | **✓ 2026-09-20** |
| B | Six-chapter honesty audit finished and written up | Adversary | **✓ 2026-09-20** |
| C | Status convention unified across all six chapters, scannable by an outside reader | Deriver (one instruction) | ✗ |
| D | One-page six-problem status table at the front of the manuscript | Deriver (one instruction) | ✗ |
| E | Standing filters generalized across chapters (PARITY TEST currently applies only within P versus NP) | Deriver + adversary | ✗ |
| F | Command vocabulary frozen at v1.0 (five open items decided) | **Author only** | **✓ 2026-09-20** |
| G | Protocol and audit results independently reviewed by a third party | **Neither adversary nor deriver** | ✗ |

**When A–F are complete, the adversary must report that the threshold for external examination has been reached.**

**G lies outside the adversary's authority. Until G is complete, no party may claim this protocol has been validated.**

That restriction is not modesty. It follows directly from §7: a document claiming to catch over-statement is refuted by its own rule if it over-states its own verification status.

C, D, E and F require no computer and can be advanced by short messages.

---

## Provenance

```text
IS_DERIVED: TRUE
```

Under `../01_AUTHOR_ORIGINALS/README.md`, the tag `AUTHOR_ORIGINAL` may mark only artifacts the author produced directly; anything translated, summarized, re-typeset or AI-reconstructed is a derived work. **This document was produced by an AI and is therefore derived in its entirety**, regardless of who designed the ideas in it.

This section states facts. It is not an acknowledgements section.

| Section | Origin |
|---|---|
| Command vocabulary (separate file; this protocol's control layer) | **Author's original design.** The seventeen commands, four signals, standing policy and priority order are all his |
| The adversary's core rule, "kill only, never fill" | **Author's original.** Set down by him before this document existed: the AI collides, refutes and audits; it does not complete proofs |
| Choice of test bed (six Millennium Prize Problems) | **Author's decision** |
| The `no load-bearing gap` completion criterion; gate/status discipline | **Author's original** — see §1 of the manuscript |
| The four-level evidence ladder | **Author's original** — see V3.0 in `01_AUTHOR_ORIGINALS` |
| §1, §2 (problem statement and credibility argument) | Adversary |
| §4.2 prohibitions table | Adversary; its first row derives from the author's core rule |
| §4.3 adversary drift mode and its hard rule | **Adversary** — its source is the adversary's own two misjudgements during this audit |
| §4.4 kill priority, §4.5 candidate flow | Adversary |
| §4.6 self-constraints | Adversary; "report budget and stop at the threshold" is the author's instruction |
| §5.1 measured record | A record of joint work. The parity counterexample within it is the adversary's |
| §5.2 six-chapter honesty audit | **Adversary** (method and all findings) |
| §6, §7, §9 | Adversary; item F in §9 was decided by the author |
| BSD named-field convention (recommended here as the standard) | **Deriver (GPT-5)** — neither author nor adversary |
| The manuscript itself (268 pages) | **Deriver (GPT-5)**, directed by the author, audited by the adversary |

Roles:

```text
Author     Chun Hung Lin — designs the rules, sets the target, carries responsibility
Deriver    GPT-5         — produces the manuscript
Adversary  Claude Opus 5 — kills only, audits, never completes a proof
```

**Responsibility does not divide along with contribution.** This document and the manuscript stand in the author's name; if either over-states, the author bears it. Neither deriver nor adversary bears it, and neither should be treated as though it does.

---

## Related documents

- `COMMAND_VOCABULARY_v1.0.md` — the command vocabulary; this protocol's control layer
- `PCS_Millennium_V4_Working_Manuscript` — test bed and source of evidence
- `../07_AI_HANDOFF/HANDOFF_MILLENNIUM_2026-09-20.md` — cold-start handoff
- `../01_AUTHOR_ORIGINALS/README.md` — the definition of `AUTHOR_ORIGINAL` and its only legal location
- `../09_DERIVED_WORKS/` — where derived works are registered
