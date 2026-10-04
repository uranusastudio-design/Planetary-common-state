/**
 * Entry 18 — 4D Vector.
 *
 * Written from `primitive-4d-vector-text-spec.md` alone. The schematic has not
 * arrived, and nothing here depends on it: what a vector *is*, what may be
 * refused, and who a refusal belongs to are settled in words before anything
 * is drawn. The renderer comes after the picture is agreed.
 *
 * The entry adds four things to the vocabulary entry 17 established — a tail,
 * components as a displacement, a direction, and a norm that exists only when
 * a metric does. It establishes no second 4D language.
 *
 * FROZEN v1.0, accepted by Alvin 2026-10-04 (「通過 凍結」) after the acceptance
 * walk recorded in ENTRY_18_ACCEPTANCE_2026-10-04.md. Claude does not freeze an
 * entry; this line changed because he said so.
 */

export const VECTOR_4D_SPEC = Object.freeze({
  id: "VECTOR_4D",
  ordinal: 18,
  stage: "FOUR_D_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-04",
  identity: "FOUR_COMPONENT_VECTOR",
  definition: "V = (v₁, v₂, v₃, v₄) — four declared components the source calls a vector",
  component_count: 4,
  invariant: "identity ≠ metric ≠ physical role ≠ displayed arrow",
  supports: Object.freeze([
    "ordered_components", "per_component_units", "per_component_semantic_role",
    "free_and_source_anchored_vectors", "display_anchor_as_representation",
    "declared_basis_relation", "declared_metric_quantity",
    "declared_4d_to_3d_projection", "projected_identity_labelling",
    "proportional_direction", "provenance_tracking",
  ]),
  does_not_imply: Object.freeze([
    "metric", "signature", "norm", "euclidean_structure", "four_velocity",
    "time_as_fourth_component", "point_identity", "spatial_axes",
    "physical_role", "movement", "norm_preserving_projection",
    "angle_preserving_projection", "display_length_as_magnitude",
  ]),
  is_not: Object.freeze([
    "4D Point / State", "Four-velocity", "Spacetime Four-vector",
    "Trajectory", "Field", "Basis", "Displayed 3D Arrow",
  ]),
});

export const VECTOR_4D_STATUS = Object.freeze({
  VECTOR_VALID: "VECTOR_VALID",
  VECTOR_REFUSED: "VECTOR_REFUSED",
});

