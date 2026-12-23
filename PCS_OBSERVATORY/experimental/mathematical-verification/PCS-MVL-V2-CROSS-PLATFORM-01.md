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
- The same file: the report test read a download as soon as its name was in the
  folder. It now waits until the browser says the download is complete, and the
  test that an old report cannot be downloaded asks the browser too.

## 4 · Results

All of this is one commit, `a9cc204f9df6addedc874933f2871047b477bc71`. The release
commit after it changes records and evidence only, and is tested again as a whole.

| Where | Node · Python · browser | Laboratory | Failed · cancelled · skipped |
| --- | --- | --- | --- |
| macOS 26.6.1, arm64, this Mac | 26.7.0 · 3.14.7 · Chrome 159 | **498 / 498** | 0 · 0 · 0 |
| Ubuntu 24.04, x64 | 26.7.0 · 3.14.10 · Google Chrome | **498 / 498** | 0 · 0 · 0 |
| Ubuntu 24.04, x64 | 24.22.1 · 3.12.16 · Chromium 158 | **498 / 498** | 0 · 0 · 0 |
| Ubuntu 24.04, arm64 | 26.7.0 · 3.14.11 · Chromium 161 | **498 / 498** | 0 · 0 · 0 |
| Debian container without `ps` | memory and counterexample tests only | 33 / 33 | 0 · 0 · 0 |

| Check | Result |
| --- | --- |
| attacks on the report, 38 and 5 controls | 0 got through, on every machine above; 13 did on `ae65d454` |
| memory refused at 480 places in the analysis | every one that reached the analysis is reported as `BUDGET_EXHAUSTED`; on `ae65d454` none of 470 was |
| 102 historical controls, macOS and Ubuntu | differ from the record in elapsed milliseconds only |
| repairs undone one at a time | **32 of 32** noticed by a test: 29 of the 29 that can be seen on macOS, 31 of the 31 on Ubuntu |
| 4D viewer · geometric evolution · PCS-GEF | 45 / 45 · 139 / 139 · 19 / 19, macOS and Ubuntu |
| Firefox 161, Ubuntu | 7 / 7 (`other-browsers.mjs`) |
| Safari | `NOT_TESTED`. No macOS test machine became free, and on this Mac Safari does not accept remote control; switching that on is a security setting that was not touched |
| Lean 4.35.0, Ubuntu x64, from an empty folder | `Cap04` and `PcsVerify` build; five Pauli theorems rest on `propext`, `Classical.choice`, `Quot.sound`; `SorryControl` names `sorryAx`; `FalseControl` fails; `leanchecker` accepts |
| legitimate results, old code against new | identical, 91,731 characters |

**Lean, precisely.** The compiled files of Mathlib were downloaded from the
Mathlib project's cache. They were not rebuilt from source here, nor on Muse's
machine. What was compiled is PCS's own Lean code.

**Muse's own run** of `ae65d454` stands as recorded: 456 of 474 passed, the live
page not tested, Lean as expected. It is not a result for this commit. A second run
on the released commit has been asked for: `PCS-MVL-V2-MUSE-ACCEPTANCE-01.md`.

**Runs that failed**, all kept, in `raw/regression/` unless named otherwise:

- `failed-1-chromium-*`: on the first candidate, `ef17550b`, Chromium did not start
  on Ubuntu 24.04. That system lets only listed programs build the browser's
  sandbox. The setting was changed on the test machine; the test still runs with
  the sandbox on. 20 browser tests were cancelled in each.
- `failed-1-no-ps-*`: the container lacked a library that Node needs.
- `macos-busy-*`: `ef17550b` on this Mac at load 24, 493 of 495. One failure was
  the compressed memory of section 1, a real defect. The other is G-U7-01, which is
  **still open**.
- `raw/release/failed-macos-busy-3352e59c.out`: the records commit after the release,
  497 of 498 on this Mac at load 58, while it passed in full on all three Ubuntu
  machines. The report test found an empty file. Chrome puts an empty file under the
  final name into the folder just before the full one, every time
  (`raw/downloads/empty-first.out`). The fault was in the test, not in the page, and
  it is older than this closure. It was repaired by waiting for the browser's own
  message, not by waiting longer.

The Linux machines are GitHub's, started by PCS. They are other machines, not
other people. `raw/test-machines.yml.txt` is what they ran.

**Before publishing**, on Cloudflare's preview of `a9cc204f`: 484 of 484 files
identical to git, the other PCS modules 451 of 451, and 16 of 16 tests in Chrome.
The other four put defects back and run only locally.

### The release, and the live site

The release commit is `c8b81a8e`. Its code is that of `a9cc204f`. It was tested again as
a whole, on the same machines: 498 of 498 on macOS and on all three Ubuntu
machines, 0 failed, 0 cancelled, 0 skipped. Output: `raw/release/`.

After it come these records and the repair of the report test. Nothing that the
page loads was changed. That last commit, the newest of this laboratory on `main`,
is the one to test: it cannot hold its own results, so they are in the report to
Alvin and GPT of 2026-12-24.

| <https://planetarycommonstate.org/>, 2026-12-24 | Result |
| --- | --- |
| files of the laboratory against git | 504 of 504 identical |
| the other PCS modules | 451 of 451 identical |
| Chrome, desktop and phone size, 中文 and EN, from this Mac and from Ubuntu | 16 of 16 on both; four more put defects back and run only locally |
| Firefox | 7 of 7, from Ubuntu |

The page was tested only after every file matched. The site can be put back to
`ae65d454` as `ROLLBACK.md` says; that was not needed. Output: `raw/production/`.

## 5 · Not defended, not claimed

- Whoever holds an exported report can edit it, as with any text. So can code
  that changes the report object before exporting it.
- `execute()` accepts a caller's own `runner`. The engine's correctness is outside
  its trust boundary, and it says so.
- Nothing here verifies a proof of a paper or bears on whether a Millennium Prize
  problem is solved. The scientific statuses are unchanged: see
  `PCS-MVL-CURRENT-STATUS.md`.

Values computed and **UNVALIDATED**.
