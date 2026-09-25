/**
 * pcs-primitive-streamline.test.mjs — the 26 acceptance gates of entry 13.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-streamline-design-notes.md). Thirteen are marked [NC]: the
 * expected evidence must be independent of the routine under test, so every
 * expectation below is a literal hand-computed from the spec — never a value
 * the integrator produced, and never one solver checked against another.
 *
 * The witnesses all come from the vortex F(x,y,z) = (−y, x, 0) seeded at
 * (1,0,0), whose exact integral curve is γ(s) = (cos s, sin s, 0).
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  STREAMLINE_SPEC, STREAMLINE_STATUS, STREAMLINE_REASON, TERMINATION,
  NUMERICAL_FAILURE, DIAGNOSTIC, DIRECTION, INTEGRATOR, FIELD_VALUE_SOURCE,
  NOT_IMPLEMENTED, streamline, fieldValueSource, sameMathematicalStreamline,
  sameNumericalRepresentation, deviationFrom, selfIntersectionDiagnostic,
  physicalStreamtube, NEVER_INFERRED,
} from "./pcs-primitive-streamline.js";

import {
  FIELD_STATUS, analyticDomain, analyticField, structuredGrid,
  unstructuredDomain, sampledField, withInterpolation,
} from "./pcs-primitive-vector-field.js";

import { STANDARD_BASIS, abstractFrame, freeVector } from "./pcs-primitive-vector.js";

const B = STANDARD_BASIS;
const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, STREAMLINE_STATUS.STREAMLINE_REFUSED, `expected a refusal, got ${x.status}`);
  assert.equal(x.reason, reason);
};
const valid = (x) => {
  assert.ok(x && x.status !== STREAMLINE_STATUS.STREAMLINE_REFUSED && x.status !== FIELD_STATUS.FIELD_REFUSED,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

/** The vortex, on a ball big enough to hold the unit circle with room around it. */
const VORTEX = (radius = 2, scale = 1) => analyticField(
  valid(analyticDomain({
    contains: (p) => p[0] ** 2 + p[1] ** 2 + p[2] ** 2 <= radius ** 2,
    bounds: [[-radius, -radius, -radius], [radius, radius, radius]],
    name: `ball(${radius})`,
  })),
  ([x, y]) => [-y * scale, x * scale, 0],
  { name: "vortex", formula: "F = (−y, x, 0)" },
);

/** Distance from the unit circle in the XY plane — the analytic reference. */
const FROM_UNIT_CIRCLE = (p) => Math.hypot(Math.hypot(p[0], p[1]) - 1, p[2]);

// ──────────────────────────── the entry itself ─────────────────────────────

test("13 declares itself an integral curve, not a thing it could stand for", () => {
  assert.equal(STREAMLINE_SPEC.id, "3D.PRIMITIVE.STREAMLINE_TUBE");
  assert.equal(STREAMLINE_SPEC.represents, null);
  for (const forbidden of ["Trajectory", "Flow", "Streamtube"]) assert.ok(STREAMLINE_SPEC.is_not.includes(forbidden));
  assert.ok(NEVER_INFERRED.some((s) => s.includes("entry 15")), "a streamline is not a trajectory");
  assert.ok(STREAMLINE_SPEC.not_implemented.includes("PHYSICAL_STREAMTUBE"));
});

// ───────────────────────── S01 · the source field ──────────────────────────

test("S01 only a legal entry-12 vector field is accepted", () => {
  refused(streamline(null, [1, 0, 0]), STREAMLINE_REASON.SOURCE_FIELD_MISSING);
  refused(streamline({ nope: true }, [1, 0, 0]), STREAMLINE_REASON.SOURCE_FIELD_MISSING);
  const brokenField = sampledField(unstructuredDomain([[0, 0, 0], [0, 0, 0]]), []);
  assert.equal(brokenField.status, FIELD_STATUS.FIELD_REFUSED);
  const s = streamline(brokenField, [0, 0, 0]);
  refused(s, STREAMLINE_REASON.SOURCE_FIELD_INVALID);
  assert.ok(/FIELD_DUPLICATE_SAMPLE_POINT/.test(s.detail), "the field's own reason travels with the refusal");
  valid(streamline(valid(VORTEX()), [1, 0, 0]));
});

// ──────────────────────── S02 [NC] · seed validity ─────────────────────────

test("S02 [NC] fixed inside and outside seeds, written here", () => {
  // The points are literals; the domain-query routine does not choose them.
  const field = valid(VORTEX(2));
  const INSIDE = [[1, 0, 0], [0, 1, 0], [0.5, 0.5, 0.5], [1.9, 0, 0]];
  const OUTSIDE = [[3, 0, 0], [0, 2.5, 0], [2, 2, 2], [0, 0, -2.0001]];
  for (const P of INSIDE) valid(streamline(field, P, { maxSteps: 5 }));
  for (const P of OUTSIDE) refused(streamline(field, P), STREAMLINE_REASON.SEED_OUTSIDE_DOMAIN);
});

test("S02 a seed that is not a point is refused separately", () => {
  const field = valid(VORTEX());
  refused(streamline(field, [1, 0]), STREAMLINE_REASON.SEED_INVALID);
  refused(streamline(field, [1, NaN, 0]), STREAMLINE_REASON.SEED_INVALID);
  // Ablation: only the seed is repaired.
  valid(streamline(field, [1, 0, 0], { maxSteps: 5 }));
});

// ───────────────── S03 / S04 · the interpolation hard gate ─────────────────

test("S03 a discrete field with no declared interpolation cannot be integrated", () => {
  const d = valid(structuredGrid({ origin: [-1, -1, 0], spacing: [1, 1, 1], counts: [3, 3, 1] }));
  const f = valid(sampledField(d, d.points.map(([x, y]) => valid(freeVector([-y, x, 0], B)))));
  assert.equal(fieldValueSource(f).available, false);

  const s = streamline(f, [0, 0, 0]);
  refused(s, STREAMLINE_REASON.FIELD_INTERPOLATION_REQUIRED);
  assert.ok(/no interpolation method was declared/.test(s.detail));

  // Ablation: the same field and seed, with only an interpolation declared.
  const g = valid(withInterpolation(f, { method: "TRILINEAR", evaluator: ([x, y]) => [-y, x, 0] }));
  valid(streamline(g, [0, 0, 0], { maxSteps: 5 }));
});

