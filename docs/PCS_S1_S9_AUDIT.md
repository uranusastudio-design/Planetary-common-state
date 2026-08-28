# PCS S1–S9 Production Audit

Audit baseline: `65a6cbdcdbb77f1b8e59f13d909f700cf22ba354` (`codex/s5-renderer-completion`, created from the verified S9 production main).

Scope: repository and deployed-workflow implementation as it existed before the S5 completion change. This audit records software behavior; it does not assert scientific validation.

## Pipeline summary

| Stage | Actual implementation | UI | Input | Output | Status | Gap |
|---|---|---|---|---|---|---|
| S1 Structure | `research-workspace.js`, production entry through `research-workspace-runtime.js` | `STRUCTURE` | normalized artifact | `pcs-research-graph-v1` | Implemented | term/rule extraction remains conservative, not semantic proof |
| S2 Workspace | `generic-model-workspace.js`, `pcs-generic-model-space.js` | synchronized Primary/Secondary Model Space | graph + selection/view state | `pcs-generic-model-workspace-v1` snapshot | Implemented | workspace coordination only; no scientific analysis |
| S3 Phenomenon | `pcs-phenomenon-profile.js`, finalized by `pcs-production-unification.js` | `PHENOMENON` | artifact + S5 preliminary math profile | `pcs-phenomenon-profile-v2[]` | Implemented | unavailable/unknown remains valid |
| S4 Dynamic Behavior | `pcs-dynamic-behavior-profile.js`, `pcs-dynamic-behavior-map-view.js` | `BEHAVIOR` map + inspector | artifact + S3 profiles | `pcs-dynamic-behavior-profile-v1[]` | Implemented | motion requirements are metadata; no physical simulation |
| S5 Mathematical / Renderer | `research-workspace.js`, `pcs-production-unification.js`, `pcs-math-profile.js`, `pcs-math-renderer-3d.js`, `pcs-math-renderer-nd.js` | `MATHEMATICAL` | S1 mathematical profile + S3 renderer requirements | adapted math profile + `pcs-renderer-registry-v1` | Partial | canonical routes can be recorded without reaching the existing canvas renderer; detailed in S5 audit |
| S6 Integrated Model | `pcs-integrated-visual-model.js`, `pcs-integrated-visual-model-view.js` | `INTEGRATED MODEL` | authoritative graph including S1/S3/S4/S5/evidence | `pcs-integrated-visual-model-v1` | Implemented | partial/unavailable components remain explicit |
| S7 Phenomenon Signature | `pcs-phenomenon-signature.js`, view module | `PHENOMENON SIGNATURE` | authoritative graph outputs | `pcs-phenomenon-signature-v1` | Implemented | unsupported features remain unavailable/excluded |
| S8 Find in PCS | `pcs-find-in-pcs.js`, view module | `FIND IN PCS` | completed S7 signature + audited source registry | `pcs-find-in-pcs-v1` | Implemented | registry coverage is intentionally partial; zero results valid |
| S9 Observation Matching | `pcs-observation-matching.js`, view module | `OBSERVATION MATCHING` | S7 signature + S8 result/candidate + observation | `pcs-observation-matching-v1` | Implemented | current production papers may have no comparable candidate; synthetic fixture is test-only |

## Stage evidence

### S1 — Structure

- Entry points: `normalizeTextArtifact`, `normalizePdfPages`, `normalizeModelArtifact`, then `buildResearchGraph` in `research-workspace.js`; `buildProductionGraph` in `research-workspace-runtime.js` calls `buildUnifiedProductionGraph` once.
- Input: one normalized text/PDF/model artifact with stable `artifact.id`, pages/sections/equations/metadata where available.
- Output: `pcs-research-graph-v1` with summarized artifact, nodes, edges, evidence, Research Profile, Mathematical Representation Profile, and initial phenomena.
- Runtime state: the graph is the authoritative scientific state broadcast to the synchronized workspace.
- Evidence/provenance: nodes reference `evidenceIds`; each evidence record retains `artifactId`, source URL, page/section, original text/equation, method, and status.
- Mutation/rerun: graph construction creates scientific state once per artifact. UI selection does not rebuild it.
- Tests: `research-workspace.test.js`, production-unification and integration/regression coverage.
- Gap: deterministic extraction is evidence-preserving but does not claim semantic equivalence or validation.

