# Track A Navigation Root Cause Report

Date: 2026-10-15 (Asia/Taipei)
Mode: bounded diagnostics / conditional local fix / no release

## Repository state

- Actual HEAD: `e67dfa89a451d27030c85bcb5cbcea65ec960888`
- `origin/main`: `ba1076c09925704fd46f60ba3cfb3c5935013a4d`
- Branch: `recovery/solar-navigation-p0-validation`
- Persistent worktree: `/Users/alvin/Projects/PCS/worktrees/solar-navigation-p0-recovery-validation`
- The recovered candidate remains local and is not asserted to be the exact original patch.
- Existing recovery evidence and unrelated work were preserved. No commit, push, deployment, or formal freeze was performed.

## Bootstrap readiness

### Root cause

The two prior 180-second readiness timeouts were not an application timing race. The isolated Chrome process had been launched with GPU/WebGL unavailable. Cesium created a viewer shell, then failed while constructing `CesiumWidget` with:

`The browser supports WebGL, but initialization failed.`

`initializeCesiumGlobe()` caught that exception and displayed the existing Earth fallback. Because construction failed before `PCSDeepSpaceManager.initialize({ viewer, host })`, the condition `PCSDeepSpaceManager.debug().initialized` could never become true. Waiting longer could not resolve it.

### Ready conditions established

1. `document.readyState === "complete"` and the intro control exists.
2. Intro transition has completed (`intro-active` absent).
3. The rendered Cesium viewer exists and has a WebGL context.
4. `PCSDeepSpaceManager.debug().initialized === true`.
5. After opening Deep Space: `PCSDeepSpaceManager.isOpen() === true` and the Solar entities exist.

On a fresh persistent-profile Chrome launched with Metal/WebGL, the manager initialized in approximately two seconds with one viewer and no console exception. This distinguishes harness configuration failure from application readiness.

### Bootstrap fix

No product bootstrap fix was justified. The validation runtime was corrected to use a WebGL-capable browser and to disable browser cache while validating local source changes. Arbitrary readiness sleeps were not added.

## Camera focus root cause and fix

### Root cause

Solar-object focus was the only focus branch using `viewer.flyTo(entity, ...)`. It bypassed the manager's `startCameraFlight()` state machine used by the other physical scales. Browser evidence showed correct selected identity and target coordinates, but no `camera._currentFlight`, no manager flight state, and zero position/direction displacement.

An additional measurement hazard was found: the fixed `deep-space.js?v=...` URL let Chrome reuse an older cached script during local reruns. Cache-disabled reruns were therefore required before comparing the patch.

### Bounded local fix

The Solar branch now computes an explicit destination from the existing target position, focus radius, viewport fit, and viewport offset, then calls the existing `startCameraFlight()` pipeline on the same `cesiumViewer.camera` that renders the scene. It preserves frustum limits, camera scale intent, history, duration, and easing. Debug state records the requested destination and whether Cesium created a flight.

### Browser results

| Target | Selected identity | Flight created | Net camera displacement | Direction delta | Final state |
|---|---:|---:|---:|---:|---|
| Earth | `earth` | yes | 2,338,714 | 0.1653 | completed |
| Mars | `mars` | yes | 4,714,847 | 0.1789 | completed |
| Jupiter | `jupiter` | yes | 11,395,444 | 0.1716 | completed |
| Saturn | `saturn` | yes | 5,430,451 | 0.1716 | completed |
| Neptune | `neptune` | yes | 3,032,896 | 0.1716 | completed |

All vectors were finite. Each transition used the rendered `cesiumViewer.camera`; post-transition pointer rotation remained operational. Values are scene units and vector-space deltas, not physical-distance claims.

## Wheel batching

- Sequential CDP trusted wheel stream: 40 events, 40 schedules, 40 applications, 40 anchor calculations.
- Concurrent CDP request burst: Chromium delivered 21 of 40 trusted wheel events; all 21 had `isTrusted === true`, and were spread across frames, producing 21 schedules/applications/anchors.
- Same-task browser DOM burst: 40 events, 1 schedule, 1 camera application, 1 anchor calculation.

The bounded scheduler demonstrably coalesces events that reach the handler before the same animation-frame callback. However, the available CDP input path did not deliver multiple trusted events within one frame; Chromium coalesced/dropped part of the requested stream before DOM delivery and spread the delivered events across frames. Status: **PARTIAL / NEEDS_VERIFICATION for trusted same-frame delivery**. This report does not claim a full wheel-batching PASS.

## Performance

Device/browser conditions: Chrome 155, 1440×900, device pixel ratio 1, 6 logical cores, 8 GB reported device memory, `ANGLE Metal Renderer: Apple A18 Pro`.

Two paired five-second measurements after confirmed scene readiness:

| Run | State | Samples | p50 | p95 | p99 | Max |
|---|---|---:|---:|---:|---:|---:|
| A | cold scene | 295 | 16.7 ms | 17.5 ms | 33.4 ms | 50.0 ms |
| A | warm scene | 287 | 16.7 ms | 17.7 ms | 34.1 ms | 66.5 ms |
| B | cold scene | 170 | 16.7 ms | 50.0 ms | 852.0 ms | 883.6 ms |
| B | warm scene | 201 | 16.7 ms | 33.4 ms | 150.3 ms | 967.0 ms |

The median is stable but tail latency is not repeatable. Long Task observations include 1,521 ms, 1,310 ms, and 1,204 ms main-window tasks; the browser attribution API reported only `self / unknown`, so a specific source function is not proven. No speculative performance change was made. Status: **BLOCKED for release by unstable p95/p99 and unattributed long tasks**.

## Regression and invariants

