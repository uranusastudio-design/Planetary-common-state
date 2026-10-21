/**
 * Entry 18 — the renderer.
 *
 * Built after the text was sealed, the schematic drawn independently, the two
 * compared, three disagreements settled, and Alvin had looked at the pictures
 * and said they passed. Nothing here was designed; every mark below is a rule
 * somebody already agreed to, and the comments say which.
 *
 * Two rules govern the whole file:
 *
 *     NO ADMISSION        → NO DRAW
 *     NO SCHEMA ADMISSION → NO SCHEMA-SHAPED VISUALIZATION
 *
 * The second is the stronger one and the one this entry learned the hard way:
 * a layout can make an inference on the source's behalf without drawing a
 * single arrow. Four values in four boxes *are* a picture of a four-component
 * record, so a tuple nobody has called a vector may not be drawn that way.
 */

import { project as project3 } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { wrapToWidth, valueColumn } from "./pcs-readout-wrap.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { ADMISSION_GATE, VECTOR_KIND, VECTOR_4D_STATUS, admissionTrace, metricQuantity } from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/** The five gates, in dependency order, with the question each one asks. */
export const GATE_SEQUENCE = Object.freeze([
  Object.freeze({ gate: ADMISSION_GATE.IDENTITY, initial: "I", label: "IDENTITY", question: "Is it a vector?" }),
  Object.freeze({ gate: ADMISSION_GATE.DATA_PRESENCE, initial: "D", label: "DATA PRESENCE", question: "Is a component record provided?" }),
  Object.freeze({ gate: ADMISSION_GATE.COMPLETENESS, initial: "C", label: "COMPLETENESS", question: "Are all required components present?" }),
  Object.freeze({ gate: ADMISSION_GATE.REPRESENTATION, initial: "R", label: "REPRESENTATION", question: "Can geometry be drawn?" }),
  Object.freeze({ gate: ADMISSION_GATE.DERIVED_OPERATION, initial: "O", label: "DERIVED OPERATION", question: "Can metric-dependent quantities be computed?" }),
]);

export const VECTOR_STYLE = Object.freeze({
  axis: Object.freeze(["#ef4444", "#22c55e", "#3b82f6"]),
  arrow: "#2563eb",
  tail: "#9ca3af",
  head: "#7c3aed",
  passed: "#2563eb",
  stopped: "#dc2626",
  pending: "#9ca3af",
  label: "#3f3f46",
  heading: "#6d28d9",
});

// ---------------------------------------------------------------------------
// The gate strip
// ---------------------------------------------------------------------------

/**
 * Where the reading got to, as five marks.
 *
 * The position of the stopped gate carries the whole message, and the colour
 * repeats it. That redundancy is deliberate: a reader who cannot separate red
 * from blue still has the position, and a figure printed in grey still says
 * which gate it is. Colour is never the only carrier of a fact here.
 */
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

export function drawGateStrip(ctx, model, { x = 8, y = 16, step = 34, radius = 7 } = {}) {
  const drawn = [];
  ctx.save();
  ctx.textAlign = "center";
  for (const [i, mark] of model.marks.entries()) {
    const cx = x + radius + i * step;
    const colour = mark.state === "STOPPED" ? VECTOR_STYLE.stopped : mark.state === "PASSED" ? VECTOR_STYLE.passed : VECTOR_STYLE.pending;
    if (i > 0) {
      ctx.strokeStyle = VECTOR_STYLE.pending;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - step + radius + 2, y); ctx.lineTo(cx - radius - 2, y); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = colour; ctx.fill();
    // The initial inside the mark, so the strip survives being printed grey.
    ctx.fillStyle = "#ffffff";
    ctx.font = "600 9px ui-monospace, monospace";
    ctx.fillText(mark.initial, cx, y + 3);
    ctx.fillStyle = VECTOR_STYLE.label;
    ctx.font = "7px ui-monospace, monospace";
    ctx.fillText(mark.label.split(" ")[0], cx, y + radius + 9);
    drawn.push(`${mark.initial}:${mark.state}`);
  }
  ctx.restore();
  return Object.freeze(drawn);
}

