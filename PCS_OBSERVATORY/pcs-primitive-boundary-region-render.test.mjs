/**
 * pcs-primitive-boundary-region-render.test.mjs — entry 16's fourth layer.
 *
 * Gates 16.13 to 16.17, and the §21 list of pictures that would be wrong about
 * a region that is right. Each mark is asserted twice: once on a specimen that
 * raises it and once on one that does not, because a mark that always fires has
 * not been demonstrated either.
 *
 * 16.27–16.30 are not here and are not claimed anywhere. The spec reserves them
 * for human foreground inspection in as many words.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  RENDER_MODE, REGION_BOUNDARY_MARK, REGION_STYLE, MEMBERSHIP_COLOUR,
  display, sampleRegion, frameRegion, projectRegion, drawRegion,
  drawWindowEdge, regionReadout, identityUnchangedAcross, readoutIsTruthfullyFormatted,
} from "./pcs-primitive-boundary-region-render.js";

import {
  REGION_STATUS, REGION_REASON, MEMBERSHIP, INTERIOR_SIDE, REGULARITY, SET_OP,
  ambientSpace, implicitRegion, booleanRegion, classifierRegion,
} from "./pcs-primitive-boundary-region.js";

const CAM = { theta: 0.6, phi: 0.45, radius: 6 };
const VIEW = { cx: 400, cy: 300, scale: 120 };

const M = (L = 1) => ambientSpace({ frame: "WORLD", unit: "m", characteristicLength: L });

const ball = (R = 2, c = [0, 0, 0], ambient = M(), name = `ball(${R})`) => implicitRegion({
  name, ambient, interiorSide: INTERIOR_SIDE.NEGATIVE,
  f: (P) => (P[0] - c[0]) ** 2 + (P[1] - c[1]) ** 2 + (P[2] - c[2]) ** 2 - R * R,
  gradient: (P) => [2 * (P[0] - c[0]), 2 * (P[1] - c[1]), 2 * (P[2] - c[2])],
  regularity: REGULARITY.SMOOTH,
});

const shell = () => booleanRegion(SET_OP.DIFFERENCE, ball(2, [0, 0, 0], M(), "B2"), ball(1, [0, 0, 0], M(), "B1"));

const halfSpace = () => implicitRegion({
  name: "half-space z>0", ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
  f: (P) => -P[2], gradient: () => [0, 0, -1], bounded: false, regularity: REGULARITY.SMOOTH,
});

const WIN = { min: [-3, -3, -3], max: [3, 3, 3] };
const sampled = (region, resolution = 15, win = WIN) => sampleRegion(region, { window: win, resolution });
const causes = (p) => p.marks.map((m) => m.cause);

const valid = (x) => {
  assert.ok(x && x.status === REGION_STATUS.REGION_VALID, `expected valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};

// ===========================================================================
// Sampling is a representation, and says so
// ===========================================================================

test("a sampling is a finite set of answers, not the region", () => {
  const s = valid(sampled(ball()));
  assert.equal(s.isTheRegion, false);
  assert.match(s.note, /the region is the relation/);
  assert.equal(s.resolution, 15);
  assert.ok(s.counts.INTERIOR > 0);
  assert.ok(s.counts.EXTERIOR > 0);
});

test("sampling refuses without a declared window", () => {
  const r = sampleRegion(ball(), { resolution: 8 });
  assert.equal(r.status, REGION_STATUS.REGION_REFUSED);
  assert.equal(r.reason, REGION_REASON.INVALID_PARAMETER);
});

test("[NC] the shell's sampled cavity is not counted as interior", () => {
  // Interior samples must all be in the shell material, never in the hollow.
  const s = valid(sampled(shell(), 21));
  for (const p of s.points) {
    if (p.membership !== MEMBERSHIP.INTERIOR) continue;
    const r = Math.hypot(...p.P);
    assert.ok(r > 1 - 1e-9 && r < 2 + 1e-9, `an interior sample at r = ${r} is outside the shell material`);
  }
});

// ===========================================================================
// 16.13 — render mode does not change identity
// ===========================================================================

test("16.13 [NC] all seven modes leave the relation and its provenance alone", () => {
  const b = ball();
  const s = valid(sampled(b));
  const shots = [];
  for (const mode of Object.values(RENDER_MODE)) {
    const opts = { ...VIEW, mode };
    if (mode === RENDER_MODE.SLICE) opts.slicePlane = { normal: [0, 0, 1], offset: 0 };
    if (mode === RENDER_MODE.CUTAWAY) opts.cutawayPlane = { normal: [1, 0, 0], offset: 0 };
    if (mode === RENDER_MODE.MEMBERSHIP_PROBE) opts.probes = [[0, 0, 0], [2, 0, 0], [3, 0, 0]];
    shots.push(valid(projectRegion(b, s, CAM, opts)));
  }
  assert.equal(shots.length, 7);
  assert.equal(identityUnchangedAcross(shots), true);
  assert.equal(new Set(shots.map((p) => p.mode)).size, 7);
});

test("16.13 [demonstrability] the check does reject a changed identity", () => {
  const a = { regionIdentity: { name: "x" }, provenance: { region: "STATED_REGION" } };
  const b = { regionIdentity: { name: "y" }, provenance: { region: "STATED_REGION" } };
  assert.equal(identityUnchangedAcross([a, a]), true);
  assert.equal(identityUnchangedAcross([a, b]), false);
});

test("16.13 opacity and stroke width are recorded and change nothing else", () => {
  const b = ball(), s = valid(sampled(b));
  const thin = valid(projectRegion(b, s, CAM, { ...VIEW, opacity: 0.3, strokeWidth: 1 }));
  const thick = valid(projectRegion(b, s, CAM, { ...VIEW, opacity: 1, strokeWidth: 12 }));
  assert.equal(identityUnchangedAcross([thin, thick]), true);
  assert.notEqual(thin.opacity, thick.opacity);
});

test("16.13 a nonsense opacity is refused, not drawn", () => {
  const b = ball(), s = valid(sampled(b));
  for (const bad of [0, -1, 1.5, NaN]) {
    assert.equal(projectRegion(b, s, CAM, { ...VIEW, opacity: bad }).status, REGION_STATUS.REGION_REFUSED);
  }
});

// ===========================================================================
// §21 — each mark fires, and each stops firing
// ===========================================================================

test("[NC] INNER_BOUNDARY_HIDDEN_BY_FILL fires at full opacity and stops when lowered", () => {
  const b = shell(), s = valid(sampled(b, 21));
  const opaque = valid(projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.BOUNDARY_AND_REGION, opacity: 1 }));
  assert.ok(causes(opaque).includes(REGION_BOUNDARY_MARK.INNER_BOUNDARY_HIDDEN_BY_FILL));

  const clear = valid(projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.BOUNDARY_AND_REGION, opacity: 0.35 }));
  assert.equal(causes(clear).includes(REGION_BOUNDARY_MARK.INNER_BOUNDARY_HIDDEN_BY_FILL), false);
});

test("[NC] CAVITY_READS_AS_INTERIOR fires on the shell and not on the ball", () => {
  const sh = shell(), ss = valid(sampled(sh, 21));
  const hollow = valid(projectRegion(sh, ss, CAM, { ...VIEW, opacity: 1 }));
  assert.ok(causes(hollow).includes(REGION_BOUNDARY_MARK.CAVITY_READS_AS_INTERIOR));

  const b = ball(), bs = valid(sampled(b, 21));
  const solid = valid(projectRegion(b, bs, CAM, { ...VIEW, opacity: 1 }));
  assert.equal(causes(solid).includes(REGION_BOUNDARY_MARK.CAVITY_READS_AS_INTERIOR), false);
});

test("[NC] the cutaway is how the cavity becomes inspectable — 16.17", () => {
  const sh = shell(), ss = valid(sampled(sh, 21));
  const cut = valid(projectRegion(sh, ss, CAM, {
    ...VIEW, mode: RENDER_MODE.CUTAWAY, opacity: 1, cutawayPlane: { normal: [1, 0, 0], offset: 0 },
  }));
  assert.equal(causes(cut).includes(REGION_BOUNDARY_MARK.INNER_BOUNDARY_HIDDEN_BY_FILL), false);
  assert.ok(cut.removedByCutaway.length > 0, "the cutaway removed nothing");
  // And it changed the picture only: the relation is untouched.
  const whole = valid(projectRegion(sh, ss, CAM, { ...VIEW, opacity: 1 }));
  assert.equal(identityUnchangedAcross([whole, cut]), true);
});

test("[NC] the unbounded marks fire on a half-space and not on a ball", () => {
  const h = halfSpace(), hs = valid(sampled(h, 13));
  const p = valid(projectRegion(h, hs, CAM, { ...VIEW, declaredWindow: WIN }));
  assert.ok(causes(p).includes(REGION_BOUNDARY_MARK.UNBOUNDED_REGION_TRUNCATED));
  assert.ok(causes(p).includes(REGION_BOUNDARY_MARK.VIEWPORT_EDGE_RESEMBLES_BOUNDARY));
  assert.equal(p.marks.find((m) => m.cause === REGION_BOUNDARY_MARK.VIEWPORT_EDGE_RESEMBLES_BOUNDARY).drawnAs, "DASHED");

  const b = ball(), bs = valid(sampled(b));
  const q = valid(projectRegion(b, bs, CAM, VIEW));
  assert.equal(causes(q).includes(REGION_BOUNDARY_MARK.UNBOUNDED_REGION_TRUNCATED), false);
  assert.equal(causes(q).includes(REGION_BOUNDARY_MARK.VIEWPORT_EDGE_RESEMBLES_BOUNDARY), false);
});

test("16.15 [NC] the window edge is drawn dashed, and only for an unbounded region", () => {
  const box = { x: 20, y: 20, width: 300, height: 200 };
  const rec = () => { const c = []; return { calls: c, save: () => c.push(["save"]), restore: () => c.push(["restore"]), setLineDash: (d) => c.push(["setLineDash", d]), strokeRect: (...a) => c.push(["strokeRect", ...a]), fillText: (...a) => c.push(["fillText", ...a]), strokeStyle: null, fillStyle: null, lineWidth: 0, font: "" }; };

  const h = halfSpace(), hs = valid(sampled(h, 13));
  const p = valid(projectRegion(h, hs, CAM, { ...VIEW, declaredWindow: WIN }));
  const a = rec();
  assert.equal(drawWindowEdge(a, p, box), true);
  assert.deepEqual(a.calls.find(([n]) => n === "setLineDash")[1], [6, 5]);
  assert.match(a.calls.find(([n]) => n === "fillText")[1], /not ∂Ω/);

  const b = ball(), bs = valid(sampled(b));
  const q = valid(projectRegion(b, bs, CAM, VIEW));
  const c = rec();
  assert.equal(drawWindowEdge(c, q, box), false);
  assert.equal(c.calls.length, 0);
});

test("[NC] STROKE_READ_AS_THICKNESS fires on a fat stroke and not on a thin one", () => {
  const b = ball(), s = valid(sampled(b, 21));
  const fat = valid(projectRegion(b, s, CAM, { ...VIEW, strokeWidth: 60 }));
  assert.ok(causes(fat).includes(REGION_BOUNDARY_MARK.STROKE_READ_AS_THICKNESS));

  const thin = valid(projectRegion(b, s, CAM, { ...VIEW, strokeWidth: 1 }));
  assert.equal(causes(thin).includes(REGION_BOUNDARY_MARK.STROKE_READ_AS_THICKNESS), false);
});

test("16.16 [NC] framing follows the geometry, and a bad frame is marked", () => {
  // A ball a long way from the origin, framed on itself.
  const far = ball(2, [500, -300, 400], M(), "far");
  const win = { min: [497, -303, 397], max: [503, -297, 403] };
  const s = valid(sampleRegion(far, { window: win, resolution: 13 }));
  const f = frameRegion(far, CAM, { width: 800, height: 600, sampling: s });
  assert.equal(f.basis, "REPRESENTED_GEOMETRY");

  const framed = valid(projectRegion(far, s, CAM, {
    cx: f.cx, cy: f.cy, scale: f.scale, centre: f.centre, viewport: { width: 800, height: 600 },
  }));
  assert.equal(causes(framed).includes(REGION_BOUNDARY_MARK.OFF_ORIGIN_FRAMING_SHRINKS_REGION), false);
  assert.equal(causes(framed).includes(REGION_BOUNDARY_MARK.CLIPPED_BY_VIEWPORT), false);

  // The same region framed on the world origin instead: a speck.
  const originFramed = valid(projectRegion(far, s, CAM, {
    cx: 400, cy: 300, scale: 0.05, viewport: { width: 800, height: 600 },
  }));
  assert.ok(causes(originFramed).includes(REGION_BOUNDARY_MARK.OFF_ORIGIN_FRAMING_SHRINKS_REGION));
});

test("16.16 [NC] the centred drawing lands on the middle of the stage", () => {
  const far = ball(2, [500, -300, 400], M(), "far");
  const win = { min: [497, -303, 397], max: [503, -297, 403] };
  const s = valid(sampleRegion(far, { window: win, resolution: 13 }));
  for (const [W, H] of [[282, 540], [505, 703], [900, 700]]) {
    const f = frameRegion(far, CAM, { width: W, height: H, sampling: s });
    const p = valid(projectRegion(far, s, CAM, { cx: f.cx, cy: f.cy, scale: f.scale, centre: f.centre, viewport: { width: W, height: H } }));
    const xs = p.interior.concat(p.boundary).map((q) => q.at.x);
    const ys = p.interior.concat(p.boundary).map((q) => q.at.y);
    const midX = (Math.min(...xs) + Math.max(...xs)) / 2, midY = (Math.min(...ys) + Math.max(...ys)) / 2;
    assert.ok(Math.abs(midX - W / 2) < 2, `${W}×${H}: x centre off by ${midX - W / 2}`);
    assert.ok(Math.abs(midY - H / 2) < 2, `${W}×${H}: y centre off by ${midY - H / 2}`);
  }
});

test("an unbounded region frames on its declared window and says which", () => {
  const h = halfSpace();
  const f = frameRegion(h, CAM, { width: 800, height: 600, window: WIN });
  assert.equal(f.basis, "DECLARED_WINDOW");
});

test("[NC] MEMBERSHIP_PROBE_UNRESOLVED fires on an UNKNOWN probe and not otherwise", () => {
  const chi = classifierRegion({
    name: "chi", ambient: M(),
    classify: (P) => (P[0] > 1 ? MEMBERSHIP.EXTERIOR : P[0] < -1 ? MEMBERSHIP.INTERIOR : MEMBERSHIP.UNKNOWN),
  });
  const s = valid(sampled(chi, 9));
  const murky = valid(projectRegion(chi, s, CAM, { ...VIEW, mode: RENDER_MODE.MEMBERSHIP_PROBE, probes: [[0, 0, 0], [2, 0, 0]] }));
  assert.ok(causes(murky).includes(REGION_BOUNDARY_MARK.MEMBERSHIP_PROBE_UNRESOLVED));
  assert.equal(murky.probes.find((p) => p.P[0] === 0).membership, MEMBERSHIP.UNKNOWN);

  const clear = valid(projectRegion(chi, s, CAM, { ...VIEW, mode: RENDER_MODE.MEMBERSHIP_PROBE, probes: [[2, 0, 0], [-2, 0, 0]] }));
  assert.equal(causes(clear).includes(REGION_BOUNDARY_MARK.MEMBERSHIP_PROBE_UNRESOLVED), false);
});

test("UNKNOWN has its own colour, distinct from the other three", () => {
  const colours = Object.values(MEMBERSHIP_COLOUR);
  assert.equal(new Set(colours).size, 4);
  assert.notEqual(MEMBERSHIP_COLOUR[MEMBERSHIP.UNKNOWN], MEMBERSHIP_COLOUR[MEMBERSHIP.EXTERIOR]);
  assert.notEqual(MEMBERSHIP_COLOUR[MEMBERSHIP.UNKNOWN], MEMBERSHIP_COLOUR[MEMBERSHIP.INTERIOR]);
});

test("[NC] SLICE_PRESENTED_AS_GEOMETRY fires in SLICE and not in the other modes", () => {
  const b = ball(), s = valid(sampled(b));
  const sl = valid(projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.SLICE, slicePlane: { normal: [0, 0, 1], offset: 0 } }));
  assert.ok(causes(sl).includes(REGION_BOUNDARY_MARK.SLICE_PRESENTED_AS_GEOMETRY));

  const whole = valid(projectRegion(b, s, CAM, VIEW));
  assert.equal(causes(whole).includes(REGION_BOUNDARY_MARK.SLICE_PRESENTED_AS_GEOMETRY), false);
});

test("SLICE without a plane is refused rather than guessed", () => {
  const b = ball(), s = valid(sampled(b));
  const r = projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.SLICE });
  assert.equal(r.status, REGION_STATUS.REGION_REFUSED);
  assert.equal(r.reason, REGION_REASON.INVALID_PARAMETER);
});

test("every mark name is reachable across the specimens above", () => {
  const reached = new Set();
  const add = (p) => causes(p).forEach((c) => reached.add(c));

  const sh = shell(), ss = valid(sampled(sh, 21));
  add(valid(projectRegion(sh, ss, CAM, { ...VIEW, opacity: 1, strokeWidth: 60 })));

  const h = halfSpace(), hs = valid(sampled(h, 13));
  add(valid(projectRegion(h, hs, CAM, { ...VIEW, declaredWindow: WIN })));

  const b = ball(), bs = valid(sampled(b));
  add(valid(projectRegion(b, bs, CAM, { ...VIEW, mode: RENDER_MODE.SLICE, slicePlane: { normal: [0, 0, 1], offset: 0 } })));
  add(valid(projectRegion(b, bs, CAM, { cx: 400, cy: 300, scale: 0.05, viewport: { width: 800, height: 600 } })));
  add(valid(projectRegion(b, bs, CAM, { ...VIEW, scale: 4000, viewport: { width: 200, height: 150 } })));

  const chi = classifierRegion({ name: "chi", ambient: M(), classify: () => MEMBERSHIP.UNKNOWN });
  const cs = valid(sampled(chi, 7));
  add(valid(projectRegion(chi, cs, CAM, { ...VIEW, mode: RENDER_MODE.MEMBERSHIP_PROBE, probes: [[0, 0, 0]] })));

  const two = booleanRegion(SET_OP.UNION, ball(1, [-3, 0, 0], M(), "L"), ball(1, [3, 0, 0], M(), "R"));
  const ts = valid(sampled(two, 17, { min: [-5, -2, -2], max: [5, 2, 2] }));
  add(valid(projectRegion(two, ts, CAM, { ...VIEW, mode: RENDER_MODE.COMPONENT_VIEW, components: ["L", "R"] })));

  for (const name of Object.values(REGION_BOUNDARY_MARK)) {
    assert.ok(reached.has(name), `no specimen reaches ${name}`);
  }
});

// ===========================================================================
// The readout
// ===========================================================================

test("the readout keeps the relation, its provenance, the sampling and the picture apart", () => {
  const b = ball(), s = valid(sampled(b));
  const p = valid(projectRegion(b, s, CAM, VIEW));
  const r = regionReadout(b, s, p);
  assert.ok(r.relation && r.provenance && r.sampling && r.render && r.dimensions);
  assert.equal(r.sampling.isTheRegion, false);
  assert.equal(r.relation.interiorSide, INTERIOR_SIDE.NEGATIVE);
  assert.equal(r.provenance.region, "STATED_REGION");
  assert.equal(r.provenance.boundary, "DERIVED_BOUNDARY");
});

test("[NC] the dimensional contract prints as three numbers, not one", () => {
  const b = ball(), s = valid(sampled(b));
  const r = regionReadout(b, s, valid(projectRegion(b, s, CAM, VIEW)));
  assert.equal(r.dimensions.text, "(3, 3, 2)");
  assert.equal(r.dimensions.ambient, 3);
  assert.equal(r.dimensions.region, 3);
  assert.equal(r.dimensions.boundary, 2);
  assert.equal(r.dimension, undefined, "there is no single dimension field");
});

test("a refused region's readout says so instead of printing zeroes", () => {
  const bad = implicitRegion({ name: "x", ambient: M(), f: (P) => P[0], gradient: () => [1, 0, 0] });
  const r = regionReadout(bad, null, null);
  assert.equal(r.note, REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE);
  assert.equal(r.relation, undefined);
});

test("display never prints binary floating-point litter", () => {
  assert.equal(display(0.1 + 0.04), "0.14");
  assert.equal(display(2), "2");
  assert.equal(display(NaN), "—");
  assert.equal(display(2.5, { unit: "m" }), "2.5 m");
  const b = ball(), s = valid(sampled(b));
  assert.equal(readoutIsTruthfullyFormatted(regionReadout(b, s, valid(projectRegion(b, s, CAM, VIEW)))), true);
  assert.equal(readoutIsTruthfullyFormatted({ a: "0.13999999999999999" }), false);
});

// ===========================================================================
// Drawing, against a recording context
// ===========================================================================

const recorder = () => {
  const calls = [];
  const rec = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls, strokeStyle: null, fillStyle: null, lineWidth: 0, font: "", globalAlpha: 1,
    beginPath: rec("beginPath"), arc: rec("arc"), fill: rec("fill"), stroke: rec("stroke"),
    moveTo: rec("moveTo"), lineTo: rec("lineTo"), save: rec("save"), restore: rec("restore"),
    setLineDash: rec("setLineDash"), strokeRect: rec("strokeRect"), fillText: rec("fillText"),
  };
};

test("BOUNDARY_ONLY draws the boundary and no fill", () => {
  const b = ball(), s = valid(sampled(b, 15));
  const p = valid(projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.BOUNDARY_ONLY }));
  assert.equal(p.showsFill, false);
  assert.equal(p.showsBoundary, true);
  const ctx = recorder();
  drawRegion(ctx, p);
  assert.equal(ctx.calls.filter(([n]) => n === "fill").length, p.boundary.length + p.unknown.length);
});

test("REGION_FILL draws the fill and no boundary", () => {
  const b = ball(), s = valid(sampled(b, 15));
  const p = valid(projectRegion(b, s, CAM, { ...VIEW, mode: RENDER_MODE.REGION_FILL }));
  assert.equal(p.showsFill, true);
  assert.equal(p.showsBoundary, false);
  const ctx = recorder();
  drawRegion(ctx, p);
  assert.equal(ctx.calls.filter(([n]) => n === "fill").length, p.interior.length + p.unknown.length);
});

test("the cutaway draws fewer points than the whole", () => {
  const sh = shell(), ss = valid(sampled(sh, 19));
  const whole = valid(projectRegion(sh, ss, CAM, { ...VIEW, mode: RENDER_MODE.BOUNDARY_AND_REGION }));
  const cut = valid(projectRegion(sh, ss, CAM, { ...VIEW, mode: RENDER_MODE.CUTAWAY, cutawayPlane: { normal: [1, 0, 0], offset: 0 } }));
  assert.ok(cut.interior.length < whole.interior.length);
  assert.ok(cut.removedByCutaway.length > 0);
});
