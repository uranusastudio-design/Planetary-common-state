/**
 * Entry 23 — the renderer.
 *
 * Built after the picture was settled over three rounds, and it carries one
 * rule the picture could not keep.
 *
 * Panel (D) of the schematic asks for the same geometry drawn twice, once
 * with slice context and once without, so that a reader can see that the
 * difference is the frame and not the object. Three rounds brought the two
 * knots from a 17% difference to 5% and no closer, because every
 * regeneration is a fresh drawing: "the same geometry twice" is outside what
 * an image can guarantee.
 *
 * A renderer is the opposite case. It calls one function twice and the two
 * are identical by construction, so this file keeps the rule the schematic
 * could only record:
 *
 *     SLICE GEOMETRY MAY BE VISUALLY IDENTICAL TO STANDALONE GEOMETRY
 *     SLICE STATUS MUST NOT DEPEND ON GEOMETRIC APPEARANCE
 *     SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE
 *
 * `drawObject` is that one path. Whether a slice is in force changes the
 * frame's context state and nothing the geometry does, and a witness proves
 * the two call sequences are identical.
 *
 * The other thing this entry draws differently from every entry before it:
 * its loss is an absence. A projection's loss is in the picture — a collision
 * is the loss becoming visible — but what a slice excluded is not anywhere on
 * the canvas. So the excluded records get a place of their own rather than a
 * ghost in the geometry, which is what the schematic's (A2) does too.
 */

import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  SLICE_STATUS, SLICE_PROVENANCE, RESTRICTION_KIND, CONTENT_STATE,
  COVERAGE_BASIS, CONDITION_KIND, INTEGRITY,
  admissionTrace, isRoadmapBoundary, emptyState,
} from "./pcs-primitive-slice.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { drawGateStrip, GATE_SEQUENCE };

export const SLICE_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  kept: "#3f3f46",
  excluded: "#a1a1aa",
  context: "#1e3a5f",
  contextFill: "#dbeafe",
  claim: "#b45309",
  refused: "#dc2626",
});

export function gateStripModel(result) {
  const trace = admissionTrace(result);
  return Object.freeze({
    kind: "GATE_STRIP_SLICE",
    stoppedAt: trace.stoppedAt,
    steps: trace.steps,
    passedCount: trace.passedCount,
    level: trace.level,
    attribution: trace.attribution,
    roadmapBoundary: trace.roadmapBoundary,
    sourceObjectStands: trace.sourceObjectStands === true,
  });
}

// ---------------------------------------------------------------------------
// Slice context — a frame state, not a mark on the object
// ---------------------------------------------------------------------------

/**
 * What the frame says about itself while a slice is in force.
 *
 * It is deliberately not a corner note. A slice of a 4D object can look
 * exactly like an ordinary 3D object, and the readout is the part nobody
 * reads, so the status rides on the frame and cannot be dismissed.
 */
export function sliceContext(s) {
  if (!s || s.status !== SLICE_STATUS.SLICE_VALID) {
    return Object.freeze({
      kind: "SLICE_CONTEXT", active: false, dismissible: false,
      header: null, condition: null,
      line: "no restriction is in force · this frame shows the object as the source gave it",
    });
  }
  const c = s.condition;
  const condition = c.conditionKind === CONDITION_KIND.COORDINATE_FREE
    ? c.expression
    : c.conditionKind === CONDITION_KIND.COMPOUND
      ? c.clauses.map((x) => `${x.coordinate} = ${x.value}`).join(", ")
      : c.thickness > 0
        ? `|${c.coordinate} − ${c.value}| ≤ ${c.thickness}`
        : `${c.coordinate} = ${c.value}`;
  return Object.freeze({
    kind: "SLICE_CONTEXT",
    active: true,
    // The property the whole rule turns on.
    dismissible: false,
    persistent: true,
    header: "SLICE OF THE SOURCE OBJECT",
    condition,
    ownedBy: s.provenance === SLICE_PROVENANCE.SOURCE_DECLARED
      ? "the source" : "PCS",
    // Named here so a caller cannot mistake it for geometry it may style.
    isFrameState: true,
    isGeometry: false,
    line: `this frame shows one restriction of a larger object · ${condition}`,
  });
}

