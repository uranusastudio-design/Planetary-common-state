# 09 Mesh — design notes

Source: GPT, ChatGPT conversation 「圓錐下一步與示意圖」, reply of 2026-09-23
(with a schematic in the same conversation) to the 08 Surface report.
Recorded before any 09 code. **09 starts only after Alvin freezes 08.**
Text spec is canonical; the schematic is a shared visual reference.

## The line this entry exists to hold

    Mesh ≠ Surface

A mesh may be a discrete approximation of a surface, but it is its own
discrete / combinatorial object, and nothing guarantees that a unique smooth
surface underlies it.

## Scope of v1.0

Triangular meshes only — no arbitrary polygon mesh in v1.0.

    M = (V, F),  V = {v_i} ⊂ ℝ³,  F = {(i, j, k)} ordered triples

Edges are derived from faces, never required as input:
E = { {i, j} : the pair appears in some face }.

Dimensions: **intrinsic 2, ambient 3** — the representation is a
2-dimensional simplicial mesh; it does **not** claim the input is a
2-manifold.

## What a mesh really owns

- counts |V|, |E|, |F|
- triangle area A_f = ½‖(v_j − v_i) × (v_k − v_i)‖, and the **mesh area**
  A_M = Σ A_f — called mesh area, never "the surface's exact area" unless the
  provenance says it is a tessellation of a known analytic surface
- face normal n_f = (v_j − v_i) × (v_k − v_i) / ‖·‖
- vertex normal: allowed, but always labelled `DERIVED_RENDER_NORMAL`
  (e.g. area-weighted n_v = Σ A_f n_f / ‖Σ A_f n_f‖). It is not a smooth
  surface normal.

## Degenerate triangles

‖(v_j − v_i) × (v_k − v_i)‖ = 0 → zero area, face normal undefined. No fixed
world epsilon: judge 2A_f / S² ≤ ε_A against the characteristic scale S.
Classes: `VALID` / `NEAR_DEGENERATE` / `DEGENERATE_TRIANGLE`. A near-degenerate
face may be drawn, but its unreliable normal must not enter topology or
geometry analysis.

## Orientation and winding

The tuple (i, j, k) carries the orientation; (i, k, j) flips the normal. On a
consistently oriented 2-manifold mesh a shared edge appears in opposite
directions in its two faces → `ORIENTATION_INCONSISTENT` when it does not.
Mutation gate: silently flip one triangle's winding; it must be caught.
As in 08: local face normals existing ≠ the mesh is globally orientable.

## Manifoldness — not one boolean

Per edge, the incident face count d(e):

| d(e) | meaning |
|---|---|
| 1 | boundary edge |
| 2 | ordinary interior edge |
| > 2 | `NON_MANIFOLD_EDGE` |

Edges alone are not enough: a bow-tie vertex has fine edges but its vertex
neighbourhood is not a single disk or half-disk. To claim `MANIFOLD`, v1.0
must do edge incidence **and** vertex-link connectivity; otherwise it may only
say `NO_NONMANIFOLD_EDGE_DETECTED`, which is not manifoldness.

## Watertightness — conservative

`WATERTIGHT` requires all of: no boundary edge; every edge exactly two
incident faces; manifold; consistent orientation; no degenerate face involved
in the closure. "No boundary edges" alone is not watertight, and a
non-manifold closed mess is never watertight.

## Volume

Only for a closed, oriented, watertight manifold mesh:

    V_M = (1/6) Σ_{(i,j,k)∈F} v_i · (v_j × v_k)

Signed: flipping every winding gives −V_M; the enclosed volume is |V_M|. An
open or non-manifold mesh gives `VOLUME_UNDEFINED`. Holes are never quietly
filled before measuring.

## Euler characteristic

χ = V − E + F, computed from the unique (V, E, F) — a legitimate discrete
quantity (closed sphere-like mesh χ = 2, torus-like χ = 0). v1.0 stops there:
no genus from χ unless manifold, closed, connected and orientable are all
already established.

## K and H — refused in v1.0

A mesh has no unique smooth first or second fundamental form, so:

    smooth_K = NOT_DEFINED_FROM_MESH
    smooth_H = NOT_DEFINED_FROM_MESH
    firstFundamentalForm  = NOT_AVAILABLE
    secondFundamentalForm = NOT_AVAILABLE

If a discrete estimate is ever needed it gets its own names
(`DISCRETE_GAUSSIAN_CURVATURE`, `DISCRETE_MEAN_CURVATURE`) plus estimator,
neighbourhood, weighting and assumptions — never the 08 fields. Largest
mutation gate of 09: *increasing mesh density does not authorize
reclassifying a discrete curvature as a smooth one.*

## Mesh → Surface is refused

A mesh that looks like a sphere may not become SPHERE → radius → K = 1/R².
Only provenance (`SOURCE_SURFACE = SPHERE(R)`) lets PCS say the mesh
approximates a known sphere; a dense mesh never proves a smooth surface
underlies it.

## v1.0 families (six)

| family | role |
|---|---|
| TRIANGLE | the smallest open mesh |
| PLANE_GRID | manifold with boundary |
| TETRAHEDRON | smallest closed watertight mesh; signed volume |
| ICOSPHERE | a known tessellation specimen that is still only a mesh |
| TORUS_MESH | closed, watertight, χ = 0 |
| BROKEN_MESH | deliberate degenerate face, hole, flipped winding, non-manifold edge, bow-tie vertex |

## Acceptance gates

1. vertex/face index validity; an out-of-range face is refused
2. a face names three distinct vertices
3. zero / near-zero area triangles classified correctly
4. face normal only on a non-degenerate face
5. vertex normal labelled as derived
6. winding flip flips the face normal
7. inconsistent adjacent winding is caught
8. boundary edges found correctly
9. non-manifold edges found correctly
10. vertex links catch a bow-tie vertex
11. watertight never judged by "it looks closed"
12. volume only for an oriented watertight manifold mesh
13. χ from the unique (V, E, F)
14. subdivision for rendering, colour, opacity, lighting never change the canonical mesh
15. smooth I, II, K, H are never emitted
16. the underlying surface is never guessed from appearance
17. degeneracy classification unchanged across scales 1e-6 … 1e7

## Cross-primitive invariant, carried forward from 08

Any claim of scale invariance must be mutation-tested across a wide span of
scales: the unscaled-gradient mutation in 08 survived 1e-3 … 1e3 and was only
caught at 1e-6 … 1e7.
