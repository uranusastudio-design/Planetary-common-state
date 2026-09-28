# Acceptance — walked together 2026-09-28, verdict "都好了"

Walked item by item on the live page, `binding-17-switcher-v1` / pipeline
`s3-s5-v22`, with Alvin following. Claude reported what each item showed;
Alvin gave the verdict. Recorded below as it happened, including the one item
Claude could not read and the numbering Claude got wrong.

Everything a machine can check is checked: 2438 tests, 0 fail, 1 skipped and
listed as unverified. What follows cannot be closed by any count.

Upload `primitive-binding-test-paper-v3.md`, whole. Read
`primitive-binding-acceptance-report.md` beside the page; never feed it.

## A — the page's own numbers

| | What to look for | Verdict |
| --- | --- | --- |
| A1 | Line one reads `SOURCE PRIMITIVES 26 DRAWN · 6 PLACED · 36 NOT BUILDABLE` | **PASS** 2026-09-28 |
| A2 | Line two reads `OF THOSE 6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT · 5 THIS DICTIONARY · 1 NOT SETTLED` | **PASS** 2026-09-28 |
| A3 | No third line. `ATTRIBUTION NOT CONSERVED` must **not** appear | **PASS** 2026-09-28 |

6 + 13 + 11 + 5 + 1 = 36, matching NOT BUILDABLE. Conservation shown holding
on the live page rather than computed locally.

## B — the figures a machine cannot judge

| | What to look for | Verdict |
| --- | --- | --- |
| B1 | **#6 point cloud** — eight cube corners and one point at the centre | PASS 2026-09-28 |
| B2 | **#16 trajectory** — a closed circle, not an arc | PASS 2026-09-28 |
| B3 | **#24 Möbius band** — one-sided, with a visible edge | PASS 2026-09-28 |
| B4 | **#12 vector** — an arrow leaving its stated point of application, not the origin | **PASS** 2026-09-28 · arrow tail on the orange marker at (0,0,0), labelled `a`, the source's own symbol |
| B5 | **#15 isosurface** — a sphere | **PASS** 2026-09-28 · a sphere, 1238 vertices / 2472 faces, card carrying the extraction fingerprint and "declared by this picture, not by the source" |
| B6 | **#17 region** — interior points and a band near ∂Ω | **PASS** 2026-09-28 · orange boundary-band samples around green interior points; `interior side NEGATIVE · declared by the source`, `boundary EXCLUDED` |
| B7 | **#18 open mesh** looks open where **#9** looks closed | **PASS** 2026-09-28 · #18 carries an orange boundary edge and answers NOT_WATERTIGHT against prose that claims it encloses a solid; #9 has none and answers WATERTIGHT |
| B8 | **#19 4D state** — one point, q₄ present and off the axes | **PASS** 2026-09-28 · confirmed by pixel inspection, 95 cyan pixels in a ~10 px disc; card reads `q4 = 4 · role UNKNOWN · present, not on an axis` and `source projection NOT STATED` |

## C — cards that must carry no figure

The card numbers first written here were taken from the paper as it stood
before the 4D statements were added, and every one of them was wrong by two.
The table was wrong, not the page. Corrected, and checked by content rather
than by number.

| | What to look for | Verdict |
| --- | --- | --- |
| C1 | No orange card carries geometry | **PASS** 2026-09-28 · 62 cards, 36 orange, **0 canvases among them** — a refused figure is given no surface to draw on, rather than an empty one |
| C2 | `#46 SOLID` reads "a grid without them is a container" | **PASS** 2026-09-28 |
| C3 | `#45 POINT_CLOUD` reads NOT SETTLED and blames neither side | **PASS** 2026-09-28 · "9 points are declared and 4 were read … so neither side is blamed" |
| C4 | The region refusals, in entry 16's own words | **PASS** 2026-09-28 · `#37` for an unstated interior side and `#55` for inner radius 3 against outer 2. **Claude could not read the third card** — the browser tool's filter blocked it — so this one rests on Alvin's own reading, not on a report |

## D — entry 17's freeze

The registry records how each human gate was accepted, and it is not flattering.

| Gate | How it stands | Verdict |
| --- | --- | --- |
| 17.43 | walked together, passed | PASS 2026-09-27 |
| 17.44 | **no individual verdict**; accepted under the blanket "17 pass" | closed by general acceptance 2026-09-28 |
| 17.45–17.50 | accepted under the same blanket pass | closed by general acceptance 2026-09-28 |
| — | machine half of 17.43 and 17.44 now proven: axes read `q1 (role UNKNOWN) …`, hidden `[4]` | machine PASS |
| — | general acceptance (總驗收) | **CLOSED** 2026-09-28 — 「17的總驗收也收掉」. 17.44 still had no walk of its own, and the registry keeps saying so |

## E — known and deliberate, needing your decision rather than your eye

All four were answered 「都做」 on 2026-09-28 and three are done.

| | | Outcome |
| --- | --- | --- |
| E1 | Cross-sentence **attributes** | **DONE**. Joined only when the next sentence opens with an anaphor and the current one names that primitive exactly once. The card shows the join: `read across a sentence break from: "…"`. Building it found two faults of the same habit — a consumed sentence being read twice, and an ambiguity guard counting collapsed mentions where `oncePerSentence` had already hidden the ambiguity |
| E2 | Entry 16's notes said NOT FROZEN | **DONE**. The heading now agrees with the registry. The boxed NOT FROZEN further down is the freeze rule's own conditional and was left standing; what follows it records that step 9 happened |
| E3 | The 17 binding schematic | **ARRIVED and checked**, six panels. (a) (d) (e) (f) already held; (b) and (c) were gaps and were built |
| E4 | D1 read quota | **NOT DONE, and not mine**. The API handlers are not in this repository, so the query burning reads could not be found from here; the remedies — wait for the daily reset, reduce reads, change plan — all belong to the account |

## New since the walk, and unaccepted

| | What to look for | Verdict |
| --- | --- | --- |
| N1 | On a 4D card, three buttons `P123 · q1 q2 q3`, `P124 · q1 q2 q4`, `P134 · q1 q3 q4`, appearing only there | |
| N2 | Pressing one moves the point and the readout says `DRAWN UNDER … SHOWS … HIDES … THE SOURCE STATE IS UNCHANGED` | |
| N3 | Both 4D cards say `projected position (1, 2, 3) shared with …· NOT MERGED` | |
| N4 | A region whose interior is declared in the following sentence binds, and the card says `read across a sentence break from: "…"` | |
