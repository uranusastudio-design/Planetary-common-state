# Large-Scale Cartography View-Density Local Acceptance

Status: local candidate; not committed, pushed, deployed, or frozen.

## Public range

- Supported deterministic sequence counts: 8, 16, 32, 64.
- Normal default: 32.
- Public maximum: 64.
- Every sequence keeps the same canonical records, Supergalactic coordinates,
  physical scale, data bounds, target, fidelity, and projection parameters.
  Camera orientation is the only changing scientific-view parameter.

## Product-specific interpretation

| Product | Records | Recommended | Maximum | Interpretation |
|---|---:|---:|---:|---|
| Laniakea Groups Map | 2,174 | 32 | 64 | 64 improves occlusion and directional inspection. |
| Laniakea Peculiar Velocity Map | 12 | 8–16 | 64 | 32/64 are diagnostic camera coverage only; they do not add velocity samples. |
| Laniakea Composite Map | 6,265 | 32 | 64 | 64 is useful for morphology/context inspection. |
| Local Cosmic Web Groups Map | 7,924 | 32 | 64 | 64 is useful for basin-relative group context. |
| Local Cosmic Web Velocity Context | 512 | 32 | 64 | 64 is scientifically useful directional coverage. |
| Local Cosmic Web Composite Map | 22,106 | 32 | 64 | 64 is the most complete public directional inspection. |

## Verification

- Scientific/registry tests: 16/16 PASS.
- Browser acceptance: 1920×1080, 1440×900, and 390×844 PASS.
- Console exceptions: 0; required network failures: 0.
- Canvas: 0; Cesium: not loaded.
- PDF pages for 64-view products: 65 (cover + 64 views).
- Largest 64-view PDF: approximately 23.1 MB; no file exceeds 25 MiB.
- Independent normalized PDF rebuild difference: 0 across 35 PDFs.
- Source coordinate mutation: false.
- Synthetic geometry: 0.

## Scientific limitation

The Laniakea Peculiar Velocity Map currently contains 12 source-supported CF4
reconstructed grid vectors inside the fixed product bounds. Increasing the view
count does not increase the velocity-field sampling density. The implementation
does not expand the bounds, duplicate vectors, interpolate missing vectors, or
substitute CF2 radial peculiar velocities.
