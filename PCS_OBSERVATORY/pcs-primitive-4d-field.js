/**
 * Entry 20 — 4D Field.
 *
 * Built from primitive-4d-field-text-spec.md and nothing else. No schematic
 * existed when this was written, deliberately: the picture is asked for
 * afterwards so the two readings can disagree, and a disagreement found that
 * way is evidence rather than a shared bias.
 *
 * The entry refuses one thing above all:
 *
 *     NO RECONSTRUCTION ADMISSION
 *       → NO RECONSTRUCTED-FIELD-SHAPED VISUALIZATION
 *
 * Entry 19's danger was joining dots into a line. This one's is filling
 * samples into a solid. A sheet of colour, a field of arrows, an isosurface
 * and a streamline each assert what the source left between its samples, and
 * a caption saying "indicative only" does not undo the assertion.
 *
 * Three things never stand in for one another — a domain, a value type and an
 * assignment — and three levels are never collapsed: field identity, field
 * samples, field representation.
 *
 * FROZEN v1.0, accepted by Alvin 2026-10-05 after the eight-item walk recorded
 * in ENTRY_20_WALK_2026-10-05.md. He passed the walk and froze it in the same
 * breath this time; 19 took two.
 */

import { pointState4D, STATE_STATUS, SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  vector4D, VECTOR_4D_STATUS, PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL, SIGNATURE,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { ADMISSION_GATE, REFUSAL_LEVEL, PROVENANCE, SIGNATURE, SEMANTIC_ROLE };

export const FIELD_4D_SPEC = Object.freeze({
  id: "FIELD_4D",
  ordinal: 20,
  stage: "FOUR_D_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-05",
  identity: "FOUR_D_FIELD",
  definition: "F : D → V — an assignment the source established over a domain it established",
  invariant: "domain ≠ value type ≠ assignment · samples ≠ reconstruction · arity ≠ type",
  supports: Object.freeze([
    "discrete_field_on_declared_domain", "sampled_field_with_continuous_identity",
    "analytic_assignment", "scalar_vector_tensor_value_types",
    "coordinate_roles_including_source_established_time",
    "display_support_separate_from_source_support",
    "reconstruction_as_pcs_representation", "projected_domain_collision",
    "eight_degeneracies_kept_apart",
  ]),
  does_not_imply: Object.freeze([
    "fluid", "force", "force_field", "physical_field", "causality", "time",
    "evolution", "dynamics", "governing_equation", "conservation_law",
    "continuity", "differentiability", "smoothness", "interpolation", "metric",
    "euclidean_structure", "vector_valuedness", "tensor_valuedness",
    "divergence", "curl", "gradient", "flux", "streamline", "potential",
    "source_or_sink", "locality", "homogeneity", "isotropy",
  ]),
  is_not: Object.freeze([
    "4D Point / State", "4D Vector", "4D Trajectory / Worldline",
    "a time-evolution law", "a 3D vector field", "an isosurface",
  ]),
});

export const FIELD_4D_STATUS = Object.freeze({
  FIELD_VALID: "FIELD_VALID",
  FIELD_REFUSED: "FIELD_REFUSED",
});

export const FIELD_4D_REASON = Object.freeze({
  FIELD_SEMANTICS_NOT_ESTABLISHED: "FIELD_SEMANTICS_NOT_ESTABLISHED",
  MISSING_DOMAIN: "MISSING_DOMAIN",
  MISSING_ASSIGNMENT: "MISSING_ASSIGNMENT",
  INCOMPLETE_ASSIGNMENT: "INCOMPLETE_ASSIGNMENT",
  UNVERIFIED_ASSIGNMENT_SHORTFALL: "UNVERIFIED_ASSIGNMENT_SHORTFALL",
  CONFLICTING_VALUES: "CONFLICTING_VALUES",
  INVALID_SAMPLE: "INVALID_SAMPLE",
  VALUE_TYPE_NOT_ESTABLISHED: "VALUE_TYPE_NOT_ESTABLISHED",
  VALUE_ARITY_MISMATCH: "VALUE_ARITY_MISMATCH",
  TENSORHOOD_UNDECIDABLE: "TENSORHOOD_UNDECIDABLE",
  CONTINUITY_NOT_ESTABLISHED: "CONTINUITY_NOT_ESTABLISHED",
  RECONSTRUCTION_NOT_ADMITTED: "RECONSTRUCTION_NOT_ADMITTED",
  MISSING_RECONSTRUCTION_METHOD: "MISSING_RECONSTRUCTION_METHOD",
  MISSING_DIFFERENTIABILITY: "MISSING_DIFFERENTIABILITY",
  MISSING_METRIC: "MISSING_METRIC",
  MISSING_INTEGRATION_SURFACE: "MISSING_INTEGRATION_SURFACE",
  OPERATION_NOT_ADMITTED_IN_4D: "OPERATION_NOT_ADMITTED_IN_4D",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/**
 * How far the source went about the domain.
 *
 * DISCRETE — a declared finite set of positions. A complete mapping over it
 *   is a field, with no analytic rule required; demanding one would refuse a
 *   source that had given everything there was to give.
 * CONTINUOUS — the source says the domain is continuous. This binds identity
 *   and supplies no value between the samples.
 */
export const DOMAIN_KIND = Object.freeze({
  DISCRETE: "DISCRETE",
  CONTINUOUS: "CONTINUOUS",
});

/**
 * What the values are, which is a claim and not a count.
 *
 *     VALUE ARITY ≠ VALUE TYPE
 *     ARRAY SHAPE ≠ TENSOR IDENTITY
 *
 * UNTYPED is the honest answer for four numbers nobody has called anything.
 */
export const VALUE_TYPE = Object.freeze({
  SCALAR: "SCALAR",
  VECTOR: "VECTOR",
  TENSOR: "TENSOR",
  UNTYPED: "UNTYPED",
});

/** Where a value came from, for the three levels that stay apart. */
export const ASSIGNMENT_KIND = Object.freeze({
  ANALYTIC: "ANALYTIC",
  TABULATED: "TABULATED",
  SAMPLED: "SAMPLED",
});

/**
 * Where PCS took its display positions from.
 *
 * A field cannot be drawn whole, so every picture of one answers two
 * questions, and 17's channel vocabulary only answered the second:
 *
 *     DISPLAY SUPPORT   where PCS sampled for display
 *     VALUE CHANNEL     how PCS encoded the value
 */
export const SUPPORT_PROVENANCE = Object.freeze({
  SOURCE_SAMPLES: "SOURCE_SAMPLES",
  PCS_DISPLAY_GRID: "PCS_DISPLAY_GRID",
});

/** The eight degeneracies, which are eight and not one. */
export const FIELD_DEGENERATION = Object.freeze({
  GLOBAL_ZERO: "GLOBAL_ZERO",
  POINTWISE_ZERO: "POINTWISE_ZERO",
  PROJECTED_VALUE_ZERO: "PROJECTED_VALUE_ZERO",
  PROJECTED_DOMAIN_COLLAPSE: "PROJECTED_DOMAIN_COLLAPSE",
  EMPTY_DOMAIN: "EMPTY_DOMAIN",
  UNDEFINED_AT_POINT: "UNDEFINED_AT_POINT",
  MISSING_SAMPLE: "MISSING_SAMPLE",
  CONSTANT_FIELD: "CONSTANT_FIELD",
});

/** A value the source did not define here. It is not zero and never becomes one. */
export const UNDEFINED = Object.freeze({ undefinedValue: true });
/** A value the source declared and did not deliver. Not zero, not undefined. */
export const MISSING = Object.freeze({ missingValue: true });

const isUndefinedValue = (v) => v === UNDEFINED || (v && typeof v === "object" && v.undefinedValue === true);
const isMissingValue = (v) => v === MISSING || (v && typeof v === "object" && v.missingValue === true);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "FIELD_4D", status: FIELD_4D_STATUS.FIELD_REFUSED, reason, detail, ...extra,
});
const ok = (fields) => Object.freeze({
  kind: "FIELD_4D", status: FIELD_4D_STATUS.FIELD_VALID, reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// Samples
// ---------------------------------------------------------------------------

/**
 * One position in the domain and the value the source put there.
 *
 * `value` may be a number, an array, UNDEFINED or MISSING. The last two are
 * kept distinct from each other and from zero for the whole life of the
 * field: a source that says "undefined here" and one that promised a value
 * and omitted it are two different sources.
 */
export function fieldSample({ at, value, evidence = null } = {}) {
  if (!at || at.kind !== "POINT_STATE_4D") {
    return refuse(FIELD_4D_REASON.INVALID_SAMPLE,
      "a field sample sits at an entry-17 state; 20 does not define a second one");
  }
  if (at.status !== STATE_STATUS.STATE_VALID) {
    return refuse(FIELD_4D_REASON.INVALID_SAMPLE, `the position was refused: ${at.detail || at.reason}`);
  }
  const undef = isUndefinedValue(value);
  const missing = isMissingValue(value);
  if (!undef && !missing) {
    const arr = Array.isArray(value) ? value : [value];
    if (!arr.length || arr.some((v) => typeof v !== "number" || !Number.isFinite(v))) {
      return refuse(FIELD_4D_REASON.INVALID_SAMPLE, "a value is a finite number, an array of them, UNDEFINED or MISSING");
    }
  }
  return Object.freeze({
    kind: "FIELD_SAMPLE_4D",
    status: FIELD_4D_STATUS.FIELD_VALID,
    at,
    position: Object.freeze(at.coordinates.map((c) => c.value)),
    value: undef ? UNDEFINED : missing ? MISSING : Object.freeze(Array.isArray(value) ? [...value] : [value]),
    arity: undef || missing ? null : (Array.isArray(value) ? value.length : 1),
    defined: !undef && !missing,
    evidence,
  });
}

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

/**
 * A 4D field, or a refusal that says where the evidence stopped.
 *
 * `fieldhood` is the source's own statement that this is an assignment over a
 * domain. Values at points without it are values at points — and that is not
 * the source's fault, which is why the refusal is SOURCE_SILENT.
 *
 * `valueType` is asked for separately from the data, because four numbers are
 * four numbers until someone says what they are.
 */
export function field4D({
  samples,
  fieldhood = null,
  domain = null,
  declaredSupportSize = null,
  supportShortfallVerified = false,
  valueTypeClaim = null,
  assignmentKind = ASSIGNMENT_KIND.SAMPLED,
  continuityStated = false,
  differentiabilityStated = false,
  metric = null,
  conflictingValues = null,
  label = null,
} = {}) {
  if (Array.isArray(conflictingValues) && conflictingValues.length > 1) {
    return refuse(FIELD_4D_REASON.CONFLICTING_VALUES,
      `the source gives ${conflictingValues.length} incompatible values at one resolved position`,
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }

  // IDENTITY. Several positions carrying numbers are several positions
  // carrying numbers. The source has to say they are an assignment.
  if (!fieldhood || fieldhood.stated !== true) {
    return refuse(FIELD_4D_REASON.FIELD_SEMANTICS_NOT_ESTABLISHED,
      "values are given at positions and the source does not establish them as an assignment over a domain",
      {
        gate: ADMISSION_GATE.IDENTITY,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: false,
        valuedPoints: Array.isArray(samples) ? samples.length : 0,
      });
  }

  // IDENTITY, second half. A field needs somewhere to be a field on. Not
  // knowing which points are assigned to is not the same as having no values.
  if (!domain || !Object.hasOwn(DOMAIN_KIND, domain.kind)) {
    return refuse(FIELD_4D_REASON.MISSING_DOMAIN,
      "the source names a field and establishes no domain for it to be defined on",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, identityEstablished: false });
  }

  // DATA_PRESENCE. The source names a field over a domain and writes no
  // assignment at all. The identity stands and the record is empty, which is
  // not a record with a hole in it.
  if (samples == null || (Array.isArray(samples) && samples.length === 0)) {
    // An empty domain is a different statement: the unique empty function is
    // a legitimate field, and refusing it would report a source as incomplete
    // for having said something precise.
    if (domain.empty === true) {
      return ok({
        fieldId: label || "EMPTY_FIELD",
        samples: Object.freeze([]),
        count: 0,
        domain: Object.freeze({ ...domain }),
        valueType: VALUE_TYPE.UNTYPED,
        arity: null,
        assignmentKind,
        continuityStated: !!continuityStated,
        differentiabilityStated: !!differentiabilityStated,
        metric,
        identityEstablished: true,
        assignmentRecord: "EMPTY_DOMAIN",
        provenance: PROVENANCE.SOURCE_STATED,
      });
    }
    return refuse(FIELD_4D_REASON.MISSING_ASSIGNMENT,
      "the source establishes a field over a domain and writes no values for it at all",
      {
        gate: ADMISSION_GATE.DATA_PRESENCE,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: true,
        assignmentRecord: "ABSENT",
        samples: Object.freeze([]),
      });
  }
  if (!Array.isArray(samples)) {
    return refuse(FIELD_4D_REASON.INVALID_SAMPLE, "samples are given as a list");
  }
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (!s || s.kind !== "FIELD_SAMPLE_4D") {
      return refuse(FIELD_4D_REASON.INVALID_SAMPLE, `entry ${i + 1} is not a field sample`);
    }
    if (s.status !== FIELD_4D_STATUS.FIELD_VALID) {
      return refuse(s.reason, `sample ${i + 1} was refused: ${s.detail}`);
    }
  }

  // COMPLETENESS. A declared support the record does not meet. A value the
  // source promised and did not deliver is MISSING, and that is a hole in the
  // record rather than a mathematical statement about the field.
  const missingCount = samples.filter((s) => isMissingValue(s.value)).length;
  const declaredShort = Number.isInteger(declaredSupportSize) && declaredSupportSize !== samples.length;
  if (declaredShort || missingCount > 0) {
    const short = declaredShort && declaredSupportSize > samples.length;
    return refuse(
      supportShortfallVerified || missingCount > 0 || !short
        ? FIELD_4D_REASON.INCOMPLETE_ASSIGNMENT
        : FIELD_4D_REASON.UNVERIFIED_ASSIGNMENT_SHORTFALL,
      declaredShort
        ? `the source declares a support of ${declaredSupportSize} and the record holds ${samples.length}`
        : `${missingCount} declared position${missingCount === 1 ? "" : "s"} carry no value`,
      {
        gate: ADMISSION_GATE.COMPLETENESS,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: true,
        assignmentRecord: "INCOMPLETE",
        declaredSupportSize,
        present: samples.length,
        missingCount,
      });
  }

  // The value's type, asked of the source and never inferred from the shape
  // of what it wrote. Entry 18 paid for this already.
  const arities = new Set(samples.filter((s) => s.defined).map((s) => s.arity));
  if (arities.size > 1) {
    return refuse(FIELD_4D_REASON.VALUE_ARITY_MISMATCH,
      `values of ${[...arities].join(" and ")} components appear in one field`,
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.IDENTITY, identityEstablished: true });
  }
  const arity = arities.size === 1 ? [...arities][0] : null;
  let valueType = VALUE_TYPE.UNTYPED;
  if (valueTypeClaim && valueTypeClaim.stated) {
    const claimed = valueTypeClaim.type;
    if (!Object.hasOwn(VALUE_TYPE, claimed)) {
      return refuse(FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED, `unknown value type ${claimed}`);
    }
    // A word with nothing to resolve it against is a word. Tensorhood in
    // particular is never read off an array's shape.
    if (claimed === VALUE_TYPE.TENSOR && !valueTypeClaim.transformationStructure) {
      return refuse(FIELD_4D_REASON.TENSORHOOD_UNDECIDABLE,
        "the source calls the values tensors and establishes no transformation structure; an array's shape is not tensorhood",
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION, identityEstablished: true });
    }
    if (claimed === VALUE_TYPE.SCALAR && arity !== null && arity !== 1) {
      return refuse(FIELD_4D_REASON.VALUE_ARITY_MISMATCH,
        `the source calls the field scalar and writes ${arity} components per position`,
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.IDENTITY, identityEstablished: true });
    }
    valueType = claimed;
  }

  return ok({
    fieldId: label || `FIELD_${samples.length}`,
    samples: Object.freeze([...samples]),
    count: samples.length,
    domain: Object.freeze({ ...domain }),
    // UNTYPED is not a failure. It is what four numbers are until the source
    // says otherwise, and the field is admitted either way.
    valueType,
    valueTypeEvidence: valueTypeClaim ? valueTypeClaim.evidence ?? null : null,
    arity,
    assignmentKind,
    continuityStated: !!continuityStated,
    differentiabilityStated: !!differentiabilityStated,
    metric,
    identityEstablished: true,
    assignmentRecord: "PRESENT",
    provenance: PROVENANCE.SOURCE_STATED,
  });
}