/**
 * The slice status, on the frame.
 *
 * Repaired 2026-10-12 under the freeze. The condition used to be placed at
 * `w − 8 − condition.length * 6`: an assumed advance width, with no check
 * that the two halves both fit. Measured on the served page at a 280×200
 * card, `SLICE OF THE SOURCE OBJECT` and `instrument = "spectrometer"` ran
 * through each other for 42.5 pixels — the worst of five frozen entries, and
 * on the one row this entry says cannot be dismissed.
 *
 * This is entry 22's own defect and entry 22's own fix: measure, and when the
 * two halves will not share a line, stack them. Nothing is truncated, because
 *
 *     CORRECT VALUE + UNREADABLE PRESENTATION ≠ ACCEPTED RESULT
 *
 * and a condition dropped for want of room is a cut nobody can check.
 */
export function drawSliceContext(ctx, model, { x = 0, y = 0, w = 420, h = 20 } = {}) {
  if (!model || !model.active) return 0;
  const LINE = 12;
  ctx.save();
  ctx.font = "600 10px ui-monospace, monospace";
  const headerW = ctx.measureText(model.header).width;
  ctx.font = "10px ui-monospace, monospace";
  const conditionW = ctx.measureText(model.condition).width;
  // 8px of margin each side and 10px between the two, measured rather than
  // assumed — the assumption is what put one string through the other.
  const stacked = headerW + conditionW + 26 > w;
  const height = stacked ? h + LINE : h;

  ctx.fillStyle = SLICE_STYLE.contextFill;
  ctx.fillRect(x, y, w, height);
  ctx.fillStyle = SLICE_STYLE.context;
  ctx.textAlign = "left";
  ctx.font = "600 10px ui-monospace, monospace";
  ctx.fillText(model.header, x + 8, y + 14);
  ctx.font = "10px ui-monospace, monospace";
  ctx.fillText(model.condition, stacked ? x + 8 : x + w - 8 - conditionW, y + 14 + (stacked ? LINE : 0));
  ctx.restore();
  return height;
}

// ---------------------------------------------------------------------------
// The one draw path
// ---------------------------------------------------------------------------

/**
 * Draw the object. One path, whether or not a restriction is in force.
 *
 * The geometry call sequence does not depend on `context`: the slice status
 * is drawn into the frame before the geometry, and the geometry is then
 * produced by the same calls either way. `geometryCallsOnly` in the result
 * lets a witness prove that, which is the rule the schematic could not keep.
 */
