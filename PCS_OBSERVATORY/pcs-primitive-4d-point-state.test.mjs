/**
 * pcs-primitive-4d-point-state.test.mjs — entry 17's gates that a machine can run.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-4d-point-state-design-notes.md, §53–57). This file covers
 * 17.1–17.42. The renderer's share comes later, and 17.43–17.50 are Alvin's —
 * the spec says in as many words that automated tests do not substitute for
 * them, and nothing here pretends otherwise.
 *
 * The canonical witnesses of §51, all hand-computable:
 *
 *   17.1  X = (1,2,3,4) ∈ R⁴          generic; no coordinate means anything yet
 *   17.2  (10,20,30,5) m,m,m,s        SPACE³ + TIME
 *   17.3  (10,20,30,0.4)              SPACE³ + PARAMETER — never TIME
 *   17.4  (10,20,30,0.4)              fourth role UNKNOWN, and it stays UNKNOWN
 *   17.5  X=(1,2,3,4), Y=(1,2,3,9)    same P₁₂₃ projection, two source states
 *   17.6  P₁₂₃ vs P₁₂₄                one state, two representations
 *   17.7  (1m, 2m, 3m, 300K)          four coordinates, not Euclidean R⁴
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  POINT_STATE_4D_SPEC, STATE_STATUS, STATE_REASON, SEMANTIC_ROLE, PROVENANCE,
  SPACE_CLASS, COMPLETENESS, PROJECTION_TYPE, ENCODING_CHANNEL, MISSING,
  coordinate, pointState4D, sameSourceState, sameCoordinates,
  euclideanMetric, distance, selectCoordinates, linearProjection, project,
  projectionCollision, encodeCoordinate, buildability, informationLoss,
  representationChain, displayScale,
} from "./pcs-primitive-4d-point-state.js";

const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, STATE_STATUS.STATE_REFUSED, `expected a refusal, got ${x.status} (${x.reason ?? ""})`);
  assert.equal(x.reason, reason, `wrong reason: ${x.detail ?? ""}`);
};
const valid = (x) => {
  assert.ok(x && x.status === STATE_STATUS.STATE_VALID,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};

/** Four coordinates from plain values, with optional per-coordinate overrides. */
const coords = (values, over = {}) => values.map((v, i) => valid(coordinate({
  index: i + 1, value: v, ...(over[i + 1] ?? {}),
})));

const state = (stateId, values, over = {}, opts = {}) => pointState4D({
  stateId, coordinates: coords(values, over), frame: "SOURCE", ...opts,
});

/** §51.1 — a generic Euclidean point, all four coordinates in one unit. */
const generic = () => state("X", [1, 2, 3, 4],
  { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } },
  { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT, metric: euclideanMetric({ unit: "m" }) });

/** §51.2 — space, space, space, time. */
const spacetime = () => state("event", [10, 20, 30, 5], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "x" },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "y" },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "z" },
  4: { unit: "s", semanticRole: SEMANTIC_ROLE.TIME, symbol: "t" },
});

/** §51.3 — the fourth coordinate is a parameter, and never time. */
const parametric = () => state("param", [10, 20, 30, 0.4], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  4: { semanticRole: SEMANTIC_ROLE.PARAMETER, symbol: "λ" },
});

/** §51.4 — the fourth coordinate has a value and no known meaning. */
const unknownRole = () => state("unknown", [10, 20, 30, 0.4], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
});

/** §51.7 — metres, metres, metres, kelvin. */
const heterogeneous = () => state("hetero", [1, 2, 3, 300], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  4: { unit: "K", semanticRole: SEMANTIC_ROLE.STATE_VARIABLE, symbol: "T" },
});

const P123 = valid(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], { name: "P123" }));
const P124 = valid(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 0, 1]], { name: "P124" }));

// ===========================================================================
// 17.1–17.9 — identity and semantics
// ===========================================================================

test("17.1 [NC] the four source coordinates are preserved in order", () => {
  const X = valid(generic());
  assert.deepEqual([...X.values], [1, 2, 3, 4]);
  assert.deepEqual([...X.symbols], ["q1", "q2", "q3", "q4"]);
  assert.equal(X.coordinates.length, 4);
  X.coordinates.forEach((c, i) => assert.equal(c.index, i + 1));
});

