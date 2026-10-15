# Milky Way HMSFR Phase 5 Report

Date: 2026-10-15 (Asia/Taipei)

## Scope

- **Backbone layer:** canonical Observation Registry snapshot → source-derived static Cartography representation → local Phase 5 output.
- **Product:** `pcs-cartography:milky-way:reid2019-hmsfr:catalog-position-map:v1`.
- **Status:** conditional release gate executed against `origin/main` `a2ae9269e6fb7f1ff738991a93e0ce5be3c45e83`; pre-deployment gates passed with two documented inherited deploy-closure test failures.

## Evidence classification

- **Fact / source observation:** the committed Reid et al. 2019 normalized source contains 199 measurement rows.
- **Calculation result:** all 199 rows pass the Phase 5 admission checks for stable row identity, ICRS position, parallax distance and uncertainty, proper motion, `V_LSR`, arm code, and heliocentric/Galactocentric Cartesian coordinates.
- **Representation:** fixed linear face-on X/Y and edge-on X/Z views of the existing PCS Galactocentric coordinates.
- **Limitation:** HMSFRs are observed tracers of massive young star-forming regions. They are not the complete Galactic stellar mass distribution.
- **Limitation:** published arm codes are retained as catalog metadata. PCS does not independently infer or empirically validate arm membership.

## Provenance and integrity

- Source: Reid et al. 2019, ApJ 885, 131; VizieR `J/ApJ/885/131/table1`.
- Source snapshot: `assets/deep-space/phase-3/milky-way-hmsfr.json`.
- Source SHA-256: `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed`.
- Scientific product SHA-256: `1485a3bad4a6a7ba7aae197a1c8485cb1d2f9e9765706534ece10d76b27c173d`.
- Measurement-row identity/order parity: 199/199.
- Repeated source names: retained as separate measurement rows.
- Unknown arm code `???`: retained for 3 rows.
- Observed/reconstructed/representative separation: this product contains **observations only**; no arm reconstruction or representative density is included.
- Canonical coordinates and source quantities: unchanged.

## Outputs

- Scientific JSON
- Render JSON
- Product metadata
- Provenance
- SVG and PNG plate
- CSV
- Manifest
- Independent extension registry

The frozen gallery and temporal registries were not edited:

- 114-product registry SHA-256: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- 68-product temporal registry SHA-256: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.

## Validation

- Phase 1–5 plus temporal focused suite after integration: **59/59 PASS**.
- Phase 5 deterministic rebuild, integrity, and public-gallery integration tests: **8/8 PASS**.
- Full repository regression after integration: **3,106 total; 3,098 PASS; 2 inherited FAIL; 6 SKIP**.
- Both failures reproduce byte-for-byte on clean `origin/main` `a2ae9269`: `deploy-cache-tokens.test.js` finds zero closure tokens and therefore also rejects the recorded closure digest. Phase 5 does not alter that scene closure.
- `git diff --check`: PASS.
- Real-Chrome local QA: PASS at 1440×900, 768×1024, and 390×844; WebGL available; no overflow, blank plate, console exception, or network failure.
- Supported exports verified: SVG, PNG, JSON, CSV. PDF is not supported and is not claimed PASS. Zoom/pan are not supported for this static scientific plate.
- Rendered PNG inspection: PASS; all plotted data, legend, source/product hashes and limitation text fit the 1600×900 plate.

## Release state

- Phase 4 human acceptance: **PASS — explicitly confirmed by Alvin Lin on 2026-10-15**.
- Phase 5 human acceptance: **PENDING**.
- Phase 5 commit: integration commit pending at time of this report update.
- Phase 5 push: **PENDING CONDITIONAL RELEASE**.
- Phase 5 deployment: **PENDING CONDITIONAL RELEASE**.
- Formal freeze: **NO**.
