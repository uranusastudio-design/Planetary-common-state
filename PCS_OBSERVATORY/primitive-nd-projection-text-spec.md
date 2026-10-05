# Entry 22 — nD → 3D Projection · text specification

From GPT, 2026-10-06, asked for text only and answered with text only.

Entry 22 does the thing entry 21 refused. Twenty-one wrote
`NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY`; this entry is where that
admission lives, and its first job is to say what the open door does **not**
grant.

    PROJECTION ADMISSION ≠ PROJECTION TRUTH

    21: NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
    22: PROJECTION ADMITTED     → 3D REPRESENTATION MAY EXIST

*May.* Admission opens a door. It does not promise rank 3, the absence of
collisions, preserved distance, preserved clusters, or an inverse — and it
never turns three drawn dimensions into the source's geometry.

## 0 · What is actually new here

> PCS is for the first time allowed to deliberately throw information away.
> So it must make *what was discarded, who decided to discard it, by what
> method, and what the remaining picture can still say* part of the
> representation itself.
>
> If that holds, 22 does not become a machine for drawing any
> high-dimensional data beautifully.

## 1 · Whose projection is it

My position — only a source-declared projection may enter the Truth layer —
was accepted with one correction: **what the Truth layer records is the
source's projection *relation*, never the projected geometry promoted to
source geometry.** P(X) ≠ X regardless of who declared P. A source declaring
its projection says *this is the projection we used*, not *this projection
loses nothing*.

Three provenances, never merged:

- **A · source-declared** — the source gives P explicitly or as a matrix.
  `PROJECTION PROVENANCE: SOURCE_EVIDENCE`.
- **B · PCS-selected** — PCS picks P₁₂₃ for display.
  `PCS_REPRESENTATION`, permanently, and

        NEUTRAL-LOOKING CHOICE IS STILL A CHOICE

  "the first three coordinates" has no mathematical priority unless a source
  establishes one. And a rule that always picks the same way is still not a
  canonical one:

        DETERMINISTIC ≠ CANONICAL

- **C · data-derived** — P computed from the data itself. Not a display
  choice at all:

        DATA-DERIVED PROJECTION = DERIVED TRANSFORM + REPRESENTATION

## 2 · PCA, MDS, t-SNE, UMAP, autoencoders — and where I was too strict

I proposed refusing t-SNE and UMAP outright. **Rejected, and the reason is
better than my rule:** refusing the representation would cost PCS the ability
to show that such an analysis was performed. What must be refused is the
*inference*, not the picture:

    visible cluster separation ⇒ source-space cluster separation

So they are admitted as high-warning representations that disclose their
limits in the readout:

    METHOD                 t-SNE / UMAP
    PROVENANCE             PCS_DERIVED + PCS_REPRESENTATION
    GLOBAL DISTANCE        NOT WARRANTED
    CLUSTER SIZE           NOT WARRANTED AS A SOURCE-SCALE CLAIM
    INTER-CLUSTER SPACING  NOT WARRANTED AS A SOURCE-DISTANCE CLAIM

with seed, principal hyperparameters and preprocessing kept as provenance.

**PCA** records method, centering and scaling, selected components, explained
variance, loadings, parameters, dimensionality — and its axes are
`DATA-DERIVED AXES`, never called q₁ q₂ q₃. **MDS** records the dissimilarity
definition, the metric or non-metric variant, the stress and the fit quality;
its distances may be read only as far as the method and fit support.
**Autoencoders** are strictest: latent coordinates are a learned
representation, and reproducing it needs model identity and version, training
provenance, architecture, objective, preprocessing, latent dimension,
checkpoint identity and stochastic state.

    VISIBLE STRUCTURE ≠ SOURCE-SPACE STRUCTURE
    METHOD + PARAMETERS + PROVENANCE + LIMITATIONS are part of the
    representation's identity

## 3 · The n−3 hidden coordinates — the answer I did not have

Entry 17's solution was to write the one hidden coordinate into the readout.
That does not scale: n−3 values cannot be listed, and would not be read if
they were.

**The answer is not to list the loss but to promote it to a first-class
object.** A `PROJECTION LOSS RECORD` answers four questions instead of
enumerating values:

    SOURCE DIMENSION          n
    DISPLAY DIMENSION         3
    PROJECTION                P
    NULL / HIDDEN STRUCTURE   what distinctions P can erase

For a linear P the last line is exact and short:

    rank P = r ≤ 3        dim ker P = n − r        (n − 3 when r = 3)

That says how many independent directions are **completely invisible in this
picture** — which is what a reader needs, and what a list of q₄ … qₙ never
tells them.

Individual points may still be opened:

    LOSS SUMMARY ≠ FULL HIDDEN-COORDINATE LIST

A drill-down on one displayed point may show its full source record. That is
a drill-down, not the main view.

## 4 · Proximity, and the direction people actually read

    PROJECTED PROXIMITY  ⇏ SOURCE PROXIMITY
    PROJECTED SEPARATION ⇏ SOURCE SEPARATION OF THE SAME KIND

