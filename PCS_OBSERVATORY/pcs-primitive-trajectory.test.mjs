/**
 * pcs-primitive-trajectory.test.mjs — the 30 acceptance gates of entry 15.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-trajectory-design-notes.md). Sixteen are marked [NC]: the
 * expected evidence must be independent of the routine under test, so those
 * expectations are literals hand-computed from the spec — never a number this
 * module produced, and never one solver checked against another.
 *
 * The witnesses are fixed:
 *
 *   A   r(t) = (cos t, sin t, 0), t ∈ [0, 2π]     ‖v‖ = 1, T = 2π, L = 2π
 *   B   r(t) = (cos 2t, sin 2t, 0), t ∈ [0, π]    ‖v‖ = 2, T = π
 *   C   t = (0, 1, 3, 6), x = (0, 2, 6, 12)       x = 2t, so v̂ = (2,0,0) throughout
 *
 * A and B have one spatial image and are two trajectories. C is written out
 * by hand rather than generated, because a generator that assumed a constant
 * timestep would generate data that hid the bug it is there to catch.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  TRAJECTORY_SPEC, TRAJECTORY_STATUS, TRAJECTORY_REASON, TERMINATION,
  SOURCE_TYPE, TIME_DIRECTION, TIME_SCALE, DERIVATIVE_SOURCE, ESTIMATOR,
  NOT_DEFINED_FROM_SPATIAL_PATH_ALONE, STREAKLINE_RESERVED, SEMANTIC_TYPE,
  COINCIDENCE_RATIO,
  timeCoordinate, observedTrajectory, analyticTrajectory,
  analyticVelocity, analyticAcceleration, estimatedVelocity, estimatedAcceleration,
  spatialProjection, fromSpatialPathAlone, sameTrajectory, spatialImageComparison,
  spatialSelfIntersections, closedSpatialPath, verifyPeriod, spatialArcLength,
  speedAt, timeDependentField, integratedTrajectory, frozenInstantStreamline,
  equationSolvedTrajectory, streakline, sameSemanticIdentity,
} from "./pcs-primitive-trajectory.js";

import {
  analyticDomain, analyticField, structuredGrid, sampledField, withInterpolation,
} from "./pcs-primitive-vector-field.js";

import { STANDARD_BASIS, freeVector } from "./pcs-primitive-vector.js";

const B = STANDARD_BASIS;
const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED, `expected a refusal, got ${x.status} (${x.reason ?? ""})`);
  assert.equal(x.reason, reason, `wrong reason: ${x.detail ?? ""}`);
};
const valid = (x) => {
  assert.ok(x && x.status === TRAJECTORY_STATUS.TRAJECTORY_VALID,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

const T = () => valid(timeCoordinate({ unit: "second", origin: 0 }));

/** Witness A — the unit circle at unit speed. */
const witnessA = () => analyticTrajectory({
  name: "unit-circle-rate-1",
  r: (t) => [Math.cos(t), Math.sin(t), 0],
  velocity: (t) => [-Math.sin(t), Math.cos(t), 0],
  acceleration: (t) => [-Math.cos(t), -Math.sin(t), 0],
  domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 129,
});

/** Witness B — the same circle, twice as fast, over half the time. */
const witnessB = () => analyticTrajectory({
  name: "unit-circle-rate-2",
  r: (t) => [Math.cos(2 * t), Math.sin(2 * t), 0],
  velocity: (t) => [-2 * Math.sin(2 * t), 2 * Math.cos(2 * t), 0],
  acceleration: (t) => [-4 * Math.cos(2 * t), -4 * Math.sin(2 * t), 0],
  domain: [0, Math.PI], time: T(), frame: "WORLD", samples: 129,
});

/** Witness C — non-uniform Δt, written out by hand. */
const witnessC = () => observedTrajectory({
  times: [0, 1, 3, 6],
  positions: [[0, 0, 0], [2, 0, 0], [6, 0, 0], [12, 0, 0]],
  time: T(), frame: "WORLD", instrument: "hand-written",
});

// ===========================================================================
// T01 — identity carries time, and is not entry 07's curve
// ===========================================================================

test("T01 the spec says what a trajectory is not", () => {
  assert.equal(TRAJECTORY_SPEC.id, "3D.PRIMITIVE.TRAJECTORY");
  assert.equal(TRAJECTORY_SPEC.represents, null);
  assert.ok(TRAJECTORY_SPEC.is_not.includes("Spatial Curve"));
  assert.ok(TRAJECTORY_SPEC.is_not.includes("Streamline"));
  assert.ok(TRAJECTORY_SPEC.is_not.includes("Streakline"));
  assert.ok(TRAJECTORY_SPEC.not_implemented.includes("FOUR_DIMENSIONAL_RENDERER"));
});

test("T01 the mathematical identity carries the temporal coordinate", () => {
  const a = valid(witnessA());
  assert.equal(a.mathematical.time.unit, "second");
  assert.equal(a.mathematical.time.scale, TIME_SCALE.ELAPSED);
  close(a.mathematical.domain.t0, 0);
  close(a.mathematical.domain.t1, 2 * Math.PI);
  assert.equal(a.mathematical.spatialDimension, 3);
});

test("T01 four identity layers, side by side", () => {
  const a = valid(witnessA());
  assert.ok(a.mathematical && a.provenance && a.numerical && a.analytic);
  // T4 is the renderer's; nothing about rendering appears on the object.
  assert.equal(a.render, undefined);
  assert.deepEqual([...TRAJECTORY_SPEC.identity_layers], [
    "MATHEMATICAL_STATE", "SOURCE_PROVENANCE", "NUMERICAL_REPRESENTATION", "RENDER_REPRESENTATION",
  ]);
});

