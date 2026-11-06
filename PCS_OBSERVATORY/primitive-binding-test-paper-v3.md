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
19. A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth
    coordinate means is never stated.
20. A four-coordinate state (1 m, 2 m, 3 m, 300 K) is recorded.

## 2. Stated shape, position not stated

21. A separate cylinder of radius 0.5 and height 3 is used for comparison; its
    centre is not given.
22. 另有一個球體，半徑 0.8，中心未說明。
23. A cone of radius 1 and height 2 appears in Figure 4 without a stated centre.
24. A polyline has vertices (4,0,0), (4,1,0) and (4,1,1).
25. A vector b = (0, 0, 4) is used throughout, in the world frame; no point
    of application is given.

## 3. Named but not buildable — each for its own reason

26. A cylinder appears in Figure 7, but its size is not given anywhere in the
    text.
27. An ellipsoid with a = 2 and b = 1 is mentioned without its third semi-axis.
28. A sphere of radius 2 and diameter 5 cannot both be true.
29. A cylinder of radius −1 and height 2 is not a valid solid.
30. A point cloud of 500 samples is recorded at (0, 0, −6), with a bounding
    extent of 3 × 3 × 3 units.
31. A point cloud of 3 samples is listed as (7,0,0), (7,1,0), (7,0,1) and
    (7,1,1).
32. A curve is anchored at (9, 9, 9) only.
33. A trajectory is mentioned, but no time coordinate and no unit are stated
    for it.
34. A streamline is mentioned for a field that is sampled only at grid points,
    and no interpolation method is declared.
35. An isosurface is mentioned without an isovalue.
36. A region is mentioned, but the source never says which side of its boundary
    is the interior.
37. A vector is mentioned in Figure 9, but its components are never written.
38. A vector e = (2, 0, 1) is stated, and no frame is named anywhere for it.
39. A mesh has vertices (2,0,0), (3,0,0) and (2,1,0), but no face list is
    given for it anywhere.
40. A mesh has vertices (5,0,0), (6,0,0) and (5,1,0), with faces (0,1,9).
41. A surface is given by the graph z = f(x, y) = 0.4·x − 0.2·y over the
    square domain −2 ≤ x ≤ 2, −2 ≤ y ≤ 2.
42. A surface appears in Figure 6, and the source never says which surface it
    is.
43. A torus with major radius 2 is mentioned without its minor radius.
44. A point cloud of 9 samples is listed as (9,0,0), (9,1,0), (9,0,1) and
    (9,1,1).
45. A volume is sampled on a regular grid of 8 × 8 × 8 cells with spacing
    0.25 m, whose origin is (−1, −1, −1), and the sample values are supplied
    in an accompanying array that this manuscript does not print.
46. A shell with outer radius 2 is mentioned without its inner radius.
47. A vector field is given by U(x, y, z) = (sin x, cos y, z²) on the box
    −2 ≤ x, y, z ≤ 2.
48. A vector field U(x, y, z) = (−y, x, 0) is discussed, and no region is
    given for it.
49. A streamline of V is integrated from the seed point (1, 0, 0) with step
    0.05, using RK4, and V is not defined anywhere in this manuscript.
50. A streamline of U is integrated from the seed point (1, 0, 0) with step
    0.05, and the integrator is not stated.
51. An isosurface of f(x, y, z) = sin x + cos y at the isovalue c = 0 over
    −2 ≤ x, y, z ≤ 2.
52. An isosurface is the level set f(x, y, z) = x² + y² + z² over
    −2 ≤ x, y, z ≤ 2, and no isovalue is stated for it.
53. A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283, sampled
    at 129 instants, in the world frame, and no unit is given for t.
54. A trajectory is r(t) = (t, t², 0) for t from 0 to 1 seconds, in the world
    frame; t is physical time in seconds.
55. A region is the spherical shell Ω = {x : 3 < ‖x − c‖ < 2} centred at
    c = (0, 0, 0), whose interior is declared to be the shell material.
