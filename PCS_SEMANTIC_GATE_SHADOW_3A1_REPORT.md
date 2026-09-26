# PCS Semantic Gate — Phase 3A.1 Shadow Report

**Phase:** 3A.1 — D1 correction and full producer shadow coverage
**Mode:** IMPLEMENT / TEST / TRACE / DOCUMENT, **SHADOW MODE only**
**Branch:** `claude/laughing-feynman-14214u`
**Date:** 2026-09-26

> The semantic gate is still a **shadow**. It does not suppress, create, replace or reorder any visible production figure. Its output (`graph.semanticShadow`) is marked `DIAGNOSTIC`, `NON_CANONICAL`, `SHADOW_MODE`, and no renderer, producer or page script reads it (this is checked by a test). Every registry entry is `PROPOSED`. Nothing in this report is VALIDATED, PROVEN or FROZEN.
>
> **Coverage means OBSERVED, not APPROVED.** A producer counts as covered when the shadow writes one record for each visible candidate it produces. Whether that record says KNOWN, AMBIGUOUS or UNKNOWN does not matter, and UNKNOWN stays UNKNOWN.

Generated tables: `node PCS_OBSERVATORY/semantic-core/report-3a1.mjs` prints the tables in sections B, C, D, E and M. They are computed from the fixture, the gate, the producer inventory and real production graphs, with no hand edits. They describe the implementation; they do not independently prove it.

**Commits in this phase:**
- `0dfc8d1`: D1 fixture corrections, committed on their own before any gate change, so the fixture history can be audited.
- The Phase 3A.1 implementation commit: this report, the gate, the observers, the producer inventory and the tests.

---

## A. D1 correction

**Corrected rule (HUMAN_DECISION_D1_CORRECTION).** A mention gets a geometric sense candidate when all of these hold:
- its head is an ordinary geometric head;
- it has a **compatible geometric parameter relation**, or other geometric context;
- nothing gives it conflicting specialised semantics.

**What was wrong in 3A.** The gate treated "shape word + dimensions" as insufficient evidence on its own. As a result, "A sphere of radius 1 m." came out AMBIGUOUS / INSUFFICIENT_EVIDENCE.

**Implementation** (`semantic-core/pcs-semantic-gate.js`):

- **Compatibility table.** `COMPATIBLE_PARAMETERS` maps each ordinary geometric head to the parameter relations that fit it:

  | Head | Compatible relations |
  |---|---|
  | sphere, ball | radius, diameter |
  | cone, cylinder | radius, diameter, height |
  | cube, cuboid | side(s) |
  | ellipsoid | semi_axes |

- **Which claims count.** `statedParameterRelations(claims)` collects the relation names of PARAMETER claims that are AFFIRMED and have origin STATED, or DERIVED by a method other than `UNIT_MODIFIER`.
- **How they are used.** `headContext` appends `COMPATIBLE_PARAMETER:<name>` to the mention's geometric context. Only the ordinary geometric sense reads that context.
- **Ablation.** A new ablation flag, `COMPATIBLE_PARAMETER`, lets the guard test prove that the rule is what binds.

**What does not count as geometric evidence.**
- **A unit.** No `has_unit → geometric` rule was added. The relation is the evidence, not the unit: "A sphere of radius 1." binds exactly as "A sphere of radius 1 m." does. A unit-independence test pins this.
- **A bare symbol convention.** In "A sphere with r = 2.", the name `radius` is a `PCS_ASSUMPTION` taken from the symbol `r`, so it is not a stated relation. The sphere stays AMBIGUOUS / INSUFFICIENT_EVIDENCE (W-D1-01).
- **The word "unit".** "unit sphere" stays under D7: it needs an ambient space (W-D1-09).
- **A negated or impossible parameter.** For example, "cannot both be true".
- **An arbitrary property.** "The sphere has property P." gives no evidence (W-D1-03).

**Precedence** is unchanged and is tested:

`RESOLVED_REFERENT_SEMANTICS` > `SPECIALIZED_SEMANTIC_CONTEXT` > `ORDINARY_GEOMETRIC_INTERPRETATION` > `BARE_TERM_MATCH`

What the precedence means in practice:
- A compatible parameter never overrides a specialised phrase. The nilpotent cone and the Hilbert cube keep their senses.
- It never overrides a resolved referent. "Let S be the celestial sphere. The sphere S has radius 1 m." stays celestial and goes through a representation rule (W-D1-07).
- It never overrides the dimension of a k-sphere. "three-sphere S^3 of radius 1" gives DIMENSION_MISMATCH (W-D1-08).

**Consequence found while applying D1.** Under the corrected rule, SC-40 ("A cylinder of radius −1 and height 2 is not a valid solid.") would have become identity-bound, because its parameters are compatible.
- D4 already says that negation must be preserved.
- The gate now reads a NEGATED TYPE claim whose predicate is a geometric solid or shape as a denial of the geometric reading, and gives SCOPE_NOT_ASSERTED.
- The pair "is not a valid solid" (denial) versus "is not a good example" (no denial) is tested.
- This is an application of D4, not a new decision. It is listed in Q so a human can confirm it.

## B. Changed fixtures

Only the fixtures that D1 actually changes were updated, in commit `0dfc8d1`.
- Each changed case carries a `history` entry `{decision: "HUMAN_DECISION_D1_CORRECTION", phase: "3A.1", old_expectation, new_expectation, reason}`.
- The top-level `d1_corrections` list names exactly these cases.
- The 3A `amendments` list (SC-29 match key) is untouched.
- A test pins the changed set to exactly SC-16, SC-17, SC-18, SC-26, SC-44, W-C1 and W-S1. It fails if any other case carries a D1 history entry or loses its entry.

The table below is generated from the fixture (the reason is shortened; all seven cases share one reason):

| Case | Source text | Old expectation (identity / semantic) | New expectation | Reason |
|---|---|---|---|---|
| SC-16 | A sphere of radius 1 m. | {"term":"sphere"}: AMBIGUOUS / NOT_BOUND (INSUFFICIENT_EVIDENCE) / build NOT_EVALUATED<br>no_direct_bind | {"term":"sphere"}: KNOWN / DIRECT_BIND / build BUILDABLE | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| SC-17 | A sphere of radius 1 km. | {"term":"sphere"}: AMBIGUOUS / NOT_BOUND (INSUFFICIENT_EVIDENCE)<br>no_direct_bind | {"term":"sphere"}: KNOWN / DIRECT_BIND / build BUILDABLE | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| SC-18 | A sphere of radius 1 m. A sphere of radius 1 km. | {"term":"sphere","index":0}: — / —<br>{"term":"sphere","index":1}: — / — | {"term":"sphere","index":0}: — / DIRECT_BIND<br>{"term":"sphere","index":1}: — / DIRECT_BIND | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| SC-26 | A cone and a sphere of radius 0.3 appear here. | {"term":"cone"}: AMBIGUOUS / —<br>{"term":"sphere"}: AMBIGUOUS / —<br>no_direct_bind | {"term":"cone"}: AMBIGUOUS / NOT_BOUND (INSUFFICIENT_EVIDENCE)<br>{"term":"sphere"}: KNOWN / DIRECT_BIND / build BUILDABLE | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| SC-44 | A sphere S of radius 1. Later, S has radius 2. | {"symbol":"S"}: — / — | {"symbol":"S"}: — / DIRECT_BIND / build NOT_BUILDABLE (CONFLICTING_PARAMETERS) | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| W-C1 | A sphere of radius 2 cm. | {"term":"sphere"}: — / NOT_BOUND (INSUFFICIENT_EVIDENCE)<br>no_direct_bind | {"term":"sphere"}: KNOWN / DIRECT_BIND / build BUILDABLE | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |
| W-S1 | A cone K has radius 2 m. | {"symbol":"K"}: AMBIGUOUS / NOT_BOUND (INSUFFICIENT_EVIDENCE)<br>no_direct_bind | {"symbol":"K"}: KNOWN / DIRECT_BIND / build NOT_BUILDABLE (MISSING_PARAMETER) | an ordinary geometric head with a compatible geometric parameter relation (e.g. sphere + radius) and no conflicting specialised semantics is a geometric sense candidate eligible for identity. Units are not the evidence; the parameter relati |

