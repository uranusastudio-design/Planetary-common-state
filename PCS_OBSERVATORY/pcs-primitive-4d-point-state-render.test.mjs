/**
 * pcs-primitive-4d-point-state-render.test.mjs — entry 17's representation layer.
 *
 * The gates that live in the renderer: 17.18–17.26 as they appear on screen,
 * and the §52 adversarial list of pictures that would be wrong about a state
 * that is right. Each mark is asserted twice — once on a specimen that raises
 * it and once on one that does not — because a mark that always fires has not
 * been demonstrated either.
 *
 * 17.43–17.50 are not here and are not claimed anywhere. The spec reserves them
 * for human inspection in as many words. What this file can do is check the
 * machine-checkable half: that the readout *carries* what a human would need in
 * order to make those judgements.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  RENDER_MODE, STATE_MARK, STATE_STYLE,
  display, axisLabel, colourFor, camera3D, projectStates, compareProjections,
  drawStates, drawAxisLabels, drawCollisionBadge, stateReadout,
  projectionAndCameraDistinguished, axesAreAttributed, readoutIsTruthfullyFormatted,
} from "./pcs-primitive-4d-point-state-render.js";

import {
  STATE_STATUS, STATE_REASON, SEMANTIC_ROLE, SPACE_CLASS, ENCODING_CHANNEL, MISSING,
  coordinate, pointState4D, euclideanMetric, linearProjection,
} from "./pcs-primitive-4d-point-state.js";

const VIEW = { cx: 400, cy: 300, scale: 60 };
const CAM = camera3D({ theta: 0.6, phi: 0.45, radius: 6 });

const valid = (x) => {
  assert.ok(x && x.status === STATE_STATUS.STATE_VALID,
    `expected valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};

const coords = (values, over = {}) => values.map((v, i) => valid(coordinate({
  index: i + 1, value: v, ...(over[i + 1] ?? {}),
})));
const state = (stateId, values, over = {}, opts = {}) => valid(pointState4D({
  stateId, coordinates: coords(values, over), frame: "SOURCE", ...opts,
}));

const M4 = { 1: { unit: "m" }, 2: { unit: "m" }, 3: { unit: "m" }, 4: { unit: "m" } };
const generic = (id = "X", v = [1, 2, 3, 4]) => state(id, v, M4,
  { spaceClass: SPACE_CLASS.EUCLIDEAN_R4_POINT, metric: euclideanMetric({ unit: "m" }) });

const spacetime = () => state("event", [10, 20, 30, 5], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "x" },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "y" },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE, symbol: "z" },
  4: { unit: "s", semanticRole: SEMANTIC_ROLE.TIME, symbol: "t" },
});

/** §51.7 — metres, metres, metres, kelvin, exactly as the canonical text has it. */
const heterogeneous = () => state("hetero", [1, 2, 3, 300], {
  1: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  2: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  3: { unit: "m", semanticRole: SEMANTIC_ROLE.SPACE },
  4: { unit: "K", semanticRole: SEMANTIC_ROLE.STATE_VARIABLE, symbol: "T" },
});

const causes = (p) => p.marks.map((m) => m.cause);

// ===========================================================================
// The declared operation — no default, because a default would choose
// ===========================================================================

test("the 4D→3D step must be declared, not defaulted", () => {
  const r = projectStates([generic()], null, CAM, VIEW);
  assert.equal(r.status, STATE_STATUS.STATE_REFUSED);
  assert.equal(r.reason, STATE_REASON.INVALID_PROJECTION);
  assert.match(r.detail, /does not pick which coordinates to discard/);
});

test("a refused projection reports its own fault through the renderer too", () => {
  const broken = linearProjection([[1, 0, 0, 0], [0, 1, 0, 0]]);
  const r = projectStates([generic()], broken, CAM, VIEW);
  assert.equal(r.status, STATE_STATUS.STATE_REFUSED);
  assert.equal(r.reason, STATE_REASON.PROJECTION_DIMENSION_MISMATCH);
  assert.notEqual(r.reason, STATE_REASON.INVALID_PROJECTION);
});

