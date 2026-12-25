# PCS-MVL V2 · FINAL FREEZE RECORD

> **Amendment 14 · 2026-12-25 · deployed, accepted and frozen.** The release of
> Amendment 13 is on the live site and passed there. Alvin ordered the deployment with
> 「推送部署」 and the freeze with 「好 把V2凍結後開始做這一頁」. The page meant there is a
> separate one, for the formula library. It is not part of V2.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = 9ee5e26e
> ROLLBACK_POINT                      = 25fc5134
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> On the live site every file of this release is the file of that commit, 597 of 597, and
> so are the 451 of the other modules. On the laboratory page Chrome passed 18 tests and
> skipped 4 that only work locally, Firefox passed 7 and skipped 1, and Safari passed 8 of
> 8. On the research axis Firefox and Safari passed 3 of 3.
>
> Safari was measured on one Mac, with macOS 15.8.3. The first run (51716980424) shows as
> failed because its two Macs never started: GitHub no longer offers one of them, and had
> no free machine for the other. No test ran there, so nothing was found or passed. The
> result comes from the second run, 51719933478, whose other two Macs were still waiting
> for a machine when this was written.
>
> The commit that adds this amendment changes records only. Muse has not run this release.

> **Amendment 13 · 2026-12-25 · reopened to read more papers.** Alvin's instruction:
> 「PCS-MVL V2」「你盡量做 盡量拿AI發表 或是有人發表的論文檢驗 你除錯 完善」. Reopened: the
> reader of papers (`import-paper.mjs`, `build-paper-manifest.mjs`,
> `audit-statements.mjs`) and the two Python files that decide a formula
> (`semantic_fidelity.py`, `sympy_check.py`). Not U9, not V3.
>
> ```
> ENGINEERING_VERSION                 = REOPENED
> ROLLBACK_POINT                      = 25fc5134
> DEPLOYMENT_STATUS                   = PENDING
> PRODUCTION_ACCEPTANCE               = PENDING
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> What was found and repaired is in `PCS-MVL-V2-CLAIMED-PAPERS-02.md`. Of the files
> that changed, the site's page uses `import-paper.mjs` only. The suite is 550 tests: 528
> in Node and 22 in a browser. All passed on macOS and Linux before the release.

> **Amendment 12 · 2026-12-25 · deployed, accepted and frozen.** The release of
> Amendment 11 is on the live site and passed there. It was part of the same
> instruction: 「重開研究軸頁面 修好推上正式站凍結」. The statuses here replace the two
> that were `PENDING`.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = 25fc5134
> ROLLBACK_POINT                      = b6f8931f
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> Every file on the live site is the file of that commit. Chrome passed 18 tests and
> skipped 4; Firefox passed 7 and skipped 1 on the laboratory page, and 3 of 3 on the
> research axis.
>
> Safari is reported in full, because two of its runs were not clean. On the research
> axis it passed 3 of 3. On the laboratory page the first live run passed 7 of 8: the
> browser's driver answered "unknown error" when the test first looked for an element.
> The cause is not known. The same test, unchanged, was then repeated: 12 repeats ran,
> 11 passed 8 of 8, and in one Safari never started, so no test reached the page. One
> machine was cancelled by GitHub before it reported and was run again; its 4 repeats
> are among the 12. In none of these runs did a statement about the page turn out false.
>
> The commit that adds this amendment changes records only. Muse has not run this
> release.

> **Amendment 11 · 2026-12-24 · the research axis, repaired after Muse read it.** Muse
> ran the frozen release, 531 of 531 on Linux, and sent seven points where the page might
> say more than its sources. Six were right in whole or in part. Alvin's instruction:
> 「重開研究軸頁面 修好推上正式站凍結」. Only the research axis is reopened.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ROLLBACK_POINT                      = b6f8931f
> DEPLOYMENT_STATUS                   = PENDING
> PRODUCTION_ACCEPTANCE               = PENDING
> ```
>
> The suite is 533 tests: 511 in Node and 22 in a browser. One level went down, none went
> up. A shared kind of mechanism stays `SUPPORTED_IN_PART` and a shared origin stays
> `NOT_ESTABLISHED`. `PCS-MVL-V2-RESEARCH-AXIS-01.md`.