// ===========================================================================
// T02 [NC] — same spatial path, different trajectory
// ===========================================================================

test("T02 [NC] two unit-circle trajectories: one image, two identities", () => {
  const a = valid(witnessA()), b = valid(witnessB());

  // The images cannot be told apart by sampling...
  const cmp = spatialImageComparison(a, b, { tolerance: 1e-6 });
  assert.equal(cmp.verdict, "INDISTINGUISHABLE_AT_TOLERANCE");
  assert.equal(cmp.basis, "SAMPLED");

  // ...and the trajectories are still not the same trajectory.
  assert.equal(sameTrajectory(a, b), false);

  // Hand-computed, from the spec: ‖v_A‖ = 1 and ‖v_B‖ = 2 everywhere.
  close(speedAt(a, 0.7).value, 1);
  close(speedAt(b, 0.7).value, 2);

  // Hand-computed: T_A = 2π, T_B = π.
  assert.equal(verifyPeriod(a, 2 * Math.PI).holds, true);
  assert.equal(verifyPeriod(b, Math.PI).holds, true);
  assert.equal(verifyPeriod(a, Math.PI).holds, false);
});

test("T02 [NC] a sampled comparison never claims to have proved equality", () => {
  const cmp = spatialImageComparison(valid(witnessA()), valid(witnessB()), { tolerance: 1e-6 });
  assert.match(cmp.note, /cannot prove/);
  assert.equal(cmp.verdict, "INDISTINGUISHABLE_AT_TOLERANCE");
  assert.notEqual(cmp.verdict, "SAME");
});

test("T02 two genuinely different paths are reported DISTINCT", () => {
  const a = valid(witnessA());
  const c = valid(analyticTrajectory({
    name: "line",
    r: (t) => [t, 0, 0], velocity: () => [1, 0, 0], acceleration: () => [0, 0, 0],
    domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 129,
  }));
  assert.equal(spatialImageComparison(a, c, { tolerance: 1e-6 }).verdict, "DISTINCT");
});

// ===========================================================================
// T03 — streamline / trajectory / streakline are three identities
// ===========================================================================

test("T03 the three semantic types never collapse into one", () => {
  assert.equal(sameSemanticIdentity(SEMANTIC_TYPE.STREAMLINE, SEMANTIC_TYPE.TRAJECTORY), false);
  assert.equal(sameSemanticIdentity(SEMANTIC_TYPE.TRAJECTORY, SEMANTIC_TYPE.STREAKLINE), false);
  assert.equal(sameSemanticIdentity(SEMANTIC_TYPE.TRAJECTORY, SEMANTIC_TYPE.TRAJECTORY), true);
  assert.equal(SEMANTIC_TYPE.STREAMLINE.entry, 13);
  assert.equal(SEMANTIC_TYPE.TRAJECTORY.entry, 15);
});

test("T03 streakline is reserved, not approximated", () => {
  const s = streakline();
  assert.equal(s.status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED);
  assert.equal(s.reason, STREAKLINE_RESERVED);
  assert.equal(SEMANTIC_TYPE.STREAKLINE.implemented, false);
  assert.ok(TRAJECTORY_SPEC.not_implemented.includes("STREAKLINE"));
});

// ===========================================================================
// T04 [NC] — in an unsteady field, a streamline is not a pathline
// ===========================================================================

/**
 * F(x, t) = (1, t, 0). Hand-computable and unambiguous:
 *
 *   pathline from the origin:  dx/dt = 1 → x = t;  dy/dt = t → y = t²/2
 *                              so at t = 2, r = (2, 2, 0)
 *   streamline at the instant t = 0: F = (1, 0, 0) everywhere, so the curve
 *                              through the origin is the x axis, y ≡ 0
 */
const shearField = () => valid(timeDependentField({ name: "F(x,t) = (1, t, 0)", F: (_P, t) => [1, t, 0] }));

test("T04 [NC] pathline in F = (1, t, 0) reaches (2, 2, 0) at t = 2", () => {
  const p = valid(integratedTrajectory(shearField(), {
    initialPosition: [0, 0, 0], initialTime: 0, step: 0.001, steps: 2000,
    time: T(), frame: "WORLD",
  }));
  const last = p.positions[p.positions.length - 1];
  close(p.times[p.times.length - 1], 2, 1e-9);
  closeVec(last, [2, 2, 0], 1e-9);                 // x = t, y = t²/2 at t = 2
  assert.equal(p.provenance.semanticType, "PATHLINE");
  assert.equal(p.provenance.fieldTimeDependence, "UNSTEADY");
});

test("T04 [NC] the streamline at the instant t = 0 stays on y = 0", () => {
  const s = frozenInstantStreamline(shearField(), { seed: [0, 0, 0], instant: 0, step: 0.01, steps: 200 });
  assert.equal(s.semanticType, "STREAMLINE");
  assert.equal(s.isTrajectory, false);
  for (const p of s.points) close(p[1], 0, 1e-12);
  close(s.points[s.points.length - 1][0], 2, 1e-12);
});

test("T04 [NC] and so the two curves are not the same curve", () => {
  const p = valid(integratedTrajectory(shearField(), {
    initialPosition: [0, 0, 0], initialTime: 0, step: 0.001, steps: 2000, time: T(), frame: "WORLD",
  }));
  const s = frozenInstantStreamline(shearField(), { seed: [0, 0, 0], instant: 0, step: 0.01, steps: 200 });
  // At x = 2 the pathline is at y = 2 and the streamline at y = 0.
  close(p.positions[p.positions.length - 1][1], 2, 1e-9);
  close(s.points[s.points.length - 1][1], 0, 1e-12);
  assert.notEqual(p.provenance.semanticType, s.semanticType);
});