test("a coordinate selection and a linear projection are both legal", () => {
  const X = generic();
  const bySelect = valid(projectStates([X], [1, 2, 3], CAM, VIEW));
  assert.equal(bySelect.operationDeclared, "COORDINATE_SELECT");
  const P = valid(linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], { name: "P123" }));
  const byMatrix = valid(projectStates([X], P, CAM, VIEW));
  assert.equal(byMatrix.operationDeclared, "LINEAR_PROJECTION");
  assert.deepEqual([...bySelect.points[0].position3], [...byMatrix.points[0].position3]);
});

// ===========================================================================
// 17.19, 17.26 — axes carry the coordinate they show
// ===========================================================================

test("17.19 [NC] axis labels name the coordinate, never X/Y/Z", () => {
  const p = valid(projectStates([spacetime()], [1, 2, 4], CAM, VIEW));
  assert.deepEqual([...p.axisLabels], ["x (SPACE, m)", "y (SPACE, m)", "t (TIME, s)"]);
  for (const l of p.axisLabels) assert.ok(!/^[XYZ]$/.test(l.trim()), l);
});

test("17.19 [NC] an axis carrying a surprising coordinate is marked", () => {
  const surprising = valid(projectStates([generic()], [1, 2, 4], CAM, VIEW));
  assert.ok(causes(surprising).includes(STATE_MARK.AXIS_LABEL_WOULD_MISLEAD));
  assert.match(surprising.marks.find((m) => m.cause === STATE_MARK.AXIS_LABEL_WOULD_MISLEAD).note,
    /display axis 3 carries q4/);

  const plain = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(plain).includes(STATE_MARK.AXIS_LABEL_WOULD_MISLEAD), false);
});

test("17.19 axisLabel says when a role is unknown rather than leaving a gap", () => {
  const p = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  for (const l of p.axisLabels) assert.match(l, /role UNKNOWN/);
});

test("17.20 [NC] the hidden coordinate is named on every picture that hides one", () => {
  const p = valid(projectStates([spacetime()], [1, 2, 3], CAM, VIEW));
  assert.ok(causes(p).includes(STATE_MARK.FOURTH_COORDINATE_NOT_SHOWN));
  const m = p.marks.find((x) => x.cause === STATE_MARK.FOURTH_COORDINATE_NOT_SHOWN);
  assert.deepEqual([...m.hidden], ["t"]);
  assert.match(m.note, /remains part of the state/);
  assert.deepEqual([...p.hidden], [4]);
});

test("17.20 [demonstrability] a linear projection hides no named coordinate", () => {
  // A map that mixes q4 into the first axis does not merely hide a symbol, and
  // the mark that names one does not fire.
  const P = valid(linearProjection([[1, 0, 0, 1], [0, 1, 0, 0], [0, 0, 1, 0]], { name: "Pmix" }));
  const p = valid(projectStates([generic()], P, CAM, VIEW));
  assert.equal(causes(p).includes(STATE_MARK.FOURTH_COORDINATE_NOT_SHOWN), false);
  assert.equal(p.hidden, null);
});

test("17.26 [NC] an encoded coordinate is marked as representation", () => {
  const p = valid(projectStates([generic()], [1, 2, 3], CAM, {
    ...VIEW, encoding: { coordinateIndex: 4, channel: ENCODING_CHANNEL.COLOR }, encodingRange: [0, 10],
  }));
  assert.ok(causes(p).includes(STATE_MARK.ENCODING_READS_AS_PROPERTY));
  assert.equal(p.encoding.isSourceProperty, false);
  assert.equal(p.encoding.isSpatialAxis, false);

  const plain = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(plain).includes(STATE_MARK.ENCODING_READS_AS_PROPERTY), false);
});

test("17.26 animating a coordinate that is not TIME is refused, not drawn", () => {
  const r = projectStates([generic()], [1, 2, 3], CAM, {
    ...VIEW, encoding: { coordinateIndex: 4, channel: ENCODING_CHANNEL.ANIMATION },
  });
  assert.equal(r.status, STATE_STATUS.STATE_REFUSED);
  assert.equal(r.reason, STATE_REASON.AMBIGUOUS_TIME_COORDINATE);
  // The same request on a state that declares TIME goes through.
  valid(projectStates([spacetime()], [1, 2, 3], CAM, {
    ...VIEW, encoding: { coordinateIndex: 4, channel: ENCODING_CHANNEL.ANIMATION },
  }));
});

