# 13 Streamline / Tube — design notes

Source: GPT, ChatGPT conversation 「分支 · 列舉數位幾何圖」, 2026-09-25 —
canonical text spec, requested on its own turn with no figure. Recorded
before any 13 code. Status: **FROZEN v1.0** — accepted by Alvin
2026-09-26 (13.1–13.17 run in his Chrome with the tab in front, all PASS;
13.6, 13.11 and 13.14 failed first and were fixed before the re-run).

### The schematic, asked for on its own turn

Requested with seven specific things to show, and **all seven landed** — the
three identity tiers with "These three layers must not be merged" written
under them; Euler and RK4 side by side as two numerical representations of
one streamline; a discrete field without interpolation where the integration
attempt is a red dashed line that **stops at the gap** rather than gliding
through it, captioned "Without a declared interpolation method, the field has
values ONLY at the sample points. Integrator must reject if it needs values
between samples."; the stationary point as a point with
`ZERO_FIELD_EQUILIBRIUM (valid termination)`; the tube glyph beside a
physical streamtube marked `v1.0 NOT IMPLEMENTED`; and termination reasons
separated from rejection codes.

**It is also the first of the three figures whose mathematics is correct.**
The witnesses print exactly as this text has them: γ(s) = (cos s, sin s, 0),
γ′(s) = F(γ(s)) = (−sin s, cos s, 0), x² + y² = 1, arc length 0 → 2π gives
L = 2π, γ′(0) = +e_y and γ′(π/2) = −e_x.

That does not change the rule, and it is worth saying why: the figures for 11
and 12 were wrong in their typography twice each, and once **after** being
asked to fix the same line. One clean figure is not evidence the generator
became reliable. **Where the figure and this text disagree, this text wins,
and nothing is read into the code from the picture.**

## The line this entry holds

    Streamline geometry ≠ parameterisation
    Streamline ≠ Trajectory

A streamline of a vector field F : Ω → V is a curve γ : I → Ω whose tangent
is parallel to the field at every regular point:

    dγ/ds = λ(s) F(γ(s)),   λ(s) > 0

**GPT locked one layer deeper than I had asked for.** I proposed the stronger
form dr/ds = F(r(s)); that is a particular parameterisation, and the geometry
only requires the tangent *direction* to agree. The same geometric streamline
admits many parameterisations, so the two forms must not be conflated.

And 13 does not touch time. A streamline is not where an object goes as time
passes — that is 15 Trajectory.

## A. It is entry 07's curve, plus where it came from

No second curve geometry. The geometric payload is the frozen 07 Spatial
Curve contract:

    STREAMLINE = SPATIAL_CURVE + FIELD-DERIVATION PROVENANCE

## B. Three identity layers, never merged

My proposal was two; GPT corrected it to three, and corrected *which*
provenance belongs to identity.

| layer | what fixes it |
|---|---|
| **mathematical streamline** Γ(F, P₀) | source field identity, seed point, orientation, which integral-curve branch |
| **numerical representation** Γ_h | integrator, step size, tolerance, interpolation method, stopping policy, integration direction |
| **render representation** | line width, tube radius, colour, lighting, opacity, tessellation |

    Integral Curve → Numerical Approximation → Render Representation

Γ_{h,Euler} ≠ Γ_{h,RK4} **as numerical representations**, while both may claim
to approximate the same Γ(F, P₀).

**The correction that matters:** I wrote that the integration provenance is
part of the streamline's identity. GPT split it —

    field + seed          → streamline provenance    (mathematical identity)
    integrator + step + tolerance → approximation provenance

— because otherwise switching Euler → RK4 would make PCS believe a second
mathematical streamline had appeared in the world.

Provenance kept, at minimum: `sourceFieldId`, `seedPoint`,
`integrationDirection`, `integrator`, `stepPolicy`, `stepSize`/`tolerance`,
`interpolationProvenance`, `terminationPolicy`, `parameterization`,
`numericalRepresentationId`.

## C. A discrete field cannot be integrated without a declared interpolation

Agreed, and it is a hard gate. The integrator needs F(rₙ) and rₙ will not
land on a sample point, so:

    no interpolation ⇒ no streamline integration between samples

