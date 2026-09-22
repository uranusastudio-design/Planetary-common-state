# Connecting research figures to the Research Workspace — notes

2026-09-22. Status: the pipeline exists; most figure families are not yet
connected. This file records where things stand and how to connect the rest.

## What already works

Upload → `buildUnifiedProductionGraph` → binding → routing → Model Space.
Anything that cannot be drawn says why: `NOT BUILDABLE` (with a binding
reason), `NOT_RENDERABLE_FROM_SOURCE`, `UNRESOLVED_COORDINATE_SYSTEM`.
Primitives 01–05 are frozen and bound from source sentences; 06 Point Cloud
is PASS, its CSV binding not yet in the Workspace.

## Two real papers, tested 2026-09-22

**Millennium_V3.0_EN** (122 pages). Primary representation `VECTOR_FIELD`,
dimensionality 3D, yet the 3D renderer profile has 0 dimensions: only four
2D structural figures are drawn. What its text actually needs:

| chapter | geometry | needs | status |
|---|---|---|---|
| Poincaré | S³, Ricci flow | nD projection (S³ lives in ℝ⁴) + time | roadmap stage 3 |
| Navier–Stokes | velocity field on ℝ³ / T³ | 12 vector field, 13 streamlines | not started |
| Yang–Mills | gauge curvature on ℝ⁴ | nD projection, tensors | stages 3–4 |
| Riemann | critical line, zeros | 2D complex plane | available |
| Birch–Swinnerton-Dyer | elliptic curves | 07 curve | next |
| Hodge, P vs NP | varieties, complexity | abstract representation | stage 4 |

Binding defect found here and fixed on 2026-09-22: "homeomorphic to the
three-sphere S³" was read as the 3D sphere primitive and refused as
`PARAMETERS_NOT_IN_SOURCE`. The refusal was right, the reason wrong — S³ is a
3-manifold in ℝ⁴, not the 2-sphere in ℝ³ — and it now reads as
`DIMENSION_MISMATCH · ND_PROJECTION_REQUIRED`.

**PCS_CommonState_UnifiedField_v1.5_EN.** Its 3D material — the Local Cosmic
Web boundary samples, in Supergalactic Cartesian coordinates with a stated
scale — is inside a figure image; the text carries no values, so nothing is
drawn (`DATA_RENDER 0`). §6 (event time, propagation path Γᵢ) is 3D + t:
curves (07) and nD projection.

## Principles

- Connect one frozen piece at a time; do not wait for everything to be drawn.
- Act only where PCS needs the figure and its provenance suffices; a figure
  with no natural destination is left where it is.
- Deep Space is another session's lane. This lane builds the entry point
  (CSV / point-cloud binding with coordinate-system and provenance checks);
  which Deep Space figures enter is decided there or by the author.
- A value is never read back out of a picture. A paper's figure is matched to
  a dataset that already exists, or it stays undrawn.

## Consultation (GPT, 2026-09-22) — agreed

**Once a primitive is frozen, open its binding at once.** Do not wait for all
sixteen: real data tests the data model early. Four kinds of contamination
to guard against:

1. *Across lanes.* Deep Space → artifact/data contract → Workspace adapter →
   Model Space. The Workspace never imports Deep Space internals and never
   edits its renderers.
2. *Of meaning.* A frozen Point Cloud means PCS can represent {(x, y, z)}; it
   does not mean "cosmic web = point cloud". The source must say which
   representation it hands over.
3. *Of dimension.* S² ⊂ ℝ³ and S³ ⊂ ℝ⁴ are different objects. S³ must refuse
   as `DIMENSION_MISMATCH → requires nD projection`, not "radius missing". A
   correct refusal is part of the pipeline.
4. *Of source.* A raster figure, a screenshot, an SVG path, a CSV and a raw
   simulation output are different source levels and are never merged.

### Scientific Artifact Contract — minimum for a figure from another lane

