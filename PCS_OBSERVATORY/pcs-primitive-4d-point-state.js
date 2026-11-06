/**
 * pcs-primitive-4d-point-state.js — four coordinates, kept whole.
 *
 *   X = (q₁, q₂, q₃, q₄),  X ∈ M⁴
 *
 * Entry 17, and the first object outside the completed 3D dictionary. Spec and
 * scope in primitive-4d-point-state-design-notes.md, GPT's canonical text; the
 * schematic beside it is a reference only, and nothing here is read off it.
 *
 * The 3D dictionary asked what shape a thing is. This asks something earlier:
 * what belongs to the object *before* anyone decides how many dimensions a
 * viewer can see. So the first invariant of the whole stage is
 *
 *   4D identity ≠ 3D projection
 *
 * and the module's job is to hold a four-coordinate state intact through every
 * operation that shows fewer than four.
 *
 * Six things it will not do.
 *
 * It will not call the fourth coordinate time. That is a declaration, not a
 * shape of the data: q₄ may be a parameter, a phase, a temperature, a scale, or
 * unknown — and UNKNOWN stays UNKNOWN rather than becoming a guess.
 *
 * It will not invent a metric. Four numbers are four numbers; √(Σqᵢ²) is a
 * distance only where a declared coordinate space and metric say so, and
 * (m, m, m, K) is a four-coordinate state rather than a Euclidean ℝ⁴ point.
 *
 * It will not let a hidden coordinate become an absent one. Choosing to show
 * three of four changes the picture; the state still has four.
 *
 * It will not let an encoding become geometry. q₄ drawn as colour is
 * representation metadata, not a claim about the object's colour.
 *
 * It will not deduplicate a projection collision. (1,2,3,4) and (1,2,3,9) land
 * on the same (1,2,3), and the answer stays "there are two source states here".
 *
 * And it will not read identity back off the picture. A camera rotates the 3D
 * representation; it does not change X or the declared projection.
 */

export const POINT_STATE_4D_SPEC = Object.freeze({
  id: "POINT_STATE_4D",
  ordinal: 17,
  stage: "FOUR_D_REPRESENTATION",
  version: "1.0",
  identity: "FOUR_COORDINATE_POINT_STATE",
  definition: "X = (q₁, q₂, q₃, q₄) ∈ M⁴ — four independent declared coordinates",
  coordinate_count: 4,
  invariant: "4D identity ≠ 3D projection",
  supports: Object.freeze([
    "ordered_coordinates", "per_coordinate_semantic_role", "per_coordinate_units",
    "per_coordinate_domain", "coordinate_frame_metadata", "unknown_semantics",
    "partial_state_status", "coordinate_selection", "fixed_coordinate_condition",
    "declared_4d_to_3d_projection", "nonspatial_coordinate_encoding",
    "projection_collision_preservation", "provenance_tracking",
  ]),
  does_not_imply: Object.freeze([
    "time_as_fourth_coordinate", "four_spatial_dimensions", "euclidean_metric",
    "spacetime_metric", "vector_identity", "trajectory_identity", "field_identity",
    "manifold_structure", "physical_distance", "physical_color", "source_animation",
    "tesseract_geometry", "lossless_3d_projection",
  ]),
  represents: null,
  is_not: Object.freeze([
    "Spacetime Event", "Tesseract", "4D Vector", "Trajectory", "Field",
    "Manifold", "Euclidean R4 Point", "Phenomenon",
  ]),
});

export const STATE_STATUS = Object.freeze({
  STATE_VALID: "STATE_VALID",
  STATE_REFUSED: "STATE_REFUSED",
});