export const VECTOR_4D_REASON = Object.freeze({
  MISSING_COMPONENT: "MISSING_COMPONENT",
  INVALID_COMPONENT: "INVALID_COMPONENT",
  COMPONENT_COUNT_MISMATCH: "COMPONENT_COUNT_MISMATCH",
  VECTORHOOD_NOT_ESTABLISHED: "VECTORHOOD_NOT_ESTABLISHED",
  MISSING_METRIC: "MISSING_METRIC",
  CONFLICTING_METRIC: "CONFLICTING_METRIC",
  MISSING_BASIS: "MISSING_BASIS",
  UNIT_MISMATCH: "UNIT_MISMATCH",
  INVALID_PROJECTION: "INVALID_PROJECTION",
  PROJECTION_DIMENSION_MISMATCH: "PROJECTION_DIMENSION_MISMATCH",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/** A vector with a tail the source gave, or one with none. */
/**
 * What a refusal takes away.
 *
 * Refusing an identity takes the geometry with it — there is nothing to draw.
 * Refusing an operation leaves the geometry standing and removes only the
 * layer that depended on what is missing. A source that contradicts itself
 * about a metric has not thereby written illegal components, and answering it
 * with a blank frame would say that it had.
 */
export const REFUSAL_LEVEL = Object.freeze({
  IDENTITY: "IDENTITY",
  OPERATION: "OPERATION",
});

/**
 * Where the evidence stopped.
 *
 * Three refusals that all draw no geometry are not one refusal. A reader who
 * covers the words should still see the difference, and the difference is not
 * a colour — it is how far the evidence got: values with no identity, an
 * identity with a gap in its record, an identity with no record at all.
 *
 *     Identity → Data presence → Completeness → Representation → Derived operation
 *
 * Presence stays separate from completeness because ABSENT is not INCOMPLETE:
 * a record with a hole in it and no record at all are different states for the
 * source, for the attribution and for the reader. Entries 19 to 21 meet the
 * same split — trajectory samples absent against incomplete, field values
 * absent against incomplete, a basis absent against partly specified — so
 * flattening it here to save a gate only moves the work.
 */
export const ADMISSION_GATE = Object.freeze({
  IDENTITY: "IDENTITY",
  DATA_PRESENCE: "DATA_PRESENCE",
  COMPLETENESS: "COMPLETENESS",
  REPRESENTATION: "REPRESENTATION",
  DERIVED_OPERATION: "DERIVED_OPERATION",
});

export const VECTOR_KIND = Object.freeze({
  FREE: "FREE",
  SOURCE_ANCHORED: "SOURCE_ANCHORED",
});

export const SEMANTIC_ROLE = Object.freeze({
  SPACE: "SPACE", TIME: "TIME", PARAMETER: "PARAMETER",
  STATE_VARIABLE: "STATE_VARIABLE", PHASE: "PHASE", SCALE: "SCALE",
  OTHER: "OTHER", UNKNOWN: "UNKNOWN",
});

export const PROVENANCE = Object.freeze({
  SOURCE_STATED: "SOURCE_STATED",
  SOURCE_DERIVED: "SOURCE_DERIVED",
  PCS_DERIVED: "PCS_DERIVED",
  PCS_REPRESENTATION: "PCS_REPRESENTATION",
  UNKNOWN_PROVENANCE: "UNKNOWN_PROVENANCE",
});

/**
 * A metric's signature, as the source declared it. There is no default: a
 * four-component vector has no length until someone says how to measure one,
 * and (+,−,−,−) is a convention of one field rather than a fact about tuples.
 */
export const SIGNATURE = Object.freeze({
  POSITIVE_DEFINITE: "POSITIVE_DEFINITE",
  INDEFINITE: "INDEFINITE",
});

export const MISSING = Object.freeze({ missing: true });
const isMissing = (v) => v === MISSING || v === null || v === undefined
  || (v && typeof v === "object" && v.missing === true);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "VECTOR_4D", status: VECTOR_4D_STATUS.VECTOR_REFUSED, reason, detail, ...extra,
});

// ---------------------------------------------------------------------------
// Components
// ---------------------------------------------------------------------------

/**
 * One component of a four-component vector.
 *
 * Symbols default to v₁…v₄ and roles to UNKNOWN. A component written `t` is
 * still UNKNOWN: entry 17 settled that a name is a claim, and 18 does not get
 * to make the claim more cheaply.
 */
export function component({
  index, symbol = null, value,
  unit = null,
  semanticRole = SEMANTIC_ROLE.UNKNOWN,
  provenance = PROVENANCE.SOURCE_STATED,
} = {}) {
  if (!Number.isInteger(index) || index < 1 || index > 4) {
    return refuse(VECTOR_4D_REASON.COMPONENT_COUNT_MISMATCH, `a component index must be 1…4, got ${index}`);
  }
  if (!Object.hasOwn(SEMANTIC_ROLE, semanticRole)) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, `unknown semantic role ${semanticRole}`);
  }
  if (!Object.hasOwn(PROVENANCE, provenance)) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, `unknown provenance ${provenance}`);
  }
  const missing = isMissing(value);
  if (!missing && (typeof value !== "number" || !Number.isFinite(value))) {
    return refuse(VECTOR_4D_REASON.INVALID_COMPONENT, `component ${index} must be a finite number or MISSING`);
  }
  return Object.freeze({
    kind: "COMPONENT_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    index, symbol: symbol ?? `v${index}`,
    value: missing ? MISSING : value,
    present: !missing,
    unit, semanticRole, provenance,
  });
}

// ---------------------------------------------------------------------------
// The vector
// ---------------------------------------------------------------------------

/**
 * A four-component vector.
 *
 * `vectorhood` is the evidence that the source called this thing a vector, and
 * it is required. Four numbers in a row are not a vector: the same tuple may
 * be a point, a state, a parameter list or a row of a matrix, and choosing
 * between those is the source's job. Without it the entry refuses by name
 * rather than guessing.
 *
 * Everything else is optional, and its absence is not a defect. A vector with
 * no metric is a vector; it simply has no length.
 */
