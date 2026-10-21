/**
 * pcs-primitive-trajectory.js — where one object went, and when.
 *
 *   Γ = {(t, r(t)) : t ∈ I},   r : I → Ω ⊆ ℝ³
 *
 * Entry 15 of the 3D primitive dictionary. Spec and scope in
 * primitive-trajectory-design-notes.md, GPT's canonical text; the raw export
 * sits in primitive-specs-raw/15-trajectory-spec.md, and the schematic beside
 * it is a reference only — nothing here is read off it.
 *
 * This is the first entry in which physical time enters identity. Entry 07's
 * r(t) has a parameter called t; entry 15's t is a temporal coordinate with a
 * unit, an origin and, when it is absolute, a time scale. The difference is
 * the whole entry:
 *
 *   same spatial path  ⇏  same trajectory
 *
 * because π_space, which drops the time, is lossy. (cos t, sin t, 0) and
 * (cos 2t, sin 2t, 0) have one image — the unit circle — and are two
 * trajectories with different speeds and different periods. Every 3D curve is
 * the shadow of infinitely many trajectories, and entry 15 exists to stop PCS
 * from picking one of them silently.
 *
 * Four identity layers, never merged:
 *
 *   T1  mathematical/state   Γ = (I, r, frame) and the temporal semantics
 *   T2  provenance           OBSERVED | FIELD_INTEGRATED | EQUATION_SOLVED
 *   T3  numerical/sampled    {(tᵢ, rᵢ)}, solver, step policy, interpolation
 *   T4  render               polyline, time colour, marker, trail, glyphs
 *
 * T4 lives in the renderer. Nothing a viewer can drag — playback speed least
 * of all — may reach T1. `PLAYBACK ×4` is a fact about the animation;
 * `SPEED ×4` would be a claim about the world.
 *
 * Streamline (13), pathline (15) and streakline may trace the same curves in
 * a steady field and still are not the same object: the first is a snapshot
 * of a field's direction, the second is one body's history, the third is a
 * release-time family. Streakline is reserved, not implemented.
 *
 * Two things this module will not do. It never differentiates samples and
 * calls the result analytic — a finite difference is ESTIMATED, always, even
 * where it is exact. And it never assumes a constant timestep: Δtᵢ is read
 * from the data every time, because non-uniform sampling is legal and an
 * implementation that forgets it is wrong in a way that looks right.
 */

import {
  FIELD_STATUS, FIELD_REASON, DOMAIN_TYPE, evaluate as evaluateField,
} from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { polyline } from "./pcs-primitive-curve.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const TRAJECTORY_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.TRAJECTORY",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({
    intrinsic: 1, ambient: 3,
    note: "a curve in ℝ³ carrying a physical temporal coordinate; its spatial projection is an entry 07 curve, and that projection loses information",
  }),
  definition: "Γ = {(t, r(t)) : t ∈ I}, r : I → Ω ⊆ ℝ³ — t is physical time, not a curve parameter",
  identity_layers: Object.freeze([
    "MATHEMATICAL_STATE", "SOURCE_PROVENANCE", "NUMERICAL_REPRESENTATION", "RENDER_REPRESENTATION",
  ]),
  source_types: Object.freeze(["OBSERVED", "FIELD_INTEGRATED", "EQUATION_SOLVED"]),
  invariant: "same spatial path ⇏ same trajectory; removing time is a lossy projection",
  not_implemented: Object.freeze(["STREAKLINE", "FOUR_DIMENSIONAL_RENDERER"]),
  represents: null,
  is_not: Object.freeze(["Streamline", "Streakline", "Orbit", "Flight", "Motion", "Spatial Curve", "Phenomenon"]),
});

export const TRAJECTORY_STATUS = Object.freeze({
  TRAJECTORY_VALID: "TRAJECTORY_VALID",
  TRAJECTORY_REFUSED: "TRAJECTORY_REFUSED",
});

/** The nineteen refusal names, fixed with GPT before any code was written. */
export const TRAJECTORY_REASON = Object.freeze({
  TIME_DOMAIN_MISSING: "TRAJECTORY_TIME_DOMAIN_MISSING",
  TIME_UNIT_MISSING: "TRAJECTORY_TIME_UNIT_MISSING",
  TIME_SCALE_REQUIRED: "TRAJECTORY_TIME_SCALE_REQUIRED",
  TIME_NON_FINITE: "TRAJECTORY_TIME_NON_FINITE",
  POSITION_NON_FINITE: "TRAJECTORY_POSITION_NON_FINITE",
  SAMPLE_COUNT_MISMATCH: "TRAJECTORY_SAMPLE_COUNT_MISMATCH",
  TIME_DUPLICATE: "TRAJECTORY_TIME_DUPLICATE",
  TIME_NOT_MONOTONIC: "TRAJECTORY_TIME_NOT_MONOTONIC",
  POSITION_DIMENSION_MISMATCH: "TRAJECTORY_POSITION_DIMENSION_MISMATCH",
  FRAME_MISSING: "TRAJECTORY_FRAME_MISSING",
  FRAME_TRANSFORM_INVALID: "TRAJECTORY_FRAME_TRANSFORM_INVALID",
  POSITION_UNIT_MISMATCH: "TRAJECTORY_POSITION_UNIT_MISMATCH",
  SOURCE_TYPE_MISSING: "TRAJECTORY_SOURCE_TYPE_MISSING",
  FIELD_INVALID: "TRAJECTORY_FIELD_INVALID",
  FIELD_INTERPOLATION_REQUIRED: "TRAJECTORY_FIELD_INTERPOLATION_REQUIRED",
  INITIAL_CONDITION_MISSING: "TRAJECTORY_INITIAL_CONDITION_MISSING",
  SOLVER_PROVENANCE_INCOMPLETE: "TRAJECTORY_SOLVER_PROVENANCE_INCOMPLETE",
  EQUATION_MISSING: "TRAJECTORY_EQUATION_MISSING",
  DERIVATIVE_NOT_DEFINED: "TRAJECTORY_DERIVATIVE_NOT_DEFINED",
});

/**
 * Where the trajectory ended, or what its shape turned out to be. **Not
 * rejection codes.** A trajectory that stopped because it left Ω is a
 * complete, valid trajectory that says so.
 */
export const TERMINATION = Object.freeze({
  COMPLETE: "TRAJECTORY_COMPLETE",
  DOMAIN_EXIT: "TRAJECTORY_DOMAIN_EXIT",
  TIME_LIMIT_REACHED: "TRAJECTORY_TIME_LIMIT_REACHED",
  STEP_LIMIT_REACHED: "TRAJECTORY_STEP_LIMIT_REACHED",
  SPATIAL_SELF_INTERSECTION: "TRAJECTORY_SPATIAL_SELF_INTERSECTION",
  CLOSED_SPATIAL_PATH: "TRAJECTORY_CLOSED_SPATIAL_PATH",
});

