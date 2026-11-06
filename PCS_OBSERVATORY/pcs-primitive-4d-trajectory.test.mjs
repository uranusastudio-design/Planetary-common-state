/**
 * Entry 19 — 4D Trajectory / Worldline.
 *
 * Rule 8 governs this file: every rule needs a witness that fires it and one
 * that does not. A rule with only the firing half says nothing about where
 * its edge is, and a refusal nobody has seen decline to fire is not a rule —
 * it is a habit.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { coordinate, pointState4D, SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js";
import { declaredMetric, SIGNATURE, VECTOR_4D_STATUS, PROVENANCE } from "./pcs-primitive-4d-vector.js";
import {
  TRAJECTORY_4D_SPEC, TRAJECTORY_4D_STATUS, TRAJECTORY_4D_REASON,
  TRAJECTORY_KIND, PROGRESSION, CONTINUITY, WORLDLINE, DEGENERATION,
  ADMISSION_GATE, REFUSAL_LEVEL,
  trajectorySample, trajectory4D, pathAdmission, orientationAdmission,
  tangentAt, segmentMetricQuantities, arcLength, projectTrajectory,
  projectedCrossings, degenerationOf, worldlineIdentity,
  reparameterizationRelation, attributionOf, admissionTrace, ATTRIBUTION_CLASSES,
} from "./pcs-primitive-4d-trajectory.js";

const state = (vals, roles = null) => pointState4D({
  stateId: `S${vals.join("_")}`,
  coordinates: vals.map((v, i) => coordinate({
    index: i + 1, value: v,
    semanticRole: roles ? roles[i] : SEMANTIC_ROLE.UNKNOWN,
  })),
});

const sample = (vals, position, parameter = null) =>
  trajectorySample({ state: state(vals), position, parameter });

const ordered = (rows, extra = {}) => trajectory4D({
  samples: rows.map((r, i) => sample(r.v, i, r.p ?? null)),
  progression: PROGRESSION.ORIENTED,
  progressionEvidence: "the source writes X1 → X2 → X3",
  trajectoryhood: { stated: true },
  ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Identity
// ---------------------------------------------------------------------------

test("several states are not a trajectory, and an established progression is", () => {
  // Doesn't fire: three states, no relation between them. The source is not
  // at fault for this, which is why it is SOURCE_SILENT.
  const loose = trajectory4D({
    samples: [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1), sample([3, 0, 0, 0], 2)],
    progression: PROGRESSION.NONE,
  });
  assert.equal(loose.status, TRAJECTORY_4D_STATUS.TRAJECTORY_REFUSED);
  assert.equal(loose.reason, TRAJECTORY_4D_REASON.PROGRESSION_NOT_ESTABLISHED);
  assert.equal(loose.trajectoryKind, TRAJECTORY_KIND.STATE_SET);
  assert.equal(attributionOf(loose.reason), "SOURCE_SILENT");

  // Fires: the source itself says they follow one another.
  const t = ordered([{ v: [1, 0, 0, 0] }, { v: [2, 0, 0, 0] }, { v: [3, 0, 0, 0] }]);
  assert.equal(t.status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
  assert.equal(t.trajectoryKind, TRAJECTORY_KIND.ORDERED_SEQUENCE);
});

test("reading order is not a progression: the same three states, bound or refused on evidence alone", () => {
  const rows = [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1), sample([3, 0, 0, 0], 2)];
  const silent = trajectory4D({ samples: rows, progression: PROGRESSION.NONE });
  const stated = trajectory4D({
    samples: rows, progression: PROGRESSION.ORIENTED,
    progressionEvidence: "successive states", trajectoryhood: { stated: true },
  });
  // Identical data, identical document order. Only the source's claim differs.
  assert.equal(silent.status, TRAJECTORY_4D_STATUS.TRAJECTORY_REFUSED);
  assert.equal(stated.status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
});

test("two states with a progression are a trajectory; two without are a pair", () => {
  const pair = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 1, 1, 1], 1)],
    progression: PROGRESSION.NONE,
  });
  assert.equal(pair.reason, TRAJECTORY_4D_REASON.PROGRESSION_NOT_ESTABLISHED);

  const two = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 1, 1, 1] }]);
  assert.equal(two.status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
  assert.equal(two.count, 2);

  // And one is not a progression at all.
  const one = ordered([{ v: [0, 0, 0, 0] }]);
  assert.equal(one.reason, TRAJECTORY_4D_REASON.SINGLE_SAMPLE);
});

test("the three pre-geometry refusals stop at three different gates", () => {
  const noProgression = trajectory4D({
    samples: [sample([1, 2, 3, 4], 0), sample([2, 2, 3, 4], 1)],
    progression: PROGRESSION.NONE,
  });
  const noSamples = trajectory4D({
    samples: [], progression: PROGRESSION.ORIENTED, trajectoryhood: { stated: true },
  });
  const short = trajectory4D({
    samples: [sample([1, 2, 3, 4], 0), sample([2, 2, 3, 4], 1)],
    progression: PROGRESSION.ORIENTED, trajectoryhood: { stated: true },
    declaredSampleCount: 3, sampleShortfallVerified: true,
  });

  assert.equal(admissionTrace(noProgression).passedCount, 0);
  assert.equal(admissionTrace(noSamples).passedCount, 1);
  assert.equal(admissionTrace(short).passedCount, 2);
  // Pinned so nobody flattens a gate later to save one.
  assert.notEqual(noSamples.gate, short.gate);
  assert.equal(noSamples.sampleRecord, "ABSENT");
  assert.equal(short.sampleRecord, "INCOMPLETE");
  // The incomplete record can say which slot is empty; the absent one cannot,
  // and must not be drawn as though it could.
  assert.equal(short.slots.filter((s) => s.missing).length, 1);
  assert.equal(noSamples.samples.length, 0);
});

test("a shortfall nobody verified against the source is UNATTRIBUTED, not the author's fault", () => {
  const unverified = trajectory4D({
    samples: [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1)],
    progression: PROGRESSION.ORIENTED, trajectoryhood: { stated: true },
    declaredSampleCount: 3,
  });
  assert.equal(attributionOf(unverified.reason), "UNATTRIBUTED");

  const verified = trajectory4D({
    samples: [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1)],
    progression: PROGRESSION.ORIENTED, trajectoryhood: { stated: true },
    declaredSampleCount: 3, sampleShortfallVerified: true,
  });
  assert.equal(attributionOf(verified.reason), "SOURCE_INCOMPLETE");
});

test("two incompatible orders are the source contradicting itself", () => {
  const clash = trajectory4D({
    samples: [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1)],
    progression: PROGRESSION.ORIENTED, trajectoryhood: { stated: true },
    conflictingOrders: ["X1 → X2", "X2 → X1"],
  });
  assert.equal(clash.reason, TRAJECTORY_4D_REASON.CONFLICTING_ORDER);
  assert.equal(attributionOf(clash.reason), "SOURCE_CONTRADICTION");

  const single = ordered([{ v: [1, 0, 0, 0] }, { v: [2, 0, 0, 0] }], { conflictingOrders: ["X1 → X2"] });
  assert.equal(single.status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
});

// ---------------------------------------------------------------------------
// 2 · Connecting the dots
// ---------------------------------------------------------------------------

test("ordered samples admit no path, and the three things that do", () => {
  const sampled = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const none = pathAdmission(sampled);
  assert.equal(none.admitted, false);
  assert.equal(none.reason, TRAJECTORY_4D_REASON.CONTINUITY_NOT_ESTABLISHED);
  // The adjacency the source did state survives the refusal of the path.
  assert.equal(none.adjacencyAdmitted, true);

  const continuous = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    continuity: CONTINUITY.SOURCE_CONTINUOUS,
  });
  assert.equal(pathAdmission(continuous).admitted, true);
  assert.equal(pathAdmission(continuous).layer, "TRUTH");

  const declared = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    continuity: CONTINUITY.SOURCE_DECLARED_INTERPOLATION, interpolationMethod: "LINEAR",
  });
  assert.equal(pathAdmission(declared).layer, "TRUTH");
  assert.equal(pathAdmission(declared).method, "LINEAR");

  const pcs = pathAdmission(sampled, { pcsInterpolation: { method: "LINEAR" } });
  assert.equal(pcs.admitted, true);
  assert.equal(pcs.layer, "REPRESENTATION");
  assert.equal(pcs.pathProvenance, PROVENANCE.PCS_REPRESENTATION);
});

test("an interpolation that will not name its method may not be drawn", () => {
  const sampled = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  assert.equal(pathAdmission(sampled, { pcsInterpolation: {} }).admitted, false);
  assert.equal(pathAdmission(sampled, { pcsInterpolation: { method: "SPLINE" } }).admitted, true);
});

test("refusing the interpolation does not retract the adjacency", () => {
  // Found by the renderer: an unnamed interpolation was refused and the frame
  // came back empty, although the source had stated the order. The same shape
  // as the schematic's round-2 error — told to stop drawing a path, it stopped
  // drawing — and the same answer: only the path goes.
  const sampled = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const refused = pathAdmission(sampled, { pcsInterpolation: {} });
  assert.equal(refused.admitted, false);
  assert.equal(refused.adjacencyAdmitted, true, "the stated order survives the refusal");
  assert.match(refused.note, /the stated adjacency stands/);

  // Doesn't fire: with no progression there is no adjacency to survive.
  const unordered = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 0], 1)],
    progression: PROGRESSION.NONE,
  });
  assert.equal(pathAdmission(unordered, { pcsInterpolation: {} }).adjacencyAdmitted, undefined);
});

test("a source that asks for an interpolation and names none is incomplete; two is a contradiction", () => {
  const unnamed = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    continuity: CONTINUITY.SOURCE_DECLARED_INTERPOLATION,
  });
  assert.equal(unnamed.reason, TRAJECTORY_4D_REASON.MISSING_INTERPOLATION_METHOD);
  assert.equal(attributionOf(unnamed.reason), "SOURCE_INCOMPLETE");

  const two = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    continuity: CONTINUITY.SOURCE_DECLARED_INTERPOLATION, interpolationMethod: "LINEAR",
    declaredInterpolations: ["LINEAR", "CUBIC"],
  });
  assert.equal(attributionOf(two.reason), "SOURCE_CONTRADICTION");
});

// ---------------------------------------------------------------------------
// 3 · Order is not orientation
// ---------------------------------------------------------------------------

test("an arrowhead needs orientation; adjacency alone gets a line and no head", () => {
  const adjacent = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 0], 1)],
    progression: PROGRESSION.ADJACENCY, trajectoryhood: { stated: true },
  });
  const a = orientationAdmission(adjacent);
  assert.equal(a.arrowhead, false);
  assert.equal(a.adjacencyAdmitted, true);
  assert.equal(attributionOf(a.reason), "SOURCE_SILENT");

  const o = orientationAdmission(ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]));
  assert.equal(o.arrowhead, true);
});

// ---------------------------------------------------------------------------
// 4 · Tangent
// ---------------------------------------------------------------------------

test("no parameterisation, no tangent — and the trajectory stays standing", () => {
  const t = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const refused = tangentAt(t, 0);
  assert.equal(refused.reason, TRAJECTORY_4D_REASON.MISSING_PARAMETER);
  assert.equal(refused.gate, ADMISSION_GATE.DERIVED_OPERATION);
  assert.equal(refused.level, REFUSAL_LEVEL.OPERATION);
  // The two-level refusal: geometry survives a derived operation's failure.
  assert.equal(admissionTrace(refused).geometryAdmitted, true);
  assert.equal(attributionOf(refused.reason), "SOURCE_SILENT");

  const p = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [2, 0, 0, 0], p: 1 }], { parameterName: "λ" });
  assert.equal(p.trajectoryKind, TRAJECTORY_KIND.PARAMETERIZED);
  const got = tangentAt(p, 0, { estimate: true });
  assert.equal(got.status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
  assert.deepEqual([...got.vector.values], [2, 0, 0, 0]);
});

test("a tangent is an entry-18 vector, and an estimated one says so", () => {
  const p = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [3, 0, 0, 0], p: 1 }], { parameterName: "λ" });
  const est = tangentAt(p, 0, { estimate: true });
  assert.equal(est.isEntry18Vector, true);
  assert.equal(est.vector.kind, "VECTOR_4D");
  assert.equal(est.vector.status, VECTOR_4D_STATUS.VECTOR_VALID);
  assert.equal(est.provenance, PROVENANCE.PCS_DERIVED);
  assert.match(est.note, /finite difference/);

  const exact = tangentAt(p, 0, { derivative: [3, 0, 0, 0] });
  assert.equal(exact.provenance, PROVENANCE.SOURCE_STATED);
});

test("a tangent is not a velocity unless the parameter's role carries it", () => {
  const plain = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 0, 0, 0], p: 1 }], { parameterName: "λ" });
  assert.equal(tangentAt(plain, 0, { estimate: true }).velocity, false);

  const timed = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 0, 0, 0], p: 1 }], {
    parameterName: "t",
    worldlineClaim: {
      spacetimeSemanticsStated: true, temporalCoordinate: 1, parameterRole: SEMANTIC_ROLE.TIME,
    },
  });
  assert.equal(tangentAt(timed, 0, { estimate: true }).velocity, true);
});

test("positions are not parameter values: a difference quotient refuses to divide by them", () => {
  const t = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const r = tangentAt(t, 0, { estimate: true });
  assert.equal(r.reason, TRAJECTORY_4D_REASON.MISSING_PARAMETER);
  assert.match(r.detail, /positions are not parameter values/);
});

// ---------------------------------------------------------------------------
// 5 · Metric and arc length
// ---------------------------------------------------------------------------

test("no metric, no arc length — the trajectory stands", () => {
  const t = ordered([{ v: [0, 0, 0, 0] }, { v: [3, 4, 0, 0] }]);
  const r = arcLength(t);
  assert.equal(r.reason, TRAJECTORY_4D_REASON.MISSING_METRIC);
  assert.equal(r.trajectoryStands, true);
  assert.equal(attributionOf(r.reason), "SOURCE_SILENT");

  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const m = ordered([{ v: [0, 0, 0, 0] }, { v: [3, 4, 0, 0] }], { metric: g });
  assert.equal(arcLength(m).length, 5);
});

test("an indefinite signature refuses one length and hands back the segments instead", () => {
  const g = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  // Segment 1 is spacelike-signed, segment 2 is timelike-signed under this
  // convention: one curve, two signs, and therefore no single class.
  const t = ordered([{ v: [0, 0, 0, 0] }, { v: [0, 3, 0, 0] }, { v: [5, 3, 0, 0] }], { metric: g });
  const seg = segmentMetricQuantities(t);
  assert.equal(seg.segments[0].quantity, 9);
  assert.equal(seg.segments[1].quantity, -25);
  assert.equal(seg.uniformSign, false);
  assert.match(seg.note, /no single class/);

  const r = arcLength(t);
  assert.equal(r.status, TRAJECTORY_4D_STATUS.TRAJECTORY_REFUSED);
  assert.equal(r.segments.length, 2);

  // Doesn't fire: an indefinite metric whose segments happen to agree still
  // refuses, because the refusal is about the signature and not the sample.
  const same = ordered([{ v: [0, 0, 0, 0] }, { v: [0, 3, 0, 0] }], { metric: g });
  assert.equal(segmentMetricQuantities(same).uniformSign, true);
  assert.equal(arcLength(same).status, TRAJECTORY_4D_STATUS.TRAJECTORY_REFUSED);
});

test("an arc length over samples says it is over samples", () => {
  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const r = arcLength(ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], { metric: g }));
  assert.equal(r.overSamples, true);
  assert.match(r.note, /not the length of a curve the source did not give/);
});

// ---------------------------------------------------------------------------
// 6 · Projection
// ---------------------------------------------------------------------------

test("a projected crossing is not a source self-intersection, and nothing is moved", () => {
  // Two states differing only in q4: P123 puts them at one place.
  const t = ordered([{ v: [1, 1, 1, 0] }, { v: [2, 2, 2, 0] }, { v: [1, 1, 1, 9] }]);
  const p = projectTrajectory(t, [1, 2, 3]);
  const x = projectedCrossings(t, p);
  assert.equal(x.crossings.length, 1);
  assert.equal(x.crossings[0].sourceEquality, false);
  assert.deepEqual([...x.crossings[0].hiddenValues], [0, 9]);
  assert.equal(x.geometryMoved, false);

  // Doesn't fire: under P124 the hidden coordinate is q3 and they separate.
  const p2 = projectTrajectory(t, [1, 2, 4]);
  assert.equal(projectedCrossings(t, p2).crossings.length, 0);
});

test("a crossing indicator is PCS's, never a source vertex", () => {
  const t = ordered([{ v: [1, 1, 1, 0] }, { v: [1, 1, 1, 5] }]);
  const x = projectedCrossings(t, projectTrajectory(t, [1, 2, 3]));
  assert.equal(x.crossings[0].indicatorProvenance, PROVENANCE.PCS_REPRESENTATION);
});

test("a projection showing anything but three of four coordinates is a dictionary limit", () => {
  const t = ordered([{ v: [1, 1, 1, 1] }, { v: [2, 2, 2, 2] }]);
  const bad = projectTrajectory(t, [1, 2]);
  assert.equal(attributionOf(bad.reason), "DICTIONARY_LIMIT");
  assert.equal(projectTrajectory(t, [1, 2, 3]).status, TRAJECTORY_4D_STATUS.TRAJECTORY_VALID);
});

// ---------------------------------------------------------------------------
// 7 · The five degenerations
// ---------------------------------------------------------------------------

test("a curve that projects to one point is not a constant curve", () => {
  // Moves only in q4; P123 flattens all of it.
  const t = ordered([{ v: [1, 1, 1, 0] }, { v: [1, 1, 1, 4] }, { v: [1, 1, 1, 9] }]);
  const d = degenerationOf(t, { projected: projectTrajectory(t, [1, 2, 3]) });
  assert.ok(d.degenerations.includes(DEGENERATION.PROJECTION_FULLY_COLLAPSED));
  assert.ok(!d.degenerations.includes(DEGENERATION.CONSTANT_TRAJECTORY));
  assert.equal(d.constantProjectionImpliesConstantCurve, false);

  // Doesn't fire: a genuinely constant curve is reported as constant, not as
  // a collapsed projection.
  const c = ordered([{ v: [2, 2, 2, 2] }, { v: [2, 2, 2, 2] }]);
  const dc = degenerationOf(c, { projected: projectTrajectory(c, [1, 2, 3]) });
  assert.ok(dc.degenerations.includes(DEGENERATION.CONSTANT_TRAJECTORY));
  assert.ok(!dc.degenerations.includes(DEGENERATION.PROJECTION_FULLY_COLLAPSED));
});

test("a locally collapsed projection is its own case", () => {
  const t = ordered([{ v: [0, 0, 0, 0] }, { v: [0, 0, 0, 7] }, { v: [5, 0, 0, 7] }]);
  const d = degenerationOf(t, { projected: projectTrajectory(t, [1, 2, 3]) });
  assert.ok(d.degenerations.includes(DEGENERATION.PROJECTION_LOCALLY_COLLAPSED));
});

test("a zero tangent and a null tangent are two things", () => {
  const g = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const still = ordered([{ v: [1, 1, 1, 1], p: 0 }, { v: [1, 1, 1, 1], p: 1 }], { parameterName: "λ", metric: g });
  const zero = degenerationOf(still, { tangent: tangentAt(still, 0, { estimate: true }) });
  assert.ok(zero.degenerations.includes(DEGENERATION.ZERO_TANGENT));
  assert.ok(!zero.degenerations.includes(DEGENERATION.NULL_TANGENT));

  // g(V,V) = -1 + 1 = 0 while the tangent itself is not zero.
  const nullish = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 1, 0, 0], p: 1 }], { parameterName: "λ", metric: g });
  const n = degenerationOf(nullish, { tangent: tangentAt(nullish, 0, { estimate: true }) });
  assert.ok(n.degenerations.includes(DEGENERATION.NULL_TANGENT));
  assert.ok(!n.degenerations.includes(DEGENERATION.ZERO_TANGENT));
});

// ---------------------------------------------------------------------------
// 8 · Worldline
// ---------------------------------------------------------------------------

test("a worldline needs no metric for its identity, and a metric gives no worldline", () => {
  // Fires: spacetime semantics, no metric at all.
  const w = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 1] }], {
    worldlineClaim: { spacetimeSemanticsStated: true, temporalCoordinate: 1 },
  });
  const id = worldlineIdentity(w);
  assert.equal(id.worldline, true);
  assert.equal(id.causalClassification, false);
  assert.match(id.note, /no timelike \/ null \/ spacelike/);

  // Doesn't fire: a TIME role and a metric, and no spacetime semantics. This
  // is the converse my own first rule got wrong.
  const g = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const curve = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 0, 0, 0], p: 1 }], {
    parameterName: "t", metric: g,
  });
  assert.equal(worldlineIdentity(curve).worldline, false);
  assert.equal(worldlineIdentity(curve).status, WORLDLINE.NOT_CLAIMED);
});

test("the word worldline with nothing to resolve it against is UNATTRIBUTED", () => {
  const vague = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    worldlineClaim: { spacetimeSemanticsStated: true },
  });
  const id = worldlineIdentity(vague);
  assert.equal(id.worldline, false);
  assert.equal(id.status, WORLDLINE.CLAIMED_UNRESOLVED);
  assert.equal(attributionOf(id.reason), "UNATTRIBUTED");
});

test("an established worldline with a metric may be classified", () => {
  const g = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const w = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }], {
    metric: g, worldlineClaim: { spacetimeSemanticsStated: true, temporalCoordinate: 1 },
  });
  assert.equal(worldlineIdentity(w).causalClassification, true);
});

// ---------------------------------------------------------------------------
// 9 · Reparameterisation
// ---------------------------------------------------------------------------

test("same image, different map, and orientation tracked separately", () => {
  const a = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 0, 0, 0], p: 1 }], { parameterName: "λ" });
  const b = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [1, 0, 0, 0], p: 5 }], { parameterName: "μ" });
  const r = reparameterizationRelation(a, b);
  assert.equal(r.sameImage, true);
  assert.equal(r.sameParameterization, false);
  assert.equal(r.sameOrientation, true);
  assert.match(r.note, /same curve image, different parameterised map/);

  const reversed = ordered([{ v: [1, 0, 0, 0], p: 0 }, { v: [0, 0, 0, 0], p: 1 }], { parameterName: "μ" });
  assert.equal(reparameterizationRelation(a, reversed).sameOrientation, false);

  const other = ordered([{ v: [0, 0, 0, 0], p: 0 }, { v: [9, 0, 0, 0], p: 1 }], { parameterName: "λ" });
  assert.equal(reparameterizationRelation(a, other).sameImage, false);
});

// ---------------------------------------------------------------------------
// 10 · Attribution and the entry's own statements
// ---------------------------------------------------------------------------

test("every reason is classified, and an unclassified one throws rather than blaming the source", () => {
  for (const reason of Object.values(TRAJECTORY_4D_REASON)) {
    const a = attributionOf(reason);
    assert.ok(ATTRIBUTION_CLASSES.includes(a), `${reason} → ${a}`);
  }
  assert.throws(() => attributionOf("SOMETHING_NOBODY_CLASSIFIED"),
    /classify it rather than letting it fall to the source/);
});

test("the four silences that are not defects", () => {
  for (const reason of [
    TRAJECTORY_4D_REASON.MISSING_PARAMETER,
    TRAJECTORY_4D_REASON.MISSING_METRIC,
    TRAJECTORY_4D_REASON.CONTINUITY_NOT_ESTABLISHED,
    TRAJECTORY_4D_REASON.PROGRESSION_NOT_ESTABLISHED,
  ]) {
    assert.equal(attributionOf(reason), "SOURCE_SILENT");
  }
});

test("the entry says what it is not, and records who froze it", () => {
  assert.equal(TRAJECTORY_4D_SPEC.ordinal, 19);
  // Walked on 2026-10-05 and frozen the same day, in two separate acts: he
  // said 通過 at the end of the walk and 凍結 only when asked what to do next.
  // The date is kept here so a later reader can find the walk rather than take
  // the word FROZEN on trust.
  assert.match(TRAJECTORY_4D_SPEC.version, /FROZEN/, "only Alvin freezes an entry");
  assert.equal(TRAJECTORY_4D_SPEC.frozen_on, "2026-10-05");
  for (const claim of ["motion", "causality", "time", "worldline", "metric",
                       "arc_length", "continuity_between_samples", "velocity"]) {
    assert.ok(TRAJECTORY_4D_SPEC.does_not_imply.includes(claim), `${claim} must be disclaimed`);
  }
  assert.ok(TRAJECTORY_4D_SPEC.is_not.includes("4D Vector"));
  assert.ok(TRAJECTORY_4D_SPEC.is_not.includes("an equation of motion"));
});

// ---------------------------------------------------------------------------
// 11 · The arrowhead a worldline does not get for free
// ---------------------------------------------------------------------------

/**
 * GPT's ruling of 2026-10-05, after Alvin read the schematic with its captions
 * covered and saw the worldline panel assert a direction its caption never
 * established:
 *
 *     WORLDLINE IDENTITY ⇏ PROGRESSION ORIENTATION
 *     TIME ROLE          ⇏ TIME ORIENTATION
 *
 * Refusing the arrowhead does not demote a worldline to an ordinary
 * trajectory. It refuses one mark that no evidence supports, and the identity
 * is untouched — the same shape as a metric-less worldline keeping its name
 * and losing only its causal classification.
 */
