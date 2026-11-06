# LANIAKEA — BIDIRECTIONAL DATA / SEMANTICS AUDIT

## Distinct scientific layers

| Layer | Identity / count | Source | Fidelity | Viewer | Cartography |
|---|---:|---|---|---|---|
| CF4 Laniakea watershed | `pcs:watershed:laniakea`; 4,079 full voxels | `CF4_new_128-z008_BoA.fits`, label 1 | RECONSTRUCTED | Full voxel point layer | Production accepted 8/16/32/64 |
| CF2 context structure | `pcs:reconstructed-structure:laniakea-context` | Tully et al. 2014 / Cosmicflows-2 | OBSERVATION-BASED RECONSTRUCTION CONTEXT | Context record | Not the CF4 watershed master |
| CF2 groups | 5,224 source; 2,387 within PCS 80 Mpc context | Cosmicflows-2 | CATALOG OBSERVATION | 2,387 points | Not yet formalized as a separate Groups Map |
| CF2 peculiar velocity | 2,387 records; Viewer LOD displays top 600 by absolute velocity | Cosmicflows-2 | DERIVED MEASUREMENT | Arrow encoding exists | Not yet formalized as a Velocity Map |
| CF4 morphology diagnostics | centroid, covariance, PCA, extents | Derived from the same 4,079 voxels | CALCULATION RESULT / DEBUG ANALYSIS GUIDE | Forensic mode | Metadata only; not source geometry |

## CF4 full-voxel invariants

- Frame: Supergalactic Cartesian.
- Unit: Mpc/h.
- Grid: 128³, isotropic 7.8125 Mpc/h, center convention `(index + 0.5) × 7.8125 − 500`.
- Bounds: SGX `[-136.71875, 136.71875]`; SGY `[-152.34375, 42.96875]`; SGZ `[-50.78125, 183.59375]` Mpc/h.
- Centroid: `[-28.41631680559, -35.956844508458, 94.400243625889]` Mpc/h.
- PCA σ ratios: `1 : 0.667560892217 : 0.360417963982`.
- Sampling / smoothing / interpolation: NONE. Synthetic: 0.

## Semantic guard

`CF2 ≠ CF4`. CF2 catalog/group distances and radial peculiar-velocity context are not relabeled as CF4 basin voxels. PCA axes and centroids are calculations, not observations. The accepted watershed sequence remains unchanged.

## Remaining readiness

- Watershed multiview: PASS / production accepted.
- Groups Map: PARTIAL — source data exists; standalone Cartography specification and human review missing.
- Peculiar Velocity Map: PARTIAL — source-derived velocity exists; formal vector-scale/legend acceptance missing.
- Composite: BLOCKED until each evidence class remains visually and semantically separate.
- Neighboring watersheds: runtime boundary samples exist; full normalized voxel assets are not packaged except Laniakea.