test("17.1 order is part of the representation, not a convenience", () => {
  const out = pointState4D({
    stateId: "X", frame: "SOURCE",
    coordinates: [
      valid(coordinate({ index: 2, value: 1 })), valid(coordinate({ index: 1, value: 2 })),
      valid(coordinate({ index: 3, value: 3 })), valid(coordinate({ index: 4, value: 4 })),
    ],
  });
  refused(out, STATE_REASON.COORDINATE_COUNT_MISMATCH);
  assert.match(out.detail, /order is part of the representation/);
});

test("17.1 the spec says what a 4D state is not", () => {
  assert.equal(POINT_STATE_4D_SPEC.ordinal, 17);
  assert.equal(POINT_STATE_4D_SPEC.represents, null);
  for (const w of ["Spacetime Event", "Tesseract", "4D Vector", "Trajectory", "Field", "Euclidean R4 Point"]) {
    assert.ok(POINT_STATE_4D_SPEC.is_not.includes(w), w);
  }
  for (const w of ["time_as_fourth_coordinate", "euclidean_metric", "lossless_3d_projection"]) {
    assert.ok(POINT_STATE_4D_SPEC.does_not_imply.includes(w), w);
  }
});

test("17.3 [NC] the fourth coordinate is not TIME by default", () => {
  const X = valid(generic());
  assert.equal(X.semanticRoles[3], SEMANTIC_ROLE.UNKNOWN);
  assert.equal(X.timeCoordinateIndex, null);
  // Even a coordinate named t buys nothing without a declaration.
  const named = valid(state("named", [1, 2, 3, 4], { 4: { symbol: "t" } }));
  assert.equal(named.semanticRoles[3], SEMANTIC_ROLE.UNKNOWN);
  assert.equal(named.timeCoordinateIndex, null);
});

test("17.3 [demonstrability] declaring TIME is the only thing that establishes it", () => {
  assert.equal(valid(generic()).timeCoordinateIndex, null);
  assert.equal(valid(spacetime()).timeCoordinateIndex, 4);
  assert.equal(valid(parametric()).timeCoordinateIndex, null);
});

test("17.3 two coordinates cannot both be TIME", () => {
  refused(state("two-times", [1, 2, 3, 4], {
    3: { semanticRole: SEMANTIC_ROLE.TIME }, 4: { semanticRole: SEMANTIC_ROLE.TIME },
  }), STATE_REASON.AMBIGUOUS_TIME_COORDINATE);
});

test("17.4 [NC] an unknown role stays UNKNOWN rather than being guessed", () => {
  const X = valid(unknownRole());
  assert.equal(X.semanticRoles[3], SEMANTIC_ROLE.UNKNOWN);
  assert.equal(X.values[3], 0.4, "the value is known even though its meaning is not");
  assert.equal(X.completeness, COMPLETENESS.COMPLETE);
  assert.equal(X.timeCoordinateIndex, null);
});

test("17.5 [NC] the same coordinate count carries different semantics", () => {
  const a = valid(spacetime()), b = valid(parametric()), c = valid(heterogeneous());
  for (const s of [a, b, c]) assert.equal(s.dimensions.source_coordinate_count, 4);
  assert.notDeepEqual([...a.semanticRoles], [...b.semanticRoles]);
  assert.notDeepEqual([...b.semanticRoles], [...c.semanticRoles]);
});

test("17.6 [NC] ambient dimension and object dimension are not collapsed", () => {
  const d = valid(generic()).dimensions;
  assert.equal(d.ambient_dimension, 4);
  assert.equal(d.object_dimension, 0, "a 4D point is a point, not a four-dimensional object");
  assert.equal(d.source_coordinate_count, 4);
  assert.equal(valid(generic()).dimension, undefined, "there is no single dimension field");
});

test("17.7 [NC] a heterogeneous state is not a Euclidean R4 point", () => {
  const h = valid(heterogeneous());
  assert.equal(h.spaceClass, SPACE_CLASS.FOUR_COORDINATE_STATE);
  assert.equal(h.homogeneousUnits, false);
  // And the stronger claim is refused for exactly that reason.
  refused(state("hetero-claimed", [1, 2, 3, 300], {
    1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "K" },
  }, { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT }), STATE_REASON.UNIT_MISMATCH);
});

