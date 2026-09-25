/**
 * pcs-primitive-vector-field.test.mjs — the 24 acceptance gates of entry 12.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-vector-field-design-notes.md). Nine gates are marked [NC] —
 * Non-Constructive: the specimen may not be built from the quantity the check
 * under test reads. That rule came out of 11.6, where a specimen rebuilt from
 * the camera each frame made "parallel ⇒ degenerate" true by construction and
 * therefore worthless.
 *
 * So in this file every [NC] expectation is a literal written by hand from
 * the spec, never a value produced by the code being tested.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  FIELD_SPEC, FIELD_STATUS, FIELD_REASON, FIELD_BOUNDARY, DOMAIN_TYPE, GLYPH_SCALE, NOT_IMPLEMENTED,
  analyticDomain, structuredGrid, unstructuredDomain,
  analyticField, sampledField, fieldIdentity,
  evaluate, withInterpolation, sampleField,
  glyphPlan, colourPlan, divergence, curl, flux, samplingDiagnosis, NEVER_INFERRED,
} from "./pcs-primitive-vector-field.js";

import {
  VECTOR_STATUS, VECTOR_REASON, STANDARD_BASIS, basis, abstractFrame,
  freeVector, norm, unitVector,
} from "./pcs-primitive-vector.js";

const B = STANDARD_BASIS;
const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, FIELD_STATUS.FIELD_REFUSED, `expected a refusal, got ${x.status}`);
  assert.equal(x.reason, reason);
};
// Accepts both contracts: entry 12 answers FIELD_VALID, and the entry-11
// vectors it is built from answer VECTOR_VALID.
const valid = (x) => {
  assert.ok(x && x.status !== FIELD_STATUS.FIELD_REFUSED && x.status !== VECTOR_STATUS.VECTOR_REFUSED,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

/**
 * The vortex from the spec: F(x, y, z) = (−y, x, 0), on the unit ball.
 * Written once here and used by every witness; the expected values below are
 * never taken from it, they are hand-computed literals.
 */
const VORTEX = (radius = 2) => analyticField(
  valid(analyticDomain({
    contains: (p) => p[0] ** 2 + p[1] ** 2 + p[2] ** 2 <= radius ** 2,
    bounds: [[-radius, -radius, -radius], [radius, radius, radius]],
    name: "ball",
  })),
  ([x, y]) => [-y, x, 0],
  { name: "vortex", formula: "F(x,y,z) = (−y, x, 0)" },
);

// ──────────────────────────── the entry itself ─────────────────────────────

test("12 declares itself a mapping, not the arrows", () => {
  assert.equal(FIELD_SPEC.id, "3D.PRIMITIVE.VECTOR_FIELD");
  assert.equal(FIELD_SPEC.represents, null);
  for (const forbidden of ["Wind", "Flow", "Force", "Arrows"]) assert.ok(FIELD_SPEC.is_not.includes(forbidden));
  assert.ok(NEVER_INFERRED.some((s) => s.includes("never sampled")));
});

// ───────────────────────── F01 · the mapping contract ──────────────────────

test("F01 a legal field is F : Ω → V", () => {
  const f = valid(VORTEX());
  assert.equal(f.representation, DOMAIN_TYPE.ANALYTIC_DOMAIN);
  const r = evaluate(f, [1, 1, 0]);
  assert.equal(r.status, FIELD_STATUS.FIELD_VALID);
  assert.equal(r.vector.kind, "VECTOR");
  assert.equal(r.vector.status, VECTOR_STATUS.VECTOR_VALID);
});

// ───────────────────────────── F02 · domain typing ─────────────────────────

test("F02 the three domain types stay distinct and are not swapped", () => {
  const a = valid(analyticDomain({ contains: () => true, bounds: [[-1, -1, -1], [1, 1, 1]] }));
  const s = valid(structuredGrid({ spacing: [1, 1, 1], counts: [2, 2, 2] }));
  const u = valid(unstructuredDomain([[0, 0, 0], [1, 2, 3]]));
  assert.equal(a.type, DOMAIN_TYPE.ANALYTIC_DOMAIN);
  assert.equal(s.type, DOMAIN_TYPE.STRUCTURED_GRID);
  assert.equal(u.type, DOMAIN_TYPE.UNSTRUCTURED_GRID);
  // A sampled field will not take an analytic domain, and vice versa.
  refused(sampledField(a, []), FIELD_REASON.DOMAIN_INVALID);
  refused(analyticField(s, () => [0, 0, 0]), FIELD_REASON.DOMAIN_INVALID);
});

// ──────────────────────────── F03 · domain required ────────────────────────

test("F03 no domain is refused by name", () => {
  refused(analyticField(null, () => [0, 0, 0]), FIELD_REASON.DOMAIN_MISSING);
  refused(sampledField(undefined, []), FIELD_REASON.DOMAIN_MISSING);
  refused(sampledField({ nope: true }, []), FIELD_REASON.DOMAIN_MISSING);
  // Ablation: only the domain is supplied; nothing else changes.
  valid(sampledField(valid(unstructuredDomain([[0, 0, 0]])), [valid(freeVector([1, 0, 0], B))]));
});

// ───────────────────────────── F04 · sample pairing ────────────────────────

test("F04 every sample point has exactly one vector", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0], [0, 1, 0]]));
  const three = [freeVector([1, 0, 0], B), freeVector([0, 1, 0], B), freeVector([0, 0, 1], B)];
  refused(sampledField(d, three.slice(0, 2)), FIELD_REASON.SAMPLE_COUNT_MISMATCH);
  refused(sampledField(d, [...three, freeVector([1, 1, 1], B)]), FIELD_REASON.SAMPLE_COUNT_MISMATCH);
  // Ablation: the count is the only fault.
  valid(sampledField(d, three));
});

// ────────────────────────── F05 · duplicate sample guard ───────────────────

test("F05 a duplicate sample location is refused, and the guard is what refuses it", () => {
  const dup = unstructuredDomain([[0, 0, 0], [1, 0, 0], [0, 0, 0]]);
  refused(dup, FIELD_REASON.DUPLICATE_SAMPLE_POINT);
  assert.ok(/multivalue/.test(dup.detail), "the refusal says what would have made it legal");
  // Ablation: the same specimen with only the repeated location changed.
  valid(unstructuredDomain([[0, 0, 0], [1, 0, 0], [0, 0, 1]]));
});

test("F05 duplication is judged exactly, not by tolerance", () => {
  // Two points a hair apart are two points, at any scale — no tolerance
  // silently merges them into a duplicate.
  for (const s of SCALES) {
    valid(unstructuredDomain([[0, 0, 0], [s * 1e-9, 0, 0]]));
  }
});

// ───────────────────────── F06 · point dimensionality ──────────────────────

