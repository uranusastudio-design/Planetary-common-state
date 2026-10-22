/**
 * pcs-primitive-point-cloud-render.js — how a point cloud reaches the screen.
 *
 * RAW COORDINATES → VIEW TRANSFORM → SCREEN. The cloud is never modified:
 * fitting it to the view is a transform applied on the way to the screen,
 * and marker size, opacity and colour belong to the screen alone.
 *
 * A mathematical point has no area and hides nothing. A drawn marker has
 * area, so markers overlap; they are painted far to near, so a nearer marker
 * covers a farther one where they overlap. That is display behaviour, and
 * nothing here writes it back into the geometry.
 *
 * The statistics overlays — bounds, centroid, principal axes, covariance
 * ellipsoid — are drawn as derived geometry, dashed and labelled, never as a
 * surface of the cloud. A principal axis is drawn only when it is unique.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { centroid, boundingBox, principalAxes, covarianceEllipsoid } from "./pcs-primitive-point-cloud.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const POINT_CLOUD_STYLE = Object.freeze({
  point: "#7dd3fc",
  box: "rgba(159,183,213,0.45)",
  centroid: "#fbbf24",
  axis: ["#f472b6", "#a78bfa", "#34d399"],
  ellipsoid: "rgba(157,124,255,0.6)",
});

/** A two-stop colour ramp for a value attribute, and a fixed palette for labels. */
const RAMP = [[34, 211, 238], [245, 158, 11]];
const PALETTE = ["#22d3ee", "#f59e0b", "#a78bfa", "#34d399", "#f472b6", "#e2e8f0", "#fb7185", "#facc15"];

/** The view transform: one offset and one scale, applied to copies on the way to the screen. */
export function viewTransform(pc, target = 1.3) {
  const bb = boundingBox(pc);
  const offset = bb.min.map((x, i) => (x + bb.max[i]) / 2);
  const half = Math.max(...bb.max.map((x, i) => (x - bb.min[i]) / 2));
  return Object.freeze({ offset: Object.freeze(offset), k: half > 0 ? target / half : 1 });
}

const apply = (t, p) => [(p[0] - t.offset[0]) * t.k, (p[1] - t.offset[1]) * t.k, (p[2] - t.offset[2]) * t.k];

/** Marker colours from an attribute; the attribute changes colour, never position. */
export function markerColors(pc, colorBy) {
  if (!colorBy || !pc.attributes || !pc.attributes[colorBy]) return null;
  const values = pc.attributes[colorBy];
  if (values.every((v) => typeof v === "number" && Number.isFinite(v))) {
    const lo = Math.min(...values), hi = Math.max(...values);
    return values.map((v) => {
      const t = hi > lo ? (v - lo) / (hi - lo) : 0.5;
      const c = RAMP[0].map((a, i) => Math.round(a + t * (RAMP[1][i] - a)));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    });
  }
  const labels = [...new Set(values.map(String))];
  return values.map((v) => PALETTE[labels.indexOf(String(v)) % PALETTE.length]);
}

/**
 * Project a point cloud: markers ordered far to near, with the index of the
 * point each came from, and the statistics overlays. `pointSize` is carried
 * for drawing only.
 */
export function projectPointCloud(pc, cam, { cx, cy, scale, fov = 800, pointSize = 3, colorBy = null, overlays = {} }) {
  const t = viewTransform(pc);
  const at = (p) => project(apply(t, p), cam, cx, cy, scale, fov);
  const flat = (p) => { const r = at(p); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const colors = markerColors(pc, colorBy);

  const markers = pc.points.map((p, index) => {
    const r = at(p);
    return { x: r.x, y: r.y, depth: r.depth, index, color: colors ? colors[index] : null };
  });
  markers.sort((a, b) => b.depth - a.depth);          // far first; near markers cover far ones

  const out = { transform: t, pointSize, markers: Object.freeze(markers.map(Object.freeze)), overlays: {} };

  if (overlays.box) {
    const bb = boundingBox(pc);
    const corner = (k) => [0, 1, 2].map((i) => ((k >> i) & 1 ? bb.max[i] : bb.min[i]));
    const edges = [];
    for (let k = 0; k < 8; k += 1) for (let i = 0; i < 3; i += 1) if (!((k >> i) & 1)) edges.push([flat(corner(k)), flat(corner(k | (1 << i)))]);
    out.overlays.box = Object.freeze(edges);
  }
  if (overlays.centroid || overlays.axes || overlays.ellipsoid) out.overlays.centroid = flat(centroid(pc));
  if (overlays.axes) {
    const pa = principalAxes(pc), c = centroid(pc);
    out.overlays.axes = Object.freeze(pa.axes.map((a, i) => {
      if (!a.unique || a.value === 0) return Object.freeze({ index: i, unique: a.unique, value: a.value, segment: null });
      const len = 2 * Math.sqrt(a.value);
      const d = a.direction;
      return Object.freeze({
        index: i, unique: true, value: a.value,
        segment: Object.freeze([flat(c.map((x, j) => x - len * d[j])), flat(c.map((x, j) => x + len * d[j]))]),
      });
    }));
  }
  if (overlays.ellipsoid) {
    const el = covarianceEllipsoid(pc, 2);
    const rings = [];
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
      const ring = [];
      for (let s = 0; s <= 72; s += 1) {
        const a = (2 * Math.PI * s) / 72;
        ring.push(flat(el.center.map((x, m) => x + el.semiAxes[i] * Math.cos(a) * el.basis[i][m] + el.semiAxes[j] * Math.sin(a) * el.basis[j][m])));
      }
      rings.push(Object.freeze(ring));
    }
    out.overlays.ellipsoid = Object.freeze(rings);
  }
  return Object.freeze(out);
}

/** Draw a projected point cloud. Marker size and opacity are screen-only. */
export function drawPointCloud(ctx, projected, style = POINT_CLOUD_STYLE, { opacity = 0.9 } = {}) {
  ctx.save();
  const o = projected.overlays;
  if (o.box) {
    ctx.strokeStyle = style.box; ctx.lineWidth = 1; ctx.setLineDash([3, 4]);
    ctx.beginPath();
    for (const [a, b] of o.box) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  if (o.ellipsoid) {
    ctx.strokeStyle = style.ellipsoid; ctx.lineWidth = 1; ctx.setLineDash([2, 3]);
    for (const ring of o.ellipsoid) { ctx.beginPath(); ring.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  ctx.globalAlpha = opacity;
  const r = projected.pointSize / 2;
  for (const m of projected.markers) {
    ctx.fillStyle = m.color || style.point;
    ctx.beginPath(); ctx.arc(m.x, m.y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (o.axes) {
    o.axes.forEach((a) => {
      if (!a.segment) return;
      ctx.strokeStyle = style.axis[a.index]; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(a.segment[0].x, a.segment[0].y); ctx.lineTo(a.segment[1].x, a.segment[1].y); ctx.stroke();
    });
  }
  if (o.centroid) {
    ctx.fillStyle = style.centroid;
    ctx.beginPath(); ctx.arc(o.centroid.x, o.centroid.y, 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
