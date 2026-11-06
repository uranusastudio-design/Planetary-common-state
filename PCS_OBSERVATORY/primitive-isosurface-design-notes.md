# 14 Isosurface — design notes

Source: GPT, ChatGPT conversation 「分支 · 列舉數位幾何圖」, 2026-09-26 —
canonical text spec, requested on its own turn with no figure. Recorded
before any 14 code. Status: **FROZEN v1.0** — accepted by Alvin
2026-09-26 (14.1–14.14 run in his Chrome with the tab in front, all PASS;
14.9 and 14.10 failed first and were fixed before the re-run).

### The schematic, asked for on its own turn

Requested with seven specific things to show, and **all seven landed.**

- The promotion chain is headed "Semantic Pipeline and Assumptions
  **(One-way, not reverse)**", each arrow listing what it adds — the
  extraction step adds isovalue, extraction algorithm, iso-comparison policy
  and ambiguity resolution; the mesh step adds grid/resolution, numerical
  approximation and "mesh topology (depends on algorithm and policy)". Below
  them a red crossed arrow runs backwards, labelled **NOT EVIDENCE (cannot
  infer)**: "A visually smooth mesh or rendering does not prove the original
  field is smooth, nor that the extracted mesh equals the true S_c."
- The four identity layers are separate boxes, with the resolution panel
  stating "Same level-set identity (f, Ω, c) — only the extraction (mesh
  representation) changes", and the coarsest extraction annotated as possibly
  getting the topology wrong.
- The three normals sit under the heading **"Three Types of Normals (Do Not
  Merge)"**: the analytic ∇f/‖∇f‖ with its orientation convention, the face
  normal "depends on triangle winding order", and the vertex shading normal
  "used for smooth shading. Not equal to analytic normal."
- c = 1, c = 0 and c = −1 are each marked **VALID RESULT** — 2D surface,
  degenerate point, and empty — not errors.
- The ambiguous-cell panel shows the corner-sign configuration with two
  strategies producing different connectivity, captioned "Different ambiguity
  resolution strategies can produce different topology. **The strategy MUST
  be recorded in provenance.**"
- The mathematics is right: S_c = {P ∈ Ω | f(P) = c} with the regularity
  condition stated, ∇f = (2x, 2y, 2z), ‖∇f(P)‖ = 2 at (1,0,0), n_f = (1,0,0),
  A = 4π, V = 4π/3.

Second clean figure in a row, after three that were not. That still does not
change the rule: **where the figure and this text disagree, this text wins,
and nothing reaches the code from the picture.**

## The line this entry holds

> A mesh may approximate a level set; its visual smoothness is not evidence
> that the level set is a smooth surface.

Given a scalar field f : Ω → ℝ and a finite level c ∈ ℝ, the level set is

    S_c = { P ∈ Ω : f(P) = c }

and that is 14's mathematical identity. Three invariants follow, and the
entry exists to hold them:

    level set          ≠ automatically a smooth surface
    extracted mesh     ≠ S_c
    mesh density       ≠ mathematical smoothness

S_c is a smooth surface only where regularity holds — f differentiable and
∇f(P) ≠ 0 for every P ∈ S_c, the regular level-set theorem. Nothing about the
picture establishes that.

**What this entry really guards against is semantic promotion:**

    scalar samples → interpolation → level-set extraction
                   → triangle mesh → rendered surface

Each arrow adds a method and an assumption. The reverse reading — *I drew a
smooth mesh, therefore the data contained a known smooth surface* — is the
failure 09 Mesh already refuses, arriving from a new direction.

## A. Not a third surface geometry