export function vector4D({
  components,
  vectorhood = null,
  tail = null,
  basis = null,
  metric = null,
  label = null,
  frame = null,
  provenance = PROVENANCE.SOURCE_STATED,
} = {}) {
  // A vector the source names and never writes down. Its identity is
  // established and its record is empty — which is not the same as a record
  // with a hole in it, and not the same as four numbers nobody called a
  // vector. Three states, three different pictures.
  if (components == null || (Array.isArray(components) && components.length === 0)) {
    if (vectorhood && vectorhood.stated === true) {
      return refuse(VECTOR_4D_REASON.MISSING_COMPONENT,
        "the source names a four-component vector and writes no components for it at all",
        {
          gate: ADMISSION_GATE.DATA_PRESENCE,
          level: REFUSAL_LEVEL.IDENTITY,
          identityEstablished: true,
          componentRecord: "ABSENT",
          slots: Object.freeze([]),
        });
    }
  }
  if (!Array.isArray(components) || components.length !== 4) {
    return refuse(VECTOR_4D_REASON.COMPONENT_COUNT_MISMATCH,
      `a four-component vector needs four components, got ${Array.isArray(components) ? components.length : typeof components}`);
  }
  for (const c of components) {
    if (!c || c.kind !== "COMPONENT_4D") {
      return refuse(VECTOR_4D_REASON.INVALID_COMPONENT, "each component must be built by component()");
    }
    if (c.status !== VECTOR_4D_STATUS.VECTOR_VALID) return c;
  }
  const indices = components.map((c) => c.index).sort((a, b) => a - b);
  if (indices.join() !== "1,2,3,4") {
    return refuse(VECTOR_4D_REASON.COMPONENT_COUNT_MISMATCH, `components must be indexed 1…4 once each, got ${indices.join(", ")}`);
  }
  const ordered = [...components].sort((a, b) => a.index - b.index);

  // The identity gate. A source that never called it a vector has not given
  // PCS one, and reading four numbers is not evidence that it did.
  if (!vectorhood || vectorhood.stated !== true) {
    return refuse(VECTOR_4D_REASON.VECTORHOOD_NOT_ESTABLISHED,
      "four components alone do not establish a vector: the same tuple may be a point, a state or an unrelated list, and only the source may decide",
      {
        gate: ADMISSION_GATE.IDENTITY,
        level: REFUSAL_LEVEL.IDENTITY,
        // The values are kept and shown. Nothing is missing here — what is
        // missing is the evidence for calling them a vector.
        sourceRecord: Object.freeze(ordered.map((c) => (c.present ? c.value : null))),
      });
  }

  const missing = ordered.filter((c) => !c.present).map((c) => c.index);
  if (missing.length) {
    return refuse(VECTOR_4D_REASON.MISSING_COMPONENT,
      `the source names a four-component vector and leaves component${missing.length > 1 ? "s" : ""} ${missing.join(", ")} without a value`,
      {
        gate: ADMISSION_GATE.COMPLETENESS,
        level: REFUSAL_LEVEL.IDENTITY,
        missingComponents: Object.freeze(missing),
        // The slots, so a picture can show which one is empty rather than
        // saying only that something is.
        slots: Object.freeze(ordered.map((c) => Object.freeze({ index: c.index, symbol: c.symbol, present: c.present, value: c.present ? c.value : null }))),
      });
  }

  if (tail != null && !isTail(tail)) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a tail must be four numbers the source placed the vector at");
  }
  if (basis != null && !isBasis(basis)) {
    return refuse(VECTOR_4D_REASON.MISSING_BASIS, "a declared basis must name four basis elements");
  }
  // A metric the source contradicts itself about does not make its components
  // illegal. The vector is built, the metric is not, and the operations that
  // needed it stop — one refusal, at the level where the fault actually is.
  const metricProblem = metric != null ? metricFault(metric) : null;

  const units = ordered.map((c) => c.unit);
  return Object.freeze({
    kind: "VECTOR_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    vectorId: label || `V_${ordered.map((c) => c.value).join("_")}`,
    components: Object.freeze(ordered),
    values: Object.freeze(ordered.map((c) => c.value)),
    symbols: Object.freeze(ordered.map((c) => c.symbol)),
    units: Object.freeze(units),
    semanticRoles: Object.freeze(ordered.map((c) => c.semanticRole)),
    homogeneousUnits: units.every((u) => u === units[0]),
    vectorKind: tail ? VECTOR_KIND.SOURCE_ANCHORED : VECTOR_KIND.FREE,
    tail: tail ? Object.freeze([...tail]) : null,
    // A basis relation exists when the source declares one. Without it the
    // components are a record, not a decomposition in anybody's basis.
    basis: basis ? Object.freeze({ ...basis }) : null,
    basisRelation: basis ? "SOURCE_DECLARED" : "NOT_STATED",
    metric: metric && !metricProblem ? Object.freeze({ ...metric }) : null,
    metricStatus: metric == null ? "NOT_DECLARED" : metricProblem ? "CONTRADICTORY" : "DECLARED",
    metricFault: metricProblem ? Object.freeze({ reason: metricProblem.reason, detail: metricProblem.detail }) : null,
    frame, provenance,
    vectorhood: Object.freeze({ ...vectorhood }),
  });
}

