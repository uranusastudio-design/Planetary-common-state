/**
 * pcs-semantic-producers.js — the inventory of every production path that can
 * put a mathematical or scientific representation in front of a user, and how
 * the semantic shadow observes each one.
 *
 * Phase 3A.1: SHADOW. Coverage means OBSERVED, not APPROVED. A producer is
 * covered when every candidate it can draw gets a shadow record; the record
 * may say UNKNOWN. Nothing here changes what any producer draws.
 *
 * The inventory is machine-checked (pcs-semantic-producers.test.mjs):
 *   - every renderer call site in the visible hosts must be claimed here;
 *   - every field of a production graph must be classified here;
 *   - every script a production page loads must be classified here;
 *   - every Workspace producer must have an observer whose record count equals
 *     an independently computed candidate count.
 * Adding a producer without doing the same fails a test.
 */

import { deepFreeze } from "./pcs-semantic-schema.js";

export const PRODUCERS_VERSION = "pcs-semantic-producers-v2"; // 3A.2: source class, admission path, shadow status

export const COVERAGE = Object.freeze({
  OBSERVED: "OBSERVED",                           // every candidate gets a shadow record with a semantic decision
  OBSERVED_UNCLASSIFIED: "OBSERVED_UNCLASSIFIED", // every candidate gets a record; the gate cannot classify it yet (UNKNOWN)
  NOT_APPLICABLE: "NOT_APPLICABLE",               // draws no source semantics (fixed specimens, author-built demos)
  NOT_REACHABLE: "NOT_REACHABLE",                 // no production page reaches it (test-only or orphaned)
  NOT_OBSERVED: "NOT_OBSERVED",                   // reachable and visible, deliberately outside this lane: a remaining bypass
});

/**
 * Phase 3A.2 no-bypass vocabulary. Every visible producer has exactly one of these; no reachable visible
 * producer may be unclassified or unobserved without a reason. `coverage` above is kept as it was in 3A.1
 * for the Workspace graph observers; `shadow_status` is the 3A.2 classification over ALL producers.
 */
export const SHADOW_STATUS = Object.freeze({
  SHADOW_OBSERVED: "SHADOW_OBSERVED",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  UNREACHABLE: "UNREACHABLE",
});

/** How a SHADOW_OBSERVED producer is observed. */
export const OBSERVATION = Object.freeze({
  WORKSPACE_GRAPH: "WORKSPACE_GRAPH",       // per candidate, from the production graph, in the browser runtime (graph.semanticShadow)
  STATIC_DECLARATION: "STATIC_DECLARATION", // per declared record, from the declarations the page loads (declared-sources.mjs); runtime not wired
  STATIC_INTERNAL: "STATIC_INTERNAL",       // per PCS-internal representation, from the module that draws it
});

/** The files whose code puts Workspace representations on screen. */
export const HOSTS = Object.freeze(["pcs-generic-model-space.js", "research-workspace-runtime.js"]);

/**
 * Renderer entry points. A call to one of these in a host is a draw site.
 * `research-graph-svg` and `phenomenon-svg` mark the two SVGs the runtime builds inline.
 */
