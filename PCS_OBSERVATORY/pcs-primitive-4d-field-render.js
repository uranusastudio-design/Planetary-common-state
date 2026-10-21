/**
 * Entry 20 — the renderer.
 *
 * Built after the text was sealed, the module written from that text alone,
 * the schematic drawn independently and settled over three rounds. Nothing
 * here was designed: every mark is a rule somebody already agreed to, and the
 * comments say which.
 *
 * Four rules govern the file, the last two being this entry's own:
 *
 *     NO ADMISSION              → NO DRAW
 *     NO SCHEMA ADMISSION       → NO SCHEMA-SHAPED VISUALIZATION
 *     NO RECONSTRUCTION ADMISSION
 *                               → NO RECONSTRUCTED-FIELD-SHAPED VISUALIZATION
 *     NO DOMAIN-EXTENT EVIDENCE → NO DOMAIN-EXTENT-SHAPED VISUALIZATION
 *
 * And one rule about when two pictures are allowed to look the same:
 *
 *     SAME VISIBLE EVIDENCE + DIFFERENT SOURCE CLAIM ⇒ SAME GEOMETRY
 *
 * A continuity claim adds no mark, because it supplies no value between the
 * samples. The difference between a field the source called continuous and a
 * bare set of samples lives in the readout, and the picture is identical on
 * purpose.
 */

import { project as project3 } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { wrapToWidth, valueColumn } from "./pcs-readout-wrap.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { PROVENANCE } from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  FIELD_4D_STATUS, VALUE_TYPE, DOMAIN_KIND, SUPPORT_PROVENANCE, FIELD_DEGENERATION,
  admissionTrace, reconstructionAdmission, displaySupport, projectField,
  degenerationOf, streamlineAdmission, UNDEFINED, MISSING,
} from "./pcs-primitive-4d-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { drawGateStrip, GATE_SEQUENCE };

export const FIELD_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  sample: "#52525b",
  membership: "#71717a",
  undefinedMark: "#dc2626",
  missingMark: "#a1a1aa",
  collision: "#dc2626",
});

/** The same strip entry 18 draws, built from entry 20's own trace. */
export function gateStripModel(result) {
  const trace = admissionTrace(result);
  return Object.freeze({
    kind: "GATE_STRIP_4D",
    stoppedAt: trace.stoppedAt,
    geometryAdmitted: trace.geometryAdmitted,
    marks: Object.freeze(GATE_SEQUENCE.map((g, i) => {
      const step = trace.steps[i];
      return Object.freeze({
        ...g,
        state: step.stoppedHere ? "STOPPED" : step.passed ? "PASSED" : "NOT_REACHED",
      });
    })),
  });
}

/**
 * How a sample's value is marked, which is never how its absence is marked.
 *
 * A value present is a filled dot. Undefined is a ringed cross — the source
 * says there is nothing here. Missing is a hollow dashed ring — the source
 * promised something and the record lacks it. The first schematic drew
 * undefined as a filled dot, which is the glyph for *present*, and the
 * stronger absence read as the weaker one.
 */
export const SAMPLE_MARK = Object.freeze({
  VALUE: "VALUE",
  UNDEFINED: "UNDEFINED",
  MISSING: "MISSING",
});

export function sampleMarkOf(sample) {
  if (!sample) return null;
  if (sample.value === UNDEFINED || (sample.value && sample.value.undefinedValue)) return SAMPLE_MARK.UNDEFINED;
  if (sample.value === MISSING || (sample.value && sample.value.missingValue)) return SAMPLE_MARK.MISSING;
  return SAMPLE_MARK.VALUE;
}

/**
 * Markers that say a position was declared a member of the domain — and say
 * nothing about the domain's shape.
 *
 * GPT's terms, after the first schematic separated a declared finite domain
 * from a bare sample set by colouring its dots blue: each member gets a small
 * independent marker, not coloured, not a region. The markers must not
 * connect to one another, must not form a grid and must not form an
 * enclosure, so that what a reader sees is
 *
 *     FINITE DECLARED MEMBERSHIP
 *
 * and not a regular grid, a continuous domain or a domain boundary.
 *
 * Only a declared discrete domain earns them. A continuous domain gets none:
 * a continuity claim is not evidence of extent, and a marker per sample would
 * quietly assert that the domain is those positions.
 */
export function membershipMarks(field) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) return null;
  if (field.domain.kind !== DOMAIN_KIND.DISCRETE) {
    return Object.freeze({
      kind: "DOMAIN_MEMBERSHIP_MARKS",
      marks: Object.freeze([]),
      note: "a continuous domain is not drawn: its extent was not stated",
    });
  }
  return Object.freeze({
    kind: "DOMAIN_MEMBERSHIP_MARKS",
    marks: Object.freeze(field.samples.map((s, i) => Object.freeze({
      index: i,
      position: s.position,
      // Each mark stands alone. Nothing joins them, by construction rather
      // than by the renderer remembering not to.
      connected: false,
    }))),
    formsGrid: false,
    formsEnclosure: false,
    note: "finite declared membership · not a domain extent",
  });
}