> **Amendment 10 · 2026-12-24 · the repaired test was still not reliable.** Minutes
> after Amendment 9, a second run of the same commit on GitHub's Linux failed the test
> that `9aa22c0c` had repaired: it could read the new page in the instant before it had
> any content. Measured against the live site on five Linux machines, that way of
> opening the page failed 2 times in 124; the way in `b6f8931f` failed 0 times in 124,
> and the whole browser test passed 15 times out of 15. What the page loads did not
> change. Amendment 9 is left as written.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = b6f8931f
> ROLLBACK_POINT                      = 104274c9
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> ```
>
> The commit of Amendment 9 itself never went live: Cloudflare reported its build as
> failed, for a reason not seen here, and the site stayed on `9aa22c0c`. The scientific
> statuses are those of Amendment 9.

> **Amendment 9 · 2026-12-24 · deployed, accepted and frozen.** The release of
> Amendment 8 is on the live site and passed there. Alvin's instruction, after one
> check had failed in Safari: 「修好 Safari 就推上正式站，然後讓 Muse 去檢測。」 The
> statuses here replace the two that were `PENDING`.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = 9aa22c0c
> ROLLBACK_POINT                      = 104274c9
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> The page itself has been live since `6be7c18a`. The first run on the live site failed
> one of 18 tests in Chrome: the test waited for an address that the site redirects.
> `9aa22c0c` repairs that test and changes nothing the page loads. The commit that
> adds this amendment changes records only. Muse has not run this release.

> **Amendment 8 · 2026-12-24 · the research axis.** On Alvin's instruction V2 gains one
> page, `research-axis/`: geometry, time t and temperature T, set against the seven
> Millennium problems. It is V2 maintenance, not U9 and not V3. Alvin then ordered the
> release, its acceptance and a new freeze: 「推送 驗收 在凍結」.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ROLLBACK_POINT                      = 104274c9
> DEPLOYMENT_STATUS                   = PENDING
> PRODUCTION_ACCEPTANCE               = PENDING
> ```
>
> The suite is 531 tests: 509 in Node and 22 in a browser. No capability verdict
> changes, and PCS judged no proof. `PCS-MVL-V2-RESEARCH-AXIS-01.md`.

> **Amendment 7 · 2026-12-24 · deployed, accepted and frozen.** The release of
> Amendment 6 is on the live site and passed there. This was part of the same
> instruction from Alvin. The statuses here replace the two that were `PENDING`.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = a3bf49ba
> ROLLBACK_POINT                      = 6b154b4b
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> The commit that adds this amendment changes records only. Muse has not run this
> release. That a file a person picks in Safari's own dialog is read is `NOT_TESTED`.

> **Amendment 6 · 2026-12-24 · eight defects met by reading real papers.** Alvin had
> papers that claim a Millennium problem run through PCS, and then ordered the
> release and a new freeze: 「推上正式站，驗收後重新凍」. For defects only.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> TESTED_CANDIDATE                    = e726ec8e
> ROLLBACK_POINT                      = 6b154b4b
> DEPLOYMENT_STATUS                   = PENDING
> PRODUCTION_ACCEPTANCE               = PENDING
> ```
>
> The suite is 509 tests: 488 in Node and 21 in a browser. All pass on macOS and on
> Ubuntu, x64 and arm64. PAPER-01 to PAPER-08 are repaired. No capability verdict
> changes, and PCS judged no proof. `PCS-MVL-V2-CLAIMED-PAPERS-01.md`.

> **Amendment 5 · 2026-12-24 · deployed, accepted and frozen.** The release of
> Amendment 4 is on the live site and passed there. This was part of the same
> instruction from Alvin. The statuses here replace the two that were `PENDING`.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> FROZEN_RELEASE                      = c8b81a8e
> ROLLBACK_POINT                      = ae65d454
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> ```
>
> `FROZEN_RELEASE` is what the page loads. The commit that adds this amendment
> also repairs one browser test, which read a download before it was complete.
>
> Muse has been asked for a second run and has not made it yet. Safari is
> `NOT_TESTED`.

