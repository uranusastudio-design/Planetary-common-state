# Oracle for primitive-binding-test-paper-v3.md — never fed

Kept apart from the paper because every geometric name in a fed file is read
as a statement. Feeding this would add figures the paper never stated.

## What the paper should produce, as of 2026-09-27

Twenty-four drawn, thirty-four refused. **All sixteen entries are reachable.**

The generated sheet `primitive-binding-acceptance-report.md` carries the full
per-card expectation and is regenerated from the binder; this file states what
a correct system should do, which is not the same claim.

### Drawn

| # | Item | Entry | Expected |
| --- | --- | --- | --- |
| 1 | sphere r = 2 at (10,0,3) | 01 | BOUND |
| 2 | ellipsoid (3,2,1) at (0,6,0) | 02 | BOUND |
| 3 | box 4×2×1 at (−6,0,0) | 03 | BOUND |
| 4 | cylinder r = 1, h = 5 at (0,−6,0) | 04 | BOUND |
| 5 | cone with base centre and apex | 05 | BOUND — placed through a named reference point, not a guessed one |
| 6 | nine-point cloud | 06 | BOUND_LOCAL_FRAME · own frame, not merged |
| 7 | four-point ordered curve | 07 | BOUND_LOCAL_FRAME · order declared |
| 17 | cylinder, no centre | 04 | BOUND_LOCAL_FRAME |
| 18 | 球體, no centre | 01 | BOUND_LOCAL_FRAME |
| 19 | cone, no centre | 05 | BOUND_LOCAL_FRAME |
| 20 | three-vertex polyline | 07 | BOUND_LOCAL_FRAME · order NOT declared |
| 11 | vector a = (1,2,3) at (0,0,0), world frame | 11 | BOUND — placed by its point of application, which is not a centre |
| 21 | vector b = (0,0,4), world frame, no point | 11 | BOUND_LOCAL_FRAME — a free vector has no place; the tail at the origin is the picture's choice |

### Refused, each for its own reason

| # | Expected reason |
| --- | --- |
| 21 | PARAMETERS_NOT_IN_SOURCE |
| 22 | INCOMPLETE_PARAMETERS |
| 23 | CONFLICTING_PARAMETERS |
| 24 | INVALID_PARAMETERS |
| 25 | PARAMETERS_NOT_IN_SOURCE — a lone triple after "recorded at" is a location, not a list of points |
| 26 | CONFLICTING_PARAMETERS — claims 3, writes 4 |
| 27 | INCOMPLETE_PARAMETERS — one point is not a path |
| 33 | PARAMETERS_NOT_IN_SOURCE — a vector named without components |
| 34 | INCOMPLETE_PARAMETERS — three numbers are components in a basis; no frame is named |
| 35 | DIMENSION_MISMATCH — S³ is not this dictionary's sphere |

### Not yet reachable — the open gap

Items 8, 9, 10, 12, 13, 14, 15, 16 and their matching refusals state entries
08, 09, 10, 12, 13, 14, 15, 16 and 17 with enough detail to be built or
refused, and the binder produces nothing for them at all. They are not
refused; they are unseen.

The vector field is deliberately left unseen rather than mislabelled: the
vector pattern refuses to claim the word inside "vector field", so entry 12
stays absent until it has a reader of its own.

| Entry | Item | Needs |
| --- | --- | --- |
| 17 4D Point / State | 32 | not frozen; out of scope until it is |

Entries 06 and 07 needed extraction only — the scene already drew them.
Every entry of the dictionary now has both halves. 06 and 07 needed
extraction only; the rest needed a reader and a scene case.

Entry 16 stores a relation rather than a shape, and the one thing it refuses
to infer is which side of ∂Ω is the interior — f < 0 is a common convention,
not a universal one. A source that does not declare it is refused in those
words. What the notation does say is read: strict inequalities put ∂Ω outside
the set and non-strict ones put it inside.

