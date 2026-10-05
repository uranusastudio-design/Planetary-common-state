# Entry 20 — 4D Field · text specification

From GPT, 2026-10-05, asked for text only and answered with text only. No
picture was made with it and none was requested; the schematic is a separate
round, opened after this file is sealed and after an independent
implementation exists to disagree with it.

    Text–Visual Agreement is not validation. Independent disagreement is evidence.

## 0 · What the entry actually carries

The minimum skeleton is not "many arrows". It is

    F : D → V

and three things that cannot stand in for one another:

    DOMAIN + VALUE TYPE + ASSIGNMENT

and three levels that are never collapsed:

    FIELD IDENTITY ≠ FIELD SAMPLES ≠ FIELD REPRESENTATION

## 1 · Minimum binding condition — where my position lost half

I proposed that a table of values at points is never a field: a field is an
assignment rule plus a domain, and a table is evidence rather than a field.

**Half of that is wrong.** On a declared finite domain, a complete mapping
*is* a field:

    DECLARED FINITE MAPPING CAN BE A DISCRETE FIELD

Requiring an analytic rule would refuse a source that had given everything
there is to give. The real boundary is not analytic-versus-tabular; it is

    VALUED POINTS ⇏ CONTINUOUS FIELD
    VALUED SAMPLES ≠ FIELD ON AN UNESTABLISHED DOMAIN

**The actual minimum** is four things: field/assignment semantics
established, a domain established far enough to know *which points are being
assigned to*, a value type establishable, and assignment data sufficient for
the domain claimed. A source may establish these through an explicit
function, an equation, a lookup table on a declared discrete domain, samples
explicitly identified as samples of a field, or a dataset schema that
establishes field semantics.

**And the other half is tightened rather than relaxed.** "These samples are
taken from a continuous field" establishes that a continuous field exists and
how the samples relate to it. It does not supply the values between them:

    CONTINUITY CLAIM ≠ FIELD RECONSTRUCTION

Continuous identity may be bound. It does not unlock a filled volume.

## 2 · 19's disease, raised to a volume

Entry 19's danger was joining dots into a line. Entry 20's is filling samples
into a solid. The entry's own rule:

    NO RECONSTRUCTION ADMISSION
      → NO RECONSTRUCTED-FIELD-SHAPED VISUALIZATION
    NO DOMAIN-EXTENT EVIDENCE
      → NO DOMAIN-EXTENT-SHAPED VISUALIZATION

With sample values only, the Truth Layer may show what is known on the sample
support and nothing else. None of these comes free: a smooth colour volume, a
continuous vector field, an isosurface, continuous streamlines, a smooth
gradient map, a filled scalar texture. Every one of them asserts structure
between the samples.

Three levels stay apart:

    SOURCE FIELD · SOURCE SAMPLES · PCS RECONSTRUCTION

Nearest neighbour, linear, multilinear, spline, kernel, kriging, numerical
reconstruction — each is a new operation that reports its method and its
provenance, and none is written back as the source's field.

## 3 · The value's type is a claim

Four numbers at a point are four numbers.

    VALUE ARITY ≠ VALUE TYPE
    ARRAY SHAPE ≠ TENSOR IDENTITY

A scalar field needs scalar-valued semantics the source established; a vector
field needs vector-valued semantics — a value space the source supports, not
a row of four numbers; a tensor field needs tensor semantics or a
transformation structure, never a 4×4 array's shape.

The words *scalar field*, *vector field*, *tensor field* count as evidence,
but not as unconditional keyword binding: the referent still has to resolve.
A source saying "temperature field" supports scalar-valued semantics because
the source said it — not because temperature is usually a scalar.

## 4 · Domain — 4D against 3D+t

Coordinate-role discipline is 17's and is inherited unchanged. A domain
D ⊆ M⁴ with four coordinates whose roles are all UNKNOWN is a 4D domain. It
is not a spacetime domain and it is not 3D+t.

When the source establishes the fourth coordinate's role as TIME, the result
is still entry 20:

    3D+t = A 4D DOMAIN WITH A SOURCE-ESTABLISHED TIME ROLE

not entry 20A. Four spatial coordinates are likewise another role assignment
and not another primitive.

## 5 · A field cannot be drawn whole — 20 needs *support*, not a second language

17's encoding-channel vocabulary stands. Entry 20 adds one question that 17
never had to ask: **which domain locations were drawn at all?**

So a field representation declares two distinct PCS choices, and neither may
hide in a disclaimer line:

    DISPLAY SUPPORT    where PCS sampled for display
    VALUE CHANNEL      how PCS encoded the value

