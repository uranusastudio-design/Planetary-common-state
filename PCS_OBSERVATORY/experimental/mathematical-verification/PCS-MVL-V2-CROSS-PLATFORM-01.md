# PCS-MVL V2 · cross-platform closure

**Date:** 2026-12-24 (Asia/Taipei) · **Reopened from:** `ae65d454`

Alvin authorized this controlled reopening on 2026-12-24, on GPT's directive
"PCS-MVL V2 — FINAL CROSS-PLATFORM CLOSURE", after Muse ran `ae65d454` on a second
machine: 474 tests, 456 passed, 1 failed, 17 cancelled for want of a browser; with
a browser, 16 of 17 passed. Only defects that were found are repaired. No
scientific capability is added, and U9 and V3 were not started.

## 1 · What was wrong

| | Finding | Repair |
| --- | --- | --- |
| Memory limit · P0 | A test expected `memoryHardLimit === false` everywhere. That is true on macOS and false on Linux, where the kernel does hold the limit. The records said a limit "cannot be set at all"; that was one measurement on one Mac. | Each run measures its own limit and reports one of four states. The tests compare that with a measurement of their own. |
| Memory limit · P0 | **Worse, and found on the way:** when the Linux limit was hit, the analysis swallowed Python's `MemoryError` and answered `UNDECIDED`, `DOMAIN_NOT_ESTABLISHED`, or an ordinary verdict. No case turned a verdict into its opposite. | A refused allocation always ends as `BUDGET_EXHAUSTED`, reason `MEMORY`. |
| Memory limit · P0 | **Found while testing the repair:** on a Mac short of memory, a process holding 530 MiB showed an RSS of 9 to 88 MiB, because macOS had compressed the rest. RSS was the only thing compared with the ceiling, so the ceiling failed just when it was needed. | The total that the process holds is compared too: the kernel's `footprint` on macOS, RSS plus swap on Linux. If only RSS can be read, the result says so. |
| CROSS-02 · P0 | **Not fully closed before.** The engine's result was frozen at its surface only, so the evidence of a finished run could still be edited in place, and a report without a contract said nothing. | Records are frozen all the way down. A record not made by this run is marked `NOT_PRODUCED_HERE` in every report. |
| CROSS-01 · P0 | The word `BOUND` was refused as a field, but a line break in the name of a check could still draw a `BOUND` line, or a whole verdict, in the exported Markdown. | Text from outside stays on its line and cannot take the form of the report's own words. |
| Browser · P1 | A test compared the room for the document with the size of the window: 1265 against 1280, the difference being a 15-pixel scrollbar. The page was not at fault. | The window, the scrollbar, the room, and real overflow are measured apart. A page wider than the room beside a scrollbar now fails, which the old check could miss. |
| CROSS-06 · P2 | The cause of the first failed production run was stated more strongly than its evidence. | Amended in `PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md`. |
| CROSS-07 · P1 | Superseded and current statuses stood side by side; 67 domains guessed by the program were called "declared". | `PCS-MVL-CURRENT-STATUS.md` is the one current page. 34 historical records carry their date and point to it. |
| CROSS-08 · P1 | A false axiom, `2 = 1`, stood in the reusable Lean library. No theorem used it. | Moved to `lean/cap04/controls/`, which nothing imports. |

Also repaired, both noted as open before: the browser helper waited forever if
the browser died; and `readRss` depended on `ps`, which small Linux containers
lack, so the memory of a run could go unwatched without a word.

CROSS-03, CROSS-04 and CROSS-05 were already repaired and are tested again here,
not developed again.

## 2 · The memory limit, by platform

| | macOS 26.6.1, arm64 | Ubuntu 24.04, x64 and arm64 |
| --- | --- | --- |
| `RLIMIT_AS`, `RLIMIT_DATA` at 1 GiB | refused | accepted, and memory beyond it is refused |
| the same at 512 GiB and more | accepted and enforced: a process starts with about 415 GiB mapped | not relevant |
| `RLIMIT_CPU` at 1 s (PCS never uses it) | fires after 1.0 s | fires after 1.0 s |
| parent samples every 250 ms and kills | works: RSS and `footprint` | works, with or without `ps`: RSS, and RSS plus swap |
| what RSS alone would miss | compressed and swapped memory, measured here | swapped memory |
| wall clock, kill, nothing left behind | works | works |
| a spike between two samples | not guaranteed to be caught | not guaranteed outside the budgeted analysis |

A result says which holds for that run, in `resources.inProcessMemoryLimit`:
`VERIFIED_IN_FORCE`, `ACCEPTED_NOT_VERIFIED`, `REFUSED_BY_PLATFORM` or
`NOT_REPORTED`. Other systems were not measured.

## 3 · Changed tests

No assertion was reversed or removed to make a run pass. Changed:

- `counterexample-search.test.mjs`: three assertions that said "false" now say
  "what an independent measurement finds", with macOS pinned to refused and Linux
  to enforced. One test was renamed because its name stated the wrong claim.
- The same file: the shipped limits themselves, 1 GiB, 20 s and 250 ms, are unchanged.
- `browser-e2e.test.mjs`: `clientWidth === 1280` became "the window is 1280, and
  only a scrollbar takes room from it".

## 4 · Results

Pending: this file is part of the candidate that is being tested.

## 5 · Not defended, not claimed

- Whoever holds an exported report can edit it, as with any text. So can code
  that changes the report object before exporting it.
- `execute()` accepts a caller's own `runner`. The engine's correctness is outside
  its trust boundary, and it says so.
- Nothing here verifies a proof of a paper or bears on whether a Millennium Prize
  problem is solved. The scientific statuses are unchanged: see
  `PCS-MVL-CURRENT-STATUS.md`.

Values computed and **UNVALIDATED**.
