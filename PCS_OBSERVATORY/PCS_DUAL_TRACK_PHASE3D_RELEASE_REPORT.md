# PCS Observatory Dual-Track Phase 3D Release Report

Status: **LOCAL QA PASS — RELEASE PENDING**

## Backbone placement

Observation Registry → source eligibility contract → object/event routing → Cesium representation → scientific routing interface.

Upstream scientific records and coordinate transforms are unchanged. The downstream change adds a visible eligibility summary only when the Neutron Star filter is enabled.

## Product scope

- Track A: HOLD; no new imagery, overlay, geometry or renderer.
- Track B: show 1 confirmed pulsar, 1 candidate, 2 catalog INS, 0 unknown, 4 angular-only and 0 distance-supported records.
- Preserve 4/4 Angular Sky behavior and disabled physical Focus.
- Keep TDE disabled and GW probability geometry unimplemented.
- Add en / zh-TW / ja / ko summary copy and responsive 3-column / 2-column layouts.

## Acceptance criteria

1. Exact HEASARC evidence counts render only with the enabled Neutron Star filter.
2. Classification labels remain distinct in all four locales.
3. Angular Sky remains 4/4; distance-supported remains 0; Focus remains disabled.
4. TDE remains `SOURCE_GAP / DISABLED`; GW remains metadata-only.
5. 1440×900, 768×1024 and 390×844 render without blocking layout defects.
6. Frozen registry hashes remain byte-identical.
7. Relevant deterministic, browser, network and console gates pass before release.

## Release evidence

### Local deterministic and scientific QA

- Relevant deterministic/scientific/accepted-product regression: **47/47 PASS**, 0 fail.
- `git diff --check`: PASS.
- Frozen registry hashes remained byte-identical:
  - 114-product: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`
  - 68-temporal: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`

### Local browser and visual QA

- Real Chrome / Cesium / WebGL: PASS.
- New summary: 1 confirmed pulsar, 1 candidate, 2 catalog INS, 0 unknown, 4 angular-only, 0 distance-supported.
- Scientific restrictions: 4/4 Angular Sky; candidate search retained; physical Focus disabled; distance not applied.
- Locales: en / zh-TW / ja / ko PASS.
- Viewports: 1440×900, 768×1024 and 390×844 PASS; no horizontal overflow; 3-column desktop/tablet and 2-column mobile summary layouts rendered.
- Relevant console errors: 0. Relevant required-asset failures: 0.
- Phase 3C regression browser gate: PASS, including reference-only Magellanic imagery, LMC/SMC anchors, 4/4 neutron stars and 4,368/4,368 ordinary pulsars.
- Visual QA: PASS; no BLOCKER or MAJOR issue in the rendered summary panel. Surrounding axis, viewport and object card remained stable.
- Evidence: `test-results/dual-track-phase3d-local/` and `test-results/dual-track-phase3d-phase3c-regression/`.

Git, Cloudflare deployment, runtime parity and production browser QA remain to be recorded after release.

Human acceptance for the new Phase 3D summary remains **PENDING**. Formal freeze: **NO**.
