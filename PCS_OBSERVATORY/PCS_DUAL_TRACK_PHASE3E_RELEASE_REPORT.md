# PCS Observatory Dual-Track Phase 3E Release Report

Status: **LOCAL QA PASS — RELEASE PENDING**

## Backbone placement

Observation source → normalized catalog snapshot → eligibility and distance-quality contract → Cesium representation → routing/search/detail UI.

## Scope

- Track A: HOLD; retain Gaia EDR3 reference-only imagery and representative center anchors.
- Track B: expose ATNF v2.8.1 eligibility and distance-quality evidence; prohibit exact Focus for model-derived DM positions.
- Preserve all catalog rows, angular rendering, source classifications, HEASARC 4/4 behavior and prior accepted large-scale features.
- Keep TDE disabled and GW metadata-only without fabricated event geometry.

## Acceptance criteria

1. ATNF snapshot identity, 4,393 total/eligible and 0 excluded reproduce from local bytes.
2. Classification counts reproduce as 3,551 catalog pulsars, 817 MSP and 25 magnetar-subset records.
3. Distance quality reproduces as 4,275 DM-model, 44 unresolved-literature-with-value and 74 no-distance records.
4. Angular Sky remains 4,368 ordinary pulsars plus 25 separately routed magnetars.
5. DM-model records cannot exact-Focus; HEASARC candidates remain angular-only and Focus-disabled.
6. en / zh-TW / ja / ko and 1440×900 / 768×1024 / 390×844 pass rendered QA.
7. Frozen 114/68 registries remain byte-identical.
8. Release proceeds only after local deterministic, browser, visual and regression gates pass.

## Local release evidence

- Deterministic/scientific/accepted-product tests: **64/64 PASS**.
- Syntax and `git diff --check`: PASS.
- ATNF snapshot: 4,393 total; 4,393 angular eligible; 0 excluded; duplicate IDs 0; duplicate canonical names 0.
- Four-language exact classification/distance-quality summaries: PASS.
- Real Chrome/Cesium/WebGL: PASS.
- Viewports: 1440×900, 768×1024 and 390×844 PASS; no horizontal overflow.
- Angular rendering: 4,368/4,368 ordinary pulsars; deterministic display sample not required.
- Search and Focus restriction: `PSR J1036-8317` resolved as `POSITION_3D_MODEL_DERIVED · DM_BASED`; exact Focus disabled.
- Phase 3C/3D browser regression: PASS, including reference-only Magellanic image, LMC/SMC anchors, HEASARC 4/4, `RX J1308.8+2127` CANDIDATE and 4,368/4,368 pulsars.
- Related console errors: 0. Related required-asset failures: 0.
- Visual QA: PASS; no BLOCKER or MAJOR issue. Surrounding Milky Way, routing controls and Magellanic views remained stable.
- Evidence: `test-results/dual-track-phase3e-local/` and `test-results/dual-track-phase3e-regression/`.
- Frozen registry SHA-256 values remained byte-identical:
  - 114-product: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`
  - 68-temporal: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`

Git commits, push, Cloudflare deployment, runtime parity and production browser QA remain to be recorded after release.

Human acceptance: **PENDING**. Formal freeze: **NO**.