test("17.7 [demonstrability] one unit throughout does admit the stronger claim", () => {
  refused(state("mixed", [1, 2, 3, 300], {
    1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "K" },
  }, { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT }), STATE_REASON.UNIT_MISMATCH);
  const ok = valid(state("same", [1, 2, 3, 300], {
    1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" },
  }, { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT }));
  assert.equal(ok.spaceClass, SPACE_CLASS.EUCLIDEAN_R4_POINT);
});

test("17.8 [NC] four coordinates do not supply a metric", () => {
  const a = valid(state("a", [0, 0, 0, 0], { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } }));
  const b = valid(state("b", [1, 0, 0, 0], { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } }));
  refused(distance(a, b), STATE_REASON.MISSING_METRIC);
});

test("17.8 [demonstrability] a declared metric answers, and gives the hand-computed value", () => {
  const m = euclideanMetric({ unit: "m" });
  const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
  const a = valid(state("a", [0, 0, 0, 0], u, { metric: m }));
  const b = valid(state("b", [1, 2, 2, 4], u, { metric: m }));
  const d = valid(distance(a, b));
  assert.equal(d.value, 5, "√(1+4+4+16) = 5, by hand");
  assert.equal(d.metric, "EUCLIDEAN_R4");
});

test("17.8 a metric cannot rescue heterogeneous units", () => {
  const m = euclideanMetric();
  const a = valid(state("a", [0, 0, 0, 0], { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "K" } }, { metric: m }));
  const b = valid(state("b", [1, 0, 0, 300], { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "K" } }, { metric: m }));
  refused(distance(a, b), STATE_REASON.UNIT_MISMATCH);
});

test("17.9 a state is not a vector, a trajectory or a field", () => {
  const X = valid(generic());
  for (const k of ["direction", "magnitude", "tangent", "displacement", "velocity", "domain", "evaluate"]) {
    assert.equal(X[k], undefined, `a 4D state must not carry ${k}`);
  }
  assert.equal(buildability(X, "VECTOR_OPERATIONS").buildable, false);
  assert.equal(buildability(X, "VECTOR_OPERATIONS").reason, STATE_REASON.REPRESENTATION_NOT_IMPLEMENTED);
});

// ===========================================================================
// 17.10–17.17 — coordinate integrity
// ===========================================================================

test("17.10 units are preserved per coordinate", () => {
  const h = valid(heterogeneous());
  assert.deepEqual([...h.units], ["m", "m", "m", "K"]);
});

test("17.11 the frame travels with the state", () => {
  const a = valid(state("A", [1, 2, 3, 4], {}, { frame: "FRAME_A" }));
  const b = valid(state("B", [1, 2, 3, 4], {}, { frame: "FRAME_B" }));
  const cmp = sameCoordinates(a, b);
  assert.equal(cmp.known, false);
  assert.equal(cmp.reason, STATE_REASON.MISSING_FRAME_TRANSFORM);
  assert.equal(sameSourceState(a, b), false);
});

test("17.11 [demonstrability] the same tuple in one frame does compare", () => {
  const a = valid(state("A", [1, 2, 3, 4], {}, { frame: "F" }));
  const b = valid(state("B", [1, 2, 3, 4], {}, { frame: "F" }));
  const cmp = sameCoordinates(a, b);
  assert.equal(cmp.known, true);
  assert.equal(cmp.equal, true);
  // Same numbers, still two source states.
  assert.equal(sameSourceState(a, b), false);
});

test("17.12 [NC] a missing coordinate is preserved, not zero-filled", () => {
  const X = valid(state("partial", [1, 2, 3, MISSING]));
  assert.equal(X.completeness, COMPLETENESS.PARTIAL);
  assert.deepEqual([...X.missingCoordinates], [4]);
  assert.equal(X.values[3], MISSING);
  assert.notEqual(X.values[3], 0);
  assert.equal(X.coordinates[3].present, false);
});

test("17.12 incomplete is not invalid, and is still insufficient for some things", () => {
  const X = valid(state("partial", [1, 2, 3, MISSING]));
  assert.equal(X.status, STATE_STATUS.STATE_VALID, "a partial record is a faithful record");
  assert.equal(buildability(X, "COORDINATE_RECORD").buildable, true);
  const b = buildability(X, "PROJECTION_4_TO_3");
  assert.equal(b.buildable, false);
  assert.equal(b.reason, STATE_REASON.MISSING_COORDINATE);
  assert.equal(b.identityPreserved, true);
});

