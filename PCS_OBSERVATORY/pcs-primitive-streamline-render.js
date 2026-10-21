/**
 * pcs-primitive-streamline-render.js — how a streamline reaches the screen.
 *
 * The third identity layer, and the only one that lives here. Line width,
 * tube radius, colour and tessellation are this module's business; the
 * centreline, the field, the seed, the arc length and the numerical samples
 * are not, and nothing here writes to them.
 *
 * Two things the spec asks this module to keep honest:
 *
 *   - **the tube is a glyph.** Taking `glyphRadius` from 0.01 to 10 changes
 *     what is drawn and nothing else. If the radius instead encodes a
 *     quantity, it must say so, exactly as entry 12's glyph scales do — and
 *     a radius that claims an encoding with no legal mapping is refused.
 *   - **a physical streamtube is a different object**: the region swept by a
 *     bundle of neighbouring streamlines. Drawing one streamline thick is
 *     not it, and v1.0 does not implement it.
 *
 * Visibility boundaries are marked, never a geometry rejection, and **all of
 * them are reported** — entry 12's 12.10 was a boundary hidden by another
 * boundary, which is a boundary that was not reported.
 *
 * Two of them exist because 3D and the screen disagree, and the disagreement
 * belongs to the view: a curve that does not cross itself in space can cross
 * itself on screen, and a segment can shrink below a pixel. Neither says
 * anything about the streamline.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  STREAMLINE_STATUS, STREAMLINE_REASON, DIAGNOSTIC,
  selfIntersectionDiagnostic,
} from "./pcs-primitive-streamline.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { norm } from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { evaluate as evaluateField, FIELD_STATUS } from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const STREAMLINE_BOUNDARY = Object.freeze({
  OUTSIDE_VIEWPORT: "STREAMLINE_OUTSIDE_VIEWPORT",
  PROJECTION_OVERLAP: "STREAMLINE_PROJECTION_OVERLAP",
  DEPTH_OCCLUSION: "STREAMLINE_DEPTH_OCCLUSION",
  PROJECTION_SELF_CROSSING: "STREAMLINE_PROJECTION_SELF_CROSSING",
  SUBPIXEL_SEGMENT: "STREAMLINE_SUBPIXEL_SEGMENT",
  TUBE_OCCLUSION: "STREAMLINE_TUBE_OCCLUSION",
  DENSE_SEED_OCCLUSION: "STREAMLINE_DENSE_SEED_OCCLUSION",
  COLOR_LEGEND_OCCLUDED: "STREAMLINE_COLOR_LEGEND_OCCLUDED",
});

export const TUBE_MODE = Object.freeze({
  VISUAL_ONLY: "VISUAL_ONLY",
  ENCODES: "ENCODES",
});

export const STREAMLINE_STYLE = Object.freeze({
  ramp: Object.freeze(["#1d4ed8", "#0891b2", "#22c55e", "#eab308", "#f97316", "#ef4444"]),
  line: "#22d3ee",
  seed: "#f59e0b",
  equilibrium: "#e2e8f0",
  crossing: "#f472b6",
  label: "#e2e8f0",
});

const refuse = (reason, detail) => Object.freeze({
  kind: "STREAMLINE_PROJECTION", status: STREAMLINE_STATUS.STREAMLINE_REFUSED, reason, detail,
  segments: Object.freeze([]), boundaries: Object.freeze([]),
});

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);

/**
 * How much a quantity varies along the curve, and whether that variation is
 * something a viewer may be shown as variation.
 *
 * The readout prints values to `precision` significant figures. If a spread
 * does not survive that rounding, painting it across a full colour ramp — or
 * a full range of tube radii — asserts a distinction the numbers themselves
 * cannot display. The vortex is the plain case: ‖F‖ along one of its
 * streamlines is constant, and its relative spread is about 3e-8, pure
 * floating-point drift from the integration. Stretched over a ramp that
 * reads as a field changing dramatically along the curve.
 *
 * So an encoding declares itself constant instead. The threshold is
 * dimensionless — a relative spread — and it is tied to the displayed
 * precision rather than chosen.
 */
