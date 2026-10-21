/**
 * pcs-primitive-mesh-render.js — how a mesh reaches the screen.
 *
 * Triangles are filled back to front by their depth and their edges drawn,
 * fitted to the view by one offset and one scale. Shading is flat and comes
 * from the face's own normal; it is light, not geometry, and no smooth
 * surface is implied by it.
 *
 * What the drawing says out loud: a degenerate triangle gets no normal and
 * no shading, and is marked; a boundary edge is drawn in one colour, an edge
 * with three or more faces in another, a bow-tie vertex is ringed. Face
 * normals and the derived vertex normals are drawn only when asked for, and
 * the derived ones are drawn in their own colour because they are a
 * rendering quantity.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { curveViewTransform } from "./pcs-primitive-curve-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { FACE_STATUS, faceGeometry, vertexNormals, edgeReport, vertexLinks, orientationReport } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const MESH_STYLE = Object.freeze({
  face: [120, 190, 225],                 // flat-shaded base colour
  edge: "rgba(148, 214, 255, 0.55)",
  boundary: "#f59e0b",
  nonManifold: "#ef4444",
  clash: "#f472b6",
  bowTie: "#ef4444",
  faceNormal: "#34d399",
  vertexNormal: "#a78bfa",
  degenerate: "#f59e0b",
});

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);

/**
 * Project a mesh: shaded faces back to front, edges by kind, and the glyphs
 * that were asked for. `light` is a direction; shading never changes the mesh.
 */
export function projectMesh(m, cam, { cx, cy, scale, fov = 800, faceNormals = false, derivedNormals = false, glyph = 0.25, light = [0.4, -0.6, 0.7] }) {
  const t = curveViewTransform(m.vertices);
  const toView = (p) => [(p[0] - t.offset[0]) * t.k, (p[1] - t.offset[1]) * t.k, (p[2] - t.offset[2]) * t.k];
  const flat = (p) => { const r = project(toView(p), cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const screen = m.vertices.map(flat);
  const L = norm(light) > 0 ? light.map((x) => x / norm(light)) : [0, 0, 1];
  const len = glyph / t.k;
  const tip = (p, n) => flat([p[0] + n[0] * len, p[1] + n[1] * len, p[2] + n[2] * len]);
  const centroid = (f) => [0, 1, 2].map((k) => (m.vertices[f[0]][k] + m.vertices[f[1]][k] + m.vertices[f[2]][k]) / 3);

  const faces = m.faces.map((f, i) => {
    const g = faceGeometry(m, i);
    const pts = f.map((v) => screen[v]);
    // Flat shading from the face's own normal: light, not geometry.
    const lambert = g.normal ? Math.abs(g.normal[0] * L[0] + g.normal[1] * L[1] + g.normal[2] * L[2]) : 0;
    return Object.freeze({
      index: i, points: Object.freeze(pts), status: g.status,
      depth: (pts[0].depth + pts[1].depth + pts[2].depth) / 3,
      shade: g.status === FACE_STATUS.DEGENERATE_TRIANGLE ? null : 0.25 + 0.75 * lambert,
      at: flat(centroid(f)), normalTip: g.normal ? tip(centroid(f), g.normal) : null,
    });
  }).sort((a, b) => b.depth - a.depth);

  const e = edgeReport(m), clash = orientationReport(m);
  const line = (pair, kind) => Object.freeze({ a: screen[pair[0]], b: screen[pair[1]], kind });
  const edges = [
    ...e.interior.map((x) => line(x.edge, "interior")),
    ...e.boundary.map((x) => line(x.edge, "boundary")),
    ...e.nonManifold.map((x) => line(x.edge, "nonManifold")),
    ...clash.clashes.map((x) => line(x.edge, "clash")),
  ];

  const glyphs = [];
  if (faceNormals) for (const f of faces) if (f.normalTip) glyphs.push(Object.freeze({ kind: "faceNormal", at: f.at, tip: f.normalTip }));
  if (derivedNormals) {
    const vn = vertexNormals(m);
    vn.normals.forEach((n, i) => { if (n) glyphs.push(Object.freeze({ kind: "vertexNormal", at: screen[i], tip: tip(m.vertices[i], n) })); });
  }

  const marks = [
    ...faces.filter((f) => f.status === FACE_STATUS.DEGENERATE_TRIANGLE).map((f) => Object.freeze({ kind: "degenerate", at: f.at })),
    ...vertexLinks(m).bowTie.map((v) => Object.freeze({ kind: "bowTie", at: screen[v] })),
  ];

  return Object.freeze({ transform: t, faces: Object.freeze(faces), edges: Object.freeze(edges), glyphs: Object.freeze(glyphs), marks: Object.freeze(marks) });
}

/** Paint a projected mesh. */
export function drawMesh(ctx, projected, style = MESH_STYLE, { fill = true, width = 1 } = {}) {
  ctx.save();
  ctx.lineJoin = "round";
  for (const f of projected.faces) {
    ctx.beginPath();
    ctx.moveTo(f.points[0].x, f.points[0].y);
    ctx.lineTo(f.points[1].x, f.points[1].y);
    ctx.lineTo(f.points[2].x, f.points[2].y);
    ctx.closePath();
    if (fill && f.shade != null) {
      const [r, g, b] = style.face.map((c) => Math.round(c * f.shade));
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fill();
    }
  }
  for (const kind of ["interior", "boundary", "nonManifold", "clash"]) {
    ctx.strokeStyle = kind === "interior" ? style.edge : style[kind];
    ctx.lineWidth = kind === "interior" ? width : width + 0.8;
    for (const e of projected.edges) {
      if (e.kind !== kind) continue;
      ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); ctx.stroke();
    }
  }
  for (const g of projected.glyphs) {
    ctx.strokeStyle = style[g.kind]; ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.moveTo(g.at.x, g.at.y); ctx.lineTo(g.tip.x, g.tip.y); ctx.stroke();
  }
  for (const mk of projected.marks) {
    ctx.strokeStyle = style[mk.kind]; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(mk.at.x, mk.at.y, mk.kind === "bowTie" ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
    if (mk.kind === "bowTie") {
      ctx.beginPath(); ctx.moveTo(mk.at.x - 5, mk.at.y - 5); ctx.lineTo(mk.at.x + 5, mk.at.y + 5);
      ctx.moveTo(mk.at.x + 5, mk.at.y - 5); ctx.lineTo(mk.at.x - 5, mk.at.y + 5); ctx.stroke();
    }
  }
  ctx.restore();
}
