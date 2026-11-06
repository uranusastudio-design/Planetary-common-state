# Laniakea Structure Fidelity Audit

| Layer | Class | Fidelity | What it means |
|---|---|---|---|
| CF2 groups | CATALOG_GROUPS | OBSERVED / DISTANCE-INDICATOR DERIVED | Weighted group distances and source coordinates |
| CF2 radial velocity | PECULIAR_VELOCITY | OBSERVATION-DERIVED | Source radial peculiar velocity; arrow length is display encoding |
| CF4 Laniakea basin | WATERSHED | RECONSTRUCTED | Observation-derived velocity-field watershed source voxels |
| Labels/centres | REFERENCE_CONTEXT | REFERENCE CONTEXT | Navigation/identity anchors, not mass points |

Laniakea is a reconstructed basin, not a catalog object, filled physical sphere, literal point mass, or rigid measured surface. The CF4 sampled surface is explicitly a 7.8125 Mpc/h voxel reconstruction. The CF2 ≤80 Mpc selection is an observer-context deployment window, not its boundary.

The current runtime does not fabricate Pavo–Indus, Great Attractor, or other illustrative curves. Named geometry appears only where the current source bundle supplies voxels or explicit reference anchors. Full 3D Wiener-filter flow is not deployed at this scale; only source radial peculiar velocities are available.

**DATA FOUNDATION PASS. RENDERER PASS LOCALLY. HUMAN SCIENTIFIC ACCEPTANCE PENDING.**
