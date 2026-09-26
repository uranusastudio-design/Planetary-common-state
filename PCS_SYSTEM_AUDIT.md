# PCS System Audit — Phase 1 (吃飯: read / trace / classify / document)

- **Repository:** `uranusastudio-design/Planetary-common-state`
- **Branch audited:** `claude/laughing-feynman-14214u` at `89c6e08` ("freeze(primitives): 14 Isosurface v1.0"), identical to `origin/main` at audit time. This is a shallow clone: the oldest local commit is `a9942ab`, 2026-09-23.
- **Audit date:** 2026-09-26
- **Mode:** read-only. No production file was modified. The only file this audit adds is this one.
- **Status vocabulary:** PASS · PARTIAL · MISSING · CONFLICT · UNVERIFIED · NOT_APPLICABLE, as defined in the Phase-1 brief.

## How to read this document

Three layers are kept apart throughout:

| Tag | Meaning in this audit |
|---|---|
| **[SRC]** | What a repository file literally says or does: code, a test, a data file, a doc. It is cited by path and line. |
| **[RUN]** | What I observed by executing repository code in this sandbox: a test run, a probe script, a headless browser load. |
| **[INF]** | My inference from [SRC] and [RUN]. It is never presented as a repository fact. |

A repository document's claim ("FROZEN", "PASS", "validated-promoted") is recorded as **that document's claim**, not as an audit result. Where this audit could not establish a claim independently, it is marked **UNVERIFIED**.

Finding IDs (e.g. `SB-01`) are stable so a human or another model can refer to them. Probe scripts are described in §Q. They lived in a scratch directory outside the repo and are not committed, but each one is reproducible from the description given.

---

## A. Repository architecture map

[SRC] Top level (14,272 files, excluding `.git`):

| Path | What it actually contains | Notes |
|---|---|---|
| `index.html` | A redirect to `./PCS_OBSERVATORY/` | This is the GitHub Pages / Cloudflare Pages entry point. `CNAME` = `planetarycommonstate.org`. |
| `PCS_OBSERVATORY/` | The whole working application: a flat directory of about 443 files plus sub-dirs | No `package.json`. The code is plain ES modules and UMD scripts, served statically. |
| `PCS_OBSERVATORY/scientific-cartography/` | 12,313 files, mostly data and engines for cartography views, with 12 test files | These tests are outside the handoff's test glob (see J-10). |
| `PCS_OBSERVATORY/assets/`, `data/` | Catalogs, textures, deep-space datasets, canonical formula corpus build | Raw archives larger than 25 MiB are excluded from Pages upload via `.assetsignore`. |
| `PCS_OBSERVATORY/scripts/` | Offline sync/build pipelines (Node + Python): Horizons, SBDB, Planck, Gaia, deep-space phases | These are not run by any test or CI in this checkout. |
| `PCS_ENGINE/output/` | **Only output JSON**: `latest_state.json`, `residual_state_step07.json`, and 9 `regions/*_state.json` files | The engine code is **not in the repo** (see M-02). |
| `PCS_CONTINUITY/` | Protocol and governance documents (evidence states, invariants, conformance), plus two small JS gates with tests | |
| `Apps/PCS-Weather-Earth/` | A separate React + Vite + Cesium app (TypeScript) | It has no tests. `tsc --noEmit` passes (J-11). |
| `docs/` | Architecture, developer guide, audits | |
| `scripts/lane-guard.mjs` | A pre-push lane/size guard, run by hand | |
| `test-results/`, `PCS_OBSERVATORY/test-results/` | Stored acceptance-run artefacts (JSON, PNG) | These are historical outputs. They were not re-generated here. |
| `artifacts/` | GUI audit screenshots | |

[SRC] **Not present, although `README.md` describes them:** `cloudflare/` (Worker `src/index.js`, `schema.sql`, `wrangler.toml`, migrations), `PCS_CONNECTORS/` (Python connectors), and `.github/workflows/deploy-cloudflare-worker.yml`. See L-01.

### Application entry points

| Entry | File | Loads |
|---|---|---|
| Observatory (Earth + Deep Space + Workspace) | `PCS_OBSERVATORY/index.html` (121 KB) | Cesium 1.120.0 and pdf.js 4.10.38 from CDNs (jsdelivr, cdnjs); `app.js` (370 KB); `deep-space.js` (244 KB); `research-workspace.js` / `research-workspace-runtime.js`; `pcs-generic-model-space.js` |
| Primitive previews 01–14 | `PCS_OBSERVATORY/primitive-*.html` | Self-contained ES modules. They need no CDN. |
| Generic model space | `PCS_OBSERVATORY/generic-model-space.html` | `pcs-generic-model-space.js` |
| Forensic harnesses | `cosmic-web-forensic-harness.html`, `laniakea-voxel-forensic.html` | |
| Manifesto | `human-machine-collaboration/index.html` | |
| Weather-Earth app | `Apps/PCS-Weather-Earth/index.html` → `src/main.tsx` | |

### Backend

[SRC] `app.js:24` hard-codes `https://pcs-backend.uranusastudio.workers.dev` as the default backend. About 30 endpoints are read from it, including `/api/events`, `/api/residual-readiness`, `/api/system-status`, `/api/astronomy/body/*`, `/api/history/*`, `/api/layers`, `/api/visitors/*` and `/tiles/openweather/*`. **The Worker's source is not in this repository**, so every backend behaviour is **UNVERIFIED** from here. [RUN] The host was also unreachable from this sandbox: the egress proxy returned 403 (see §R).

---

## B. Dependency map (traced imports, not directory names)

### B.1 Paper → figure path (Workspace lane)

```
index.html
 └─ research-workspace-runtime.js  (UMD, browser)
     ├─ pdf.js (cdnjs)  → Core.normalizePdfPages        [research-workspace-runtime.js:369-401]
     ├─ Crossref / OpenAlex / arXiv fetch (metadata)     [:412-457]
     ├─ research-workspace.js (UMD "Core")
     │    ├─ buildMathematicalRepresentationProfile   ← regex term detector  [research-workspace.js:424-600]
     │    └─ pcs-math-structure-bridge.js → pcs-math-relation-extraction.js, pcs-matrix-layout-reconstruction.js
     ├─ import("./pcs-production-unification.js?v=ordered-curve-v1")   [runtime:25]
     │    buildUnifiedProductionGraph                                    [pcs-production-unification.js:326]
     │     ├─ adaptProductionMathematicalRepresentation  (→ pcs-math-profile.js)
     │     ├─ buildPhenomenonProfilesV2 (pcs-phenomenon-profile.js)
     │     ├─ buildDynamicBehaviorProfilesV1
     │     ├─ bindSourcePrimitives (pcs-primitive-source-binding.js)  ← word → primitive 01–05
     │     ├─ bindPointClouds / mergeBindings (pcs-point-cloud-binding.js) ← CSV → 06 / 07
     │     └─ structural/data scientific figures, integrated visual model, signature, find-in-pcs, observation matching
     ├─ import("./pcs-figure-pipeline.js").figuresForProfile            [runtime:1066]
     │     └─ pcs-representation-binding.js → pcs-mathematical-sketch.js → pcs-geometry-primitives.js → pcs-geometry-svg.js
     └─ pcs-generic-model-space.js
           ├─ pcs-math-renderer-3d.js, pcs-math-renderer-nd.js
           └─ createPrimitiveScene (pcs-primitive-scene.js) → pcs-primitive-{sphere,…,cone}.js + *-render.js
```

**Gated path with no runtime caller.** [SRC] `pcs-figure-decision.js` (`decideFigures`), `pcs-licensed-figure.js`, `pcs-figure-evidence-validator.js`, `pcs-formula-alignment.js` and `pcs-formula-corpus.js` are imported only by tests (`pcs-figure-decision.test.mjs`, `pcs-licensed-figure.test.mjs`, `formula-interface-contract.test.mjs`, `production-corpus-wiring.test.mjs`, `canonical-formula-loader.test.mjs`). No page script calls `decideFigures`. See SB-06.

### B.2 Primitive dictionary

Each `pcs-primitive-X.js` holds the geometry. Each `pcs-primitive-X-render.js` projects it through `pcs-math-renderer-3d.js#project`. `primitive-X.html` is the preview page. `pcs-primitive-registry.js` holds status and order. Later primitives import earlier ones; for example, the cone test imports the ellipsoid renderer's `eyePosition`, and streamline builds on 07 Curve and 12 Vector Field (per the registry comments).

### B.3 Deep Space lane

`deep-space.js` (manager/UI) is fed by `deep-space-registry.js`, `deep-space-ephemeris.js` and `deep-space-ephemeris-cache.js`. Those depend on `solar-system-core.js` (time scales) and `solar-system-long-horizon.js`, plus normalized datasets in `data/solar-system/normalized/*.js`. The layer modules are `nearby-stars.js`, `milky-way-*.js`, `local-group-layer.js`, `virgo-cluster-layer.js`, `laniakea-layer.js`, `local-cosmic-web-layer.js`, `cosmic-web-layer.js`, `observable-universe-layer.js` and `planck-*.js`. The frame modules are `phase3-coordinates.js` and `phase4-coordinates.js`. Offline scripts `scripts/solar-system/*.mjs` and `scripts/deep-space/*.mjs` produce the data.

