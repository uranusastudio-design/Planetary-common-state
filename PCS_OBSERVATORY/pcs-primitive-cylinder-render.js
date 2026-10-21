/**
 * pcs-primitive-cylinder-render.js — how a cylinder reaches the screen.
 *
 * Visibility is decided per component, exactly:
 *
 *   a cap is flat, so it faces the eye or it does not, as a cuboid face does;
 *   a lateral ruling at angle u has the horizontal normal (cos u, sin u, 0)
 *   along its whole length, so the ruling is visible when
 *   n·(eye − p) = cos u (ex − cx) + sin u (ey − cy) − r > 0,
 *   whatever its height.
 *
 * The two side silhouettes are the rulings where that is zero, solved in
 * closed form: u = α ± arccos(r/d), with d the eye's horizontal distance from
 * the axis and α its bearing. When the eye is within r of the axis (d ≤ r) —
 * looking down or up the barrel — there is no side silhouette: the lateral
 * surface is wholly hidden and the outline is a rim.
 *
 * A rim, like a cuboid edge, is visible when either surface it joins is.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { eyePosition, convexHull } from "./pcs-primitive-ellipsoid-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { COMPONENT, componentsAt, lateralPoint, wireframe, crossSections, surfacePoints } from "./pcs-primitive-cylinder.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const CYLINDER_STYLE = Object.freeze({
  outline: "#22d3ee",
  front: "rgba(34,211,238,0.85)",
  back: "rgba(159,183,213,0.30)",
  cap: "rgba(56,189,248,0.10)",
  lateral: "rgba(56,189,248,0.07)",
  section: "rgba(157,124,255,0.75)",
  center: "#9fb7d5",
  point: "rgba(125,211,252,0.9)",
  label: "#cfe8ff",
});

/** Whether the lateral ruling at angle u faces the eye. Independent of height. */
export function lateralVisible(k, u, eye) {
  return Math.cos(u) * (eye[0] - k.center[0]) + Math.sin(u) * (eye[1] - k.center[1]) - k.radius > 0;
}

/** Whether a cap faces the eye. */
export function capVisible(k, top, eye) {
  const z = k.center[2] + (top ? 1 : -1) * (k.height / 2);
  return top ? eye[2] - z > 0 : z - eye[2] > 0;
}

/** The two silhouette ruling angles, or none when the eye is within r of the axis. */
export function silhouetteAngles(k, eye) {
  const dx = eye[0] - k.center[0], dy = eye[1] - k.center[1];
  const d = Math.hypot(dx, dy);
  if (d <= k.radius) return Object.freeze([]);
  const alpha = Math.atan2(dy, dx), beta = Math.acos(k.radius / d);
  return Object.freeze([alpha - beta, alpha + beta]);
}

/** Whether a surface point (off the rims) faces the eye, by its component. */
export function pointVisible(k, p, eye) {
  const [c] = componentsAt(k, p);
  if (c === COMPONENT.TOP_CAP) return capVisible(k, true, eye);
  if (c === COMPONENT.BOTTOM_CAP) return capVisible(k, false, eye);
  return lateralVisible(k, Math.atan2(p[1] - k.center[1], p[0] - k.center[0]), eye);
}

/**
 * Project a cylinder: rims, rings and rulings with every segment classified,
 * the two silhouette rulings, cap visibility, the outline, and optionally the
 * sections and a surface point cloud.
 */
