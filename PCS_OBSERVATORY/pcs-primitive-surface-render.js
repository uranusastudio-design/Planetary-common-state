/**
 * pcs-primitive-surface-render.js — how a surface reaches the screen.
 *
 * A surface is drawn as its u- and v-lines (for an implicit surface, lines
 * traced on its zero set), fitted to the view by one offset and one scale;
 * segments are painted far to near. Nothing drawn here feeds back into the
 * geometry: line density, colour and fitting never change r, F, K or H.
 *
 * Normals are drawn only where the surface gives one. Where it refuses, the
 * point is marked, and the mark says which refusal it is: an amber ring for a
 * chart that degenerates (PARAMETERIZATION_SINGULAR, the surface is regular
 * there), a red ring with a cross for a GEOMETRIC_SINGULARITY. On a
 * non-orientable surface the normal is carried round its reversing loop and
 * the start and end are drawn in two colours.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { curveViewTransform } from "./pcs-primitive-curve-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  SURFACE_STATUS, SINGULARITY, ORIENTABILITY,
  isoLines, parametricAt, implicitAt, orientability,
} from "./pcs-primitive-surface.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const SURFACE_STYLE = Object.freeze({
  u: "#22d3ee", v: "#38bdf8",
  far: "rgba(34,211,238,0.28)",
  normal: "#34d399",
  loopStart: "#34d399", loopEnd: "#f472b6", loopPath: "rgba(244,114,182,0.7)",
  parameterization: "#f59e0b",
  geometric: "#ef4444",
});

const unit = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return [a[0] / n, a[1] / n, a[2] / n]; };
const crossOf = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Points on the surface where it refuses: the ends of the chart and the trace's middle. */
function candidates(s) {
  if (s.representation === "PARAMETRIC_SURFACE") {
    const [[a, b], [c, d]] = s.domain, m = (c + d) / 2;
    return [[a, m], [b, m]].map(([u, v]) => ({ u, v, at: parametricAt(s, u, v) }));
  }
  const [[a, b], [c]] = s.traceDomain;
  return [a, (a + b) / 2, b].map((t) => s.trace(t, c)).filter((p) => Math.abs(s.F(p)) < 1e-9).map((p) => ({ at: implicitAt(s, p) }));
}

/** Evenly spread points where a normal is asked for. */
function normalSites(s, n) {
  const out = [];
  if (n <= 0) return out;
  const [[a, b], [c, d]] = s.representation === "PARAMETRIC_SURFACE" ? s.domain : s.traceDomain;
  for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) {
    const u = a + ((b - a) * (i + 0.5)) / n, v = c + ((d - c) * (j + 0.5)) / n;
    out.push(s.representation === "PARAMETRIC_SURFACE" ? parametricAt(s, u, v) : implicitAt(s, s.trace(u, v)));
  }
  return out;
}

/**
 * Project a surface: line segments far to near, normals where they exist,
 * refusal marks, and, for a non-orientable surface, the reversing loop.
 */
