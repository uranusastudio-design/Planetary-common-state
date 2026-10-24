# PCS Observatory Dual-Track Phase 3D Release Report

Status: **PRODUCTION QA PASS — HUMAN ACCEPTANCE PENDING**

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

### Git and production release

- Product and local evidence commit: `4ae25b60`.
- Report normalization commit: `81177240` (`811772401451d31509d47e7d807c7fbe206579c4`).
- Non-force push: `origin/main` advanced from `11c91e47` to `81177240`.
- Automatic Cloudflare deployment `e852e855-7a82-457f-a7b6-694fa94624a3` reported Active but did not expose the expected `/PCS_OBSERVATORY/` runtime; it was not accepted as production evidence.
- Accepted explicit production deployment: `e516edc7-adfb-401c-91e6-6569bc0c665d`, source `8117724`, URL `https://e516edc7.pcs-observatory.pages.dev`.
- Deployment staging excluded only two offline, non-runtime raw source archives that exceed the Pages file limit; no runtime product asset was excluded.

### Production runtime parity

- Compared `index.html`, `deep-space.js`, `deep-space-routing.js` and `deep-space.css` against the reviewed worktree.
- Deployment hostname, `pcs-observatory.pages.dev` and `planetarycommonstate.org`: **12/12 SHA-256 comparisons PASS**.
- Production URL: `https://planetarycommonstate.org/PCS_OBSERVATORY/?v=81177240-phase3d-production`.

### Production browser and visual QA

- Phase 3D real Chrome / Cesium / WebGL gate: PASS.
- Exact summary counts in en / zh-TW / ja / ko: PASS.
- 1440×900, 768×1024 and 390×844: PASS; no horizontal overflow.
- Neutron Star Angular Sky: 4/4; candidate search retained; physical Focus disabled; related console errors 0; related required-asset failures 0.
- Phase 3C production regression: PASS, including Gaia reference-only Magellanic semantics, source-backed LMC/SMC anchors, 4/4 neutron stars and 4,368/4,368 pulsars.
- An initial browser initialization attempt ended before the page-ready condition. A later run observed only the pre-existing external evidence-panel API warnings; the completed scoped regression contained 0 relevant errors and 0 relevant asset failures.
- Screenshot review: PASS; desktop, tablet, mobile and Magellanic views showed no BLOCKER or MAJOR visual defect.
- Evidence: `test-results/dual-track-phase3d-production-81177240/` and `test-results/dual-track-phase3d-production-regression-81177240/`.

Human acceptance for the new Phase 3D summary remains **PENDING**. Formal freeze: **NO**.
