# Phase 9.0 — Scientific Temporal Analysis & Validation

## Scope and evidence status

- **Fact:** Phase 8 HUMAN PASS was appended to the acceptance ledger and PCS Work Log without rewriting the historical Phase 8 report.
- **Definition:** Every Phase 9 numerical output is `DERIVED_ANALYSIS` over immutable Kepler DR25 source cadences. Source measurements and derived results remain visually and semantically separate.
- **Limitation:** Descriptive variability is not evidence of a transit, stellar activity, orbital dynamics, or causation. Quality zero means no source pipeline flags were raised; it does not establish physical perfection.
- **Release state:** Automated implementation, deployment, and Production QA passed. HUMAN ACCEPTANCE is pending. FORMAL FREEZE is NO.

## Scientific contract and implementation

The versioned `pcs-temporal-analysis-contract-v1` records analysis identity, canonical object, source product IDs and hashes, selected quarters and inclusive BJD_TDB windows, source variable, processing level, quality selection, valid/missing counts, method and version, parameters, results, uncertainty policy, limitations, scientific status, and provenance.

- Temporal selection supports quarter selection, arbitrary valid inclusive BJD_TDB ranges, multiple non-overlapping windows, explicit gaps, quality filtering, distinct SAP/PDCSAP variables, and reset to source view.
- Statistics include source and quality-selected cadence counts, finite/missing counts and fraction, quality-bitmask distribution, mean, median, min/max, Welford population and sample standard deviations, MAD, flux range, relative variability, and source-reported uncertainty summaries.
- Source-reported measurement errors, empirical sample variability, and derived-estimate uncertainty remain separate. Confidence intervals are unavailable because independence, autocorrelation, covariance, and systematic-error models were not established.
- Within-quarter same-variable source-flux windows are descriptively comparable. Cross-quarter absolute source flux is `TRANSFORM_REQUIRED`; the only admitted transform is the declared `PCS_KEPLER_QUARTER_MEDIAN_RELATIVE_PPM_V1`, which records per-quarter normalization and preserves original flux. SAP and PDCSAP comparisons are `INCOMPATIBLE`.
- Dynamic exports provide scientific JSON, CSV, SVG, and an analysis manifest with source hashes, selections, methods, quality rules, uncertainty policy, limitations, and deterministic generation metadata. Phase 7 and Phase 8 exports were not overwritten.

## Source integrity and reproducibility

- Source rows: 69,302 across Q1–Q17.
- Accepted Phase 7 Q2 snapshot SHA-256: `eae0d2885dc63107792ad0472b27b4193e6dc36693f20c1b11da972230797ea5`.
- Phase 8 source catalog SHA-256: `e6701e98793c8f2070f1ebec06cd703f32e4f0d2f758b783d4773871e145944c`.
- Frozen 114-product registry: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- Frozen 68-product temporal registry: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- HMSFR normalized source: `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed`.
- Phase 9 output-tree deterministic digest: `d0a7b47b1b68cc86f4e8c67536c1eecf35e7670b12b2b45ab1461eec5a6c85d2` before and after rebuild.

## Verification

- Phase 9 independent fixture/numerical checks: 41/41 PASS.
- Scientific Cartography deterministic suite: 205/205 PASS.
- Local Phase 9 browser: desktop 1440×900, tablet 768×1024, mobile 390×844; en-US, zh-TW, ja-JP, ko-KR; PASS with zero console exceptions, HTTP errors, network failures, or horizontal overflow.
- Local Phase 8 and Phase 6 browser regressions: PASS. Phase 7 first run returned the previously observed transient false; immediate clean rerun passed all three viewports and four locales with zero console/HTTP/network failures.
- Visual review: source/derived hierarchy, selectors, windows, status, and source curve were readable on desktop and mobile; no clipping or horizontal overflow was observed.
- Production Phase 9 on the deployment-specific host and custom domain: 3/3 viewports and 4/4 locales PASS; 69,302 source rows, 17 quarters, two default analyses, `DERIVED_ANALYSIS`, exports, comparison states, reset behavior, Track A URL, and zero console/HTTP/network failures.
- Production Phase 8, Phase 7 clean rerun, and Phase 6 browser regressions: PASS.
- Production HMSFR: 3/3 viewports, WebGL true, 199/199 rows, zero exceptions/network failures.
- Production Track A return: Milky Way context, canonical object card `kepler-target:757450`, Kepler-75 title, and confirmed-exoplanet content PASS; zero exceptions/HTTP/network failures.
- Runtime byte parity: 27 Phase 9/source-closure assets across deployment-specific, Pages alias, and custom-domain hosts = 81/81 SHA-256 PASS.

## Production issues found and corrected

1. The browser runtime used Node's `global` identifier. It was corrected to `globalThis`.
2. Clean Production navigation exposed a late-listener race. The Phase 9 workspace now replays `PCSCartographySelectionState`, matching the established gallery/viewer architecture.
3. The race fix initially reused the v1 module URL and could receive old cached bytes. The workspace and engine import closure now use `phase9-temporal-analysis-v2` cache tokens.
4. Early checks against new deployment-specific hostnames encountered Cloudflare `Deployment Not Found` before edge/DNS readiness. Those runs were rejected as evidence; final QA used a fresh Chrome profile only after the host returned the deployed HTML and assets.

## Release record

- Branch: `codex/phase9-temporal-analysis-20261028`.
- Product commit: `90a0c5c4def32d7ea012b8dfb546a417bb5b871b`.
- Runtime correction commits: `0b1da659` and `aefdf456`.
- Final Production source before this report-only commit: `aefdf456`.
- Accepted product deployment: `53f2aedf-2ad0-4821-bdb8-73ff6cd2582c`, Active.
- Product URL: `https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/?object=kepler-target%3A757450&product=temporal-analysis-workspace`.
- Track A return URL: `https://planetarycommonstate.org/PCS_OBSERVATORY/?cartographyReturn=1&context=milky-way&object=kepler-target%3A757450`.
- HUMAN ACCEPTANCE: **PENDING**.
- FORMAL FREEZE: **NO**.

