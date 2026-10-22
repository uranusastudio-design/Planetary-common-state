/**
 * pcs-primitive-volume-render.js — how a solid reaches the screen.
 *
 * A solid is drawn as a region: points sampled from its interior, so the
 * picture says "filled", not "shell". Its boundary is drawn as a wireframe
 * beside them, and the two are never the same colour, because they are not
 * the same object. A cut plane hides what lies beyond it — a way of looking
 * in, which changes nothing about the solid; the readout says the cut is a
 * view, and the volume reported never comes from what is visible.
 *
 * Interior membership comes from each representation's own answer: F ≤ 0 for
 * an implicit solid, occupancy for a voxel solid, barycentric containment
 * for tetrahedral cells, and ray casting against a verified closed boundary
 * for a B-rep. Nothing is converted to another representation to be drawn.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { curveViewTransform } from "./pcs-primitive-curve-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { edgeReport } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { SOLID_STATUS } from "./pcs-primitive-volume.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const SOLID_STYLE = Object.freeze({
  interior: "rgba(56, 189, 248, 0.55)",
  interiorFar: "rgba(56, 189, 248, 0.22)",
  boundary: "rgba(226, 232, 240, 0.55)",
  cells: "rgba(167, 139, 250, 0.6)",
  centroid: "#f59e0b",
  cut: "rgba(244, 114, 182, 0.7)",
});

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// A direction aligned with no axis, diagonal or symmetry of the specimens, so
// a ray does not land on a vertex or an edge and count a crossing twice.
const RAY = [0.5773502691896258, 0.3250575836718682, 0.7484650122086584];

/** Does a ray from p cross this triangle? Used only for B-rep interiors. */
function rayHitsTriangle(p, [a, b, c]) {
  const d = RAY, e1 = sub(b, a), e2 = sub(c, a);
  const h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-14) return false;
  const f = 1 / det, s = sub(p, a);
  const u = f * dot(s, h);
  if (u < 0 || u > 1) return false;
  const q = cross(s, e1);
  const v = f * dot(d, q);
  if (v < 0 || u + v > 1) return false;
  return f * dot(e2, q) > 1e-12;
}

const tetVolume = (a, b, c, d) => dot(sub(b, a), cross(sub(c, a), sub(d, a))) / 6;
const insideTet = (p, [a, b, c, d]) => {
  const v = tetVolume(a, b, c, d);
  if (Math.abs(v) < 1e-15) return false;
  return [tetVolume(p, b, c, d), tetVolume(a, p, c, d), tetVolume(a, b, p, d), tetVolume(a, b, c, p)].every((x) => x / v > 0);
};

/** The solid's own answer to "is this point inside?", per representation. */
export function interiorTest(solid) {
  switch (solid.representation) {
    case "IMPLICIT_SOLID": return (p) => solid.contains(p);
    case "VOXEL_SOLID": {
      const { origin, cell, counts } = solid.grid;
      const occupied = new Set(solid.cells.map(([i, j, k]) => `${i}:${j}:${k}`));
      return (p) => {
        const idx = [0, 1, 2].map((d) => Math.floor((p[d] - origin[d]) / cell[d]));
        if (idx.some((n, d) => n < 0 || n >= counts[d])) return false;
        return occupied.has(idx.join(":"));
      };
    }
    case "TETRAHEDRAL_SOLID": return (p) => solid.cells.some((c) => insideTet(p, c.map((i) => solid.vertices[i])));
    case "B_REP_SOLID": {
      const faces = solid.boundary.faces.map((f) => f.map((i) => solid.boundary.vertices[i]));
      return (p) => faces.reduce((n, t) => n + (rayHitsTriangle(p, t) ? 1 : 0), 0) % 2 === 1;
    }
    default: throw new RangeError(`unknown representation ${solid.representation}`);
  }
}

/** The box a solid lives in, per representation — for sampling only. */
function boundsOf(solid) {
  if (solid.representation === "IMPLICIT_SOLID") return solid.bounds;
  const pts = solid.representation === "VOXEL_SOLID"
    ? solid.cells.map(([i, j, k]) => solid.centreOf(i, j, k))
    : solid.representation === "TETRAHEDRAL_SOLID" ? solid.vertices : solid.boundary.vertices;
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const pad = solid.representation === "VOXEL_SOLID" ? solid.grid.cell : [0, 0, 0];
  return [lo.map((x, k) => x - pad[k] / 2), hi.map((x, k) => x + pad[k] / 2)];
}

