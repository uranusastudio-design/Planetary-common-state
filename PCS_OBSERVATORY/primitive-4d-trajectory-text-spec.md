# Entry 19 — 4D Trajectory / Worldline · text specification

From GPT, 2026-10-04, asked for text only and answered with text only. No
picture was produced with it and none was requested. The schematic is a
separate round, opened after this file is sealed and after an independent
implementation exists to disagree with it.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.
    先定義，再畫；畫完再互相找錯。

## 0 · The one cut everything else hangs from

    SAMPLED STATES ≠ TRAJECTORY CURVE

19's danger is not drawing a 4D curve. It is quietly joining discrete
evidence into a continuous world the source never claimed.

Four identity levels, never collapsed:

    STATE SET ≠ ORDERED STATE SEQUENCE ≠ PARAMETERIZED TRAJECTORY ≠ WORLDLINE

Four representation levels, never collapsed:

    SOURCE TRAJECTORY ≠ SAMPLED REPRESENTATION ≠ PCS INTERPOLATION ≠ 3D PROJECTION

17 supplies the state. 18 supplies the vector. 19 redefines neither.

## 1 · Minimum binding condition

**Several 4D states are not a trajectory.** X₁, X₂, X₃ appearing in a source
proves only that several states exist. Appearing in that order in the prose
does not establish X₁ → X₂ → X₃.

    MULTIPLE STATES ⇏ TRAJECTORY

Minimum identity is trajectory identity **plus a source-established
progression relation** — "successive states", "ordered sequence", "sampled
at", X(λ), X(t), X₁ → X₂ → X₃, or equivalent evidence. Even then, nothing
continuous is established.

**Two states** plus a source-established progression make a minimal sampled
trajectory record of count 2 — and nothing in between.

    TWO ORDERED SAMPLES ≠ CONTINUOUS SEGMENT

Two states with no progression relation are a pair, not a trajectory.

## 2 · The parameter

**A parameter is not required for trajectory identity.** X₁ → X₂ → X₃
establishes an ordered, discrete trajectory. It does not establish X(λ).

    ORDERED TRAJECTORY ≠ PARAMETERIZED TRAJECTORY

**Reading order is not a parameter.** This one is hard:

    Document order is evidence location, not trajectory parameter.

    READING ORDER ≠ SOURCE ORDER ≠ TIME ORDER

A parser reaching X₁ first does not establish λ₁ < λ₂ < λ₃.

**For a parameterized trajectory** γ : I → M⁴, the parameterization is part
of the structure, and the geometric image γ(I) is not the map γ. Two
parameterizations can share an image and remain different maps.

    SAME CURVE IMAGE ≠ SAME PARAMETERIZED TRAJECTORY

Under a monotone reparameterization γ̃(μ) = γ(f(μ)) the oriented image can be
the same while the map is not; an orientation-reversing f changes the
progression orientation. PCS does not flatten this into "the same
trajectory" — it keeps curve-image relation, parameterization relation and
orientation relation apart.

## 3 · Connecting the dots — the core boundary

    SAMPLES ⇏ INTERPOLATED PATH

With samples only, the Truth Layer may carry the sample states and the
source-established ordering or adjacency. Adjacency may not disguise itself
as continuous geometry.

    ORDER RELATION ≠ CONTINUOUS SEGMENT

**A path may be drawn in exactly three cases:**

- **A · the source gives a continuous trajectory** — γ(λ) = (q₁(λ), q₂(λ),
  q₃(λ), q₄(λ)). A source curve exists.
- **B · the source declares the interpolation** — it says the samples are
  linearly or spline interpolated. The interpolation is then part of the
  source's own model.
- **C · PCS interpolates for reading.** Permitted, but only as
  `PCS_INTERPOLATION · PCS_REPRESENTATION`, and the method reports itself
  (`INTERPOLATION LINEAR`, `PROVENANCE PCS_REPRESENTATION`). It never
  becomes source geometry.

**Visual responsibility** is inherited from 17/18 rather than reinvented:
a source-established continuous path may enter the Truth Layer; PCS
interpolation belongs to the aid/representation layer. And the human gate:
with the interpolation label covered, a reader must still not take it for a
source-established path. That is a person's judgement, not a machine test.

## 4 · Ordering and direction

An arrowhead claims more than a line. A line claims adjacency; an arrowhead
claims **progression orientation**.

    ORDER ≠ ORIENTATION
    ADJACENCY ≠ PROGRESSION DIRECTION

Unordered samples → no arrowhead. Adjacency without established orientation
→ adjacency may be drawn, direction may not.

## 5 · Trajectory vs worldline — where my position was wrong

I proposed: worldline only when TIME role **and** a declared metric **and** a
definite-signed tangent quantity. GPT rejected the metric half as too strict,
and names the error precisely — it conflates identity with classification.

PCS may bind `WORLDLINE` when the source establishes spacetime/history
semantics: a history of an object or event through spacetime, a
source-established temporal coordinate among the roles, and the source
calling it a worldline or giving equivalent semantics. **No metric is needed
to know the source is talking about a worldline.**

