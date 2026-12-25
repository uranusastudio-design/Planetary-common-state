# PCS Formula Library

The public page of the formula and model library. `data.json` is made by a program in a
private repository, from the results of its checks:

    python make_site.py <this directory>

Nothing here is edited by hand, and nobody chooses a mark. `verdict.py` there takes it
from what the checks wrote:

| Mark | Meaning |
|---|---|
| `PASSED` | computed, it agrees, and a version with a deliberate mistake was caught |
| `EXAMPLES` | only examples were computed, and they agree |
| `OPEN` | not decided: only units, only a rearrangement, or nothing that can be checked |
| `FAILED` | a check did not agree, or did not catch the wrong version |

An entry that fails stays in the list and is marked. `PASSED` is not a proof. No entry says
whether a Millennium problem is solved. The page holds formulas, our own words and places
in the sources, no text of a source. Its own code sends nothing. The
site's host, Cloudflare, adds its visit counter to this page, as it does to other pages.

A visitor can put numbers into the formulas that need only ordinary functions and finite
sums. `calc.mjs` works them out in the browser from the steps in `data.json`; it has no
`eval`. What it says is about those numbers only and never changes a mark.
`calc-cases.json` holds the values SymPy gave at 40 digits, and `calc.test.mjs` compares
every formula with them. Formulas with integrals, derivatives, limits, infinite sums or
special functions cannot be tried here.

The page is separate from PCS-MVL V2, which is frozen. Tests: `node --test library.test.mjs calc.test.mjs`.
Firefox and Safari on the live page: `other-browsers.mjs`.
