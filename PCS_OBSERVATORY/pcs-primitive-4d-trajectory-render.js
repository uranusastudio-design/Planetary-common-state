/**
 * Entry 19 — the renderer.
 *
 * Built after the text was sealed, the module written from that text alone,
 * the schematic drawn independently, five rounds of disagreement settled, and
 * Alvin had run the covered-text test himself. Nothing here was designed:
 * every mark is a rule somebody already agreed to, and the comments say which.
 *
 * Three rules govern the file, the third being this entry's own:
 *
 *     NO ADMISSION           → NO DRAW
 *     NO SCHEMA ADMISSION    → NO SCHEMA-SHAPED VISUALIZATION
 *     NO CONTINUITY ADMISSION → NO CONTINUOUS-PATH-SHAPED VISUALIZATION
 *
 * The third is why `pathModel` exists. A source that gives samples has given
 * samples; a stroke drawn through them asserts everything in between. The
 * three strokes below are not styling choices — they are three different
 * claims, and the reader told them apart with the captions covered.
 */

import { project as project3 } from "./pcs-math-renderer-3d.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { wrapToWidth, valueColumn } from "./pcs-readout-wrap.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { PROVENANCE } from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  TRAJECTORY_4D_STATUS, CONTINUITY, DEGENERATION, admissionTrace,
  pathAdmission, orientationAdmission, projectTrajectory,
  degenerationOf, worldlineIdentity, segmentMetricQuantities,
} from "./pcs-primitive-4d-trajectory.js?v=closure-walks-offgraph-v45-ff5c8e6c";

// The strip is drawn by entry 18's `drawGateStrip`, imported rather than
// rebuilt. The schematic drew this panel twice and gave one state two glyphs;
// sharing the one function that chooses glyphs is how that becomes impossible
// rather than merely forbidden.
//
// The *model* is 19's own, because a trace carries its entry's own reasons and
// 18's attribution table cannot classify them. Entry 18 is frozen and is not
// edited to accommodate this.
export { drawGateStrip, GATE_SEQUENCE };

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

export const TRAJECTORY_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  sample: "#52525b",
  sourcePath: "#3f3f46",
  pcsPath: "#a1a1aa",
  adjacency: "#71717a",
  crossing: "#dc2626",
});

/**
 * The three strokes, and what each one claims.
 *
 * SOLID continuous — the source's own curve. Truth layer.
 * DASHED continuous — PCS's interpolation, or an interpolation the source
 *   declared. A whole curve, drawn as an aid.
 * BROKEN — adjacency only: short marks that stop short of both states, so
 *   nothing spans the gap. This is the one the entry exists for.
 *
 * Alvin, with the captions covered, separated the two dashed panels by
 * continuity and the two continuous ones by stroke. Two independent cues, and
 * colour carries none of it.
 */
export const PATH_STROKE = Object.freeze({
  SOLID: "SOLID",
  DASHED: "DASHED",
  BROKEN: "BROKEN",
  NONE: "NONE",
});

/**
 * What stroke this trajectory has earned, and on whose authority.
 *
 * Asks the module rather than deciding here: `pathAdmission` is where the rule
 * lives, and a renderer that re-derived it would be a second opinion nobody
 * asked for.
 */
export function pathModel(trajectory, { pcsInterpolation = null } = {}) {
  const admission = pathAdmission(trajectory, { pcsInterpolation });
  if (!admission.admitted) {
    return Object.freeze({
      kind: "TRAJECTORY_PATH_MODEL",
      stroke: admission.adjacencyAdmitted ? PATH_STROKE.BROKEN : PATH_STROKE.NONE,
      // Adjacency marks are not a path and must not reach across the gap, so
      // they stop short at both ends. The fraction is the whole of the claim:
      // "these two are neighbours", never "it went along here".
      spanFraction: admission.adjacencyAdmitted ? 0.34 : 0,
      layer: admission.adjacencyAdmitted ? "TRUTH" : null,
      provenance: admission.adjacencyAdmitted ? PROVENANCE.SOURCE_STATED : null,
      method: null,
      reason: admission.reason,
      note: admission.note,
    });
  }
  const pcs = admission.pathProvenance === PROVENANCE.PCS_REPRESENTATION;
  return Object.freeze({
    kind: "TRAJECTORY_PATH_MODEL",
    stroke: trajectory.continuity === CONTINUITY.SOURCE_CONTINUOUS ? PATH_STROKE.SOLID : PATH_STROKE.DASHED,
    spanFraction: 1,
    layer: admission.layer,
    provenance: admission.pathProvenance,
    method: admission.method,
    reason: null,
    note: pcs ? "PCS interpolation · not the source's path" : admission.note,
  });
}

