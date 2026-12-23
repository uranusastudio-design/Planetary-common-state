# PCS-MVL-V2 — U5 capability inventory, gap analysis and architecture

> **Record of 2026-12-22.** Statuses and counts are those of that day. What is true now: `PCS-MVL-CURRENT-STATUS.md`.

Authorized by Alvin on 2026-12-22 (Asia/Taipei), on GPT's close-out ruling of
the same date. This is **the inventory only**. Nothing here is implemented.
U5 implementation needs its own authorization, separately.

Read at baseline `bf581234`, over the frozen U1-U4 implementation `2d9e81d5`.
No file was modified to produce this document. The probe described below
imports the existing modules and writes nothing.

## The one sentence this document exists to keep honest

U5 is asked whether each step of a proof follows from the last. **PCS has no
engine that can answer that question, and this inventory does not propose
building one.** Lean is the only tool in the plan that could, and it is not
installed. What U5 can honestly build is the bookkeeping that makes a missing
or illegitimate step *visible and countable* — and bookkeeping over what a
human reader recorded is not verification of the mathematics.

Anything in the design below that looks like proof checking is record
consistency. The distinction is U4's entire lesson, restated one layer up.

## 1. What already exists

| module | lines | what it actually does | U5 relevance |
|---|---|---|---|
| `proof-check.mjs` | 339 | SymPy decision over a stated domain, exact witnesses, 14 statuses, Lean contract-only | per-step symbolic check, where a step is a formula claim |
| `sympy-runner.mjs` / `sympy_check.py` | — | the live engine, budgeted, U1-U3 frozen | unchanged, reused as-is |
| `domain_analysis.py` | — | U1: is the operation defined here | unchanged, reused as-is |
| `semantic_fidelity.py` | — | U3: is the parsed object the stated claim | unchanged, reused as-is |
| `source-contract.mjs` | 974+ | U4: source → extraction → transcription → semantics → review → attribution | the per-step source chain, reused directly |
| `execution-record.mjs` | 294 | U4: what was actually handed to the engine, hashed | per-step execution binding, reused directly |
| `verification-report.mjs` | — | derives report status, refuses a caller's verdict | the step-level report, extended not replaced |
| `dependency-layers.mjs` | 208 | L1 / L2 / L3 reference graph; **L3 is not machine-writable** | the discipline U5 must inherit |
| `statement-review.mjs` | 128 | per-statement reading; no outcome means "correct" | the vocabulary U5 must inherit |
| `audit-statements.mjs` | 229 | locates a statement's proof; `proofValidity` always NOT_ASSESSED | tells U5 where a proof is, never what it says |
| `dependency-graph.mjs` | 201 | nodes, premise edges, `cycles`, `derivationBreaks`, `unrootedChains`, `missingPremises`, `closure` | **four of GPT's six requirements already exist in skeleton — and are mis-wired; see §3** |
| `verification-status.mjs` | 112 | the status vocabulary and what each does NOT establish | the source of the contradiction in §3, K01 |
| `verification-engine.mjs` | 142 | precision ladder, agreeing digits, error-source classification | the finite-sample boundary, already named |

Two things stand out from the survey.

**`dependency-graph.mjs` is the closest thing to U5 that already exists**, and
it predates every contract U1-U4 established. `grep` for its importers returns
`build-paper-manifest.mjs` and one test. It is NOT imported by
`verification-report.mjs` or `source-contract.mjs`. **The U4 evidence chain
and the derivation audit are two disconnected islands.**

**There is no representation of a proof STEP anywhere.** The smallest unit in
every module is a labelled statement. `statement-review.mjs` records one
outcome per statement, not per inference. This is the structural gap.

## 2. The probe

`probe-u5.mjs`, seven cases, read-only. Raw output in `u5-inventory/`.
Test strings are PCS's own (`PCS-TEST-BODY-ALPHA` … `ZETA`); no third-party
paper text was used.

## 3. Findings — demonstrated, not presumed

Per the standing rule that a binding must not be presumed to exist, each
finding below is a run, not a reading.

### G-U5-01 — a finite sample is counted as an established premise · P0

`derivationBreaks()` treats `NUMERICAL_PASS` as `established`. A theorem
depending on a lemma whose only evidence is a finite sample reports **no
derivation break**.

    K01  derivationBreaks: []
    K01  NUMERICAL_PASS doesNotEstablish: That the claim holds at unsampled
         points, or anywhere at all as a theorem.

