# TRACK A LANIAKEA PHASE 3A — SCIENTIFIC COORDINATE NORMALIZATION REPORT

**Mode:** BOUNDED IMPLEMENTATION / LOCAL QA ONLY
**Date:** 2026-10-21 (Asia/Taipei)
**Commit / push / deploy:** NO / NO / NO
**Human acceptance:** PENDING
**Formal freeze:** NO

## ACTUAL BASE

- **Fact:** checkout branch `main`; `HEAD=705fffed374feaf2a24b5334b4e151de9cf31e82`; `origin/main=d0247ef86426057114624434324d7bae99334ba4`; checkout is 135 commits behind `origin/main`.
- **Fact:** the working tree already contained extensive unrelated tracked/untracked work. This implementation changed only the files listed below and did not overwrite unrelated changes.
- **Fact:** Phase 2 audit was read from `PCS_OBSERVATORY/TRACK_A_LANIAKEA_PHASE2_SCIENTIFIC_OVERLAY_AUDIT.md`.
- **Backbone position:** source data → coordinate representation → PCS Observatory UI. Failure class: data and transforms existed, but the shared cross-source coordinate pipeline was not connected consistently.
- **Frozen behavior preserved:** no Virgo logic, source data, watershed membership, or registry content was changed. The existing 114/68 registries were outside this patch scope and were not edited.

## FILES CHANGED

### Runtime implementation

- `PCS_OBSERVATORY/phase4-coordinates.js` — canonical frame metadata; forward/reverse conversion; fail-closed normalization object; no-double-conversion guard.
- `PCS_OBSERVATORY/laniakea-layer.js` — CF2 Mpc positions now enter the shared frame as Mpc/h; CF4 watershed voxels remain native Mpc/h.
- `PCS_OBSERVATORY/local-cosmic-web-layer.js` — CF4 catalog and 2MRS context positions normalize once at catalog construction; watershed/repeller/anchor/velocity origins remain native Mpc/h; velocity semantics are explicit.
- `PCS_OBSERVATORY/deep-space.js` — four-language CF4 velocity legend now states reconstructed 3D semantics and Mpc/h display encoding.
- `PCS_OBSERVATORY/index.html` — local cache-busting versions updated for the Phase 3A boundary.

### Tests and QA harness

- `PCS_OBSERVATORY/phase3a-coordinate-normalization.test.js` — new deterministic scientific coordinate contract tests.
- `PCS_OBSERVATORY/phase3a-coordinate-browser-smoke.mjs` — new three-viewport runtime smoke and scientific placement probe.
- `PCS_OBSERVATORY/laniakea.test.js` — coordinate stub updated for the canonical API.
- `PCS_OBSERVATORY/local-cosmic-web.test.js` — velocity unit/semantic assertions updated.
- `PCS_OBSERVATORY/laniakea-local-web-renderer-audit.test.js` — shared-frame boundary assertion updated.
- Generated local QA evidence exists in `PCS_OBSERVATORY/test-results/phase3a-coordinate-local/` and `test-results/phase3a-coordinate-local/`. These are local test artifacts, not deployed assets.

## SOURCE UNIT CONTRACTS

| Source/layer | Source frame and unit | h evidence | Phase 3A treatment |
|---|---|---|---|
| CF2 group context | Supergalactic Cartesian, Mpc | source contract states CF2 `H0=74.4 km/s/Mpc` | Preserve original Mpc vector and CF2 provenance; re-express in the **chosen shared display frame** with canonical `h=0.746`. This does not rewrite CF2 source cosmology. |
| CF4 galaxy/group catalogs | Supergalactic Cartesian, Mpc | local source contract states CF4 `H0=74.6 km/s/Mpc` | Multiply once by `0.746`; retain original Mpc vector and catalog provenance. |
| 2MRS context | Supergalactic Cartesian derived from `cz/74.6`, Mpc context only | source contract explicitly states `2MRS cz/74.6` | Multiply once by `0.746`; retain `redshiftContextDistanceMpc`; never relabel as direct distance. |
| CF4 watershed/repeller/anchors | Supergalactic Cartesian, Mpc/h | source contract says watershed is Mpc/h | Pass through unchanged. No second conversion. |
| CF4 grouped reconstructed velocity grid | origin in Mpc/h; vector in km/s | source contract identifies grouped reconstruction and published scaling | Origin passes through unchanged; vector remains a velocity, not a position. Display-length encoding is Mpc/h and remains capped. |