### B.4 Earth / Observatory

`app.js` reads (a) `../PCS_ENGINE/output/latest_state.json` (`app.js:1`) and (b) the backend Worker. It renders Cesium layers, the region selector, the event stream, the residual state, history replay and the visitor heat-map.

---

## C. Major system inventory

| ID | Subsystem | Status | Evidence | Confidence |
|---|---|---|---|---|
| C-01 | 3D primitive dictionary 01–14 | PARTIAL | 14 modules, renderers, previews and tests exist. 15 and 16 are MISSING. The quality of evidence varies by stage (§D, §J). | High |
| C-02 | Paper upload → analysis pipeline | PARTIAL | Implemented in code. The real-PDF end-to-end tests are skipped here (J-01). Term detection is regex-based (§E, §F). | High |
| C-03 | Source → primitive binding (01–05) | CONFLICT | Word-match binding (SB-01) disagrees with the analyser/adapter on the same text (SB-04). | High |
| C-04 | CSV → Point Cloud / ordered Curve (06, 07) | PASS (unit level) | `pcs-point-cloud-binding.js`, `pcs-ordered-curve-binding.test.mjs`. Explicit `order_by` is required; a time column is recorded, not claimed as a trajectory. | Medium-high |
| C-05 | Scientific artifact contract v0.1 | PASS (unit level) | `scientific-artifact-contract.md`, `pcs-scientific-artifact-contract.js` and its tests. | Medium |
| C-06 | Figure evidence gate (decide/license) | PARTIAL | Implemented and tested, but not wired into the runtime (SB-06). | High |
| C-07 | Deep Space solar-system ephemeris | PARTIAL | TDB/UTC handling and Hermite interpolation exist. States are geometric (`VEC_CORR NONE`) and that is not surfaced to the user (DS-03). | High |
| C-08 | Deep Space large-scale layers | UNVERIFIED | Many modules and audit docs exist. Frame math was spot-checked (DS-06). Content fidelity was not audited. | Low |
| C-09 | Earth / Observatory live data | UNVERIFIED | Depends on a backend absent from the repo and unreachable from here. | High (about the gap) |
| C-10 | PCS Engine (state computation) | MISSING (code) | Only outputs are committed (M-02). | High |
| C-11 | PCS_CONTINUITY governance | PARTIAL | Documents plus two tested gates (`alignment-gate`, `conformance`); 145 external tests pass (J-10). Not otherwise audited. | Low-medium |
| C-12 | Weather-Earth app | PARTIAL | Typechecks. No tests. Runtime was not exercised. | Medium |

---

## D. Geometry primitive matrix

### D.0 Sequence check

[SRC] `pcs-primitive-registry.js:36-302` lists exactly the 16 expected entries, in the expected order (01 Sphere … 16 Boundary / Region). **The order matches the brief.** Stages 01–14 carry `status: FROZEN` with a `human_visual_acceptance` record. Stages 15 (`TRAJECTORY`) and 16 (`BOUNDARY_REGION`) are `NOT_STARTED` and have no module, test, preview or design notes.

The registry's own statuses are recorded here as **repository claims**. This audit does not re-grant or confirm "FROZEN".

### D.1 Per-primitive table

Legend for columns: **Spec** = a canonical design-notes file exists. **Tests** = `^test(` count in the acceptance file (+ separate render test file). **Abl.** = true code-level guard ablation (a check switched off, same specimen passes) vs. input-repair counterfactuals. **VP** = viewport sweep across sizes in tests. **Prov.** = provenance mentioned in the tests. **Bind** = reachable from paper/CSV binding.

| # | Primitive | Module / render (lines) | Spec | Tests | Abl. | VP | Prov. | Bind | Registry claim | Audit status |
|---|---|---|---|---|---|---|---|---|---|---|
| 01 | Sphere | 147 / 95 | **none** | 21 | none | no | no | text (SB) | FROZEN 09-16 | PARTIAL |
| 02 | Ellipsoid | 235 / 198 | **none** | 28 | none | no | no | text (SB) | FROZEN 09-22 | PARTIAL |
| 03 | Cuboid | 243 / 188 | **none** | 25 | none | no | no | text (SB) | FROZEN 09-22 | PARTIAL |
| 04 | Cylinder | 220 / 206 | **none** | 26 | none | no | no | text (SB) | FROZEN 09-22 | PARTIAL |
| 05 | Cone | 256 / 202 | yes | 24 | none | no | no | text (SB) | FROZEN 09-22 | PARTIAL, see SB-01 |
| 06 | Point Cloud | 241 / 148 | yes | 18 | none | no | no | CSV / contract | FROZEN 09-22 | PARTIAL |
| 07 | Curve | 280 / 98 | yes | 18 | none | no | no | CSV + `order_by` | FROZEN 09-23 | PARTIAL |
| 08 | Surface | 405 / 141 | yes | 20 (+render) | none | no | no | — | FROZEN 09-23 | PARTIAL |
| 09 | Mesh | 378 / 124 | yes | 18 (+render) | none | no | no | — | FROZEN 09-23 | **CONFLICT** (D-03) |
| 10 | Volume | 456 / 169 | yes | 13 (+render) | **1 true** (`checkSelfIntersection:false`) | no | yes | — | FROZEN 09-23 | PARTIAL |
| 11 | Vector | 568 / 256 | yes | 54 | repair-style | no | no | — | FROZEN 09-25 | PARTIAL |
| 12 | Vector Field | 604 / 267 | yes | 50 | repair-style | yes (model) | yes | — | FROZEN 09-25 | PARTIAL |
| 13 | Streamline / Tube | 486 / 444 | yes | 39 | repair-style | yes (model) | yes | — | FROZEN 09-26 | PARTIAL |
| 14 | Isosurface | 753 / 312 | yes | 36 | repair-style | yes (model) | yes | — | FROZEN 09-26 | PARTIAL |
| 15 | Trajectory | — | **none** | — | — | — | — | — | NOT_STARTED | MISSING |
| 16 | Boundary / Region | — | **none** | — | — | — | — | — | NOT_STARTED | MISSING |

"PARTIAL" here means: the implementation exists and its own tests pass [RUN]. However, one or more of the evidence requirements that the repo's own rules (`primitive-test-rules.md`) set is not demonstrated. Details follow.

### D.2 Findings

**D-01 — 01–04 have no canonical spec file.**
- STATUS: MISSING
- EVIDENCE: [SRC] The registry entries for SPHERE, ELLIPSOID, CUBOID and CYLINDER have no `design_notes` field. `primitive-{sphere,ellipsoid,cuboid,cylinder}-design-notes.md` do not exist. Only 05–14 have one. `HANDOFF-3d-primitives.md` says specs come from GPT and are stored as design notes, and lists them only for 07–12.
- WHY: The claim → spec → implementation chain has no spec link for 01–04.
- IMPACT: Behaviour of 01–04 can be checked only against their tests and module comments.
- CONFIDENCE: High

**D-02 — The evidence rules were introduced mid-sequence and are not applied retroactively.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `primitive-test-rules.md` says the rules were "accumulated from 07 to 10" and "apply to every stage after 12". Rule 5 (viewport acceptance) is stated to apply "from 12". [RUN] A grep of the test files shows 0 ablation mentions for 01–09 and viewport sweeps only in 12–14.
- WHY: 01–11 were frozen before the single-defect, guard-ablation, viewport-sweep, "can trigger / can cease to trigger" rules existed, and no back-fill is recorded.
- IMPACT: A FROZEN label does not mean the same level of evidence across 01–14.
- CONFIDENCE: High

**D-03 — Mesh freeze status conflicts between registry and acceptance sheet.**
- STATUS: CONFLICT
- EVIDENCE: [SRC] `pcs-primitive-registry.js` (entry 9): `status: FROZEN`, accepted 2026-09-23, commit `f6f605f9`. `primitive-acceptance-sheet.md:210`: `## 09 Mesh 網格 ◻ 待驗收` ("awaiting acceptance"). `HANDOFF-3d-primitives.md` lists 09 as frozen.
- WHY: Two repository records disagree about the same gate.
- IMPACT: Which record is authoritative is undecided.
- CONFIDENCE: High

**D-04 — No per-item acceptance outcome is persisted.**
- STATUS: UNVERIFIED
- EVIDENCE: [RUN] Counting the result column in `primitive-acceptance-sheet.md`: sections 04–14 have every PASS/FAIL cell empty (e.g. 12: 16/16 empty; 14: 14/14 empty). Sections 01–03 have no result column at all. The only persisted acceptance record is the one-line `human_visual_acceptance.record` string in the registry.
- WHY: The claim "Claude … 逐項驗收 x.1–x.N 全 PASS" cannot be re-inspected item by item from the repo.
- IMPACT: The human-acceptance layer is attested only by a summary string.
- CONFIDENCE: High