The module's own vocabulary says the status establishes nothing as a theorem,
and the module that consumes it counts it as a discharged premise. This is
GPT's requirement 「是否將有限數值驗證錯誤推廣為無窮命題」, and it is not
merely absent — today it is wired the wrong way round.

### G-U5-02 — a premise status is a bare string with no evidence behind it · P0

    K02  node accepted: yes
    K02  evidence attached: []
    K02  derivationBreaks: []

A caller writes `verificationStatus: 'ANALYTICAL_PASS'` and the premise is
discharged. Nothing recomputes it, nothing ties it to an execution record, and
`evidence: []` is accepted. This is **D-U4-01 and D-U4-06 again**, surviving
in a module the U4 fix never reached because nothing imports it.

### G-U5-03 — a cited theorem is exempt from its own hypotheses · P0

    K03  derivationBreaks: []
    K03  missingPremises: []

`EXTERNAL_REFERENCE` is in `SELF_STANDING`, so a cited result needs no proof —
correct — but it is thereby also exempt from any condition check. Citing a
theorem about bounded operators to a claim about an unbounded one passes
silently. This is GPT's 「定理引用是否符合原始適用條件」, and the exemption
that makes citation legitimate is the same exemption that makes misuse
invisible.

### G-U5-04 — a hidden assumption cannot be detected, by construction · P1

    K04  missingPremises: []

`missingPremises()` filters the `conditions` list the caller supplied. An
assumption nobody wrote down is not in that list. **No mechanism can be built
here that finds an assumption from the text**, because that needs the semantic
reading PCS does not have. What U5 can do is make the absence auditable: a
step whose justification set is empty is recordable and countable. The gap is
real and partly unclosable; saying which part is the deliverable.

### G-U5-05 — two dependency models with opposite rules, both live · P0

    K05  dependency-graph.mjs DEPENDS_ON, no reviewer: ACCEPTED
    K05  dependency-layers.mjs L3, reviewer "tool":    NOT_A_READER

`dependency-layers.mjs` was built on a ruling: a tool may never write a
confirmed logical dependency. `dependency-graph.mjs` accepts `DEPENDS_ON` from
anyone, with no reviewer and no reason, and `derivationBreaks` then reasons
over those edges. The second module grants precisely what the first forbids.
Reconciling them is a **prerequisite to U5, not a part of it** — U5 must not
be built on top of two contradictory graphs.

### G-U5-06 — having premises of its own excuses an unverified premise · P1

    K06  derivationBreaks: []
    K06  unverifiedLemmas: [thm:main NOT_RUN, lem:mid NOT_RUN]
    K06  unrootedChains: []
    K06  clean: false

A `NOT_RUN` lemma between a theorem and an axiom is not reported as a
derivation break, because `hasOwnPremises` exempts it. The audit is still not
clean — `unverifiedLemmas` catches it — so this is a weaker finding than the
others, and it is recorded as what it is: the specific check named
"derivation break" does not report this derivation break.

### G-U5-07 — no proof step is representable · P0, structural

    K07  smallest unit: a STATEMENT. No module represents one inference step
         inside a proof.

Eleven node types, all of them statement-scale. There is no object for "line 4
of the proof of Lemma 3.2", no ordering among such objects, and therefore no
place to record what justifies one. Every other finding above is downstream of
this one.

## 4. GPT's six requirements against the inventory

| requirement | exists | gap |
|---|---|---|
| 每一步數學推導是否成立 | nothing | **not buildable without Lean.** A step that is a closed formula claim can go to U1-U3; a step of ordinary mathematical prose cannot. This stays NOT_ESTABLISHED. |
| 前一步是否足以推出下一步 | nothing | **not buildable.** Sufficiency is the implication itself. U5 can record that a reader asserted it, and who. |
| 定理引用是否符合原始適用條件 | `conditions` field, unused | G-U5-03. Buildable as bookkeeping once hypotheses are recorded and discharge is tracked. |
| 隱藏假設、循環論證、非法轉換 | `cycles()` works | circularity is decidable and already implemented. Hidden assumptions: G-U5-04, partly unclosable. Illegal transformations: U3 covers them *within* one expression; across steps, nothing. |
| 有限數值驗證錯誤推廣為無窮命題 | `NUMERICAL_PASS` says so, `derivationBreaks` ignores it | G-U5-01. **The highest-value fix in the list**, and the most directly relevant to a claimed Millennium solution. |
| 整篇證明是否存在尚未建立的推論環節 | `audit-statements.mjs` locates proofs | buildable at step granularity once G-U5-07 is closed; that is the whole point of the step object. |