/** The fifteen status names, fixed with GPT before any code was written. */
export const STATE_REASON = Object.freeze({
  MISSING_COORDINATE: "MISSING_COORDINATE",
  INVALID_COORDINATE: "INVALID_COORDINATE",
  COORDINATE_COUNT_MISMATCH: "COORDINATE_COUNT_MISMATCH",
  UNKNOWN_COORDINATE_ROLE: "UNKNOWN_COORDINATE_ROLE",
  UNIT_MISMATCH: "UNIT_MISMATCH",
  FRAME_MISMATCH: "FRAME_MISMATCH",
  MISSING_FRAME_TRANSFORM: "MISSING_FRAME_TRANSFORM",
  MISSING_METRIC: "MISSING_METRIC",
  INVALID_PROJECTION: "INVALID_PROJECTION",
  PROJECTION_DIMENSION_MISMATCH: "PROJECTION_DIMENSION_MISMATCH",
  PROJECTION_COLLISION: "PROJECTION_COLLISION",
  AMBIGUOUS_TIME_COORDINATE: "AMBIGUOUS_TIME_COORDINATE",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/** What a coordinate means. Declared by the source, or UNKNOWN. Never guessed. */
export const SEMANTIC_ROLE = Object.freeze({
  SPACE: "SPACE",
  TIME: "TIME",
  PARAMETER: "PARAMETER",
  STATE_VARIABLE: "STATE_VARIABLE",
  PHASE: "PHASE",
  SCALE: "SCALE",
  OTHER: "OTHER",
  UNKNOWN: "UNKNOWN",
});

export const PROVENANCE = Object.freeze({
  SOURCE_STATED: "SOURCE_STATED",
  SOURCE_DERIVED: "SOURCE_DERIVED",
  PCS_DERIVED: "PCS_DERIVED",
  MODEL_INFERENCE: "MODEL_INFERENCE",
  PCS_REPRESENTATION: "PCS_REPRESENTATION",
  UNKNOWN_PROVENANCE: "UNKNOWN_PROVENANCE",
});

/**
 * Whether the tuple is merely four coordinates, or genuinely a point of a real
 * four-dimensional coordinate space. The stronger claim needs evidence, and
 * (m, m, m, K) does not have it.
 */
export const SPACE_CLASS = Object.freeze({
  FOUR_COORDINATE_STATE: "FOUR_COORDINATE_STATE",
  EUCLIDEAN_R4_POINT: "EUCLIDEAN_R4_POINT",
});

export const COMPLETENESS = Object.freeze({
  COMPLETE: "COMPLETE",
  PARTIAL: "PARTIAL",
});

export const PROJECTION_TYPE = Object.freeze({
  COORDINATE_DROP: "COORDINATE_DROP",
  COORDINATE_SELECT: "COORDINATE_SELECT",
  LINEAR_PROJECTION: "LINEAR_PROJECTION",
  CUSTOM_DECLARED: "CUSTOM_DECLARED",
  NONE: "NONE",
});

/** Non-spatial channels a coordinate may be encoded through. */
export const ENCODING_CHANNEL = Object.freeze({
  COLOR: "COLOR", OPACITY: "OPACITY", SIZE: "SIZE",
  GLYPH: "GLYPH", LABEL: "LABEL", ANIMATION: "ANIMATION",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "POINT_STATE_4D", status: STATE_STATUS.STATE_REFUSED, reason, detail, ...extra,
});

/** The missing-value marker. A coordinate may be absent without being zero. */
export const MISSING = Object.freeze({ missing: true });
const isMissing = (v) => v === MISSING || v === null || v === undefined
  || (v && typeof v === "object" && v.missing === true);

// ---------------------------------------------------------------------------
// Coordinates
// ---------------------------------------------------------------------------

/**
 * One coordinate of a 4D state.
 *
 * `semanticRole` defaults to UNKNOWN rather than to anything convenient, and a
 * symbol named `t` buys nothing: the role is a declaration or it is unknown.
 */
export function coordinate({
  index, symbol = null, value,
  unit = null,
  semanticRole = SEMANTIC_ROLE.UNKNOWN,
  frame = null, origin = null, scale = null,
  provenance = PROVENANCE.SOURCE_STATED,
  uncertainty = null,
  periodicity = null,
  domain = null,
} = {}) {
  if (!Number.isInteger(index) || index < 1 || index > 4) {
    return refuse(STATE_REASON.COORDINATE_COUNT_MISMATCH, `a coordinate index must be 1…4, got ${index}`);
  }
  if (!Object.hasOwn(SEMANTIC_ROLE, semanticRole)) {
    return refuse(STATE_REASON.UNKNOWN_COORDINATE_ROLE, `unknown semantic role ${semanticRole}`);
  }
  if (!Object.hasOwn(PROVENANCE, provenance)) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, `unknown provenance ${provenance}`);
  }
  const missing = isMissing(value);
  if (!missing && typeof value !== "number") {
    return refuse(STATE_REASON.INVALID_COORDINATE, `coordinate ${index} must be a number or MISSING, got ${typeof value}`);
  }
  if (!missing && !Number.isFinite(value)) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `coordinate ${index} is ${value}`);
  }
  if (periodicity != null && (!Number.isFinite(periodicity) || periodicity <= 0)) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `a declared period must be positive and finite, got ${periodicity}`);
  }
  if (domain != null && !isDomain(domain)) {
    return refuse(STATE_REASON.INVALID_COORDINATE, "a coordinate domain must declare its own membership test or bounds");
  }
  if (!missing && domain != null && !inDomain(domain, value)) {
    return refuse(STATE_REASON.INVALID_COORDINATE,
      `coordinate ${index} = ${value} lies outside its declared domain ${domainName(domain)}`);
  }
  if (uncertainty != null && (!Number.isFinite(uncertainty) || uncertainty < 0)) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `an uncertainty must be a non-negative finite number, got ${uncertainty}`);
  }
  return Object.freeze({
    kind: "COORDINATE_4D",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    index, symbol: symbol ?? `q${index}`,
    value: missing ? MISSING : value,
    present: !missing,
    unit, semanticRole, frame, origin, scale, provenance,
    uncertainty, periodicity, domain,
  });
}