Nine new cases, W-D1-01…09, pin the edges of the rule:

| Case | Text | Expected |
|---|---|---|
| W-D1-01 | r = 2 | Symbol only: AMBIGUOUS |
| W-D1-02 | cube of side length 1.5 | Binds |
| W-D1-03 | property P | No evidence |
| W-D1-04 | ball | NOT_IMPLEMENTED |
| W-D1-05 | nilpotent cone of radius 2 and height 3 | Mismatch |
| W-D1-06 | sphere and nilpotent cone together | Sphere binds, cone refuses |
| W-D1-07 | celestial referent + radius | Representation, not identity |
| W-D1-08 | S^3 + radius | DIMENSION_MISMATCH |
| W-D1-09 | unit sphere / unit ball | D7 AMBIGUOUS |

**Corpus:** 91 / 91 cases hold

## C. Core witness results

| Witness | Source text | New gate decision |
|---|---|---|
| A | A sphere of radius 1 m. | sphere → KNOWN GEOM.SPHERE; DIRECT_BIND; build BUILDABLE; params radius=1 m (STATED) |
| B | A sphere of radius 1 km. | sphere → KNOWN GEOM.SPHERE; DIRECT_BIND; build BUILDABLE; params radius=1 km (STATED) |
| B (pair) | A sphere of radius 1 m. A sphere of radius 1 km. | sphere → KNOWN GEOM.SPHERE; DIRECT_BIND; build BUILDABLE; params radius=1 m (STATED)<br>sphere → KNOWN GEOM.SPHERE; DIRECT_BIND; build BUILDABLE; params radius=1 km (STATED) |
| C | The nilpotent cone has r = 3 and h = 4. | nilpotent cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); build NOT_EVALUATED; params radius=3 (PCS_ASSUMPTION), height=4 (PCS_ASSUMPTION) |
| D | Let C be the nilpotent cone. The cone C has radius 2. | C: nilpotent cone / cone → KNOWN ALG.NILPOTENT_CONE; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); build NOT_EVALUATED; params radius=2 (STATED) |
| E | A right circular cone has radius 3 cm and height 4 cm. | right circular cone → KNOWN GEOM.CONE; DIRECT_BIND; build BUILDABLE; params radius=3 cm (STATED), height=4 cm (STATED) |
| F | The manifold is homeomorphic to the three-sphere S^3. | manifold → KNOWN TOP.MANIFOLD; NOT_BOUND (SEMANTIC_TYPE_MISMATCH); build NOT_EVALUATED; params none<br>three-sphere → KNOWN TOP.SPHERE_K; NOT_BOUND (DIMENSION_MISMATCH, SEMANTIC_TYPE_MISMATCH); build NOT_EVALUATED; params none |

What the witnesses show:

| Witness | Result |
|---|---|
| A | Binds as 01 Sphere, radius 1 m, BUILDABLE. |
| B | Binds as 01 Sphere, radius 1 km. The unit is kept as the unit, not rescaled into a visible difference. |
| B (pair) | Gives two referents (D2); both bind. |
| C | Refused with SEMANTIC_TYPE_MISMATCH. `r` and `h` are recorded as `PCS_ASSUMPTION`, not STATED. |
| D | The resolved referent (nilpotent cone) wins over the later bare "cone C". |
| E | Binds with stated units. |
| F | Refused with DIMENSION_MISMATCH. The manifold is refused as a type mismatch. |

All seven witnesses are asserted in `pcs-semantic-gate.test.mjs` ("3A.1 core witnesses A–F").

## D. Complete producer inventory

`semantic-core/pcs-semantic-producers.js` is the machine-readable inventory. The table below is generated from it.

