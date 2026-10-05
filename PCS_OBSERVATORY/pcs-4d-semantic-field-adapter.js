/**
 * PCS 4D semantic field admission adapter.
 *
 * This module translates source-established scientific semantics into a
 * consumer-independent admission result. It never infers fieldhood from
 * array shape, coordinate count, or the presence of position, velocity, and
 * time values. It does not connect a renderer or mutate scientific values.
 */

import {
  fieldSample, field4D, DOMAIN_KIND, ASSIGNMENT_KIND, FIELD_4D_STATUS,
} from "./pcs-primitive-4d-field.js";

export const ADAPTER_VERSION = "pcs-4d-semantic-field-adapter-v1";

export const SEMANTIC_CLASS = Object.freeze({
  OBJECT_STATE: "OBJECT_STATE",
  TRAJECTORY: "TRAJECTORY",
  DISCRETE_VECTOR_SAMPLES: "DISCRETE_VECTOR_SAMPLES",
  SPATIAL_FIELD: "SPATIAL_FIELD",
  SPATIOTEMPORAL_FIELD: "SPATIOTEMPORAL_FIELD",
  STATIC_RECONSTRUCTION: "STATIC_RECONSTRUCTION",
  PAST_LIGHT_CONE_PRODUCT: "PAST_LIGHT_CONE_PRODUCT",
  INSUFFICIENT_SEMANTICS: "INSUFFICIENT_SEMANTICS",
  UNKNOWN: "UNKNOWN",
});

export const FIELD_ADMISSION = Object.freeze({
  FIELD_ADMISSIBLE: "FIELD_ADMISSIBLE",
  FIELD_REFUSED: "FIELD_REFUSED",
});

export const REFUSAL_REASON = Object.freeze({
  OBJECT_STATE_NOT_FIELD: "OBJECT_STATE_NOT_FIELD",
  TRAJECTORY_NOT_FIELD: "TRAJECTORY_NOT_FIELD",
  DISCRETE_VECTOR_SAMPLES_NOT_4D_FIELD: "DISCRETE_VECTOR_SAMPLES_NOT_4D_FIELD",
  SPATIAL_FIELD_NOT_4D_FIELD: "SPATIAL_FIELD_NOT_4D_FIELD",
  STATIC_RECONSTRUCTION_NOT_FIELD_EVOLUTION: "STATIC_RECONSTRUCTION_NOT_FIELD_EVOLUTION",
  MISSING_SPATIAL_DOMAIN: "MISSING_SPATIAL_DOMAIN",
  MISSING_TEMPORAL_DOMAIN: "MISSING_TEMPORAL_DOMAIN",
  MISSING_ASSIGNMENT: "MISSING_ASSIGNMENT",
  MISSING_FRAME: "MISSING_FRAME",
  MISSING_UNITS: "MISSING_UNITS",
  MISSING_TIME_SEMANTICS: "MISSING_TIME_SEMANTICS",
  MISSING_PROVENANCE: "MISSING_PROVENANCE",
  OUTSIDE_VALIDATED_DOMAIN: "OUTSIDE_VALIDATED_DOMAIN",
  PAST_LIGHT_CONE_NOT_FIELD_EVOLUTION: "PAST_LIGHT_CONE_NOT_FIELD_EVOLUTION",
  INSUFFICIENT_SOURCE_SEMANTICS: "INSUFFICIENT_SOURCE_SEMANTICS",
  UNKNOWN_FIELDHOOD: "UNKNOWN_FIELDHOOD",
  FIELD_PRIMITIVE_REFUSED: "FIELD_PRIMITIVE_REFUSED",
});

export const TIME_MODE = Object.freeze({
  OBSERVED: "OBSERVED",
  SYNCHRONIZED: "SYNCHRONIZED",
  EVOLVED: "EVOLVED",
});

const CLASSES = new Set(Object.values(SEMANTIC_CLASS));
const TIME_MODES = new Set(Object.values(TIME_MODE));
const nonEmpty = (value) => value !== null && value !== undefined
  && (!(typeof value === "string") || value.trim().length > 0)
  && (!(Array.isArray(value)) || value.length > 0)
  && (!(typeof value === "object") || Array.isArray(value) || Object.keys(value).length > 0);

/** Classify only from an explicit source/product semantic declaration. */
export function classifyScientificProduct(product = {}) {
  const declared = product.semantic_type;
  return CLASSES.has(declared) ? declared : SEMANTIC_CLASS.UNKNOWN;
}
/**
 * Explicit entrypoint for a PCS Deep Space stateAt result. The entrypoint,
 * not the result's shape, establishes that the scientific object is X_i(t).
 */