**D-05 — Who performed the "human visual acceptance".**
- STATUS: UNVERIFIED (recorded as fact about the record only)
- EVIDENCE: [SRC] From 06 onward, the `record` strings say `Claude 於使用者 Chrome 前景分頁逐項驗收 … 全 PASS，使用者同步觀看`: Claude ran the item checks while the user watched, and the user pronounced the freeze. `pcs-primitive-registry.js:9-13` defines FROZEN as needing "a recorded human visual acceptance". `PCS_CONTINUITY/00_PROTOCOL/EVIDENCE_STATES.md` forbids equating `AI AGREEMENT ≠ SCIENTIFIC VALIDATION`.
- WHY: [INF] The freeze decision is human, but the item-by-item visual check is recorded as AI-executed. The registry field name `human_visual_acceptance` does not distinguish these.
- IMPACT: How much independent human evidence each freeze carries is not determinable from the repo.
- CONFIDENCE: High (about what the record says)

**D-06 — Specs are model-authored.**
- STATUS: UNVERIFIED (provenance note)
- EVIDENCE: [SRC] The commit messages "GPT's canonical text spec, before any code" (`bc81535`, `079bdfa`). `HANDOFF-3d-primitives.md` says specs are requested from GPT. `primitive-test-rules.md` §2 records a case where both models shared the same unexamined premise.
- WHY: [INF] The canonical spec layer sits in the MODEL_INFERENCE category. The tests implement those gates, so spec and tests are not independent sources.
- IMPACT: A PASS demonstrates conformance to a model-written spec, not to an external mathematical reference, except where a hand-computable witness exists (rule 2).
- CONFIDENCE: Medium

**D-07 — Projection-size tests for 01–05 recompute the implementation's own formula.**
- STATUS: PARTIAL (true-by-construction risk)
- EVIDENCE: [SRC] `pcs-primitive-sphere.test.mjs:140`, `ellipsoid.test.mjs:221,230,237`, `cuboid.test.mjs:262`, `cylinder.test.mjs:269`, `cone.test.mjs:264` all compute `800 / (800 + depth)` as the expected factor. That is the same expression as `pcs-math-renderer-3d.js:53,68` (`fov = 800`, `perspective = fov / (fov + dz)`).
- WHY: The expected answer is produced by the routine under test. If the projection law were wrong, these tests would still pass.
- IMPACT: Projected-size correctness for 01–05 is not independently evidenced.
- CONFIDENCE: High

**D-08 — Shared viewer zoom issue is recorded and reproducible by arithmetic.**
- STATUS: PASS (the issue record is accurate)
- EVIDENCE: [SRC] `pcs-primitive-registry.js` `SHARED_ISSUES` `VIEWER.ZOOM_RANGE` is OPEN. [INF] With `fov = 800`, the camera radius clamps to 0.5–40 (`zoomCamera`), so the perspective factor runs from 800/800.5 to 800/840, about 0.95–1.00. That matches "about 5%".
- IMPACT: Zoom does not change representation materially. This is a representation defect, not a geometry defect.
- CONFIDENCE: High

**D-09 — Registry order guard cannot be shown to trigger.**
- STATUS: PARTIAL (never-triggered guard)
- EVIDENCE: [SRC] `orderViolations()` reads the frozen module constant `PRIMITIVES_3D`. Every test call asserts `deepEqual(orderViolations(), [])` (e.g. `pcs-primitive-cone.test.mjs:323`, `cuboid.test.mjs:331`). No test injects a violating registry.
- WHY: By the repo's own rule 8 ("要能觸發，也要能不觸發" — it must be seen both to trigger and not to trigger), the guard is not demonstrated.
- CONFIDENCE: High

**D-10 — Dimension convention differs across 01–05.**
- STATUS: PASS (as a recorded convention); flagged for review
- EVIDENCE: [SRC] `pcs-primitive-source-binding.test.mjs` asserts `SPHERE_SPEC` and `ELLIPSOID_SPEC` as intrinsic 2 (surfaces), and `CUBOID`, `CYLINDER` and `CONE` as intrinsic 3 (solids). 08 Surface separately models an implicit cone surface with an apex singularity (registry entry 8).
- WHY: [INF] "Sphere" means S² (a surface) while "Cone" means a solid. The same English word in a paper can refer to either kind of object.
- CONFIDENCE: High

**D-11 — Preview pages load and draw.**
- STATUS: PASS (visual plausibility only)
- EVIDENCE: [RUN] Headless Chromium over all 14 `primitive-*.html` at 1280×800 and 360×640: 0 page errors, 0 console errors, 0 failed requests, every canvas non-blank, no horizontal scroll.
- WHY: This proves loadability. It proves **nothing** about geometry correctness (§ Section 10 of the brief).
- CONFIDENCE: High

---

## E. Paper analysis pipeline

### E.1 Traced path

| Step | Implementation | Status |
|---|---|---|
| Upload / fetch | `research-workspace-runtime.js:369-470`. PDF via pdf.js (cdnjs, `index.html:1478`). DOI via Crossref. arXiv via OpenAlex + arXiv API + PDF fetch. | PASS (code present). UNVERIFIED at runtime: needs network and CDN. |
| Extraction | `normalizePdfPages`, `detectSections/Equations/Variables/Units/References` (`research-workspace.js` exports), Tier 1 relations (`pcs-math-relation-extraction.js`), Tier 2 matrix layout (`pcs-matrix-layout-reconstruction.js`) via `pcs-math-structure-bridge.js` | PARTIAL: unit-tested with fixtures. The real-PDF E2E tests are skipped (J-01). |
| Term / formula recognition | `buildMathematicalRepresentationProfile` regex tables, `research-workspace.js:424-535` | PASS as regex. See §F for what it means. |
| Semantic interpretation / classification | **Happens in the same regex step.** Each regex hit is stored with `status: "EXPLICIT"` and `rationale: "Source explicitly supports X."` (`research-workspace.js:405-409`, `literalEvidence` `:353-372`). | CONFLICT with the stated epistemic rule (SB-02) |
| Mathematical object classification (production) | `adaptProductionMathematicalRepresentation`, `pcs-production-unification.js:189-240` | CONFLICT (SB-04) |
| Geometry binding | Two independent binders: (1) `pcs-representation-binding.js` (analyser term → sketch scene); (2) `pcs-primitive-source-binding.js` (sentence word + numbers → primitive 01–05). Plus the CSV binder. | CONFLICT / PARTIAL (SB-01, SB-03) |
| Buildability decision | (1) `traceRepresentation` stages DETECTED/BOUND/BUILT/DRAWN (`pcs-figure-pipeline.js`); (2) BOUND / BOUND_LOCAL_FRAME / UNBOUND with reasons | PASS as mechanism |
| Evidence / licence decision | `decideFigures` + `pcs-licensed-figure.js` | PARTIAL: not on the runtime path (SB-06) |
| Projection | `pcs-generic-model-space.js`, `pcs-math-renderer-3d.js`, `pcs-math-renderer-nd.js`, `pcs-primitive-scene.js` | PARTIAL (§G) |
| Visualization | SVG sketches in "SKETCH PIPELINE" panel (`runtime:1054-1100`); primitive scene/cards in Generic Model Space | PASS as rendering |

**Where semantic classification occurs** ([SRC], answer to brief §5):
1. in `research-workspace.js` `objectRules` / `spaceRules` / … (lines 424-535), by regex, labelled `EXPLICIT`;
2. again, independently, in `pcs-primitive-source-binding.js` `SHAPES` (lines 76-82), by regex on shape words;
3. again in `pcs-phenomenon-profile.js` family patterns (lines ~261-372), by regex on phenomenon words.

No model or LLM is involved. [SRC] No call to any LLM API was found. `createExport` records `externalAiCalls: 0` (`research-workspace.js:1336`).

---

## F. Semantic binding findings

**SB-01 — Word match → 05 Cone (and 01–04) binding, confirmed at runtime.**
- STATUS: CONFLICT (with the stated rule "the data decides what a primitive stands for")
- EVIDENCE: [SRC] `pcs-primitive-source-binding.js:80`: `{ primitive: "CONE", pattern: /\b(?:right\s+circular\s+)?cones?\b|圓錐(?:體)?/gi }`. There is no check on qualifiers such as nilpotent, light, convex, tangent or normal. Parameters are read from any `r = …`, `radius …`, `h = …` or `height …` in the same sentence (`:88-108`). [RUN] probe-binding:

  | Input sentence | Result |
  |---|---|
  | "The nilpotent cone of the Lie algebra is studied." | `CONE UNBOUND PARAMETERS_NOT_IN_SOURCE` |
  | "The nilpotent cone has dimension 2 and r = 3 and h = 4." | **`CONE BOUND_LOCAL_FRAME` radius 3, height 4** |
  | "Consider the light cone at the event, with h = 1 and radius 2." | **`CONE BOUND_LOCAL_FRAME`** |
  | "The tangent cone at the singular point." | `CONE UNBOUND PARAMETERS_NOT_IN_SOURCE` |
  | "A convex cone … radius of convergence 1 and height function h = 2." | `CONE UNBOUND INCOMPLETE_PARAMETERS` |
  | "The Riemann sphere of radius 1 centered at (0, 0, 0)." | **`SPHERE BOUND`** |
  | "The celestial sphere of radius 1." / "The sphere of influence has radius 0.01 AU." | **`SPHERE BOUND_LOCAL_FRAME`** |
  | "The Bloch sphere represents a qubit state; its radius is 1." | `SPHERE UNBOUND` (the radius phrase is not matched; the classification is still SPHERE) |
  | "A cylinder set in the path space with r = 2 and h = 3." | **`CYLINDER BOUND_LOCAL_FRAME`** |
  | "The Hilbert cube has side 1." | **`CUBOID BOUND_LOCAL_FRAME`** 1×1×1 |
  | "Sum of two cubes with a = 1, b = 2, c = 3." | `CUBOID UNBOUND CONFLICTING_PARAMETERS "called a cube…"` |