| PRODUCER_ID | MODULE | ENTRY FUNCTION | INPUT TYPE | CURRENT ADMISSION RULE | OUTPUT TYPE | VISIBLE PATH | SEMANTIC SHADOW COVERAGE | BYPASS POSSIBLE? |
|---|---|---|---|---|---|---|---|---|
| P01-SOURCE-PRIMITIVE | pcs-primitive-source-binding.js | bindSourcePrimitives | SOURCE_TEXT | G3 BOUND / BOUND_LOCAL_FRAME / UNBOUND (shape word + sentence numbers) | graph.primitiveFigures (text figures) | pcs-generic-model-space.js renderProductionMathematical → createPrimitiveScene (stage + cards) | OBSERVED | no — the only builder of text figures |
| P02-DECLARED-DATA-PRIMITIVE | pcs-point-cloud-binding.js | bindPointClouds / mergeBindings | DECLARED_DATA (CSV upload, in-text coordinate table) | G4 declared x,y,z / SGX,SGY,SGZ columns; order_by for curves; units | graph.primitiveFigures (POINT_CLOUD, CURVE) | createPrimitiveScene | OBSERVED | no — shares graph.primitiveFigures with P01; separated by primitive kind |
| P03-CANONICAL-PROFILE-3D | pcs-production-unification.js | adaptProductionMathematicalRepresentation | ANALYSER_TERMS | G6 canRender3D (CANONICAL sphere or ≥ 3 source dimensions) | graph.mathematicalRendererProfile.objects | renderProductionMathematical branch 3 → createRenderer (SPHERE_POINTS, axes); popout createRenderer; nD controls createD4/D5Controller, buildD4UI/buildD5UI | OBSERVED | no — but it is reached only when P01/P02 bound nothing and no S5 figure exists; the shadow reports VISIBLE or LATENT |
| P04-S5-STRUCTURAL | pcs-structural-scientific-figures.js | buildStructuralScientificFiguresV1 | ANALYSER_TERMS + MATH_STRUCTURES | G2 FIGURE_ELIGIBLE_SUPPORT for matrix structures; none for FUNCTION_EQUATION_SYSTEM | graph.structuralScientificFigures | renderProductionMathematical branch 2 → createStructuralScientificFiguresView | OBSERVED_UNCLASSIFIED | no |
| P05-S5-DATA | pcs-structural-scientific-figures.js | buildDataScientificFiguresV1 | DECLARED_DATA (source numeric tables) | source_status SOURCE_DEFINED datasets | graph.dataScientificFigures | createStructuralScientificFiguresView | OBSERVED | no |
| P06-SKETCH-PIPELINE | pcs-figure-pipeline.js | figuresForProfile | ANALYSER_TERMS | G5 capability probe (binding table + buildSketch + renderSketchSvg); no source authorization | SVG sketches (up to 6) | research-workspace-runtime.js renderPipelineFigures → SKETCH PIPELINE panel | OBSERVED | no |
| P07-RESEARCH-GRAPH | research-workspace.js | buildResearchGraph | SOURCE_TEXT (structure) | MAX_GRAPH_NODES, auto filter | graph.nodes / graph.edges | research-workspace-runtime.js renderGraph → research-graph-svg (Structure, Comparison, structure-space orbit) | OBSERVED | no — a document-structure diagram, recorded as such |
| P08-PHENOMENON-SCHEMATIC | pcs-phenomenon-profile.js | buildPhenomenonProfilesV2 | SOURCE_TEXT (keyword families) | keyword family patterns; renderer map with FIELD fallback | graph.phenomena | research-workspace-runtime.js renderPhenomenonView → phenomenon-svg + draw*Phenomenon | OBSERVED | no |
| P09-PHENOMENON-INSPECTOR | pcs-phenomenon-profile.js | buildPhenomenonProfilesV2 | SOURCE_TEXT (keyword families) | same as P08 | graph.phenomena | pcs-generic-model-space.js renderProductionPhenomena (PHENOMENON view list) | OBSERVED | no |
| P10-BEHAVIOR-MAP | pcs-dynamic-behavior-profile.js | buildDynamicBehaviorProfilesV1 | PHENOMENA | keyword behavior families | graph.behaviors | createBehaviorMapView (S4) | OBSERVED | no |
| P11-INTEGRATED-MODEL | pcs-integrated-visual-model.js | buildIntegratedVisualModelV1 | GRAPH (phenomena, behaviors, objects, data figures) | composition from upstream records | graph.integratedVisualModel.components | createIntegratedModelView (S6) | OBSERVED | no |
| P12-PHENOMENON-SIGNATURE | pcs-phenomenon-signature.js | buildPhenomenonSignatureV1 | PHENOMENA + BEHAVIORS | composition | graph.phenomenonSignature.phenomenon_families | createPhenomenonSignatureView (S7) | OBSERVED | no |
| P13-FIND-IN-PCS | pcs-find-in-pcs.js | findInPcsV1 | SIGNATURE | search plan over PCS datasets | graph.findInPcs.candidates | createFindInPcsView (S8) | OBSERVED | no |
| P14-OBSERVATION-MATCHING | pcs-observation-matching.js | buildObservationMatchingV1 | FIND CANDIDATE | matching over the first candidate | graph.observationMatching | createObservationMatchingView (S9) | OBSERVED | no |
| P15-CAPABILITY-LABELS | pcs-production-unification.js | routeRendererCapabilities | GRAPH | status per renderer family | graph.rendererCapabilities.records | math inspector ROUTING list; papers/models registry renderer compatibility; phenomenon renderer lookup | OBSERVED_UNCLASSIFIED | no |
| P16-MATH-INSPECTOR | research-workspace.js | buildMathematicalRepresentationProfile | SOURCE_TEXT (regex terms) | regex; every hit labelled EXPLICIT | graph.mathematicalRepresentation (objects, spaces) | renderProductionMathematical definition list; research-workspace-runtime.js renderMathematicalProfile | OBSERVED | no |
| P17-FORMULA | pcs-formula-wiring.js | alignArtifactWithCorpus | SOURCE_TEXT relations × canonical corpus | structural match only; decideFigures / buildLicensedFigure never run in production | graph.formulaAlignment (+ Summary) | none on screen today; reaches the JSON export | OBSERVED | no visible path exists; if one is added it must read this producer's records |
| P18-BUILT-IN-PROFILES | pcs-math-profile.js, pcs-phenomenon-profile.js, pcs-dynamic-behavior-profile.js | BUILT_IN_* profiles | AUTHOR_BUILT_IN | authored | profiles | pcs-generic-model-space.js renderMathView (no production artifact selected), popout | NOT_APPLICABLE | author-authored representations (R-J4), not source semantics |
| P19-PRIMITIVE-PREVIEWS | primitive-*.html | page modules | FIXED_SPECIMENS | none | canvas | primitive preview pages | NOT_APPLICABLE | fixed geometry specimens with no source text |
| P20-LICENSED-FIGURE | pcs-licensed-figure.js | buildLicensedFigure | DECISION | G1 | geometry | none | NOT_REACHABLE | no page imports it; its would-be decisions are recorded under P17 |
| P21-KAKEYA-RAIN-VIEWS | pcs-kakeya-rain-views.js, pcs-kakeya-rain-panels.js, pcs-phenomenon-views.js | views | AUTHOR_BUILT_IN | authored | SVG | none | NOT_REACHABLE | no page imports them |
| P22-CONTRACT-ADMISSION | pcs-scientific-artifact-contract.js | admitArtifact | DECLARED_DATA (contract) | contract + source layers | admission | none | NOT_REACHABLE | no runtime caller; declared data reaches production only through P02 (CSV / in-text tables) |
| P23-ANALYSIS-CORE-SPHERE | pcs-analysis-core.js | drawSphere | PCS_ENGINE state | none | canvas: an abstract system-state sphere | Observatory analysis core panel | NOT_OBSERVED | YES — a sphere used as a REPRESENTATION of an abstract state, outside the Workspace pipeline |
| P24-EARTH-LAYERS | app.js, owid-geographic-layer.js, geographic-markers.js | Cesium layers | REMOTE / DECLARED DATA | backend and catalog status | Cesium globe | Earth view | NOT_OBSERVED | YES — scientific data layers; no source-text semantics; outside this lane |
| P25-DEEP-SPACE | deep-space.js and its layers, scientific-cartography/, forensic pages | Deep Space manager | DECLARED CATALOG DATA | catalog manifests | Cesium / canvas | Deep Space | NOT_OBSERVED | YES — the lane must not be modified in this phase |

**How the inventory is kept complete.** `pcs-semantic-producers.test.mjs` runs three checks, and each one fails loudly:

1. **Draw sites.** A static scan of the two production hosts, `pcs-generic-model-space.js` and `research-workspace-runtime.js`, finds every draw call:
   - `create*View` / `create*Scene`
   - `createRenderer`, `figuresForProfile`, `renderSketchSvg`, `buildLicensedFigure`
   - D4/D5 controllers
   - `draw*Phenomenon`
   - the `research-graph-svg` and `phenomenon-svg` markers

   Every call must be claimed by exactly one producer, and no claim may be stale. A negative control proves the scanner can fire: an unclaimed `createTorusView` is reported.
2. **Graph fields.** Every field of a production graph, taken from the corpus, the test paper, mixed papers, CSV input and every runtime assignment, must be classified in `GRAPH_FIELDS`.
3. **Loaded scripts.** Every script that `index.html` and `generic-model-space.html` load must be classified in `LOADED_SCRIPTS`.

## E. Producer coverage matrix

**No-bypass check.** For every observed producer, the number of shadow records must equal an independent count of the visible candidates the producer made (`INDEPENDENT_COUNT` in the test). The count is taken from the graph, not from the observer. The test runs this over every corpus case, the test paper and the mixed papers, more than 500 candidates in all.

The matrix below comes from 97 real production graphs:

**Producer coverage matrix** (97 inputs: 91 corpus cases, the test paper, 5 mixed papers)