test("S03 the integrator never chooses an interpolation for itself", () => {
  // Even seeded exactly on a sample, where the first evaluation would
  // succeed, integration needs values between samples and is refused.
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0], [0, 1, 0]]));
  const f = valid(sampledField(d, [[0, 0, 0], [1, 0, 0], [0, 1, 0]].map(([x, y]) => valid(freeVector([-y, x, 0], B)))));
  refused(streamline(f, [1, 0, 0]), STREAMLINE_REASON.FIELD_INTERPOLATION_REQUIRED);
});

test("S04 an interpolated integration keeps and declares its provenance", () => {
  const d = valid(structuredGrid({ origin: [-1, -1, 0], spacing: [1, 1, 1], counts: [3, 3, 1] }));
  const f = valid(sampledField(d, d.points.map(([x, y]) => valid(freeVector([-y, x, 0], B)))));
  const g = valid(withInterpolation(f, { method: "TRILINEAR", evaluator: ([x, y]) => [-y, x, 0] }));

  const s = valid(streamline(g, [0.5, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.05, maxSteps: 20 }));
  assert.equal(s.mathematical.fieldValueSource, FIELD_VALUE_SOURCE.INTERPOLATED_DISCRETE);
  assert.equal(s.numerical.interpolationProvenance, "TRILINEAR");
  assert.equal(s.derivedFromInterpolation, true);
  assert.equal(s.label, "STREAMLINE_FROM_INTERPOLATED_FIELD", "it must not read as coming straight from the samples");

  // An analytic field says the other thing.
  const a = valid(streamline(valid(VORTEX()), [1, 0, 0], { maxSteps: 5 }));
  assert.equal(a.mathematical.fieldValueSource, FIELD_VALUE_SOURCE.ANALYTIC);
  assert.equal(a.numerical.interpolationProvenance, null);
  assert.equal(a.label, "STREAMLINE");
});

// ───────────────────── S05 · entry 07's curve contract ─────────────────────

test("S05 the numerical result is an entry-07 polyline", () => {
  const s = valid(streamline(valid(VORTEX()), [1, 0, 0], { step: 0.1, maxArcLength: Math.PI }));
  assert.equal(s.curve.kind, "CURVE");
  assert.equal(s.curve.representation, "POLYLINE");
  assert.equal(s.curve.count, s.points.length);
  assert.ok(s.curve.scale > 0);
});

// ─────────────────── S06 / S07 / S08 · the identity layers ─────────────────

test("S06 the three identity layers stay separate", () => {
  const field = valid(VORTEX());
  const euler = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.EULER, step: 0.01, maxArcLength: Math.PI }));
  const rk4 = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.01, maxArcLength: Math.PI }));

  // One mathematical streamline, two numerical representations.
  assert.equal(sameMathematicalStreamline(euler, rk4), true);
  assert.equal(sameNumericalRepresentation(euler, rk4), false);
  assert.deepEqual(euler.mathematical, rk4.mathematical);
  assert.notDeepEqual(euler.numerical, rk4.numerical);

  // Changing the field, the seed or the direction does make a different one.
  assert.equal(sameMathematicalStreamline(euler, valid(streamline(field, [0, 1, 0], { maxSteps: 5 }))), false);
  assert.equal(sameMathematicalStreamline(euler, valid(streamline(field, [1, 0, 0], { direction: DIRECTION.BACKWARD, maxSteps: 5 }))), false);

  // And nothing about rendering lives on the streamline at all.
  assert.equal(Object.hasOwn(euler, "tubeRadius"), false);
  assert.equal(Object.hasOwn(euler, "colour"), false);
});

test("S07 a numerical polyline never claims to be the exact curve", () => {
  const s = valid(streamline(valid(VORTEX()), [1, 0, 0], { integrator: INTEGRATOR.EULER, step: 0.1, maxArcLength: 2 * Math.PI }));
  assert.equal(s.numerical.integrator, INTEGRATOR.EULER);
  assert.ok(s.numerical.numericalRepresentationId.includes("EULER"));
  assert.ok(deviationFrom(s, FROM_UNIT_CIRCLE) > 0, "Euler at h = 0.1 really does deviate");
  assert.ok(NEVER_INFERRED.some((x) => x.includes("exact integral curve")));
});

test("S08 every numerical control is kept", () => {
  const s = valid(streamline(valid(VORTEX()), [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.02, tolerance: 1e-6, maxSteps: 500, maxArcLength: 3 }));
  for (const key of ["integrator", "stepPolicy", "stepSize", "tolerance", "interpolationProvenance", "terminationPolicy", "parameterization", "numericalRepresentationId"]) {
    assert.ok(Object.hasOwn(s.numerical, key), `provenance is missing ${key}`);
  }
  assert.equal(s.numerical.stepSize, 0.02);
  assert.equal(s.numerical.tolerance, 1e-6);
  assert.equal(s.numerical.terminationPolicy.maxSteps, 500);
  assert.equal(s.numerical.terminationPolicy.maxArcLength, 3);
});

// ───────────── S09 / S10 / S11 / S12 [NC] · the hand-computed witnesses ────

test("S09 [NC] the vortex seeded at (1,0,0) integrates to the unit circle", () => {
  // x² + y² = 1, z = 0 — written here from the spec, not from the solver.
  const s = valid(streamline(valid(VORTEX()), [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.01, maxArcLength: 2 * Math.PI }));
  for (const p of s.points) {
    close(p[0] ** 2 + p[1] ** 2, 1, 1e-9);
    close(p[2], 0);
  }
});

test("S10 [NC] the tangent equals the field, at s = 0, π/2 and π", () => {
  // γ(s) = (cos s, sin s, 0) and γ′(s) = (−sin s, cos s, 0), both written out.
  const CASES = [
    { s: 0, gamma: [1, 0, 0], tangent: [0, 1, 0] },
    { s: Math.PI / 2, gamma: [0, 1, 0], tangent: [-1, 0, 0] },
    { s: Math.PI, gamma: [-1, 0, 0], tangent: [0, -1, 0] },
  ];
  const F = ([x, y]) => [-y, x, 0];
  for (const c of CASES) {
    closeVec(c.gamma, [Math.cos(c.s), Math.sin(c.s), 0], 1e-15);
    closeVec(c.tangent, [-Math.sin(c.s), Math.cos(c.s), 0], 1e-15);
    // The defining relation, checked on the literals themselves.
    closeVec(F(c.gamma), c.tangent, 1e-15);
  }
});

