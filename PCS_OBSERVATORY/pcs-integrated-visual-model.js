/** PCS S6 — evidence-linked Integrated Visual Model V1. */
export const INTEGRATED_MODEL_SCHEMA = "pcs-integrated-visual-model-v1";

export const VISUAL_SOURCE = Object.freeze({
  SOURCE_FIGURE: "SOURCE_FIGURE", SOURCE_DATA: "SOURCE_DATA",
  SOURCE_DEFINED_GEOMETRY: "SOURCE_DEFINED_GEOMETRY", MODEL_DERIVED: "MODEL_DERIVED",
  CANONICAL_SCIENTIFIC_REPRESENTATION: "CANONICAL_SCIENTIFIC_REPRESENTATION",
  PCS_RENDERER: "PCS_RENDERER", LICENSED_EXTERNAL_SCIENTIFIC_ASSET: "LICENSED_EXTERNAL_SCIENTIFIC_ASSET",
  CONCEPTUAL_SCHEMATIC: "CONCEPTUAL_SCHEMATIC", UNAVAILABLE: "UNAVAILABLE",
});

const UNAVAILABLE_FAMILIES = new Set(["UNKNOWN", "PHENOMENON_UNAVAILABLE"]);
const DYNAMIC_FAMILIES = new Set(["ITERATION", "CONVERGENCE", "DIVERGENCE", "TRANSITION", "OSCILLATION", "PROPAGATION", "DIFFUSION", "DEFORMATION", "ROTATION", "ACCUMULATION", "DISSIPATION", "FLUCTUATION", "COUPLED_EVOLUTION"]);