| Producer | Coverage | Inputs with candidates | Candidates = records | Classified (KNOWN/AMBIGUOUS) | UNKNOWN | NOT_APPLICABLE | OBSERVED_DECLARED | Bind in shadow | NOT_BOUND in shadow |
|---|---|---|---|---|---|---|---|---|---|
| P01-SOURCE-PRIMITIVE | OBSERVED | 82 | 108 | 105 | 3 | 0 | 0 | 54 | 54 |
| P02-DECLARED-DATA-PRIMITIVE | OBSERVED | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| P03-CANONICAL-PROFILE-3D | OBSERVED | 23 | 30 | 12 | 18 | 0 | 0 | 3 | 9 |
| P04-S5-STRUCTURAL | OBSERVED_UNCLASSIFIED | 8 | 9 | 0 | 9 | 0 | 0 | 0 | 0 |
| P05-S5-DATA | OBSERVED | 1 | 1 | 0 | 0 | 1 | 1 | 0 | 0 |
| P06-SKETCH-PIPELINE | OBSERVED | 8 | 9 | 6 | 3 | 0 | 0 | 2 | 5 |
| P07-RESEARCH-GRAPH | OBSERVED | 97 | 123 | 0 | 0 | 123 | 0 | 0 | 0 |
| P08-PHENOMENON-SCHEMATIC | OBSERVED | 97 | 100 | 3 | 97 | 0 | 0 | 0 | 3 |
| P09-PHENOMENON-INSPECTOR | OBSERVED | 97 | 100 | 3 | 97 | 0 | 0 | 0 | 3 |
| P10-BEHAVIOR-MAP | OBSERVED | 97 | 97 | 2 | 95 | 0 | 0 | 0 | 2 |
| P11-INTEGRATED-MODEL | OBSERVED | 26 | 40 | 5 | 34 | 1 | 1 | 0 | 5 |
| P12-PHENOMENON-SIGNATURE | OBSERVED | 4 | 7 | 3 | 4 | 0 | 0 | 0 | 3 |
| P13-FIND-IN-PCS | OBSERVED | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| P14-OBSERVATION-MATCHING | OBSERVED | 93 | 93 | 0 | 0 | 93 | 0 | 0 | 0 |
| P15-CAPABILITY-LABELS | OBSERVED_UNCLASSIFIED | 97 | 337 | 3 | 334 | 0 | 0 | 0 | 3 |
| P16-MATH-INSPECTOR | OBSERVED | 21 | 30 | 20 | 10 | 0 | 0 | 5 | 17 |
| P17-FORMULA | OBSERVED | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| P18-BUILT-IN-PROFILES | NOT_APPLICABLE | — | — (not observed: author-authored representations (R-J4), not source semantics) | — | — | — | — | — | — |
| P19-PRIMITIVE-PREVIEWS | NOT_APPLICABLE | — | — (not observed: fixed geometry specimens with no source text) | — | — | — | — | — | — |
| P20-LICENSED-FIGURE | NOT_REACHABLE | — | — (not observed: no page imports it; its would-be decisions are recorded unde) | — | — | — | — | — | — |
| P21-KAKEYA-RAIN-VIEWS | NOT_REACHABLE | — | — (not observed: no page imports them) | — | — | — | — | — | — |
| P22-CONTRACT-ADMISSION | NOT_REACHABLE | — | — (not observed: no runtime caller; declared data reaches production only thr) | — | — | — | — | — | — |
| P23-ANALYSIS-CORE-SPHERE | NOT_OBSERVED | — | — (not observed: YES — a sphere used as a REPRESENTATION of an abstract state) | — | — | — | — | — | — |
| P24-EARTH-LAYERS | NOT_OBSERVED | — | — (not observed: YES — scientific data layers; no source-text semantics; outs) | — | — | — | — | — | — |
| P25-DEEP-SPACE | NOT_OBSERVED | — | — (not observed: YES — the lane must not be modified in this phase) | — | — | — | — | — | — |

**Diagnostics raised** (producer · code: count)

- P01-SOURCE-PRIMITIVE · BOTH_REFUSE_DIFFERENT_REASON: 27
- P01-SOURCE-PRIMITIVE · NEW_ADMITS_OLD_REFUSES: 3
- P01-SOURCE-PRIMITIVE · OLD_DRAWS_NEW_REFUSES: 24
- P01-SOURCE-PRIMITIVE · OLD_IDENTITY_NEW_REPRESENTATION: 3
- P01-SOURCE-PRIMITIVE · OLD_SPLITS_ONE_REFERENT: 5
- P03-CANONICAL-PROFILE-3D · CANONICAL_SPHERE_DISAGREEMENT: 9
- P04-S5-STRUCTURAL · NO_SUPPORT_GATE_FOR_FUNCTION_FIGURE: 7
- P06-SKETCH-PIPELINE · SKETCH_DEFAULTS_INJECTED: 1
- P06-SKETCH-PIPELINE · SKETCH_DISAGREEMENT: 5
- P06-SKETCH-PIPELINE · SKETCH_SCENE_FROM_ANOTHER_PHENOMENON: 1
- P08-PHENOMENON-SCHEMATIC · MATHEMATICAL_TERM_AS_PHENOMENON: 3
- P08-PHENOMENON-SCHEMATIC · RENDERER_FALLBACK_TO_FIELD: 1
- P09-PHENOMENON-INSPECTOR · MATHEMATICAL_TERM_AS_PHENOMENON: 3
- P09-PHENOMENON-INSPECTOR · RENDERER_FALLBACK_TO_FIELD: 1
- P10-BEHAVIOR-MAP · INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON: 2
- P11-INTEGRATED-MODEL · INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON: 5
- P12-PHENOMENON-SIGNATURE · INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON: 3
- P16-MATH-INSPECTOR · EXPLICIT_IS_A_TERM_MATCH: 30

**Old vs new, per comparison (text primitives, P01):** BOTH_REFUSE_DIFFERENT_REASON 27, OLD_DRAWS_NEW_REFUSES 25, OLD_IDENTITY_NEW_REPRESENTATION 3, SAME 67, NEW_ADMITS_OLD_REFUSES 7, OLD_SPLITS_ONE_REFERENT 5

There are 134 comparisons but 108 P01 records, and the two counts measure different things:
- **P01 records** count the *visible* candidates, which are the old binder's text figures.
- **Comparisons** count every referent of either side, so they also include the referents only the new gate sees (for example, the NEW_ADMITS_OLD_REFUSES rows where the old binder made no figure).


**Reading the matrix:**
- **"Bind in shadow"** is what the shadow gate *would* authorise. It is not what is drawn; production draws exactly what it drew before.
- **UNKNOWN is the honest majority** for the phenomenon, behavior and capability producers. Their inputs are keyword families, and the registry has no sense for most of them. This is not a gap in coverage; each candidate has a record.
- **P13 FIND-IN-PCS and P17 FORMULA have 0 records here**, because in these 97 graphs the find step produced no candidates and no canonical corpus was passed. Both observers are exercised by dedicated tests:
  - For P17, an in-memory LA-INVOLUTION corpus (see G).
  - For P13, the counting test covers the case where candidates exist.
- **P04 and P15 are OBSERVED_UNCLASSIFIED.** Every candidate has a record, but the registry has no semantic model for a matrix structure or a capability label yet, so they stay UNKNOWN on purpose.

## F. Remaining bypasses

