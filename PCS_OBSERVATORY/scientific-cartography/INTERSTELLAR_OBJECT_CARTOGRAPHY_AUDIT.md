# Interstellar Object Cartography Pre-Implementation Capability Audit

Generated: 2026-09-13

Source dataset: `pcs-interstellar-objects-jpl-horizons-2026-08-12`

## Finding at audit time

All three objects were normalized, canonical, searchable, and renderable in Deep Space. The missing layer at this pre-implementation gate was the Scientific Cartography adapter. Current generated-product status is recorded by `output/interstellar-cartography-v1/capability-matrix.json` and `catalog.json`. No substitute product is allowed.

| Object | Canonical ID | Samples | Historical | Current/reference | Future propagation | Cartography at audit |
|---|---|---:|---|---|---|---|
| 1I/2017 U1 (ʻOumuamua) | `interstellar:1I` | 1791 | COMPLETE | NOT_SUPPORTED | BLOCKED | AVAILABLE_BUT_NOT_EXPOSED |
| 2I/Borisov | `interstellar:2I` | 671 | COMPLETE | PARTIAL | BLOCKED | AVAILABLE_BUT_NOT_EXPOSED |
| 3I/ATLAS | `interstellar:3I` | 595 | COMPLETE | PARTIAL | BLOCKED | AVAILABLE_BUT_NOT_EXPOSED |

## Scientific classification

- Object class: **INTERSTELLAR OBJECT** for 1I, 2I, and 3I.
- 2I and 3I are cometary, but their canonical taxonomy preserves interstellar status.
- Trajectories are open hyperbolic Horizons ephemerides, not closed comet orbits.
- Observed-arc, reconstructed/interpolated, and ephemeris-derived segments remain distinguishable.
- Future propagation is blocked until a separately validated dynamics model exists.
- Covariance samples are absent; no uncertainty corridor may be invented.

## Immediately supportable after an adapter exists

OPEN_TRAJECTORY_MAP, INBOUND_OUTBOUND_CONTEXT, SOLAR_SYSTEM_CONTEXT, MULTI_VIEW_SEQUENCE, and HISTORICAL_EPOCH_MAP within cached coverage. 2I and 3I also have a cached reference-date state, but it is ephemeris-derived and outside their closed observation arcs. 1I coverage ends in 2025, so no 2026 reference-state product is supported.

## Exact failure layer

`DEEP SPACE DATA PRESENT / CARTOGRAPHY ADAPTER ABSENT`

Synthetic geometry: **0**
