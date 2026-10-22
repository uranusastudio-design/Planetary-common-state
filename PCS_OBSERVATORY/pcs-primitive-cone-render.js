/**
 * pcs-primitive-cone-render.js — how a cone reaches the screen.
 *
 * Visibility is decided per component, exactly:
 *
 *   the base is flat, so it faces the eye or it does not;
 *   a generator at bearing u has one normal n(u) = (h cos u, h sin u, r)/ℓ
 *   along its whole length, and n is perpendicular to the generator, so
 *   n·(eye − p) = n·(eye − V) for every p on it. The generator is visible
 *   when that is positive:
 *       h [cos u (ex − cx) + sin u (ey − cy)] + r (ez − Vz) > 0.
 *
 * The silhouette generators are where it is zero: with D = h·d (d the eye's
 * horizontal distance from the axis) and α its bearing,
 *       cos(u − α) = −r (ez − Vz) / D.
 * When the right side leaves [−1, 1] there is no side silhouette: the eye is
 * inside the vertex's normal cone — above V, where every generator faces it,
 * or below the base, where none does. These are the camera-above and
 * camera-below cases the acceptance suite checks.
 *
 * A rim point is visible when the generator through it or the base is.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { eyePosition, convexHull } from "./pcs-primitive-ellipsoid-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { COMPONENT, componentsAt, lateralPoint, vertex, wireframe, crossSections, surfacePoints } from "./pcs-primitive-cone.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const CONE_STYLE = Object.freeze({
  outline: "#22d3ee",
  front: "rgba(34,211,238,0.85)",
  back: "rgba(159,183,213,0.30)",
  base: "rgba(56,189,248,0.10)",
  lateral: "rgba(56,189,248,0.07)",
  section: "rgba(157,124,255,0.75)",
  vertex: "#fbbf24",
  center: "#9fb7d5",
  point: "rgba(125,211,252,0.9)",
  label: "#cfe8ff",
});

/** n(u)·(eye − V), up to the positive factor 1/ℓ. */
function facing(k, u, eye) {
  const V = vertex(k);
  return k.height * (Math.cos(u) * (eye[0] - k.center[0]) + Math.sin(u) * (eye[1] - k.center[1])) + k.radius * (eye[2] - V[2]);
}

/** Whether the generator at bearing u faces the eye. Independent of the point along it. */
export function generatorVisible(k, u, eye) {
  return facing(k, u, eye) > 0;
}

/** Whether the base faces the eye. */
export function baseVisible(k, eye) {
  return k.center[2] - k.height / 2 - eye[2] > 0;
}

/**
 * The two silhouette generator bearings, or none — with the reason, since
 * "none" means opposite things above the vertex and below the base.
 */
export function silhouetteAngles(k, eye) {
  const dx = eye[0] - k.center[0], dy = eye[1] - k.center[1];
  const D = k.height * Math.hypot(dx, dy);
  const rhs = -k.radius * (eye[2] - vertex(k)[2]);
  if (D === 0 || Math.abs(rhs) >= D) {
    return Object.freeze({ angles: Object.freeze([]), lateral: rhs < 0 ? "ALL_VISIBLE" : "ALL_HIDDEN" });
  }
  const alpha = Math.atan2(dy, dx), beta = Math.acos(rhs / D);
  return Object.freeze({ angles: Object.freeze([alpha - beta, alpha + beta]), lateral: "PARTIAL" });
}

/** Whether a surface point (not V, not the rim) faces the eye, by its component. */
export function pointVisible(k, p, eye) {
  const [c] = componentsAt(k, p);
  if (c === COMPONENT.BASE) return baseVisible(k, eye);
  return generatorVisible(k, Math.atan2(p[1] - k.center[1], p[0] - k.center[0]), eye);
}

/**
 * Project a cone: rim, rings and generators with every segment classified,
 * the silhouette generators, base visibility, the vertex, the outline, and
 * optionally the sections and a surface point cloud.
 */