| Producer | Why no shadow record | Risk |
|---|---|---|
| P23 ANALYSIS-CORE-SPHERE | `pcs-analysis-core.js` draws a sphere as a *representation* of an abstract PCS engine state. There is no source text, and the code is in the Observatory lane, outside semantic-core. | A sphere on screen that no source authorises. Needs its own REPRESENTATION rule or an explicit NOT_APPLICABLE decision. |
| P24 EARTH-LAYERS | Cesium data layers; declared remote data, no source-text semantics. | Low for semantic identity; data provenance is a separate lane. |
| P25 DEEP-SPACE | Out of scope: the lane must not be modified in this phase. | Deep Space draws catalogue objects; not assessed. |
| P20, P21, P22 | NOT_REACHABLE: no page imports P20 or P21, and `admitArtifact` (P22) has no runtime caller. | They become bypasses the moment someone wires them. The static host scan would catch a new draw call in the two hosts, but not an import in some *other* page. |
| P18, P19 | NOT_APPLICABLE: author-built profiles and fixed specimens, not source semantics. | P18's built-in profiles are shown when no artifact is selected. A human should confirm NOT_APPLICABLE. |

**Detected but not changed** (visible behaviour stays as it is in this phase):
- **Phenomenon renderer fallback.** `rendererMap` in the runtime has no entry for DIFFUSION or TRANSITION, so those phenomena fall back to the FIELD renderer and are still drawn. The shadow records `RENDERER_FALLBACK_TO_FIELD`.
- **Sketch defaults.** The sketch pipeline injects defaults and can draw a scene belonging to another phenomenon (`SKETCH_DEFAULTS_INJECTED`, `SKETCH_SCENE_FROM_ANOTHER_PHENOMENON`).
- **Math inspector.** It labels every regex hit EXPLICIT (`EXPLICIT_IS_A_TERM_MATCH`, 30 records).

## G. Formula path

The shadow keeps three separate things, and none of them implies another:

- **FORMULA_ALIGNMENT**: the structural match `alignArtifactWithCorpus` makes in production (`graph.formulaAlignment`, `formulaAlignmentSummary`). In the shadow record: `formula_alignment`, and `formula_decision` from `decideFigures` when a corpus is available.
- **SEMANTIC_AUTHORIZATION**: whether the source's objects have a registered sense. Formula objects have none today, so this is `UNKNOWN`.
- **REPRESENTATION_ADMISSION**: whether anything reaches the screen. Today this is `NONE_VISIBLE`:
  - `formulaAlignmentSummary` is not displayed anywhere;
  - `buildLicensedFigure` (P20) has no importer.

Test: with an in-memory LA-INVOLUTION corpus, "Let γ be the grading operator with γ² = I." gives `formula_decision` LICENSED, `semantic_authorization` UNKNOWN and `representation_admission` NONE_VISIBLE. A license is kept separate from a semantic authorisation. Without a corpus, the result is `NOT_EVALUATED`.

In the browser, the runtime now passes the production canonical corpus (`canonicalCorpus()`) to the shadow. The shadow reads only the corpus; it never changes it.

## H. S5 path

**S5-STRUCTURAL (P04).** For each structural figure, the shadow records:

| Field | Source |
|---|---|
| Authorising claim | `payload.support_status` (e.g. EXPLICIT) and `payload.context_scope` |
| Semantic object | the matrix or function structure, e.g. matrix `a` from "a ∈ Mat_n(A)" |
| Identity vs representation | always `NOT_BOUND` / `NOT_EVALUATED`. A matrix heatmap is a representation, and no REPRESENTATION rule is registered for it. |
| Evidence | `payload.source_text` and `payload.source_claims`. This was empty in the first draft, which read `f.provenance`; the bug is fixed. |
| Scope / polarity | `scopeOfExcerpt` on the evidence, so suppositions and negations are reported |

Finding: function / equation-system figures have **no support gate** in production. The shadow flags `NO_SUPPORT_GATE_FOR_FUNCTION_FIGURE` (7 of 9 structural records in the matrix).

**S5-DATA (P05).** Declared data is recorded as `OBSERVED_DECLARED`, keeping `SOURCE_DEFINED` apart from text inference (see K).

The visible S5 behaviour is unchanged.

## I. Phenomenon path

Two PROPOSED phenomenon senses were added (`REGISTRY.phenomenon_senses`):

| Sense | Family | Matches |
|---|---|---|
| `MATH.ROTATION_TRANSFORMATION` | ROTATION | rotation matrix / group / operator / representation; SO(n), SU(n), O(n); spin-1/2; spinor representation |
| `MATH.SINGULARITY` | INSTABILITY | coordinate / removable / essential / isolated / conical / apparent singularity; singular point / matrix / value / locus; "singularity of the metric / function" |

Both are marked "not physical".

**How the shadow uses them.** When a phenomenon's own evidence matches one of these senses, the shadow records KNOWN `physical:false` and the diagnostic `MATHEMATICAL_TERM_AS_PHENOMENON`. Downstream producers inherit it (`INHERITS_MATHEMATICAL_TERM_AS_PHENOMENON` in P10, P11 and P12). Examples:
- "Let R be a rotation matrix in SO(3)." is recorded as a mathematical rotation, not a physical one.
- "The metric has a coordinate singularity at r = 2M." is recorded as a mathematical singularity, not an instability.

**Counterparts stay UNKNOWN; they are not called physical.** This was checked on the inputs of the old phenomenon tests:
- "The flow develops singularities and blow-up in finite time."
- "A finite-time singularity: the solution blows up."
- "The rigid body rotates with angular velocity ω about a physical axis; spinning is observed."

`phenomenonSense` never returns KNOWN *physical*: the registry has no physical-phenomenon sense, and inventing one would be an authorisation.

Production phenomenon rendering is unchanged.

## J. Sketch path

The sketch observer covers every term `figuresForProfile` makes visible (up to 6). It uses the same visibility decision as the runtime.

For each term, it asks the gate about the referent and the registered sketch rules:
- `REP.SKETCH.MANIFOLD_CONTRACTING_LOOP` requires SIMPLY_CONNECTED;
- `REP.SKETCH.CLOSED_ORBIT` is refused if PERIODIC is negated.

It also records how the term was bound (`bindingFor`).

Diagnostics:

| Diagnostic | Example / count |
|---|---|
| `SKETCH_DISAGREEMENT` | The manifold sketch is drawn while the source says "M is not simply connected" (the gate gives REPRESENTATION_CONTRADICTS_SOURCE). 5 records. |
| `SKETCH_DEFAULTS_INJECTED` | The sketch filled in parameters the source did not state. |
| `GROUND_BOUNDARY` | TRAJECTORY sketches. |
| `SKETCH_SCENE_FROM_ANOTHER_PHENOMENON` | A sketch scene taken from a different phenomenon. |

## K. Structured-data / contract path

Structured declarations are kept apart from text inference. For declared data, the shadow records `declaration.declared_by`, and the decision is `OBSERVED_DECLARED` with semantic `NOT_APPLICABLE`. It never gives DIRECT_BIND, because a column header is a declaration, not a semantic identity.

| declared_by | Source |
|---|---|
| `CSV_UPLOAD` | an uploaded CSV |
| `SOURCE_TABLE_IN_TEXT` | a coordinate table found in the paper's own text |

This covers both P02 (point clouds and curves) and P05 (S5 data).

**Regression fixed.** Point-cloud figures have evidence offset 0, so in the first draft they could be paired with the first text referent. `oldFigures` now excludes POINT_CLOUD and CURVE, and a test pins this.

