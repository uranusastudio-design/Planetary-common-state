/**
 * PCS S7 — Phenomenon Signature V1.
 *
 * A deterministic, artifact-scoped projection of the existing production
 * graph. This module never parses source text and never invokes S3–S6.
 */

export const PHENOMENON_SIGNATURE_SCHEMA = "pcs-phenomenon-signature-v1";
export const SIGNATURE_STATUS = Object.freeze({
  AVAILABLE: "AVAILABLE",
  PARTIAL: "PARTIAL",
  MINIMAL: "MINIMAL",
  UNAVAILABLE: "UNAVAILABLE",
});

const UNKNOWN = new Set(["", "UNKNOWN", "UNAVAILABLE", "NOT_APPLICABLE", "PHENOMENON_UNAVAILABLE"]);
const ABSTRACT_DOMAINS = new Set(["HILBERT_SPACE", "STATE_SPACE", "PHASE_SPACE", "PARAMETER_SPACE", "CONFIGURATION_SPACE", "STATISTICAL_SPACE", "ABSTRACT_DOMAIN"]);

function rawValue(value) {
  if (value == null) return null;
  if (typeof value === "object" && !Array.isArray(value)) {
    if (value.from_state || value.to_state) return `${value.from_state || "UNKNOWN"} → ${value.to_state || "UNKNOWN"}`;
    return value.value ?? value.label ?? value.type ?? value.name ?? value.symbol ?? value.meaning ?? null;
  }
  return value;
}

function values(input) {
  const list = Array.isArray(input) ? input : [input];
  return [...new Set(list.flatMap((entry) => Array.isArray(entry) ? entry : [entry]).map(rawValue).filter((value) => value != null).map((value) => String(value).trim()).filter((value) => !UNKNOWN.has(value.toUpperCase())))];
}

function evidenceIds(input, validIds) {
  const list = Array.isArray(input) ? input : [input];
  return [...new Set(list.flatMap((entry) => entry?.evidenceIds || entry?.evidence_ids || []).filter((id) => validIds.has(id)))];
}

function property(valueInput, source, validIds, evidenceInput = valueInput) {
  return { values: values(valueInput), evidence_ids: evidenceIds(evidenceInput, validIds), source };
}

function mergeProperties(properties, source) {
  return {
    values: [...new Set(properties.flatMap((entry) => entry.values))],
    evidence_ids: [...new Set(properties.flatMap((entry) => entry.evidence_ids))],
    source,
  };
}

function tokenFeatures(prefix, propertyValue) {
  return propertyValue.values.map((value) => `${prefix}:${value.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "")}`);
}

