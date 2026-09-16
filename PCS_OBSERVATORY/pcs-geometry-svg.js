/**
 * pcs-geometry-svg.js — the renderer that turns a built sketch into a picture.
 *
 * This is the step the sketch system stopped one short of. `buildSketch` emits
 * geometry and nothing consumed it, so every representation the analyser
 * detected reported `renderer_status: NOT_IMPLEMENTED` — the paper was read
 * correctly and then nothing could be drawn from it.
 *
 * Two rules decide the shape of this file.
 *
 * First, no bespoke routine per mathematical object. A composite is drawn
 * through the primitives it declares in `built_from`: a tube is a segment with
 * a stroke width, a neighbourhood is its object with a thickness, a direction
 * family is its member segments. That is the property the primitives file was
 * written to protect, and it is enforced here by a test rather than by custom.
 *
 * Second, a kind this renderer has no rule for is drawn as a visible refusal
 * and named in the returned `refused` list. It is never skipped. A silently
 * dropped object produces a picture that looks complete and is not, which is
 * the one failure this whole subsystem exists to prevent.
 *
 * The caption is not decoration. `provenance_type`, `support_level` and
 * `limitation` travel with the sketch, and `renderSketchSvg` refuses to build
 * a figure that omits them. A figure that has lost its own limitation is the
 * I.1 failure — the most authoritative-looking picture in the document,
 * carrying the least information.
 */

import { PRIMITIVE, COMPOSITE } from "./pcs-geometry-primitives.js";

/** Marks an object the renderer has no rule for. Drawn, listed, never dropped. */
export const UNRENDERABLE = "UNRENDERABLE";

export const PALETTE = Object.freeze({
  ink: "#1b2430",
  muted: "#7c8798",
  accent: "#1f6feb",
  region: "#1f6feb",
  incidence: "#d2691e",
  refusal: "#b3261e",
  paper: "#ffffff",
});

const round = (n) => (Math.round(n * 1000) / 1000).toString();
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/**
 * Sketch space is mathematical: y increases upward. SVG's y increases
 * downward. The flip happens here, once, so no drawing rule has to remember.
 */
function projector({ x0, x1, y0, y1 }, width, height, pad) {
  const sx = (width - 2 * pad) / (x1 - x0);
  const sy = (height - 2 * pad) / (y1 - y0);
  const s = Math.min(sx, sy);
  const cx = pad + (width - 2 * pad - s * (x1 - x0)) / 2;
  const cy = pad + (height - 2 * pad - s * (y1 - y0)) / 2;
  return {
    scale: s,
    x: (x) => cx + (x - x0) * s,
    y: (y) => cy + (y1 - y) * s,
  };
}

const polyPoints = (points, P) => points.map((p) => `${round(P.x(p.x))},${round(P.y(p.y))}`).join(" ");

/**
 * Arrowheads are drawn as geometry, not as a marker definition, so that the
 * returned string is self-contained and byte-identical across renders.
 */
function arrowhead(from, to, P, size, color) {
  const x1 = P.x(from.x), y1 = P.y(from.y), x2 = P.x(to.x), y2 = P.y(to.y);
  const a = Math.atan2(y2 - y1, x2 - x1), w = 0.4;
  const p = (ang) => `${round(x2 - size * Math.cos(ang))},${round(y2 - size * Math.sin(ang))}`;
  return `<polygon points="${round(x2)},${round(y2)} ${p(a - w)} ${p(a + w)}" fill="${color}"/>`;
}

// ── drawing rules, one per kind ─────────────────────────────────────────────
// Each returns an array of SVG fragments. A composite delegates to the
// primitives it is built from rather than drawing itself.

function drawSegment(o, ctx) {
  const { P, palette } = ctx;
  const oriented = o.direction !== undefined || o.oriented !== undefined;
  const stroke = o.stroke_width ?? 1.4;
  const out = [`<line x1="${round(P.x(o.from.x))}" y1="${round(P.y(o.from.y))}" x2="${round(P.x(o.to.x))}" y2="${round(P.y(o.to.y))}" stroke="${o.color ?? palette.ink}" stroke-width="${round(stroke)}" stroke-linecap="round"${o.opacity ? ` opacity="${round(o.opacity)}"` : ""}/>`];
  // Direction is drawn as an arrowhead and nothing else: a direction carries
  // no magnitude, so its line length must not be read as one.
  if (oriented) out.push(arrowhead(o.from, o.to, P, 6, o.color ?? palette.ink));
  return out;
}