function isDomain(d) {
  if (typeof d !== "object" || d === null) return false;
  if (typeof d.contains === "function") return true;
  return Number.isFinite(d.min) && Number.isFinite(d.max) && d.max > d.min;
}
function inDomain(d, v) {
  if (typeof d.contains === "function") return d.contains(v) === true;
  return v >= d.min && v <= d.max;
}
function domainName(d) {
  return d.name ?? (typeof d.contains === "function" ? "a declared membership test" : `[${d.min}, ${d.max}]`);
}

// ---------------------------------------------------------------------------
// The state
// ---------------------------------------------------------------------------

/**
 * X = (q₁, q₂, q₃, q₄).
 *
 * Order is part of the representation, so the four coordinates arrive as an
 * ordered list and keep their indices. A state with one coordinate missing is
 * PARTIAL, not invalid — it is still a faithful record of what the source
 * supplied — but it may be insufficient for a particular representation, which
 * is a separate question answered by `buildability`.
 *
 * `spaceClass` is FOUR_COORDINATE_STATE unless the caller declares the stronger
 * EUCLIDEAN_R4_POINT, and that declaration is refused when the coordinates do
 * not share a unit, because four numbers in metres, metres, metres and kelvin
 * are not a point of Euclidean ℝ⁴ however they are typed.
 */
