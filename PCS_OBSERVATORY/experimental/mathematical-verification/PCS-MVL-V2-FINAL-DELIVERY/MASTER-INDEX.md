# PCS-MVL V2 · FINAL DELIVERY — 22-item master index

> **Amendment 1 · 2026-12-23, after G-REL-01.** The table is up to date. Sections
> A to E are the first freeze, kept as written; the current statuses and counts
> are in `../PCS-MVL-V2-FREEZE-RECORD-01.md`, and the defect list there is
> continued in `../PCS-MVL-V2-G-REL-01-CLOSURE-01.md` section 6.
>
> **Amendment 2 · 2026-12-23.** GPT's cross review, its eight findings and the
> repair of five are in `../PCS-MVL-V2-CROSS-REVIEW-01.md`.
>
> **Amendment 3 · 2026-12-24.** The cross-platform closure: the other three
> findings, two findings made on the way, and results on macOS and Linux are in
> `../PCS-MVL-V2-CROSS-PLATFORM-01.md`, evidence in `../cross-platform-01/`. What is
> true now is on one page, `../PCS-MVL-CURRENT-STATUS.md`.
>
> **Amendment 4 · 2026-12-24.** Papers that claim a Millennium problem, read with PCS,
> and the eight defects this brought to light: `../PCS-MVL-V2-CLAIMED-PAPERS-01.md`,
> evidence in `../claimed-papers-01/`.

**Date:** 2026-12-23 (Asia/Taipei) · **Branch:** `feature/pcs-mvl-01`
**V2 development baseline:** `4122d921` (MVL v1 PRODUCTION_FROZEN, on `origin/main`)

Each item is marked **COMPLETE / PARTIAL / NOT_AVAILABLE / NOT_APPLICABLE**.
Existing documents are mapped rather than rewritten. Nothing here is a title over
an empty file: where an item is PARTIAL or NOT_AVAILABLE, the reason is stated.

Paths are relative to `PCS_OBSERVATORY/experimental/mathematical-verification/`
unless marked otherwise.

---

| # | Item | Status | Where it lives |
| --- | --- | --- | --- |
| 1 | Executive Summary | **COMPLETE** | `../PCS-MVL-V2-FINAL-ACCEPTANCE-01.md` §0 and §7, superseded on CAP-04's count by `../PCS-MVL-V2-CAP04-FINAL-01.md`; see §A below |
| 2 | U1–U8 Module Status | **COMPLETE** | `../MODULE-STATUS.md`; summary table in `19-release-candidate-manifest.md` |
| 3 | Complete Implementation Report | **COMPLETE** | the eight U-series acceptance documents `../PCS-MVL-V2-U{2..8}-*.md` plus `../CHANGELOG.md` |
| 4 | Complete Acceptance Report | **COMPLETE** | `../PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md` and `../PCS-MVL-V2-G-REL-01-CLOSURE-01.md` (current), `../PCS-MVL-V2-FINAL-ACCEPTANCE-01.md`, with the CAP-02 and CAP-04 corrections in `cap02-third-results.json` and `../PCS-MVL-V2-CAP04-FINAL-01.md` |
| 5 | Historical Regression Attribution | **COMPLETE** | `../PCS-MVL-V2-U5-HISTORICAL-ATTRIBUTION-01.md`; 102 controls in eight families under `../u{3,4,5,6,7}-*/raw/hist/` |
| 6 | Mutation Testing Report | **COMPLETE** | `../PCS-MVL-V2-U5-MUTATION-CLOSURE-01.md`, the per-unit `run-mutations-*.sh` and their `.out`, plus `raw/final-mutations.out` (m2, below); reopened U4 in `../u4-reopen-g-rel-01/raw/mutations-round{1,2}.out` |
| 7 | Known Defects and Limitations | **COMPLETE** | §B below, and `../PCS-MVL-V2-G-U7-01-CLOSURE-01.md`, `../PCS-MVL-V2-U8-STEP4-01.md`, `../PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-0{1,2,3}.md` |
| 8 | CAP-01 to CAP-05 Capability Audit | **COMPLETE** | §C below; `../PCS-MVL-V2-CAP04-FINAL-01.md`, `../PCS-MVL-V2-CAP05-FINAL-01.md`, `cap02-third-results.json`, `../capability-audit/` |
| 9 | Lean and Mathlib Verification Report | **COMPLETE** | `../PCS-MVL-V2-U8-ACCEPTANCE-01.md`; `raw/cap04-lean.out`; `../../lean/cap04/README.md`; the independent rebuild in `../u8-rebuild-01/` |
| 10 | External Paper Verification Report | **COMPLETE** | `../PCS-MVL-V2-U4-INVENTORY-01.md`, `../papers/arxiv-2611.38136v2.*` |
| 11 | PCS-RH-001 Final Review | **PARTIAL** | `../PCS-RH-001-STATUS.md`, `../papers/arxiv-2611.38136v2.review-ledger.json`. **4 statements read of 27 in scope.** Partial because the review itself is partial, not because the document is missing |
| 12 | Navier–Stokes Final Review | **NOT_AVAILABLE** | `12-navier-stokes-final-review.md` — no such paper is registered; zero mentions in the committed tree |
| 13 | Security, Privacy and Licensing Review | **COMPLETE** | `../PCS-MVL-V2-FINAL-ACCEPTANCE-01.md` §5, `../PCS-MVL-PRIVACY-EXCEPTION-01.md`, `../PCS-MVL-SOURCE-TEXT-REMEDIATION-01.md`, `../PRIVACY-ACCEPTANCE.md` |
| 14 | Public Input Contract | **COMPLETE** | `14-public-input-contract.md` |
| 15 | User Guide | **COMPLETE** | `15-user-guide.md`; for independent testers `../PCS-MVL-V2-MUSE-ACCEPTANCE-01.md` |
| 16 | Developer Guide | **COMPLETE** | `16-developer-guide.md` |
| 17 | Reproduction Guide | **COMPLETE** | `17-reproduction-guide.md` |
| 18 | Installation and Dependency Manifest | **COMPLETE** | `18-installation-and-dependency-manifest.md` |
| 19 | Release Candidate Manifest | **COMPLETE** | `19-release-candidate-manifest.md` |
| 20 | Deployment and Rollback Plan | **COMPLETE** | `20-deployment-and-rollback-plan.md` (see its amendment) |
| 21 | Complete Git Commit Index | **COMPLETE** | `21-git-commit-index.txt` — `4122d921..HEAD` |
| 22 | SHA256SUMS | **COMPLETE** | `../final-delivery/SHA256SUMS` plus the per-unit manifests; §E below |

