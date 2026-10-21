/**
 * Entry 19 — 4D Trajectory / Worldline.
 *
 * Built from primitive-4d-trajectory-text-spec.md and from nothing else. No
 * schematic existed when this was written, deliberately: the picture is asked
 * for afterwards so that the two can disagree, and a disagreement found that
 * way is evidence rather than a shared bias that looks like agreement.
 *
 * The entry exists to refuse one thing above all others:
 *
 *     SAMPLED STATES ≠ TRAJECTORY CURVE
 *
 * A source that writes down several states has written down several states. A
 * line drawn through them asserts everything in between, which no source said.
 * Entry 17 supplies the state and entry 18 supplies the vector; 19 redefines
 * neither and adds only the relations between them — progression, continuity,
 * orientation, and the tangent's attachment to a curve.
 *
 * FROZEN v1.0, accepted by Alvin 2026-10-05 after the nine-item walk recorded
 * in ENTRY_19_WALK_2026-10-05.md. He passed the walk first and froze it
 * separately, which is why this line changed two days after that one did.
 */

import {
  pointState4D, STATE_STATUS, SEMANTIC_ROLE as STATE_ROLE,
} from "./pcs-primitive-4d-point-state.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  component, vector4D, metricQuantity, VECTOR_4D_STATUS, PROVENANCE,
  ADMISSION_GATE, REFUSAL_LEVEL, SIGNATURE,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { ADMISSION_GATE, REFUSAL_LEVEL, PROVENANCE, SIGNATURE };

export const TRAJECTORY_4D_SPEC = Object.freeze({
  id: "TRAJECTORY_4D",
  ordinal: 19,
  stage: "FOUR_D_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-05",
  identity: "FOUR_D_TRAJECTORY",
  definition: "states the source placed in a progression it established itself",
  invariant: "samples ≠ curve · order ≠ orientation · identity ≠ classification",
  supports: Object.freeze([
    "ordered_sample_records", "declared_parameterisation", "source_continuous_curve",
    "source_declared_interpolation", "pcs_interpolation_as_representation",
    "orientation_admission", "tangent_as_entry_18_vector", "estimated_tangent_with_provenance",
    "segmentwise_metric_quantity", "projected_crossing_readout",
    "projection_collapse_detection", "worldline_identity_without_metric",
  ]),
  does_not_imply: Object.freeze([
    "motion", "causality", "time", "worldline", "physical_path", "force",
    "equation_of_motion", "velocity", "acceleration", "metric", "arc_length",
    "continuity_between_samples", "differentiability", "interpolation",
    "geodesic", "shortest_path", "causal_ordering", "constant_sampling_interval",
    "uniform_parameter_speed", "euclidean_geometry",
  ]),
  is_not: Object.freeze([
    "4D Point / State", "4D Vector", "4D Field", "an equation of motion",
  ]),
});

export const TRAJECTORY_4D_STATUS = Object.freeze({
  TRAJECTORY_VALID: "TRAJECTORY_VALID",
  TRAJECTORY_REFUSED: "TRAJECTORY_REFUSED",
});