and keeps apart:

    SOURCE SAMPLE SUPPORT ≠ DISPLAY SUPPORT
    DISPLAY SUPPORT       ≠ DISPLAY CHANNEL

PCS may choose its own grid when reading an analytic field. That grid is not
the source's data grid, and the picture says so.

## 6 · The 3D dictionary is downstream, not upgraded

Entry 20 is upstream field identity. Vector Field, Isosurface and Streamline
are not "the 4D versions of" anything:

    4D FIELD IDENTITY → SELECTION / SLICE / PROJECTION / ENCODING
                      → 3D REPRESENTATION

Entry 12's vector-field renderer may be reused when the values are vectors
and a legitimate reduction produces a 3D vector-field representation — but

    reuse of the renderer ≠ the 4D field became a 3D field

An isosurface is a derived representation needing a scalar quantity and
reconstruction authority. And the one that stops a renderer adding
streamlines because the picture looks better with them:

    VECTOR FIELD ⇏ STREAMLINES EXIST AS SOURCE OBJECTS

A streamline is a derived construction solving dr/ds = V(r), not something a
vector field already contains.

## 7 · Derived operations, each with its own requirement

All refusals sit at `DERIVED_OPERATION` and the field survives them, as 19's
tangent did. But the four operations do not need the same thing.

**Gradient.** Differentiation gives `df`. Raising it to a gradient *vector*
needs a metric or an equivalent identification:

    df ≠ ∇f

Without a metric there is a differential and no gradient vector.

**Divergence** needs enough differential or geometric structure — a
connection, a volume structure — depending on the formalism. The Euclidean
habit of writing Σ ∂ᵢVⁱ is a convention of one setting, and PCS does not
carry Euclidean structure as a universal default. A vector field existing
does not make divergence available.

**Curl.** The 3D cross-product curl does not generalise:

    GENERIC 4D CURL ≠ 3D CROSS-PRODUCT CURL

The general object is d(V♭), a 2-form, which in four dimensions is not
another ordinary 4D vector. Entry 20 v1, lacking a declared formalism,
**does not admit a generic 4D curl vector at all** rather than inventing a
four-component answer for it.

**Flux** needs an integration domain or hypersurface, an orientation and a
measure. A field alone gives none of these.

## 8 · The metric boundary

Needing no metric: field identity, domain identity, scalar/vector/tensor
identity where the source established the structure, pointwise assignment,
source samples, coordinate roles, ordinary evaluation.

Needing a metric or other added structure: norms, angles, distances, raising
and lowering indices, the gradient *as a vector*, causal classification,
arc-length-like quantities, contraction-dependent densities.

What must **not** be written is "all differential operations need a metric".
The exterior derivative dω needs none.

    DIFFERENTIAL STRUCTURE ≠ METRIC STRUCTURE

## 9 · Degenerate cases — eight, not five

- **A · global zero field** — F ≡ 0 on D. Not an empty domain.
- **B · pointwise zero** — F(q₀) = 0 elsewhere nonzero. F(q₀) = 0 ⇏ F ≡ 0.
- **C · projected value zero** — F(q) ≠ 0 while P_V(F(q)) = 0. Inherited
  from 18.
- **D · projected domain collapse** — q₁ ≠ q₂ with P_D(q₁) = P_D(q₂), so one
  display position carries several values. **They are not deduplicated.**
- **E · empty domain** — D = ∅ admits a unique empty function. Whether to
  draw it is a representation question. `EMPTY DOMAIN ≠ MISSING DOMAIN`.
- **F · undefined at a point** — q₀ in the candidate domain with F(q₀)
  undefined. Never filled in as 0. `UNDEFINED ≠ 0`.
- **G · missing sample** — the source declared support including q₀ and the
  value record lacks it. A completeness problem, not a mathematical zero.
- **H · constant field** — equal to the zero field only when c = 0. A picture
  that shows no variation is not a picture of no field.

        ZERO ≠ UNDEFINED ≠ MISSING ≠ PROJECTED ZERO

## 10 · What entry 20 does not imply

Not: fluid · force · force field · electromagnetic field · gravitational
field · physical field · causality · TIME · evolution · dynamics · a
governing equation · a conservation law · continuity · differentiability ·
smoothness · interpolation · metric · Euclidean structure ·
vector-valuedness · tensor-valuedness · divergence · curl · gradient · flux ·
streamline · integral curve · potential · source or sink · energy · locality
· stationarity · homogeneity · isotropy.

    FIELD ≠ DYNAMICS
    FIELD ON 3D+t ≠ TIME-EVOLUTION LAW

F(x, t) is a state-dependent assignment. It does not tell PCS that
∂ₜF = H(F).