> **Amendment 4 · 2026-12-24 · the cross-platform closure.** Reopened on Alvin's
> instruction for defects only, after Muse's run on a second machine and GPT's
> review. This amendment is part of the new frozen release.
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> G-U7-01                             = OPEN
> U8_STEP_4                           = NOT_COMPLETE
> TESTED_CANDIDATE                    = a9cc204f
> ROLLBACK_POINT                      = ae65d454
> DEPLOYMENT_STATUS                   = PENDING
> PRODUCTION_ACCEPTANCE               = PENDING
> ```
>
> The suite is 498 tests: 478 in Node and 20 in a browser. All pass on macOS and on
> Ubuntu, x64 and arm64. CROSS-01 to CROSS-08 are repaired. No capability verdict
> changes. Results and what failed on the way: `PCS-MVL-V2-CROSS-PLATFORM-01.md`.

> **Amendment 3 · 2026-12-23 · refrozen.** After the repairs were accepted on the
> live site, Alvin said 「重新凍結」.
>
> ```
> ENGINEERING_VERSION   = FROZEN
> FROZEN_RELEASE        = 7ff3ee0d
> ACCEPTANCE_RECORD     = 3bbc01ef
> ROLLBACK_POINT        = 8757ad60
> DEPLOYMENT_STATUS     = DEPLOYED
> PRODUCTION_ACCEPTANCE = PASS
> ```
>
> The suite is 457 tests in Node and 17 in Chrome, 0 skipped. The scientific
> statuses in Amendment 1 are still the current ones. CROSS-06 to CROSS-08 stay
> open inside the freeze.

> **Amendment 2 · 2026-12-23 · reopened for CROSS-01 to CROSS-05.** Alvin
> authorized a controlled reopening after GPT's cross review. The five repairs
> were deployed as `7ff3ee0d` on his 「推送部署」 and accepted on the live site.
> Refrozen since: Amendment 3. Every scientific status
> below is unchanged. See `PCS-MVL-V2-CROSS-REVIEW-01.md`.

> **Amendment 1 · 2026-12-23 · refrozen after G-REL-01. Its statuses are
> current; its test counts are superseded by Amendment 3. The record below it is
> the first freeze, kept as written.**
>
> ```
> ENGINEERING_VERSION                 = FROZEN
> G-REL-01                            = CLOSED
> BROWSER_ACCEPTANCE                  = PASS
> SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
> ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
> RELEASE_SCOPE                       = LIMITED_ENGINEERING_RELEASE
> DEPLOYMENT_STATUS                   = DEPLOYED
> PRODUCTION_ACCEPTANCE               = PASS
> ```
>
> The last two were set after the deployment was checked in a real browser:
> `PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md`. Freeze commit `d365cd03`, deployed as
> `9dba3ad2`.
>
> The first freeze would have replaced a working public page with a dead one, and
> its 440 passing tests could not see that. U4 was reopened for
> `source-contract.mjs` and `execution-record.mjs` and is refrozen here; the
> other 14 of 16 frozen modules are byte-identical. The reasons, diffs and
> evidence are in `PCS-MVL-V2-G-REL-01-CLOSURE-01.md`.
>
> | Check | Result |
> | --- | --- |
> | MVL in Node · in Chrome | 449 / 449 · 15 / 15, skipped 0 |
> | 4D · geometric evolution and 5D · PCS-GEF | 45 / 45 · 139 / 139 · 19 / 19 |
> | historical controls | 102, 0 differing lines |
> | mutations of the reopened code | 20 / 20 caught |
> | U8 Mathlib project | rebuilt from an empty directory, `u8-rebuild-01/` |
>
> No capability verdict in section 3 changes. What changed since: the Mathlib
> project has been rebuilt, and the suite passes from an anonymous public clone. U8 step 4 stays **NOT_COMPLETE**.

**Date:** 2026-12-23 (Asia/Taipei)
**Branch:** `feature/pcs-mvl-01` · **Worktree:** `pcs-mvl-final`
**Base of this freeze:** `406ddf5e` · **Development baseline:** `4122d921`
**Project lead:** Alvin Lin

```
ENGINEERING_VERSION                 = FROZEN
SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED
ORIGINAL_SCIENTIFIC_ACCEPTANCE_GATE = FAIL
RELEASE_CANDIDATE                   = HOLD
DEPLOYMENT_STATUS                   = NOT_DEPLOYED
PRODUCTION_ACCEPTANCE               = NOT_ASSESSED
```

**What Alvin authorized is an engineering release with stated capability limits.
It is not a lowering of the original scientific acceptance standard.** Those two
sentences govern how every number below may be quoted.

---

## 1 · What is frozen

Eight implementation units, each with an acceptance document, an evidence
directory, and verified hashes.

| Unit | Status | Freeze commit |
| --- | --- | --- |
| U1 domain and operation legality | IMPLEMENTATION_FROZEN | — |
| U2 symbolic verification, exact counterexamples | IMPLEMENTATION_FROZEN | — |
| U3 mathematical semantic fidelity | REFROZEN_AFTER_CONTROLLED_REOPEN | `02260e37` |
| U4 source and computation evidence contract | IMPLEMENTATION_FROZEN | `2d9e81d5` |
| U5 multi-step proof and inference chains | IMPLEMENTATION_FROZEN | `5f86f850` |
| U6 general counterexample search | IMPLEMENTATION_FROZEN | `2ddecce1` |
| U7 assumptions and load-bearing theorems | IMPLEMENTATION_FROZEN | `187225dd` |
| U8 Lean formalization integration | IMPLEMENTATION_FROZEN, **step 4 NOT_COMPLETE** | `1d82890c` |

Three controlled reopens of frozen modules happened, each with a before-copy and
a diff, none silent: `semantic_fidelity.py` + `sympy_check.py` (G-U5-08 root
cause), `counterexample-search.test.mjs` (two timing-dependent tests), and
`proof-check.mjs` (one claim about Lean that had become false).

## 2 · Verification at this freeze

| Check | Result |
| --- | --- |
| MVL regression | **440 / 440, skipped 0**, 192 s |
| 4D layered viewer | 45 / 45 |
| geometric-evolution | 139 / 139 |
| PCS-GEF | 19 / 19 |
| frozen module integrity | **16 / 16 byte-identical** to their freeze commits |
| evidence manifests | 8 manifests, **134 files, all OK** |
| public input guard | 17 inputs probed, **0 decided** |
| clean-extraction reproduction | 439 / 439 at `1d82890c`, load 18.53 |
| Lean `cap04` | built from scratch, 6 theorems, axioms audited |

**Document-only changes after this point do not re-run the full regression**, per
the closure directive. This freeze's regression was run after the last code
change (the mutation-m2 test and the virtual-environment path fix).

## 3 · Scientific capability — preserved verbatim, not softened

| | Verdict |
| --- | --- |
| CAP-01 | `DEMONSTRATED_WITH_STATED_SCOPE` — and the scope is narrow: no statement kind classified, no formula extracted |
| CAP-02 | `PARTIALLY_DEMONSTRATED` — **third criterion NOT MET, 0 of 67** |
| CAP-03 | `DEMONSTRATED` |
| CAP-04 | `PARTIALLY_DEMONSTRATED` — **`ORIGINAL_ACCEPTANCE_GATE = FAIL`**, prose review **1 of 3** |
| CAP-05 | `PARTIALLY_DEMONSTRATED` — **1 of 6** reproduction kinds |
| G-U7-01 | **OPEN / MITIGATED** — mitigation unverified against its real trigger |
| U8 step 4 | **NOT_COMPLETE** — requires a named human reviewer |
| full natural-language paper proof verification | **NOT_ESTABLISHED** |

**Two of these moved against us during the closure, and both are corrections to
what was previously claimed rather than regressions in the code:**

- **CAP-02's third criterion** went from "not measured" to a measured **0 of 67**.
  Every formula carrying a declared domain was still refused — 38
  `VARIABLES_UNDECLARED`, 29 `ROLE_NOT_EVALUABLE`. The cause is structural:
  `extractFormulas` never sets `freeVariables` and `assertCheckable` requires it,
  so a domain is only half the contract and no formula this path extracts can
  satisfy it unaided.
- **CAP-04's prose column** went from a reported 2 of 3 to **1 of 3**. The earlier
  count credited class C to U6, but that U6 run had a hand-declared index set and
  predicate — it belonged in the structured column. Prose review separates
  nothing.

## 4 · Defects carried forward, by name

| Defect | Status |
| --- | --- |
| G-U7-01 · two load-dependent tests | **OPEN**. Mitigated by sizing the budget (margins 257× and 63× against the shipped 28× and 7×). No assertion relaxed, `DEFAULT_BUDGET` untouched. **The defect would not reproduce**: an unrepaired control passed at load **109.55**, more than three times the load at which it originally failed — so load average is not the operative variable and `…-TIMING-DEPENDENCY-03`'s attribution is incomplete. Because no run exists in which the control fails and the repair passes, the mitigation is unverified and **the defect level is not downgraded** |
| the timing-dependency class | **OPEN** — only the two named tests were repaired |
| layer 5 correspondence | **NOT_ESTABLISHED** everywhere, by design |
| RSS ceiling | sampling then termination, **not** an OS hard limit |
| `HISTORICAL_REMEDIATION` | **PENDING_DECISION** — 20 public commits carry removed source fragments |

Two defects were **found and closed during this closure**, both of which had been
making the suite look healthier than it was:

- **Mutation m2.** A mutation making `createSympyRunner` ignore its options
  entirely survived the whole suite — and that was precisely the mechanism the
  G-U7-01 repair relies on, so the repair would have silently reverted to the
  20 s default with every test green. Closed by a test asserting the overridden
  wall clock is the deadline actually armed. Re-run against the mutation: caught.
- **Seven hardcoded virtual-environment paths.** A machine reboot cleared the
  session scratchpad those paths pointed into, and with it gone every
  SymPy-dependent test in those seven files went to **SKIP while the suite still
  reported green**. Six now read `MVL_PYTHON`; the seventh already did. This
  bears on CAP-05: the 439/439 clean extraction ran with that exact absolute path
  present, so it was a weaker pass than it looked.

## 5 · What this freeze does not establish

1. **No proof has been verified.** A clean audit means the bookkeeping of an
   argument is consistent.
2. **Nothing here bears on any Millennium Prize problem.** The Lean theorems are
   the qubit Pauli identities and three CAP-04 fixtures, all written by this
   laboratory.
3. **PCS does not read natural-language proofs for mathematical error.**
4. **Lean does not run online.** The toolchain runs on a developer machine and the
   result comes from a recorded build log. It is not present in the deployed
   Worker, which has no filesystem to put it on.
5. **PCS has read 4 of 27 statements** of the one registered paper.
6. **A test pass rate is a test pass rate.** 440/440 is not a percentage of
   mathematical verification capability.
7. **AI review is not independent human expert review.** Nothing here has had the
   latter.
8. **Formal-proof code existing is not a formal proof completed.**

## 6 · Development endpoint

U9 is not started. V3 is not started. No feature was extended. Functional
development stops here.

`DEPLOYMENT_STATUS` and `PRODUCTION_ACCEPTANCE` may only change after a push and
a live acceptance run have actually happened. **Neither has.** They are not
marked optimistically and must not be.

Delivery index: `PCS-MVL-V2-FINAL-DELIVERY/MASTER-INDEX.md`.
Rollback baseline: `4122d921`.

---

Values computed and **UNVALIDATED**. Referred to Alvin Lin for final review.
