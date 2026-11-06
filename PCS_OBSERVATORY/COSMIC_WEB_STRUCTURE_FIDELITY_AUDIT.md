# COSMIC WEB STRUCTURE FIDELITY AUDIT

| Layer | Scientific meaning | Product safety |
|---|---|---|
| Galaxy points | SDSS DR8 catalog observations in a deterministic deployed LOD | catalog/coverage map supported |
| Groups/clusters | friends-of-friends derived associations | group context supported; marker size must not imply equal physical size |
| Density | count aggregation on 20 Mpc/h PCS cells | density map supported only as OBSERVATION-DERIVED |
| Filaments | published Bisous-model spine reconstruction | filament/structure map supported as RECONSTRUCTED |
| Voids | published ZOBOV catalog centers and effective radii | center/reference map supported; boundary/sphere product unsupported |
| Walls | no validated machine-readable deployed geometry | product blocked |

Numerical morphology is descriptive of each deployed point set, not a claim that survey footprints are physical structures:

| Layer | Records | XYZ extent (Mpc/h) | PCA σ ratios |
|---|---:|---|---|
| galaxies | 48,041 | 565.02 × 1014.70 × 565.73 | 1 : 0.695 : 0.609 |
| groups | 2,686 | 427.57 × 663.85 × 451.49 | 1 : 0.674 : 0.595 |
| density | 18,054 | 559.52 × 1023.75 × 563.97 | 1 : 0.612 : 0.505 |
| filament vertices | 102,417 | 434.50 × 733.03 × 404.47 | 1 : 0.607 : 0.583 |
| void centers | 1,228 | 3296.94 × 2804.15 × 1709.90 | 1 : 0.680 : 0.384 |

PCA is not applied to infer a universal web axis; the large void extent is a different BOSS selection/redshift regime. Survey coverage is a first-class limitation. Unknown sky remains unknown.