export function drawMembershipMarks(ctx, model, at) {
  if (!model || !model.marks.length) return 0;
  ctx.save();
  ctx.strokeStyle = FIELD_STYLE.membership;
  ctx.lineWidth = 1;
  for (const m of model.marks) {
    const p = at(m.position);
    // A short tick below the sample. It touches nothing and encloses nothing.
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 6);
    ctx.lineTo(p.x, p.y + 11);
    ctx.stroke();
  }
  ctx.restore();
  return model.marks.length;
}

/** Project the field's positions, keeping collisions together and unmerged. */
export function projectedField(field, projection, cam, view) {
  if (!field || field.status !== FIELD_4D_STATUS.FIELD_VALID) return null;
  const p = projectField(field, projection.shows);
  if (p.status !== FIELD_4D_STATUS.FIELD_VALID) return null;
  const reach = Math.max(1, ...p.points.flatMap((q) => q.at.map(Math.abs)));
  const k = 1 / reach;
  const at = (pos) => project3(projection.shows.map((i) => pos[i - 1] * k), cam, view.cx, view.cy, view.scale);
  return Object.freeze({
    kind: "PROJECTED_FIELD_RENDER",
    shows: p.shows,
    hides: p.hides,
    at,
    displayScale: k,
    points: Object.freeze(p.points.map((q) => Object.freeze({
      index: q.index,
      hidden: q.hidden,
      defined: q.defined,
      screen: project3(q.at.map((v) => v * k), cam, view.cx, view.cy, view.scale),
    }))),
    collisions: p.collisions,
  });
}

export function drawSamples(ctx, field, projected) {
  if (!projected) return 0;
  let drawn = 0;
  ctx.save();
  for (const q of projected.points) {
    const mark = sampleMarkOf(field.samples[q.index]);
    const { x, y } = q.screen;
    if (mark === SAMPLE_MARK.VALUE) {
      ctx.fillStyle = FIELD_STYLE.sample;
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (mark === SAMPLE_MARK.UNDEFINED) {
      // Nothing is here, and the mark says so loudly: a ring with a cross.
      ctx.strokeStyle = FIELD_STYLE.undefinedMark;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 3); ctx.lineTo(x + 3, y + 3);
      ctx.moveTo(x + 3, y - 3); ctx.lineTo(x - 3, y + 3);
      ctx.stroke();
    } else {
      // Promised and absent: a hollow dashed ring, weaker than undefined.
      ctx.strokeStyle = FIELD_STYLE.missingMark;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }
    drawn += 1;
  }
  ctx.restore();
  return drawn;
}

/**
 * Where several domain positions land on one display position.
 *
 * Reported, ringed, and never merged. 17's rule holds: nothing is moved for
 * readability, and the ring is not a sample dot.
 */
export function drawCollisions(ctx, projected) {
  if (!projected || !projected.collisions.length) return 0;
  ctx.save();
  ctx.strokeStyle = FIELD_STYLE.collision;
  ctx.lineWidth = 1.2;
  let n = 0;
  for (const c of projected.collisions) {
    const first = projected.points.find((q) => q.index === c.indices[0]);
    if (!first) continue;
    ctx.beginPath(); ctx.arc(first.screen.x, first.screen.y, 7, 0, Math.PI * 2); ctx.stroke();
    n += 1;
  }
  ctx.restore();
  return n;
}

/**
 * What the geometry cannot say about itself.
 *
 * Two declarations this entry owes that 17's vocabulary never had to make:
 * where PCS sampled in order to draw at all, and whether anything between the
 * samples was drawn. Both are PCS's choices, and neither hides in a line of
 * small print.
 */
