# PCS Track A Laniakea Phase 3B — Bounded Five-Layer Scientific Overlay Report

Date: 2026-10-21 (Asia/Taipei)
Mode: local implementation + scientific QA
Release posture: no commit, no push, no deploy, no formal freeze

## ACTUAL BASE

- Branch: `main`.
- Local `HEAD`: `705fffed374feaf2a24b5334b4e151de9cf31e82`.
- `origin/main`: `d0247ef86426057114624434324d7bae99334ba4`.
- The local branch was 135 commits behind `origin/main` at preflight.
- The working tree was already dirty. Phase 3A coordinate-normalization changes and unrelated user work were preserved; no reset, checkout, deletion, commit, push, or deploy was performed.
- Phase 3A canonical frame remains Supergalactic Cartesian `Mpc/h`, with `h=0.746` and normalization ID `pcs-supergalactic-cartesian-mpc-h-v1`.
- Virgo HUMAN PASS and the frozen 114/68 registries were not modified.

## FILES CHANGED

Phase 3B implementation:

- `PCS_OBSERVATORY/local-cosmic-web-layer.js` — five scientific runtime groups; separate CF2 radial and CF4 reconstructed velocity collections; CF2 context normalization through the Phase 3A boundary; Laniakea display samples.
- `PCS_OBSERVATORY/deep-space.js` — five-layer controls, four-language labels, source/status metadata, toggle wiring, and Local Cosmic Web static-reference temporal lockout.
- `PCS_OBSERVATORY/unified-object-card.js` — source and canonical coordinates, source-specific velocity semantics, and fail-closed uncertainty text.
- `PCS_OBSERVATORY/deep-space.css` — five-layer control styling and 390×844 header/help-card remediation.
- `PCS_OBSERVATORY/index.html` — local cache-busting revisions for the changed assets.
- `PCS_OBSERVATORY/phase3b-five-layer-overlay.test.js` — six deterministic scientific/runtime tests.
- `PCS_OBSERVATORY/phase3b-five-layer-browser-qa.mjs` — real-browser interaction, responsive, coordinate-anchor, stability, and fail-closed QA.
- `PCS_OBSERVATORY/TRACK_A_LANIAKEA_PHASE3B_OVERLAY_REPORT.md` — this report.

Pre-existing Phase 3A modified files remain in the same uncommitted working tree. This report does not attribute those earlier modifications to Phase 3B.

## FIVE LAYER STATUS

| Layer | Local status | Evidence and limits |
|---|---|---|
| A — Galaxy distribution | PASS, source-bounded | CF4 galaxy/group points, 2MRS redshift-context points, and 2,387 CF2 context groups use supported catalog records. CF2 source `Mpc` coordinates retain originals and receive one canonical `×0.746` conversion. Observed and context-only status remains explicit. |
| B — Cosmic web structures | PARTIAL PASS | Existing source-supported watershed/boundary samples, anchors, repellers, and reconstructed products are shown. Complete wall/filament/void geometry is explicitly `UNAVAILABLE`; none was fabricated. |
| C — Peculiar velocity | PASS AS SEPARATION | 600 CF2 radial line-of-sight glyphs and 512 CF4 reconstructed 3D samples/streamlines use separate collections, toggles, and semantics. Missing CF2 transverse components are not inferred. |
| D — Laniakea watershed | PASS, reconstructed model | The canonical source master remains 4,079 CF4 voxels. The interactive overlay draws a deterministic 490-sample boundary representation plus one attractor marker. It is labeled a model-defined reconstructed region, not a galaxy or physical shell. |
| E — Time / provenance / uncertainty | PASS, fail-closed | Frame, unit, `h`, model/version status, source status, and uncertainty are exposed. Missing covariance is `UNKNOWN`; complete structure geometry is `UNAVAILABLE`. Local Cosmic Web is locked to `STATIC_REFERENCE`; temporal controls are disabled and the common physical epoch is labeled unknown. |

All five layer groups are independently controlled. Layer C additionally has independent CF2-radial and CF4-reconstructed toggles. Existing search, selection, focus, navigation, and LOD behavior remained active in browser QA.

The former Phase 2 number `28,436` is explicitly described as rendered Point/Label primitives, not independent celestial objects.

## SCIENTIFIC ANCHOR EVIDENCE

**Measured runtime anchor:** `pcs:cf4:group:12`.

- Source coordinate: `[27.66731, -93.85484, 19.64253] Mpc`.
- Canonical coordinate: `[20.63981326, -70.01571064, 14.65332738] Mpc/h`.
- Calculation: each source component multiplied by `0.746` exactly once.
- Automated tolerance: `< 1×10⁻¹²` per component.

**Shared watershed anchor:** `pcs:watershed:laniakea`.

- Track A and Track B retain the same canonical identity.
- Source master count: 4,079 native `Mpc/h` reconstructed voxels.
- Native `Mpc/h` records pass through the Phase 3A boundary without conversion.
- Observer origin and Supergalactic axis orientation remain unchanged.

