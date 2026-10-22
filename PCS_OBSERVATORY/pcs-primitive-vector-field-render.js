/**
 * pcs-primitive-vector-field-render.js — how a field reaches the screen.
 *
 * A field is drawn as arrows at sampled positions, and the whole difficulty
 * of entry 12 is that the picture looks exactly like the thing it is not. So
 * everything this module returns keeps the two apart:
 *
 *   - the sampling is named in the output, beside the field's identity, so a
 *     denser picture is visibly a second representation and not a second
 *     field;
 *   - `geometryMagnitude` and `glyphLength` travel separately all the way to
 *     the canvas, as entry 11 established, and the glyph plan's declaration
 *     is carried with them so a page cannot draw a scaling without saying
 *     which one it used;
 *   - nothing here creates a sample. A renderer that invents an arrow is
 *     asserting a value at a place nobody looked.
 *
 * What the view does to the picture is reported as a boundary, never as a
 * property of the data: arrows that overlap on screen are FIELD_GLYPHS_OCCLUDED,
 * a foreshortened arrow is FIELD_GLYPH_FORESHORTENED, and a field whose frame
 * has no world realisation refuses to draw with FIELD_RENDER_FRAME_UNAVAILABLE
 * rather than quietly assuming the standard frame.
 */

import { project } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  FIELD_STATUS, FIELD_REASON, FIELD_BOUNDARY, GLYPH_SCALE,
} from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  VECTOR_STATUS, PROJECTION_STATUS, norm, projectAlong,
} from "./pcs-primitive-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { viewDirectionOf } from "./pcs-primitive-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const FIELD_STYLE = Object.freeze({
  // A perceptually ordered ramp, low to high magnitude.
  ramp: Object.freeze(["#1d4ed8", "#0891b2", "#22c55e", "#eab308", "#f97316", "#ef4444"]),
  zero: "#e2e8f0",
  occluded: "rgba(148,163,184,0.55)",
  sample: "rgba(148,163,184,0.7)",
  clipped: "#a855f7",
  label: "#e2e8f0",
});

const refuse = (reason, detail) => Object.freeze({
  kind: "FIELD_PROJECTION", status: FIELD_STATUS.FIELD_REFUSED, reason, detail,
  glyphs: Object.freeze([]), boundaries: Object.freeze([]),
});

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);

/** Colour for a magnitude, given the display range. Visual only. */
export function colourFor(magnitude, [lo, hi], ramp = FIELD_STYLE.ramp) {
  if (!(hi > lo)) return ramp[0];
  const t = Math.min(1, Math.max(0, (magnitude - lo) / (hi - lo)));
  const i = Math.min(ramp.length - 1, Math.floor(t * (ramp.length - 1)));
  return ramp[i];
}

/**
 * Fit the drawn arrows into the stage. Rule 5, learned at 11.1: geometry
 * correct is not the same as representation visible. This is one scale on the
 * projection and touches no field value — the readout says the view was
 * fitted, so the scale is never mistaken for the field's magnitude.
 */
export function fieldViewScale(plan, { width, height, fill = 0.44 }) {
  const reach = plan.glyphs.reduce((m, g) => {
    const tip = len3(g.point) + g.glyphLength;
    return Math.max(m, tip, len3(g.point));
  }, 0);
  const extent = Math.max(1e-12, reach);
  return (Math.min(width, height) * fill) / extent;
}

/**
 * Project one glyph plan. `sampling` is what produced it, carried through so
 * the caller can show which representation is on screen.
 *
 * Occlusion: two arrows whose screen anchors fall within `occlusionRadius`
 * pixels are marked, because the picture is then showing fewer arrows than
 * the sampling contains. It is a fact about the view, so it is a boundary and
 * never a reason to drop a sample.
 */
