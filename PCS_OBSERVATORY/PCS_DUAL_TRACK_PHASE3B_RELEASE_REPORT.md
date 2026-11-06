# PCS Observatory Dual-Track Phase 3B Release Report

## Release scope

Observation Registry → source contracts → scale/class routing → Cesium representation → object-card/search/focus interface.

## Track A

- Adds a versioned Magellanic source contract with two representative LMC/SMC center anchors.
- Separates angular direction, center distance, uncertainty, representative status and limitations.
- Does not generate individual 3D stars, galaxy shapes, depths, bridge geometry or motion.

## Track B

- Preserves the accepted 4/4 HEASARC neutron-star angular layer and ATNF v2.8.1 semantics.
- Keeps `RX J1308.8+2127` as `CANDIDATE` with distance `UNKNOWN / NOT APPLIED`.
- Converts TDE metadata from generic missing to explicit `SOURCE_GAP / DISABLED`; no event records are fabricated.

## Scientific contract

- `OBSERVED`, `INFERRED`, `REPRESENTATIVE`, `CANDIDATE` and `UNKNOWN` remain distinguishable.
- The frozen 114-product and 68-temporal registries are byte-hash gated.
- CF2/CF4, Cosmic Web, Observable Universe and GW HEALPix behavior are outside this change.

## Release gates

### Local deterministic and scientific QA

- Relevant deterministic/scientific/accepted-product regression: **101/101 PASS**, 0 fail.
- Frozen registry SHA-256:
  - 114-product registry: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`
  - 68-temporal registry: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`
- `git diff --check`: PASS.

### Local browser QA

- Real Chrome / Cesium / WebGL: PASS.
- Magellanic: two anchors loaded; LMC selected; physical representative-anchor Focus changed the camera; source distances 49.59 / 62.44 kpc; imagery remained `SOURCE_GAP`.
- Neutron star: `ANGULAR SKY` 4/4 eligible directions; `RX J1308.8+2127` remained `CANDIDATE`; distance not applied; Focus disabled.
- Viewports: 1440×900, 768×1024, 390×844; no horizontal overflow; scientific axis and object card remained available.
- Locales: en, zh-TW, ja, ko state PASS.
- Relevant console errors: 0. Relevant required-asset/network failures: 0.
- Acceptance harness waits for completed Milky Way selection and enabled neutron-star control state; it does not rely on a fixed production-load delay.
- Evidence: `test-results/dual-track-phase3b-local/`.

## Visual QA result

### Result

PASS

### Screens Checked

- Magellanic representative-anchor view, 1440×900.
- Neutron-star Angular Sky, 1440×900, 768×1024, 390×844.

### Regression Check

No BLOCKER or MAJOR visual regression observed. The sparse Magellanic view is intentional because no unsupported galaxy shape or imagery is generated. Existing surrounding Milky Way visualization, controls and object card remain stable.

### Remaining Validation

None at the automated release-gate level. Human scientific/visual acceptance remains pending.

## Git and production release evidence

- Product commit: `f7a7f6eb5ba134118de5b6531efd7b792af9ab2e`.
- Push: normal non-force push to `origin/main`.
- Automatic Pages record `2435b5d3-ba1a-48cf-b070-9d8e54c1161e` reported Active but served stale/404 deployment content and was not accepted.
- Explicit production deployment: `ff1f00ec-2d28-4d64-affe-15cfd195a188`.
- Deployment source: `f7a7f6e` / branch `main`.
- Runtime SHA parity: five critical assets matched local bytes on the deployment hostname, Pages alias, and custom domain (**15/15**).
- Production browser QA: PASS on `https://planetarycommonstate.org/PCS_OBSERVATORY/?v=f7a7f6eb-phase3b-production`.
- Production Magellanic: two anchors; LMC focus/camera PASS; source distances and `SOURCE_GAP` imagery semantics retained.
- Production neutron star: 4/4 eligible angular directions; candidate and disabled physical Focus retained.
- Production viewports/locales: 3/3 viewport states and 4/4 locale states PASS; relevant console errors 0; relevant network failures 0.
- Production evidence: `test-results/dual-track-phase3b-production-f7a7f6eb/`.

A successful software gate does not constitute scientific external acceptance.

- Human acceptance: **PENDING**
- Formal freeze: **NO**