// ---------------------------------------------------------------------------
// What may be drawn
// ---------------------------------------------------------------------------

/**
 * Whether anything may be drawn between the samples.
 *
 * Entry 20's own rule, in code. A continuous domain the source declared binds
 * continuous *identity* and supplies no value off the sample support, so it
 * does not unlock filling. PCS may reconstruct for reading, and what comes
 * back says which method and whose it is.
 *
 * This is kept separate from identity on purpose: entry 19 filed a missing
 * continuity claim as a gate failure and declared live geometry dead, and the
 * answer there and here is that only the layer that depended on the missing
 * thing goes.
 */
export function reconstructionAdmission(field, { pcsReconstruction = null } = {}) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return Object.freeze({ admitted: false, reason: FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, provenance: null });
  }
  if (field.assignmentKind === ASSIGNMENT_KIND.ANALYTIC) {
    return Object.freeze({
      admitted: true, layer: "TRUTH", provenance: PROVENANCE.SOURCE_STATED, method: null,
      note: "the source gives an assignment over the whole domain",
    });
  }
  if (pcsReconstruction) {
    if (!pcsReconstruction.method) {
      return Object.freeze({
        admitted: false,
        reason: FIELD_4D_REASON.MISSING_RECONSTRUCTION_METHOD,
        provenance: null,
        // The samples stand. Refusing a reconstruction does not retract the
        // values the source actually wrote — the mistake entry 19 made twice.
        sampleSupportAdmitted: true,
        note: "a reconstruction that will not name its method may not be drawn; the stated samples stand",
      });
    }
    return Object.freeze({
      admitted: true, layer: "REPRESENTATION", provenance: PROVENANCE.PCS_REPRESENTATION,
      method: pcsReconstruction.method,
      note: "PCS reconstruction · not the source's field",
    });
  }
  return Object.freeze({
    admitted: false,
    reason: field.continuityStated
      ? FIELD_4D_REASON.RECONSTRUCTION_NOT_ADMITTED
      : FIELD_4D_REASON.CONTINUITY_NOT_ESTABLISHED,
    provenance: null,
    sampleSupportAdmitted: true,
    continuousIdentity: !!field.continuityStated,
    note: field.continuityStated
      ? "the source says the field is continuous and gives values only on its samples; the values between them were not stated"
      : "values are known on the sample support and nothing between them was stated",
  });
}