export function encodingVariation(values, { precision = 4 } = {}) {
  if (!Array.isArray(values) || !values.length) {
    return Object.freeze({ varies: false, range: null, relativeSpread: 0, reason: "NO_VALUES" });
  }
  const lo = Math.min(...values), hi = Math.max(...values);
  const magnitude = Math.max(Math.abs(lo), Math.abs(hi));
  const relativeSpread = magnitude > 0 ? (hi - lo) / magnitude : 0;
  const readable = 10 ** -(precision - 1);
  return Object.freeze({
    varies: relativeSpread >= readable,
    range: Object.freeze([lo, hi]),
    relativeSpread,
    readableAt: readable,
    reason: relativeSpread >= readable ? null : "CONSTANT_WITHIN_DISPLAYED_PRECISION",
  });
}

/** Colour for a value within a range. Visual only. */
export function colourFor(value, [lo, hi], ramp = STREAMLINE_STYLE.ramp) {
  if (!(hi > lo)) return ramp[0];
  const t = Math.min(1, Math.max(0, (value - lo) / (hi - lo)));
  return ramp[Math.min(ramp.length - 1, Math.floor(t * (ramp.length - 1)))];
}

/**
 * The radius to draw at each point, and what the viewer must be told.
 *
 * `VISUAL_ONLY` is the default: a number chosen so the line can be seen. An
 * `ENCODES` tube carries a quantity, and then the mapping and its reference
 * are required — a radius that claims to mean something without saying what
 * is refused rather than drawn.
 */
export function tubePlan(line, {
  mode = TUBE_MODE.VISUAL_ONLY,
  radius = 0.02,
  encodes = null,
  values = null,
  minRadius = 0.005,
  maxRadius = null,
} = {}) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, "a tube plan needs a valid streamline");
  }
  if (!Number.isFinite(radius) || radius <= 0) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, `the tube radius must be positive and finite, got ${radius}`);
  }
  if (mode === TUBE_MODE.VISUAL_ONLY) {
    return Object.freeze({
      kind: "TUBE_PLAN", status: STREAMLINE_STATUS.STREAMLINE_VALID,
      mode, visualOnly: true, encodes: null,
      radii: Object.freeze(line.points.map(() => radius)),
      declaration: `TUBE RADIUS: VISUAL ONLY — radius ${Number(radius.toPrecision(6))} carries no quantity`,
      streamlineIdentity: line.mathematical,
    });
  }
  if (mode !== TUBE_MODE.ENCODES) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, `unknown tube mode ${mode}`);
  }
  // An encoding radius must name what it encodes and supply the values.
  if (typeof encodes !== "string" || !encodes.trim()) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, "an encoding tube must name the quantity its radius carries");
  }
  if (!Array.isArray(values) || values.length !== line.points.length || !values.every(Number.isFinite)) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, `an encoding tube needs one finite value per point (${line.points.length} expected)`);
  }
  const hi = maxRadius ?? radius;
  if (!Number.isFinite(minRadius) || minRadius <= 0 || !(hi > minRadius)) {
    return refuse(STREAMLINE_REASON.TUBE_ENCODING_INVALID, "an encoding tube needs a positive radius range with maxRadius > minRadius");
  }
  const variation = encodingVariation(values);
  const [lo, top] = variation.range;
  // A quantity that does not vary is drawn as not varying. Spreading a
  // negligible spread over the whole radius range would show a change that
  // the numbers cannot display.
  if (!variation.varies) {
    const flat = (minRadius + hi) / 2;
    return Object.freeze({
      kind: "TUBE_PLAN", status: STREAMLINE_STATUS.STREAMLINE_VALID,
      mode, visualOnly: false, encodes: encodes.trim(),
      radii: Object.freeze(values.map(() => flat)),
      range: Object.freeze([lo, top]),
      radiusRange: Object.freeze([flat, flat]),
      constantEncoding: true,
      variation,
      declaration: `TUBE RADIUS ENCODES ${encodes.trim()} — CONSTANT along this curve at ${Number(lo.toPrecision(6))} (relative spread ${variation.relativeSpread.toExponential(2)}, below the displayed precision), so the radius does not vary`,
      streamlineIdentity: line.mathematical,
    });
  }
  const span = top - lo;
  const radii = values.map((v) => minRadius + ((v - lo) / span) * (hi - minRadius));
  return Object.freeze({
    kind: "TUBE_PLAN", status: STREAMLINE_STATUS.STREAMLINE_VALID,
    mode, visualOnly: false, encodes: encodes.trim(),
    radii: Object.freeze(radii),
    range: Object.freeze([lo, top]),
    radiusRange: Object.freeze([minRadius, hi]),
    constantEncoding: false,
    variation,
    declaration: `TUBE RADIUS ENCODES ${encodes.trim()} — ${Number(lo.toPrecision(6))} … ${Number(top.toPrecision(6))} mapped to radius ${Number(minRadius.toPrecision(6))} … ${Number(hi.toPrecision(6))}`,
    streamlineIdentity: line.mathematical,
  });
}