function unique(values) { return [...new Set((values || []).filter(Boolean))]; }
function fieldValue(field) { return field?.value || "UNKNOWN"; }
function evidenceNodes(graph, evidenceIds) {
  const ids = new Set(evidenceIds || []);
  const direct = graph.nodes.filter((node) => (node.evidenceIds || []).some((id) => ids.has(id))).map((node) => node.id);
  if (direct.length) return direct;
  const sourceTexts = (evidenceIds || []).map((id) => graph.evidence.find((entry) => entry.id === id)?.originalText).map((value) => String(value || "").replace(/[“”"'…]+/g, " ").replace(/\s+/g, " ").trim()).filter((value) => value.length >= 24);
  if (!sourceTexts.length) return [];
  return graph.nodes.filter((node) => (node.evidenceIds || []).some((id) => {
    const text=String(graph.evidence.find((entry)=>entry.id===id)?.originalText||"").replace(/[“”"'…]+/g," ").replace(/\s+/g," ").trim();
    return text.length>=24&&sourceTexts.some((source)=>text.includes(source)||source.includes(text));
  })).map((node)=>node.id);
}

function capabilityForPhenomenon(graph, id) {
  return graph.rendererCapabilities?.records?.find((entry) => entry.source_phenomenon_id === id) || null;
}

function visualSourceForCapability(capability) {
  if (!capability) return VISUAL_SOURCE.CONCEPTUAL_SCHEMATIC;
  if (capability.status === "CANONICAL") return VISUAL_SOURCE.CANONICAL_SCIENTIFIC_REPRESENTATION;
  if (capability.status === "AVAILABLE") return VISUAL_SOURCE.PCS_RENDERER;
  if (capability.status === "PROTOTYPE") return VISUAL_SOURCE.CONCEPTUAL_SCHEMATIC;
  return VISUAL_SOURCE.CONCEPTUAL_SCHEMATIC;
}

function makeComponent({ graph, id, type, label, concept, phenomenonId = null, behaviorId = null, rendererFamily, representationStatus, evidenceIds, visualSource, confidence, binding = null }) {
  const ids = unique(evidenceIds);
  return {
    component_id: id, component_type: type, type, label, source_concept: concept,
    source_phenomenon_id: phenomenonId, source_behavior_id: behaviorId,
    source_structure_node_ids: evidenceNodes(graph, ids),
    renderer_family: rendererFamily || "DIAGRAM",
    representation_status: representationStatus || "CONCEPTUAL",
    data_binding: binding,
    evidence_ids: ids,
    visual_source: visualSource,
    confidence_status: confidence || "UNKNOWN",
  };
}

export function buildIntegratedVisualModelV1(graph) {
  if (!graph?.artifact?.id) throw new TypeError("authoritative production graph required");
  const components = [];
  const relations = [];

  for (const phenomenon of graph.phenomena || []) {
    const family = fieldValue(phenomenon.phenomenon_family);
    if (UNAVAILABLE_FAMILIES.has(family)) continue;
    const capability = capabilityForPhenomenon(graph, phenomenon.phenomenon_id);
    components.push(makeComponent({
      graph, id: `${phenomenon.phenomenon_id}-visual`, type: "PHENOMENON_CONCEPT",
      label: phenomenon.label || family.replace(/_/g, " "), concept: family,
      phenomenonId: phenomenon.phenomenon_id,
      rendererFamily: capability?.renderer || phenomenon.renderer_requirements?.[0]?.renderer || "DIAGRAM",
      representationStatus: fieldValue(phenomenon.representation_status),
      evidenceIds: phenomenon.evidenceIds,
      visualSource: visualSourceForCapability(capability),
      confidence: phenomenon.confidence_status,
      binding: capability ? { capability_status: capability.status, required_inputs: capability.requiredInputs || [] } : null,
    }));
  }

  for (const behavior of graph.behaviors || []) {
    const family = fieldValue(behavior.behavior_family);
    if (!DYNAMIC_FAMILIES.has(family)) continue;
    const capability = capabilityForPhenomenon(graph, behavior.source_phenomenon_id);
    const capabilityStatus = capability?.status || "NOT_IMPLEMENTED";
    const component = makeComponent({
      graph, id: `${behavior.behavior_id}-visual`, type: "BEHAVIOR_PROCESS",
      label: family.replace(/_/g, " "), concept: fieldValue(behavior.behavior_type),
      phenomenonId: behavior.source_phenomenon_id, behaviorId: behavior.behavior_id,
      rendererFamily: capability?.renderer || "PROCESS_DIAGRAM", representationStatus: "SOURCE_DESCRIBED_BEHAVIOR",
      evidenceIds: behavior.evidenceIds,
      visualSource: ["AVAILABLE", "CANONICAL"].includes(capabilityStatus) ? visualSourceForCapability(capability) : VISUAL_SOURCE.CONCEPTUAL_SCHEMATIC,
      confidence: behavior.confidence_status,
      binding: { capability_status: capabilityStatus, required_inputs: capability?.requiredInputs || [], temporal_mode: behavior.temporal_mode || ["UNKNOWN"], interpolation: "NONE" },
    });
    components.push(component);
    const target = components.find((entry) => entry.source_phenomenon_id === behavior.source_phenomenon_id && entry.type === "PHENOMENON_CONCEPT");
    if (target) relations.push({ relation_id: `${behavior.behavior_id}-describes-${target.component_id}`, type: family === "CONVERGENCE" ? "converges_to" : family === "TRANSITION" ? "transitions" : "describes_change_of", source_component_id: component.component_id, target_component_id: target.component_id, evidence_ids: unique([...(component.evidence_ids || []), ...(target.evidence_ids || [])]), representation_status: "SEMANTIC_RELATION" });
  }

  const mathProfile = graph.mathematicalRendererProfile;
  for (const [index, object] of (mathProfile?.objects || []).entries()) {
    const existing = components.some((entry) => entry.source_concept === object.type);
    if (existing) continue;
    components.push(makeComponent({
      graph, id: `${graph.artifact.id}-math-visual-${index}`, type: "MATHEMATICAL_OBJECT",
      label: object.label || object.type, concept: object.type,
      rendererFamily: object.type, representationStatus: object.representationType,
      evidenceIds: object.evidenceRef && object.evidenceRef !== "UNKNOWN" ? [object.evidenceRef] : [],
      visualSource: object.sourceStatus === "CANONICAL" ? VISUAL_SOURCE.CANONICAL_SCIENTIFIC_REPRESENTATION : VISUAL_SOURCE.SOURCE_DEFINED_GEOMETRY,
      confidence: object.sourceStatus,
    }));
  }

  const sourceFigureBindings = [];
  for (const figure of graph.dataScientificFigures || []) {
    const component = makeComponent({
      graph, id: `${figure.figure_id}-integrated`, type: "SOURCE_DATA_FIGURE",
      label: figure.title, concept: figure.figure_type, rendererFamily: figure.figure_type,
      representationStatus: "DATA_RENDER", evidenceIds: figure.evidence_ids,
      visualSource: VISUAL_SOURCE.SOURCE_DATA, confidence: "SOURCE_DEFINED",
      binding: { dataset_id: figure.dataset_id, render_status: "DATA_RENDER", interpolation: "NONE" },
    });
    components.push(component);
    sourceFigureBindings.push({ component_id: component.component_id, figure_id: figure.figure_id, dataset_id: figure.dataset_id, render_status: "DATA_RENDER", evidence_ids: figure.evidence_ids });
  }

  const unavailable = [];
  for (const capability of graph.rendererCapabilities?.records || []) {
    if (["NOT_RENDERABLE_FROM_SOURCE", "NOT_IMPLEMENTED"].includes(capability.status)) unavailable.push({ renderer: capability.renderer, status: capability.status, required_inputs: capability.requiredInputs || [], source_phenomenon_id: capability.source_phenomenon_id || null });
  }
  const dimensionCount = mathProfile?.dimensions?.length || 0;
  // V1 composes traceable renderer identities in a semantic diagram. It does not
  // yet place heterogeneous renderer output in a shared scientific coordinate
  // system, so dimensions alone must never promote it to a 3D/nD projection.
  const representationMode = components.length === 0 ? "UNAVAILABLE" : "DIAGRAMMATIC_COMPOSITION";
  const dynamicComponents = components.filter((entry) => entry.type === "BEHAVIOR_PROCESS");
  const evidenceIds = unique(components.flatMap((entry) => entry.evidence_ids));
  const status = components.length === 0 ? "UNAVAILABLE" : unavailable.length ? "PARTIAL" : "AVAILABLE";

  return {
    schema_version: INTEGRATED_MODEL_SCHEMA,
    artifact_id: graph.artifact.id,
    model_id: `${graph.artifact.id}-integrated-v1`,
    title: `${graph.artifact.title} — Integrated Visual Model`,
    representation_mode: representationMode,
    coordinate_space: (mathProfile?.geometry?.spaces || []).map((entry) => entry.label || entry.type),
    dimensionality: dimensionCount || null,
    visible_projection: null,
    extra_dimension_encoding: [],
    components,
    relations,
    behavior_bindings: dynamicComponents.map((entry) => {
      const family = (graph.behaviors || []).find((behavior) => behavior.behavior_id === entry.source_behavior_id)?.behavior_family?.value || "UNKNOWN";
      const control = family === "TRANSITION" ? "APPLY_STATE" : family === "OSCILLATION" ? "PHASE_STEP" : "STEP";
      return { component_id: entry.component_id, behavior_id: entry.source_behavior_id, behavior_family: family, mode: "DISCRETE_STEP", control, interpolation: "NONE", evidence_ids: entry.evidence_ids };
    }),
    source_figure_bindings: sourceFigureBindings,
    renderer_bindings: components.map((entry) => ({ component_id: entry.component_id, renderer_family: entry.renderer_family, visual_source: entry.visual_source, capability_status: entry.data_binding?.capability_status || (entry.type === "BEHAVIOR_PROCESS" ? "AVAILABLE" : "CONCEPTUAL") })),
    evidence_bindings: components.map((entry) => ({ component_id: entry.component_id, evidence_ids: entry.evidence_ids, structure_node_ids: entry.source_structure_node_ids })),
    camera_defaults: null,
    interaction_capabilities: { component_selection: true, evidence_inspection: true, cross_highlight: true, orbit: false, pan: false, zoom: false, snap_axes: false },
    temporal_controls: dynamicComponents.length ? { controls: ["STEP", "RESET"], continuous_playback: false, interpolation: "NONE", reason: "NO VALIDATED CONTINUOUS SOURCE SEQUENCE" } : { controls: [], continuous_playback: false, interpolation: "NONE" },
    parameter_controls: [],
    visual_provenance: components.map((entry) => ({ component_id: entry.component_id, visual_source: entry.visual_source, artifact_id: graph.artifact.id, renderer_name: entry.renderer_family, evidence_ids: entry.evidence_ids, page_or_figure: null, license: null })),
    composition: { placement_mode: "DIAGRAMMATIC_COMPOSITION", shared_coordinate_system: false },
    completeness: { status, available_components: components.length, unavailable_requirements: unavailable.length },
    unavailable_requirements: unavailable,
    status,
  };
}

export function integratedModelFingerprint(model) {
  return JSON.stringify({ artifact_id: model?.artifact_id, components: model?.components, relations: model?.relations, evidence_bindings: model?.evidence_bindings, behavior_bindings: model?.behavior_bindings, status: model?.status });
}