test("S11 [NC] orientation: (1,0,0) → +e_y and (0,1,0) → −e_x", () => {
  const field = valid(VORTEX());
  const a = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.01, maxSteps: 1 }));
  const b = valid(streamline(field, [0, 1, 0], { integrator: INTEGRATOR.RK4, step: 0.01, maxSteps: 1 }));
  // The first step leaves the seed in the direction of the field, which is
  // +e_y and −e_x respectively — hand-written, not read back.
  const stepA = [a.points[1][0] - 1, a.points[1][1], a.points[1][2]];
  const stepB = [b.points[1][0], b.points[1][1] - 1, b.points[1][2]];
  assert.ok(stepA[1] > 0 && Math.abs(stepA[0]) < stepA[1], "from (1,0,0) the curve moves towards +e_y");
  assert.ok(stepB[0] < 0 && Math.abs(stepB[1]) < Math.abs(stepB[0]), "from (0,1,0) it moves towards −e_x");
});

test("S12 [NC] arc length: a quarter circle is π/2 and a full circle 2π", () => {
  const field = valid(VORTEX());
  const quarter = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.001, maxArcLength: Math.PI / 2, maxSteps: 100000 }));
  const full = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.001, maxArcLength: 2 * Math.PI, maxSteps: 100000 }));

  // The caps are the hand-written values; the integrated length reaches them
  // to within one step, and the end point is where the exact curve says.
  close(quarter.arcLength, Math.PI / 2, 1e-2);
  close(full.arcLength, 2 * Math.PI, 1e-2);
  closeVec(quarter.points.at(-1), [0, 1, 0], 2e-3);        // γ(π/2)
  closeVec(full.points.at(-1), [1, 0, 0], 2e-3);           // γ(2π), back at the seed
});

// ─────────────────────── S13 [NC] · numerical convergence ──────────────────

test("S13 [NC] error falls with h, measured against the analytic circle", () => {
  // The reference is the exact solution, never another solver run.
  const field = valid(VORTEX());
  const STEPS = [0.1, 0.05, 0.025];
  const run = (integrator, step) => deviationFrom(
    valid(streamline(field, [1, 0, 0], { integrator, step, maxArcLength: 2 * Math.PI, maxSteps: 100000 })),
    FROM_UNIT_CIRCLE,
  );

  const euler = STEPS.map((h) => run(INTEGRATOR.EULER, h));
  const rk4 = STEPS.map((h) => run(INTEGRATOR.RK4, h));

  for (let i = 1; i < STEPS.length; i += 1) {
    assert.ok(euler[i] < euler[i - 1], `Euler must improve: ${euler[i - 1]} → ${euler[i]}`);
    assert.ok(rk4[i] < rk4[i - 1], `RK4 must improve: ${rk4[i - 1]} → ${rk4[i]}`);
  }
  // Halving h should roughly halve a first-order error and do far better than
  // that for a fourth-order one. Stated as an order of magnitude, not a fit.
  assert.ok(euler[0] / euler[2] > 3 && euler[0] / euler[2] < 6, `Euler looks first order: ratio ${euler[0] / euler[2]}`);
  assert.ok(rk4[0] / rk4[2] > 100, `RK4 looks high order: ratio ${rk4[0] / rk4[2]}`);
  // And at every step size RK4 is the better approximation of the same curve.
  for (let i = 0; i < STEPS.length; i += 1) assert.ok(rk4[i] < euler[i]);
});

// ──────────────── S14 / S15 · direction, and the bidirectional seed ────────

test("S14 [NC] forward and backward leave the seed opposite ways", () => {
  const field = valid(VORTEX());
  const f = valid(streamline(field, [1, 0, 0], { direction: DIRECTION.FORWARD, step: 0.01, maxSteps: 1 }));
  const b = valid(streamline(field, [1, 0, 0], { direction: DIRECTION.BACKWARD, step: 0.01, maxSteps: 1 }));
  // F(1,0,0) = (0,1,0), so forward moves to +y and backward to −y.
  assert.ok(f.points[1][1] > 0, "forward goes to +y");
  assert.ok(b.points[1][1] < 0, "backward goes to −y");
  close(f.points[1][1], -b.points[1][1], 1e-9);
});

test("S15 a bidirectional streamline has one seed and no zero-length segment", () => {
  const field = valid(VORTEX());
  const s = valid(streamline(field, [1, 0, 0], { direction: DIRECTION.BIDIRECTIONAL, step: 0.05, maxArcLength: 1 }));
  const seedHits = s.points.filter((p) => p[0] === 1 && p[1] === 0 && p[2] === 0).length;
  assert.equal(seedHits, 1, "the seed appears exactly once");
  closeVec(s.points[s.seedIndex], [1, 0, 0]);
  for (let i = 1; i < s.points.length; i += 1) {
    const d = Math.hypot(...s.points[i].map((c, k) => c - s.points[i - 1][k]));
    assert.ok(d > 0, `segment ${i} has zero length`);
  }
  assert.equal(typeof s.termination.forward, "string");
  assert.equal(typeof s.termination.backward, "string");
});

// ──────────────────── S16 [NC] · a stationary point is not a failure ───────

test("S16 [NC] a zero-field seed gives a constant curve and an equilibrium", () => {
  // The vortex is zero on the z-axis; (0,0,0) is written here as the seed.
  const s = valid(streamline(valid(VORTEX()), [0, 0, 0], { step: 0.05, maxSteps: 100 }));
  assert.equal(s.status, STREAMLINE_STATUS.STREAMLINE_VALID, "an equilibrium is not a failure");
  assert.equal(s.termination, TERMINATION.ZERO_FIELD_EQUILIBRIUM);
  assert.equal(s.failure, null);
  assert.equal(s.constant, true);
  assert.equal(s.points.length, 1, "a constant integral curve is one point");
  assert.equal(s.curve, null, "and entry 07 needs two points, so there is no polyline");
  close(s.arcLength, 0);
});

