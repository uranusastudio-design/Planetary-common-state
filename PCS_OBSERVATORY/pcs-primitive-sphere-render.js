/**
 * pcs-primitive-sphere-render.js — how a sphere reaches the screen.
 *
 * Split in two. `projectSphere` is pure: it takes a sphere and a camera and
 * returns the outline and the rings, with every ring segment classified as
 * facing the camera or not. `drawSphere` only turns that into strokes. The
 * decision of what is visible can therefore be tested without a canvas.
 *
 * It uses the viewer's existing `project` rather than a second projection.
 * That projection is very nearly orthographic (fov 800 against camera
 * distances of 0.5–40), so the outline is computed from the projected surface
 * rather than assumed to be a circle, and the test checks how close to one it
 * is instead of taking it for granted.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { surfacePoints, wireframe } from "./pcs-primitive-sphere.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const SPHERE_STYLE = Object.freeze({
  outline: "#22d3ee",
  front: "rgba(34,211,238,0.85)",
  back: "rgba(159,183,213,0.28)",
  center: "#9fb7d5",
});

/**
 * Project a sphere.
 *
 * A surface point faces the camera when it is nearer than the centre: the
 * projection's depth is linear in the camera-frame z, so depth(p) − depth(c)
 * is r times the normal's camera-frame z component.
 */
export function projectSphere(s, cam, { cx, cy, scale, fov = 800, rings = {}, outlineSamples = 2400 }) {
  const at = (p) => project(p, cam, cx, cy, scale, fov);
  const c = at(s.center);

  let outline = 0;
  for (const p of surfacePoints(s, outlineSamples)) {
    const q = at(p);
    outline = Math.max(outline, Math.hypot(q.x - c.x, q.y - c.y));
  }

  const projectedRings = wireframe(s, rings).map((ring) => {
    const pts = ring.points.map(at);
    const segments = [];
    for (let k = 0; k + 1 < pts.length; k += 1) {
      const a = pts[k], b = pts[k + 1];
      // A segment is front-facing when its midpoint is nearer than the centre.
      const depth = (a.depth + b.depth) / 2;
      const front = depth < c.depth;
      segments.push(Object.freeze({ a: Object.freeze({ x: a.x, y: a.y }), b: Object.freeze({ x: b.x, y: b.y }), depth, front }));
    }
    return Object.freeze({ family: ring.family, segments: Object.freeze(segments) });
  });

  return Object.freeze({
    center: Object.freeze({ x: c.x, y: c.y, depth: c.depth }),
    outlineRadius: outline,
    rings: Object.freeze(projectedRings),
  });
}

/** Stroke a projected sphere: hidden segments first and faint, visible ones on top. */
export function drawSphere(ctx, projected, style = SPHERE_STYLE) {
  ctx.save();
  ctx.lineWidth = 1;

  ctx.setLineDash([3, 4]);
  ctx.strokeStyle = style.back;
  ctx.beginPath();
  for (const ring of projected.rings) {
    for (const seg of ring.segments) if (!seg.front) { ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); }
  }
  ctx.stroke();

  ctx.setLineDash([]);
  ctx.strokeStyle = style.front;
  ctx.beginPath();
  for (const ring of projected.rings) {
    for (const seg of ring.segments) if (seg.front) { ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); }
  }
  ctx.stroke();

  ctx.strokeStyle = style.outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(projected.center.x, projected.center.y, projected.outlineRadius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = style.center;
  ctx.beginPath();
  ctx.arc(projected.center.x, projected.center.y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