/** Every sample projected through the same three coordinates, in screen space. */
export function projectedPolyline(trajectory, projection, cam, view) {
  if (!trajectory || trajectory.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) return null;
  const projected = projectTrajectory(trajectory, projection.shows);
  if (projected.status !== TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) return null;
  const reach = Math.max(1, ...projected.points.flatMap((p) => p.at.map(Math.abs)));
  const k = 1 / reach;
  return Object.freeze({
    kind: "PROJECTED_TRAJECTORY_POLYLINE",
    shows: projection.shows,
    hides: projected.hides,
    displayScale: k,
    points: Object.freeze(projected.points.map((p) => Object.freeze({
      position: p.position,
      hidden: p.hidden,
      at: project3(p.at.map((v) => v * k), cam, view.cx, view.cy, view.scale),
    }))),
  });
}

function setStroke(ctx, model) {
  if (model.stroke === PATH_STROKE.SOLID) { ctx.setLineDash([]); ctx.strokeStyle = TRAJECTORY_STYLE.sourcePath; ctx.lineWidth = 1.8; return; }
  if (model.stroke === PATH_STROKE.DASHED) { ctx.setLineDash([5, 4]); ctx.strokeStyle = TRAJECTORY_STYLE.pcsPath; ctx.lineWidth = 1.4; return; }
  ctx.setLineDash([]); ctx.strokeStyle = TRAJECTORY_STYLE.adjacency; ctx.lineWidth = 1.2;
}

/**
 * The path, or the adjacency marks, or nothing.
 *
 * BROKEN draws two stubs per pair, each leaving the middle of the gap empty.
 * Nothing crosses from one state to the next, because nothing in the source
 * does.
 */
export function drawPath(ctx, polyline, model) {
  if (!polyline || model.stroke === PATH_STROKE.NONE) return 0;
  const pts = polyline.points;
  let drawn = 0;
  ctx.save();
  setStroke(ctx, model);
  if (model.stroke === PATH_STROKE.BROKEN) {
    const f = model.spanFraction;
    for (let i = 0; i + 1 < pts.length; i += 1) {
      const a = pts[i].at; const b = pts[i + 1].at;
      const seg = (from, to) => {
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(from.x + (to.x - from.x) * f, from.y + (to.y - from.y) * f);
        ctx.stroke();
      };
      seg(a, b); seg(b, a);
      drawn += 2;
    }
  } else {
    ctx.beginPath();
    ctx.moveTo(pts[0].at.x, pts[0].at.y);
    for (let i = 1; i < pts.length; i += 1) ctx.lineTo(pts[i].at.x, pts[i].at.y);
    ctx.stroke();
    drawn = pts.length - 1;
  }
  ctx.setLineDash([]);
  ctx.restore();
  return drawn;
}