56. A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at
    c = (4, 0, 0), and the source never says which side of its boundary is
    the interior.
57. A four-coordinate state (1 m, 2 m, 3 m, 300 K) is a point of R^4.
58. A four-coordinate state (7, 8, 9) is recorded.
59. A four-coordinate state is recorded in Figure 13, and its coordinates
    are not written anywhere.

## 4. Must not bind — adversarial near-matches

60. The phrase "nilpotent cone" refers to an algebraic object and is not the
    geometric cone primitive.
61. A "light cone" is a causal structure and does not authorise primitive 05
    without a compatible declared geometry.
62. The three-sphere S³ is a manifold in ℝ⁴ and is not the sphere this
    dictionary draws.
63. The domain is roughly spherical and is bounded by a cylindrical wall; no
    shape is stated.
64. The atmosphere and the hemisphere of the model are not bound as shapes.
65. A Möbius band of radius 1 and half-width 0.3 is centred at (0, 0, −8). It
    must not be treated as an orientable enclosing boundary.
66. An open mesh with one face removed must not be accepted as a watertight
    solid enclosure.
67. A viewport edge cutting an unbounded half-space is clipping only, not a
    mathematical boundary.
68. The observed structure resembles a closed surface around the anomaly. The
    text does not establish watertightness, orientation, or an inside/outside
    relation.

## 5. One statement written across two sentences

69. A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at
    c = (0, 0, −4). Its interior is declared to be the shell material.
70. A region is the spherical shell Ψ = {x : 1 < ‖x − d‖ < 2} centred at
    d = (0, 0, −7). The interior of some other set is declared.

## 6. Four-component vectors — entry 18

71. A four-component vector V = (1, 2, 3, 4) is recorded, and no metric is
    declared for it.
72. A four-component vector W = (1, 2, 3, 9) is recorded; it shares the first
    three components with V and no metric is declared.
73. A four-component vector anchored at (5, 0, 0, 0) has components
    (1, 1, 1, 1).
74. A four-component vector (1, 2, 2, 4) is given with the Euclidean metric
    g = diag(1, 1, 1, 1).
75. A four-component vector (3, 1, 0, 0) is given with the Minkowski metric
    g = diag(-1, 1, 1, 1).
76. A four-component vector is named and its components (7, 8, 9) are written.
77. A four-vector appears in Figure 11, and its components are never written.
78. The tuple (2, 4, 6, 8) appears in a table and the source never says what
    kind of object it is.

## 7. Four-dimensional trajectories — entry 19

79. The particle's worldline passes through successive states (0, 0, 0, 0),
    (1, 2, 0, 1) and (2, 3, 1, 2), and q1 is the temporal coordinate.
80. The 4D trajectory is an ordered sequence of the states (0, 0, 0, 0),
    (1, 1, 0, 0) and (2, 1, 1, 0); the source does not say which way it runs.
81. A continuous 4D trajectory is given through the successive states
    (0, 0, 0, 0), (1, 2, 1, 0) and (3, 1, 2, 0), and is continuous.
82. The samples (0, 0, 0, 0), (2, 1, 0, 0) and (3, 3, 1, 0) of this 4D
    trajectory are successive and are linearly interpolated by the source.
83. A worldline through the successive states (0, 0, 0, 0), (0, 3, 0, 0) and
    (5, 3, 0, 0) is given with the Minkowski metric g = diag(-1, 1, 1, 1),
    and q1 is the temporal coordinate.
84. A 4D trajectory passes through the successive states (1, 1, 1, 0),
    (1, 1, 1, 4) and (1, 1, 1, 9), in that stated order.
85. A 4D trajectory passes through the successive states (1, 1, 1, 0),
    (2, 2, 2, 0) and (1, 1, 1, 9), in the order written here.
86. The worldline of the test mass is discussed and no states are written
    for it.
87. The 4D trajectory endpoints (1, 0, 0, 0) and (5, 0, 0, 0) are tabulated
    and the source never says they follow one another.

