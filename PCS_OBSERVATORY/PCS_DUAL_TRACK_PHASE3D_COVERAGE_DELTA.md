# PCS Observatory Dual-Track Phase 3D Coverage Delta

Date: 2026-10-25 (Asia/Taipei)

## Scope and evidence labels

- **【事實】** Baseline is production `main` at `11c91e4785933cf3bc9664aab696b08395414bc1`, after Phase 3C human acceptance 3/3.
- **【定義】** `GO` = source-backed released behavior may stay enabled; `CONDITIONAL` = useful source-backed coverage with an explicit product, source, or geometry limitation; `HOLD` = deliberate non-expansion; `SOURCE_GAP` = required deployable source contract is absent.
- **【限制】** A displayed primitive is not a new scientific record. Angular direction does not imply distance or physical membership.

## Track A — 18-scale delta from Phase 2 / Phase 3C

| # | physical scale | Phase 2 decision | Phase 3D production state | delta after Phase 3C | remaining material gap |
|---:|---|---|---|---|---|
| 0 | Earth System | GO | GO | unchanged | bounded Earth-state contract |
| 1 | Planetary System | GO | GO | unchanged | bounded satellite inventory |
| 2 | Solar System | GO | GO | unchanged | unsupported epochs fail closed |
| 3 | Outer Solar System Context | GO | GO | unchanged | context route, not a complete inventory |
| 4 | Solar Neighborhood 10 pc | GO | GO | unchanged | GCNS bounded selection |
| 5 | Solar Neighborhood 25 pc | GO | GO | unchanged | GCNS bounded selection |
| 6 | Solar Neighborhood 50 pc | GO | GO | unchanged | deployment cap remains explicit |
| 7 | Solar Neighborhood 100 pc | GO | GO | unchanged | deployment cap remains explicit |
| 8 | Milky Way | GO | GO | unchanged | catalog/reconstruction layers remain distinct |
| 8a | Galactic Center | CONDITIONAL | CONDITIONAL | unchanged | no independent member catalog |
| 8b | Magellanic System | CONDITIONAL | CONDITIONAL | Phase 3C added a redistribution-cleared Gaia EDR3 **reference image**, not a WCS layer | calibrated overlay, depth, bridge geometry and internal motion remain unavailable |
| 9 | Local Group | CONDITIONAL | CONDITIONAL | unchanged | aged/partial velocities and no asserted barycenter |
| 10 | Nearby Galaxy Groups | CONDITIONAL | CONDITIONAL | unchanged | bounded 2–12 Mpc deployment; source nulls retained |
| 11 | Virgo Cluster | GO | GO | human pass preserved | representative 16.5 Mpc shell is not per-member distance |
| 12 | Laniakea | GO | GO | human pass preserved | CF2 radial and CF4 reconstructed 3D fields remain separate |
| 13 | Local Cosmic Web | GO | GO | human pass preserved | complete wall/filament/void geometry unavailable |
| 14 | Cosmic Web | HOLD | HOLD | unchanged | survey masks and missing wall geometry retained |
| 15 | Observable Universe | HOLD | HOLD | unchanged | sparse observations and model-derived scales remain distinct |

**Track A selection:** `HOLD`. Gaia EDR3 source records exist, but the currently admitted Phase 3C JPEG explicitly lacks WCS. Creating a new query, projection, calibration product, and Cesium celestial-overlay renderer would exceed one bounded incremental target. No placeholder imagery or geometry is activated.

## Track B — visible-class delta

| class | Phase 2 | Phase 3C production | Phase 3D decision |
|---|---|---|---|
| Black Hole | CONDITIONAL | CONDITIONAL | unchanged |
| Neutron Star | SOURCE_GAP at parent level | 4 HEASARC angular records, classification preserved | release a bounded eligibility summary; no new records or distances |
| Pulsar | GO | 4,368 ordinary ATNF directions + separate 25 magnetars | unchanged |
| Magnetar | CONDITIONAL | 25-row ATNF subset | unchanged; not promoted to independent catalog validation |
| X-ray Binary | CONDITIONAL | 301 angular directions | unchanged |
| Supernova | CONDITIONAL | 21,596 rows | unchanged |
| GRB | GO | 5,237 events | unchanged |
| TDE | SOURCE_GAP | SOURCE_GAP / disabled | HOLD; complete event/source/redistribution contract still absent |
| FRB | GO | 600 events | unchanged |
| GW | CONDITIONAL | 391 metadata rows; no probability renderer | HOLD; no admitted versioned HEALPix product/renderer |

## Frozen contracts

- 114-product registry expected SHA-256: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- 68-temporal registry expected SHA-256: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- No Cosmic Web or Observable Universe scope expansion is authorized by this delta.

