# Acceptance sheet — primitive-binding-test-paper-v3.md

> **Do not upload this file to the Observatory.** It is read beside the
> page, never fed to it. Every row below names a shape, so a binder given
> this sheet reads it as a paper full of geometric statements and produces
> figures the paper never stated — the v2 preamble's mistake, larger.
> The file to upload is `primitive-binding-test-paper-v3.md`.

Generated 2026-09-28 from the binder in this worktree.
Compare it against the page line by line. A disagreement is a finding,
whichever side is wrong.

## The line the page must show

```
SOURCE PRIMITIVES  27 DRAWN · 6 PLACED · 36 NOT BUILDABLE
OF THOSE  6 CONTRADICTION · 13 INCOMPLETE · 11 SILENT · NOT A DEFECT · 5 THIS DICTIONARY · 1 NOT SETTLED
```

Entries reachable: **17 of 17** (sixteen dictionary entries and the 4D layer) — 05 CONE, 03 CUBOID, 07 CURVE, 04 CYLINDER, 02 ELLIPSOID, 14 ISOSURFACE, 09 MESH, 06 POINT_CLOUD, 17 POINT_STATE_4D, 16 REGION, 10 SOLID, 01 SPHERE, 13 STREAMLINE, 08 SURFACE, 15 TRAJECTORY, 11 VECTOR, 12 VECTOR_FIELD.

## Cards that must carry a figure

| # | Primitive | State | What the card reads |
| --- | --- | --- | --- |
| 1 | SPHERE | PLACED | radius = 2 · centre (10, 0, 3) |
| 2 | ELLIPSOID | PLACED | a = 3 · b = 2 · c = 1 · centre (0, 6, 0) |
| 3 | CUBOID | PLACED | a = 4 · b = 2 · c = 1 · centre (-6, 0, 0) |
| 4 | CYLINDER | PLACED | radius = 1 · height = 5 · centre (0, -6, 0) |
| 5 | CONE | PLACED | radius = 1.5 · height = 4 · centre (6, 6, 2) · derived from base centre (6, 6, 0) |
| 6 | POINT_CLOUD | DATA · OWN FRAME | 9 points · 9 unique · rank 3 · columns x, y, z · frame WORLD · units unstated · own frame · not merged |
| 7 | CURVE | DATA · OWN FRAME | 4 ordered points · length 3.86 · OPEN · ordered by SOURCE_TEXT (declared in the sentence that lists the points) · range 0–3 · columns x, y, z · frame UNSTATED · units unstated · own frame · not merged |
| 8 | SURFACE | CENTRE STATED · OWN FRAME | TORUS · PARAMETRIC_SURFACE · majorRadius = 2 · minorRadius = 0.5 · centre (0, 0, 8) · orientability ORIENTABLE · closed · own frame · not merged |
| 9 | MESH | DATA · OWN FRAME | 4 vertices · 4 faces · 6 edges · area 2.366 · boundary edges 0 · non-manifold 0 · orientation ORIENTATION_CONSISTENT · watertight WATERTIGHT · χ = 2 · measured from the faces · not read from the text… |
| 10 | SOLID | CENTRE STATED · OWN FRAME | BALL · IMPLICIT_SOLID · radius = 2 · centre (0, 0, 12) · volume 33.51 · EXACT_ANALYTIC_VOLUME · of BALL (analytic) · centroid (0, 0, 12) · own frame · not merged |
| 11 | SOLID | CENTRE STATED · OWN FRAME | SHELL · IMPLICIT_SOLID · radius = 2 · innerRadius = 1 · centre (0, 12, 0) · volume 29.322 · EXACT_ANALYTIC_VOLUME · of SHELL (analytic) · centroid (0, 12, 0) · own frame · not merged |
| 12 | VECTOR | PLACED | bound vector (1, 2, 3) · components in the WORLD frame · applied at (0, 0, 0) · magnitude 3.742 · physical dimension not declared |
| 13 | VECTOR_FIELD | LOCAL FRAME | RIGID_ROTATION · ANALYTIC_DOMAIN · as the source writes it: U(x, y, z) = (−y, x, 0) · on -2, -2, -2 … 2, 2, 2 · ANALYTIC_DIVERGENCE and ANALYTIC_CURL NOT_IMPLEMENTED_IN_V1 · no interpolation declared… |
| 14 | STREAMLINE | LOCAL FRAME | 401 points · arc length 19.998 · seeded at (1, 0, 0) · FORWARD · of RIGID_ROTATION · field values ANALYTIC · RK4 · step 0.05 · at most 400 steps · ended MAX_STEPS_REACHED · no interpolation needed · … |
| 15 | ISOSURFACE | LOCAL FRAME | 1238 vertices · 2472 faces · SUM_OF_SQUARES at isovalue 1 · as the source writes it: x² + y² + z² · grid 20 × 20 × 20 · values ANALYTIC · comparison ABOVE · ambiguity DIAGONAL_0_7 · declared by this … |
| 16 | TRAJECTORY | LOCAL FRAME | 129 samples · t from 0 to 6.283 seconds · as the source writes it: (cos t, sin t, 0) · EQUATION_SOLVED · the closed form is the trajectory; the samples below are one representation of it · frame WORL… |
| 17 | REGION | CENTRE STATED · OWN FRAME | SHELL_REGION · ANALYTIC_PREDICATE · centred at (0, 0, 0) · interior side NEGATIVE · declared by the source · boundary EXCLUDED · DERIVED_BOUNDARY · ambient 3D · region 3D · boundary 2D · regularity S… |
| 18 | MESH | DATA · OWN FRAME | 4 vertices · 3 faces · 6 edges · area 1.5 · boundary edges 3 · non-manifold 0 · orientation ORIENTATION_CONSISTENT · watertight NOT_WATERTIGHT · χ = 1 · measured from the faces · not read from the te… |
| 19 | POINT_STATE_4D | LOCAL FRAME | FOUR_COORDINATE_STATE · q1 = 1 · q2 = 2 · q3 = 3 · q4 = 4 · role UNKNOWN · present, not on an axis · the source does not say what the fourth coordinate means, and this picture does not decide · four … |
| 20 | POINT_STATE_4D | LOCAL FRAME | FOUR_COORDINATE_STATE · q1 = 1 m · q2 = 2 m · q3 = 3 m · q4 = 300 K · role UNKNOWN · present, not on an axis · the source does not say what the fourth coordinate means, and this picture does not deci… |
| 21 | CYLINDER | LOCAL FRAME | radius = 0.5 · height = 3 · centre not stated · local frame |
| 22 | SPHERE | LOCAL FRAME | radius = 0.8 · centre not stated · local frame |
| 23 | CONE | LOCAL FRAME | radius = 1 · height = 2 · centre not stated · local frame |
| 24 | CURVE | DATA · OWN FRAME | 3 ordered points · length 2 · OPEN · columns x, y, z · frame UNSTATED · units unstated · own frame · not merged |
| 25 | VECTOR | LOCAL FRAME | free vector (0, 0, 4) · components in the WORLD frame · no point of application · the tail drawn at the origin is the picture's choice · magnitude 4 · physical dimension not declared |
| 26 | SURFACE | CENTRE STATED · OWN FRAME | MOBIUS · PARAMETRIC_SURFACE · radius = 1 · halfWidth = 0.3 · centre (0, 0, -8) · orientability NON_ORIENTABLE · has a boundary · own frame · not merged |
| 27 | REGION | CENTRE STATED · OWN FRAME | SHELL_REGION · ANALYTIC_PREDICATE · centred at (0, 0, -4) · interior side NEGATIVE · declared by the source · boundary EXCLUDED · DERIVED_BOUNDARY · ambient 3D · region 3D · boundary 2D · regularity … |

