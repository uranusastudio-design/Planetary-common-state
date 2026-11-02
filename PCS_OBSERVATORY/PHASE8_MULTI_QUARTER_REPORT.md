# Phase 8.0 — Kepler-75 Multi-Quarter Time-Series Comparison

## Scope and evidence status

- **事實 / Fact:** Phase 7 product commit `58045260e994db62305fd9b4757caf48c41bee68` and Production source `7ddd72d7c90fbe8f3ed1345e636884c95b3b130f` have explicit HUMAN PASS. Formal freeze remains NO.
- **定義 / Definition:** Phase 8 extends the accepted Kepler-75 Q2 observation into a source-backed Q1–Q17 comparison. Original SAP and pipeline-corrected PDCSAP remain distinct.
- **計算結果 / Calculation Result:** The optional derived view uses `PCS_KEPLER_QUARTER_MEDIAN_RELATIVE_PPM_V1`: `(flux / finite-quarter-series-median - 1) × 10^6`, independently for SAP and PDCSAP within each quarter before display-only quality filtering.
- **限制 / Limitation:** The derived view is descriptive. It is not stitching, detrending, calibration, transit normalization, orbital phase, or astrophysical inference.

## Source audit

Authority: MAST / STScI Kepler public archive, DR25 long-cadence light-curve FITS for KIC 757450. The verified directory contains Q1–Q17 and no Q0 long-cadence file for this target.

| Quarter | FITS SHA-256 | Rows | Finite SAP/PDCSAP | Quality-zero finite |
|---|---|---:|---:|---:|
| Q1 | `3d6c3f00d0f720dce9eead4a0a1d89bfe4e22242bf910b088dec0a54396344cf` | 1,639 | 1,624 | 1,452 |
| Q2 | `291bb81584632d1a8ca0c3940d9357a49bce15df6f6478b001c49e15780d1ecf` | 4,354 | 4,070 | 2,163 |
| Q3 | `6e7358b23bebe298b08dd5e4249fb8078355208aeed929b89e563e86d69fac52` | 4,370 | 4,134 | 3,227 |
| Q4 | `2d0224fec974c20895029b9486dc3e59a678cf12de7a19be23e7b0fb2127bf93` | 4,397 | 4,108 | 3,901 |
| Q5 | `012bda0df38e4790e2a0393ad815ecc02c1eb0cfc3deaa2c6f489e193d958d5f` | 4,634 | 4,485 | 4,203 |
| Q6 | `bd8cca9c90ef11654cb44d94a18e7403b729bfa3cdca5e78247c7be0dd080c6b` | 4,398 | 4,272 | 2,544 |
| Q7 | `ba386f82451e3c85eb4bbbd497e29f9bdfaa381fa8b41bfd0cddcde98243f346` | 4,375 | 4,226 | 3,301 |
| Q8 | `5069397a801eb7a892c7bab3eb098698c283d7966dfed7ef36d9795c91bc5e44` | 3,279 | 3,106 | 2,955 |
| Q9 | `9311d96762d6fbad3564664e09ab848d26a8eacadc1f16e29927e741a78237e8` | 4,768 | 4,610 | 4,416 |
| Q10 | `dd2734bca9e01929985ee632c5a8d05502d98ee02a14a187000d9cc84b07b9a2` | 4,573 | 4,441 | 2,690 |
| Q11 | `2cf0c05a1f2cfd30cc5a48e7ea13e4458d1495233805b340407bb9b90a4d4375` | 4,754 | 4,473 | 3,348 |
| Q12 | `a5405355f7fb652de34a1893a940ca10c46919b1265c7dca273555671c1c4b4d` | 4,044 | 3,550 | 3,278 |
| Q13 | `0a536f2215a20081f5bd1df07ae413f1428aaa4386b1b6a4d1729bd3e256597f` | 4,421 | 4,243 | 3,973 |
| Q14 | `d446f2f48d77c377af6e3083530658a9612fcce5fd59dd18b0c586c622ffa632` | 4,757 | 4,269 | 3,053 |
| Q15 | `48e3d3226ae7e8158a911fdaa3425b18228fc93af48a56b071058695212465f4` | 4,780 | 4,366 | 3,632 |
| Q16 | `7200bbd30b05cbcaac2cd21bfdc96a0bd6a141d6259d4865485477cca4a741ec` | 4,203 | 3,534 | 3,384 |
| Q17 | `88526473b426da3e2f8f1ea6029041faab3049fe39896f773fc3989dbb60fd82` | 1,556 | 1,284 | 1,219 |

Totals: 17 quarters; 69,302 source rows; 64,795 finite paired SAP/PDCSAP rows; 52,739 quality-zero finite rows. Every source uses `TIME` in `BJD − 2454833`, TDB, with `TIMEDEL = 0.02043359821692 day`, `TIERRELA = 5.78e-7 day`, and no source-header absolute time error.

## Implemented product