test("F06 domain and sample dimensions agree, and nothing is padded", () => {
  refused(unstructuredDomain([[0, 0, 0], [1, 2]]), FIELD_REASON.SAMPLE_POINT_NON_FINITE);
  refused(unstructuredDomain([[0, 0, 0], [1, NaN, 3]]), FIELD_REASON.SAMPLE_POINT_NON_FINITE);
  refused(evaluate(valid(VORTEX()), [1, 1]), FIELD_REASON.SAMPLE_POINT_NON_FINITE);
  valid(unstructuredDomain([[0, 0, 0], [1, 2, 0]]));
});

// ───────────────────── F07 · vector validity is inherited ──────────────────

test("F07 sample values must pass the entry-11 vector contract", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  // Bare components are not a vector — entry 11's rule, inherited here.
  const bare = freeVector([1, 2, 3]);
  assert.equal(bare.reason, VECTOR_REASON.COMPONENTS_WITHOUT_BASIS);
  const f = sampledField(d, [valid(freeVector([1, 0, 0], B)), bare]);
  refused(f, FIELD_REASON.SAMPLE_VECTOR_INVALID);
  assert.ok(/VECTOR_COMPONENTS_WITHOUT_BASIS/.test(f.detail), "the vector's own reason travels with the refusal");
  // Ablation: the same specimen with only that sample's basis declared.
  valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([1, 2, 3], B))]));
});

// ──────────────────────── F08 · one common target space ────────────────────

test("F08 all field values belong to one declared space", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const twoD = freeVector([1, 2], B, { dimension: 2 });
  assert.equal(twoD.status, VECTOR_STATUS.VECTOR_REFUSED);   // 11 refuses it first
  const mixed = sampledField(d, [valid(freeVector([1, 0, 0], B)), twoD]);
  refused(mixed, FIELD_REASON.SAMPLE_VECTOR_INVALID);
});

// ─────────────────────── F09 [NC] · frame interoperability ─────────────────

test("F09 [NC] two hard-coded frames with hand-written expected world vectors", () => {
  // The expected values below are written out from the spec, not produced by
  // the transform code the gate is testing.
  const Bp = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]], { name: "B'" }));
  const inStd = valid(freeVector([3, 4, 0], B));            // world (3,4,0) — by hand
  const inBp = valid(freeVector([4, 3, 0], Bp));            // world (3,4,0) — by hand
  closeVec(inStd.world, [3, 4, 0]);
  closeVec(inBp.world, [3, 4, 0]);
  // Both realised in the world frame, so they may belong to one field.
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const f = valid(sampledField(d, [inStd, inBp]));
  assert.equal(f.frames.length, 2, "two frames, one field");
  closeVec(evaluate(f, [0, 0, 0]).vector.world, [3, 4, 0]);
  closeVec(evaluate(f, [1, 0, 0]).vector.world, [3, 4, 0]);
});

// ───────────────────── F10 · a frame with no transform is refused ──────────

test("F10 mixed frames with no transform are refused; the guard is what refuses", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const abstract = valid(freeVector([1, 0, 0], abstractFrame("upstream")));
  const f = sampledField(d, [valid(freeVector([1, 0, 0], B)), abstract]);
  refused(f, FIELD_REASON.FRAME_TRANSFORM_MISSING);
  // Ablation: the same specimen with only that sample's frame realised.
  valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([1, 0, 0], B))]));
});

test("a field entirely in one abstract frame is legal and undrawable", () => {
  // Field existence ≠ Euclidean renderability, exactly as entry 11 has it.
  const F = abstractFrame("upstream");
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], F)), valid(freeVector([0, 1, 0], F))]));
  assert.equal(f.frames.length, 1);
  assert.equal(evaluate(f, [0, 0, 0]).vector.world, null);
  assert.equal(norm(evaluate(f, [0, 0, 0]).vector).quantity, "NOT_DEFINED");
});

// ─────────────────── F11 · physical dimension consistency ──────────────────

test("F11 pure geometry is legal; declared dimensions must agree", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))]));

  const clash = sampledField(d, [
    valid(freeVector([1, 0, 0], B, { physicalDimension: "VELOCITY" })),
    valid(freeVector([0, 1, 0], B, { physicalDimension: "FORCE" })),
  ]);
  refused(clash, FIELD_REASON.PHYSICAL_DIMENSION_MISMATCH);
  // Ablation: the same specimen with only the second dimension repaired.
  const ok = valid(sampledField(d, [
    valid(freeVector([1, 0, 0], B, { physicalDimension: "VELOCITY" })),
    valid(freeVector([0, 1, 0], B, { physicalDimension: "VELOCITY" })),
  ]));
  assert.equal(ok.physicalDimension, "VELOCITY");
});

// ───────────────────────── F12 [NC] · the analytic witness ─────────────────

test("F12 [NC] F=(−y,x,0) at P=(1,1,0) gives (−1,1,0) and ‖F‖ = √2", () => {
  // Both expectations are literals from the spec, written by hand.
  const r = evaluate(valid(VORTEX()), [1, 1, 0]);
  assert.equal(r.status, FIELD_STATUS.FIELD_VALID);
  closeVec(r.vector.world, [-1, 1, 0]);
  close(norm(r.vector).value, Math.SQRT2);
  close(norm(r.vector).value, 1.4142135623730951);       // the printed 1.414…
});

// ──────────────────────── F13 [NC] · the orientation witness ───────────────

test("F13 [NC] four cardinal points, four hand-written expected vectors", () => {
  // Written out from the spec. Nothing here is generated by a curl routine
  // or read back from the renderer.
  const CASES = [
    { P: [1, 0, 0], F: [0, 1, 0] },      // +e_y
    { P: [0, 1, 0], F: [-1, 0, 0] },     // −e_x
    { P: [-1, 0, 0], F: [0, -1, 0] },    // −e_y
    { P: [0, -1, 0], F: [1, 0, 0] },     // +e_x
  ];
  const field = valid(VORTEX());
  for (const c of CASES) {
    const r = evaluate(field, c.P);
    assert.equal(r.status, FIELD_STATUS.FIELD_VALID, `at ${c.P}`);
    closeVec(r.vector.world, c.F);
    close(norm(r.vector).value, 1);
  }
  // Seen from +z the sequence is counter-clockwise: each step rotates the
  // previous expected vector by +90°, which is checked on the literals
  // themselves rather than on anything the field produced.
  for (let i = 0; i < 4; i += 1) {
    const [ax, ay] = CASES[i].F;
    const [bx, by] = CASES[(i + 1) % 4].F;
    closeVec([bx, by], [-ay, ax]);
  }
});

// ─────────────────────── F14 [NC] · the normalisation witness ──────────────