// ===========================================================================
// 17.21, 17.22 — the collision, on screen
// ===========================================================================

test("17.21 [NC] two states at one screen point stay two states", () => {
  const X = generic("X", [1, 2, 3, 4]);
  const Y = generic("Y", [1, 2, 3, 9]);
  const p = valid(projectStates([X, Y], [1, 2, 3], CAM, VIEW));

  assert.ok(causes(p).includes(STATE_MARK.PROJECTION_COLLISION_ON_SCREEN));
  const m = p.marks.find((x) => x.cause === STATE_MARK.PROJECTION_COLLISION_ON_SCREEN);
  assert.equal(m.sourceStateCount, 2);
  assert.equal(m.projectedPositionCount, 1);
  assert.equal(m.deduplicated, false);

  // Both are still drawn, and both identities survive into the projection.
  assert.equal(p.points.length, 2);
  assert.deepEqual(p.points.map((q) => q.stateId), ["X", "Y"]);
  assert.deepEqual([p.points[0].at.x, p.points[0].at.y],
    [p.points[1].at.x, p.points[1].at.y], "they land on the same pixel");
  assert.equal(p.stateIdentities.length, 2);
});

test("17.21 [demonstrability] the same pair under another selection does not collide", () => {
  const X = generic("X", [1, 2, 3, 4]);
  const Y = generic("Y", [1, 2, 3, 9]);
  const collided = valid(projectStates([X, Y], [1, 2, 3], CAM, VIEW));
  assert.ok(causes(collided).includes(STATE_MARK.PROJECTION_COLLISION_ON_SCREEN));

  const apart = valid(projectStates([X, Y], [1, 2, 4], CAM, VIEW));
  assert.equal(causes(apart).includes(STATE_MARK.PROJECTION_COLLISION_ON_SCREEN), false);
  assert.notEqual(apart.points[0].at.x, apart.points[1].at.x);
});

test("17.22 the badge states both counts", () => {
  const p = valid(projectStates([generic("X", [1, 2, 3, 4]), generic("Y", [1, 2, 3, 9])], [1, 2, 3], CAM, VIEW));
  const ctx = recorder();
  assert.equal(drawCollisionBadge(ctx, p), true);
  const text = ctx.calls.find(([n]) => n === "fillText")[1];
  assert.match(text, /2 states · 1 position/);

  const apart = valid(projectStates([generic("X", [1, 2, 3, 4]), generic("Y", [1, 2, 3, 9])], [1, 2, 4], CAM, VIEW));
  const b = recorder();
  assert.equal(drawCollisionBadge(b, apart), false);
  assert.equal(b.calls.length, 0);
});

// ===========================================================================
// 17.24, 17.25 — the projection is a choice; the camera is not the projection
// ===========================================================================

test("17.24 [NC] one state under two operations: two pictures, one state", () => {
  const X = generic();
  const cmp = valid(compareProjections(X, [1, 2, 3], [1, 2, 4], CAM, VIEW));
  assert.equal(cmp.sameSourceState, true);
  assert.equal(cmp.positionsDiffer, true);
  assert.deepEqual([...cmp.left.points[0].position3], [1, 2, 3]);
  assert.deepEqual([...cmp.right.points[0].position3], [1, 2, 4]);
  assert.equal(cmp.left.stateIdentities[0].stateId, cmp.right.stateIdentities[0].stateId);
  assert.deepEqual([...X.values], [1, 2, 3, 4], "the source values did not move");
});

test("17.25 [NC] the camera is marked as downstream on every picture", () => {
  const p = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.ok(causes(p).includes(STATE_MARK.CAMERA_MISTAKEN_FOR_PROJECTION));
  const m = p.marks.find((x) => x.cause === STATE_MARK.CAMERA_MISTAKEN_FOR_PROJECTION);
  assert.equal(m.isProjection4Dto3D, false);
  assert.equal(m.cameraStage, "AFTER_4D_TO_3D");
});

