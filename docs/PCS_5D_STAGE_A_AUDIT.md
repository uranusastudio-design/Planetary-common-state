# 5D Laboratory · Stage A audit and task contract

Date: 2026-11-28, Asia/Taipei. Baseline `155f718eb596fd7a63bfa5d31a0123ce9936f3d5`; branch `codex/5d-geometric-evolution-lab`.

The unrelated source-directory UI task is paused and saved on `codex/deep-space-source-ui`, local commit `f266dfcd`. It is not included here or deployed.

## Observed architecture

| Area | Existing implementation and limits |
|---|---|
| Rendering | `viewer.mjs`: Canvas 2D, CPU quaternion rotation and orthographic projection of native 3D positions; no WebGL dependency. `archive-viewer.mjs` has a separate source-native Canvas renderer. |
| Coordinates | Orbital comparison admits compatible heliocentric ecliptic J2000 positions in AU. UTC sample epochs and TDB velocity units are declared separately. Archive products retain their own frame and units. Incompatible products are rejected; there is no general arbitrary-frame converter. |
| Camera | Free rotation, XY/XZ/YZ, pan, zoom, object follow/center and multi-object framing. Display camera state is separate from immutable source products. |
| Time | Stored sample index/range, forward playback, pause and steps. Seventeen admitted orbital sources, 64 stored samples each; no continuous interpolation or long-range propagation. |
| Layers | L01–L10 visibility, opacity, lock and order. Scientific hashes remain invariant under these display controls. |
| Data | SHA-256 admission from frozen scientific artifacts plus separately pinned Halley state vectors. DEMO archive contains 218 registered products. Original provenance and exports remain accessible. |
| Orbits / analysis | Sample polylines, projected crossing candidates, sampled geometric minimum and same-time separation. Neither exact MOID nor collision prediction. |
| Language | Existing page mixes English and Traditional Chinese; it has no general Viewer language controller. The laboratory will provide its own bilingual labels. |
| Input | Pointer drag and keyboard rotation/pan/zoom; responsive 390 px layout. No verified multitouch pinch controller in the current orbital Viewer. |
| Exports | JSON, CSV plus manifest, SVG, PNG plus manifest, comparison contract. Export capture is atomic across asynchronous hashing. |

## Baseline evidence · PASS

- `node --test *.test.mjs`: 45 / 45 passed.
- `node browser.acceptance.cjs`: real frozen-source orbital controls, all exports, missing-source rejection, mobile and source invariance passed.
- `node archive.browser.acceptance.cjs`: archive/data flow and failure handling passed.
- `node verify-release.mjs`: all 16 admitted release assets match.
- Read-only production checks: canonical entry HTML, orbital Viewer, science/data adapters, archive Viewer and release manifest byte-match the baseline. `/index.html` redirects; verification follows the canonical directory URL.
- Evidence: [production parity](evidence/pcs-5d-stage-a/production-parity.json), [orbital browser](evidence/pcs-5d-stage-a/orbital-browser.json), [archive browser](evidence/pcs-5d-stage-a/archive-browser.json). Full local artifacts: `/workspace/pcs-5d-verification/baseline/`.

## Implementation contract

Deliver an independent PURE_MATHEMATICS engine V0.1, ten editable experiments, user-defined finite signed time, configurable decimal precision, finite/asymptotic analysis, geometric measurements, bounded history rendering and reproducible exports. Integrate a lazy 4D / 5D switch in the existing page. No second website, astronomical propagation, observational-source edits or new physical models.

Modules under `experimental/pcs-4d-layered-viewer/geometric-evolution/`: safe expression parser, decimal context, primitive/transform builder, extended time controller, engine, analysis, history/export adapter, experiment library and laboratory UI. The engine must run in Node independently of DOM/camera code.

Time values are decimal strings. There is no fixed scientific time bound. Resource budgets limit precision, expression complexity, samples and rendered vertices, with explicit errors; they never stand in for a time-domain limit. Infinity is a symbolic direction used only by asymptotic analysis, never a sampled timestamp. Finite numerical evidence cannot certify a theorem or exact period.

Stage B: independent engine and experiments; Stage C: time/analysis/history; Stage D: same-page UI; Stage E: mathematical, security, export, browser and performance evidence. Each stage receives a record after its checks run. Failed gates remain explicit.

Protected: all 4D source artifacts, the Phase 10 comparison contract, Scientific Cartography, repaired return behavior and all AGENTS.md freezes. The 5D mode pauses 4D playback and does no persistent work when inactive. Mode switches preserve 4D selection, camera, range and layers.

PRODUCTION_DEPLOYMENT = HOLD. FORMAL_FREEZE = NO. Only local development and verification are authorized in this round; human acceptance is pending.