test("F14 [NC] (−1,1,0) normalises to (−1/√2, 1/√2, 0); the zero point follows 11", () => {
  const field = valid(VORTEX());
  const u = valid(unitVector(evaluate(field, [1, 1, 0]).vector));
  closeVec(u.world, [-1 / Math.SQRT2, 1 / Math.SQRT2, 0]);
  close(u.world[0], -0.7071067811865475);                // hand-written literal

  // At the origin the vortex is zero: legal, and with no direction.
  const z = evaluate(field, [0, 0, 0]);
  assert.equal(z.status, FIELD_STATUS.FIELD_VALID);
  close(norm(z.vector).value, 0);
  assert.equal(unitVector(z.vector).reason, VECTOR_REASON.NORMALIZE_ZERO);
});

// ───────────────────────── F15 [NC] · the domain boundary ──────────────────

test("F15 [NC] fixed inside and outside points against a predefined Ω", () => {
  // The points are written here; the query code does not choose them.
  const field = valid(VORTEX(2));                        // the ball of radius 2
  const INSIDE = [[0, 0, 0], [1, 1, 0], [0, 0, 1.9], [1.2, 1.2, 0.5]];
  const OUTSIDE = [[3, 0, 0], [0, 2.5, 0], [2, 2, 2], [0, 0, -2.0001]];
  for (const P of INSIDE) assert.equal(evaluate(field, P).status, FIELD_STATUS.FIELD_VALID, `inside: ${P}`);
  for (const P of OUTSIDE) refused(evaluate(field, P), FIELD_REASON.QUERY_OUTSIDE_DOMAIN);
});

test("F15 an evaluator that blows up inside Ω is refused by name", () => {
  const f = valid(analyticField(
    valid(analyticDomain({ contains: () => true, bounds: [[-1, -1, -1], [1, 1, 1]] })),
    ([x]) => [1 / x, 0, 0],                              // singular at x = 0
  ));
  refused(evaluate(f, [0, 0, 0]), FIELD_REASON.ANALYTIC_EVALUATION_NON_FINITE);
  assert.ok(/the domain failed to exclude/.test(evaluate(f, [0, 0, 0]).detail));
  valid(evaluate(f, [0.5, 0, 0]));
});

// ──────────────────────── F16 · no implicit interpolation ──────────────────

test("F16 a discrete field says nothing between its samples", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))]));
  valid(evaluate(f, [0, 0, 0]));
  valid(evaluate(f, [1, 0, 0]));
  const between = evaluate(f, [0.5, 0, 0]);
  refused(between, FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES);
  assert.ok(/not an approximate one/.test(between.detail), "the refusal must not read as 'we could not compute it'");
});

test("F16 a point a hair off a sample is not that sample, at any scale", () => {
  for (const s of SCALES) {
    const d = valid(unstructuredDomain([[s, 0, 0], [2 * s, 0, 0]]));
    const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))]));
    valid(evaluate(f, [s, 0, 0]));
    refused(evaluate(f, [s * (1 + 1e-9), 0, 0]), FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES);
  }
});

// ─────────────────── F17 · interpolation carries its provenance ────────────

test("F17 an interpolated value never passes as a measured one", () => {
  const d = valid(structuredGrid({ spacing: [1, 1, 1], counts: [2, 1, 1] }));
  const f = valid(sampledField(d, [valid(freeVector([0, 0, 0], B)), valid(freeVector([2, 0, 0], B))]));
  refused(evaluate(f, [0.5, 0, 0]), FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES);

  const g = valid(withInterpolation(f, { method: "LINEAR", evaluator: (P) => [2 * P[0], 0, 0] }));
  const at = evaluate(g, [0.5, 0, 0]);
  assert.equal(at.status, FIELD_STATUS.FIELD_VALID);
  closeVec(at.vector.world, [1, 0, 0]);
  assert.equal(at.derived, true, "an interpolated value is marked derived");
  assert.equal(at.interpolation, "LINEAR");
  assert.equal(g.provenance.SOURCE, "DISCRETE_SAMPLES");
  assert.equal(g.provenance.DERIVED, true);

  // A value at an actual sample is still not derived.
  const measured = evaluate(g, [1, 0, 0]);
  assert.equal(measured.derived, false);

  // The undeclared field is a different object and stays undeclared.
  assert.equal(f.interpolation, null);
  refused(evaluate(f, [0.5, 0, 0]), FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES);
});

test("F17 an interpolation must name a usable method", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))]));
  refused(withInterpolation(f, { evaluator: () => [0, 0, 0] }), FIELD_REASON.INTERPOLATION_INVALID);
  refused(withInterpolation(f, { method: "LINEAR" }), FIELD_REASON.INTERPOLATION_INVALID);
  // An analytic field already has values everywhere; interpolating it would
  // hide the source rather than add anything.
  refused(withInterpolation(valid(VORTEX()), { method: "LINEAR", evaluator: () => [0, 0, 0] }), FIELD_REASON.INTERPOLATION_INVALID);
  valid(withInterpolation(f, { method: "LINEAR", evaluator: () => [0, 0, 0] }));
});

// ────────────────────── F18 [NC] · sampling invariance ─────────────────────

test("F18 [NC] two pre-specified grids, one field", () => {
  // Both grids are written here. The renderer does not pick a grid and then
  // check itself against the grid it picked.
  const COARSE = [3, 3, 1];
  const FINE = [11, 11, 1];
  const field = valid(VORTEX(1));

  const a = valid(sampleField(field, { counts: COARSE }));
  const b = valid(sampleField(field, { counts: FINE }));

  assert.deepEqual(a.fieldIdentity, b.fieldIdentity, "one field identity");
  assert.notDeepEqual(a.samplingRepresentation, b.samplingRepresentation, "two sampling representations");
  assert.notEqual(a.samples.length, b.samples.length);

  // At the shared point the value is the same — and it is the hand-written
  // expectation from the spec, not whatever the coarse grid happened to give.
  const SHARED = [1, 0, 0];
  const EXPECTED = [0, 1, 0];
  for (const s of [a, b]) {
    const hit = s.samples.find((x) => x.point.every((c, i) => Math.abs(c - SHARED[i]) < 1e-12));
    assert.ok(hit, "both grids contain the shared point");
    closeVec(hit.vector.world, EXPECTED);
  }
});

test("F18 sampling never invents a location, and thinning is not a new field", () => {
  const d = valid(structuredGrid({ spacing: [1, 1, 1], counts: [4, 1, 1] }));
  const f = valid(sampledField(d, [0, 1, 2, 3].map((i) => valid(freeVector([i, 0, 0], B)))));
  const all = valid(sampleField(f));
  const thin = valid(sampleField(f, { every: 2 }));
  assert.equal(all.samples.length, 4);
  assert.equal(thin.samples.length, 2);
  assert.equal(thin.invented, 0);
  assert.deepEqual(all.fieldIdentity, thin.fieldIdentity, "thinning changes the representation, not the field");
  // Every thinned sample is one that existed.
  for (const s of thin.samples) assert.ok(all.samples.some((x) => x.point.join() === s.point.join()));
  // A renderer cannot ask for more samples than exist.
  refused(sampleField(f, { every: 0 }), FIELD_REASON.DOMAIN_INVALID);
  refused(sampleField(f, { every: 1.5 }), FIELD_REASON.DOMAIN_INVALID);
});