- Even when UNBOUND, the figure record is typed `primitive: "CONE"`. This is a classification claim that the object is a cone lacking parameters.
- The existing test **enshrines** this. `pcs-primitive-source-binding.test.mjs:153` asserts that "light cone" is refused *as a CONE* with `PARAMETERS_NOT_IN_SOURCE`. `primitive-acceptance-sheet.md:270` (L.8) expects an orange card "CONE（light cone）沒參數" (a CONE with no parameters). `primitive-binding-test-paper.md:38` ("The light cone is not a solid here") passes only because no numbers are nearby.
- Reachability: [SRC] `buildUnifiedProductionGraph` calls `bindSourcePrimitives(sourceText)` (`pcs-production-unification.js:339`). `pcs-generic-model-space.js:44,360-366` renders the result through `createPrimitiveScene`. [INF] So an uploaded paper containing sentence 2 or 3 above would show a drawn cone card. That was not executed in a browser here.
- WHY: Term recognition is being treated as mathematical identity.
- IMPACT: A PCS_REPRESENTATION (a drawn 05 Cone) can be produced for a non-geometric or non-Euclidean mathematical object, with provenance pointing at a real source sentence. That makes the error look sourced.
- CONFIDENCE: High

**SB-02 — Analyser records every regex hit as `EXPLICIT` source support.**
- STATUS: CONFLICT (with `MODEL_INFERENCE ≠ SOURCE_EVIDENCE`)
- EVIDENCE: [SRC] `research-workspace.js:405-409`: `add(...)` stores `status: hit.status` (default `"EXPLICIT"`) and `rationale: "Source explicitly supports ${value}."`. `literalEvidence` sets `detectionMethod: "EXACT"` for non-pattern status (`:368`). [RUN] probe-detector:

  | Input | Detected | Downstream |
  |---|---|---|
  | "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected." | `MANIFOLD:EXPLICIT`, primary `MANIFOLD`, renderer `AVAILABLE` | `pcs-representation-binding.js:86` binds MANIFOLD → `SURFACE_OUTLINE` + `CONTRACTING_LOOP`, which is "what simple connectedness looks like". [RUN] `traceRepresentation("MANIFOLD")` → **DRAWN**. |
  | "The orbit of x under G is a homogeneous space." (group action) | `ORBIT:EXPLICIT`, renderer `AVAILABLE` | binding `:74` ORBIT → `CLOSED_ORBIT`; trace → DRAWN |
  | "By the Banach fixed point theorem …" | `POINT:EXPLICIT` | NO_SCENE_OBJECT |
  | "The zeros of the polynomial lie in the unit disc. Surfaces in 3D are discussed." | `ZERO_SET:EXPLICIT`, dimensionality `3D` | ZERO_SET → DRAWN |
- WHY: A lexical match is stored in the same field and at the same status as a source statement. There is no inference tier on this path. `SUPPORT.INFERRED` exists (`pcs-figure-evidence-validator.js:24`), but only on the unused gated path.
- IMPACT: This is the root of SB-03 and SB-04. Downstream consumers cannot distinguish "the paper says X" from "a regex matched a word associated with X".
- CONFIDENCE: High

**SB-03 — Scene bindings carry phenomenon-specific defaults into generic terms.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `pcs-representation-binding.js`:
  - `TRAJECTORY → ["TRAJECTORIES","GROUND_BOUNDARY"]` (`:69`). The ground boundary comes from the rain scene.
  - `VECTOR_FIELD → VECTOR_FIELD_STREAMLINES` with `{ shear: true, seed_edge: "left", streamline_count: 11 … }` (`:71-73`).
  - `MANIFOLD →` contracting loop (`:86`).
  The file header itself says the scene vocabulary "was written for the Kakeya and rain views". [RUN] All of these trace to `DRAWN`. Each SVG contains the caption text "Shape only: no source authorises this as a figure of anything."
- WHY: The drawing includes structure (a ground boundary, a shear, a contractible loop) that the detected term does not carry.
- IMPACT: Mitigated by the caption. The picture still asserts more than the source.
- CONFIDENCE: High

**SB-04 — Same sentence, opposite classifications across modules (S³ / Sⁿ).**
- STATUS: CONFLICT
- EVIDENCE: [RUN] probe-sphere on "The manifold is homeomorphic to the three-sphere S^3.":
  - `pcs-primitive-source-binding` → `SPHERE UNBOUND DIMENSION_MISMATCH` ("3-dimensional in ℝ^4 … ND_PROJECTION_REQUIRED");
  - `research-workspace` analyser → `SPHERE:EXPLICIT` (regex `research-workspace.js:432` includes `\bS\s*\^\s*[23n]\b`, `n-dimensional … sphere`, `3D sphere`);
  - `adaptProductionMathematicalRepresentation` → `SPHERE[CANONICAL] "Canonical unit sphere"`, axes `x,y,z`, `rendererCapability.SPHERE = "CANONICAL"` (`pcs-production-unification.js:198,213-216`).
  - The same happens for "Consider the n-dimensional sphere S^n embedded in R^(n+1)." and for "The Bloch sphere S^2 …".
- WHY: One module applies the dimension model. The other assigns canonical 3D identity to any sphere word.
- IMPACT: [INF] Generic Model Space enables a 3D view when `hasCanonicalSphere` (`pcs-math-profile.js:536`), so a 3-sphere can be presented as the canonical 2-sphere with canonical axes. Not executed in a browser.
- CONFIDENCE: High (module outputs); Medium (what the UI then draws)

**SB-05 — Phenomenon families are assigned by keyword.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `pcs-phenomenon-profile.js:293` (`rotation|angular velocity|…|spin(?:ning)?|…`) and `:318` (`…|singularit(?:y|ies)|blow[- ]up`). [RUN] probe-phen: "Let R be a rotation matrix in SO(3). The spin-1/2 representation …" → family `ROTATION`. "The metric has a coordinate singularity at r = 2M that is removable." → family `INSTABILITY`. Both have `sourceStatus: UNKNOWN`, which is weaker than SB-02's `EXPLICIT`.
- WHY: Algebraic or coordinate vocabulary becomes a physical phenomenon family.
- CONFIDENCE: High

**SB-06 — The evidence gate exists but the runtime draws around it.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `research-workspace-runtime.js:1066-1068` calls `figuresForProfile`. That function comments on itself as a capability probe with `supportLevel: NOT_KNOWN.UNSUPPORTED` (`pcs-figure-pipeline.js:67-75`). `decideFigures` / `pcs-licensed-figure.js` have **no non-test importer** (repo-wide grep).
- WHY: The component designed to refuse figures that the evidence does not support is not what decides what the page draws.
- CONFIDENCE: High

**SB-07 — Source binder drops or collapses units.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `UNIT` regex `pcs-primitive-source-binding.js:85` covers only `nm|µm|um|mm|cm|km|m|units?`. The dedup key at `:336` uses values and centre, **not units**. [RUN] probe-units:
  - "A sphere of radius 1 m. A sphere of radius 1 km." → **one** figure, `mentions: 2`, unit `m`.
  - "A sphere of radius 2 pc." → radius 2, `unit: null`.
  - "radius 0.01 AU" → unit null.
- WHY: Two physically different objects merge into one. Astronomical units are silently lost.
- IMPACT: `HANDOFF-3d-primitives.md` lists "單位規則" (the units rule) as undecided by the author. This finding is evidence for that open item. Not fixed.
- CONFIDENCE: High

**SB-08 — Guarded non-bindings that do work.**
- STATUS: PASS (unit level)
- EVIDENCE: [SRC/RUN] Test paper sentences 14–16 ("roughly spherical", "atmosphere", "hemisphere", `r(t) = 2t`) are not bound. The cone reference-point ambiguity is reported (`AMBIGUOUS_REFERENCE_POINT`). The S³ dimension mismatch is detected by the binder. CSV requires explicit `x,y,z` / `SGX,SGY,SGZ` and explicit `order_by`. The test suite covers these.
- CONFIDENCE: Medium-high

---

## G. Projection / visualization findings