refused as `STREAMLINE_FIELD_INTERPOLATION_REQUIRED`. The integrator must
never pick trilinear, nearest-neighbour or barycentric for itself: the
method comes from what entry 12's field already declared.

The two paths stay apart, and provenance must answer which was used:

    FIELD_VALUE_SOURCE: ANALYTIC | INTERPOLATED_DISCRETE

A streamline from the second is named `STREAMLINE_FROM_INTERPOLATED_FIELD`,
so no interface can imply it came straight from the samples.

## D. Direction and stationary points

`FORWARD`, `BACKWARD`, `BIDIRECTIONAL`. A bidirectional streamline is one
curve through the seed, and the seed appears once — no zero-length segment
where the two halves meet.

At F = 0 the streamline stops, and **that is not a failure**: it is a
constant integral curve, reported as `STATIONARY_POINT` /
`ZERO_FIELD_EQUILIBRIUM`. A renderer must never draw a short line in an
invented direction to make the point visible — the same refusal entry 11
makes for the zero vector's direction.

## E. Termination is provenance, not rejection

Normal termination:

| reason | meaning |
|---|---|
| `DOMAIN_EXIT` | the next step would leave Ω |
| `ZERO_FIELD_EQUILIBRIUM` | reached or converged to a zero of the field |
| `MAX_ARC_LENGTH_REACHED` | the caller's geometric arc-length cap |
| `MAX_STEPS_REACHED` | the computation budget |
| `CLOSED_ORBIT_DETECTED` | back in the same state neighbourhood with the tangent agreeing, against a declared criterion |

Numerical failure is separate: `STEP_UNDERFLOW`, `NON_FINITE_EVALUATION`,
`ERROR_TOLERANCE_NOT_MET`. These are not geometric terminations.

**Self-intersection is a diagnostic, not a stop.** For a sufficiently regular
autonomous field, in the region where uniqueness holds, true integral curves
cannot cross themselves with different tangents. So a self-crossing polyline
is evidence of a coarse step, a projection artefact, an interpolation
artefact, a neighbourhood where uniqueness fails, or a closed orbit. It is
marked `NUMERICAL_SELF_INTERSECTION_DETECTED` and never wired to a stop.

## F. The tube: a glyph, and not a streamtube

My instinct was half right, and GPT split it in two.

**K1 · `STREAMLINE_TUBE_GLYPH`** — thickening the centreline so the line can
be seen. `glyphRadius` is VISUAL ONLY: taking it from 0.01 to 10 must not
change the centreline, the source field, the seed, the arc length, the
tangents or the numerical samples. This is 13's default tube.

**K2 · a physical streamtube** is a different mathematical object: the
tube-like region swept by a *bundle of neighbouring streamlines*. It is not
one streamline made fat.

    tube glyph ≠ streamtube

**v1.0 does not implement the physical streamtube**, because it would drag
surfaces, flux and topology in early.

If the radius encodes data, r_g(s) = g(‖F(γ(s))‖), it is allowed and the UI
must say `TUBE RADIUS ENCODES |F|` and keep the mapping; linear/log/uniform
follow entry 12's rules. Otherwise it says `TUBE RADIUS: VISUAL ONLY`.
Colour is the same: `COLOR ENCODES: …` with a legend, or `COLOR: VISUAL ONLY`.
A renderer does not get to decide that colour means speed.

## G. Visibility boundaries — marked, never a geometry rejection

`STREAMLINE_OUTSIDE_VIEWPORT`, `STREAMLINE_PROJECTION_OVERLAP`,
`STREAMLINE_DEPTH_OCCLUSION`, `STREAMLINE_PROJECTION_SELF_CROSSING`
(not self-intersecting in 3D, only on screen), `STREAMLINE_SUBPIXEL_SEGMENT`,
`STREAMLINE_TUBE_OCCLUSION`, `STREAMLINE_DENSE_SEED_OCCLUSION`, and
`STREAMLINE_COLOR_LEGEND_OCCLUDED`.

The last one is entry 12's lesson written into the contract: **a readout that
points at an invisible legend is not a valid presentation.**

## H. Hand-computable witnesses