export function objectStateProduct(state, metadata = {}) {
  return Object.freeze({
    ...metadata,
    semantic_type: SEMANTIC_CLASS.OBJECT_STATE,
    object_id: metadata.object_id ?? state?.objectId ?? null,
    epoch: metadata.epoch ?? state?.epoch ?? state?.referenceEpoch ?? state?.arrivalEpoch ?? null,
    time_standard: metadata.time_standard ?? state?.timeStandard ?? null,
    time_mode: metadata.time_mode ?? state?.timeMode ?? null,
    frame: metadata.frame ?? state?.frame ?? null,
    provenance: metadata.provenance ?? state?.provenance ?? null,
    fidelity: metadata.fidelity ?? state?.fidelity ?? null,
    validated_domain: metadata.validated_domain ?? state?.validatedDomain ?? null,
    scientific_values: state ?? null,
  });
}

/** Explicit entrypoint for a PCS Deep Space trajectory result Γ_i[T0,T1]. */
export function trajectoryProduct(trajectory, metadata = {}) {
  return Object.freeze({
    ...metadata,
    semantic_type: SEMANTIC_CLASS.TRAJECTORY,
    object_id: metadata.object_id ?? trajectory?.objectId ?? null,
    epoch: metadata.epoch ?? null,
    temporal_domain: metadata.temporal_domain ?? (trajectory ? {
      start: trajectory.startEpoch ?? null, end: trajectory.endEpoch ?? null,
    } : null),
    time_standard: metadata.time_standard ?? trajectory?.timeStandard ?? null,
    time_mode: metadata.time_mode ?? trajectory?.samples?.[0]?.timeMode ?? null,
    frame: metadata.frame ?? trajectory?.frame ?? null,
    provenance: metadata.provenance ?? trajectory?.provenance ?? null,
    fidelity: metadata.fidelity ?? trajectory?.provenance?.fidelity ?? null,
    validated_domain: metadata.validated_domain ?? trajectory?.samples?.[0]?.validatedDomain ?? null,
    scientific_values: trajectory ?? null,
  });
}

function retainedIdentity(product, semanticClass) {
  return Object.freeze({
    adapter_version: ADAPTER_VERSION,
    semantic_class: semanticClass,
    product_id: product.product_id ?? null,
    object_id: product.object_id ?? null,
    source_product_id: product.source_product_id ?? product.product_id ?? null,
    canonical_source_reference: product.canonical_source_reference ?? null,
    source_hash: product.source_hash ?? null,
    source: product.source ?? null,
    frame: product.frame ?? null,
    units: product.units ?? null,
    epoch: product.epoch ?? null,
    time_standard: product.time_standard ?? null,
    time_mode: product.time_mode ?? null,
    time_semantics: product.time_semantics ?? null,
    spatial_domain: product.spatial_domain ?? null,
    temporal_domain: product.temporal_domain ?? null,
    sampling_geometry: product.sampling_geometry ?? null,
    assignment_semantics: product.assignment_semantics ?? null,
    provenance: product.provenance ?? null,
    fidelity: product.fidelity ?? null,
    uncertainty: product.uncertainty ?? null,
    coverage: product.coverage ?? null,
    mask: product.mask ?? null,
    reconstruction_status: product.reconstruction_status ?? null,
    validated_domain: product.validated_domain ?? null,
    scientific_values: product.scientific_values ?? null,
  });
}

function refused(product, semanticClass, reason, missingRequirements = []) {
  return Object.freeze({
    ...retainedIdentity(product, semanticClass),
    admission: FIELD_ADMISSION.FIELD_REFUSED,
    refusal_reason: reason,
    missing_requirements: Object.freeze([...missingRequirements]),
    field4d: null,
  });
}

function primitiveCompatibility(product) {
  if (!Array.isArray(product.primitive_samples)) return Object.freeze({ requested: false, field4d: null });
  const samples = product.primitive_samples.map((sample) => fieldSample(sample));
  const domain = {
    kind: product.spatial_domain?.kind === "DISCRETE" && product.temporal_domain?.kind === "DISCRETE"
      ? DOMAIN_KIND.DISCRETE : DOMAIN_KIND.CONTINUOUS,
    spatial: product.spatial_domain,
    temporal: product.temporal_domain,
  };
  const built = field4D({
    samples,
    fieldhood: { stated: true, evidence: product.assignment_semantics?.evidence ?? null },
    domain,
    declaredSupportSize: product.assignment_semantics?.declared_support_size ?? null,
    supportShortfallVerified: product.assignment_semantics?.support_shortfall_verified === true,
    valueTypeClaim: product.assignment_semantics?.value_type ?? null,
    assignmentKind: product.assignment_semantics?.kind ?? ASSIGNMENT_KIND.SAMPLED,
    continuityStated: product.assignment_semantics?.continuity_stated === true,
    differentiabilityStated: product.assignment_semantics?.differentiability_stated === true,
    metric: product.assignment_semantics?.metric ?? null,
    label: product.product_id ?? null,
  });
  return Object.freeze({ requested: true, field4d: built });
}

