# The three engineering modules: completion and acceptance status

> **What is true now is in `PCS-MVL-CURRENT-STATUS.md`.** U1 to U8 are frozen.
> Below, sections are in the order they were written, and each describes its own
> day. A later section replaces an earlier one where they differ.

GPT's ruling of 2026-12-18 separated two pipelines: the engineering of MVL and
the review of arXiv:2611.38136v2. MVL's completion is not gated on a
58,488-line paper. This records where the three modules stand.

Status vocabulary: `IMPLEMENTED_TESTED` means the code exists and its tests
pass here. It does not mean deployed, and it does not mean accepted.

| module | status | tests |
|---|---|---|
| FORMULAS | `IMPLEMENTED_TESTED` | 8 |
| DEPENDENCIES | `IMPLEMENTED_TESTED` | 13 + 6 |
| PROOF CHECK | `IMPLEMENTED_TESTED`, one backend live, one contract-only | 9 |

Suite: 329 passing in this directory; 139 in the existing expression engine,
unchanged; 19 in PCS-GEF. 487 in all, and a further 45 in the 4D layered
viewer that earlier totals here left out.

Updated 2026-12-21: the count read 167 until the U1-U3 work, and was stale. The
module statuses below are U1's and earlier. For U1, U2 and U3 see
`PCS-MVL-V2-U3-FREEZE-01.md`, which records them as `IMPLEMENTATION_FROZEN`
with U3 `ACCEPTED_WITH_DECLARED_LIMITATIONS` at baseline `47471533`.

Updated 2026-12-22: U4 is `IMPLEMENTATION_FROZEN` at baseline `2d9e81d5`,
`ACCEPTED_WITH_DECLARED_LIMITATIONS`; see `PCS-MVL-V2-U4-FREEZE-01.md`. U5 is
`NOT_STARTED`. U4 added the source-to-attribution evidence chain
(`source-contract.mjs`, `execution-record.mjs`, and the report's derived
statuses) and closed seven contract defects, D-U4-01 to D-U4-07, found by
G01-G12, H01-H13 and J01-J08. `CAP-04` stays `NOT_ESTABLISHED`: the chain
records what was verified and against which text, and does not verify a proof.

Updated 2026-12-23: U1 to U8 are all frozen. U4 was reopened for two modules and
refrozen (`PCS-MVL-V2-G-REL-01-CLOSURE-01.md`); U3 was reopened and refrozen
earlier. The suite is 449 tests in Node and 15 in a real browser. U8 step 4 is
`NOT_COMPLETE`. The current statuses are in `PCS-MVL-V2-FREEZE-RECORD-01.md`.

Updated 2026-12-24: reopened for defects found on a second machine and in GPT's
review, and frozen again. The suite is 478 tests in Node and 20 in a browser, on
macOS and Linux (`PCS-MVL-V2-CROSS-PLATFORM-01.md`). No unit was added, and no
capability verdict changed.

Updated 2026-12-24, later: reopened for eight defects met by reading real papers, in
the statement and reference reader, the counterexample search, the SymPy adapter and
the page (`PCS-MVL-V2-CLAIMED-PAPERS-01.md`). The suite is 488 tests in Node and 21 in
a browser. No unit was added, and no capability verdict changed.

Updated 2026-12-23, after GPT's cross review: `verification-report.mjs` (U4) and
the page were reopened for CROSS-01 to CROSS-05, and one sentence of
`proof-audit.mjs` (U5) was corrected. Deployed as `7ff3ee0d` and
refrozen the same day (`PCS-MVL-V2-CROSS-REVIEW-01.md`). The suite is 457 tests in Node and 17
in a real browser.

## FORMULAS — 公式擷取與數學語意契約

`formulas.mjs`. Extracts display mathematics and attaches a contract: role,
domain, the cue text the role was read from, and the label.

The design decision that matters: **a role cue outranks the shape of the
formula.** "Suppose x² = 2" is a `HYPOTHESIS`, never an `ASSERTED_IDENTITY`,
because the author may be about to refute it. A tool that reads suppositions
as assertions will eventually report an author's reductio as their claim.

`assertCheckable` refuses a formula with no domain, with no declared free
variables, or whose role is not evaluable. Refusal is the common case.

**The finding this module produced.** Run over the paper: 2,869 displays, of
which **2,802 carry no domain cue**, so **0 are checkable without further
input**. That is not a defect in the paper — an author states a domain once,
in the surrounding mathematics, not at every display. It is the ceiling on
automated formula checking for research prose, and it is why PROOF CHECK
refuses rather than guesses. Counts are published in
`papers/arxiv-2611.38136v2.formula-census.json`; the formulas themselves are
the author's LaTeX and are **not** in this repository.