export const DRAW_CALL = /\b(create[A-Z][A-Za-z0-9]*(?:View|Scene)|createRenderer|figuresForProfile|renderSketchSvg|buildLicensedFigure|createD[45]Controller|build(?:D4|D5)UI|draw[A-Z][A-Za-z]*Phenomenon)\s*\(|"(research-graph-svg|phenomenon-svg)"/g;

/** Every draw site in one host's source, excluding the definitions themselves. */
export function scanHostCalls(source) {
  const out = [];
  for (const m of String(source).matchAll(DRAW_CALL)) {
    const name = m[1] ?? m[2];
    const before = source.slice(Math.max(0, m.index - 12), m.index);
    if (/function\s*$/.test(before)) continue;
    out.push(name);
  }
  return out;
}

/** The phenomenon renderer map in research-workspace-runtime.js phenomenonDisplayProfile, copied to detect fallbacks. A test keeps the copy honest. */
export const PHENOMENON_RENDERER_MAP = Object.freeze({
  VECTOR_FIELD: "VECTOR_FIELD", FLOW: "FLOW", FIELD: "FIELD", SPHERE: "SPHERE", SURFACE_MANIFOLD: "SURFACE",
  STATE_SPACE: "STATE_SPACE", TRAJECTORY_ORBIT: "TRAJECTORY", LAYER_CROSS_SECTION: "LAYERED_SHELL", WAVE_OSCILLATION: "WAVE",
});

const P = (id, fields) => ({ id, ...fields });

/**
 * The producers. `lane: WORKSPACE` producers are drawn from an uploaded artifact
 * and must be observed. `calls` are the draw sites a host test matches.
 */
const RAW_PRODUCERS = [
  P("P01-SOURCE-PRIMITIVE", { lane: "WORKSPACE", module: "pcs-primitive-source-binding.js", entry: "bindSourcePrimitives", input: "SOURCE_TEXT",
    admission: "G3 BOUND / BOUND_LOCAL_FRAME / UNBOUND (shape word + sentence numbers)", output: "graph.primitiveFigures (text figures)",
    visible: "pcs-generic-model-space.js renderProductionMathematical → createPrimitiveScene (stage + cards)", calls: ["createPrimitiveScene"],
    coverage: COVERAGE.OBSERVED, observer: "sourcePrimitives", bypass: "no — the only builder of text figures" }),
  P("P02-DECLARED-DATA-PRIMITIVE", { lane: "WORKSPACE", module: "pcs-point-cloud-binding.js", entry: "bindPointClouds / mergeBindings", input: "DECLARED_DATA (CSV upload, in-text coordinate table)",
    admission: "G4 declared x,y,z / SGX,SGY,SGZ columns; order_by for curves; units", output: "graph.primitiveFigures (POINT_CLOUD, CURVE)",
    visible: "createPrimitiveScene", calls: ["createPrimitiveScene"], coverage: COVERAGE.OBSERVED, observer: "declaredPrimitives",
    bypass: "no — shares graph.primitiveFigures with P01; separated by primitive kind" }),
  P("P03-CANONICAL-PROFILE-3D", { lane: "WORKSPACE", module: "pcs-production-unification.js", entry: "adaptProductionMathematicalRepresentation", input: "ANALYSER_TERMS",
    admission: "G6 canRender3D (CANONICAL sphere or ≥ 3 source dimensions)", output: "graph.mathematicalRendererProfile.objects",
    visible: "renderProductionMathematical branch 3 → createRenderer (SPHERE_POINTS, axes); popout createRenderer; nD controls createD4/D5Controller, buildD4UI/buildD5UI",
    calls: ["createRenderer", "createD4Controller", "createD5Controller", "buildD4UI", "buildD5UI"], coverage: COVERAGE.OBSERVED, observer: "canonicalProfile",
    bypass: "no — but it is reached only when P01/P02 bound nothing and no S5 figure exists; the shadow reports VISIBLE or LATENT" }),
  P("P04-S5-STRUCTURAL", { lane: "WORKSPACE", module: "pcs-structural-scientific-figures.js", entry: "buildStructuralScientificFiguresV1", input: "ANALYSER_TERMS + MATH_STRUCTURES",
    admission: "G2 FIGURE_ELIGIBLE_SUPPORT for matrix structures; none for FUNCTION_EQUATION_SYSTEM", output: "graph.structuralScientificFigures",
    visible: "renderProductionMathematical branch 2 → createStructuralScientificFiguresView", calls: ["createStructuralScientificFiguresView"],
    coverage: COVERAGE.OBSERVED_UNCLASSIFIED, observer: "s5Structural", bypass: "no" }),
  P("P05-S5-DATA", { lane: "WORKSPACE", module: "pcs-structural-scientific-figures.js", entry: "buildDataScientificFiguresV1", input: "DECLARED_DATA (source numeric tables)",
    admission: "source_status SOURCE_DEFINED datasets", output: "graph.dataScientificFigures",
    visible: "createStructuralScientificFiguresView", calls: ["createStructuralScientificFiguresView"], coverage: COVERAGE.OBSERVED, observer: "s5Data", bypass: "no" }),
  P("P06-SKETCH-PIPELINE", { lane: "WORKSPACE", module: "pcs-figure-pipeline.js", entry: "figuresForProfile", input: "ANALYSER_TERMS",
    admission: "G5 capability probe (binding table + buildSketch + renderSketchSvg); no source authorization", output: "SVG sketches (up to 6)",
    visible: "research-workspace-runtime.js renderPipelineFigures → SKETCH PIPELINE panel", calls: ["figuresForProfile"],
    coverage: COVERAGE.OBSERVED, observer: "sketches", bypass: "no" }),
  P("P07-RESEARCH-GRAPH", { lane: "WORKSPACE", module: "research-workspace.js", entry: "buildResearchGraph", input: "SOURCE_TEXT (structure)",
    admission: "MAX_GRAPH_NODES, auto filter", output: "graph.nodes / graph.edges",
    visible: "research-workspace-runtime.js renderGraph → research-graph-svg (Structure, Comparison, structure-space orbit)", calls: ["research-graph-svg"],
    coverage: COVERAGE.OBSERVED, observer: "researchGraph", bypass: "no — a document-structure diagram, recorded as such" }),
  P("P08-PHENOMENON-SCHEMATIC", { lane: "WORKSPACE", module: "pcs-phenomenon-profile.js", entry: "buildPhenomenonProfilesV2", input: "SOURCE_TEXT (keyword families)",
    admission: "keyword family patterns; renderer map with FIELD fallback", output: "graph.phenomena",
    visible: "research-workspace-runtime.js renderPhenomenonView → phenomenon-svg + draw*Phenomenon",
    calls: ["phenomenon-svg", "drawFlowPhenomenon", "drawSurfacePhenomenon", "drawStateSpacePhenomenon", "drawEarthPhenomenon", "drawLayeredPhenomenon", "drawFieldPhenomenon", "drawWavePhenomenon", "drawTrajectoryPhenomenon"],
    coverage: COVERAGE.OBSERVED, observer: "phenomenaSchematic", bypass: "no" }),
  P("P09-PHENOMENON-INSPECTOR", { lane: "WORKSPACE", module: "pcs-phenomenon-profile.js", entry: "buildPhenomenonProfilesV2", input: "SOURCE_TEXT (keyword families)",
    admission: "same as P08", output: "graph.phenomena", visible: "pcs-generic-model-space.js renderProductionPhenomena (PHENOMENON view list)", calls: [],
    coverage: COVERAGE.OBSERVED, observer: "phenomenaInspector", bypass: "no" }),
  P("P10-BEHAVIOR-MAP", { lane: "WORKSPACE", module: "pcs-dynamic-behavior-profile.js", entry: "buildDynamicBehaviorProfilesV1", input: "PHENOMENA",
    admission: "keyword behavior families", output: "graph.behaviors", visible: "createBehaviorMapView (S4)", calls: ["createBehaviorMapView"],
    coverage: COVERAGE.OBSERVED, observer: "behaviors", bypass: "no" }),
  P("P11-INTEGRATED-MODEL", { lane: "WORKSPACE", module: "pcs-integrated-visual-model.js", entry: "buildIntegratedVisualModelV1", input: "GRAPH (phenomena, behaviors, objects, data figures)",
    admission: "composition from upstream records", output: "graph.integratedVisualModel.components", visible: "createIntegratedModelView (S6)", calls: ["createIntegratedModelView"],
    coverage: COVERAGE.OBSERVED, observer: "integrated", bypass: "no" }),
  P("P12-PHENOMENON-SIGNATURE", { lane: "WORKSPACE", module: "pcs-phenomenon-signature.js", entry: "buildPhenomenonSignatureV1", input: "PHENOMENA + BEHAVIORS",
    admission: "composition", output: "graph.phenomenonSignature.phenomenon_families", visible: "createPhenomenonSignatureView (S7)", calls: ["createPhenomenonSignatureView"],
    coverage: COVERAGE.OBSERVED, observer: "signature", bypass: "no" }),
  P("P13-FIND-IN-PCS", { lane: "WORKSPACE", module: "pcs-find-in-pcs.js", entry: "findInPcsV1", input: "SIGNATURE",
    admission: "search plan over PCS datasets", output: "graph.findInPcs.candidates", visible: "createFindInPcsView (S8)", calls: ["createFindInPcsView"],
    coverage: COVERAGE.OBSERVED, observer: "find", bypass: "no" }),
  P("P14-OBSERVATION-MATCHING", { lane: "WORKSPACE", module: "pcs-observation-matching.js", entry: "buildObservationMatchingV1", input: "FIND CANDIDATE",
    admission: "matching over the first candidate", output: "graph.observationMatching", visible: "createObservationMatchingView (S9)", calls: ["createObservationMatchingView"],
    coverage: COVERAGE.OBSERVED, observer: "matching", bypass: "no" }),
  P("P15-CAPABILITY-LABELS", { lane: "WORKSPACE", module: "pcs-production-unification.js", entry: "routeRendererCapabilities", input: "GRAPH",
    admission: "status per renderer family", output: "graph.rendererCapabilities.records",
    visible: "math inspector ROUTING list; papers/models registry renderer compatibility; phenomenon renderer lookup", calls: [],
    coverage: COVERAGE.OBSERVED_UNCLASSIFIED, observer: "capabilities", bypass: "no" }),
  P("P16-MATH-INSPECTOR", { lane: "WORKSPACE", module: "research-workspace.js", entry: "buildMathematicalRepresentationProfile", input: "SOURCE_TEXT (regex terms)",
    admission: "regex; every hit labelled EXPLICIT", output: "graph.mathematicalRepresentation (objects, spaces)",
    visible: "renderProductionMathematical definition list; research-workspace-runtime.js renderMathematicalProfile", calls: [],
    coverage: COVERAGE.OBSERVED, observer: "mathInspector", bypass: "no" }),
  P("P17-FORMULA", { lane: "WORKSPACE", module: "pcs-formula-wiring.js", entry: "alignArtifactWithCorpus", input: "SOURCE_TEXT relations × canonical corpus",
    admission: "structural match only; decideFigures / buildLicensedFigure never run in production", output: "graph.formulaAlignment (+ Summary)",
    visible: "none on screen today; reaches the JSON export", calls: [], coverage: COVERAGE.OBSERVED, observer: "formula",
    bypass: "no visible path exists; if one is added it must read this producer's records" }),

  // ── not artifact-driven, or not reachable ──
  P("P18-BUILT-IN-PROFILES", { lane: "WORKSPACE_DEMO", module: "pcs-math-profile.js, pcs-phenomenon-profile.js, pcs-dynamic-behavior-profile.js", entry: "BUILT_IN_* profiles",
    input: "AUTHOR_BUILT_IN", admission: "authored", output: "profiles", visible: "pcs-generic-model-space.js renderMathView (no production artifact selected), popout",
    calls: ["createRenderer"], coverage: COVERAGE.OBSERVED, observer: "builtInProfiles (declared-sources.mjs)",
    bypass: "no — author-authored representations (R-J4), observed as PCS_INTERNAL; 3A.1 listed this NOT_APPLICABLE" }),
  P("P19-PRIMITIVE-PREVIEWS", { lane: "FIGURES_SPECIMEN", module: "primitive-*.html", entry: "page modules", input: "FIXED_SPECIMENS", admission: "none",
    output: "canvas", visible: "primitive preview pages", calls: [], coverage: COVERAGE.NOT_APPLICABLE, bypass: "fixed geometry specimens with no source text" }),
  P("P20-LICENSED-FIGURE", { lane: "WORKSPACE", module: "pcs-licensed-figure.js", entry: "buildLicensedFigure", input: "DECISION", admission: "G1",
    output: "geometry", visible: "none", calls: ["buildLicensedFigure"], coverage: COVERAGE.NOT_REACHABLE, bypass: "no page imports it; its would-be decisions are recorded under P17" }),
  P("P21-KAKEYA-RAIN-VIEWS", { lane: "FIGURES", module: "pcs-kakeya-rain-views.js, pcs-kakeya-rain-panels.js, pcs-phenomenon-views.js", entry: "views", input: "AUTHOR_BUILT_IN",
    admission: "authored", output: "SVG", visible: "none", calls: [], coverage: COVERAGE.NOT_REACHABLE, bypass: "no page imports them" }),
  P("P22-CONTRACT-ADMISSION", { lane: "WORKSPACE", module: "pcs-scientific-artifact-contract.js", entry: "admitArtifact", input: "DECLARED_DATA (contract)",
    admission: "contract + source layers", output: "admission", visible: "none", calls: [], coverage: COVERAGE.NOT_REACHABLE,
    bypass: "no runtime caller; declared data reaches production only through P02 (CSV / in-text tables)" }),
  P("P23-ANALYSIS-CORE-SPHERE", { lane: "OBSERVATORY", module: "pcs-analysis-core.js", entry: "drawSphere", input: "PCS_ENGINE state",
    admission: "none", output: "canvas: an abstract system-state sphere", visible: "Observatory analysis core panel", calls: [],
    coverage: COVERAGE.OBSERVED, observer: "analysisCore (declared-sources.mjs)",
    bypass: "no — a PCS_INTERNAL emblem of S(t); drawSphere reads no engine or observation state (checked); 3A.1 listed this NOT_OBSERVED" }),
  P("P24-EARTH-LAYERS", { lane: "OBSERVATORY", module: "app.js, owid-geographic-layer.js, geographic-markers.js", entry: "Cesium layers", input: "REMOTE / DECLARED DATA",
    admission: "backend and catalog status", output: "Cesium globe", visible: "Earth view", calls: [], coverage: COVERAGE.OBSERVED, observer: "earth (declared-sources.mjs)",
    bypass: "partial — the static layer config is observed per layer; the backend /api/layers payload only when one is supplied; the runtime is not wired; 3A.1 listed this NOT_OBSERVED" }),
  P("P25-DEEP-SPACE", { lane: "DEEP_SPACE", module: "deep-space.js and its layers, scientific-cartography/, forensic pages", entry: "Deep Space manager",
    input: "DECLARED CATALOG DATA", admission: "catalog manifests", output: "Cesium / canvas", visible: "Deep Space", calls: [], coverage: COVERAGE.OBSERVED, observer: "deepSpace (declared-sources.mjs)",
    bypass: "partial — dataset manifests and the body registry are observed per record; catalogue layer modules only at module level; the Deep Space lane is not modified; 3A.1 listed this NOT_OBSERVED" }),
];

/**
 * Phase 3A.2 classification of every producer (§15). `semantic_classification_required`: the producer's
 * candidates must pass through the semantic gate (PATH A). `declared_contract_required`: they must carry a
 * declared-data record (PATH B). A PCS_INTERNAL producer needs neither — it needs a stated purpose (PATH C).
 */
const S = "SOURCE_TEXT", D = "DECLARED_DATA", I = "PCS_INTERNAL";
const A_ = "PATH_A_SOURCE_TEXT", B_ = "PATH_B_DECLARED_DATA", C_ = "PATH_C_PCS_INTERNAL";
const CLASSIFICATION = {
  "P01-SOURCE-PRIMITIVE": [S, A_, true, false, true],
  "P02-DECLARED-DATA-PRIMITIVE": [D, B_, false, true, true],
  "P03-CANONICAL-PROFILE-3D": [S, A_, true, false, true],
  "P04-S5-STRUCTURAL": [S, A_, true, false, true],
  "P05-S5-DATA": [D, B_, false, true, true],
  "P06-SKETCH-PIPELINE": [S, A_, true, false, true],
  "P07-RESEARCH-GRAPH": [S, A_, false, false, true],
  "P08-PHENOMENON-SCHEMATIC": [S, A_, true, false, true],
  "P09-PHENOMENON-INSPECTOR": [S, A_, true, false, true],
  "P10-BEHAVIOR-MAP": [S, A_, true, false, true],
  "P11-INTEGRATED-MODEL": [S, A_, true, false, true],
  "P12-PHENOMENON-SIGNATURE": [S, A_, true, false, true],
  "P13-FIND-IN-PCS": [D, B_, false, true, true],
  "P14-OBSERVATION-MATCHING": [I, C_, false, false, true],
  "P15-CAPABILITY-LABELS": [I, C_, false, false, true],
  "P16-MATH-INSPECTOR": [S, A_, true, false, true],
  "P17-FORMULA": [S, A_, true, true, false],
  "P18-BUILT-IN-PROFILES": [I, C_, false, false, true],
  "P19-PRIMITIVE-PREVIEWS": [I, C_, false, false, true],
  "P20-LICENSED-FIGURE": [S, A_, true, true, false],
  "P21-KAKEYA-RAIN-VIEWS": [I, C_, false, false, false],
  "P22-CONTRACT-ADMISSION": [D, B_, false, true, false],
  "P23-ANALYSIS-CORE-SPHERE": [I, C_, false, false, true],
  "P24-EARTH-LAYERS": [D, B_, false, true, true],
  "P25-DEEP-SPACE": [D, B_, false, true, true],
};
const STATUS_OF = {
  [COVERAGE.OBSERVED]: SHADOW_STATUS.SHADOW_OBSERVED, [COVERAGE.OBSERVED_UNCLASSIFIED]: SHADOW_STATUS.SHADOW_OBSERVED,
  [COVERAGE.NOT_APPLICABLE]: SHADOW_STATUS.NOT_APPLICABLE, [COVERAGE.NOT_REACHABLE]: SHADOW_STATUS.UNREACHABLE,
};
const OBSERVATION_OF = { "P18-BUILT-IN-PROFILES": OBSERVATION.STATIC_INTERNAL, "P23-ANALYSIS-CORE-SPHERE": OBSERVATION.STATIC_INTERNAL,
  "P24-EARTH-LAYERS": OBSERVATION.STATIC_DECLARATION, "P25-DEEP-SPACE": OBSERVATION.STATIC_DECLARATION };

export const PRODUCERS = deepFreeze(RAW_PRODUCERS.map((p) => {
  const [source_class, admission_path, semantic, declared, visible] = CLASSIFICATION[p.id];
  const shadow_status = STATUS_OF[p.coverage] ?? null;   // NOT_OBSERVED has no 3A.2 status: a test forbids it
  return { ...p, source_class, admission_path, shadow_status,
    observation: shadow_status === SHADOW_STATUS.SHADOW_OBSERVED ? (OBSERVATION_OF[p.id] ?? OBSERVATION.WORKSPACE_GRAPH) : null,
    semantic_classification_required: semantic, declared_contract_required: declared, visible_now: visible };
}));

/**
 * Every field a production graph can carry, and what it is for. A new field
 * must be classified here before the producer test passes.
 */
export const GRAPH_FIELDS = deepFreeze({
  schema_version: "META", artifact: "META", provenance: "META", analysis: "META", productionPipeline: "META",
  nodes: "P07-RESEARCH-GRAPH", edges: "P07-RESEARCH-GRAPH", evidence: "EVIDENCE_STORE",
  profile: "TEXT_PROFILE (research profile panel: artifact type, method — not a representation)",
  mathematicalRepresentation: "P16-MATH-INSPECTOR, P06-SKETCH-PIPELINE",
  numericDatasets: "INPUT to P02 / P05", mathStructures: "INPUT to P04", mathRelations: "INPUT to P04", mathEntities: "INPUT to P04", mathCoverage: "META",
  phenomena: "P08-PHENOMENON-SCHEMATIC, P09-PHENOMENON-INSPECTOR", behaviors: "P10-BEHAVIOR-MAP",
  mathematicalRendererProfile: "P03-CANONICAL-PROFILE-3D", primitiveFigures: "P01-SOURCE-PRIMITIVE, P02-DECLARED-DATA-PRIMITIVE",
  structuralScientificFigures: "P04-S5-STRUCTURAL", dataScientificFigures: "P05-S5-DATA", s5ScientificFigures: "P04 + P05 (concatenation)",
  rendererCapabilities: "P15-CAPABILITY-LABELS", sourceFigures: "META (readiness record; no host reads it)",
  integratedVisualModel: "P11-INTEGRATED-MODEL", phenomenonSignature: "P12-PHENOMENON-SIGNATURE", findInPcs: "P13-FIND-IN-PCS", observationMatching: "P14-OBSERVATION-MATCHING",
  formulaAlignment: "P17-FORMULA", formulaAlignmentSummary: "P17-FORMULA", semanticShadow: "SHADOW (this system; DIAGNOSTIC)",
  representationAdmission: "CANONICAL ADMISSION RESULT (Phase 3B; every covered producer)",
});

/** Every script a production page loads, classified. */
const DEEP = "DEEP_SPACE_LANE", OBS = "OBSERVATORY_LANE", WS = "WORKSPACE";
export const LOADED_SCRIPTS = deepFreeze({
  "./i18n.js": "UI", "./intro-screen.js": "UI", "https://cdn.jsdelivr.net/npm/cesium@1.120.0/Build/Cesium/Cesium.js": "LIBRARY",
  "./moon-lighting.js": OBS, "./geographic-markers.js": OBS, "./mission-imagery-registry.js": OBS, "./celestial-bodies.js": OBS,
  "./deep-space-registry.js": DEEP, "./solar-system-core.js": DEEP, "./data/solar-system/normalized/major-bodies-horizons-de441.js": DEEP,
  "./data/solar-system/normalized/small-bodies-sbdb.js": DEEP, "./data/solar-system/normalized/tno-sbdb.js": DEEP, "./data/solar-system/normalized/comets-sbdb.js": DEEP,
  "./data/solar-system/normalized/interstellar-objects-horizons.js": DEEP, "./data/solar-system/normalized/meteor-showers.js": DEEP,
  "./data/solar-system/normalized/sync-status.js": DEEP, "./deep-space-ephemeris-cache.js": DEEP, "./data/solar-system/normalized/major-bodies-long-horizon.js": DEEP,
  "./solar-system-long-horizon.js": DEEP, "./deep-space-ephemeris.js": DEEP, "./small-body-catalog.js": DEEP, "./tno-catalog.js": DEEP, "./comet-catalog.js": DEEP,
  "./interstellar-objects.js": DEEP, "./astronomical-camera-scale.js": DEEP, "./astronomical-scientific-fidelity.js": DEEP, "./pointer-anchored-navigation.js": DEEP,
  "./unified-object-card.js": DEEP, "./kepler-object-card.js": DEEP, "./roman-observation.js": DEEP, "./nearby-stars.js": DEEP, "./phase3-coordinates.js": DEEP,
  "./milky-way-reference-frame.js": DEEP, "./phase4-coordinates.js": DEEP, "./cosmic-time.js": DEEP, "./milky-way-scientific-model.js": DEEP, "./milky-way-dynamics.js": DEEP,
  "./milky-way-kepler.js": DEEP, "./milky-way-layer.js": DEEP, "./local-group-layer.js": DEEP, "./galaxy-groups-layer.js": DEEP, "./virgo-cluster-layer.js": DEEP,
  "./laniakea-layer.js": DEEP, "./local-cosmic-web-layer.js": DEEP, "./cosmic-web-layer.js": DEEP, "./observable-universe-layer.js": DEEP, "./compact-transient.js": DEEP,
  "./compact-object-spatial.js": DEEP, "./compact-transient-layer.js": DEEP, "./canonical-object-search.js": DEEP, "./deep-space-routing.js": DEEP,
  "./planck-healpix.js": DEEP, "./planck-observation.js": DEEP, "./planck-cosmology.js": DEEP, "./deep-space.js": DEEP,
  "./main-panel-layout.js": "UI", "./history-replay-runtime.js": OBS, "./pcs-geographic-registry.js": OBS, "./owid-data-source.js": OBS, "./owid-geographic-layer.js": OBS,
  "./app.js": OBS, "./pcs-scale-controller.js": "UI", "./pcs-math-structure-bridge.js": `${WS} (input to P04)`, "./research-workspace.js": `${WS} (P07, P16)`,
  "./generic-model-workspace.js": `${WS} (layout helpers)`, "./structure-space.js": `${WS} (P07 structure-space orbit)`, "./visualization-palette.js": "UI",
  "./research-workspace-runtime.js": `${WS} HOST`, "./pcs-papers-models-registry.js": `${WS} (P15 labels)`, "./release-center.js": "UI",
  "./pcs-analysis-core.js": `${OBS} (P23)`, "./pcs-generic-model-space.js": `${WS} HOST`,
});

/**
 * Phase 3B: where each producer's candidates pass the canonical admission boundary before drawing.
 *   pipeline  the admission function in pcs-production-unification.js that decides (semantic-core/pcs-representation-admission.js)
 *   host      the renderer-side guard that refuses anything without an ADMITTED token
 * `gap` names what is not enforced, and why. A test keeps this complete.
 */
export const ADMISSION_ENFORCEMENT = deepFreeze({
  "P01-SOURCE-PRIMITIVE": { cutover: "CUTOVER-1/3", pipeline: "admitSourcePrimitives", host: "pcs-primitive-scene.js isAdmitted()", gap: null },
  "P02-DECLARED-DATA-PRIMITIVE": { cutover: "CUTOVER-7", pipeline: "admitDeclaredFigures", host: "pcs-primitive-scene.js isAdmitted()", gap: null },
  "P03-CANONICAL-PROFILE-3D": { cutover: "CUTOVER-2", pipeline: "admitMathProfile", host: "pcs-generic-model-space.js profile.admission", gap: null },
  "P04-S5-STRUCTURAL": { cutover: "CUTOVER-4", pipeline: "admitStructuralFigures", host: "pcs-structural-scientific-figures-view.js", gap: null },
  "P05-S5-DATA": { cutover: "CUTOVER-7", pipeline: "admitDataFigures", host: "pcs-structural-scientific-figures-view.js", gap: null },
  "P06-SKETCH-PIPELINE": { cutover: "CUTOVER-3", pipeline: "admitSketches", host: "research-workspace-runtime.js renderPipelineFigures", gap: null },
  "P07-RESEARCH-GRAPH": { cutover: "CUTOVER-5", pipeline: "admitComposed (ADM.DOCUMENT_STRUCTURE)", host: null, gap: "document structure; admitted by rule, no per-node token" },
  "P08-PHENOMENON-SCHEMATIC": { cutover: "CUTOVER-5", pipeline: "admitPhenomena", host: "research-workspace-runtime.js phenomenonDisplayProfile (no FIELD fallback)", gap: null },
  "P09-PHENOMENON-INSPECTOR": { cutover: "CUTOVER-5", pipeline: "admitPhenomena", host: "reads the admitted graph.phenomena", gap: null },
  "P10-BEHAVIOR-MAP": { cutover: "CUTOVER-5", pipeline: "admitBehaviors (inherited)", host: "reads the admitted graph.behaviors", gap: null },
  "P11-INTEGRATED-MODEL": { cutover: "CUTOVER-5", pipeline: "composed from admitted inputs only", host: "reads the admitted model", gap: null },
  "P12-PHENOMENON-SIGNATURE": { cutover: "CUTOVER-5", pipeline: "composed from admitted phenomena", host: "reads the admitted signature", gap: null },
  "P13-FIND-IN-PCS": { cutover: "CUTOVER-7", pipeline: "admitComposed (PATH B)", host: "reads the admitted search", gap: null },
  "P14-OBSERVATION-MATCHING": { cutover: "CUTOVER-7", pipeline: "admitComposed (PATH C)", host: "reads the admitted record", gap: null },
  "P15-CAPABILITY-LABELS": { cutover: "CUTOVER-7", pipeline: "routed from the admitted graph (PATH C)", host: null, gap: null },
  "P16-MATH-INSPECTOR": { cutover: "CUTOVER-5", pipeline: "admitComposed (TERM_LIST)", host: "pcs-generic-model-space.js ADMISSION row", gap: "lists analyser terms (it draws nothing); the admission result is shown beside them" },
  "P17-FORMULA": { cutover: "CUTOVER-6", pipeline: "admitComposed (DENIED: NO_ADMISSION_PATH)", host: null, gap: "no visible path exists" },
  "P18-BUILT-IN-PROFILES": { cutover: "CUTOVER-7", pipeline: null, host: "pcs-generic-model-space.js labels PCS_INTERNAL", gap: "PATH C: author-built demo, labelled; no source identity is involved" },
  "P19-PRIMITIVE-PREVIEWS": { cutover: null, pipeline: null, host: null, gap: "NOT_APPLICABLE" },
  "P20-LICENSED-FIGURE": { cutover: null, pipeline: null, host: null, gap: "UNREACHABLE; must get an envelope before being wired" },
  "P21-KAKEYA-RAIN-VIEWS": { cutover: null, pipeline: null, host: null, gap: "UNREACHABLE" },
  "P22-CONTRACT-ADMISSION": { cutover: null, pipeline: null, host: null, gap: "UNREACHABLE" },
  "P23-ANALYSIS-CORE-SPHERE": { cutover: "CUTOVER-7", pipeline: null, host: "index.html data-source-class=PCS_INTERNAL", gap: "PATH C: labelled PCS_INTERNAL; drawSphere reads no source" },
  "P24-EARTH-LAYERS": { cutover: "CUTOVER-7", pipeline: null, host: null, gap: "declared data observed statically (declared-sources.mjs); the Earth runtime is not gated — unresolved, reported" },
  "P25-DEEP-SPACE": { cutover: "CUTOVER-7", pipeline: null, host: null, gap: "declared data observed statically; the Deep Space runtime is not gated (lane not modified) — unresolved, reported" },
});