This is coordinate and identity evidence. It does not prove cross-catalog membership or physical equivalence between CF2 and CF4 populations.

## TRACK A/B PARITY

- PASS: canonical Supergalactic Cartesian `Mpc/h` frame and `h=0.746` convention.
- PASS: CF4 group `Mpc → Mpc/h` boundary agrees with Track B.
- PASS: exact Laniakea watershed ID and 4,079-voxel master identity.
- PASS AS SEPARATION: CF2 radial velocity and CF4 reconstructed 3D velocity remain different scientific quantities.
- NOT FULL PARITY BY DESIGN: catalog membership, context populations, and velocity samples are not claimed equivalent.
- PENDING: existing generated Track B artifacts still carry an older embedded `PCS_SHA`; artifacts were validated but not rebuilt.

## MOBILE OVERLAP STATUS

**RESOLVED LOCALLY.** At 390×844:

- header/help-card intersection: false;
- position-indicator/help-card intersection: false;
- horizontal document overflow: false;
- five essential layer controls remain present and usable in the scrollable controls panel;
- one Cesium viewer and one canvas remain mounted.

The help card was moved above the bottom controls on narrow screens; essential scientific controls were not hidden. Desktop 1440×900 and tablet 768×1024 also passed the same render-integrity checks. Final screenshots were manually inspected, including a scrolled mobile capture of all five layer groups.

## TARGETED TESTS

- Phase 3B five-layer scientific/runtime suite: **6/6 PASS**.
- Coverage: supported collection counts; independent master/source toggles; CF2/CF4 velocity semantics; 4,079-voxel model-region identity; `UNKNOWN`/`UNAVAILABLE`/static-time fail-closed behavior; preservation of the single Phase 3A coordinate boundary.
- Syntax checks: changed runtime JavaScript and browser harness **PASS**.
- `git diff --check`: **PASS**.

## FULL REGRESSION

- Phase 3A + Phase 2 + Track B baseline/relevant suite: **58/58 PASS**. This is a strict superset of the documented Phase 3A 43-test baseline; the baseline contracts remain passing.
- Additional relevant Deep Space routing, camera, temporal-state/evolution, and Phase 3B suite: **35/35 PASS**.
- Combined final Node test evidence in this phase: **93/93 PASS** across those two commands.
- Frozen Virgo behavior and the 114/68 registries were not edited.

## BROWSER QA

Real Chrome DevTools Protocol QA: **PASS**.

- Viewports: 1440×900, 768×1024, and 390×844 — **3/3 PASS**.
- Languages exercised: `en`, `zh-TW`, `ja`, `ko` — all five-layer labels populated.
- Five master toggles and both velocity-source toggles changed their corresponding runtime collections.
- Search and selected-object card exposed Laniakea reconstruction provenance and `UNKNOWN` uncertainty.
- Focus, pointer drag, wheel zoom, and navigation changed camera state as expected.
- Twenty Laniakea ↔ Local Cosmic Web transitions retained stable resources: 18 primitives, 4 data sources, 5 camera move-end listeners, 1 viewer, 1 canvas.
- Relevant console errors: 0.
- Required local scientific asset network failures: 0.
- Inherited/external infrastructure warning: six failed requests to the unrelated external `mass-gatherings` backend returned `net::ERR_FAILED`. They did not involve the tested overlay assets and are recorded separately rather than treated as a scientific pass/fail signal.

Screenshots and the machine-readable browser report are under `test-results/phase3b-five-layer-local/`.

## REMAINING SCIENTIFIC GAPS

- Complete machine-readable wall, filament, and void geometry remains unavailable in the admitted sources.
- Per-voxel/per-vector covariance is unavailable and remains `UNKNOWN`; no uncertainty surface was synthesized.
- Zone of Avoidance and heterogeneous survey-selection effects still require dedicated presentation and validation.
- Source records do not establish a single common physical epoch; no time evolution is supported.
- Coordinate co-location does not establish object membership in the Laniakea watershed.
- CF2 radial and CF4 reconstructed 3D velocities cannot be merged as interchangeable vector measurements.
- 2MRS `cz/H0` remains redshift context, not a direct-distance measurement.
- Human scientific and visual acceptance remains pending.
- Track B artifacts require an eventual accepted-revision rebuild and provenance refresh.

## PHASE 3B GO / HOLD

- **GO — bounded local implementation and QA:** the supported five-layer overlay, canonical transform, scientific separation, responsive remediation, and regression gates passed locally.
- **HOLD — production release:** unsupported geometry and uncertainty remain explicitly unavailable/unknown; human acceptance is pending; formal freeze is not authorized; no production verification was performed.

**PRODUCTION RELEASE: HOLD**
**HUMAN ACCEPTANCE: PENDING**
**FORMAL FREEZE: NO**

**COMMIT: NO**
**PUSH: NO**
**DEPLOY: NO**