const RULES = {
  [PRIMITIVE.POINT]: (o, { P, palette }) => [
    `<circle cx="${round(P.x(o.x))}" cy="${round(P.y(o.y))}" r="2.6" fill="${palette.ink}"/>`,
  ],

  [PRIMITIVE.SEGMENT]: drawSegment,

  [PRIMITIVE.VECTOR]: (o, ctx) => {
    const tip = { x: o.origin.x + o.dx, y: o.origin.y + o.dy };
    // A vector has magnitude, so its line length is meaningful and is drawn
    // to scale; the arrowhead carries the direction.
    return drawSegment({ from: o.origin, to: tip, direction: 0, color: ctx.palette.accent }, ctx);
  },

  [PRIMITIVE.CURVE]: (o, { P, palette }) => [
    `<polyline points="${polyPoints(o.points, P)}" fill="none" stroke="${palette.ink}" stroke-width="1.2"/>`,
  ],

  [PRIMITIVE.TRAJECTORY]: (o, { P, palette }) => {
    const out = [`<polyline points="${polyPoints(o.points, P)}" fill="none" stroke="${palette.accent}" stroke-width="1.1" opacity="0.75"/>`];
    const n = o.points.length;
    if (n >= 2) out.push(arrowhead(o.points[n - 2], o.points[n - 1], P, 4.5, palette.accent));
    return out;
  },

  [PRIMITIVE.REGION]: (o, { P, palette }) => [
    `<polygon points="${polyPoints(o.boundary, P)}" fill="${palette.region}" fill-opacity="0.08" stroke="${palette.region}" stroke-width="1.2" stroke-dasharray="${o.role === "containing" ? "4 3" : "0"}"/>`,
  ],

  [PRIMITIVE.POLYGON]: (o, { P, palette }) => [
    `<polygon points="${polyPoints(o.points, P)}" fill="none" stroke="${palette.ink}" stroke-width="1.2"/>`,
  ],

  [PRIMITIVE.CIRCLE]: (o, { P, palette }) => [
    `<circle cx="${round(P.x(o.center.x))}" cy="${round(P.y(o.center.y))}" r="${round(o.radius * P.scale)}" fill="none" stroke="${palette.ink}" stroke-width="1.2"/>`,
  ],

  [PRIMITIVE.COORDINATE_SYSTEM]: (o, { P, palette, bounds }) => [
    `<line x1="${round(P.x(bounds.x0))}" y1="${round(P.y(0))}" x2="${round(P.x(bounds.x1))}" y2="${round(P.y(0))}" stroke="${palette.muted}" stroke-width="0.8"/>`,
    `<line x1="${round(P.x(0))}" y1="${round(P.y(bounds.y0))}" x2="${round(P.x(0))}" y2="${round(P.y(bounds.y1))}" stroke="${palette.muted}" stroke-width="0.8"/>`,
  ],

  // ── composites: drawn through what they are built from ────────────────────

  [COMPOSITE.TUBE]: (o, ctx) =>
    // A tube is a segment plus a radius. Same rule, wider stroke.
    RULES[PRIMITIVE.SEGMENT]({ ...o.core, stroke_width: Math.max(1, 2 * o.radius * ctx.P.scale), opacity: 0.28, color: ctx.palette.accent }, ctx),

  [COMPOSITE.NEIGHBORHOOD]: (o, ctx) => {
    const rule = RULES[o.object.kind];
    if (!rule) return null;
    return rule({ ...o.object, stroke_width: Math.max(1, 2 * o.thickness * ctx.P.scale), opacity: 0.25 }, ctx);
  },

  [COMPOSITE.DIRECTION_FAMILY]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.SEGMENT](m, ctx)),

  [COMPOSITE.STREAMLINE]: (o, ctx) => RULES[PRIMITIVE.CURVE](o, ctx),

  [COMPOSITE.TRAJECTORY_SET]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.TRAJECTORY](m, ctx)),

  // Branching, convergence, a periodic wave and a closed orbit are drawn
  // through SEGMENT, TRAJECTORY and CURVE. None of them gets a routine here:
  // what distinguishes lightning from a river is the rule that produced the
  // lines, which happened in the primitives, not a different way of stroking
  // them.
  [COMPOSITE.BRANCHING]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.SEGMENT](m, ctx)),

  [COMPOSITE.CONVERGENCE]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.TRAJECTORY](m, ctx)),

  [COMPOSITE.PERIODIC_WAVE]: (o, ctx) => RULES[PRIMITIVE.CURVE](o.core, ctx),

  [COMPOSITE.CLOSED_ORBIT]: (o, ctx) => RULES[PRIMITIVE.TRAJECTORY](o.core, ctx),

  [COMPOSITE.WAVEFRONT]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.CURVE](m, ctx)),

  [COMPOSITE.PARTICLE_CLOUD]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.POINT](m, ctx)),

  [COMPOSITE.BOUNDARY_SERIES]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.REGION](m, ctx)),

  [COMPOSITE.CONTRACTING_LOOP]: (o, ctx) => o.members.flatMap((m) => RULES[PRIMITIVE.CURVE](m, ctx)),

  [COMPOSITE.OVERLAP]: (o, { P, palette }) => {
    const side = Math.max(1, o.cell_size * P.scale);
    // Multiplicity is the measurement this composite exists to report, so it
    // is encoded as opacity against the measured maximum, not against a
    // chosen constant.
    //
    // Only cells where tubes actually meet are drawn. A cell of multiplicity
    // one is the tube itself, already on the page; painting those too covered
    // the incidences in the tube colour and made the overlap figure identical
    // to the one without it. The incidence colour is deliberately not the
    // tube colour, so what is being counted is distinguishable from what is
    // being counted over.
    return o.cells
      .filter((c) => c.multiplicity > 1)
      .map((c) => {
        const a = o.max_multiplicity > 1
          ? (c.multiplicity - 1) / (o.max_multiplicity - 1)
          : 1;
        return `<rect x="${round(P.x(c.x) - side / 2)}" y="${round(P.y(c.y) - side / 2)}" width="${round(side)}" height="${round(side)}" fill="${palette.incidence}" fill-opacity="${round(0.25 + 0.65 * a)}"/>`;
      });
  },
};

