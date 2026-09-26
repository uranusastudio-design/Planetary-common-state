/**
 * pcs-primitive-trajectory-render.test.mjs — entry 15's fourth layer.
 *
 * The gates that live in the renderer: T24 and T25 (nothing in T4 reaches
 * T1), T26 and T27 (every boundary and every encoding must be seen to fire
 * *and* to stop firing), and T29 (formatting is correctness).
 *
 * Rule 8 in its complete form is the shape of most of this file: each
 * boundary below is asserted twice, once on a fixed specimen that raises it
 * and once on a fixed specimen that does not.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  TRAJECTORY_BOUNDARY, RENDER_MODE, TRAJECTORY_STYLE,
  display, playbackPlan, physicalSpeedRow, colourFor, timeEncodingPlan,
  trajectoryViewScale, frameTrajectory, projectTrajectory, drawTrajectory, drawTimeLegend,
  trajectoryReadout, ratesAreDistinguishable, readoutIsTruthfullyFormatted,
} from "./pcs-primitive-trajectory-render.js";

import {
  TRAJECTORY_STATUS, DERIVATIVE_SOURCE,
  timeCoordinate, observedTrajectory, analyticTrajectory,
} from "./pcs-primitive-trajectory.js";

const T = () => timeCoordinate({ unit: "second", origin: 0 });
const CAM = { theta: 0.6, phi: 0.45, radius: 6 };
const VIEW = { cx: 400, cy: 300, scale: 120 };

const circle = (samples = 129) => analyticTrajectory({
  name: "unit-circle-rate-1",
  r: (t) => [Math.cos(t), Math.sin(t), 0],
  velocity: (t) => [-Math.sin(t), Math.cos(t), 0],
  acceleration: (t) => [-Math.cos(t), -Math.sin(t), 0],
  domain: [0, 2 * Math.PI], time: T(), frame: "WORLD", samples,
});

const straight = () => observedTrajectory({
  times: [0, 1, 3, 6],
  positions: [[0, 0, 0], [0.5, 0, 0], [1.5, 0, 0], [3, 0, 0]],
  time: T(), frame: "WORLD", instrument: "hand-written",
});

const causes = (p) => p.boundaries.map((b) => b.cause);

// ===========================================================================
// T29 — display formatting is correctness
// ===========================================================================

test("T29 display never prints binary floating-point litter", () => {
  assert.equal(display(0.1 + 0.04), "0.14");                 // not 0.13999999999999999
  assert.equal(display(1 / 3), "0.333333");
  assert.equal(display(2), "2");
  assert.equal(display(-0.5), "-0.5");
  assert.equal(display(NaN), "—");
  assert.equal(display(Infinity), "—");
});

test("T29 very large and very small numbers go to exponent form", () => {
  assert.match(display(1.2345e9), /^1\.23450e\+09$/);
  assert.match(display(3e-7), /^3\.00000e-07$/);
  assert.equal(display(1234.5), "1234.5");
});

test("T29 a unit is appended, never implied", () => {
  assert.equal(display(2.5, { unit: "m/s" }), "2.5 m/s");
  assert.equal(display(2.5), "2.5");
});

test("T29 a whole readout is checked for formatting, not just one field", () => {
  const c = circle();
  const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const r = trajectoryReadout(c, p, { playback: playbackPlan({ multiplier: 0.1 + 0.04 }), positionUnit: "m" });
  assert.equal(readoutIsTruthfullyFormatted(r), true);
});

test("T29 [demonstrability] the formatting check does reject bad text", () => {
  assert.equal(readoutIsTruthfullyFormatted({ a: "value 0.13999999999999999" }), false);
  assert.equal(readoutIsTruthfullyFormatted({ a: "value 0.14" }), true);
  assert.equal(readoutIsTruthfullyFormatted({ nested: { b: ["ok", "2.0000000000001"] } }), false);
});

// ===========================================================================
// T24 — playback is not speed
// ===========================================================================

test("T24 playback declares itself an animation rate with its own unit", () => {
  const p = playbackPlan({ multiplier: 4 });
  assert.equal(p.quantity, "ANIMATION_RATE");
  assert.equal(p.isPhysicalSpeed, false);
  assert.equal(p.label, "PLAYBACK ×4");
  assert.match(p.unit, /wall clock/);
});

test("T24 physical speed is a separate row that names its source", () => {
  const c = circle();
  const s = physicalSpeedRow(c, 0, { unit: "m/s" });
  assert.equal(s.quantity, "PHYSICAL_SPEED");
  assert.equal(s.isPlaybackRate, false);
  assert.equal(s.source, DERIVATIVE_SOURCE.ANALYTIC_VELOCITY);
  assert.equal(s.label, "SPEED 1 m/s");                      // ‖v‖ = 1, by hand
});

test("T24 [NC] changing playback leaves physical speed untouched", () => {
  const c = circle();
  const before = physicalSpeedRow(c, 1.3).value;
  for (const m of [0.25, 1, 4, 64]) {
    const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.MOVING_MARKER, markerAt: 1.3 });
    const r = trajectoryReadout(c, p, { playback: playbackPlan({ multiplier: m }), at: 1.3 });
    assert.equal(r.playback.label, `PLAYBACK ×${m}`);
    assert.equal(r.physicalSpeed.value, before);
    assert.equal(r.physicalSpeed.value, 1);                  // hand-computed
  }
});

test("T24 the two rates are distinguishable in the readout", () => {
  const c = circle();
  const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.MOVING_MARKER });
  const r = trajectoryReadout(c, p, { playback: playbackPlan({ multiplier: 4 }), positionUnit: "m" });
  assert.equal(ratesAreDistinguishable(r), true);
  assert.notEqual(r.playback.label, r.physicalSpeed.label);
  assert.notEqual(r.playback.unit, null);
  assert.equal(r.playback.isPhysicalSpeed, false);
  assert.equal(r.physicalSpeed.isPlaybackRate, false);
});

test("T24 [demonstrability] the check rejects a readout that merged them", () => {
  const merged = {
    playback: { label: "×4", quantity: "PHYSICAL_SPEED", unit: null, isPhysicalSpeed: true },
    physicalSpeed: { label: "×4", quantity: "PHYSICAL_SPEED", isPlaybackRate: false },
  };
  assert.equal(ratesAreDistinguishable(merged), false);
});

test("T24 a nonsense playback multiplier is refused, not drawn", () => {
  for (const bad of [0, -1, NaN, Infinity]) {
    assert.equal(playbackPlan({ multiplier: bad }).status, TRAJECTORY_STATUS.TRAJECTORY_REFUSED);
  }
});

test("T24 an observed trajectory reports an estimated speed, labelled as one", () => {
  const s = physicalSpeedRow(straight(), 1);
  assert.equal(s.source, DERIVATIVE_SOURCE.ESTIMATED_VELOCITY);
  assert.match(s.label, /estimated/);
  assert.equal(s.isPlaybackRate, false);
});

// ===========================================================================
// T25 — render controls do not reach the identity
// ===========================================================================

test("T25 every render mode leaves T1 and T2 alone", () => {
  const c = circle();
  const seen = new Set();
  for (const mode of Object.values(RENDER_MODE)) {
    const p = projectTrajectory(c, CAM, { ...VIEW, mode });
    assert.equal(p.status, TRAJECTORY_STATUS.TRAJECTORY_VALID, mode);
    assert.equal(p.trajectoryIdentity.trajectoryId, c.mathematical.trajectoryId);
    assert.equal(p.provenance.sourceType, c.provenance.sourceType);
    seen.add(p.mode);
  }
  assert.equal(seen.size, 6);
});

test("T25 the camera changes the picture and not the trajectory", () => {
  const c = circle();
  const a = projectTrajectory(c, { theta: 0, phi: 0, radius: 6 }, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const b = projectTrajectory(c, { theta: 1.1, phi: 0.9, radius: 6 }, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.notDeepEqual(a.screen[10], b.screen[10]);
  assert.equal(a.trajectoryIdentity.trajectoryId, b.trajectoryIdentity.trajectoryId);
  assert.deepEqual(a.encoding.range, b.encoding.range);
});

// ===========================================================================
// T26, T27 — every boundary and every encoding, both ways
// ===========================================================================

test("T26 [NC] TIME_COLLAPSED fires for a plain polyline", () => {
  const p = projectTrajectory(circle(), CAM, { ...VIEW, mode: RENDER_MODE.SPATIAL_POLYLINE });
  assert.ok(causes(p).includes(TRAJECTORY_BOUNDARY.TIME_COLLAPSED_IN_SPATIAL_VIEW));
  assert.equal(p.encoding.encodesTime, false);
  assert.match(p.encoding.declaration, /TIME COLLAPSED/);
});

test("T26 [NC] and stops firing for a time-coloured path", () => {
  const p = projectTrajectory(circle(), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(p).includes(TRAJECTORY_BOUNDARY.TIME_COLLAPSED_IN_SPATIAL_VIEW), false);
  assert.equal(p.encoding.encodesTime, true);
  assert.match(p.encoding.declaration, /TIME ENCODED/);
});

test("T27 [NC] the A/B pair the spec asks for, on one trajectory", () => {
  const c = circle();
  const A = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const Bp = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.SPATIAL_POLYLINE });

  // A: colour actually varies — early, middle and late are different bands.
  assert.equal(A.encoding.bandsReached, TRAJECTORY_STYLE.ramp.length);
  const n = A.segments.length;
  assert.notEqual(A.segments[0].colour, A.segments[Math.floor(n / 2)].colour);
  assert.notEqual(A.segments[Math.floor(n / 2)].colour, A.segments[n - 1].colour);

  // B: no colour encoding, and the collapse is stated rather than hidden.
  assert.equal(new Set(Bp.segments.map((s) => s.colour)).size, 1);
  assert.ok(causes(Bp).includes(TRAJECTORY_BOUNDARY.TIME_COLLAPSED_IN_SPATIAL_VIEW));
});

test("T27 [NC] TIME_COLOR_UNRESOLVED fires when every sample lands in one band", () => {
  // Two samples one instant apart across a ramp that has seven bands: the
  // whole trajectory occupies the ends of the range, not one band.
  const many = observedTrajectory({
    times: [0, 1, 2], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]], time: T(), frame: "WORLD",
  });
  const spread = projectTrajectory(many, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(spread).includes(TRAJECTORY_BOUNDARY.TIME_COLOR_UNRESOLVED), false);

  // A single-sample trajectory reaches exactly one band, and is marked.
  const one = observedTrajectory({ times: [0], positions: [[0, 0, 0]], time: T(), frame: "WORLD" });
  const flat = projectTrajectory(one, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(flat.encoding.bandsReached, 1);
  assert.ok(causes(flat).includes(TRAJECTORY_BOUNDARY.TIME_COLOR_UNRESOLVED));
});

test("T26 [NC] SPATIAL_SELF_INTERSECTION fires on a crossing and not on a straight run", () => {
  const fig = observedTrajectory({
    times: [0, 1, 2, 3, 4],
    positions: [[-1, -1, 0], [0, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0]],
    time: T(), frame: "WORLD",
  });
  const crossing = projectTrajectory(fig, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.ok(causes(crossing).includes(TRAJECTORY_BOUNDARY.SPATIAL_SELF_INTERSECTION));

  const clean = projectTrajectory(straight(), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(clean).includes(TRAJECTORY_BOUNDARY.SPATIAL_SELF_INTERSECTION), false);
});

test("T26 [NC] CLIPPED_BY_VIEWPORT fires on a small viewport and not on a large one", () => {
  const c = circle();
  const small = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH, viewport: { width: 200, height: 150 } });
  assert.ok(causes(small).includes(TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT));

  const big = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH, viewport: { width: 1600, height: 1200 } });
  assert.equal(causes(big).includes(TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT), false);
});

test("T26 [NC] SPARSE_SAMPLING_LINEARIZATION fires on a coarse circle and not on a fine one", () => {
  const coarse = projectTrajectory(circle(7), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.ok(causes(coarse).includes(TRAJECTORY_BOUNDARY.SPARSE_SAMPLING_LINEARIZATION));

  const fine = projectTrajectory(circle(257), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(fine).includes(TRAJECTORY_BOUNDARY.SPARSE_SAMPLING_LINEARIZATION), false);
});

test("T26 [NC] DENSE_SAMPLING_OCCLUSION fires on a dense point cloud and not on a sparse one", () => {
  const dense = projectTrajectory(circle(513), CAM, { ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, sampleRadius: 4 });
  assert.ok(causes(dense).includes(TRAJECTORY_BOUNDARY.DENSE_SAMPLING_OCCLUSION));

  const sparse = projectTrajectory(circle(33), CAM, { ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, sampleRadius: 1 });
  assert.equal(causes(sparse).includes(TRAJECTORY_BOUNDARY.DENSE_SAMPLING_OCCLUSION), false);
});

test("T26 [NC] DIRECTION_GLYPH_OCCLUSION fires on oversized arrows and not on small ones", () => {
  const big = projectTrajectory(circle(65), CAM, { ...VIEW, mode: RENDER_MODE.VELOCITY_GLYPHS, glyphScale: 40, glyphEvery: 1 });
  assert.ok(causes(big).includes(TRAJECTORY_BOUNDARY.DIRECTION_GLYPH_OCCLUSION));

  const small = projectTrajectory(circle(65), CAM, { ...VIEW, mode: RENDER_MODE.VELOCITY_GLYPHS, glyphScale: 0.05, glyphEvery: 8 });
  assert.equal(causes(small).includes(TRAJECTORY_BOUNDARY.DIRECTION_GLYPH_OCCLUSION), false);
});

test("T26 [NC] TEMPORAL_COMPRESSION fires on a lopsided time span and not on an even one", () => {
  const lopsided = observedTrajectory({
    times: [0, 1e-3, 1000], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]], time: T(), frame: "WORLD",
  });
  const squeezed = projectTrajectory(lopsided, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.ok(causes(squeezed).includes(TRAJECTORY_BOUNDARY.TEMPORAL_COMPRESSION));

  const even = projectTrajectory(straight(), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(even).includes(TRAJECTORY_BOUNDARY.TEMPORAL_COMPRESSION), false);

  // The defect this measure was rewritten for: an evenly sampled trajectory
  // always has span = (N−1) × interval, so measuring the span against the
  // shortest gap called every dense uniform sampling "compressed". More
  // samples is not compression, at any count.
  for (const n of [9, 129, 257]) {
    const uniform = projectTrajectory(circle(n), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
    assert.equal(causes(uniform).includes(TRAJECTORY_BOUNDARY.TEMPORAL_COMPRESSION), false,
      `${n} even samples were reported as temporally compressed`);
  }
});

test("T26 [NC] MARKER_OVERLAP fires on a closed loop and not on an open run", () => {
  // The circle's first and last samples are the same point.
  const loop = projectTrajectory(circle(33), CAM, { ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, markerRadius: 6 });
  assert.ok(causes(loop).includes(TRAJECTORY_BOUNDARY.MARKER_OVERLAP));

  const open = projectTrajectory(straight(), CAM, { ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, markerRadius: 1 });
  assert.equal(causes(open).includes(TRAJECTORY_BOUNDARY.MARKER_OVERLAP), false);
});

test("T26 [NC] PROJECTION_OVERLAP fires end on and stops when the camera moves", () => {
  // Four points strung along z. Looking straight down z they land on one
  // another; from the side they do not. The trajectory is the same either way.
  const line = observedTrajectory({
    times: [0, 1, 2, 3], positions: [[0, 0, -2], [0, 0, -1], [0, 0, 1], [0, 0, 2]],
    time: T(), frame: "WORLD",
  });
  const endOn = projectTrajectory(line, { theta: 0, phi: Math.PI / 2, radius: 6 }, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.ok(causes(endOn).includes(TRAJECTORY_BOUNDARY.PROJECTION_OVERLAP));

  const side = projectTrajectory(line, { theta: 0, phi: 0, radius: 6 }, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  assert.equal(causes(side).includes(TRAJECTORY_BOUNDARY.PROJECTION_OVERLAP), false);
});

test("T26 all boundaries present are reported, not just the first", () => {
  // A coarse circle in a small viewport drawn as points: several at once.
  const p = projectTrajectory(circle(7), CAM, {
    ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, viewport: { width: 200, height: 150 }, sampleRadius: 8, markerRadius: 8,
  });
  const list = causes(p);
  assert.ok(list.length >= 3, `expected several boundaries, got ${JSON.stringify(list)}`);
  assert.equal(new Set(list).size, list.length, "a boundary was reported twice");
  assert.ok(list.includes(TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT));
  assert.ok(list.includes(TRAJECTORY_BOUNDARY.TIME_COLLAPSED_IN_SPATIAL_VIEW));
});

test("T26 every boundary name is reachable across the specimens above", () => {
  const reached = new Set();
  const add = (p) => causes(p).forEach((c) => reached.add(c));

  add(projectTrajectory(circle(7), CAM, { ...VIEW, mode: RENDER_MODE.SPATIAL_POLYLINE, viewport: { width: 200, height: 150 } }));
  add(projectTrajectory(circle(513), CAM, { ...VIEW, mode: RENDER_MODE.POINT_SAMPLES, sampleRadius: 4 }));
  add(projectTrajectory(circle(65), CAM, { ...VIEW, mode: RENDER_MODE.VELOCITY_GLYPHS, glyphScale: 40, glyphEvery: 1 }));
  add(projectTrajectory(observedTrajectory({
    times: [0, 1, 2, 3, 4],
    positions: [[-1, -1, 0], [0, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0]],
    time: T(), frame: "WORLD",
  }), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH }));
  add(projectTrajectory(observedTrajectory({
    times: [0, 1e-3, 1000], positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]], time: T(), frame: "WORLD",
  }), CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH }));
  add(projectTrajectory(observedTrajectory({ times: [0], positions: [[0, 0, 0]], time: T(), frame: "WORLD" }),
    CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH }));
  // Depth overlap: a straight run seen end on, so two far-apart points land together.
  add(projectTrajectory(observedTrajectory({
    times: [0, 1, 2, 3], positions: [[0, 0, -2], [0, 0, -1], [0, 0, 1], [0, 0, 2]], time: T(), frame: "WORLD",
  }), { theta: 0, phi: Math.PI / 2, radius: 6 }, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH }));

  for (const name of Object.values(TRAJECTORY_BOUNDARY)) {
    assert.ok(reached.has(name), `no specimen reaches ${name}`);
  }
});

// ===========================================================================
// The readout carries all four layers
// ===========================================================================

test("the readout keeps the four layers apart", () => {
  const c = circle();
  const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const r = trajectoryReadout(c, p, { playback: playbackPlan({ multiplier: 2 }), positionUnit: "m" });
  assert.ok(r.mathematical && r.provenance && r.numerical && r.render);
  assert.equal(r.mathematical.timeScale, "ELAPSED");
  assert.equal(r.mathematical.domain.unit, "second");
  assert.equal(r.render.timeEncoded, true);
  assert.equal(r.numerical.samples, 129);
});

test("the readout of a refused trajectory says so instead of printing zeroes", () => {
  const bad = observedTrajectory({ times: [0, 0], positions: [[0, 0, 0], [1, 0, 0]], time: T(), frame: "WORLD" });
  const r = trajectoryReadout(bad, null);
  assert.equal(r.note, "TRAJECTORY_TIME_DUPLICATE");
  assert.equal(r.mathematical, undefined);
});

// ===========================================================================
// Drawing, against a recording context
// ===========================================================================

const recorder = () => {
  const calls = [];
  const rec = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls,
    strokeStyle: null, fillStyle: null, lineWidth: 0, font: "",
    beginPath: rec("beginPath"), moveTo: rec("moveTo"), lineTo: rec("lineTo"),
    stroke: rec("stroke"), fill: rec("fill"), arc: rec("arc"),
    fillRect: rec("fillRect"), fillText: rec("fillText"),
  };
};

test("drawing a time-coloured path strokes every segment", () => {
  const c = circle(33);
  const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const ctx = recorder();
  drawTrajectory(ctx, p);
  assert.equal(ctx.calls.filter(([n]) => n === "stroke").length, p.segments.length);
});

test("a trail draws only its own stretch", () => {
  const c = circle(33);
  const p = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TRAIL, markerAt: Math.PI, trailLength: 4 });
  const ctx = recorder();
  drawTrajectory(ctx, p);
  assert.equal(ctx.calls.filter(([n]) => n === "stroke").length, 4);
  assert.equal(ctx.calls.filter(([n]) => n === "arc").length, 1);        // the marker
});

test("the legend is drawn when time is encoded and not when it is collapsed", () => {
  const c = circle();
  const coloured = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const plain = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.SPATIAL_POLYLINE });
  const box = { x: 10, y: 10, width: 14, height: 120 };

  const a = recorder();
  assert.equal(drawTimeLegend(a, coloured.encoding, box), true);
  assert.equal(a.calls.filter(([n]) => n === "fillRect").length, TRAJECTORY_STYLE.ramp.length);

  const b = recorder();
  assert.equal(drawTimeLegend(b, plain.encoding, box), false);
  assert.equal(b.calls.length, 0);
});

test("the legend prints its ends through the formatter", () => {
  const c = circle();
  const coloured = projectTrajectory(c, CAM, { ...VIEW, mode: RENDER_MODE.TIME_COLORED_PATH });
  const ctx = recorder();
  drawTimeLegend(ctx, coloured.encoding, { x: 10, y: 10, width: 14, height: 120 });
  const texts = ctx.calls.filter(([n]) => n === "fillText").map(([, s]) => s);
  assert.deepEqual(texts, ["6.283", "0"]);                   // 2π to four significant figures
});

test("colourFor stays inside the ramp", () => {
  const ramp = TRAJECTORY_STYLE.ramp;
  assert.equal(colourFor(-5, [0, 1], ramp), ramp[0]);
  assert.equal(colourFor(5, [0, 1], ramp), ramp[ramp.length - 1]);
  assert.equal(colourFor(0.5, [0, 0], ramp), ramp[0]);       // an empty range invents no gradient
});

test("the view scale fits the trajectory into the smaller dimension", () => {
  const c = circle();
  for (const [w, h] of [[282, 540], [800, 600], [1600, 760]]) {
    const s = trajectoryViewScale(c, { width: w, height: h });
    assert.ok(s > 0 && Number.isFinite(s));
    assert.ok(Math.min(w, h) * 0.42 - s <= 1e-9);            // reach is 1 for the unit circle
  }
});

// ===========================================================================
// T28 [NC] — the viewport, swept across the sizes the page can actually make
// ===========================================================================

/**
 * The stage's overlay boxes, in the page's own CSS arithmetic. Entry 11's
 * 11.1 and entry 12's 12.7 were both a thing drawn where nobody could see it,
 * so these are checked at every width the layout can produce rather than at
 * one convenient size.
 *
 *   .hud      left 12, top 10
 *   .rates    left 12, top 64
 *   .readout  right 12, top 10
 *   .legend   left 12, bottom 44, a 120×132 canvas
 *   .foot     left 12, bottom 10
 *   .pad      right 12, bottom 12, 144×144 including its 1px borders
 */