**Count: 20 COMPLETE · 2 PARTIAL/NOT_AVAILABLE (items 11, 12).** Neither gap is
a missing document; both are documented absences of input or of review.

---

## §A · Executive summary, in one paragraph

PCS-MVL V2 is eight implementation units, all frozen, with per-unit acceptance
documents, evidence directories and verified hashes. The engineering holds: 440
of 440 MVL tests pass with none skipped, frozen modules are byte-identical to
their baselines, every mutation round closes, 102 historical controls show zero
substantive differences, and the tree reproduces from a clean extraction of its
own commit. **The scientific capability claim does not hold.** The capability
plan named one test as the whole update's acceptance — that three control
classes produce three different verdicts from prose — and prose review produces
**one** verdict for all three. PCS does not read natural-language proofs for
mathematical error, and it has verified no proof.

## §B · Known defects and limitations, consolidated

| Item | Status |
| --- | --- |
| G-U7-01 · two load-dependent regression tests | **OPEN / MITIGATED** — mitigation unverified; the defect would not reproduce under synthetic CPU load even unrepaired (control passed at load 109.55) |
| the timing-dependency **class** | **OPEN** — only the named tests were repaired; which other tests are load-sensitive is unestablished |
| mutation m2 · runner ignored its options | **CLOSED** this closure, after surviving the whole suite; the G-U7-01 repair had no test behind its mechanism |
| seven hardcoded virtual-environment paths | **CLOSED** this closure; they silently turned SymPy tests into skips while the suite reported green |
| U8 step 4 · submitted-claim lemma with certified correspondence | **NOT_COMPLETE** — requires a named human reviewer, plus an unresolved licensing question |
| layer 5 · formal-to-research statement correspondence | **NOT_ESTABLISHED** everywhere, by design, pending a human |
| CAP-02 third criterion | **NOT MET**, measured at **0 of 67** |
| CAP-04 original acceptance gate | **FAIL** — prose review 1 of 3 |
| CAP-05 kinds 2, 3, 5 | **NOT RUN**; kind 4 pending; kind 6 partial |
| the RSS ceiling | sampling then termination, **not** an OS hard limit; a spike inside one sample interval is neither seen nor caught |
| `HISTORICAL_REMEDIATION` | **PENDING_DECISION** — 20 already-public commits carry removed source fragments |

## §C · CAP-01 to CAP-05, final

| | Verdict | Note |
| --- | --- | --- |
| CAP-01 | `DEMONSTRATED_WITH_STATED_SCOPE` | three readings differ, but no statement kind was classified and no formula extracted in any of the three cases — what differs is two flags |
| CAP-02 | `PARTIALLY_DEMONSTRATED` | zero false positives and 4 of 4 exact witnesses; **third criterion NOT MET, 0 of 67** |
| CAP-03 | `DEMONSTRATED` | all nine controls; the four that passed before are bit-identical |
| CAP-04 | `PARTIALLY_DEMONSTRATED` | **`ORIGINAL_ACCEPTANCE_GATE = FAIL`** · prose 1/3, structured 3/3, formal 3/3 |
| CAP-05 | `PARTIALLY_DEMONSTRATED` | 1 of 6 reproduction kinds |

`FULL_NATURAL_LANGUAGE_PAPER_PROOF_VERIFICATION = NOT_ESTABLISHED`

## §D · Status markers

```
ENGINEERING_VERSION                 = FROZEN
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
RELEASE_CANDIDATE                   = HOLD
DEPLOYMENT_STATUS                   = NOT_DEPLOYED
PRODUCTION_ACCEPTANCE               = NOT_ASSESSED
```

`DEPLOYMENT_STATUS` and `PRODUCTION_ACCEPTANCE` may only change after a push and
a live acceptance run have actually happened. Neither has. They are not marked
optimistically here and must not be.

## §E · Integrity at this freeze

| Manifest | Result |
| --- | --- |
| `final-delivery/SHA256SUMS` | 22/22 OK |
| `final-acceptance/SHA256SUMS` | 13/13 OK |
| `u8-acceptance/SHA256SUMS` | 11/11 OK |
| `u7-acceptance/SHA256SUMS` | 25/25 OK |
| `u6-acceptance/SHA256SUMS` | 13/13 OK |
| `u5-acceptance/SHA256SUMS` | 12/12 OK |
| `u3-reopen/SHA256SUMS` | 20/20 OK |
| `test-repair/SHA256SUMS` | 18/18 OK |
| frozen modules vs their freeze commits | **16 / 16 byte-identical** |

Source of truth for the paper: `arXiv:2611.38136v2`, SHA-256
`8b109d67d37f1e22d9c20a624fb6080af75d964f201aa0a97f16d30edb9f9723`, re-downloaded
and re-verified twice during this closure. Its text is **not** in this
repository; `redistributionByPcs = NOT_AUTHORIZED`.