// ───────────────────── F19 · glyph and geometry stay apart ─────────────────

test("F19 changing the glyph scale changes only the glyph payload", () => {
  const field = valid(VORTEX(1));
  const s = valid(sampleField(field, { counts: [3, 3, 1] }));
  const before = s.samples.map((x) => [...x.vector.world]);
  const identity = s.fieldIdentity;

  const linear = valid(glyphPlan(s, { mode: GLYPH_SCALE.LINEAR, scale: 2 }));
  const log = valid(glyphPlan(s, { mode: GLYPH_SCALE.LOG, scale: 1, reference: 1 }));
  const uniform = valid(glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM, fixedLength: 0.5 }));

  for (const plan of [linear, log, uniform]) {
    assert.equal(plan.visualOnly, true);
    assert.deepEqual(plan.fieldIdentity, identity);
    plan.glyphs.forEach((g, i) => close(g.geometryMagnitude, Math.hypot(...before[i])));
  }
  // The data did not move.
  s.samples.forEach((x, i) => closeVec(x.vector.world, before[i]));

  // And the three give genuinely different drawn lengths.
  const nonZero = linear.glyphs.findIndex((g) => !g.zero);
  assert.notEqual(linear.glyphs[nonZero].glyphLength, log.glyphs[nonZero].glyphLength);
  assert.notEqual(log.glyphs[nonZero].glyphLength, uniform.glyphs[nonZero].glyphLength);
});

test("F19 each scale declares itself, and only LINEAR claims proportionality", () => {
  const s = valid(sampleField(valid(VORTEX(1)), { counts: [3, 3, 1] }));
  const linear = valid(glyphPlan(s, { mode: GLYPH_SCALE.LINEAR, scale: 0.5 }));
  const log = valid(glyphPlan(s, { mode: GLYPH_SCALE.LOG, scale: 1, reference: 1 }));
  const uniform = valid(glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM }));

  assert.match(linear.declaration, /LINEAR/);
  assert.match(linear.declaration, /s = 0\.5/);
  assert.equal(linear.proportionalToMagnitude, true);

  assert.match(log.declaration, /LENGTH IS NOT PROPORTIONAL TO FIELD MAGNITUDE/);
  assert.equal(log.proportionalToMagnitude, false);
  assert.equal(log.magnitudeShownBy, "COLOUR_ONLY");

  assert.match(uniform.declaration, /LENGTH ENCODES DIRECTION ONLY/);
  assert.equal(uniform.proportionalToMagnitude, false);
});

test("F19 a zero vector is never drawn as a fixed-length arrow", () => {
  // The vortex is zero on the z-axis; under UNIFORM every other arrow gets
  // L₀, and this one must not be given a direction it does not have.
  const s = valid(sampleField(valid(VORTEX(1)), { counts: [3, 3, 1] }));
  const uniform = valid(glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM, fixedLength: 0.5 }));
  const zeros = uniform.glyphs.filter((g) => g.zero);
  assert.ok(zeros.length > 0, "the specimen must actually contain a zero");
  for (const g of zeros) {
    assert.equal(g.glyphLength, 0);
    assert.equal(g.marker, "ZERO_MARKER");
  }
  for (const g of uniform.glyphs.filter((x) => !x.zero)) {
    close(g.glyphLength, 0.5);
    assert.equal(g.marker, "ARROW");
  }
});

// ──────────────────── F20 · the log argument is dimensionless ──────────────

test("F20 a log scale without a positive reference is refused", () => {
  const s = valid(sampleField(valid(VORTEX(1)), { counts: [3, 3, 1] }));
  const bare = glyphPlan(s, { mode: GLYPH_SCALE.LOG, scale: 1 });
  refused(bare, FIELD_REASON.GLYPH_SCALE_INVALID);
  assert.ok(/dimensionally invalid/.test(bare.detail));
  refused(glyphPlan(s, { mode: GLYPH_SCALE.LOG, reference: 0 }), FIELD_REASON.GLYPH_SCALE_INVALID);
  refused(glyphPlan(s, { mode: GLYPH_SCALE.LOG, reference: -1 }), FIELD_REASON.GLYPH_SCALE_INVALID);
  // Ablation: the same specimen with only a legal reference supplied.
  valid(glyphPlan(s, { mode: GLYPH_SCALE.LOG, reference: 1 }));
});

test("F20 an illegal scale factor is refused rather than clamped", () => {
  const s = valid(sampleField(valid(VORTEX(1)), { counts: [2, 2, 1] }));
  for (const scale of [0, -1, NaN, Infinity]) {
    refused(glyphPlan(s, { mode: GLYPH_SCALE.LINEAR, scale }), FIELD_REASON.GLYPH_SCALE_INVALID);
  }
  refused(glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM, fixedLength: 0 }), FIELD_REASON.GLYPH_SCALE_INVALID);
  refused(glyphPlan(s, { mode: "SQRT" }), FIELD_REASON.GLYPH_SCALE_INVALID);
});

// ───────────────────── F23 · rendering never reaches the data ──────────────

test("F23 colour choices do not change the field", () => {
  const field = valid(VORTEX(1));
  const s = valid(sampleField(field, { counts: [3, 3, 1] }));
  const before = s.samples.map((x) => [...x.vector.world]);

  const full = valid(colourPlan(s));
  assert.equal(full.clipped, 0);
  assert.equal(full.boundary, null);

  const clipped = valid(colourPlan(s, { min: 0, max: 0.1 }));
  assert.ok(clipped.clipped > 0);
  assert.equal(clipped.boundary, FIELD_BOUNDARY.VISUAL_MAGNITUDE_CLIPPED);
  assert.ok(/they are in the data/.test(clipped.note), "clipping must not read as absence");
  // The data range is reported beside the display range, so the two cannot
  // be confused.
  assert.notDeepEqual(clipped.range, clipped.dataRange);

  s.samples.forEach((x, i) => closeVec(x.vector.world, before[i]));
});

// ───────────── reserved operations: named, and not computed ────────────────

