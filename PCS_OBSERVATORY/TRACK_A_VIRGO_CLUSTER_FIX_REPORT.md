# Track A Virgo Cluster Final Release Report

**Date:** 2026-10-19 (Asia/Taipei)
**Scope:** Level 11 — Virgo Cluster visual remediation and multilingual release gate
**Human acceptance:** PENDING
**Formal freeze:** NO

## ACTUAL BASE

- Initial reference base: `e7caf93306c726f74f9eb137f8bcbd81e2b31ba5`.
- During the pre-push gate, `origin/main` advanced to `4613cc1cbf2ab1be35b5e395965b3e1d840aa8e0`.
- The scoped change was rebased normally without force-push or conflict.
- Runtime commit after rebase: `9b839e93848183be055971a1f64b6cccc4cf699c`.

## MULTILINGUAL QA

**PASS (local).** The supported languages are `en`, `zh-TW`, `ja`, and `ko`. Each language was rendered in real Chrome at:

- Desktop `1440×900`
- Tablet `768×1024`
- Mobile `390×844`

All 12 combinations preserved a localized Virgo title, readable level / GALACTIC / epoch / position indicators, reachable Back and navigation controls, no horizontal document overflow, and no missing control text. The browser gate used cache-disabled reloads so stale runtime assets could not satisfy the result.

## LABEL COLLISION

**PASS.** M60, M87, M86, and M84 remained identifiable when selected. The deterministic rendered-frame label layout reported zero visible label collisions at all required viewports.

## TABLET HEADER

**PASS.** At `768×1024`, the header, epoch, controls, position indicator, and Back control were visible and non-overlapping in all four languages.

The final multilingual gate also found and corrected two previously unmeasured layout defects:

1. Desktop epoch text was being ellipsized.
2. Desktop position indicator and Back control intersected.

Both defects were rerendered and rechecked after the minimal CSS correction.

## SCIENTIFIC INVARIANTS

**PASS.**

- EVCC galaxies: **1,589**
- Members: **1,028**
- Possible members: **561**
- Individual `distanceMpc` values remaining `null`: **1,589 / 1,589**
- Cluster reference distance: **16.5 Mpc**, still labeled as a representative cluster/navigation reference rather than an individual member distance
- Canonical coordinate payload: unchanged; no scientific asset file was modified
- Artificial rigid boundary fields: **0**
- Virgo Track B products: **5**, unchanged
- Frozen 114-product registry SHA-256: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7`
- Frozen 68-temporal registry SHA-256: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`
- Scientific formulas and provenance files changed: **0**

## TARGETED TESTS

**14 / 14 PASS** after rebase.

The real Chrome/CDP gate also passed:

- Four supported languages × three required viewport sizes
- M87 search, selection, and focus
- M60 / M87 / M86 / M84 selected-state label visibility
- Trusted wheel zoom and pointer drag
- Nearby Galaxy Groups → Virgo → Laniakea continuity
- Laniakea points: **2,387**
- Required console errors: **0**
- Required Virgo/Phase-4B network failures: **0**

## FULL REGRESSION

**3161 total / 3153 PASS / 2 FAIL / 6 SKIP.**

This report does **not** claim full-regression PASS. The two failures are the pre-existing `deploy-cache-tokens.test.js` scene-closure/token assertions. They reproduce on the prior `e7caf933` base and remain present in the rebased `origin/main`; this Virgo remediation did not modify their test or scene-closure implementation. All six newly added Virgo assertions pass.

## COMMIT

- Runtime: `9b839e93848183be055971a1f64b6cccc4cf699c`
- Release report and production evidence: finalized after production verification in the subsequent documentation commit.

## PUSH

**PASS.** Normal non-force push to `origin/main` completed. The remote was fetched immediately before release; the scoped runtime commit was rebased onto the actual concurrent base before push.

## DEPLOY

**PASS.** Established Cloudflare Pages Git integration project: `pcs-observatory`.

- Runtime/report deployment: `3327588a-a59a-415b-8cf3-49e463c984d1`
- Cloudflare source commit: `91dc02c`
- Environment: Production / `main`
- Status: Active

## PRODUCTION QA

**PASS.** Production was tested at `https://planetarycommonstate.org/PCS_OBSERVATORY/` with Chromium/CDP and WebGL 2.0.

- Four languages × desktop/tablet/mobile: PASS in two consecutive complete reruns
- Label collision count: 0
- Tablet header overlap: 0
- M87 search / selection / focus: PASS
- M60 / M87 / M86 / M84 selected states: PASS
- Nearby Galaxy Groups → Virgo → Laniakea: PASS
- Viewer / Cesium canvas: 1 / 1
- Required console errors: 0
- Required network failures: 0
- WebGL: `WebGL 2.0 (OpenGL ES 3.0 Chromium)`

The first production attempt observed one desktop label-collision assertion immediately after deployment activation. Runtime hashes already matched; two independent cache-disabled full reruns then passed all 12 locale/viewport screens without reproducing the collision. The first observation is retained below rather than erased.

## PRODUCTION ASSET HASHES

- `PCS_OBSERVATORY/index.html`: `05ba803065ac65881b88b0e2de6a6c12adfa467d8a4131edbb8fa9d2e914ddd9`
- `PCS_OBSERVATORY/deep-space.css`: `9a7b5580c825afbeae8a3308faeffe40a41d162c2597075ba97cde168cc2ec93`
- `PCS_OBSERVATORY/virgo-cluster-layer.js`: `7ea859f5f74d9cf5eb1d9646e024dc0865d7df1540501a82136e7ea957775973`

Each hash matched the committed local file, the deployment-specific Pages URL, and the custom production domain.

## UNRESOLVED ISSUES

- Two inherited full-regression failures remain in `deploy-cache-tokens.test.js`; they are reported separately and are not described as a full-regression pass.
- One initial production collision assertion did not reproduce in two consecutive complete reruns with identical deployed asset hashes. It remains recorded as a non-reproduced warning rather than silently discarded.
- Human acceptance remains pending.
- Formal freeze remains NO.
