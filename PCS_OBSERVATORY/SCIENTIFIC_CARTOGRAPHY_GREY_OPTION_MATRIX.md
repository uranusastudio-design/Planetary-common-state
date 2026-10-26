# Scientific Cartography Grey Option Matrix

Date: 2026-10-26 (Asia/Taipei)
Baseline: `3409876f9c1468329f1d307d0e13d2ebd1a62088` / product source `39b847da`
Status: **AUTOMATED LOCAL EVIDENCE ONLY · HUMAN ACCEPTANCE PENDING · FORMAL FREEZE NO**

## Scope and counting rule

- The actual runtime merges the 114-product frozen registry, the 68-product frozen temporal registry, six pre-existing extension registries, and this release's additive extension registry.
- After extension merge there are **12 physical-scale options**, **23 object/event-class options**, and **276 scale×class combinations**.
- Before this batch, 15 combinations had at least one declared object and product. After this batch, 20 do. **Five combinations are newly enabled; 256 remain disabled.**
- The complete row-level audit, including stable IDs, labels, before/after state, category, reason, product/source counts, source/license state, frames, epochs, distance quality, renderer/product support, missing dependency and activation validity, is machine-readable at `scientific-cartography/output/source-coverage-batch-v1/eligibility-matrix.json`.

## Newly enabled combinations

| Physical scale | Class | Stable object ID | Product | Records | Decision |
|---|---|---|---|---:|---|
| `EARTH_SKY` | `METEOR_SHOWER` | `meteor-shower:orionids+eta-aquariids` | Existing IMO 2026 radiant sky map | source product | `READY_EXISTING` |
| `SOLAR_SYSTEM` | `ASTEROID_SMALL_BODY` | `catalog:jpl-sbdb:main-belt-h13` | Orbital-parameter distribution | 5,365 | `READY_EXISTING` |
| `MILKY_WAY` | `BLACK_HOLE` | `milky-way:sgr-a-star` | Angular catalog anchor | 1 | `READY_EXISTING` |
| `LARGE_SCALE_UNIVERSE` | `GAMMA_RAY_BURST` | `catalog:heasarc:swift-fermi-grb` | Source-separated angular event map | 5,237 | `READY_EXISTING` |
| `LARGE_SCALE_UNIVERSE` | `GRAVITATIONAL_WAVE_EVENT` | `catalog:gwosc:gwtc-events` | Event timeline; no sky geometry | 391 | `READY_EXISTING` |

## Explicit global blockers

These decisions apply wherever no scale-specific accepted product exists. Pairings with an existing accepted product remain `READY_EXISTING`.

| Class | Classification | Actual missing dependency / scientific reason |
|---|---|---|
| `SUPERNOVA` | `HOLD` | A normalized SIMBAD snapshot exists, but explicit bulk-redistribution authorization for a new derived export was not established in this bounded release. |
| `FAST_RADIO_BURST` | `HOLD` | CHIME Catalog 1 is publicly downloadable with DOI provenance, but an explicit redistribution license was not verified. |
| `EXOPLANET` | `CONTRACT_GAP` | The bounded deployed Kepler source has target/host records, not a planet-identity table with planet-specific coordinates. Host stars are not relabeled as planets. |
| `FILAMENT_WALL` | `NO_MATCHING_PRODUCT` | Published filament geometry is already represented under `SURVEY_REGION`; there is no independent wall-class contract. |
| `VOID` | `RENDERER_GAP` | ZOBOV center markers are not source-backed void volumes or boundaries. |
| `OTHER` | `NOT_APPLICABLE` | A catch-all class cannot be activated without a declared scientific source contract. |

All remaining disabled combinations are `NO_MATCHING_PRODUCT` at that scale unless the exhaustive JSON row records one of the explicit categories above. Disabled controls carry `data-stable-id`, `data-disabled-reason`, and a visible browser tooltip. Intentional gating is therefore distinguishable from missing ingestion.

## Time and dependent dropdowns

- Existing temporal products keep accepted temporal ranges and source epochs.
- New asteroid and angular catalog products use source/catalog epochs; they do not manufacture historical or future evolution.
- GW uses `EVENT_TIME_SERIES` and keeps per-record UTC event time distinct from catalog/retrieval time.
- Product-type options are populated only from declared products for the selected object. Source/format/fidelity filters never manufacture a fallback card.

## Limitations

This matrix proves software eligibility and provenance coverage, not empirical validation of a new scientific claim. A disabled option means no admitted product for that specific combination; it does not mean no such data exists in the world.