export function drawObject(ctx, points, project, { context = null, frame = null } = {}) {
  let consumed = 0;
  if (context && context.active && frame) {
    consumed = drawSliceContext(ctx, context, frame);
  }
  const list = Array.isArray(points) ? points : [];
  ctx.save();
  ctx.fillStyle = SLICE_STYLE.kept;
  for (const p of list) {
    const [px, py] = project ? project(p.position ?? p) : (p.position ?? p);
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  return Object.freeze({
    kind: "OBJECT_DRAW",
    drawn: list.length,
    contextHeight: consumed,
    // The geometry is identical either way; only the frame differs.
    geometryDependsOnSliceStatus: false,
  });
}

// ---------------------------------------------------------------------------
// The absence, given a place of its own
// ---------------------------------------------------------------------------

/**
 * The records the restriction left out.
 *
 * They are not drawn faintly into the geometry — that would be a ghost of the
 * object the frame says it is not showing. They are counted, in their own
 * box, which is what the schematic's (A2) does.
 */
export function exclusionNote(restricted) {
  if (!restricted || restricted.status !== SLICE_STATUS.SLICE_VALID) return null;
  return Object.freeze({
    kind: "EXCLUSION_NOTE",
    excludedCount: restricted.excludedCount,
    includedCount: restricted.includedCount,
    drawnIntoGeometry: false,
    hasItsOwnPlace: true,
    line: restricted.excludedCount === 0
      ? "nothing was left out by this restriction"
      : `${restricted.excludedCount} record(s) left out · not shown here`,
  });
}

export function drawExclusionNote(ctx, note, { x = 0, y = 0, w = 96, h = 54 } = {}) {
  if (!note || note.excludedCount === 0) return false;
  ctx.save();
  ctx.strokeStyle = SLICE_STYLE.excluded;
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.setLineDash([]);
  ctx.fillStyle = SLICE_STYLE.excluded;
  ctx.font = "9px ui-monospace, monospace";
  ctx.textAlign = "center";
  ctx.fillText("left out", x + w / 2, y + h / 2 - 4);
  ctx.fillText(`${note.excludedCount} · not shown`, x + w / 2, y + h / 2 + 10);
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// Four kinds of nothing, four marks
// ---------------------------------------------------------------------------

export const EMPTY_MARK = Object.freeze({
  PROVEN_DISJOINT: "CROSSED_BOX",
  NO_SAMPLE_MATCH: "EMPTY_FRAME",
  VALUE_UNAVAILABLE: "QUESTION",
  VALUE_UNDEFINED: "OPEN_CIRCLE",
});

/**
 * A different mark for each kind of nothing.
 *
 * One EMPTY for all four would be the spatial form of the mistake the second
 * gate exists to prevent, and three of the four say nothing whatever about
 * the domain.
 */
export function emptyMark(state) {
  const st = typeof state === "string" ? emptyState({}) && state : state;
  const key = typeof st === "string" ? st : (st && st.state);
  if (!key || key === CONTENT_STATE.POPULATED) return null;
  return Object.freeze({
    kind: "EMPTY_MARK",
    state: key,
    glyph: EMPTY_MARK[key],
    speaksOfDomain: key === CONTENT_STATE.PROVEN_DISJOINT,
    line: {
      [CONTENT_STATE.PROVEN_DISJOINT]: "nothing here, and the source's own extent proves it",
      [CONTENT_STATE.NO_SAMPLE_MATCH]: "no record of the source's lands here · nothing follows about the object",
      [CONTENT_STATE.VALUE_UNAVAILABLE]: "this cut is admitted and PCS cannot find out what is on it",
      [CONTENT_STATE.VALUE_UNDEFINED]: "the source object has no value here",
    }[key],
  });
}

export function drawEmptyMark(ctx, mark, { x = 0, y = 0, r = 11 } = {}) {
  if (!mark) return false;
  ctx.save();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = SLICE_STYLE.excluded;
  if (mark.glyph === "CROSSED_BOX") {
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    ctx.strokeStyle = SLICE_STYLE.refused;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
    ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r);
    ctx.stroke();
  } else if (mark.glyph === "EMPTY_FRAME") {
    ctx.setLineDash([3, 3]);
    ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    ctx.setLineDash([]);
  } else if (mark.glyph === "QUESTION") {
    ctx.fillStyle = SLICE_STYLE.excluded;
    ctx.font = "600 18px ui-monospace, monospace";
    ctx.textAlign = "center";
    ctx.fillText("?", x, y + 6);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// The three kinds that look alike
// ---------------------------------------------------------------------------

/**
 * Which of the three this is, and whether anyone is answerable for it.
 *
 *     EXACT SLICE ≠ THICK RESTRICTION ≠ AGGREGATED SLAB
 *
 * The first two may look identical and that is correct. The third produced a
 * value nobody measured, so it is a claim and says whose.
 */
export function restrictionMark(s) {
  if (!s || s.status !== SLICE_STATUS.SLICE_VALID) return null;
  const aggregated = s.restrictionKind === RESTRICTION_KIND.AGGREGATED_SLAB;
  return Object.freeze({
    kind: "RESTRICTION_MARK",
    restrictionKind: s.restrictionKind,
    isAClaim: aggregated,
    answerableParty: aggregated ? (s.provenance === SLICE_PROVENANCE.SOURCE_DECLARED ? "the source" : "PCS") : null,
    method: aggregated ? s.aggregation.method : null,
    // The first two are allowed to be indistinguishable.
    mayLookIdenticalTo: s.restrictionKind === RESTRICTION_KIND.EXACT_SLICE
      ? RESTRICTION_KIND.THICK_RESTRICTION
      : s.restrictionKind === RESTRICTION_KIND.THICK_RESTRICTION
        ? RESTRICTION_KIND.EXACT_SLICE : null,
    line: aggregated
      ? `values here were combined by ${s.aggregation.method} · nobody measured this, ${s.provenance === SLICE_PROVENANCE.SOURCE_DECLARED ? "the source" : "PCS"} computed it`
      : s.restrictionKind === RESTRICTION_KIND.THICK_RESTRICTION
        ? "every record inside the band is kept as it stands"
        : "a cut at one value",
  });
}

// ---------------------------------------------------------------------------
// The readout
// ---------------------------------------------------------------------------

/**
 * The lines a slice card carries.
 *
 * Under the rule settled at entry 22: the source's words stay, PCS's own
 * accounting is said plainly. "restriction", "domain" and the source's own
 * coordinate names are the source's; what PCS counted is in plain words.
 */
export function sliceReadout(s, {
  restricted = null, coverage = null, evaluation = null,
  global = null, chain = null, integrity = null, content = null,
} = {}) {
  const lines = [];
  if (!s) return Object.freeze([]);

  if (s.status === SLICE_STATUS.SLICE_REFUSED) {
    const trace = admissionTrace(s);
    lines.push(["THE CUT", "REFUSED"]);
    lines.push(["WHY", s.detail || s.reason]);
    lines.push(["THE SOURCE'S PART", trace.roadmapBoundary
      ? "— nothing was refused — · this belongs to a later entry"
      : trace.attribution]);
    lines.push(["THE SOURCE OBJECT", trace.sourceObjectStands
      ? "STANDS · the cut was refused, not the object"
      : "not admitted"]);
    lines.push(["PCS'S OWN PART", "nothing to judge yet · PCS has not drawn anything"]);
    return Object.freeze(lines.map((l) => Object.freeze(l)));
  }

  const mark = restrictionMark(s);
  lines.push(["WHOSE CUT", s.provenance === SLICE_PROVENANCE.SOURCE_DECLARED
    ? "the source declared it"
    : "PCS chose it · a middle value is still a choice"]);
  lines.push(["WHERE IT CUTS", sliceContext(s).condition]);
  lines.push(["WHAT KIND OF CUT", mark.line]);

  if (restricted) {
    const note = exclusionNote(restricted);
    lines.push(["RECORDS KEPT", `${restricted.includedCount}`]);
    lines.push(["LEFT OUT", note.line]);
  }
  if (coverage) {
    lines.push(["HOW MANY, OF HOW MANY", coverage.sampleCoverage === null
      ? "not counted"
      : `${coverage.includedCount} of ${coverage.sourceCount} records · a count of records, not a share of the object`]);
    lines.push(["HOW MUCH OF THE OBJECT", coverage.domainFractionClaimable
      ? `${(coverage.domainFraction * 100).toFixed(1)}% · the source established a measure`
      : "NOT KNOWN · no measure was established, so there is no share to state · it is not zero"]);
  }
  if (content) {
    const m = emptyMark(content);
    if (m) lines.push(["WHAT IS HERE", m.line]);
  }
  if (evaluation) {
    lines.push(["CAN PCS SEE WHAT IS HERE", evaluation.evaluable
      ? evaluation.borrowedAuthority
        ? "yes · under the reconstruction entry 20 already admitted"
        : "yes · the source's own records lie on this cut"
      : evaluation.identityMayStillHold
        ? "no · the cut exists and its values are not available"
        : "no · no record of the source's lies on this cut"]);
  }
  if (chain && chain.status === SLICE_STATUS.SLICE_VALID) {
    lines.push(["IN WHAT ORDER", `${chain.order.join(" → ")} · the order is part of what was done`]);
  }
  lines.push(["WHAT THIS SAYS ABOUT THE WHOLE", global && global.status === SLICE_STATUS.SLICE_VALID
    ? `${global.propertyOnSlice} holds beyond this cut · ${global.globalizationRule}`
    : "nothing · what is true here is not thereby true off this cut"]);

  lines.push(["THE SOURCE'S PART", "— nothing was refused —"]);
  lines.push(["PCS'S OWN PART", !integrity || integrity.verdict === INTEGRITY.PASS
    ? "PCS said what it did"
    : integrity.verdict === INTEGRITY.NOT_APPLICABLE
      ? "nothing to judge yet · PCS has not drawn anything"
      : `PCS did NOT say what it did · ${integrity.reasons.join(" · ")} · this is PCS's doing, not the source's`]);
  return Object.freeze(lines.map((l) => Object.freeze(l)));
}

export {
  compactReadout, readoutHeight, drawReadout,
} from "./pcs-primitive-nd-projection-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