export function projectCone(k, cam, {
  cx, cy, scale, fov = 800, rings = {}, sections = false, cloud = 0, outlineSegments = 256,
}) {
  const at = (p) => project(p, cam, cx, cy, scale, fov);
  const flat = (p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const eye = eyePosition(cam, fov);
  const c = at(k.center);
  const base = baseVisible(k, eye);
  const bearing = (p) => Math.atan2(p[1] - k.center[1], p[0] - k.center[0]);

  const lines = wireframe(k, rings).map((line) => {
    const segments = [];
    for (let i = 0; i + 1 < line.points.length; i += 1) {
      const p = line.points[i], q = line.points[i + 1];
      const u = line.family === "GENERATOR" ? line.angle : bearing([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
      const side = generatorVisible(k, u, eye);
      segments.push(Object.freeze({ a: flat(p), b: flat(q), front: side || (line.family === "RIM" && base) }));
    }
    return Object.freeze({ family: line.family, angle: line.angle ?? null, segments: Object.freeze(segments) });
  });

  const sil = silhouetteAngles(k, eye);
  const silhouettes = sil.angles.map((u) => Object.freeze({ angle: u, a: flat(vertex(k)), b: flat(lateralPoint(k, u, 1)) }));

  const samples = [at(vertex(k))];
  for (let i = 0; i < outlineSegments; i += 1) samples.push(at(lateralPoint(k, (2 * Math.PI * i) / outlineSegments, 1)));
  for (const s of silhouettes) samples.push(s.b);

  return Object.freeze({
    center: Object.freeze({ x: c.x, y: c.y, depth: c.depth }),
    vertex: flat(vertex(k)),
    baseCenter: flat([k.center[0], k.center[1], k.center[2] - k.height / 2]),
    base,
    lateral: sil.lateral,
    lines: Object.freeze(lines),
    silhouettes: Object.freeze(silhouettes),
    outline: convexHull(samples),
    sections: Object.freeze(sections
      ? crossSections(k).map((s) => Object.freeze({ plane: s.plane, shape: s.shape, size: s.size, points: Object.freeze(s.points.map(flat)) }))
      : []),
    cloud: Object.freeze(cloud > 0
      ? surfacePoints(k, cloud).map((p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, front: pointVisible(k, p, eye) }); })
      : []),
  });
}

/** Stroke a projected cone. */
export function drawCone(ctx, projected, style = CONE_STYLE, {
  showWireframe = true, showSurfaces = false, showCloud = false, showSections = false, labels = false,
} = {}) {
  ctx.save();
  const rim = projected.lines.find((l) => l.family === "RIM");

  if (showSurfaces) {
    ctx.fillStyle = style.lateral;
    ctx.beginPath();
    projected.outline.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = projected.base ? style.base : "rgba(56,189,248,0.03)";
    ctx.beginPath();
    rim.segments.forEach((s, i) => { if (i === 0) ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); });
    ctx.closePath();
    ctx.fill();
  }

  const drawn = showWireframe ? projected.lines : [rim];
  for (const [dash, color, width, want] of [[[3, 4], style.back, 1, false], [[], style.front, 1.1, true]]) {
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const line of drawn) for (const s of line.segments) if (s.front === want) { ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); }
    ctx.stroke();
  }

  ctx.setLineDash([]);
  ctx.strokeStyle = style.outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const s of projected.silhouettes) { ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); }
  ctx.stroke();

  if (showCloud) {
    for (const p of projected.cloud) { ctx.fillStyle = p.front ? style.point : style.back; ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5); }
  }

  if (showSections) {
    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = style.section;
    for (const s of projected.sections) {
      ctx.beginPath();
      s.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // The vertex is marked: it is the one point where the surface is not smooth.
  ctx.fillStyle = style.vertex;
  ctx.beginPath(); ctx.arc(projected.vertex.x, projected.vertex.y, 2.6, 0, Math.PI * 2); ctx.fill();

  if (labels) {
    ctx.fillStyle = style.label;
    ctx.font = "italic 13px ui-serif, Georgia, serif";
    ctx.fillText("V", projected.vertex.x + 6, projected.vertex.y - 4);
    const sil = [...projected.silhouettes].sort((p, q) => (p.a.x + p.b.x) - (q.a.x + q.b.x))[0];
    if (sil) ctx.fillText("h", Math.min(sil.a.x, sil.b.x) - 14, (sil.a.y + sil.b.y) / 2);
    const edge = rim.segments[0].a;
    ctx.strokeStyle = style.label; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(projected.baseCenter.x, projected.baseCenter.y); ctx.lineTo(edge.x, edge.y); ctx.stroke();
    ctx.fillText("r", (projected.baseCenter.x + edge.x) / 2 - 3, (projected.baseCenter.y + edge.y) / 2 - 6);
  }

  ctx.fillStyle = style.center;
  ctx.beginPath(); ctx.arc(projected.center.x, projected.center.y, 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
