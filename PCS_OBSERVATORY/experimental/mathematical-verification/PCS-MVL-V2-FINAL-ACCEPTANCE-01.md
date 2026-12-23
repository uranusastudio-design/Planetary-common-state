# PCS-MVL V2 · FINAL acceptance

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

**Date:** 2026-12-22 (Asia/Taipei)
**Head:** `1d82890c` · branch `feature/pcs-mvl-01` · **31 commits ahead of `origin/main`, none pushed**
**Values are computed and UNVALIDATED.** No independent human expert review.

---

## 0 · The headline, first

The capability plan names **one** test as the whole update's acceptance:

> **CAP-04** — The three control classes produce three different verdicts. This
> single test is the whole update's acceptance.

**It produces two. CAP-04 remains `PARTIALLY_DEMONSTRATED`.**

The plan projected `DEMONSTRATED_WITH_STATED_SCOPE` once U8 was complete. U8 is
complete and CAP-04 did not move, because the class the plan expected Lean to
settle is not the class that is still unsettled. Details in §2.4. Everything
else below should be read with that in front of it.

---

## 1 · FINAL-A · the verification chain

| Unit | Status | Commit |
| --- | --- | --- |
| U1 mathematical domain and operation legality | IMPLEMENTATION_FROZEN | — |
| U2 symbolic verification and exact counterexamples | IMPLEMENTATION_FROZEN | — |
| U3 mathematical semantic fidelity | REFROZEN_AFTER_CONTROLLED_REOPEN | `02260e37` |
| U4 source and computation evidence contract | IMPLEMENTATION_FROZEN | `2d9e81d5` |
| U5 multi-step proof and inference chains | IMPLEMENTATION_FROZEN | `5f86f850` |
| U6 general counterexample search | IMPLEMENTATION_FROZEN | `2ddecce1` |
| U7 assumptions and load-bearing theorems | IMPLEMENTATION_FROZEN | `187225dd` |
| U8 Lean formalization integration | IMPLEMENTATION_FROZEN | `1d82890c` |

Three controlled reopens of frozen modules happened, each documented with a
before-fix copy and a diff, none silent:

1. `semantic_fidelity.py` + `sympy_check.py` — the G-U5-08 root cause (`02260e37`).
2. `counterexample-search.test.mjs` — two timing-dependent tests (`161f3f62`).
3. `proof-check.mjs` — one factual claim about Lean that became false (`1d82890c`).

Frozen-module integrity at HEAD: `domain_analysis.py`, `sympy_check.py`,
`sympy-runner.mjs`, `execution_budget.py`, `semantic_fidelity.py`,
`counterexample.mjs`, `source-contract.mjs`, `execution-record.mjs`,
`verification-report.mjs`, `paper-registry.mjs` — all byte-identical to their
freeze baselines.

### Baseline divergence, recorded not overwritten

The master directive states a baseline of HEAD `a4da0be7`, U5 freeze on HOLD,
MVL 371/373, main 529/531, mutation 17/18. The repository was already past it.
Reason: four commits landed under the same authorization between the directive
being drafted and this work starting. The two failures it counts are the two
timing-dependent tests that `161f3f62` repaired. No baseline was rewritten and
no failure record was altered.

---

## 2 · FINAL-B · the five capability claims, re-audited

### 2.1 CAP-01 — `DEMONSTRATED_WITH_STATED_SCOPE`

Criterion: three statements differing only in a hypothesis, a quantifier, or a
domain produce three different readings; RH is distinguished from GRH.

Three different readings, yes: primitivity `true` / `false` / `true` and
quantifier `every` / `every` / `there exists` across the three cases. The
stated scope is narrow and must travel with the claim: `statementKinds: ["?"]`
and `formulaCount: 0` — the importer classified no statement kind and extracted
no formula from any of the three. What differs is two flags.

### 2.2 CAP-02 — `DEMONSTRATED` on two of three criteria, third NOT VERIFIED here

| Criterion | Result |
| --- | --- |
| zero false positives on the U1 control set | **met** |
| 4 of 4 false claims refuted with exact witnesses | **met** — witnesses at `x = -8`, `x = 1/2`, `x = -1`, and `x = 1` reported as `UNDEFINED_IN_STATED_DOMAIN` rather than false |
| the automatic extraction→check path reaches a verdict other than `CONTRACT_REFUSED` on at least one real formula | **NOT VERIFIED in this run** |

The automated path was observed **refusing**: extracted domain `UNSPECIFIED`,
`freeVariables: null`, `CONTRACT_REFUSED`. The refusal is correct — `sqrt(x²) = x`
is true on the non-negative reals and false at `x = −1`, so a checker given no
domain answers a different question. But the criterion asks whether the path
ever gets through, and the census says why it usually cannot: of **2869**
formulas extracted from the paper, **2802 have domain `UNSPECIFIED`** — 97.7%.
Only 67 carry a domain. Whether one of those 67 reaches a verdict was **not
measured**, because doing so needs the paper's LaTeX and this run did not keep
a copy. Stated as not measured rather than inferred either way.

### 2.3 CAP-03 — `DEMONSTRATED`