export function projectCylinder(k, cam, {
  cx, cy, scale, fov = 800, rings = {}, sections = false, cloud = 0, outlineSegments = 256,
}) {
  const at = (p) => project(p, cam, cx, cy, scale, fov);
  const flat = (p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const eye = eyePosition(cam, fov);
  const c = at(k.center);
  const caps = Object.freeze({ top: capVisible(k, true, eye), bottom: capVisible(k, false, eye) });
  const angleOf = (p) => Math.atan2(p[1] - k.center[1], p[0] - k.center[0]);

  const lines = wireframe(k, rings).map((line) => {
    const segments = [];
    for (let i = 0; i + 1 < line.points.length; i += 1) {
      const p = line.points[i], q = line.points[i + 1];
      const u = line.family === "RULING" ? line.angle : angleOf([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]);
      const side = lateralVisible(k, u, eye);
      const cap = line.family === "RIM" ? caps[line.position === "TOP" ? "top" : "bottom"] : false;
      segments.push(Object.freeze({ a: flat(p), b: flat(q), front: side || cap }));
    }
    return Object.freeze({ family: line.family, position: line.position ?? null, angle: line.angle ?? null, segments: Object.freeze(segments) });
  });

  const silhouettes = silhouetteAngles(k, eye).map((u) => Object.freeze({
    angle: u,
    a: flat(lateralPoint(k, u, -k.height / 2)),
    b: flat(lateralPoint(k, u, k.height / 2)),
  }));

  const rimSamples = [];
  for (let i = 0; i < outlineSegments; i += 1) {
    const u = (2 * Math.PI * i) / outlineSegments;
    rimSamples.push(at(lateralPoint(k, u, k.height / 2)), at(lateralPoint(k, u, -k.height / 2)));
  }
  for (const s of silhouettes) rimSamples.push(s.a, s.b);

  const projectedSections = sections
    ? crossSections(k).map((s) => Object.freeze({ plane: s.plane, shape: s.shape, size: s.size, points: Object.freeze(s.points.map(flat)) }))
    : [];

  const projectedCloud = cloud > 0
    ? surfacePoints(k, cloud).map((p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, front: pointVisible(k, p, eye) }); })
    : [];

  return Object.freeze({
    center: Object.freeze({ x: c.x, y: c.y, depth: c.depth }),
    caps,
    lines: Object.freeze(lines),
    silhouettes: Object.freeze(silhouettes),
    outline: convexHull(rimSamples),
    topCenter: flat([k.center[0], k.center[1], k.center[2] + k.height / 2]),
    sections: Object.freeze(projectedSections),
    cloud: Object.freeze(projectedCloud),
  });
}

/** Stroke a projected cylinder. */
export function drawCylinder(ctx, projected, style = CYLINDER_STYLE, {
  showWireframe = true, showSurfaces = false, showCloud = false, showSections = false, labels = false,
} = {}) {
  ctx.save();
  const rim = (pos) => projected.lines.find((l) => l.family === "RIM" && l.position === pos);
  const path = (line) => {
    ctx.beginPath();
    line.segments.forEach((s, i) => { if (i === 0) ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); });
  };

  if (showSurfaces) {
    ctx.fillStyle = style.lateral;
    ctx.beginPath();
    projected.outline.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
    for (const [pos, key] of [["TOP", "top"], ["BOTTOM", "bottom"]]) {
      ctx.fillStyle = projected.caps[key] ? style.cap : "rgba(56,189,248,0.03)";
      path(rim(pos));
      ctx.closePath();
      ctx.fill();
    }
  }

  const drawn = showWireframe ? projected.lines : projected.lines.filter((l) => l.family === "RIM");
  for (const [dash, color, width, want] of [[[3, 4], style.back, 1, false], [[], style.front, 1.1, true]]) {
    ctx.setLineDash(dash);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    for (const line of drawn) {
      for (const s of line.segments) if (s.front === want) { ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); }
    }
    ctx.stroke();
  }

  ctx.setLineDash([]);
  ctx.strokeStyle = style.outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const s of projected.silhouettes) { ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); }
  ctx.stroke();

  if (showCloud) {
    for (const p of projected.cloud) {
      ctx.fillStyle = p.front ? style.point : style.back;
      ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5);
    }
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

  if (labels) {
    ctx.fillStyle = style.label;
    ctx.font = "italic 13px ui-serif, Georgia, serif";
    // h beside the left silhouette, r along the top radius.
    const sil = [...projected.silhouettes].sort((p, q) => (p.a.x + p.b.x) - (q.a.x + q.b.x))[0];
    if (sil) ctx.fillText("h", (sil.a.x + sil.b.x) / 2 - 16, (sil.a.y + sil.b.y) / 2 + 4);
    const top = rim("TOP").segments[0].a;
    ctx.strokeStyle = style.label;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(projected.topCenter.x, projected.topCenter.y); ctx.lineTo(top.x, top.y); ctx.stroke();
    ctx.fillText("r", (projected.topCenter.x + top.x) / 2 - 3, (projected.topCenter.y + top.y) / 2 - 6);
  }

  ctx.fillStyle = style.center;
  ctx.beginPath();
  ctx.arc(projected.center.x, projected.center.y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
