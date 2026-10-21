/**
 * pcs-primitive-vector-render.js — how a vector reaches the screen.
 *
 * A vector is drawn as an arrow, and an arrow is only one representation of
 * it. Three things follow, and all three are visible in what this module
 * returns:
 *
 *   - the tail. A bound vector is drawn from its own point of application; a
 *     free vector is drawn from a **display anchor**, which the readout names
 *     as such so nobody reads a location into an object that has none.
 *   - the length. `arrowScale` stretches the glyph and never the vector, so
 *     `geometryMagnitude` and `glyphLength` are two separate numbers all the
 *     way to the canvas.
 *   - the foreshortening. A vector parallel to the view draws as a point.
 *     That is a fact about the view, reported as PROJECTION_DEGENERATE_POINT
 *     beside an unchanged vector, and never as a rejection.
 *
 * The basis is drawn too, because the whole of entry 11 is that the three
 * numbers are components in that basis. A left-handed basis is drawn and
 * labelled as one; it is a legal frame, not an error.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  VECTOR_STATUS, PROJECTION_STATUS, HANDEDNESS,
  norm, glyph, projectAlong, tip,
} from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const VECTOR_STYLE = Object.freeze({
  shaft: "#22d3ee",
  head: "#67e8f9",
  bound: "#f59e0b",                 // the point of application
  anchor: "rgba(159,183,213,0.55)", // a free vector's display anchor
  basis: "#a78bfa",
  basisLeft: "#f472b6",             // legal, and marked so it is not mistaken
  componentBox: "rgba(167,139,250,0.35)",
  degenerate: "#ef4444",
  label: "#e2e8f0",
});

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/**
 * Project one vector. `viewDirection` is the camera's own forward direction,
 * used only to report foreshortening; it never changes the vector.
 *
 * The returned `glyphLength` is what will be drawn, `geometryMagnitude` is the
 * vector's own, and the two are kept apart deliberately: when 12 Vector Field
 * scales glyphs so arrows stop overlapping, it must have no way to reach the
 * second one.
 */
export function projectVector(v, cam, { cx, cy, scale, fov = 800, arrowScale = 1, viewDirection = null }) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) {
    return Object.freeze({ refused: true, reason: v?.reason ?? null, detail: v?.detail ?? null, tail: null, head: null });
  }
  const g = glyph(v, { arrowScale });
  if (g.status === VECTOR_STATUS.VECTOR_REFUSED) {
    // Valid, but its frame has no world realisation — so it cannot be drawn.
    return Object.freeze({ refused: true, reason: g.reason, detail: g.detail, tail: null, head: null, undrawable: true });
  }
  const tail = v.vectorKind === "BOUND_VECTOR" ? [...v.point] : [0, 0, 0];
  // The glyph is the vector's direction at the glyph's length.
  const drawn = g.geometryMagnitude > 0 ? mul3(v.world, g.glyphLength / g.geometryMagnitude) : [0, 0, 0];
  const headPoint = add3(tail, drawn);
  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };

  const fore = viewDirection ? projectAlong(v, viewDirection) : null;
  const degenerate = fore?.status === PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT;

  return Object.freeze({
    refused: false, reason: null,
    vectorKind: v.vectorKind,
    tail: at(tail), head: at(headPoint),
    tailWorld: Object.freeze(tail), headWorld: Object.freeze(headPoint),
    anchorIsDisplayOnly: g.anchorIsDisplayOnly,
    geometryMagnitude: g.geometryMagnitude,        // the vector's own
    glyphLength: g.glyphLength,                    // what is drawn
    arrowScale: g.arrowScale,
    projection: fore,
    degenerate,
    // A bound vector's tip is a point in the world; a free vector has none.
    tipPoint: v.vectorKind === "BOUND_VECTOR" ? at(tip(v)) : null,
  });
}

/**
 * The three basis vectors, drawn from the origin, plus the component box that
 * shows v = v₁b₁ + v₂b₂ + v₃b₃. This is the picture of "the numbers are
 * components", which is the one thing entry 11 must make visible.
 */
export function projectBasis(b, cam, { cx, cy, scale, fov = 800, components = null }) {
  if (!b || b.kind !== "BASIS" || b.status !== VECTOR_STATUS.VECTOR_VALID || b.abstract) {
    return Object.freeze({ drawn: false, reason: b?.abstract ? "ABSTRACT_FRAME_HAS_NO_WORLD_REALISATION" : (b?.reason ?? null), axes: Object.freeze([]), box: Object.freeze([]) });
  }
  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const origin = at([0, 0, 0]);
  const axes = b.vectors.map((e, i) => Object.freeze({ index: i, from: origin, to: at(e), label: `b${i + 1}` }));

  // The staircase v₁b₁ → +v₂b₂ → +v₃b₃, which lands on the vector's tip.
  const box = [];
  if (Array.isArray(components) && components.length === 3) {
    let here = [0, 0, 0];
    for (let i = 0; i < 3; i += 1) {
      const next = add3(here, mul3(b.vectors[i], components[i]));
      box.push(Object.freeze({ index: i, from: at(here), to: at(next), component: components[i] }));
      here = next;
    }
  }
  return Object.freeze({
    drawn: true, reason: null,
    axes: Object.freeze(axes), box: Object.freeze(box),
    handedness: b.handedness,
    leftHanded: b.handedness === HANDEDNESS.LEFT_HANDED,
    name: b.name,
  });
}

