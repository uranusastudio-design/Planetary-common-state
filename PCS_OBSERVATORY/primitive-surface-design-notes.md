# 08 Surface — design notes

Source: GPT, ChatGPT conversation 「圓錐下一步與示意圖」, reply of 2026-09-22
16:45 (Taipei) to the 07 Curve report. Recorded here before any 08 code.
Status: **FROZEN v1.0** — accepted by Alvin 2026-09-23 (8.1–8.10 run in his
Chrome with the tab in front, all PASS). Text spec is canonical; a schematic
is a shared visual reference and loses to the text on conflict.

## Scope of v1.0

The geometric surface itself only — no mesh, physical field, material or
fluid meaning. A mesh is a later renderer's discrete approximation of a
surface; 08 must not lock Surface ≡ Mesh.

    Surface = 2D geometric manifold / patch represented in 3D

Dimensions: **intrinsic 2, ambient 3** (and again, not S³ ⊂ ℝ⁴).

## Two representations, never merged

- `PARAMETRIC_SURFACE` r(u, v) = (x, y, z), (u, v) ∈ D ⊂ ℝ²
- `IMPLICIT_SURFACE` F(x, y, z) = 0

They may describe the same set; they are not the same representation and
neither may stand in for the other because the picture matches.

## 1. Parametric regularity and normal

r_u, r_v; area element dA = ‖r_u × r_v‖ du dv.
Regular ⇔ r_u × r_v ≠ 0; then n = (r_u × r_v)/‖r_u × r_v‖.
At r_u × r_v = 0: NON_REGULAR — normal, second form and every curvature
derived from them are refused.

A parameterisation singularity is not necessarily a geometric one (the
sphere's latitude–longitude chart degenerates at the poles; the sphere is
smooth there). Separate reasons:

- `PARAMETERIZATION_SINGULAR`
- `GEOMETRIC_SINGULARITY`

v1.0 does not change charts to repair; it must give the right reason.

## 2. Implicit regularity

∇F ≠ 0 → locally regular, n = ∇F/‖∇F‖.
∇F = 0 → `IMPLICIT_REGULARITY_FAILED` (no unique normal from this formula);
never "the object does not exist".

## 3. First fundamental form

E = r_u·r_u, F = r_u·r_v, G = r_v·r_v; I = E du² + 2F du dv + G dv².
Name clash with implicit F(x, y, z): in code use `firstForm { E, Fuv, G }`.
Independent regularity check (mutation target): EG − F² = ‖r_u × r_v‖² > 0.

## 4. Second fundamental form

Only where regular and n defined: e = n·r_uu, f = n·r_uv, g = n·r_vv;
II = e du² + 2f du dv + g dv². Code: `secondForm { e, fuv, g }`.
Its sign depends on orientation: n → −n gives II → −II.

## 5. Gaussian and mean curvature

K = (eg − f²)/(EG − F²),  H = (Eg − 2Ff + Ge)/(2(EG − F²)).

Invariant to lock: flipping n leaves **K unchanged** and flips **H**.
A mutation that flips n and sees K change sign is wrong.

Analytic references (sign of H depends on the normal / shape-operator
convention — fix the convention before asserting a sign):

| surface | K | abs(H) |
|---|---|---|
| sphere, radius R | 1/R² | 1/R |
| plane | 0 | 0 |
| cylinder, radius R | 0 | 1/(2R) |

## 6. Boundary and compactness

Not one vague `closed` flag: `hasBoundary` and `compact` separately.
Boundaryless ≠ closed in every sense. Show `CLOSED_SURFACE` only if defined
explicitly as compact + boundaryless.

| surface | hasBoundary | compact |
|---|---|---|
| sphere | false | true |
| plane | false | false |
| disk | true | true |

## 7. Orientability — Möbius strip

Locally a normal exists; carried once around the centre it comes back
reversed. Locally normal exists ≠ globally orientable. `ORIENTABLE = false`
does not mean `NORMAL_UNDEFINED_EVERYWHERE`. Never decide orientability from
one point's cross product. Möbius is v1.0's global-orientation rejection
specimen.

## 8. Scale-aware tolerances

As in 07: a characteristic length S > 0, no fixed world-coordinate epsilon.
Dimensionless degeneracy:

    q = ‖r_u × r_v‖ / (‖r_u‖ ‖r_v‖)   (= |sin θ| between the tangents)

First ‖r_u‖ ≤ ε_u or ‖r_v‖ ≤ ε_v → non-regular; else q ≤ ε_rank.
Classes: `REGULAR`, `NEAR_DEGENERATE`, `NON_REGULAR`; thresholds are v1.0
engineering values, not mathematical truths. Scale-change tests m → cm → km
must leave the classification unchanged. Implicit: normalise working
coordinates by the characteristic scale, then judge the conditioning of ∇F.
Near zero is judged on |K|·S² and |H|·S, never raw K < 1e-9
([K] = L⁻², [H] = L⁻¹).

