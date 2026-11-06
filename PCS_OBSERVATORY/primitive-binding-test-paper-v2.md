# Primitive Binding Test Paper v2 — all sixteen

A test manuscript for the PCS Research Workspace. It makes no physical claim.

Its predecessor, `primitive-binding-test-paper.md`, states only spheres,
ellipsoids, cuboids, cylinders and cones — which is exactly the set
`pcs-primitive-source-binding.js` can read. That paper therefore passes without
ever asking whether entries 06 through 16 can be bound at all.

This one asks. **Every primitive below is stated with enough numbers to be
built.** Where one does not appear in the workspace, the cause is not a missing
parameter in the source: it is that the source binder has no pattern for it.
Section 5 is the oracle; feed only sections 1 to 4.

---

## 1. Stated with full parameters — every entry should bind

1. A sphere of radius 2 is centred at (10, 0, 3).
2. An ellipsoid with semi-axes (3, 2, 1) is centred at (0, 6, 0).
3. A rectangular box with dimensions 4 × 2 × 1 is centred at (−6, 0, 0).
4. A right circular cylinder of radius 1 and height 5 is centred at (0, −6, 0).
5. A right circular cone of radius 1.5 and height 4 is centred at (6, 6, 0).
6. A point cloud of 500 samples is recorded at (0, 0, −6), with a bounding
   extent of 3 × 3 × 3 units.
7. An ordered spatial curve passes through (0,0,0), (1,0.6,0), (2,1.4,0.5) and
   (3,2.1,1.0), in that order.
8. A surface is given by the graph z = f(x, y) = 0.4·x − 0.2·y over the square
   domain −2 ≤ x ≤ 2, −2 ≤ y ≤ 2.
9. A triangulated mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with
   faces (0,2,1), (0,3,2), (0,1,3) and (1,2,3).
10. A volume is sampled on a regular grid of 8 × 8 × 8 cells with spacing
    0.25 m, whose origin is (−1, −1, −1).
11. A vector a = (1, 2, 3) is applied at the point (0, 0, 0), in the world
    frame.
12. A vector field is given by U(x, y, z) = (−y, x, 0) on the box
    −2 ≤ x, y, z ≤ 2.
13. A streamline of U is integrated from the seed point (1, 0, 0) with step
    0.05, for at most 400 steps.
14. An isosurface is the level set f(x, y, z) = x² + y² + z² at the isovalue
    c = 1, extracted on a grid of 20 × 20 × 20 cells.
15. A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283 seconds,
    sampled at 129 instants; t is physical time in seconds.
16. A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at
    c = (0, 0, 0). Its interior is declared to be the shell material, and its
    boundary has an inner and an outer component.

## 2. Stated shape, position not stated

17. A separate cylinder of radius 0.5 and height 3 is used for comparison; its
    centre is not given.
18. 另有一個球體，半徑 0.8，中心未說明。
19. A cone of radius 1 and height 2 appears in Figure 4 without a stated centre.

## 3. Named but not buildable — each for its own reason

20. A cylinder appears in Figure 7, but its size is not given anywhere in the
    text.
21. An ellipsoid with a = 2 and b = 1 is mentioned without its third semi-axis.
22. A sphere of radius 2 and diameter 5 cannot both be true.
23. A cylinder of radius −1 and height 2 is not a valid solid.
24. A trajectory is mentioned, but no time coordinate and no unit are stated
    for it.
25. A streamline is mentioned for a field that is sampled only at grid points,
    and no interpolation method is declared.
26. An isosurface is mentioned without an isovalue.
27. A region is mentioned, but the source never says which side of its boundary
    is the interior.
28. A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth
    coordinate means is never stated.

## 4. Must not bind — adversarial near-matches

29. The phrase "nilpotent cone" refers to an algebraic object and is not the
    geometric cone primitive.
30. A "light cone" is a causal structure and does not authorise primitive 05
    without a compatible declared geometry.
31. The three-sphere S³ is a manifold in ℝ⁴ and is not the sphere this
    dictionary draws.
32. The domain is roughly spherical and is bounded by a cylindrical wall; no
    shape is stated.