**The contract.** `pcs-scientific-artifact-contract.js` `admitArtifact` has **no runtime caller** (P22 NOT_REACHABLE). The contract's admission is therefore not part of any visible path today; this is recorded, not wired.

## L. Old-test migration table

**Old tests were not changed.** The new-gate decision in each row was computed by running the old test's own input through `analyseSemantics`. Only the shadow gate was run; the old tests still pass against the unchanged production binder.

| Test (file:line) | Current expectation (production binder) | New semantic decision (shadow gate) | Classification | Reason |
|---|---|---|---|---|
| `pcs-primitive-source-binding.test.mjs:23` test paper 12 bound / 7 refused | 12 / 7 | 11 DIRECT_BIND of 23 referents; the unit sphere (TP8, TP22), the cube in TP9 and the light cone are not bound; TP10–13 are refused for semantic or scope reasons | NEEDS_HUMAN_REVIEW | The counts depend on D2 (mention ≠ object) and D7; a human should set the new totals. |
| `…:29` sentences 1–6 exact numbers | BOUND, stated numbers | All DIRECT_BIND, BUILDABLE, the same numbers (sphere, ellipsoid, box, both cylinders, 直徑 sphere) | STILL_VALID | |
| `…:56` sentences 7–9 local frame | cube 1.5 local; unit sphere local with DEFINITION_UNIT; sphere 0.3 local; cube in TP9 refused | cube DIRECT_BIND LOCAL_FRAME; sphere 0.3 DIRECT_BIND; **unit sphere AMBIGUOUS (D7)**; cube in TP9 AMBIGUOUS (no parameter borrowed) | OBSOLETE_SEMANTICS (unit-sphere clause only) | D7: "unit" is not an ambient space. The rest of the test is still valid. |
| `…:72` sentences 10–13 reasons | PARAMETERS_NOT_IN_SOURCE, INVALID, INCOMPLETE, CONFLICTING, DIMENSION | TP10 cylinder AMBIGUOUS / INSUFFICIENT_EVIDENCE (no parameter); TP11 ellipsoid AMBIGUOUS (`a =`, `b =` are symbol conventions, not stated relations); TP12 sphere AMBIGUOUS (its parameters are NEGATED by "cannot both be true", so they are not evidence); TP13 cylinder KNOWN, SCOPE_NOT_ASSERTED (D4 denial) | OBSOLETE_SEMANTICS | Reasons move from the buildability layer to the semantic layer: the source never asserts a buildable object there. TP11 also depends on the symbol-convention question below. |
| `…:83` adjectives / look-alikes bind nothing | no figure | no referent ("roughly spherical", "atmosphere", "E = mc²") | STILL_VALID | |
| `…:90` bound figure = its numbers | offsets, onSphere | every DIRECT_BIND carries the stated parameters and evidence spans | STILL_VALID | |
| `…:100` spheroid `a = b = 2 and c = 1` | ELLIPSOID (2, 2, 1) | DIRECT_BIND, MISSING_PARAMETER (a/b/c is a symbol convention, recorded as PCS_ASSUMPTION) | NEEDS_HUMAN_REVIEW | Does the a/b/c letter convention count as a stated semi-axis relation? |
| `…:100` `A cuboid with a = 3, b = 2, c = 0.5.` | CUBOID (3, 2, 0.5) | AMBIGUOUS | NEEDS_HUMAN_REVIEW | Same symbol-convention question (W-D1-01 logic). |
| `…:100` `A sphere with r = 2.5e-1.` | SPHERE 0.25 | AMBIGUOUS (W-D1-01) | NEEDS_HUMAN_REVIEW | The r-convention question; the fixture currently says AMBIGUOUS. |
| `…:100` `一個長方體，尺寸 (2, 1, 1)。`, `橢球的半軸為 (3, 2, 1)。`, `一個球體，半徑 r = 4 m，位於原點。` | bound | before the fix: not BUILDABLE (extractor missed 尺寸 / 半軸 / 半徑 r =); **now** DIRECT_BIND BUILDABLE | TRUE_REGRESSION (fixed in 3A.1) | Chinese extraction gaps in the new extractor, fixed in `pcs-semantic-extract.js`. |
| `…:100` `A cylinder of diameter 4 and height 1.` | r = 2, h = 1 | DIRECT_BIND BUILDABLE, radius derived from diameter | STILL_VALID | |
| `…:118` cube 1 × 2 × 1 conflict | UNBOUND CONFLICTING | DIRECT_BIND + NOT_BUILDABLE CONFLICTING_PARAMETERS | STILL_VALID (in substance) | The conflict is kept; it now sits in the buildability layer after identity, as the architecture specifies. |
| `…:124` repeated mentions collapse | 2 figures, refusal ×2 | 5 referents: 3 DIRECT_BIND, 2 AMBIGUOUS | OBSOLETE_SEMANTICS | D2: a mention is not an object; collapsing by value is a presentation choice, not semantics. |
| `…:132` no text, no figures | 0 | 0 | STILL_VALID | |
| `…:139` cones 17–20 reference points; light cone refused as CONE | base / apex derivation; AMBIGUOUS reference; light cone PARAMETERS_NOT_IN_SOURCE | cones DIRECT_BIND with the same placement logic; **light cone PHYS.LIGHT_CONE, SCOPE_NOT_ASSERTED + SEMANTIC_TYPE_MISMATCH** | STILL_VALID (cones) / OBSOLETE_SEMANTICS (light-cone clause) | The light cone is not a CONE with no parameters. |
| `…:156` base/apex (0,0,5) conflict | CONFLICTING | DIRECT_BIND + NOT_BUILDABLE CONFLICTING; the (0,0,2) counterpart is PLACED | STILL_VALID | |
| `…:163` S³ DIMENSION_MISMATCH; four-sphere, hypersphere | DIMENSION_MISMATCH | TOP.SPHERE_K DIMENSION_MISMATCH | STILL_VALID | |
| `…:163` `The unit sphere S² is used for comparison.` binds local | BOUND_LOCAL_FRAME r = 1 | AMBIGUOUS (D7 + S² notation, geometric vs topological) | OBSOLETE_SEMANTICS | D7. |
| `…:163` `一個三維球面 appears here.` | DIMENSION_MISMATCH | **UNKNOWN / NOT_BOUND(UNKNOWN)** | **TRUE_REGRESSION (open)** | The new extractor has no Chinese k-sphere notation (三維球面), so it refuses for the wrong reason. The outcome (not drawn) is the same, but the reason is not. Not fixed in this phase; listed in Q. |
| `mathematical-representation.test.js:34` "closed three-dimensional manifold … unit sphere S^3" → SPHERE object | analyser lists SPHERE | S^3 is TOP.SPHERE_K, DIMENSION_MISMATCH | OBSOLETE_SEMANTICS | A topological 3-sphere is not the 01 Sphere object. |
| `pcs-production-unification.test.js:79` / `:88` canonical unit sphere reaches the renderer | canonical sphere rendered | unit sphere AMBIGUOUS (D7); `CANONICAL_SPHERE_DISAGREEMENT` | OBSOLETE_SEMANTICS | This is the visible bypass that Phase 3B has to decide on. |
| `primitive-acceptance-sheet.md:270` L.8 "CONE（light cone）沒參數" | orange CONE card | light cone is not a CONE | OBSOLETE_SEMANTICS | (A document, not a test.) |
| `pcs-primitive-scene.test.mjs:37` (`{ bound: 12, unbound: 7 }`), `:46`, and the acceptance-sheet card counts | scene / card counts from the old binder | would change with D2 / D7 | NEEDS_HUMAN_REVIEW | The counts follow from the decisions above. |
| `pcs-phenomenon-profile.test.js:177`, `phenomenon-profile.test.js:32/70/116`, `pcs-dynamic-behavior-profile.test.js:116/166/176` (physical singularity / blow-up / rotation) | INSTABILITY / ROTATION detected | phenomenonSense UNKNOWN (no mathematical sense matched) | STILL_VALID | Physical uses are not reclassified as mathematical. |
| figure-pipeline capability tests, panel mechanics, primitive mathematics tests | unchanged | not a semantic question | STILL_VALID | |