/**
 * Where a picture took its positions from, declared rather than assumed.
 *
 * Reading an analytic field onto a grid is legitimate and the grid is PCS's.
 * Saying so is the whole of this function: a display grid that passes for the
 * source's data grid invents a measurement campaign nobody ran.
 */
export function displaySupport(field, { grid = null } = {}) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) return null;
  if (!grid) {
    return Object.freeze({
      kind: "DISPLAY_SUPPORT",
      provenance: SUPPORT_PROVENANCE.SOURCE_SAMPLES,
      positions: field.count,
      description: `${field.count} source sample position${field.count === 1 ? "" : "s"}`,
      matchesSourceSupport: true,
    });
  }
  return Object.freeze({
    kind: "DISPLAY_SUPPORT",
    provenance: SUPPORT_PROVENANCE.PCS_DISPLAY_GRID,
    positions: grid.positions ?? null,
    description: grid.description ?? "PCS display grid",
    // Said plainly, because the two are the same shape on screen and
    // different claims entirely.
    matchesSourceSupport: false,
  });
}

// ---------------------------------------------------------------------------
// Derived operations
// ---------------------------------------------------------------------------

/**
 * The differential of a scalar field, and the gradient only when a metric
 * allows one.
 *
 *     df ≠ ∇f
 *
 * Differentiating gives a differential. Raising it to a vector needs an
 * identification the source has to have supplied, so a metric-less source
 * gets df and no arrow.
 */
