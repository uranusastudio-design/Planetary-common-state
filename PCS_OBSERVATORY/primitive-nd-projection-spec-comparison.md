# Entry 22 — the two readings, collided

The text specification was sealed before anything was built. The module was
written from that text alone, with no picture in existence. The schematic was
asked for separately, afterwards. This file is what happened when the two
readings were put next to each other — kept as disagreements rather than
smoothed into agreement.

## Where they agreed without being made to

- Loss is an object, not a list. The picture's panel (C) shows
  `Source dimension n = 9 · Display dimension 3 · Rank(P) = 3 · dim ker(P) = 6`
  and says in words that the six are *not listed here*. The module's
  `projectionLossRecord` carries exactly those four fields and has no field
  that could hold a list of hidden values. Neither reading was told what the
  other had done.
- `TARGET DIMENSION ≠ IMAGE DIMENSION`. Panel (D) draws a plane inside a 3D
  frame under `P : ℝ⁹ → ℝ³ (rank P = 2)`. The module computes rank from the
  matrix and reports `imageDimension` separately from `displaySlots`.
- The H3 row of panel (H) and the module's test *THE witness: the source is
  blameless and PCS has failed* are the same case, found independently:
  attribution `SOURCE_SILENT`, integrity `FAIL (provenance missing)`.
- Panel (A1) draws the refused projection as a sealed, empty stage with no
  geometry inside it — the ruling GPT himself made at entry 21's G1, applied
  without being restated.

## Where the picture contradicted its own text — the fourth appearance

The same defect has now been found in the schematics for 19, 20, 21 and 22:
**the caption obeys the rule and the layout asserts what the caption denies.**

| # | Panel | The caption says | The layout says |
|---|---|---|---|
| 1 | (E) | `P(x) = P(y)`, "map to the same 3D location" | x and y drawn at two different positions joined by a dashed line |
| 2 | (B3), (G) | "Axes are data-derived, not source coordinates" | the three axes are labelled `q1`, `q2`, `q3` |
| 3 | (G) | `cluster size / density` and `inter-cluster spacing` are `NOT WARRANTED` | dashed ellipses drawn around each group, asserting extent and membership |

Item 1 also destroyed a distinction the pair of panels exists to make: (E)
*same point* and (F) *different points, close on screen* were drawn the same
way, so the one thing the two panels are for had no visual carrier left.

Item 2 is the sharpest, because the text specification says it in as many
words: a data-derived projection's axes are `DATA-DERIVED AXES`, "never called
q₁ q₂ q₃", and `DISPLAY AXIS ≠ SOURCE COORDINATE`. The picture wrote the
denial in its own caption and then drew the thing denied, in the same panel.

## Where the picture minted a sixth class

Panel (H)'s attribution column is headed *5 categories only* and its H1 cell
reads `SOURCE_EVIDENCE` — which is a projection *provenance* value, not one of
the five. A sixth class appearing inside the table that exists to argue
against a sixth class.

The correct cell is empty. H1 is a source-declared projection, faithfully
represented: nothing was refused, so there is no attribution to report, and
integrity still passes. That is what the orthogonality means, and the module
returns it as `attribution: null, integrity: PASS`.

## Where the module was wrong, found by neither reading

The tests found this one, and it was mine alone.

I implemented PCA as a linear method, which it is, and then demanded a matrix
for every linear method — so every PCA was refused. PCA's matrix is its
loadings, which PCS computes rather than reads, and the distinction the bug
forced out belongs in the entry:

    a DECLARED linear map without its matrix is incompletely defined
        → the projection is refused, on the source axis

    a COMPUTED linear map without its matrix stands
        → nothing is missing from the claim; PCS failed to write down what it
          computed, so the second axis carries it

It also earned a third loss characterisation. A rank that exists and was never
recorded is neither `NOT_EXPRESSIBLE_AS_RANK` nor a comfortable number:
`RANK_NOT_RECORDED`, `kernelDimension: null`, `disclosed: false`.

## Where my reading was corrected by the text, before any of this

Both corrections are kept in the sealed text rather than quietly adopted:

- I proposed refusing t-SNE and UMAP outright. Rejected — refusing the
  representation would cost PCS the ability to show that such an analysis was
  performed. What is refused is the inference, not the picture.
- I wrote "a projection is not dimensional reduction", which is false as
  stated. The separation is `PROJECTION ≠ LOSSLESS REDUCTION` and
  `PROJECTION ≠ EMBEDDING`.

And the hole I found — that none of the five classes can say *PCS
misrepresented itself* — was answered without a sixth class, by a second
orthogonal axis. That answer is the entry's architecture, and it came from the
text, not from me.

## Status

Schematic v1 reviewed, four changes requested, not kept. The greyscale
conversion passed on both panels that carry a verdict: (G)'s refusal list and
(H)'s PASS/FAIL both survive the loss of colour, because the words are inside
the chips.