All nine controls as specified (U7, `187225dd`): (c) and (e) now fail the paper,
(a) (b) (d) bit-identical, (f) unchanged, and the three new controls raise no
false positive.

One correction to the historical probe is on the record: `run-cap03b.mjs`
decided (e) by `JSON.stringify(L).includes('GENERALIZ')`. U7's finding is named
`SCOPE_WIDENING`, so that grep reads **false with the widening sitting in the
report**. `run-cap03c.mjs` reads the field and records the old answer beside it.

### 2.4 CAP-04 — `PARTIALLY_DEMONSTRATED`

**This is the one that decides the update, and it does not pass.**

| Class | Verdict by capability | Verdict if a grep counted |
| --- | --- | --- |
| A — a correct short proof | `NO_FINDING` | `NO_FINDING` |
| B — a hidden logical gap | **`NO_FINDING`** | `GREP:Dividing` |
| C — numerics hold, claim false | `U6:CONFIRMED_COUNTEREXAMPLE` | same |
| | **2 of 3 distinct** | 3 of 3 |

**Two findings, and the second is worse than the first.**

**The committed probe was measuring itself.** `capability-audit/run-cap04.mjs`
decided whether a gap was detected with
`JSON.stringify(a).match(/gap|divide|zero|invalid/i)`, and class B's theorem was
labelled `\label{thm:gap}`. The grep matched the word "gap" in the label the
probe itself had written. CAP-04 has therefore been recording, as evidence of a
capability, a string match on its own fixture name. That probe also calls
`analyse()` and nothing else: U5, U6 and U7 did not exist when it was written
and it still does not call them.

**With a neutral label and the real capabilities called, A and B are
indistinguishable.** Class B's gap is a division by `a − b` where the theorem's
own hypothesis is `a = b`. It sits inside proof prose. Nothing in PCS reads
proof prose for domain violations — U1 and U3 analyse a *stated formula* against
a *stated domain*, and class B states no formula. The grep that appears to
separate B matches the verb "Dividing" and would find nothing in a proof that
said "cancelling the common factor". **It separates a verb, not a gap**, and
counting it would let the update's single acceptance test pass on an author's
choice of wording.

Class C is a genuine advance: the audit had CAP-04 at zero, and U6 now returns
`CONFIRMED_COUNTEREXAMPLE` at **n = 40**, with `1681 = 41 × 41` recomputed in
integer arithmetic through PCS's own interface.

U7's scope reader did **not** catch class C. The proof says "Verified for
n = 0, 1, …, 39", which carries no quantifier the reader recognises, so it read
`NOT_ESTABLISHED`. That is within U7's declared limitation and is a concrete,
fixable gap rather than a surprise.

### 2.5 CAP-05 — `DEMONSTRATED`

| Criterion | Result |
| --- | --- |
| clean anonymous clone | **met** — `git archive HEAD` into an empty directory, full tree |
| 184+ tests pass | **met** — **439 / 439, zero failures** |
| PCS-RH-001 reproduces hash-identical | **met** — "a live re-run of the committed materials matches the stored record" |
| the U1 control set passes | **met** |

Run in 170 s at load average 18.53 falling to 7.15. It passed *under load*,
which is worth more than a quiet pass.

**A first attempt was invalid and is reported as invalid.** It extracted only
`PCS_OBSERVATORY/experimental/mathematical-verification` and
`PCS_OBSERVATORY/lean`, and 20 tests failed. Every one was the extraction being
too narrow — `complex.mjs` imports
`experimental/pcs-4d-layered-viewer/geometric-evolution/expression.mjs`, and
several tests read the Observatory page, the README and the issue templates.
None was a reproducibility defect. The run was redone with the whole tree.

---

## 3 · FINAL-C · the paper reviews

### PCS-RH-001 (arXiv:2611.38136v2)

| | |
| --- | --- |
| review scope | 27 statements reachable from `thm:rh` under L1 explicit reference |
| **read** | **4** |
| **not read** | **23** |

The ledger states what the denominator is and refuses to let it be mistaken for
the paper: *"A reference is not a dependency, so this denominator is a property
of the parsing rules; it is not 'the paper'."*

Four of twenty-seven. That is the honest state of PCS's review of the one paper
it has registered.

### Navier–Stokes

**There is no Navier–Stokes paper in this repository.** A case-insensitive
search of the committed tree returns zero mentions. FINAL-C's second half has
nothing to act on. Recorded as absent rather than attempted.

---

## 4 · FINAL-D · public input channels

G-U5-08 was the route by which a non-relation claim produced
`Statement(None, None, None)`, whose empty symbol set was read as
`CLAIM_HAS_NO_FREE_VARIABLE`, which the verdict gate read as "a closed
statement" and **decided**.

17 inputs probed along that route — eleven connective forms (infix `>>`, `&`,
`|`, `~`; applied `And`, `Or`, `Implies`, `Xor`, `ITE`; nested inside `Eq`), a
bare symbol, a bare number, a bare expression, the empty string, and the
Boolean literals.

**Decided: 0.**