/**
 * Wraps at a character budget derived from the plate width. The caption is the
 * part of the figure that states what it does not establish, so it may not be
 * clipped to fit: it wraps, and the band grows.
 */
function wrap(text, columns) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    if (!line.length) { line = word; continue; }
    if (line.length + 1 + word.length <= columns) { line += " " + word; continue; }
    lines.push(line); line = word;
  }
  if (line.length) lines.push(line);
  return lines;
}

function bandText(lines, width, height, palette) {
  const total = lines.length;
  return lines.map(({ text, emphasis }, i) =>
    `<text x="10" y="${round(height - 9 - (total - 1 - i) * 11.5)}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" fill="${emphasis ? palette.ink : palette.muted}">${esc(text)}</text>`,
  ).join("");
}

/**
 * Renders a built sketch.
 *
 * Returns the SVG string, the kinds actually drawn, and the kinds refused. The
 * caller is expected to read `refused`: a non-empty list means the picture is
 * incomplete, and the picture says so too.
 *
 * Throws when the sketch carries no support level or no limitation. A figure
 * that cannot state what it does not establish is not produced at all.
 */
export function renderSketchSvg(sketch, {
  width = 360, height = 400, padding = 18, palette = PALETTE,
  bounds = { x0: -1.15, x1: 1.15, y0: -1.15, y1: 1.15 },
  caption = true,
} = {}) {
  if (!sketch || !Array.isArray(sketch.geometry)) throw new Error("renderSketchSvg needs a built sketch");
  const spec = sketch.spec ?? sketch;
  if (!spec.support_level) throw new Error("a sketch without a support level may not be rendered");
  if (!spec.limitation) throw new Error("a sketch without a stated limitation may not be rendered");

  const columns = Math.max(20, Math.floor((width - 20) / 5.42));
  const captionLines = [];
  if (caption) {
    captionLines.push(...wrap(`${spec.sketch_id ?? "sketch"} · ${spec.provenance_type} · ${spec.support_level}`, columns).map((text) => ({ text, emphasis: true })));
    captionLines.push(...wrap(spec.limitation, columns).map((text) => ({ text, emphasis: false })));
  }
  // The band is sized to the caption it must hold, before anything is drawn,
  // so growing the caption shrinks the plate rather than overrunning it.
  const band = caption ? 14 + 11.5 * (captionLines.length + 1) : 0;
  const P = projector(bounds, width, height - band, padding);
  const ctx = { P, palette, bounds };

  const body = [];
  const drawn = [];
  const refused = [];

  for (const object of sketch.geometry) {
    const rule = RULES[object.kind];
    const fragments = rule ? rule(object, ctx) : null;
    if (!fragments) {
      refused.push(object.kind ?? UNRENDERABLE);
      // Refusals are drawn. An object the renderer cannot express still
      // occupies the figure, so the reader sees that something is missing.
      body.push(`<g data-refused="${esc(object.kind ?? UNRENDERABLE)}"><rect x="${round(width - 22)}" y="${round(6 + refused.length * 10)}" width="7" height="7" fill="none" stroke="${palette.refusal}" stroke-width="1.1"/></g>`);
      continue;
    }
    drawn.push(object.kind);
    body.push(...fragments);
  }

  if (caption && refused.length) {
    captionLines.push(...wrap(`NOT DRAWN: ${[...new Set(refused)].join(", ")}`, columns)
      .map((text) => ({ text, emphasis: true })));
  }

  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${esc(spec.sketch_id ?? "mathematical sketch")}">`,
    `<rect width="${width}" height="${height}" fill="${palette.paper}"/>`,
    `<clipPath id="plate"><rect x="0" y="0" width="${width}" height="${round(height - band)}"/></clipPath>`,
    `<g clip-path="url(#plate)">${body.join("")}</g>`,
    caption ? bandText(captionLines, width, height, palette) : "",
    `</svg>`,
  ].join("");

  return { svg, drawn, refused, complete: refused.length === 0 };
}

/** The kinds this renderer can express. Used by the capability report. */
export const RENDERABLE_KINDS = Object.freeze(Object.keys(RULES));

/**
 * Which declared kinds have no rule yet. This is the honest renderer-coverage
 * number, computed rather than asserted, so it cannot drift from the code.
 */
export function rendererCoverage() {
  const declared = [...new Set([...Object.values(PRIMITIVE), ...Object.values(COMPOSITE)])];
  const supported = declared.filter((k) => Boolean(RULES[k]));
  return Object.freeze({
    declared: declared.length,
    supported: supported.length,
    unsupported: Object.freeze(declared.filter((k) => !RULES[k]).sort()),
  });
}
