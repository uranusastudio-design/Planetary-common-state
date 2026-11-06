# Entry 21 — nD Coordinates / Basis · text specification

From GPT, 2026-10-05, asked for text only and answered with text only. No
picture was made and none was requested; the schematic is a separate round,
opened after this file is sealed and an independent implementation exists to
disagree with it.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.

## 0 · Why 21 is a different kind of entry

Entries 17 to 20 asked *what is this object?* Entry 21 asks *what are we
using to represent it?* — and its characteristic failure is treating
representation metadata as the object's identity.

    OBJECT ≠ COORDINATE REPRESENTATION ≠ BASIS ≠ FRAME ≠ CHART

## 1 · Dimension is a claim — and my rule was too strict

    NUMBER OF VALUES ⇏ DIMENSION

Seven numbers may be seven samples, seven measurements, seven parameters,
seven table columns, seven components, or seven unrelated values.

I proposed that n must be stated by the source and never inferred. **The
"stated" half is wrong.** A source need not write *the space is
7-dimensional* if it establishes the structure that gives it — declaring
V = span{e₁ … e₇} with those eᵢ established as a basis, or V ≅ ℝ⁷, legitimately
yields dim V = 7.

    DIMENSION MUST BE SOURCE-ESTABLISHED OR VALIDLY DERIVED

not

    DIMENSION MUST BE EXPLICITLY WRITTEN

And the distinction that keeps the correction honest:

    COUNTING RECORD FIELDS ≠ DERIVING DIMENSION

The first is a parser counting. The second needs mathematical structure that
is already established.

## 2 · Four things that are not each other

**Coordinates** are the numbers an object has relative to a representation
system — v = vⁱeᵢ gives (v¹ … vⁿ). The minimum is that the source establishes
these numbers *as* the coordinates of some object in some system. A bare tuple
is not enough.

**A basis** of V is an ordered B = (e₁ … eₙ) with

    BASIS = INDEPENDENCE + SPAN

Where dim V = n is already legitimately established, n independent vectors
suffice, and so do n spanning ones — but only because the dimension was
established first.

**A frame** is a structured basis assignment or reference structure: in a
vector space an ordered basis can serve as part of one; on a manifold it is
usually a basis of each tangent space. It may also carry an origin or an
orientation, depending on the source's own definition. **PCS does not choose
a version on the source's behalf.**

    BASIS ⇏ FRAME

**A chart** is (U, φ) with φ : U → ℝⁿ. U is the chart domain and φ the
coordinate map; the qⁱ are the coordinate functions it produces.

    CHART ≠ COORDINATE TUPLE
    COORDINATES ⇏ CHART

A source may use components in an ordinary vector space with no manifold
chart anywhere in sight.

**None of the four implies another unconditionally.** A context may establish
a relation; none of them is a global shortcut:

    COORDINATES ⇏ BASIS     BASIS ⇏ CHART
    CHART ⇏ GLOBAL FRAME    FRAME ⇏ CHART

## 3 · n vectors are not a basis — and a source saying so is evidence

    n VECTORS ≠ n-DIMENSIONAL BASIS

But *Let {e₁ … eₙ} be a basis of V* **is** evidence of a source-stated basis
identity. PCS does not require every author's declared basis to be re-proved
before the binder may bind it. What PCS must keep is the two layers apart:

    BASIS STATUS        SOURCE_STATED
    BASIS VERIFICATION  VERIFIED / CONTRADICTED / NOT CHECKED / INSUFFICIENT DATA

    SOURCE CLAIM ≠ PCS VERIFICATION

When a source claims a basis and PCS computes a vanishing determinant, the
claim is **not deleted from the history**. Both are recorded, and the status
is `SOURCE_CONTRADICTION`.

The mother rule this shares with entry 20's `ARRAY SHAPE ≠ TENSOR IDENTITY`
— related but not the same rule:

    STRUCTURAL APPEARANCE ≠ MATHEMATICAL IDENTITY

n vectors look like a basis; a 4×4 array looks like a tensor. Neither
completes an identity by its shape.

## 4 · The core: a change of basis is not a change of object

With v = vⁱeᵢ = ṽⁱẽᵢ, the two component tuples may differ while v is one
vector.

    COMPONENT EQUALITY   ≠ OBJECT EQUALITY
    COMPONENT DIFFERENCE ⇏ OBJECT DIFFERENCE

And the direction that is easier to forget:

    SAME COMPONENT NUMBERS ACROSS DIFFERENT BASES ⇏ SAME OBJECT

**What PCS stores is not two component lists but a relation:** one object id,
several coordinate representations, each naming its basis and its components,
and a transformation whose provenance is recorded —
source-stated / source-derived / PCS-derived / unknown.

    ONE OBJECT → { MULTIPLE COORDINATE REPRESENTATIONS }

never two objects.

**Rule 8 witnesses.** Fires: one v with [v]_B = (1,1) and [v]_B′ = (2,0) —
different components, same object. Does not fire: two different objects whose
components happen to coincide, which may not be merged.

## 5 · Upper and lower indices — stored, never exercised