const isTail = (t) => Array.isArray(t) && t.length === 4 && t.every((n) => typeof n === "number" && Number.isFinite(n));
const isBasis = (b) => !!b && Array.isArray(b.elements) && b.elements.length === 4;

function metricFault(metric) {
  if (!Object.hasOwn(SIGNATURE, metric.signature ?? "")) {
    return refuse(VECTOR_4D_REASON.MISSING_METRIC, `a declared metric must state its signature, got ${metric.signature}`);
  }
  if (!Array.isArray(metric.diagonal) || metric.diagonal.length !== 4 || !metric.diagonal.every((n) => typeof n === "number" && Number.isFinite(n))) {
    return refuse(VECTOR_4D_REASON.MISSING_METRIC, "a declared metric must give four finite diagonal entries");
  }
  const positive = metric.diagonal.every((g) => g > 0);
  if (positive !== (metric.signature === SIGNATURE.POSITIVE_DEFINITE)) {
    return refuse(VECTOR_4D_REASON.CONFLICTING_METRIC,
      `the declared signature ${metric.signature} does not match the diagonal ${metric.diagonal.join(", ")}`);
  }
  return null;
}

/**
 * A metric the source declared, as a diagonal form.
 *
 * Nothing constructs one by default. A Euclidean metric is a claim about the
 * source's own structure, and four matching units are not that claim — entry
 * 17 settled the same point for coordinates.
 */
export function declaredMetric({ diagonal, signature, unit = null, label = null } = {}) {
  const metric = { kind: "METRIC_4D", diagonal, signature, unit, label, provenance: PROVENANCE.SOURCE_STATED };
  const bad = metricFault(metric);
  if (bad) return bad;
  return Object.freeze({ ...metric, status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null });
}

/**
 * g(V, V), and a norm only where one exists.
 *
 * With an indefinite metric the quantity may be positive, negative or zero, so
 * it is reported as a metric quantity and not as a length. Calling every
 * metric quantity a length is how an interval becomes a distance and a
 * spacelike separation acquires an imaginary one.
 */
export function metricQuantity(vector) {
  if (!vector || vector.kind !== "VECTOR_4D" || vector.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a valid four-component vector is required");
  }
  if (vector.metricStatus === "CONTRADICTORY") {
    return refuse(VECTOR_4D_REASON.CONFLICTING_METRIC,
      `the source contradicts itself about the metric, so no metric quantity is computed; the components remain what the source wrote — ${vector.metricFault.detail}`,
      { level: REFUSAL_LEVEL.OPERATION, gate: ADMISSION_GATE.DERIVED_OPERATION });
  }
  if (!vector.metric) {
    return refuse(VECTOR_4D_REASON.MISSING_METRIC,
      "the source declares no metric, so this vector has components and no length; nothing here is a defect in the source",
      { level: REFUSAL_LEVEL.OPERATION, gate: ADMISSION_GATE.DERIVED_OPERATION });
  }
  const g = vector.metric.diagonal;
  const quantity = vector.values.reduce((sum, v, i) => sum + g[i] * v * v, 0);
  const definite = vector.metric.signature === SIGNATURE.POSITIVE_DEFINITE;
  return Object.freeze({
    kind: "METRIC_QUANTITY",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    quantity,
    sign: quantity > 0 ? "POSITIVE" : quantity < 0 ? "NEGATIVE" : "ZERO",
    // A norm is offered only when the metric makes one meaningful for this
    // vector. Under an indefinite metric a negative quantity has no real root,
    // and taking its absolute value first would be inventing a length.
    norm: definite || quantity > 0 ? Math.sqrt(quantity) : null,
    normAvailable: definite || quantity > 0,
    signature: vector.metric.signature,
    provenance: PROVENANCE.SOURCE_STATED,
  });
}