## 9. Acceptance gates (GPT's list)

1. Parametric / implicit kept apart.
2. Dimensions fixed at 2 in 3.
3. r_u × r_v = 0 gives no false normal.
4. ∇F = 0 gives no implicit normal.
5. A parameterisation singularity is not declared geometric.
6. EG − F² = ‖r_u × r_v‖² checked independently.
7. First and second forms kept apart.
8. K, H of plane / sphere / cylinder against analytic values.
9. Normal flip: K invariant, H flips.
10. Boundary and compactness separate.
11. Möbius: local normal exists, global orientation refused.
12. Tessellation density, colour, transparency, lighting never change the geometry.
13. Reparameterisation keeps the image, K and |H| (H's convention consistent when orientation-preserving).
14. Scale change keeps regularity / singularity classes.
15. A self-intersecting surface is not declared singular because the picture crosses; judge differential regularity.

Mutations to catch at least: cross = 0 still gives a normal; normal flip
flips K; Möbius claimed orientable; plane H ≠ 0; sphere K = 1/R (wrong power);
parameter singularity reported as geometric; fixed world epsilon changes the
result under a change of units.

## Working order agreed with GPT (16:31)

Spec → schematic → Claude implements → tests → Alvin's visual acceptance →
FROZEN. A schematic accompanies every new 3D primitive; 08's is below.

## Decisions agreed with GPT (2026-09-22, after the schematic)

1. **H sign convention** — *corrected 2026-09-23, convention (A)*: the spec's
   formulas unchanged (n = r_u × r_v / ‖r_u × r_v‖, e = n·r_uu,
   H = (Eg − 2Ff + Ge)/(2(EG − F²))), outward normal on these families, so
   S = −dn gives principal curvatures −1/R on a sphere: **sphere K = 1/R²,
   H = −1/R; cylinder K = 0, H = −1/(2R); plane 0, 0**. The earlier "+1/R
   with outward normal and S = −dn" was inconsistent (Claude's proposal,
   caught before any test was written; GPT agreed to (A)). Schematic panel
   (c)'s H signs are wrong accordingly; the text wins.
2. **Orientability test**: for the known MÖBIUS family, transport n along the
   centre line (its non-trivial generating loop); n(0)·n(2π) < 0 →
   NON_ORIENTABLE. One orientation-reversing loop proves non-orientability;
   finding none on one loop does **not** prove orientability. No
   general-purpose topology solver in v1.0.
3. **v1.0 families, no more**: PLANE_PATCH (K = H = 0), SPHERE (K = 1/R²,
   H = −1/R), CYLINDER (K = 0, H = −1/(2R)), TORUS (compact, boundaryless,
   K of both signs), MOBIUS (local normal vs global orientation),
   IMPLICIT_SPHERE (same surface as SPHERE, other representation),
   IMPLICIT_CONE (∇F = 0 at the apex — a genuine GEOMETRIC_SINGULARITY).
   No saddle, catenoid or Klein bottle in v1.0.
4. **Order**: 07 FROZEN by Alvin → ordered CSV → POLYLINE binding (x/y/z plus
   explicit ordering evidence; without it, still a Point Cloud; row order is
   never ordering evidence) → Workspace CURVE routing → Model Space CURVE →
   integration tests → only then 08.

Schematic received (ChatGPT image in the same conversation). Two defects,
text wins: panel (g) must label the double-cone apex GEOMETRIC_SINGULARITY,
distinct from panel (a)'s PARAMETERIZATION_SINGULAR; footer date should read
2026-09-22, not 2025.

## Three invariants GPT added before 08 opened (2026-09-23)

1. Same geometry, different representation: PARAMETRIC sphere and
   IMPLICIT_SPHERE give the same K and |H| at regular points, and each keeps
   its own representation — neither is rewritten into the other.
2. The Möbius test is a one-way proof: a generating loop with
   n_start · n_end < 0 ⇒ NON_ORIENTABLE; a loop without reversal never ⇒
   ORIENTABLE.
3. The error names are locked: the sphere's pole is PARAMETERIZATION_SINGULAR
   and geometrically regular; the implicit cone's apex is
   GEOMETRIC_SINGULARITY / IMPLICIT_REGULARITY_FAILED. A mutation swapping
   them must fail.

Acceptance line: representation → regularity → I → II → (K, H) →
boundary / compactness → orientability → rendering. Nothing added mid-way:
no mesh reconstruction, surface fitting, texture, physical field or general
topology.