export const SOURCE_TYPE = Object.freeze({
  OBSERVED: "OBSERVED",
  FIELD_INTEGRATED: "FIELD_INTEGRATED",
  EQUATION_SOLVED: "EQUATION_SOLVED",
});

export const TIME_DIRECTION = Object.freeze({ FORWARD: "FORWARD", BACKWARD: "BACKWARD" });

/**
 * Time scales. v1.0 does not convert between them and does not pretend they
 * are interchangeable; it only refuses to let absolute timestamps go
 * unlabelled.
 */
export const TIME_SCALE = Object.freeze({
  ELAPSED: "ELAPSED", UTC: "UTC", TAI: "TAI", TT: "TT", TDB: "TDB",
});

/** Which layer a derivative came from. The two never share a column. */
export const DERIVATIVE_SOURCE = Object.freeze({
  ANALYTIC_VELOCITY: "ANALYTIC_VELOCITY",
  ANALYTIC_ACCELERATION: "ANALYTIC_ACCELERATION",
  ESTIMATED_VELOCITY: "ESTIMATED_VELOCITY",
  ESTIMATED_ACCELERATION: "ESTIMATED_ACCELERATION",
});

export const ESTIMATOR = Object.freeze({
  FORWARD_DIFFERENCE: "FORWARD_DIFFERENCE",
  CENTRAL_DIFFERENCE: "CENTRAL_DIFFERENCE",
});

/**
 * What a bare spatial curve cannot answer. Not a refusal of the curve — a
 * statement that the question needs a temporal coordinate the curve does not
 * carry, because the same path admits every legal reparameterisation in time.
 */
export const NOT_DEFINED_FROM_SPATIAL_PATH_ALONE = "NOT_DEFINED_FROM_SPATIAL_PATH_ALONE";

export const STREAKLINE_RESERVED = "STREAKLINE_RESERVED_NOT_IMPLEMENTED";

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const finiteTriple = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "TRAJECTORY", status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED, reason, detail, ...extra,
});

/**
 * How close two positions must be, relative to the trajectory's own spatial
 * extent, to count as the same point. Dimensionless, so a trajectory scaled
 * by 1e-6 or 1e7 classifies identically.
 */
export const COINCIDENCE_RATIO = 1e-9;

/** Bounding-box diagonal of a set of points; 1 when the set is a single point. */
function spatialExtent(points) {
  if (points.length === 0) return 1;
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of points) {
    for (let k = 0; k < 3; k += 1) { if (p[k] < lo[k]) lo[k] = p[k]; if (p[k] > hi[k]) hi[k] = p[k]; }
  }
  const d = Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  return d > 0 ? d : 1;
}

// ---------------------------------------------------------------------------
// The temporal coordinate
// ---------------------------------------------------------------------------

/**
 * A physical temporal coordinate: a unit, an origin, and — when the origin is
 * an epoch rather than a number — the time scale those timestamps are on.
 *
 * The rule that decides whether a scale is required is deliberately one a
 * reader can check: **a numeric origin is elapsed time and needs no scale; a
 * named epoch is absolute and must say which scale it is on.** So it can be
 * seen to fire and to not fire, which is the only way a rule counts as
 * demonstrated.
 *
 * v1.0 does not convert UTC to TAI to TT to TDB. It refuses to let them be
 * quietly treated as one thing, which is a different and smaller promise.
 */
export function timeCoordinate({ unit = null, origin = 0, scale = null } = {}) {
  if (typeof unit !== "string" || !unit.trim()) {
    return refuse(TRAJECTORY_REASON.TIME_UNIT_MISSING,
      "physical time must carry a unit; a bare number is a curve parameter, which is entry 07");
  }
  const absolute = typeof origin === "string";
  if (!absolute && !Number.isFinite(origin)) {
    return refuse(TRAJECTORY_REASON.TIME_NON_FINITE, `the time origin must be a finite number or a named epoch, got ${origin}`);
  }
  if (absolute && scale == null) {
    return refuse(TRAJECTORY_REASON.TIME_SCALE_REQUIRED,
      `timestamps counted from "${origin}" are absolute, and UTC, TAI, TT and TDB are not the same time; the scale must be declared`);
  }
  if (scale != null && !Object.hasOwn(TIME_SCALE, scale)) {
    return refuse(TRAJECTORY_REASON.TIME_SCALE_REQUIRED,
      `unknown time scale ${scale}; v1.0 names ${Object.keys(TIME_SCALE).join(", ")}`);
  }
  return Object.freeze({
    kind: "TIME_COORDINATE",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    unit, origin, scale: scale ?? TIME_SCALE.ELAPSED, absolute,
  });
}

const sameTimeCoordinate = (a, b) =>
  a.unit === b.unit && a.origin === b.origin && a.scale === b.scale;

// ---------------------------------------------------------------------------
// Shared validation for sampled trajectories
// ---------------------------------------------------------------------------

/**
 * The checks every sampled trajectory passes, in a fixed order, so that a
 * specimen carrying one fault is refused for that fault and not for a
 * consequence of it. A duplicate timestamp is checked before monotonicity,
 * because a repeat is not a reversal.
 */
