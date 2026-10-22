/**
 * Entry 21 — the renderer.
 *
 * Built after the picture was settled over two rounds. This one differs in
 * kind from 17 to 20: its primary view is the representation record, not
 * projected geometry, because a set of n coordinates has no geometry to show
 * until entry 22 projects it.
 *
 *     NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
 *
 * That sentence is carried here deliberately. The agreed schematic lost its
 * negation in a regeneration — "No nD object is projected into 3D geometry"
 * became "NonD object is projected into 3D geometry" — and the defect was
 * registered rather than redrawn, on the condition that the renderer state
 * the rule correctly. This file is where that debt is paid.
 *
 * It is not a second visual language. The readout has been part of every
 * entry since 17; 21 enlarges it to the whole frame and lets the geometry
 * shrink to nothing, because nothing is what the evidence supports.
 */

import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { textRect, overlapArea } from "./pcs-card-layout.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { wrapToWidth, valueColumn } from "./pcs-readout-wrap.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  ND_STATUS, VERIFICATION, STRUCTURE_KIND, INDEX_POSITION, OBJECT_TYPE,
  DIMENSION_SOURCE, admissionTrace, isRoadmapBoundary, projectionRequest,
} from "./pcs-primitive-nd-coordinates.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { drawGateStrip, GATE_SEQUENCE };

export const ND_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  record: "#3f3f46",
  missing: "#a1a1aa",
  contradiction: "#dc2626",
  unverified: "#71717a",
});