### S2 — Workspace

- Entry points: `snapshot`, `mergeSnapshot`, `transitionWorkspace`, `deriveSecondaryMode`, `secondaryViewAvailability`, and `scientificFingerprint` in `generic-model-workspace.js`.
- Input/output: view mode, shell mode, selected artifact/node/behavior/component/candidate, plus graph identity; output schema is `pcs-generic-model-workspace-v1`.
- UI: Primary Structure Space and synchronized Secondary Model Space with independent view/camera, pin, maximize, restore and pop-out behavior.
- Evidence/provenance: it transports identifiers and selection context; it does not create evidence.
- Mutation/rerun: does not analyze the paper or mutate the graph. Fingerprint tests cover view-only operations.
- Tests: `generic-model-workspace.test.js`, `dual-model-space.acceptance.mjs` and stage browser acceptance scripts.
- Gap: none in scientific processing because S2 is intentionally workspace infrastructure.

### S3 — Phenomenon

- Entry point: `buildPhenomenonProfilesV2(artifact, preliminaryMath)`; `finalizePhenomenon` resolves source snippets to authoritative evidence IDs.
- Input/output: artifact and preliminary mathematical semantics to evidence-backed `pcs-phenomenon-profile-v2` records.
- Schema content: family/type, carrier, spatial domain, geometry, field/flow/boundary, scale, temporal/state requirements, quantities, observables, renderer requirements, source/representation/data status.
- UI: definition/evidence inspector under `PHENOMENON`.
- Mutation/rerun: built once in `buildUnifiedProductionGraph`; no UI rerun.
- Tests: `pcs-phenomenon-profile.test.js`, `phenomenon-profile.test.js`, production-unification and full regression.
- Gap: missing source semantics resolve to `UNKNOWN`/unavailable, not inferred values.

### S4 — Dynamic Behavior

- Entry point: `buildDynamicBehaviorProfilesV1(artifact, rawPhenomena)`; `finalizeBehavior` maps evidence IDs.
- Input/output: artifact + S3 profiles to `pcs-dynamic-behavior-profile-v1` records with behavior family/type, temporal mode, dynamic domain, directionality, transitions/chains, drivers, observables and motion requirements.
- UI: `pcs-dynamic-behavior-map-view.js` renders one node per production `graph.behaviors` record and an evidence-backed inspector.
- Mutation/rerun: built once; selection only changes context. Relationship display uses behavior metadata/evidence, not co-occurrence alone.
- Tests: `pcs-dynamic-behavior-profile.test.js`, `pcs-dynamic-behavior-map.test.js`, `s4-dynamic-behavior-map.acceptance.mjs`.
- Gap: requirements do not imply executable physical motion; renderer motion remains unimplemented unless separately supported.

### S5 — Mathematical / Visual Language / Renderer

- Entry points: `buildMathematicalRepresentationProfile` (S1 semantics), `adaptProductionMathematicalRepresentation`, `routeRendererCapabilities`, and UI `renderProductionMathematical`.
- Output: original `pcs-mathematical-representation-profile-v1`, adapted immutable renderer profile, and artifact-scoped `pcs-renderer-registry-v1` records.
- Evidence/provenance: objects and routes carry evidence references/IDs and representation/source status. Canonical geometry is labeled canonical.
- Mutation/rerun: one adapter run is recorded as `s5AdapterRuns: 1`; UI consumes it and does not rerun S1–S4.
- Tests: math profile, 3D, nD, production-unification and downstream S6 tests.
- Gap: route/capability output is broader than actual mounted renderer output. See `PCS_S5_RENDERER_AUDIT.md`.

### S6 — Integrated Visual Model