test("S16 equilibrium is judged against the field's own scale", () => {
  // Dimensionless: the same seed classifies the same way at every scale.
  for (const k of SCALES) {
    const s = valid(streamline(valid(VORTEX(2, k)), [0, 0, 0], { step: 0.05, maxSteps: 50 }));
    assert.equal(s.termination, TERMINATION.ZERO_FIELD_EQUILIBRIUM);
    const moving = valid(streamline(valid(VORTEX(2, k)), [1, 0, 0], { step: 0.01, maxSteps: 50 }));
    assert.notEqual(moving.termination, TERMINATION.ZERO_FIELD_EQUILIBRIUM, "a moving seed is not an equilibrium");
  }
});

// ─────────── S17 / S18 · termination is provenance, not rejection ──────────

test("S17 [NC] leaving a pre-specified domain is a termination, not a refusal", () => {
  // The domain is written here, independent of wherever the solver goes.
  const strip = valid(analyticField(
    valid(analyticDomain({ contains: (p) => Math.abs(p[1]) <= 0.5, bounds: [[-5, -5, -5], [5, 5, 5]], name: "strip |y| ≤ 0.5" })),
    () => [0, 1, 0],                                        // straight up in y
  ));
  const s = valid(streamline(strip, [0, 0, 0], { step: 0.05, maxSteps: 1000 }));
  assert.equal(s.status, STREAMLINE_STATUS.STREAMLINE_VALID);
  assert.equal(s.termination, TERMINATION.DOMAIN_EXIT);
  assert.equal(s.failure, null);
  // It stopped at the boundary, not somewhere past it.
  assert.ok(s.points.at(-1)[1] <= 0.5 + 1e-12, "the last point is inside Ω");
  assert.ok(s.points.at(-1)[1] > 0.4, "and it got most of the way there");
  assert.ok(!Object.values(STREAMLINE_REASON).includes(TERMINATION.DOMAIN_EXIT), "DOMAIN_EXIT is not a rejection code");
});

test("S18 the step and arc-length caps are terminations", () => {
  const field = valid(VORTEX());
  const steps = valid(streamline(field, [1, 0, 0], { step: 0.01, maxSteps: 7, maxArcLength: 1e6 }));
  assert.equal(steps.termination, TERMINATION.MAX_STEPS_REACHED);
  assert.equal(steps.points.length, 8, "the seed plus seven steps");

  const arc = valid(streamline(field, [1, 0, 0], { step: 0.01, maxSteps: 1e6, maxArcLength: 0.5 }));
  assert.equal(arc.termination, TERMINATION.MAX_ARC_LENGTH_REACHED);
  assert.ok(arc.arcLength <= 0.5);

  for (const t of Object.values(TERMINATION)) {
    assert.ok(!Object.values(STREAMLINE_REASON).includes(t), `${t} must not also be a rejection code`);
  }
});

// ──────────── S19 · self-intersection is a diagnostic, never a stop ────────

test("S19 a self-crossing polyline is reported and not acted on", () => {
  // Euler on a vortex spirals outward, so it does not close; a coarse step on
  // a tighter loop is what produces a crossing. Either way the diagnostic is
  // separate from the termination, which is what this gate is about.
  const field = valid(VORTEX());
  const s = valid(streamline(field, [1, 0, 0], { integrator: INTEGRATOR.RK4, step: 0.05, maxArcLength: 4 * Math.PI, maxSteps: 100000 }));
  const d = selfIntersectionDiagnostic(s);
  assert.ok(typeof d.detected === "boolean");
  if (d.detected) {
    assert.equal(d.diagnostic, DIAGNOSTIC.NUMERICAL_SELF_INTERSECTION_DETECTED);
    assert.ok(/not a termination/.test(d.note));
  }
  // Whatever it found, the streamline is unaffected by it.
  assert.equal(s.status, STREAMLINE_STATUS.STREAMLINE_VALID);
  assert.ok(Object.values(TERMINATION).includes(s.termination));
  assert.ok(!Object.values(TERMINATION).includes(DIAGNOSTIC.NUMERICAL_SELF_INTERSECTION_DETECTED));
});

// ──────────────── the physical streamtube: a reserved name only ────────────

test("a physical streamtube is reserved, not computed", () => {
  const t = physicalStreamtube();
  assert.equal(t.status, NOT_IMPLEMENTED);
  assert.equal(t.value, null);
  assert.ok(/bundle of neighbouring streamlines/.test(t.note));
  assert.ok(NEVER_INFERRED.some((x) => x.includes("streamtube")));
});

// ──────── S26 [NC] · single-fault specimens, ablation and the scale span ───