export function projectField(plan, cam, { cx, cy, scale, fov = 800, occlusionRadius = 7 }) {
  if (!plan || plan.kind !== "GLYPH_PLAN" || plan.status !== FIELD_STATUS.FIELD_VALID) {
    return refuse(plan?.reason ?? FIELD_REASON.GLYPH_SCALE_INVALID, plan?.detail ?? "no valid glyph plan");
  }
  const d = viewDirectionOf(cam);
  const at = (p) => { const r = project(p, cam, cx, cy, scale, fov); return Object.freeze({ x: r.x, y: r.y, depth: r.depth }); };

  const glyphs = plan.glyphs.map((g) => {
    const world = g.vectorWorld ?? null;
    // The drawn arrow is the field vector's direction at the glyph's length.
    const drawn = world && g.geometryMagnitude > 0
      ? mul3(world, g.glyphLength / g.geometryMagnitude)
      : [0, 0, 0];
    const tail = at(g.point);
    const head = at(add3(g.point, drawn));
    const dx = head.x - tail.x, dy = head.y - tail.y;
    const screenLength = Math.hypot(dx, dy);
    return Object.freeze({
      point: g.point,
      tail, head, screenLength,
      geometryMagnitude: g.geometryMagnitude,    // the field's
      glyphLength: g.glyphLength,                // what was asked for
      zero: g.zero,
      marker: g.marker,
      depth: tail.depth,
    });
  }).sort((a, b) => b.depth - a.depth);

  // Occlusion, measured on screen after projection.
  const occluded = [];
  for (let i = 0; i < glyphs.length; i += 1) {
    for (let j = i + 1; j < glyphs.length; j += 1) {
      const a = glyphs[i], b = glyphs[j];
      if (Math.hypot(a.tail.x - b.tail.x, a.tail.y - b.tail.y) < occlusionRadius) { occluded.push(j); break; }
    }
  }
  // Foreshortening, from the field's own vectors against the view direction.
  let foreshortened = 0, degenerate = 0;
  for (const g of plan.glyphs) {
    if (!g.vector || g.zero) continue;
    const p = projectAlong(g.vector, d);
    if (p.status === PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT) degenerate += 1;
    else if (p.foreshortening != null && p.foreshortening < 0.999) foreshortened += 1;
  }

  const boundaries = [];
  if (occluded.length) {
    boundaries.push(Object.freeze({
      cause: FIELD_BOUNDARY.GLYPHS_OCCLUDED, count: occluded.length,
      note: `${occluded.length} arrow(s) land on top of another on screen — the picture shows fewer than the sampling contains`,
    }));
  }
  if (foreshortened || degenerate) {
    boundaries.push(Object.freeze({
      cause: FIELD_BOUNDARY.GLYPH_FORESHORTENED, count: foreshortened + degenerate, degenerate,
      note: "drawn length is shortened by the projection; the field's magnitudes are unchanged",
    }));
  }

  return Object.freeze({
    kind: "FIELD_PROJECTION", status: FIELD_STATUS.FIELD_VALID, reason: null, detail: null,
    glyphs: Object.freeze(glyphs),
    occludedIndices: Object.freeze(occluded),
    boundaries: Object.freeze(boundaries),
    declaration: plan.declaration,
    proportionalToMagnitude: plan.proportionalToMagnitude,
    fieldIdentity: plan.fieldIdentity,
    viewDirection: d,
  });
}

/**
 * Attach each sample's world vector to its glyph. The glyph plan is built in
 * the field module, which has no business knowing about cameras; this is the
 * one place the two meet, and it refuses rather than assume a frame when the
 * field has no world realisation.
 */
export function placeGlyphs(plan, sampling) {
  if (!plan || plan.status !== FIELD_STATUS.FIELD_VALID) return plan;
  if (!sampling || sampling.samples.length !== plan.glyphs.length) {
    return refuse(FIELD_REASON.GLYPH_SCALE_INVALID, "the glyph plan and the sampling do not correspond");
  }
  const unplaceable = sampling.samples.findIndex((s) => s.vector.world == null);
  if (unplaceable >= 0) {
    return refuse(FIELD_REASON.RENDER_FRAME_UNAVAILABLE,
      `sample ${unplaceable} is written in frame "${sampling.samples[unplaceable].vector.basis.name}", which has no transform to the scene frame — the field is valid and cannot be drawn`);
  }
  return Object.freeze({
    ...plan,
    glyphs: Object.freeze(plan.glyphs.map((g, i) => Object.freeze({
      ...g,
      vector: sampling.samples[i].vector,
      vectorWorld: sampling.samples[i].vector.world,
    }))),
  });
}