## DEPENDENCIES — 三層圖及逐條審查機制

`dependency-layers.mjs` (the graph) and `statement-review.mjs` (the reading).

The graph keeps L1 `EXPLICIT_REFERENCE` / L2 `CANDIDATE_REFERENCE` /
L3 `CONFIRMED_LOGICAL_DEPENDENCY` apart and never sums them. No code path can
write L3; `confirm` refuses a reviewer named "tool", "parser" or "auto".

The review mechanism has **no outcome meaning "correct"**. `recordReview`
rejects `PROVED`, `VERIFIED`, `CORRECT`, `CONFIRMED` and `VALID` by name. The
strongest available outcome is `READ_NO_DEFECT_FOUND`, whose own text says it
is the weakest possible positive result. A reading must name a reader, a date,
and what was checked — an unexplained "no defect" is indistinguishable from
not having read it.

The ledger reports two counts and no percentage, because "15% reviewed"
invites "15% verified".

Current ledger: **4 read, 23 not read, 2 questions open, 0 defects found**, out
of the 27 reachable under L1. `proofValidity` is `NOT_ASSESSED` for all 80.

## PROOF CHECK — SymPy and Lean, each with its boundary

`proof-check.mjs`, `sympy-runner.mjs`, `sympy_check.py`.

**SymPy is live.** Installed locally (1.14.0) in a scratchpad virtualenv and
driven by the real backend in the tests. Assumptions and domain are applied to
the symbols themselves, so SymPy reasons with them rather than around them.
The discriminating test: `√(x²) = x` is `TRUE_ON_STATED_DOMAIN` on the
positive reals and `UNDECIDED` on the reals — the same string, two domains,
two answers, and the wider one is not reported as true. A result quoted
without its assumptions is not a result.

The strongest status the module can return is `TRUE_ON_STATED_DOMAIN`. There
is no status that says proved, and `isProof` is `false` on every result.

**Lean is contract-only.** Lean with mathlib is a multi-gigabyte toolchain and
is not installed here. `checkWithLean` returns `BACKEND_NOT_AVAILABLE` and
says that no file was compiled and no theorem was checked. There is no partial
implementation: a Lean run that cannot report every outcome separately would
be worse than none.

The five outcomes are kept apart, as ruled:

| outcome | does not establish |
|---|---|
| `COMPILED` | that any theorem is proved — a file of definitions compiles |
| `THEOREM_KERNEL_CHECKED` | that the formal proposition says what the paper says |
| `PROOF_INCOMPLETE` | anything; note such a file still **compiles**, with a warning |
| `EXTRA_AXIOMS` | that the result holds unconditionally |
| `PAPER_CORRESPONDENCE` | anything automatically — recorded by a named human, never a tool |

`interpretLeanReport` will not report `THEOREM_KERNEL_CHECKED` for a theorem
closed by `sorry`, even though that file compiles. There is no single
"verified" field; a caller wanting one must choose an outcome and say which.

## What is not done

1. **Lean is not runnable here.** Installing it is a separate decision with a
   real disk and time cost, and it is not authorized.
2. **No SymPy check has been run against this paper.** By the census above,
   zero of its displays are checkable without a human supplying domains, so
   there is nothing to run yet. The backend is exercised against constructed
   cases only.
3. **MVL v1 is not accepted and not deployed.** `feature/pcs-mvl-01` is not
   pushed. The privacy acceptance in `PRIVACY-ACCEPTANCE.md` is
   `VERIFIED_FOR_THIS_BUILD` against a static file server; the deployed site
   needs its own run.
4. **Tests passing is not acceptance.** 487 tests say the modules behave as
   their authors intended. Whether that intent is right is the user's call and
   GPT's. Six rounds of external control cases found fifteen defects that
   the tests did not: S01-S18, T01-T24, V01-V12 and F01-F06 found eight in U3,
   H01-H13 found five in U4, and J01-J08 found two more - every one of them in
   code whose suite was green at the time, and the U4 seven in a module written
   to be a gate. Six rounds, fifteen defects, none found by the tests.

Recorded 2026-12-18. Values computed and UNVALIDATED. RH, GRH and
Proposition 47.1 remain `NOT_ESTABLISHED`.