export const TRAJECTORY_4D_REASON = Object.freeze({
  PROGRESSION_NOT_ESTABLISHED: "PROGRESSION_NOT_ESTABLISHED",
  MISSING_SAMPLES: "MISSING_SAMPLES",
  INCOMPLETE_SAMPLES: "INCOMPLETE_SAMPLES",
  UNVERIFIED_SAMPLE_SHORTFALL: "UNVERIFIED_SAMPLE_SHORTFALL",
  INVALID_SAMPLE: "INVALID_SAMPLE",
  CONFLICTING_ORDER: "CONFLICTING_ORDER",
  SINGLE_SAMPLE: "SINGLE_SAMPLE",
  MISSING_PARAMETER: "MISSING_PARAMETER",
  ORIENTATION_NOT_ESTABLISHED: "ORIENTATION_NOT_ESTABLISHED",
  CONTINUITY_NOT_ESTABLISHED: "CONTINUITY_NOT_ESTABLISHED",
  MISSING_INTERPOLATION_METHOD: "MISSING_INTERPOLATION_METHOD",
  CONFLICTING_INTERPOLATION: "CONFLICTING_INTERPOLATION",
  MISSING_DERIVATIVE_MODEL: "MISSING_DERIVATIVE_MODEL",
  MISSING_METRIC: "MISSING_METRIC",
  WORLDLINE_SEMANTICS_NOT_ESTABLISHED: "WORLDLINE_SEMANTICS_NOT_ESTABLISHED",
  WORLDLINE_REFERENT_UNRESOLVED: "WORLDLINE_REFERENT_UNRESOLVED",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/**
 * How far the source went.
 *
 * A set of states, states the source put in an order, and a map from a
 * parameter. Each is a different claim, and the last two are not reached by
 * the reader noticing something about the first.
 */
export const TRAJECTORY_KIND = Object.freeze({
  STATE_SET: "STATE_SET",
  ORDERED_SEQUENCE: "ORDERED_SEQUENCE",
  PARAMETERIZED: "PARAMETERIZED",
});

/**
 * What the source established about going from one state to the next.
 *
 * NONE — several states and no relation between them.
 * ADJACENCY — this one is next to that one; which way is not said.
 * ORIENTED — this one comes after that one.
 *
 * An arrowhead claims ORIENTED. A line claims ADJACENCY. Drawing the first
 * when the source gave the second is the reader's inference wearing the
 * source's clothes.
 */
export const PROGRESSION = Object.freeze({
  NONE: "NONE",
  ADJACENCY: "ADJACENCY",
  ORIENTED: "ORIENTED",
});

/**
 * Whether anything exists between two samples, and on whose authority.
 */
export const CONTINUITY = Object.freeze({
  SAMPLED: "SAMPLED",
  SOURCE_CONTINUOUS: "SOURCE_CONTINUOUS",
  SOURCE_DECLARED_INTERPOLATION: "SOURCE_DECLARED_INTERPOLATION",
});

export const WORLDLINE = Object.freeze({
  NOT_CLAIMED: "NOT_CLAIMED",
  CLAIMED_UNRESOLVED: "CLAIMED_UNRESOLVED",
  ESTABLISHED: "ESTABLISHED",
});

/** The five ways a trajectory can be degenerate, which are not one way. */
export const DEGENERATION = Object.freeze({
  ZERO_TANGENT: "ZERO_TANGENT",
  NULL_TANGENT: "NULL_TANGENT",
  CONSTANT_TRAJECTORY: "CONSTANT_TRAJECTORY",
  PROJECTION_LOCALLY_COLLAPSED: "PROJECTION_LOCALLY_COLLAPSED",
  PROJECTION_FULLY_COLLAPSED: "PROJECTION_FULLY_COLLAPSED",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "TRAJECTORY_4D",
  status: TRAJECTORY_4D_STATUS.TRAJECTORY_REFUSED,
  reason, detail, ...extra,
});

const ok = (fields) => Object.freeze({
  kind: "TRAJECTORY_4D",
  status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
  reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// Samples
// ---------------------------------------------------------------------------

/**
 * One sampled state on a trajectory.
 *
 * The parameter is optional because a trajectory may be ordered without being
 * parameterised. `position` is where the sample sits in the source's own
 * progression — not where the parser happened to meet it. The distinction is
 * the whole of §2.2: document order is evidence location, not a parameter.
 */
export function trajectorySample({
  state,
  position,
  parameter = null,
  parameterProvenance = PROVENANCE.SOURCE_STATED,
  evidence = null,
} = {}) {
  if (!state || state.kind !== "POINT_STATE_4D") {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE,
      "a sample carries an entry-17 state; 19 does not define a second one");
  }
  if (state.status !== STATE_STATUS.STATE_VALID) {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE,
      `the sampled state was refused: ${state.detail || state.reason}`);
  }
  if (!Number.isInteger(position) || position < 0) {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE,
      "a sample needs its position in the source's progression");
  }
  if (parameter !== null && !Number.isFinite(parameter)) {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE,
      "a parameter value, when given, is a finite number");
  }
  return Object.freeze({
    kind: "TRAJECTORY_SAMPLE_4D",
    status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
    state, position, parameter,
    parameterProvenance: parameter === null ? null : parameterProvenance,
    values: Object.freeze(state.coordinates.map((c) => c.value)),
    evidence,
  });
}

// ---------------------------------------------------------------------------
// Identity
// ---------------------------------------------------------------------------

/**
 * A 4D trajectory, or a refusal that says where the evidence stopped.
 *
 * `progressionStated` is the source's own claim that these states follow one
 * another. Without it there is no trajectory, however many states arrived and
 * in whatever order the document printed them — and that is not a defect in
 * the source, which is why the refusal is attributed SOURCE_SILENT.
 */