test("17.25 [NC] orbiting moves the pixels and nothing else", () => {
  const X = generic();
  const a = valid(projectStates([X], [1, 2, 3], camera3D({ theta: 0, phi: 0, radius: 6 }), VIEW));
  const b = valid(projectStates([X], [1, 2, 3], camera3D({ theta: 1.2, phi: 0.8, radius: 6 }), VIEW));
  assert.notDeepEqual([a.points[0].at.x, a.points[0].at.y], [b.points[0].at.x, b.points[0].at.y]);
  // Same coordinates survived, same hidden coordinate, same identity.
  assert.deepEqual([...a.points[0].position3], [...b.points[0].position3]);
  assert.deepEqual([...a.hidden], [...b.hidden]);
  assert.deepEqual([...a.axisLabels], [...b.axisLabels]);
});

// ===========================================================================
// §52 — the adversarial list, both ways
// ===========================================================================

test("[NC] heterogeneous axes are marked, and homogeneous ones are not", () => {
  const h = valid(projectStates([heterogeneous()], [1, 2, 4], CAM, VIEW));
  assert.ok(causes(h).includes(STATE_MARK.HETEROGENEOUS_AXES_IMPLY_GEOMETRY));
  const m = h.marks.find((x) => x.cause === STATE_MARK.HETEROGENEOUS_AXES_IMPLY_GEOMETRY);
  assert.deepEqual([...m.units], ["m", "m", "K"]);
  assert.match(m.note, /must not be read off the picture/);

  const same = valid(projectStates([heterogeneous()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(same).includes(STATE_MARK.HETEROGENEOUS_AXES_IMPLY_GEOMETRY), false);
});

test("[NC] an unknown-role coordinate on a spatial axis is marked", () => {
  const unknown = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.ok(causes(unknown).includes(STATE_MARK.UNKNOWN_ROLE_ON_SPATIAL_AXIS));

  const declared = valid(projectStates([spacetime()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(declared).includes(STATE_MARK.UNKNOWN_ROLE_ON_SPATIAL_AXIS), false);
});

test("[NC] a partial state is marked, and a complete one is not", () => {
  const partial = state("partial", [1, 2, 3, MISSING], M4);
  const p = valid(projectStates([partial], [1, 2, 3], CAM, VIEW));
  assert.ok(causes(p).includes(STATE_MARK.PARTIAL_STATE_SHOWN));
  assert.match(p.marks.find((x) => x.cause === STATE_MARK.PARTIAL_STATE_SHOWN).note, /not drawn at zero/);

  const whole = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(whole).includes(STATE_MARK.PARTIAL_STATE_SHOWN), false);
});

test("a partial state cannot be drawn on an axis it is missing from", () => {
  const partial = state("partial", [1, 2, 3, MISSING], M4);
  const r = projectStates([partial], [1, 2, 4], CAM, VIEW);
  assert.equal(r.status, STATE_STATUS.STATE_REFUSED);
  assert.equal(r.reason, STATE_REASON.MISSING_COORDINATE);
});

test("[NC] display scaling is marked, and leaves the source position beside it", () => {
  const scaled = valid(projectStates([generic()], [1, 2, 3], CAM, { ...VIEW, displayScales: [1, 1, 1e3] }));
  assert.ok(causes(scaled).includes(STATE_MARK.DISPLAY_SCALE_APPLIED));
  assert.deepEqual([...scaled.points[0].sourcePosition3], [1, 2, 3]);
  assert.deepEqual([...scaled.points[0].position3], [1, 2, 3000]);

  const plain = valid(projectStates([generic()], [1, 2, 3], CAM, VIEW));
  assert.equal(causes(plain).includes(STATE_MARK.DISPLAY_SCALE_APPLIED), false);
  assert.equal(plain.points[0].sourcePosition3, null);
});

test("[NC] CLIPPED_BY_VIEWPORT fires off-stage and not on", () => {
  const off = valid(projectStates([generic("far", [1e3, 1e3, 1e3, 0])], [1, 2, 3], CAM, {
    ...VIEW, viewport: { width: 200, height: 150 },
  }));
  assert.ok(causes(off).includes(STATE_MARK.CLIPPED_BY_VIEWPORT));

  const on = valid(projectStates([generic()], [1, 2, 3], CAM, {
    ...VIEW, viewport: { width: 800, height: 600 },
  }));
  assert.equal(causes(on).includes(STATE_MARK.CLIPPED_BY_VIEWPORT), false);
});

test("every mark name is reachable across the specimens above", () => {
  const reached = new Set();
  const add = (p) => causes(p).forEach((c) => reached.add(c));

  add(valid(projectStates([generic()], [1, 2, 4], CAM, {
    ...VIEW, encoding: { coordinateIndex: 3, channel: ENCODING_CHANNEL.COLOR }, encodingRange: [0, 10],
    displayScales: [1, 1, 1e3], viewport: { width: 60, height: 40 },
  })));
  add(valid(projectStates([generic("X", [1, 2, 3, 4]), generic("Y", [1, 2, 3, 9])], [1, 2, 3], CAM, VIEW)));
  add(valid(projectStates([heterogeneous()], [1, 2, 4], CAM, VIEW)));
  add(valid(projectStates([state("partial", [1, 2, 3, MISSING], M4)], [1, 2, 3], CAM, VIEW)));

  for (const name of Object.values(STATE_MARK)) {
    assert.ok(reached.has(name), `no specimen reaches ${name}`);
  }
});

// ===========================================================================
// The readout — the machine-checkable half of the human gates
// ===========================================================================

test("[NC] 17.43/17.44 the readout carries which axes show what, and which is hidden", () => {
  const X = spacetime();
  const p = valid(projectStates([X], [1, 2, 4], CAM, VIEW));
  const r = stateReadout(X, p);
  assert.equal(axesAreAttributed(r), true);
  assert.deepEqual([...r.representation.axes], ["x (SPACE, m)", "y (SPACE, m)", "t (TIME, s)"]);
  assert.deepEqual([...r.representation.hidden], [3]);
  assert.equal(r.coordinates.length, 4, "all four are still listed");
  assert.equal(r.coordinates[2].present, true, "the hidden one is present in the state");
});

test("[demonstrability] the attribution check does reject bare axis labels", () => {
  assert.equal(axesAreAttributed({ representation: { axes: ["X", "Y", "Z"], hidden: [4] } }), false);
  assert.equal(axesAreAttributed({ representation: { axes: ["q1 (SPACE, m)"], hidden: [4] } }), true);
  assert.equal(axesAreAttributed({ representation: { axes: ["q1 (SPACE, m)"] } }), false);
});

test("[NC] 17.46 the readout keeps the 4D→3D step and the camera apart", () => {
  const X = generic();
  const r = stateReadout(X, valid(projectStates([X], [1, 2, 3], CAM, VIEW)));
  assert.equal(projectionAndCameraDistinguished(r), true);
  assert.equal(r.camera.isProjection4Dto3D, false);
  assert.equal(r.camera.stage, "AFTER_4D_TO_3D");
  assert.equal(r.representation.operation, "COORDINATE_SELECT");
});

test("[demonstrability] the check rejects a readout that merged them", () => {
  assert.equal(projectionAndCameraDistinguished({
    camera: { isProjection4Dto3D: true, stage: "IS_THE_PROJECTION" },
    representation: { operation: "COORDINATE_SELECT" },
  }), false);
});

test("[NC] 17.49 an unknown role is printed as unknown, not filled in", () => {
  const X = generic();
  const r = stateReadout(X, valid(projectStates([X], [1, 2, 3], CAM, VIEW)));
  assert.equal(r.coordinates[3].semanticRole, SEMANTIC_ROLE.UNKNOWN);
  for (const l of r.representation.axes) assert.match(l, /role UNKNOWN/);
});

test("the readout prints the three dimensions as three numbers", () => {
  const r = stateReadout(generic(), valid(projectStates([generic()], [1, 2, 3], CAM, VIEW)));
  assert.equal(r.dimensions.text, "(4, 4, 0)");
  assert.equal(r.dimensions.object_dimension, 0);
  assert.equal(r.dimension, undefined, "there is no single dimension field");
});

test("the readout carries the loss record and the chain back", () => {
  const X = spacetime();
  const r = stateReadout(X, valid(projectStates([X], [1, 2, 3], CAM, VIEW)));
  assert.equal(r.loss.sourceDimension, 4);
  assert.equal(r.loss.representationDimension, 3);
  assert.deepEqual([...r.loss.operation.hidden], ["t"]);
  assert.equal(r.chain.answerable, true);
  assert.equal(r.chain.sourceState, "event");
  assert.ok(r.chain.camera, "the camera is a recorded step, not the projection");
});

test("a refused state's readout says so instead of printing zeroes", () => {
  const bad = pointState4D({ stateId: "x", coordinates: coords([1, 2, 3]), frame: "F" });
  const r = stateReadout(bad, null);
  assert.equal(r.note, STATE_REASON.COORDINATE_COUNT_MISMATCH);
  assert.equal(r.identity, undefined);
});

test("display never prints binary floating-point litter", () => {
  assert.equal(display(0.1 + 0.04), "0.14");
  assert.equal(display(2), "2");
  assert.equal(display(NaN), "—");
  assert.equal(display(MISSING), "—");
  assert.equal(display(2.5, { unit: "m" }), "2.5 m");
  const X = generic();
  assert.equal(readoutIsTruthfullyFormatted(stateReadout(X, valid(projectStates([X], [1, 2, 3], CAM, VIEW)))), true);
  assert.equal(readoutIsTruthfullyFormatted({ a: "0.13999999999999999" }), false);
});

test("a missing coordinate prints as a dash, never as zero", () => {
  const partial = state("partial", [1, 2, 3, MISSING], M4);
  const r = stateReadout(partial, valid(projectStates([partial], [1, 2, 3], CAM, VIEW)));
  assert.equal(r.coordinates[3].value, "—");
  assert.equal(r.coordinates[3].present, false);
  assert.notEqual(r.coordinates[3].value, "0");
});

// ===========================================================================
// Drawing, against a recording context
// ===========================================================================

function recorder() {
  const calls = [];
  const rec = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls, fillStyle: null, strokeStyle: null, font: "", lineWidth: 0,
    beginPath: rec("beginPath"), arc: rec("arc"), fill: rec("fill"),
    moveTo: rec("moveTo"), lineTo: rec("lineTo"), stroke: rec("stroke"),
    fillText: rec("fillText"), save: rec("save"), restore: rec("restore"),
  };
}

test("every state is drawn, including the ones that coincide", () => {
  const p = valid(projectStates([generic("X", [1, 2, 3, 4]), generic("Y", [1, 2, 3, 9])], [1, 2, 3], CAM, VIEW));
  const ctx = recorder();
  drawStates(ctx, p);
  assert.equal(ctx.calls.filter(([n]) => n === "fill").length, 2, "two states, two marks on the canvas");
});

test("axis labels are drawn by coordinate, and none is a bare letter", () => {
  const p = valid(projectStates([spacetime()], [1, 2, 4], CAM, VIEW));
  const ctx = recorder();
  const drawn = drawAxisLabels(ctx, p, [{ x: 10, y: 10 }, { x: 20, y: 20 }, { x: 30, y: 30 }]);
  assert.equal(drawn.length, 3);
  for (const t of drawn) assert.ok(!/^[XYZ]$/.test(t.trim()), t);
  assert.deepEqual([...drawn], ["x (SPACE, m)", "y (SPACE, m)", "t (TIME, s)"]);
});

test("colourFor stays inside the ramp and invents no gradient on an empty range", () => {
  const ramp = STATE_STYLE.ramp;
  assert.equal(colourFor(-5, [0, 1], ramp), ramp[0]);
  assert.equal(colourFor(5, [0, 1], ramp), ramp[ramp.length - 1]);
  assert.equal(colourFor(0.5, [0, 0], ramp), ramp[0]);
});

test("an encoded coordinate actually reaches the fill colour", () => {
  const lo = valid(projectStates([generic("lo", [1, 2, 3, 0])], [1, 2, 3], CAM, {
    ...VIEW, encoding: { coordinateIndex: 4, channel: ENCODING_CHANNEL.COLOR }, encodingRange: [0, 10],
  }));
  const hi = valid(projectStates([generic("hi", [1, 2, 3, 10])], [1, 2, 3], CAM, {
    ...VIEW, encoding: { coordinateIndex: 4, channel: ENCODING_CHANNEL.COLOR }, encodingRange: [0, 10],
  }));
  const a = recorder(); drawStates(a, lo);
  const b = recorder(); drawStates(b, hi);
  assert.notEqual(a.fillStyle, b.fillStyle, "the encoding must be visible, not merely declared");
});