## 2026-12-22 — U5 implementation

    U5  多步證明與推論鏈檢驗   IMPLEMENTED_NOT_FROZEN
        design baseline        74cd016d (architecture revision 3)
        modules                proof-dependency, proof-step,
                               expression-guard, obligation-check, proof-audit
        acceptance             M 11/11, N 8/8, P 6/6, Q 16/16 — 44 cases
        mutation               18 mutations, 17 caught, 1 survived
        historical controls    C09 S18 T24 V12 F06 G12 H13 J08 re-run;
                               K01-K07, L01-L15 probes re-run
        regression             MVL 371/371, geometry 139/139, GEF 19/19,
                               4D viewer 45/45
        proofValidity          NOT_ASSESSED
        CAP-04                 NOT_ESTABLISHED

G-U5-08: a measured defect in frozen U1-U3 (a logical connective gets a
confident wrong status) and a mandatory guard in U5. The guard is built and
tested. The root-cause fix in U3 is PENDING_AUTHORIZATION; U3 stays frozen.

U5 is NOT frozen. Freezing is Alvin's word, not a consequence of the tests
passing.


## 2026-12-22 — deterministic regression test repair

    REGRESSION_TEST_TIMING_DEPENDENCY   REPAIRED
        base commit            a4da0be7
        scope                  tests and test infrastructure only
        production changes     none. U1-U4 frozen implementation is
                               byte-identical to 47471533 and 2d9e81d5
        defect one             50 ms wall clock against a computation that
                               finished first
        defect two             250 ms sample interval against a ~210 ms run;
                               no sample landed and peakRssBytes read 0
        repair                 a controllable worker behind the real runner,
                               reached through createSympyRunner's existing
                               pythonPath parameter
        tests in that file     18 -> 23
        regression             MVL 378/378, geometry 139/139, GEF 19/19,
                               4D viewer 45/45, U5 44/44
        main total             536/536 (was 529/531)
        mutation round 3       6 mutations, 6 caught
        historical controls    all eight families re-run, substantively
                               identical; F01-F06 differs only in "ms"
        evidence               test-repair/, SHA256SUMS 18/18

peakRssBytes is still the sampled maximum, not a measured peak, and the
memory ceiling is still not a hard limit. The repair makes the distinction
between "not sampled" and "measured zero" testable. It does not make the
measurement complete.

U5 is still NOT frozen.

## 2026-12-22 — U5 freeze

    U5  多步證明與推論鏈檢驗   IMPLEMENTATION_FROZEN
        frozen baseline        a4da0be7
        acceptance             ACCEPTED_WITH_DECLARED_LIMITATIONS
        record                 PCS-MVL-V2-U5-FREEZE-01.md
        regression at freeze   536/536 main + 45/45 4D viewer
        proofValidity          NOT_ASSESSED
        CAP-04                 NOT_ESTABLISHED

Authorized by Alvin, 2026-12-22. G-U5-08's root cause in U3 is still
outstanding and is owed before public-release acceptance; U5 guards it.

## 2026-12-22 — U3 controlled reopen, G-U5-08 fixed at the root

    U3  數學語意保真               REFROZEN_AFTER_CONTROLLED_REOPEN
        preserved baseline         47471533 (what was accepted then)
        reopen reason              G-U5-08, owed before public release
        scope                      semantic_fidelity.py, sympy_check.py
        diff                       153 insertions, 0 deletions
        record                     PCS-MVL-V2-U3-REOPEN-G-U5-08-01.md
        G-U5-08                    FIXED — both forms
        regression                 MVL 381/381, main total 539/539
        102 historical controls    0 differing lines
        mutation round 4           4/4 caught
        evidence                   u3-reopen/, SHA256SUMS 20/20

A second form was found while fixing the first: a connective NESTED in a
relation side. `Eq(x, And(x, x))` returned a confident TRUE_ON_STATED_DOMAIN
because SymPy reduces And(x, x) to x at parse time. It was not in the original
G-U5-08 record. Both forms are now refused as LOGICAL_CONNECTIVE_NOT_SUPPORTED.

This is a refusal, not a capability. PCS still cannot decide a logical
connective; it no longer claims to.