test("17.13 an unknown role is never promoted", () => {
  const X = valid(unknownRole());
  assert.equal(X.semanticRoles[3], SEMANTIC_ROLE.UNKNOWN);
  const b = buildability(X, "TIME_ANIMATION");
  assert.equal(b.buildable, false);
  assert.equal(b.reason, STATE_REASON.UNKNOWN_COORDINATE_ROLE);
});

test("17.14 [NC] periodicity applies only when declared", () => {
  const plain = valid(state("plain", [1, 2, 3, 0], { 4: { symbol: "θ" } }));
  assert.equal(plain.coordinates[3].periodicity, null, "a symbol named θ declares nothing");
  const declared = valid(state("declared", [1, 2, 3, 0], { 4: { symbol: "θ", periodicity: 2 * Math.PI } }));
  assert.equal(declared.coordinates[3].periodicity, 2 * Math.PI);
  refused(coordinate({ index: 4, value: 0, periodicity: 0 }), STATE_REASON.INVALID_COORDINATE);
});

test("17.15 [NC] a coordinate outside its declared domain is caught", () => {
  const domain = { min: 0, max: 1, name: "[0, 1]" };
  valid(coordinate({ index: 4, value: 0.5, domain }));
  refused(coordinate({ index: 4, value: 1.5, domain }), STATE_REASON.INVALID_COORDINATE);
  refused(coordinate({ index: 4, value: -0.1, domain }), STATE_REASON.INVALID_COORDINATE);
  // A domain given as a membership test works the same way.
  const even = { contains: (v) => Number.isInteger(v) && v % 2 === 0, name: "even integers" };
  valid(coordinate({ index: 4, value: 4, domain: even }));
  refused(coordinate({ index: 4, value: 3, domain: even }), STATE_REASON.INVALID_COORDINATE);
});

test("17.15 a domain must actually declare itself", () => {
  refused(coordinate({ index: 1, value: 0, domain: {} }), STATE_REASON.INVALID_COORDINATE);
  refused(coordinate({ index: 1, value: 0, domain: { min: 1, max: 0 } }), STATE_REASON.INVALID_COORDINATE);
});

test("17.17 [NC] display scaling never overwrites the source value", () => {
  const X = valid(generic());
  const s = valid(displayScale(X, 4, 1e6));
  assert.equal(s.sourceValue, 4);
  assert.equal(s.displayedValue, 4e6);
  assert.equal(s.replacesSourceValue, false);
  assert.equal(s.provenance, PROVENANCE.PCS_REPRESENTATION);
  assert.equal(X.values[3], 4, "the state is unchanged");
  refused(displayScale(X, 4, 0), STATE_REASON.INVALID_COORDINATE);
});

// ===========================================================================
// 17.18–17.26 — projection
// ===========================================================================

test("17.19 [NC] the selected coordinates are recorded, and so is the hidden one", () => {
  const X = valid(generic());
  const sel = valid(selectCoordinates(X, [1, 2, 3]));
  assert.deepEqual([...sel.selected], [1, 2, 3]);
  assert.deepEqual([...sel.hidden], [4]);
  assert.deepEqual([...sel.position], [1, 2, 3]);
  assert.deepEqual(sel.axes.map((a) => a.coordinateIndex), [1, 2, 3]);
  assert.deepEqual(sel.axes.map((a) => a.displayAxis), [1, 2, 3]);
});

test("17.19 [NC] an axis carries the coordinate it actually shows", () => {
  const X = valid(generic());
  const sel = valid(selectCoordinates(X, [1, 2, 4]));
  // The third display axis holds q4, not q3. An axis labelled Z would lie.
  assert.equal(sel.axes[2].coordinateIndex, 4);
  assert.equal(sel.axes[2].symbol, "q4");
  assert.deepEqual([...sel.hidden], [3]);
  assert.deepEqual([...sel.position], [1, 2, 4]);
});

test("17.20 [NC] hidden is not absent", () => {
  const X = valid(generic());
  const sel = valid(selectCoordinates(X, [1, 2, 3]));
  assert.equal(sel.hiddenIsAbsent, false);
  assert.equal(sel.sourceIdentityPreserved, true);
  // The state still has four coordinates and still knows q4 = 4.
  assert.equal(X.coordinates.length, 4);
  assert.equal(X.values[3], 4);
  assert.equal(X.completeness, COMPLETENESS.COMPLETE);
});

