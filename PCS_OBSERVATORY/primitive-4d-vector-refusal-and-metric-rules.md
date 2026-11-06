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

---

# The three rulings on the schematic, 2026-10-04

The six panels were compared against the sealed text. Five held; one panel's
arithmetic did not, and two cases were missing. GPT settled all three in words
and deliberately did not redraw yet.

## 1 · The null witness is replaced

The schematic's panel (b) gave V = (1,2,0,1) under g = diag(-1,1,1,1), which
is g(V,V) = -1 + 4 + 0 + 1 = **4**, not 0. The panel existed to prove
g(V,V) = 0 with V ≠ 0, and its own numbers did not do that.

Canonical null witness, fixed:

    SOURCE VECTOR        V = (3, 1, 2, 2)
    METRIC               diag(-1, 1, 1, 1)
    METRIC QUANTITY      g(V,V) = -9 + 1 + 4 + 4 = 0
    SOURCE VECTOR ZERO   NO
    DISPLAYED PROJECTION P123(V) = (3, 1, 2)
    ARROW LENGTH         DISPLAY SCALE ONLY

Chosen over (1,1,0,0) because its projected arrow is plainly non-degenerate: a
reader cannot confuse "null" with "its projection happened to be simple".

It proves one thing only:

    g(V,V) = 0  ⇏  V = 0

## 2 · The third refusal is not optional

The refusal vocabulary names three epistemic states. Two were drawn.

| state | identity | component record | geometry |
|---|---|---|---|
| bare tuple | NOT ESTABLISHED | values present | no |
| declared 4, provided 3 | ESTABLISHED | INCOMPLETE | no |
| vector declared, no components | ESTABLISHED | **ABSENT** | no |

    4D VECTOR · REPRESENTATION NOT ADMITTED
    VECTOR IDENTITY    ESTABLISHED
    COMPONENT RECORD   NOT PROVIDED
    BUILDABILITY       NO
    ATTRIBUTION        SOURCE_INCOMPLETE
    NO GEOMETRY DRAWN

> **Knowing what the object is does not mean PCS has enough data to construct it.**

    IDENTITY ESTABLISHED ≠ REPRESENTATION BUILDABLE

## 3 · The three must differ in the viewport, not only in the side panel

Ruled: the identical grey "NO GEOMETRY DRAWN" box is not enough. Cover the
text and (d) and (e) become one visual state, which says only *nothing was
drawn* and never *why, and how far PCS got before it stopped*.

**And not by colour.** Three colours would invent `colour → rejection
semantics`, a second visual language to learn. The difference comes from the
data structure itself — each picture shows where the evidence stopped:

    bare tuple           SOURCE RECORD (1,2,3,4) → VECTOR IDENTITY ?
                         stops at the identity gate

    declared 4, got 3    VECTOR IDENTITY ✓
                         [v1] [v2] [v3] [ ? ] ← MISSING
                         stops at the completeness gate

    no components        VECTOR IDENTITY ✓ · COMPONENT RECORD ∅
                         stops at the data-presence gate

Read as three sentences:

    VALUES EXIST   → IDENTITY UNKNOWN    → STOP
    IDENTITY KNOWN → COMPONENTS PARTIAL  → STOP
    IDENTITY KNOWN → COMPONENTS ABSENT   → STOP

### Why (f) must sit beside them

Only together do the two levels of refusal become visible:

    (d) (e) (new)   gate failed before geometry   → no arrow
    (f)             geometry gate passed          → the arrow remains,
                                                    the metric operation fails later

A first-time reader, without reading a word, should see that the first three
stop before the arrow forms and the fourth stops after it already has. This is
the pipeline PCS already has, made into a visual grammar rather than a new
notation:

    Evidence → Identity → Components → Representation → Derived operation

### The human gate for this round

> Cover every word of explanation and leave only the viewport. A first-time
> reader should still be able to tell apart: identity not established,
> components incomplete, components absent, and geometry established with a
> derived operation refused.

A machine can assert that the four produce different marks. **It cannot claim
a person understood them.** That one is Alvin's, and it needs someone who has
not read any of this.

---

# The gate order, and a rule larger than entry 18

Two disagreements between the schematic and the independent implementation,
both settled on 2026-10-04. GPT's framing: do not erase an epistemic
distinction that already exists in order to make a pipeline look simpler.

## The five gates stay, and the order was wrong

    IDENTITY → DATA_PRESENCE → COMPLETENESS → REPRESENTATION → DERIVED_OPERATION

A record must exist before it can be asked whether it is whole. The module had
completeness first; the schematic's bar had four gates with presence and
completeness merged. Both were wrong, and in the same direction.

    ABSENT ≠ INCOMPLETE

A record with a hole in it and no record at all are different states for the
source, for the attribution and for the reader. Entries 19 to 21 meet the same
split — trajectory samples absent against incomplete, field values absent
against incomplete, a basis absent against partly specified — so flattening it
here to save one gate only moves the work later.

How far each refusal travelled is now the thing a picture draws:

    d1  bare tuple          passes nothing        stops at IDENTITY
    d3  no component record passes IDENTITY       stops at DATA_PRESENCE
    d2  one component short passes IDENTITY, DATA stops at COMPLETENESS

> The schematic's four gates were a defect in the visual draft, and the data
> model is what revealed it.
>
> Text–Visual Agreement is not validation. Independent disagreement is evidence.

## d1 was drawing a schema the evidence had not admitted

The panel drew the bare tuple as `[1] [2] [3] [4]` — four boxes in a row with
fixed slots, which *is* the picture of a four-component record. The panel
existed to prove

    VALUES PRESENT ⇏ VECTOR COMPONENTS

and its own layout asserted the opposite while the caption denied it.

> **Splitting the values into slots is itself an interpretation.**

A bare tuple keeps the source's own form — one record token, undivided:

    ( 1, 2, 3, 4 )  →  IDENTITY ?  ✕

Component slots become legitimate only at d2, where the source has established
a four-component vector and the schema is therefore admitted.

## The general rule this produced

> **Visualization must not instantiate a schema before the evidence has
> admitted that schema.**

    NO ADMISSION         → NO DRAW
    NO SCHEMA ADMISSION  → NO SCHEMA-SHAPED VISUALIZATION

    bare tuple            → no component slots
    unknown identity      → no vector arrow
    unknown metric        → no metric length
    unknown frame         → no semantic frame

Stronger than what we had. The old rule stopped PCS drawing an object it had
no right to; this one stops the *arrangement of the page* from quietly making
an inference on the source's behalf — no arrow need appear for the layout to
have already decided something.

## Still open

The pictures are being redrawn. When they come back, the covered-text test is
Alvin's: with every word hidden, can a first-time reader tell apart a source
tuple whose schema is not yet admitted, an identity with an empty record, a
record with a hole, and geometry that stands with a derived operation refused?
Only then do the two levels of refusal hold.