Without a metric, PCS still computes none of: timelike, null, spacelike,
proper time, causal class.

    WORLDLINE IDENTITY ≠ CAUSAL CLASSIFICATION

which is the same shape as 18's

    VECTOR IDENTITY ≠ METRIC NORM

And the converse holds too:

    TIME ROLE + METRIC ⇏ WORLDLINE IDENTITY

A mathematical curve may be a parameter-space construction. The canonical
rule: worldline identity requires source-established spacetime/history
semantics; the metric is not required for identity and is required for
metric-dependent classification.

## 6 · Tangent and velocity

    TRAJECTORY TANGENT IS AN ENTRY-18 VECTOR

T(λ) = dγ/dλ is 18's 4D vector. 19 establishes only its relation to the
curve and builds no second vector.

A tangent may be computed when the parameterization is established, the
trajectory has enough regularity at that point, and the requested derivative
has legitimate data. A source-stated tangent is also a tangent.

From discrete samples alone, a finite difference may **not** be called an
exact tangent. It may exist as `ESTIMATED TANGENT · PCS_DERIVED` with its
method reported. Still an entry-18 vector; different provenance.

Refusal is at `DERIVED_OPERATION`, and the trajectory survives it — exactly
as 18's contradictory metric left the vector standing.

    TRAJECTORY REMAINS · TANGENT OPERATION REFUSED

    dγ/dλ ≠ VELOCITY

unless the parameter's role supports that reading.

## 7 · Arc length

No metric → no source arc length, as in 18. Under a positive-definite metric
the usual integrand √g(γ̇, γ̇) forms. Under an indefinite metric g(γ̇, γ̇) can
change sign along one curve and can vanish, so **PCS must keep the metric
status local** and may not give the whole curve one label and pretend it is
globally of one kind. Segment-wise: quantity > 0, = 0, < 0. The names
timelike / spacelike / null remain bound to the source's convention and
signature.

    CURVE IDENTITY ≠ ARC LENGTH ≠ CAUSAL / METRIC CLASS

## 8 · Projection and self-intersection

    PROJECTED SELF-INTERSECTION ⇏ SOURCE SELF-INTERSECTION

17's collision principle, extended to curves. Nothing is moved:

    NO GEOMETRY MOVED FOR READABILITY

Two segments are not nudged apart. The crossing is explained by a readout —
the projected position, the source states there, and `SOURCE EQUALITY NO`. A
neutral crossing indicator is allowed, provided it changes no geometry and
does not look like a source vertex or a physical collision mark.

    CROSSING INDICATOR = PCS REPRESENTATION

## 9 · The zeros, curve edition — five, not three

- **A · zero tangent** at one parameter value. Does not make the curve
  constant.
- **B · null tangent** — γ̇ ≠ 0 while g(γ̇, γ̇) = 0. Inherited from 18.
- **C · constant trajectory** over the whole interval. Strictly stronger
  than A.
- **D · projection locally collapsed** — γ̇ ≠ 0 but DP γ̇ = 0. The source
  changes in 4D and this 3D projection cannot see it.
- **E · the whole curve projects to one point** — P∘γ constant while γ is
  not. The adversarial witness 19 most needs.

        γ̇ = 0 ≠ g(γ̇, γ̇) = 0 ≠ DP γ̇ = 0
        P∘γ = constant ⇏ γ = constant

## 10 · What 19 does not imply

Not: physical motion · causality · TIME · worldline · physical path · force ·
dynamics or an equation of motion · velocity · acceleration · metric · arc
length · continuity between samples · differentiability · interpolation ·
geodesic · shortest path · causal ordering · constant sampling interval ·
uniform parameter speed · Euclidean geometry · source self-intersection
merely because the projection crosses · source stationarity merely because
the projection is stationary.

    TRAJECTORY ≠ EQUATION OF MOTION

A trajectory can be an observation, a record, or a declared mathematical
curve. It does not tell PCS why it goes that way.

## 11 · Refusal and attribution

Source attribution and operation refusal are two things, kept apart.

| Situation | Attribution / handling |
|---|---|
| several states, no source order relation | `SOURCE_SILENT` · not a defect · no trajectory bound |
| source says trajectory, gives no states/function/data | `SOURCE_INCOMPLETE`, where its own claim needs them |
| source declares n samples, source evidence shows n−1 | `SOURCE_INCOMPLETE` |
| parser delivers n−1 and cannot prove the source lacked it | `UNATTRIBUTED` |
| incompatible orders for one trajectory | `SOURCE_CONTRADICTION` |
| trajectory established, no parameter declared | `SOURCE_SILENT` · not a defect |
| …therefore no tangent | trajectory stands · `DERIVED_OPERATION` refusal |
| no metric declared | `SOURCE_SILENT` · not a defect |
| …therefore no arc length or metric class | trajectory stands · `DERIVED_OPERATION` refusal |
| ordered states, no continuity claim | `SOURCE_SILENT` · no continuous source curve |
| PCS interpolates to make it readable | `PCS_REPRESENTATION` · not a source attribution |
| source asks for an interpolation, parameters missing | `SOURCE_INCOMPLETE` |
| two incompatible interpolation definitions | `SOURCE_CONTRADICTION` |
| PCS cannot yet represent a curve the source did establish | `DICTIONARY_LIMIT` |
| bare multiple states, trajectory semantics undecidable | `UNATTRIBUTED` or `SOURCE_SILENT` by whether the evidence settles that the source is merely silent — the binder does not guess causality |
| source says "worldline", referent unresolvable | `UNATTRIBUTED` · a single word does not bind |
| worldline identity established, no metric | `SOURCE_SILENT` · worldline stands, no causal classification |
| contradictory metric | identity stands · metric operations refused · `SOURCE_CONTRADICTION` when source evidence establishes it |

