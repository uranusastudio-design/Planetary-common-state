# Laniakea Renderer Audit

## Scope and finding

**Backbone:** Observation Registry → normalized astronomical assets → display representation → Observatory UI. No PCS residual calculation is involved.

Root cause of the former near-spherical appearance is a combination of renderer radial compression, a CF2 observer-window selection envelope, missing basin-layer visibility, old camera clipping, and point saturation. The source Supergalactic coordinates were not normalized to one fixed radius, but `phase4-coordinates.js` mapped radius as `base × log10(1+r)` in exhibition mode. CF2 source median/max radii of 51.52/79.80 Mpc became 154.83/171.67 million scene units: a source ratio of 1.55 became 1.11.

## Current source stack

| Layer | Source | Release | Snapshot | Source rows | Runtime |
|---|---|---|---|---:|---:|
| Catalog groups | Cosmicflows-2, VizieR J/AJ/146/86 table 2 | Tully et al. 2013 | 2026-08-09 | 5,224 | 2,387 positive-distance groups ≤80 Mpc |
| Radial peculiar velocity | CF2 group fields | same | 2026-08-09 | 2,387 eligible | 600 deterministic largest-|vpec| vectors |
| Basin | CF4 ungrouped BoA FITS | Dupuy & Courtois 2023 | 2026-08-29 | 4,079 Laniakea voxels | 490 deterministic surface-voxel samples |

CF2 remains CF2. The CF4 watershed is a separate `WATERSHED RECONSTRUCTION` layer; it is not relabeled as a CF2 product.

## Frames and transforms

- CF2: source-published Supergalactic longitude/latitude and weighted measured distance in Mpc; observer origin; H0=74.4 km/s/Mpc only for the source peculiar-velocity convention.
- CF4 basin: Cartesian Supergalactic grid in Mpc/h, 7.8125 Mpc/h voxels, `h=0.746` used explicitly only to overlay it in the Mpc display frame.
- Runtime: source XYZ is retained. Laniakea exhibition mapping is now linear at 2.25×10^6 scene units/Mpc; directions and radial ratios are invariant.

## Repair

- Removed logarithmic radial compression for the Laniakea domain.
- Added the existing CF4 source-voxel basin as a separate batched point collection.
- CF2 catalog, CF4 basin, and radial velocity use distinct IDs/colors/fidelity.
- Default: CF2 groups + CF4 basin; velocity off.
- Camera and clipping now frame the basin extent instead of only the 80 Mpc CF2 sampling window.

No synthetic galaxies, interpolated filaments, rigid illustrative boundary, or new catalog was added.

## Validation

- 50 deterministic CF2 records preserve one linear scale and exact direction.
- 2,387 catalog points, 490 basin samples, 600 optional velocity vectors.
- 10-cycle acceptance: Viewer 1, Canvas 1, primitive/data-source growth 0.
- UGC00763 search/card preserves 11.32 Mpc, CF2 provenance, and peculiar velocity.
- Remaining limitation: CF2 vectors are radial line-of-sight peculiar velocities, not a full 3D flow reconstruction.

**Status: STRUCTURE SEMANTICS REPAIRED — HUMAN SCIENTIFIC REVIEW PENDING.**