export function trajectory4D({
  samples,
  progression = PROGRESSION.NONE,
  progressionEvidence = null,
  declaredSampleCount = null,
  sampleShortfallVerified = false,
  conflictingOrders = null,
  trajectoryhood = null,
  parameterName = null,
  continuity = CONTINUITY.SAMPLED,
  interpolationMethod = null,
  declaredInterpolations = null,
  metric = null,
  worldlineClaim = null,
  label = null,
} = {}) {
  // The source contradicting itself about the order comes before everything:
  // there is no fact to be incomplete about when two incompatible orders are
  // both stated.
  if (Array.isArray(conflictingOrders) && conflictingOrders.length > 1) {
    return refuse(TRAJECTORY_4D_REASON.CONFLICTING_ORDER,
      `the source states ${conflictingOrders.length} incompatible orders for one trajectory`,
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, orders: Object.freeze([...conflictingOrders]) });
    }

  const named = !!(trajectoryhood && trajectoryhood.stated === true);
  const oriented = progression === PROGRESSION.ORIENTED;
  const adjacent = progression === PROGRESSION.ADJACENCY || oriented;

  // IDENTITY. Several states with no progression the source established are
  // several states. The reader may see them in a row; the source did not say
  // they follow one another.
  if (!adjacent) {
    return refuse(TRAJECTORY_4D_REASON.PROGRESSION_NOT_ESTABLISHED,
      "the source gives states and establishes no progression between them; reading order is evidence location, not a trajectory",
      {
        gate: ADMISSION_GATE.IDENTITY,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: false,
        sourceRecord: Array.isArray(samples) ? Object.freeze(samples.map((s) => s && s.values)) : null,
        trajectoryKind: TRAJECTORY_KIND.STATE_SET,
      });
  }

  // DATA_PRESENCE. The source calls it a trajectory and writes no states for
  // it. Identity stands; the record is empty. That is not a record with a
  // hole, and entry 18 paid for the distinction already.
  if (samples == null || (Array.isArray(samples) && samples.length === 0)) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_SAMPLES,
      "the source establishes a trajectory and writes no states for it at all",
      {
        gate: ADMISSION_GATE.DATA_PRESENCE,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: true,
        sampleRecord: "ABSENT",
        samples: Object.freeze([]),
      });
  }
  if (!Array.isArray(samples)) {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE, "samples are given as an ordered list");
  }
  for (let i = 0; i < samples.length; i += 1) {
    const s = samples[i];
    if (!s || s.kind !== "TRAJECTORY_SAMPLE_4D") {
      return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE, `entry ${i + 1} is not a trajectory sample`);
    }
    if (s.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
      return refuse(s.reason, `sample ${i + 1} was refused: ${s.detail}`);
    }
  }

  // COMPLETENESS. A declared count the record does not meet. Who it is
  // attributed to depends on whether anyone checked the source itself — a
  // parser that delivered fewer has not thereby proved the source had fewer.
  if (Number.isInteger(declaredSampleCount) && declaredSampleCount !== samples.length) {
    const short = declaredSampleCount > samples.length;
    return refuse(
      sampleShortfallVerified || !short
        ? TRAJECTORY_4D_REASON.INCOMPLETE_SAMPLES
        : TRAJECTORY_4D_REASON.UNVERIFIED_SAMPLE_SHORTFALL,
      `the source declares ${declaredSampleCount} samples and the record holds ${samples.length}`,
      {
        gate: ADMISSION_GATE.COMPLETENESS,
        level: REFUSAL_LEVEL.IDENTITY,
        identityEstablished: true,
        sampleRecord: "INCOMPLETE",
        declaredSampleCount,
        present: samples.length,
        slots: Object.freeze(Array.from({ length: declaredSampleCount }, (_, i) =>
          Object.freeze(i < samples.length
            ? { position: i, values: samples[i].values }
            : { position: i, values: null, missing: true }))),
      });
  }

  // One state in a progression is a state. Nothing goes from anywhere to
  // anywhere, and no segment exists to be drawn, measured or oriented.
  if (samples.length < 2) {
    return refuse(TRAJECTORY_4D_REASON.SINGLE_SAMPLE,
      "a progression needs at least two states; one state is a state",
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.IDENTITY, identityEstablished: true });
  }

  if (Array.isArray(declaredInterpolations) && declaredInterpolations.length > 1) {
    return refuse(TRAJECTORY_4D_REASON.CONFLICTING_INTERPOLATION,
      `the source declares ${declaredInterpolations.length} incompatible interpolations for one trajectory`,
      { gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION,
        identityEstablished: true, declaredInterpolations: Object.freeze([...declaredInterpolations]) });
  }
  if (continuity === CONTINUITY.SOURCE_DECLARED_INTERPOLATION && !interpolationMethod) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_INTERPOLATION_METHOD,
      "the source asks for an interpolation and does not say which one",
      { gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION, identityEstablished: true });
  }

  const parameters = samples.map((s) => s.parameter);
  const parameterised = parameterName !== null && parameters.every((p) => p !== null);

  // A word is not a referent. A source that says "worldline" and leaves
  // nothing to resolve it against has said a word.
  let worldlineStatus = WORLDLINE.NOT_CLAIMED;
  if (worldlineClaim) {
    worldlineStatus = worldlineClaim.spacetimeSemanticsStated === true
      && worldlineClaim.temporalCoordinate != null
      ? WORLDLINE.ESTABLISHED
      : WORLDLINE.CLAIMED_UNRESOLVED;
  }

  return ok({
    trajectoryId: label || `TRAJECTORY_${samples.length}`,
    samples: Object.freeze([...samples]),
    count: samples.length,
    trajectoryKind: parameterised ? TRAJECTORY_KIND.PARAMETERIZED : TRAJECTORY_KIND.ORDERED_SEQUENCE,
    progression,
    progressionEvidence,
    oriented,
    parameterName: parameterised ? parameterName : null,
    parameters: Object.freeze([...parameters]),
    continuity,
    interpolationMethod: continuity === CONTINUITY.SOURCE_DECLARED_INTERPOLATION ? interpolationMethod : null,
    metric,
    worldlineStatus,
    worldlineClaim: worldlineClaim ? Object.freeze({ ...worldlineClaim }) : null,
    identityEstablished: true,
    sampleRecord: "PRESENT",
    provenance: PROVENANCE.SOURCE_STATED,
  });
}