All from the vortex F(x, y, z) = (−y, x, 0) with seed P₀ = (1, 0, 0):

    dx/ds = −y,  dy/ds = x,  dz/ds = 0,   x(0)=1, y(0)=0, z(0)=0

    γ(s) = (cos s, sin s, 0)

    γ′(s) = (−sin s, cos s, 0) = F(γ(s))    exactly

so the geometric streamline is the unit circle in the XY plane, x² + y² = 1.

**Orientation.** γ(0) = (1,0,0) with γ′(0) = (0,1,0) = +e_y; at s = π/2,
γ = (0,1,0) with γ′ = (−1,0,0) = −e_x. Counter-clockwise seen from +z. These
expected values are written down, never produced by the integrator.

**Arc length.** ‖γ′(s)‖ = 1, so s = 0 → π/2 gives L = π/2, and 0 → 2π gives
L = 2π. An independent check that does not rely on the picture looking round.

## I. Rejection codes (18)

| code | condition |
|---|---|
| `STREAMLINE_SOURCE_FIELD_MISSING` | no source vector field |
| `STREAMLINE_SOURCE_FIELD_INVALID` | the field does not pass entry 12's contract |
| `STREAMLINE_SEED_INVALID` | the seed is non-finite, wrong dimension, or not a legal domain point |
| `STREAMLINE_SEED_OUTSIDE_DOMAIN` | the seed is not in Ω |
| `STREAMLINE_FIELD_INTERPOLATION_REQUIRED` | a discrete field with no declared interpolation |
| `STREAMLINE_FIELD_EVALUATION_UNAVAILABLE` | no legal field value partway along |
| `STREAMLINE_FRAME_TRANSFORM_UNAVAILABLE` | a field value cannot be brought into the integration frame |
| `STREAMLINE_INTEGRATOR_UNSUPPORTED` | unknown or unsupported integrator |
| `STREAMLINE_STEP_INVALID` | a fixed step that is non-finite, zero, negative or dimensionally wrong |
| `STREAMLINE_TOLERANCE_INVALID` | a tolerance that is non-finite, negative, or outside the normalised policy |
| `STREAMLINE_DIRECTION_INVALID` | not FORWARD / BACKWARD / BIDIRECTIONAL |
| `STREAMLINE_PARAMETERIZATION_INVALID` | the parameterisation contract is incomplete or self-contradictory |
| `STREAMLINE_NON_FINITE_STATE` | NaN or ∞ in the numerical state |
| `STREAMLINE_ERROR_TOLERANCE_NOT_MET` | an adaptive step cannot meet the tolerance |
| `STREAMLINE_PROVENANCE_INCOMPLETE` | a required provenance field is missing |
| `STREAMLINE_TUBE_ENCODING_INVALID` | the radius claims an encoding with no legal mapping or reference |
| `STREAMLINE_RENDER_FRAME_UNAVAILABLE` | a legal streamline asked to draw with no scene transform |
| `STREAMLINE_NUMERICAL_REPRESENTATION_INVALID` | the produced polyline breaks entry 07's curve contract |

**`DOMAIN_EXIT`, `ZERO_FIELD_EQUILIBRIUM`, `MAX_STEPS_REACHED` and
`MAX_ARC_LENGTH_REACHED` are not rejection codes.** They are termination
provenance.

## J. Acceptance gates (26)

`[NC]` = the expected evidence must be independent of the routine under test.

