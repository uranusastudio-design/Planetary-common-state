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
8. A surface is given by the graph z = f(x, y) = 0.4·x − 0.2·y over the square
   domain −2 ≤ x ≤ 2, −2 ≤ y ≤ 2.
9. A triangulated mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with
   faces (0,2,1), (0,3,2), (0,1,3) and (1,2,3).
10. A volume is sampled on a regular grid of 8 × 8 × 8 cells with spacing
    0.25 m, whose origin is (−1, −1, −1), and the sample values are supplied
    in the accompanying array.
11. A vector a = (1, 2, 3) is applied at the point (0, 0, 0), in the world
    frame.
12. A vector field is given by U(x, y, z) = (−y, x, 0) on the box
    −2 ≤ x, y, z ≤ 2.
13. A streamline of U is integrated from the seed point (1, 0, 0) with step
    0.05, for at most 400 steps, using RK4.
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
20. A polyline has vertices (4,0,0), (4,1,0) and (4,1,1).
21. A vector b = (0, 0, 4) is used throughout, in the world frame; no point
    of application is given.

## 3. Named but not buildable — each for its own reason

22. A cylinder appears in Figure 7, but its size is not given anywhere in the
    text.
23. An ellipsoid with a = 2 and b = 1 is mentioned without its third semi-axis.
24. A sphere of radius 2 and diameter 5 cannot both be true.
25. A cylinder of radius −1 and height 2 is not a valid solid.
26. A point cloud of 500 samples is recorded at (0, 0, −6), with a bounding
    extent of 3 × 3 × 3 units.
27. A point cloud of 3 samples is listed as (7,0,0), (7,1,0), (7,0,1) and
    (7,1,1).
28. A curve is anchored at (9, 9, 9) only.
29. A trajectory is mentioned, but no time coordinate and no unit are stated
    for it.
30. A streamline is mentioned for a field that is sampled only at grid points,
    and no interpolation method is declared.
31. An isosurface is mentioned without an isovalue.
32. A region is mentioned, but the source never says which side of its boundary
    is the interior.
33. A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth
    coordinate means is never stated.
34. A vector is mentioned in Figure 9, but its components are never written.
35. A vector e = (2, 0, 1) is stated, and no frame is named anywhere for it.

## 4. Must not bind — adversarial near-matches

36. The phrase "nilpotent cone" refers to an algebraic object and is not the
    geometric cone primitive.
37. A "light cone" is a causal structure and does not authorise primitive 05
    without a compatible declared geometry.
38. The three-sphere S³ is a manifold in ℝ⁴ and is not the sphere this
    dictionary draws.
39. The domain is roughly spherical and is bounded by a cylindrical wall; no
    shape is stated.
40. The atmosphere and the hemisphere of the model are not bound as shapes.
41. A Möbius strip is a surface but must not be treated as an orientable
    enclosing boundary.
42. An open mesh with one face removed must not be accepted as a watertight
    solid enclosure.
43. A viewport edge cutting an unbounded half-space is clipping only, not a
    mathematical boundary.
44. The observed structure resembles a closed surface around the anomaly. The
    text does not establish watertightness, orientation, or an inside/outside
    relation.
