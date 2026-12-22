# 19 · Release candidate manifest

> **Amendment 1 · 2026-12-23.** Refrozen after G-REL-01, as a **limited
> engineering release** and deployed as `9dba3ad2`. Current statuses: `../PCS-MVL-V2-FREEZE-RECORD-01.md`.
> U4 is now `REFROZEN_AFTER_CONTROLLED_REOPEN`; 14 of 16 frozen modules are
> byte-identical and two were reopened. The four capability gates below that read
> FAIL, PARTIAL, OPEN or NOT_COMPLETE still do.

**`ENGINEERING_VERSION = FROZEN`** · **`RELEASE_CANDIDATE = HOLD`**
Date 2026-12-23 (Asia/Taipei). Computed and UNVALIDATED.

| | |
| --- | --- |
| branch | `feature/pcs-mvl-01` |
| V2 development baseline | `4122d921` (MVL v1 PRODUCTION_FROZEN, on `origin/main`) |
| commits since baseline | see `21-git-commit-index.txt` |
| deployed | **no** |

## Unit status

| Unit | Status |
| --- | --- |
| U1 domain and operation legality | IMPLEMENTATION_FROZEN |
| U2 symbolic verification, exact counterexamples | IMPLEMENTATION_FROZEN |
| U3 mathematical semantic fidelity | REFROZEN_AFTER_CONTROLLED_REOPEN (`02260e37`) |
| U4 source and computation evidence contract | IMPLEMENTATION_FROZEN (`2d9e81d5`) |
| U5 multi-step proof and inference chains | IMPLEMENTATION_FROZEN (`5f86f850`) |
| U6 general counterexample search | IMPLEMENTATION_FROZEN (`2ddecce1`) |
| U7 assumptions and load-bearing theorems | IMPLEMENTATION_FROZEN (`187225dd`) |
| U8 Lean formalization integration | IMPLEMENTATION_FROZEN (`1d82890c`), **step 4 NOT_COMPLETE** |

## Release gates

| Gate | Verdict |
| --- | --- |
| every unit frozen with acceptance document and evidence | PASS |
| frozen modules byte-identical to baselines | PASS — 16/16 |
| mutation rounds | PASS — U6 12/12, U7 16/16, U8 13/13, U3 reopen 4/4, repair 6/6, m2 closed |
| 102 historical controls | PASS — zero substantive differences, eight families |
| clean-extraction reproduction | PASS — 439/439 under load 18.53 |
| full regression at this freeze | PASS — MVL 440/440, **skipped 0**; 4D 45/45; geometric-evolution 139/139; GEF 19/19 |
| public input channel free of the G-U5-08 route | PASS on 17 probed forms |
| licensing and restricted-text | PASS |
| **CAP-04 — the plan's stated single acceptance test** | **FAIL — prose review 1 of 3** |
| CAP-02 third criterion | **FAIL — measured, 0 of 67** |
| CAP-05 independent reproduction | **PARTIAL — 1 of 6 kinds** |
| G-U7-01 | **OPEN** — mitigated, mitigation unverified |
| U8 step 4 | **NOT_COMPLETE** — requires a human reviewer |

## Why the engineering is FROZEN but the candidate is HOLD

The two are different claims and are kept apart deliberately.

**FROZEN** says the code has stopped moving and is evidenced: units frozen,
modules hash-matched, mutations closed, regression green with nothing skipped,
reproduction from a clean extraction of its own commit.

**HOLD** says four required acceptance conditions are not met. Two of them were
**measured during this closure and moved against us** — CAP-02's third criterion
from "unmeasured" to a definite 0 of 67, and CAP-04's prose column from a
reported 2 of 3 to 1 of 3. Neither is a regression in the code; both are
corrections to what was previously claimed about it.

## A release that would be honest

If Alvin chooses to publish, the defensible claim is narrow and should be stated
in these words or their equivalent:

> PCS-MVL holds a paper's dependency structure, refuses what it cannot read,
> finds a general counterexample over a human-declared index set with an exact
> witness, and runs a Lean kernel check with a full axiom audit — each with a
> stated scope. **It does not read natural-language proofs for mathematical
> error, and it has verified no proof.**

What must not be claimed: automatic verification of papers; any capability figure
derived from a test pass rate; online Lean execution (the toolchain runs on a
developer machine, never in the deployed Worker, which has no filesystem to put
it on); or any bearing on a Millennium Prize problem.
