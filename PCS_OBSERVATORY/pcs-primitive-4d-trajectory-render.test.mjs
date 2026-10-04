/**
 * Entry 19 — the renderer.
 *
 * The strokes are the whole of this file. Three claims, three shapes, and a
 * reader with the captions covered told them apart — so the tests here assert
 * that the shape follows the admission and never the convenience.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { coordinate, pointState4D, SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";
import { declaredMetric, SIGNATURE, PROVENANCE } from "./pcs-primitive-4d-vector.js";
import {
  trajectorySample, trajectory4D, PROGRESSION, CONTINUITY, TRAJECTORY_4D_STATUS,
} from "./pcs-primitive-4d-trajectory.js";
import {
  PATH_STROKE, pathModel, projectedPolyline, trajectoryReadout,
  gateStripModel, GATE_SEQUENCE,
} from "./pcs-primitive-4d-trajectory-render.js";

const state = (v) => pointState4D({
  stateId: `S${v.join("_")}`,
  coordinates: v.map((n, i) => coordinate({ index: i + 1, value: n })),
});
const sample = (v, p, par = null) => trajectorySample({ state: state(v), position: p, parameter: par });
const ordered = (rows, extra = {}) => trajectory4D({
  samples: rows.map((r, i) => sample(r.v, i, r.p ?? null)),
  progression: PROGRESSION.ORIENTED,
  progressionEvidence: "the source writes X1 → X2 → X3",
  trajectoryhood: { stated: true },
  ...extra,
});
const P123 = Object.freeze({ name: "P123", shows: [1, 2, 3], hides: 4 });
const cam = makeCamera({});
const view = Object.freeze({ cx: 160, cy: 110, scale: 70 });
const headingOf = (lines, h) => (lines.find((l) => l[0] === h) || [])[1];

// ---------------------------------------------------------------------------
// The three strokes
// ---------------------------------------------------------------------------

test("each stroke follows its admission, and no two claims share one", () => {
  const pts = [{ v: [0, 0, 0, 0] }, { v: [1, 2, 0, 0] }, { v: [2, 1, 1, 0] }];

  const sampled = ordered(pts);
  assert.equal(pathModel(sampled).stroke, PATH_STROKE.BROKEN);

  const sourceCurve = ordered(pts, { continuity: CONTINUITY.SOURCE_CONTINUOUS });
  assert.equal(pathModel(sourceCurve).stroke, PATH_STROKE.SOLID);

  const pcs = pathModel(sampled, { pcsInterpolation: { method: "LINEAR" } });
  assert.equal(pcs.stroke, PATH_STROKE.DASHED);
  assert.equal(pcs.provenance, PROVENANCE.PCS_REPRESENTATION);

  const unordered = trajectory4D({ samples: pts.map((r, i) => sample(r.v, i)), progression: PROGRESSION.NONE });
  assert.equal(pathModel(unordered).stroke, PATH_STROKE.NONE);

  // Four admissions, four strokes. Had any two collided, the covered-text test
  // would have been passed by a picture that says less than it appears to.
  const strokes = new Set([
    pathModel(sampled).stroke, pathModel(sourceCurve).stroke,
    pcs.stroke, pathModel(unordered).stroke,
  ]);
  assert.equal(strokes.size, 4);
});

test("an adjacency mark stops short of both states and spans nothing", () => {
  const sampled = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const m = pathModel(sampled);
  assert.equal(m.stroke, PATH_STROKE.BROKEN);
  assert.ok(m.spanFraction > 0 && m.spanFraction < 0.5,
    "two stubs at this fraction cannot meet in the middle");

  // A path that was admitted spans the whole gap, which is the difference.
  assert.equal(pathModel(sampled, { pcsInterpolation: { method: "LINEAR" } }).spanFraction, 1);
});

test("an interpolation that will not name its method gets no stroke", () => {
  const sampled = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  assert.equal(pathModel(sampled, { pcsInterpolation: {} }).stroke, PATH_STROKE.BROKEN);
  assert.equal(pathModel(sampled, { pcsInterpolation: { method: "SPLINE" } }).stroke, PATH_STROKE.DASHED);
});

// ---------------------------------------------------------------------------
// The gate strip, shared with entry 18
// ---------------------------------------------------------------------------

test("the gate strip gives one state one glyph, in both entries", () => {
  const refused = trajectory4D({
    samples: [sample([1, 0, 0, 0], 0), sample([2, 0, 0, 0], 1)],
    progression: PROGRESSION.NONE,
  });
  const strip = gateStripModel(refused);
  assert.equal(strip.marks.length, GATE_SEQUENCE.length);
  assert.equal(strip.marks[0].state, "STOPPED");
  for (const m of strip.marks.slice(1)) assert.equal(m.state, "NOT_REACHED");

  const valid = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]);
  const ok = gateStripModel(valid);
  // Passed is passed everywhere: the schematic drew this state as a letter in
  // one row and a tick in another, and one implementation is what stops that.
  assert.deepEqual(ok.marks.map((m) => m.state),
    ["PASSED", "PASSED", "PASSED", "PASSED", "NOT_REACHED"]);
  assert.equal(ok.geometryAdmitted, true);
  assert.equal(new Set(ok.marks.filter((m) => m.state === "PASSED").map((m) => m.state)).size, 1);
});

// ---------------------------------------------------------------------------
// The readout
// ---------------------------------------------------------------------------

test("the readout says whose path it is, every time", () => {
  const pts = [{ v: [0, 0, 0, 0] }, { v: [1, 2, 0, 3] }];
  assert.match(headingOf(trajectoryReadout(ordered(pts), P123), "PATH"), /adjacency only/);
  assert.match(headingOf(trajectoryReadout(ordered(pts, { continuity: CONTINUITY.SOURCE_CONTINUOUS }), P123), "PATH"),
    /the source gives a continuous curve/);
  assert.match(headingOf(trajectoryReadout(ordered(pts), P123, { pcsInterpolation: { method: "LINEAR" } }), "PATH"),
    /PCS interpolation · LINEAR/);
});

test("the readout refuses a direction the source did not state", () => {
  const adjacent = trajectory4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 0], 1)],
    progression: PROGRESSION.ADJACENCY, trajectoryhood: { stated: true },
  });
  assert.match(headingOf(trajectoryReadout(adjacent, P123), "DIRECTION"), /NOT STATED/);
  assert.match(headingOf(trajectoryReadout(ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 0] }]), P123), "DIRECTION"),
    /stated by the source/);
});

test("a flattened view says the source did not stand still", () => {
  // Moves only in q4. Under P123 the whole curve is one point, and a reader
  // who sees one point must not conclude the source never moved.
  const hiddenOnly = ordered([{ v: [1, 1, 1, 0] }, { v: [1, 1, 1, 4] }, { v: [1, 1, 1, 9] }]);
  const poly = projectedPolyline(hiddenOnly, P123, cam, view);
  const lines = trajectoryReadout(hiddenOnly, P123, { polyline: poly });
  assert.match(headingOf(lines, "PROJECTION"), /lands on one point/);
  assert.match(headingOf(lines, "THE SOURCE"), /did not stand still/);

  // Doesn't fire: a curve that really is constant says so instead.
  const constant = ordered([{ v: [2, 2, 2, 2] }, { v: [2, 2, 2, 2] }]);
  const cl = trajectoryReadout(constant, P123, { polyline: projectedPolyline(constant, P123, cam, view) });
  assert.match(headingOf(cl, "THE SOURCE"), /is constant/);
  assert.equal(headingOf(cl, "PROJECTION"), undefined);
});

test("no metric, no arc-length claim in the readout", () => {
  const pts = [{ v: [0, 0, 0, 0] }, { v: [3, 4, 0, 0] }];
  const silent = trajectoryReadout(ordered(pts), P123);
  assert.equal(headingOf(silent, "METRIC"), "NOT ESTABLISHED");
  assert.equal(headingOf(silent, "ARC LENGTH"), "NOT CLAIMED");

  const g = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const mixed = trajectoryReadout(
    ordered([{ v: [0, 0, 0, 0] }, { v: [0, 3, 0, 0] }, { v: [5, 3, 0, 0] }], { metric: g }), P123);
  assert.match(headingOf(mixed, "SEGMENTS"), /different signs · no single class/);
});

test("a worldline without a metric keeps its name in the readout and loses only the classification", () => {
  const w = ordered([{ v: [0, 0, 0, 0] }, { v: [1, 0, 0, 1] }], {
    worldlineClaim: { spacetimeSemanticsStated: true, temporalCoordinate: 1 },
  });
  assert.match(headingOf(trajectoryReadout(w, P123), "WORLDLINE"),
    /established · no metric, so no causal classification/);
});

test("the hidden coordinate is a readout line and never an axis", () => {
  const lines = trajectoryReadout(ordered([{ v: [1, 2, 3, 4] }, { v: [2, 3, 4, 5] }]), P123);
  assert.match(headingOf(lines, "HIDDEN COORDINATE"), /q4 · not shown on an axis/);
  assert.equal(headingOf(lines, "MARK LENGTHS"), "DISPLAY SCALE ONLY");
});

// ---------------------------------------------------------------------------
// Projection
// ---------------------------------------------------------------------------

test("the polyline keeps the hidden value beside every projected point", () => {
  const t = ordered([{ v: [1, 1, 1, 0] }, { v: [1, 1, 1, 9] }]);
  const poly = projectedPolyline(t, P123, cam, view);
  assert.equal(poly.hides, 4);
  assert.deepEqual(poly.points.map((p) => p.hidden), [0, 9]);
  // The two states project to one place and are not moved apart.
  assert.ok(Math.hypot(poly.points[0].at.x - poly.points[1].at.x,
                       poly.points[0].at.y - poly.points[1].at.y) < 1e-9);
});
