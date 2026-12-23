# PCS-MVL V2 · cross review by GPT, and the controlled reopening

> **Amendment 1 · 2026-12-24.** All eight findings are now repaired. CROSS-06,
> CROSS-07 and CROSS-08 were closed in a second controlled reopening. The repairs
> of CROSS-01 and CROSS-02 below were attacked again and **were not complete**: 13
> of 38 attacks still got through. None does now. `chrome.mjs`, listed in section 4
> as waiting without limit, no longer does. See `PCS-MVL-V2-CROSS-PLATFORM-01.md`.

**Date:** 2026-12-23 (Asia/Taipei) · **Reviewed version:** `8757ad60`

```
CROSS-01 to CROSS-05  = REPAIRED
CROSS-06 to CROSS-08  = OPEN
DEPLOYMENT_STATUS     = DEPLOYED (7ff3ee0d)
PRODUCTION_ACCEPTANCE = PASS
REFREEZE              = FROZEN (2026-12-23)
```

Alvin authorized the reopening on 2026-12-23: 「授權受控重開  修 CROSS-01 到 05」.
Pushing and deploying were a separate decision, given the same day after the
results were shown: 「推送部署」. After acceptance on the live site he refroze the
release: 「重新凍結」. CROSS-06 to CROSS-08 stay open inside the freeze; acting on
them needs a new instruction from him.

GPT read the published files and used the live page. It did not rerun the Node
suite, the historical controls, Lean or the browser automation. This is a review
by an AI, not by an independent human expert.

## 1 · Findings

| | Finding | Confirmed here | State |
| --- | --- | --- | --- |
| CROSS-01 · P0 | an item with nothing computed could say `BOUND` itself, and the report attributed it to the author | reproduced | repaired |
| CROSS-02 · P0 | the evidence and certification beside a computed result could be replaced by the caller | reproduced | repaired |
| CROSS-03 · P1 | a report stayed downloadable after a later import or computation | confirmed | repaired |
| CROSS-04 · P1 | evaluating an expression was reported as `NUMERICAL_PASS`, though no claim was tested | confirmed | repaired |
| CROSS-05 · P1 | a file was cut at 4,000,000 characters without a word | confirmed | repaired |
| CROSS-06 · P2 | the cause given for the first failed production run is stated more strongly than the evidence allows | agreed | open |
| CROSS-07 · P1 | older documents mix superseded statuses with current ones | agreed | open |
| CROSS-08 · P1 | the axiom of the Lean negative control sits in the reusable library (`lean/cap04/Cap04/ClassB.lean`) | confirmed | open |

CROSS-01 and CROSS-02 could not be reached from the public page, which passes no
contract and no execution record. They were open to anyone calling
`buildReport()` in code. Both are older than the SHA-256 repair of G-REL-01.

## 2 · The repairs

| | Change |
| --- | --- |
| CROSS-01 | `buildReport()` refuses an item that carries a `binding` (`ITEM_BINDING_NOT_ACCEPTED`). It works the binding out itself, and reads each field of an item once. |
| CROSS-02 | Beside an execution, evidence and certification come from the raw engine result. The same content may be repeated; different content is refused (`ITEM_EVIDENCE_NOT_DERIVED`). |
| CROSS-03 | Importing or computing marks an existing report out of date: a notice appears, both downloads switch off, the text stays. Building again clears it. |
| CROSS-04 | The row says `VALUE_COMPUTED`: the expression evaluated to the recorded value, and no statement was tested. |
| CROSS-05 | A longer file is held: `EXTRACTION_HOLD`, its true size, the reason, and what to do instead. No part of it is counted or left in the box. |

Refusing was chosen over quietly correcting, as this module already did for
statuses: an attempt to upgrade a verdict should be visible.

`VALUE_COMPUTED` is a word for a report row. The twelve mathematical statuses of
`verification-status.mjs` are unchanged.

### Contract and test changes

- `verification-report.mjs` (U4) now refuses two kinds of input it used to accept.
- `proof-audit.mjs` (U5) said that file was "unmodified". It now says it was
  reopened. This is its only change, and one assertion in `proof-step.test.mjs`
  follows it.
- One assertion in `browser-e2e.test.mjs` expected `NUMERICAL_PASS` for an
  evaluation. That expectation was the defect, and it now expects
  `VALUE_COMPUTED`. No other existing assertion was changed or removed.
- A caller that inspects a status with an inherited name such as `constructor`
  now gets `UNKNOWN_STATUS`; the old check let it through.

## 3 · Evidence

Everything is under `cross-review-01/raw/`.

| Question | Result | File |
| --- | --- | --- |
| Do the new tests fail on the old code? | yes: 6 of 8 report tests, 3 of 3 page tests | `mutations-round2.out` |
| Does each repair have a test that notices its absence? | **27 of 27** mutations caught | `mutations-round2.out` |
| Did any legitimate answer change? | 100,983 characters of scenario output **identical** to `8757ad60` | `scenarios.out` |
| 102 historical controls | same, apart from elapsed milliseconds | `historical-controls.out` |
| Full regression on `4c719eab` | MVL **474 / 474** (457 Node, 17 Chrome); 4D 45, geometric evolution 139, GEF 19; 0 skipped | `regression.out` |
| Does it look right? | desktop and mobile, 中文 | `screens/` |

Two runs of the mutation script failed for reasons of their own and count as no
evidence. The first gave the browser tests an empty address
(`mutations-harness-failure.out`). In the second, four browsers at once exhausted
an 8 GB machine, one died while starting, and the script waited for it until it
was stopped. It now runs two browsers at a time with a time limit, and a trial
without a result is repeated, never counted as caught; that happened twice in
round 2.

### On the live site

| Step | Result | File in `production/` |
| --- | --- | --- |
| Cloudflare preview, before `main` moved | Chrome 13 / 13; 426 of 426 files identical to git | `preview-*.out` |
| Waiting for the site to serve the whole commit | complete on the sixth comparison, about three minutes after the push | `compare-try-1.out` to `-6.out` |
| planetarycommonstate.org | 426 of 426 files identical; the other PCS modules, 450 of 450, unchanged | `compare-try-6.out` |
| Chrome on the live page | **13 / 13**; the four negative controls run only locally | `prod-browser.out` |

The page was tested only after every file matched. Rollback point: `8757ad60`.

## 4 · Left as it is

- `execute()` accepts a `runner`, so code can supply its own engine and still
  receive a record made here. Its trust boundary says that the engine's
  correctness is not checked.
- `test-support/chrome.mjs` waits without limit if the browser dies midway.
- No capability verdict changes. CAP-02 is 0 of 67, the original CAP-04 gate is
  FAIL, CAP-05 is partial, G-U7-01 is open, U8 step 4 is `NOT_COMPLETE`. Nothing
  here verifies a proof of a paper or bears on whether a Millennium Prize problem
  is solved.