Entry 21 does not re-invent tensor calculus, and it may not pretend vⁱ and
vᵢ are a typographic difference. So it stores:

    INDEX POSITION   UPPER / LOWER / MIXED / UNSPECIFIED
    OBJECT TYPE      VECTOR / COVECTOR / TENSOR / UNKNOWN

and establishes nothing for free:

    INDEX POSITION ≠ METRIC
    vⁱ ≠ vᵢ by typography alone

Lowering needs a metric or another lowering map, which is 20's boundary. This
inherits directly from 18's `df ≠ ∇f`: df is a covector-type object, and
getting a gradient vector takes extra structure. **21's job is to preserve
variance, not to perform 20's musical isomorphism.**

## 6 · Named coordinate systems, and the chart domain that must survive

*Using spherical coordinates (r, θ, φ)* strongly establishes
coordinate-system semantics. It does not establish the convention:

    COORDINATE-SYSTEM NAME ≠ COMPLETE CONVENTION

θ and φ swap roles between literatures, angle ranges differ, handedness
differs. PCS keeps what the source actually supplied or what a reliable
registry supports.

**The chart's domain is evidence, not disposable metadata**, because a chart
need not be global:

    CHART DOMAIN / VALIDITY / SINGULAR OR EXCLUDED SET

Spherical coordinates are the witness: a typical representation degenerates
at the poles or the origin, and which set is singular depends on the
convention. The consequence is the rule:

    COORDINATE SINGULARITY ≠ OBJECT SINGULARITY

A geometric object can be perfectly regular where the chart breaks. **The
picture may not report the object as broken because the coordinates failed.**

## 7 · What entry 21 draws — and the correction to how I framed it

Entry 21's canonical renderer does not pretend the nD object is visualisable.
Its primary view is

    REPRESENTATION-STRUCTURE VIEW

not an nD geometry viewer. Mapping nD into 3D is entry 22's work.

What it can show: the dimension and how it was established; the coordinates
with their roles and units; whether a basis was stated and whether it was
verified; frame; chart and chart domain; index variance; transformations.

**I called this "the first renderer that draws evidence state rather than
geometry". That is wrong** — refusals and readouts have been rendering
evidence state since 17. The accurate statement:

> Entry 21 is the first entry whose canonical **primary** view is
> representation and evidence structure rather than projected geometry.

And the boundary that stops 21 inventing a pretty picture by doing 22's job
early:

    NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY

## 8 · Degenerate and adversarial cases

- **A · claimed basis, linearly dependent** — det A = 0 or rank deficient.
  The claim survives; the verification contradicts it.
- **B · the zero vector inside a claimed basis** — independence is impossible.
- **C · dimension n declared, m < n coordinates supplied** — if the source
  says the representation is complete, `SOURCE_INCOMPLETE`; if the parser read
  only m, `UNATTRIBUTED`. Entry 17's mistake is not to be repeated.
- **D · more coordinates than the declared dimension** — possible
  contradiction, but not from a count alone: coordinates may be redundant or
  embedded. Resolve the semantics first.
- **E · a singular chart point** — the chart fails at p; the object does not.
- **F · a non-invertible stated basis transformation** — det A = 0 while the
  source calls it a change of basis is a contradiction, because such a map
  must be invertible.
- **G · duplicate basis vectors** — eᵢ = eⱼ with i ≠ j breaks independence.
- **H · right count, independence unknown** — n vectors with dim V = n and no
  components to check. A source-stated basis with verification unavailable is
  **not a defect**; PCS being unable to check is not the source's failing.
- **I · coordinates present, basis unknown** — entirely legal and common.
- **J · same object claimed under two bases, transformation inconsistent** —
  with sufficient evidence and an established convention,
  `SOURCE_CONTRADICTION`.
- **K · the empty tuple** — `EMPTY TUPLE ⇏ dim = 0`. It may simply be a
  missing record; zero-dimensionality has to be established.

## 9 · What entry 21 does not imply

**Dimension** does not imply coordinates, basis, frame, chart, metric,
topology beyond what is established, Euclidean structure, physical space,
TIME, or a differentiable manifold.

**Coordinates** do not imply a basis, orthogonality, normalisation, a metric,
global validity, Cartesian structure, or object identity from equal numbers.

**A basis** does not imply orthogonal, orthonormal, a metric, global
coordinates, frame semantics, orientation, handedness, or physical axes.

**A chart** does not imply a global chart, a global frame, a Euclidean metric,
or the absence of singularities outside its domain.

**A named coordinate system** does not imply a complete convention, units,
axis order, angle range, or handedness.

    DIMENSION             ≠ COORDINATE COUNT
    BASIS                 ≠ ORTHONORMAL BASIS
    COORDINATE AXES       ≠ PHYSICAL DIRECTIONS
    COORDINATE SINGULARITY ≠ OBJECT SINGULARITY

## 10 · Attribution