test("17.20 a hidden coordinate and a missing one are different things", () => {
  const hiddenOne = valid(generic());
  const missingOne = valid(state("partial", [1, 2, 3, MISSING]));
  assert.equal(hiddenOne.completeness, COMPLETENESS.COMPLETE);
  assert.equal(missingOne.completeness, COMPLETENESS.PARTIAL);
  assert.equal(valid(selectCoordinates(hiddenOne, [1, 2, 3])).hidden[0], 4);
  // Selecting the missing one is refused rather than drawn at zero.
  refused(selectCoordinates(missingOne, [1, 2, 4]), STATE_REASON.MISSING_COORDINATE);
});

test("17.18 [NC] the projected position is not the state", () => {
  const X = valid(generic());
  const p = valid(project(X, P123));
  assert.deepEqual([...p.position], [1, 2, 3]);
  assert.deepEqual([...p.sourceValues], [1, 2, 3, 4]);
  assert.equal(p.isTheSourceState, false);
  assert.equal(p.provenance, PROVENANCE.PCS_REPRESENTATION);
});

test("17.21, 17.22 [NC] two states, one projected point, and no deduplication", () => {
  const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
  const X = valid(state("X", [1, 2, 3, 4], u));
  const Y = valid(state("Y", [1, 2, 3, 9], u));

  assert.deepEqual([...valid(project(X, P123)).position], [1, 2, 3]);
  assert.deepEqual([...valid(project(Y, P123)).position], [1, 2, 3]);

  const r = valid(projectionCollision([X, Y], P123));
  assert.equal(r.collision, true);
  assert.equal(r.sourceStateCount, 2);
  assert.equal(r.projectedPositionCount, 1);
  assert.equal(r.deduplicated, false);
  assert.equal(r.statusCode, STATE_REASON.PROJECTION_COLLISION);
  assert.deepEqual([...r.groups[0].stateIds], ["X", "Y"]);
  assert.equal(sameSourceState(X, Y), false);
});

test("17.21 [demonstrability] the same pair under P124 does not collide", () => {
  const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
  const X = valid(state("X", [1, 2, 3, 4], u));
  const Y = valid(state("Y", [1, 2, 3, 9], u));
  const collided = valid(projectionCollision([X, Y], P123));
  assert.equal(collided.collision, true);

  const apart = valid(projectionCollision([X, Y], P124));
  assert.equal(apart.collision, false);
  assert.equal(apart.projectedPositionCount, 2);
  assert.equal(apart.sourceStateCount, 2);
});

test("17.24 [NC] one state under two projections is one state", () => {
  const X = valid(generic());
  const a = valid(selectCoordinates(X, [1, 2, 3]));
  const b = valid(selectCoordinates(X, [1, 2, 4]));
  assert.notDeepEqual([...a.position], [...b.position]);
  assert.equal(a.ofState, b.ofState);
  assert.equal(X.stateId, "X");
  assert.deepEqual([...X.values], [1, 2, 3, 4], "the source values did not move");
});

test("17.23 projection metadata is preserved", () => {
  assert.equal(P123.name, "P123");
  assert.equal(P123.maxRank, 3);
  assert.equal(P123.lossless, false);
  assert.equal(valid(project(valid(generic()), P123)).projection, "P123");
});