export function fieldReadout(field, projection, { pcsReconstruction = null, grid = null } = {}) {
  const lines = [];
  const r = reconstructionAdmission(field, { pcsReconstruction });
  const support = displaySupport(field, { grid });
  const d = degenerationOf(field, { projected: projectField(field, projection.shows) });

  lines.push(["SOURCE FIELD", `${field.count} stated position${field.count === 1 ? "" : "s"} · ${field.domain.kind.toLowerCase()} domain`]);
  lines.push(["VALUE TYPE", field.valueType === VALUE_TYPE.UNTYPED
    ? `UNTYPED · ${field.arity ?? 0} number${field.arity === 1 ? "" : "s"} per position, and the source did not say what they are`
    : `${field.valueType} · stated by the source`]);
  lines.push(["DISPLAYED", `${projection.name} · ${projection.shows.map((i) => `q${i}`).join(", ")}`]);
  lines.push(["HIDDEN COORDINATE", `q${projection.hides} · not shown on an axis`]);

  lines.push(["WHERE THE MARKS ARE", support.provenance === SUPPORT_PROVENANCE.SOURCE_SAMPLES
    ? `${support.description} · the source's own`
    : `${support.description} · PCS chose these positions`]);

  lines.push(["BETWEEN SAMPLES", r.admitted
    ? (r.provenance === PROVENANCE.PCS_REPRESENTATION
      ? `PCS reconstruction · ${r.method} · not the source's field`
      : "the source assigns over the whole domain")
    : "NOTHING DRAWN · no value between the samples was stated"]);

  // The identity the source did claim, said here precisely because it changes
  // nothing on the canvas. A reader seeing the same picture as a bare sample
  // set must still learn that this source said more.
  if (field.continuityStated) {
    lines.push(["CONTINUITY", "the source says the field is continuous · this adds no mark, because it supplies no value"]);
    lines.push(["HOW FAR THE DOMAIN GOES", "NOT STATED · the shape of the domain is unknown, so none is drawn"]);
  }

  if (field.metric) lines.push(["METRIC", "declared by the source"]);
  else {
    lines.push(["METRIC", "NOT ESTABLISHED"]);
    lines.push(["GRADIENT VECTOR", "NOT COMPUTED · df exists, ∇f needs a metric"]);
  }
  if (!field.differentiabilityStated) {
    lines.push(["DIFFERENTIABILITY", "NOT STATED · no derivative is computed"]);
  }
  if (field.valueType === VALUE_TYPE.VECTOR) {
    lines.push(["CURL", "NOT ADMITTED IN 4D · d(V♭) is a 2-form, not a vector"]);
    const s = streamlineAdmission(field);
    lines.push(["STREAMLINES", s.admitted
      ? "derived construction · PCS, not a source object"
      : "NOT DRAWN · a vector field does not contain them"]);
  }

  for (const deg of d.degenerations) {
    if (deg === FIELD_DEGENERATION.GLOBAL_ZERO) lines.push(["THE FIELD", "is zero at every stated position · this is a field, not an absent one"]);
    if (deg === FIELD_DEGENERATION.CONSTANT_FIELD) lines.push(["THE FIELD", "is constant and nonzero · no variation is not no field"]);
    if (deg === FIELD_DEGENERATION.PROJECTED_DOMAIN_COLLAPSE) lines.push(["PROJECTION", "several stated positions land on one place · not merged"]);
    if (deg === FIELD_DEGENERATION.UNDEFINED_AT_POINT) lines.push(["UNDEFINED", "the source states no value at a position · this is not zero"]);
    if (deg === FIELD_DEGENERATION.EMPTY_DOMAIN) lines.push(["DOMAIN", "is empty · which is not the same as absent data"]);
  }

  lines.push(["MARK SIZES", "DISPLAY SCALE ONLY"]);
  return Object.freeze(lines.map((l) => Object.freeze(l)));
}

/**
 * Repaired 2026-10-12 under the freeze: the value wraps to the card.
 *
 * This function drew every value as one line, with no width and no
 * measurement. Measured on a 280px card it ran a value from x = 8 to x = 366
 * and the canvas clipped the rest, so a reader saw half a sentence and
 * nothing said the other half existed. Four entries each kept their own copy
 * of it while entry 22 had already solved the same problem in its own
 * renderer — the fix never travelled because 22's renderer depends on 18's,
 * and the shared helper would have closed a cycle. It lives in
 * `pcs-readout-wrap.js`, which imports nothing, for exactly that reason.
 *
 * Nothing is dropped or shortened; a long value continues on the next line.
 */
export function drawReadout(ctx, lines, { x = 8, y = 16, step = 12, width = null, maxY = null } = {}) {
  ctx.save();
  ctx.textAlign = "left";
  const column = valueColumn(ctx, { x, width });
  const valueFont = "9px ui-monospace, monospace";
  // The bound the card allocated. Passing it and not honouring it is worse
  // than not having one: the card drew its own overflow note at the floor and
  // the readout came down through it, which is how this was caught.
  const limit = Number.isFinite(maxY) ? maxY : Infinity;
  let cursor = y;
  let shown = 0;
  for (const [heading, value] of lines) {
    const pieces = wrapToWidth(ctx, value, valueFont, column);
    const blockH = (step - 2) + pieces.length * step;
    // Whole entries only. Half a heading with no value under it reads as a
    // value nobody recorded, which is the one thing this readout must not say.
    if (cursor + blockH > limit) break;
    ctx.font = "600 9px ui-monospace, monospace";
    ctx.fillStyle = FIELD_STYLE.heading;
    ctx.fillText(heading, x, cursor);
    cursor += step - 2;
    ctx.font = valueFont;
    ctx.fillStyle = FIELD_STYLE.label;
    for (const piece of pieces) {
      ctx.fillText(piece, x, cursor);
      cursor += step;
    }
    shown += 1;
  }
  ctx.restore();
  // What was not drawn is the caller's to say — and the card's overflow note
  // says it, in the words "nothing was dropped".
  return shown;
}
