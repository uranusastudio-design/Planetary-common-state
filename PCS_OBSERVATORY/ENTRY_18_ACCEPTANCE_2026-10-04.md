# Entry 18 · 4D Vector — acceptance, 2026-10-04

Frozen by Alvin, 2026-10-04: 「通過 凍結」.

Walked 默契-style on the deployed page: Claude reported each item from the
code and the live bodies, Alvin judged. No PASS in this file was recorded by
Claude on its own authority.

## What was deployed

Cache token `entry-18-renderer-v1`. Index verified, and then — because an
index that names a token proves nothing about what the token serves — the
seven module bodies were hashed live and against the working tree:

    research-workspace.js             ea5d2c123378
    research-workspace-runtime.js     9385e6164dbf
    pcs-generic-model-space.js        3c6837f8a6e4
    pcs-primitive-4d-vector.js        19501699af54
    pcs-primitive-4d-vector-render.js 259c506983b9
    pcs-primitive-scene.js            932355119e71
    pcs-primitive-source-binding.js   1bf4e284a12c

All seven matched. Live at 2026-10-04 18:03:03 CST.

Suite at the time of the freeze: 2517 tests, 0 fail, 1 skipped. The skipped
one is environment-gated and is reported as unverified, not as passing.

## The seven items

**E1 · counts and attribution.** 69 figures → 32 bound (12 `BOUND`,
20 `BOUND_LOCAL_FRAME`), 37 `NOT BUILDABLE`. Five-way refusal split:
`SOURCE_CONTRADICTION` 6, `SOURCE_INCOMPLETE` 14, `SOURCE_SILENT` 11,
`DICTIONARY_LIMIT` 5, `UNATTRIBUTED` 1. Conservation holds: 37 classified,
37 summed.

`DICTIONARY_LIMIT` went from 6 to 5. The dictionary's own count of what it
cannot draw went down by one, which is the only honest way to say that an
entry was added.

**E2 · the figures carry ink.** `#28 (1,2,3,4)`, `#29 (1,2,3,9)`,
`#30 (5,0,0,0)` source-anchored, `#31 (1,2,2,4)` Euclidean,
`#32 (3,1,0,0)` Minkowski. The canvas census test asserts that every figure
the page says it drew puts marks on the canvas.

**E3 · axis names.** `v1 (role UNKNOWN) · v2 (role UNKNOWN) · v3 (role
UNKNOWN)`. `x`/`y`/`z` survive only as internal keys for fetching an axis
pair; every label on screen is taken from the coordinates the projection
shows and carries the role the source left on it. A name is a claim, and the
source made none.

**E4 · the readout is in the picture.** Seven lines drawn into the viewport,
not only into the card text, so a screenshot of the geometry carries what the
geometry cannot say by itself. Below 260px the frame falls back to the hidden
component alone rather than overprinting.

**E5 · the indefinite signature.** `g(V,V) = -8`, `NORM  no real norm under
this signature`, and the arrow's length unchanged — `projectedArrow` does not
read `metric` anywhere; the geometry takes components only. Against `#31`'s
`g(V,V) = 25 / NORM 5` this is the same code producing two outcomes, which is
Rule 8 satisfied inside one feature.

**E6 · tail provenance.** `#30` reads `(5, 0, 0, 0) · stated by the source`.
The other four read `display anchor · PCS representation · the source does
not place it`. A drawn tail that the source never placed is the picture's
own, and says so.

**E7 · projection switching.** Four declared projections, P123 / P124 / P134 /
P234. The hidden-component line follows the projection: `v4 = 4` under P123
becomes `v3 = 3` under P124. Nothing is pinned to the fourth coordinate.

## Two corrections made during the walk

Both were to Claude's own checklist, not to the code:

- The vector cards are `#28`–`#32`, not `#71`–`#75`.
- There are **six** VECTOR_4D figures, not five. `#69` is a refusal —
  `INCOMPLETE_PARAMETERS`, a source that calls something a vector and writes
  no components. It was missing from the checklist, and it is the one figure
  that demonstrates the entry refuses rather than approximates.
- The header string `32 DRAWN · 6 PLACED · 37 NOT BUILDABLE` was invented by
  Claude for the checklist. The page has no such line. Recorded here so the
  next acceptance does not look for it.

## Left to a person

The wording of `#69`'s refusal card — whether someone who has not read the
specification understands "called a vector, no components written" — is a
human gate and was not claimed by this walk. It joins the covered-label and
covered-text gates still waiting for a reader who has not seen the spec.
