# Local Cosmic Web Structure Fidelity Audit

## Layer contract

| Class | Fidelity |
|---|---|
| CATALOG_GALAXIES / CATALOG_GROUPS / CLUSTERS | OBSERVED / CATALOG or DISTANCE-INDICATOR DERIVED |
| PECULIAR_VELOCITY | OBSERVATION-DERIVED |
| WATERSHED | RECONSTRUCTED, source voxels |
| WALL_FILAMENT | RECONSTRUCTED where stated; otherwise REFERENCE CONTEXT |
| VOID | underdensity/reconstruction context, not a hard empty sphere |
| REPELLER | velocity-field reconstruction, not identical to a void |
| REFERENCE_CONTEXT | named anchor with full geometry not ingested |

## Reconstructed basins

| Basin | Voxels | Runtime boundary samples | Approximate sampled XYZ extent (Mpc/h) |
|---|---:|---:|---|
| Laniakea | 4,079 | 490 | [-136.7,-152.3,-50.8] to [105.5,43.0,183.6] |
| Apus | 19,972 | 1,352 | [-238.3,-238.3,-183.6] to [128.9,74.2,160.2] |
| Hercules | 6,595 | 671 | [-168.0,-136.7,19.5] to [152.3,128.9,199.2] |
| Lepus | 16,959 | 977 | [-199.2,-214.8,-222.7] to [152.3,89.8,-27.3] |
| Perseus–Pisces | 10,067 | 673 | [3.9,-168.0,-152.3] to [175.8,58.6,121.1] |
| Shapley | 16,589 | 1,143 | [-269.5,-113.3,-160.2] to [89.8,160.2,168.0] |

Repellers: Sculptor 2,748 voxels; Boötes 16,317; Dipole/Cold Spot 341,834. They remain distinct from Local/Sculptor/Boötes void contexts.

South Pole Wall has published reconstruction context but no independent machine-readable spine in this deployment. CfA/Coma Great Wall and Norma–Pavo–Indus remain reference context where full validated geometry is absent. No curves are invented.

**DATA FOUNDATION PASS. STRUCTURE SEMANTICS REPAIRED. HUMAN SCIENTIFIC ACCEPTANCE PENDING.**