function validateSamples(times, positions, { time, frame, timeDirection, positionUnits }) {
  if (time == null) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, "a trajectory needs a time domain; none was given");
  }
  if (time.status === TRAJECTORY_STATUS.TRAJECTORY_REFUSED) {
    return refuse(time.reason, `the temporal coordinate was refused: ${time.detail}`);
  }
  if (time.kind !== "TIME_COORDINATE") {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, "what was given is not a temporal coordinate");
  }
  if (!Array.isArray(times) || times.length === 0) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, "a trajectory needs at least one timestamp");
  }
  if (!Array.isArray(positions)) {
    return refuse(TRAJECTORY_REASON.SAMPLE_COUNT_MISMATCH, "positions must be an array");
  }
  for (let i = 0; i < times.length; i += 1) {
    if (!Number.isFinite(times[i])) {
      return refuse(TRAJECTORY_REASON.TIME_NON_FINITE, `timestamp ${i} is ${times[i]}`);
    }
  }
  for (let i = 0; i < positions.length; i += 1) {
    const p = positions[i];
    if (!Array.isArray(p)) {
      return refuse(TRAJECTORY_REASON.POSITION_DIMENSION_MISMATCH, `position ${i} is not a list of components`);
    }
    if (p.length !== 3) {
      return refuse(TRAJECTORY_REASON.POSITION_DIMENSION_MISMATCH,
        `the declared spatial domain is ℝ³; position ${i} has ${p.length} components`);
    }
    if (!p.every(Number.isFinite)) {
      return refuse(TRAJECTORY_REASON.POSITION_NON_FINITE, `position ${i} is (${p.join(", ")})`);
    }
  }
  if (times.length !== positions.length) {
    return refuse(TRAJECTORY_REASON.SAMPLE_COUNT_MISMATCH,
      `${times.length} timestamps and ${positions.length} positions; a sample is a pair`);
  }
  for (let i = 0; i + 1 < times.length; i += 1) {
    if (times[i + 1] === times[i]) {
      return refuse(TRAJECTORY_REASON.TIME_DUPLICATE,
        `t[${i}] and t[${i + 1}] are both ${times[i]}; two samples at one instant have no sample identity, even where the positions agree`);
    }
  }
  const wantIncreasing = timeDirection === TIME_DIRECTION.FORWARD;
  for (let i = 0; i + 1 < times.length; i += 1) {
    const increasing = times[i + 1] > times[i];
    if (increasing !== wantIncreasing) {
      return refuse(TRAJECTORY_REASON.TIME_NOT_MONOTONIC,
        `timeDirection is ${timeDirection}, so timestamps must ${wantIncreasing ? "increase" : "decrease"}; t[${i}] = ${times[i]} and t[${i + 1}] = ${times[i + 1]} do not`);
    }
  }
  if (typeof frame !== "string" || !frame.trim()) {
    return refuse(TRAJECTORY_REASON.FRAME_MISSING, "positions without a spatial frame do not name any place");
  }
  if (positionUnits != null) {
    if (!Array.isArray(positionUnits) || positionUnits.length !== 3) {
      return refuse(TRAJECTORY_REASON.POSITION_UNIT_MISMATCH, "positionUnits must name a unit for each of the three components");
    }
    const [u] = positionUnits;
    if (!positionUnits.every((v) => v === u)) {
      return refuse(TRAJECTORY_REASON.POSITION_UNIT_MISMATCH,
        `the components are in ${positionUnits.join(", ")}; a position is not a vector until its components share a unit`);
    }
  }
  return null;
}

/** Δtᵢ read from the data — never assumed, never averaged. */
function intervals(times) {
  const d = [];
  for (let i = 0; i + 1 < times.length; i += 1) d.push(times[i + 1] - times[i]);
  return d;
}

/**
 * Is the sampling uniform? Reported so a page can say so, and never used to
 * take a shortcut in a derivative.
 */
function uniformity(times) {
  const d = intervals(times);
  if (d.length < 2) return Object.freeze({ uniform: d.length === 1, spread: 0, intervals: Object.freeze(d) });
  const lo = Math.min(...d.map(Math.abs)), hi = Math.max(...d.map(Math.abs));
  const spread = hi > 0 ? (hi - lo) / hi : 0;
  return Object.freeze({ uniform: spread <= COINCIDENCE_RATIO, spread, intervals: Object.freeze(d) });
}

function assemble(times, positions, { time, frame, timeDirection, positionUnits, provenance, numerical, trajectoryId, analytic = null, termination }) {
  const pts = positions.map((p) => Object.freeze([...p]));
  const ts = Object.freeze([...times]);
  const u = uniformity(times);
  return Object.freeze({
    kind: "TRAJECTORY",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,

    // T1 — the mathematical/state identity. Time is part of it.
    mathematical: Object.freeze({
      trajectoryId,
      domain: Object.freeze({ t0: times[0], t1: times[times.length - 1] }),
      time, frame, timeDirection,
      spatialDimension: 3,
      positionUnits: positionUnits ? Object.freeze([...positionUnits]) : null,
    }),
    // T2 — where it came from.
    provenance,
    // T3 — the samples, and how they were produced.
    numerical: Object.freeze({
      sampleCount: times.length,
      times: ts,
      positions: Object.freeze(pts),
      uniformSampling: u.uniform,
      intervalSpread: u.spread,
      intervals: u.intervals,
      ...numerical,
    }),
    // The analytic layer, when there is one. Absent for observations.
    analytic,
    times: ts,
    positions: Object.freeze(pts),
    termination,
  });
}

// ---------------------------------------------------------------------------
// H1 — observed trajectories
// ---------------------------------------------------------------------------

/**
 * A measured trajectory: GPS, satellite tracking, anything whose positions
 * were read off an instrument.
 *
 * Nothing here interpolates. Drawing the samples as a smooth line is a render
 * choice; it does not make the positions between samples observed, and
 * `analyticVelocity` on one of these refuses by name.
 */
export function observedTrajectory({
  times, positions, time, frame,
  timeDirection = TIME_DIRECTION.FORWARD,
  positionUnits = null,
  measurementFrame = null,
  uncertainty = null,
  instrument = null,
  trajectoryId = null,
} = {}) {
  if (!Object.hasOwn(TIME_DIRECTION, timeDirection)) {
    return refuse(TRAJECTORY_REASON.TIME_NOT_MONOTONIC,
      `timeDirection must be ${Object.keys(TIME_DIRECTION).join(" or ")}, got ${timeDirection}`);
  }
  const bad = validateSamples(times, positions, { time, frame, timeDirection, positionUnits });
  if (bad) return bad;

  return assemble(times, positions, {
    time, frame, timeDirection, positionUnits,
    trajectoryId: trajectoryId ?? `OBSERVED/${instrument ?? "unnamed"}/${times[0]}..${times[times.length - 1]}`,
    provenance: Object.freeze({
      sourceType: SOURCE_TYPE.OBSERVED,
      measurementFrame: measurementFrame ?? frame,
      measurementUnits: positionUnits ? Object.freeze([...positionUnits]) : null,
      uncertainty, instrument,
      note: "positions are observed at the sample times only; anything drawn between them is representation",
    }),
    numerical: Object.freeze({ estimator: null, interpolation: null, solver: null }),
    termination: TERMINATION.COMPLETE,
  });
}

// ---------------------------------------------------------------------------
// The analytic layer
// ---------------------------------------------------------------------------

/**
 * A trajectory given by a known r(t), optionally with its exact derivatives.
 *
 * `velocity` and `acceleration` are supplied by the caller and are the
 * mathematical derivatives of `r`. When they are absent, `analyticVelocity`
 * refuses: this module will not difference the samples and call the answer
 * analytic, however close the two would be.
 *
 * `samples` is how many points the numerical layer holds — a representation
 * choice that must not reach T1.
 */