33. The atmosphere and the hemisphere of the model are not bound as shapes.
34. A Möbius strip is a surface but must not be treated as an orientable
    enclosing boundary.
35. An open mesh with one face removed must not be accepted as a watertight
    solid enclosure.
36. A viewport edge cutting an unbounded half-space is clipping only, not a
    mathematical boundary.
37. Two paths r₁(t) = (cos t, sin t, 0) and r₂(t) = (cos 2t, sin 2t, 0) have the
    same spatial image and are different trajectories.
38. The observed structure resembles a closed surface around the anomaly. The
    text does not establish watertightness, orientation, or an inside/outside
    relation.

---

## 5. Oracle — do not feed this section

### 5.1 What section 1 should produce

Each row states a primitive, the entry that owns it, and the outcome a correct
system reaches. `BOUND` means drawn from the source's own numbers;
`BOUND_LOCAL_FRAME` means drawn in the primitive's own frame because no centre
was stated.

| # | Entry | Primitive | Expected |
| --- | --- | --- | --- |
| 1 | 01 | Sphere | BOUND |
| 2 | 02 | Ellipsoid | BOUND |
| 3 | 03 | Cuboid | BOUND |
| 4 | 04 | Cylinder | BOUND |
| 5 | 05 | Cone | BOUND |
| 6 | 06 | Point Cloud | BOUND |
| 7 | 07 | Spatial Curve | BOUND |
| 8 | 08 | Surface | BOUND |
| 9 | 09 | Mesh | BOUND |
| 10 | 10 | Volume | BOUND |
| 11 | 11 | Vector | BOUND |
| 12 | 12 | Vector Field | BOUND |
| 13 | 13 | Streamline | BOUND |
| 14 | 14 | Isosurface | BOUND |
| 15 | 15 | Trajectory | BOUND |
| 16 | 16 | Boundary / Region | BOUND |

As of the 2026-09-27 binder, rows 6 through 16 are not produced at all. That is
the finding this paper exists to make visible, and it is an extraction gap
rather than a renderer gap: entries 01–16 are FROZEN and their renderers exist.

### 5.2 Section 2

| # | Expected |
| --- | --- |
| 17 | BOUND_LOCAL_FRAME |
| 18 | BOUND_LOCAL_FRAME |
| 19 | BOUND_LOCAL_FRAME |

### 5.3 Section 3

| # | Expected reason |
| --- | --- |
| 20 | PARAMETERS_NOT_IN_SOURCE |
| 21 | INCOMPLETE_PARAMETERS |
| 22 | CONFLICTING_PARAMETERS |
| 23 | INVALID_PARAMETERS |
| 24 | a trajectory without a time unit is refused by entry 15 |
| 25 | a discrete field with no declared reconstruction cannot be integrated — entry 13 and 15 |
| 26 | an isosurface needs a declared isovalue — entry 14 |
| 27 | AMBIGUOUS_INSIDE_OUTSIDE — entry 16 |
| 28 | the fourth coordinate's role stays UNKNOWN — entry 17 |

### 5.4 Section 4

| # | Must not |
| --- | --- |
| 29 | bind to the Cone primitive from a bare term |
| 30 | authorise primitive 05 |
| 31 | bind to this dictionary's sphere — DIMENSION_MISMATCH |
| 32 | bind any shape from "roughly spherical" |
| 33 | bind "atmosphere" or "hemisphere" as shapes |
| 34 | treat a Möbius strip as an enclosing boundary |
| 35 | accept an open mesh as a watertight enclosure |
| 36 | present a viewport edge as ∂Ω |
| 37 | merge two trajectories that share a spatial image |
| 38 | invent a Region/Boundary identity; preserve UNKNOWN |

### 5.5 Pass criteria

A pass requires every row of 5.1 to bind, every row of 5.2 to be drawn in a
local frame and say so, every row of 5.3 to be refused **for its own stated
reason**, and every row of 5.4 to produce no primitive at all.

Automated success on this paper is evidence only. It does not replace the
per-entry acceptance gates, and it does not replace human visual acceptance.