export function buildPhenomenonSignatureV1(graph) {
  if (!graph?.artifact?.id) throw new TypeError("authoritative production graph is required");
  const validIds = new Set((graph.evidence || []).filter((entry) => entry.artifactId === graph.artifact.id).map((entry) => entry.id));
  const phenomena = (graph.phenomena || []).filter((entry) => values(entry.phenomenon_family).length);
  const behaviors = (graph.behaviors || []).filter((entry) => values(entry.behavior_family).length);
  const math = graph.mathematicalRepresentation || {};

  const families = property(phenomena.map((entry) => entry.phenomenon_family), "PhenomenonProfile V2", validIds, phenomena.map((entry) => ({ evidenceIds: entry.evidenceIds })));
  const spatial = mergeProperties([
    property(phenomena.map((entry) => entry.spatial_domain), "PhenomenonProfile V2", validIds),
    property(phenomena.map((entry) => entry.carrier_type), "PhenomenonProfile V2", validIds),
  ], "PhenomenonProfile V2");
  const dimensional = property(math.dimensionality, "MathematicalRepresentationProfile", validIds);
  const quantities = property(phenomena.flatMap((entry) => entry.quantities || []), "PhenomenonProfile V2", validIds);
  const observableVariables = property(phenomena.flatMap((entry) => entry.observable_variables || []), "PhenomenonProfile V2", validIds);
  const dynamicBehaviors = property(behaviors.map((entry) => entry.behavior_family), "DynamicBehaviorProfile V1", validIds, behaviors.map((entry) => ({ evidenceIds: entry.evidenceIds })));
  const temporalModes = property(behaviors.flatMap((entry) => entry.temporal_mode || []), "DynamicBehaviorProfile V1", validIds, behaviors.map((entry) => ({ evidenceIds: entry.evidenceIds })));
  const directionality = property(behaviors.map((entry) => entry.directionality), "DynamicBehaviorProfile V1", validIds);
  const stateTransitions = property(behaviors.map((entry) => entry.state_transition), "DynamicBehaviorProfile V1", validIds);
  const characteristics = mergeProperties([
    property(phenomena.flatMap((entry) => [entry.field_type, entry.flow_type]), "PhenomenonProfile V2", validIds),
    property(behaviors.flatMap((entry) => [entry.trajectory_kind, entry.rotation_kind, entry.spatial_dependency]), "DynamicBehaviorProfile V1", validIds),
  ], "S3/S4 production state");
  const dataRequirements = mergeProperties([
    property(phenomena.map((entry) => entry.data_requirement), "PhenomenonProfile V2", validIds),
    property(behaviors.flatMap((entry) => entry.observable_requirements || []), "DynamicBehaviorProfile V1", validIds),
  ], "S3/S4 production state");
  const rendererRequirements = property((graph.rendererCapabilities?.records || []).filter((entry) => entry.family !== "STRUCTURE").map((entry) => `${entry.renderer}:${entry.status}`), "S5 rendererCapabilities", validIds, graph.rendererCapabilities?.records || []);
  const domain = mergeProperties([
    property(phenomena.map((entry) => entry.spatial_domain), "PhenomenonProfile V2", validIds),
    property(behaviors.map((entry) => entry.dynamic_domain), "DynamicBehaviorProfile V1", validIds),
    property(math.spaces, "MathematicalRepresentationProfile", validIds),
  ], "Existing production domains");
  const scale = property(phenomena.map((entry) => entry.scale), "PhenomenonProfile V2", validIds);

  const abstract = [...domain.values, ...spatial.values].some((value) => ABSTRACT_DOMAINS.has(value.toUpperCase()));
  const physicalTrajectory = behaviors.some((entry) => rawValue(entry.trajectory_kind) === "PHYSICAL_TRAJECTORY");
  const geographic = domain.values.some((value) => /GEOGRAPH|EARTH|LATITUDE|LONGITUDE/i.test(value));
  const timeSeries = dataRequirements.values.some((value) => /TIME.?SERIES|TEMPORAL SAMPLES/i.test(value));
  const exclusions = [];
  if (abstract || !(math.coordinates || []).some((entry) => values(entry).length)) exclusions.push("NO_PHYSICAL_XYZ");
  if (!physicalTrajectory) exclusions.push("NO_PARTICLE_TRAJECTORY");
  if (!geographic) exclusions.push("NO_GEOGRAPHIC_DOMAIN");
  if (!timeSeries) exclusions.push("NO_TIME_SERIES_DATA");

  const searchValues = [...new Set([
    ...tokenFeatures("PHENOMENON", families),
    ...tokenFeatures("BEHAVIOR", dynamicBehaviors),
    ...tokenFeatures("DOMAIN", domain),
    ...tokenFeatures("QUANTITY", quantities),
  ])];
  const evidence = [...new Set([
    ...families.evidence_ids, ...spatial.evidence_ids, ...dimensional.evidence_ids,
    ...quantities.evidence_ids, ...observableVariables.evidence_ids,
    ...dynamicBehaviors.evidence_ids, ...temporalModes.evidence_ids,
    ...directionality.evidence_ids, ...stateTransitions.evidence_ids,
    ...characteristics.evidence_ids, ...dataRequirements.evidence_ids,
    ...rendererRequirements.evidence_ids, ...scale.evidence_ids,
  ])];
  const fields = [domain, families, spatial, dimensional, scale, quantities, observableVariables, dynamicBehaviors, temporalModes, directionality, stateTransitions, characteristics, dataRequirements, rendererRequirements];
  const populated = fields.filter((entry) => entry.values.length).length;
  const hasScience = families.values.length > 0 || dynamicBehaviors.values.length > 0 || quantities.values.length > 0;
  const status = !hasScience ? SIGNATURE_STATUS.UNAVAILABLE : evidence.length === 0 ? SIGNATURE_STATUS.MINIMAL : populated === fields.length ? SIGNATURE_STATUS.AVAILABLE : SIGNATURE_STATUS.PARTIAL;

  return Object.freeze({
    schema_version: PHENOMENON_SIGNATURE_SCHEMA,
    artifact_id: graph.artifact.id,
    signature_id: `${graph.artifact.id}-phenomenon-signature-v1`,
    domain, phenomenon_families: families, spatial_character: spatial,
    dimensional_character: dimensional, scale, quantities,
    observable_variables: observableVariables, dynamic_behaviors: dynamicBehaviors,
    temporal_modes: temporalModes, directionality,
    state_transition_properties: stateTransitions,
    field_flow_trajectory_characteristics: characteristics,
    data_requirements: dataRequirements, renderer_requirements: rendererRequirements,
    search_features: { values: searchValues, evidence_ids: evidence, source: "Normalized existing production properties" },
    exclusion_features: { values: exclusions, evidence_ids: evidence, source: "Scientific safety constraints from existing production availability" },
    evidence_ids: evidence,
    completeness: { populated_fields: populated, total_fields: fields.length, evidence_count: evidence.length, ratio: populated / fields.length },
    status,
  });
}

export function phenomenonSignatureFingerprint(signature) { return JSON.stringify(signature); }