/** ‖F‖ along the streamline, for a tube or colour that encodes it. */
export function magnitudesAlong(line, field) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) return null;
  const out = [];
  for (const p of line.points) {
    const r = evaluateField(field, p);
    out.push(r.status === FIELD_STATUS.FIELD_VALID ? (norm(r.vector).value ?? 0) : 0);
  }
  return Object.freeze(out);
}

/**
 * Fit the streamline into the stage. Rule 5: geometry correct is not
 * representation visible. One scale on the projection, touching nothing.
 */
export function streamlineViewScale(line, { width, height, fill = 0.42, tube = null }) {
  if (!line || !line.points.length) return 1;
  const pad = tube ? Math.max(...tube.radii) : 0;
  const reach = line.points.reduce((m, p) => Math.max(m, len3(p)), 0) + pad;
  return (Math.min(width, height) * fill) / Math.max(1e-12, reach);
}

/**
 * Project a streamline. `tube` is its glyph plan; the centreline is what is
 * projected, and the radii ride along beside it.
 */
export function projectStreamline(line, cam, {
  cx, cy, scale, fov = 800, tube = null, colourValues = null, colourRange = null,
  subpixel = 1, viewport = null, legendBox = null, padBox = null,
}) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) {
    return refuse(line?.reason ?? STREAMLINE_REASON.SOURCE_FIELD_MISSING, line?.detail ?? "no valid streamline");
  }
  if (tube && tube.status === STREAMLINE_STATUS.STREAMLINE_REFUSED) {
    return refuse(tube.reason, tube.detail);
  }
  if (line.constant) {
    // An equilibrium: one point, no direction, and no invented short line.
    const at = project(line.points[0], cam, cx, cy, scale, fov);
    return Object.freeze({
      kind: "STREAMLINE_PROJECTION", status: STREAMLINE_STATUS.STREAMLINE_VALID, reason: null, detail: null,
      constant: true,
      seed: Object.freeze({ x: at.x, y: at.y, depth: at.depth }),
      segments: Object.freeze([]), boundaries: Object.freeze([]),
      declaration: tube?.declaration ?? null,
      streamlineIdentity: line.mathematical,
      numericalRepresentation: line.numerical.numericalRepresentationId,
    });
  }

  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };
  const screen = line.points.map(at);
  const segments = [];
  for (let i = 1; i < screen.length; i += 1) {
    const a = screen[i - 1], b = screen[i];
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    segments.push(Object.freeze({
      a, b, length,
      depth: (a.depth + b.depth) / 2,
      radius: tube ? tube.radii[i] : null,
      value: colourValues ? colourValues[i] : null,
    }));
  }

  const boundaries = [];

  // Off the stage. Reported, never clipped away silently.
  if (viewport) {
    const outside = screen.filter((p) => p.x < 0 || p.x > viewport.width || p.y < 0 || p.y > viewport.height).length;
    if (outside) {
      boundaries.push(Object.freeze({
        cause: STREAMLINE_BOUNDARY.OUTSIDE_VIEWPORT, count: outside,
        note: `${outside} of ${screen.length} points fall outside the stage — the curve continues where it cannot be seen`,
      }));
    }
  }

  // Segments too short to read.
  const tiny = segments.filter((s) => s.length < subpixel).length;
  if (tiny) {
    boundaries.push(Object.freeze({
      cause: STREAMLINE_BOUNDARY.SUBPIXEL_SEGMENT, count: tiny,
      note: `${tiny} segment(s) project shorter than ${subpixel}px; they are in the curve and not on the screen`,
    }));
  }

  // Two different things, and the first version of this conflated them.
  //
  // A *crossing* is transversal: two segments meet at an angle. An *overlap*
  // is proximity: two parts of the curve land on the same patch of screen,
  // which includes the case that matters most — seen edge-on, a closed curve
  // folds onto itself and its segments lie along each other without ever
  // crossing. A strict crossing test reports nothing there, which is exactly
  // when the picture is least readable.
  const spatial = selfIntersectionDiagnostic(line);
  const crossings = screenCrossings(segments);
  const overlapping = screenOverlaps(segments, Math.max(1, subpixel));

  if (crossings > 0 && !spatial.detected) {
    boundaries.push(Object.freeze({
      cause: STREAMLINE_BOUNDARY.PROJECTION_SELF_CROSSING, count: crossings,
      note: "the curve crosses itself on screen but not in space; orbit and the crossings move",
    }));
  }
  if (overlapping > 0) {
    boundaries.push(Object.freeze({
      cause: STREAMLINE_BOUNDARY.PROJECTION_OVERLAP, count: overlapping,
      note: `${overlapping} segment(s) project onto the same screen region as another part of the curve`,
    }));
  }

  // A tube wide enough to hide what it passes.
  if (tube) {
    const widest = Math.max(...tube.radii) * scale;
    const median = segments.length ? segments.map((s) => s.length).sort((a, b) => a - b)[Math.floor(segments.length / 2)] : 0;
    if (median > 0 && widest > median * 2) {
      boundaries.push(Object.freeze({
        cause: STREAMLINE_BOUNDARY.TUBE_OCCLUSION, count: 1,
        note: `the tube is ${Number((widest / median).toPrecision(3))}× wider than a typical segment is long; neighbouring structure is hidden behind it`,
      }));
    }
  }

  // A legend that carries a reading must be visible. Entry 12's lesson,
  // written into this entry's contract.
  if (tube && !tube.visualOnly && legendBox && padBox) {
    const hidden = legendBox.x < padBox.x + padBox.width && legendBox.x + legendBox.width > padBox.x
      && legendBox.y < padBox.y + padBox.height && legendBox.y + legendBox.height > padBox.y;
    if (hidden) {
      boundaries.push(Object.freeze({
        cause: STREAMLINE_BOUNDARY.COLOR_LEGEND_OCCLUDED, count: 1,
        note: "the radius encodes a quantity and its legend is covered; a reading that points at an invisible legend is not a presentation",
      }));
    }
  }

  return Object.freeze({
    kind: "STREAMLINE_PROJECTION", status: STREAMLINE_STATUS.STREAMLINE_VALID, reason: null, detail: null,
    constant: false,
    segments: Object.freeze(segments.sort((a, b) => b.depth - a.depth)),
    seed: screen[line.seedIndex] ?? screen[0],
    end: screen.at(-1),
    boundaries: Object.freeze(boundaries),
    spatialSelfIntersection: spatial,
    declaration: tube?.declaration ?? null,
    colourRange: colourRange ?? null,
    streamlineIdentity: line.mathematical,          // untouched by any of this
    numericalRepresentation: line.numerical.numericalRepresentationId,
  });
}