| ID | Question (brief §6) | Status | Evidence |
|---|---|---|---|
| G-01 | Does the core projection mutate data? | PASS | [SRC] `pcs-math-renderer-3d.js:53-73` `project()` is a pure function of `(p3, cam, cx, cy, scale, fov)` and returns new screen coordinates. `orbitCamera` and `zoomCamera` return new camera objects. |
| G-02 | Does the projection scaffold create domain objects? | PASS (tested) | [SRC] `projection-decoupling.test.mjs:58-151`: the scaffold "takes no artifact", "artifact objects are never in the projection layer", "a trajectory without source geometry is withheld". Axes and grid are drawn for every artifact **by design** (`:66`). |
| G-03 | Do density, glyph, colour or resolution change identity (12–14)? | PASS (unit level) | [SRC] `pcs-primitive-vector-field.test.mjs` F18 (thinning keeps `fieldIdentity` and invents no sample) and F19 (glyph scale changes only glyph payload). `pcs-primitive-isosurface.test.mjs` I17 (three resolutions, one level set). Caveat J-06: part of F18 is identity-by-construction. |
| G-04 | Same for 01–09 | UNVERIFIED | Few or no render-invariance tests (D.1 column counts). Not individually traced. |
| G-05 | Where does dimensionality come from? | PARTIAL | [SRC] `explicitDimensionCount` (`pcs-production-unification.js:181-185`) takes it from the analyser's `dimensionality`, and that is the **first document-wide match** in the order infinite → nD → 3D → 2D → 1D → 0D (`research-workspace.js:541-549`). [RUN] "Surfaces in 3D are discussed" sets dimensionality `3D` for a paper about polynomial zeros. It comes from text, not from a renderer default, but it is not tied to any object. |
| G-06 | Does the renderer infer axes? | PARTIAL | Canonical x/y/z axes are created when a CANONICAL sphere or a 3D coordinate space is detected (`pcs-production-unification.js:213-216`). They inherit SB-04. |
| G-07 | nD renderer versus roadmap | CONFLICT | [SRC] `pcs-math-renderer-nd.js` implements D4…DN encodings and is imported by `pcs-generic-model-space.js:54`. `pcs-primitive-registry.js` `ROADMAP` says `ND_PROJECTION: NOT_STARTED`. |
| G-08 | Viewport tests measure the real layout? | PARTIAL | [SRC] 12–14 sweep stage sizes in a JS model (`pcs-primitive-vector-field.test.mjs:727-760` uses the module's own `fieldViewScale`). `primitive-test-rules.md` §5 itself records a 2px discrepancy against browser measurement. There is no automated DOM viewport test for primitives. D-11 is a load smoke only. |
| G-09 | Float display garbage | PARTIAL | [SRC] A single regression test for one literal (`pcs-primitive-vector-field.test.mjs:848-855`, `0.13999999999999999`). There is no general formatter test across primitives. The residual UI rounds to 3 dp (`app.js:5341+`). |
| G-10 | Procedural textures presented as imagery | PASS (labelled) | [SRC] `app.js:1945-1960` Sun: credit "PCS procedural photospheric visualization — not a live observation". Satellite fallback: `drawScientificMottling` (random ellipses) with the user-facing label "Simplified non-scientific fallback" (`app.js:2444-2475`). Only the internal function name says "Scientific". |

---

## H. Deep Space map (read only)

| Aspect | Implementation | Status | Evidence |
|---|---|---|---|
| Celestial registry | `deep-space-registry.js` (`BODY_REGISTRY`, `PLANET_IDS`, sources) | PASS (exists) | [SRC] |
| Ephemeris source | JPL Horizons DE441 (and satellite ephemerides), 2025-01-01 → 2028-01-01, steps 12 h – 3 d, sha256 per raw file | PASS (manifest) | [SRC] `data/solar-system/ephemeris-manifest.json`; `scripts/solar-system/horizons-adapter.mjs` |
| Interpolation | Cubic Hermite using position and velocity (`interpolatedState`) | PASS (code) | [SRC] `deep-space-ephemeris.js:64-100` |
| Fallback ladder | authoritative Hermite → long-horizon model → JPL approximate elements 1800–2050 → "Unavailable" | PASS (code) | [SRC] `createDisplaySolution`, `deep-space-ephemeris.js:~105-115` |
| Time: UTC / TDB / JD | Display in UTC. Ephemeris in TDB. `utcToJdTdb` uses NAIF `naif0012.tls` DELTET constants plus the leap-second table. Refuses before 1972. Flags "future-leap-second-unverified" after 2026-12-31. | PASS (code) | [SRC] `solar-system-core.js:5-11,78-104` |
| Frames | ICRF, ecliptic J2000 plane (heliocentric `500@10`). ICRS→Galactic matrix. Galactic↔Supergalactic. Galactocentric. | PASS (code) | [SRC] `solar-system-core.js:7-8`; `phase3-coordinates.js`; `phase4-coordinates.js` |
| Cosmology distances | Planck18 `comovingDistanceMpc` (Simpson) from redshift | UNVERIFIED | [SRC] `phase4-coordinates.js:26-28`. A redshift-derived distance is a model inference; its labelling was not audited. |
| Stellar propagation | "Linear astrometric propagation; supported window ±100 years from reference epoch" | PASS (disclosed) | [SRC] `deep-space.js:62` i18n strings |
| Cosmic time | Offset 0 = `static-observation` / "Observation Epoch"; offset >0 = `model-integrated` / "Model Evolution" | PASS (distinction encoded) | [SRC] `cosmic-time.js` `snapshot()` |
| Light-time / propagation-delay correction | **None.** Horizons is queried with `VEC_CORR: 'NONE'` (geometric states). No light-time, aberration or "apparent" code in the ephemeris modules. The only light-time item is a backend-supplied `light_time_minutes` display field (`app.js:3099`). | see DS-03 | [SRC] `horizons-adapter.mjs:13`; `horizons-adapter.test.mjs:22` |
| Common-epoch synchronisation | All bodies evaluated at one display epoch (`createSolution({displayEpoch…})`) | PARTIAL | [SRC] `solar-system-core.js`, `deep-space-ephemeris.js` |
| Trajectories / orbits | `sampleOrbit` (density 24–720, ± half period) | UNVERIFIED | [SRC] `deep-space-ephemeris.js:~135-147`. Not audited for correctness. |
| Provenance | Manifests carry source, URL, sha256, `promotionStatus`, `validation.evidence`. Solutions carry `source`, `positionMode`, `qualityStatus`. | PARTIAL | [SRC] manifests. [INF] "validated-promoted" is the pipeline's own claim. It was not re-run here (no network). |

**DS-01 — J2000 defined as a UTC instant in the fallback path.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `deep-space-ephemeris.js:6`: `J2000_MS = Date.parse("2000-01-01T12:00:00Z")`. J2000.0 is defined in TT, about 64.2 s from that UTC instant. Used only by `getFallbackOrbitalState` (approximate elements).
- IMPACT: [INF] Negligible against "approximate" element accuracy, but it is a time-scale conflation in code.
- CONFIDENCE: High

**DS-02 — Nearest-sample lookup without interpolation.**
- STATUS: PARTIAL, low impact
- EVIDENCE: [SRC] `getCachedEphemeris` returns the nearest sample within ±12 h (`deep-space-ephemeris.js:55-61`). Its only callers are tests (`deep-space.test.js:74`, `solar-system-ss02a.test.js:50`); it is exported.
- CONFIDENCE: High

**DS-03 — Geometric (uncorrected) state versus observed position is not surfaced.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `vectorCorrection: "NONE"` is recorded in `data/solar-system/normalized/major-bodies-horizons-de441.js` and `deep-space-ephemeris-cache.js`. No UI module reads it (grep). Solutions are labelled `ephemeris-derived` / "Cached JPL vector". The words "geometric" and "apparent" appear nowhere in the ephemeris code.
- WHY (brief §7 boundary): [INF] The implementation *does* keep propagation correction and prediction apart, trivially, because it applies no propagation correction at all. It shows common-epoch geometric states. The distinction "common-epoch synchronisation ≠ direct instantaneous observation" is **not stated to the user** for solar-system bodies. For stars and cosmic scales, the observation-epoch vs. model distinction *is* encoded (`cosmic-time.js`, the ±100-year propagation notice).
- CONFIDENCE: High (code); Medium (UI wording, not browsed)

**DS-04 — The ICRS→Galactic matrix is duplicated three times.**
- STATUS: PASS (values identical today); maintenance risk
- EVIDENCE: [RUN] The same 9 values appear in `phase3-coordinates.js`, `nearby-stars.js` and `planck-healpix.js`. `phase4-coordinates.js:22` reuses Phase3's.
- CONFIDENCE: High

**DS-05 — Frame test independence.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `phase3-coordinates.test.js:29` checks the Galactic-centre direction, which is independent of the matrix. `phase4-coordinates.test.js:8` checks round-trips, and those pass for *any* orthogonal matrix, because the inverse is `transpose(M)`.
- WHY: The round-trip test is true by construction with respect to matrix correctness.
- CONFIDENCE: High

**DS-06 — Large-scale layers (Milky Way, Local Group, Virgo, Laniakea, cosmic web, observable universe, Planck CMB).**
- STATUS: UNVERIFIED
- EVIDENCE: [SRC] Modules and about 20 audit docs exist at `PCS_OBSERVATORY/*AUDIT*.md` and `docs/`. Their unit tests pass [RUN]. The browser acceptance scripts (`deep-space-*.acceptance.mjs`) need Cesium from a CDN and a CDP browser on port 9224. They were not run.
- CONFIDENCE: n/a

---

## I. Earth / Observatory map

| Aspect | Where | Status | Notes |
|---|---|---|---|
| Global PCS state | `PCS_ENGINE/output/latest_state.json` (read by `app.js:1`) | PARTIAL | Generated 2026-09-02. `L_T 0.853`, `L_C 0.811`, `L_S null`, `L_I null`, `S_demo 0.832`, `coverage_count 2`. Flags `no_prediction / no_interpolation / no_fabricated_data`. These are the file's own claims. |
| Residual state (Step07) | `PCS_ENGINE/output/residual_state_step07.json`; live via `/api/residual-readiness`; rendered by `renderResidualState` (`app.js:5341`) | PARTIAL | `L_T = 9.218` (GISTEMP, 1.4826×MAD, 1951–1980), `L_C = 3.647`, `L_S` / `L_F` MISSING_INPUT with reasons. `validation_status: UNVALIDATED`. |
| Regions | `REGION_GROUPS` (`app.js:186`), 9 `regions/*_state.json`, `/api/regional/observation` | UNVERIFIED | e.g. Taiwan: CWA Weather only |
| Events / daily brief / evidence ledger | `/api/events`, `/api/daily-brief`, `/api/evidence-ledger` (`app.js:6427-6445`) | UNVERIFIED | Backend absent |
| Layers | Cesium imagery (GIBS, OpenWeather tiles via proxy), OWID geographic layer (`owid-*.js`, tested), aviation, maritime, population, visitor heat | UNVERIFIED (live) / PASS (OWID unit tests) | |
| Provenance rendering | `renderProvenance` (`app.js:2932`), `renderEvidenceExplorer` | UNVERIFIED | |
| Failure / fallback | `renderConnectionFailure` sets "DATA CONNECTION FAILED" on every field (`app.js:~870-895`). The regional path falls back to global with a message (`renderState(…, fallbackToGlobal)`). | PASS (code) | |
| Connector health semantics | `quality: "non_empty_connector_output"` → `status: "Connected"` | PARTIAL | [SRC] `latest_state.json`, `regions/*`. "Connected" means a non-empty file, not a validated feed. |

**EO-01 — `L_T` / `L_C` denote two different quantities.**
- STATUS: CONFLICT
- EVIDENCE: [SRC] `latest_state.json` `L_T = 0.853` is a [0,1] projection (legacy threshold model). `residual_state_step07.json` `L_T = 9.218` is an unbounded z-score. The comment at `app.js:836-850` says the two are distinct and makes `renderResidualState` the "sole writer".
- WHY: Same symbol, different mathematical object. The code currently avoids displaying both in the same field; the data files do not.
- CONFIDENCE: High

**EO-02 — `L_S` / `L_I` meaning differs by layer.**
- STATUS: CONFLICT
- EVIDENCE: [SRC] UI labels: `index.html:917-923` "L_S · Structural Residual", "L_I · Informational Residual". Step07: `L_S` = "Arctic sea-ice extent, monthly" z-score, plus a fifth `L_F` = "RAPID AMOC". `ROADMAP.md` §4 lists the four projections as temperature, CO₂, **sea level**, NDVI, with no symbols. `app.js:366` selects `#projection-flow` for `L_F`, and `index.html` has one such element.
- CONFIDENCE: High

**EO-03 — Live connectors.**
- STATUS: UNVERIFIED
- EVIDENCE: The Worker source is absent from the repo (L-01), and the host was denied by the sandbox (§R).
- CONFIDENCE: n/a

---

## J. Test / guard quality findings

[RUN] **Root suite:** `node --test *.test.js *.test.mjs` in `PCS_OBSERVATORY/` gave **2006 tests: 1982 pass, 0 fail, 24 skipped** in 12.8 s. `HANDOFF-3d-primitives.md` says "目前 2006 項，0 失敗" (2006 tests, 0 failures). The count matches, but the skips are not mentioned.

**J-01 — All real-source end-to-end tests are skipped.**
- STATUS: UNVERIFIED
- EVIDENCE: [RUN] The 24 skips:
  - 19 × "corpus not on this machine". `CORPUS_ROOT` defaults to `/Users/alvin/公式/physics-mathematics-corpus` (`canonical-formula-loader.test.mjs:21`).
  - 2 × "corpus absent at /Users/alvin/…".
  - 2 × "pdftotext is not installed" ("the author's papers are traced end to end").
  - 1 × "PCS_PHASE_L_PDF and PCS_PDFJS_DIR are not both present".
- WHY: Every test that runs the pipeline on a real paper or the real corpus depends on the author's machine.
- IMPACT: SB-01…SB-05 behaviour on real papers is unmeasured here.
- CONFIDENCE: High

**J-02 — "Guard ablation" is mostly input repair, not guard ablation.**
- STATUS: CONFLICT (between the rule's definition and its implementation)
- EVIDENCE: [SRC] `primitive-test-rules.md` §1 defines guard ablation as "只關掉那一道檢查，同一個樣本必須通過" (switch off only that check; the *same specimen* must pass). The implementations:
  - `pcs-primitive-vector-field.test.mjs:573`, `pcs-primitive-streamline.test.mjs:416` and `pcs-primitive-isosurface.test.mjs:425` assert `c.repair().status !== REFUSED`: the *specimen* is repaired and the code is unchanged.
  - The comments read "Ablation: the same specimen with only X supplied".
  - None of `pcs-primitive-{vector,vector-field,streamline,isosurface}.js` exposes a switch to disable a guard (grep).
  - The only true code-level ablation is Volume: `bRepSolid(b, { checkSelfIntersection: false })` (`pcs-primitive-volume.js:296`, `…volume.test.mjs:106`).
- WHY: Input repair shows the specimen has a single defect. It does not show that *this guard* is the one doing the rejecting. That is exactly the gap §1's "反事實通過" (counterfactual pass) is meant to close.
- CONFIDENCE: High

**J-03 — Never-triggered guard.** See D-09 (`orderViolations`). STATUS: PARTIAL.

**J-04 — The test enshrines the word→primitive classification.** See SB-01 (`pcs-primitive-source-binding.test.mjs:153`). STATUS: CONFLICT.

**J-05 — True-by-construction projection tests for 01–05.** See D-07. STATUS: PARTIAL.

**J-06 — Mixed-independence identity test.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] `pcs-primitive-vector-field.test.mjs:386-399` (F18). `assert.deepEqual(all.fieldIdentity, thin.fieldIdentity)` compares an identity field that is (per the module design) carried from the source field, so it is equal by construction. The subset check on thinned samples in the same test *is* independent.
- CONFIDENCE: Medium (the carrying of `fieldIdentity` was inferred from design comments, not traced line by line)

**J-07 — Round-trip frame test.** See DS-05. STATUS: PARTIAL.

**J-08 — Hardcoded viewport.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] 12–14 sweep sizes, fixing the earlier 800×600 hard-coding recorded in `primitive-test-rules.md` §5. 01–11 have no viewport tests. The sweeps are model-level (G-08).
- CONFIDENCE: High