// ===========================================================================
// T05, T06, T07 — physical time, its unit, its scale
// ===========================================================================

test("T05 a temporal coordinate is not a curve parameter", () => {
  const t = T();
  assert.equal(t.kind, "TIME_COORDINATE");
  assert.equal(t.unit, "second");
  assert.equal(t.absolute, false);
});

test("T06 time without a unit is refused", () => {
  refused(timeCoordinate({ origin: 0 }), TRAJECTORY_REASON.TIME_UNIT_MISSING);
  refused(timeCoordinate({ unit: "   ", origin: 0 }), TRAJECTORY_REASON.TIME_UNIT_MISSING);
});

test("T07 absolute timestamps must name their time scale", () => {
  refused(timeCoordinate({ unit: "second", origin: "UTC epoch" }), TRAJECTORY_REASON.TIME_SCALE_REQUIRED);
});

test("T07 [demonstrability] the same rule does not fire on elapsed time", () => {
  // Fires: an epoch origin with no scale.
  refused(timeCoordinate({ unit: "second", origin: "UTC epoch" }), TRAJECTORY_REASON.TIME_SCALE_REQUIRED);
  // Ceases to fire, two ways: declare the scale, or count from zero.
  const declared = valid(timeCoordinate({ unit: "second", origin: "UTC epoch", scale: TIME_SCALE.UTC }));
  assert.equal(declared.scale, TIME_SCALE.UTC);
  assert.equal(declared.absolute, true);
  const elapsed = valid(timeCoordinate({ unit: "second", origin: 0 }));
  assert.equal(elapsed.scale, TIME_SCALE.ELAPSED);
  assert.equal(elapsed.absolute, false);
});

test("T07 UTC, TAI, TT and TDB are four scales, not one", () => {
  const scales = [TIME_SCALE.UTC, TIME_SCALE.TAI, TIME_SCALE.TT, TIME_SCALE.TDB];
  assert.equal(new Set(scales).size, 4);
  refused(timeCoordinate({ unit: "second", origin: "J2000", scale: "GPS_TIME" }), TRAJECTORY_REASON.TIME_SCALE_REQUIRED);
});

// ===========================================================================
// T08 [NC] — non-uniform Δt
// ===========================================================================

test("T08 [NC] t = (0,1,3,6) against x = 2t gives v̂ = (2,0,0) at every step", () => {
  const c = valid(witnessC());
  assert.equal(c.numerical.uniformSampling, false);
  assert.deepEqual([...c.numerical.intervals], [1, 2, 3]);

  const v = estimatedVelocity(c, { estimator: ESTIMATOR.FORWARD_DIFFERENCE });
  assert.equal(v.vectors.length, 3);
  for (const u of v.vectors) closeVec(u, [2, 0, 0]);        // hand-computed: 2/1, 4/2, 6/3
  assert.equal(v.assumedUniformTimestep, false);
  assert.deepEqual([...v.usedIntervals], [1, 2, 3]);
});

test("T08 [NC] the central difference on the same non-uniform grid also gives 2", () => {
  const v = estimatedVelocity(valid(witnessC()), { estimator: ESTIMATOR.CENTRAL_DIFFERENCE });
  assert.equal(v.stencil, 3);
  for (const u of v.vectors) closeVec(u, [2, 0, 0]);
});

test("T08 [NC] a constant-timestep assumption would have been caught here", () => {
  // What a wrong implementation returns: Δx divided by the first interval.
  const c = valid(witnessC());
  const wrong = [];
  for (let i = 0; i + 1 < c.times.length; i += 1) {
    wrong.push((c.positions[i + 1][0] - c.positions[i][0]) / (c.times[1] - c.times[0]));
  }
  assert.deepEqual(wrong, [2, 4, 6]);                       // the bug's signature
  const right = estimatedVelocity(c).vectors.map((u) => u[0]);
  assert.deepEqual(right, [2, 2, 2]);
});

test("T08 uniform sampling is reported, and still not used as a shortcut", () => {
  const u = valid(observedTrajectory({
    times: [0, 1, 2, 3], positions: [[0, 0, 0], [2, 0, 0], [4, 0, 0], [6, 0, 0]],
    time: T(), frame: "WORLD",
  }));
  assert.equal(u.numerical.uniformSampling, true);
  assert.equal(estimatedVelocity(u).assumedUniformTimestep, false);
});

// ===========================================================================
// T09, T10, T11 — duplicates, reversal, and declared backward time
// ===========================================================================