export function analyticTrajectory({
  r, velocity = null, acceleration = null,
  domain, time, frame,
  name = null,
  samples = 128,
  positionUnits = null,
} = {}) {
  if (typeof r !== "function") {
    return refuse(TRAJECTORY_REASON.EQUATION_MISSING, "an analytic trajectory needs r(t)");
  }
  if (!Array.isArray(domain) || domain.length !== 2 || !domain.every(Number.isFinite)) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, `the time domain must be [t₀, t₁] of finite numbers, got ${JSON.stringify(domain)}`);
  }
  if (!Number.isInteger(samples) || samples < 2) {
    return refuse(TRAJECTORY_REASON.SAMPLE_COUNT_MISMATCH, `samples must be an integer of at least 2, got ${samples}`);
  }
  const [t0, t1] = domain;
  if (t0 === t1) {
    return refuse(TRAJECTORY_REASON.TIME_DOMAIN_MISSING, "the time domain has zero extent");
  }
  const timeDirection = t1 > t0 ? TIME_DIRECTION.FORWARD : TIME_DIRECTION.BACKWARD;

  const times = [], positions = [];
  for (let i = 0; i < samples; i += 1) {
    const t = t0 + (t1 - t0) * (i / (samples - 1));
    const p = r(t);
    if (!finiteTriple(p)) {
      return refuse(TRAJECTORY_REASON.POSITION_NON_FINITE, `r(${t}) is ${JSON.stringify(p)}`);
    }
    times.push(t); positions.push(p);
  }
  const bad = validateSamples(times, positions, { time, frame, timeDirection, positionUnits });
  if (bad) return bad;

  return assemble(times, positions, {
    time, frame, timeDirection, positionUnits,
    trajectoryId: name ?? `ANALYTIC/${t0}..${t1}`,
    provenance: Object.freeze({
      sourceType: SOURCE_TYPE.EQUATION_SOLVED,
      equationIdentity: name ?? "r(t) given in closed form",
      solver: null, stepPolicy: null, tolerance: null,
      initialConditions: Object.freeze({ position: Object.freeze([...positions[0]]), velocity: velocity ? Object.freeze([...velocity(t0)]) : null }),
      note: "the closed form is the trajectory; the samples below are one representation of it",
    }),
    numerical: Object.freeze({ estimator: null, interpolation: null, solver: null, sampledFrom: "CLOSED_FORM" }),
    analytic: Object.freeze({ r, velocity, acceleration, domain: Object.freeze([t0, t1]) }),
    termination: TERMINATION.COMPLETE,
  });
}

/**
 * v(t) = dr/dt, from the closed form and nowhere else.
 *
 * A trajectory with no analytic derivative is not thereby invalid — it is a
 * perfectly good observation that cannot answer this particular question. So
 * the refusal lands here, on the call, and never on the object.
 */
export function analyticVelocity(traj, t) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED, "the trajectory is not valid");
  }
  if (!traj.analytic || typeof traj.analytic.velocity !== "function") {
    return refuse(TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED,
      "this representation carries no closed-form derivative; a finite difference of its samples is an estimate and is reported as one");
  }
  const v = traj.analytic.velocity(t);
  if (!finiteTriple(v)) return refuse(TRAJECTORY_REASON.POSITION_NON_FINITE, `v(${t}) is ${JSON.stringify(v)}`);
  return Object.freeze({
    kind: "DERIVATIVE", status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    source: DERIVATIVE_SOURCE.ANALYTIC_VELOCITY, t, vector: Object.freeze([...v]), magnitude: len3(v),
    estimator: null, stencil: null,
  });
}

/** a(t) = d²r/dt², from the closed form and nowhere else. */
export function analyticAcceleration(traj, t) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return refuse(TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED, "the trajectory is not valid");
  }
  if (!traj.analytic || typeof traj.analytic.acceleration !== "function") {
    return refuse(TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED,
      "this representation carries no closed-form second derivative");
  }
  const a = traj.analytic.acceleration(t);
  if (!finiteTriple(a)) return refuse(TRAJECTORY_REASON.POSITION_NON_FINITE, `a(${t}) is ${JSON.stringify(a)}`);
  return Object.freeze({
    kind: "DERIVATIVE", status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    source: DERIVATIVE_SOURCE.ANALYTIC_ACCELERATION, t, vector: Object.freeze([...a]), magnitude: len3(a),
    estimator: null, stencil: null,
  });
}

// ---------------------------------------------------------------------------
// Estimated derivatives — a different column, always
// ---------------------------------------------------------------------------

/**
 * v̂ from the samples. Every formula here reads the real Δtᵢ out of the data.
 *
 * The forward difference is v̂ᵢ = (rᵢ₊₁ − rᵢ)/(tᵢ₊₁ − tᵢ), defined at tᵢ, so
 * there are N−1 of them. The central difference uses the three-point formula
 * for a *non-uniform* grid, which is why (0, 1, 3, 6) against (0, 2, 6, 12)
 * returns 2 everywhere and an implementation that assumed a constant step
 * does not.
 */
export function estimatedVelocity(traj, { estimator = ESTIMATOR.FORWARD_DIFFERENCE } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const t = traj.numerical.times, p = traj.numerical.positions;
  if (t.length < 2) return null;
  const at = [], vectors = [];

  if (estimator === ESTIMATOR.FORWARD_DIFFERENCE) {
    for (let i = 0; i + 1 < t.length; i += 1) {
      const dt = t[i + 1] - t[i];
      at.push(t[i]);
      vectors.push(Object.freeze(mul3(sub3(p[i + 1], p[i]), 1 / dt)));
    }
  } else if (estimator === ESTIMATOR.CENTRAL_DIFFERENCE) {
    if (t.length < 3) return null;
    for (let i = 1; i + 1 < t.length; i += 1) {
      const dm = t[i] - t[i - 1], dp = t[i + 1] - t[i];
      const cm = -dp / (dm * (dm + dp));
      const c0 = (dp - dm) / (dm * dp);
      const cp = dm / (dp * (dm + dp));
      at.push(t[i]);
      vectors.push(Object.freeze(add3(add3(mul3(p[i - 1], cm), mul3(p[i], c0)), mul3(p[i + 1], cp))));
    }
  } else {
    return null;
  }

  return Object.freeze({
    kind: "DERIVATIVE_SERIES", status: TRAJECTORY_STATUS.TRAJECTORY_VALID,
    source: DERIVATIVE_SOURCE.ESTIMATED_VELOCITY,
    estimator,
    stencil: estimator === ESTIMATOR.FORWARD_DIFFERENCE ? 2 : 3,
    sampleTimes: Object.freeze([...at]),
    vectors: Object.freeze(vectors),
    magnitudes: Object.freeze(vectors.map(len3)),
    usedIntervals: Object.freeze(intervals([...t])),
    assumedUniformTimestep: false,
    uncertainty: null,
    note: "a finite difference of samples; not the analytic derivative, however close the two agree",
  });
}

/**
 * â from the samples, by the non-uniform three-point second difference. Named
 * ESTIMATED_ACCELERATION even where it is exact.
 */