**J-09 — First-match warning logic.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] 12–14 renderers collect `boundaries[]` lists (`pcs-primitive-vector-field-render.js:130`, `streamline-render.js:253`, `isosurface-render.js:151`). The fix commit `1effb51` is titled "every boundary, not the first one found". The analyser's dimensionality *is* first-match (G-05). The preview readouts for 01–11 were only spot-checked (the cone readout shows parameters, not boundaries).
- CONFIDENCE: Medium

**J-10 — Tests outside the documented glob.**
- STATUS: PARTIAL
- EVIDENCE: [RUN] The following are **not** covered by the handoff's command and are not part of "2006":
  - `PCS_CONTINUITY/03_DATA_PROVENANCE/alignment-gate.test.js`
  - `PCS_CONTINUITY/21_CONFORMANCE/conformance.test.js`
  - 12 × `PCS_OBSERVATORY/scientific-cartography/*.test.mjs`
  - `PCS_OBSERVATORY/scripts/solar-system/horizons-adapter.test.mjs`
  - `PCS_OBSERVATORY/human-machine-collaboration/manifesto.test.js`
  
  Run separately, they total **145 tests, 145 pass**. There is no CI config in the checkout (no `.github/`).
- CONFIDENCE: High

**J-11 — Weather-Earth app has no tests.**
- STATUS: PARTIAL
- EVIDENCE: [RUN] `npm ci --ignore-scripts` then `npx tsc --noEmit` exits 0. There is no test script in `package.json`.
- CONFIDENCE: High

**J-12 — 64 browser acceptance scripts were not run.**
- STATUS: UNVERIFIED
- EVIDENCE: [SRC] `*.acceptance.mjs` drive Chrome over raw CDP (`PCS_CDP_PORT` 9224, `PCS_TEST_URL` :8765). Most need Cesium from a CDN and the backend. Stored results exist under `test-results/`, but they were not regenerated.
- CONFIDENCE: n/a

