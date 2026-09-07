# CF4 Laniakea Watershed — Source-Voxel Forensic Visualization

## Scope

This isolated view renders every CF4 BoA FITS voxel whose source watershed label equals `1` (Laniakea). It does not load CF2 groups, peculiar velocities, compact objects, events, galaxies, other watersheds, or any other PCS Observatory layer.

## Observation contract

- Source archive: `CF4_new_128-z008_watersheds-fits.zip`
- Source FITS member: `CF4_new_128-z008_BoA.fits`
- Archive SHA-256: `9056733ac715cb59622039703afeda096e88a54c6bb977d8c17166eb4ae1c5cc`
- FITS SHA-256: `cc7cbb218dc6fcbe1b9ea5cbf46d7dd191a07b059c5b3cd14cd5d1ae6475a706`
- Grid: `128 × 128 × 128`
- Grid extent: `−500 … +500 Mpc/h` on each Supergalactic axis
- Voxel-center convention: `(index + 0.5) × 7.8125 − 500 Mpc/h`
- Source member label: `1`
- Source/member voxels: `4,079`
- Rendered voxels: `4,079`

## Prohibited transformations

- Boundary sampling: `NONE`
- LOD sampling: `NONE`
- Smoothing: `NONE`
- Interpolation: `NONE`
- Synthetic/fill voxels: `0`
- Spherical projection: `NONE`

The runtime uses one identical linear display multiplier on SGX, SGY, and SGZ. The multiplier changes GPU scene units only and is not an astronomical coordinate transformation.

## Coordinate audit

| Axis | Minimum | Maximum | Unit |
|---|---:|---:|---|
| SGX | −136.71875 | +136.71875 | Mpc/h |
| SGY | −152.34375 | +42.96875 | Mpc/h |
| SGZ | −50.78125 | +183.59375 | Mpc/h |

Runtime/source position mismatches: `0 / 4,079`.

Radial range is not a fixed shell: minimum `6.7658 Mpc/h`, median `120.2085 Mpc/h`, maximum `227.0671 Mpc/h` (maximum/minimum ratio `33.56`).

The source label occupies 21 six-neighbor-connected voxel components at the published grid resolution. This is a calculation result about voxel adjacency, not a claim that Laniakea physically consists of 21 separate objects.

## Rendered evidence

- `test-results/laniakea-voxel-forensic/01-isometric.png`
- `test-results/laniakea-voxel-forensic/02-along-sgx.png`
- `test-results/laniakea-voxel-forensic/03-along-sgy.png`
- `test-results/laniakea-voxel-forensic/04-along-sgz.png`
- `test-results/laniakea-voxel-forensic/report.json`

## Status

- Software rendering: PASS
- Source-to-runtime coordinate identity: PASS
- Human shape interpretation: PENDING
- Scientific boundary acceptance: NOT CLAIMED
- Push/deploy/freeze: NOT PERFORMED