`artifact_id`, `artifact_version`, `representation_type` (a geometric type —
POINT_CLOUD, CURVE, VECTOR_FIELD, STREAMLINES, ND_PROJECTION — never a
scientific label like COSMIC_WEB), `intrinsic_dimension` and
`ambient_dimension` (a sphere 2 in 3; S³ 3 in 4; a curve 1 in 3), a named
`coordinate_system` (supergalactic, galactic, ICRF, simulation frame…),
units, `data_source` pointing at the data (not the PNG), `transform_history`
(normalisation, rotation, projection, crop, filter, epoch alignment),
`preview_reference`, `provenance`, `validation_status`.

The test: a figure that can only say "I look like this" does not qualify.
It must say from what data, in what coordinate system, through what
transforms it became this representation — traceable back along

    DATASET → TRANSFORM → GEOMETRIC REPRESENTATION → RENDERER → FIGURE

### A figure in a PDF

A PDF figure yields at most a `FIGURE_REFERENCE` (caption, number, page). It
is matched to an existing dataset through its provenance, never read back
into numbers. A match compares identity fields — dataset / source, coordinate
frame, epoch / version, selection / filter, scale / range, object / sample
definition:

- all agree → `MATCHED_EXISTING_ARTIFACT`
- only "looks like the same figure" → `POSSIBLE_ARTIFACT_MATCH`, not a match
- nothing traceable → `SOURCE_DATASET_UNRESOLVED`

The picture keeps its value as visual evidence of what the author showed; it
is never a numerical source. Governing principle for the Workspace:
*a picture can show what the author presented; only data decides what PCS can
reconstruct.*

    PAPER / DATASET / ARTIFACT
            ↓
    EVIDENCE + BINDING   source role · units · dimensions · coordinates ·
            ↓            topology · provenance · conflicts
    REPRESENTATION       Point Cloud · Curve · Vector Field · Streamlines · nD Projection …
            ↓
    MODEL SPACE          render only what the evidence supports

### Order of work

1. ~~Fix the dimension model~~ **done 2026-09-22**: every primitive spec now
   carries `dimensions: { intrinsic, ambient }` (sphere and ellipsoid 2 in 3;
   cuboid, cylinder and cone 3 in 3; point cloud 0 in 3), and the binding
   refuses a higher-dimensional name — three-sphere / S³ / S^n / hypersphere /
   三維球面 — as `DIMENSION_MISMATCH` saying "3-dimensional in ℝ^4 ·
   ND_PROJECTION_REQUIRED". S² in ℝ³ still binds as this dictionary's sphere.
2. ~~Connect 06~~ **done 2026-09-22** (pcs-point-cloud-binding.js): an uploaded
   CSV, or a table in a paper's text whose columns name coordinates (x, y, z;
   SGX, SGY, SGZ → supergalactic), becomes a Point Cloud shown in its own frame,
   never merged. Held, not drawn: longitude/latitude →
   UNRESOLVED_COORDINATE_SYSTEM; x, y, z in different units →
   UNITS_INCONSISTENT; a non-finite coordinate → INVALID_ROWS_PRESENT with the
   counts; no coordinate columns → NO_COORDINATE_COLUMNS. Duplicates kept; row
   order not used. Found on the way: an uploaded CSV model had never produced a
   dataset at all — its content lives in `rawData`, which the table extractor
   does not read; the binding reads it directly.
3. ~~Build and freeze 07~~ **done 2026-09-23**. The same CSV adapter gained:
   explicit order (`order_by` in a contract, upload metadata or the CSV's
   `# order_by:` line) → Curve; a time column → still Curve geometry with the
   time recorded (a trajectory is a later, semantic representation). No
   declaration → Point Cloud, as before.
4. Write the Scientific Artifact Contract and connect one Deep Space artifact
   — the Local Cosmic Web — as the integration specimen; the other lane hands
   over a contract only. **Validator and source resolver done 2026-09-22**
   (scientific-artifact-contract.md, pcs-scientific-artifact-contract.js),
   tested with TEST_FIXTURE contracts only; the real specimen waits for the
   Deep Space lane to hand over its first contract.
5. After 07: 12 Vector Field and 13 Streamlines, then nD projection.