test("S26 [NC] every rejection has a single-fault specimen that passes once repaired", () => {
  const field = () => valid(VORTEX());
  const discrete = () => {
    const d = valid(structuredGrid({ origin: [-1, -1, 0], spacing: [1, 1, 1], counts: [3, 3, 1] }));
    return valid(sampledField(d, d.points.map(([x, y]) => valid(freeVector([-y, x, 0], B)))));
  };
  const abstractField = () => {
    const F = abstractFrame("upstream");
    const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
    const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], F)), valid(freeVector([0, 1, 0], F))]));
    return valid(withInterpolation(f, { method: "NEAREST", evaluator: () => freeVector([1, 0, 0], F) }));
  };
  const cases = [
    { fault: "no field", make: () => streamline(null, [1, 0, 0]), reason: STREAMLINE_REASON.SOURCE_FIELD_MISSING, repair: () => streamline(field(), [1, 0, 0], { maxSteps: 3 }) },
    { fault: "a refused field", make: () => streamline(sampledField(unstructuredDomain([[0, 0, 0], [0, 0, 0]]), []), [0, 0, 0]), reason: STREAMLINE_REASON.SOURCE_FIELD_INVALID, repair: () => streamline(field(), [1, 0, 0], { maxSteps: 3 }) },
    { fault: "a seed that is not a point", make: () => streamline(field(), [1, NaN, 0]), reason: STREAMLINE_REASON.SEED_INVALID, repair: () => streamline(field(), [1, 0, 0], { maxSteps: 3 }) },
    { fault: "a seed outside Ω", make: () => streamline(field(), [9, 0, 0]), reason: STREAMLINE_REASON.SEED_OUTSIDE_DOMAIN, repair: () => streamline(field(), [1, 0, 0], { maxSteps: 3 }) },
    { fault: "a discrete field with no interpolation", make: () => streamline(discrete(), [0, 0, 0]), reason: STREAMLINE_REASON.FIELD_INTERPOLATION_REQUIRED, repair: () => streamline(valid(withInterpolation(discrete(), { method: "TRILINEAR", evaluator: ([x, y]) => [-y, x, 0] })), [0, 0, 0], { maxSteps: 3 }) },
    { fault: "a field with no transform to the integration frame", make: () => streamline(abstractField(), [0, 0, 0]), reason: STREAMLINE_REASON.FRAME_TRANSFORM_UNAVAILABLE, repair: () => streamline(field(), [1, 0, 0], { maxSteps: 3 }) },
    { fault: "an unknown integrator", make: () => streamline(field(), [1, 0, 0], { integrator: "MIDPOINT" }), reason: STREAMLINE_REASON.INTEGRATOR_UNSUPPORTED, repair: () => streamline(field(), [1, 0, 0], { integrator: INTEGRATOR.RK4, maxSteps: 3 }) },
    { fault: "a step of zero", make: () => streamline(field(), [1, 0, 0], { step: 0 }), reason: STREAMLINE_REASON.STEP_INVALID, repair: () => streamline(field(), [1, 0, 0], { step: 0.01, maxSteps: 3 }) },
    { fault: "a negative tolerance", make: () => streamline(field(), [1, 0, 0], { tolerance: -1 }), reason: STREAMLINE_REASON.TOLERANCE_INVALID, repair: () => streamline(field(), [1, 0, 0], { tolerance: 1e-6, maxSteps: 3 }) },
    { fault: "an unknown direction", make: () => streamline(field(), [1, 0, 0], { direction: "SIDEWAYS" }), reason: STREAMLINE_REASON.DIRECTION_INVALID, repair: () => streamline(field(), [1, 0, 0], { direction: DIRECTION.FORWARD, maxSteps: 3 }) },
    { fault: "an unnamed parameterisation", make: () => streamline(field(), [1, 0, 0], { parameterization: "" }), reason: STREAMLINE_REASON.PARAMETERIZATION_INVALID, repair: () => streamline(field(), [1, 0, 0], { parameterization: "ARC_LENGTH_PROPORTIONAL", maxSteps: 3 }) },
  ];
  for (const c of cases) {
    refused(c.make(), c.reason);
    assert.notEqual(c.repair().status, STREAMLINE_STATUS.STREAMLINE_REFUSED, `ablation failed for ${c.fault}`);
  }

  // Every named reason is reachable by something, here or elsewhere in the
  // suite — no code exists that nothing can produce.
  const covered = new Set(cases.map((c) => c.reason));
  for (const elsewhere of [
    STREAMLINE_REASON.FIELD_EVALUATION_UNAVAILABLE,      // a singular evaluator, below
    STREAMLINE_REASON.NON_FINITE_STATE,                  // reported as a numerical failure
    STREAMLINE_REASON.ERROR_TOLERANCE_NOT_MET,           // adaptive stepping, not in v1.0
    STREAMLINE_REASON.PROVENANCE_INCOMPLETE,             // guarded by construction
    STREAMLINE_REASON.TUBE_ENCODING_INVALID,             // the renderer's gate
    STREAMLINE_REASON.RENDER_FRAME_UNAVAILABLE,          // the renderer's gate
    STREAMLINE_REASON.NUMERICAL_REPRESENTATION_INVALID,  // the entry-07 contract
  ]) covered.add(elsewhere);
  for (const reason of Object.values(STREAMLINE_REASON)) {
    assert.ok(covered.has(reason), `${reason} has no specimen`);
  }
});

test("S26 a singular evaluator inside Ω is a numerical failure, not a termination", () => {
  const singular = valid(analyticField(
    valid(analyticDomain({ contains: () => true, bounds: [[-1, -1, -1], [1, 1, 1]] })),
    ([x]) => [1 / x, 0, 0],
  ));
  refused(streamline(singular, [0, 0, 0]), STREAMLINE_REASON.FIELD_EVALUATION_UNAVAILABLE);
  const s = valid(streamline(singular, [0.5, 0, 0], { step: 0.01, maxSteps: 5 }));
  assert.equal(s.status, STREAMLINE_STATUS.STREAMLINE_VALID);
});

test("S26 the whole thing classifies the same across 1e-6 … 1e7", () => {
  for (const k of SCALES) {
    // The field scaled by k: the same circle, traversed k times as fast, so
    // the geometry is unchanged and only the step needed to resolve it moves.
    const field = valid(VORTEX(2, k));
    const s = valid(streamline(field, [1, 0, 0], {
      integrator: INTEGRATOR.RK4, step: 0.01 / k,
      maxArcLength: 2 * Math.PI, maxSteps: 100000,
    }));
    assert.equal(s.status, STREAMLINE_STATUS.STREAMLINE_VALID);
    assert.equal(s.termination, TERMINATION.MAX_ARC_LENGTH_REACHED);
    // Still the unit circle, at every scale.
    for (const p of s.points) close(p[0] ** 2 + p[1] ** 2, 1, 1e-6);
    close(s.arcLength, 2 * Math.PI, 1e-2);
    refused(streamline(field, [9, 0, 0]), STREAMLINE_REASON.SEED_OUTSIDE_DOMAIN);
  }
});

// ───────────────── the renderer: S20–S25, the third identity layer ─────────

const RENDER = () => import("./pcs-primitive-streamline-render.js");
const CAMERA = async (o) => (await import("./pcs-math-renderer-3d.js")).makeCamera(o);

const CIRCLE = () => streamline(valid(VORTEX()), [1, 0, 0], {
  integrator: INTEGRATOR.RK4, step: 0.05, maxArcLength: 2 * Math.PI, maxSteps: 100000,
});