- Entry point: `buildIntegratedVisualModelV1(graph)`.
- Input/output: the existing authoritative graph to `pcs-integrated-visual-model-v1`, including components, relations, behavior/renderer/evidence bindings, visual provenance, controls, completeness and unavailable requirements.
- UI: `createIntegratedModelView`; component selection sends mapped structure/evidence IDs.
- Mutation/rerun: consumes prior outputs and does not reinterpret the paper. `integratedModelFingerprint` covers scientific content.
- Tests: `pcs-integrated-visual-model.test.js`, `s6-integrated-visual-model.acceptance.mjs`.
- Gap: intentionally partial where S5/source data is unavailable.

### S7 — Phenomenon Signature

- Entry point: `buildPhenomenonSignatureV1(graph)`.
- Input/output: graph S3–S6 state to artifact-scoped `pcs-phenomenon-signature-v1` with required/optional/search/exclusion features and evidence IDs.
- UI: grouped compact signature inspector with evidence actions.
- Mutation/rerun: consumes graph fields; does not rerun earlier stages or invent observables.
- Tests: `pcs-phenomenon-signature.test.js`, `s7-phenomenon-signature.acceptance.mjs`.
- Gap: completeness reflects source limitations; abstract-space exclusions are preserved.

### S8 — Find in PCS

- Entry points: `derivePcsSearchPlan(signature)` and `findInPcsV1(signature, PCS_OBSERVATION_SOURCES)`.
- Input/output: S7 signature to `pcs-find-in-pcs-v1`, search plan, source coverage, candidates/rejections and separated model/source provenance.
- UI: signature summary, scope, sources, candidate correspondence, gaps/exclusions and provenance. Language explicitly says candidates are not validation.
- Mutation/rerun: searches structured constraints only; does not rerun S3–S7.
- Tests: `pcs-find-in-pcs.test.js`, `s8-find-in-pcs.acceptance.mjs`.
- Gap: source registry explicitly includes available/partial/unavailable/not-implemented coverage; not global Earth/space completeness.

### S9 — Observation Matching

- Entry point: `buildObservationMatchingV1({signature, search, candidate, observation})`.
- Input/output: gated S7/S8 state and separately provenanced observation to `pcs-observation-matching-v1`; outputs component comparisons, residual availability, uncertainty, conflicts, coverage, limitations and conservative status.
- UI: model/observation/comparison/provenance panels and persistent “not automatic scientific validation” warning.
- Mutation/rerun: deterministic comparison only when valid inputs change; does not mutate S3–S8.
- Tests: `pcs-observation-matching.test.js`, `s9-observation-matching.acceptance.mjs`; synthetic fixture is labeled and isolated from production evidence.
- Gap: `NO_CANDIDATE` and `NOT_APPLICABLE` are correct production outcomes, not incomplete UI states.

## Cross-stage integrity findings

- Artifact identity: preserved. S3/S4 records use the artifact ID; S5 routes use `graph.artifact.id`; S6–S9 explicitly propagate `artifact_id` and preceding-stage IDs.
- Evidence identity: production finalizers resolve source excerpts into graph evidence records; downstream stages retain IDs rather than copying untraceable claims.
- Execution count: `buildUnifiedProductionGraph` constructs S3 then S4, adapts/routes S5 once, then constructs S6–S9 in order. The recorded run counters are `s3Runs: 1`, `s4Runs: 1`, `s5AdapterRuns: 1`, `externalAiCalls: 0`.
- S2: changes workspace/selection/camera state only.
- S5: does not solve equations and correctly blocks unsupported source geometry, but its capability registry and actual renderer mount are not yet aligned for all canonical routes.
- S6: consumes prior fields; partial output is explicit.
- S7: filters to evidence-linked fields and exclusions; unknown stays unknown.
- S8: produces correspondence candidates/search coverage, never validation.
- S9: status vocabulary excludes `PROVEN`, `CONFIRMED`, and `VALIDATED`; automatic scientific validation is not performed.

## Audit result

S1–S4 and S6–S9 are implemented and production-integrated within their documented conservative contracts. S5 is **PARTIAL** because a verified route-to-render gating mismatch can leave the central mathematical render area blank even though a canonical renderer exists. No architectural rewrite or stage rename is warranted.