## Cards that must carry no figure

Orange is not a missing drawing. Each of these was seen, and refused for
its own reason; a figure here would mean the system invented one.

Each is grouped by whose finding it is. The first two groups are things to
take back to the author. The third is not a defect at all — prose names a
cylindrical domain without measuring it every day. The fourth is ours.
The fifth blames nobody: the reading came up short of what the source
declared, and until extraction can prove it consumed the whole statement,
the loss is as likely ours as the paper's.

### THE SOURCE CONTRADICTS ITSELF — 6

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 30 | SPHERE | CONFLICTING_PARAMETERS | radius 2 and diameter 5 disagree |
| 31 | CYLINDER | INVALID_PARAMETERS | cylinder radius must be finite and greater than zero |
| 33 | POINT_CLOUD | CONFLICTING_PARAMETERS | the source claims 3 points and writes 4; a coordinate cannot be invented, so the text holds more than it declares |
| 42 | MESH | INVALID_PARAMETERS | face 0 indexes a vertex that does not exist: 0, 1, 9 |
| 56 | REGION | CONFLICTING_PARAMETERS | the shell's inner radius 3 is not less than its outer radius 2 |
| 58 | POINT_STATE_4D | CONFLICTING_PARAMETERS | a Euclidean ℝ⁴ point needs one unit across all four coordinates; the source writes m, m, m, K and claims ℝ⁴ · 2 mentions |