const stageBoxes = (W, H, narrow) => ({
  // The HUD, the rates and the readout are one flex container now, not three
  // absolute offsets — at 375px the rates box wrapped to 100px tall and ate
  // the readout pinned below it, and no hand-picked offset survives text that
  // reflows. The height below is the worst case each arrangement produces.
  overlays: { x: 12, y: 10, w: W - 24, h: narrow ? 260 : 180 },   // measured 226 narrow, 152 wide; rounded up
  legend: { x: 12, y: H - 44 - 132, w: 76, h: 132 },
  // Bounded right of the camera pad and held to one line.
  foot: { x: 12, y: H - 10 - 22, w: Math.max(0, W - 180), h: 22 },
  pad: { x: W - 12 - 144, y: H - 12 - 144, w: 144, h: 144 },
});
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The stage sizes the layout produces: 1280 shell, 330 aside, 18px body pad. */
const STAGE_SIZES = (() => {
  const out = [];
  for (const vw of [320, 420, 768, 820, 1024, 1280, 1600, 1920]) {
    const shell = Math.min(1280, vw - 36);
    const W = vw <= 820 ? shell - 2 : shell - 330 - 1;
    for (const vh of [640, 800, 1000, 1200]) {
      out.push([Math.max(1, W), Math.max(540, Math.min(Math.round(vh * 0.8), 760)), vw <= 820]);
    }
  }
  return out;
})();