// ---------------------------------------------------------------------------
// Projection
// ---------------------------------------------------------------------------

/**
 * The vector as this projection shows it.
 *
 * The result is labelled P(V) and never V. The arrow a reader sees is not the
 * source's vector, and a label that says otherwise is the whole misreading
 * this entry exists to prevent.
 *
 * `lengthComparable` is false whenever the source declared no metric — and
 * then the report may not even say the length changed, because there was no
 * source length to change. The honest sentence is that the component
 * representation changed.
 */
export function projectVector(vector, indices, { name = null } = {}) {
  if (!vector || vector.kind !== "VECTOR_4D" || vector.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a valid four-component vector is required");
  }
  if (!Array.isArray(indices) || indices.length !== 3) {
    return refuse(VECTOR_4D_REASON.PROJECTION_DIMENSION_MISMATCH, "a 4D→3D projection selects exactly three components");
  }
  if (new Set(indices).size !== 3 || indices.some((i) => !Number.isInteger(i) || i < 1 || i > 4)) {
    return refuse(VECTOR_4D_REASON.INVALID_PROJECTION, `three distinct component indices in 1…4 are required, got ${indices.join(", ")}`);
  }
  const hidden = [1, 2, 3, 4].filter((i) => !indices.includes(i));
  const shownSymbols = indices.map((i) => vector.symbols[i - 1]);
  const projectionName = name || `P${indices.join("")}`;
  return Object.freeze({
    kind: "PROJECTED_VECTOR_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    // The name the picture must carry. Not "V".
    label: `${projectionName}(${vector.vectorId})`,
    projection: projectionName,
    matrix: matrixFor(indices),
    shows: Object.freeze([...indices]),
    hides: Object.freeze(hidden),
    shownSymbols: Object.freeze(shownSymbols),
    components3: Object.freeze(indices.map((i) => vector.values[i - 1])),
    // The source is carried alongside, because a reader has to be able to see
    // both at once to know that one is not the other.
    sourceComponents: Object.freeze([...vector.values]),
    hiddenComponents: Object.freeze(hidden.map((i) => ({ index: i, symbol: vector.symbols[i - 1], value: vector.values[i - 1], unit: vector.units[i - 1] }))),
    lengthComparable: !!vector.metric,
    lengthNote: vector.metric
      ? "the projection does not in general preserve the declared norm or angle"
      : "no source metric was established, so source and projection cannot be compared by length; what changed is the component representation",
    provenance: PROVENANCE.PCS_REPRESENTATION,
  });
}

const matrixFor = (indices) => `[${[1, 2, 3].map((row) => [1, 2, 3, 4].map((col) => (indices[row - 1] === col ? 1 : 0)).join(" ")).join(" | ")}]`;

/**
 * Two vectors whose projections coincide.
 *
 * Kept for the same reason entry 17 keeps it for states: a shared arrow on
 * screen is a property of the projection, never evidence that the sources are
 * the same vector.
 */
export function projectedCollision(a, b) {
  if (!a || !b || a.kind !== "PROJECTED_VECTOR_4D" || b.kind !== "PROJECTED_VECTOR_4D") {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "two projected vectors are required");
  }
  const same = a.projection === b.projection
    && a.components3.every((v, i) => v === b.components3[i]);
  const identical = a.sourceComponents.every((v, i) => v === b.sourceComponents[i]);
  return Object.freeze({
    kind: "PROJECTED_COLLISION_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    collides: same,
    sameSourceVector: identical,
    merged: false,
    note: same && !identical
      ? "two different four-component vectors are drawn as one arrow under this projection; that is a property of the projection and never a reason to merge them"
      : null,
  });
}

// ---------------------------------------------------------------------------
// Representation
// ---------------------------------------------------------------------------

