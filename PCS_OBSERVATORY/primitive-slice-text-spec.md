# Entry 23 — Slice · text specification

From GPT, 2026-10-06, asked for text only and answered with text only. Entry
22's rules are inherited as frozen and are not reinvented here.

Entry 22 presses n dimensions into three. This entry does the other thing a
person does with something too big to see: takes a layer out of it. The
headline is that a slice is not a weaker projection — it is a different
operation with a different kind of loss.

    SLICE = RESTRICTION TO AN ADMITTED SUBSET

For a source object on a domain `D` with a slice condition `C`:

    D_C = D ∩ C

and for a field `f : D → V` the legal exact slice is the restriction

    f|_{D_C} : D_C → V

Four separations, which hold even where the same records come out:

    SLICE ≠ PROJECTION
    SLICE ≠ RECONSTRUCTION
    SLICE ≠ AGGREGATION
    SLICE ≠ FILTER

## A · The two losses have opposite shapes — accepted, and narrowed

My position was accepted: a projection keeps every record and may merge the
distinctions between them; a slice keeps every distinction and excludes
records outright.

    PROJECTION LOSS = DISTINCTIONS ERASED BY MAP
    SLICE LOSS      = SOURCE EXTENT EXCLUDED BY RESTRICTION

They cannot share a loss record.

But my phrase *the retained part is completely faithful* was too strong. It
holds only when nothing follows — no projection, no aggregation, no
reconstruction. So the rule is:

    EXACT RESTRICTION DOES NOT BY ITSELF ALTER RETAINED SOURCE VALUES

Entry 23 does not get to vouch for whatever representation comes after it.

## 1 · The slice loss record — a record, not a number

Entry 22's kernel has no analogue here, and no scalar should be invented to
stand in for it. Entry 23 builds a

    SLICE COVERAGE RECORD

carrying at least

    (D, C, D_C, coverage status)

For sampled data it may additionally count

    N_source, N_included, N_excluded

and the ratio

    ρ_sample = N_included / N_source

**which must be called `SAMPLE COVERAGE` and never `DOMAIN COVERAGE`**,
because entry 20 already caught that `SAMPLE SUPPORT ≠ DECLARED DOMAIN`.
"83% of records excluded" is a statement about records and nothing else.

A fraction of the *domain* needs the source to have established a measure μ:

    μ(D_C) / μ(D)

and without one

    NO MEASURE → NO DOMAIN-FRACTION CLAIM

So the correct object for slice loss is a coverage/exclusion record rather
than a percentage — which is cleaner than forcing it to look like 22.

## B · Thickness is not aggregation — my position rejected

I claimed that a slice with thickness is already aggregating. **Rejected,
and the correction matters more than the claim.** For a slab

    C_ε = { x : |q_k(x) − a| ≤ ε }

if PCS keeps every included record as it stands, then

    D_{C_ε} = D ∩ C_ε

is *restriction* and nothing more.

    NONZERO THICKNESS ⇏ AGGREGATION

The real boundary is between **thick restriction** — all included records
kept, no new value synthesised — and **thick aggregation**, which collapses
the slab along q_k by a mean, max, min, nearest, sum or median. Only the
second is a derived operation, and it must declare its method.

    THICKNESS ≠ AGGREGATION RULE

This has to be held firmly, or a renderer that sees a thickness starts
averaging quietly.

My second claim — *every real slice has thickness* — was also too strong. It
is true that sampled observations rarely satisfy `q_k = a` exactly. But a
mathematical object can have an exact slice `D ∩ {q_k = a}`, and continuous
functions, analytic objects, meshes and equation-defined geometry routinely
do.

    ZERO-THICKNESS SLICE IS MATHEMATICALLY LEGAL
    EXACT SLICE IDENTITY ≠ ABILITY TO EVALUATE IT FROM AVAILABLE SAMPLES

## C · Slicing between samples is reconstruction — accepted and hardened