## 11 · Attribution

| Situation | Attribution / handling |
|---|---|
| valued points, source never says they belong to a field | `SOURCE_SILENT` · keep the valued points, bind no field |
| source says field, no domain established at all | `SOURCE_INCOMPLETE` |
| domain established, no assignment data, and the claim needs it | `SOURCE_INCOMPLETE` |
| parser delivered no domain/value and cannot prove the source lacked it | `UNATTRIBUTED` |
| a complete finite domain-to-value mapping | a legal field · **not** incomplete |
| source says continuous field and gives only samples | identity stands; unsampled values `SOURCE_SILENT`; no reconstruction |
| no interpolation declared | `SOURCE_SILENT` · not a defect |
| PCS interpolates | `PCS_REPRESENTATION` / `PCS_DERIVED` · never a source attribution |
| incompatible values at one resolved point | `SOURCE_CONTRADICTION` |
| four numbers per point, no vector semantics | `SOURCE_SILENT` or `UNATTRIBUTED` by the evidence · bind no vector field |
| source says vector field and a sample lacks a component | `SOURCE_INCOMPLETE` |
| no metric | `SOURCE_SILENT`; identity unaffected |
| …therefore no norm or gradient vector | `DERIVED_OPERATION` refusal |
| no differentiability declared | `SOURCE_SILENT` |
| …therefore no derivative | `DERIVED_OPERATION` refusal |
| no orientation or integration surface | `SOURCE_SILENT`; flux refused |
| source demands an operation and contradicts its own prerequisites | `SOURCE_CONTRADICTION` |
| legal source field PCS cannot yet represent | `DICTIONARY_LIMIT` |
| a bare 4×4 array, tensorhood undecidable | `UNATTRIBUTED` · do not guess |
| fourth coordinate's role unstated | `SOURCE_SILENT`; still a generic 4D domain — **TIME is not supplied** |
| source sample support differs from PCS display support | an ordinary representation difference · label the provenance, not a defect |

**The seven to nail down as `SOURCE_SILENT`**: no continuity, no
interpolation, no differentiability, no metric, no TIME role, no physical
interpretation, no derived-operation structure. A source that does not answer
a question PCS wanted to ask is not a faulty source.

## 12 · Gates — and the trap 19 already fell into

No sixth gate:

    IDENTITY → DATA_PRESENCE → COMPLETENESS → REPRESENTATION → DERIVED_OPERATION

A source that says nothing about continuity must **not** be stopped at
COMPLETENESS. That is precisely the hole entry 19 fell into when a missing
continuity claim was filed as a gate failure. A field is admitted and the
reconstruction is refused:

    FIELD ADMITTED
    CONTINUITY      SOURCE_SILENT
    INTERPOLATION   NOT ADMITTED

So 20 keeps separate admissions, as 19 keeps `pathAdmission`:
`reconstructionAdmission`, `continuityAdmission`,
`derivedOperationAdmission` — and none of them may reach back and kill the
field's identity.

## 13 · Rule 8 — paired witnesses

| Rule | fires | doesn't |
|---|---|---|
| field identity | "Let F be a scalar field on D" | (q1,7), (q2,9), (q3,4) with no field semantics |
| discrete field | a declared finite D with a complete mapping | a measurement table of unknown completeness |
| continuous identity | the source says continuous field | — |
| reconstruction | — | the same sentence with samples only (identity must not unlock filling) |
| value type | the source establishes vector-valued | exactly four numbers per point |
| TIME role | the source declares q₄ = t | a fourth coordinate that merely looks monotonic |
| interpolation | the source declares a method, or PCS enables one explicitly | samples only |
| gradient | scalar field + differentiability + the metric structure a vector gradient needs | a scalar field alone |
| 4D curl trap | — | a generic 4D vector field (this one exists to stop a 3D formula being generalised) |
| projection collision | q₁ ≠ q₂ with P_D(q₁) = P_D(q₂) | genuinely identical source states |
| the zeros | F ≡ 0 / F(q₀) = 0 / P_V F(q₀) = 0 with F(q₀) ≠ 0 / F(q₀) undefined | — |

