# Local Cosmic Web Data Audit

Generated from raw files retrieved 2026-08-29.

| Dataset | Raw | Accepted | Rejected | Use |
|---|---:|---:|---:|---|
| Cosmicflows-4 galaxies | 55,877 | 55,877 | 0 | direct-distance galaxies |
| Cosmicflows-4 groups / peculiar velocity | 38,053 | 38,053 | 0 | groups and velocities |
| 2MRS | 44,599 | 43,533 | 1,066 | spectroscopic all-sky context; rejected rows lack `cz` |
| CF4 BoA grid | 2,097,152 voxels | 2,097,152 | 0 | attraction basin reconstruction |
| CF4 BoR grid | 2,097,152 voxels | 2,097,152 | 0 | repeller basin reconstruction |

Unique CF4 physical galaxy records: 55,877. CF4 group records: 38,053. Explicit cluster reference anchors: 2. Direct-distance objects: 55,877 galaxies plus 38,053 group distance records. Redshift-only source records: 43,533 2MRS records before cross-match. Peculiar-velocity objects: 38,053 CF4 groups. Resolved CF4↔2MRS coordinate/velocity matches: 11,687; ambiguous: 8; unmatched CF4 galaxies: 44,182. Ambiguous records are not merged.

Six ungrouped-CF4 attraction basins are present from source voxels: Laniakea 4,079; Apus 19,972; Hercules 6,595; Lepus 16,959; Perseus–Pisces 10,067; Shapley 16,589 voxels. Three ungrouped-CF4 repeller basins are present: Sculptor 2,748; near-Boötes 16,317; Dipole/Cold Spot 341,834 voxels. Walls: two sourced reference contexts; filaments: one sourced Norma–Pavo–Indus context; named void contexts: three; repellers: three.

Runtime deterministic samples: 6,643 CF4 galaxies; 7,924 CF4 groups; 4,361 2MRS galaxies; 512 velocity vectors. Catalog size and render count are distinct.

Coverage: CF4 approximately uniform to 8,000 km/s with anisotropic 6dF/SDSS extensions; 2MRS `Ks≤11.75`, `|b|≥5°` (`≥8°` toward the bulge), 91% sky, 97.6% complete within its limits. Zone of Avoidance is not filled. No coverage is never classified as a physical void.

Checksums are recorded in `assets/deep-space/local-cosmic-web/source-contract.json`. Citations and licenses/attribution are recorded in `SOURCES.md`. Scientific fabrication: 0; external AI calls: 0.

Production-like Chrome acceptance (software-rendered SwiftShader) recorded an 8,925 ms initial load, 3,301 ms focus operation including the fixed 500 ms settle window, and a 90-frame sample averaging 376.0 ms/frame (2.66 FPS), with a 4,601.9 ms maximum frame and 690,495,093 bytes of reported JavaScript heap. These constrained headless figures are evidence, not a hardware-neutral performance claim; physical-GPU human acceptance remains required.