- Targeted navigation/source tests: **62/62 PASS**.
- Full repository regression: **3,140 total; 3,133 PASS; 1 FAIL; 6 SKIP**.
- The only failure is the inherited `PCS_OBSERVATORY/deploy-cache-tokens.test.js` minted-token closure guard (`0 !== 1`). It is reported separately and was not changed.
- Focused Track A/Track B invariant tests: **25/25 PASS**.
- Scientific asset/data/cartography/core/ephemeris/registry/document diff from the validation baseline: **0 changed files**.
- Frozen Track B gallery hash: `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` (114 products), unchanged.
- Frozen temporal registry hash: `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24` (68 products), unchanged.
- `git diff --check`: PASS.
- Browser console exceptions / network loading failures in the accepted GPU runs: 0 / 0.
- Responsive screenshots were regenerated at desktop 1440×900, tablet 768×1024, and mobile 390×844, plus final Deep Space desktop state.

## Initial release decision (superseded by the conditional reassessment below)

Overall status: **PARTIAL — NO RELEASE**.

Resolved locally:

- bootstrap timeout root cause isolated to non-WebGL harness configuration;
- Solar focus zero-displacement defect fixed and browser-proven for Earth, Mars, Jupiter, Saturn, and Neptune;
- same-frame scheduler behavior proven for a same-task browser burst.

Unresolved blockers:

1. Trusted CDP wheel input was not delivered as a same-frame multi-event burst, so trusted same-frame batching remains `NEEDS_VERIFICATION`.
2. Frame tail latency is unstable and long tasks are not yet attributed to a source function.
3. The inherited deploy-cache token regression remains failing.
4. Human acceptance remains pending.

## Requested return fields

- ACTUAL HEAD: `e67dfa89a451d27030c85bcb5cbcea65ec960888`
- WORKTREE: `/Users/alvin/Projects/PCS/worktrees/solar-navigation-p0-recovery-validation`
- BOOTSTRAP ROOT CAUSE: WebGL-disabled/failed validation browser; caught Cesium construction failure prevented manager initialization.
- BOOTSTRAP FIX: validation runtime corrected to WebGL-capable Metal Chrome; cache disabled for local validation; no product bootstrap patch.
- FOCUS ZERO-DISPLACEMENT ROOT CAUSE: Solar focus bypassed the shared tracked camera-flight pipeline; stale browser script cache also invalidated early reruns.
- EARTH FOCUS: PASS locally; flight created; net displacement 2,338,714.
- MARS FOCUS: PASS locally; flight created; net displacement 4,714,847.
- JUPITER FOCUS: PASS locally; flight created; net displacement 11,395,444.
- SATURN FOCUS: PASS locally; flight created; net displacement 5,430,451.
- NEPTUNE FOCUS: PASS locally; flight created; net displacement 3,032,896.
- WHEEL BATCHING: PARTIAL; same-task 40→1 proven, trusted same-frame burst not reproduced.
- FRAME P50/P95/P99: latest paired run cold 16.7/50.0/852.0 ms; warm 16.7/33.4/150.3 ms; tails unstable across runs.
- TARGETED TESTS: 62/62 PASS.
- FULL REGRESSION: 3,133 PASS / 1 inherited FAIL / 6 SKIP (3,140 total).
- SCIENTIFIC INVARIANTS: PASS; 0 scientific-boundary diffs; Track B hashes unchanged; focused invariant tests 25/25 PASS.
- UNRESOLVED BLOCKERS: trusted same-frame wheel evidence; unstable/unattributed long-frame tails; inherited deploy-cache token failure; human acceptance.
- COMMIT: NO
- PUSH: NO
- DEPLOY: NO
- HUMAN ACCEPTANCE: PENDING
- FORMAL FREEZE: NO

## Conditional release reassessment — 2026-10-15

- Rebased without force or reset onto `origin/main` `74a37eed4be61f2a8d6c6a2a81fe04d0107ad66d`; recovery artifacts and prior evidence remain preserved.
- Fresh Metal/WebGL Chromium reconfirmed one initialized Cesium viewer, zero console exceptions, zero network loading failures, valid pointer rotation, and completed tracked camera flights for Earth, Mars, Jupiter, Saturn, and Neptune.
- Fresh candidate frame samples: cold `n=231`, p50/p95/p99 `16.7/34.3/67.0 ms`; warm `n=198`, p50/p95/p99 `16.9/50.4/117.6 ms`.
- Same-device clean `origin/main` comparison: cold `n=162`, p50/p95/p99 `16.7/33.7/1033.6 ms`; warm `n=163`, p50/p95/p99 `16.7/50.0/150.0 ms`. Both builds retained unattributed `self / unknown` long tasks. The severe tail is therefore not a reproducible regression introduced by this navigation patch; no speculative performance fix was added.
- Trusted CDP wheel delivery remains `PARTIAL`: queued input delivered 21 trusted events and the scheduler performed 20 applications. The same-task 40-event browser burst still coalesced to one application and one anchor calculation.
- Targeted tests after reconciliation: **68/68 PASS**.
- Focused scientific/registry invariants: **42/42 PASS**.
- Full regression after reconciliation: **3,154 total; 3,147 PASS; 1 inherited FAIL; 6 SKIP**. The sole failure remains `deploy-cache-tokens.test.js` closure coverage (`0 !== 1`).
- Scientific-boundary diff remains zero. Frozen gallery and temporal registry hashes remain `eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7` and `ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24`.
- Conditional gate decision: **PASS WITH DOCUMENTED LIMITATIONS**. Release may proceed because the navigation defect is fixed, mobile usability and core interactions pass, scientific contracts are unchanged, and the severe frame tail is also present on the clean baseline rather than being a reproducible Track A regression.
- Human acceptance remains `PENDING`; formal freeze remains `NO`.
