# Phase 5 Track B Report — Scientific Cartography

## Scientific source

- Snapshot: `assets/deep-space/milky-way-kepler/kepler-observed-stars.json`
- SHA-256: `4113e1d8685046c3d35ee8acbc321e8e22d88a31260bcce4604e6d28093d5393`
- Releases: NASA Exoplanet Archive Kepler Q1–Q17 DR25 / Planetary Systems; ESA Gaia DR3.
- The generated products preserve source IDs, coordinate frame, per-record/source epoch, distance quality, classifications, and available uncertainties.

## New products

1. `pcs-cartography:kepler-stars:host-position-map:v1`
   - 12,719 source-backed records.
   - Product type: `CATALOG_POSITION_MAP`.
2. `pcs-cartography:kepler-exoplanets:host-position-map:v1`
   - 2,778 confirmed exoplanets.
   - Product type: `HOST_POSITION_MAP`.
   - Position semantics: host-star catalog position, not resolved planet position.

Each product provides SVG, scientific JSON, and CSV exports. Search and presentation-only layer/opacity controls do not mutate exported scientific data. Point selection exposes provenance and a compatible Track A host link.

## Adapter and renderer reuse

- Versioned adapter/builder: `scientific-cartography/build-phase5-coverage.mjs`
- Versioned snapshot outputs: `scientific-cartography/output/phase5-coverage-v1/`
- Shared bounded renderer: `scientific-cartography/coverage-batch-viewer.js`
- Existing product gallery registry merge is extended without modifying frozen registries.

## Verification

- Deterministic eligibility, coordinate/epoch/unit/uncertainty, source identity, and frozen-hash tests pass.
- Scientific Cartography suite: 185/185 pass.
- Browser acceptance: 6/6 product × viewport cases and 4/4 locales pass.
- Search, layers, opacity, SVG/JSON/CSV exports, provenance, overflow, console, HTTP, and network checks pass.
- HMSFR and Paper Analysis regressions are included in the passing Scientific Cartography suite.

## Limitations

- The Kepler field is mission-selection limited and is not a volume-complete Milky Way sample.
- Exoplanet points are host-position representations only.
- Unsupported physical focus remains disabled.
- Existing small mobile SVG annotation text remains a tracked MINOR visual issue.