Three of six are bookkeeping and buildable. Two of six are the mathematics
itself and are not buildable here. One is half and half.

**This is the honest headline: U5 can make gaps countable. It cannot close
them, and it cannot tell you a proof is right.**

## 5. Proposed architecture

Design only. Not authorized for implementation.

### 5.0 Prerequisite, before U5 proper

Reconcile the two graphs (G-U5-05). One graph, one rule about who may write a
dependency, and the U4 contract wired to the premise statuses (G-U5-02).
Until that is done, U5 would inherit a forged-eligibility hole in the layer
beneath it.

### 5.1 The step object

    ProofStep
      stepId
      ofStatement          the labelled statement whose proof this is
      ordinal              position in the proof, so order is checkable
      sourceChain          U4: extraction + transcription + semantics,
                           hashed, reused unchanged
      assertionScope       from the U4 semantics snapshot, as a reviewer
                           recorded it — NOT parsed here
      justifications[]     what this step rests on
      executionRecord      present only when the step was actually computed

`justifications[]` entries carry a kind — `PRIOR_STEP`, `CITED_STATEMENT`,
`EXTERNAL_THEOREM`, `ASSUMPTION`, `COMPUTATION`, or **`NONE_RECORDED`** — and
a confirmation status that follows the L1/L2/L3 rule exactly: a tool may
propose a candidate, only a named reader confirms, and no code path may
promote one.

`NONE_RECORDED` being a first-class, countable value is the deliverable.

### 5.2 What the checks may decide, without understanding mathematics

Five, all of them record consistency:

1. **Order** — a step justified by a later step. Decidable from `ordinal`.
2. **Circularity** — reuse `cycles()` over confirmed justifications only.
3. **Scope escalation** — a step whose recorded scope is universal, justified
   by something whose recorded scope is a finite sample. This compares two
   reviewer-recorded marks. It does **not** read quantifiers from text, and
   no quantifier parser is proposed. This closes G-U5-01.
4. **Hypothesis discharge** — a cited theorem's recorded hypotheses, each
   either discharged by a named justification or listed as outstanding.
   This closes G-U5-03 as bookkeeping, not as a judgement about the citation.
5. **Unsupported step** — a step whose justification set is empty or holds
   only unconfirmed candidates.

### 5.3 The outcome vocabulary

Inheriting `statement-review.mjs`'s rule, the strongest outcome U5 may return
is weaker than `READ_NO_DEFECT_FOUND`, because it is about bookkeeping and not
about a reading:

    NO_GAP_FOUND_IN_RECORDED_CHAIN
      establishes:       that every recorded step has a confirmed
                         justification, in order, without a cycle, and with
                         no scope escalation among the recorded marks
      doesNotEstablish:  that any step follows from the last; that the marks
                         are correct; that no step is missing from the record

There must be no `PROOF_VALID`, and `proofValidity` stays `NOT_ASSESSED`.

## 6. What must not be built

Carried forward from the standing constraints and restated for U5:

- No new mathematical engine. U1-U3 are frozen and are reused as they are.
- **No quantifier or scope parser.** Check 3 above compares recorded marks.
  If it ever reads a quantifier out of text, it has become the thing GPT ruled
  out, and the scope check becomes a claim about meaning.
- No general LaTeX semantic equivalence engine.
- No PDF mathematical extraction. Still HOLD.
- No automatic promotion of a candidate justification to a confirmed one.
- No combined score, no percentage, no "N% of the proof verified".
- No outcome meaning proved, valid, correct or verified.
- Lean not installed; `FORMAL_PROOF` stays unavailable, and with it the only
  route to the two requirements in §4 marked not buildable.
- `CAP-04 = NOT_ESTABLISHED`, and U5 does not change that. A countable gap
  list is not a verified proof, and must never be reported as one.

## 7. What needs authorization, separately

1. The §5.0 prerequisite: reconciling the two graphs and wiring the U4
   contract to premise statuses.
2. U5 implementation proper.
3. Lean + Mathlib installation, which is the only path to §4's first two
   rows and has its own disk and time cost.

None of the three is authorized by this document.

Recorded 2026-12-22 (Asia/Taipei). Values computed and UNVALIDATED.
`CAP-04 = NOT_ESTABLISHED`.