export function pointState4D({
  stateId = null,
  coordinates,
  ambientSpace = null,
  frame = null,
  spaceClass = SPACE_CLASS.FOUR_COORDINATE_STATE,
  metric = null,
  provenance = PROVENANCE.SOURCE_STATED,
} = {}) {
  if (!Array.isArray(coordinates)) {
    return refuse(STATE_REASON.COORDINATE_COUNT_MISMATCH, "a 4D state needs an ordered list of coordinates");
  }
  if (coordinates.length !== 4) {
    return refuse(STATE_REASON.COORDINATE_COUNT_MISMATCH,
      `a 4D state has four coordinates; ${coordinates.length} were given`);
  }
  for (let i = 0; i < 4; i += 1) {
    const c = coordinates[i];
    if (!c || c.kind !== "COORDINATE_4D") {
      return refuse(STATE_REASON.INVALID_COORDINATE, `entry ${i + 1} is not a coordinate`);
    }
    if (c.status !== STATE_STATUS.STATE_VALID) {
      return refuse(c.reason, `coordinate ${i + 1} was refused: ${c.detail}`);
    }
    if (c.index !== i + 1) {
      return refuse(STATE_REASON.COORDINATE_COUNT_MISMATCH,
        `coordinate at position ${i + 1} declares index ${c.index}; order is part of the representation`);
    }
  }
  if (typeof stateId !== "string" || !stateId.trim()) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE,
      "the state must be named, or two source states become one identity");
  }
  if (!Object.hasOwn(SPACE_CLASS, spaceClass)) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, `unknown space class ${spaceClass}`);
  }
  if (!Object.hasOwn(PROVENANCE, provenance)) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, `unknown provenance ${provenance}`);
  }

  const units = coordinates.map((c) => c.unit);
  const homogeneous = units.every((u) => u === units[0]);
  if (spaceClass === SPACE_CLASS.EUCLIDEAN_R4_POINT && !homogeneous) {
    return refuse(STATE_REASON.UNIT_MISMATCH,
      `a Euclidean ℝ⁴ point needs one unit across all four coordinates; these are ${units.map((u) => u ?? "—").join(", ")}`);
  }

  const missing = coordinates.filter((c) => !c.present).map((c) => c.index);
  const roles = coordinates.map((c) => c.semanticRole);
  const timeIndices = coordinates.filter((c) => c.semanticRole === SEMANTIC_ROLE.TIME).map((c) => c.index);
  if (timeIndices.length > 1) {
    return refuse(STATE_REASON.AMBIGUOUS_TIME_COORDINATE,
      `coordinates ${timeIndices.join(" and ")} both declare TIME; which one is the temporal coordinate is not decidable here`);
  }

  return Object.freeze({
    kind: "POINT_STATE_4D",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    stateId,
    coordinates: Object.freeze([...coordinates]),
    values: Object.freeze(coordinates.map((c) => c.value)),
    symbols: Object.freeze(coordinates.map((c) => c.symbol)),
    units: Object.freeze(units),
    semanticRoles: Object.freeze(roles),
    homogeneousUnits: homogeneous,
    spaceClass,
    metric,
    ambientSpace, frame, provenance,
    completeness: missing.length ? COMPLETENESS.PARTIAL : COMPLETENESS.COMPLETE,
    missingCoordinates: Object.freeze(missing),
    timeCoordinateIndex: timeIndices.length === 1 ? timeIndices[0] : null,
    // Three numbers belonging to three things. A 4D point is a point in a
    // four-dimensional ambient space, not a four-dimensional point.
    dimensions: Object.freeze({
      source_coordinate_count: 4,
      ambient_dimension: 4,
      object_dimension: 0,
    }),
  });
}

/**
 * Do two states have the same source identity? Their coordinates coinciding is
 * not enough and neither is their projection: identity is the state id, in its
 * frame, under its own space class.
 */
export function sameSourceState(a, b) {
  if (!a || !b) return false;
  if (a.status !== STATE_STATUS.STATE_VALID || b.status !== STATE_STATUS.STATE_VALID) return false;
  return a.stateId === b.stateId && a.frame === b.frame && a.spaceClass === b.spaceClass;
}

/**
 * Do two states carry the same coordinate values? Only meaningful inside one
 * frame — the same four numbers in two frames with no declared transform are
 * not the same state, and this says so rather than answering.
 */
export function sameCoordinates(a, b) {
  if (!a || !b || a.status !== STATE_STATUS.STATE_VALID || b.status !== STATE_STATUS.STATE_VALID) {
    return Object.freeze({ known: false, reason: STATE_REASON.INSUFFICIENT_EVIDENCE });
  }
  if (a.frame !== b.frame) {
    return Object.freeze({
      known: false, reason: STATE_REASON.MISSING_FRAME_TRANSFORM,
      detail: `one state is in frame ${a.frame ?? "—"} and the other in ${b.frame ?? "—"}, with no declared transform between them`,
    });
  }
  const equal = a.values.every((v, i) => {
    const w = b.values[i];
    if (isMissing(v) || isMissing(w)) return isMissing(v) && isMissing(w);
    return v === w;
  });
  return Object.freeze({ known: true, equal, basis: "EXACT_COORDINATE_COMPARISON" });
}

// ---------------------------------------------------------------------------
// The metric that is not assumed
// ---------------------------------------------------------------------------

/**
 * A declared metric. Without one, no distance is computed — the presence of
 * four numbers is not the presence of a geometry.
 */
export function euclideanMetric({ unit = null } = {}) {
  return Object.freeze({
    kind: "METRIC", name: "EUCLIDEAN_R4", unit,
    distance: (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2], a[3] - b[3]),
  });
}

/**
 * The distance between two states, if and only if a metric has been declared
 * and the coordinates are comparable.
 */