/** Boundary line segments to draw, per representation. */
function boundaryEdges(solid) {
  if (solid.representation === "B_REP_SOLID") {
    const e = edgeReport(solid.boundary);
    return [...e.interior, ...e.boundary, ...e.nonManifold].map((row) => row.edge.map((i) => solid.boundary.vertices[i]));
  }
  if (solid.representation === "TETRAHEDRAL_SOLID") {
    const seen = new Set(), out = [];
    for (const c of solid.cells) for (const [a, b] of [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]]) {
      const k = [c[a], c[b]].sort((x, y) => x - y).join(":");
      if (seen.has(k)) continue;
      seen.add(k);
      out.push([solid.vertices[c[a]], solid.vertices[c[b]]]);
    }
    return out;
  }
  if (solid.representation === "IMPLICIT_SOLID") {
    const [lo, hi] = solid.bounds, c = [[lo[0], hi[0]], [lo[1], hi[1]], [lo[2], hi[2]]];
    const corner = (i) => [c[0][i & 1], c[1][(i >> 1) & 1], c[2][(i >> 2) & 1]];
    return [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]].map(([a, b]) => [corner(a), corner(b)]);
  }
  return [];   // a voxel solid shows its cells, not a wireframe
}

/**
 * Project a solid: interior samples (far to near), boundary lines, the
 * geometric centroid, and whatever the cut plane leaves visible.
 * `cut` is { axis: 0|1|2, at } and hides samples beyond it — a view only.
 */
export function projectSolid(solid, cam, { cx, cy, scale, fov = 800, samples = 14, cut = null, boundary = true }) {
  if (solid.status === SOLID_STATUS.SOLID_REFUSED) return Object.freeze({ refused: true, reason: solid.reason, points: Object.freeze([]), lines: Object.freeze([]), centroid: null, cutPlane: null });
  const inside = interiorTest(solid);
  const [lo, hi] = boundsOf(solid);
  const all = [];
  for (let i = 0; i < samples; i += 1) for (let j = 0; j < samples; j += 1) for (let k = 0; k < samples; k += 1) {
    const p = [0, 1, 2].map((d) => lo[d] + ((hi[d] - lo[d]) * ([i, j, k][d] + 0.5)) / samples);
    if (inside(p)) all.push(p);
  }
  const visible = cut ? all.filter((p) => p[cut.axis] <= cut.at) : all;
  const frame = curveViewTransform(all.length ? all : [lo, hi]);
  const toView = (p) => [0, 1, 2].map((d) => (p[d] - frame.offset[d]) * frame.k);
  const flat = (p) => { const r = project(toView(p), cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const points = visible.map(flat).sort((a, b) => b.depth - a.depth);
  const lines = boundary ? boundaryEdges(solid)
    .filter(([a, b]) => !cut || (a[cut.axis] <= cut.at && b[cut.axis] <= cut.at))
    .map(([a, b]) => Object.freeze({ a: flat(a), b: flat(b) })) : [];
  const c = solid.representation === "IMPLICIT_SOLID" ? solid.analyticCentroid
    : solid.representation === "VOXEL_SOLID" ? [0, 1, 2].map((d) => solid.cells.reduce((s, [i, j, k]) => s + solid.centreOf(i, j, k)[d], 0) / solid.cells.length)
    : solid.centroid;
  return Object.freeze({
    refused: false, reason: null,
    points: Object.freeze(points), lines: Object.freeze(lines),
    centroid: flat(c), sampled: all.length, shown: visible.length,
    cutPlane: cut ? Object.freeze({ ...cut, hidden: all.length - visible.length }) : null,
    transform: frame,
  });
}

/** Paint a projected solid. */
export function drawSolid(ctx, projected, style = SOLID_STYLE, { pointSize = 2.2, width = 1 } = {}) {
  if (projected.refused) return;
  ctx.save();
  const n = projected.points.length;
  projected.points.forEach((p, i) => {
    ctx.fillStyle = i < n / 2 ? style.interiorFar : style.interior;
    ctx.beginPath(); ctx.arc(p.x, p.y, pointSize, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = style.boundary; ctx.lineWidth = width;
  for (const l of projected.lines) { ctx.beginPath(); ctx.moveTo(l.a.x, l.a.y); ctx.lineTo(l.b.x, l.b.y); ctx.stroke(); }
  if (projected.centroid) {
    const c = projected.centroid;
    ctx.strokeStyle = style.centroid; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(c.x - 6, c.y); ctx.lineTo(c.x + 6, c.y); ctx.moveTo(c.x, c.y - 6); ctx.lineTo(c.x, c.y + 6); ctx.stroke();
  }
  ctx.restore();
}
