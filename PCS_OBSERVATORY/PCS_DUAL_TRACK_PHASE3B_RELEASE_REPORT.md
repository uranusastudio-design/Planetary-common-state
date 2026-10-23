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

Production bytes and production browser behavior are pending release deployment.

A successful software gate does not constitute scientific external acceptance.

- Human acceptance: **PENDING**
- Formal freeze: **NO**
