# Track A Virgo Final Regression Remediation Report

Date: 2026-10-20 (Asia/Taipei)  
Scope: PCS Observatory Virgo Cluster UI, interaction, and release validation  
Human acceptance: **PENDING**  
Formal freeze: **NO**

## Result

The two post-rebase browser failures were re-run from the exact Track A acceptance path. Neither reproduced as a product defect:

- The trusted pointer drag produced a large, measured camera orientation and position change. The earlier failure is classified as a transient browser focus/timing failure, not an interaction regression and not an invalid assertion.
- Korean at 390×844 rendered without clipping, overlap, or horizontal overflow. The prior clipping stop did not reproduce. The new rendered screenshot visibly contains the complete position indicator and controls.

No runtime or responsive CSS change was justified. The existing assertion was not weakened. The scoped release content remains the previously committed foreground/render QA gate and reports.

## Requested Return

### ACTUAL BASE

- Branch before final report commit: `codex/track-a-virgo-lod-remediation-20261020`
- Rebased release base: `13742bee5f8f4db38c7b00af604b8000d975f9e4`.
- P0 QA commit after normal rebase: `a1310179`.
- Final report commit before this evidence update: `6b462fad`.
- Existing untracked Track A evidence directories were preserved; no reset, clean, force push, or evidence deletion was performed.

### POINTER DRAG

**PASS — actual camera rotation measured.**

- Before direction: `[-2.706168622523819e-16, 0.24253562503633258, -0.970142500145332]`
- After direction: `[0.3211519645395665, 0.3047023197119879, -0.8966704589951152]`
- Before position: `[-22149532.86222062, 94472895.7131613, 5471421.420282748]`
- After position: `[59304221.056862056, 72399918.47420417, 26209300.879081145]`

The exact existing CDP trusted mouse press/move/release sequence passed. The assertion remains unchanged.

### KOREAN MOBILE

**PASS — no reproducible clipping at 390×844.**

- Position indicator bounding box: left `7`, right `253.421875`, top `82`, bottom `127`.
- `clipped: false` for level, epoch, position indicator, Back, and return-to-galaxy-groups controls.
- Locale-control overlaps: `0`.
- Header overlaps: `0`.
- Document horizontal overflow: `false`.
- Post-rebase evidence: `test-results/track-a-virgo-final-regression-rebase/locale-ko-mobile.png` and `report.json`.

No speculative responsive change was applied.

### LOD

- Virgo overview remains the intentional `mid` state.
- M87 focus: `near` after camera completion reconciliation.
- Final reconciliation ratio: `0.1341976329640636`.
- Reload/revisit and return from Laniakea both completed with `cameraFlight: null` and `near` LOD.

### VISIBLE MARKS

- M87 focus rendered EVCC marks: `1,589`.
- EVCC marks projected inside the usable viewport: `645`.
- M87 selected and inside the viewport at approximately `(546, 449)` CSS pixels.
- Dense-cloud pixel sanity: lit-pixel fraction `0.0441335`; no black/empty screenshot was accepted.

### MULTILINGUAL QA

**PASS — 12 rendered states.**

- Languages: English, Traditional Chinese, Japanese, Korean.
- Viewports per language: 1440×900, 768×1024, 390×844.
- Locale-control clipping: `0` failures.
- Header/control overlaps: `0` failures.
- Visible Virgo label overlaps: `0` failures.
- Required console errors: `0`.
- Required network failures: `0`.

### SCIENTIFIC INVARIANTS

Verified unchanged in the deployed Virgo bundle:

- EVCC records: `1,589`.
- Members: `1,028`.
- Possible members: `561`.
- Non-null individual galaxy distances: `0`.
- Cluster reference navigation shell: `16.5 Mpc` only.
- Virgo bundle SHA-256: `00e92d783fa4611d467a35decddd51d7662222d35601627cf7cae1ae213c7cb5`.
- The final branch diff does not modify the EVCC bundle, source provenance, frozen registries, or Track B products.

### TARGETED TESTS

- `node --test PCS_OBSERVATORY/virgo-cluster.test.js`: **16/16 PASS**.
- `track-a-virgo-fix.acceptance.mjs`: **PASS** with 1,589 rendered / 645 viewport marks, pointer rotation, 12 locale screens, reload/navigation repeatability, and zero required console/network failures.

### BROWSER REGRESSION

**PASS.** Exact full Track A browser acceptance completed from a new output directory with foreground render settling and screenshot sanity enabled.

### FULL REGRESSION

- Correct invocation from `PCS_OBSERVATORY/`: `node --test *.test.js *.test.mjs`
- Total: `3,265`
- Pass: `3,264`
- Fail: `0`
- Skip: `1`

An earlier invocation from the repository root was discarded because cwd-relative fixtures produced `ENOENT`; it is an invalid test invocation, not a product result.

### COMMIT

- P0 QA/report commit after rebase: `a1310179`.
- Final scoped report commit: `6b462fad` before this post-rebase evidence update.

### PUSH

- **PASS.** Normal non-force push to `main` completed for release commit `c6785f59d3aec6f26d2abbb022d639a0d9bafe02` after all mandatory local gates passed.

### DEPLOY

- **PASS.** Cloudflare Pages production deployment `21077e49-cca5-4296-aeba-49c3e9554a3b`, branch `main`, source `c6785f5`.
- Live final report SHA-256 matched the local report at verification time.
- Live/local asset hash parity:
  - `virgo-cluster-layer.js`: `c360e4b708bbb1c565c2d99e10106b97789a556481563ba6efe5d6c333ef8425`
  - `deep-space.js`: `f1c5fd2bb6871b8e30dbe6e3d35e4bda24bf08864db724d7e087d8045b196744`
  - `virgo-cluster.json`: `00e92d783fa4611d467a35decddd51d7662222d35601627cf7cae1ae213c7cb5`

### PRODUCTION QA

- **PASS.** Cache-disabled real production Track A acceptance completed against `https://planetarycommonstate.org/PCS_OBSERVATORY/`.
- Pointer drag changed measured camera position and orientation.
- Korean 390×844: no clipping, overlap, or horizontal overflow.
- Four languages × three viewports: 12 rendered states passed.
- M87 focus: `near`, 1,589 rendered EVCC marks, 645 inside the usable viewport.
- Dense-cloud pixel sanity: `0.0441335`; no black/empty screenshot accepted.
- Three repeated focus flights, return from Laniakea, reload, and revisit all passed.
- Required console errors: `0`; required network failures: `0`.
- Evidence: `test-results/track-a-virgo-final-production-c6785f59/`.

### UNRESOLVED ISSUES

- Human visual acceptance remains pending.
- Formal freeze remains disabled.
- The prior intermittent pointer/ko stops were not reproduced in the final local run; they remain recorded as historical QA observations, not silently deleted.

## Status

HUMAN ACCEPTANCE: **PENDING**  
FORMAL FREEZE: **NO**