// ---------------------------------------------------------------------------
// What may be drawn
// ---------------------------------------------------------------------------

/**
 * Whether a continuous path may be drawn, and on whose authority.
 *
 * This is entry 19's own rule in code:
 *
 *     NO CONTINUITY ADMISSION → NO CONTINUOUS-PATH-SHAPED VISUALIZATION
 *
 * PCS may still interpolate for reading. It may not do so silently, and what
 * comes back says which method and whose it is — a caller that wants a line
 * through sampled states has to ask for one by name and receives it labelled.
 */
export function pathAdmission(trajectory, { pcsInterpolation = null } = {}) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({ admitted: false, reason: TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE, pathProvenance: null });
  }
  if (trajectory.continuity === CONTINUITY.SOURCE_CONTINUOUS) {
    return Object.freeze({
      admitted: true, layer: "TRUTH", pathProvenance: PROVENANCE.SOURCE_STATED,
      method: null, note: "the source gives a continuous curve",
    });
  }
  if (trajectory.continuity === CONTINUITY.SOURCE_DECLARED_INTERPOLATION) {
    return Object.freeze({
      admitted: true, layer: "TRUTH", pathProvenance: PROVENANCE.SOURCE_DERIVED,
      method: trajectory.interpolationMethod,
      note: "the source declares the interpolation, so it is part of the source's model",
    });
  }
  if (pcsInterpolation) {
    if (!pcsInterpolation.method) {
      // The interpolation is refused; the adjacency the source established is
      // not. Dropping it here would repeat the schematic's round-2 error in
      // code — told to stop drawing a path, stop drawing — and would answer a
      // source that stated an order with an empty frame.
      return Object.freeze({
        admitted: false, reason: TRAJECTORY_4D_REASON.MISSING_INTERPOLATION_METHOD,
        pathProvenance: null,
        adjacencyAdmitted: true,
        note: "an interpolation that will not name its method may not be drawn; the stated adjacency stands",
      });
    }
    return Object.freeze({
      admitted: true, layer: "REPRESENTATION", pathProvenance: PROVENANCE.PCS_REPRESENTATION,
      method: pcsInterpolation.method,
      note: "PCS interpolation · not the source's path",
    });
  }
  return Object.freeze({
    admitted: false,
    reason: TRAJECTORY_4D_REASON.CONTINUITY_NOT_ESTABLISHED,
    pathProvenance: null,
    adjacencyAdmitted: true,
    note: "ordered samples and an adjacency relation; nothing between them was stated",
  });
}

/**
 * Whether an arrowhead may be drawn.
 *
 * A line says these two are next to each other. An arrowhead says this one
 * comes after that one, which is a second claim and needs its own evidence.
 */
export function orientationAdmission(trajectory) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({ arrowhead: false, reason: TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE });
  }
  if (trajectory.oriented) {
    return Object.freeze({ arrowhead: true, reason: null, evidence: trajectory.progressionEvidence });
  }
  return Object.freeze({
    arrowhead: false,
    reason: TRAJECTORY_4D_REASON.ORIENTATION_NOT_ESTABLISHED,
    adjacencyAdmitted: true,
    note: "adjacency may be known while direction is not",
  });
}

// ---------------------------------------------------------------------------
// Derived operations
// ---------------------------------------------------------------------------

/**
 * The tangent at a sample, as an entry-18 vector.
 *
 * Two things are kept apart that a finite difference happily conflates. A
 * source-stated or analytically differentiated tangent is exact. A difference
 * taken between two samples is an estimate, is labelled PCS_DERIVED, and has
 * to be asked for — `estimate: true` — so that nobody receives one believing
 * it came from the source.
 */