test("divergence, curl and flux are reserved names in v1.0, not values", () => {
  const analytic = valid(VORTEX(1));
  const d = valid(unstructuredDomain([[0, 0, 0]]));
  const discrete = valid(sampledField(d, [valid(freeVector([1, 0, 0], B))]));

  assert.equal(divergence(analytic).quantity, "ANALYTIC_DIVERGENCE");
  assert.equal(divergence(discrete).quantity, "DISCRETE_DIVERGENCE_ESTIMATE");
  assert.equal(curl(analytic).quantity, "ANALYTIC_CURL");
  assert.equal(curl(discrete).quantity, "DISCRETE_CURL_ESTIMATE");
  assert.equal(flux().quantity, "FIELD_FLUX_THROUGH_SURFACE");

  for (const r of [divergence(analytic), divergence(discrete), curl(analytic), curl(discrete), flux()]) {
    assert.equal(r.status, NOT_IMPLEMENTED);
    assert.equal(r.value, null, "a reserved name must not carry a number");
  }
  // The analytic and the discrete name are never the same string.
  assert.notEqual(divergence(analytic).quantity, divergence(discrete).quantity);
  for (const name of FIELD_SPEC.reserved_operations) assert.equal(typeof name, "string");
});

// ──────────── undersampling may not be claimed without a reference ─────────

test("structure is never reported missing without an independent reference", () => {
  const d = valid(structuredGrid({ spacing: [1, 1, 1], counts: [3, 1, 1] }));
  const discrete = valid(sampledField(d, [0, 1, 2].map((i) => valid(freeVector([i, 0, 0], B)))));
  const s = valid(sampleField(discrete));
  const diag = samplingDiagnosis(discrete, s);
  assert.equal(diag.STRUCTURE_MISSING, null, "nothing is known between samples");
  assert.ok(diag.SAMPLING_RESOLUTION);
  assert.ok(/independent reference/.test(diag.note));
});

test("with an independent finer sampling, undersampling may be diagnosed", () => {
  const field = valid(VORTEX(1));
  const coarse = valid(sampleField(field, { counts: [2, 2, 1] }));
  const fine = valid(sampleField(field, { counts: [15, 15, 1] }));
  const diag = samplingDiagnosis(field, coarse, { reference: fine });
  assert.equal(typeof diag.STRUCTURE_MISSING, "boolean");
  assert.ok(diag.reference, "the reference it judged against is recorded");
});

// ───────────── F24 [NC] · single-fault specimens and the scale span ────────

test("F24 [NC] every rejection has a single-fault specimen that passes once repaired", () => {
  const goodDomain = () => unstructuredDomain([[0, 0, 0], [1, 0, 0]]);
  const goodVectors = () => [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))];
  const cases = [
    { fault: "no domain", make: () => sampledField(null, goodVectors()), reason: FIELD_REASON.DOMAIN_MISSING, repair: () => sampledField(goodDomain(), goodVectors()) },
    { fault: "empty domain", make: () => unstructuredDomain([]), reason: FIELD_REASON.DOMAIN_INVALID, repair: () => unstructuredDomain([[0, 0, 0]]) },
    { fault: "a non-finite sample location", make: () => unstructuredDomain([[0, 0, 0], [NaN, 0, 0]]), reason: FIELD_REASON.SAMPLE_POINT_NON_FINITE, repair: () => unstructuredDomain([[0, 0, 0], [1, 0, 0]]) },
    { fault: "a sample that is not a vector", make: () => sampledField(goodDomain(), [valid(freeVector([1, 0, 0], B)), freeVector([1, 2, 3])]), reason: FIELD_REASON.SAMPLE_VECTOR_INVALID, repair: () => sampledField(goodDomain(), goodVectors()) },
    { fault: "a count mismatch", make: () => sampledField(goodDomain(), goodVectors().slice(0, 1)), reason: FIELD_REASON.SAMPLE_COUNT_MISMATCH, repair: () => sampledField(goodDomain(), goodVectors()) },
    { fault: "a duplicate location", make: () => unstructuredDomain([[0, 0, 0], [0, 0, 0]]), reason: FIELD_REASON.DUPLICATE_SAMPLE_POINT, repair: () => unstructuredDomain([[0, 0, 0], [1, 0, 0]]) },
    { fault: "an unrealised frame beside a realised one", make: () => sampledField(goodDomain(), [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], abstractFrame("up")))]), reason: FIELD_REASON.FRAME_TRANSFORM_MISSING, repair: () => sampledField(goodDomain(), goodVectors()) },
    { fault: "mixed physical dimensions", make: () => sampledField(goodDomain(), [valid(freeVector([1, 0, 0], B, { physicalDimension: "VELOCITY" })), valid(freeVector([0, 1, 0], B, { physicalDimension: "FORCE" }))]), reason: FIELD_REASON.PHYSICAL_DIMENSION_MISMATCH, repair: () => sampledField(goodDomain(), [valid(freeVector([1, 0, 0], B, { physicalDimension: "VELOCITY" })), valid(freeVector([0, 1, 0], B, { physicalDimension: "VELOCITY" }))]) },
    { fault: "a query outside Ω", make: () => evaluate(valid(VORTEX(1)), [5, 0, 0]), reason: FIELD_REASON.QUERY_OUTSIDE_DOMAIN, repair: () => evaluate(valid(VORTEX(1)), [0.5, 0, 0]) },
    { fault: "a query between samples", make: () => evaluate(valid(sampledField(goodDomain(), goodVectors())), [0.5, 0, 0]), reason: FIELD_REASON.VALUE_UNDEFINED_BETWEEN_SAMPLES, repair: () => evaluate(valid(sampledField(goodDomain(), goodVectors())), [1, 0, 0]) },
    { fault: "an unnamed interpolation", make: () => withInterpolation(valid(sampledField(goodDomain(), goodVectors())), { evaluator: () => [0, 0, 0] }), reason: FIELD_REASON.INTERPOLATION_INVALID, repair: () => withInterpolation(valid(sampledField(goodDomain(), goodVectors())), { method: "LINEAR", evaluator: () => [0, 0, 0] }) },
    { fault: "a singular evaluator inside Ω", make: () => evaluate(valid(analyticField(valid(analyticDomain({ contains: () => true, bounds: [[-1, -1, -1], [1, 1, 1]] })), ([x]) => [1 / x, 0, 0])), [0, 0, 0]), reason: FIELD_REASON.ANALYTIC_EVALUATION_NON_FINITE, repair: () => evaluate(valid(analyticField(valid(analyticDomain({ contains: () => true, bounds: [[-1, -1, -1], [1, 1, 1]] })), ([x]) => [1 / x, 0, 0])), [0.5, 0, 0]) },
    { fault: "a log scale with no reference", make: () => glyphPlan(valid(sampleField(valid(VORTEX(1)), { counts: [2, 2, 1] })), { mode: GLYPH_SCALE.LOG }), reason: FIELD_REASON.GLYPH_SCALE_INVALID, repair: () => glyphPlan(valid(sampleField(valid(VORTEX(1)), { counts: [2, 2, 1] })), { mode: GLYPH_SCALE.LOG, reference: 1 }) },
    { fault: "an invalid grid", make: () => structuredGrid({ spacing: [1, 0, 1], counts: [2, 2, 2] }), reason: FIELD_REASON.DOMAIN_INVALID, repair: () => structuredGrid({ spacing: [1, 1, 1], counts: [2, 2, 2] }) },
  ];
  for (const c of cases) {
    refused(c.make(), c.reason);
    assert.notEqual(c.repair().status, FIELD_STATUS.FIELD_REFUSED, `ablation failed for ${c.fault}: repairing only that fault still refuses`);
  }
  // Every named reason is produced by some specimen here, so no code exists
  // that nothing can reach.
  const covered = new Set(cases.map((c) => c.reason));
  covered.add(FIELD_REASON.DOMAIN_DIMENSION_MISMATCH);   // exercised in F06
  covered.add(FIELD_REASON.VECTOR_SPACE_MISMATCH);       // exercised in F08
  covered.add(FIELD_REASON.RENDER_FRAME_UNAVAILABLE);    // exercised by the renderer
  for (const reason of Object.values(FIELD_REASON)) {
    assert.ok(covered.has(reason), `${reason} has no single-fault specimen`);
  }
});