test("T28 [NC] no two stage overlays cover each other, at any size the layout makes", () => {
  let checked = 0;
  for (const [W, H, narrow] of STAGE_SIZES) {
    const b = stageBoxes(W, H, narrow);
    const names = Object.keys(b);
    for (let i = 0; i < names.length; i += 1) {
      for (let j = i + 1; j < names.length; j += 1) {
        assert.equal(overlaps(b[names[i]], b[names[j]]), false,
          `${names[i]} and ${names[j]} overlap on a ${W}×${H} stage`);
        checked += 1;
      }
    }
  }
  assert.ok(checked >= 150, `expected a real sweep, ran ${checked} comparisons`);
});

test("T28 [NC] every overlay stays inside the stage it is drawn on", () => {
  for (const [W, H, narrow] of STAGE_SIZES) {
    for (const [name, r] of Object.entries(stageBoxes(W, H, narrow))) {
      assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.w <= W && r.y + r.h <= H,
        `${name} leaves a ${W}×${H} stage: ${JSON.stringify(r)}`);
    }
  }
});

test("T28 [NC] the trajectory itself never leaves the viewport, at any size or camera", () => {
  const c = circle(65);
  const cams = [
    { theta: 0.6, phi: 0.45, radius: 4 },
    { theta: 2.4, phi: -0.9, radius: 4 },
    { theta: 0, phi: 1.4, radius: 4 },
  ];
  let checked = 0;
  for (const [W, H] of STAGE_SIZES) {
    const scale = trajectoryViewScale(c, { width: W, height: H });
    for (const cam of cams) {
      const p = projectTrajectory(c, cam, {
        cx: W / 2, cy: H / 2, scale, mode: RENDER_MODE.TIME_COLORED_PATH, viewport: { width: W, height: H },
      });
      for (const s of p.screen) {
        assert.ok(s.x >= 0 && s.x <= W && s.y >= 0 && s.y <= H,
          `a sample fell outside a ${W}×${H} stage at (${s.x.toFixed(1)}, ${s.y.toFixed(1)})`);
      }
      assert.equal(p.boundaries.some((b) => b.cause === TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT), false);
      checked += 1;
    }
  }
  assert.ok(checked >= 90, `expected a real sweep, ran ${checked} projections`);
});