**Definition:** canonical `h=0.746` is the shared visualization-frame convention. It is not asserted to replace each source's native cosmological assumptions.

## CANONICAL FRAME

- **Definition:** `pcs-supergalactic-cartesian-mpc-h-v1`.
- Frame: Supergalactic Cartesian.
- Unit: Mpc/h.
- Origin: observer `[0,0,0]`.
- Axis orientation: `+SGX`, `+SGY`, `+SGZ`.
- Canonical conversion: `x_mpc_h = x_mpc × 0.746`, independently for x/y/z.
- Reverse conversion: `x_mpc = x_mpc_h / 0.746`.
- **Limitation:** this is coordinate normalization and mathematical consistency evidence; it is not independent empirical validation of source reconstructions.

## CONVERSION BOUNDARY

- `PCSPhase4Coordinates.normalizeSpatialCoordinate(value, sourceUnit, provenance)` is the single documented boundary.
- Required metadata: three finite values, source unit (`Mpc` or `Mpc/h`), and non-empty provenance.
- Output preserves immutable `sourcePosition`, `sourceUnit`, and `sourceProvenance`, and adds immutable `canonicalPositionMpcH`, canonical unit, frame ID, and conversion description.
- A value already carrying the canonical normalization ID is returned unchanged. This is the no-double-conversion guard.
- Missing provenance, missing unit, unsupported unit, non-finite coordinate, or invalid `h` throws and therefore fails closed.
- Datasets already in Mpc/h are copied without numeric conversion.

## CROSS-LAYER ANCHOR EVIDENCE

### Deterministic evidence

- **Calculation result:** runtime CF4 group `pcs:cf4:group:12` retained source position `[27.66731, -93.85484, 19.64253] Mpc` and produced `[20.63981326, -70.01571064, 14.65332738] Mpc/h`, exactly source × `0.746` within the test tolerance.
- **Fact:** Track B's `canonicalLargeScaleModel` uses the same `H=0.746` and `r[15].map(v => v * H)` boundary for CF4 groups.
- **Fact:** first, middle, and last accepted Laniakea voxel samples pass through with identical Mpc/h coordinates.
- **Fact:** both tracks identify the watershed as `pcs:watershed:laniakea`, with 4,079 accepted source voxels.
- **Fact:** observer origin and SGX/SGY/SGZ signs are unchanged by scalar conversion.

### Browser runtime evidence

- Local isolated server: current checkout at `127.0.0.1:18766`; no production endpoint used.
- Local Cosmic Web loaded with one Cesium Viewer and one canvas.
- Runtime probe confirmed the group conversion above, watershed identity/count, and all 512 velocity primitives tagged `CF4_RECONSTRUCTED_3D_FIELD`.
- Desktop 1440×900, tablet 768×1024, and mobile 390×844: 3/3 loaded the Local Cosmic Web context without horizontal document overflow; 0 relevant console errors; 0 required coordinate/data network failures.
- **Inherited visual gap:** screenshot inspection shows pre-existing mobile header/help-card overlap at 390×844. It did not prevent the tested scene from loading and is not caused by coordinate arithmetic, but responsive visual acceptance remains pending.

## TRACK A/B PARITY