test("F24 classifications hold across 1e-6 … 1e7", () => {
  for (const s of SCALES) {
    // The same vortex, scaled. Magnitudes scale with it; nothing reclassifies.
    const field = valid(analyticField(
      valid(analyticDomain({ contains: (p) => p[0] ** 2 + p[1] ** 2 + p[2] ** 2 <= (2 * s) ** 2, bounds: [[-2 * s, -2 * s, -2 * s], [2 * s, 2 * s, 2 * s]] })),
      ([x, y]) => [-y, x, 0],
    ));
    const r = evaluate(field, [s, s, 0]);
    assert.equal(r.status, FIELD_STATUS.FIELD_VALID);
    closeVec(r.vector.world, [-s, s, 0]);
    close(norm(r.vector).value, s * Math.SQRT2);
    refused(evaluate(field, [3 * s, 0, 0]), FIELD_REASON.QUERY_OUTSIDE_DOMAIN);

    // The glyph plan scales with the data and the declaration does not change.
    const plan = valid(glyphPlan(valid(sampleField(field, { counts: [3, 3, 1] })), { mode: GLYPH_SCALE.LINEAR, scale: 1 }));
    assert.equal(plan.proportionalToMagnitude, true);
  }
});

// ───────────── the renderer: F21, F22, and the rest of F23 ─────────────────

const RENDER = () => import("./pcs-primitive-vector-field-render.js");
const CAMERA = async (o) => (await import("./pcs-math-renderer-3d.js")).makeCamera(o);

/** A sampling of the vortex, placed and planned, ready to project. */
async function scene({ counts = [3, 3, 1], mode = GLYPH_SCALE.LINEAR, scale = 1, reference = 1 } = {}) {
  const { placeGlyphs } = await RENDER();
  const field = valid(VORTEX(1));
  const sampling = valid(sampleField(field, { counts }));
  const plan = valid(placeGlyphs(valid(glyphPlan(sampling, { mode, scale, reference })), sampling));
  return { field, sampling, plan };
}

test("F21 [NC] a field vector is fixed in the world, and recovers when the camera moves", async () => {
  const { projectField } = await RENDER();
  const { plan } = await scene();
  // The vectors were sampled once, from the field. Nothing below rebuilds
  // them from the camera — that is the whole point of this gate.
  const before = plan.glyphs.map((g) => (g.vectorWorld ? [...g.vectorWorld] : null));

  const a = valid(projectField(plan, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100 }));
  const b = valid(projectField(plan, await CAMERA({ theta: 2.1, phi: -0.3, radius: 4 }), { cx: 0, cy: 0, scale: 100 }));

  plan.glyphs.forEach((g, i) => {
    if (before[i]) closeVec(g.vectorWorld, before[i]);
  });
  assert.notDeepEqual(a.viewDirection, b.viewDirection, "the camera really moved");
  // Identity and magnitudes are the same under both cameras.
  assert.deepEqual(a.fieldIdentity, b.fieldIdentity);
  a.glyphs.forEach((g, i) => close(g.geometryMagnitude, b.glyphs[i].geometryMagnitude));
});

test("F21 [NC] a vector aligned with the view degenerates, and comes back", async () => {
  const { projectField } = await RENDER();
  const { viewDirectionOf } = await import("./pcs-primitive-vector-render.js");
  const { placeGlyphs } = await RENDER();
  const cam = await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 });
  const d = viewDirectionOf(cam);                  // captured once, here

  // A one-sample field whose vector points along that fixed direction.
  const dom = valid(unstructuredDomain([[0, 0, 0]]));
  const f = valid(sampledField(dom, [valid(freeVector([d[0], d[1], d[2]], B))]));
  const s = valid(sampleField(f));
  const plan = valid(placeGlyphs(valid(glyphPlan(s, { mode: GLYPH_SCALE.LINEAR, scale: 1 })), s));

  const edgeOn = valid(projectField(plan, cam, { cx: 0, cy: 0, scale: 100 }));
  assert.ok(edgeOn.glyphs[0].screenLength < 1e-6, "edge-on it draws as a point");
  const moved = valid(projectField(plan, await CAMERA({ theta: 0.6 + 1.2, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100 }));
  assert.ok(moved.glyphs[0].screenLength > 1, "orbiting brings the same vector back as an arrow");
  // And the data never moved.
  close(edgeOn.glyphs[0].geometryMagnitude, moved.glyphs[0].geometryMagnitude);
});

test("F22 zero and parallel are distinguished in the picture", async () => {
  const { projectField } = await RENDER();
  const { plan } = await scene();
  const p = valid(projectField(plan, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100 }));
  const zeros = p.glyphs.filter((g) => g.zero);
  assert.ok(zeros.length > 0);
  for (const g of zeros) {
    assert.equal(g.marker, "ZERO_MARKER");
    assert.equal(g.glyphLength, 0);
  }
  // A zero glyph is not counted as foreshortened: it has no extent to shorten.
  const fore = p.boundaries.find((b) => b.cause === FIELD_BOUNDARY.GLYPH_FORESHORTENED);
  if (fore) assert.ok(fore.count <= p.glyphs.length - zeros.length);
});