/** An arrow head, drawn in screen space so it stays legible at any zoom. */
function arrowHead(ctx, from, to, color, size = 9) {
  const dx = to.x - from.x, dy = to.y - from.y, d = Math.hypot(dx, dy);
  if (d < 1e-6) return;
  const ux = dx / d, uy = dy / d, wing = 0.42;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(to.x, to.y);
  ctx.lineTo(to.x - size * (ux + wing * uy), to.y - size * (uy - wing * ux));
  ctx.lineTo(to.x - size * (ux - wing * uy), to.y - size * (uy + wing * ux));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Paint the basis and, when given, the component staircase. */
export function drawBasis(ctx, projected, style = VECTOR_STYLE, { showBox = true } = {}) {
  if (!projected || !projected.drawn) return;
  const colour = projected.leftHanded ? style.basisLeft : style.basis;
  ctx.save();
  ctx.lineWidth = 1.4;
  for (const axis of projected.axes) {
    ctx.strokeStyle = colour;
    ctx.beginPath(); ctx.moveTo(axis.from.x, axis.from.y); ctx.lineTo(axis.to.x, axis.to.y); ctx.stroke();
    arrowHead(ctx, axis.from, axis.to, colour, 7);
    ctx.fillStyle = colour;
    ctx.font = "10px ui-monospace, monospace";
    ctx.fillText(axis.label, axis.to.x + 5, axis.to.y - 5);
  }
  if (showBox) {
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = style.componentBox;
    ctx.lineWidth = 1.1;
    for (const step of projected.box) {
      ctx.beginPath(); ctx.moveTo(step.from.x, step.from.y); ctx.lineTo(step.to.x, step.to.y); ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/** Paint a projected vector. Drawing never reaches back into the geometry. */
export function drawVector(ctx, projected, style = VECTOR_STYLE, { width = 2.4, label = null } = {}) {
  if (!projected || projected.refused) return;
  const { tail, head } = projected;
  ctx.save();

  // A free vector's tail is a display anchor: drawn hollow, so the picture
  // does not assert a location the object does not have.
  ctx.fillStyle = projected.anchorIsDisplayOnly ? "transparent" : style.bound;
  ctx.strokeStyle = projected.anchorIsDisplayOnly ? style.anchor : style.bound;
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(tail.x, tail.y, 3.2, 0, Math.PI * 2);
  if (!projected.anchorIsDisplayOnly) ctx.fill();
  ctx.stroke();

  if (projected.degenerate) {
    // Parallel to the view: the arrow is a point. Marked, never removed.
    ctx.fillStyle = style.degenerate;
    ctx.beginPath(); ctx.arc(head.x, head.y, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = style.degenerate;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(head.x, head.y, 8, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.strokeStyle = style.shaft;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(tail.x, tail.y); ctx.lineTo(head.x, head.y); ctx.stroke();
    arrowHead(ctx, tail, head, style.head);
  }

  if (label) {
    ctx.fillStyle = style.label;
    ctx.font = "11px ui-monospace, monospace";
    ctx.fillText(label, head.x + 7, head.y - 7);
  }
  ctx.restore();
}

/**
 * What the readout should say — assembled here so the page cannot invent a
 * different account of the same vector. The two lengths are reported side by
 * side on purpose.
 */
export function vectorReadout(v, projected) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) {
    return Object.freeze({ magnitude: null, glyph: null, note: v?.reason ?? "no vector" });
  }
  const n = norm(v);
  return Object.freeze({
    kind: v.vectorKind,
    components: v.components,
    world: v.world,
    basis: v.basis.name ?? "(unnamed)",
    handedness: v.basis.handedness,
    magnitude: n.value,
    magnitudeQuantity: n.quantity,
    glyphLength: projected?.refused ? null : projected?.glyphLength ?? null,
    arrowScale: projected?.refused ? null : projected?.arrowScale ?? null,
    anchor: v.vectorKind === "BOUND_VECTOR" ? v.point : "DISPLAY_ANCHOR",
    projection: projected?.projection?.status ?? null,
    foreshortening: projected?.projection?.foreshortening ?? null,
    note: projected?.degenerate
      ? "parallel to the view: the arrow draws as a point, and the vector is unchanged"
      : null,
  });
}

/**
 * The camera's forward direction, for reporting foreshortening only.
 *
 * Read off the projection itself rather than guessed: in
 * `pcs-math-renderer-3d.js` z is up, and a world point maps to screen
 * (rx, −up) with
 *
 *     rx      =  wx cosθ + wy sinθ
 *     ry      = −wx sinθ + wy cosθ
 *     up      =  ry sinφ + wz cosφ
 *
 * so both screen coordinates vanish exactly along
 *
 *     d = (−sinθ cosφ,  cosθ cosφ,  −sinφ)
 *
 * which is therefore the direction a vector draws as a point along. It is
 * already a unit vector; `cam.radius` does not appear, because how far away
 * the camera sits does not change which direction is edge-on.
 */
export function viewDirectionOf(cam) {
  const st = Math.sin(cam.theta), ct = Math.cos(cam.theta);
  const sp = Math.sin(cam.phi), cp = Math.cos(cam.phi);
  return Object.freeze([-st * cp, ct * cp, -sp]);
}

/** Exported for the preview's own checks: the plane a projection lands in. */
export const projectionHelpers = Object.freeze({ add3, sub3, mul3, len3, cross3 });