export function gradient(field, { asVector = true } = {}) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return refuse(FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, "no field");
  }
  if (field.valueType !== VALUE_TYPE.SCALAR) {
    return refuse(FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED,
      "a gradient is taken of a scalar field; this field's values are not established as scalars",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  if (!field.differentiabilityStated) {
    return refuse(FIELD_4D_REASON.MISSING_DIFFERENTIABILITY,
      "the source does not establish differentiability, so no derivative is computed; the field stands",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  if (asVector && !field.metric) {
    return refuse(FIELD_4D_REASON.MISSING_METRIC,
      "the differential df is available; raising it to a gradient vector needs a metric the source did not declare",
      {
        gate: ADMISSION_GATE.DERIVED_OPERATION,
        level: REFUSAL_LEVEL.OPERATION,
        fieldStands: true,
        differentialAvailable: true,
      });
  }
  return Object.freeze({
    kind: asVector ? "FIELD_GRADIENT_VECTOR" : "FIELD_DIFFERENTIAL",
    status: FIELD_4D_STATUS.FIELD_VALID,
    isVector: asVector,
    note: asVector ? "gradient vector · metric-dependent" : "differential · needs no metric",
  });
}

/**
 * Divergence, which a vector field does not come with.
 *
 * The Euclidean Σ ∂ᵢVⁱ is one setting's convention, and PCS does not carry
 * Euclidean structure as a default. Without a declared volume or connection
 * structure the operation is refused and the field stands.
 */
export function divergence(field) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return refuse(FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, "no field");
  }
  if (field.valueType !== VALUE_TYPE.VECTOR) {
    return refuse(FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED,
      "a divergence is taken of a vector field; these values are not established as vectors",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  if (!field.differentiabilityStated) {
    return refuse(FIELD_4D_REASON.MISSING_DIFFERENTIABILITY,
      "no differentiability is established, so no divergence is computed; the field stands",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  if (!field.metric) {
    return refuse(FIELD_4D_REASON.MISSING_METRIC,
      "a divergence needs a declared volume or connection structure; Euclidean coordinates are a convention, not a default",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  return Object.freeze({
    kind: "FIELD_DIVERGENCE", status: FIELD_4D_STATUS.FIELD_VALID,
    note: "computed under the structure the source declared",
  });
}

/**
 * Curl, which is refused in four dimensions rather than invented.
 *
 *     GENERIC 4D CURL ≠ 3D CROSS-PRODUCT CURL
 *
 * The general object is d(V♭), a 2-form, and in four dimensions that is not
 * another ordinary 4D vector. Entry 20 v1 declines the operation instead of
 * producing a four-component answer that would look like one.
 */
export function curl(field) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return refuse(FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, "no field");
  }
  return refuse(FIELD_4D_REASON.OPERATION_NOT_ADMITTED_IN_4D,
    "a generic 4D curl vector is not admitted: d(V♭) is a 2-form in four dimensions, and the 3D cross-product curl does not generalise",
    {
      gate: ADMISSION_GATE.DERIVED_OPERATION,
      level: REFUSAL_LEVEL.OPERATION,
      fieldStands: true,
      // Named so that the refusal is a dictionary limit rather than the
      // source being told it left something out.
      dictionaryLimit: true,
    });
}

/** Flux, which needs a surface, an orientation and a measure the field alone has not got. */
export function flux(field, { surface = null } = {}) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return refuse(FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, "no field");
  }
  if (!surface || !surface.oriented) {
    return refuse(FIELD_4D_REASON.MISSING_INTEGRATION_SURFACE,
      "a flux needs an oriented integration surface the source did not establish; the field stands",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  if (!field.metric) {
    return refuse(FIELD_4D_REASON.MISSING_METRIC,
      "a flux needs a measure the source did not declare; the field stands",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, fieldStands: true });
  }
  return Object.freeze({ kind: "FIELD_FLUX", status: FIELD_4D_STATUS.FIELD_VALID });
}

/**
 * A streamline, which a vector field does not already contain.
 *
 *     VECTOR FIELD ⇏ STREAMLINES EXIST AS SOURCE OBJECTS
 *
 * This exists so a renderer cannot add them because the picture looks better
 * with them.
 */
export function streamlineAdmission(field) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return Object.freeze({ admitted: false, reason: FIELD_4D_REASON.INSUFFICIENT_EVIDENCE });
  }
  if (field.valueType !== VALUE_TYPE.VECTOR) {
    return Object.freeze({
      admitted: false, reason: FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED,
      note: "a streamline integrates a vector field; these values are not established as vectors",
    });
  }
  const r = reconstructionAdmission(field);
  if (!r.admitted) {
    return Object.freeze({
      admitted: false, reason: FIELD_4D_REASON.RECONSTRUCTION_NOT_ADMITTED,
      note: "integrating dr/ds = V(r) asserts values between the samples; it is a derived construction, not part of the field",
    });
  }
  return Object.freeze({
    admitted: true, provenance: PROVENANCE.PCS_DERIVED,
    note: "derived construction · solves dr/ds = V(r) · not a source object",
  });
}

// ---------------------------------------------------------------------------
// Projection and degeneration
// ---------------------------------------------------------------------------

/** Project every sample position through the same three coordinates. */
export function projectField(field, indices) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return refuse(FIELD_4D_REASON.INSUFFICIENT_EVIDENCE, "no field");
  }
  if (!Array.isArray(indices) || indices.length !== 3 || new Set(indices).size !== 3
      || indices.some((i) => !Number.isInteger(i) || i < 1 || i > 4)) {
    return refuse(FIELD_4D_REASON.REPRESENTATION_NOT_IMPLEMENTED,
      "a 4D → 3D projection shows three distinct coordinates of four");
  }
  const hides = [1, 2, 3, 4].find((i) => !indices.includes(i));
  const points = field.samples.map((s, i) => Object.freeze({
    index: i,
    at: Object.freeze(indices.map((k) => s.position[k - 1])),
    hidden: s.position[hides - 1],
    value: s.value,
    defined: s.defined,
  }));
  // Several domain positions can land on one display position. They are
  // reported together and never merged: one place on screen then carries
  // several values, which is a fact about the projection and not about the
  // source.
  const byPlace = new Map();
  for (const p of points) {
    const key = p.at.join(",");
    if (!byPlace.has(key)) byPlace.set(key, []);
    byPlace.get(key).push(p);
  }
  const collisions = [...byPlace.values()].filter((g) => g.length > 1).map((g) => Object.freeze({
    at: g[0].at,
    indices: Object.freeze(g.map((p) => p.index)),
    hiddenValues: Object.freeze(g.map((p) => p.hidden)),
    values: Object.freeze(g.map((p) => p.value)),
    merged: false,
  }));
  return Object.freeze({
    kind: "PROJECTED_FIELD_4D",
    status: FIELD_4D_STATUS.FIELD_VALID,
    shows: Object.freeze([...indices]),
    hides,
    points: Object.freeze(points),
    collisions: Object.freeze(collisions),
  });
}