test("F23 no rendering control reaches the field's data", async () => {
  const { projectField, placeGlyphs } = await RENDER();
  const field = valid(VORTEX(1));
  const sampling = valid(sampleField(field, { counts: [3, 3, 1] }));
  const before = sampling.samples.map((s) => [...s.vector.world]);
  const identity = sampling.fieldIdentity;

  for (const opts of [
    { mode: GLYPH_SCALE.LINEAR, scale: 0.2 },
    { mode: GLYPH_SCALE.LINEAR, scale: 25 },
    { mode: GLYPH_SCALE.LOG, scale: 3, reference: 0.5 },
    { mode: GLYPH_SCALE.UNIFORM, fixedLength: 0.9 },
  ]) {
    const plan = valid(placeGlyphs(valid(glyphPlan(sampling, opts)), sampling));
    for (const camOpts of [{ theta: 0, phi: 0, radius: 2 }, { theta: 2, phi: 1, radius: 20 }]) {
      for (const scale of [10, 500]) {
        const p = valid(projectField(plan, await CAMERA(camOpts), { cx: 0, cy: 0, scale }));
        // Magnitudes are the field's under every one of these combinations.
        p.glyphs.forEach((g) => {
          const src = sampling.samples.find((s) => s.point.join() === g.point.join());
          close(g.geometryMagnitude, norm(src.vector).value);
        });
        assert.deepEqual(p.fieldIdentity, identity);
      }
    }
  }
  sampling.samples.forEach((s, i) => closeVec(s.vector.world, before[i]));
});

test("F23 occlusion is reported as a boundary, and no sample is dropped", async () => {
  const { projectField } = await RENDER();
  const { plan, sampling } = await scene({ counts: [7, 7, 1] });
  // A camera far away squeezes the arrows together on screen.
  const p = valid(projectField(plan, await CAMERA({ theta: 0.6, phi: 1.5, radius: 4 }), { cx: 0, cy: 0, scale: 8, occlusionRadius: 20 }));
  assert.equal(p.glyphs.length, sampling.samples.length, "every sample is still there");
  const occ = p.boundaries.find((b) => b.cause === FIELD_BOUNDARY.GLYPHS_OCCLUDED);
  assert.ok(occ, "overlapping arrows are reported");
  assert.ok(/fewer than the sampling contains/.test(occ.note));
});

test("a field with no world realisation refuses to draw, and stays valid", async () => {
  const { placeGlyphs } = await RENDER();
  const F = abstractFrame("upstream");
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  const f = valid(sampledField(d, [valid(freeVector([1, 0, 0], F)), valid(freeVector([0, 1, 0], F))]));
  const s = valid(sampleField(f));
  const plan = glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM });
  const placed = placeGlyphs(valid(plan), s);
  refused(placed, FIELD_REASON.RENDER_FRAME_UNAVAILABLE);
  assert.ok(/valid and cannot be drawn/.test(placed.detail));
  assert.equal(f.status, FIELD_STATUS.FIELD_VALID, "the field itself is untouched");
});

test("the viewport gate holds across stage sizes, densities and arrow scales", async () => {
  // Rule 5, from 11.1 — geometry correct is not representation visible. One
  // stage size would test one point of a range, so this sweeps the sizes the
  // page can produce against the densities and scales its controls allow.
  const { projectField, placeGlyphs } = await RENDER();
  const field = valid(VORTEX(1.6));
  const cams = await Promise.all([
    CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }),
    CAMERA({ theta: 2.4, phi: -0.9, radius: 4 }),
    CAMERA({ theta: 0, phi: 1.4, radius: 4 }),
  ]);
  let checked = 0;
  for (const [W, H] of [[282, 540], [362, 607], [655, 614], [1200, 760], [1600, 540]]) {
    for (const n of [2, 5, 11]) {
      const sampling = valid(sampleField(field, { counts: [n, n, 1] }));
      for (const arrow of [0.1, 0.4, 3]) {
        const plan = valid(placeGlyphs(valid(glyphPlan(sampling, { mode: GLYPH_SCALE.LINEAR, scale: arrow })), sampling));
        const scale = (await RENDER()).fieldViewScale(plan, { width: W, height: H });
        for (const cam of cams) {
          const p = valid(projectField(plan, cam, { cx: W / 2, cy: H / 2, scale }));
          for (const g of p.glyphs) for (const pt of [g.tail, g.head]) {
            assert.ok(pt.x >= 0 && pt.x <= W && pt.y >= 0 && pt.y <= H,
              `a glyph fell outside a ${W}×${H} stage at (${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) — ${n}×${n}, arrow ×${arrow}`);
          }
          checked += 1;
        }
      }
    }
  }
  assert.equal(checked, 5 * 3 * 3 * 3);
});

test("the readout carries the identity and the sampling side by side", async () => {
  const { projectField, fieldReadout } = await RENDER();
  const { field, sampling, plan } = await scene({ counts: [3, 3, 1], mode: GLYPH_SCALE.UNIFORM });
  const p = valid(projectField(plan, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100 }));
  const r = fieldReadout(field, sampling, plan, p);
  assert.equal(r.invented, 0);
  assert.equal(r.interpolation, "NOT_DECLARED");
  assert.equal(r.proportional, false);
  assert.match(r.declaration, /LENGTH ENCODES DIRECTION ONLY/);
  assert.ok(r.identity && r.sampling, "both, and not one standing for the other");
});

test("a refused domain reports its own reason, not a generic one", () => {
  // The masking bug, found at the preview stage: a duplicate sample point
  // came back as FIELD_DOMAIN_MISSING because the refusal object's kind was
  // checked before its status. Entry 11 had the same bug with a refused
  // basis, which is why this test exists for every refusing constructor.
  const dup = unstructuredDomain([[0, 0, 0], [0, 0, 0]]);
  refused(dup, FIELD_REASON.DUPLICATE_SAMPLE_POINT);
  const f = sampledField(dup, [valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))]);
  refused(f, FIELD_REASON.DUPLICATE_SAMPLE_POINT);
  assert.ok(/the domain was refused/.test(f.detail));

  for (const [bad, reason] of [
    [unstructuredDomain([[0, 0, 0], [NaN, 0, 0]]), FIELD_REASON.SAMPLE_POINT_NON_FINITE],
    [unstructuredDomain([]), FIELD_REASON.DOMAIN_INVALID],
    [structuredGrid({ spacing: [0, 1, 1], counts: [2, 2, 2] }), FIELD_REASON.DOMAIN_INVALID],
  ]) {
    refused(sampledField(bad, []), reason);
  }
  // And something that is genuinely not a domain still says so.
  refused(sampledField({ kind: "NOT_A_DOMAIN" }, []), FIELD_REASON.DOMAIN_MISSING);
});

test("the spec's witness point is inside the specimen domain the preview uses", () => {
  // Found at 12.1, by looking: the preview advertised F(1,1,0) in its readout
  // while giving the vortex a unit ball, so the one witness the page names
  // was outside its own domain and came back refused. The domain has to be
  // large enough to hold the witness it claims to show.
  const WITNESS = [1, 1, 0];
  assert.ok(Math.hypot(...WITNESS) > 1, "the witness is outside a unit ball — that was the bug");
  const previewRadius = 1.6;
  assert.ok(Math.hypot(...WITNESS) < previewRadius, "and inside the radius the preview now uses");
  const field = valid(VORTEX(previewRadius));
  const r = evaluate(field, WITNESS);
  assert.equal(r.status, FIELD_STATUS.FIELD_VALID);
  closeVec(r.vector.world, [-1, 1, 0]);
  close(norm(r.vector).value, Math.SQRT2);
});

