# Interstellar Object Cartography — Local Acceptance

Generated: 2026-09-13

## Scientific data

| Object | Canonical ID | Horizons samples | Cached coverage | 2026 reference status |
|---|---|---:|---|---|
| 1I/2017 U1 (ʻOumuamua) | `interstellar:1I` | 1,791 | 2015-01-01–2025-01-01 | NOT SUPPORTED |
| 2I/Borisov | `interstellar:2I` | 671 | 2017-01-01–2027-01-01 | PARTIAL · EPHEMERIS-DERIVED |
| 3I/ATLAS | `interstellar:3I` | 595 | 2023-01-01–2033-01-01 | PARTIAL · EPHEMERIS-DERIVED |

Source trajectories are open, Sun-centered Horizons vectors in ICRF/J2000 ecliptic axes, AU and AU/day. Source numerical samples and canonical Deep Space records are not modified.

## Products

Each object has:

- Open Trajectory
- Inbound / Outbound Context
- Solar System Context
- 8, 16, 32, and 64 deterministic views for each sequence product
- Three historical exact-source-sample plates: inbound coverage, perihelion vicinity, and outbound coverage
- PNG, SVG, PDF, JSON, and scientific CSV
- manifest, provenance, checksums, and contact sheets

Total: 36 multiview bundles plus 9 historical plates = 45 products and 3,017 files.

## Historical policy

Cartography historical plates use exact cached Horizons samples only. Interpolation is `NONE`; extrapolation is forbidden. The interactive Deep Space viewer's separately recorded policy remains cubic Hermite interpolation only between bracketing source samples.

Selected exact historical samples:

| Object | Inbound | Perihelion vicinity | Outbound |
|---|---|---|---|
| 1I | 2015-01-01 | 2017-09-09 12:00 | 2024-12-29 |
| 2I | 2017-01-01 | 2019-12-08 | 2026-12-30 |
| 3I | 2023-01-01 | 2025-10-30 | 2032-12-29 |

## Limits

- Future propagation is not implemented or claimed.
- No covariance samples are available; no uncertainty corridor is generated.
- Trajectories stop at cached source coverage and are never visually closed.
- Solar System paths are reference context, not epoch state vectors.
- Moon is excluded because its deployed state is Earth-centered.
- Synthetic geometry: 0.

## Verification

- Scientific Cartography tests: 65/65 pass.
- Object-aware UI scenarios: pass.
- 1920×1080, 1440×900, 390×844: no horizontal overflow.
- Canvas: 0; Cesium: not loaded; required console/network errors: 0.
- 2,970 manifest-referenced files: checksum pass.
- Isolated deterministic rebuild: 3,017 files, difference 0.
- Halley, seven accepted comets, Laniakea, Phase 1, and low-resource viewer regressions: pass.

Local human visual review remains required. Not deployed and not frozen.
