/**
 * pcs-primitive-cuboid-render.js — how a cuboid reaches the screen.
 *
 * A box is decided face by face. Each face is flat, so it faces the camera or
 * it does not, everywhere at once: its outward normal against the direction
 * from the face to the eye. That is exact under this perspective projection;
 * no sampling is involved.
 *
 * An edge is visible when either face it joins is visible. An edge between a
 * visible face and a hidden one is on the silhouette, and it is drawn solid:
 * it is the outline. Only an edge whose two faces are both hidden is dashed.
 *
 * Eye position comes from the frozen ellipsoid renderer, so all primitives
 * agree on where the camera is.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { eyePosition, convexHull } from "./pcs-primitive-ellipsoid-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { vertices, EDGES, FACES, faceCenter, crossSections, surfacePoints, facesAt } from "./pcs-primitive-cuboid.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const CUBOID_STYLE = Object.freeze({
  outline: "#22d3ee",
  front: "rgba(34,211,238,0.9)",
  back: "rgba(159,183,213,0.32)",
  face: "rgba(56,189,248,0.10)",
  faceEdge: "rgba(34,211,238,0.9)",
  section: "rgba(157,124,255,0.75)",
  vertex: "#e0f2fe",
  center: "#9fb7d5",
  point: "rgba(125,211,252,0.9)",
  label: "#cfe8ff",
});

/** Whether a face turns towards the eye. Exact for a flat face. */
export function faceVisible(q, face, eye) {
  const c = faceCenter(q, face);
  const n = face.normal;
  return n[0] * (eye[0] - c[0]) + n[1] * (eye[1] - c[1]) + n[2] * (eye[2] - c[2]) > 0;
}

/** Faces an edge joins: the two faces whose vertex loops contain both ends. */
const EDGE_FACES = EDGES.map((e) => FACES.filter((f) => f.vertices.includes(e.a) && f.vertices.includes(e.b)));

/**
 * Project a cuboid: vertices, faces with visibility, edges classified as
 * visible, silhouette or hidden, the outline, and optionally the sections and
 * a surface point cloud.
 */
export function projectCuboid(q, cam, { cx, cy, scale, fov = 800, sections = false, cloud = 0 }) {
  const at = (p) => project(p, cam, cx, cy, scale, fov);
  const eye = eyePosition(cam, fov);
  const v = vertices(q);
  const pv = v.map((p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); });
  const c = at(q.center);

  const faces = FACES.map((f) => Object.freeze({
    id: f.id, axis: f.axis, sign: f.sign,
    visible: faceVisible(q, f, eye),
    depth: f.vertices.reduce((s, k) => s + pv[k].depth, 0) / 4,
    points: Object.freeze(f.vertices.map((k) => pv[k])),
  }));
  const visibleIds = new Set(faces.filter((f) => f.visible).map((f) => f.id));

  const edges = EDGES.map((e, i) => {
    const seen = EDGE_FACES[i].map((f) => visibleIds.has(f.id));
    const kind = seen[0] && seen[1] ? "FRONT" : seen[0] || seen[1] ? "SILHOUETTE" : "HIDDEN";
    return Object.freeze({ axis: e.axis, a: e.a, b: e.b, from: pv[e.a], to: pv[e.b], kind, front: kind !== "HIDDEN" });
  });

  const projectedSections = sections
    ? crossSections(q).map((s) => Object.freeze({
        plane: s.plane, size: s.size,
        points: Object.freeze(s.points.map((p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y }); })),
      }))
    : [];

  const projectedCloud = cloud > 0
    ? surfacePoints(q, cloud).map((p) => {
        const r = at(p);
        const [face] = facesAt(q, p);
        return Object.freeze({ x: r.x, y: r.y, front: visibleIds.has(face.id) });
      })
    : [];

  return Object.freeze({
    center: Object.freeze({ x: c.x, y: c.y, depth: c.depth }),
    vertices: Object.freeze(pv),
    faces: Object.freeze(faces),
    edges: Object.freeze(edges),
    outline: convexHull(pv),
    sections: Object.freeze(projectedSections),
    cloud: Object.freeze(projectedCloud),
  });
}

/**
 * Where to put the a, b, c dimension labels: for each axis, the visible edge
 * along it that sits lowest on screen (for x and y) or furthest left (for z),
 * which is where a drafter would dimension it.
 */
export function dimensionEdges(projected) {
  const pick = (axis, score) => {
    const candidates = projected.edges.filter((e) => e.axis === axis && e.front);
    if (candidates.length === 0) return null;
    return candidates.reduce((best, e) => (score(e) > score(best) ? e : best));
  };
  const midY = (e) => (e.from.y + e.to.y) / 2;
  const midX = (e) => (e.from.x + e.to.x) / 2;
  return Object.freeze({ x: pick("x", midY), y: pick("y", midY), z: pick("z", (e) => -midX(e)) });
}

/** Stroke a projected cuboid. */
export function drawCuboid(ctx, projected, style = CUBOID_STYLE, {
  showEdges = true, showFaces = false, showCloud = false, showSections = false, labels = null,
} = {}) {
  ctx.save();

  if (showFaces) {
    // Hidden faces first, far to near, so the visible ones sit on top.
    const order = [...projected.faces].sort((f, g) => g.depth - f.depth);
    for (const f of order) {
      ctx.fillStyle = f.visible ? style.face : "rgba(56,189,248,0.04)";
      ctx.beginPath();
      f.points.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.closePath();
      ctx.fill();
    }
  }

  if (showEdges || showFaces) {
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = style.back;
    ctx.beginPath();
    for (const e of projected.edges) if (e.kind === "HIDDEN") { ctx.moveTo(e.from.x, e.from.y); ctx.lineTo(e.to.x, e.to.y); }
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = style.front;
    ctx.beginPath();
    for (const e of projected.edges) if (e.kind !== "HIDDEN") { ctx.moveTo(e.from.x, e.from.y); ctx.lineTo(e.to.x, e.to.y); }
    ctx.stroke();

    ctx.fillStyle = style.vertex;
    for (const v of projected.vertices) { ctx.beginPath(); ctx.arc(v.x, v.y, 2.2, 0, Math.PI * 2); ctx.fill(); }
  }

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
    const dims = dimensionEdges(projected);
    ctx.fillStyle = style.label;
    ctx.font = "italic 13px ui-serif, Georgia, serif";
    for (const [axis, text] of Object.entries(labels)) {
      const e = dims[axis];
      if (!e) continue;
      const mx = (e.from.x + e.to.x) / 2, my = (e.from.y + e.to.y) / 2;
      // Push the label away from the box's projected centre.
      const dx = mx - projected.center.x, dy = my - projected.center.y;
      const len = Math.hypot(dx, dy) || 1;
      ctx.fillText(text, mx + (dx / len) * 14 - 4, my + (dy / len) * 14 + 4);
    }
  }

  ctx.fillStyle = style.center;
  ctx.beginPath();
  ctx.arc(projected.center.x, projected.center.y, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
