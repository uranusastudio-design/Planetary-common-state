# Scientific Cartography Batch Implementation

## Architecture

Backbone location: normalized observation snapshots → source-specific scientific contracts → bounded deterministic SVG/JSON/CSV products → additive extension registry → Scientific Cartography UI.

No frozen registry is edited. `build-coverage-batch.mjs` creates `output/source-coverage-batch-v1/` with:

- additive registry and explicit HOLD decisions;
- exhaustive 276-row eligibility matrix;
- four newly built products plus one pre-existing meteor product registration;
- per-product `scientific.json`, `data.csv`, `plate.svg`, and checksum manifest.

## Shared adapters

1. **Orbital-parameter adapter** — 5,365 SBDB main-belt records; semi-major axis vs eccentricity. It is explicitly not a current-position map.
2. **Angular catalog adapter** — Sgr A* and GRB source layers; deterministic Mollweide projection; no distance/depth invention.
3. **Event timeline adapter** — GWOSC event UTC; no HEALPix or exact sky position.
4. **Existing product adapter** — admits the already-built IMO meteor-radiant sky map without rewriting its data.

## UI

- `product-gallery.js` merges the additive registry and one new `EARTH_SKY` scale.
- Every option has a stable data ID. Disabled classes receive a machine-readable reason and browser tooltip.
- `coverage-batch-viewer.js` supports canonical ID/name search, independent layer visibility/opacity, provenance, limitations and source-backed export links.
- Search/layer/opacity controls only change presentation; exported scientific rows remain unchanged.

## Track A/B boundary

- Existing canonical IDs and aliases are preserved.
- No automatic Track A link is created for catalog aggregates or events lacking a compatible Track A object context.
- Sagittarius A* retains its existing canonical identity, but the new Cartography product does not claim Track A return-state support until browser proof exists.
- Existing Hale–Bopp and Laniakea bridges are unchanged.

## Deterministic validation

`source-coverage-batch.test.mjs` verifies frozen SHA values, counts, unique IDs, angular bounds, no inferred distance, GW no-position semantics, asteroid parameter semantics, explicit HOLD classifications and UI wiring. Full browser, locale, visual, production and deployment results belong in the release report after they actually run.