## 14 · Invariants

    VALUED POINTS          ≠ FIELD
    but DECLARED FINITE MAPPING CAN BE A DISCRETE FIELD
    FIELD SAMPLES          ≠ FIELD RECONSTRUCTION
    CONTINUITY CLAIM       ≠ UNSAMPLED VALUES
    VALUE ARITY            ≠ VALUE TYPE
    ARRAY SHAPE            ≠ TENSOR IDENTITY
    4D DOMAIN              ≠ 3D+t unless the TIME role is source-established
    3D+t IS A SEMANTIC CASE OF ENTRY 20, NOT A NEW PRIMITIVE
    SOURCE SAMPLE SUPPORT  ≠ DISPLAY SUPPORT
    DISPLAY SUPPORT        ≠ DISPLAY CHANNEL
    4D FIELD IDENTITY      ≠ 3D REPRESENTATION
    VECTOR FIELD           ⇏ STREAMLINE
    df                     ≠ ∇f
    GENERIC 4D CURL        ≠ 3D CROSS-PRODUCT CURL
    DIFFERENTIAL STRUCTURE ≠ METRIC STRUCTURE
    FIELD                  ≠ DYNAMICS
    FIELD ON 3D+t          ≠ TIME-EVOLUTION LAW
    ZERO ≠ UNDEFINED ≠ MISSING ≠ PROJECTED ZERO
    EMPTY DOMAIN           ≠ MISSING DOMAIN
    CONTINUITY CLAIM ALONE ⇏ DOMAIN SHAPE ADMISSION
    DISCRETE DOMAIN MEMBERSHIP ≠ DOMAIN GEOMETRY
    EPISTEMIC DIFFERENCE   ≠ GEOMETRIC DIFFERENCE
    SAME VISIBLE EVIDENCE + DIFFERENT SOURCE CLAIM ⇒ SAME GEOMETRY

Inherited:

    NO ADMISSION → NO DRAW
    NO SCHEMA ADMISSION → NO SCHEMA-SHAPED VISUALIZATION
    NO CONTINUITY ADMISSION → NO CONTINUOUS-PATH-SHAPED VISUALIZATION

And 20's own:

    NO RECONSTRUCTION ADMISSION
      → NO RECONSTRUCTED-FIELD-SHAPED VISUALIZATION
    NO DOMAIN-EXTENT EVIDENCE
      → NO DOMAIN-EXTENT-SHAPED VISUALIZATION

A source that gave discrete samples does not get a sheet of colour, a field
of arrows, an isosurface or a streamline grown for it and a caption saying
it was only indicative.

## 15 · What GPT took from entry 19 into this one

Recorded because it was its own observation, not mine:

> 同一數量不是同一 identity。sampleCount、parameter value、card key、
> referent identity 必須分開；「頁面沒有錯，只是合法物件整張消失」正是比
> 顯眼 exception 更危險的 failure mode。

That bug — a figure keyed on a parameter whose value was a count, so the
second of two three-state trajectories silently became a mention of the first
— was found only because nine witness sentences existed to find it with.

## 16 · Added 2026-10-05 — what a continuity claim does not buy, and why two panels may look alike

Settled in the schematic round, after the first drawing enclosed a continuous
field's samples in a dashed outline.

A source saying "these samples come from a continuous field" establishes that
the field is continuous. It says nothing about where the domain reaches.

    CONTINUITY CLAIM ALONE    ⇏ DOMAIN SHAPE ADMISSION
    NO DOMAIN-EXTENT EVIDENCE → NO DOMAIN-EXTENT-SHAPED VISUALIZATION

So the picture draws no box, no ball, no closed outline and nothing that reads
as an extent. **The domain's existence is said in the readout; its shape stays
UNKNOWN.** And membership in a declared discrete domain is not an extent
either, so the marks that say "these positions were declared" may not become a
lattice or a region:

    DISCRETE DOMAIN MEMBERSHIP ≠ DOMAIN GEOMETRY

**The consequence, which is the point rather than an accident.** Once the
outline goes, a panel showing samples-with-a-continuity-claim is pixel for
pixel the panel showing samples alone. That is correct, and GPT's name for it
is better than describing it after the fact:

    intentional indistinguishability

    SAME VISIBLE EVIDENCE + DIFFERENT SOURCE CLAIM ⇒ SAME GEOMETRY
    EPISTEMIC DIFFERENCE ≠ GEOMETRIC DIFFERENCE

The caption says so outright rather than leaving a reader to think the figure
failed:

> Visually identical to B1. The source additionally establishes that a
> continuous field exists, but provides no values between the samples and no
> domain extent. Therefore no additional field geometry is admitted. The
> difference exists in the field-identity record, not in the drawn geometry.

This is entry 19's projection-collapse ruling under another name — a curve
moving only in the hidden coordinate and a curve that never moved are one
point, and are drawn as one point. Neither entry may manufacture geometry the
source did not give in order to make two epistemic states look different.

## Status

Text specification candidate, sealed before any drawing. The module is built
from this text alone; the schematic is asked for separately; the two are then
compared and the disagreements shown rather than smoothed.