export function estimatedAcceleration(traj) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const t = traj.numerical.times, p = traj.numerical.positions;
  if (t.length < 3) return null;
  const at = [], vectors = [];
  for (let i = 1; i + 1 < t.length; i += 1) {
    const dm = t[i] - t[i - 1], dp = t[i + 1] - t[i];
    const cm = 2 / (dm * (dm + dp));
    const c0 = -2 / (dm * dp);
    const cp = 2 / (dp * (dm + dp));
    at.push(t[i]);
    vectors.push(Object.freeze(add3(add3(mul3(p[i - 1], cm), mul3(p[i], c0)), mul3(p[i + 1], cp))));
  }
  return Object.freeze({
    kind: "DERIVATIVE_SERIES", status: TRAJECTORY_STATUS.TRAJECTORY_VALID,
    source: DERIVATIVE_SOURCE.ESTIMATED_ACCELERATION,
    estimator: ESTIMATOR.CENTRAL_DIFFERENCE, stencil: 3,
    sampleTimes: Object.freeze([...at]),
    vectors: Object.freeze(vectors),
    magnitudes: Object.freeze(vectors.map(len3)),
    usedIntervals: Object.freeze(intervals([...t])),
    assumedUniformTimestep: false,
    uncertainty: null,
    note: "a second finite difference of samples; not the analytic second derivative",
  });
}

// ---------------------------------------------------------------------------
// The spatial projection, and what it costs
// ---------------------------------------------------------------------------

/**
 * π_space(Γ) — the entry 07 curve you get by dropping the time.
 *
 * The result says what was lost, because this is the one operation in entry
 * 15 that destroys the thing entry 15 is about. Infinitely many trajectories
 * share this image.
 */
export function spatialProjection(traj) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const pts = traj.numerical.positions;
  let curve = null;
  if (pts.length >= 2) {
    try {
      curve = polyline(pts.map((p) => [...p]));
    } catch (error) {
      return refuse(TRAJECTORY_REASON.POSITION_DIMENSION_MISMATCH, `the projected polyline breaks entry 07's contract: ${error.message}`);
    }
  }
  return Object.freeze({
    kind: "SPATIAL_PROJECTION",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    curve,
    sourceTrajectoryId: traj.mathematical.trajectoryId,
    informationLost: Object.freeze(["TEMPORAL_COORDINATE"]),
    lossy: true,
    notDefinedFromThisAlone: Object.freeze(["velocity", "acceleration", "speed", "period"]),
    note: "one 3D curve is the image of infinitely many trajectories; this projection cannot be inverted",
  });
}

/**
 * A bare spatial curve, wrapped so that the questions it cannot answer say so
 * by name instead of returning a plausible number.
 */
export function fromSpatialPathAlone(curve) {
  const answer = () => Object.freeze({
    kind: "UNDEFINED_QUANTITY",
    status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED,
    reason: NOT_DEFINED_FROM_SPATIAL_PATH_ALONE,
    detail: "the same spatial path can be traversed by any legal time parameterisation, so this quantity is not one number",
  });
  return Object.freeze({
    kind: "SPATIAL_PATH_ONLY",
    curve,
    hasTemporalCoordinate: false,
    velocity: answer, acceleration: answer, speed: answer, period: answer,
  });
}

// ---------------------------------------------------------------------------
// Identity comparisons
// ---------------------------------------------------------------------------

/**
 * Do two objects claim to be the same trajectory? T1 must agree in full,
 * time included. Changing solver, step or sample count leaves this true;
 * changing the time law does not.
 */