## M. Registry review table

Only entries used by the 91 corpus cases or the 97 observed production inputs are listed. All are **PROPOSED**; the registry is not frozen.

- The only entry not used is `GEOM.CUBOID`. It is omitted from the table but kept in the registry.
- The table is generated; the example is the first sentence in which the entry was used.

| TERM / PATTERN | PROPOSED SEMANTIC SENSE | IDENTITY_BIND_ALLOWED? | REPRESENTATION_BIND_ALLOWED? | EVIDENCE REQUIREMENT | EXAMPLE | STATUS |
|---|---|---|---|---|---|---|
| sphere, 球體, 球面 | GEOM.SPHERE | YES → SPHERE | NO | establishing modifier (solid, geometric, euclidean, round) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | A sphere of radius 1 is centered at the origin. | PROPOSED |
| ellipsoid, 橢球, 橢球體, 橢球面 | GEOM.ELLIPSOID | YES → ELLIPSOID | NO | establishing modifier (solid, geometric, euclidean, triaxial, tri-axial) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | The ellipsoid has semi-axes (2, 1.2, 0.8) and is centered at (4, 0, 0). | PROPOSED |
| cube, 立方體, 正方體 | GEOM.CUBE | YES → CUBOID | NO | establishing modifier (solid, geometric, euclidean) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | We also use a cube of side length 1.5. | PROPOSED |
| box | GEOM.BOX | YES → CUBOID | NO | establishing modifier (rectangular) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier; head requires an establishing modifier | A rectangular box with dimensions 3 × 2 × 1 is centred at (−4, 0, 0). | PROPOSED |
| cylinder, 圓柱, 圓柱體 | GEOM.CYLINDER | YES → CYLINDER | NO | establishing modifier (right, circular, solid, geometric, euclidean) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | A cylinder of radius −1 and height 2 is not a valid solid. | PROPOSED |
| cone, 圓錐, 圓錐體, 錐 | GEOM.CONE | YES → CONE | NO | establishing modifier (right, circular, solid, geometric, euclidean) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, −3). | PROPOSED |
| ball | GEOM.BALL | NO (no frozen primitive: NOT_IMPLEMENTED) | NO | establishing modifier (solid, geometric, euclidean, closed, open) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier | The domain is the ball of radius 1 bounded by a sphere. | PROPOSED |
| nilpotent cone, 冪零錐 | ALG.NILPOTENT_CONE | NO | NO (no registered rule) | full-phrase match | The nilpotent cone of the Lie algebra g∨ is studied. | PROPOSED |
| convex cone, convex cones | CONVEX.CONE | NO | NO (no registered rule) | full-phrase match | A convex cone in R^n is closed under positive scaling. | PROPOSED |
| light cone, null cone, causal cone, 光錐 | PHYS.LIGHT_CONE | NO | NO (no registered rule) | full-phrase match | Consider the light cone at the event, with h = 1 and radius 2. | PROPOSED |
| tangent cone | DG.TANGENT_CONE | NO | NO (no registered rule) | full-phrase match | The tangent cone at the singular point. | PROPOSED |
| hilbert cube | TOP.HILBERT_CUBE | NO | NO (no registered rule) | full-phrase match | The Hilbert cube has side 1. | PROPOSED |
| cylinder set | MEAS.CYLINDER_SET | NO | NO (no registered rule) | full-phrase match | A cylinder set in the path space with r = 2 and h = 3. | PROPOSED |
| cube of | ARITH.CUBE_POWER | NO | NO (no registered rule) | full-phrase match | The cube of x equals 8, where x has side 2. | PROPOSED |
| riemann sphere | CX.RIEMANN_SPHERE | NO | YES via REP.RIEMANN_SPHERE.UNIT_MODEL | full-phrase match | The Riemann sphere of radius 1 centered at (0, 0, 0). | PROPOSED |
| celestial sphere | ASTRO.CELESTIAL_SPHERE | NO | YES via REP.CELESTIAL_SPHERE.DIRECTIONS | full-phrase match | The celestial sphere of radius 1. | PROPOSED |
| bloch sphere | QI.BLOCH_SPHERE | NO | YES via REP.BLOCH_SPHERE | full-phrase match | The Bloch sphere represents a qubit state; its radius is 1. | PROPOSED |
| sphere of influence | PHYS.SPHERE_OF_INFLUENCE | NO | NO (no registered rule) | full-phrase match | The sphere of influence has radius 0.01 AU. | PROPOSED |
| periodic orbit, closed orbit | DYN.PERIODIC_ORBIT | NO | YES via REP.SKETCH.CLOSED_ORBIT | full-phrase match | Consider a periodic orbit γ of the flow. | PROPOSED |
| S^k, k-sphere, three-sphere, hypersphere | TOP.SPHERE_K | NO | k = 2 only, via REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE | notation; k ≠ 2 → DIMENSION_MISMATCH | Let X be homeomorphic to S^2. | PROPOSED |
| manifold (+ compact, closed, open, smooth, connected, simply, …) | TOP.MANIFOLD | NO | YES via REP.SKETCH.MANIFOLD_CONTRACTING_LOOP, only when SIMPLY_CONNECTED is STATED and not negated | stated property | The manifold is homeomorphic to the three-sphere S^3. | PROPOSED |
| rule REP.RIEMANN_SPHERE.UNIT_MODEL | (representation rule) | — | YES → SPHERE | requires []; refused if the source negates [] | The Riemann sphere of radius 1 centered at (0, 0, 0). | PROPOSED |
| rule REP.CELESTIAL_SPHERE.DIRECTIONS | (representation rule) | — | YES → SPHERE | requires []; refused if the source negates [] | The celestial sphere of radius 1. | PROPOSED |
| rule REP.BLOCH_SPHERE | (representation rule) | — | YES → SPHERE | requires []; refused if the source negates [] | The Bloch sphere represents a qubit state; its radius is 1. | PROPOSED |
| rule REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE | (representation rule) | — | YES → SPHERE | requires []; refused if the source negates ["HOMEOMORPHIC_TO_S2"] | Let X be homeomorphic to S^2. | PROPOSED |
| rule REP.SKETCH.MANIFOLD_CONTRACTING_LOOP | (representation rule) | — | YES → SKETCH:SURFACE_OUTLINE+CONTRACTING_LOOP | requires ["SIMPLY_CONNECTED"]; refused if the source negates ["SIMPLY_CONNECTED"] | Let M be a compact simply connected manifold. | PROPOSED |
| rule REP.SKETCH.CLOSED_ORBIT | (representation rule) | — | YES → SKETCH:CLOSED_ORBIT | requires []; refused if the source negates ["PERIODIC"] | Consider a periodic orbit γ of the flow. | PROPOSED |
| \brotations?\s+(?:matrix\|matrices\|group\|groups\|operator\|operators\|representation\|represent… | MATH.ROTATION_TRANSFORMATION (family ROTATION, not physical) | NO | NO | phrase pattern in the phenomenon's own evidence | Let R be a rotation matrix in SO(3). | PROPOSED |
| \b(?:coordinate\|removable\|essential\|isolated\|conical\|apparent)\s+singularit(?:y\|ies)\b\|\bs… | MATH.SINGULARITY (family INSTABILITY, not physical) | NO | NO | phrase pattern in the phenomenon's own evidence | The metric has a coordinate singularity at r = 2M. | PROPOSED |

Review questions, for a human:
- Should `box` really require "rectangular"?
- Should `ball` stay NOT_IMPLEMENTED (there is no frozen ball primitive)?
- Is `sphere of influence` a physical region with no representation rule?
- Are the two phenomenon patterns (rotation, singularity) the right scope for "not physical"?

## N. Export status

- `graph.semanticShadow` (schema `pcs-semantic-shadow-v2`) carries:
  - `status_flags: ["DIAGNOSTIC","NON_CANONICAL","SHADOW_MODE"]`
  - `canonical: false`
  - `authority: "NONE…"`
  - `registry_review_status: "PROPOSED"`
  - a `notice` that it is not the canonical PCS semantic result.

  Even the failure record (`SHADOW_UNAVAILABLE`) carries the flags. The output is deep-frozen.
- **JSON export** serialises the whole graph, so it includes the shadow *with its flags*.
- **Markdown export** and **copy-for-AI** (`Core.copyPrompt`) do not include the shadow. The runtime's export code was not changed.
- A test checks that `semanticShadow` appears in the runtime exactly three times: the try, the catch and one comment. It also checks that no renderer, producer or page script reads `semantic-core` or `semanticShadow`.

## O. Stored-graph behavior

**No backfill.**
- `PRODUCTION_PIPELINE_SCHEMA` is still `pcs-production-s3-s5-v4`, and a test pins it.
- `loadPersisted` rebuilds a stored graph only when its `productionPipeline.schema_version` differs.

As a result:
- **Graphs stored at v4 are not rebuilt.** They have no `semanticShadow` until the user re-analyses them.
- **Graphs stored at older versions** are rebuilt by the existing mechanism, which predates this phase. They pick up the shadow as a side effect of that existing rebuild.

No historical analysis record is changed by this phase.

## P. Tests and limitations

| Run | Result |
|---|---|
| Semantic tests (`node --test pcs-semantic-*.test.mjs`: corpus, gate, shadow, producers) | **157 tests, 157 pass, 0 fail, 0 skipped** |
| Corpus | 91 / 91 cases hold |
| Full Observatory suite (`cd PCS_OBSERVATORY && node --test *.test.js *.test.mjs`) | **2163 tests, 2139 pass, 0 fail, 24 skipped** |
| 16 tests outside the glob: alignment-gate, conformance, scientific-cartography, horizons-adapter, manifesto | **145 tests, 145 pass, 0 fail** |
| Lane guard, `semantic-core` lane, `0dfc8d1..a9c8494` | exit 0: nothing outside the lane. Two files are flagged as **shared**: `research-workspace-runtime.js` (the one shadow call site) and this report, whose name contains digits (`3A1`) that the lane pattern `^PCS_SEMANTIC_[A-Z_]+\.md$` does not match. Both need coordination, not reassignment. |
| Lane guard, `figures` lane, over the same range | exit 1: blocks, and reports the 10 semantic-core files as outside the lane (negative control) |
| Chromium module smoke: `index.html` over `http.server`, then `import("./semantic-core/pcs-semantic-shadow.js?v=semantic-shadow-v2")` and the producers module | flags `DIAGNOSTIC, NON_CANONICAL, SHADOW_MODE`; `canonical:false`; 25 producer coverage rows; `sphere → DIRECT_BIND`, `nilpotent cone → NOT_BOUND`; **0 page errors** |

**Skipped (24), reported separately. 0 failures does not mean these are validated.**

| Count | Reason |
|---|---|
| 21 | "corpus not on this machine" (19) / "corpus absent at /Users/alvin/公式/physics-mathematics-corpus" (2). These are the real canonical-corpus loader and alignment tests. |
| 2 | "pdftotext is not installed": the author's papers, traced end to end. |
| 1 | "PCS_PHASE_L_PDF and PCS_PDFJS_DIR are not both present": the real document, end to end. |

**Limitations:**
- **The coverage count is static.** The host scan covers the two production hosts. A draw call added to *another* page would not be caught; P20 and P21 would become live bypasses if imported.
- **The browser run is a module smoke only.** It did not upload a paper through the page. Network access to the backend and CDNs is blocked in this container, so the page's remote data failed to load; that is unrelated to the shadow.
- **The formula path's corpus in the browser** is the production `canonicalCorpus()`. In Node it is only exercised with an in-memory corpus, because the real corpus is not on this machine (the skips above).
- **The registry is small and PROPOSED.** Most phenomenon, behavior and capability candidates are UNKNOWN by design.
- **The generated tables are not independent evidence.** They come from the same code they describe; the independent checks are the fixtures and `INDEPENDENT_COUNT`.

## Q. Blockers before Phase 3B

1. **Human review of D1 as implemented**, in particular:
   - whether the symbol conventions (`r =`, `a = b = 2`, `a = 3, b = 2, c = 0.5`) count as stated relations (NEEDS_HUMAN_REVIEW rows in L);
   - the D4 denial reading added for "is not a valid solid" (A).
2. **The open TRUE_REGRESSION.** `一個三維球面` is refused as UNKNOWN instead of DIMENSION_MISMATCH. The fix is Chinese k-sphere notation in the extractor.
3. **The canonical-sphere path (P03).** `CANONICAL_SPHERE_DISAGREEMENT` in 9 graphs: the production profile renderer draws a sphere for "unit sphere" and S^3, which the gate refuses. This is the first visible behaviour a cutover would change, and it makes `pcs-production-unification.test.js:79/88` obsolete. It needs a human decision.
4. **The NOT_OBSERVED producers.** P23 (analysis-core abstract-state sphere) needs a REPRESENTATION rule or an explicit NOT_APPLICABLE ruling. P24 and P25 need an ownership decision.
5. **The NOT_REACHABLE producers.** P20 (licensed figure), P21 (Kakeya / rain views) and P22 (contract admission) must get a shadow observer *before* anyone wires them into a page.
6. **The S5 function / equation-system figures.** They have no support gate (`NO_SUPPORT_GATE_FOR_FUNCTION_FIGURE`).
7. **Detected but unchanged visible behaviour:**
   - the phenomenon renderer's FIELD fallback for DIFFUSION / TRANSITION;
   - the math inspector's EXPLICIT label on every term match;
   - defaults injected into sketches.
8. **Migration of the OBSOLETE_SEMANTICS tests** (L) is a Phase 3B decision. They were not rewritten here.
9. **Registry review** (M): every entry is still PROPOSED. It must not be frozen before this review.
10. **The skipped corpus-dependent tests** must be run on a machine that has the real corpus before any formula-path authority is considered.

**Phase 3A.1 stops here.** No authority cutover. Phase 3B has not been started. Waiting for human review.