export function tangentAt(trajectory, position, { estimate = false, derivative = null } = {}) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE, "no trajectory to take a tangent of");
  }
  const at = trajectory.samples.find((s) => s.position === position);
  if (!at) {
    return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE, `no sample at position ${position}`);
  }
  const asVector = (values, provenance, note) => {
    const comps = values.map((v, i) => component({ index: i + 1, symbol: `T${i + 1}`, value: v, provenance }));
    for (const c of comps) {
      if (c.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
        return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE, c.detail || c.reason);
      }
    }
    const v = vector4D({
      components: comps,
      vectorhood: { stated: true, evidence: note },
      metric: trajectory.metric,
      provenance,
      label: `TANGENT_${trajectory.trajectoryId}_${position}`,
    });
    if (v.status !== VECTOR_4D_STATUS.VECTOR_VALID) {
      return refuse(TRAJECTORY_4D_REASON.INVALID_SAMPLE, v.detail || v.reason);
    }
    return Object.freeze({
      kind: "TRAJECTORY_TANGENT_4D",
      status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
      vector: v, position, provenance, note,
      isEntry18Vector: true,
      // The tangent of a parameterised curve is not a velocity unless the
      // parameter's role carries that meaning. 19 reports the parameter's
      // role and refuses to upgrade it.
      velocity: trajectory.worldlineStatus === WORLDLINE.ESTABLISHED
        && trajectory.worldlineClaim
        && trajectory.worldlineClaim.parameterRole === STATE_ROLE.TIME,
    });
  };

  if (derivative) {
    return asVector(derivative, PROVENANCE.SOURCE_STATED, "the source gives the derivative");
  }
  if (trajectory.trajectoryKind !== TRAJECTORY_KIND.PARAMETERIZED) {
    if (!estimate) {
      return refuse(TRAJECTORY_4D_REASON.MISSING_PARAMETER,
        "no parameterisation is established, so no tangent is computed; the trajectory stands",
        { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, trajectoryStands: true });
    }
  }
  // An estimate needs a neighbour and a parameter step to divide by.
  const next = trajectory.samples.find((s) => s.position === position + 1)
    || trajectory.samples.find((s) => s.position === position - 1);
  if (!next) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_DERIVATIVE_MODEL,
      "an estimated tangent needs a neighbouring sample",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, trajectoryStands: true });
  }
  if (at.parameter === null || next.parameter === null) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_PARAMETER,
      "a difference quotient needs parameter values to divide by; positions are not parameter values",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, trajectoryStands: true });
  }
  const dλ = next.parameter - at.parameter;
  if (dλ === 0) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_DERIVATIVE_MODEL,
      "two samples share one parameter value; no difference quotient exists",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, trajectoryStands: true });
  }
  const diff = at.values.map((v, i) => (next.values[i] - v) / dλ);
  return asVector(diff, PROVENANCE.PCS_DERIVED, `finite difference over Δ${trajectory.parameterName || "λ"} = ${dλ}`);
}

/**
 * The metric quantity of each segment, kept local.
 *
 * Under an indefinite signature g(γ̇, γ̇) can change sign along one curve. A
 * single label for the whole curve would be a claim the mathematics does not
 * support, so this reports per segment and never reduces.
 */
export function segmentMetricQuantities(trajectory) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE, "no trajectory");
  }
  if (!trajectory.metric) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_METRIC,
      "no metric is declared, so no segment has a metric quantity; the trajectory stands",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, trajectoryStands: true });
  }
  const segments = [];
  for (let i = 0; i + 1 < trajectory.samples.length; i += 1) {
    const a = trajectory.samples[i];
    const b = trajectory.samples[i + 1];
    const comps = a.values.map((v, k) => component({ index: k + 1, symbol: `d${k + 1}`, value: b.values[k] - v }));
    const d = vector4D({
      components: comps,
      vectorhood: { stated: true, evidence: "the displacement between two stated samples" },
      metric: trajectory.metric,
      provenance: PROVENANCE.PCS_DERIVED,
    });
    const q = metricQuantity(d);
    segments.push(Object.freeze({
      from: a.position, to: b.position,
      quantity: q.status === VECTOR_4D_STATUS.VECTOR_VALID ? q.quantity : null,
      sign: q.status === VECTOR_4D_STATUS.VECTOR_VALID ? Math.sign(q.quantity) : null,
      normAvailable: q.status === VECTOR_4D_STATUS.VECTOR_VALID ? q.normAvailable : false,
      norm: q.status === VECTOR_4D_STATUS.VECTOR_VALID && q.normAvailable ? q.norm : null,
    }));
  }
  const signs = new Set(segments.map((s) => s.sign));
  return Object.freeze({
    kind: "TRAJECTORY_SEGMENT_METRIC",
    status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
    segments: Object.freeze(segments),
    signature: trajectory.metric.signature,
    // Said out loud so no caller is tempted to take the first segment's sign
    // for the curve's.
    uniformSign: signs.size === 1,
    note: signs.size === 1 ? null : "segments of this curve have different metric signs; the curve has no single class",
  });
}

