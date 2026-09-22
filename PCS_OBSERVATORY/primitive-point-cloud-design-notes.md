# 06 3D Point Cloud — design notes before building

Status: **NOT STARTED.** The build order holds it until 05 Cone is frozen by
human visual acceptance.

Source: a GPT consultation on 2026-09-22 (text + schematic), reviewed here.
Where this file and the schematic disagree, this file is what the
implementation follows.

## The change of kind

Entries 1–5 are solids with a boundary. A point cloud is a finite set of
positions and nothing else: no surface, no inside or outside, no volume, no
normal. None of the earlier primitives' surface assumptions carry over.

    P = { p_i }, i = 1…N,   p_i = (x_i, y_i, z_i) ∈ ℝ³

A point may carry attributes (value, label, id, confidence). They are data
the renderer may colour by; a column named "temperature" or "rain" gives the
primitive no physical meaning.

## Inputs and degenerate cases

| case | result |
|---|---|
| N = 0 | NOT BUILDABLE |
| N = 1, or all points equal | valid, rank 0 |
| collinear | valid, rank 1 |
| coplanar | valid, rank 2 |
| general | valid, rank 3 |
| NaN / ±Inf in x, y, z | INVALID_ROWS_PRESENT, counted and shown (e.g. 998 valid / 2 invalid); excluding them is an explicit step, never done silently |
| duplicate positions | kept — two rows at one position can be two observations |

Three counts are kept apart: rows ≠ unique positions ≠ pixels drawn.

Rank is measured from the covariance eigenvalues against a tolerance
relative to the cloud's extent, not by exact zero tests.

## Derived geometry — statistics, not surface

Centroid, axis-aligned bounds, covariance Σ = (1/N) Σ (p_i − C)(p_i − C)ᵀ
(population form, stated), eigenvalues and principal axes.

**PCA degeneracy gate:** when eigenvalues coincide (within tolerance) the
eigenvectors in that eigenspace are not unique, and no single principal
direction is claimed — the same rule as a normal refused where it is not
unique. The covariance ellipsoid is derived statistical geometry, drawn as
such, never as the cloud's surface.

## Rendering is not geometry

- A mathematical point has no area and hides nothing. A drawn marker has
  area and can overlap or be depth-tested behind another. The schematic's
  "points are not occluded" is corrected to exactly this split.
- Point size, opacity and colour never change x, y, z.
- "Dense" on screen is visual concentration. Density as a quantity needs a
  stated estimator (kNN, fixed radius) and is out of scope for v1.0.
- RAW COORDINATES → VIEW TRANSFORM → SCREEN. Fit-to-view changes only the
  view; the raw points are kept unchanged.

## Acceptance gates

1. Input: an N×3 array of finite numbers.
2. Identity: duplicates never disappear.
3. Degeneracy: rank 0, 1, 2, 3 all draw; none crashes or is refused.
4. No surface: no normal, volume or inside/outside is produced.
5. Projection: XY / XZ / YZ are orthographic projections of the raw points.
6. Statistics: centroid, bounds, covariance and eigenvalues match an
   independent reference computation.
7. PCA degeneracy: repeated eigenvalues claim no unique axis.
8. Render separation: size, opacity and colour leave x, y, z unchanged.
9. Camera: views change the projection only.
10. Mutations caught: silent deduplication, point size written into
    geometry, per-point normals, PCA on screen coordinates, refusing
    rank < 3.

Core invariant: *a rendered point has area; a mathematical point does not.*

## Binding from uploaded data

    CSV → column schema → coordinate binding → validation → point set

A CSV is not assumed to be a point cloud. Coordinates bind only by:

1. explicit column names x, y, z (any case);
2. a source sentence naming the columns ("columns 2–4 give x, y, z");
3. an explicit mapping by the reader.

Refused or held:

- fewer than three confirmable coordinate columns → NOT BUILDABLE;
- longitude / latitude / altitude → UNRESOLVED_COORDINATE_SYSTEM — angles
  and a length are not Cartesian x, y, z without a stated reference frame;
- mixed units across coordinate columns (x_cm, z_m) → held out of any shared
  metric scene until unit normalisation exists;
- two clouds are never merged on matching column names alone: the same
  names do not imply the same coordinate system.

## Open decision for the author — units

The consultation recommends against the rule proposed earlier ("one length
unit in a sentence → the coordinates use it"). Its alternative: store
value + unit + coordinate role + provenance separately now, and canonicalise
later in one place. Not decided; the author chooses.
