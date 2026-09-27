# Acceptance to-do — what still needs Alvin's eyes

Everything a machine can check is checked: 2438 tests, 0 fail, 1 skipped and
listed as unverified. What follows cannot be closed by any count.

Upload `primitive-binding-test-paper-v3.md`, whole. Read
`primitive-binding-acceptance-report.md` beside the page; never feed it.

## A — the page's own numbers

| | What to look for | Verdict |
| --- | --- | --- |
| A1 | Line one reads `SOURCE PRIMITIVES 26 DRAWN · 6 PLACED · 36 NOT BUILDABLE` | |
| A2 | Line two reads `OF THOSE 6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT · 5 THIS DICTIONARY · 1 NOT SETTLED` | |
| A3 | No third line. `ATTRIBUTION NOT CONSERVED` must **not** appear | |

## B — the figures a machine cannot judge

| | What to look for | Verdict |
| --- | --- | --- |
| B1 | **#6 point cloud** — eight cube corners and one point at the centre | PASS 2026-09-28 |
| B2 | **#16 trajectory** — a closed circle, not an arc | PASS 2026-09-28 |
| B3 | **#24 Möbius band** — one-sided, with a visible edge | PASS 2026-09-28 |
| B4 | **#12 vector** — an arrow leaving its stated point of application, not the origin | |
| B5 | **#15 isosurface** — a sphere. It was empty until today; fixed and machine-verified, never seen | |
| B6 | **#17 region** — interior points and a band of samples near ∂Ω. Also empty until today | |
| B7 | **#18 open mesh** looks open where **#9** looks closed | |
| B8 | **#19 4D state** — one point, and the card saying q₄ is present and off the axes | |

## C — cards that must carry no figure

| | What to look for | Verdict |
| --- | --- | --- |
| C1 | Every orange card is empty of geometry. A drawing on one would mean the system invented it | |
| C2 | `#44 SOLID` reads "a grid without them is a container" | |
| C3 | `#43 POINT_CLOUD` reads NOT SETTLED and blames neither side | |
| C4 | `#54 REGION` refuses in entry 16's own words, "f < 0 is a common convention rather than a universal one" | |

## D — entry 17's freeze

The registry records how each human gate was accepted, and it is not flattering.

| Gate | How it stands | Verdict |
| --- | --- | --- |
| 17.43 | walked together, passed | PASS 2026-09-27 |
| 17.44 | **no individual verdict**; accepted under the blanket "17 pass" | |
| 17.45–17.50 | accepted under the same blanket pass | |
| — | machine half of 17.43 and 17.44 now proven: axes read `q1 (role UNKNOWN) …`, hidden `[4]` | machine PASS |
| — | general acceptance (總驗收) | PENDING |

## E — known and deliberate, needing your decision rather than your eye

| | | Decision |
| --- | --- | --- |
| E1 | Cross-sentence **attributes** are not read. A name resolves across sentences; an attribute does not. The v3 paper was rewritten rather than the binder taught to guess | build / leave |
| E2 | Entry 16's design notes still carry a stale `NOT FROZEN` line. The registry is canonical and says FROZEN; I did not edit a frozen entry's document | correct / leave |
| E3 | The 17 binding schematic was asked of GPT and has not arrived | wait / drop |
| E4 | D1 read quota is exhausted, so the evidence-ledger panel shows STALE — LAST KNOWN DATA. Unrelated to the binder; needs a quota decision | act / wait |
