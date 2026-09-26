/**
 * PCS production S3-S5 unification.
 *
 * This is the only production adapter between an uploaded artifact and the
 * S3/S4/S5 records stored on its authoritative research graph. Demo fixtures
 * never enter this module.
 */
import {
  buildPhenomenonProfilesV2,
  PHENOMENON_FAMILY,
} from "./pcs-phenomenon-profile.js";
import { buildDynamicBehaviorProfilesV1 } from "./pcs-dynamic-behavior-profile.js";
import {
  DIM_STATUS,
  OBJECT_TYPE,
  RENDERER_CAPABILITY,
  SPACE_TYPE,
  makeDimension,
  makeMathObject,
  makeProfile,
} from "./pcs-math-profile.js";
import { buildIntegratedVisualModelV1 } from "./pcs-integrated-visual-model.js";
import { buildPhenomenonSignatureV1 } from "./pcs-phenomenon-signature.js";
import { findInPcsV1 } from "./pcs-find-in-pcs.js";
import { buildObservationMatchingV1 } from "./pcs-observation-matching.js";
import { buildDataScientificFiguresV1, buildStructuralScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";
import { extractSourceNumericDatasets } from "./pcs-source-numeric-data.js?v=source-section-offset-v1";
import { bindPointClouds, mergeBindings } from "./pcs-point-cloud-binding.js?v=ordered-curve-v1";
// Kept only for the staged cutover census (cutoverCheckpoint 0): the pre-cutover text binder.
import { bindSourcePrimitives } from "./pcs-primitive-source-binding.js?v=dimension-model-v1";
// Phase 3B: the canonical representation admission boundary. The legacy text binder
// (pcs-primitive-source-binding.js) no longer decides what is drawn.
import {
  analyseSemantics, admitSourcePrimitives, admitDeclaredFigures, admitMathProfile, admitSketches, admitStructuralFigures,
  admitDataFigures, admitPhenomena, admitBehaviors, admitComposed, assembleAdmission, legacyPass,
} from "./semantic-core/pcs-representation-admission.js?v=authority-cutover-3b";

// v3: the graph also carries primitiveFigures. Graphs stored under an older
// version are rebuilt on load, so a paper analysed before binding existed
// gains its primitives instead of being shown without them.
// v5 (Phase 3B): every covered representation candidate passes the canonical admission boundary;
// graph.representationAdmission is the authoritative record. Stored v4 graphs are rebuilt from their artifact.
export const PRODUCTION_PIPELINE_VERSION = "pcs-production-s3-s5-v5";
export const RENDERER_REGISTRY_VERSION = "pcs-renderer-registry-v1";

export const CAPABILITY_STATUS = Object.freeze({
  AVAILABLE: "AVAILABLE",
  CANONICAL: "CANONICAL",
  PROTOTYPE: "PROTOTYPE",
  NOT_RENDERABLE_FROM_SOURCE: "NOT_RENDERABLE_FROM_SOURCE",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
});

export const RENDERER_REGISTRY = Object.freeze({
  STRUCTURE: Object.freeze({ family: "STRUCTURE", renderer: "RESEARCH_GRAPH", implementation: "AVAILABLE" }),
  SPHERE: Object.freeze({ family: "MATHEMATICAL", renderer: "SPHERE", implementation: "AVAILABLE" }),
  COORDINATE_SPACE: Object.freeze({ family: "MATHEMATICAL", renderer: "COORDINATE_SPACE", implementation: "AVAILABLE" }),
  STATE_SPACE: Object.freeze({ family: "MATHEMATICAL", renderer: "STATE_SPACE", implementation: "AVAILABLE" }),
  PHASE_SPACE: Object.freeze({ family: "MATHEMATICAL", renderer: "PHASE_SPACE", implementation: "AVAILABLE" }),
  PARAMETER_SPACE: Object.freeze({ family: "MATHEMATICAL", renderer: "PARAMETER_SPACE", implementation: "AVAILABLE" }),
  TRAJECTORY_ORBIT: Object.freeze({ family: "MATHEMATICAL", renderer: "TRAJECTORY_ORBIT", implementation: "PROTOTYPE" }),
  FIELD: Object.freeze({ family: "PHENOMENON", renderer: "FIELD", implementation: "PROTOTYPE" }),
  VECTOR_FIELD: Object.freeze({ family: "PHENOMENON", renderer: "VECTOR_FIELD", implementation: "PROTOTYPE" }),
  FLOW: Object.freeze({ family: "PHENOMENON", renderer: "FLOW", implementation: "PROTOTYPE" }),
  WAVE_OSCILLATION: Object.freeze({ family: "PHENOMENON", renderer: "WAVE_OSCILLATION", implementation: "PROTOTYPE" }),
  SURFACE_MANIFOLD: Object.freeze({ family: "PHENOMENON", renderer: "SURFACE_MANIFOLD", implementation: "PROTOTYPE" }),
  LAYER_CROSS_SECTION: Object.freeze({ family: "PHENOMENON", renderer: "LAYER_CROSS_SECTION", implementation: "PROTOTYPE" }),
  TRANSITION: Object.freeze({ family: "PHENOMENON", renderer: "TRANSITION", implementation: "PROTOTYPE" }),
  DIFFUSION: Object.freeze({ family: "PHENOMENON", renderer: "DIFFUSION", implementation: "NOT_IMPLEMENTED" }),
  DISTRIBUTION: Object.freeze({ family: "MATHEMATICAL", renderer: "DISTRIBUTION", implementation: "NOT_IMPLEMENTED" }),
  FUNCTION: Object.freeze({ family: "MATHEMATICAL", renderer: "FUNCTION", implementation: "AVAILABLE" }),
  MATRIX: Object.freeze({ family: "MATHEMATICAL", renderer: "MATRIX", implementation: "AVAILABLE" }),
  MATHEMATICAL_PLANE: Object.freeze({ family: "MATHEMATICAL", renderer: "MATHEMATICAL_PLANE", implementation: "AVAILABLE" }),
  ITERATION_SYSTEM: Object.freeze({ family: "MATHEMATICAL", renderer: "ITERATION_SYSTEM", implementation: "AVAILABLE" }),
});

function stableId(prefix, value) {
  let hash = 2166136261;
  const input = `${prefix}:${value}`;
  for (let i = 0; i < input.length; i += 1) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

function normalized(value) { return String(value || "").replace(/\s+/g, " ").trim(); }

function sourceProbes(snippet) {
  const words = normalized(snippet).replace(/[“”"'…]+/g, " ").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const probes = [];
  for (const size of [10, 8, 6, 4, 3]) {
    for (let index = 0; index + size <= words.length; index += 1) {
      const probe = words.slice(index, index + size).join(" ");
      if (probe.length >= (size === 3 ? 16 : 24)) probes.push(probe);
    }
  }
  return probes;
}

function pageForSnippet(artifact, snippet) {
  const probes = sourceProbes(snippet);
  if (!probes.length || !Array.isArray(artifact.pages)) return null;
  const page = artifact.pages.find((entry) => {
    const source = normalized(entry.text).replace(/[“”"'…]+/g, " ").replace(/\s+/g, " ");
    return probes.some((probe) => source.includes(probe));
  });
  return page?.page || null;
}

function sectionForSnippet(artifact, snippet) {
  const probes = sourceProbes(snippet);
  if (!probes.length) return null;
  const section = (artifact.sections || []).find((entry) => {
    const source = normalized(`${entry.title || ""} ${entry.text || ""}`).replace(/[“”"'…]+/g, " ").replace(/\s+/g, " ");
    return probes.some((probe) => source.includes(probe));
  });
  return section?.title || null;
}

function evidenceIdForRef(graph, artifact, ref) {
  const snippet = normalized(ref);
  if (!snippet) return null;
  const existing = graph.evidence.find((entry) => {
    const source = normalized(entry.originalText || entry.equation);
    // Never let a one-character variable/equation record (for example "b")
    // capture a semantic source excerpt merely because it is a substring.
    return source.length >= 24 && snippet.length >= 24 && (source.includes(snippet) || snippet.includes(source));
  });
  if (existing) return existing.id;
  const id = stableId("evidence", `${artifact.id}:production-semantic:${snippet}`);
  if (!graph.evidence.some((entry) => entry.id === id)) {
    graph.evidence.push({
      id,
      artifactId: artifact.id,
      sourceUrl: artifact.url || null,
      page: pageForSnippet(artifact, snippet),
      section: sectionForSnippet(artifact, snippet),
      paragraph: null,
      equation: null,
      originalText: snippet,
      detectionMethod: "TERM_MATCH",
      status: "SOURCE_DESCRIBED",
    });
  }
  return id;
}

function resolveRefs(graph, artifact, refs) {
  return [...new Set((refs || []).map((ref) => evidenceIdForRef(graph, artifact, ref)).filter(Boolean))];
}

function productionField(field, graph, artifact) {
  if (!field || typeof field !== "object" || Array.isArray(field)) return field;
  const evidenceIds = resolveRefs(graph, artifact, [field.evidenceRef]);
  const mapped = { ...field, evidenceIds };
  delete mapped.evidenceRef;
  return mapped;
}

function finalizePhenomenon(profile, graph, artifact) {
  const mapped = { ...profile };
  const fieldNames = ["phenomenon_family", "phenomenon_type", "carrier_type", "spatial_domain", "geometry", "field_type", "flow_type", "boundary_type", "scale", "temporal_requirement", "state_transition", "representation_status", "source_status", "data_requirement"];
  fieldNames.forEach((name) => { if (mapped[name]) mapped[name] = productionField(mapped[name], graph, artifact); });
  mapped.quantities = (profile.quantities || []).map((entry) => productionField(entry, graph, artifact));
  mapped.observable_variables = (profile.observable_variables || []).map((entry) => productionField(entry, graph, artifact));
  mapped.renderer_requirements = (profile.renderer_requirements || []).map((entry) => productionField(entry, graph, artifact));
  mapped.evidenceIds = resolveRefs(graph, artifact, [
    ...(profile.evidence_refs || []),
    ...fieldNames.map((name) => profile[name]?.evidenceRef),
    ...(profile.quantities || []).map((entry) => entry.evidenceRef),
    ...(profile.observable_variables || []).map((entry) => entry.evidenceRef),
  ]);
  delete mapped.evidence_refs;
  return mapped;
}

function finalizeBehavior(profile, graph, artifact) {
  const mapped = { ...profile };
  const fieldNames = ["behavior_family", "behavior_type", "dynamic_domain", "directionality", "periodicity", "convergence_target", "state_transition", "driver", "source_status"];
  fieldNames.forEach((name) => { if (mapped[name]) mapped[name] = productionField(mapped[name], graph, artifact); });
  mapped.observable_requirements = (profile.observable_requirements || []).map((entry) => productionField(entry, graph, artifact));
  mapped.evidenceIds = resolveRefs(graph, artifact, [
    ...(profile.evidence_refs || []),
    ...fieldNames.map((name) => profile[name]?.evidenceRef),
  ]);
  delete mapped.evidence_refs;
  return mapped;
}

function valueSet(entries) { return new Set((entries || []).map((entry) => String(entry.value || "").toUpperCase())); }
function firstEvidence(entries, value) { return (entries || []).find((entry) => entry.value === value)?.evidenceIds?.[0] || null; }

function explicitDimensionCount(math) {
  const raw = String(math?.dimensionality?.value || "");
  const match = raw.match(/(?:^|\b)([2-9])(?:D|[- ]DIMENSIONAL)(?:\b|$)/i);
  return match ? Number(match[1]) : 0;
}

/** Convert production mathematical semantics without inventing dimensions/data. */
export function adaptProductionMathematicalRepresentation(math, artifact) {
  const objects = valueSet(math?.mathematical_objects);
  const spaces = valueSet(math?.spaces);
  const count = explicitDimensionCount(math);
  const adaptedObjects = [];
  const addObject = (type, label, evidenceId, representationType, sourceStatus = DIM_STATUS.SOURCE_DEFINED) => {
    if (adaptedObjects.some((entry) => entry.type === type)) return;
    adaptedObjects.push(makeMathObject({ type, label, evidenceRef: evidenceId || "UNKNOWN", representationType, sourceStatus }));
  };
  if (objects.has("SPHERE")) addObject(OBJECT_TYPE.SPHERE, "Canonical unit sphere", firstEvidence(math.mathematical_objects, "SPHERE"), "CANONICAL MATHEMATICAL REPRESENTATION", DIM_STATUS.CANONICAL);
  if (objects.has("BALL")) addObject(OBJECT_TYPE.BALL, "Canonical unit ball", firstEvidence(math.mathematical_objects, "BALL"), "CANONICAL MATHEMATICAL REPRESENTATION", DIM_STATUS.CANONICAL);
  if (objects.has("SURFACE")) addObject(OBJECT_TYPE.SURFACE, "Source-described surface", firstEvidence(math.mathematical_objects, "SURFACE"), "SOURCE_DESCRIBED");
  if (objects.has("MANIFOLD") || spaces.has("MANIFOLD_SPACE")) addObject(OBJECT_TYPE.MANIFOLD, "Source-described manifold", firstEvidence(math.mathematical_objects, "MANIFOLD"), "SOURCE_DESCRIBED");
  if (objects.has("FUNCTION") || (math?.equations || []).length) addObject(OBJECT_TYPE.FUNCTION, "Source-defined function / equation system", firstEvidence(math.mathematical_objects, "FUNCTION") || math?.equations?.[0]?.evidenceIds?.[0], "STRUCTURAL_RENDER");
  if (objects.has("MATRIX")) addObject(OBJECT_TYPE.MATRIX, "Source-defined matrix / operator structure", firstEvidence(math.mathematical_objects, "MATRIX"), "STRUCTURAL_RENDER");
  if (objects.has("PLANE") || spaces.has("REAL_PLANE") || spaces.has("COMPLEX_PLANE")) addObject(OBJECT_TYPE.MATHEMATICAL_PLANE, "Source-defined mathematical plane", firstEvidence(math.mathematical_objects, "PLANE") || firstEvidence(math.spaces, "REAL_PLANE") || firstEvidence(math.spaces, "COMPLEX_PLANE"), "STRUCTURAL_RENDER");
  if (spaces.has("PHASE_SPACE") || spaces.has("STATE_SPACE")) addObject(OBJECT_TYPE.PHASE_SPACE, "Source-defined state / phase space", firstEvidence(math.spaces, "PHASE_SPACE") || firstEvidence(math.spaces, "STATE_SPACE"), "STRUCTURAL_RENDER");
  if (count === 3 && (spaces.has("REAL_SPACE") || spaces.has("EUCLIDEAN_SPACE"))) addObject(OBJECT_TYPE.COORDINATE_SPACE_3D, "Canonical 3D coordinate space", math.dimensionality?.evidenceIds?.[0], "CANONICAL MATHEMATICAL REPRESENTATION", DIM_STATUS.CANONICAL);
  if (count === 3 && spaces.has("STATE_SPACE")) addObject(OBJECT_TYPE.STATE_SPACE_3D, "3D state space", math.dimensionality?.evidenceIds?.[0], "SOURCE_DESCRIBED");
  if (count === 3 && spaces.has("PARAMETER_SPACE")) addObject(OBJECT_TYPE.PARAMETER_SPACE_3D, "3D parameter space", math.dimensionality?.evidenceIds?.[0], "SOURCE_DESCRIBED");

  // Numeric dimensionality alone does not identify axes. Only canonical 3D
  // objects may use canonical x/y/z; source-defined nD axes remain unavailable.
  const canonical3D = adaptedObjects.some((entry) => entry.sourceStatus === DIM_STATUS.CANONICAL && [OBJECT_TYPE.SPHERE, OBJECT_TYPE.COORDINATE_SPACE_3D].includes(entry.type));
  const dimensions = canonical3D ? ["x", "y", "z"].map((symbol, index) => makeDimension({
    id: `${artifact.id}-canonical-${symbol}`, index, symbol, label: symbol.toUpperCase(), meaning: "CANONICAL AXIS", unit: "UNKNOWN", domain: "ℝ", evidenceRef: math.evidenceIds?.[0] || "CANONICAL", sourceStatus: DIM_STATUS.CANONICAL,
  })) : [];
  const spacesOut = [];
  if (spaces.has("STATE_SPACE")) spacesOut.push({ type: SPACE_TYPE.STATE_SPACE, label: "STATE SPACE", dim: count || null });
  if (spaces.has("PHASE_SPACE")) spacesOut.push({ type: SPACE_TYPE.PHASE_SPACE, label: "PHASE SPACE", dim: count || null });
  if (spaces.has("PARAMETER_SPACE")) spacesOut.push({ type: SPACE_TYPE.PARAMETER_SPACE, label: "PARAMETER SPACE", dim: count || null });
  if (spaces.has("REAL_SPACE") || spaces.has("EUCLIDEAN_SPACE")) spacesOut.push({ type: SPACE_TYPE.EUCLIDEAN, label: "EUCLIDEAN SPACE", dim: count || null });
  const hasStructuralRender = adaptedObjects.some((entry) => [OBJECT_TYPE.FUNCTION, OBJECT_TYPE.MATRIX, OBJECT_TYPE.MATHEMATICAL_PLANE, OBJECT_TYPE.PHASE_SPACE].includes(entry.type));
  const insufficient = dimensions.length >= 3 || hasStructuralRender ? null : `${count || "n"}D MATHEMATICAL STRUCTURE DETECTED\nNOT RENDERABLE FROM SOURCE\nNo explicit geometric or structural representation available.`;
  const rendererCapability = {};
  adaptedObjects.forEach((entry) => {
    rendererCapability[entry.type] = entry.type === OBJECT_TYPE.SPHERE && entry.sourceStatus === DIM_STATUS.CANONICAL
      ? "CANONICAL"
      : [OBJECT_TYPE.FUNCTION, OBJECT_TYPE.MATRIX, OBJECT_TYPE.MATHEMATICAL_PLANE, OBJECT_TYPE.PHASE_SPACE].includes(entry.type)
        ? RENDERER_CAPABILITY.AVAILABLE
        : RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE;
  });
  return makeProfile({
    id: artifact.id,
    label: artifact.title || artifact.id,
    geometry: { dimensionality: count, spaces: spacesOut, topology: profileValue(math?.topology) },
    dimensions,
    objects: adaptedObjects,
    quantities: {},
    dynamics: { hasTrajectories: false, hasVectorField: false, hasTimeEvolution: false },
    transformations: [],
    rendererCapability,
    evidenceRefs: math?.evidenceIds || [],
    insufficientDataMessage: insufficient,
  });
}

function profileValue(value) {
  if (Array.isArray(value)) return value.map((entry) => entry.value).filter(Boolean).join(" / ") || "UNKNOWN";
  return value?.value || value || "UNKNOWN";
}

function hasRequiredSourceData(requirement, math) {
  const required = requirement.requiredInputs || requirement.required_inputs || [];
  if (!required.length) return true;
  const coordinates = (math.coordinates || []).some((entry) => entry.value && entry.value !== "UNKNOWN");
  const quantities = (math.quantities || []).length > 0;
  return required.every((input) => {
    const value = String(input).toLowerCase();
    if (/coordinate|position|vector|sample|mesh|scalar value|amplitude|phase/.test(value)) return coordinates;
    if (/quantity|value/.test(value)) return quantities;
    return false;
  });
}

function datasetsForRenderer(graph, renderer) {
  const accepted = {
    VECTOR_FIELD: ["VECTOR_FIELD_SAMPLES"], FIELD: ["SCALAR_FIELD_SAMPLES", "VECTOR_FIELD_SAMPLES"],
    SCALAR_FIELD: ["SCALAR_FIELD_SAMPLES"], FLOW: ["VECTOR_FIELD_SAMPLES", "TRAJECTORY"],
    WAVE_OSCILLATION: ["TIME_SERIES", "XY_SERIES"], TRAJECTORY_ORBIT: ["TRAJECTORY", "XYZ_SERIES"],
    STATE_SPACE: ["STATE_SPACE_SAMPLES"], PHASE_SPACE: ["STATE_SPACE_SAMPLES"],
    PARAMETER_SPACE: ["PARAMETER_SPACE_SAMPLES"], FUNCTION: ["TIME_SERIES", "XY_SERIES"],
    MATRIX: ["MATRIX"], ITERATION_SYSTEM: ["XY_SERIES", "TABULAR_NUMERIC_DATA"],
  }[renderer] || [];
  return (graph.numericDatasets || []).filter((dataset) => dataset.source_status === "SOURCE_DEFINED" && accepted.includes(dataset.dataset_type));
}

export function routeRendererCapabilities(graph, rendererProfile) {
  const records = [{ component_id: graph.artifact.id, renderer: "RESEARCH_GRAPH", family: "STRUCTURE", status: CAPABILITY_STATUS.AVAILABLE, requiredInputs: ["graph.nodes", "graph.edges"], evidenceIds: [] }];
  rendererProfile.objects.forEach((object, index) => {
    const objectCapability = rendererProfile.rendererCapability[object.type];
    const canonical = object.sourceStatus === DIM_STATUS.CANONICAL && objectCapability === "CANONICAL";
    const structural = object.representationType === "STRUCTURAL_RENDER" && objectCapability === RENDERER_CAPABILITY.AVAILABLE;
    records.push({
      component_id: `${graph.artifact.id}-math-${index}`,
      renderer: object.type,
      family: "MATHEMATICAL",
      status: canonical ? CAPABILITY_STATUS.CANONICAL : structural ? CAPABILITY_STATUS.AVAILABLE : objectCapability === RENDERER_CAPABILITY.NOT_IMPLEMENTED ? CAPABILITY_STATUS.NOT_IMPLEMENTED : CAPABILITY_STATUS.NOT_RENDERABLE_FROM_SOURCE,
      render_status: structural ? "STRUCTURAL_RENDER" : canonical ? "CANONICAL" : "UNAVAILABLE",
      requiredInputs: canonical ? ["canonical object identity"] : structural ? ["source equations/variables/evidence"] : ["source coordinates/function/structured model data"],
      evidenceIds: object.evidenceRef && object.evidenceRef !== "UNKNOWN" ? [object.evidenceRef] : [],
    });
  });
  (graph.phenomena || []).forEach((profile) => {
    (profile.renderer_requirements || []).forEach((requirement, index) => {
      const renderer = requirement.renderer || requirement.type || "NOT_APPLICABLE";
      const registry = RENDERER_REGISTRY[renderer];
      const sourceDatasets = datasetsForRenderer(graph, renderer);
      let status = CAPABILITY_STATUS.NOT_IMPLEMENTED;
      if (sourceDatasets.length) status = CAPABILITY_STATUS.AVAILABLE;
      else if (registry?.implementation === "PROTOTYPE") status = hasRequiredSourceData(requirement, graph.mathematicalRepresentation) ? CAPABILITY_STATUS.PROTOTYPE : CAPABILITY_STATUS.NOT_RENDERABLE_FROM_SOURCE;
      else if (registry?.implementation === "AVAILABLE") status = hasRequiredSourceData(requirement, graph.mathematicalRepresentation) ? CAPABILITY_STATUS.AVAILABLE : CAPABILITY_STATUS.NOT_RENDERABLE_FROM_SOURCE;
      records.push({ component_id: `${profile.phenomenon_id}-renderer-${index}`, source_phenomenon_id: profile.phenomenon_id, renderer, family: registry?.family || "PHENOMENON", status, render_status: sourceDatasets.length ? "DATA_RENDER" : undefined, dataset_ids: sourceDatasets.map((dataset) => dataset.dataset_id), requiredInputs: requirement.requiredInputs || [], optionalInputs: requirement.optionalInputs || [], evidenceIds: [...new Set([...(profile.evidenceIds || []), ...sourceDatasets.map((dataset) => dataset.source_evidence_id)])] });
    });
  });
  // Primitives the source states with their parameters: drawn by the 3D
  // primitive renderers, or refused with the binding's reason.
  (graph.primitiveFigures?.figures || []).forEach((figure) => {
    const drawn = figure.status !== "UNBOUND";
    records.push({
      component_id: `${graph.artifact.id}-${figure.id}`,
      renderer: `PRIMITIVE_${figure.primitive}`,
      family: "MATHEMATICAL",
      status: drawn ? CAPABILITY_STATUS.AVAILABLE : CAPABILITY_STATUS.NOT_RENDERABLE_FROM_SOURCE,
      render_status: drawn ? figure.status : "UNAVAILABLE",
      reason: figure.reason || null,
      requiredInputs: ["shape named in the source", "every parameter stated in the source"],
      evidenceIds: [],
    });
  });
  (graph.numericDatasets || []).filter((dataset) => dataset.source_status === "SOURCE_DEFINED").forEach((dataset) => {
    records.push({ component_id: `${graph.artifact.id}-dataset-${dataset.dataset_id}`, renderer: dataset.dataset_type, family: "SOURCE_DATA", status: CAPABILITY_STATUS.AVAILABLE, render_status: "DATA_RENDER", dataset_ids: [dataset.dataset_id], requiredInputs: ["source numeric values", "source provenance"], evidenceIds: [dataset.source_evidence_id] });
  });
  return { schema_version: RENDERER_REGISTRY_VERSION, artifact_id: graph.artifact.id, records };
}

/**
 * Run exactly once from the normal production analysis pass.
 *
 * `cutoverCheckpoint` is TEST-ONLY (the staged Phase 3B census): 0 reproduces the pre-cutover pipeline,
 * n applies CUTOVER-1 … CUTOVER-n. Production never passes it and always runs every cutover; a test checks
 * that the runtime does not pass it.
 */
export function buildUnifiedProductionGraph(artifact, buildBaseGraph, { cutoverCheckpoint = 7 } = {}) {
  const stage = cutoverCheckpoint;
  if (!artifact || typeof buildBaseGraph !== "function") throw new TypeError("artifact and buildBaseGraph are required");
  artifact.numericDatasets = extractSourceNumericDatasets(artifact);
  const graph = buildBaseGraph(artifact);
  const sourceText = artifact.text != null ? artifact.text : typeof artifact.rawData === "string" ? artifact.rawData : "";
  // PATH A: one semantic decision per referent, for every producer below.
  const gate = analyseSemantics(sourceText);
  const entries = [];
  // CUTOVER-2: the profile the renderer receives holds only admitted canonical objects (no S^3 fallthrough).
  const preliminaryMath = adaptProductionMathematicalRepresentation(graph.mathematicalRepresentation, artifact);
  const math = stage >= 2 ? admitMathProfile(preliminaryMath, gate)
    : { profile: { ...preliminaryMath, admission: { status: "ADMITTED", entry_id: "LEGACY" } }, entries: [] };
  entries.push(...math.entries);
  const admittedMath = math.profile;
  // CUTOVER-5: phenomena are admitted before anything is composed from them; behaviors inherit.
  const rawPhenomena = buildPhenomenonProfilesV2(artifact, admittedMath);
  const finalPhenomena = rawPhenomena.map((profile) => finalizePhenomenon(profile, graph, artifact));
  const phenomena = stage >= 5 ? admitPhenomena(finalPhenomena, graph)
    : (({ items, entries: e }) => ({ phenomena: items.map((p) => ({ ...p, schematic_renderer: undefined })), entries: e }))(legacyPass(finalPhenomena, "P08-PHENOMENON-SCHEMATIC", "CUTOVER-5", (p) => p.phenomenon_id));
  entries.push(...phenomena.entries);
  graph.phenomena = phenomena.phenomena;
  const rawBehaviors = buildDynamicBehaviorProfilesV1(artifact, rawPhenomena);
  const finalBehaviors = rawBehaviors.map((profile) => finalizeBehavior(profile, graph, artifact));
  const behaviors = stage >= 5 ? admitBehaviors(finalBehaviors, phenomena.entries) : { behaviors: finalBehaviors, entries: [] };
  entries.push(...behaviors.entries);
  graph.behaviors = behaviors.behaviors;
  graph.mathematicalRendererProfile = admittedMath;
  // CUTOVER-1 / CUTOVER-3: shapes named in the text, from the semantic gate; point clouds from the uploaded CSV
  // or from tables whose columns name coordinates, through PATH B.
  let text;
  if (stage >= 1) {
    text = admitSourcePrimitives(gate, sourceText);
    // Before CUTOVER-3, a REPRESENTATION_BIND is not yet an admission path: shown as not admitted.
    if (stage < 3) text = { ...text, figures: text.figures.map((f) => (f.admission.binding === "REPRESENTATION" ? { ...f, status: "UNBOUND", reason: "CUTOVER_3_NOT_APPLIED", admission: { ...f.admission, status: "DENIED" } } : f)) };
  } else {
    const legacy = legacyPass(bindSourcePrimitives(sourceText).figures, "P01-SOURCE-PRIMITIVE", "CUTOVER-1");
    text = { figures: legacy.items, entries: legacy.entries };
  }
  const clouds = bindPointClouds(artifact, artifact.numericDatasets);
  const declared = stage >= 7 ? admitDeclaredFigures(clouds, artifact)
    : (({ items, entries: e }) => ({ figures: items, entries: e }))(legacyPass(clouds, "P02-DECLARED-DATA-PRIMITIVE", "CUTOVER-7"));
  entries.push(...text.entries, ...declared.entries);
  const merged = mergeBindings({ schema_version: "pcs-primitive-admission-v1", figures: text.figures }, declared.figures);
  graph.primitiveFigures = Object.freeze({ ...merged, counts: Object.freeze({
    bound: merged.figures.filter((f) => f.status !== "UNBOUND" && f.admission?.status === "ADMITTED").length,
    unbound: merged.figures.filter((f) => !(f.status !== "UNBOUND" && f.admission?.status === "ADMITTED")).length,
  }) });
  // CUTOVER-4 (S5 structural, PATH A) and CUTOVER-7 (S5 data, PATH B).
  const rawStructural = buildStructuralScientificFiguresV1(graph), rawData = buildDataScientificFiguresV1(graph);
  const structural = stage >= 4 ? admitStructuralFigures(rawStructural) : { figures: rawStructural, entries: [] };
  const data = stage >= 7 ? admitDataFigures(rawData) : { figures: rawData, entries: [] };
  entries.push(...structural.entries, ...data.entries);
  graph.structuralScientificFigures = Object.freeze(structural.figures);
  graph.dataScientificFigures = Object.freeze(data.figures);
  // CUTOVER-3: the sketch panel draws only terms a registered representation rule admits.
  const sketches = stage >= 3 ? admitSketches(graph.mathematicalRepresentation, gate) : { map: null, entries: [] };
  entries.push(...sketches.entries);
  graph.s5ScientificFigures = Object.freeze([...graph.structuralScientificFigures, ...graph.dataScientificFigures]);
  graph.rendererCapabilities = routeRendererCapabilities(graph, admittedMath);
  graph.sourceFigures = { schema_version: "pcs-source-figure-readiness-v1", artifact_id: artifact.id, status: graph.dataScientificFigures.length ? "DATA_RENDER_AVAILABLE" : "NOT_EXTRACTED", figures: graph.dataScientificFigures };
  graph.integratedVisualModel = buildIntegratedVisualModelV1(graph);
  graph.phenomenonSignature = buildPhenomenonSignatureV1(graph);
  graph.findInPcs = findInPcsV1(graph.phenomenonSignature);
  graph.observationMatching = buildObservationMatchingV1({ signature:graph.phenomenonSignature, search:graph.findInPcs, candidate:graph.findInPcs.candidates[0] || null });
  entries.push(...admitComposed(graph).filter((e) => stage >= 7 || !["P13-FIND-IN-PCS", "P14-OBSERVATION-MATCHING", "P15-CAPABILITY-LABELS"].includes(e.producer_id))
    .filter((e) => stage >= 6 || e.producer_id !== "P17-FORMULA"));
  graph.representationAdmission = assembleAdmission({ gate, entries, sketches: sketches.map, checkpoint: stage });
  graph.productionPipeline = { schema_version: PRODUCTION_PIPELINE_VERSION, s3Runs: 1, s4Runs: 1, s5AdapterRuns: 1, externalAiCalls: 0 };
  graph.provenance.detectorVersion = PRODUCTION_PIPELINE_VERSION;
  return graph;
}

if (typeof window !== "undefined") {
  window.PCSProductionUnification = Object.freeze({
    PRODUCTION_PIPELINE_VERSION,
    RENDERER_REGISTRY,
    adaptProductionMathematicalRepresentation,
    routeRendererCapabilities,
    buildUnifiedProductionGraph,
  });
}
