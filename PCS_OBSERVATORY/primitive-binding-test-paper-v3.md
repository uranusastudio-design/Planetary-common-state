# Geometry Statements for Binding — sixteen entries

A test manuscript for the PCS Research Workspace. It makes no physical claim.

Feed this whole file. Its front matter names no geometric object, because a
name is a statement: the v2 paper's own explanatory preamble produced five
figures that no numbered item had stated. The oracle lives in
`primitive-binding-test-paper-v3-oracle.md` and is never fed.

Where an entry's identity is its data, the data is written out below. An item
that reports only how many samples were taken states a summary, and a correct
system refuses it rather than inventing the samples.

## 1. Stated with full parameters

1. A sphere of radius 2 is centred at (10, 0, 3).
2. An ellipsoid with semi-axes (3, 2, 1) is centred at (0, 6, 0).
3. A rectangular box with dimensions 4 × 2 × 1 is centred at (−6, 0, 0).
4. A right circular cylinder of radius 1 and height 5 is centred at (0, −6, 0).
5. A right circular cone of radius 1.5 and height 4 has its base centre at
   (6, 6, 0) and its apex at (6, 6, 4).
6. A point cloud of 9 samples has points (0,0,0), (1,0,0), (0,1,0), (0,0,1),
   (1,1,0), (1,0,1), (0,1,1), (1,1,1) and (0.5,0.5,0.5), in the world frame.
7. An ordered spatial curve passes through (0,0,0), (1,0.6,0), (2,1.4,0.5)
   and (3,2.1,1.0), in that order.
8. A torus with major radius 2 and minor radius 0.5 is centred at (0, 0, 8).
9. A triangulated mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with
   faces (0,2,1), (0,3,2), (0,1,3) and (1,2,3).
10. A solid ball of radius 2 is centred at (0, 0, 12).
11. A spherical shell with outer radius 2 and inner radius 1 is centred at
    (0, 12, 0).
12. A vector a = (1, 2, 3) is applied at the point (0, 0, 0), in the world
    frame.
13. A vector field is given by U(x, y, z) = (−y, x, 0) on the box
    −2 ≤ x, y, z ≤ 2.
14. A streamline of U is integrated from the seed point (1, 0, 0) with step
    0.05, for at most 400 steps, using RK4.
15. An isosurface is the level set f(x, y, z) = x² + y² + z² at the isovalue
    c = 1, extracted on a grid of 20 × 20 × 20 cells over −2 ≤ x, y, z ≤ 2.
16. A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283 seconds,
    sampled at 129 instants, in the world frame; t is physical time in
    seconds.
17. A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at
    c = (0, 0, 0), whose interior is declared to be the shell material and
    whose boundary has an inner and an outer component.
18. An open mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with
    faces (0,2,1), (0,3,2) and (0,1,3). The source states that it encloses a
    solid.

## 2. Stated shape, position not stated

19. A separate cylinder of radius 0.5 and height 3 is used for comparison; its
    centre is not given.
20. 另有一個球體，半徑 0.8，中心未說明。
21. A cone of radius 1 and height 2 appears in Figure 4 without a stated centre.
22. A polyline has vertices (4,0,0), (4,1,0) and (4,1,1).
23. A vector b = (0, 0, 4) is used throughout, in the world frame; no point
    of application is given.

## 3. Named but not buildable — each for its own reason

24. A cylinder appears in Figure 7, but its size is not given anywhere in the
    text.
25. An ellipsoid with a = 2 and b = 1 is mentioned without its third semi-axis.
26. A sphere of radius 2 and diameter 5 cannot both be true.
27. A cylinder of radius −1 and height 2 is not a valid solid.
28. A point cloud of 500 samples is recorded at (0, 0, −6), with a bounding
    extent of 3 × 3 × 3 units.
29. A point cloud of 3 samples is listed as (7,0,0), (7,1,0), (7,0,1) and
    (7,1,1).
30. A curve is anchored at (9, 9, 9) only.
31. A trajectory is mentioned, but no time coordinate and no unit are stated
    for it.
32. A streamline is mentioned for a field that is sampled only at grid points,
    and no interpolation method is declared.
33. An isosurface is mentioned without an isovalue.
34. A region is mentioned, but the source never says which side of its boundary
    is the interior.
35. A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth
    coordinate means is never stated.
36. A vector is mentioned in Figure 9, but its components are never written.
37. A vector e = (2, 0, 1) is stated, and no frame is named anywhere for it.
38. A mesh has vertices (2,0,0), (3,0,0) and (2,1,0), but no face list is
    given for it anywhere.
39. A mesh has vertices (5,0,0), (6,0,0) and (5,1,0), with faces (0,1,9).
40. A surface is given by the graph z = f(x, y) = 0.4·x − 0.2·y over the
    square domain −2 ≤ x ≤ 2, −2 ≤ y ≤ 2.
41. A surface appears in Figure 6, and the source never says which surface it
    is.
42. A torus with major radius 2 is mentioned without its minor radius.
43. A point cloud of 9 samples is listed as (9,0,0), (9,1,0), (9,0,1) and
    (9,1,1).
44. A volume is sampled on a regular grid of 8 × 8 × 8 cells with spacing
    0.25 m, whose origin is (−1, −1, −1), and the sample values are supplied
    in an accompanying array that this manuscript does not print.
45. A shell with outer radius 2 is mentioned without its inner radius.
46. A vector field is given by U(x, y, z) = (sin x, cos y, z²) on the box
    −2 ≤ x, y, z ≤ 2.
47. A vector field U(x, y, z) = (−y, x, 0) is discussed, and no region is
    given for it.
48. A streamline of V is integrated from the seed point (1, 0, 0) with step
    0.05, using RK4, and V is not defined anywhere in this manuscript.
49. A streamline of U is integrated from the seed point (1, 0, 0) with step
    0.05, and the integrator is not stated.
50. An isosurface of f(x, y, z) = sin x + cos y at the isovalue c = 0 over
    −2 ≤ x, y, z ≤ 2.
51. An isosurface is the level set f(x, y, z) = x² + y² + z² over
    −2 ≤ x, y, z ≤ 2, and no isovalue is stated for it.
52. A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283, sampled
    at 129 instants, in the world frame, and no unit is given for t.
53. A trajectory is r(t) = (t, t², 0) for t from 0 to 1 seconds, in the world
    frame; t is physical time in seconds.
54. A region is the spherical shell Ω = {x : 3 < ‖x − c‖ < 2} centred at
    c = (0, 0, 0), whose interior is declared to be the shell material.
55. A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at
    c = (4, 0, 0), and the source never says which side of its boundary is
    the interior.

## 4. Must not bind — adversarial near-matches

56. The phrase "nilpotent cone" refers to an algebraic object and is not the
    geometric cone primitive.
57. A "light cone" is a causal structure and does not authorise primitive 05
    without a compatible declared geometry.
58. The three-sphere S³ is a manifold in ℝ⁴ and is not the sphere this
    dictionary draws.
59. The domain is roughly spherical and is bounded by a cylindrical wall; no
    shape is stated.
60. The atmosphere and the hemisphere of the model are not bound as shapes.
61. A Möbius band of radius 1 and half-width 0.3 is centred at (0, 0, −8). It
    must not be treated as an orientable enclosing boundary.
62. An open mesh with one face removed must not be accepted as a watertight
    solid enclosure.
63. A viewport edge cutting an unbounded half-space is clipping only, not a
    mathematical boundary.
64. The observed structure resembles a closed surface around the anomaly. The
    text does not establish watertightness, orientation, or an inside/outside
    relation.