/**
 * Where a free vector's arrow begins.
 *
 * A free vector has no tail. To draw it at all the renderer must pick one, and
 * the picture then owes the reader the admission that it did. An anchored
 * vector's tail comes from the source and may not be moved.
 */
export function displayAnchor(vector, at) {
  if (!vector || vector.kind !== "VECTOR_4D" || vector.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a valid four-component vector is required");
  }
  if (vector.vectorKind === VECTOR_KIND.SOURCE_ANCHORED) {
    return Object.freeze({
      kind: "VECTOR_ANCHOR_4D",
      status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
      at: Object.freeze([...vector.tail]),
      provenance: PROVENANCE.SOURCE_STATED,
      note: "the source placed this vector; its tail is part of what it states",
    });
  }
  if (!isTail(at)) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a display anchor must be four finite numbers");
  }
  return Object.freeze({
    kind: "VECTOR_ANCHOR_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    at: Object.freeze([...at]),
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: "this vector is free; the source does not place it, and this tail is the picture's choice",
  });
}

/**
 * How long the arrow is drawn, and what that length is allowed to mean.
 *
 * A reader reads the length of an arrow whether or not the report discusses
 * it, so the picture states which layer the length belongs to instead of
 * staying silent and hoping.
 */
export function displayLength(vector, factor = 1) {
  if (!vector || vector.kind !== "VECTOR_4D" || vector.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "a valid four-component vector is required");
  }
  if (!Number.isFinite(factor) || factor <= 0) {
    return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, `a display scale must be positive and finite, got ${factor}`);
  }
  const quantity = vector.metric ? metricQuantity(vector) : null;
  return Object.freeze({
    kind: "VECTOR_DISPLAY_LENGTH_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    factor,
    // The source is untouched by a rendering decision. Scaling for visibility
    // changes the picture and nothing else.
    sourceValues: Object.freeze([...vector.values]),
    metricEstablished: !!vector.metric,
    declaration: vector.metric
      ? (quantity.normAvailable
        ? ["SOURCE METRIC QUANTITY", `g(V,V) = ${quantity.quantity}`, `norm = ${quantity.norm}`]
        : ["SOURCE METRIC QUANTITY", `g(V,V) = ${quantity.quantity}`, "no real norm under this signature"])
      : ["NO METRIC ESTABLISHED", "DISPLAY LENGTH ONLY", "NO SOURCE NORM CLAIMED"],
    provenance: PROVENANCE.PCS_REPRESENTATION,
  });
}

/**
 * Direction, as far as it can be had without a metric.
 *
 * Two vectors being scalar multiples is a fact about components and survives
 * having no metric. An angle is not: the angle on screen belongs to the
 * projection and the display, not to the source.
 */
export function proportionalDirection(a, b, { tolerance = 1e-12 } = {}) {
  for (const v of [a, b]) {
    if (!v || v.kind !== "VECTOR_4D" || v.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
      return refuse(VECTOR_4D_REASON.INSUFFICIENT_EVIDENCE, "two valid four-component vectors are required");
    }
  }
  const nonZero = a.values.findIndex((v) => Math.abs(v) > tolerance);
  if (nonZero < 0 || b.values.every((v) => Math.abs(v) <= tolerance)) {
    return Object.freeze({
      kind: "VECTOR_DIRECTION_4D", status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
      proportional: false, ratio: null,
      note: "a zero vector has no direction to compare",
    });
  }
  const ratio = b.values[nonZero] / a.values[nonZero];
  const proportional = a.values.every((v, i) => Math.abs(b.values[i] - ratio * v) <= tolerance * Math.max(1, Math.abs(b.values[i])));
  return Object.freeze({
    kind: "VECTOR_DIRECTION_4D",
    status: VECTOR_4D_STATUS.VECTOR_VALID, reason: null, detail: null,
    proportional,
    ratio: proportional ? ratio : null,
    note: "proportionality is a statement about components; an angle would need a metric the source has not declared",
  });
}

// ---------------------------------------------------------------------------
// Attribution
// ---------------------------------------------------------------------------

/**
 * Whose limit a refusal is, by the five classes the binder already uses. No
 * sixth class is invented for this entry.
 *
 * Throws on a reason nobody has classified, so a new refusal cannot quietly
 * default to blaming the source — the same guard entry 17's binder keeps.
 */