| Situation | Attribution / handling |
|---|---|
| n numbers listed, no dimension semantics | `SOURCE_SILENT` · n is not inferred from the count |
| ℝⁿ or an n-dimensional space established | dimension admitted |
| dimension legitimately derived from a stated basis | source-derived evidence · not a guess from counting |
| coordinates used, basis not stated | `SOURCE_SILENT` · not a defect |
| basis used, metric not stated | `SOURCE_SILENT` · not a defect |
| basis stated, no components to verify independence | `SOURCE_SILENT` · claim kept, verification unavailable |
| basis stated and the evidence shows dependence | `SOURCE_CONTRADICTION` |
| basis stated and a required vector genuinely absent | `SOURCE_INCOMPLETE` |
| the parser missed a vector | `UNATTRIBUTED` |
| coordinate-system named, convention not given | `SOURCE_SILENT` · the convention is not supplied by PCS |
| a chart given without global coverage | global coverage is not inferred · usually `SOURCE_SILENT` |
| chart validity needed by an operation and not given | operation refused · causality by the evidence |
| the source calls its chart valid where its own formula is singular | `SOURCE_CONTRADICTION`, with sufficient evidence |
| index positions given, no metric relation | `SOURCE_SILENT` · positions kept, nothing raised or lowered |
| two component sets, no claim that they are one object | not merged · `SOURCE_SILENT` or `UNATTRIBUTED` by the evidence |
| same object under two bases, transformation missing | identity kept; incomplete only if the source undertook to supply it |
| stated transition matrix singular | `SOURCE_CONTRADICTION` when claimed as a valid change of basis |
| legal nD structure PCS cannot represent | `DICTIONARY_LIMIT` |
| **21 draws no 3D projection of nD** | **not `DICTIONARY_LIMIT`** — a roadmap boundary; entry 22's work |

That last row matters: *21 did not draw the nD geometry* must never be
counted as a dictionary failure. **21 deliberately does not do 22.**

## 11 · Gates

No sixth gate. But 21 is the first entry to state plainly that

    REPRESENTATION = RECORD / STRUCTURE VIEW

is a legitimate pass, not a lesser one. A source-stated basis with
insufficient verification data passes identity, presence, completeness and
representation, and only the verification sits at `DERIVED_OPERATION`.

**A determinant PCS cannot compute does not kill the basis identity.**

## 12 · Rule 8 — paired witnesses

| Rule | fires | doesn't |
|---|---|---|
| dimension | V ≅ ℝ⁷ | seven bare numbers |
| basis | "let {e₁,e₂,e₃} be a basis of V" | "consider vectors e₁, e₂, e₃" |
| basis verification | e₁ = (1,0), e₂ = (2,0) claimed as a basis of ℝ² | e₁ = (1,0), e₂ = (0,1) |
| coordinates without basis | a point with coordinates (q¹,q²,q³), basis unspecified — and the coordinates must still be kept | — |
| change of basis | the source says one v has different components in B and B′ | two objects whose components coincide, which may not be merged |
| index position | vⁱ and ωᵢ recorded | no g_ij, so nothing is raised or lowered |
| chart singularity | a stated chart formula degenerating at a point | the same object regular in another legal chart |
| dimension-zero trap | — | an empty tuple alone |
| transition | det A ≠ 0 | det A = 0 |

## 13 · Invariants

    VALUE COUNT            ≠ DIMENSION
    DIMENSION MUST BE SOURCE-ESTABLISHED OR VALIDLY DERIVED
    COORDINATES ≠ BASIS ≠ FRAME ≠ CHART
    n VECTORS              ≠ BASIS
    SOURCE-STATED BASIS    ≠ PCS-VERIFIED BASIS
    STRUCTURAL APPEARANCE  ≠ MATHEMATICAL IDENTITY
    CHANGE OF BASIS        ≠ CHANGE OF OBJECT
    COMPONENT DIFFERENCE   ⇏ OBJECT DIFFERENCE
    SAME COMPONENT NUMBERS ⇏ SAME OBJECT
    INDEX POSITION         ≠ METRIC
    COORDINATE-SYSTEM NAME ≠ COMPLETE CONVENTION
    CHART DOMAIN IS PART OF CHART EVIDENCE
    COORDINATE SINGULARITY ≠ OBJECT SINGULARITY
    EMPTY TUPLE            ⇏ dim = 0
    NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY

## 14 · The rule 21 promotes to the shared layer

GPT's own observation, and the reason this entry is where it is written down:

    IDENTITY DOES NOT DONATE CLASSIFICATION

> A valid identity establishes what the object is. It does not donate
> unstated classification, geometry, metric, orientation, semantics, or
> representation structure.

Five entries have now hit the same wall from five directions:

    17   4D state   ⇏ q₄ = TIME
    18   vector     ⇏ metric norm
    19   worldline  ⇏ orientation
    20   four values ⇏ vector value
    21   coordinate count ⇏ dimension
         basis      ⇏ orthonormal basis

It stops being an entry's rule here and becomes PCS's.

## Status

Text specification candidate, sealed before any drawing. The module is built
from this text alone; the schematic is asked for separately; the two are then
compared and the disagreements shown rather than smoothed.