test("17.26 [NC] an encoded coordinate is representation, not geometry", () => {
  const X = valid(generic());
  const e = valid(encodeCoordinate(X, 4, { channel: ENCODING_CHANNEL.COLOR }));
  assert.equal(e.isSpatialAxis, false);
  assert.equal(e.isSourceProperty, false);
  assert.equal(e.provenance, PROVENANCE.PCS_REPRESENTATION);
  assert.equal(e.sourceCoordinate, "q4");
  assert.match(e.note, /says nothing about the object's own colou?r/i);
});

test("17.26 animation is only offered for a coordinate declared TIME", () => {
  refused(encodeCoordinate(valid(parametric()), 4, { channel: ENCODING_CHANNEL.ANIMATION }),
    STATE_REASON.AMBIGUOUS_TIME_COORDINATE);
  const ok = valid(encodeCoordinate(valid(spacetime()), 4, { channel: ENCODING_CHANNEL.ANIMATION }));
  assert.equal(ok.semanticRole, SEMANTIC_ROLE.TIME);
});

// ===========================================================================
// 17.27–17.34 — buildability and authority
// ===========================================================================

test("17.27, 17.28 [NC] identity admitted is not every representation buildable", () => {
  const u = valid(unknownRole());
  assert.equal(u.status, STATE_STATUS.STATE_VALID);
  assert.equal(buildability(u, "COORDINATE_RECORD").buildable, true);
  assert.equal(buildability(u, "SELECT_3_OF_4").buildable, true);
  const t = buildability(u, "TIME_ANIMATION");
  assert.equal(t.buildable, false);
  assert.equal(t.reason, STATE_REASON.UNKNOWN_COORDINATE_ROLE);
  assert.equal(t.identityPreserved, true);
});

test("17.28 [demonstrability] the same request is buildable once TIME is declared", () => {
  assert.equal(buildability(valid(unknownRole()), "TIME_ANIMATION").buildable, false);
  assert.equal(buildability(valid(spacetime()), "TIME_ANIMATION").buildable, true);
});

test("17.29 metric-dependent operations need an admitted metric", () => {
  const noMetric = valid(state("a", [1, 2, 3, 4], { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } }));
  assert.equal(buildability(noMetric, "METRIC_DISTANCE").reason, STATE_REASON.MISSING_METRIC);
  assert.equal(buildability(valid(generic()), "METRIC_DISTANCE").buildable, true);
  assert.equal(buildability(valid(heterogeneous()), "METRIC_DISTANCE").reason, STATE_REASON.MISSING_METRIC);
});

test("17.30 an unsupported representation is named, not reinterpreted", () => {
  const b = buildability(valid(generic()), "TESSERACT_VIEW");
  assert.equal(b.buildable, false);
  assert.equal(b.reason, STATE_REASON.REPRESENTATION_NOT_IMPLEMENTED);
  assert.equal(b.identityPreserved, true);
});

test("17.30 [NC] Euclidean R4 geometry is refused for a four-coordinate state", () => {
  assert.equal(buildability(valid(heterogeneous()), "EUCLIDEAN_R4_GEOMETRY").buildable, false);
  assert.equal(buildability(valid(heterogeneous()), "EUCLIDEAN_R4_GEOMETRY").reason, STATE_REASON.INSUFFICIENT_EVIDENCE);
  assert.equal(buildability(valid(generic()), "EUCLIDEAN_R4_GEOMETRY").buildable, true);
});

test("17.32 MODEL_INFERENCE does not become SOURCE_STATED", () => {
  const guessed = valid(coordinate({ index: 4, value: 0.4, semanticRole: SEMANTIC_ROLE.TIME, provenance: PROVENANCE.MODEL_INFERENCE }));
  assert.equal(guessed.provenance, PROVENANCE.MODEL_INFERENCE);
  assert.notEqual(guessed.provenance, PROVENANCE.SOURCE_STATED);
  const s = valid(pointState4D({
    stateId: "guessed", frame: "SOURCE",
    coordinates: [...coords([1, 2, 3]), guessed],
  }));
  assert.equal(s.coordinates[3].provenance, PROVENANCE.MODEL_INFERENCE);
});

test("17.33 a representation never overwrites the source", () => {
  const X = valid(generic());
  const before = [...X.values];
  valid(selectCoordinates(X, [1, 2, 4]));
  valid(encodeCoordinate(X, 4, { channel: ENCODING_CHANNEL.COLOR }));
  valid(displayScale(X, 4, 1e6));
  valid(project(X, P124));
  assert.deepEqual([...X.values], before);
  assert.equal(X.stateId, "X");
});

// ===========================================================================
// 17.35–17.42 — numerical and adversarial
// ===========================================================================