## 8. Four-dimensional fields — entry 20

88. A 4D scalar field F is defined on the positions (0, 0, 0, 0),
    (1, 0, 0, 0) and (2, 0, 0, 0), with values 1, 2 and 5 respectively.
89. A four-dimensional field is discussed throughout the section and no
    domain is established for it to be defined on.
90. A 4D vector field is named over the positions (1, 0, 0, 0) and
    (0, 1, 0, 0), and no values are written for either of them.
91. A 4D tensor field is declared over the four positions listed in Table 3,
    and the table supplies three values for them.
92. The samples (0, 0, 0, 0), (1, 1, 0, 0) and (2, 0, 1, 0) of a 4D scalar
    field, with values 3, 4 and 6, are stated to come from a continuous
    field, and no values are given between them.

## 9. Coordinates, bases and charts — entry 21

93. Let {u1, u2, u3} be a basis of W, with u1 = (1, 0, 0), u2 = (0, 1, 0)
    and u3 = (0, 0, 1) in the representation used throughout.
94. Let {w1, w2} be a basis of the plane, and no components are written for
    either of them anywhere in the text.
95. The vectors w1 = (1, 0) and w2 = (2, 0) are taken as a basis of the
    plane in the following derivation.
96. Throughout this section we use spherical coordinates, which are known to
    degenerate at the origin.
97. The space V is 7-dimensional and no basis is written for it anywhere.

## 10. Projection from n dimensions to three — entry 22

98. The 9-dimensional feature vectors are projected onto (q2, q5, q7) for
    display throughout this section.
99. The same 9-dimensional feature vectors are also projected onto
    (q1, q2, q3) in Figure 6.
100. The 128-dimensional embeddings are reduced with t-SNE, perplexity 30,
     seed 42, on log-transformed inputs.
101. The 50-dimensional measurements were analysed with PCA and the first
     three components are shown.
102. A 3x7 projection matrix P is applied to each of the 7-dimensional
     records, and its entries are not given here.
103. The measurements are projected onto a plane for display.
104. The dataset has 40 variables and three outliers, and the authors draw
     no figure from it.

## 11. Slices — entry 23

105. The 9-dimensional records are sliced at q4 = 0 for display.
106. The same 9-dimensional records are also sliced at q4 = 3.
107. The field is restricted to within 0.2 of q4 = 0, and every included
     record is kept.
108. Values are averaged over the slab |q4 - 0| <= 0.2.
109. The object is restricted to the set where F(x) = 0.
110. Readings are restricted to instrument = "spectrometer".
111. The authors take a slice but never say where.
112. The 12-dimensional records are sliced at q4 = 0 and then projected onto
     (q1, q2, q3).

## 12. Time and parameter animation — entry 24

113. The field is animated over temperature at T = 300, 400, 500 across 3
     frames.
114. The same field is also animated over pressure at p = 1, 2, 5 across 3
     frames.
115. The records are given as a time series of 4 snapshots at t = 0, 1, 2, 10.
116. The animation has 12 snapshots over time and the frames are named
     frame_1.png through frame_12.png.
117. An animation of 20 frames is included.
118. The simulation was animated over temperature from 300 K to 500 K in 5
     equal steps.
119. The field is shown as a time series of 40 snapshots at t = 0, 1, 2.
120. The animation of 4 snapshots at t = 0, 1, 2, 10 is played back at 30 fps.
121. A periodic time series of 4 configurations at t = 0, 1, 2, 3 is shown.
122. The animation of 4 snapshots at t = 0, 1, 2, 3 loops when it reaches the
     end.
123. The 12-dimensional records are sliced at q4 = 0 and animated over
     temperature at T = 10, 20, 40, 80 across 4 frames.
124. The 9-dimensional vectors are projected onto (q2, q5, q7) and animated
     over pressure, ordered by increasing pressure, in 3 frames.
125. The animation of 4 snapshots at t = 0, 1, 2, 10 shows the system speeding
     up.
126. The vertices are listed in the order they were measured.
