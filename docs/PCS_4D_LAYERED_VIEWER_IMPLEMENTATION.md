# PCS 4D Layered Viewer — implementation and release record

Implementation started: 2026-11-19. Release verification resumed: 2026-11-22 (Asia/Taipei).

This is the isolated implementation following [the first-round audit](PCS_4D_LAYERED_VIEWER_AUDIT.md). The user subsequently authorized implementation and deployment. The audit's historical “design only” status describes that earlier delivery, not the current task.

## Scope

Entry: `PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/`.

The page provides quaternion camera rotation, orthographic XY/XZ/YZ presets, pan/zoom/reset, object targeting/follow, multi-object framing, ten independent display layers, a stored-sample timeline, pairwise analysis and scientific/presentation exports. It uses the original frozen temporal products without rewriting or regenerating them.

The source adapter admits Earth, Mars, Neptune, Pluto and Eris, each with 64 stored positions between 2026-06-01 and 2026-08-01. Only the exact stored state-vector epoch has velocity. Missing velocities remain null. Both artifact byte hashes and scientific payload hashes are checked. The original generator, UTC-input-to-TDB-evaluation mapping, validation reports and coordinate-frame evidence are pinned in `data-manifest.json`. These are model-derived ephemeris products, not direct observations. Unknown upstream licensing and covariance remain explicitly unknown.

The scientific module is independent of the renderer. It distinguishes:

- `PROJECTED_CROSSING`: intersection candidates of displayed sample-connectivity segments, never a claim of a physical 3D intersection.
- `SAMPLED_GEOMETRIC_MINIMUM`: closest stored points with independently chosen epochs, never an exact MOID.
- `SAMPLED_TEMPORAL_MINIMUM_CANDIDATE` / `BOUNDARY_MINIMUM`: minima among exactly matching epochs. Events between stored samples can be missed.

There is no continuous propagation, interpolation, gap filling, collision prediction, exact-MOID solver or schematic-coordinate editing in this release. Orbital inclination uses an admitted state vector and a named reference plane; node labels require a sample on that plane. No hypothetical node position is invented.

2026 ED138 remains `SOURCE_PENDING`: the audit obtained real JPL Horizons outputs, but MPC identity, covariance, licensing and admitted validity remain incomplete. It is not registered as a drawable orbit. Level 14/15 units and purple-bubble geometry remain outside this implementation and unverified.

## Protection and integration

The branch retains both recovered local commits (`482fbf78`, `6022744b`) and merges all ten newer remote-main commits through `fd86ddfa` in merge `2a94d06f`. Remote work was not rolled back. New implementation changes stay within the experimental directory and documentation; original Observation Body, Scientific Cartography, Phase 10 contracts and source artifacts are unchanged by this implementation.

Cartography freeze validation covers tree `a4254c01ccc19fce2d6e67eb9d69bba973b9ac9b` and 12 pinned external inputs. The return inventory still contains 170,257 canonical IDs with zero missing Cartography return IDs. The previously repaired 314 rows remain present.

## Verification and reproduction

From the repository root:

```sh
node --test PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/science.test.mjs PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/data.test.mjs
node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/verify-release.mjs
python scripts/verify-cartography-freeze.py
git diff --check
```

The data tests reproduce all 320 stored positions against the pinned original evaluator. This happens only in tests: the runtime adapter never evaluates or interpolates a new sample. Synthetic analytic fixtures are exclusively test inputs and never enter the product registry.

Baseline regression: 77 existing tests passed, including data return and temporal/Phase 10 paths. The unchanged Phase 10 browser suite passed desktop (1440), tablet (768), mobile (390), four locales and zero uncaught errors, HTTP errors or network failures. Earth + Mars remains `COMPARABLE_WITH_LIMITATIONS`; Kepler-75 + Earth remains `NOT_COMPARABLE`.

The isolated `release-manifest.json` records every executable, stylesheet, page and admission manifest byte hash; `verify-release.mjs` verifies that module imports stay within that declared closure. It does not alter or rebaseline the existing application's release guards.

## Publication boundary

The isolated branch preview was authorized and verified. At preview delivery, production promotion was blocked by the pre-existing application integrity mismatch: live/main `app.js` SHA-256 is `ea24b23ffa7e3126f22afeec9a3ea04e9d51fbfcc878dc2b1f47336c9c3e8dcc`, while the frozen baseline is `3f2418bcfb508882af9479b163794b44397fbc8435b488678b1c8d6c1a501cd8`. This implementation neither changes that file nor signs off unrelated changes by moving its baseline. The 2026-11-22 renewed production request is now covered by [controlled release-metadata reconciliation](PCS_APP_RELEASE_READMISSION_20261122.md), which resolves this historical blocker using unchanged, already-deployed bytes and exact commit evidence. It does not modify application behavior or scientific acceptance. Actual deployment status is recorded separately after release.

Human acceptance is still provisional; HA-03 and HA-04 remain pending. No formal freeze or Phase 11 start is declared. Browser automation is software acceptance evidence, not a replacement for the user's scientific/human acceptance.

## Final isolated acceptance

20/20 new science/source tests passed. The browser acceptance passed camera/layer immutability, five-body comparison, sample timeline, seven downloads, selected-range contract metadata, delayed-hash export during playback/camera changes, 390px mobile layout, and partial/total source failure; no page errors. Evidence: [browser report](evidence/pcs-4d-layered-viewer-implementation/viewer-report.json), [desktop](evidence/pcs-4d-layered-viewer-implementation/viewer-desktop.png), [mobile](evidence/pcs-4d-layered-viewer-implementation/viewer-mobile.png).

Reproduce the browser check with installed Playwright:

```sh
NODE_PATH=/opt/codex/runtimes/codex-primary-runtime/dependencies/node/node_modules node PCS_OBSERVATORY/experimental/pcs-4d-layered-viewer/browser.acceptance.cjs
```