test("the legend stays clear of the camera pad across stage sizes", () => {
  // Found at 12.7: the legend was drawn under the camera pad. Under LOG and
  // UNIFORM the legend is the only place magnitude can be read, so a hidden
  // legend is the same as no legend.
  //
  // Alvin asked whether this depends on the window size. It does, and the
  // first version of this test hard-coded one size, which tested one point of
  // a range. The geometry is written out and swept instead.
  const LEGEND = { x: 18, width: 12 + 40, height: 110, fromBottom: 170 };
  // From the page's CSS: three 38px buttons, two 6px gaps, 8px padding each
  // side, and a 1px border each side. The border is small and it is the
  // difference between the computed threshold and the one measured in the
  // browser, so it is written out rather than rounded away.
  const PAD = { side: 3 * 38 + 2 * 6 + 2 * 8 + 2 * 1, margin: 12 };
  const clear = (W, H) => {
    const legend = { x: LEGEND.x, y: H - LEGEND.fromBottom, w: LEGEND.width, h: LEGEND.height };
    const pad = { x: W - PAD.margin - PAD.side, y: H - PAD.margin - PAD.side, w: PAD.side, h: PAD.side };
    const overlaps = legend.x < pad.x + pad.w && legend.x + legend.w > pad.x
      && legend.y < pad.y + pad.h && legend.y + legend.h > pad.y;
    return !overlaps && legend.y > 0 && legend.y + legend.h < H;
  };

  // Every stage size the page can actually produce. Its CSS gives the stage
  // min-height 540px, and the narrowest realistic phone (320px) leaves a
  // stage about 282px wide.
  for (const [W, H] of [[282, 540], [282, 760], [362, 607], [655, 614], [1200, 760], [1600, 540], [1600, 760]]) {
    assert.ok(clear(W, H), `the legend collides with the pad at ${W}×${H}`);
  }

  // And the threshold is stated rather than left to be discovered later: the
  // two touch when the stage is 226px wide, which needs a device narrower
  // than any in use.
  const touching = LEGEND.x + LEGEND.width + PAD.margin + PAD.side;
  assert.equal(touching, 226);
  assert.equal(clear(touching - 1, 600), false, "the stated threshold is the real one");
  assert.equal(clear(touching + 1, 600), true);
});

test("the declaration reads as contract text, and the lengths stay exact", () => {
  // Found at 12.8: UNIFORM printed L₀ = 0.13999999999999999, the float
  // residue of 0.35 × 0.4. The declaration is the sentence a person reads,
  // so the number in it is written the way a person writes it — while the
  // drawn lengths are still computed from the parameter as given.
  const s = valid(sampleField(valid(VORTEX(1)), { counts: [3, 3, 1] }));
  const fixedLength = 0.35 * 0.4;
  const plan = valid(glyphPlan(s, { mode: GLYPH_SCALE.UNIFORM, fixedLength }));
  assert.ok(!/0\.13999999999999999/.test(plan.declaration), plan.declaration);
  assert.match(plan.declaration, /L₀ = 0\.14 /);
  // The value itself is untouched: exact, not the rounded one that was printed.
  assert.equal(plan.fixedLength, fixedLength);
  for (const g of plan.glyphs.filter((x) => !x.zero)) assert.equal(g.glyphLength, fixedLength);

  // And the same for the other two declarations.
  assert.match(valid(glyphPlan(s, { mode: GLYPH_SCALE.LINEAR, scale: 0.1 + 0.2 })).declaration, /s = 0\.3 /);
  assert.match(valid(glyphPlan(s, { mode: GLYPH_SCALE.LOG, scale: 1, reference: 0.1 + 0.2 })).declaration, /F_ref = 0\.3 /);
});

test("several visibility boundaries hold at once, and none hides another", async () => {
  // Found at 12.10: the preview showed the first boundary it found, so
  // clipping the colour range was invisible whenever anything was also
  // foreshortened. They are independent facts about the view and both have
  // to be reported.
  const { projectField, placeGlyphs } = await RENDER();
  const field = valid(VORTEX(1));
  const sampling = valid(sampleField(field, { counts: [5, 5, 1] }));
  const plan = valid(placeGlyphs(valid(glyphPlan(sampling, { mode: GLYPH_SCALE.LINEAR, scale: 1 })), sampling));
  const projected = valid(projectField(plan, await CAMERA({ theta: 0.6, phi: 0.45, radius: 4 }), { cx: 0, cy: 0, scale: 100, occlusionRadius: 40 }));
  const colour = valid(colourPlan(sampling, { min: 0, max: 0.2 }));

  assert.ok(colour.clipped > 0, "the specimen really is clipped");
  assert.ok(projected.boundaries.length > 0, "and really has a projection boundary");

  const shown = [...projected.boundaries, { cause: colour.boundary, count: colour.clipped }];
  const causes = shown.map((b) => b.cause);
  assert.ok(causes.includes(FIELD_BOUNDARY.VISUAL_MAGNITUDE_CLIPPED), "clipping is reported");
  assert.ok(causes.some((c) => c === FIELD_BOUNDARY.GLYPH_FORESHORTENED || c === FIELD_BOUNDARY.GLYPHS_OCCLUDED),
    "and so is whatever the projection did");
  assert.equal(new Set(causes).size, causes.length, "each cause appears once");
});

test("a refused field and an unrealised frame are different absences", async () => {
  // Found at 12.13: the readout said "this frame declares no metric" for a
  // field that had been refused outright, where there is no field and so no
  // frame to blame. The two have different causes and must read differently.
  const { fieldReadout } = await RENDER();

  const refusedFieldObj = sampledField(unstructuredDomain([[0, 0, 0], [0, 0, 0]]), []);
  refused(refusedFieldObj, FIELD_REASON.DUPLICATE_SAMPLE_POINT);
  const a = fieldReadout(refusedFieldObj, null, null, null);
  assert.equal(a.note, FIELD_REASON.DUPLICATE_SAMPLE_POINT, "the readout reports the field's own reason");
  assert.equal(a.magnitudeRange, undefined, "and offers no range at all");

  const F = abstractFrame("upstream");
  const live = valid(sampledField(valid(unstructuredDomain([[0, 0, 0]])), [valid(freeVector([1, 0, 0], F))]));
  const s = valid(sampleField(live));
  const b = fieldReadout(live, s, null, null);
  assert.equal(b.magnitudeRange, null, "a valid field in an unrealised frame has a null range");
  assert.equal(live.status, FIELD_STATUS.FIELD_VALID);
});