/**
 * Which degeneration this is — never "the field is degenerate".
 *
 * Zero, undefined, missing and a zero projection are four different
 * statements, and a constant field that looks flat is not an absent one.
 */
export function degenerationOf(field, { projected = null, valueProjection = null, tolerance = 1e-12 } = {}) {
  const found = [];
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) {
    return Object.freeze({ kind: "FIELD_DEGENERATION", degenerations: Object.freeze([]) });
  }
  if (field.assignmentRecord === "EMPTY_DOMAIN") found.push(FIELD_DEGENERATION.EMPTY_DOMAIN);
  const defined = field.samples.filter((s) => s.defined);
  if (field.samples.some((s) => isUndefinedValue(s.value))) found.push(FIELD_DEGENERATION.UNDEFINED_AT_POINT);
  if (field.samples.some((s) => isMissingValue(s.value))) found.push(FIELD_DEGENERATION.MISSING_SAMPLE);
  if (defined.length) {
    const isZero = (s) => s.value.every((v) => Math.abs(v) <= tolerance);
    if (defined.every(isZero)) found.push(FIELD_DEGENERATION.GLOBAL_ZERO);
    else if (defined.some(isZero)) found.push(FIELD_DEGENERATION.POINTWISE_ZERO);
    const first = defined[0].value;
    if (defined.length > 1 && defined.every((s) => s.value.every((v, i) => Math.abs(v - first[i]) <= tolerance))
        && !found.includes(FIELD_DEGENERATION.GLOBAL_ZERO)) {
      found.push(FIELD_DEGENERATION.CONSTANT_FIELD);
    }
    if (typeof valueProjection === "function") {
      const zeroed = defined.some((s) => {
        const p = valueProjection(s.value);
        return p.every((v) => Math.abs(v) <= tolerance) && !isZero(s);
      });
      if (zeroed) found.push(FIELD_DEGENERATION.PROJECTED_VALUE_ZERO);
    }
  }
  if (projected && projected.collisions && projected.collisions.length) {
    found.push(FIELD_DEGENERATION.PROJECTED_DOMAIN_COLLAPSE);
  }
  return Object.freeze({
    kind: "FIELD_DEGENERATION",
    degenerations: Object.freeze(found),
    // The implications that must never run backwards.
    pointwiseZeroImpliesGlobalZero: false,
    projectedZeroImpliesValueZero: false,
    undefinedIsZero: false,
    missingIsZero: false,
  });
}