| Contract | Result | Evidence / limitation |
|---|---|---|
| Canonical unit and h | PASS | Both use Supergalactic Cartesian Mpc/h with `h=0.746`. |
| CF4 group coordinate conversion | PASS | Actual Track A runtime value equals Track B's `Mpc × 0.746` rule. |
| CF4 Laniakea identity/master | PASS | Same canonical ID and 4,079 native Mpc/h voxels. |
| Origin and axes | PASS | Observer origin and SG axis signs preserved. |
| Velocity semantics | PASS AS SEPARATION | Track A CF2 radial glyphs remain distinct from CF4 reconstructed 3D velocity primitives. They are not numerically equivalent layers. |
| Context populations | NOT FULL PARITY BY DESIGN | Dedicated Track A uses CF2 context; Track B uses CF4 groups/velocity. No membership equivalence is claimed. |
| Generated Track B artifact revision | PENDING | Existing artifacts were validated, not rebuilt; their embedded older `PCS_SHA` remains a provenance gap. |

**Overall:** coordinate-frame parity is established for the shared boundary and watershed. Dataset/velocity population parity remains intentionally false.

## TARGETED TESTS

- Phase 3A coordinate normalization tests: **7/7 PASS**.
- Combined runtime/scientific targeted set: **37/37 PASS** before Track B manifest suite.
- Final combined Phase 3A + Phase 2 + Track B suite: **43/43 PASS**.
- Covered: Mpc→Mpc/h; reverse conversion; no double conversion; origin/axes; actual source records; missing/unsupported metadata; source contract differences; Track A/B conversion equality; exact watershed ID/count/native coordinates; velocity semantic separation; 2MRS context-only status.
- Syntax checks: all changed runtime JS and browser harness files PASS.
- `git diff --check`: PASS.

## REGRESSION

- Existing Phase 2 baseline command: **36/36 PASS**.
- Track A Laniakea regression: all 2,387 CF2 points, 600 largest-|v| radial glyphs, and 4,079 watershed voxels remain contract-checked.
- Local Cosmic Web regression: deterministic source checksums/counts, six watersheds, unknown coverage, semantic collections, and 512 CF4 velocity samples remain contract-checked.
- Track B regression: complete 4,079-voxel master, six-basin frame, 8/16/32/64 view invariants, 35-product manifest checksums, gallery registration, and query contract PASS.
- Browser final: 3/3 viewports PASS automated smoke. Screenshots were manually inspected; mobile overlap remains an inherited visual gap.
- Inherited/local harness failures recorded separately:
  1. First browser attempt used GPU-disabled headless Chrome and did not create Cesium Viewer.
  2. Second attempt reached a stale localhost server serving another checkout and correctly failed the new runtime-field assertion.
  3. A later non-required `net::ERR_FAILED` batch lacked request URLs in the first harness version; request tracking was added. Final rerun reported zero required and zero total network failures.

## REMAINING SCIENTIFIC GAPS

- **Limitation:** coordinate co-location does not prove catalog membership in any watershed.
- **Limitation:** CF2 radial peculiar velocities and CF4 reconstructed 3D velocity fields remain different quantities and cannot be merged as interchangeable arrows.
- **Limitation:** 2MRS `cz/H0` remains redshift-context only, not a direct-distance layer.
- **Limitation:** no machine-readable complete wall, filament, or void boundary exists in the admitted sources; no geometry was fabricated.
- **Limitation:** no supported time evolution was introduced; these layers remain static-reference products.
- **Pending:** uncertainty visualization, Zone of Avoidance treatment, and human scientific/visual acceptance.
- **Pending:** Track B artifact rebuild against the eventual accepted revision and provenance refresh.
- **Pending:** the inherited 390×844 header/help-card overlap should be handled as a separate bounded responsive UI task.

## PHASE 3B GO / HOLD

- **GO — bounded local Phase 3B work:** the documented Mpc versus Mpc/h incompatibility is resolved at a single fail-closed boundary, actual cross-track placement is tested, and all scientific/runtime regression gates pass.
- **HOLD — production release or claim of a completed five-layer scientific visualization:** human acceptance is pending; formal freeze is NO; complete structure geometry, uncertainty/coverage presentation, temporal support, refreshed artifact provenance, and mobile visual acceptance remain incomplete.

**COMMIT: NO**
**PUSH: NO**
**DEPLOY: NO**
**HUMAN ACCEPTANCE: PENDING**
**FORMAL FREEZE: NO**