/** How many pairs of non-adjacent segments cross transversally on screen. */
function screenCrossings(segments) {
  let n = 0;
  for (let i = 0; i < segments.length; i += 1) {
    for (let j = i + 2; j < segments.length; j += 1) {
      if (crosses2d(segments[i].a, segments[i].b, segments[j].a, segments[j].b)) n += 1;
    }
  }
  return n;
}

/**
 * How many segments land within `eps` pixels of a non-adjacent part of the
 * curve. Counted as segments rather than pairs: edge-on, every pair overlaps
 * and a pair count would be a large number that says nothing, while "N of
 * these segments are drawn over another part" is a reading.
 */
function screenOverlaps(segments, eps) {
  const involved = new Set();
  for (let i = 0; i < segments.length; i += 1) {
    for (let j = i + 2; j < segments.length; j += 1) {
      if (involved.has(i) && involved.has(j)) continue;
      if (segmentDistance2d(segments[i], segments[j]) <= eps) { involved.add(i); involved.add(j); }
    }
  }
  return involved.size;
}

/** Closest distance between two screen segments. */
function segmentDistance2d(s1, s2) {
  const d = (p, a, b) => {
    const vx = b.x - a.x, vy = b.y - a.y;
    const L = vx * vx + vy * vy;
    const t = L > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / L)) : 0;
    return Math.hypot(p.x - (a.x + t * vx), p.y - (a.y + t * vy));
  };
  if (crosses2d(s1.a, s1.b, s2.a, s2.b)) return 0;
  return Math.min(
    d(s1.a, s2.a, s2.b), d(s1.b, s2.a, s2.b),
    d(s2.a, s1.a, s1.b), d(s2.b, s1.a, s1.b),
  );
}