export function distance(a, b) {
  if (!a || !b || a.status !== STATE_STATUS.STATE_VALID || b.status !== STATE_STATUS.STATE_VALID) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, "two valid states are needed");
  }
  if (a.metric == null || b.metric == null) {
    return refuse(STATE_REASON.MISSING_METRIC,
      "four coordinates do not carry a metric; a distance needs one to be declared");
  }
  if (a.metric !== b.metric && a.metric.name !== b.metric.name) {
    return refuse(STATE_REASON.MISSING_METRIC, "the two states declare different metrics");
  }
  if (a.frame !== b.frame) {
    return refuse(STATE_REASON.FRAME_MISMATCH,
      `frames ${a.frame ?? "—"} and ${b.frame ?? "—"} differ and no transform was declared`);
  }
  if (a.completeness !== COMPLETENESS.COMPLETE || b.completeness !== COMPLETENESS.COMPLETE) {
    return refuse(STATE_REASON.MISSING_COORDINATE, "a distance needs every coordinate; one of these states is PARTIAL");
  }
  if (!a.homogeneousUnits || !b.homogeneousUnits) {
    return refuse(STATE_REASON.UNIT_MISMATCH,
      "the coordinates do not share a unit, so their squares are not summable as a length");
  }
  return Object.freeze({
    kind: "DISTANCE",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    value: a.metric.distance(a.values, b.values),
    metric: a.metric.name, unit: a.metric.unit ?? a.units[0],
  });
}

// ---------------------------------------------------------------------------
// Projection — where the information goes
// ---------------------------------------------------------------------------

/**
 * Select three of the four coordinates as the visible axes.
 *
 * The result records which coordinates were chosen, which is hidden, and that
 * the hidden one is still part of the source state. `display_axis_1 ← q₁` is
 * the point: an axis labelled X when it carries q₄ is a lie the viewer cannot
 * detect.
 */
export function selectCoordinates(state, indices) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return refuse(state?.reason ?? STATE_REASON.INSUFFICIENT_EVIDENCE, state?.detail ?? "no valid state");
  }
  if (!Array.isArray(indices) || indices.length !== 3) {
    return refuse(STATE_REASON.INVALID_PROJECTION, `a 3D selection takes exactly three coordinate indices, got ${indices?.length}`);
  }
  if (!indices.every((i) => Number.isInteger(i) && i >= 1 && i <= 4)) {
    return refuse(STATE_REASON.INVALID_PROJECTION, `coordinate indices must be 1…4, got ${JSON.stringify(indices)}`);
  }
  if (new Set(indices).size !== 3) {
    return refuse(STATE_REASON.INVALID_PROJECTION, `the three selected coordinates must be distinct, got ${JSON.stringify(indices)}`);
  }
  const hidden = [1, 2, 3, 4].filter((i) => !indices.includes(i));
  const chosen = indices.map((i) => state.coordinates[i - 1]);
  if (chosen.some((c) => !c.present)) {
    return refuse(STATE_REASON.MISSING_COORDINATE,
      `coordinate ${chosen.find((c) => !c.present).index} is missing and cannot be placed on an axis`);
  }
  return Object.freeze({
    kind: "COORDINATE_SELECTION",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    ofState: state.stateId,
    type: PROJECTION_TYPE.COORDINATE_SELECT,
    selected: Object.freeze([...indices]),
    hidden: Object.freeze(hidden),
    axes: Object.freeze(indices.map((i, k) => Object.freeze({
      displayAxis: k + 1,
      coordinateIndex: i,
      symbol: state.coordinates[i - 1].symbol,
      semanticRole: state.coordinates[i - 1].semanticRole,
      unit: state.coordinates[i - 1].unit,
    }))),
    position: Object.freeze(indices.map((i) => state.values[i - 1])),
    hiddenIsAbsent: false,
    sourceIdentityPreserved: true,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: "three of four coordinates placed on axes; the fourth remains part of the source state and is not displayed",
  });
}

/**
 * A declared linear projection ℝ⁴ → ℝ³, as a 3×4 matrix.
 *
 * Its rank is at most 3, so it cannot be injective on all of ℝ⁴ — which is why
 * the loss is stated rather than discovered.
 */
