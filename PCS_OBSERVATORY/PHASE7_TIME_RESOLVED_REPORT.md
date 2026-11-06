# Phase 7.0 — Time-Resolved Scientific Observation

## Scope and evidence status

- **事實 / Fact:** Phase 6.0 commit `f5cd9c9543fce605e67572ac634ab3ca90325c85` has HUMAN PASS. Phase 7 does not reopen that acceptance.
- **觀察 / Observation:** The Phase 6 Kepler sequence stores quarter-presence masks. It is not a flux light curve.
- **定義 / Definition:** The Phase 7 product is an `OBSERVED_PHOTOMETRIC_TIME_SERIES`. SAP and PDCSAP remain distinct source variables; PDCSAP is explicitly pipeline-corrected.
- **限制 / Limitation:** This bounded batch contains one target and one quarter. It does not claim Kepler mission completeness, identify transits, or infer orbital phase.

## Feasibility audit

### Kepler light curves — GO

- Authority: MAST / STScI Kepler public archive.
- Product: DR25 long-cadence FITS for KIC 757450 (Kepler-75), Quarter 2.
- Source URL: `https://archive.stsci.edu/missions/kepler/lightcurves/0007/000757450/kplr000757450-2009259160929_llc.fits`.
- Source SHA-256: `291bb81584632d1a8ca0c3940d9357a49bce15df6f6478b001c49e15780d1ecf`.
- Source contract: 4,354 rows; TIME in `BJD - 2454833` / TDB, SAP_FLUX, SAP_FLUX_ERR, PDCSAP_FLUX, PDCSAP_FLUX_ERR, CADENCENO and SAP_QUALITY retained.
- Eligibility: 4,070 rows have finite paired SAP/PDCSAP values; 2,163 of those have `SAP_QUALITY = 0`. All source rows remain in JSON/CSV regardless of display filtering.

### Gaia DR3 proper motion — HOLD as observed time series

- Gaia DR3 astrometry is referred to reference epoch J2016.0 in ICRS and includes proper-motion parameters and uncertainties.
- Propagating a DR3 position to other epochs is a model-derived astrometric operation, not a sequence of directly published multi-epoch positions.
- Decision: preserve the accepted proper-motion vector product; do not relabel propagated coordinates as time-resolved observations.

### JPL Horizons — EXISTING CAPABILITY / NO DUPLICATE PRODUCT

- Horizons provides source-backed solar-system ephemerides as a function of time, and PCS already deploys accepted DE441/Horizons temporal products and 4D navigation.
- Decision: no duplicate Phase 7 renderer or catalog. Cross-study comparison with Kepler flux is `INCOMPATIBLE` by variable, frame, spatial scale, temporal scale and measurement semantics.

## Implemented product

- Product ID: `pcs-cartography:kepler-75:q2-lightcurve:v1`.
- Canonical object ID: `kepler-target:757450`.
- Viewer: responsive source-backed SAP/PDCSAP plot, independent series selection, fail-closed finite-row handling, `SAP_QUALITY = 0` filter, provenance, limitations, exports and Track A link.
- Exports: SVG preview, scientific JSON and CSV.
- Compatibility states:
  - Kepler cadence flux → quarter presence: `TRANSFORM_REQUIRED` (declared aggregation; never silently executed).
  - Gaia DR3 proper motion: `INCOMPATIBLE`.
  - JPL Horizons state vectors: `INCOMPATIBLE`.

## Scientific safeguards

- No interpolation, detrending, stitching, transit classification, orbital phase, synthetic cadence, position inference or fabricated uncertainty.
- FITS NaN values become JSON `null`; source row order is preserved.
- SAP and PDCSAP are never merged or presented as interchangeable.
- Track A uses the existing canonical Kepler identity and Milky Way context; no duplicate star identity is created.

## Verification

- Deterministic source/product/manifest tests: PASS.
- Full Scientific Cartography suite: 198/198 PASS.
- Phase 7 browser matrix: desktop 1440×900, tablet 768×1024, mobile 390×844 PASS.
- Locales: en-US, zh-TW, ja-JP, ko-KR PASS.
- SAP/PDCSAP selector, quality filter, exports, compatibility states, Track A URL and responsive overflow: PASS.
- Phase 6 browser regression: PASS.
- Console / HTTP / network failures in Phase 7 browser gate: 0 / 0 / 0.
- Local Track A clean-profile harness initially remained `initialized: false` under a GPU-disabled headless session. Production WebGL verification with SwiftShader succeeded: the one-shot return restored `milky-way`, canonical object `kepler-target:757450`, and the Kepler-75 object card.
- Production Track A emitted three HTTP 500 responses from the independent `pcs-backend.uranusastudio.workers.dev/api/domain-readiness` control-plane endpoint. The viewer, object identity, WebGL and return-state restoration still succeeded; this is recorded as `BLOCKED_BY_INFRASTRUCTURE` for that unrelated readiness feed, not as missing scientific data.

## Frozen hashes

- 114 scientific registry: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- 68 temporal registry: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- HMSFR normalized source: `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed`.

## Release state

- Product commit / non-force push: `58045260` on `origin/main`.
- Cloudflare product deployment: `b958cbac-a485-4add-89a2-a309afce7180`, `completed / success`.
- Deployment-specific URL, Pages alias and custom domain all returned the Phase 7 registry with HTTP 200.
- Runtime SHA parity: 9 runtime assets × 3 hosts = 27/27 PASS.
- Production browser: Phase 7 3/3 viewports and 4/4 locales PASS; Phase 6 regression PASS; HMSFR 3/3 viewports PASS with 199/199 rows and WebGL.
- Production Phase 7 console / HTTP / network failures: 0 / 0 / 0.
- HUMAN ACCEPTANCE: PENDING.
- FORMAL FREEZE: NO.
