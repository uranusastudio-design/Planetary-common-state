# Track A Virgo Deterministic LOD Remediation Report

Date: 2026-10-20 (Asia/Taipei)  
Scope: PCS Observatory Virgo Cluster representation/runtime layer  
Human acceptance: **PENDING**  
Formal freeze: **NO**

## Result

The deterministic final-camera LOD defect was fixed and deployed. The later P0 comparison initially reproduced a sparse/black production screenshot, but that capture had not completed the real foreground/render lifecycle. After explicitly entering Deep Space, waiting for catalog loading and camera flight completion, foregrounding the production tab, requesting a Cesium render, and waiting before capture, local and production produced the same final LOD, rendered/visible counts, and screenshot pixels for the matched M87 camera.

The Virgo overview and M87 focus are intentionally different states:

- Virgo overview: `mid`, 5/5 major galaxy marks visible, EVCC cloud not rendered.
- M87 focus: `near`, 1,589 EVCC marks rendered, 645 projected inside the usable viewport, M87 visible and selected.

Therefore a dense local M87-focus screenshot and a sparse production Virgo-overview screenshot are not exact camera/selection parity. No LOD threshold, coordinate, distance, or scientific-data change was made for this P0 follow-up.

## Requested Return

### ACTUAL PRODUCTION COMMIT

- `7a046b54bbb0fceeeafdae599bb248a23620a321`
- Cloudflare Pages deployment: `3d53b3ab-6925-4ab3-b016-120b9cca76e5`
- Project/domain: `pcs-observatory` / `planetarycommonstate.org`

### LOCAL COMMIT

- Rebased P0 report/gate commit: local branch HEAD (not pushed at report close)
- Runtime LOD fix commit in production history: `0b05e21bba8c64bcc5106d893befe60ff865feef`
- Loading-settle gate commit in production history: `7e7bf5cfea58503cb6d615394a900e07b21748b3`

### ASSET HASH PARITY

Live production and local SHA-256 values match:

- `virgo-cluster-layer.js`: `c360e4b708bbb1c565c2d99e10106b97789a556481563ba6efe5d6c333ef8425`
- `deep-space.js`: `f1c5fd2bb6871b8e30dbe6e3d35e4bda24bf08864db724d7e087d8045b196744`
- `assets/deep-space/phase-4b/virgo-cluster.json`: `00e92d783fa4611d467a35decddd51d7662222d35601627cf7cae1ae213c7cb5`
- Live HTML references both runtime scripts with `virgo-lod-determinism-v1`.

### ROOT CAUSE

Two separate causes must not be conflated:

1. **Original runtime defect (fixed):** Virgo LOD depended on `camera.changed`; a flight could finish without a final deterministic reconciliation, leaving `mid` at a `near` final camera.
2. **P0 screenshot mismatch (QA/capture state):** a background/non-foreground tab could report 1,589 point primitives and 645 projected viewport marks while the captured WebGL frame was still sparse. Entering Deep Space, completing catalog/camera readiness, bringing the page to the foreground, requesting a render, and waiting before capture produced the dense cloud. The submitted dense-vs-sparse pair also represented different selection/camera states unless exact parity is independently established.

### LOD BEFORE/AFTER

- Before original fix: matched final M87 camera could remain `mid` in production.
- After fix, matched M87 camera: local `near`; production `near`; reconciliation ratio `0.1341976329640636`.
- Matched overview camera: local `mid`; production `mid`; reconciliation ratio `1.2640353199114691`.
- Intentional LOD thresholds and hysteresis were not changed.

### VISIBLE GALAXY MARKS

- Overview: 5 major marks rendered, 5 inside usable viewport; EVCC catalog marks 0 at valid `mid` LOD.
- M87 focus: 1,589 EVCC marks rendered, 645 inside usable viewport; selected M87 at `(546, 449)` CSS pixels.
- M87 camera position, direction, up vector, and frustum were identical between local and production.

### SCREENSHOT COMPARISON