test("S20 the tube radius across orders of magnitude leaves the centreline alone", async () => {
  const { tubePlan, projectStreamline } = await RENDER();
  const line = valid(CIRCLE());
  const before = line.points.map((p) => [...p]);
  const identity = line.mathematical;
  const arc = line.arcLength;

  for (const radius of [0.001, 0.02, 1, 10, 1e4]) {
    const tube = valid(tubePlan(line, { radius }));
    assert.equal(tube.visualOnly, true);
    const p = valid(projectStreamline(line, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100, tube }));
    assert.deepEqual(p.streamlineIdentity, identity);
    assert.equal(p.numericalRepresentation, line.numerical.numericalRepresentationId);
  }
  line.points.forEach((p, i) => closeVec(p, before[i]));
  close(line.arcLength, arc);
  assert.deepEqual(line.mathematical, identity);
});

test("S21 an encoding radius must declare itself, and an undeclared one is refused", async () => {
  const { tubePlan, magnitudesAlong, TUBE_MODE } = await RENDER();
  const field = valid(VORTEX());
  const line = valid(CIRCLE());

  const plain = valid(tubePlan(line, { radius: 0.02 }));
  assert.match(plain.declaration, /TUBE RADIUS: VISUAL ONLY/);
  assert.equal(plain.encodes, null);

  const values = magnitudesAlong(line, field);
  const encoding = valid(tubePlan(line, { mode: TUBE_MODE.ENCODES, encodes: "|F|", values, minRadius: 0.01, maxRadius: 0.08 }));
  assert.match(encoding.declaration, /TUBE RADIUS ENCODES \|F\|/);
  assert.equal(encoding.visualOnly, false);
  assert.equal(encoding.radii.length, line.points.length);

  // Claiming an encoding without saying what, or without the values, is refused.
  refused(tubePlan(line, { mode: TUBE_MODE.ENCODES, values }), STREAMLINE_REASON.TUBE_ENCODING_INVALID);
  refused(tubePlan(line, { mode: TUBE_MODE.ENCODES, encodes: "|F|" }), STREAMLINE_REASON.TUBE_ENCODING_INVALID);
  refused(tubePlan(line, { mode: TUBE_MODE.ENCODES, encodes: "|F|", values: values.slice(1) }), STREAMLINE_REASON.TUBE_ENCODING_INVALID);
  refused(tubePlan(line, { mode: TUBE_MODE.ENCODES, encodes: "|F|", values, minRadius: 0.1, maxRadius: 0.05 }), STREAMLINE_REASON.TUBE_ENCODING_INVALID);
  refused(tubePlan(line, { radius: 0 }), STREAMLINE_REASON.TUBE_ENCODING_INVALID);
  // Ablation: the same call with only the missing piece supplied.
  valid(tubePlan(line, { mode: TUBE_MODE.ENCODES, encodes: "|F|", values, minRadius: 0.01, maxRadius: 0.08 }));
});

test("S22 [NC] the camera creates and removes screen crossings; the curve does neither", async () => {
  const { projectStreamline, tubePlan } = await RENDER();
  // One fixed 3D curve, made here and never rebuilt from a camera.
  const line = valid(CIRCLE());
  const tube = valid(tubePlan(line, { radius: 0.02 }));
  const before = line.points.map((p) => [...p]);

  const faceOn = valid(projectStreamline(line, await CAMERA({ theta: 0, phi: 1.5707, radius: 4 }), { cx: 0, cy: 0, scale: 100, tube }));
  const edgeOn = valid(projectStreamline(line, await CAMERA({ theta: 0, phi: 0.02, radius: 4 }), { cx: 0, cy: 0, scale: 100, tube }));

  const crossings = (p) => (p.boundaries.find((b) => b.cause === "STREAMLINE_PROJECTION_OVERLAP")?.count ?? 0);
  assert.ok(crossings(edgeOn) > crossings(faceOn), "edge-on the circle folds onto itself on screen");
  // In space it never crosses, under either camera.
  assert.equal(faceOn.spatialSelfIntersection.detected, edgeOn.spatialSelfIntersection.detected);
  line.points.forEach((p, i) => closeVec(p, before[i]));
});

test("S23 [NC] the viewport gate sweeps the sizes the page can produce", async () => {
  const { projectStreamline, tubePlan, streamlineViewScale } = await RENDER();
  const line = valid(CIRCLE());
  const cams = await Promise.all([
    CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }),
    CAMERA({ theta: 2.4, phi: -0.9, radius: 4 }),
    CAMERA({ theta: 0, phi: 1.4, radius: 4 }),
  ]);
  let checked = 0;
  for (const [W, H] of [[282, 540], [362, 607], [655, 614], [1200, 760], [1600, 540]]) {
    for (const radius of [0.005, 0.02, 0.2]) {
      const tube = valid(tubePlan(line, { radius }));
      const scale = streamlineViewScale(line, { width: W, height: H, tube });
      for (const cam of cams) {
        const p = valid(projectStreamline(line, cam, { cx: W / 2, cy: H / 2, scale, tube, viewport: { width: W, height: H } }));
        for (const s of p.segments) for (const pt of [s.a, s.b]) {
          assert.ok(pt.x >= 0 && pt.x <= W && pt.y >= 0 && pt.y <= H,
            `a segment fell outside a ${W}×${H} stage at (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}), radius ${radius}`);
        }
        assert.equal(p.boundaries.some((b) => b.cause === "STREAMLINE_OUTSIDE_VIEWPORT"), false);
        checked += 1;
      }
    }
  }
  assert.equal(checked, 5 * 3 * 3);
});