| # | gate |
|---|---|
| S01 | only a legal entry-12 vector field is accepted |
| S02 **[NC]** | inside and outside seeds fixed in advance, not generated by the domain-query routine |
| S03 | a discrete field with no interpolation is refused exactly |
| S04 | discrete integration keeps the interpolation method and source |
| S05 | the numerical result passes entry 07's curve/polyline contract |
| S06 | the three identity layers stay separate |
| S07 | Euler, RK4 and the rest never pass as the exact curve |
| S08 | every numerical control is kept in provenance |
| S09 **[NC]** | analytic circle witness: F = (−y,x,0), seed (1,0,0), expected x²+y²=1, z=0, hand-written |
| S10 **[NC]** | tangent alignment at fixed s = 0, π/2, π against pre-written γ′(s) |
| S11 **[NC]** | orientation witness: (1,0,0) → +e_y, (0,1,0) → −e_x, written down |
| S12 **[NC]** | arc length: quarter circle π/2, full circle 2π |
| S13 **[NC]** | convergence over a pre-specified sequence of h; the reference is the analytic solution, never another solver run |
| S14 **[NC]** | forward and backward give fixed expected initial tangent signs |
| S15 | a bidirectional streamline has one seed and no zero-length segment |
| S16 **[NC]** | a zero-field seed gives a constant integral curve and `ZERO_FIELD_EQUILIBRIUM`, not a failure |
| S17 **[NC]** | domain, field and seed specified separately; the solver's own trajectory does not define the boundary |
| S18 | step and arc-length caps are terminations, not invalid streamlines |
| S19 | numerical self-intersection is a diagnostic, never an automatic stop |
| S20 | tube radius across orders of magnitude leaves the centreline numerically identical |
| S21 | an encoding radius or colour must be declared |
| S22 **[NC]** | a fixed 3D curve with the camera creating and removing 2D crossings; the camera state never reconstructs the curve |
| S23 **[NC]** | **viewport coverage: not 800×600 alone.** Sweep the range the page allows; witnesses, legend and termination readout must be visible and must not occlude one another |
| S24 **[NC]** | truthful readout: the seed, field, domain, arc length and termination reason the UI claims are checked against independent fixed witnesses — no repeat of entry 12's advertised point that lay outside its domain |
| S25 | when several representation boundaries hold at once, all are reported; no if/else keeping only the first |
| S26 **[NC]** | single-fault specimen and guard ablation for every rejection; dimensionless thresholds across 1e-6 … 1e7 |

## K. Two rules GPT added, from entry 12's acceptance

**The evidence chain**, and no layer's green light covers a failure below it:

    mathematically valid → numerically supported
                        → visually accessible → truthfully labelled

**Display formatting is correctness, not decoration.** A number in contract
text a person is meant to check may not read `0.13999999999999999`, even when
the binary value is exactly right.

## L. GPT's freeze criterion for 13

> PCS 不只是畫出一條沿著箭頭走的線；它必須能證明這條 Spatial Curve 是從指定
> Vector Field、指定 seed、指定求值規則與明示 numerical method 得到的
> integral-curve approximation，而且換 integrator、步長、tube 粗細、camera 或
> viewport 時，不會偷偷改寫它所宣稱的數學身分。

## What the acceptance run found

Four defects, none caught by the suite, each finer than the last. Together
they are the clearest reading yet of what the fourth layer of the evidence
chain actually costs.

1. **Screen overlap was detected only as a transversal crossing.** Seen
   edge-on a closed curve folds onto itself and its segments lie *along* each
   other without ever crossing, so a strict crossing test reported nothing
   exactly when the picture is least readable. Overlap is a distance
   question; it is now measured as one, and counted in segments rather than
   pairs so the number is a reading. (Found while writing the tests.)
2. **A bidirectional orbit was labelled a numerical self-intersection.**
   Every number was right — 251 points, arc length twice the circle, both
   terminations listed — and the note said the overlap was "evidence about
   the step, the interpolation or the neighbourhood". On a closed orbit the
   two halves retracing one curve is what BIDIRECTIONAL *means*. The label
   was false about correct output.
3. **A colour ramp painted floating-point noise.** ‖F‖ along a streamline of
   the vortex is constant; its relative spread is 3.4e-8. Auto-scaling the
   ramp to that spread stretched drift across the whole scale and read as a
   field changing dramatically. The readout prints four significant figures,
   so the colours were distinguishing what the numbers cannot display.
   `encodingVariation` now decides whether a quantity varies enough to be
   shown as varying, against a dimensionless threshold tied to the displayed
   precision.
4. **The encoding had no specimen that could demonstrate it.** Fixing (3) was
   right, but it only proved the page refuses to lie when there is nothing to
   show. Every specimen had ‖F‖ constant along its streamline — necessarily,
   since a circle stays at one radius — so a control the page offers was
   never exercised. A saddle was added, F = (x, −y, 0), along whose
   hyperbolic streamlines ‖F‖ runs from 0.95 to 1.92.

### The rule this adds

Entry 12 gave *visible ≠ true*. Entry 13 adds the other half:

    a control no specimen exercises has not been shown to work

Refusing to mislead is not the same as demonstrating. Both are required, and
the second needs a specimen chosen so the feature actually moves.