Known limit, recorded rather than hidden: an attribute stated in a FOLLOWING
sentence is not yet read. "Ω = … centred at c. Its interior is declared to be
the shell material." binds only when the declaration is in the same sentence.
Cross-sentence resolution exists for a named reference (entry 13's field U)
and not yet for an attribute.

Entry 15 refuses a bare number as time — that is a curve parameter, which is
entry 07 — and refuses positions with no spatial frame. Both refusals are
carried in the primitive's own words. Writing it found the last of the
reading faults: a semicolon was treated as a full stop, so "r(t) = …; t is
physical time in seconds" was cut in two and the unit, which was right there,
was reported as absent.

Entry 14 will not extract until the comparison and ambiguity policies are
declared, because identical data resolves to different topology under
different policies. No manuscript states them, so this picture declares them
and the card says whose they are.

Entry 13 was the first object defined by naming another: a streamline of U,
where U is stated in a different sentence. Readers now see what the document
has already bound, and a name that resolves to nothing is UNRESOLVED_REFERENCE
rather than an integration against whichever field was at hand.

Entry 12 forced a line this binder now holds everywhere: a formula in a
manuscript is recognised against a closed list of forms, never compiled into
running code. The evaluator is written here; the source's own formula is kept
beside it as provenance. A form outside the list is the dictionary's limit and
says so.

Entry 08 carries a fixed list of families and no general graph z = f(x, y).
The paper's first surface statement named one, and the paper was wrong, not
the code: a frozen entry is not widened to make a fixture pass. The graph
statement now stands as a refusal witness under
REPRESENTATION_NOT_IN_DICTIONARY, which says whose limit it is.

### Must produce no figure at all

Items 33, 34, 36, 37, 38, 39, 40 and 41. A bare term, an adjective, a
compound noun that merely contains a shape word, and a described-but-not-
established structure each bind nothing. An UNBOUND report naming the term
is acceptable; a drawn figure is not.

### One statement written across two sentences

Item 69 binds one REGION with interiorSide NEGATIVE, and its card must carry
`read across a sentence break from: "Its interior is declared to be the shell
material."` — the interior is stated in the second sentence and reading only
the first would report the source as silent about something it said.

Item 70 must NOT join. The following sentence names some other set, so the
region stays UNBOUND under INCOMPLETE_PARAMETERS with no continuation
recorded. The pair is the demonstrability requirement for this rule: one
sample that fires it and one that does not.

## Pass criteria

Automated agreement with this table is evidence only. It does not replace the
per-entry acceptance gates, and it does not replace human visual acceptance
of what appears on the stage.

## 10. Projection from n dimensions to three — entry 22

Entry 22 is the first entry where PCS is allowed to throw information away on
purpose, so every row here is also a question about what the card says it
discarded, and about which of the two axes carries any failure.

### Must bind

**98** binds one ND_PROJECTION: provenance `SOURCE_DECLARED`, method
`COORDINATE_SUBSET`, selection (q2, q5, q7), `rank P = 3`, `dim ker P = 6`.
The card's display axes must read **q2 · q5 · q7**, not q1 · q2 · q3: the
first display axis of this projection is q2, and numbering the axes by their
slot renames the source's coordinate. No line anywhere may list q4 … q9.

**99** binds a **second** ND_PROJECTION card. Two projections of one dataset
share a source dimension and are not the same map; a figure key built from a
count would silently make this one a mention of 98. That bug has appeared
three times — a vanished trajectory at 19, three marks that should not have
existed at 20, a vanished basis card at 21 — and this row exists to catch its
fourth form.

**100** binds with method `TSNE`, `PCS_DERIVED`, seed 42 recorded as
provenance, preprocessing `log-transformed`. The representation is admitted —
refusing it would cost PCS the ability to show the analysis was performed —
and the card must name `GLOBAL_DISTANCE`, `CLUSTER_SIZE` and
`INTER_CLUSTER_SPACING` as `NOT WARRANTED`. Its axes are **z1 z2 z3** and
must never be called q. No cluster outline may be drawn: nobody has claimed a
clustering, and how the projection looks is not a cluster claim.

**101** binds with method `PCA`, and its loss line must read
`DIM KER P: NOT RECORDED`. The loadings were not given, so the rank exists and
its size was not written down — neither "nonlinear" nor a comfortable number.
Source attribution says nothing against the source; representation integrity
is **FAIL** on `PARAMETERS_MISSING` and `LOSS_NOT_DISCLOSED`. Its axes are
**PC1 PC2 PC3**.

### Must refuse, each for its own reason, and each to the right axis

**102** is UNBOUND under `INCOMPLETE_PARAMETERS`, attribution
`SOURCE_INCOMPLETE`. The source declared a projection matrix and withheld its
entries: a stated shape is not a matrix, and none are invented to fill it.

**103** is UNBOUND under `PARAMETERS_NOT_IN_SOURCE`, attribution
`SOURCE_SILENT`. No dimension is established, so the projection cannot say
what it discards. It must **not** read as `SOURCE_CONTRADICTION` — a source
that merely never stated its dimension is not contradicting itself, and every
refusal thrown from inside a builder lands on that class by default.

### Must produce no projection at all

**104** mentions a dataset and no projection. The card must not appear.
SOURCE_SILENT is not an invitation to choose a projection quietly: a
projection PCS selected and did not disclose is the representation-integrity
failure this entry is built around.

### The two axes, on the page

Across rows 98 to 104 the attribution column and the representation-integrity
column must disagree at least once in each direction — 101 has a blameless
source and a failing representation, 102 has a failing source and no
representation to judge. A page that collapses them into a single verdict has
lost the entry.

## 11. Slices — entry 23

A slice is a restriction, so every row here is also a question about what was
left out — and that part is not anywhere on the canvas. Entry 22's loss shows
up in the picture as a collision; entry 23's is an absence, and an absence
nobody counted is invisible.

### Must bind

**105** binds one SLICE: condition `q4 = 0`, `EXACT_SLICE`, thickness 0,
source dimension 9. The card's frame must carry a header that cannot be
dismissed — `SLICE OF THE SOURCE OBJECT · q4 = 0` — because a slice of a 4D
object can look exactly like an ordinary 3D object and the readout is the part
nobody reads.

**106** binds a **second** card. Two cuts of one dataset share a dimension and
are not the same restriction.

**107 and 108 are the pair this entry exists for.** They read almost alike:

    restricted to within 0.2 of q4 = 0, and every included record is kept
    values are averaged over the slab |q4 − 0| ≤ 0.2

107 is `THICK_RESTRICTION` with `aggregates: false`; 108 is `AGGREGATED_SLAB`
with method `MEAN`. Only the collapsing words tell them apart, and a renderer
that treated a thickness as permission to average would produce 108 from 107
with nothing to say so.

**109** binds with a `COORDINATE_FREE` condition, `F(x) = 0`. A chart failing
where that cut falls would not refute it.

**110** binds with a `CATEGORICAL` condition. `isHyperplane` must be false: a
slice is not hard-coded as plane geometry, and `SLICE ≠ CODIMENSION 1`.

**112** binds **two** cards — a SLICE and an ND_PROJECTION. Overlapping
matches are normally dropped so that two readings of the same words cannot
both fire, and this pair is declared because the sentence reports two
operations whose order is part of what was done. It also gives the projection
section a third coordinate subset: 99 and 112 select the same three
coordinates from sources of different dimension, so the same selection yields
two cards.

### Must refuse

**111** is UNBOUND under `PARAMETERS_NOT_IN_SOURCE`, attribution
`SOURCE_SILENT`. A paper that takes a slice and never says where has said
nothing PCS may complete: choosing a cut on its behalf would be the
undisclosed PCS representation entry 22 calls an integrity failure.

### What no row may produce

No slice card may list what it excluded as though it were on the picture, and
none may state a share of the object. Without a measure there is no
domain fraction to give — and it is not zero.
