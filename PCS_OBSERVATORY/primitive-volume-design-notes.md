# 10 Volume / Solid — design notes

Source: GPT, ChatGPT conversation 「圓錐下一步與示意圖」, reply of 2026-09-23
(with a schematic in the same conversation) to the 09 Mesh report. Recorded
before any 10 code. Status: **FROZEN v1.0** — accepted by Alvin 2026-09-23
(10.1–10.10 run in his Chrome with the tab in front, all PASS). Text spec is
canonical: in particular a negative signed volume is an orientation failure,
never a physically negative volume.

## The line this entry holds

    Surface ≠ Mesh ≠ Solid,  and  ∂Ω ≠ Ω

A closed watertight mesh may be a solid's boundary representation, but the
mesh is still a 2-dimensional simplicial complex; a solid is a region
Ω ⊂ ℝ³. Dimensions: **intrinsic 3, ambient 3**.

## Four representations, never silently converted

| representation | definition | what it must keep |
|---|---|---|
| `IMPLICIT_SOLID` | Ω = {x : F(x) ≤ 0}; the boundary is F = 0 | distinct from 08's IMPLICIT_SURFACE (F = 0) |
| `VOXEL_SOLID` | occupancy over finite cells | voxel size, grid origin, orientation, occupancy rule |
| `TETRAHEDRAL_SOLID` | Ω = ⋃ T_i, non-overlapping tetrahedra | connectivity; cells must not overlap |
| `B_REP_SOLID` | interior defined by a verified closed oriented boundary | it is a solid *using* a boundary, not a boundary renamed |

## What a solid owns

- V = ∭_Ω dV > 0
- the **geometric (volume) centroid** C = (1/V) ∭_Ω x dV — no density needed,
  equivalent to a uniform measure, and named so it cannot be read as a centre
  of mass
- centre of mass C_m = (1/M) ∭ ρ(x) x dV and the inertia tensor
  I = ∭ ρ(x)(|x|²I₃ − xxᵀ) dV **need a density**

## Density is not part of the solid

A solid may exist with none:

    geometry: SOLID
    density: NOT_PROVIDED
    mass: NOT_DEFINED
    physical_inertia: NOT_DEFINED

With a stated uniform ρ, M = ρV. A pure-geometry second moment may be
reported only under its own name, `UNIT_DENSITY_GEOMETRIC_SECOND_MOMENT`,
with ρ = 1 written out, never mixed with a physical inertia tensor. A spatial
density field belongs to a later Field + Solid entry, not to 10's core.

## Signed volume and orientation

V_s = (1/6) Σ_f v_i · (v_j × v_k) over the boundary. Outward orientation
gives V_s > 0. If V_s < 0 the answer is **`BOUNDARY_ORIENTATION_REVERSED`**,
never a quiet V = |V_s| that passes. A solid's volume is always ≥ 0, and a
non-empty solid's is > 0.

## Boundaries that must be refused

A B-rep may become a solid only when its boundary is
CLOSED + WATERTIGHT + MANIFOLD + CONSISTENTLY_ORIENTED + NONDEGENERATE.
Refusals by name: `SELF_INTERSECTING_BOUNDARY` (inside/outside is ambiguous —
09 could leave this, 10 cannot), `NON_CLOSED_BOUNDARY`,
`NON_MANIFOLD_BOUNDARY`, `DEGENERATE_BOUNDARY`, `ORIENTATION_INCONSISTENT`.
A signed volume that happens to produce a number is not a licence.

## Voxels: resolution never becomes exactness

With ΔV = Δx Δy Δz, V_voxel = N_occupied · ΔV is the **exact volume of that
voxel solid**. When the grid approximates a smooth solid it is only an
approximation of it, so the two are separate quantities:

    VOXEL_SOLID_VOLUME          always available
    UNDERLYING_CONTINUOUS_VOLUME  only with provenance or an analytic definition

1024³ does not promote a voxel solid to an exact continuous one.

## Tetrahedral solids

V_T = (1/6)|(b − a) · ((c − a) × (d − a))|; v1.0 checks four distinct
vertices, volume not near zero, legal connectivity, and non-overlapping
interiors. V = Σ V_T holds **only** when cells do not overlap; otherwise
`OVERLAPPING_CELLS` (summing overlaps is double counting).

## Topology: complexity is not invalidity

A solid may have cavities, handles (a toroidal solid), or several
disconnected components (Ω = Ω₁ ∪ Ω₂). Keep `connected_components`,
`boundary_components` and `cavities` as metadata; v1.0 does no full homology,
but must never treat "not ball-shaped" as invalid.

## Never inferred

A B-rep enclosing a solid does not reveal an underlying analytic equation; a
voxelized sphere-like object is not SPHERE; a tetrahedral decomposition does
not make a polyhedron the original scientific object. And from geometry
alone, never density, mass, material, temperature, pressure or physical
inertia — *geometry does not assign physics*.

## Acceptance gates (16)

1. the four representations stay separate
2. dimensions = 3 in 3
3. F = 0 (08 surface) and F ≤ 0 (10 solid) stay separate
4. analytic volumes (sphere, cuboid…) checked against independent formulas
5. geometric centroid and centre of mass named separately
6. no density → no mass, no physical inertia
7. a B-rep must be closed, watertight, manifold, oriented, non-degenerate
8. a self-intersecting boundary is refused
9. reversed orientation is not fixed with abs(volume)
10. a voxel volume keeps its resolution provenance
11. a voxel approximation never claims the continuous exact volume
12. a zero-volume tetrahedron is refused
13. overlapping tetrahedral cells are refused
14. cavities, handles and disconnected components are accepted
15. the scale test spans 1e-6 … 1e7
16. clipping, transparency and cut-away views never change the solid

## Cross-primitive test rule, raised by GPT from the 09 finding

Every rejection condition gets a **single-fault specimen**: everything valid
except exactly that one broken invariant, and the exact rejection reason must
come back. GPT calls this more valuable than simply adding mutations, and
especially important for 10, where a B-rep's many failure conditions mask
one another.