**The four to nail down as `SOURCE_SILENT`** — no parameter, no metric, no
continuity claim, no physical interpretation. None is the author's fault.
A source that does not answer a question PCS wanted to ask is not an
incomplete source.

## 12 · Gates

The five frozen gates, no sixth invented:

    IDENTITY → DATA_PRESENCE → COMPLETENESS → REPRESENTATION → DERIVED_OPERATION

Each operation carries its own requirement. A sampled trajectory can pass all
four earlier gates and refuse the tangent (no parameterization) or the arc
length (no metric) at `DERIVED_OPERATION`, with the trajectory still standing.

## 13 · Rule 8 — paired witnesses required

| Rule | fires | doesn't |
|---|---|---|
| trajectory identity | X₁ → X₂ → X₃ | X₁, X₂, X₃ with no progression semantics |
| parameter | γ(λ) | ordered samples only |
| continuity | source gives continuous γ(λ) | finite ordered samples |
| direction | source establishes increasing λ / succession | adjacency without orientation |
| tangent | differentiable γ(λ) | three samples, no derivative model |
| worldline | source establishes spacetime/history semantics | a generic 4D curve, even with a TIME-sounding coordinate |
| metric operation | metric established | metric silent |
| projection crossing | γ(λ₁) ≠ γ(λ₂), Pγ(λ₁) = Pγ(λ₂) | a true source self-intersection |
| projection collapse | γ nonconstant, P∘γ constant | a genuinely constant γ |

## 14 · Invariants

    MULTIPLE STATES      ≠ TRAJECTORY
    READING ORDER        ≠ SOURCE PROGRESSION
    ORDER                ≠ ORIENTATION
    ORDERED SAMPLES      ≠ CONTINUOUS CURVE
    ADJACENCY            ≠ INTERPOLATION
    PCS INTERPOLATION    ≠ SOURCE PATH
    CURVE IMAGE          ≠ PARAMETERIZED MAP
    TRAJECTORY TANGENT   = ENTRY-18 VECTOR
    TANGENT              ≠ VELOCITY
    WORLDLINE IDENTITY   ≠ METRIC CLASSIFICATION
    TIME ROLE + METRIC   ⇏ WORLDLINE
    WORLDLINE IDENTITY   ⇏ PROGRESSION ORIENTATION
    TIME ROLE            ⇏ TIME ORIENTATION
    NO METRIC            ⇒ NO ARC-LENGTH CLAIM
    Pγ(λ₁) = Pγ(λ₂)      ⇏ γ(λ₁) = γ(λ₂)
    P∘γ = constant       ⇏ γ = constant
    γ̇ = 0 ≠ g(γ̇, γ̇) = 0 ≠ DP γ̇ = 0

Inherited and still obeyed:

    NO ADMISSION → NO DRAW
    NO SCHEMA ADMISSION → NO SCHEMA-SHAPED VISUALIZATION

And 19's own, the hard edge against joining the dots:

    NO CONTINUITY ADMISSION → NO CONTINUOUS-PATH-SHAPED VISUALIZATION

## 15 · Added 2026-10-05 — the arrowhead a worldline does not get for free

Ruled after Alvin read the schematic with its captions covered and saw the
worldline panel assert a direction its caption never established.

    WORLDLINE IDENTITY ⇏ PROGRESSION ORIENTATION
    TIME ROLE          ⇏ TIME ORIENTATION

A source may establish that γ ⊂ M is a worldline, and may establish that one
coordinate carries a TIME role, without ever stating γ(λ₁) → γ(λ₂) → γ(λ₃).
Those are different claims. A role answers *what this coordinate is*; it does
not answer *which way progression runs along it*.

Refusing the arrowhead does not demote the worldline:

    Removing the arrowhead does not make a WORLDLINE an ordinary trajectory.
    It refuses one orientation mark that no evidence supports.

The same shape as a metric-less worldline keeping its name and losing only its
causal classification.

**Rule 8 witnesses.** Does not fire: *"This curve is the particle's worldline
in spacetime."* — worldline identity, no orientation evidence, no arrowhead.
Fires: *"This worldline is parameterized by λ, with progression in increasing
λ."* — λ₁ < λ₂ establishes progression orientation, and the mark is admitted.

Both are asserted in `pcs-primitive-4d-trajectory.test.mjs`.

## Status

Text specification candidate. Sealed here before any drawing. The module is
implemented from this text alone; the schematic is asked for separately; the
two are then compared and the disagreements are shown rather than smoothed.