export function linearProjection(matrix, { name = null } = {}) {
  if (!Array.isArray(matrix) || matrix.length !== 3) {
    return refuse(STATE_REASON.PROJECTION_DIMENSION_MISMATCH,
      `a 4D→3D projection is a 3×4 matrix; this one has ${matrix?.length} rows`);
  }
  for (let r = 0; r < 3; r += 1) {
    if (!Array.isArray(matrix[r]) || matrix[r].length !== 4) {
      return refuse(STATE_REASON.PROJECTION_DIMENSION_MISMATCH,
        `row ${r + 1} has ${matrix[r]?.length} entries; a 3×4 matrix needs four`);
    }
    if (!matrix[r].every(Number.isFinite)) {
      return refuse(STATE_REASON.INVALID_PROJECTION, `row ${r + 1} contains a non-finite entry`);
    }
  }
  return Object.freeze({
    kind: "LINEAR_PROJECTION_4_TO_3",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    name: name ?? "P",
    matrix: Object.freeze(matrix.map((r) => Object.freeze([...r]))),
    type: PROJECTION_TYPE.LINEAR_PROJECTION,
    maxRank: 3,
    lossless: false,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: "rank ≤ 3, so this map cannot preserve four independent degrees of freedom injectively",
  });
}

/** Apply a declared projection. The result is a representation of X, not X. */
export function project(state, projection) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return refuse(state?.reason ?? STATE_REASON.INSUFFICIENT_EVIDENCE, state?.detail ?? "no valid state");
  }
  // Status before kind. A refused projection carries its own reason, and
  // checking the kind first would replace it with a generic one — the mistake
  // entries 11 and 12 each made once, where a refused sub-object masked the
  // very fault it had detected.
  if (!projection) {
    return refuse(STATE_REASON.INVALID_PROJECTION, "a declared 3×4 projection is required");
  }
  if (projection.status === STATE_STATUS.STATE_REFUSED) {
    return refuse(projection.reason, `the projection was refused: ${projection.detail}`);
  }
  if (projection.kind !== "LINEAR_PROJECTION_4_TO_3") {
    return refuse(STATE_REASON.INVALID_PROJECTION, "a declared 3×4 projection is required");
  }
  if (state.completeness !== COMPLETENESS.COMPLETE) {
    return refuse(STATE_REASON.MISSING_COORDINATE,
      `a linear projection needs all four coordinates; ${state.missingCoordinates.join(", ")} missing`);
  }
  const v = state.values;
  const out = projection.matrix.map((row) => row[0] * v[0] + row[1] * v[1] + row[2] * v[2] + row[3] * v[3]);
  return Object.freeze({
    kind: "PROJECTED_STATE",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    ofState: state.stateId,
    sourceValues: Object.freeze([...v]),
    position: Object.freeze(out),
    projection: projection.name,
    type: PROJECTION_TYPE.LINEAR_PROJECTION,
    isTheSourceState: false,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: "ρ(π(X)) is what a viewer sees; X is what PCS holds",
  });
}

/**
 * Do two states collide under a projection?
 *
 * A collision is a property of the map, not a defect of the source. The result
 * reports how many source states there are and how many projected positions —
 * two numbers that a renderer is never allowed to reconcile by deleting one.
 */
export function projectionCollision(states, projector, { tolerance = 0 } = {}) {
  if (!Array.isArray(states) || states.length < 2) {
    return refuse(STATE_REASON.INSUFFICIENT_EVIDENCE, "a collision needs at least two states");
  }
  const placed = [];
  for (const s of states) {
    const p = typeof projector === "function" ? projector(s) : project(s, projector);
    if (!p || p.status !== STATE_STATUS.STATE_VALID) {
      return refuse(p?.reason ?? STATE_REASON.INVALID_PROJECTION, p?.detail ?? "a state could not be projected");
    }
    placed.push({ stateId: s.stateId, position: p.position });
  }
  const groups = [];
  for (const item of placed) {
    const hit = groups.find((g) => g.position.every((c, i) => Math.abs(c - item.position[i]) <= tolerance));
    if (hit) hit.stateIds.push(item.stateId);
    else groups.push({ position: item.position, stateIds: [item.stateId] });
  }
  const colliding = groups.filter((g) => g.stateIds.length > 1);
  return Object.freeze({
    kind: "PROJECTION_COLLISION_REPORT",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    sourceStateCount: states.length,
    projectedPositionCount: groups.length,
    collision: colliding.length > 0,
    groups: Object.freeze(groups.map((g) => Object.freeze({
      position: Object.freeze([...g.position]),
      stateIds: Object.freeze([...g.stateIds]),
      count: g.stateIds.length,
    }))),
    deduplicated: false,
    statusCode: colliding.length ? STATE_REASON.PROJECTION_COLLISION : null,
    note: "distinct source states may share a projected position; that is a property of the projection and never a reason to merge them",
  });
}

