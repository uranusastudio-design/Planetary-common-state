# app.js release-integrity reconciliation

Date: 2026-11-22 (Asia/Taipei).

The user requested production deployment of the verified 4D Viewer after the inherited `app.js` integrity failures were disclosed. This change repairs the missing release-metadata history for the **already deployed application**. It does not modify `app.js`, admit new residual-panel behavior, or declare scientific or human acceptance.

## Evidence

The old recorded hash `3f2418bcfb508882af9479b163794b44397fbc8435b488678b1c8d6c1a501cd8` exactly matches `b85c859a:PCS_OBSERVATORY/app.js`. The current local file, `origin/main` at `fd86ddfa2ff2391568920faf0811af340f3faf69`, and a fresh HTTPS response from the production site are byte-identical: 390,667 bytes, SHA-256 `ea24b23ffa7e3126f22afeec9a3ea04e9d51fbfcc878dc2b1f47336c9c3e8dcc`. Version-normalized hashes are the same as raw hashes for these files. See [byte-parity.json](evidence/pcs-app-release-readmission-20261122/byte-parity.json).

Only these source commits changed `app.js` after the recorded baseline:

| Commit | Existing change |
|---|---|
| `c5188d75af2a3cb81eb00dfba611f34c1162a5d2` | Evidence Explorer region/type selectors and placement/coverage labels |
| `dec9d713a3a53df2f77f83833989cac844dbea24` | Evidence Explorer gridded values returned by the selected window |
| `36da0d808ba0a046e5978bd960081cccddb13f6d` | Information observation-system note and its existing call from `renderResidualState` |

Aggregate source difference: **1 file changed, 131 insertions(+), 2 deletions(-)**. The third commit touches the previously frozen residual call path; this record explicitly identifies that historical fact. It does not infer scientific acceptance from deployment or approve new changes to that path. All three changes were already in the currently served main before this 4D release.

## Minimal repair

`PCS_OBSERVATORY/frozen-assets.json` now appends one re-admission event carrying the previous/current hash, exact release commits, diffstat, authorization context and evidence path. The old history is retained. The file remains in the guarded asset set; the same unchanged tests continue to hash it and reject future unrecorded edits. No exemption, ignored file or weakened assertion was introduced.

`app.js`, its runtime cache reference, Scientific Cartography artifacts, the Cartography freeze baseline and all pinned scientific inputs are unchanged. Re-admission is of existing production bytes only; it preserves current behavior while restoring the release metadata chain.

## Historical status addendum

The earlier audit and implementation reports correctly recorded two inherited failures at the time they ran. Those historical logs are retained. They are resolved by this documented release-metadata reconciliation, not by changing the application source or retroactively treating the earlier failed checks as passing. HA-03/HA-04 and the stated scientific limitations are separate from this integrity repair and are not upgraded here.

## Verification executed

35/35 checks passed across `deployment-closure-coverage.test.mjs`, `deploy-cache-tokens.test.js`, `dependency-closure.test.mjs` and `pcs-evidence-panel.test.mjs`; see [tests.log](evidence/pcs-app-release-readmission-20261122/tests.log). The unchanged Cartography freeze checker passed its original tree and 12 input pins. `git diff --check` passed; no source changes to app.js or Scientific Cartography.