/** The strip entry 18 draws, built from entry 21's own trace. */
export function gateStripModel(result) {
  const trace = admissionTrace(result);
  return Object.freeze({
    kind: "GATE_STRIP_ND",
    stoppedAt: trace.stoppedAt,
    // 21 passes REPRESENTATION as a record. "Nothing was drawn" is not the
    // same as "nothing was admitted", and this entry is where that stops
    // being a subtlety.
    recordAdmitted: trace.recordAdmitted,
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
 * How a claim and its check are shown together.
 *
 * Three states, three marks, and the two that are most often conflated are
 * the ones kept furthest apart: a source that is wrong, and a check that
 * could not be run.
 */
export const CLAIM_MARK = Object.freeze({
  ADMITTED: "ADMITTED",
  CONTRADICTED: "CONTRADICTED",
  UNVERIFIABLE: "UNVERIFIABLE",
});

export function claimMarkOf(b) {
  if (!b || b.structureKind !== STRUCTURE_KIND.BASIS) return null;
  if (b.verification === VERIFICATION.CONTRADICTED) return CLAIM_MARK.CONTRADICTED;
  if (b.verification === VERIFICATION.VERIFIED) return CLAIM_MARK.ADMITTED;
  return CLAIM_MARK.UNVERIFIABLE;
}

/**
 * The basis vectors as the evidence actually supports drawing them.
 *
 * Verified and independent: solid strokes in their stated directions.
 * Contradicted by dependence: solid strokes, collinear — because that is what
 *   the determinant says, and a picture that drew them apart would call a
 *   dependent pair independent, which is the defect the schematic had.
 * Unverifiable: dashed strokes with a question mark, because PCS does not
 *   know where they point.
 */
export function basisSketch(b) {
  const mark = claimMarkOf(b);
  if (!mark) return null;
  if (mark === CLAIM_MARK.UNVERIFIABLE) {
    return Object.freeze({
      kind: "BASIS_SKETCH", mark, stroke: "DASHED", collinear: null, queried: true,
      note: "the directions are unknown: the source stated a basis and supplied no components",
    });
  }
  const collinear = mark === CLAIM_MARK.CONTRADICTED
    && b.contradiction === "BASIS_LINEARLY_DEPENDENT";
  return Object.freeze({
    kind: "BASIS_SKETCH", mark, stroke: "SOLID",
    // Drawn collinear when dependent. The evidence admits this distinction,
    // so the picture is obliged to make it rather than delegate it to a label.
    collinear,
    queried: false,
    note: collinear
      ? "drawn collinear because the determinant vanishes; dependence is visible and may not be left to the caption"
      : "independent in the directions the source gave",
  });
}

/**
 * `avoid` and `lane` added 2026-10-13, under the freeze.
 *
 * The query mark was placed at a constant offset from the sketch origin and
 * landed on an axis name — the last 4.2px of the overlap sweep, and the same
 * species as the five hard-coded clamps already taken out of the scene. It is
 * nudged clear of whatever it is told to avoid, inside the lane it is told to
 * stay in, and if there is nowhere clear it stays put: a mark a reader can see
 * beside a name beats one pushed off the card to avoid it.
 */
export function drawBasisSketch(ctx, sketch, { x = 0, y = 0, scale = 36, avoid = [], lane = null } = {}) {
  if (!sketch) return 0;
  ctx.save();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = sketch.mark === CLAIM_MARK.CONTRADICTED ? ND_STYLE.contradiction
    : sketch.mark === CLAIM_MARK.UNVERIFIABLE ? ND_STYLE.unverified : ND_STYLE.record;
  if (sketch.stroke === "DASHED") ctx.setLineDash([3, 3]);
  const dirs = sketch.collinear
    ? [[0.75, -0.3], [1.35, -0.54]]
    : [[0.9, -0.2], [0.35, -0.85]];
  for (const [dx, dy] of dirs) {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + dx * scale, y + dy * scale); ctx.stroke();
  }
  ctx.setLineDash([]);
  if (sketch.queried) {
    ctx.fillStyle = ND_STYLE.unverified;
    const qFont = "11px ui-monospace, monospace";
    ctx.font = qFont;
    const blockers = (Array.isArray(avoid) ? avoid : []).filter(Boolean);
    // The offsets are tried in order and the first clear one wins. The
    // original is first, so nothing moves that did not have to.
    const tries = [[40, -26], [40, -40], [52, -26], [28, -40], [52, -40], [28, -12]];
    let qx = x + 40;
    let qy = y - 26;
    for (const [dx, dy] of tries) {
      const cx = x + dx;
      const cy = y + dy;
      const r = textRect(ctx, "?", qFont, cx, cy);
      const inside = !lane || (r.x0 >= lane.x0 && r.x1 <= lane.x1 && r.y0 >= lane.y0 && r.y1 <= lane.y1);
      if (inside && blockers.every((b) => overlapArea(r, b) === 0)) { qx = cx; qy = cy; break; }
    }
    ctx.font = qFont;
    ctx.fillText("?", qx, qy);
  }
  ctx.restore();
  return dirs.length;
}

/**
 * The record, which is this entry's picture.
 *
 * Every line is something the source either established or did not. A field
 * that is UNKNOWN says UNKNOWN rather than being omitted, because an absent
 * line reads as a settled nothing.
 */
export function representationReadout(structure, { basis: b = null, chart: ch = null, object = null } = {}) {
  const lines = [];

  if (structure && structure.status === ND_STATUS.ND_VALID && structure.structureKind === STRUCTURE_KIND.COORDINATES) {
    const dim = structure.dimension;
    lines.push(["DIMENSION", dim
      ? `n = ${dim.n} · ${dim.from === DIMENSION_SOURCE.STATED ? "stated by the source" : "derived, not counted"}`
      : "UNKNOWN · the numbers were counted and that is not a derivation"]);
    lines.push(["COORDINATES", structure.symbols.join(", ")]);
    lines.push(["ROLES", structure.roles.join(" · ")]);
    lines.push(["UNITS", structure.units.every((u) => u === null) ? "NOT STATED" : structure.units.map((u) => u ?? "—").join(" · ")]);
    lines.push(["SYSTEM", structure.systemName
      ? `${structure.systemName}${structure.conventionStated ? "" : " · convention NOT STATED"}`
      : "NOT NAMED"]);
    lines.push(["INDEX POSITION", structure.indexPosition === INDEX_POSITION.UNSPECIFIED
      ? "UNSPECIFIED"
      : `${structure.indexPosition} · recorded, not exercised`]);
    lines.push(["OBJECT TYPE", structure.objectType === OBJECT_TYPE.UNKNOWN ? "UNKNOWN" : structure.objectType]);
  }

  if (b && b.status === ND_STATUS.ND_VALID) {
    lines.push(["BASIS CLAIM", "stated by the source"]);
    lines.push(["WHAT PCS CHECKED", b.verification === VERIFICATION.VERIFIED
      ? "independent and spanning"
      : b.verification === VERIFICATION.CONTRADICTED
        ? `${b.verificationNote} · the claim is kept beside the contradiction`
        : `${b.verificationNote} · PCS could not check, which is not the source's failing`]);
    lines.push(["ORTHONORMAL", "NOT CLAIMED · a basis is not an orthonormal basis"]);
  } else {
    lines.push(["BASIS", "NOT STATED · coordinates without a basis are an ordinary state"]);
  }

  if (ch) {
    lines.push(["CHART", ch.name ? ch.name : "unnamed"]);
    lines.push(["CHART DOMAIN", ch.domainStated ? ch.domainDescription : "NOT STATED · global coverage is not assumed"]);
    if (ch.singularSet.length) {
      lines.push(["COORDINATE SINGULARITY", `${ch.singularSet.length} stated position${ch.singularSet.length === 1 ? "" : "s"} · the chart fails there and the object does not`]);
    } else if (ch.singularDescriptions && ch.singularDescriptions.length) {
      // Said in the source's own words, and said to be untestable: PCS can
      // repeat where the author said the chart breaks and cannot check a
      // position against a phrase.
      lines.push(["COORDINATE SINGULARITY", `${ch.singularDescriptions.join(", ")} · stated in words · the chart fails there and the object does not`]);
      lines.push(["COULD PCS CHECK IT", "NO · the source names the place in words and gives no coordinates for it"]);
    }
  }

  if (object && object.status === ND_STATUS.ND_VALID) {
    lines.push(["REPRESENTATIONS", `${object.count} of one object · different components are not different objects`]);
  }

  // The debt from the schematic, stated correctly here because the figure
  // lost its negation and was not redrawn.
  lines.push(["PROJECTION", "NO nD-AS-3D GEOMETRY · entry 22 projects; entry 21 records"]);
  lines.push(["THIS IS", "A REPRESENTATION RECORD · not a picture of the object"]);
  return Object.freeze(lines.map((l) => Object.freeze(l)));
}

/**
 * What to show when something asks 21 to draw the object.
 *
 * Deliberate and incapable must not look alike, which was the schematic's
 * hardest panel: a cross through an eye against a question mark. The refusal
 * carries which one it is, so a caller cannot render the wrong glyph.
 */
export function refusalGlyph(result) {
  if (!result || result.status !== ND_STATUS.ND_REFUSED) return null;
  if (isRoadmapBoundary(result.reason)) {
    return Object.freeze({
      glyph: "CROSSED_EYE",
      means: "DELIBERATE",
      line: "entry 21 does not project · this is a boundary, not an inability",
      countsAgainstDictionary: false,
    });
  }
  return Object.freeze({
    glyph: "QUESTION",
    means: "INCAPABLE_OR_UNKNOWN",
    line: result.detail || "no representation",
    countsAgainstDictionary: true,
  });
}

export function drawRefusalGlyph(ctx, g, { x = 0, y = 0 } = {}) {
  if (!g) return false;
  ctx.save();
  ctx.lineWidth = 1.6;
  if (g.glyph === "CROSSED_EYE") {
    ctx.strokeStyle = ND_STYLE.record;
    ctx.beginPath();
    ctx.ellipse(x, y, 11, 6, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = ND_STYLE.contradiction;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 8); ctx.lineTo(x + 12, y + 8);
    ctx.moveTo(x + 12, y - 8); ctx.lineTo(x - 12, y + 8);
    ctx.stroke();
  } else {
    ctx.fillStyle = ND_STYLE.unverified;
    ctx.font = "600 20px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("?", x, y + 7);
  }
  ctx.restore();
  return true;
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
    ctx.fillStyle = ND_STYLE.heading;
    ctx.fillText(heading, x, cursor);
    cursor += step - 2;
    ctx.font = valueFont;
    ctx.fillStyle = ND_STYLE.label;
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
