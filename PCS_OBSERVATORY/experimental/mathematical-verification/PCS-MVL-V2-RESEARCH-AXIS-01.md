# PCS-MVL V2 · The research axis: geometry, time t, temperature T

**2026-12-24.** Whether it is on the live site is said in the newest amendment of
`PCS-MVL-V2-FREEZE-RECORD-01.md`.

## 一般人先看這裡

《千禧年七題不是孤島》是 Alvin 的研究方向：把七個千禧年難題放在同一個基礎上看，也就是
幾何、時間、溫度。這次把這個方向變成 PCS 可以檢驗的東西。它能支持，也能推翻。

| 問題 | PCS 的答案 | 為什麼 |
| --- | --- | --- |
| 幾何、時間、溫度，三者本身是連在一起的嗎？ | **支持** | 這是定理。只看熱怎麼隨時間散掉，就能讀回形狀的面積、周長和角。但讀不回全部。 |
| 有沒有同一類機制，出現在七題的好幾題裡？ | **部分支持** | 「熱流」這一類方程在五題裡有定理或題目本身作依據：龐加萊、黎曼、納維—斯托克斯、霍奇、楊—米爾斯。每一題散開的東西不一樣，所以是同一類，不是同一個。BSD 只是長得像，P vs NP 沒找到。 |
| 七題的官方題目，是不是每一題都講到溫度？ | **推翻** | 七份官方文件有六份的正文沒有「溫度」。這不是 Alvin 的主張，是用來測試工具敢不敢說「不」。 |
| 七題有共同的數學或物理起源嗎？ | **還不能說** | 好幾題用到同一類工具，不等於來自同一個源頭。需要一條定理從同一個原理推出其中兩題以上，目前沒找到。 |

PCS 沒有證明任何一題，也不判斷哪一題解開了。

## What was asked

Alvin, 2026-12-24: 「你可以幫忙加嗎」, on a plan worked out with GPT: no U9, no V3,
keep improving V2; the axis is fixed as geometry, time, temperature, mathematics and
physics; reuse what PCS has; do not presuppose the conclusion. This is a controlled
reopening for that work. Alvin then ordered the release, its acceptance and a new
freeze: 「推送 驗收 在凍結」.

## What was added

| File in `research-axis/` | What it does |
| --- | --- |
| `index.html`, `page.mjs`, `axis.css` | the page, Chinese and English, computed in the visitor's browser |
| `axis.mjs` | the table of seven problems, its levels, sources and refutations, and the four questions |
| `checks.mjs` | ten checks, each with a version made wrong on purpose |
| `cross_check.py`, `cross-check-results.json` | the same quantities again in SymPy and mpmath, sharing no code |
| `official_text_census.py`, `official-text-census.mjs` | how often certain words occur in Clay's seven documents: counts and hashes, no text |
| `../research-axis.test.mjs` | 23 tests |
| `other-browsers.mjs` | the page in Firefox and Safari |

The laboratory's front page gained one panel that links there. The checks run on
engines PCS already had: the 5D geometric-evolution engine and its 50-digit
expressions, and this laboratory's Γ and ζ.

## The levels

An entry says how firmly something is there: in the problem itself, in the accepted
proof, in an equivalent form, in a theorem next to it, the same shape only, or not
found. They are kinds, not a score, and they are never added up.

The four verdicts are computed from the table, the word counts and the checks. They
are not typed in: if the checks fail, or the counts change, the verdicts change, and a
test makes that happen.

## The checks