export function drawSamples(ctx, polyline) {
  if (!polyline) return 0;
  ctx.save();
  ctx.fillStyle = TRAJECTORY_STYLE.sample;
  for (const p of polyline.points) {
    ctx.beginPath(); ctx.arc(p.at.x, p.at.y, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  return polyline.points.length;
}

/**
 * An arrowhead, and only when the source said which way.
 *
 * A line claims adjacency; a head claims progression. The worldline panel in
 * the schematic drew one under a caption that established no direction, Alvin
 * read the claim straight off the picture, and the rule that came back was
 * `WORLDLINE IDENTITY ⇏ PROGRESSION ORIENTATION`. So this asks the module and
 * never the identity.
 */
export function drawOrientation(ctx, polyline, trajectory) {
  const admission = orientationAdmission(trajectory);
  if (!admission.arrowhead || !polyline || polyline.points.length < 2) return 0;
  const pts = polyline.points;
  const a = pts[pts.length - 2].at; const b = pts[pts.length - 1].at;
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const size = 7;
  ctx.save();
  ctx.fillStyle = TRAJECTORY_STYLE.sourcePath;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - size * Math.cos(angle - 0.4), b.y - size * Math.sin(angle - 0.4));
  ctx.lineTo(b.x - size * Math.cos(angle + 0.4), b.y - size * Math.sin(angle + 0.4));
  ctx.closePath(); ctx.fill();
  ctx.restore();
  return 1;
}

/**
 * Where the projection crosses itself although the source states do not meet.
 *
 * A hollow ring, drawn where the crossing already is. Nothing is nudged apart,
 * and the ring is deliberately unlike a sample dot: a filled mark here would
 * read as a state the source never placed.
 */
export function drawCrossings(ctx, trajectory, polyline, { tolerance = 1.5 } = {}) {
  if (!polyline) return Object.freeze([]);
  const marks = [];
  const pts = polyline.points;
  for (let i = 0; i < pts.length; i += 1) {
    for (let j = i + 1; j < pts.length; j += 1) {
      const dx = pts[i].at.x - pts[j].at.x; const dy = pts[i].at.y - pts[j].at.y;
      if (Math.hypot(dx, dy) > tolerance) continue;
      ctx.save();
      ctx.strokeStyle = TRAJECTORY_STYLE.crossing;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(pts[i].at.x, pts[i].at.y, 6, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
      marks.push(Object.freeze({
        positions: Object.freeze([pts[i].position, pts[j].position]),
        hiddenValues: Object.freeze([pts[i].hidden, pts[j].hidden]),
        provenance: PROVENANCE.PCS_REPRESENTATION,
      }));
    }
  }
  return Object.freeze(marks);
}

/**
 * What the geometry cannot say about itself.
 *
 * The readout carries the claims a reader would otherwise guess at: whose path
 * this is, which coordinate is not on an axis, whether a direction was stated,
 * and — the line this entry was built for — whether a projection that looks
 * motionless is a source that stood still.
 */
export function trajectoryReadout(trajectory, projection, { pcsInterpolation = null, polyline = null } = {}) {
  const lines = [];
  const path = pathModel(trajectory, { pcsInterpolation });
  const orientation = orientationAdmission(trajectory);
  const hidden = projection.hides;

  lines.push(["SOURCE TRAJECTORY", `${trajectory.count} stated states · ${trajectory.trajectoryKind.toLowerCase().replace(/_/g, " ")}`]);
  lines.push(["DISPLAYED", `${projection.name}(γ) · ${projection.shows.map((i) => `q${i}`).join(", ")}`]);
  lines.push(["HIDDEN COORDINATE", `q${hidden} · not shown on an axis`]);

  lines.push(["PATH", path.stroke === PATH_STROKE.SOLID
    ? "the source gives a continuous curve"
    : path.stroke === PATH_STROKE.DASHED
      ? `${path.provenance === PROVENANCE.PCS_REPRESENTATION ? "PCS interpolation" : "interpolation declared by the source"}${path.method ? ` · ${path.method}` : ""}`
      : path.stroke === PATH_STROKE.BROKEN
        ? "adjacency only · nothing between the states was stated"
        : "no path · the source establishes no progression"]);

  lines.push(["DIRECTION", orientation.arrowhead
    ? `stated by the source${trajectory.progressionEvidence ? ` · ${trajectory.progressionEvidence}` : ""}`
    : "NOT STATED · adjacency may be known while direction is not"]);

  const w = worldlineIdentity(trajectory);
  if (w.status !== "NOT_CLAIMED") {
    lines.push(["WORLDLINE", w.worldline
      ? `established${w.causalClassification ? "" : " · no metric, so no causal classification"}`
      : "claimed · referent unresolved"]);
  }

  if (trajectory.metric) {
    const seg = segmentMetricQuantities(trajectory);
    if (seg.status === TRAJECTORY_4D_STATUS.TRAJECTORY_VALID) {
      lines.push(["METRIC", `declared by the source · ${seg.signature}`]);
      lines.push(["SEGMENTS", seg.uniformSign
        ? `${seg.segments.length} segments · one sign`
        : `${seg.segments.length} segments · different signs · no single class for the curve`]);
    }
  } else {
    lines.push(["METRIC", "NOT ESTABLISHED"]);
    lines.push(["ARC LENGTH", "NOT CLAIMED"]);
  }

  // The adversarial witness, said out loud whenever it fires: a view that has
  // flattened the whole curve looks exactly like a source that never moved.
  const projected = polyline ? { status: TRAJECTORY_4D_STATUS.TRAJECTORY_VALID, points: polyline.points.map((p) => ({ position: p.position, at: [p.at.x, p.at.y, 0] })) } : null;
  const d = degenerationOf(trajectory, { projected: projected && projectTrajectory(trajectory, projection.shows) });
  if (d.degenerations.includes(DEGENERATION.PROJECTION_FULLY_COLLAPSED)) {
    lines.push(["PROJECTION", `the whole curve lands on one point under ${projection.name}`]);
    lines.push(["THE SOURCE", "did not stand still · it moves in q" + hidden]);
  } else if (d.degenerations.includes(DEGENERATION.CONSTANT_TRAJECTORY)) {
    lines.push(["THE SOURCE", "is constant · every stated state is the same state"]);
  } else if (d.degenerations.includes(DEGENERATION.PROJECTION_LOCALLY_COLLAPSED)) {
    lines.push(["PROJECTION", "two neighbouring states land on one point · the source separates them"]);
  }

  lines.push(["MARK LENGTHS", "DISPLAY SCALE ONLY"]);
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
    ctx.fillStyle = TRAJECTORY_STYLE.heading;
    ctx.fillText(heading, x, cursor);
    cursor += step - 2;
    ctx.font = valueFont;
    ctx.fillStyle = TRAJECTORY_STYLE.label;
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