const ATTRIBUTION = Object.freeze({
  COMPONENT_COUNT_MISMATCH: "SOURCE_INCOMPLETE",
  // Recorded, never diagnosed here. See attributionOf.
  MISSING_COMPONENT: "UNATTRIBUTED",
  MISSING_BASIS: "SOURCE_SILENT",
  INVALID_COMPONENT: "SOURCE_INCOMPLETE",
  CONFLICTING_METRIC: "SOURCE_CONTRADICTION",
  // Not a defect. A vector without a metric is a vector; it has no length, and
  // the source was never obliged to give it one.
  MISSING_METRIC: "SOURCE_SILENT",
  UNIT_MISMATCH: "SOURCE_SILENT",
  REPRESENTATION_NOT_IMPLEMENTED: "DICTIONARY_LIMIT",
  INVALID_PROJECTION: "DICTIONARY_LIMIT",
  PROJECTION_DIMENSION_MISMATCH: "DICTIONARY_LIMIT",
  // A bare tuple: PCS cannot tell whether the source failed to say it was a
  // vector or whether it never was one. Responsibility is not assigned.
  VECTORHOOD_NOT_ESTABLISHED: "UNATTRIBUTED",
  INSUFFICIENT_EVIDENCE: "UNATTRIBUTED",
  UNKNOWN: "UNATTRIBUTED",
});

/**
 * Whose limit a refusal is.
 *
 * Two of these were ruled to belong elsewhere, and the ruling moved the
 * responsibility rather than passing it in. A missing basis is recorded as the
 * source being silent and nothing more: an operation that wants a basis may
 * not rewrite that silence into the source's incompleteness. A short component
 * record is UNATTRIBUTED here, because whether the shortfall is in the
 * manuscript or in the reading is a question about evidence this module has
 * never seen.
 *
 *     Binder detects insufficiency. Evidence layer attributes causality.
 */
export function attributionOf(reason) {
  const attribution = ATTRIBUTION[reason];
  if (!attribution) {
    throw new Error(`entry 18 has no attribution for ${reason}; classify it rather than letting it fall to the source`);
  }
  return attribution;
}

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/**
 * The pipeline, with the point it stopped at.
 *
 * This is what a refusal picture draws. PCS already had the sequence —
 * evidence, identity, components, representation, derived operation — and a
 * refusal is simply the place it got to. Drawing that is drawing the reason,
 * which is the whole of what a refusal owes a reader; a grey box saying
 * "nothing was drawn" says only that something is absent and never how far
 * the reading got.
 *
 * Accepts a vector or any refusal this module produces.
 */
export function admissionTrace(result) {
  // Presence before completeness: a record must exist before it can be asked
  // whether it is whole. My own order had them the other way round, which the
  // schematic's four-gate bar then agreed with — two readings agreeing is not
  // verification, and it took the dependency to settle it.
  const ORDER = [ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS, ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION];
  const admitted = result && result.status === VECTOR_4D_STATUS.VECTOR_VALID;
  // A valid vector has passed everything up to its representation; whether a
  // derived operation succeeds is a separate question nobody has asked yet.
  const stoppedAt = admitted ? null : (result && result.gate) || null;
  const index = stoppedAt ? ORDER.indexOf(stoppedAt) : ORDER.length;
  const steps = ORDER.map((gate, i) => Object.freeze({
    gate,
    passed: stoppedAt ? i < index : gate !== ADMISSION_GATE.DERIVED_OPERATION,
    stoppedHere: gate === stoppedAt,
  }));
  return Object.freeze({
    kind: "ADMISSION_TRACE_4D",
    steps: Object.freeze(steps),
    stoppedAt,
    // Whether anything may be drawn at all. A refusal before the
    // representation gate leaves nothing to draw; one after it leaves the
    // geometry standing and removes only what depended on the missing thing.
    geometryAdmitted: admitted || (!!stoppedAt && ORDER.indexOf(stoppedAt) > ORDER.indexOf(ADMISSION_GATE.REPRESENTATION)),
    level: admitted ? null : (result && result.level) || null,
    reason: admitted ? null : (result && result.reason) || null,
    attribution: admitted ? null : attributionOf(result.reason),
  });
}