test("T28 [demonstrability] the same sweep does catch a stage that is too small", () => {
  const c = circle(65);
  const p = projectTrajectory(c, { theta: 0.6, phi: 0.45, radius: 4 }, {
    cx: 400, cy: 300, scale: 400, mode: RENDER_MODE.TIME_COLORED_PATH, viewport: { width: 200, height: 150 },
  });
  assert.ok(p.boundaries.some((b) => b.cause === TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT));
});


// ===========================================================================
// Framing — the stage is fitted to the trajectory, not to the origin
// ===========================================================================

/** The non-uniform witness: it never comes back past the origin. */
const offOrigin = () => observedTrajectory({
  times: [0, 1, 3, 6],
  positions: [[0, 0, 0], [2, 0, 0], [6, 0, 0], [12, 0, 0]],
  time: T(), frame: "WORLD",
});

test("[NC] an off-origin trajectory is framed, not left in a corner", () => {
  const t = offOrigin();
  for (const [W, H] of [[282, 540], [505, 703], [900, 700]]) {
    const f = frameTrajectory(t, CAM, { width: W, height: H });
    const p = projectTrajectory(t, CAM, {
      cx: f.cx, cy: f.cy, scale: f.scale, mode: RENDER_MODE.TIME_COLORED_PATH,
      viewport: { width: W, height: H },
    });
    const xs = p.screen.map((s) => s.x), ys = p.screen.map((s) => s.y);
    const mid = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
    // The drawing's own middle lands on the middle of the stage.
    assert.ok(Math.abs(mid[0] - W / 2) < 1, `${W}×${H}: x centre off by ${mid[0] - W / 2}`);
    assert.ok(Math.abs(mid[1] - H / 2) < 1, `${W}×${H}: y centre off by ${mid[1] - H / 2}`);
    // And it fills the stage rather than a corner of it.
    const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    assert.ok(span > Math.min(W, H) * 0.5, `${W}×${H}: the drawing spans only ${span.toFixed(0)}px`);
    assert.equal(p.boundaries.some((b) => b.cause === TRAJECTORY_BOUNDARY.CLIPPED_BY_VIEWPORT), false);
  }
});

test("[NC] framing the origin-centred circle changes nothing", () => {
  const c = circle(65);
  const f = frameTrajectory(c, CAM, { width: 800, height: 600 });
  assert.equal(f.scale, trajectoryViewScale(c, { width: 800, height: 600 }));
  assert.ok(Math.abs(f.cx - 400) < 1e-9 || Math.abs(f.cx - 400) < 1);
  assert.ok(Math.abs(f.cy - 300) < 1);
});

test("the axes are not moved relative to the data", () => {
  // Framing shifts the whole scene: the world origin projects with the same
  // cx/cy the trajectory does, so it keeps its true place in the picture.
  const t = offOrigin();
  const f = frameTrajectory(t, CAM, { width: 800, height: 600 });
  const p = projectTrajectory(t, CAM, { cx: f.cx, cy: f.cy, scale: f.scale, mode: RENDER_MODE.TIME_COLORED_PATH });
  // Sample 0 IS the origin in this witness, so it must land where the axes do.
  const origin = p.screen[0];
  assert.ok(Number.isFinite(origin.x) && Number.isFinite(origin.y));
  assert.ok(origin.x < 800 / 2, "the origin is the left end of this trajectory and must sit left of centre");
});