unless the projection carries an explicit distortion guarantee — an embedding
with a known bound (1−ε)d_X ≤ d_Y ≤ (1+ε)d_X lets PCS speak about distance
*within that bound* and no further. Otherwise:

    SCREEN DISTANCE IS DISPLAY GEOMETRY

and clusters are the dangerous case, because everyone reads them off a
scatter plot without being asked to:

    VISIBLE CLUSTER ⇏ SOURCE CLUSTER

Source-stated cluster labels may be shown as the source's. Clustering PCS
computed is `PCS_DERIVED`. **Clustering that is merely how it looks produces
no cluster claim at all.**

## 5 · Interaction is an epistemic claim, so 22 governs it

    P(x) = y ⇏ P⁻¹(y) = {x}
    PROJECTED POINT ≠ UNIQUE SOURCE IDENTITY

Clicking a projected location may not answer *this is x₁*. It must return the
preimages represented there, or say that several source records share the
position. A UI that silently picks one has made a claim the mathematics does
not support.

And the trap that looks like an escape:

    SAMPLE INJECTIVITY ≠ GLOBAL INJECTIVITY

No collisions among the observed samples licenses *injective on the observed
sample set* and never *invertible projection*.

## 6 · The C(n,3) choices

Do not enumerate them. A long list is unread, and the one that is selected
starts to look recommended. Record the space instead:

    PROJECTION FAMILY      coordinate-subset projection
    ELIGIBLE COORDINATES   q1 … qn
    DISPLAY SLOTS          3
    CURRENT SELECTION      {qi, qj, qk}
    SELECTION PROVENANCE   SOURCE / USER / PCS
    SELECTION RULE         (when PCS chose) why

    CURRENT SELECTION ≠ PREFERRED SELECTION

## 7 · Degenerate and adversarial cases

- **A · rank-deficient projection** — the target is ℝ³ and the image may be a
  plane, a line or a point. `TARGET DIMENSION ≠ IMAGE DIMENSION`.
- **B · the whole dataset collapses to one point** — P(xᵢ) = y for all i does
  not make the xᵢ equal. Entry 19's projection collapse, generalised.
- **C · sample-injective by accident** — no collisions among finitely many
  samples is not losslessness.
- **D · two projections that look opposite** — P₁ shows two clusters, P₂
  shows one. The question is not *which is true*; both may be legitimate lossy
  representations. The question is *which source relations survive which
  projection*.
- **E · the zero projection** — a legal linear map and a total collapse.
- **F · duplicate projected points** — every source identity is kept; nothing
  is deduplicated. Inherited from 17.
- **G · near-collision** — the one that needs the most discipline, because it
  raises no alarm. PCS may say `CLOSE IN THIS PROJECTION` and never `CLOSE IN
  SOURCE SPACE`.
- **H · numerical instability** — a small input perturbation moving the
  projected position a long way. Where condition information exists, record
  it; data-derived nonlinear methods especially.
- **I · stochastic instability** — different seeds give different
  representations, so the seed is provenance.
- **J · fitted on one dataset, applied to another** — PCA or UMAP fitted on A
  and used to project B is not the same provenance. `FIT DATA` and `TRANSFORM
  DATA` are separate records.
- **K · missing values** — PCS may not silently impute and then project. An
  imputation PCS performed is `PCS_DERIVED PREPROCESSING` and belongs in the
  provenance.
- **L · units dominating the projection** — methods that consume coordinates
  of different scales are steered by that scaling, so preprocessing is not
  cosmetic metadata.

## 8 · What entry 22 does not imply — with one of my phrasings corrected

I wrote "a projection is not dimensional reduction". **That is wrong as
stated**: a map n → 3 *is* a dimensional reduction. What must be separated is:

    PROJECTION ≠ LOSSLESS REDUCTION
    PROJECTION ≠ EMBEDDING

It does not imply injectivity, invertibility, losslessness, preservation of
the source metric, of distance, angle, topology, neighbourhoods, density,
clusters, orientation, volume or causality; nor semantic or physical meaning
for the displayed axes; nor a canonical choice, a unique inverse, source
geometry, source clustering, a source dimension of 3, or that the hidden
dimensions are irrelevant.

    VISIBLE GEOMETRY ≠ SOURCE GEOMETRY
    DISPLAY AXIS     ≠ SOURCE COORDINATE

unless provenance establishes otherwise.

## 9 · The hole I found, and the answer that is better than a sixth class

I asked: PCS choosing a projection and not labelling it is PCS's fault, not
the source's — and none of the five classes says *PCS misrepresented itself*.

**The answer is not a sixth class. It is a second axis.**

    SOURCE ATTRIBUTION ⊥ PCS REPRESENTATION INTEGRITY

The five classes answer one question: *why could this source's object or
claim not be built or represented?* The hole asks a different one: *PCS has
made a representation — did it describe itself honestly?* Those are
orthogonal, and one record carries both:

    REPRESENTATION INTEGRITY   PASS | FAIL
    failure reasons            PROVENANCE_MISSING · METHOD_MISSING ·
                               PARAMETERS_MISSING · LOSS_NOT_DISCLOSED ·
                               UNSUPPORTED_GEOMETRIC_CLAIM ·
                               SOURCE_GEOMETRY_MISREPRESENTED ·
                               AMBIGUOUS_INVERSE