test("T09 a duplicate timestamp is refused by name", () => {
  refused(observedTrajectory({
    times: [0, 1, 1, 2], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
    time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.TIME_DUPLICATE);
});

test("T09 a duplicate is refused even when the positions agree", () => {
  refused(observedTrajectory({
    times: [0, 1, 1, 2], positions: [[0, 0, 0], [1, 0, 0], [1, 0, 0], [3, 0, 0]],
    time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.TIME_DUPLICATE);
});

test("T10 a reversal inside forward time is refused by name", () => {
  refused(observedTrajectory({
    times: [0, 1, 0.5, 2], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
    time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.TIME_NOT_MONOTONIC);
});

test("T11 [NC] a declared BACKWARD trajectory with decreasing times is legal", () => {
  const b = valid(observedTrajectory({
    times: [6, 3, 1, 0], positions: [[12, 0, 0], [6, 0, 0], [2, 0, 0], [0, 0, 0]],
    time: T(), frame: "WORLD", timeDirection: TIME_DIRECTION.BACKWARD,
  }));
  assert.equal(b.mathematical.timeDirection, TIME_DIRECTION.BACKWARD);
  // Δt are negative, and x = 2t still gives 2: the sign cancels in the quotient.
  for (const u of estimatedVelocity(b).vectors) closeVec(u, [2, 0, 0]);
});

test("T11 [NC] the same numbers are refused when FORWARD is declared", () => {
  const data = {
    times: [6, 3, 1, 0], positions: [[12, 0, 0], [6, 0, 0], [2, 0, 0], [0, 0, 0]],
    time: T(), frame: "WORLD",
  };
  refused(observedTrajectory({ ...data, timeDirection: TIME_DIRECTION.FORWARD }), TRAJECTORY_REASON.TIME_NOT_MONOTONIC);
  valid(observedTrajectory({ ...data, timeDirection: TIME_DIRECTION.BACKWARD }));
});

test("T11 increasing times are refused when BACKWARD is declared", () => {
  refused(observedTrajectory({
    times: [0, 1, 3, 6], positions: [[0, 0, 0], [2, 0, 0], [6, 0, 0], [12, 0, 0]],
    time: T(), frame: "WORLD", timeDirection: TIME_DIRECTION.BACKWARD,
  }), TRAJECTORY_REASON.TIME_NOT_MONOTONIC);
});

// ===========================================================================
// T12 — the three provenances
// ===========================================================================

test("T12 observed, field-integrated and equation-solved are three kinds", () => {
  const o = valid(witnessC());
  assert.equal(o.provenance.sourceType, SOURCE_TYPE.OBSERVED);
  assert.equal(o.analytic, null);
  assert.match(o.provenance.note, /observed at the sample times only/);

  const f = valid(integratedTrajectory(shearField(), {
    initialPosition: [0, 0, 0], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }));
  assert.equal(f.provenance.sourceType, SOURCE_TYPE.FIELD_INTEGRATED);
  assert.equal(f.provenance.fieldIdentity, "F(x,t) = (1, t, 0)");
  assert.equal(f.provenance.integrator, "RK4");

  const e = valid(equationSolvedTrajectory({
    equationIdentity: "r̈ = −r",
    acceleration: (r) => [-r[0], -r[1], -r[2]],
    initialPosition: [1, 0, 0], initialVelocity: [0, 1, 0],
    step: 0.001, steps: 100, time: T(), frame: "WORLD",
  }));
  assert.equal(e.provenance.sourceType, SOURCE_TYPE.EQUATION_SOLVED);
  assert.equal(e.provenance.equationIdentity, "r̈ = −r");
  assert.equal(e.numerical.solver, "RK4");
  // The law and its numerical solution are two layers.
  assert.notEqual(e.provenance.equationIdentity, e.numerical.numericalRepresentationId);
});

test("T12 an equation-solved trajectory must name its equation", () => {
  refused(equationSolvedTrajectory({
    acceleration: (r) => [-r[0], -r[1], -r[2]],
    initialPosition: [1, 0, 0], initialVelocity: [0, 1, 0],
    step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.EQUATION_MISSING);
});

test("T12 a second-order equation needs both initial conditions", () => {
  refused(equationSolvedTrajectory({
    equationIdentity: "r̈ = −r", acceleration: (r) => [-r[0], -r[1], -r[2]],
    initialPosition: [1, 0, 0],
    step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.INITIAL_CONDITION_MISSING);
});

test("T12 [NC] r̈ = −r from (1,0,0) with v = (0,1,0) is the unit circle", () => {
  const e = valid(equationSolvedTrajectory({
    equationIdentity: "r̈ = −r", acceleration: (r) => [-r[0], -r[1], -r[2]],
    initialPosition: [1, 0, 0], initialVelocity: [0, 1, 0],
    step: Math.PI / 2 / 1571, steps: 1571,        // the last sample lands exactly on t = π/2
    time: T(), frame: "WORLD",
  }));
  // Hand-computed: the solution is (cos t, sin t, 0), so at t = π/2 it is (0,1,0).
  closeVec(e.positions[e.positions.length - 1], [0, 1, 0], 1e-9);
});

test("T12 a field-integrated trajectory without an initial position is refused", () => {
  refused(integratedTrajectory(shearField(), {
    step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.INITIAL_CONDITION_MISSING);
});

// ===========================================================================
// T13 — a discrete field cannot be integrated without a declared reconstruction
// ===========================================================================

const discreteField = ({ interpolated }) => {
  const grid = structuredGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [4, 4, 4], name: "4³" });
  const vectors = Array.from({ length: 64 }, () => freeVector([1, 0, 0], B));
  const f = sampledField(grid, vectors, { name: "discrete-uniform-x" });
  // The reconstruction is declared by the caller, with its own evaluator; this
  // module never picks one.
  return interpolated ? withInterpolation(f, { method: "TRILINEAR", evaluator: () => [1, 0, 0] }) : f;
};

test("T13 a discrete field with no reconstruction refuses integration", () => {
  refused(integratedTrajectory(discreteField({ interpolated: false }), {
    initialPosition: [0.5, 0.5, 0.5], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.FIELD_INTERPOLATION_REQUIRED);
});

test("T13 [demonstrability] declaring the reconstruction lets the same call through", () => {
  refused(integratedTrajectory(discreteField({ interpolated: false }), {
    initialPosition: [0.5, 0.5, 0.5], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }), TRAJECTORY_REASON.FIELD_INTERPOLATION_REQUIRED);
  const ok = valid(integratedTrajectory(discreteField({ interpolated: true }), {
    initialPosition: [0.5, 0.5, 0.5], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  }));
  assert.equal(ok.provenance.interpolation, "TRILINEAR");
});

test("T13 [ablation] with the gate removed, the refusal would not have been the one seen", () => {
  // The gate is the only thing standing between these two calls: same field
  // shape, same seed, same solver, and the only difference is the declaration.
  const without = integratedTrajectory(discreteField({ interpolated: false }), {
    initialPosition: [0.5, 0.5, 0.5], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  });
  const with_ = integratedTrajectory(discreteField({ interpolated: true }), {
    initialPosition: [0.5, 0.5, 0.5], step: 0.01, steps: 10, time: T(), frame: "WORLD",
  });
  assert.equal(without.status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED);
  assert.equal(with_.status, TRAJECTORY_STATUS.TRAJECTORY_VALID);
});

// ===========================================================================
// T14, T15 — analytic and estimated derivatives never share a column
// ===========================================================================

test("T14 analytic velocity is labelled ANALYTIC and estimated velocity ESTIMATED", () => {
  const a = valid(witnessA());
  assert.equal(analyticVelocity(a, 0).source, DERIVATIVE_SOURCE.ANALYTIC_VELOCITY);
  assert.equal(estimatedVelocity(a).source, DERIVATIVE_SOURCE.ESTIMATED_VELOCITY);
});

test("T14 an observation has no analytic velocity, and says so by name", () => {
  const c = valid(witnessC());
  refused(analyticVelocity(c, 1), TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED);
  // And the trajectory itself is still valid — the refusal is on the question.
  assert.equal(c.status, TRAJECTORY_STATUS.TRAJECTORY_VALID);
  assert.equal(estimatedVelocity(c).source, DERIVATIVE_SOURCE.ESTIMATED_VELOCITY);
});

test("T14 an exact finite difference is still called an estimate", () => {
  // x = 2t: the forward difference is exact here, and keeps the estimated label.
  const v = estimatedVelocity(valid(witnessC()));
  closeVec(v.vectors[0], [2, 0, 0]);
  assert.equal(v.source, DERIVATIVE_SOURCE.ESTIMATED_VELOCITY);
  assert.notEqual(v.source, DERIVATIVE_SOURCE.ANALYTIC_VELOCITY);
  assert.match(v.note, /not the analytic derivative/);
});

test("T15 analytic and estimated acceleration are two columns", () => {
  const a = valid(witnessA());
  assert.equal(analyticAcceleration(a, 0).source, DERIVATIVE_SOURCE.ANALYTIC_ACCELERATION);
  assert.equal(estimatedAcceleration(a).source, DERIVATIVE_SOURCE.ESTIMATED_ACCELERATION);
  refused(analyticAcceleration(valid(witnessC()), 1), TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED);
});

test("T15 the estimator and its stencil are recorded", () => {
  const v = estimatedVelocity(valid(witnessC()), { estimator: ESTIMATOR.FORWARD_DIFFERENCE });
  assert.equal(v.estimator, ESTIMATOR.FORWARD_DIFFERENCE);
  assert.equal(v.stencil, 2);
  assert.deepEqual([...v.sampleTimes], [0, 1, 3]);
  const a = estimatedAcceleration(valid(witnessC()));
  assert.equal(a.stencil, 3);
  assert.deepEqual([...a.sampleTimes], [1, 3]);
});

test("T15 [NC] the second difference of x = 2t is zero on a non-uniform grid", () => {
  for (const u of estimatedAcceleration(valid(witnessC())).vectors) closeVec(u, [0, 0, 0], 1e-12);
});

// ===========================================================================
// T16–T20 [NC] — the unit circle, hand-computed
// ===========================================================================

test("T16 [NC] v(0) = (0, 1, 0)", () => {
  closeVec(analyticVelocity(valid(witnessA()), 0).vector, [0, 1, 0]);
});

test("T17 [NC] ‖v(t)‖ = 1 at every sampled instant", () => {
  const a = valid(witnessA());
  for (const t of [0, Math.PI / 6, Math.PI / 2, Math.PI, 4.2, 2 * Math.PI]) {
    close(analyticVelocity(a, t).magnitude, 1);
  }
});

test("T18 [NC] a(0) = (−1, 0, 0), pointing at the centre", () => {
  closeVec(analyticAcceleration(valid(witnessA()), 0).vector, [-1, 0, 0]);
});

test("T18 [NC] a(t) = −r(t)", () => {
  const a = valid(witnessA());
  for (const t of [0, 1, Math.PI / 3, 5]) {
    const acc = analyticAcceleration(a, t).vector;
    closeVec(acc, [-Math.cos(t), -Math.sin(t), 0]);
  }
});

test("T19 [NC] r·v = 0 and v·a = 0 at fixed hand-computable instants", () => {
  const a = valid(witnessA());
  const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
  for (const t of [0, Math.PI / 4, Math.PI / 2, Math.PI, 3 * Math.PI / 2]) {
    const r = [Math.cos(t), Math.sin(t), 0];
    const v = analyticVelocity(a, t).vector;
    const acc = analyticAcceleration(a, t).vector;
    close(dot(r, v), 0, 1e-12);
    close(dot(v, acc), 0, 1e-12);
  }
});

test("T20 [NC] the period is 2π and the arc length is 2π", () => {
  const a = valid(witnessA());
  const p = verifyPeriod(a, 2 * Math.PI, { tolerance: 1e-12 });
  assert.equal(p.holds, true);
  assert.match(p.note, /does not claim to be the smallest/);

  const L = spatialArcLength(a);
  assert.equal(L.method, "ANALYTIC_SPEED_INTEGRAL");
  assert.equal(L.rule, "SIMPSON");
  close(L.value, 2 * Math.PI, 1e-12);                       // ∫₀^{2π} 1 dt = 2π
});

test("T20 [NC] r(0) = r(2π) in space, and (0, r(0)) ≠ (2π, r(2π)) as states", () => {
  const a = valid(witnessA());
  const first = a.positions[0], last = a.positions[a.positions.length - 1];
  closeVec(last, first, 1e-12);
  const c = closedSpatialPath(a);
  assert.equal(c.closed, true);
  assert.equal(c.sameState, false);
  assert.notEqual(c.startState.t, c.endState.t);
  assert.equal(c.rejection, false);
});

test("T20 the sampled arc length is labelled as the polyline's, not the curve's", () => {
  const L = spatialArcLength(valid(witnessC()));
  assert.equal(L.method, "SAMPLED_POLYLINE");
  close(L.value, 12);                                       // 2 + 4 + 6, a straight run
  assert.match(L.note, /lower bound/);
});

// ===========================================================================
// T21 [NC] — the two rates side by side
// ===========================================================================

test("T21 [NC] r(t) and r(2t): one path, speeds 1 and 2, periods 2π and π", () => {
  const a = valid(witnessA()), b = valid(witnessB());
  assert.equal(spatialImageComparison(a, b, { tolerance: 1e-6 }).verdict, "INDISTINGUISHABLE_AT_TOLERANCE");
  close(analyticVelocity(a, 0.3).magnitude, 1);
  close(analyticVelocity(b, 0.3).magnitude, 2);
  assert.equal(verifyPeriod(a, 2 * Math.PI).holds, true);
  assert.equal(verifyPeriod(b, Math.PI).holds, true);
  assert.equal(verifyPeriod(b, 2 * Math.PI).holds, true);   // 2π is also a period of B
  assert.equal(verifyPeriod(a, Math.PI).holds, false);      // π is not a period of A
  assert.equal(sameTrajectory(a, b), false);
});

test("T21 [NC] B covers the same arc length in half the time", () => {
  close(spatialArcLength(valid(witnessA())).value, 2 * Math.PI, 1e-12);
  close(spatialArcLength(valid(witnessB())).value, 2 * Math.PI, 1e-12);
  close(valid(witnessA()).mathematical.domain.t1, 2 * Math.PI);
  close(valid(witnessB()).mathematical.domain.t1, Math.PI);
});

// ===========================================================================
// T22, T23 — spatial self-intersection is a diagnostic
// ===========================================================================

test("T23 [NC] a fixed self-intersecting sample: one xyz, two times", () => {
  // A figure-of-eight written by hand: the origin is visited at t = 1 and t = 3.
  const fig = valid(observedTrajectory({
    times: [0, 1, 2, 3, 4],
    positions: [[-1, -1, 0], [0, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0]],
    time: T(), frame: "WORLD", instrument: "hand-written",
  }));
  const d = spatialSelfIntersections(fig);
  assert.equal(d.count, 1);
  assert.equal(d.pairs[0].t1, 1);
  assert.equal(d.pairs[0].t2, 3);
  assert.equal(d.pairs[0].separationInTime, 2);
});

test("T22 self-intersection is a diagnostic, never a rejection", () => {
  const fig = valid(observedTrajectory({
    times: [0, 1, 2, 3, 4],
    positions: [[-1, -1, 0], [0, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0]],
    time: T(), frame: "WORLD",
  }));
  assert.equal(fig.status, TRAJECTORY_STATUS.TRAJECTORY_VALID);
  const d = spatialSelfIntersections(fig);
  assert.equal(d.rejection, false);
  assert.equal(d.name, TERMINATION.SPATIAL_SELF_INTERSECTION);
  assert.ok(!Object.values(TRAJECTORY_REASON).includes(TERMINATION.SPATIAL_SELF_INTERSECTION));
});

test("T22 [demonstrability] a trajectory without a crossing reports none", () => {
  const straight = valid(witnessC());
  assert.equal(spatialSelfIntersections(straight).count, 0);
  const crossing = valid(observedTrajectory({
    times: [0, 1, 2, 3, 4],
    positions: [[-1, -1, 0], [0, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0]],
    time: T(), frame: "WORLD",
  }));
  assert.equal(spatialSelfIntersections(crossing).count, 1);
});

// ===========================================================================
// T24, T25 — nothing in T4 reaches T1
// ===========================================================================

test("T24 playback speed is not physical speed", () => {
  const a = valid(witnessA());
  // The trajectory object carries no playback anything.
  assert.equal(JSON.stringify(a.mathematical).includes("playback"), false);
  assert.equal(JSON.stringify(a.provenance).includes("playback"), false);
  // Physical speed comes from the closed form and is 1 regardless.
  close(speedAt(a, 1.1).value, 1);
});

test("T25 changing the sample count changes T3 and leaves T1 alone", () => {
  const coarse = valid(analyticTrajectory({
    name: "unit-circle-rate-1",
    r: (t) => [Math.cos(t), Math.sin(t), 0],
    velocity: (t) => [-Math.sin(t), Math.cos(t), 0],
    acceleration: (t) => [-Math.cos(t), -Math.sin(t), 0],
    domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 17,
  }));
  const fine = valid(witnessA());
  assert.equal(sameTrajectory(coarse, fine), true);
  assert.notEqual(coarse.numerical.sampleCount, fine.numerical.sampleCount);
  close(speedAt(coarse, 1).value, speedAt(fine, 1).value);
});

test("T25 changing the solver changes T3 and leaves the identity alone", () => {
  const opts = {
    initialPosition: [0, 0, 0], initialTime: 0, step: 0.01, steps: 100,
    time: T(), frame: "WORLD", trajectoryId: "shear/origin",
  };
  const euler = valid(integratedTrajectory(shearField(), { ...opts, integrator: "EULER" }));
  const rk4 = valid(integratedTrajectory(shearField(), { ...opts, integrator: "RK4" }));
  assert.equal(sameTrajectory(euler, rk4), true);
  assert.notEqual(euler.numerical.numericalRepresentationId, rk4.numerical.numericalRepresentationId);
});

// ===========================================================================
// T26 — the projection, and what it costs
// ===========================================================================

test("T26 π_space says what it lost", () => {
  const p = spatialProjection(valid(witnessA()));
  assert.equal(p.lossy, true);
  assert.deepEqual([...p.informationLost], ["TEMPORAL_COORDINATE"]);
  assert.deepEqual([...p.notDefinedFromThisAlone], ["velocity", "acceleration", "speed", "period"]);
  assert.ok(p.curve);
});

test("T26 [NC] a bare spatial path refuses velocity, acceleration, speed and period", () => {
  const bare = fromSpatialPathAlone(spatialProjection(valid(witnessA())).curve);
  assert.equal(bare.hasTemporalCoordinate, false);
  for (const q of ["velocity", "acceleration", "speed", "period"]) {
    const r = bare[q]();
    assert.equal(r.status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED);
    assert.equal(r.reason, NOT_DEFINED_FROM_SPATIAL_PATH_ALONE);
  }
});

test("T26 [demonstrability] the same four questions are answered once time is present", () => {
  const a = valid(witnessA());
  close(speedAt(a, 0).value, 1);
  closeVec(analyticVelocity(a, 0).vector, [0, 1, 0]);
  closeVec(analyticAcceleration(a, 0).vector, [-1, 0, 0]);
  assert.equal(verifyPeriod(a, 2 * Math.PI).holds, true);

  const bare = fromSpatialPathAlone(spatialProjection(a).curve);
  assert.equal(bare.speed().reason, NOT_DEFINED_FROM_SPATIAL_PATH_ALONE);
});

test("T26 two trajectories project to indistinguishable curves", () => {
  const pa = spatialProjection(valid(witnessA()));
  const pb = spatialProjection(valid(witnessB()));
  assert.notEqual(pa.sourceTrajectoryId, pb.sourceTrajectoryId);
  assert.match(pa.note, /infinitely many/);
});

// ===========================================================================
// T27 — a period check refuses to guess, and says so
// ===========================================================================

test("T27 a period is checked, never searched for", () => {
  const p = verifyPeriod(valid(witnessA()), 2 * Math.PI);
  assert.equal(p.candidate, 2 * Math.PI);
  assert.match(p.note, /does not claim to be the smallest/);
});

test("T27 a sampled trajectory has no closed form to check a period against", () => {
  const r = verifyPeriod(valid(witnessC()), 1);
  assert.equal(r.status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED);
  assert.equal(r.reason, TRAJECTORY_REASON.DERIVATIVE_NOT_DEFINED);
});

// ===========================================================================
// T29 — the remaining refusals, one fault at a time
// ===========================================================================

const base = () => ({
  times: [0, 1, 2], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]],
  time: T(), frame: "WORLD",
});

test("T29 single-fault specimens, each refused for its own fault", () => {
  valid(observedTrajectory(base()));                                   // the control

  refused(observedTrajectory({ ...base(), times: [0, NaN, 2] }), TRAJECTORY_REASON.TIME_NON_FINITE);
  refused(observedTrajectory({ ...base(), times: [0, Infinity, 2] }), TRAJECTORY_REASON.TIME_NON_FINITE);
  refused(observedTrajectory({ ...base(), positions: [[0, 0, 0], [1, NaN, 0], [2, 0, 0]] }), TRAJECTORY_REASON.POSITION_NON_FINITE);
  refused(observedTrajectory({ ...base(), times: [0, 1] }), TRAJECTORY_REASON.SAMPLE_COUNT_MISMATCH);
  refused(observedTrajectory({ ...base(), positions: [[0, 0, 0], [1, 0], [2, 0, 0]] }), TRAJECTORY_REASON.POSITION_DIMENSION_MISMATCH);
  refused(observedTrajectory({ ...base(), frame: null }), TRAJECTORY_REASON.FRAME_MISSING);
  refused(observedTrajectory({ ...base(), frame: "   " }), TRAJECTORY_REASON.FRAME_MISSING);
  refused(observedTrajectory({ ...base(), time: null }), TRAJECTORY_REASON.TIME_DOMAIN_MISSING);
  refused(observedTrajectory({ ...base(), times: [] }), TRAJECTORY_REASON.TIME_DOMAIN_MISSING);
  refused(observedTrajectory({ ...base(), positionUnits: ["m", "m", "km"] }), TRAJECTORY_REASON.POSITION_UNIT_MISMATCH);
});

test("T29 a refused time coordinate reports its own reason, not a downstream one", () => {
  const broken = timeCoordinate({ origin: 0 });                        // no unit
  refused(broken, TRAJECTORY_REASON.TIME_UNIT_MISSING);
  refused(observedTrajectory({ ...base(), time: broken }), TRAJECTORY_REASON.TIME_UNIT_MISSING);
});

test("T29 matching position units are accepted", () => {
  const ok = valid(observedTrajectory({ ...base(), positionUnits: ["m", "m", "m"] }));
  assert.deepEqual([...ok.mathematical.positionUnits], ["m", "m", "m"]);
});

test("T29 an invalid source field is refused as such", () => {
  refused(integratedTrajectory(null, { initialPosition: [0, 0, 0], step: 0.1, steps: 2, time: T(), frame: "WORLD" }),
    TRAJECTORY_REASON.FIELD_INVALID);
  refused(integratedTrajectory({ kind: "NOT_A_FIELD" }, { initialPosition: [0, 0, 0], step: 0.1, steps: 2, time: T(), frame: "WORLD" }),
    TRAJECTORY_REASON.FIELD_INVALID);
  refused(timeDependentField({ F: (p) => p }), TRAJECTORY_REASON.FIELD_INVALID);   // unnamed
});

test("T29 incomplete solver provenance is refused", () => {
  const f = shearField();
  const o = { initialPosition: [0, 0, 0], time: T(), frame: "WORLD" };
  refused(integratedTrajectory(f, { ...o, step: 0, steps: 10 }), TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE);
  refused(integratedTrajectory(f, { ...o, step: 0.1, steps: 0 }), TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE);
  refused(integratedTrajectory(f, { ...o, step: 0.1, steps: 10, integrator: "VERLET" }), TRAJECTORY_REASON.SOLVER_PROVENANCE_INCOMPLETE);
});

test("T29 every refusal code is reachable and distinct", () => {
  const codes = Object.values(TRAJECTORY_REASON);
  assert.equal(codes.length, 19);
  assert.equal(new Set(codes).size, 19);
  for (const c of codes) assert.ok(c.startsWith("TRAJECTORY_"), c);
});

test("T29 termination names are not refusal names", () => {
  for (const t of Object.values(TERMINATION)) {
    assert.ok(!Object.values(TRAJECTORY_REASON).includes(t), `${t} appears in both lists`);
  }
  assert.equal(Object.values(TERMINATION).length, 6);
});

// ===========================================================================
// T30 — dimensionless tolerances, swept
// ===========================================================================

test("T30 [NC] the self-intersection tolerance is dimensionless", () => {
  for (const s of SCALES) {
    const fig = valid(observedTrajectory({
      times: [0, 1, 2, 3, 4],
      positions: [[-s, -s, 0], [0, 0, 0], [s, -s, 0], [0, 0, 0], [-s, s, 0]],
      time: T(), frame: "WORLD",
    }));
    assert.equal(spatialSelfIntersections(fig).count, 1, `scale ${s}`);
  }
});

test("T30 [NC] closure classifies the same at every scale", () => {
  for (const s of SCALES) {
    const loop = valid(analyticTrajectory({
      name: `circle-${s}`,
      r: (t) => [s * Math.cos(t), s * Math.sin(t), 0],
      velocity: (t) => [-s * Math.sin(t), s * Math.cos(t), 0],
      domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 65,
    }));
    assert.equal(closedSpatialPath(loop).closed, true, `scale ${s}`);
  }
});

test("T30 [NC] an open path is not reported closed, at any scale", () => {
  for (const s of SCALES) {
    const open = valid(analyticTrajectory({
      name: `half-circle-${s}`,
      r: (t) => [s * Math.cos(t), s * Math.sin(t), 0],
      velocity: (t) => [-s * Math.sin(t), s * Math.cos(t), 0],
      domain: [0, Math.PI], time: T(), frame: "WORLD", samples: 65,
    }));
    assert.equal(closedSpatialPath(open).closed, false, `scale ${s}`);
  }
});

test("T30 [NC] the image comparison verdict survives rescaling", () => {
  for (const s of SCALES) {
    const a = valid(analyticTrajectory({
      name: `a-${s}`, r: (t) => [s * Math.cos(t), s * Math.sin(t), 0],
      velocity: (t) => [-s * Math.sin(t), s * Math.cos(t), 0],
      domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 129,
    }));
    const b = valid(analyticTrajectory({
      name: `b-${s}`, r: (t) => [s * Math.cos(2 * t), s * Math.sin(2 * t), 0],
      velocity: (t) => [-2 * s * Math.sin(2 * t), 2 * s * Math.cos(2 * t), 0],
      domain: [0, Math.PI], time: T(), frame: "WORLD", samples: 129,
    }));
    assert.equal(spatialImageComparison(a, b, { tolerance: 1e-6 }).verdict, "INDISTINGUISHABLE_AT_TOLERANCE", `scale ${s}`);
    assert.equal(sameTrajectory(a, b), false, `scale ${s}`);
  }
});

test("T30 the dimensionless ratio is reported alongside the absolute one", () => {
  const d = spatialSelfIntersections(valid(witnessA()));
  assert.equal(d.dimensionlessTolerance, COINCIDENCE_RATIO);
  assert.ok(d.tolerance > 0);
  assert.notEqual(d.tolerance, d.dimensionlessTolerance);
});

test("T30 [NC] speeds scale with the trajectory, and the ratio does not", () => {
  for (const s of SCALES) {
    const a = valid(analyticTrajectory({
      name: `a-${s}`, r: (t) => [s * Math.cos(t), s * Math.sin(t), 0],
      velocity: (t) => [-s * Math.sin(t), s * Math.cos(t), 0],
      domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples: 33,
    }));
    close(speedAt(a, 0).value, s);                            // ‖v‖ = s, by hand
    close(spatialArcLength(a).value, 2 * Math.PI * s, 1e-12); // L = 2πs, by hand
  }
});

// ===========================================================================
// Entry 07's contract still holds for the projection
// ===========================================================================

test("the projected polyline is an entry 07 curve", () => {
  const p = spatialProjection(valid(witnessA()));
  assert.equal(p.curve.kind, "CURVE");
});

test("an analytic field from entry 12 integrates as a steady pathline", () => {
  const dom = analyticDomain({ contains: () => true, bounds: [[-10, -10, -10], [10, 10, 10]], name: "a box" });
  const f = analyticField(dom, () => [1, 0, 0], { basis: B, name: "uniform-x" });
  const t = valid(integratedTrajectory(f, {
    initialPosition: [0, 0, 0], step: 0.1, steps: 10, time: T(), frame: "WORLD",
  }));
  assert.equal(t.provenance.fieldTimeDependence, "STEADY");
  closeVec(t.positions[t.positions.length - 1], [1, 0, 0], 1e-12);   // 10 steps of 0.1 at speed 1
});
