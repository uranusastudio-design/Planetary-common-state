# Local Cosmic Web Renderer Audit

## Sources and exact counts

Snapshot retrieved 2026-08-29.

| Dataset | Source | Raw | Accepted | Runtime sample |
|---|---|---:|---:|---:|
| CF4 galaxies | Tully et al. 2023, J/ApJ/944/94 table 2 | 55,877 | 55,877 | 6,643 |
| CF4 groups | J/ApJ/944/94 table 4 | 38,053 | 38,053 | 7,924 |
| 2MRS | Huchra et al. 2012 table 3 | 44,599 | 43,533 | 4,361 |
| CF4 velocity grid | grouped CF4 FITS | source grid | source grid | 512 vectors |
| CF4 BoA | ungrouped watershed FITS | 2,097,152 voxels | all retained | six basin surfaces |
| CF4 BoR | ungrouped repeller FITS | 2,097,152 voxels | all retained | three repeller surfaces |

CF4↔2MRS resolved=11,687, ambiguous=8, unmatched CF4=44,182. Ambiguous rows are not merged.

## Root cause

Source radii were real and nonuniform; runtime logarithmic mapping collapsed depth. CF4 galaxy source p10/p90=56.70/368.81 Mpc (6.50×), while old rendered p10/p90=172.59/251.66 million units (1.46×). The old `GALACTIC` far plane also clipped the new large-scale extent. The all-sky 2MRS selection and CF4 radial coverage contributed a real survey envelope, while all-on defaults mixed catalogs, watershed voxels, anchors, voids, and repellers.

## Repair

- Local Cosmic Web now uses linear Supergalactic mapping at 1×10^6 scene units/Mpc.
- Camera frames 760 Mpc context and explicitly sets scale-appropriate near/far clipping.
- Default layers are groups, clusters, and watersheds. Galaxies, velocity, walls/reference context, voids, repellers, and coverage are opt-in.
- Existing semantic collections remain separate: catalog galaxies, groups, clusters, watershed source voxels, velocity arrows, walls/filaments, voids, repellers, and unknown coverage.

No source coordinates or watershed voxels were rebuilt. No synthetic completion or invented filament geometry was added.

## Coverage and LOD

- CF4 is approximately uniform to 8,000 km/s; 6dF/SDSS extensions are anisotropic.
- 2MRS: Ks≤11.75, |b|≥5° (≥8° near bulge), 91% sky and 97.6% complete within its stated limits.
- The Zone of Avoidance remains unfilled and is not a physical void.
- Catalog sampling is deterministic hash selection with distance caps; it preserves source points but is not density-weighted. This remains a limitation for fine filament visibility.

## Performance

Rendered black-box evidence: Viewer 1, Canvas 1, required console/network errors 0. A 20-cycle Laniakea↔Local Web test held primitives=4, dataSources=4, moveEnd listeners=4 with no growth. A constrained headless 90-frame sample averaged about 30.3 FPS with ~262 MB reported JS heap; this is environment-specific, not hardware-neutral.

**Status: STRUCTURE SEMANTICS REPAIRED — HUMAN SCIENTIFIC REVIEW PENDING.**