**J-13 — Capability table drift is tested.**
- STATUS: PASS
- EVIDENCE: [SRC] `renderer-capability-drift.test.mjs` regenerates `MATHEMATICAL_RENDERER_CAPABILITIES` and compares. `research-workspace.js:16-19` marks the block GENERATED. [RUN] It passes.
- NOTE: "AVAILABLE" there means "the probe draws", not "a source licenses it" (SB-06).
- CONFIDENCE: High

---

## K. Provenance findings

**PV-01 — There is no explicit three-layer provenance (SOURCE_EVIDENCE / MODEL_INFERENCE / PCS_REPRESENTATION).**
- STATUS: MISSING (as a unified model); PARTIAL (fragments exist)
- EVIDENCE: [SRC] A repo-wide grep finds none of these three names. The fragments that do exist:
  - `pcs-source-classification.js` `PROVENANCE` includes `PAPER_EVIDENCE`, `PCS_DERIVED_SKETCH`, `PCS_ANALOGY`, `SIMULATION`, `OBSERVATION`, … and a `CLAIM_LICENCE` table.
  - `pcs-figure-evidence-validator.js` `SUPPORT`: `EXPLICIT / DERIVED / INFERRED / UNSUPPORTED`. The `INFERRED` comment reads "model inference or an incomplete reconstruction".
  - `pcs-formula-corpus.js:39-46` `CORPUS_PROVENANCE`: `REFERENCE_TEXT / PAPER_EVIDENCE / MODEL_ASSERTED` ("licenses nothing").
  - `research-workspace.js` detection statuses: `EXPLICIT / STRONG_PATTERN / MIXED / UNKNOWN / HUMAN_REVIEW / PROVIDER_METADATA`.
  - The primitive binder: parameter `source: EXPLICIT | DERIVED_FROM_DIAMETER | DEFINITION_UNIT | DERIVED_FROM_BASE_CENTER | DERIVED_FROM_VERTEX`, plus an `evidence` excerpt and offset.
  - `PCS_CONTINUITY/00_PROTOCOL/EVIDENCE_STATES.md`: 12 states and forbidden equalities.
- WHY: [INF] Five vocabularies. The inference tiers (`INFERRED`, `MODEL_ASSERTED`) live only on paths that are not in the runtime figure flow (SB-06), while the runtime path uses `EXPLICIT` for lexical matches (SB-02).
- CONFIDENCE: High

**PV-02 — The primitive binder separates *parameter* provenance from *classification* provenance only for parameters.**
- STATUS: PARTIAL
- EVIDENCE: [SRC] Each parameter records how it was obtained. The `primitive` type itself carries no status: it is always implied by the matched word (SB-01).
- CONFIDENCE: High

**PV-03 — Data-pipeline provenance (Deep Space).**
- STATUS: PASS (manifest level)
- EVIDENCE: [SRC] Per-file sha256, source URL, generation and validation timestamps, fallback policy ("Retain last validated catalog; do not fabricate a missing orbit solution").
- NOTE: Re-verification of the hashes was not performed.
- CONFIDENCE: Medium

**PV-04 — Engine outputs carry self-declared flags.**
- STATUS: UNVERIFIED
- EVIDENCE: [SRC] `no_prediction / no_interpolation / no_fabricated_data: true` in `PCS_ENGINE/output/*.json`. The generating code is absent (M-02), so the flags cannot be checked.
- CONFIDENCE: High

---

## L. Conflicts

| ID | Conflict | Sides | Ref |
|---|---|---|---|
| L-01 | README describes `cloudflare/`, `PCS_CONNECTORS/` and `.github/workflows/deploy-cloudflare-worker.yml`, but **none exist** in this checkout | `README.md` §"Repository layout", §Deployment vs. filesystem | §A |
| L-02 | Mesh FROZEN versus "待驗收" (awaiting acceptance) | registry vs `primitive-acceptance-sheet.md:210` | D-03 |
| L-03 | S³/Sⁿ: DIMENSION_MISMATCH versus Canonical unit sphere | `pcs-primitive-source-binding.js` vs `research-workspace.js:432` + `pcs-production-unification.js:198` | SB-04 |
| L-04 | "the data decides what a primitive stands for" versus word-match binding | `pcs-primitive-source-binding.js` header vs `:76-82` + test `:153` | SB-01 |
| L-05 | Regex hit stored as "Source explicitly supports X" | `research-workspace.js:405-409` vs `EVIDENCE_STATES.md` / brief rule | SB-02 |
| L-06 | Guard-ablation definition versus input-repair implementation | `primitive-test-rules.md` §1 vs 11–14 tests | J-02 |
| L-07 | `ND_PROJECTION: NOT_STARTED` versus implemented nD renderer | `pcs-primitive-registry.js` ROADMAP vs `pcs-math-renderer-nd.js` | G-07 |
| L-08 | `L_T` [0,1] projection versus `L_T` z-score | `latest_state.json` vs `residual_state_step07.json` | EO-01 |
| L-09 | `L_S` "Structural" versus `L_S` Arctic sea-ice; ROADMAP's 4th/3rd projection is sea level | `index.html:917` vs Step07 vs `ROADMAP.md` §4 | EO-02 |
| L-10 | ROADMAP / README say the PCS Engine (Data Adapter, Projection, State, Output) exists in this repo, but only output files are present | `ROADMAP.md` §1–2 vs `PCS_ENGINE/` | M-02 |
| L-11 | Repo-level `CHANGELOG.md` stops at "v0.3 Dashboard Development" and SS-02G, while the primitive and Workspace work is recorded only in `PCS_OBSERVATORY/CHANGELOG.md` and commits | — | Low severity |
| L-12 | Handoff "2006, 0 失敗" (0 failures) omits the 24 skips and the 145 out-of-glob tests | `HANDOFF-3d-primitives.md` vs [RUN] | J-01, J-10 |

---

## M. Missing components

| ID | Missing | Evidence |
|---|---|---|
| M-01 | Primitives 15 Trajectory and 16 Boundary / Region: module, renderer, tests, preview and `primitive-trajectory-design-notes.md` (the latter is cited by the brief as an example spec) | Registry `NOT_STARTED`; `HANDOFF-3d-primitives.md` "15 Trajectory 尚未開始" (not yet started) |
| M-02 | PCS Engine source code (the Python pipeline producing `latest_state.json` and `residual_state_step07.json`) | Only `PCS_ENGINE/output/` exists |
| M-03 | Cloudflare Worker backend source, D1 schema, migrations | L-01 |
| M-04 | `PCS_CONNECTORS/` | L-01 |
| M-05 | CI configuration (`.github/`) | Not present |
| M-06 | Canonical spec for 01–04 | D-01 |
| M-07 | A unified SOURCE / INFERENCE / REPRESENTATION provenance model | PV-01 |
| M-08 | Light-time / aberration handling, or an explicit "geometric state" disclosure, for solar-system bodies | DS-03 |
| M-09 | A qualifier / sense check between term recognition and primitive or scene binding | SB-01, SB-02 |
| M-10 | Unit handling for astronomical units in the binder; unit-aware dedup | SB-07; the author's open "單位規則" (units rule) |
| M-11 | Tests for Weather-Earth | J-11 |

(This lists absences only. It does not prescribe what should be built.)

---

## N. Unverified claims

| Claim (where) | Why unverified here |
|---|---|
| 01–14 "FROZEN" after human visual acceptance (registry, handoff) | No per-item results are persisted (D-04). The checks were AI-executed (D-05). The acceptance commits for 01–07 are outside the shallow clone. |
| "validated-promoted" ephemeris, comet and small-body datasets (manifests) | Validation scripts need the network. Raw hashes were not recomputed. |
| Live backend: events, residual readiness, NASA / OpenWeather proxies, visitor stats | Source absent. Host denied. |
| `no_prediction / no_interpolation / no_fabricated_data` (engine outputs) | Generator absent. |
| "the author's papers are traced end to end, and at least one figure is producible" | Test skipped (J-01). |
| Deep Space large-scale layer fidelity (≈20 audit docs) | Not re-audited. Browser acceptance not run. |
| GitHub Pages / Cloudflare deployment state | Host denied. |
| Weather-Earth runtime behaviour | Typecheck only. |
| `scientific-cartography/` engines' correctness | Tests pass [RUN]. Content not audited. |
| PCS_CONTINUITY protocol conformance beyond its two tests | Not audited. |

---

## O. Highest-risk cross-module boundaries

Ranked by [INF] likelihood × consequence. The ranking is a judgement, not a measurement.