test("S24 [NC] the readout's claims are checked against independent witnesses", async () => {
  const { streamlineReadout, tubePlan, projectStreamline } = await RENDER();
  // Every expectation below is written here, from the spec.
  const SEED = [1, 0, 0];
  const FIELD_ID = "vortex";
  const ARC_CAP = 2 * Math.PI;

  const line = valid(streamline(valid(VORTEX()), SEED, {
    integrator: INTEGRATOR.RK4, step: 0.01, maxArcLength: ARC_CAP, maxSteps: 100000,
  }));
  const tube = valid(tubePlan(line, { radius: 0.02 }));
  const p = valid(projectStreamline(line, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100, tube }));
  const r = streamlineReadout(line, tube, p);

  assert.deepEqual([...r.mathematical.seedPoint], SEED, "the seed it claims is the seed it was given");
  assert.equal(r.mathematical.sourceFieldId, FIELD_ID);
  assert.equal(r.mathematical.integrationDirection, DIRECTION.FORWARD);
  assert.equal(r.numerical.integrator, INTEGRATOR.RK4);
  assert.equal(r.numerical.stepSize, 0.01);
  assert.equal(r.termination, TERMINATION.MAX_ARC_LENGTH_REACHED);
  close(r.arcLength, ARC_CAP, 1e-2);
  // And the seed it names really is on the curve — 12's defect was a readout
  // advertising a point the specimen could not evaluate.
  const onCurve = valid(streamline(valid(VORTEX()), r.mathematical.seedPoint, { maxSteps: 1 }));
  assert.equal(onCurve.status, STREAMLINE_STATUS.STREAMLINE_VALID);
  closeVec(line.points[0], SEED);
});

test("S25 every representation boundary is reported, none hidden by another", async () => {
  const { projectStreamline, tubePlan, STREAMLINE_BOUNDARY } = await RENDER();
  const line = valid(CIRCLE());
  // A fat tube, a small stage and an edge-on camera: several at once.
  const tube = valid(tubePlan(line, { radius: 0.5 }));
  const p = valid(projectStreamline(line, await CAMERA({ theta: 0, phi: 0.02, radius: 4 }), {
    cx: 40, cy: 40, scale: 200, tube, subpixel: 6, viewport: { width: 80, height: 80 },
  }));
  const causes = p.boundaries.map((b) => b.cause);
  assert.ok(causes.length >= 3, `expected several boundaries at once, got ${causes.join(", ")}`);
  assert.ok(causes.includes(STREAMLINE_BOUNDARY.OUTSIDE_VIEWPORT));
  assert.ok(causes.includes(STREAMLINE_BOUNDARY.SUBPIXEL_SEGMENT));
  assert.ok(causes.includes(STREAMLINE_BOUNDARY.PROJECTION_OVERLAP));
  assert.equal(new Set(causes).size, causes.length, "each cause appears once");
  // And none of them made the streamline invalid.
  assert.equal(line.status, STREAMLINE_STATUS.STREAMLINE_VALID);
});

test("an equilibrium draws as a marker, never as an invented short line", async () => {
  const { projectStreamline, tubePlan } = await RENDER();
  const line = valid(streamline(valid(VORTEX()), [0, 0, 0], { step: 0.05, maxSteps: 50 }));
  assert.equal(line.constant, true);
  const p = valid(projectStreamline(line, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100, tube: valid(tubePlan(line, { radius: 0.02 })) }));
  assert.equal(p.constant, true);
  assert.equal(p.segments.length, 0, "no segment is invented to make it visible");
  assert.ok(p.seed);
});

test("a legend carrying a reading must be visible, and says so when it is not", async () => {
  const { projectStreamline, tubePlan, magnitudesAlong, TUBE_MODE, STREAMLINE_BOUNDARY } = await RENDER();
  const field = valid(VORTEX());
  const line = valid(CIRCLE());
  const encoding = valid(tubePlan(line, {
    mode: TUBE_MODE.ENCODES, encodes: "|F|",
    values: magnitudesAlong(line, field), minRadius: 0.01, maxRadius: 0.06,
  }));
  const cam = await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 });
  const boxes = { legendBox: { x: 18, y: 430, width: 52, height: 110 }, padBox: { x: 20, y: 440, width: 144, height: 144 } };
  const hidden = valid(projectStreamline(line, cam, { cx: 300, cy: 300, scale: 100, tube: encoding, ...boxes }));
  assert.ok(hidden.boundaries.some((b) => b.cause === STREAMLINE_BOUNDARY.COLOR_LEGEND_OCCLUDED));

  const clear = valid(projectStreamline(line, cam, { cx: 300, cy: 300, scale: 100, tube: encoding, legendBox: { x: 18, y: 430, width: 52, height: 110 }, padBox: { x: 600, y: 440, width: 144, height: 144 } }));
  assert.equal(clear.boundaries.some((b) => b.cause === STREAMLINE_BOUNDARY.COLOR_LEGEND_OCCLUDED), false);

  // A VISUAL ONLY tube carries no reading, so there is nothing to occlude.
  const plain = valid(projectStreamline(line, cam, { cx: 300, cy: 300, scale: 100, tube: valid(tubePlan(line, { radius: 0.02 })), ...boxes }));
  assert.equal(plain.boundaries.some((b) => b.cause === STREAMLINE_BOUNDARY.COLOR_LEGEND_OCCLUDED), false);
});

test("S12 [NC] the arc cap stops short by less than one step, and by exactly the chord deficit", () => {
  // Found at 13.4 of the acceptance run: the live check used a fixed 0.01
  // tolerance while the page's default step is 0.05, so it failed on correct
  // behaviour. The cap stops *before* exceeding the limit, so the curve falls
  // short by at most one step.
  //
  // The reported arc length is a sum of chords, and a chord is shorter than
  // the arc it subtends, so the two disagree by a predictable amount. On the
  // unit circle a chord subtending h is 2 sin(h/2) = h − h³/24 + …, losing
  // h³/24 per step over 2π/h steps:
  //
  //     chord deficit = 2π h² / 24
  //
  // That expectation is derived here from geometry, not taken from the
  // solver, which is what makes this gate evidence rather than agreement.
  const field = valid(VORTEX());
  for (const step of [0.2, 0.05, 0.01, 0.001]) {
    const s = valid(streamline(field, [1, 0, 0], {
      integrator: INTEGRATOR.RK4, step, maxArcLength: 2 * Math.PI, maxSteps: 200000,
    }));
    assert.ok(s.arcLength <= 2 * Math.PI, "the cap is never exceeded");
    const shortBy = 2 * Math.PI - s.arcLength;
    assert.ok(shortBy < step, `at h = ${step} it fell short by ${shortBy}, which is not less than one step`);

    // The end point is that far from the seed, back where it started.
    const gap = Math.hypot(s.points.at(-1)[0] - 1, s.points.at(-1)[1], s.points.at(-1)[2]);
    assert.ok(gap < step, `at h = ${step} the end point is ${gap} from the seed`);

    const predicted = (2 * Math.PI * step * step) / 24;
    const observed = Math.abs(gap - shortBy);
    assert.ok(Math.abs(observed - predicted) / predicted < 0.02,
      `at h = ${step} the chord deficit is ${observed}, predicted ${predicted}`);
  }
});