A source that never mentioned a projection is `SOURCE_SILENT` and that is not
a fault; PCS choosing one is legitimate; **PCS not saying it chose is the
fault** — and the two statements coexist without contradiction:

    SOURCE_SILENT + PCS_REPRESENTATION          is legal
    UNDISCLOSED PCS_REPRESENTATION              is an integrity failure

The five classes do not move.

## 10 · The two axes together

| Situation | Source attribution | Representation integrity |
|---|---|---|
| source gives no projection | `SOURCE_SILENT` | N/A until something is represented |
| PCS picks P₁₂₃ and labels it | `SOURCE_SILENT` | PASS |
| PCS picks P₁₂₃ and presents it as the source's | `SOURCE_SILENT` | **FAIL** · provenance missing or misrepresented |
| source declares the projection | source-established | PASS if faithfully represented |
| the parser missed the source's projection | `UNATTRIBUTED` | depends on the renderer |
| source's matrix lacks required entries, causality established | `SOURCE_INCOMPLETE` | N/A until admitted |
| source gives incompatible projection definitions | `SOURCE_CONTRADICTION` | N/A / refusal |
| a valid projection the renderer cannot do | `DICTIONARY_LIMIT` | N/A |
| PCA with preprocessing unrecorded | the source is not at fault | **FAIL** · method provenance incomplete |
| a t-SNE plot labelling cluster gaps as source distance | the source is not at fault | **FAIL** · unsupported geometric claim |
| source identities merged after a collision | the source is not at fault | **FAIL** · identity loss |
| sample injectivity reported as global invertibility | the source is not at fault | **FAIL** · overclaimed invertibility |

## 11 · Gates

The five gates do not move. Entry 22's REPRESENTATION gate asks: is the
projection admitted, is it defined sufficiently, is its provenance
established, is the display mapping supported?

A data-derived projection additionally needs a derived-operation admission to
fit the transform. And the ordering trap to avoid: *PCA is a derived
operation* does not mean the object's identity waits on PCA succeeding.

    PROJECTION REFUSED; SOURCE OBJECT STANDS

as in 18, 19 and 20.

## 12 · Rule 8 — paired witnesses

| Rule | fires | doesn't |
|---|---|---|
| source vs PCS projection | "we project onto (q₂, q₅, q₇)" | nD data only, PCS picking q₁q₂q₃ |
| neutral-looking choice | — | first three coordinates, still `PCS_REPRESENTATION` |
| loss | two points sharing q₁q₂q₃, differing in hidden components | — |
| near-collision | projected positions arbitrarily close, source distance large | — |
| sample injectivity | all observed samples project uniquely | and global injectivity is still not claimed |
| rank deficiency | a 3×n matrix of rank 2 — target 3D, image 2D | — |
| PCA provenance | same data, different scaling → different components | — |
| stochastic method | same data and hyperparameters, different seed → different representation | — |
| cluster trap | visible separation | and no source-cluster claim is produced |
| inverse interaction | two records at one projected location | the click returns multiplicity, never one chosen arbitrarily |
| **integrity** | source silent, PCS picks, provenance unlabelled → attribution `SOURCE_SILENT`, integrity **FAIL** | — |

The last row is required: it is the witness proving the two axes are
independent.

## 13 · Invariants

    PROJECTION ADMISSION   ≠ PROJECTION TRUTH
    PROJECTED OBJECT       ≠ SOURCE OBJECT
    NEUTRAL-LOOKING CHOICE IS STILL A CHOICE
    DETERMINISTIC          ≠ CANONICAL
    DATA-DERIVED PROJECTION = DERIVED TRANSFORM + REPRESENTATION
    DISPLAY AXIS           ≠ SOURCE COORDINATE
    PROJECTED PROXIMITY    ⇏ SOURCE PROXIMITY
    VISIBLE CLUSTER        ⇏ SOURCE CLUSTER
    PROJECTED POINT        ≠ UNIQUE SOURCE IDENTITY
    SAMPLE INJECTIVITY     ≠ GLOBAL INJECTIVITY
    TARGET DIMENSION       ≠ IMAGE DIMENSION
    CURRENT SELECTION      ≠ PREFERRED SELECTION
    VISIBLE GEOMETRY       ≠ SOURCE GEOMETRY
    PROJECTION             ≠ LOSSLESS REDUCTION
    PROJECTION             ≠ EMBEDDING

    SOURCE ATTRIBUTION ⊥ PCS REPRESENTATION INTEGRITY
    UNDISCLOSED PCS REPRESENTATION = REPRESENTATION INTEGRITY FAILURE

## Status

Text specification candidate, sealed before any drawing. The module is built
from this text alone; the schematic is asked for separately; the two are then
compared and the disagreements shown rather than smoothed.