1. **Analyser term → production object → canonical geometry** (`research-workspace.js` → `pcs-production-unification.js` → `pcs-math-profile.js` / Generic Model Space). Lexical matches become `EXPLICIT` and then `CANONICAL`, with axes (SB-02, SB-04, G-06).
2. **Source sentence → primitive 01–05** (`pcs-primitive-source-binding.js` → `pcs-primitive-scene.js`). Word-match binding with real-looking evidence excerpts (SB-01, SB-07).
3. **Analyser term → sketch scene** (`pcs-representation-binding.js` → `pcs-figure-pipeline.js` → runtime panel). The Kakeya/rain defaults and the contracting loop are drawn without the gate (SB-03, SB-06).
4. **Engine output ↔ backend ↔ UI coordinate symbols** (`PCS_ENGINE/output` ↔ Worker ↔ `app.js` / `index.html`). One symbol names different quantities, and two of the three parts are absent from the repo (EO-01, EO-02, M-02, M-03).
5. **Ephemeris state → "where the body is"** (`deep-space-ephemeris.js` → Deep Space UI). A geometric common-epoch state is not labelled as distinct from an observed position (DS-03).
6. **Spec (GPT) ↔ tests ↔ acceptance record** (design notes ↔ `*.test.mjs` ↔ registry `record`). Shared-premise risk, input-repair "ablation", unpersisted acceptance (D-05, D-06, J-02, D-04).

---

## P. Recommended Phase-2 investigation order

These are investigation targets only. They are not repairs or architecture decisions.

1. **Semantic classification boundary.** Collect real-paper evidence for SB-01 … SB-05: run the skipped E2E tests on the author's machine (corpus plus `pdftotext`), and record what each real paper yields at `mathematical_objects`, `primitiveFigures` and the sketch panel. This decides how often the word→identity path fires in practice.
2. **Resolve CONFLICT L-03 (S³ / canonical sphere).** Establish which of the two modules' behaviour is intended, from the author, before either is touched.
3. **Provenance model inventory (PV-01).** Map the five vocabularies onto SOURCE_EVIDENCE / MODEL_INFERENCE / PCS_REPRESENTATION on paper first, and identify every field that currently crosses layers.
4. **Runtime gate question (SB-06).** Should the runtime panel draw ungated probes? This is an author decision; the audit only records the gap.
5. **Guard-evidence back-fill scope (J-02, D-02, D-07, D-09).** Decide whether rule §1 means code-level ablation, and whether 01–11 are held to rules 1–8 retroactively.
6. **Record conflicts (L-02 Mesh, D-04 acceptance persistence).** Reconcile which record is authoritative.
7. **Earth coordinate symbols (EO-01, EO-02).** Obtain the Engine and Worker sources (M-02, M-03) so the L_* definitions can be traced end to end.
8. **Deep Space observation semantics (DS-03, DS-01).** Confirm with the author which positions are meant to be shown (geometric common-epoch vs. observed), before any change.
9. **Units rule (SB-07).** This is the author's pending decision (`HANDOFF-3d-primitives.md` "Alvin 要決定" — for Alvin to decide).
10. **Browser acceptance reproducibility (J-12).** Set up an environment with CDN and backend access to regenerate `test-results/`.

---

## Q. What was inspected, what was run

### Inspected (read, traced, or probed)

- **Top level:** `README.md`, `ROADMAP.md`, `CHANGELOG.md`, `index.html`, `_config.yml`, `.gitignore`, `.assetsignore`, `scripts/lane-guard.mjs`.
- **Primitives:** `HANDOFF-3d-primitives.md`, `primitive-test-rules.md`, `primitive-acceptance-sheet.md` (structure and result columns), `primitive-binding-test-paper.md`, `pcs-primitive-registry.js` (full). Modules and tests were read at the level of headers, guards and test names, plus targeted sections: the cone, vector-field, streamline, isosurface and volume ablation sections, and the 01–05 projection tests. `pcs-math-renderer-3d.js` projection and camera.
- **Binding and pipeline:** `pcs-primitive-source-binding.js` (full) and its test (partial), `pcs-representation-binding.js` (full), `pcs-figure-pipeline.js` (full), `pcs-figure-decision.js` (header), `pcs-source-classification.js` (full), `pcs-production-unification.js` (lines 1-120, 178-240, 320-345), `research-workspace.js` (lines 1-80, 353-376, 400-600, exports), `research-workspace-runtime.js` (lines 18-30, 369-470, 1050-1100), `pcs-point-cloud-binding.js`, `pcs-primitive-scene.js`, `pcs-math-structure-*`, `pcs-math-relation-extraction.js`, `pcs-geometry-3d.js`, `pcs-geometry-primitives.js`, `pcs-phenomenon-geometry-library.js`, `pcs-mathematical-sketch.js`, `pcs-math-renderer-nd.js` (headers), `pcs-phenomenon-profile.js` (patterns, builder), `pcs-math-profile.js` (dimensionality parts), `pcs-formula-corpus.js` (provenance), `scientific-artifact-contract.md`, `data/canonical-formulas/manifest.json`.
- **Deep Space:** `deep-space-ephemeris.js` (lines 1-148), `solar-system-core.js` (time section), `data/solar-system/ephemeris-manifest.json`, `comet-manifest.json`, `scripts/solar-system/horizons-adapter.mjs` (params), `phase3-coordinates.js` / `phase4-coordinates.js` / `nearby-stars.js` / `planck-healpix.js` (matrices), `cosmic-time.js`, `deep-space.js` (i18n strings, grep), the frame tests.
- **Earth:** `app.js` (outline, lines 1-30, 355-380, 831-896, 1945-1960, 2131-2175, 2288-2300, 2444-2475, 3085-3110, 5341-5380, fetch endpoints), `index.html` residual panel, `PCS_ENGINE/output/*.json`, `regions/taiwan_state.json`.
- **Governance:** `PCS_CONTINUITY/00_PROTOCOL/EVIDENCE_STATES.md` (partial), directory listing.

### Could not inspect, or inspected only superficially

- The Cloudflare Worker, PCS Engine, and PCS_CONNECTORS sources: not in the repo.
- The live site and backend: the sandbox egress policy denied `pcs-backend.uranusastudio.workers.dev` and `planetarycommonstate.org`. Allowing them requires changing the environment's network access in the cloud environment settings.
- The external formula corpus (`/Users/alvin/公式/…`), the author's PDFs, and `pdftotext`.
- Most of `app.js` (370 KB), `deep-space.js` (244 KB), `research-workspace-runtime.js`, `unified-object-card.js` and `pcs-generic-model-space.js`: outline and targeted reads only.
- `scientific-cartography/` (12,313 files) and PCS_CONTINUITY beyond the listed files: not audited.
- The ~50 Observatory audit documents (`*AUDIT*.md`, `docs/*`): not read except where cited.
- Primitive modules 01–14: correctness of each formula was **not** independently re-derived.
- Git history before `a9942ab` (shallow clone). The acceptance commits for 01–07 cannot be resolved.

### Commands and tests run (all read-only toward the repo)

| Command | Result |
|---|---|
| `cd PCS_OBSERVATORY && node --test *.test.js *.test.mjs` | 2006 tests · 1982 pass · 0 fail · 24 skipped · 12.8 s |
| `node --test` on the 16 out-of-glob test files (J-10) | 145 tests · 145 pass |
| `cd Apps/PCS-Weather-Earth && npm ci --ignore-scripts && npx tsc --noEmit` | exit 0 (`node_modules/` is gitignored) |
| `node scripts/lane-guard.mjs --lane figures --base HEAD~5 --head HEAD` | exit 0; 1 shared file noted |
| probe-binding (`bindSourcePrimitives` on 17 sentences) | SB-01 |
| probe-units | SB-07 |
| probe-detector (`buildMathematicalRepresentationProfile` on 6 texts) | SB-02 |
| probe-sphere (analyser → adapter → binder on 3 texts) | SB-04 |
| probe-phen (`buildPhenomenonProfilesV2` on 3 texts) | SB-05 |
| probe-trace (`traceRepresentation` on 7 terms) | SB-03 |
| Playwright headless Chromium over 14 `primitive-*.html` × 2 viewports (local `python3 -m http.server`) | D-11 |
| Matrix comparison, registry commit resolution, acceptance-sheet column count, grep surveys | as cited |
| `curl` to the backend and the public site | denied by the egress proxy (403) |

Probe scripts and outputs lived in the session scratch directory and are not committed. Each finding lists its inputs, so each probe can be recreated.

---

## R. Limitations of this audit

- **Single session, one reader.** The audit covers breadth plus targeted depth. Many large files were read by outline and grep. A finding marked High confidence was checked in code **and** by execution. Absence of a finding elsewhere is **not** evidence of absence.
- **No mathematical re-derivation** of primitive formulas. "PASS" rows in §D never mean the geometry is correct beyond what the repo's own tests show.
- **No real papers.** The pipeline behaviour on real inputs is inferred from synthetic sentences written for this audit. Those sentences are intentionally adversarial and are not a sample of real usage frequency.
- **No network.** The backend, the live site, CDNs (Cesium, pdf.js), and the Horizons / SBDB / OpenAlex / Crossref sources were unavailable. Everything that depends on them is UNVERIFIED.
- **Shallow git history** (50 commits). Earlier acceptance commits and evolution could not be traced.
- **Browser evidence is load-level only** (D-11). Visual plausibility is not geometry or representation correctness.
- **The auditor is itself a model.** Interpretive statements are tagged [INF]. Where this audit's reading could share a premise with the repo's model-authored specs (D-06), a human or a differently-pathed check should confirm it.

*End of Phase 1. No production code was changed. Nothing here is declared VALIDATED, PROVEN or FROZEN. Awaiting human review before Phase 2.*
