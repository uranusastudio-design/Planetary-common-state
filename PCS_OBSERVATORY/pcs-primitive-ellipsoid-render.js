/**
 * pcs-primitive-ellipsoid-render.js — how an ellipsoid reaches the screen.
 *
 * Two things the sphere renderer could get away with and this one cannot.
 *
 * The outline is not a circle, so it is the convex hull of the projected
 * surface — correct for any convex body under this projection, not a shape
 * assumed in advance.
 *
 * Visibility is not "nearer than the centre". On a sphere the normal is the
 * radial direction, so depth ordering and facing agree; on a stretched
 * ellipsoid they do not, and a flattened one viewed obliquely would hide the
 * wrong half. A point faces the camera when its outward normal points back
 * towards the eye, so that is what is computed.
 *
 * `projectEllipsoid` is pure and returns the classification; `drawEllipsoid`
 * only strokes it.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { normalAt, surfacePoints, wireframe, crossSections } from "./pcs-primitive-ellipsoid.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const ELLIPSOID_STYLE = Object.freeze({
  outline: "#22d3ee",
  front: "rgba(34,211,238,0.85)",
  back: "rgba(159,183,213,0.28)",
  section: "rgba(157,124,255,0.75)",
  center: "#9fb7d5",
  point: "rgba(125,211,252,0.9)",
});

/**
 * Where the eye sits in world coordinates, for the viewer's own `project`.
 *
 * That projection maps a world point to depth = cam.radius + f·p, with
 * f = (−sinθ cosφ, cosθ cosφ, −sinφ), and scales by fov/(fov + depth). The
 * eye is where that scale diverges, depth = −fov, so it lies at
 * −(cam.radius + fov)·f.
 */
export function eyePosition(cam, fov = 800) {
  const f = [
    -Math.sin(cam.theta) * Math.cos(cam.phi),
    Math.cos(cam.theta) * Math.cos(cam.phi),
    -Math.sin(cam.phi),
  ];
  const d = -(cam.radius + fov);
  return Object.freeze([f[0] * d, f[1] * d, f[2] * d]);
}

/** True when the outward normal at a surface point turns back towards the eye. */
export function facesCamera(e, p, eye) {
  const n = normalAt(e, p);
  return n[0] * (eye[0] - p[0]) + n[1] * (eye[1] - p[1]) + n[2] * (eye[2] - p[2]) > 0;
}

/** Convex hull of 2D points, counter-clockwise in screen coordinates (monotone chain). */
export function convexHull(points) {
  const pts = [...points].sort((p, q) => (p.x - q.x) || (p.y - q.y));
  if (pts.length < 3) return Object.freeze(pts.map((p) => Object.freeze({ x: p.x, y: p.y })));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  const hull = [...half(pts), ...half([...pts].reverse())];
  return Object.freeze(hull.map((p) => Object.freeze({ x: p.x, y: p.y })));
}

/**
 * Project an ellipsoid: its centre, its outline, its rings with every segment
 * classified as facing the camera or not, and optionally the three coordinate
 * cross-sections and a surface point cloud.
 */
export function projectEllipsoid(e, cam, {
  cx, cy, scale, fov = 800, rings = {}, outlineSamples = 2000, sections = false, cloud = 0,
}) {
  const at = (p) => project(p, cam, cx, cy, scale, fov);
  const eye = eyePosition(cam, fov);
  const c = at(e.center);

  const samples = surfacePoints(e, outlineSamples);
  const outline = convexHull(samples.map(at));

  const projectedRings = wireframe(e, rings).map((ring) => {
    const segments = [];
    for (let k = 0; k + 1 < ring.points.length; k += 1) {
      const p = ring.points[k], q = ring.points[k + 1];
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
      // The midpoint is not on the surface; project it out onto it before
      // asking which way the surface faces there.
      const a = at(p), b = at(q);
      const front = facesCamera(e, nearestOnSurface(e, mid), eye);
      segments.push(Object.freeze({
        a: Object.freeze({ x: a.x, y: a.y }), b: Object.freeze({ x: b.x, y: b.y }),
        depth: (a.depth + b.depth) / 2, front,
      }));
    }
    return Object.freeze({ family: ring.family, segments: Object.freeze(segments) });
  });

  const projectedSections = sections
    ? crossSections(e).map((s) => Object.freeze({
        plane: s.plane,
        semiAxes: s.semiAxes,
        points: Object.freeze(s.points.map((p) => { const q = at(p); return Object.freeze({ x: q.x, y: q.y }); })),
      }))
    : [];

  const projectedCloud = cloud > 0
    ? surfacePoints(e, cloud).map((p) => {
        const q = at(p);
        return Object.freeze({ x: q.x, y: q.y, front: facesCamera(e, p, eye) });
      })
    : [];

  return Object.freeze({
    center: Object.freeze({ x: c.x, y: c.y, depth: c.depth }),
    outline,
    extent: extentOf(outline, c),
    rings: Object.freeze(projectedRings),
    sections: Object.freeze(projectedSections),
    cloud: Object.freeze(projectedCloud),
  });
}

/** The point of the surface radially nearest a point, along the unit-sphere frame. */
function nearestOnSurface(e, p) {
  const u = [0, 1, 2].map((i) => (p[i] - e.center[i]) / e.semiAxes[i]);
  const n = Math.hypot(...u) || 1;
  return [0, 1, 2].map((i) => e.center[i] + (e.semiAxes[i] * u[i]) / n);
}

/** Half-width and half-height of the outline, and how far it is from a circle. */
function extentOf(outline, c) {
  if (outline.length === 0) return Object.freeze({ halfWidth: 0, halfHeight: 0, circularity: 1 });
  const dx = outline.map((p) => Math.abs(p.x - c.x));
  const dy = outline.map((p) => Math.abs(p.y - c.y));
  const halfWidth = Math.max(...dx), halfHeight = Math.max(...dy);
  const r = outline.map((p) => Math.hypot(p.x - c.x, p.y - c.y));
  return Object.freeze({
    halfWidth, halfHeight,
    circularity: Math.min(...r) / Math.max(...r),
  });
}

/** Stroke a projected ellipsoid: hidden segments first and faint, visible ones on top. */
export function drawEllipsoid(ctx, projected, style = ELLIPSOID_STYLE, { showWireframe = true, showCloud = false, showSections = false } = {}) {
  ctx.save();
  ctx.lineWidth = 1;

  if (showWireframe) {
    for (const [dash, color, want] of [[[3, 4], style.back, false], [[], style.front, true]]) {
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.beginPath();
      for (const ring of projected.rings) {
        for (const seg of ring.segments) if (seg.front === want) { ctx.moveTo(seg.a.x, seg.a.y); ctx.lineTo(seg.b.x, seg.b.y); }
      }
      ctx.stroke();
    }
  }

  if (showCloud) {
    for (const p of projected.cloud) {
      ctx.fillStyle = p.front ? style.point : style.back;
      ctx.fillRect(p.x - 0.75, p.y - 0.75, 1.5, 1.5);
    }
  }

  if (showSections) {
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = style.section;
    for (const s of projected.sections) {
      ctx.beginPath();
      s.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
  }

  ctx.setLineDash([]);
  ctx.strokeStyle = style.outline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  projected.outline.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = style.center;
  ctx.beginPath();
  ctx.arc(projected.center.x, projected.center.y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
