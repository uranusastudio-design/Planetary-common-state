# 12 Vector Field — design notes

Source: GPT, ChatGPT conversation 「分支 · 列舉數位幾何圖」, 2026-09-25 — the
schematic first, then the canonical text spec on a second request. Recorded
before any 12 code. Status: **FROZEN v1.0** — accepted by Alvin 2026-09-25
(12.1–12.16 run in his Chrome with the tab in front, all PASS; five items
failed first and were fixed before the re-run).

**From now on the spec is asked for in two turns: text first, then the
figure** (Alvin's instruction, 2026-09-25). GPT cannot produce both in one
reply, and its figure-only replies have twice referred to text that did not
exist.

### The figure is a reference, never canonical

Two figures exist. The second was requested with six specific corrections and
**fixed four of them**: the sampling-density panel now shows one field at two
densities with "Same field identity F · Only the sampling representation
changes", the representation panel states "No interpolation declared: Values
exist ONLY at the given sample points", the three glyph modes carry their
required declarations (LINEAR with its scale factor, LOG with "LENGTH IS NOT
PROPORTIONAL to field magnitude", UNIFORM with "LENGTH ENCODES DIRECTION
ONLY"), the zero vector is drawn as a point with cause
`ZERO_VECTOR_HAS_NO_EXTENT`, and divergence, curl and flux are each tagged
NOT IMPLEMENTED (reserved name only).

**Three errors remain in the second figure, and none of them are adopted:**

| the figure prints | correct |
|---|---|
| ‖F(P)‖ = √(Fx(P² + Fy(P + Fz(P² | ‖F(P)‖ = √(Fx(P)² + Fy(P)² + Fz(P)²) |
| the sample-points panel headed F = (−y, z, 0) | F = (−y, x, 0) — the four sample values printed beneath it are right for (−y, x, 0) |
| F̂ = (−1/√√2, 1/√√2, 0) | F̂ = (−1/√2, 1/√2, 0) |

All three are the image generator failing at mathematical typography, twice
in a row on the magnitude after being asked to fix it. This is the whole
reason the text is asked for separately: **where the figure and this text
disagree, this text wins, and the figure is never read into the code.**

## The line this entry holds

    Vector Field ≠ a collection of arrow glyphs

Arrows are F's representation at some finite set of positions. The field is
the mapping; the arrows are a sampling of it.

    F : Ω → V,  P ↦ F(P),  F(P) ∈ V

Ω is the domain, P ∈ Ω a position in it, V the vector space entry 11 already
defined, and F(P) a vector in the sense 11 fixed.

## A. Domain is typed in the data, and the three are never silently converted

| type | what it is |
|---|---|
| `ANALYTIC_DOMAIN` | Ω given by a mathematical condition, e.g. {(x,y,z) : x²+y²+z² < 1}, with an evaluator such as F(x,y,z) = (−y, x, 0). Any P ∈ Ω can be evaluated. |
| `STRUCTURED_GRID` | sample points with regular topology/indexing, P_ijk = (x₀+iΔx, y₀+jΔy, z₀+kΔz), carrying {(P_ijk, v_ijk)} |
| `UNSTRUCTURED_GRID` | an arbitrary finite set S = {P₁…P_N} with {(P_i, v_i)} |

**A grid is not a continuous field.** For both discrete types, if no
interpolation is declared then for P ∉ {sample points} there is **no defined
field value** — not an approximate one, none. Samples do not imply
interpolation.

## B. Field and sampling are separate objects

Sampling density is a rendering choice and must not produce a second field
identity. Sampling an analytic field at 5×5×5 and at 20×20×20 gives

    S₅ ≠ S₂₀      but      fieldIdentity unchanged

Two consequences, in both directions:

- a renderer may subsample existing samples, but must not call the subsample
  a different field;
- a renderer must **not invent sample locations** to raise the density. New
  locations require an evaluator or a declared interpolation method.

## C. Interpolation is a derived object, not quiet gap-filling

With a declared interpolation operator I, values between samples become
available as I[{(P_i, v_i)}](P) — and the result carries provenance:

    SOURCE        = DISCRETE_SAMPLES
    INTERPOLATION = <method>
    DERIVED       = true

so that F_sampled and F_interpolated are never presented as the same thing.
v1.0 does not prescribe which algorithm; it locks the difference between
**declared** and **not declared**.

## D. Frames: mixed is not the same as invalid

11 proved components ≠ vector, and 12 inherits it. Samples written in
different frames may belong to one field **when a legal transform between
them is declared**. What is invalid is

    mixed frames without a declared valid transform

An abstract vector field may exist and be undrawable — F : Ω → V_abstract is
a legal field. **Field existence ≠ Euclidean renderability**, exactly as 11's
`abstractFrame` established.

## E. Units: supported, never assigned

A field may be displacement, velocity, force, acceleration, or pure geometry;
12 assigns no physical meaning. `physicalDimension = null` is a legal, purely
mathematical field. If a dimension is declared, every value must agree:
(1 m/s, 2 m/s, 3 m/s) is legal, (1 m/s, 2 N, 3 m/s) is refused. The unit
binding rules are still **not** part of 12's freeze gate — 12 only checks that
the metadata already provided is self-consistent.

## F. Glyph scaling: three modes, all VISUAL ONLY

11's hard separation carries over — `geometryMagnitude` and `glyphLength` are
never the same field.

| mode | length | what the UI must declare |
|---|---|---|
| `LINEAR` | L_g = s‖F(P)‖ | `GLYPH SCALE: LINEAR` and the factor s. Only here may glyph length be compared proportionally — and even then screen pixel length is still not ‖F‖, because projection changes drawn length. |
| `LOG` | L_g = s·log(1 + ‖F(P)‖/F_ref) | `GLYPH SCALE: LOG — LENGTH IS NOT PROPORTIONAL TO FIELD MAGNITUDE`. The log argument must be dimensionless: a bare log(1+‖F‖) is dimensionally invalid when F has units. |
| `UNIFORM` | L_g = L₀ | `GLYPH SCALE: UNIFORM — LENGTH ENCODES DIRECTION ONLY`, plus a colour legend if magnitude is shown by colour. |

**The zero vector is never drawn as a fixed-length arrow in an arbitrary
direction.** It stays a zero glyph, a point, or an explicit zero marker.

## G. Colour is a renderer concern too

With C(P) = c(‖F(P)‖), changing the colormap, the display range, the clipping
or a logarithmic colour mapping must not change P, F(P) or ‖F(P)‖. If the
range clips data, mark it `VISUAL_CLIPPING` — the viewer must not be left
thinking those values are absent.

## H. Divergence, curl, flux are not part of the field's identity

GPT agreed with the position: what a discrete method computes is that
approximation's divergence, not the field's — the same line 09 Mesh holds
about smooth curvature.

    analytic field   ANALYTIC_DIVERGENCE / ANALYTIC_CURL
                     provenance = ANALYTIC_DERIVATIVE

    discrete field   DISCRETE_DIVERGENCE_ESTIMATE / DISCRETE_CURL_ESTIMATE
                     carrying method, stencil, spacing/mesh,
                     boundary treatment, source sampling

    DISCRETE_DIVERGENCE_ESTIMATE ≠ ∇·F   without separate convergence evidence

Flux needs a second geometric object: Φ_S = ∬_S F·n dS, so it is even less a
property of the field. If offered, it is `FIELD_FLUX_THROUGH_SURFACE` and
records the field, the surface, the orientation, the method and the analytic
or numerical provenance.

**GPT's recommendation, accepted: v1.0 implements none of them.** The names
and provenance boundaries go into the contract now, so nothing can be bolted
on later, and 12's freeze is not dragged out by differential operators.

## I. Rejection codes (16)

| code | condition |
|---|---|
| `FIELD_DOMAIN_MISSING` | no Ω |
| `FIELD_DOMAIN_INVALID` | the domain definition is itself invalid, non-finite or structurally broken |
| `FIELD_SAMPLE_POINT_NON_FINITE` | a sample location contains NaN or ±∞ |
| `FIELD_SAMPLE_VECTOR_INVALID` | a sample value is not a legal entry-11 vector |
| `FIELD_SAMPLE_COUNT_MISMATCH` | positions and vectors differ in number |
| `FIELD_DUPLICATE_SAMPLE_POINT` | one domain point carries two samples with no declared multivalue semantics |
| `FIELD_DOMAIN_DIMENSION_MISMATCH` | a sample point's dimension disagrees with Ω |
| `FIELD_VECTOR_SPACE_MISMATCH` | values do not belong to the declared target space |
| `FIELD_FRAME_TRANSFORM_MISSING` | mixed frames with no legal transform between them |
| `FIELD_PHYSICAL_DIMENSION_MISMATCH` | the field's declared physical dimensions disagree |
| `FIELD_QUERY_OUTSIDE_DOMAIN` | a value asked for at P ∉ Ω |
| `FIELD_VALUE_UNDEFINED_BETWEEN_SAMPLES` | a discrete field with no interpolation asked for a non-sample point |
| `FIELD_INTERPOLATION_INVALID` | the declared interpolation method is unusable or its metadata incomplete |
| `FIELD_ANALYTIC_EVALUATION_NON_FINITE` | an analytic evaluator returns NaN/∞ at a legal domain point whose singularity the domain failed to exclude |
| `FIELD_RENDER_FRAME_UNAVAILABLE` | the field is legal but has no transform to the scene frame, and a glyph or projection was asked for |
| `FIELD_GLYPH_SCALE_INVALID` | an illegal renderer scale — negative, or a log reference that is non-positive or dimensionally wrong |

`FIELD_RENDER_FRAME_UNAVAILABLE` is an **operation** rejection, not a verdict
that the field is invalid — continuing 11's `abstractFrame` principle.

## J. Visibility boundaries: marked, never refused

| status / cause | what it is |
|---|---|
| `PROJECTION_DEGENERATE_POINT` / `PARALLEL_TO_VIEW` | 11's case, inherited — and **the specimen must be fixed in the world frame, never rebuilt from the camera each frame** |
| `PROJECTION_DEGENERATE_POINT` / `ZERO_VECTOR_HAS_NO_EXTENT` | 11's other case; never conflated with the one above |
| `FIELD_GLYPHS_OCCLUDED` | arrows overlapping in screen space |
| `FIELD_UNDERSAMPLED_REPRESENTATION` | sampling density may be missing structure |
| `FIELD_VISUAL_MAGNITUDE_CLIPPED` | a viewer boundary only |
| `FIELD_GLYPH_FORESHORTENED` | not a change in magnitude |

**The important restraint on undersampling:** it may not be claimed without an
independent reference to compare against. For an analytic field a higher
resolution sample or a variation criterion can diagnose it. For data that is
only discrete samples, nothing is known between them, so the most that may be
said is `SAMPLING_RESOLUTION = …` — never `STRUCTURE_MISSING = true`.

## K. Hand-computable witnesses

All from F(x, y, z) = (−y, x, 0).

**L1 · value.** At P = (1,1,0): F(P) = (−1,1,0), ‖F(P)‖ = √2 ≈ 1.414.

**L2 · orientation.** The four cardinal points, expected values written by
hand, never generated by a renderer or a curl routine:

    P₁ = ( 1, 0,0) → F = ( 0, 1,0) = +e_y
    P₂ = ( 0, 1,0) → F = (−1, 0,0) = −e_x
    P₃ = (−1, 0,0) → F = ( 0,−1,0) = −e_y
    P₄ = ( 0,−1,0) → F = ( 1, 0,0) = +e_x

Seen from +z this is a counter-clockwise circulation.

**L3 · normalisation.** At P = (1,1,0), F̂(P) = (−1/√2, 1/√2, 0) — valid only
because F(P) ≠ 0.

**L4 · zero.** At P = (0,0,0), F(P) = 0, which is legal, and F̂(P) does not
exist. This inherits 11's zero-vector semantics exactly.

**L5 · sampling invariance.** The same analytic field sampled 3×3×1 and
11×11×1: at the shared point P = (1,0,0) both give F(P) = (0,1,0), the
`fieldIdentity` is identical, and only `samplingRepresentation` differs.

## L. Acceptance gates (24)

`[NC]` marks **Non-Constructive / independent evidence required**: the
specimen may not be built from the same quantity the check reads.

| # | gate |
|---|---|
| F01 | a legal field satisfies F : Ω → V |
| F02 | the three domain types stay distinct and are never silently swapped |
| F03 | no domain → `FIELD_DOMAIN_MISSING` |
| F04 | every sample point has exactly one vector; a count mismatch is refused precisely |
| F05 | a duplicate-position single-fault specimen → `FIELD_DUPLICATE_SAMPLE_POINT`, and it passes with that guard ablated |
| F06 | domain and sample dimensions agree; no coordinate is padded |
| F07 | sample values must pass the entry-11 vector contract |
| F08 | all field values belong to one declared V |
| F09 **[NC]** | two hard-coded frames, a hard-coded transform, and hard-coded expected world vectors — the expected values are not produced by the transform implementation |
| F10 | mixed frames with no transform → `FIELD_FRAME_TRANSFORM_MISSING`; ablate the guard and the specimen passes |
| F11 | dimensionless geometry legal; declared physical dimensions must agree |
| F12 **[NC]** | analytic witness: F = (−y,x,0), P = (1,1,0), expected (−1,1,0) and √2 written into the test |
| F13 **[NC]** | orientation witness: four cardinal points and four expected vectors, all hand-written |
| F14 **[NC]** | normalisation witness (−1,1,0) → (−1/√2, 1/√2, 0); the zero point follows 11's zero semantics |
| F15 **[NC]** | domain boundary: a predefined Ω with fixed inside and outside points — the query code does not also generate the test points |
| F16 | a fixed non-sample query on a discrete field → `FIELD_VALUE_UNDEFINED_BETWEEN_SAMPLES` |
| F17 | with interpolation on, the result carries method, source and provenance, and never passes as a measured value |
| F18 **[NC]** | sampling invariance: two **pre-specified** grids over one analytic field; identity unchanged, shared points equal — the renderer does not choose the grid and then check itself against it |
| F19 | LINEAR / LOG / UNIFORM change only the glyph payload; values, magnitude, direction and identity are numerically unchanged |
| F20 | the log argument is dimensionless and F_ref > 0 |
| F21 **[NC]** | projection degeneracy: the world vector is fixed when sampled, then the camera rotates, and it must recover from a point to an arrow. Rebuilding the vector from the camera each frame is forbidden — **11.6 absorbed directly** |
| F22 | zero and parallel both degenerate to a point on screen, with distinct causes; 0/0 → null |
| F23 | density, glyph length, arrow head, colour, lighting, clipping, camera and slice controls never modify the canonical field data |
| F24 **[NC]** | every rejection has a single-fault specimen that passes once that guard is removed; all tolerances are dimensionless and hold across 1e-6 … 1e7 |

## M. The two new cross-primitive rules, formalised by GPT

**Independent-evidence rule** (from 11.6):

> If an acceptance specimen is constructed from the quantity the check under
> test reads, so that the test condition holds by construction, that test is
> not evidence for the claim.
>
>     true by construction ≠ validated

It is a different layer from mutation testing. Mutation asks *"if the code
broke, would the test catch it?"* Independent evidence asks *"could this test
ever have failed?"* Both are required.

**Visibility rule** (from 11.1):

>     geometry correct ≠ representation visible

From 12 onward there must be at least one **viewport acceptance item**: the
key witness has to land inside the viewport, not merely have correct scene
coordinates.

## N. The three entry-11 reconciliations, closed

GPT closed all three in writing:

1. **cross product witness** — mine is right: for u = (1,0,0), v = (3,4,0),
   u × v = (0,0,4) = 4e_z. Its original e_z was a wrong witness.
2. **`abstractFrame(name)`** — accepted. A vector may exist in a frame with no
   metric, no world transform and no orientation; linear operations within one
   frame hold; the norm may be NOT_DEFINED; render, projection and change of
   basis are refused without a transform; the cross product is refused without
   an orientation.
3. **zero vs parallel** — accepted, two causes kept. Both may draw as a point,
   for different mathematical reasons, and the zero vector's 0/0 projection
   ratio is null, never faked as 0.

## O. GPT's freeze criterion for 12

> 12 Vector Field v1.0 通過，不是因為 PCS 能畫很多箭頭；而是 PCS 能證明那些
> 箭頭只是某個 F : Ω → V 的取樣表示，並且 sampling、glyph、projection、
> interpolation 都沒有偷偷改寫那個 field。

## What the acceptance run found that 50 passing tests could not

Six defects, none caught by the suite, all of one kind: **every part correct,
the assembled picture not.**

1. **12.1** — the readout advertises F(1,1,0), the spec's hand-computable
   witness, while the analytic specimens lived on the unit ball. ‖(1,1,0)‖ =
   1.414 is outside it, so the page refused, correctly, to evaluate the one
   point it names. The code was right and the specimen was wrong.
2. **12.7** — the colour legend was drawn under the camera pad. Under LOG and
   UNIFORM the declaration says to read magnitude from the legend, so a
   hidden legend makes the scaling unreadable rather than merely declared.
3. **12.8** — UNIFORM printed `L₀ = 0.13999999999999999`. The declaration is
   the sentence that tells a viewer what lengths mean; seventeen digits of
   float noise is a defect in the one text this gate exists to make
   trustworthy.
4. **12.10** — the preview showed projection boundaries *or* colour clipping,
   whichever came first, so clipping was invisible whenever anything was also
   foreshortened. **A boundary that another boundary hides is a boundary that
   was not reported** — precisely the failure "marked, never refused" exists
   to prevent.
5. **12.13** — the magnitude row said "this frame declares no metric" for a
   field that had been refused outright, where there is no field and no frame
   to blame. Two different absences read as one, and the wrong one was named.
6. **the layout tests themselves** — raised by Alvin, who asked whether the
   defects depended on window size. They did, and both tests had hard-coded
   800×600: one point of a range. They now sweep every stage the page can
   produce, from the 282×540 a 320px phone leaves to 1600×760, the viewport
   gate crossing that with three densities, three arrow scales and three
   cameras. Computing the legend threshold from the CSS gave 224 where the
   browser measured 226; the measurement was right and the arithmetic had
   dropped the pad's 1px borders.

### The rule this sharpens

Rule 5 said *geometry correct ≠ representation visible*. Entry 12 shows the
stronger form:

    visible ≠ true

Five of the six were pictures or readouts that were legible and wrong — a
witness that could not be shown, a legend that could not be read, a number
with noise in it, a boundary suppressed by another, an absence blamed on the
wrong cause. And a layout test at one size is not a layout test.
