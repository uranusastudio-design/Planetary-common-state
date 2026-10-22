/**
 * pcs-primitive-curve-render.js — how a curve reaches the screen.
 *
 * A curve is drawn as its image: a line through space, fitted to the view by
 * one offset and one scale (the curve itself is never changed). A line has
 * no area, so it hides nothing; segments are painted far to near so a nearer
 * stretch crosses over a farther one.
 *
 * Frame glyphs are drawn only where they exist: T, N and B at a regular
 * point; T alone on a straight stretch; nothing at a non-regular point, which
 * is marked instead. A polyline gets its vertices marked and no smooth frame.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { sample, frenetAt, FRAME_STATUS } from "./pcs-primitive-curve.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const CURVE_STYLE = Object.freeze({
  line: "#22d3ee",
  far: "rgba(34,211,238,0.35)",
  vertex: "#e0f2fe",
  T: "#f472b6", N: "#a78bfa", B: "#34d399",
  singular: "#f59e0b",
});

/** One offset and one scale that fit the curve's samples to ±target. */
export function curveViewTransform(points, target = 1.3) {
  const lo = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  const half = Math.max(...hi.map((x, k) => (x - lo[k]) / 2));
  return Object.freeze({ offset: Object.freeze(lo.map((x, k) => (x + hi[k]) / 2)), k: half > 0 ? target / half : 1 });
}

/**
 * Project a curve: segments far to near, polyline vertices, and frame glyphs
 * at `frames` evenly spaced parameters of an analytic curve.
 */
export function projectCurve(c, cam, { cx, cy, scale, fov = 800, samples = 240, frames = 0, glyph = 0.25 }) {
  const pts = sample(c, samples);
  const t = curveViewTransform(pts);
  const toView = (p) => [(p[0] - t.offset[0]) * t.k, (p[1] - t.offset[1]) * t.k, (p[2] - t.offset[2]) * t.k];
  const at = (p) => project(toView(p), cam, cx, cy, scale, fov);
  const flat = (p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const scr = pts.map(flat);
  const segments = [];
  for (let i = 1; i < scr.length; i += 1) segments.push(Object.freeze({ a: scr[i - 1], b: scr[i], depth: (scr[i - 1].depth + scr[i].depth) / 2 }));
  segments.sort((p, q) => q.depth - p.depth);

  const glyphs = [], singular = [];
  if (frames > 0 && c.representation === "ANALYTIC_CURVE") {
    const [a, b] = c.range;
    for (let i = 0; i < frames; i += 1) {
      const s = a + ((b - a) * (i + 0.5)) / frames;
      const f = frenetAt(c, s);
      const p = c.r(s), o = flat(p);
      if (f.status === FRAME_STATUS.NON_REGULAR) { singular.push(o); continue; }
      const len = glyph / t.k;
      const arrow = (v) => (v ? flat([p[0] + v[0] * len, p[1] + v[1] * len, p[2] + v[2] * len]) : null);
      glyphs.push(Object.freeze({ at: o, T: arrow(f.T), N: arrow(f.N), B: arrow(f.B), status: f.status }));
    }
    // The cusp family's non-regular point sits at s = 0; mark it wherever it is in range.
    // Marked once: a frame sample may already have landed on it.
    if (a < 0 && b > 0 && frenetAt(c, 0).status === FRAME_STATUS.NON_REGULAR) {
      const p0 = flat(c.r(0));
      if (!singular.some((q) => Math.hypot(q.x - p0.x, q.y - p0.y) < 1e-6)) singular.push(p0);
    }
  }
  return Object.freeze({
    transform: t,
    segments: Object.freeze(segments),
    vertices: Object.freeze(c.representation === "POLYLINE" ? scr : []),
    glyphs: Object.freeze(glyphs),
    singular: Object.freeze(singular),
  });
}

/** Stroke a projected curve. */
export function drawCurve(ctx, projected, style = CURVE_STYLE, { width = 1.8 } = {}) {
  ctx.save();
  ctx.lineCap = "round";
  const n = projected.segments.length;
  projected.segments.forEach((s, i) => {
    ctx.strokeStyle = i < n / 2 ? style.far : style.line;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
  });
  ctx.fillStyle = style.vertex;
  for (const v of projected.vertices) { ctx.beginPath(); ctx.arc(v.x, v.y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  for (const g of projected.glyphs) {
    for (const key of ["T", "N", "B"]) {
      if (!g[key]) continue;
      ctx.strokeStyle = style[key]; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(g.at.x, g.at.y); ctx.lineTo(g[key].x, g[key].y); ctx.stroke();
    }
  }
  ctx.strokeStyle = style.singular; ctx.lineWidth = 1.6;
  for (const s of projected.singular) { ctx.beginPath(); ctx.arc(s.x, s.y, 5, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
}
