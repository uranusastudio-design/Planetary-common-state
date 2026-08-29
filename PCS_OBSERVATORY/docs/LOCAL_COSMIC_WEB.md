# Local Cosmic Web / 本地宇宙網

Status: ready for human visual and scientific acceptance; not frozen.

## Purpose and scale position

This is the intermediate Deep Space scale `Laniakea → Local Cosmic Web → Cosmic Web → Observable Universe`. It keeps the accepted CF2 Laniakea and SDSS/BOSS Cosmic Web implementations unchanged. Laniakea appears here as one CF4 watershed among Apus, Hercules, Lepus, Perseus–Pisces, and Shapley.

## Data and scientific meaning

CF4 direct distances, group records, peculiar velocities, the published 128³ attraction/repulsion basin grids, the grouped 64³ velocity reconstruction, and 2MRS redshift context are normalized by `scripts/deep-space/sync-local-cosmic-web.mjs`. Redshift, direct distance, redshift-context distance, and peculiar velocity remain separate fields.

Watershed contours are deterministic samples of published 7.8125 Mpc/h source voxels. They are observation-derived velocity-field reconstructions, not rigid bodies or precise physical shells. Velocity arrows describe the reconstructed field, not future galaxy trajectories. Repellers are field features and remain distinct from voids.

South Pole Wall, the CfA/Coma Great Wall, Norma–Pavo–Indus, Local Void, Sculptor Void, and Boötes Void are typed separately. Where no validated machine-readable boundary is deployed, the UI shows only a sourced reference anchor and explicitly reports the missing geometry.

## Coverage, unknowns, and fidelity

CF4 is approximately uniform to 8,000 km/s, with anisotropic 6dF and SDSS fundamental-plane extensions. 2MRS is flux-limited and excludes the Galactic Zone of Avoidance according to its published latitude cuts. No-data, extinction-obscured, selection-limited, and weakly constrained regions stay `UNKNOWN / UNOBSERVED`; PCS does not mirror or procedurally fill galaxies.

Fidelity is record-specific: spectroscopic observation, distance-indicator derived, catalog-derived, peculiar-velocity derived, watershed reconstruction, void/filament reconstruction, representative reference, or unknown.

## Runtime architecture

The layer reuses the one Cesium Viewer, shared camera history, search, and Object Card. Deterministic catalog samples are precomputed. Close LOD shows catalog galaxies; medium emphasizes groups/clusters; wide emphasizes watersheds, walls/void context, and velocity reconstruction. LOD updates occur on camera `moveEnd`; the per-frame camera path does not scan the full catalog.

## Update pipeline

`SOURCE → FETCH → RAW ARCHIVE → NORMALIZE → CROSS-MATCH → VALIDATE → SCIENTIFIC CLASSIFICATION → DIFF → HUMAN REVIEW → PROMOTE → RUNTIME`

Raw checksums and versions live in `source-contract.json`; normalized output is separate. A new release must pass count/checksum, missing-value, coordinate, identity, survey-coverage, deterministic LOD, runtime-resource, visual, and scientific review before promotion.

## Known limitations

- CF4 watershed resolution and survey anisotropy limit boundary precision.
- Wall and named void geometry is not invented when no validated machine-readable boundary is available.
- 2MRS positions derived from `cz/H0` are labeled display context, never direct distance.
- The current velocity display is a deterministic sparse sampling of the published grouped grid.
- The production-like SwiftShader run is functionally stable but slow (90-frame average 2.66 FPS, minimum observed 0.22 FPS); physical-GPU performance remains a human acceptance item and no broader performance claim is made.
- This layer is pending human visual and scientific acceptance and is not frozen.