## 2026-12-22 — U6 implementation and freeze

    U6  一般反例搜尋(宣告索引集)   IMPLEMENTATION_FROZEN
        specification          CAPABILITY-UPDATE-PLAN §U6 (P3, gap 7)
        module                 search-index-set.mjs
        acceptance             16/16, ACCEPTED_WITH_DECLARED_LIMITATIONS
        record                 PCS-MVL-V2-U6-ACCEPTANCE-01.md
        acceptance condition   n**2+n+41 refuted at n = 40, 1681 = 41 x 41,
                               through PCS's own interface
        integration            U6-16 drives the frozen U1-U3 engine
        regression             MVL 397/397, main total 555/555, 4D 45/45
        102 historical ctrl    0 differing lines
        mutation               12/12 caught
        evidence               u6-acceptance/, SHA256SUMS 13/13
        counterexample.mjs     unchanged — searchZeros untouched

U6 refutes or finds nothing. There is no code path in it that asserts a claim
is true, and U6-03 tests that absence rather than trusting it. It is not a
decision procedure over the natural numbers and does not pretend to enumerate
an unbounded set.

## U7 · assumptions and load-bearing theorems — IMPLEMENTATION_FROZEN

| | |
| --- | --- |
| Modules | `scope-reading.mjs` (new), `dependency-graph.mjs`, `build-dependency-layers.mjs` |
| Tests | `load-bearing.test.mjs`, 29 cases |
| Evidence | `u7-acceptance/`, SHA256SUMS 25 / 25 |
| Acceptance | `PCS-MVL-V2-U7-ACCEPTANCE-01.md` |
| Freeze | `PCS-MVL-V2-U7-FREEZE-01.md` |
| Basis reachable | `ANALYTICAL_PASS` at best. U7 verifies no proof; it widens what the bookkeeping covers. |
| Open item | `PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-03.md` (G-U7-01), recorded, not repaired |

## U8 · Lean formalization integration — IMPLEMENTATION_FROZEN

| | |
| --- | --- |
| Artifacts | `PCS_OBSERVATORY/lean/` — toolchain pin, lakefile, library root, controls |
| Tests | `lean-integration.test.mjs`, 13 cases |
| Evidence | `u8-acceptance/`, SHA256SUMS 11 / 11 |
| Acceptance | `PCS-MVL-V2-U8-ACCEPTANCE-01.md` |
| Freeze | `PCS-MVL-V2-U8-FREEZE-01.md` |
| Basis reachable | `FORMAL_PASS` for the five self-authored Pauli identities. For any submitted claim: nothing — layer 5 is NOT_ESTABLISHED. |
| Not done | capability-plan step 4: a lemma from a submitted claim with a reviewer-certified correspondence |

---

## FINAL FREEZE · 2026-12-23 (Asia/Taipei)

```
ENGINEERING_VERSION                 = FROZEN
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
RELEASE_CANDIDATE                   = HOLD
DEPLOYMENT_STATUS                   = NOT_DEPLOYED
PRODUCTION_ACCEPTANCE               = NOT_ASSESSED
```

Record: `PCS-MVL-V2-FREEZE-RECORD-01.md` · Index:
`PCS-MVL-V2-FINAL-DELIVERY/MASTER-INDEX.md` · Rollback baseline: `4122d921`.

| At the freeze | |
| --- | --- |
| MVL regression | **440 / 440, skipped 0**, 192 s |
| 4D / geometric-evolution / GEF | 45 / 45 · 139 / 139 · 19 / 19 |
| frozen module integrity | **16 / 16 byte-identical** |
| evidence manifests | 8 manifests, 134 files, all OK |
| public input guard | 17 inputs, 0 decided |

| Capability | Final |
| --- | --- |
| CAP-01 | `DEMONSTRATED_WITH_STATED_SCOPE` |
| CAP-02 | `PARTIALLY_DEMONSTRATED` — third criterion **NOT MET, 0 of 67** |
| CAP-03 | `DEMONSTRATED` |
| CAP-04 | `PARTIALLY_DEMONSTRATED` — **gate FAIL**, prose review **1 of 3** |
| CAP-05 | `PARTIALLY_DEMONSTRATED` — **1 of 6** reproduction kinds |
| G-U7-01 | **OPEN / MITIGATED**, mitigation unverified |
| U8 step 4 | **NOT_COMPLETE**, requires a human reviewer |
| full natural-language paper proof verification | **NOT_ESTABLISHED** |

Two defects closed at this freeze, both of which had been making the suite look
healthier than it was: mutation **m2** (the runner could ignore its configured
budget and nothing noticed — the very mechanism the G-U7-01 repair relies on),
and **seven hardcoded virtual-environment paths** that turned SymPy tests into
silent skips when the path they pointed at disappeared.

U9 not started. V3 not started. Functional development stops here.