/**
 * Encode a coordinate through a non-spatial channel.
 *
 * The record says the channel is a representation. Mapping q₄ to colour does
 * not make the object that colour, and this is the object that says so.
 */
export function encodeCoordinate(state, index, { channel, mapping = null } = {}) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return refuse(state?.reason ?? STATE_REASON.INSUFFICIENT_EVIDENCE, state?.detail ?? "no valid state");
  }
  if (!Number.isInteger(index) || index < 1 || index > 4) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `a coordinate index must be 1…4, got ${index}`);
  }
  if (!Object.hasOwn(ENCODING_CHANNEL, channel)) {
    return refuse(STATE_REASON.REPRESENTATION_NOT_IMPLEMENTED,
      `unknown encoding channel ${channel}; v1.0 has ${Object.keys(ENCODING_CHANNEL).join(", ")}`);
  }
  const c = state.coordinates[index - 1];
  if (!c.present) {
    return refuse(STATE_REASON.MISSING_COORDINATE, `coordinate ${index} is missing and cannot be encoded`);
  }
  if (channel === ENCODING_CHANNEL.ANIMATION && c.semanticRole !== SEMANTIC_ROLE.TIME) {
    return refuse(STATE_REASON.AMBIGUOUS_TIME_COORDINATE,
      `animating a coordinate presents it as time; coordinate ${index} declares ${c.semanticRole}`);
  }
  return Object.freeze({
    kind: "COORDINATE_ENCODING",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    ofState: state.stateId,
    sourceCoordinate: c.symbol,
    coordinateIndex: index,
    semanticRole: c.semanticRole,
    encodingChannel: channel,
    encodingFunction: mapping,
    isSpatialAxis: false,
    isSourceProperty: false,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: `${c.symbol} is shown through ${channel}; the channel is representation metadata and says nothing about the object's own ${channel.toLowerCase()}`,
  });
}

// ---------------------------------------------------------------------------
// Buildability — identity admitted is not every representation buildable
// ---------------------------------------------------------------------------

/**
 * Can this state support the requested representation?
 *
 * A generic coordinate record may be buildable while a time animation of the
 * same state is not, because the latter needs a coordinate established as TIME.
 * The identity is untouched either way.
 */
export function buildability(state, mode) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return Object.freeze({ buildable: false, reason: state?.reason ?? STATE_REASON.INSUFFICIENT_EVIDENCE, identityPreserved: true });
  }
  const answer = (buildable, reason = null, note = null) => Object.freeze({
    buildable, mode, reason, note, identityPreserved: true,
    stateId: state.stateId, completeness: state.completeness,
  });

  switch (mode) {
    case "COORDINATE_RECORD":
      return answer(true, null, "a record of what the source supplied, including anything missing or unknown");
    case "SELECT_3_OF_4":
      return state.completeness === COMPLETENESS.COMPLETE
        ? answer(true)
        : answer(false, STATE_REASON.MISSING_COORDINATE,
          `coordinates ${state.missingCoordinates.join(", ")} are missing, so not every selection can be placed`);
    case "PROJECTION_4_TO_3":
      return state.completeness === COMPLETENESS.COMPLETE
        ? answer(true)
        : answer(false, STATE_REASON.MISSING_COORDINATE, "a linear projection needs all four coordinates");
    case "TIME_ANIMATION":
      return state.timeCoordinateIndex != null
        ? answer(true)
        : answer(false, STATE_REASON.UNKNOWN_COORDINATE_ROLE,
          "no coordinate has been established as TIME, so this state cannot be animated in time");
    case "METRIC_DISTANCE":
      if (state.metric == null) return answer(false, STATE_REASON.MISSING_METRIC, "no metric has been declared");
      if (!state.homogeneousUnits) return answer(false, STATE_REASON.UNIT_MISMATCH, "the coordinates do not share a unit");
      return answer(true);
    case "EUCLIDEAN_R4_GEOMETRY":
      return state.spaceClass === SPACE_CLASS.EUCLIDEAN_R4_POINT
        ? answer(true)
        : answer(false, STATE_REASON.INSUFFICIENT_EVIDENCE,
          "this is a four-coordinate state; Euclidean ℝ⁴ geometry was not declared for it");
    default:
      return answer(false, STATE_REASON.REPRESENTATION_NOT_IMPLEMENTED, `v1.0 does not implement ${mode}`);
  }
}