- Settled overview local/production pixel comparison: exact (`AE = 0`).
- Settled M87 local/production comparison: visually equivalent; repeated production r5/r6/r7 M87 screenshots were exact (`AE = 0` between runs).
- Production M87 screenshot mean pixel value: `0.0373029`; the dense cloud is visibly present.
- Earlier sparse captures are retained as evidence but excluded from PASS because the foreground/render gate was not satisfied.

Evidence:

- `test-results/track-a-virgo-p0-local-r4/`
- `test-results/track-a-virgo-p0-production-r5/`
- `test-results/track-a-virgo-p0-production-r6/`
- `test-results/track-a-virgo-p0-production-r7/`

### TARGETED TESTS

- `node --test PCS_OBSERVATORY/virgo-cluster.test.js`: **16/16 PASS**.
- Local real-browser acceptance before integrating the subsequently advanced `origin/main`: **PASS**.
  - LOD `near`
  - rendered marks 1,589
  - viewport marks 645
  - lit-pixel fraction `0.0441335`
  - repeated M87 flights 3
  - 4 languages × 3 viewports
  - label/header overlaps 0
  - required console errors 0
  - required network failures 0

### FULL REGRESSION

- Full repository test run performed earlier on the remediation base: 3,135 total; 3,127 pass; 2 fail; 6 skip.
- Both failures were deploy-cache-token checks and were reproduced on the then-clean `origin/main`; they were classified as inherited, not introduced by the Virgo fix.
- A new full-suite run against the subsequently advanced `origin/main` was not performed in this P0 follow-up. This limitation is explicit; the current-origin commit message is not treated as independent verification.
- After rebasing the QA/report-only commit onto `7a046b54`, 16/16 Virgo unit tests passed. Two real-browser retries did not produce a clean full acceptance result: one stopped at the trusted pointer-drag assertion; the other reached the multilingual matrix and stopped on the previously observed Korean mobile position-indicator clipping. Neither failure changed Virgo LOD/data/count assertions, but they prevent claiming a clean post-rebase full-regression PASS.

### PUSH

- Runtime fix and readiness gate: pushed normally, no force push.
- This P0 report/gate hardening: local commit only; **not pushed**, because post-rebase real-browser regression was not clean.

### DEPLOY

- Runtime fix deployed through the established Cloudflare Pages Git workflow.
- Current production deployment is `3d53b3ab-6925-4ab3-b016-120b9cca76e5` from `7a046b54`; Virgo runtime/data hashes remain identical to the verified fix assets.
- No additional product deployment was required for the P0 follow-up because the live deterministic runtime already matched local.

### PRODUCTION QA

Three independent cache-disabled, foreground/render-settled production repetitions (`r5`, `r6`, `r7`) passed with identical M87 results:

- LOD `near`
- 1,589 rendered EVCC marks
- 645 marks in the usable viewport
- M87 selected and in viewport
- camera/frustum identical across runs
- dense-cloud screenshots identical (`AE = 0`)

### SCIENTIFIC INVARIANTS

- EVCC records: 1,589
- Members: 1,028
- Possible members: 561
- Non-null individual galaxy distances: 0
- Cluster reference navigation shell: 16.5 Mpc; not an individual-member distance
- Source provenance, catalog coordinates, Track B products, and frozen 114/68 registries were not modified.

### UNRESOLVED ISSUES

- Human visual acceptance remains pending; this report does not self-approve the result.
- The rebased branch has unresolved real-browser pointer-drag/Korean-mobile gate failures. They require separate reproduction/classification before this QA/report commit may be pushed.
- The supplied 00:44 local and 01:18 production screenshots lack machine-preserved camera/frustum/selection metadata, so they cannot be asserted as exact camera parity.
- Background-tab WebGL capture is not admissible evidence. The acceptance gate now foregrounds the page, verifies visibility, requests a render, waits, and applies pixel sanity checks.

## Status

HUMAN ACCEPTANCE: **PENDING**  
FORMAL FREEZE: **NO**