export function projectSurface(s, cam, { cx, cy, scale, fov = 800, lines = { u: 14, v: 14, samples: 64 }, normals = 0, glyph = 0.22, loop = false }) {
  const iso = isoLines(s, lines);
  const all = iso.flatMap((l) => l.points);
  const t = curveViewTransform(all);
  const toView = (p) => [(p[0] - t.offset[0]) * t.k, (p[1] - t.offset[1]) * t.k, (p[2] - t.offset[2]) * t.k];
  const flat = (p) => { const r = project(toView(p), cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const len = glyph / t.k;
  const tip = (p, n) => flat([p[0] + n[0] * len, p[1] + n[1] * len, p[2] + n[2] * len]);

  const segments = [];
  for (const l of iso) {
    const pts = l.points.map(flat);
    for (let i = 1; i < pts.length; i += 1) segments.push(Object.freeze({ a: pts[i - 1], b: pts[i], family: l.family, depth: (pts[i - 1].depth + pts[i].depth) / 2 }));
  }
  segments.sort((p, q) => q.depth - p.depth);

  const arrows = normalSites(s, normals).filter((r) => r.normal && r.status !== SURFACE_STATUS.NON_REGULAR)
    .map((r) => Object.freeze({ at: flat(r.point), tip: tip(r.point, r.normal) }));

  const marks = [];
  for (const { at } of candidates(s)) {
    if (at.status !== SURFACE_STATUS.NON_REGULAR) continue;
    const o = flat(at.point);
    if (marks.some((m) => Math.hypot(m.at.x - o.x, m.at.y - o.y) < 1e-6)) continue;
    marks.push(Object.freeze({ at: o, reason: at.reason, geometry: at.geometry }));
  }

  let reversal = null;
  if (loop && s.representation === "PARAMETRIC_SURFACE") {
    const o = orientability(s);
    if (o.status === ORIENTABILITY.NON_ORIENTABLE) {
      const [[u0, v0], [u1, v1]] = o.loop, steps = 48, path = [], glyphs = [];
      let n = null, start = null;
      for (let i = 0; i <= steps; i += 1) {
        const u = u0 + ((u1 - u0) * i) / steps, v = v0 + ((v1 - v0) * i) / steps, p = s.r(u, v);
        const next = unit(crossOf(s.ru(u, v), s.rv(u, v)));
        n = n && next[0] * n[0] + next[1] * n[1] + next[2] * n[2] < 0 ? next.map((x) => -x) : next;
        if (!start) start = n;
        path.push(flat(p));
        if (i % 6 === 0) glyphs.push(Object.freeze({ at: flat(p), tip: tip(p, n), end: i === steps, start: i === 0 }));
      }
      reversal = Object.freeze({ path: Object.freeze(path), glyphs: Object.freeze(glyphs), endDotStart: n[0] * start[0] + n[1] * start[1] + n[2] * start[2] });
    }
  }

  return Object.freeze({
    transform: t, segments: Object.freeze(segments),
    normals: Object.freeze(arrows), marks: Object.freeze(marks), reversal,
  });
}

/** Stroke a projected surface. */
export function drawSurface(ctx, projected, style = SURFACE_STYLE, { width = 1.1 } = {}) {
  ctx.save();
  ctx.lineCap = "round";
  const n = projected.segments.length;
  projected.segments.forEach((sg, i) => {
    ctx.strokeStyle = i < n / 2 ? style.far : style[sg.family];
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(sg.a.x, sg.a.y); ctx.lineTo(sg.b.x, sg.b.y); ctx.stroke();
  });
  ctx.strokeStyle = style.normal; ctx.lineWidth = 1.3;
  for (const a of projected.normals) { ctx.beginPath(); ctx.moveTo(a.at.x, a.at.y); ctx.lineTo(a.tip.x, a.tip.y); ctx.stroke(); }
  if (projected.reversal) {
    const r = projected.reversal;
    ctx.strokeStyle = style.loopPath; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.beginPath(); r.path.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.setLineDash([]);
    for (const g of r.glyphs) {
      ctx.strokeStyle = g.end ? style.loopEnd : style.loopStart; ctx.lineWidth = g.start || g.end ? 2.4 : 1.4;
      ctx.beginPath(); ctx.moveTo(g.at.x, g.at.y); ctx.lineTo(g.tip.x, g.tip.y); ctx.stroke();
    }
  }
  for (const m of projected.marks) {
    const geometric = m.geometry === SINGULARITY.GEOMETRIC_SINGULARITY;
    ctx.strokeStyle = geometric ? style.geometric : style.parameterization; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(m.at.x, m.at.y, 6, 0, Math.PI * 2); ctx.stroke();
    if (geometric) { ctx.beginPath(); ctx.moveTo(m.at.x - 4, m.at.y - 4); ctx.lineTo(m.at.x + 4, m.at.y + 4); ctx.moveTo(m.at.x + 4, m.at.y - 4); ctx.lineTo(m.at.x - 4, m.at.y + 4); ctx.stroke(); }
  }
  ctx.restore();
}
