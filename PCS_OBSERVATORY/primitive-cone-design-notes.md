# 05 Cone — design notes before building

Status: **IN BUILD** — Cylinder frozen 2026-09-22; Cone opened. The build order held Cone until 04 Cylinder was frozen
by human visual acceptance (`orderViolations()` in pcs-primitive-registry.js).

Sources: the author's reference sheets for 01–04; a GPT consultation on
2026-09-21 (schematic + text), reviewed here. Where the schematic and the text
disagree, the decisions below are what the implementation follows.

## Decisions

**Reference points — three roles, never synonyms.**

| symbol | role | position (axis +z) | provenance when derived |
|---|---|---|---|
| `C` | canonical centre = midpoint of the axis segment | `(cx, cy, cz)` | — |
| `B` | base centre | `C − (0, 0, h/2)` | `DERIVED` |
| `V` | vertex (apex) | `C + (0, 0, h/2)` | `DERIVED` |

`C` as axial midpoint matches Cylinder, so every primitive's `center` is the
centre of its own canonical frame. The schematic's parameter table said
"centre, usually the base centre"; that line is wrong and is not followed —
its drawing, with `C` on the axis midpoint, is right.

**Normals: geometry singularity ≠ visibility boundary.**

- Unique normal: every lateral point except the vertex (including the two
  silhouette generators), every base-disk interior point (`−z`).
- Refused: the vertex `V`; the base rim circle.
- The silhouette generators satisfy `n·v = 0`. They are the apparent contour —
  a visibility boundary, not a normal singularity. The schematic marked them
  "normal not unique"; that is wrong and is not followed. This is a test
  invariant.

**Visibility.** The lateral normal is constant along each generator, so a
generator is visible or not as a whole, as on the cylinder. Special cases to
test: camera above the vertex (lateral wholly visible, base hidden), camera
below the base (base visible, lateral hidden when the eye is inside the
cone's downward extension), the silhouette solved in closed form.

## Acceptance gates (from the schematic, adjusted)

G1 geometry (r > 0, h > 0; V, B, C placed as above) · G2 parameter control ·
G3 visibility of vertex, rim, both silhouette generators, camera above / below ·
G4 normals refused at V and on the rim only · G5 sections (XY circle of radius
r(1/2 − z/h), XZ / YZ triangles), V = πr²h/3, S = πr(r + √(r² + h²)) ·
G6 extreme proportions (h ≫ r, r ≫ h) · G7 consistency with Sphere…Cylinder ·
G8 human visual acceptance from above, below, side, oblique ·
G9 tests, edge cases, error handling.

## Binding layer — next, in this order

1. **Units and normalisation.** mm / cm / m / km, mixed units in one sentence,
   the original value kept as provenance. No unit → never assume SI.
2. **Geometric phrasing.** "base radius", "apex at (…)", "base centered at
   (…)", "axis along z". Reference points get semantic roles (`C`, `B`, `V`),
   never all stuffed into `center`.
3. **Orientation.** "axis parallel to x", "oriented along (1, 2, 3)" →
   canonical axis unit vector → rigid transform in the renderer.
4. **Relations between shapes.** concentric, coaxial, inside, tangent,
   "centered at the apex of the cone" → dependency graph; a position obtained
   this way is `DERIVED PLACEMENT`, never shown as stated.
5. **Contradiction gate across shapes.** Fail closed, as the single-shape gate
   already does.

Rule to carry into the binding: `EXPLICIT ≠ DERIVED`. And "centered at (…)"
with no qualifier, in an external paper, is `AMBIGUOUS_REFERENCE_POINT` for a
cone — not silently read as `C` or `B`.