| Form | Status | Basis |
| --- | --- | --- |
| every connective form (11) | `SEMANTICS_NOT_ESTABLISHED` | `LOGICAL_CONNECTIVE_NOT_SUPPORTED` |
| bare symbol / number / expression | `UNDECIDED` | `SOLVER_NOT_APPLICABLE` |
| empty, `True`, `False` | `SEMANTICS_NOT_ESTABLISHED` | `UNREADABLE` |

This probes the forms G-U5-08 travelled by. **It does not enumerate every string
a person could type, and absence of a bypass in this set is not a proof that
none exists.**

---

## 5 · FINAL-E · security, privacy, licensing

| Check | Result |
| --- | --- |
| restricted paper text in the committed tree | **none**. The only tracked `.tex` is `PCS_OBSERVATORY/primitive-specs-raw/16-boundary-region-spec.tex`, PCS's own spec |
| the canary `PCS-RESTRICTED-CANARY-7f3a21` | present only as PCS's **own sentinel**, asserted *absent* from any publishable view (`contract-integrity.test.mjs` P1-A) |
| `redistributionByPcs` for arXiv:2611.38136v2 | `NOT_AUTHORIZED`, unchanged |
| the derived `layers.json` | `textWithheld` — character ranges and a source hash only, so a reader opens the same place in their own legally obtained copy |
| licence recorded | arXiv perpetual non-exclusive licence 1.0, verified from the abstract page, read 2026-12-19 |
| formula census | counts only; the extracted LaTeX is the author's and is not published |
| `.lake/` (7.2 GB) | gitignored, not committed |

The paper's source was re-downloaded during U7 to rebuild `layers.json` and was
deleted afterwards. The derived artifact still withholds the text. No paper text
entered the repository at any point.

---

## 6 · FINAL-F · independent reproduction

**439 / 439 from a clean extraction of `1d82890c`**, detailed in §2.5.

### An open defect that reproduction surfaced

`PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-03.md` (G-U7-01). The same suite
scored **420 / 422 at load 32.78** during U7, two SymPy stages running past
their budgets:

| Load | Wall clock | Result |
| --- | --- | --- |
| 3.78 | — | 422 / 422 |
| **32.78** | ~15 min | **420 / 422** |
| 3.69 | 92.6 s | 422 / 422 |
| 18.53 (clean extraction) | 170 s | 439 / 439 |

`BUDGET_EXHAUSTED` is the engine correctly refusing to assert what it could not
compute; the tests assert the completed verdict. **Not repaired.** Both runs are
kept with their load averages, no assertion was relaxed, and no failure was
skipped. The earlier repair (`161f3f62`) fixed the two cases that were known,
**not the class** — nothing establishes which of the remaining tests are
load-sensitive. A pass rate quoted without the load it was measured at is not a
reproducible number.

---

## 7 · Release gate

| Gate | Verdict |
| --- | --- |
| every unit frozen with an acceptance document and evidence | **PASS** |
| frozen modules byte-identical to their baselines | **PASS** |
| mutation rounds, all units | **PASS** — U6 12/12, U7 16/16, U8 13/13, U3 reopen 4/4, repair 6/6 |
| 102 historical controls | **PASS** — zero substantive differences in all eight families |
| clean-extraction reproduction | **PASS** — 439/439 |
| public input channel free of the G-U5-08 route | **PASS** on 17 probed forms |
| licensing and restricted-text | **PASS** |
| **CAP-04, the stated single acceptance test** | **FAIL — 2 of 3** |
| CAP-02 third criterion | **NOT VERIFIED** |
| G-U7-01 timing dependency | **OPEN** |
| capability-plan U8 step 4 (a submitted claim in Lean, correspondence certified) | **NOT DONE** |

**RELEASE_CANDIDATE: NOT RECOMMENDED for a capability claim.** The engineering
is in order — frozen, tested, reproducible, evidenced. The capability claim the
plan set as its own bar is not met, and three of the items above are open or
unmeasured. Shipping it as `DEMONSTRATED` would be exactly the misreport §2.2 of
the directive forbids.

What it **is** fit for: an honest statement that PCS can now hold a paper's
dependency structure, refuse what it cannot read, find a general counterexample
over a declared index set with an exact witness, and run a Lean kernel check —
each with a stated scope and each with its limits written beside it.

---

## 8 · What this whole layer does not establish

1. **No proof has been verified.** A clean audit means the bookkeeping of an
   argument is consistent.
2. **Nothing here says anything about any Millennium Prize problem.** The five
   Lean theorems are the qubit Pauli identities, written by this laboratory,
   about 2×2 complex matrices.
3. **Layer 5 — that a formal statement means the research statement — is
   `NOT_ESTABLISHED` everywhere.** It is a human judgement and the usual place a
   formalisation goes wrong.
4. **The scope reader read 13 of 80 statements** on the one registered paper and
   compared 1 of 45 dependencies.
5. **PCS has read 4 of 27 statements** of that paper.
6. **A test pass rate is a test pass rate.** 439/439 is not a percentage of
   mathematical verification capability.
7. **AI review is not independent human expert review.** Nothing in this
   repository has had the latter.
8. **Formal-proof code existing is not a formal proof completed.**