- Product: `pcs-cartography:kepler-75:q1-q17-lightcurve:v1`.
- Canonical object: `kepler-target:757450` / Kepler-75.
- Original view: SAP / PDCSAP in `e-/s`, published per-cadence 1-sigma errors, cadence number and SAP quality bitmask.
- Derived view: explicitly selected per-quarter median-relative ppm with separately scaled published errors; median-estimation uncertainty is not propagated.
- Interactions: all-quarter common BJD_TDB axis, single-quarter selection, SAP/PDCSAP selection, uncertainty display, quality-zero filtering, explicit unbridged quarter gaps, Track A return.
- Exports: SVG, scientific JSON, combined CSV, manifest and 17 checksummed quarter shards.
- Cross-study decisions: Phase 7 Q2 `SUBSET_COMPATIBLE`; quarter-presence `TRANSFORM_REQUIRED`; Gaia DR3 proper motion and JPL Horizons `INCOMPATIBLE`.

## Verification

- Scientific Cartography deterministic suite: 204/204 PASS.
- Phase 8 browser: desktop 1440×900, tablet 768×1024, mobile 390×844 PASS.
- Locales: en-US, zh-TW, ja-JP, ko-KR PASS.
- Source/derived views, quarter selection, 1-sigma display, quality filter, exports, compatibility and Track A URL: PASS.
- Phase 7 browser regression: PASS.
- Phase 6 browser regression: PASS.
- Phase 8 console / HTTP / network failures: 0 / 0 / 0.
- Mobile horizontal overflow reproduced from the Phase 8 VIEW selector intrinsic width, corrected with a bounded responsive `min-width: 0` rule, and re-tested with overflow false at all viewports/locales. Human visual acceptance remains pending.
- Local GPU-disabled Track A clean-profile harness reached its 120-second initialization timeout, matching the prior environment-specific behavior. This is not evidence of scientific-data or renderer regression.
- Production Phase 8 browser: desktop 1440×900, tablet 768×1024 and mobile 390×844 PASS; en-US, zh-TW, ja-JP and ko-KR PASS; 69,302 records and 17 quarters loaded; console / HTTP / network failures 0 / 0 / 0.
- Production Phase 7 and Phase 6 browser regressions: PASS. The first Phase 7 Production run returned one transient `null` Track A DOM link at tablet while the scientific product was correct; an immediate clean rerun returned the correct Track A link at all three viewports with 0 / 0 / 0 console / HTTP / network failures.
- Production HMSFR regression: 3/3 viewports PASS, WebGL true, 199/199 rows, exceptions / network failures 0 / 0.
- Production Track A return restored `context=milky-way`, canonical object card `kepler-target:757450`, title Kepler-75 and confirmed-exoplanet content with no runtime exceptions or network loading failures. The independent domain-readiness endpoint returned HTTP 500, so the legacy all-HTTP-zero harness reports false even though Track A identity, navigation and scientific rendering passed.
- Runtime byte parity: 26 assets × deployment-specific, Pages alias and custom-domain hosts = 78/78 SHA-256 PASS.

## Preserved hashes

- 114-product scientific registry: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`.
- 68-product temporal registry: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- HMSFR source: `b70628f9785553a9953b73e8f330811d4978de71a36153168a983db6b09920ed`.
- Phase 7 Q2 snapshot: `eae0d2885dc63107792ad0472b27b4193e6dc36693f20c1b11da972230797ea5`.
- Phase 8 source catalog: `e6701e98793c8f2070f1ebec06cd703f32e4f0d2f758b783d4773871e145944c`.
- Phase 8 deterministic manifest: `5c461bb93ad554088e8e932c5cc8c0dcaf57c0deb6be0ee63ce12c3b03146a87` before and after rebuild.

## Release state

- Branch: `codex/phase8-multi-quarter-20261028`.
- Product commit: `aec287a14edfd6fb2d93fb18235d3797fff76692`.
- Production source commit for the product deployment: `aec287a14edfd6fb2d93fb18235d3797fff76692`.
- Production deployment: `29b4d3a7-9a62-4fcb-966e-ce9d52272bf1` (`completed / success`).
- Product URL: `https://planetarycommonstate.org/PCS_OBSERVATORY/scientific-cartography/?object=kepler-target%3A757450&product=multi-quarter-time-series`.
- Track A return URL: `https://planetarycommonstate.org/PCS_OBSERVATORY/?cartographyReturn=1&context=milky-way&object=kepler-target%3A757450`.
- Deployment-specific host: `https://29b4d3a7.pcs-observatory.pages.dev`.
- Pages alias: `https://pcs-observatory.pages.dev`.
- Production SHA parity: 78/78 PASS (26 Phase 8 runtime assets × 3 hosts).
- Independent `pcs-backend.uranusastudio.workers.dev/api/domain-readiness` HTTP 500 warning remains tracked as control-plane infrastructure, not scientific rendering.
- HUMAN ACCEPTANCE: PENDING.
- FORMAL FREEZE: NO.