test("17.35 [NC] classification and projection survive 1e-6 to 1e7", () => {
  for (const s of SCALES) {
    const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
    const X = valid(state(`X@${s}`, [1 * s, 2 * s, 3 * s, 4 * s], u, { metric: euclideanMetric({ unit: "m" }) }));
    const Y = valid(state(`Y@${s}`, [1 * s, 2 * s, 3 * s, 9 * s], u, { metric: euclideanMetric({ unit: "m" }) }));
    assert.deepEqual([...valid(project(X, P123)).position], [1 * s, 2 * s, 3 * s], `scale ${s}`);
    const r = valid(projectionCollision([X, Y], P123));
    assert.equal(r.collision, true, `scale ${s}`);
    assert.equal(r.sourceStateCount, 2, `scale ${s}`);
    // Hand-computed: the two differ by 5s in q4 alone. Compared relatively,
    // because at s = 1e-6 it is the test's own 5 * s that carries the float
    // error, not the module's answer.
    const d = valid(distance(X, Y)).value;
    assert.ok(Math.abs(d - 5 * s) <= 1e-12 * Math.max(d, 5 * s), `scale ${s}: ${d} vs ${5 * s}`);
  }
});

test("17.35 [NC] a collision at one scale does not become a merge at another", () => {
  for (const s of SCALES) {
    const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
    const X = valid(state("X", [1 * s, 2 * s, 3 * s, 4 * s], u));
    const Y = valid(state("Y", [1 * s, 2 * s, 3 * s, 9 * s], u));
    assert.equal(valid(projectionCollision([X, Y], P123)).deduplicated, false, `scale ${s}`);
    assert.equal(valid(projectionCollision([X, Y], P124)).collision, false, `scale ${s}`);
  }
});

test("17.36 [NC] a malformed projection is rejected by shape", () => {
  refused(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0]]), STATE_REASON.PROJECTION_DIMENSION_MISMATCH);
  refused(linearProjection([[1, 0, 0], [0, 1, 0], [0, 0, 1]]), STATE_REASON.PROJECTION_DIMENSION_MISMATCH);
  refused(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, NaN]]), STATE_REASON.INVALID_PROJECTION);
  valid(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]));
});

test("17.36 [NC] a refused projection reports its own fault, not a generic one", () => {
  // The mistake entries 11 and 12 each made once: checking the kind before the
  // status, so a refused sub-object was replaced by a vaguer message than the
  // one it had already produced.
  const broken = linearProjection([[1, 0, 0, 0], [0, 1, 0, 0]]);
  refused(broken, STATE_REASON.PROJECTION_DIMENSION_MISMATCH);
  const out = project(valid(generic()), broken);
  refused(out, STATE_REASON.PROJECTION_DIMENSION_MISMATCH);
  assert.match(out.detail, /3×4 matrix; this one has 2 rows/);
  assert.notEqual(out.reason, STATE_REASON.INVALID_PROJECTION);

  // Something that is not a projection at all still gets the generic reason.
  refused(project(valid(generic()), { kind: "NOT_A_PROJECTION" }), STATE_REASON.INVALID_PROJECTION);
});

test("17.39 [NC] each guard has a control and a one-defect specimen", () => {
  const base = { stateId: "control", coordinates: coords([1, 2, 3, 4]), frame: "SOURCE" };
  valid(pointState4D(base));

  refused(pointState4D({ ...base, coordinates: coords([1, 2, 3]) }), STATE_REASON.COORDINATE_COUNT_MISMATCH);
  refused(pointState4D({ ...base, coordinates: [...coords([1, 2, 3, 4]), valid(coordinate({ index: 4, value: 5 }))] }),
    STATE_REASON.COORDINATE_COUNT_MISMATCH);
  refused(pointState4D({ ...base, stateId: "  " }), STATE_REASON.INSUFFICIENT_EVIDENCE);
  refused(pointState4D({ ...base, spaceClass: "HYPERBOLIC" }), STATE_REASON.INSUFFICIENT_EVIDENCE);

  refused(coordinate({ index: 0, value: 1 }), STATE_REASON.COORDINATE_COUNT_MISMATCH);
  refused(coordinate({ index: 5, value: 1 }), STATE_REASON.COORDINATE_COUNT_MISMATCH);
  refused(coordinate({ index: 1, value: NaN }), STATE_REASON.INVALID_COORDINATE);
  refused(coordinate({ index: 1, value: Infinity }), STATE_REASON.INVALID_COORDINATE);
  refused(coordinate({ index: 1, value: "3" }), STATE_REASON.INVALID_COORDINATE);
  refused(coordinate({ index: 1, value: 1, semanticRole: "TEMPORALISH" }), STATE_REASON.UNKNOWN_COORDINATE_ROLE);
  refused(coordinate({ index: 1, value: 1, uncertainty: -1 }), STATE_REASON.INVALID_COORDINATE);

  refused(selectCoordinates(valid(generic()), [1, 2]), STATE_REASON.INVALID_PROJECTION);
  refused(selectCoordinates(valid(generic()), [1, 2, 2]), STATE_REASON.INVALID_PROJECTION);
  refused(selectCoordinates(valid(generic()), [1, 2, 5]), STATE_REASON.INVALID_PROJECTION);
});