/** Paint a projected field. Drawing never reaches back into the data. */
export function drawField(ctx, projected, colour, style = FIELD_STYLE, { width = 1.8, headSize = 6 } = {}) {
  if (!projected || projected.status !== FIELD_STATUS.FIELD_VALID) return;
  const range = colour?.range ?? [0, 1];
  const occluded = new Set(projected.occludedIndices);

  projected.glyphs.forEach((g, i) => {
    ctx.save();
    if (g.zero) {
      // No direction, so no arrow: an explicit zero marker.
      ctx.strokeStyle = style.zero;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(g.tail.x, g.tail.y, 3, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(g.tail.x - 4, g.tail.y); ctx.lineTo(g.tail.x + 4, g.tail.y); ctx.stroke();
      ctx.restore();
      return;
    }
    const clipped = colour && (g.geometryMagnitude < range[0] || g.geometryMagnitude > range[1]);
    const c = clipped ? style.clipped : colourFor(g.geometryMagnitude, range, style.ramp);
    ctx.strokeStyle = occluded.has(i) ? style.occluded : c;
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(g.tail.x, g.tail.y); ctx.lineTo(g.head.x, g.head.y); ctx.stroke();

    const dx = g.head.x - g.tail.x, dy = g.head.y - g.tail.y, d = Math.hypot(dx, dy);
    if (d > 1e-6) {
      const ux = dx / d, uy = dy / d, wing = 0.45;
      ctx.fillStyle = occluded.has(i) ? style.occluded : c;
      ctx.beginPath();
      ctx.moveTo(g.head.x, g.head.y);
      ctx.lineTo(g.head.x - headSize * (ux + wing * uy), g.head.y - headSize * (uy - wing * ux));
      ctx.lineTo(g.head.x - headSize * (ux - wing * uy), g.head.y - headSize * (uy + wing * ux));
      ctx.closePath(); ctx.fill();
    } else {
      // Parallel to the view: the arrow is a point. Entry 11's boundary.
      ctx.fillStyle = c;
      ctx.beginPath(); ctx.arc(g.head.x, g.head.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  });
}

/** Paint the colour legend. Required whenever length does not carry magnitude. */
export function drawLegend(ctx, colour, { x, y, width = 12, height = 110 }, style = FIELD_STYLE) {
  if (!colour) return;
  const [lo, hi] = colour.range;
  const g = ctx.createLinearGradient(0, y + height, 0, y);
  style.ramp.forEach((c, i) => g.addColorStop(i / (style.ramp.length - 1), c));
  ctx.save();
  ctx.fillStyle = g;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(148,163,184,0.5)";
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = style.label;
  ctx.font = "10px ui-monospace, monospace";
  ctx.fillText(hi.toPrecision(3), x + width + 5, y + 8);
  ctx.fillText(lo.toPrecision(3), x + width + 5, y + height);
  ctx.fillText("‖F‖", x, y - 6);
  ctx.restore();
}

/**
 * What the readout should say — assembled here so the page cannot give a
 * different account of the same picture. The field's identity and the
 * sampling sit side by side on purpose.
 */
export function fieldReadout(field, sampling, plan, projected) {
  if (!field || field.status !== FIELD_STATUS.FIELD_VALID) {
    return Object.freeze({ note: field?.reason ?? "no field" });
  }
  const magnitudes = sampling ? sampling.samples.map((s) => norm(s.vector).value) : [];
  const known = magnitudes.filter((m) => m != null);
  return Object.freeze({
    representation: field.representation,
    identity: sampling?.fieldIdentity ?? null,
    sampling: sampling?.samplingRepresentation ?? null,
    samples: sampling?.samples.length ?? 0,
    invented: sampling?.invented ?? 0,
    magnitudeRange: known.length ? Object.freeze([Math.min(...known), Math.max(...known)]) : null,
    glyphScale: plan?.mode ?? null,
    declaration: plan?.declaration ?? null,
    proportional: plan?.proportionalToMagnitude ?? null,
    boundaries: projected?.boundaries ?? Object.freeze([]),
    provenance: field.provenance,
    interpolation: field.interpolation ? field.interpolation.method : "NOT_DECLARED",
  });
}