/**
 * What a dimensional reduction cost, said out loud.
 *
 * Composed later when projections stack, which is why the record names the
 * operation rather than merely listing what survived.
 */
export function informationLoss(state, operation) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) return null;
  if (!operation || operation.status !== STATE_STATUS.STATE_VALID) return null;

  if (operation.kind === "COORDINATE_SELECTION") {
    return Object.freeze({
      kind: "INFORMATION_LOSS_RECORD",
      sourceDimension: 4,
      representationDimension: 3,
      operation: Object.freeze({
        type: PROJECTION_TYPE.COORDINATE_SELECT,
        retained: Object.freeze(operation.selected.map((i) => state.coordinates[i - 1].symbol)),
        hidden: Object.freeze(operation.hidden.map((i) => state.coordinates[i - 1].symbol)),
      }),
      loss: Object.freeze(Object.fromEntries(
        operation.hidden.map((i) => [`${state.coordinates[i - 1].symbol}_not_spatially_represented`, true]))),
      sourceIdentityPreserved: true,
    });
  }
  if (operation.kind === "PROJECTED_STATE") {
    return Object.freeze({
      kind: "INFORMATION_LOSS_RECORD",
      sourceDimension: 4,
      representationDimension: 3,
      operation: Object.freeze({
        type: PROJECTION_TYPE.LINEAR_PROJECTION,
        map: operation.projection,
        retained: null,
        hidden: null,
      }),
      loss: Object.freeze({ generallyNotInjective: true }),
      sourceIdentityPreserved: true,
      note: "a general linear map does not merely hide one coordinate, so the record names the map rather than a hidden symbol",
    });
  }
  return null;
}

/**
 * The chain from a visible point back to its source. If these cannot be
 * answered, what is on screen is not a complete representation of the state.
 */
export function representationChain(state, operation, { camera = null, displayScale = null } = {}) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) return null;
  const loss = informationLoss(state, operation);
  return Object.freeze({
    kind: "REPRESENTATION_CHAIN",
    sourceState: state.stateId,
    sourceCoordinates: Object.freeze(state.symbols.map((s, i) => Object.freeze({
      symbol: s, value: state.values[i], unit: state.units[i], semanticRole: state.semanticRoles[i],
      provenance: state.coordinates[i].provenance,
    }))),
    operation: operation?.kind ?? null,
    used: operation?.kind === "COORDINATE_SELECTION" ? operation.selected : null,
    hidden: operation?.kind === "COORDINATE_SELECTION" ? operation.hidden : null,
    projection: operation?.kind === "PROJECTED_STATE" ? operation.projection : null,
    camera,
    displayScale,
    loss,
    answerable: true,
    note: "every step from the four-coordinate source to the visible point, and what each step cost",
  });
}

/**
 * Display normalisation. The scaled value is for looking at; the source value
 * is unchanged and travels beside it.
 */
export function displayScale(state, index, factor) {
  if (!state || state.status !== STATE_STATUS.STATE_VALID) {
    return refuse(state?.reason ?? STATE_REASON.INSUFFICIENT_EVIDENCE, state?.detail ?? "no valid state");
  }
  if (!Number.isInteger(index) || index < 1 || index > 4) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `a coordinate index must be 1…4, got ${index}`);
  }
  if (!Number.isFinite(factor) || factor === 0) {
    return refuse(STATE_REASON.INVALID_COORDINATE, `a display scale must be finite and non-zero, got ${factor}`);
  }
  const c = state.coordinates[index - 1];
  if (!c.present) return refuse(STATE_REASON.MISSING_COORDINATE, `coordinate ${index} is missing`);
  return Object.freeze({
    kind: "DISPLAY_SCALE",
    status: STATE_STATUS.STATE_VALID, reason: null, detail: null,
    ofState: state.stateId,
    coordinateIndex: index,
    symbol: c.symbol,
    factor,
    sourceValue: c.value,
    displayedValue: c.value * factor,
    sourceUnit: c.unit,
    replacesSourceValue: false,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    note: "normalisation for visibility; the source value and its unit are unchanged",
  });
}