/**
 * Decide admission to a spatiotemporal (4D) field. Every requirement is
 * explicit. Unknown, absent, or out-of-domain evidence refuses admission.
 */
export function admit4DField(product = {}) {
  const semanticClass = classifyScientificProduct(product);
  const categoricalRefusals = {
    [SEMANTIC_CLASS.OBJECT_STATE]: REFUSAL_REASON.OBJECT_STATE_NOT_FIELD,
    [SEMANTIC_CLASS.TRAJECTORY]: REFUSAL_REASON.TRAJECTORY_NOT_FIELD,
    [SEMANTIC_CLASS.DISCRETE_VECTOR_SAMPLES]: REFUSAL_REASON.DISCRETE_VECTOR_SAMPLES_NOT_4D_FIELD,
    [SEMANTIC_CLASS.SPATIAL_FIELD]: REFUSAL_REASON.SPATIAL_FIELD_NOT_4D_FIELD,
    [SEMANTIC_CLASS.STATIC_RECONSTRUCTION]: REFUSAL_REASON.STATIC_RECONSTRUCTION_NOT_FIELD_EVOLUTION,
    [SEMANTIC_CLASS.PAST_LIGHT_CONE_PRODUCT]: REFUSAL_REASON.PAST_LIGHT_CONE_NOT_FIELD_EVOLUTION,
    [SEMANTIC_CLASS.INSUFFICIENT_SEMANTICS]: REFUSAL_REASON.INSUFFICIENT_SOURCE_SEMANTICS,
    [SEMANTIC_CLASS.UNKNOWN]: REFUSAL_REASON.UNKNOWN_FIELDHOOD,
  };
  if (categoricalRefusals[semanticClass]) {
    return refused(product, semanticClass, categoricalRefusals[semanticClass]);
  }

  if (!nonEmpty(product.spatial_domain)) return refused(product, semanticClass, REFUSAL_REASON.MISSING_SPATIAL_DOMAIN, ["spatial_domain"]);
  if (!nonEmpty(product.temporal_domain)) return refused(product, semanticClass, REFUSAL_REASON.MISSING_TEMPORAL_DOMAIN, ["temporal_domain"]);
  if (product.assignment_semantics?.stated !== true) return refused(product, semanticClass, REFUSAL_REASON.MISSING_ASSIGNMENT, ["assignment_semantics"]);
  if (!nonEmpty(product.frame)) return refused(product, semanticClass, REFUSAL_REASON.MISSING_FRAME, ["frame"]);
  if (!nonEmpty(product.units)) return refused(product, semanticClass, REFUSAL_REASON.MISSING_UNITS, ["units"]);
  if (!nonEmpty(product.time_standard) || !TIME_MODES.has(product.time_mode) || !nonEmpty(product.time_semantics)) {
    return refused(product, semanticClass, REFUSAL_REASON.MISSING_TIME_SEMANTICS, ["time_standard", "time_mode", "time_semantics"]);
  }
  if (!nonEmpty(product.provenance)) return refused(product, semanticClass, REFUSAL_REASON.MISSING_PROVENANCE, ["provenance"]);
  if (!nonEmpty(product.validated_domain) || product.evaluation_within_validated_domain !== true) {
    return refused(product, semanticClass, REFUSAL_REASON.OUTSIDE_VALIDATED_DOMAIN, ["validated_domain", "evaluation_within_validated_domain"]);
  }

  const compatibility = primitiveCompatibility(product);
  if (compatibility.requested && compatibility.field4d?.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return Object.freeze({
      ...refused(product, semanticClass, REFUSAL_REASON.FIELD_PRIMITIVE_REFUSED),
      field4d: compatibility.field4d,
    });
  }
  return Object.freeze({
    ...retainedIdentity(product, semanticClass),
    admission: FIELD_ADMISSION.FIELD_ADMISSIBLE,
    refusal_reason: null,
    missing_requirements: Object.freeze([]),
    field4d: compatibility.field4d,
  });
}