test("17.40 [ablation] each guard is the only difference between the pair", () => {
  // The unit guard: same four numbers, same names, one unit changed.
  const same = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
  const one = { ...same, 4: { unit: "K" } };
  assert.equal(state("a", [1, 2, 3, 4], same, { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT }).status, STATE_STATUS.STATE_VALID);
  assert.equal(state("a", [1, 2, 3, 4], one, { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT }).status, STATE_STATUS.STATE_REFUSED);

  // The completeness guard: same state, one value replaced by MISSING.
  assert.equal(selectCoordinates(valid(state("c", [1, 2, 3, 4])), [1, 2, 4]).status, STATE_STATUS.STATE_VALID);
  assert.equal(selectCoordinates(valid(state("c", [1, 2, 3, MISSING])), [1, 2, 4]).status, STATE_STATUS.STATE_REFUSED);

  // The time guard: same state, one semantic role removed.
  assert.equal(buildability(valid(spacetime()), "TIME_ANIMATION").buildable, true);
  assert.equal(buildability(valid(unknownRole()), "TIME_ANIMATION").buildable, false);

  // The metric guard: same state, metric removed.
  const u = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
  const withM = valid(state("m", [1, 2, 3, 4], u, { metric: euclideanMetric() }));
  const noM = valid(state("m", [1, 2, 3, 4], u));
  assert.equal(buildability(withM, "METRIC_DISTANCE").buildable, true);
  assert.equal(buildability(noM, "METRIC_DISTANCE").buildable, false);
});

test("17.39 every status code is distinct, and fifteen of them", () => {
  const codes = Object.values(STATE_REASON);
  assert.equal(codes.length, 15);
  assert.equal(new Set(codes).size, 15);
});

// ===========================================================================
// The information-loss record, and the chain back
// ===========================================================================

test("[NC] the loss record names what was hidden", () => {
  const X = valid(generic());
  const sel = valid(selectCoordinates(X, [1, 2, 3]));
  const loss = informationLoss(X, sel);
  assert.equal(loss.sourceDimension, 4);
  assert.equal(loss.representationDimension, 3);
  assert.deepEqual([...loss.operation.retained], ["q1", "q2", "q3"]);
  assert.deepEqual([...loss.operation.hidden], ["q4"]);
  assert.equal(loss.loss.q4_not_spatially_represented, true);
  assert.equal(loss.sourceIdentityPreserved, true);
});

test("a general projection names the map rather than pretending a coordinate was hidden", () => {
  const X = valid(generic());
  const mixed = valid(linearProjection([[1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], { name: "Pmix" }));
  const loss = informationLoss(X, valid(project(X, mixed)));
  assert.equal(loss.operation.type, PROJECTION_TYPE.LINEAR_PROJECTION);
  assert.equal(loss.operation.map, "Pmix");
  assert.equal(loss.operation.hidden, null);
  assert.equal(loss.loss.generallyNotInjective, true);
});

test("[NC] the chain back from a visible point answers every question", () => {
  const X = valid(spacetime());
  const sel = valid(selectCoordinates(X, [1, 2, 3]));
  const chain = representationChain(X, sel, { camera: { theta: 0.6 }, displayScale: null });
  assert.equal(chain.sourceState, "event");
  assert.equal(chain.sourceCoordinates.length, 4);
  assert.deepEqual(chain.sourceCoordinates.map((c) => c.semanticRole),
    [SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.SPACE, SEMANTIC_ROLE.TIME]);
  assert.deepEqual([...chain.hidden], [4]);
  assert.equal(chain.loss.loss.t_not_spatially_represented, true);
  assert.ok(chain.camera, "the camera is recorded as a later step, not as the projection");
  assert.equal(chain.answerable, true);
});