// ---------------------------------------------------------------------------
// The evidence token — what a refusal shows instead of geometry
// ---------------------------------------------------------------------------

/**
 * The source's evidence, in the shape the evidence has actually earned.
 *
 * A tuple nobody has called a vector is one undivided record: splitting it into
 * four slots would draw a four-component record, which is the very claim the
 * refusal exists to withhold. Slots become legitimate only once an identity
 * admits the schema, and an absent record is an empty set rather than a row of
 * blanks — blanks would imply slots that were never established either.
 */
export function evidenceToken(refusal) {
  if (refusal.gate === ADMISSION_GATE.IDENTITY) {
    return Object.freeze({
      form: "SOURCE_RECORD",
      text: `( ${(refusal.sourceRecord || []).join(", ")} )`,
      note: "values present · the schema “four-component vector” has not been admitted",
    });
  }
  if (refusal.gate === ADMISSION_GATE.DATA_PRESENCE) {
    return Object.freeze({ form: "EMPTY_SET", text: "∅", note: "no component record is provided" });
  }
  if (refusal.gate === ADMISSION_GATE.COMPLETENESS) {
    return Object.freeze({
      form: "COMPONENT_SLOTS",
      // Slots are drawn here and only here: the source established the schema.
      slots: Object.freeze((refusal.slots || []).map((s) => Object.freeze({ symbol: s.symbol, text: s.present ? String(s.value) : "?", present: s.present }))),
      note: "the component record is incomplete",
    });
  }
  return Object.freeze({ form: "NONE", text: null, note: null });
}

export function drawEvidenceToken(ctx, token, { cx = 0, cy = 0 } = {}) {
  const drawn = [];
  ctx.save();
  ctx.textAlign = "center";
  ctx.font = "12px ui-monospace, monospace";
  ctx.strokeStyle = "#cbd5e1";
  ctx.fillStyle = VECTOR_STYLE.label;
  if (token.form === "COMPONENT_SLOTS") {
    const w = 26, gap = 4;
    const total = token.slots.length * w + (token.slots.length - 1) * gap;
    let x = cx - total / 2;
    for (const slot of token.slots) {
      ctx.save();
      // A missing slot is dashed: it is a place the schema promised and the
      // source did not fill, which is not the same as a value of nothing.
      if (!slot.present) ctx.setLineDash([3, 2]);
      ctx.strokeRect(x, cy - 11, w, 22);
      ctx.restore();
      ctx.fillStyle = slot.present ? VECTOR_STYLE.label : VECTOR_STYLE.stopped;
      ctx.fillText(slot.text, x + w / 2, cy + 4);
      drawn.push(slot.text);
      x += w + gap;
    }
  } else if (token.text) {
    const w = Math.max(60, token.text.length * 8 + 20);
    ctx.strokeRect(cx - w / 2, cy - 13, w, 26);
    ctx.fillText(token.text, cx, cy + 4);
    drawn.push(token.text);
  }
  ctx.restore();
  return Object.freeze(drawn);
}

// ---------------------------------------------------------------------------
// The vector itself
// ---------------------------------------------------------------------------

/**
 * The arrow, from the tail the picture is entitled to use.
 *
 * Its length on screen is a display scale and nothing else. Where a metric
 * exists its quantity is reported beside the picture; it never reaches the
 * geometry, because g(V,V) may be negative or zero and an arrow cannot be.
 */