/**
 * Arc length, when the mathematics allows one at all.
 *
 * Positive-definite: the usual sum of segment norms. Indefinite: refused as a
 * single number, with the segment-wise quantities offered instead — the one
 * place where a refusal hands back something more informative than the thing
 * refused.
 */
export function arcLength(trajectory) {
  const seg = segmentMetricQuantities(trajectory);
  if (seg.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) return seg;
  if (seg.signature !== SIGNATURE.POSITIVE_DEFINITE) {
    return refuse(TRAJECTORY_4D_REASON.MISSING_METRIC,
      "an indefinite signature gives no single arc length for a curve whose segments need not share a sign",
      {
        gate: ADMISSION_GATE.DERIVED_OPERATION,
        level: REFUSAL_LEVEL.OPERATION,
        trajectoryStands: true,
        segments: seg.segments,
      });
  }
  const total = seg.segments.reduce((sum, s) => sum + (s.norm ?? 0), 0);
  return Object.freeze({
    kind: "TRAJECTORY_ARC_LENGTH",
    status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
    length: total,
    // A sum over segments is the length of the polyline through the samples,
    // which is not the length of a curve nobody established.
    overSamples: true,
    note: "sum over stated segments · not the length of a curve the source did not give",
    segments: seg.segments,
  });
}

// ---------------------------------------------------------------------------
// Projection
// ---------------------------------------------------------------------------

/** Project every sample through the same three coordinates. */
export function projectTrajectory(trajectory, indices) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE, "no trajectory");
  }
  if (!Array.isArray(indices) || indices.length !== 3 || new Set(indices).size !== 3
      || indices.some((i) => !Number.isInteger(i) || i < 1 || i > 4)) {
    return refuse(TRAJECTORY_4D_REASON.REPRESENTATION_NOT_IMPLEMENTED,
      "a 4D → 3D projection shows three distinct coordinates of four");
  }
  const hides = [1, 2, 3, 4].find((i) => !indices.includes(i));
  return Object.freeze({
    kind: "PROJECTED_TRAJECTORY_4D",
    status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
    shows: Object.freeze([...indices]),
    hides,
    points: Object.freeze(trajectory.samples.map((s) => Object.freeze({
      position: s.position,
      at: Object.freeze(indices.map((i) => s.values[i - 1])),
      hidden: s.values[hides - 1],
    }))),
  });
}

/**
 * Where the projection crosses itself although the source states do not meet.
 *
 * 17's collision principle, raised to a curve. Nothing is moved apart: the
 * crossing is reported, and what is reported is that the two source states
 * are not equal. A caller that wants a mark may draw a neutral one, and this
 * says plainly that the mark would be PCS's and not a source vertex.
 */
export function projectedCrossings(trajectory, projected, { tolerance = 0 } = {}) {
  if (!projected || projected.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE, "no projection");
  }
  const near = (a, b) => a.every((v, i) => Math.abs(v - b[i]) <= tolerance);
  const out = [];
  const pts = projected.points;
  for (let i = 0; i < pts.length; i += 1) {
    for (let j = i + 1; j < pts.length; j += 1) {
      if (!near(pts[i].at, pts[j].at)) continue;
      const a = trajectory.samples.find((s) => s.position === pts[i].position);
      const b = trajectory.samples.find((s) => s.position === pts[j].position);
      const sameSource = a.values.every((v, k) => v === b.values[k]);
      out.push(Object.freeze({
        at: pts[i].at,
        positions: Object.freeze([pts[i].position, pts[j].position]),
        sourceStates: Object.freeze([a.values, b.values]),
        sourceEquality: sameSource,
        hiddenValues: Object.freeze([pts[i].hidden, pts[j].hidden]),
        indicatorProvenance: PROVENANCE.PCS_REPRESENTATION,
      }));
    }
  }
  return Object.freeze({
    kind: "PROJECTED_CROSSINGS_4D",
    status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID,
    crossings: Object.freeze(out),
    geometryMoved: false,
    note: "a projected crossing is not a source self-intersection",
  });
}

// ---------------------------------------------------------------------------
// The five degenerations
// ---------------------------------------------------------------------------

