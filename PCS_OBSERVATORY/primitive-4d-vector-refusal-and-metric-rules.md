# Entry 18 — the three rulings, and the two visual rules nobody had written

From GPT, 2026-09-30, answering the three disagreements the independent build
turned up and the two questions the six-panel schematic did not draw.

    Binder detects insufficiency. Evidence layer attributes causality.

## D18-1 · A missing basis — my fix was in the wrong place

I had passed the operation into `attributionOf`. The ruling moves the
responsibility instead of feeding it in:

    basis absent → the binder records SOURCE_SILENT, and stops there
    the operation layer decides for itself whether it can proceed

And the part I had wrong in principle, not only in placement:

> **A PCS operation wanting a basis may not rewrite the source's silence into
> the source's incompleteness.**

Only when the source's own claim promised something that needs a basis, and
did not supply it, is the source incomplete.

    SOURCE SILENCE ≠ OPERATIONAL INSUFFICIENCY

## D18-2 · A short component record — the binder may not name the cause

    EXPECTED COMPONENTS = 4
    DELIVERED COMPONENTS = 3
    IDENTITY BUILDABILITY = INSUFFICIENT
    CAUSE = COMPONENT RECORD SHORT
    SOURCE CAUSALITY = NOT ESTABLISHED

The binder reports that much and no more. Whether this is `SOURCE_INCOMPLETE`
or `EXTRACTION_SHORT_OF_DECLARED → UNATTRIBUTED` is the evidence layer's to
decide, because only it knows whether the shortfall is in the manuscript or in
the reading.

> **Binder may detect insufficiency; it may not invent the provenance of the
> insufficiency.**

My `countFrom` parameter is closer than the hard-coded answer it replaced, and
still asks the module a question the module cannot see the evidence for.

## D18-3 · P234 — Rule 8 coverage, not a fuller demo

    { P123, P124, P134, P234 }

Only with all four can every component be the hidden one. Already added.

## The metric quantity is not the arrow

For an indefinite metric, s = g(V,V) may be positive, negative or zero, and
**none of the three may drive the arrow's length.**

    ARROW GEOMETRY  →  projected components / display representation
    METRIC PANEL    →  g(V,V)

    the two never stand in for each other

Forbidden outright:

    LENGTH = -4      ✗
    LENGTH = 2i      ✗

unless the source itself defines and uses such a quantity in some formalism.
PCS does not manufacture one.

    METRIC QUANTITY
    g(V,V) = -4
    CAUSAL / METRIC CLASS
    [only if mathematically or source established]

## NULL ≠ ZERO

A vector with V ≠ 0 and g(V,V) = 0 is null, not zero.

> **The renderer may never shrink the arrow to zero length because the metric
> quantity is zero.**

It is still drawn from its projected components: while P(V) ≠ 0 the viewport
still has a non-zero arrow. Beside it:

    COMPONENT VECTOR   V ≠ 0
    METRIC QUANTITY    g(V,V) = 0
    STATUS             NULL / ISOTROPIC   [only where the term is justified]
    ZERO VECTOR        NO

A real zero vector, V = (0,0,0,0), is the one whose projected arrow degenerates
geometrically.

## How a refusal is drawn

The rule both entries were missing:

> **An object with no admission is not drawn with guessed geometry. The
> viewport itself becomes the refusal evidence.**

    NO ADMISSION → NO DRAW

    SOURCE EVIDENCE → WHY DRAWING STOPPED → WHAT IS MISSING OR CONFLICTING

And the instruction that matters most:

> **Do not draw a red error arrow.** The moment an arrow appears, the reader
> believes PCS knows the vector's geometry.

**A bare tuple.** No geometry drawn, and the source's own record kept:

    SOURCE RECORD     (1, 2, 3, 4)
    IDENTITY          NOT SETTLED
    VECTOR BINDING    NOT ADMITTED
    WHY               Four values are present, but VECTOR identity is not established.
    ATTRIBUTION       UNATTRIBUTED / NOT_SETTLED

The reader learns that PCS saw four numbers and the parser is not broken; what
was refused is the promotion of four numbers into a vector.

**A short component record.** No three-component arrow: drawing one silently
turns (v1, v2, v3, ?) into a three-component object the source never wrote.

**A contradictory metric.** The components may be perfectly legal, so

    VECTOR = REJECTED

is too blunt. What is refused is the metric-dependent operation:

    VECTOR IDENTITY           ADMITTED
    COMPONENT REPRESENTATION  AVAILABLE
    METRIC                    CONTRADICTORY
    NORM                      NOT COMPUTED
    ANGLE                     NOT COMPUTED
    METRIC CLASSIFICATION     NOT COMPUTED
    ATTRIBUTION               SOURCE_CONTRADICTION