export function projectedArrow(vector, projection, cam, view) {
  if (!vector || vector.status !== VECTOR_4D_STATUS.VECTOR_VALID) return null;
  const shows = projection.shows;
  const comps = shows.map((i) => vector.values[i - 1]);
  const tail = vector.vectorKind === VECTOR_KIND.SOURCE_ANCHORED
    ? shows.map((i) => vector.tail[i - 1])
    : [0, 0, 0];
  const head = tail.map((t, i) => t + comps[i]);
  // Fitted so the arrow sits inside the frame. Scaling for visibility is a
  // rendering decision and changes nothing about the source.
  const reach = Math.max(1, ...head.map(Math.abs), ...tail.map(Math.abs));
  const k = 1 / reach;
  const at = (p) => project3(p.map((v) => v * k), cam, view.cx, view.cy, view.scale);
  return Object.freeze({
    kind: "PROJECTED_ARROW_4D",
    components3: Object.freeze(comps),
    tail3: Object.freeze(tail),
    head3: Object.freeze(head),
    tailAt: at(tail),
    headAt: at(head),
    anchorProvenance: vector.vectorKind === VECTOR_KIND.SOURCE_ANCHORED ? "SOURCE_STATED" : "PCS_REPRESENTATION",
    displayScale: k,
  });
}

export function drawArrow(ctx, arrow, style = VECTOR_STYLE) {
  if (!arrow) return false;
  const { tailAt: a, headAt: b } = arrow;
  ctx.save();
  ctx.strokeStyle = style.arrow;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  // The head carries orientation and nothing else — not motion, not velocity.
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const size = 9;
  ctx.fillStyle = style.head;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - size * Math.cos(angle - 0.4), b.y - size * Math.sin(angle - 0.4));
  ctx.lineTo(b.x - size * Math.cos(angle + 0.4), b.y - size * Math.sin(angle + 0.4));
  ctx.closePath(); ctx.fill();
  // The tail is marked, because whose tail it is matters.
  ctx.fillStyle = style.tail;
  ctx.beginPath(); ctx.arc(a.x, a.y, 3.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// The readout
// ---------------------------------------------------------------------------

/**
 * What the viewport must say for the picture to be honest.
 *
 * The source vector and the displayed one are both named, because a reader has
 * to see both to know that one is not the other. The hidden component follows
 * the projection rather than being fixed at q4. The metric line states which
 * of the three cases holds, and the arrow's length is declared a display scale
 * wherever no source norm exists.
 */
export function vectorReadout(vector, projection) {
  const lines = [];
  const sym = vector.symbols;
  lines.push(["SOURCE VECTOR (4D)", `(${sym.join(", ")}) = (${vector.values.map((v, i) => `${v}${vector.units[i] ? ` ${vector.units[i]}` : ""}`).join(", ")})`]);
  lines.push([`DISPLAYED VECTOR (3D)`, `${projection.name}(V) = (${projection.shows.map((i) => vector.values[i - 1]).join(", ")})`]);
  const hidden = projection.hides;
  lines.push(["HIDDEN COMPONENT", `${sym[hidden - 1]} = ${vector.values[hidden - 1]}${vector.units[hidden - 1] ? ` ${vector.units[hidden - 1]}` : ""} · not shown on an axis`]);
  lines.push(["TAIL", vector.vectorKind === VECTOR_KIND.SOURCE_ANCHORED
    ? `(${vector.tail.join(", ")}) · stated by the source`
    : "display anchor · PCS representation · the source does not place it"]);

  if (vector.metricStatus === "CONTRADICTORY") {
    lines.push(["METRIC", "the source contradicts itself · no metric quantity is computed"]);
    lines.push(["NORM", "NOT COMPUTED"]);
  } else if (vector.metric) {
    const q = metricQuantity(vector);
    lines.push(["METRIC", `declared by the source · ${vector.metric.signature}`]);
    lines.push(["METRIC QUANTITY", `g(V,V) = ${q.quantity}`]);
    lines.push(["NORM", q.normAvailable ? String(q.norm) : "no real norm under this signature"]);
  } else {
    lines.push(["METRIC", "NOT ESTABLISHED"]);
    lines.push(["SOURCE NORM", "NOT CLAIMED"]);
  }
  // Said in every case, because a reader reads an arrow's length whether or
  // not the report discusses it.
  lines.push(["ARROW LENGTH", "DISPLAY SCALE ONLY"]);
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
    ctx.fillStyle = VECTOR_STYLE.heading;
    ctx.fillText(heading, x, cursor);
    cursor += step - 2;
    ctx.font = valueFont;
    ctx.fillStyle = VECTOR_STYLE.label;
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