If the source is a set of samples `(q_i, f_i)` and PCS wants to show
`f|_{q_k = a}` where `a` has no sampled support, entry 23 has no authority to
produce a value.

    SLICE ADMISSION ≠ VALUE RECONSTRUCTION ADMISSION

Where entry 20 has already admitted a continuous representation, an
interpolation or an analytic rule, that existing authority may evaluate the
slice. Otherwise:

    NO RECONSTRUCTION ADMISSION → NO RECONSTRUCTED SLICE VALUES

And the distinction that entry 20 paid for, restated because 23 is where it
would be forgotten: a source saying *f is continuous* is still not enough.

    CONTINUITY CLAIM ≠ RECONSTRUCTION RULE

## D · Order is provenance — accepted and generalised

    P ∘ R_C ≠ R_{C'} ∘ P

and more sharply: after a projection, `C'` may have no well-defined
expression at all, because the coordinate the slice condition names may no
longer exist in the projected space.

    OPERATION ORDER IS REPRESENTATION PROVENANCE

so PCS keeps the chain

    X --R_C--> X_C --P--> Y

rather than the unordered pair, because

    { R_C, P } ≠ ( R_C → P )

## E · Empty is four different things — accepted and split further

I proposed two. There are at least four, and they may not be merged:

1. **Proven empty intersection** — `D ∩ C = ∅`, where the source domain is
   enough to prove it: `EMPTY — PROVEN OUTSIDE / DISJOINT`
2. **No sampled records matched** — `S ∩ C = ∅`, which licenses only
   `NO MATCHING SOURCE SAMPLES` and never `D ∩ C = ∅`
3. **Evaluation unavailable** — the slice is inside the domain and PCS has no
   evaluation authority: `SLICE LOCATION ADMITTED · VALUE UNAVAILABLE`
4. **Source value undefined there** — the object itself is undefined at that
   place, which is not a sample absence

    EMPTY DOMAIN INTERSECTION ≠ NO SAMPLE MATCH
                              ≠ VALUE UNAVAILABLE
                              ≠ VALUE UNDEFINED

## F · The most dangerous thing in the entry — accepted, and my remedy half-rejected

Agreed: a legal slice very probably looks like an ordinary low-dimensional
object. For `X ⊂ ℝ⁴` and `X₀ = X ∩ {q₄ = 0}`, if `X₀` is directly expressible
in three dimensions then nothing in the geometry reveals that it is a
restriction.

    SLICE GEOMETRY MAY BE VISUALLY IDENTICAL TO STANDALONE GEOMETRY

This is a new intentional indistinguishability, and it must not be solved by
drawing the slice *more like a slice* — that would be inventing geometry.

I said the readout cannot save it. Half agreed: a small note in the corner is
indeed not enough. But the answer is not to change the geometry — it is to
make slice status a **persistent frame state**. Not

    tiny readout: q4 = 0

but a contextual header the whole viewport carries and that cannot disappear:

    SLICE OF 4D SOURCE
    q4 = 0

It is frame and context, not geometry.

    SLICE STATUS MUST NOT DEPEND ON GEOMETRIC APPEARANCE
    SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE

This does not break *one figure, one frame*: it is the same frame saying what
it is currently showing. It may not be discharged by watermark-sized print.

## G · The 23/24 boundary — accepted, and made clean

Entry 23 owns `R_{C_a}(X)` for a fixed `a`, and may show several fixed
positions side by side.

    MULTIPLE STATIC SLICES ≠ SLICE ANIMATION
    SLICE PARAMETER        ≠ PLAYBACK PARAMETER
    PARAMETERIZED DISPLAY EVOLUTION → ENTRY 24

23 is not emptied by this. It defines what each of 24's frames shows:

    23 DEFINES THE FRAME STATE;  24 DEFINES HOW FRAME STATES CHANGE
    ENTRY 23 DEFINES WHAT A FRAME CONTAINS;
    ENTRY 24 DEFINES HOW FRAMES FOLLOW ONE ANOTHER

## 2 · Can a slice speak about the whole — the answer I did not have

Default:

    PROPERTY ON SLICE ≠ PROPERTY ON SOURCE DOMAIN

`f|_C = 0` does not give `f = 0`. A declared reflection symmetry is *not*
enough on its own — it still does not let the value at `q₄ = 0` determine
every `q₄`. But if the source establishes, say,

    ∂_{q₄} f = 0

on the relevant domain, then `f|_{q₄=0} = 0` does support the same statement
along `q₄`. The rule is therefore about where the licence comes from:

    GLOBALIZATION REQUIRES INDEPENDENT EVIDENCE
    SLICE EVIDENCE + GLOBALIZATION RULE → POSSIBLE GLOBAL CLAIM

Without the second term it stops.

## 3 · Chart singularity × slice — the interaction I had not handled

This is the important 21 → 23 inheritance. If the source defines its slice by
a coordinate-free condition such as `F⁻¹(c)`, and some chart happens to break
there, the broken chart does not kill the slice.

    SLICE IDENTITY ≠ ONE PARTICULAR COORDINATE EXPRESSION OF THE SLICE
    CHART FAILURE  ≠ SLICE OBJECT FAILURE

which is entry 21's `object ≠ coordinates` arriving as a direct consequence.

## 4 · Slice versus filter — formally separated

A filter on sampled records `S` is record selection:

    F_C(S) = { x_i ∈ S : C(x_i) }

On a purely discrete source domain, filter and restriction return the same
record set, and that is allowed:

    SLICE RESULT = FILTER RESULT

but

    SAME RESULT SET ≠ SAME OPERATION IDENTITY

which is the same upper shape as entry 21's *equal numbers are not the same
object*. For a continuous source the two are not even comparable:

    FILTERING SAMPLES ≠ SLICING CONTINUOUS SOURCE

and in particular `S ∩ C = ∅` does not give `D ∩ C = ∅`. This pair needs a
Rule 8 witness.

## 5 · Degenerate and adversarial cases

- **Slice parallel to a direction with no extent** — may yield the whole
  object, the empty set, or an unchanged subset, depending on the condition.
  Do not decide the outcome from the word "parallel".
- **Slice outside the domain** — provable as an empty intersection when the
  domain extent is known; with only samples, it is `no sample match`.
- **Thickness includes everything** — my claim that it stops being a slice was
  too strong. It is still a restriction, merely a trivial one.
- **Slice of a slice** — composable; but it cannot be simplified into one
  restriction if an aggregation or projection sits between them.
- **Slice exactly between samples** — three cases that must not be mixed:
  samples only → no matching sample; continuous identity established but no
  evaluation rule → slice identity may hold and values are unavailable;
  analytic or reconstruction authority present → evaluation permitted.
- **Slice condition underdetermined** — "take a slice at q = 0" with several
  candidate `q`.
- **Fixed-time slice** — `FIXED-TIME SLICE ≠ TIME EVOLUTION`; it does not
  smuggle in entry 24.
- **Slice on a categorical or discrete parameter** — `q_k = c` is a legal
  restriction where the domain semantics allow it, so a slice must not be
  hard-coded as hyperplane geometry.
- **Multiple conditions** — `q₄ = 0, q₇ > 2` is a legal compound restriction:
  `SLICE ≠ CODIMENSION 1`.
- **A condition producing the empty set is not a source contradiction**,
  unless the source also claimed the result was non-empty.

## 7 · The minimum for slice admission

    SOURCE OBJECT + RESTRICTION CONDITION + CONDITION SEMANTICS

For `q₄ = 0` that means knowing which admitted coordinate `q₄` names, that
the equality's value, unit and convention are sufficient, and whose object
and domain it is.

A metric is **not** required. Neither is continuity, differentiability,
projection, interpolation, a TIME role, or a spatial role.

## 8 · Three things that may look alike

    EXACT SLICE ≠ THICK RESTRICTION ≠ AGGREGATED SLAB

where an aggregated slab is `A( f|_{|q_k − a| ≤ ε} )`. Even where the three
end up drawn similarly, their provenance may not be merged.

## 9 · What entry 23 does not imply

A slice does not imply projection, interpolation, reconstruction,
aggregation, averaging, nearest-neighbour selection, continuity or
differentiability. And:

    SLICE VIEW         ≠ WHOLE OBJECT
    PROPERTY ON SLICE  ≠ PROPERTY GLOBALLY

## 10 · Attribution

The five classes do not move, and entry 22's integrity axis is inherited.

| Situation | Source attribution |
|---|---|
| the source has an object and proposes no slice | `SOURCE_SILENT`, not a defect |
| PCS chooses `q₄ = 0` for display | still `SOURCE_SILENT`; slice provenance `PCS_REPRESENTATION` |
| PCS chooses a slice and presents it as the source's | the source is not at fault · **representation integrity FAIL** |
| the source specifies the `q₄ = 0` slice | source-established slice |
| the source specifies a slice and the condition lacks a required value | `SOURCE_INCOMPLETE`, where source causality is established |
| the parser missed the condition | `UNATTRIBUTED` |

## 11 · The five gates

No gate is added:

    IDENTITY → DATA_PRESENCE → COMPLETENESS → REPRESENTATION → DERIVED_OPERATION

but entry 23 splits what they are asking about: **slice identity** (this is a
restriction), **slice condition data** (`q₄ = 0`), **evaluability** (is what
is on hand enough to obtain the slice's contents), **representation** (how an
admitted slice is shown), and **derived operations** (thickness aggregation,
statistics, globalization).

## 13 · Entry 23 core invariants

    SLICE = RESTRICTION TO AN ADMITTED SUBSET
    SLICE ≠ PROJECTION ≠ RECONSTRUCTION ≠ AGGREGATION ≠ FILTER
    PROJECTION LOSS ≠ SLICE LOSS
    EXACT RESTRICTION DOES NOT BY ITSELF ALTER RETAINED SOURCE VALUES
    SAMPLE COVERAGE ≠ DOMAIN COVERAGE
    NO MEASURE → NO DOMAIN-FRACTION CLAIM
    NONZERO THICKNESS ⇏ AGGREGATION
    EXACT SLICE ≠ THICK RESTRICTION ≠ AGGREGATED SLAB
    SLICE ADMISSION ≠ VALUE RECONSTRUCTION ADMISSION
    CONTINUITY CLAIM ≠ RECONSTRUCTION RULE
    OPERATION ORDER IS REPRESENTATION PROVENANCE
    EMPTY DOMAIN INTERSECTION ≠ NO SAMPLE MATCH ≠ VALUE UNAVAILABLE ≠ VALUE UNDEFINED
    SLICE GEOMETRY MAY BE VISUALLY IDENTICAL TO STANDALONE GEOMETRY
    SLICE STATUS MUST NOT DEPEND ON GEOMETRIC APPEARANCE
    SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE
    PROPERTY ON SLICE ⇏ PROPERTY GLOBALLY
    GLOBALIZATION REQUIRES INDEPENDENT EVIDENCE
    CHART FAILURE ≠ SLICE OBJECT FAILURE
    FILTERING SAMPLES ≠ SLICING CONTINUOUS SOURCE
    SAME RESULT SET ≠ SAME OPERATION IDENTITY
    SLICE IDENTITY ≠ SLICE EVALUABILITY

    MULTIPLE STATIC SLICES ≠ SLICE ANIMATION
    SLICE PARAMETER ≠ PLAYBACK PARAMETER
    ENTRY 23 DEFINES WHAT A FRAME CONTAINS;
    ENTRY 24 DEFINES HOW FRAMES FOLLOW ONE ANOTHER

## The thing a person has to be able to tell

GPT's closing line, and the one the visual round will be judged against:

> Standing in front of a completely ordinary piece of low-dimensional
> geometry, can the reader still know immediately that they are seeing one
> restriction of a source object, and not the whole of it?

It cannot be solved by inventing geometry. It has to be solved by persistent
slice context.

## Status

Text specification candidate, sealed before any drawing. The module is built
from this text alone; the schematic is asked for separately; the two are then
compared and the disagreements shown rather than smoothed.