14 builds no new geometry. It is a **derived-object contract** over the ones
already frozen:

    ISOSURFACE
    ├─ mathematical object:           LEVEL_SET          (f, Ω, c)
    ├─ optional smooth interpretation: SURFACE            (entry 08's contract)
    └─ numerical extraction:           MESH               (entry 09's contract)

GPT's answer to my question in one line:

    14 = a level-set semantic object; 08 and 09 are its possible representations

## B. A minimal scalar-field contract, sharing entry 12's domain semantics

My proposal was accepted with a limit: 14 does **not** build a full
independent scalar-field primitive, or the scope explodes. It defines
`SCALAR_FIELD_CONTRACT_V1`, reusing entry 12's three domain types —
`ANALYTIC_DOMAIN`, `STRUCTURED_GRID`, `UNSTRUCTURED_GRID` — and the invariant
that matters most:

    samples do not imply interpolation

An analytic field evaluates f(P) directly. A discrete field {(Pᵢ, fᵢ)} has
known values **only at its sample locations**, and if extraction needs values
between them there must be a declared interpolation or reconstruction rule:

    no interpolation/reconstruction ⇒ no invented scalar values between samples

## C. Structured and unstructured extraction are not interchangeable

Marching cubes assumes structured cubical cells. So `STRUCTURED_GRID →
MARCHING_CUBES` is fine, and `UNSTRUCTURED_GRID → MARCHING_CUBES` is not —
"both have points" is not a reason. Unstructured data needs explicit
cells/connectivity or a declared reconstruction before anything can be
extracted; tetrahedral cells take a different extractor.

## D. Equality is a declared policy, not an accident of `>` versus `>=`

Topology must not depend on which comparison the code happens to use. An
`isoComparisonPolicy` names the semantics — `BELOW`, `ON_LEVEL`, `ABOVE` —
and the extractor acts on that. Any tolerance is dimensionless; a bare
world-unit epsilon is not allowed.

## E. Four identity layers

One more than 13, and the extra one is the level itself.

| layer | what fixes it |
|---|---|
| **I1 · scalar field** | (f, Ω) |
| **I2 · level set** | (f, Ω, c) — changing c gives a *different* level set |
| **I3 · numerical extraction** | grid/sampling, reconstruction, extractor, resolution, ambiguity policy, tolerance → M_h |
| **I4 · render representation** | opacity, colour, lighting, wireframe, clipping, camera, normal visualisation |

    Scalar Field → Level Set → Extracted Mesh → Rendered Glyph

**Changing the resolution changes I3 only.** Extracting the same (f, Ω, c) at
16³, 32³ and 128³ gives meshes that may differ in vertex count, triangle
count, area estimate, enclosed-volume estimate and even topology — a low
resolution may get the topology wrong. The identity of S_c is unchanged, so
the interface may not say *"surface changed"*. It says
**"extraction representation changed"**.

## F. Three kinds of normal, never merged into one column

This is entry 08's lesson arriving here.

**M1 · level-set analytic normal.** Where ∇f(P) ≠ 0,

    n_f(P) = ∇f(P) / ‖∇f(P)‖

and the orientation is a **declared convention**: `TOWARD_INCREASING_F` or
`TOWARD_DECREASING_F`. Not declaring it is a refusal.

**M2 · mesh face normal.** For a triangle (v₀, v₁, v₂),

    n_△ = (v₁−v₀) × (v₂−v₀) / ‖(v₁−v₀) × (v₂−v₀)‖

which depends on the winding.

**M3 · vertex shading normal**, e.g. area-weighted,

    n_v = normalize( Σ_{T ∋ v} A_T n_T )

This is `MESH_VERTEX_SHADING_NORMAL` and **may not stand in for ∇f/‖∇f‖**:

    analytic normal ≠ face normal ≠ shading normal

even when the numbers are close.

## G. Hand-computable witnesses

All from f(x, y, z) = x² + y² + z², whose gradient is ∇f = (2x, 2y, 2z).

**Normals.** At P = (1,0,0), ∇f = (2,0,0), so under the increasing-f
convention n_f = (1,0,0) = +e_x. At P = (0,−1,0), n_f = (0,−1,0) = −e_y.

**The unit sphere, c = 1.**

| | |
|---|---|
| membership | (1,0,0), (0,1,0), (0,0,−1) ∈ S₁; (0,0,0) ∉ S₁ |
| gradient | ‖∇f‖ = 2 on S₁, so n_f = (x, y, z) under increasing-f |
| area | A = 4π |
| enclosed volume | V = 4π/3 |
| regularity | ∇f ≠ 0 on S₁, so c = 1 is a regular level |

**A boundary GPT was explicit about:** a mesh's area and volume must **not**
be required to equal 4π and 4π/3. They are numerical estimates A_h, V_h, and
the analytic values are the *independent reference* against which convergence
and error are checked.

**Critical level, c = 0.** S₀ = {(0,0,0)} and ∇f(0,0,0) = 0, giving a very
clean witness:

    LEVEL SET: VALID
    EMPTY: false
    REGULAR SURFACE: false
    CRITICAL_LEVEL_PRESENT: true
    GEOMETRIC RESULT: POINT

It is neither refused nor drawn as a small sphere.

**Empty level, c = −1.** Since x²+y²+z² ≥ 0, S₋₁ = ∅. That is
`EMPTY_LEVEL_SET` — a legal result, not an error.

## H. Rule 8 applied here, and applied strictly

GPT accepted rule 8 in the form:

> 功能存在 ≠ 功能已被驗證。至少必須有一個非退化樣本，能讓該功能產生可觀察、
> 可核對的變化。

and then used it against the obvious specimen. For an **isovalue** control
the sphere suffices: f = x²+y²+z² with c = ¼, 1, 4 gives radii ½, 1, 2, which
demonstrates that changing c changes the level set.

**But for an ambiguity-strategy control the sphere is not enough.** If 14
offers that control there must be a separate fixed specimen containing a
genuinely ambiguous cell, where two strategies produce an observable
difference in connectivity. Otherwise the control exists and has never been
demonstrated — which does not pass.

## I. Floating-point noise, from entry 13

Carried straight over: if a scalar or colour variation Δf falls below the
declared numerical or display resolution, the renderer may **not** auto-scale
min/max to that interval and manufacture a full spectrum of false structure.
It reports `VISUAL_RANGE_BELOW_RESOLUTION` (or equivalent), against a
declared reference scale and a stated meaningful-digits policy. This is
representation correctness and changes no scalar value.

## J. Visibility boundaries — marked, never refused

`ISOSURFACE_BACKFACE_HIDDEN`, `ISOSURFACE_SELF_OCCLUSION`, plus the
transparency, clipping and thin-shell cases in the same family.

## K. Rejection codes

| code | condition |
|---|---|
| `ISOSURFACE_SAMPLE_POINT_NON_FINITE` | a sample location is not finite |
| `ISOSURFACE_SAMPLE_VALUE_NON_FINITE` | a scalar sample is not finite and no domain/singularity contract excluded it |
| `ISOSURFACE_SAMPLE_COUNT_MISMATCH` | points and values differ in number |
| `ISOSURFACE_DUPLICATE_SAMPLE_CONFLICT` | one location carries conflicting scalar values with no multivalue semantics |
| `ISOSURFACE_DOMAIN_DIMENSION_MISMATCH` | a sample or cell disagrees with the domain's dimension |
| `ISOSURFACE_INTERPOLATION_REQUIRED` | extraction or a query needs intermediate values and none is declared |
| `ISOSURFACE_INTERPOLATION_INVALID` | the interpolation contract is incomplete or illegal |
| `ISOSURFACE_CELL_CONNECTIVITY_REQUIRED` | unstructured samples with no cells, asked to extract |
| `ISOSURFACE_EXTRACTOR_INCOMPATIBLE` | the extractor does not match the data structure |
| `ISOSURFACE_AMBIGUITY_POLICY_MISSING` | an extractor that meets ambiguity, with no declared policy |
| `ISOSURFACE_ISO_COMPARISON_POLICY_MISSING` | no declared BELOW/ON/ABOVE semantics |
| `ISOSURFACE_EXTRACTION_NON_FINITE` | extraction produced NaN or ∞ geometry |
| `ISOSURFACE_MESH_INVALID` | the extracted mesh fails entry 09's contract |
| `ISOSURFACE_NORMAL_CONVENTION_MISSING` | an oriented analytic normal asked for with no increasing/decreasing-f declared |
| `ISOSURFACE_PROVENANCE_INCOMPLETE` | the numerical extraction lacks required provenance |
| `ISOSURFACE_ISOVALUE_NON_FINITE` | c is NaN or ∞ |
| `ISOSURFACE_ISOVALUE_DIMENSION_MISMATCH` | c is incompatible with a dimensioned scalar field |

**`EMPTY_LEVEL_SET`, `CRITICAL_LEVEL_PRESENT` and `LEVEL_SET_DEGENERATE` are
not rejections.** They are results.

## L. Acceptance gates (28)

`[NC]` = the expected evidence may not be generated by the routine under test.

| # | gate |
|---|---|
| I01 | three domain types explicit; samples do not imply interpolation |
| I02 | the canonical identity is (f, Ω, c), never a mesh id |
| I03 | LEVEL_SET, optional 08 SURFACE and 09 MESH stay separate |
| I04 | a NaN or ∞ isovalue is refused exactly |
| I05 | a dimensioned field and its isovalue must be compatible |
| I06 | discrete data with no interpolation creates no intermediate scalar values |
| I07 | unstructured points never pass as cubical cells |
| I08 | a single-fault specimen needing cells but lacking connectivity is refused |
| I09 **[NC]** | empty level set: f = x²+y²+z², c = −1 gives a legal empty result, not an error |
| I10 **[NC]** | critical level: the same f with c = 0 gives a one-point level set and claims no regular surface |
| I11 **[NC]** | unit-sphere membership: fixed inside/on/outside points with hand-written classifications |
| I12 **[NC]** | analytic normal witness: (1,0,0) → +e_x, (0,−1,0) → −e_y, increasing-f |
| I13 | analytic, face and shading normals kept in separate fields |
| I14 **[NC]** | winding witness: fixed triangle coordinates, cross product computed by hand |
| I15 **[NC]** | sphere area reference 4π; the mesh reports an estimate and an error |
| I16 **[NC]** | sphere volume reference 4π/3, likewise |
| I17 **[NC]** | at least three pre-specified resolutions: the level-set identity is unchanged, the mesh ids differ |
| I18 **[NC]** | convergence: the error against the *analytic* sphere improves with refinement — the finest mesh is never the truth |
| I19 | extractor, version, grid, interpolation, boundary, equality and ambiguity policy are all traceable |
| I20 **[NC]** | ambiguous-cell witness: a fixed hand-written corner-sign configuration where two policies differ observably |
| I21–I24 | (the remaining extraction and normal gates) |
| I25 | when self-occlusion, clipping and transparency hold at once, **all** are reported — never first-match-only |
| I26 **[NC]** | viewport-domain acceptance: sweep the range the page can produce, not 800×600 alone; shape, isovalue, legend, normal convention and critical/empty status must be readable and must not occlude one another |
| I27 **[NC]** | truthful readout: f, c, the area/volume references, normal type, resolution and extraction status all checked against fixed witnesses; display precision manufactures no false differences and no float garbage |
| I28 **[NC]** | single-fault specimen and guard ablation for every rejection; dimensionless tolerances across 1e-6 … 1e7 |

## M. GPT's freeze criterion for 14

The entry is not about marching cubes getting a triangle wrong. It is about
refusing the promotion at every arrow of

    Scalar Field → Level Set → Extraction → Mesh → Render

and never reading it backwards.

## What building and accepting this entry found

Four defects. Two came from running the sphere while writing the code, two
from looking at the page with Alvin.

1. **The first extractor produced an unoriented triangle soup.** Fanning each
   cell's crossing points in their own best-fit plane looks perfectly smooth
   and its area converges nicely — 3.67% at 12³ down to 0.28% at 40³. But
   adjacent cells chord a shared face differently, the edges never match, the
   winding is arbitrary, and the signed volume cancels: the volume error went
   91% → 98% → 99.6%, heading for zero as the resolution rose. **A
   smooth-looking picture with a confidently wrong number, produced by the
   extractor itself** — exactly what the entry exists to prevent.

   It is now marching tetrahedra: six tets per cell, one decomposition
   applied identically everywhere, so the tetrahedra meet in the same
   triangle from both sides of a shared face and the surface closes.

2. **The volume was being computed here**, which walked straight past entry
   09's `signedVolume`, whose whole job is to refuse a volume for a mesh that
   is not watertight and consistently wound. That guard would have caught (1)
   immediately. Area and volume are 09's to report.

3. **The reconstruction refusal was unreachable on the page.** The discrete
   specimen hard-coded its extraction grid to the field's own, so
   `ISOSURFACE_INTERPOLATION_REQUIRED` could never fire. Letting the slider
   apply exposed the other face of the same thing: the slider's minimum was 6
   and the grid was 4³, so the refusal became *permanent* instead.

4. **Smooth shading was not smooth.** The mode said
   `SMOOTH_VERTEX_NORMALS` and carried its warning, and the picture was
   indistinguishable from flat, because the three vertex normals were
   averaged into one value per face. This entry exists to let a person see
   how persuasive a shaded isosurface is and distrust it anyway; a mode that
   claims a smoothness the picture never shows leaves that undemonstrated.

   Each vertex now carries its own light and the painter interpolates. At 10³
   the same 408 triangles are an obvious polyhedron on one setting and a
   smooth sphere on the other, with the triangle count and the 11.49% area
   error identical between them.

### The rule this sharpens

Rule 8 said a control no specimen exercises has not been shown to work.
Entry 14 adds the other half, from (3):

    a rule is demonstrated only when it can be seen both to fire and not to fire

A refusal that always fires is as undemonstrated as one that never does. The
discrete field is now sampled on 6³, exactly the slider's minimum, so the
slider can sit on the field's own grid and on every other position.