// ---------------------------------------------------------------------------
// Attribution
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  // Questions the source never undertook to answer.
  [FIELD_4D_REASON.FIELD_SEMANTICS_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [FIELD_4D_REASON.CONTINUITY_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [FIELD_4D_REASON.RECONSTRUCTION_NOT_ADMITTED]: "SOURCE_SILENT",
  [FIELD_4D_REASON.MISSING_DIFFERENTIABILITY]: "SOURCE_SILENT",
  [FIELD_4D_REASON.MISSING_METRIC]: "SOURCE_SILENT",
  [FIELD_4D_REASON.MISSING_INTEGRATION_SURFACE]: "SOURCE_SILENT",
  [FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED]: "SOURCE_SILENT",
  // The source's own claim needs what it did not supply.
  [FIELD_4D_REASON.MISSING_DOMAIN]: "SOURCE_INCOMPLETE",
  [FIELD_4D_REASON.MISSING_ASSIGNMENT]: "SOURCE_INCOMPLETE",
  [FIELD_4D_REASON.INCOMPLETE_ASSIGNMENT]: "SOURCE_INCOMPLETE",
  [FIELD_4D_REASON.MISSING_RECONSTRUCTION_METHOD]: "SOURCE_INCOMPLETE",
  [FIELD_4D_REASON.VALUE_ARITY_MISMATCH]: "SOURCE_CONTRADICTION",
  [FIELD_4D_REASON.CONFLICTING_VALUES]: "SOURCE_CONTRADICTION",
  // What PCS cannot do, said as PCS's limit rather than the source's fault.
  [FIELD_4D_REASON.OPERATION_NOT_ADMITTED_IN_4D]: "DICTIONARY_LIMIT",
  [FIELD_4D_REASON.REPRESENTATION_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
  // Nobody has shown whose it is.
  [FIELD_4D_REASON.UNVERIFIED_ASSIGNMENT_SHORTFALL]: "UNATTRIBUTED",
  [FIELD_4D_REASON.TENSORHOOD_UNDECIDABLE]: "UNATTRIBUTED",
  [FIELD_4D_REASON.INVALID_SAMPLE]: "UNATTRIBUTED",
  [FIELD_4D_REASON.INSUFFICIENT_EVIDENCE]: "UNATTRIBUTED",
  [FIELD_4D_REASON.UNKNOWN]: "UNATTRIBUTED",
});

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

export function attributionOf(reason) {
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; classify it rather than letting it fall to the source`);
  }
  return a;
}

/** How far the evidence got, in the same five gates and the same step shape. */
export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  if (!result || result.status === FIELD_4D_STATUS.FIELD_VALID) {
    return Object.freeze({
      kind: "ADMISSION_TRACE_4D",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      steps: Object.freeze(order.map((g) => Object.freeze({
        gate: g, passed: g !== ADMISSION_GATE.DERIVED_OPERATION, stoppedHere: false,
      }))),
      geometryAdmitted: true, level: null, attribution: null,
    });
  }
  const gate = result.gate || ADMISSION_GATE.IDENTITY;
  const idx = order.indexOf(gate);
  return Object.freeze({
    kind: "ADMISSION_TRACE_4D",
    stoppedAt: gate,
    passed: Object.freeze(order.slice(0, Math.max(idx, 0))),
    passedCount: Math.max(idx, 0),
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, passed: i < idx, stoppedHere: g === gate,
    }))),
    geometryAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    attribution: attributionOf(result.reason),
  });
}