test("a worldline gets no arrowhead for being a worldline", () => {
  // Doesn't fire: "This curve is the particle's worldline in spacetime."
  // Worldline identity stands. Nothing was said about which way it runs.
  const unoriented = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 1], 1)],
    progression: PROGRESSION.ADJACENCY,
    trajectoryhood: { stated: true },
    worldlineClaim: { spacetimeSemanticsStated: true, temporalCoordinate: 1 },
  });
  assert.equal(worldlineIdentity(unoriented).worldline, true, "the identity survives");
  const a = orientationAdmission(unoriented);
  assert.equal(a.arrowhead, false, "a worldline does not imply a direction");
  assert.equal(a.adjacencyAdmitted, true, "and it is still drawn");
  assert.equal(attributionOf(a.reason), "SOURCE_SILENT", "not the author's fault");

  // Fires: "This worldline is parameterized by λ, with progression in
  // increasing λ." Now λ₁ < λ₂ is stated and the mark has evidence.
  const oriented = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0, 0), sample([1, 0, 0, 1], 1, 1)],
    progression: PROGRESSION.ORIENTED,
    progressionEvidence: "progression in increasing λ",
    trajectoryhood: { stated: true },
    parameterName: "λ",
    worldlineClaim: { spacetimeSemanticsStated: true, temporalCoordinate: 1 },
  });
  assert.equal(worldlineIdentity(oriented).worldline, true);
  assert.equal(orientationAdmission(oriented).arrowhead, true);
});

test("a TIME role does not orient anything either", () => {
  // A coordinate's role answers what it is, never which way progression runs
  // along it. The states carry a TIME role and the source orders nothing.
  const timed = trajectory4D({
    samples: [
      trajectorySample({ state: state([0, 0, 0, 0], [SEMANTIC_ROLE.TIME, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE]), position: 0 }),
      trajectorySample({ state: state([5, 0, 0, 0], [SEMANTIC_ROLE.TIME, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE]), position: 1 }),
    ],
    progression: PROGRESSION.ADJACENCY,
    trajectoryhood: { stated: true },
  });
  assert.equal(orientationAdmission(timed).arrowhead, false);
  // And a larger first coordinate is not a direction either: the reader may
  // see 0 before 5 and the source still said nothing about going that way.
  assert.equal(timed.oriented, false);
});