function crosses2d(p, p2, q, q2) {
  const d = (a, b, c) => (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
  const d1 = d(p, p2, q), d2 = d(p, p2, q2), d3 = d(q, q2, p), d4 = d(q, q2, p2);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}

/** Paint a projected streamline. Drawing never reaches back into the curve. */
export function drawStreamline(ctx, projected, style = STREAMLINE_STYLE, { scale = 1, minWidth = 1.2 } = {}) {
  if (!projected || projected.status !== STREAMLINE_STATUS.STREAMLINE_VALID) return;

  if (projected.constant) {
    // No direction, so no line: an explicit equilibrium marker.
    const { seed } = projected;
    ctx.save();
    ctx.strokeStyle = style.equilibrium;
    ctx.lineWidth = 1.3;
    ctx.beginPath(); ctx.arc(seed.x, seed.y, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(seed.x - 6, seed.y); ctx.lineTo(seed.x + 6, seed.y); ctx.stroke();
    ctx.restore();
    return;
  }

  const range = projected.colourRange;
  ctx.save();
  ctx.lineCap = "round";
  for (const s of projected.segments) {
    ctx.strokeStyle = (range && s.value != null) ? colourFor(s.value, range, style.ramp) : style.line;
    ctx.lineWidth = s.radius != null ? Math.max(minWidth, s.radius * scale * 2) : minWidth * 1.5;
    ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
  }
  // The seed, marked, because it is half of the mathematical identity.
  ctx.fillStyle = style.seed;
  ctx.beginPath(); ctx.arc(projected.seed.x, projected.seed.y, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/**
 * What the readout should say. The three layers are listed separately and in
 * order, so a page cannot present the numerical approximation as the curve.
 */
export function streamlineReadout(line, tube, projected) {
  if (!line || line.status !== STREAMLINE_STATUS.STREAMLINE_VALID) {
    return Object.freeze({ note: line?.reason ?? "no streamline", detail: line?.detail ?? null });
  }
  return Object.freeze({
    mathematical: line.mathematical,
    numerical: line.numerical,
    render: Object.freeze({
      tubeMode: tube?.mode ?? null,
      tubeDeclaration: tube?.declaration ?? null,
      visualOnly: tube?.visualOnly ?? null,
    }),
    points: line.points.length,
    arcLength: line.arcLength,
    termination: line.termination,
    failure: line.failure,
    constant: line.constant,
    label: line.label,
    diagnostics: projected?.spatialSelfIntersection ?? null,
    boundaries: projected?.boundaries ?? Object.freeze([]),
  });
}