| Check | Result | Made wrong on purpose |
| --- | --- | --- |
| a rod twice as long cools four times as slowly | ratio 4 | time ten percent fast |
| the shape of a plate, read from its heat | area 1.5, perimeter 5, four right angles | same area, other perimeter |
| Poincaré: curvature evens out like heat | the spread falls from 3.43 to 0.04 | wrong speed; time backwards |
| Riemann: the first zero of ζ from a heat function | 14.134725142, as known | wrong mirror; heat run forwards |
| Navier–Stokes: a vortex dies down at the speed of heat | both sides agree | half the speed |
| Yang–Mills: heat on SU(2) has a gap | 3/4 | wrong levels |
| Hodge: what remains when heat has spread counts the holes | sphere 1, 0, 1; torus 1, 2, 1 | one triangle cut out |
| BSD: two curves have the same mirror | both sides agree | one count changed; sign flipped |
| P vs NP: cooling reaches the fewest mistakes | 0 and 1 | no cooling |
| the Earth: value against data | 255 K computed, 288 K observed | a flat disc |

Every wrong version is caught. The Earth keeps its difference of 33 degrees: the
formula has no atmosphere, and the page says so.

## Limits

- The checks compute examples. None of them bears on whether a problem is solved.
- The levels are PCS's own reading of the sources. No independent expert has reviewed
  them. "Not found" is not "does not exist".
- The word counts say whether a word occurs, not what a document means.
- NASA's page prints a black-body temperature of 254.0 K. Its own inputs give 255.1 K
  here; a reflection of 0.306 instead of the printed 0.294 would give 254. Both numbers
  are shown.
- Clay changed its groups on 23 December 2026: BSD moved to "Active". The page gives the
  groups as read on 24 December.

## Found on the way

- Perelman's temperature was first entered as part of the accepted proof. The
  section is titled an analogy by its author, so it is entered as "same shape only".
- A statement about "holes" was too wide for the Hodge conjecture, which is about Hodge
  classes only.
- A coefficient came out as −0, met by a test against a product formula.
- A link to one problem did not open it when the page was already loaded.
- Safari on GitHub's Mac refused to read the heat picture back (`InvalidStateError`), so
  one of three Safari tests failed. In the same browser an ordinary canvas failed the
  same way and one kept in plain memory did not. The picture is now kept in plain
  memory; Safari passes 3 of 3, and a screenshot shows the plate. Whether a person's
  own Safari was ever affected was not tested.
- The first run on the live site failed one test in Chrome, on two machines. The test
  asked for `research-axis/index.html`, which the site redirects to the folder, and
  waited for the old address. The page was right and the test was wrong. The first repair
  failed 2 times in 124 on Linux, because it could read the page before it had content;
  the second failed 0 times in 124.

## Repaired after Muse read the page against its sources

Muse ran the suite (531 of 531, Linux, Node 24.22.1) and then did what no test can: it
read the table against the sources and sent seven points. Each was checked here against
the text it names. Alvin then ordered: 「重開研究軸頁面 修好推上正式站凍結」.

| Point | Found to be | Done |
| --- | --- | --- |
| Hodge, temperature: held to a lower bar than Poincaré | right | lowered to "same shape only"; a test now holds every row to one rule |
| Yang–Mills, time: the source has no such sentence | the page is right | nothing: Jaffe and Witten call the energy the generator of time translation, in sections 3 and 5 |
| Riemann, geometry: the source has neither the circle nor Weil | half right | Bombieri's section IV has Weil; the circle needed a source, and "comes from" became "can be derived from" |
| BSD: the mirror has no direct source | right | Atkin–Lehner added beside modularity |
| Poincaré: Perelman's first paper alone is not the proof | right | Hamilton, Perelman's other two papers, and Morgan–Tian added |
| Question 2: five kinds of heat are one family, not one mechanism | right | "one mechanism" became "one kind of mechanism" |
| Hodge, heat: "what remains are the holes" is too loose | right, in Chinese | the number that remains equals the number of holes |

No verdict changed, no check changed, and no number changed.

## Status

```
RESEARCH_AXIS    = IMPLEMENTED_TESTED, on the live site
SHARED_MECHANISM = SUPPORTED_IN_PART
SHARED_ORIGIN    = NOT_ESTABLISHED
```

Next, if Alvin wants it: a heat-equation entry in the PCS-GEF formula library with its 5D
template, and observed temperatures from the Earth view set against the values.

Values computed and **UNVALIDATED**.
