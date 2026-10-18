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
- Report finalization: pending production verification

## PUSH

PENDING — conditional release gates passed locally; no force-push will be used.

## DEPLOY

PENDING — established Cloudflare Pages Git integration project: `pcs-observatory`.

## PRODUCTION QA

PENDING.

## PRODUCTION ASSET HASHES

PENDING.

## UNRESOLVED ISSUES

- Two inherited full-regression failures remain in `deploy-cache-tokens.test.js`; they are reported separately and are not described as a full-regression pass.
- Human acceptance remains pending.
- Formal freeze remains NO.