/**
 * Which degeneration this is — never "the trajectory is degenerate".
 *
 * A zero tangent at one parameter value, a null tangent that is not zero, a
 * curve constant over its whole interval, a projection that flattens one
 * point of it, and a projection that flattens all of it, are five different
 * statements about two different objects. Conflating the last two would tell
 * a reader that a source stood still when only the view did.
 */
export function degenerationOf(trajectory, { tangent = null, projected = null, tolerance = 1e-12 } = {}) {
  const found = [];
  if (trajectory && trajectory.status === TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    const first = trajectory.samples[0].values;
    if (trajectory.samples.every((s) => s.values.every((v, i) => Math.abs(v - first[i]) <= tolerance))) {
      found.push(DEGENERATION.CONSTANT_TRAJECTORY);
    }
  }
  if (tangent && tangent.kind === "TRAJECTORY_TANGENT_4D") {
    const v = tangent.vector.values;
    const zero = v.every((x) => Math.abs(x) <= tolerance);
    if (zero) found.push(DEGENERATION.ZERO_TANGENT);
    else if (tangent.vector.metric) {
      const q = metricQuantity(tangent.vector);
      if (q.status === VECTOR_4D_STATUS.VECTOR_VALID && Math.abs(q.quantity) <= tolerance) {
        found.push(DEGENERATION.NULL_TANGENT);
      }
    }
  }
  if (projected && projected.status === TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    const pts = projected.points;
    const p0 = pts[0].at;
    const allSame = pts.every((p) => p.at.every((v, i) => Math.abs(v - p0[i]) <= tolerance));
    if (allSame && !found.includes(DEGENERATION.CONSTANT_TRAJECTORY)) {
      found.push(DEGENERATION.PROJECTION_FULLY_COLLAPSED);
    } else if (!allSame) {
      for (let i = 0; i + 1 < pts.length; i += 1) {
        const stuck = pts[i].at.every((v, k) => Math.abs(v - pts[i + 1].at[k]) <= tolerance);
        const moved = trajectory.samples[i].values.some((v, k) => Math.abs(v - trajectory.samples[i + 1].values[k]) > tolerance);
        if (stuck && moved) { found.push(DEGENERATION.PROJECTION_LOCALLY_COLLAPSED); break; }
      }
    }
  }
  return Object.freeze({
    kind: "TRAJECTORY_DEGENERATION",
    degenerations: Object.freeze(found),
    // The implication that must never run backwards.
    constantProjectionImpliesConstantCurve: false,
  });
}

// ---------------------------------------------------------------------------
// Worldline
// ---------------------------------------------------------------------------

/**
 * Whether PCS may call this a worldline, and what it may then say about it.
 *
 * My own first rule was wrong here and is not quietly repaired: I required a
 * metric and a definite-signed tangent before the word could be used, which
 * folds classification into identity. A source that establishes spacetime
 * history semantics has established a worldline with no metric in sight. The
 * metric governs only what may afterwards be computed about it.
 *
 *     WORLDLINE IDENTITY ≠ CAUSAL CLASSIFICATION
 *     TIME ROLE + METRIC ⇏ WORLDLINE IDENTITY
 */
export function worldlineIdentity(trajectory) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({ worldline: false, status: WORLDLINE.NOT_CLAIMED, causalClassification: false });
  }
  const established = trajectory.worldlineStatus === WORLDLINE.ESTABLISHED;
  return Object.freeze({
    kind: "WORLDLINE_IDENTITY",
    worldline: established,
    status: trajectory.worldlineStatus,
    // Identity does not wait for a metric; classification does not happen
    // without one.
    causalClassification: established && !!trajectory.metric,
    reason: established
      ? null
      : trajectory.worldlineStatus === WORLDLINE.CLAIMED_UNRESOLVED
        ? TRAJECTORY_4D_REASON.WORLDLINE_REFERENT_UNRESOLVED
        : TRAJECTORY_4D_REASON.WORLDLINE_SEMANTICS_NOT_ESTABLISHED,
    note: established && !trajectory.metric
      ? "worldline identity stands; no metric, so no timelike / null / spacelike and no proper time"
      : null,
  });
}

/**
 * Two parameterisations, compared without being flattened.
 *
 * "Same trajectory" is three different questions, and answering them with one
 * word loses the two that were not asked.
 */
