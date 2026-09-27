# Acceptance sheet — primitive-binding-test-paper-v3.md

> **Do not upload this file to the Observatory.** It is read beside the
> page, never fed to it. Every row below names a shape, so a binder given
> this sheet reads it as a paper full of geometric statements and produces
> figures the paper never stated — the v2 preamble's mistake, larger.
> The file to upload is `primitive-binding-test-paper-v3.md`.

Generated 2026-09-27 from the binder in this worktree.
Compare it against the page line by line. A disagreement is a finding,
whichever side is wrong.

## The line the page must show

```
SOURCE PRIMITIVES  17 DRAWN · 6 PLACED · 19 NOT BUILDABLE
OF THOSE  4 CONTRADICTION · 5 INCOMPLETE · 7 SILENT · NOT A DEFECT · 2 THIS DICTIONARY · 1 NOT SETTLED
```

Entries reachable: **10 of 16** — 05 CONE, 03 CUBOID, 07 CURVE, 04 CYLINDER, 02 ELLIPSOID, 09 MESH, 06 POINT_CLOUD, 01 SPHERE, 08 SURFACE, 11 VECTOR.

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
| 10 | VECTOR | PLACED | bound vector (1, 2, 3) · components in the WORLD frame · applied at (0, 0, 0) · magnitude 3.742 · physical dimension not declared |
| 11 | MESH | DATA · OWN FRAME | 4 vertices · 3 faces · 6 edges · area 1.5 · boundary edges 3 · non-manifold 0 · orientation ORIENTATION_CONSISTENT · watertight NOT_WATERTIGHT · χ = 1 · measured from the faces · not read from the te… |
| 12 | CYLINDER | LOCAL FRAME | radius = 0.5 · height = 3 · centre not stated · local frame |
| 13 | SPHERE | LOCAL FRAME | radius = 0.8 · centre not stated · local frame |
| 14 | CONE | LOCAL FRAME | radius = 1 · height = 2 · centre not stated · local frame |
| 15 | CURVE | DATA · OWN FRAME | 3 ordered points · length 2 · OPEN · columns x, y, z · frame UNSTATED · units unstated · own frame · not merged |
| 16 | VECTOR | LOCAL FRAME | free vector (0, 0, 4) · components in the WORLD frame · no point of application · the tail drawn at the origin is the picture's choice · magnitude 4 · physical dimension not declared |
| 17 | SURFACE | CENTRE STATED · OWN FRAME | MOBIUS · PARAMETRIC_SURFACE · radius = 1 · halfWidth = 0.3 · centre (0, 0, -8) · orientability NON_ORIENTABLE · has a boundary · own frame · not merged |

## Cards that must carry no figure

Orange is not a missing drawing. Each of these was seen, and refused for
its own reason; a figure here would mean the system invented one.

Each is grouped by whose finding it is. The first two groups are things to
take back to the author. The third is not a defect at all — prose names a
cylindrical domain without measuring it every day. The fourth is ours.
The fifth blames nobody: the reading came up short of what the source
declared, and until extraction can prove it consumed the whole statement,
the loss is as likely ours as the paper's.

### THE SOURCE CONTRADICTS ITSELF — 4

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 20 | SPHERE | CONFLICTING_PARAMETERS | radius 2 and diameter 5 disagree |
| 21 | CYLINDER | INVALID_PARAMETERS | cylinder radius must be finite and greater than zero |
| 23 | POINT_CLOUD | CONFLICTING_PARAMETERS | the source claims 3 points and writes 4; a coordinate cannot be invented, so the text holds more than it declares |
| 28 | MESH | INVALID_PARAMETERS | face 0 indexes a vertex that does not exist: 0, 1, 9 |

### THE SOURCE IS MISSING A PARAMETER — 5

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 19 | ELLIPSOID | INCOMPLETE_PARAMETERS | only a, b stated |
| 24 | CURVE | INCOMPLETE_PARAMETERS | one point is written; a curve needs at least two, in order |
| 26 | VECTOR | INCOMPLETE_PARAMETERS | three numbers are components in a basis, not a vector — the source does not say which frame they are written in |
| 27 | MESH | INCOMPLETE_PARAMETERS | 3 vertices are written and no face is; a vertex list is a point set, not a mesh |
| 31 | SURFACE | INCOMPLETE_PARAMETERS | a torus needs both radii; the source gives only the major |

### THE SOURCE GIVES NO NUMBERS · NOT A DEFECT — 7

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 18 | CYLINDER | PARAMETERS_NOT_IN_SOURCE |  |
| 22 | POINT_CLOUD | PARAMETERS_NOT_IN_SOURCE | 500 points are claimed, but the single coordinate written reads as a location, not a list of points |
| 25 | VECTOR | PARAMETERS_NOT_IN_SOURCE | the vector is named but its components are not written in the source |
| 30 | SURFACE | PARAMETERS_NOT_IN_SOURCE | a surface is named but the source does not say which surface it is · 3 mentions |
| 33 | CONE | PARAMETERS_NOT_IN_SOURCE |  · 3 mentions |
| 35 | SPHERE | PARAMETERS_NOT_IN_SOURCE |  |
| 36 | MESH | PARAMETERS_NOT_IN_SOURCE | the mesh is named but no vertex is written in the source |

### THIS DICTIONARY DOES NOT CARRY IT · OURS TO FIX — 2

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 29 | SURFACE | REPRESENTATION_NOT_IN_DICTIONARY | a general graph z = f(x, y) is not one of entry 08's families (plane patch, sphere, cylinder, torus, Möbius, implicit sphere, implicit cone) |
| 34 | SPHERE | DIMENSION_MISMATCH | three-sphere is 3-dimensional in ℝ^4; this dictionary draws spheres in ℝ³ · ND_PROJECTION_REQUIRED · 2 mentions |

### NOT SETTLED · THE READING MAY BE SHORT, NOT THE SOURCE — 1

| # | Primitive | Reason | What the card reads |
| --- | --- | --- | --- |
| 32 | POINT_CLOUD | EXTRACTION_SHORT_OF_DECLARED | 9 points are declared and 4 were read; whether the rest are absent from the source or were missed here is not settled, so neither side is blamed |


## What no card can tell you

An entry the binder cannot see produces no card at all — not an orange one.
Absence from both tables above is the open gap, and it is the only part of
this sheet you cannot check by looking at the page.

- 10 Volume — stated in the paper, no card produced
- 12 Vector Field — stated in the paper, no card produced
- 13 Streamline — stated in the paper, no card produced
- 14 Isosurface — stated in the paper, no card produced
- 15 Trajectory — stated in the paper, no card produced
- 16 Boundary/Region — stated in the paper, no card produced
- 17 4D Point/State — stated in the paper, no card produced

## What this sheet does not settle

Whether the drawings are right. The nine-point cloud must look like the
corners of a cube with one point at its centre; the bound vector must be an
arrow leaving its stated point of application. No count proves either.