### THE SOURCE IS MISSING A PARAMETER — 13

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 29 | ELLIPSOID | INCOMPLETE_PARAMETERS | only a, b stated |
| 34 | CURVE | INCOMPLETE_PARAMETERS | one point is written; a curve needs at least two, in order |
| 36 | STREAMLINE | INCOMPLETE_PARAMETERS | the field is discrete and no reconstruction is declared; between the samples the field says nothing, and an integral curve cannot be drawn through what is not … · 2 mentions |
| 40 | VECTOR | INCOMPLETE_PARAMETERS | three numbers are components in a basis, not a vector — the source does not say which frame they are written in |
| 41 | MESH | INCOMPLETE_PARAMETERS | 3 vertices are written and no face is; a vertex list is a point set, not a mesh |
| 45 | SURFACE | INCOMPLETE_PARAMETERS | a torus needs both radii; the source gives only the major |
| 48 | SOLID | INCOMPLETE_PARAMETERS | a shell needs both an outer and an inner radius |
| 50 | VECTOR_FIELD | INCOMPLETE_PARAMETERS | a field needs the region it is defined on; the source states the formula and not the domain |
| 51 | STREAMLINE | UNRESOLVED_REFERENCE | the field V is named here and is not bound anywhere in this source |
| 53 | ISOSURFACE | INCOMPLETE_PARAMETERS | an isosurface needs its isovalue; without one the surface is not identified, and a value chosen here would be this picture's level, not the paper's |
| 54 | TRAJECTORY | INCOMPLETE_PARAMETERS | physical time must carry a unit; a bare number is a curve parameter, which is entry 07 — this source states neither a unit nor that its parameter is time |
| 57 | REGION | INCOMPLETE_PARAMETERS | f = 0 is a level set; which side is the interior is a declaration, and f < 0 is a common convention rather than a universal one — this source does not make it · 2 mentions |
| 59 | POINT_STATE_4D | INCOMPLETE_PARAMETERS | a four-coordinate state is named and no coordinate values are written for it |

### THE SOURCE GIVES NO NUMBERS · NOT A DEFECT — 11

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 28 | CYLINDER | PARAMETERS_NOT_IN_SOURCE |  |
| 32 | POINT_CLOUD | PARAMETERS_NOT_IN_SOURCE | 500 points are claimed, but the single coordinate written reads as a location, not a list of points |
| 35 | TRAJECTORY | PARAMETERS_NOT_IN_SOURCE | a trajectory is named and no r(t) is written for it |
| 37 | ISOSURFACE | PARAMETERS_NOT_IN_SOURCE | an isosurface is named and no scalar field is written for it |
| 38 | REGION | PARAMETERS_NOT_IN_SOURCE | a region is named and the set it stands for is not written in a form this binder carries · 2 mentions |
| 39 | VECTOR | PARAMETERS_NOT_IN_SOURCE | the vector is named but its components are not written in the source |
| 44 | SURFACE | PARAMETERS_NOT_IN_SOURCE | a surface is named but the source does not say which surface it is · 3 mentions |
| 47 | SOLID | PARAMETERS_NOT_IN_SOURCE | the grid is stated and the occupancy is not; a sampled volume is its values, and a grid without them is a container |
| 60 | CONE | PARAMETERS_NOT_IN_SOURCE |  · 3 mentions |
| 62 | SPHERE | PARAMETERS_NOT_IN_SOURCE |  |
| 63 | MESH | PARAMETERS_NOT_IN_SOURCE | the mesh is named but no vertex is written in the source |

### THIS DICTIONARY DOES NOT CARRY IT · OURS TO FIX — 5

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 43 | SURFACE | REPRESENTATION_NOT_IN_DICTIONARY | a general graph z = f(x, y) is not one of entry 08's families (plane patch, sphere, cylinder, torus, Möbius, implicit sphere, implicit cone) |
| 49 | VECTOR_FIELD | REPRESENTATION_NOT_IN_DICTIONARY | (sin x, cos y, z²) is not one of the forms this binder carries (RIGID_ROTATION, RADIAL, UNIFORM_Z); a formula is never compiled from the source's own text |
| 52 | ISOSURFACE | REPRESENTATION_NOT_IN_DICTIONARY | sin x + cos y is not one of the scalar forms this binder carries (SUM_OF_SQUARES); a formula is never compiled from the source's own text |
| 55 | TRAJECTORY | REPRESENTATION_NOT_IN_DICTIONARY | (t, t², 0) is not one of the trajectory forms this binder carries (UNIT_CIRCLE); a formula is never compiled from the source's own text |
| 61 | SPHERE | DIMENSION_MISMATCH | three-sphere is 3-dimensional in ℝ^4; this dictionary draws spheres in ℝ³ · ND_PROJECTION_REQUIRED · 2 mentions |

### NOT SETTLED · THE READING MAY BE SHORT, NOT THE SOURCE — 1

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 46 | POINT_CLOUD | EXTRACTION_SHORT_OF_DECLARED | 9 points are declared and 4 were read; whether the rest are absent from the source or were missed here is not settled, so neither side is blamed |


## What no card can tell you

An entry the binder cannot see produces no card at all — not an orange one.
Absence from both tables above is the open gap, and it is the only part of
this sheet you cannot check by looking at the page.

Every entry produces a card — the sixteen of the dictionary and 17, the 4D layer. Nothing in the paper is unseen.

## What this sheet does not settle

Whether the drawings are right. The nine-point cloud must look like the
corners of a cube with one point at its centre; the bound vector must be an
arrow leaving its stated point of application. No count proves either.
