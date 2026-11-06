# Compact Object Position Fidelity

## Exact source classification

| Class | Source rows | 3D observed | 3D observation-derived | 3D model-derived | Angular-only | Method unresolved |
|---|---:|---:|---:|---:|---:|---:|
| ATNF pulsar/MSP | 4,368 | 0 | 0 | 4,270 | 63 | 35 |
| ATNF magnetar | 25 | 0 | 0 | 5 | 11 | 9 |
| HEASARC XRB | 301 | 0 | 0 | 0 | 301 | 0 |
| SIMBAD SN | 21,596 | 0 | 0 | 0 | 21,596 | 0 |

The 35 pulsar and 9 magnetar `LITERATURE` distances are not promoted because the snapshot does not preserve a machine-readable measurement method. The ATNF sync query packages `dm_distance` and generic `distance`, but no usable uncertainty/interval field; uncertainty therefore remains `null`.

SIMBAD redshift is retained as redshift context. It is not a Milky Way distance and never becomes a Galactocentric radius.

## Cards

- DM: `POSITION_3D_MODEL_DERIVED`, distance method `DM MODEL`.
- Literature method unresolved: `POSITION_UNKNOWN`, `METHOD_UNRESOLVED`, distance not applied.
- No distance/XRB: `POSITION_ANGULAR_ONLY`, `UNKNOWN / NOT APPLIED`.
- Angular rendering: `ANGULAR SKY PROJECTION · Observer: Sun · Distance not applied`.
- Kepler: `POSITION_3D_MODEL_DERIVED`.

Position fidelity and distance method are primary Object Card fields, not limitation-only metadata. In the local browser acceptance, DM pulsars show `POSITION_3D_MODEL_DERIVED · DM_BASED`; XRB and SN 1987A show `ANGULAR POSITION ONLY · DISTANCE UNKNOWN / NOT APPLIED`, with physical focus disabled.

## Numerical validation

Fifty deterministic ATNF DM records, all five DM magnetars, fifty XRB directions, and fifty distance-unavailable pulsar directions are compared against the explicit coordinate chain in `compact-object-spatial-data.test.js`. No per-frame scientific-position recomputation is used.
