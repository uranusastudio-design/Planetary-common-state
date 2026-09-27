/**
 * Curve acceptance, gate by gate as in primitive-curve-design-notes.md.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CURVE_SPEC, FRAME_STATUS, analyticCurve, polyline, arcLengthAnalytic, arcLengthPolyline,
  frenetAt, polylineTangents, sample, closure, polylineSelfIntersections,
} from "./pcs-primitive-curve.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

test("G1 two representations, never merged: each arc length refuses the other kind", () => {
  const h = analyticCurve("HELIX", { radius: 1, pitch: 1, turns: 1 });
  const p = polyline([[0, 0, 0], [1, 0, 0], [1, 1, 0]]);
  assert.equal(h.representation, "ANALYTIC_CURVE");
  assert.equal(p.representation, "POLYLINE");
  assert.throws(() => arcLengthPolyline(h), TypeError);
  assert.throws(() => arcLengthAnalytic(p), TypeError);
  assert.throws(() => frenetAt(p, 0), TypeError, "a polyline was given a smooth Frenet frame");
});

test("G2 a polyline keeps the order it is given", () => {
  const pts = [[0, 0, 0], [5, 0, 0], [1, 0, 0], [4, 0, 0]];
  const p = polyline(pts);
  assert.deepEqual(p.points.map((q) => [...q]), pts, "the points were reordered");
  assert.ok(close(arcLengthPolyline(p), 5 + 4 + 3), "the length was taken over a sorted order");
  assert.throws(() => polyline([[0, 0, 0]]), RangeError);
  assert.throws(() => polyline([[0, 0, 0], [1, NaN, 0]]), TypeError);
});

test("G3 arc length: the helix integral is exact; a polyline through it is an approximation below it", () => {
  const h = analyticCurve("HELIX", { radius: 2, pitch: 3, turns: 2 });
  const exact = 2 * Math.PI * 2 * Math.hypot(2, 3 / (2 * Math.PI));
  assert.ok(rel(arcLengthAnalytic(h), exact) < 1e-12);
  const coarse = arcLengthPolyline(polyline(sample(h, 16))), fine = arcLengthPolyline(polyline(sample(h, 400)));
  assert.ok(coarse < fine && fine < exact, "a chord sum is not below the arc it samples");
  assert.ok(rel(fine, exact) < 1e-3);
});

test("G4 at r′ = 0 there is no frame at all — the cusp", () => {
  const c = analyticCurve("CUSP", { scale: 1 });
  const f = frenetAt(c, 0);
  assert.equal(f.status, FRAME_STATUS.NON_REGULAR);
  assert.deepEqual([f.T, f.N, f.B, f.kappa, f.tau], [null, null, null, null, null]);
  assert.equal(frenetAt(c, 0.5).status, FRAME_STATUS.REGULAR, "the cusp curve is regular away from s = 0");
});

test("G5 κ = 0: the segment is a valid curve with T, and no N or B", () => {
  const s = analyticCurve("LINE_SEGMENT", { from: [0, 0, 0], to: [3, 4, 0] });
  const f = frenetAt(s, 0.5);
  assert.equal(f.status, FRAME_STATUS.STRAIGHT);
  assert.deepEqual([...f.T].map((x) => Math.round(x * 1e12) / 1e12), [0.6, 0.8, 0]);
  assert.deepEqual([f.N, f.B, f.kappa, f.tau], [null, null, 0, null]);
  assert.ok(close(arcLengthAnalytic(s), 5));
});

test("G6 near-straight: τ stays bounded, then switches to undefined — it never explodes", () => {
  let switched = false;
  for (const e of [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8, 1e-10, 1e-12, 0]) {
    const f = frenetAt(analyticCurve("NEAR_STRAIGHT", { epsilon: e }), 0);
    if (f.tau === null) {
      switched = true;
      assert.ok([FRAME_STATUS.TORSION_UNDEFINED_NEAR_ZERO_CURVATURE, FRAME_STATUS.STRAIGHT].includes(f.status), `ε ${e}: ${f.status}`);
    } else {
      assert.equal(switched, false, `τ reappeared at ε ${e} after being refused`);
      assert.ok(close(f.tau, 3 * e, 1e-9 + 1e-6 * Math.abs(e)), `ε ${e}: τ ${f.tau}, expected 3ε`);
      assert.ok(Math.abs(f.tau) <= 1, `ε ${e}: τ ${f.tau} exploded`);
    }
  }
  assert.ok(switched, "the switch to undefined torsion never happened");
});

test("G6 thresholds follow the curve's scale: the same shape in other units gets the same answer", () => {
  for (const k of [1e-6, 1, 1e6]) {
    const f = frenetAt(analyticCurve("HELIX", { radius: 1 * k, pitch: 0.5 * k, turns: 1 }), 1.3);
    assert.equal(f.status, FRAME_STATUS.REGULAR, `scale ${k}`);
    assert.ok(rel(f.kappa * k, frenetAt(analyticCurve("HELIX", { radius: 1, pitch: 0.5, turns: 1 }), 1.3).kappa) < 1e-9);
  }
});

test("helix κ and τ match the closed forms, and T, N, B are orthonormal", () => {
  const a = 1.5, pitch = 2, b = pitch / (2 * Math.PI);
  const f = frenetAt(analyticCurve("HELIX", { radius: a, pitch, turns: 1 }), 0.7);
  assert.ok(rel(f.kappa, a / (a * a + b * b)) < 1e-12);
  assert.ok(rel(f.tau, b / (a * a + b * b)) < 1e-12);
  const d = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
  for (const [u, v, want] of [[f.T, f.T, 1], [f.N, f.N, 1], [f.B, f.B, 1], [f.T, f.N, 0], [f.T, f.B, 0], [f.N, f.B, 0]]) assert.ok(close(d(u, v), want, 1e-12));
});

test("G7 a polyline vertex keeps its left and right tangents and claims no smooth frame", () => {
  const t = polylineTangents(polyline([[0, 0, 0], [1, 0, 0], [1, 1, 0]]));
  assert.equal(t.vertices.length, 1);
  assert.deepEqual([...t.vertices[0].left], [1, 0, 0]);
  assert.deepEqual([...t.vertices[0].right], [0, 1, 0]);
  assert.equal(t.vertices[0].smoothFrame, null);
  const zero = polylineTangents(polyline([[0, 0, 0], [0, 0, 0], [1, 0, 0]]));
  assert.equal(zero.segments[0], null, "a zero-length segment was given a direction");
});

test("G8 closed and self-intersecting curves are valid, and a self-intersection is kept", () => {
  assert.equal(closure(analyticCurve("CIRCLE", { radius: 2 })), "SMOOTHLY_CLOSED");
  assert.equal(closure(analyticCurve("HELIX", { radius: 1, pitch: 1, turns: 1 })), "OPEN");
  const square = polyline([[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 0, 0]]);
  assert.equal(closure(square), "CLOSED_POSITIONALLY");
  const figure8 = polyline([[0, 0, 0], [1, 1, 0], [2, 0, 0], [1, -1, 0], [0, 0, 0], [-1, 1, 0], [-2, 0, 0]]);
  assert.deepEqual(polylineSelfIntersections(figure8).map((p) => [...p]), [[0, 4]]);
  assert.equal(figure8.count, 7, "the repeated position was removed");
});

test("invariant: a reparameterisation leaves image, arc length, κ and τ unchanged", () => {
  const params = { radius: 1.2, pitch: 0.8, turns: 1 };
  const plain = analyticCurve("HELIX", params);
  const T = 2 * Math.PI;
  // s = f(u) = u + 0.3 sin u on [0, 2π]: monotone (f′ = 1 + 0.3 cos u > 0), same ends.
  const re = analyticCurve("HELIX", params, { reparam: { range: [0, T], f: (u) => u + 0.3 * Math.sin(u), df: (u) => 1 + 0.3 * Math.cos(u), d2f: (u) => -0.3 * Math.sin(u), d3f: (u) => -0.3 * Math.cos(u) } });
  assert.ok(rel(arcLengthAnalytic(re), arcLengthAnalytic(plain)) < 1e-10);
  for (const u of [0.4, 1.7, 3.9]) {
    const s = u + 0.3 * Math.sin(u);
    const a = frenetAt(plain, s), b = frenetAt(re, u);
    assert.ok(rel(a.kappa, b.kappa) < 1e-10 && rel(a.tau, b.tau) < 1e-10, `κ or τ changed at u ${u}`);
    assert.ok(plain.r(s).every((x, i) => close(x, re.r(u)[i], 1e-12)), "the image moved");
    assert.ok(a.T.every((x, i) => close(x, b.T[i], 1e-10)), "T changed");
  }
});

test("G9 parameter is not time: the curve speaks of no velocity, speed or trajectory", () => {
  assert.equal(CURVE_SPEC.represents, null);
  assert.ok(CURVE_SPEC.is_not.includes("Trajectory"));
  const text = readFileSync(path.join(here, "pcs-primitive-curve.js"), "utf8");
  const code = text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(/"Trajectory"/g, "");
  assert.ok(!/velocity|speed|trajector/i.test(code), "motion vocabulary in the curve code");
});

test("no artifact leaks into the curve module", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet|earth|orbit|comet|river|dna)\b/i;
  const text = readFileSync(path.join(here, "pcs-primitive-curve.js"), "utf8").replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon", "Trajectory"/g, "");
  const hit = text.split("\n").find((l) => banned.test(l));
  assert.equal(hit, undefined, `mentions an artifact: ${hit}`);
});

test("G6 below the scale-aware threshold, torsion is refused — even where a value could be computed", () => {
  // κ = 2ε at s = 0; with scale 1 the threshold κ·S ≤ 1e-6 is crossed below ε = 5e-7.
  for (const e of [1e-7, 1e-8]) {          // below 5e-10 it is STRAIGHT instead: κ itself counts as 0
    const f = frenetAt(analyticCurve("NEAR_STRAIGHT", { epsilon: e }), 0);
    assert.equal(f.status, FRAME_STATUS.TORSION_UNDEFINED_NEAR_ZERO_CURVATURE, `ε ${e}: ${f.status}`);
    assert.equal(f.tau, null);
    assert.ok(f.N && f.B, "N and B are still defined while κ > 0");
  }
  assert.equal(frenetAt(analyticCurve("NEAR_STRAIGHT", { epsilon: 1e-5 }), 0).status, FRAME_STATUS.REGULAR);
});

test("the derivatives are the derivatives: they match finite differences, reparameterised too", () => {
  const re = analyticCurve("HELIX", { radius: 1.2, pitch: 0.8, turns: 1 }, { reparam: { range: [0, 2 * Math.PI], f: (u) => u + 0.3 * Math.sin(u), df: (u) => 1 + 0.3 * Math.cos(u), d2f: (u) => -0.3 * Math.sin(u), d3f: (u) => -0.3 * Math.cos(u) } });
  for (const c of [re, analyticCurve("CUSP", { scale: 2 }), analyticCurve("NEAR_STRAIGHT", { epsilon: 0.3 })]) {
    const [a, b] = c.range, h = 1e-4;
    for (const t of [a + 0.3 * (b - a), a + 0.7 * (b - a)]) {
      const fd = (g, k) => (g(t + h)[k] - g(t - h)[k]) / (2 * h);
      for (let k = 0; k < 3; k += 1) {
        assert.ok(close(c.d1(t)[k], fd(c.r, k), 1e-6), `r′ ${c.family} at ${t}`);
        assert.ok(close(c.d2(t)[k], fd(c.d1, k), 1e-6), `r″ ${c.family} at ${t}`);
        assert.ok(close(c.d3(t)[k], fd(c.d2, k), 1e-6), `r‴ ${c.family} at ${t}`);
      }
    }
  }
});

// ── rendering ───────────────────────────────────────────────────────────────

import { projectCurve } from "./pcs-primitive-curve-render.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const cam = makeCamera({ theta: 0.6, phi: 0.35, radius: 4 });
const view = { cx: 400, cy: 300, scale: 120 };

test("frame glyphs appear only where the frame exists", () => {
  const helix = projectCurve(analyticCurve("HELIX", { radius: 1, pitch: 0.6, turns: 2 }), cam, { ...view, frames: 6 });
  assert.equal(helix.glyphs.length, 6);
  assert.ok(helix.glyphs.every((g) => g.T && g.N && g.B), "a regular helix point lost part of its frame");
  const seg = projectCurve(analyticCurve("LINE_SEGMENT", { from: [0, 0, 0], to: [1, 1, 0] }), cam, { ...view, frames: 3 });
  assert.ok(seg.glyphs.every((g) => g.T && g.N === null && g.B === null), "a straight segment was given N or B");
  const cusp = projectCurve(analyticCurve("CUSP", { scale: 1 }), cam, { ...view, frames: 5 });
  assert.equal(cusp.singular.length, 1, "the cusp's non-regular point is not marked exactly once");
  assert.equal(projectCurve(analyticCurve("CUSP", { scale: 1 }), cam, { ...view, frames: 4 }).singular.length, 1, "no frame sample on s = 0, and the cusp still marked once");
});

test("segments are painted far to near; a polyline shows its vertices and no frame", () => {
  const p = projectCurve(analyticCurve("HELIX", { radius: 1, pitch: 0.6, turns: 2 }), cam, view);
  for (let i = 1; i < p.segments.length; i += 1) assert.ok(p.segments[i - 1].depth >= p.segments[i].depth);
  const pts = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 1, 1]];
  const pl = projectCurve(polyline(pts), cam, { ...view, frames: 4 });
  assert.equal(pl.vertices.length, 4);
  assert.equal(pl.glyphs.length, 0, "a polyline was drawn with a smooth frame");
});

import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

test("the curve is entry 7, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.CURVE");
  assert.equal(k.order, 7);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("TORSION_UNDEFINED_NEAR_ZERO_CURVATURE"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.CURVE");
  assert.deepEqual(orderViolations(), []);
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), key);
});
