# Phase 5 Coverage Matrix

## Scope and definitions

This reconciliation evaluates the Cartesian product of 12 physical scales and 23 object/event classes: 276 combinations. A combination is enabled only when a registered product has source-backed data, a compatible scientific contract, and a working renderer. `NOT_APPLICABLE` is reported separately and is not interpreted as missing data.

## Before / after

| State | Before | After | Change |
|---|---:|---:|---:|
| Enabled | 20 | 22 | +2 |
| Disabled | 256 | 254 | -2 |
| Total | 276 | 276 | 0 |

Newly enabled combinations:

1. `MILKY_WAY × STAR` — 12,719 Kepler target/host catalog positions.
2. `MILKY_WAY × EXOPLANET` — 2,778 confirmed planets represented at their catalogued host-star positions.

## Still disabled by reason

| Classification | Count | Interpretation |
|---|---:|---|
| `SOURCE_GAP` | 0 | No current row is classified solely as a missing authoritative source. |
| `INGEST_GAP` | 0 | No current row is classified solely as an unimplemented ingest. |
| `RENDERER_GAP` | 12 | Source semantics cannot yet be rendered without unsupported geometry. |
| `CONTRACT_GAP` | 11 | Required frame/epoch/unit/uncertainty contract is incomplete. |
| `NO_MATCHING_PRODUCT` | 195 | No registered source-backed product matches the scale and class. |
| `NOT_APPLICABLE` | 12 | The combination is scientifically inapplicable; not counted as missing data. |
| `HOLD` | 24 | Release, rights, provenance, or bounded-scope validation remains unresolved. |
| **Total disabled** | **254** | |

## Reproducible evidence

- Machine-readable matrix: `scientific-cartography/output/phase5-coverage-v1/eligibility-matrix.json`
- Registry: `scientific-cartography/output/phase5-coverage-v1/registry.json`
- Deterministic builder: `scientific-cartography/build-phase5-coverage.mjs`
- Eligibility and frozen-hash tests: `scientific-cartography/phase5-coverage.test.mjs`

The matrix is generated from current registries and explicit hold decisions. It does not fabricate parity between catalogs and does not convert `NOT_APPLICABLE` to a gap.