## The new distinction this opens up

Refusal has two levels, and until now the dictionary only had the first:

    IDENTITY / REPRESENTATION REFUSAL → no geometry
    OPERATION REFUSAL                 → the geometry stands
                                        the rejected derived layer is absent
                                        the cause is shown

This matters beyond entry 18. `VECTOR_4D` is currently refused whole for
lacking a renderer, and a vector with no declared metric is currently refused
whole as well — when what should stop is only the talk of length.

---

# The ruling round, 2026-09-30 — text before any picture

Three things, and GPT's own summary of why they are one thing:

> **The mathematical quantity, the source's state and the drawn geometry must
> be kept apart.**

## Three zeros that entry 18 must never conflate

    V = 0        ≠        g(V,V) = 0        ≠        P(V) = 0

A non-zero vector whose metric quantity is zero is still drawn from P(V), and
the arrow may never shrink to a point. Beside it:

    SOURCE VECTOR     NONZERO
    METRIC QUANTITY   g(V,V) = 0
    NORM              NOT CLAIMED
    ZERO VECTOR       NO
    METRIC CLASS      NULL        [only where the source or the mathematics
                                   supports the name]

A true zero vector is V = (0,0,0,0), and that is the one whose projected arrow
degenerates.

## Refusal is a shared language for the whole dictionary

Not an entry-18 red arrow.

> Refusal is not drawing a wrong geometry. It is drawing clearly **why PCS has
> not acquired the right to draw this geometry.**

    NO ADMISSION → NO DRAW

**But the viewport may not simply be blank** — a blank frame leaves a reader
unable to tell a refusal from a bug or a page still loading.

And the rule that names the temptation exactly:

> Do not draw a faded fourth axis, and do not complete v₄ with a dashed line.
> That begins imagining the missing content on the source's behalf. **The
> reader is shown the gap, not PCS's guess at the gap.**

### Three refusals that must look different from one another

    identity unknown  ≠  identity known / data absent  ≠  identity known / data incomplete

**A short component record** (declared four, wrote three):

    4D VECTOR · REPRESENTATION NOT ADMITTED
    EXPECTED        4 components
    SOURCE RECORD   v1 = … · v2 = … · v3 = … · v4 = MISSING
    ATTRIBUTION     SOURCE_INCOMPLETE
    NO GEOMETRY DRAWN

**A vector with no components at all:**

    4D VECTOR · REPRESENTATION NOT ADMITTED
    VECTOR IDENTITY   ESTABLISHED
    COMPONENT RECORD  NOT PROVIDED
    ATTRIBUTION       SOURCE_INCOMPLETE
    NO GEOMETRY DRAWN

**A bare tuple** — and this one is not missing components at all; all four
values are there. What is missing is the evidence for calling them a vector:

    SOURCE RECORD    (1, 2, 3, 4)
    VECTOR IDENTITY  NOT ESTABLISHED
    ATTRIBUTION      UNATTRIBUTED / NOT SETTLED
    NO GEOMETRY DRAWN

### And the second level, which 19–24 should share

    Object / representation refusal  → no geometry
    Derived-operation refusal        → keep the valid geometry,
                                       refuse only the derived claim

For a legal V with a contradictory metric:

    VECTOR REPRESENTATION  ADMITTED
    METRIC OPERATION       NOT ADMITTED
    REASON                 CONTRADICTORY METRIC EVIDENCE
    NORM                   NOT COMPUTED

## The taxonomy ruling — and entry 17 is left alone

    MISSING REQUIRED CLAIM       → SOURCE_INCOMPLETE
    INCOMPATIBLE PRESENT CLAIMS  → SOURCE_CONTRADICTION

Declaring four and writing three is the first: the fourth value never formed a
second, opposing claim. A contradiction needs two claims that both exist and
cannot both hold.

Entry 17 classifies that same shape as a contradiction, and **stays as it is**:

    CROSS-ENTRY ATTRIBUTION DIFFERENCE
    ENTRY 17   declared 4 / written 3 → SOURCE_CONTRADICTION  [FROZEN BEHAVIOR]
    ENTRY 18   declared 4 / written 3 → SOURCE_INCOMPLETE     [CURRENT CANONICAL RULE]
    ACTION     do not reopen Entry 17 solely for taxonomy normalization

Registered as a frozen semantic debt rather than tidied away. A freeze that is
reopened to make a taxonomy neat was never a freeze.