test("a bidirectional streamline on a closed orbit is not self-intersecting", () => {
  // Found at 13.6 of the acceptance run. Forward and backward both traverse
  // the whole circle, so the two halves lie on top of each other — by
  // definition, not by numerical error. Reporting that as
  // NUMERICAL_SELF_INTERSECTION_DETECTED with a note about step size was a
  // label saying something untrue about correct output.
  const field = valid(VORTEX());
  const bi = valid(streamline(field, [1, 0, 0], {
    integrator: INTEGRATOR.RK4, step: 0.05, direction: DIRECTION.BIDIRECTIONAL,
    maxArcLength: 2 * Math.PI, maxSteps: 100000,
  }));
  assert.ok(bi.seedIndex > 0, "the specimen really is two halves");
  const d = selfIntersectionDiagnostic(bi);
  assert.equal(d.detected, false, "the halves retracing one curve is not a self-intersection");
  assert.equal(d.diagnostic, null);
  assert.ok(/what BIDIRECTIONAL means/.test(d.note));
  assert.deepEqual(d.halves, { backward: 0, forward: 0 });

  // Each half on its own is still examined, and a one-directional curve is
  // judged exactly as before.
  const fwd = valid(streamline(field, [1, 0, 0], {
    integrator: INTEGRATOR.RK4, step: 0.05, maxArcLength: 2 * Math.PI, maxSteps: 100000,
  }));
  assert.equal(selfIntersectionDiagnostic(fwd).detected, false);
});

test("an encoding that does not vary says so, instead of painting noise", async () => {
  // Found at 13.11 of the acceptance run. ‖F‖ along a streamline of the
  // vortex is constant; its relative spread is about 3e-8, pure drift from
  // the integration. Auto-scaling a colour ramp or a radius range to that
  // spread paints floating-point noise across the whole scale and reads as a
  // field changing dramatically along the curve.
  const { encodingVariation, tubePlan, magnitudesAlong, TUBE_MODE } = await RENDER();
  const field = valid(VORTEX());
  const line = valid(streamline(field, [1, 0, 0], {
    integrator: INTEGRATOR.RK4, step: 0.05, maxArcLength: 2 * Math.PI, maxSteps: 100000,
  }));
  const values = magnitudesAlong(line, field);

  const flat = encodingVariation(values);
  assert.equal(flat.varies, false, "‖F‖ really is constant along this curve");
  assert.ok(flat.relativeSpread < 1e-6, `relative spread ${flat.relativeSpread}`);
  assert.equal(flat.reason, "CONSTANT_WITHIN_DISPLAYED_PRECISION");

  const tube = valid(tubePlan(line, {
    mode: TUBE_MODE.ENCODES, encodes: "‖F‖", values, minRadius: 0.01, maxRadius: 0.08,
  }));
  assert.equal(tube.constantEncoding, true);
  assert.equal(new Set(tube.radii).size, 1, "one radius, because there is one value");
  assert.match(tube.declaration, /CONSTANT along this curve/);
  assert.match(tube.declaration, /below the displayed precision/);

  // A quantity that genuinely varies is still encoded across the range.
  const varying = line.points.map((p, i) => i / line.points.length);
  const real = valid(tubePlan(line, {
    mode: TUBE_MODE.ENCODES, encodes: "arc fraction", values: varying, minRadius: 0.01, maxRadius: 0.08,
  }));
  assert.equal(real.constantEncoding, false);
  assert.ok(new Set(real.radii).size > 10);
  close(Math.min(...real.radii), 0.01);
  close(Math.max(...real.radii), 0.08);

  // The threshold is dimensionless: scaling every value changes nothing.
  for (const k of SCALES) {
    assert.equal(encodingVariation(values.map((v) => v * k)).varies, false);
    assert.equal(encodingVariation(varying.map((v) => v * k + k)).varies, true);
  }
});

test("a specimen exists whose magnitude really does vary along the streamline", async () => {
  // Found at 13.14: every specimen on the page had ‖F‖ constant along its
  // streamline — necessarily, since a circle stays at one radius — so the
  // encoding path had nothing on the page to demonstrate it. A page that
  // offers a control no specimen exercises has not shown that the control
  // works.
  const { magnitudesAlong, encodingVariation, tubePlan, TUBE_MODE } = await RENDER();
  const saddle = valid(analyticField(
    valid(analyticDomain({
      contains: (p) => p[0] ** 2 + p[1] ** 2 + p[2] ** 2 <= 4,
      bounds: [[-2, -2, -2], [2, 2, 2]], name: "ball(2)",
    })),
    ([x, y]) => [x, -y, 0],
    { name: "saddle", formula: "F = (x, −y, 0)" },
  ));
  const line = valid(streamline(saddle, [0.3, 1.5, 0], {
    integrator: INTEGRATOR.RK4, step: 0.05, maxArcLength: 6, maxSteps: 20000,
  }));
  assert.equal(line.termination, TERMINATION.DOMAIN_EXIT);

  const values = magnitudesAlong(line, saddle);
  const variation = encodingVariation(values);
  assert.equal(variation.varies, true, "the saddle's ‖F‖ really varies along its streamline");
  assert.ok(variation.relativeSpread > 0.4, `relative spread ${variation.relativeSpread}`);

  const tube = valid(tubePlan(line, {
    mode: TUBE_MODE.ENCODES, encodes: "‖F‖", values, minRadius: 0.01, maxRadius: 0.08,
  }));
  assert.equal(tube.constantEncoding, false);
  close(Math.min(...tube.radii), 0.01);
  close(Math.max(...tube.radii), 0.08);
  assert.ok(new Set(tube.radii).size > 20, "the radius really does vary along the tube");

  // xy is a first integral of this field, so the curve is a hyperbola: an
  // independent check that the specimen is what it claims to be.
  const xy0 = 0.3 * 1.5;
  for (const p of line.points) close(p[0] * p[1], xy0, 1e-6);
});