export function sameTrajectory(a, b) {
  if (!a || !b) return false;
  if (a.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID || b.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return false;
  const m = a.mathematical, n = b.mathematical;
  return m.trajectoryId === n.trajectoryId
    && m.frame === n.frame
    && m.timeDirection === n.timeDirection
    && m.domain.t0 === n.domain.t0 && m.domain.t1 === n.domain.t1
    && sameTimeCoordinate(m.time, n.time);
}

/**
 * Are the two spatial images the same set?
 *
 * This cannot be decided in general, and the honest answer is a sampled
 * comparison that says it is sampled. A verdict of INDISTINGUISHABLE means
 * every sampled point of each lay within tolerance of the other's polyline —
 * evidence, not proof. DISTINCT is the only verdict a sample can establish.
 */
export function spatialImageComparison(a, b, { tolerance = 1e-9 } = {}) {
  if (!a || !b || a.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID || b.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const A = a.numerical.positions, B = b.numerical.positions;
  const scale = Math.max(spatialExtent(A), spatialExtent(B));
  const eps = tolerance * scale;

  const distanceToPolyline = (p, poly) => {
    let best = Infinity;
    for (let i = 0; i + 1 < poly.length; i += 1) {
      const s = poly[i], e = poly[i + 1];
      const d = sub3(e, s), L2 = dot3(d, d);
      const u = L2 === 0 ? 0 : Math.min(1, Math.max(0, dot3(sub3(p, s), d) / L2));
      best = Math.min(best, len3(sub3(p, add3(s, mul3(d, u)))));
    }
    return poly.length === 1 ? len3(sub3(p, poly[0])) : best;
  };

  let worst = 0;
  for (const p of A) worst = Math.max(worst, distanceToPolyline(p, B));
  for (const p of B) worst = Math.max(worst, distanceToPolyline(p, A));

  return Object.freeze({
    kind: "SPATIAL_IMAGE_COMPARISON",
    basis: "SAMPLED",
    verdict: worst <= eps ? "INDISTINGUISHABLE_AT_TOLERANCE" : "DISTINCT",
    worstDeviation: worst,
    tolerance: eps,
    dimensionlessTolerance: tolerance,
    samplesCompared: A.length + B.length,
    note: "sampling can establish that two images differ; it cannot prove that they agree",
  });
}

// ---------------------------------------------------------------------------
// Diagnostics: self-intersection, closure, period, arc length
// ---------------------------------------------------------------------------

/**
 * Sample pairs that share a spatial position at different times.
 *
 * A diagnostic and a representation boundary, never a rejection: (t₁, r(t₁))
 * and (t₂, r(t₂)) are two different states, and only the projection makes
 * them look like one point.
 */
export function spatialSelfIntersections(traj, { tolerance = COINCIDENCE_RATIO } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const p = traj.numerical.positions, t = traj.numerical.times;
  const eps = tolerance * spatialExtent(p);
  const pairs = [];
  for (let i = 0; i < p.length; i += 1) {
    for (let j = i + 2; j < p.length; j += 1) {
      if (len3(sub3(p[i], p[j])) <= eps) {
        pairs.push(Object.freeze({ i, j, t1: t[i], t2: t[j], position: p[i], separationInTime: t[j] - t[i] }));
      }
    }
  }
  return Object.freeze({
    kind: "DIAGNOSTIC",
    name: TERMINATION.SPATIAL_SELF_INTERSECTION,
    rejection: false,
    count: pairs.length,
    pairs: Object.freeze(pairs),
    tolerance: eps,
    dimensionlessTolerance: tolerance,
    note: "the same xyz at two times is two states, not a contradiction; it is the projection that collapses them",
  });
}

/** Does the spatial path close, while the times do not? */
export function closedSpatialPath(traj, { tolerance = COINCIDENCE_RATIO } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  const p = traj.numerical.positions, t = traj.numerical.times;
  if (p.length < 2) return Object.freeze({ closed: false, gap: 0, tolerance: 0 });
  const gap = len3(sub3(p[0], p[p.length - 1]));
  const eps = tolerance * spatialExtent(p);
  return Object.freeze({
    kind: "DIAGNOSTIC",
    name: TERMINATION.CLOSED_SPATIAL_PATH,
    rejection: false,
    closed: gap <= eps,
    gap, tolerance: eps, dimensionlessTolerance: tolerance,
    startState: Object.freeze({ t: t[0], position: p[0] }),
    endState: Object.freeze({ t: t[t.length - 1], position: p[p.length - 1] }),
    sameState: false,
    note: "a closed spatial path does not close in (t, r): the start and end states differ in time",
  });
}

/**
 * Check a *candidate* period against the closed form. This module does not
 * search for a period — a search would have to pick one, and the smallest
 * positive period is exactly the kind of claim entry 15 refuses to guess.
 * Give it 2π and it will tell you whether r(t + 2π) = r(t) holds.
 */
export function verifyPeriod(traj, candidate, { samples = 64, tolerance = 1e-9 } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  if (!traj.analytic || typeof traj.analytic.r !== "function") {
    return Object.freeze({
      kind: "PERIOD_CHECK", status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED,
      reason: TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED,
      detail: "a period is checked against the closed form; sampled positions can only say that no repeat was observed",
    });
  }
  if (!Number.isFinite(candidate) || candidate <= 0) {
    return Object.freeze({
      kind: "PERIOD_CHECK", status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED,
      reason: TRAJECTORY_REASON.TIME_NON_FINITE, detail: `a candidate period must be positive and finite, got ${candidate}`,
    });
  }
  const [t0, t1] = traj.analytic.domain;
  const scale = spatialExtent(traj.numerical.positions);
  let worst = 0;
  for (let i = 0; i < samples; i += 1) {
    const t = t0 + (t1 - t0) * (i / (samples - 1 || 1));
    worst = Math.max(worst, len3(sub3(traj.analytic.r(t + candidate), traj.analytic.r(t))));
  }
  return Object.freeze({
    kind: "PERIOD_CHECK", status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    candidate, holds: worst <= tolerance * scale,
    worstDeviation: worst, tolerance: tolerance * scale, dimensionlessTolerance: tolerance,
    samples,
    note: "this confirms the candidate is a period; it does not claim to be the smallest one",
  });
}

/**
 * Spatial arc length, L = ∫‖v‖ dt when the closed form offers v, and the
 * polyline length otherwise — labelled, because a polyline through samples is
 * a lower bound on the length of the curve it is standing in for.
 */
export function spatialArcLength(traj, { panels = 256 } = {}) {
  if (!traj || traj.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID) return null;
  if (traj.analytic && typeof traj.analytic.velocity === "function") {
    const [t0, t1] = traj.analytic.domain;
    const n = panels % 2 === 0 ? panels : panels + 1;      // Simpson needs an even count
    const h = (t1 - t0) / n;
    let sum = 0;
    for (let i = 0; i <= n; i += 1) {
      const w = i === 0 || i === n ? 1 : (i % 2 === 1 ? 4 : 2);
      sum += w * len3(traj.analytic.velocity(t0 + i * h));
    }
    return Object.freeze({
      kind: "ARC_LENGTH", value: Math.abs(sum * h / 3),
      method: "ANALYTIC_SPEED_INTEGRAL", rule: "SIMPSON", panels: n, exact: false,
      note: "∫‖v‖dt by Simpson's rule; the quadrature is named because the number is only as good as it",
    });
  }
  const p = traj.numerical.positions;
  let L = 0;
  for (let i = 0; i + 1 < p.length; i += 1) L += len3(sub3(p[i + 1], p[i]));
  return Object.freeze({
    kind: "ARC_LENGTH", value: L,
    method: "SAMPLED_POLYLINE", rule: null, panels: null, exact: false,
    note: "the length of the polyline through the samples, which is a lower bound on the curve's own length",
  });
}

/** ‖v‖ at t, from whichever layer can answer — and it says which. */
export function speedAt(traj, t) {
  const v = analyticVelocity(traj, t);
  if (v.status === TRAJECTORY_STATUS.TRAJECTORY_VALID) {
    return Object.freeze({ kind: "SPEED", value: v.magnitude, source: DERIVATIVE_SOURCE.ANALYTIC_VELOCITY, t });
  }
  return refuse(TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED,
    "no closed-form velocity at this instant; estimate it from the samples and read it in the estimated column");
}

// ---------------------------------------------------------------------------
// H2 — trajectories integrated from a field
// ---------------------------------------------------------------------------

/**
 * A field that may change with time: F(x, t).
 *
 * Entry 12's fields are steady, and a steady field passed here is used as
 * F(x, t) = F(x) with `timeDependence: "STEADY"` recorded, so that a page can
 * say which it was. An unsteady field is a caller-supplied F(x, t) with a
 * declared domain — this module does not invent one.
 */
export function timeDependentField({ name = null, F, domain = null } = {}) {
  if (typeof F !== "function") {
    return refuse(TRAJECTORY_REASON.FIELD_INVALID, "an unsteady field needs F(x, t)");
  }
  if (typeof name !== "string" || !name.trim()) {
    return refuse(TRAJECTORY_REASON.FIELD_INVALID, "the field must be named, or two different fields become one identity");
  }
  return Object.freeze({
    kind: "TIME_DEPENDENT_FIELD",
    status: TRAJECTORY_STATUS.TRAJECTORY_VALID, reason: null, detail: null,
    name, F, domain, timeDependence: "UNSTEADY",
  });
}

/** F at (P, t) from either kind of field, or null with a reason. */
function sampleField(field, P, t) {
  if (field.kind === "TIME_DEPENDENT_FIELD") {
    if (field.domain && typeof field.domain.contains === "function" && !field.domain.contains(P)) {
      return { vector: null, reason: TERMINATION.DOMAIN_EXIT };
    }
    const v = field.F(P, t);
    if (!finiteTriple(v)) return { vector: null, reason: TRAJECTORY_REASON.POSITION_NON_FINITE };
    return { vector: v, reason: null };
  }
  const r = evaluateField(field, P);
  if (r.status !== FIELD_STATUS.FIELD_VALID) {
    return { vector: null, reason: r.reason === FIELD_REASON.QUERY_OUTSIDE_DOMAIN ? TERMINATION.DOMAIN_EXIT : r.reason };
  }
  if (r.vector.world == null) return { vector: null, reason: TRAJECTORY_REASON.FRAME_TRANSFORM_INVALID };
  return { vector: r.vector.world, reason: null };
}

/**
 * Integrate dr/dt = F(r, t) from an initial condition.
 *
 * The gate inherited from 12 and 13 holds here too: a discrete field with no
 * declared reconstruction has values at its samples and nowhere else, and an
 * integrator needs values in between. That is a refusal, not an excuse to
 * pick an interpolation.
 *
 * Note what this produces: a **pathline**. In an unsteady field it does not
 * follow the streamlines, and the two are never given one identity.
 */
export function integratedTrajectory(field, {
  initialPosition, initialTime = 0,
  step, steps,
  time, frame,
  integrator = "RK4",
  timeDirection = TIME_DIRECTION.FORWARD,
  positionUnits = null,
  tolerance = null,
  trajectoryId = null,
} = {}) {
  if (field == null) return refuse(TRAJECTORY_REASON.FIELD_INVALID, "a field-integrated trajectory needs a field; none was given");
  if (field.kind !== "TIME_DEPENDENT_FIELD" && field.kind !== "VECTOR_FIELD") {
    return refuse(TRAJECTORY_REASON.FIELD_INVALID, "what was given is neither an entry 12 vector field nor an unsteady F(x, t)");
  }
  if (field.status !== TRAJECTORY_STATUS.TRAJECTORY_VALID && field.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(TRAJECTORY_REASON.FIELD_INVALID, `the source field was refused: ${field.reason} — ${field.detail ?? ""}`);
  }
  if (!finiteTriple(initialPosition)) {
    return refuse(TRAJECTORY_REASON.INITIAL_CONDITION_MISSING,
      `integration starts somewhere; the initial position must be three finite numbers, got ${JSON.stringify(initialPosition)}`);
  }
  if (!Number.isFinite(initialTime)) {
    return refuse(TRAJECTORY_REASON.TIME_NON_FINITE, `the initial time must be finite, got ${initialTime}`);
  }
  if (!Number.isFinite(step) || step <= 0) {
    return refuse(TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE, `the step must be positive and finite, got ${step}`);
  }
  if (!Number.isInteger(steps) || steps < 1) {
    return refuse(TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE, `the step count must be a positive integer, got ${steps}`);
  }
  if (integrator !== "RK4" && integrator !== "EULER") {
    return refuse(TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE, `unknown integrator ${integrator}; v1.0 has EULER and RK4`);
  }
  if (!Object.hasOwn(TIME_DIRECTION, timeDirection)) {
    return refuse(TRAJECTORY_REASON.TIME_NOT_MONOTONIC, `timeDirection must be FORWARD or BACKWARD, got ${timeDirection}`);
  }

  // The hard gate, before a single step is taken.
  if (field.kind === "VECTOR_FIELD" && field.representation !== DOMAIN_TYPE.ANALYTIC_DOMAIN && !field.interpolation) {
    return refuse(TRAJECTORY_REASON.FIELD_INTERPOLATION_REQUIRED,
      "a discrete field has values only at its samples; integrating dr/dt = F needs values between them, and no reconstruction was declared");
  }

  const h = timeDirection === TIME_DIRECTION.BACKWARD ? -step : step;
  const times = [initialTime], positions = [Object.freeze([...initialPosition])];
  let P = [...initialPosition], t = initialTime;
  let termination = TERMINATION.STEP_LIMIT_REACHED;

  const rhs = (Q, s) => sampleField(field, Q, s);

  for (let n = 0; n < steps; n += 1) {
    let next = null;
    if (integrator === "EULER") {
      const k1 = rhs(P, t);
      if (!k1.vector) { termination = k1.reason === TERMINATION.DOMAIN_EXIT ? TERMINATION.DOMAIN_EXIT : TERMINATION.COMPLETE; break; }
      next = add3(P, mul3(k1.vector, h));
    } else {
      const k1 = rhs(P, t);
      if (!k1.vector) { termination = k1.reason === TERMINATION.DOMAIN_EXIT ? TERMINATION.DOMAIN_EXIT : TERMINATION.COMPLETE; break; }
      const k2 = rhs(add3(P, mul3(k1.vector, h / 2)), t + h / 2);
      if (!k2.vector) { termination = TERMINATION.DOMAIN_EXIT; break; }
      const k3 = rhs(add3(P, mul3(k2.vector, h / 2)), t + h / 2);
      if (!k3.vector) { termination = TERMINATION.DOMAIN_EXIT; break; }
      const k4 = rhs(add3(P, mul3(k3.vector, h)), t + h);
      if (!k4.vector) { termination = TERMINATION.DOMAIN_EXIT; break; }
      const sum = add3(add3(k1.vector, mul3(k2.vector, 2)), add3(mul3(k3.vector, 2), k4.vector));
      next = add3(P, mul3(sum, h / 6));
    }
    if (!finiteTriple(next)) { termination = TERMINATION.COMPLETE; break; }
    P = next; t += h;
    times.push(t); positions.push(Object.freeze([...P]));
  }

  const bad = validateSamples(times, positions, { time, frame, timeDirection, positionUnits });
  if (bad) return bad;

  return assemble(times, positions, {
    time, frame, timeDirection, positionUnits,
    trajectoryId: trajectoryId ?? `FIELD_INTEGRATED/${field.name ?? field.formula ?? "field"}/${initialPosition.join(",")}@${initialTime}`,
    provenance: Object.freeze({
      sourceType: SOURCE_TYPE.FIELD_INTEGRATED,
      fieldIdentity: field.name ?? field.formula ?? field.representation,
      fieldTimeDependence: field.kind === "TIME_DEPENDENT_FIELD" ? "UNSTEADY" : "STEADY",
      integrator, stepPolicy: "FIXED", tolerance,
      interpolation: field.kind === "VECTOR_FIELD" ? (field.interpolation?.method ?? null) : null,
      initialCondition: Object.freeze({ position: Object.freeze([...initialPosition]), time: initialTime }),
      termination,
      semanticType: "PATHLINE",
      note: "a pathline: where one body goes as time passes. In an unsteady field this is not a streamline of any instant.",
    }),
    numerical: Object.freeze({
      solver: integrator, stepSize: step, estimator: null,
      interpolation: field.kind === "VECTOR_FIELD" ? (field.interpolation?.method ?? null) : null,
      numericalRepresentationId: `${integrator}/h=${step}/${timeDirection}`,
    }),
    termination,
  });
}

/**
 * The streamline of an unsteady field at a frozen instant, for comparison
 * only. It is returned as a plain curve with an explicit semantic type, so
 * that nothing downstream can mistake it for the pathline above. The real
 * streamline primitive is entry 13.
 */
export function frozenInstantStreamline(field, { seed, instant, step, steps } = {}) {
  if (!field || field.kind !== "TIME_DEPENDENT_FIELD") return null;
  if (!finiteTriple(seed) || !Number.isFinite(instant)) return null;
  const pts = [Object.freeze([...seed])];
  let P = [...seed];
  for (let n = 0; n < steps; n += 1) {
    const v = field.F(P, instant);                 // t is held fixed: this is the point
    if (!finiteTriple(v)) break;
    P = add3(P, mul3(v, step));
    pts.push(Object.freeze([...P]));
  }
  return Object.freeze({
    kind: "FROZEN_INSTANT_STREAMLINE",
    semanticType: "STREAMLINE",
    instant, seed: Object.freeze([...seed]),
    points: Object.freeze(pts),
    isTrajectory: false,
    note: "the field's direction structure at one instant; entry 13 owns this object properly",
  });
}

// ---------------------------------------------------------------------------
// H3 — trajectories solved from equations of motion
// ---------------------------------------------------------------------------

/**
 * Integrate r̈ = G(r, ṙ, t) from an initial position and velocity.
 *
 * The equation and its numerical solution are two layers and are stored as
 * two: `provenance.equationIdentity` names the law, `numerical` names the
 * solver that approximated it.
 */
export function equationSolvedTrajectory({
  equationIdentity = null,
  acceleration: G,
  initialPosition, initialVelocity, initialTime = 0,
  step, steps,
  time, frame,
  integrator = "RK4",
  timeDirection = TIME_DIRECTION.FORWARD,
  positionUnits = null,
  parameters = null,
  tolerance = null,
} = {}) {
  if (typeof G !== "function") {
    return refuse(TRAJECTORY_REASON.EQUATION_MISSING, "an equation-solved trajectory needs r̈ = G(r, ṙ, t)");
  }
  if (typeof equationIdentity !== "string" || !equationIdentity.trim()) {
    return refuse(TRAJECTORY_REASON.EQUATION_MISSING,
      "the equation must be named; a solution whose law is anonymous cannot be told from another solution");
  }
  if (!finiteTriple(initialPosition) || !finiteTriple(initialVelocity)) {
    return refuse(TRAJECTORY_REASON.INITIAL_CONDITION_MISSING,
      "a second-order equation needs both an initial position and an initial velocity");
  }
  if (!Number.isFinite(step) || step <= 0 || !Number.isInteger(steps) || steps < 1) {
    return refuse(TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE, "the solver needs a positive step and a positive integer step count");
  }
  if (integrator !== "RK4") {
    return refuse(TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE, `v1.0 solves second-order systems with RK4 only, got ${integrator}`);
  }
  if (!Object.hasOwn(TIME_DIRECTION, timeDirection)) {
    return refuse(TRAJECTORY_REASON.TIME_NOT_MONOTONIC, `timeDirection must be FORWARD or BACKWARD, got ${timeDirection}`);
  }

  const h = timeDirection === TIME_DIRECTION.BACKWARD ? -step : step;
  const times = [initialTime], positions = [Object.freeze([...initialPosition])];
  const velocities = [Object.freeze([...initialVelocity])];
  let r = [...initialPosition], v = [...initialVelocity], t = initialTime;
  let termination = TERMINATION.STEP_LIMIT_REACHED;

  // RK4 on the state (r, v), with ṙ = v and v̇ = G(r, v, t).
  for (let n = 0; n < steps; n += 1) {
    const f = (R, V, T) => ({ dr: V, dv: G(R, V, T) });
    const a1 = f(r, v, t);
    const a2 = f(add3(r, mul3(a1.dr, h / 2)), add3(v, mul3(a1.dv, h / 2)), t + h / 2);
    const a3 = f(add3(r, mul3(a2.dr, h / 2)), add3(v, mul3(a2.dv, h / 2)), t + h / 2);
    const a4 = f(add3(r, mul3(a3.dr, h)), add3(v, mul3(a3.dv, h)), t + h);
    const dr = add3(add3(a1.dr, mul3(a2.dr, 2)), add3(mul3(a3.dr, 2), a4.dr));
    const dv = add3(add3(a1.dv, mul3(a2.dv, 2)), add3(mul3(a3.dv, 2), a4.dv));
    const nr = add3(r, mul3(dr, h / 6)), nv = add3(v, mul3(dv, h / 6));
    if (!finiteTriple(nr) || !finiteTriple(nv)) { termination = TERMINATION.COMPLETE; break; }
    r = nr; v = nv; t += h;
    times.push(t); positions.push(Object.freeze([...r])); velocities.push(Object.freeze([...v]));
  }

  const bad = validateSamples(times, positions, { time, frame, timeDirection, positionUnits });
  if (bad) return bad;

  const traj = assemble(times, positions, {
    time, frame, timeDirection, positionUnits,
    trajectoryId: `EQUATION_SOLVED/${equationIdentity}/${initialPosition.join(",")}@${initialTime}`,
    provenance: Object.freeze({
      sourceType: SOURCE_TYPE.EQUATION_SOLVED,
      equationIdentity, parameters,
      initialConditions: Object.freeze({
        position: Object.freeze([...initialPosition]),
        velocity: Object.freeze([...initialVelocity]),
        time: initialTime,
      }),
      solver: integrator, stepPolicy: "FIXED", tolerance, frame, termination,
      note: "the equation is the law; the samples are one numerical solution of it, and the two are not the same layer",
    }),
    numerical: Object.freeze({
      solver: integrator, stepSize: step, estimator: null, interpolation: null,
      solvedVelocities: Object.freeze(velocities),
      numericalRepresentationId: `${integrator}/h=${step}/${timeDirection}`,
    }),
    termination,
  });
  return traj;
}

// ---------------------------------------------------------------------------
// Reserved
// ---------------------------------------------------------------------------

/**
 * A streakline is the set of particles released from one place at every
 * earlier time, seen now. It needs a release source, a family of release
 * times, many trajectories and an observation time — so it is not a single
 * trajectory, and v1.0 does not implement it rather than approximating it.
 */
export function streakline() {
  return Object.freeze({
    kind: "STREAKLINE",
    status: TRAJECTORY_STATUS.TRAJECTORY_REFUSED,
    reason: STREAKLINE_RESERVED,
    detail: "S(t) = {r(t; τ, xₛ) : τ ≤ t} needs a release source, a release-time family and an observation time; it is not one trajectory",
    reservedFor: "a later version",
  });
}

/**
 * The three words, kept apart on purpose. Two of them may trace the same
 * curves in a steady field; that is a geometric coincidence and not a shared
 * identity.
 */
export const SEMANTIC_TYPE = Object.freeze({
  STREAMLINE: Object.freeze({ name: "STREAMLINE", entry: 13, source: "instantaneous vector field", implemented: true }),
  TRAJECTORY: Object.freeze({ name: "TRAJECTORY", entry: 15, source: "time evolution of one object", implemented: true }),
  STREAKLINE: Object.freeze({ name: "STREAKLINE", entry: null, source: "release-time family", implemented: false }),
});

/** Never true across two different semantic types, whatever the geometry does. */
export function sameSemanticIdentity(a, b) {
  return a?.name != null && a.name === b?.name;
}