export function reparameterizationRelation(a, b, { tolerance = 1e-12 } = {}) {
  const valid = (t) => t && t.status === TRAJECTORY_4D_STATUS.TRAJECTORY_VALID;
  if (!valid(a) || !valid(b)) {
    return Object.freeze({ sameImage: null, sameParameterization: null, sameOrientation: null });
  }
  const key = (t) => t.samples.map((s) => s.values.join(",")).sort();
  const ka = key(a); const kb = key(b);
  const sameImage = ka.length === kb.length && ka.every((v, i) => v === kb[i]);
  const seq = (t) => t.samples.map((s) => s.values.join(","));
  const sa = seq(a); const sb = seq(b);
  const sameOrder = sa.length === sb.length && sa.every((v, i) => v === sb[i]);
  const reversed = sa.length === sb.length && sa.every((v, i) => v === sb[sb.length - 1 - i]);
  const sameParameterization = sameOrder
    && a.parameters.length === b.parameters.length
    && a.parameters.every((p, i) => p !== null && b.parameters[i] !== null && Math.abs(p - b.parameters[i]) <= tolerance);
  return Object.freeze({
    kind: "REPARAMETERIZATION_RELATION",
    sameImage,
    sameParameterization,
    sameOrientation: sameImage ? (sameOrder ? true : reversed ? false : null) : null,
    note: sameImage && !sameParameterization
      ? "same curve image, different parameterised map"
      : null,
  });
}

// ---------------------------------------------------------------------------
// Attribution
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  // The source did not answer a question PCS wanted to ask. Not a defect.
  [TRAJECTORY_4D_REASON.PROGRESSION_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [TRAJECTORY_4D_REASON.MISSING_PARAMETER]: "SOURCE_SILENT",
  [TRAJECTORY_4D_REASON.MISSING_METRIC]: "SOURCE_SILENT",
  [TRAJECTORY_4D_REASON.CONTINUITY_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [TRAJECTORY_4D_REASON.ORIENTATION_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [TRAJECTORY_4D_REASON.MISSING_DERIVATIVE_MODEL]: "SOURCE_SILENT",
  // The source's own claim needs something it did not supply.
  [TRAJECTORY_4D_REASON.MISSING_SAMPLES]: "SOURCE_INCOMPLETE",
  [TRAJECTORY_4D_REASON.INCOMPLETE_SAMPLES]: "SOURCE_INCOMPLETE",
  [TRAJECTORY_4D_REASON.SINGLE_SAMPLE]: "SOURCE_INCOMPLETE",
  [TRAJECTORY_4D_REASON.MISSING_INTERPOLATION_METHOD]: "SOURCE_INCOMPLETE",
  // The source says two things that cannot both hold.
  [TRAJECTORY_4D_REASON.CONFLICTING_ORDER]: "SOURCE_CONTRADICTION",
  [TRAJECTORY_4D_REASON.CONFLICTING_INTERPOLATION]: "SOURCE_CONTRADICTION",
  // PCS cannot draw what the source did establish.
  [TRAJECTORY_4D_REASON.REPRESENTATION_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
  // Nobody has shown whose fault it is, and the binder does not guess.
  [TRAJECTORY_4D_REASON.UNVERIFIED_SAMPLE_SHORTFALL]: "UNATTRIBUTED",
  [TRAJECTORY_4D_REASON.WORLDLINE_REFERENT_UNRESOLVED]: "UNATTRIBUTED",
  [TRAJECTORY_4D_REASON.WORLDLINE_SEMANTICS_NOT_ESTABLISHED]: "UNATTRIBUTED",
  [TRAJECTORY_4D_REASON.INVALID_SAMPLE]: "UNATTRIBUTED",
  [TRAJECTORY_4D_REASON.INSUFFICIENT_EVIDENCE]: "UNATTRIBUTED",
  [TRAJECTORY_4D_REASON.UNKNOWN]: "UNATTRIBUTED",
});

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/**
 * Which of the five classes a refusal belongs to.
 *
 * Throws on anything unclassified rather than defaulting. A default would
 * quietly blame whichever class sat first in the list, and the one thing this
 * layer exists to do is decide whose silence it was.
 */
export function attributionOf(reason) {
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; classify it rather than letting it fall to the source`);
  }
  return a;
}

/**
 * How far the evidence got, and whether anything may be drawn.
 *
 * Same shape as entry 18's, because it is the same five gates. A trajectory
 * refused at DERIVED_OPERATION still has geometry — the tangent went, not the
 * curve.
 */
export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  if (!result || result.status === TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({
      kind: "ADMISSION_TRACE_4D",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      // A valid trajectory has passed everything up to its representation.
      // Whether a derived operation succeeds is a question nobody asked yet,
      // so that gate is not marked passed on its behalf.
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
    // The same per-gate shape entry 18 publishes, so one gate strip can draw
    // both entries. The schematic drew this panel with a letter in one row and
    // a tick in another for the same state; sharing the implementation is how
    // that stops being possible rather than merely discouraged.
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, passed: i < idx, stoppedHere: g === gate,
    }))),
    geometryAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    attribution: attributionOf(result.reason),
  });
}
