/**
 * Entry 22 — the renderer.
 *
 * Built after the picture was settled over three rounds, and it carries two
 * debts from that argument.
 *
 * The first is a rule the schematic got wrong twice before getting it right:
 * a projection's display axes are named by whoever owns the projection.
 *
 *     DISPLAY AXIS ≠ SOURCE COORDINATE
 *
 * A coordinate-subset projection's axes *are* source coordinates and are
 * named with them. A data-derived projection's are not, and are never called
 * q₁ q₂ q₃ — the text specification says so in those words. The schematic
 * labelled a PCA plot q₁ q₂ q₃ in the same panel whose caption denied it,
 * and then over-corrected and labelled the subset panels z. Here the names
 * come from the projection, so neither mistake is available.
 *
 * The second is sharper, and it is a place where this renderer is stricter
 * than the agreed picture. The schematic labels a subset projection's axes
 * q1 q2 q3 — the display slots — while its own caption says the selection is
 * (q₂, q₅, q₇). The first display axis of that projection is q₂. Naming it
 * q₁ would quietly rename the source's coordinate to its slot number, so
 * this file names the axes after the coordinates actually selected and the
 * divergence is recorded rather than smoothed.
 *
 * And the thing this entry is for: PCS is allowed to throw information away
 * here, so every view says what it discarded. Loss is drawn as a record and
 * never as a list.
 */

import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  PROJECTION_STATUS, PROJECTION_PROVENANCE, PROJECTION_METHOD,
  GEOMETRIC_CLAIM, WARRANT, INTEGRITY,
  admissionTrace, isRoadmapBoundary, claimWarrant, methodDisclosure,
  injectivityClaim, preimagesAt, representationIntegrity,
} from "./pcs-primitive-nd-projection.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { drawGateStrip, GATE_SEQUENCE };

export const PROJECTION_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  point: "#3f3f46",
  collision: "#1f2937",
  sealed: "#a1a1aa",
  refused: "#dc2626",
  unwarranted: "#b91c1c",
});

/** The strip the other entries draw, built from 22's own trace. */
export function gateStripModel(result) {
  const trace = admissionTrace(result);
  return Object.freeze({
    kind: "GATE_STRIP_ND_PROJECTION",
    stoppedAt: trace.stoppedAt,
    steps: trace.steps,
    passedCount: trace.passedCount,
    level: trace.level,
    attribution: trace.attribution,
    roadmapBoundary: trace.roadmapBoundary,
    // 18, 19 and 20's rule, and the one 22 inherits unchanged.
    sourceObjectStands: trace.sourceObjectStands === true,
  });
}

// ---------------------------------------------------------------------------
// Axis names — the rule the schematic needed three rounds to hold
// ---------------------------------------------------------------------------

export const AXIS_FAMILY = Object.freeze({
  SOURCE_COORDINATE: "SOURCE_COORDINATE",
  PRINCIPAL_COMPONENT: "PRINCIPAL_COMPONENT",
  LATENT: "LATENT",
});

/**
 * What the three drawn axes are called, and whether those names are the
 * source's.
 *
 * A coordinate-subset projection onto (q₂, q₅, q₇) has q₂ as its first
 * display axis — not q₁. Numbering the axes by their slot would rename the
 * source's coordinate, which is the quietest possible way to misrepresent it.
 */
export function axisNames(proj, { coordinateNames = null } = {}) {
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const slots = proj.displaySlots;
  if (proj.traits.dataDerived) {
    const pc = proj.method === PROJECTION_METHOD.PCA;
    return Object.freeze({
      kind: "AXIS_NAMES",
      family: pc ? AXIS_FAMILY.PRINCIPAL_COMPONENT : AXIS_FAMILY.LATENT,
      names: Object.freeze(Array.from({ length: slots }, (_, i) => (pc ? `PC${i + 1}` : `z${i + 1}`))),
      areSourceCoordinates: false,
      note: "data-derived axes · not source coordinates, and not named with them",
    });
  }
  const names = coordinateNames
    || Array.from({ length: proj.sourceDimension }, (_, i) => `q${i + 1}`);
  if (proj.selection) {
    return Object.freeze({
      kind: "AXIS_NAMES",
      family: AXIS_FAMILY.SOURCE_COORDINATE,
      // The coordinates actually selected, in the order they are displayed.
      names: Object.freeze(proj.selection.map((i) => names[i])),
      areSourceCoordinates: true,
      namedBySlot: false,
      note: "the display axes of a coordinate-subset projection are the selected source coordinates",
    });
  }
  // A general linear map mixes coordinates, so no source coordinate is on
  // any axis and none may be named on one.
  return Object.freeze({
    kind: "AXIS_NAMES",
    family: AXIS_FAMILY.LATENT,
    names: Object.freeze(Array.from({ length: slots }, (_, i) => `z${i + 1}`)),
    areSourceCoordinates: false,
    note: "a general linear projection mixes coordinates · no source coordinate lies on any display axis",
  });
}

// ---------------------------------------------------------------------------
// The sealed stage — a refused projection draws nothing inside it
// ---------------------------------------------------------------------------

/**
 * What entry 21 refused and the schematic's panel (A1) draws: a stage with
 * nothing in it.
 *
 *     NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
 *
 * The stage is drawn so that the refusal is visible; it holds no geometry,
 * because the geometry is exactly what was not admitted. An empty stage is
 * not an empty canvas, and neither is a drawing of the thing refused.
 */
export function sealedStage(result) {
  if (!result || result.status !== PROJECTION_STATUS.PROJECTION_REFUSED) return null;
  const boundary = isRoadmapBoundary(result.reason);
  return Object.freeze({
    kind: "SEALED_STAGE",
    sealed: true,
    contents: Object.freeze([]),
    drawsGeometry: false,
    boundary,
    line: boundary
      ? "not this entry's work · a boundary, not an inability"
      : result.detail || "no admitted projection",
  });
}

export function drawSealedStage(ctx, stage, { x = 0, y = 0, w = 64, h = 52 } = {}) {
  if (!stage) return false;
  ctx.save();
  ctx.strokeStyle = PROJECTION_STYLE.sealed;
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.strokeRect(x - w / 2, y - h / 2, w, h);
  ctx.setLineDash([]);
  // Nothing is drawn inside. That is the whole content of the panel.
  ctx.strokeStyle = PROJECTION_STYLE.refused;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(x - 13, y - 11); ctx.lineTo(x + 13, y + 11);
  ctx.moveTo(x + 13, y - 11); ctx.lineTo(x - 13, y + 11);
  ctx.stroke();
  ctx.restore();
  return true;
}

// ---------------------------------------------------------------------------
// Points, and the collision that is the loss becoming visible
// ---------------------------------------------------------------------------

export const POINT_MARK = Object.freeze({
  SINGLE: "SINGLE",
  SHARED: "SHARED",
});

/**
 * One mark per distinct display position, never one per record.
 *
 * Two records at one position are one dot, marked as shared and carrying its
 * multiplicity. Drawing two dots would say the projection separated them,
 * which is the defect the schematic's panel (E) had in its first round:
 * `P(x) = P(y)` written above two points drawn apart.
 */
export function pointMarks(projected) {
  if (!projected || projected.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const byPosition = new Map();
  for (const p of projected.points) {
    const k = p.position.join("|");
    if (!byPosition.has(k)) byPosition.set(k, []);
    byPosition.get(k).push(p);
  }
  const marks = [...byPosition.values()].map((group) => Object.freeze({
    position: group[0].position,
    mark: group.length > 1 ? POINT_MARK.SHARED : POINT_MARK.SINGLE,
    multiplicity: group.length,
    ids: Object.freeze(group.map((p) => p.id)),
    // Never merged, never deduplicated: the identities ride on the mark.
    identitiesKept: true,
  }));
  return Object.freeze({
    kind: "POINT_MARKS",
    marks: Object.freeze(marks),
    markCount: marks.length,
    recordCount: projected.count,
    // The number a reader needs when the two differ.
    recordsExceedMarks: projected.count > marks.length,
  });
}

export function drawPointMarks(ctx, model, project) {
  if (!model) return 0;
  let drawn = 0;
  ctx.save();
  for (const m of model.marks) {
    const [x, y] = project ? project(m.position) : m.position;
    ctx.fillStyle = PROJECTION_STYLE.point;
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
    if (m.mark === POINT_MARK.SHARED) {
      // A ring, not a second dot: the extra records are at this position and
      // not beside it.
      ctx.strokeStyle = PROJECTION_STYLE.collision;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(x, y, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PROJECTION_STYLE.collision;
      ctx.font = "600 9px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`×${m.multiplicity}`, x + 9, y + 3);
    }
    drawn += 1;
  }
  ctx.restore();
  return drawn;
}

/**
 * What a click returns. Never one record, and never silence.
 *
 * A tolerance buys *close in this projection* and the model says so, because
 * a near-collision raises no alarm on its own — which is precisely why the
 * reading has to be constrained in words.
 */
export function clickModel(projected, position, { tolerance = 0 } = {}) {
  const pre = preimagesAt(projected, position, { tolerance });
  if (!pre) return null;
  return Object.freeze({
    kind: "CLICK_RESULT",
    multiplicity: pre.multiplicity,
    ids: Object.freeze(pre.preimages.map((p) => p.id)),
    picksOne: false,
    lines: Object.freeze([
      ["AT THIS POSITION", pre.multiplicity === 0
        ? "no record"
        : pre.multiplicity === 1
          ? "one record"
          : `${pre.multiplicity} records · the answer is the set, not one of them`],
      ...(pre.proximityIsDisplayOnly
        ? [["PROXIMITY", "CLOSE IN THIS PROJECTION · not a statement about source space"]]
        : []),
    ]),
  });
}

// ---------------------------------------------------------------------------
// Clusters — the mark that must not be drawn
// ---------------------------------------------------------------------------

/**
 *     VISIBLE CLUSTER ⇏ SOURCE CLUSTER
 *
 * A hull is a claim about extent and membership. The schematic drew dashed
 * ellipses around a t-SNE plot whose own readout said cluster size and
 * inter-cluster spacing were NOT WARRANTED; the ellipses were removed. So no
 * hull is drawn unless someone has actually claimed a clustering, and whose
 * claim it is rides on the hull.
 */
export function clusterHulls(claim) {
  if (!claim || claim.status !== PROJECTION_STATUS.PROJECTION_VALID || !claim.claimMade) {
    return Object.freeze({
      kind: "CLUSTER_HULLS",
      draw: false,
      hulls: Object.freeze([]),
      line: "no clustering has been claimed · how the projection looks is not a cluster claim",
    });
  }
  return Object.freeze({
    kind: "CLUSTER_HULLS",
    draw: true,
    hulls: Object.freeze(claim.labels ? [...claim.labels] : []),
    claimedBy: claim.provenance,
    asSourceClaim: claim.asSourceClaim === true,
    line: claim.asSourceClaim
      ? "the source's clustering"
      : `PCS's clustering${claim.method ? ` · ${claim.method}` : ""} · not the source's`,
  });
}

// ---------------------------------------------------------------------------
// The readout — where the discarded part lives
// ---------------------------------------------------------------------------

/**
 * The loss summary the text specification asked for in place of a list.
 *
 * Entry 17 wrote its one hidden coordinate into the readout. n − 3 of them
 * cannot be written and would not be read, so this reports how many
 * directions are invisible rather than which values they hold.
 */
export function lossLines(proj) {
  const loss = proj.loss;
  if (!loss || loss.status !== PROJECTION_STATUS.PROJECTION_VALID) {
    return [["LOSS", "NOT STATED · this projection cannot say what it discards"]];
  }
  if (loss.lossCharacterisation === "RANK_AND_KERNEL") {
    return [
      ["DIRECTIONS IN THE SOURCE", `${loss.sourceDimension}`],
      ["DIRECTIONS IN THIS PICTURE", `${loss.rank}${loss.rankDeficient
        ? ` · fewer than the ${loss.displaySlots} the frame suggests (rank P = ${loss.rank})`
        : ` (rank P = ${loss.rank})`}`],
      ["DIRECTIONS NOT SHOWN", `${loss.kernelDimension} of the ${loss.sourceDimension} · not on this picture at all (dim ker P = ${loss.kernelDimension})`],
      ["THE HIDDEN VALUES", "per record, on request · not listed here"],
    ];
  }
  if (loss.lossCharacterisation === "RANK_NOT_RECORDED") {
    return [
      ["DIRECTIONS IN THE SOURCE", `${loss.sourceDimension}`],
      ["DIRECTIONS NOT SHOWN", "there is a number here and PCS did not write it down"],
    ];
  }
  return [
    ["DIRECTIONS IN THE SOURCE", `${loss.sourceDimension}`],
    ["WHAT WAS DISCARDED", loss.disclosed
      ? `${loss.hiddenStructure} · this method has no such number to give`
      : "NOT SAID · this method has no number to give, so it is said in words or it is not said"],
  ];
}

/**
 * The whole readout, with the two axes kept apart.
 *
 * A reader who sees only one of them learns the wrong thing from every row
 * where they disagree, so the attribution line and the integrity line are
 * separate lines and are never merged into a single verdict.
 */
export function projectionReadout(proj, {
  projected = null, integrity = null, coordinateNames = null, clusterClaim = null,
} = {}) {
  const lines = [];
  if (!proj) return Object.freeze([]);

  if (proj.status === PROJECTION_STATUS.PROJECTION_REFUSED) {
    const trace = admissionTrace(proj);
    lines.push(["PROJECTION", "REFUSED"]);
    lines.push(["REASON", proj.detail || proj.reason]);
    lines.push(["THE SOURCE'S PART", trace.roadmapBoundary
      ? "— nothing was refused — · this is the roadmap's division of labour, not the source's doing"
      : trace.attribution]);
    lines.push(["SOURCE OBJECT", trace.sourceObjectStands
      ? "STANDS · the projection was refused, not the object"
      : "not admitted"]);
    lines.push(["PCS'S OWN PART", "nothing to judge yet · PCS has not drawn anything"]);
    return Object.freeze(lines.map((l) => Object.freeze(l)));
  }

  const names = axisNames(proj, { coordinateNames });
  // Both axes are always stated, each able to say that nothing happened on
  // it. An omitted line and an unrecorded one look identical to a reader, and
  // ABSENT ≠ INCOMPLETE is the second gate — so the card may not express
  // "nothing was refused" by leaving the row out. The agreed schematic had
  // this right at H1 and wrote `— no refusal —`; this renderer dropped it.
  lines.push(["THE SOURCE'S PART", "— nothing was refused —"]);
  lines.push(["PROVENANCE", proj.provenance === PROJECTION_PROVENANCE.SOURCE_DECLARED
    ? "SOURCE_DECLARED · the source's projection relation, not its geometry"
    : proj.provenance === PROJECTION_PROVENANCE.PCS_SELECTED
      ? "PCS_REPRESENTATION · a choice, and a neutral-looking choice is still a choice"
      : "PCS_DERIVED + PCS_REPRESENTATION · a derived transform and a representation"]);
  lines.push(["METHOD", proj.method]);
  lines.push(["DISPLAY AXES", `${names.names.join(" · ")}${names.areSourceCoordinates
    ? " · source coordinates"
    : " · not source coordinates"}`]);
  lines.push(...lossLines(proj));

  // What may be read off the picture, named so that it can be refused.
  const distance = claimWarrant(proj, GEOMETRIC_CLAIM.GLOBAL_DISTANCE);
  lines.push(["DISTANCE", distance.warrant === WARRANT.BOUNDED
    ? `readable within the stated bound ε = ${distance.epsilon}`
    : "NOT WARRANTED · screen distance is display geometry"]);

  const disclosure = methodDisclosure(proj);
  if (disclosure.highWarning) {
    lines.push(["NOT WARRANTED", disclosure.unwarranted.map((u) => u.claim).join(" · ")]);
    lines.push(["SEED", proj.seed === null ? "NOT RECORDED" : `${proj.seed} · provenance, not a detail`]);
  }

  const hulls = clusterHulls(clusterClaim);
  lines.push(["CLUSTERS", hulls.line]);

  if (projected) {
    const inj = injectivityClaim(projected);
    lines.push(["COLLISIONS", projected.collisions.length === 0
      ? "none among the observed samples"
      : `${projected.collisions.length} shared position(s) · identities kept, nothing merged`]);
    lines.push(["INJECTIVITY", inj.sampleInjective
      ? "on the observed sample set only · nothing follows about unobserved records"
      : "not injective on the observed samples"]);
  }

  // The second axis, on its own line, always.
  const integ = integrity || representationIntegrity(proj, {
    provenanceShown: true, lossShown: proj.loss.disclosed === true, claimsMade: [],
  });
  lines.push(["PCS'S OWN PART", integ.verdict === INTEGRITY.PASS
    ? "PCS said what it did"
    : integ.verdict === INTEGRITY.NOT_APPLICABLE
      ? "nothing to judge yet · PCS has not drawn anything"
      : `PCS did NOT say what it did · ${integ.reasons.join(" · ")} · this is PCS's doing, not the source's`]);
  return Object.freeze(lines.map((l) => Object.freeze(l)));
}

/**
 * The readout, laid out rather than placed at a fixed offset.
 *
 * The fixed 108px gutter and the unwrapped value were both found on the live
 * page and by nothing else: REPRESENTATION INTEGRITY is longer than the
 * gutter, so its verdict was drawn on top of its own label and read
 * "INTEGRPASS", and every value longer than the card ran off the edge. The
 * single most important line in the entry was the one that became
 * unreadable, and a green suite had nothing to say about it.
 *
 * So the gutter is measured from the labels actually present and the values
 * wrap inside the frame. Nothing is truncated: a loss record that ends in an
 * ellipsis is a loss record that did not disclose the loss.
 */
/**
 * `maxY` added 2026-10-12, as a repair under the freezes of 22, 23 and 24.
 *
 * This function had no idea how tall it was allowed to be, so on a 280×200
 * card it grew down into the geometry and its lines were measured running
 * through the axis-end labels — `PC1` through *there is a number here and
 * PCS put it there*, and the same shape at 19, 20 and 21. The value was
 * right and nobody could read it, which this project now has a name for:
 *
 *     CORRECT VALUE + UNREADABLE PRESENTATION ≠ ACCEPTED RESULT
 *
 * When the lines will not fit above `maxY`, the ones that cannot be shown are
 * **counted and said**, never silently dropped — and the two lines naming the
 * source's part and PCS's own part are kept whatever else goes, because a
 * card that drops them expresses "nothing was refused" as a missing row,
 * which is the defect entry 22's walk already paid for.
 */
export function drawReadout(ctx, lines, { x = 8, y = 16, step = 12, width = null, maxY = null } = {}) {
  if (!lines || lines.length === 0) return 0;
  ctx.save();
  ctx.textAlign = "left";

  const measure = (text, font) => {
    ctx.font = font;
    const m = ctx.measureText ? ctx.measureText(String(text)) : null;
    return m && Number.isFinite(m.width) ? m.width : String(text).length * 5.4;
  };
  const labelFont = "600 9px ui-monospace, monospace";
  const valueFont = "9px ui-monospace, monospace";

  // The gutter is as wide as the widest label present, never a constant that
  // a later entry's vocabulary can outgrow.
  const gutter = Math.ceil(Math.max(...lines.map(([label]) => measure(label, labelFont)))) + 10;
  const frame = width ?? (ctx.canvas && ctx.canvas.width ? ctx.canvas.width : 420);

  // When the labels would eat most of the card, the value goes under its
  // label at full width instead of into a sliver beside it. Two columns in
  // 240px is how a value ends up one word per line, or outside the frame.
  const stacked = gutter > frame * 0.4;
  const valueX = stacked ? x + 6 : x + gutter;
  const valueWidth = Math.max(40, frame - valueX - 8);

  // A single token wider than the column has no break in it, so it is broken
  // where it must be rather than allowed off the edge. Nothing is dropped.
  const hardBreak = (word) => {
    const out = [];
    let rest = String(word);
    while (measure(rest, valueFont) > valueWidth && rest.length > 1) {
      let cut = rest.length;
      while (cut > 1 && measure(rest.slice(0, cut), valueFont) > valueWidth) cut -= 1;
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    out.push(rest);
    return out;
  };

  const wrap = (text) => {
    const out = [];
    let line = "";
    for (const w of String(text).split(" ")) {
      const next = line ? `${line} ${w}` : w;
      if (line && measure(next, valueFont) > valueWidth) {
        out.push(line);
        line = "";
        const pieces = hardBreak(w);
        for (let i = 0; i < pieces.length - 1; i += 1) out.push(pieces[i]);
        line = pieces[pieces.length - 1];
      } else if (!line && measure(w, valueFont) > valueWidth) {
        const pieces = hardBreak(w);
        for (let i = 0; i < pieces.length - 1; i += 1) out.push(pieces[i]);
        line = pieces[pieces.length - 1];
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
    return out;
  };

  const heightOf = ([, value]) => (stacked ? step : 0) + wrap(value).length * step;
  const limit = Number.isFinite(maxY) ? maxY : Infinity;

  // A bound that the two undroppable lines were allowed to ignore is not a
  // bound. The first version reserved them unconditionally and then drew them
  // past the floor, where they met the card's own overflow note — a defect I
  // introduced while fixing one, and which the contract's own check caught.
  //
  // So the plan fits strictly inside the limit. The two lines naming the
  // source's part and PCS's own part go in *first*, because they are the ones
  // that must survive; the rest follow while there is room; and whatever did
  // not fit is counted and said, inside the bound, never below it.
  const KEEP = ["THE SOURCE'S PART", "PCS'S OWN PART"];
  let plan = lines;
  if (limit !== Infinity) {
    const budget = limit - y;
    const reserved = lines.filter(([l]) => KEEP.includes(l));
    const others = lines.filter(([l]) => !KEEP.includes(l));
    const totalH = (ls) => ls.reduce((a, l) => a + heightOf(l), 0);

    // Measure the whole plan and drop optional lines until it fits, rather
    // than estimating as we go. The estimate was the bug: the "not shown"
    // line wraps to several rows and was budgeted as one, so a plan that
    // "fit" drew nine pixels past the floor and into the card's own overflow
    // note. Measuring the thing you are about to draw is the rule this whole
    // contract is made of, and I broke it inside the contract.
    const note = (n) => ["NOT SHOWN HERE", `${n} more line(s) · the card is too short, and none of them was discarded`];
    let keptCount = others.length;
    for (;;) {
      const kept = others.slice(0, keptCount);
      const dropped = others.length - keptCount;
      const candidate = dropped > 0 ? [...kept, note(dropped), ...reserved] : [...kept, ...reserved];
      if (totalH(candidate) <= budget || keptCount === 0) { plan = candidate; break; }
      keptCount -= 1;
    }
    // If even the verdict will not fit, take the rows that do — in order, so
    // the source's half is never the one that silently goes.
    if (totalH(plan) > budget) {
      const kept = [];
      let used = 0;
      for (const line of reserved) {
        const h = heightOf(line);
        if (used + h > budget) break;
        kept.push(line); used += h;
      }
      plan = kept;
    }
  }

  let row = y;
  for (const [label, value] of plan) {
    ctx.fillStyle = PROJECTION_STYLE.sealed;
    ctx.font = labelFont;
    ctx.fillText(label, x, row);
    if (stacked) row += step;
    ctx.fillStyle = PROJECTION_STYLE.point;
    ctx.font = valueFont;
    for (const piece of wrap(value)) {
      ctx.fillText(piece, valueX, row);
      row += step;
    }
  }
  ctx.restore();
  return row - y;
}

/**
 * The four lines a card keeps when it cannot keep them all.
 *
 * Not the first four of the full readout, and not a clipped version of it: a
 * readout cut off at the frame's edge loses whichever line happened to be
 * last, and here the last line is the integrity verdict. These are the four
 * the entry cannot be read without — who owns the projection, what the axes
 * are, what was discarded, and whether PCS described itself honestly.
 */
export const ESSENTIAL_LINES = Object.freeze([
  // Both halves of the pair are essential, including the half that says
  // nothing happened on it: a compact card that kept only the failing axis
  // would be back to expressing "no refusal" as a missing row.
  "THE SOURCE'S PART", "PCS'S OWN PART",
  "PROVENANCE", "DISPLAY AXES", "DIRECTIONS NOT SHOWN", "WHAT WAS DISCARDED",
  "PROJECTION", "REASON",
]);

export function compactReadout(lines) {
  if (!lines) return Object.freeze([]);
  const keep = lines.filter(([label]) => ESSENTIAL_LINES.includes(label));
  return Object.freeze(keep.length > 0 ? keep : lines.slice(0, 3));
}

/**
 * How tall a readout would be, so a card can choose the full one or the
 * essential one rather than discovering the answer by drawing off its edge.
 */
export function readoutHeight(ctx, lines, options = {}) {
  const probe = {
    save() {}, restore() {},
    measureText: ctx && ctx.measureText ? ctx.measureText.bind(ctx) : undefined,
    fillText() {},
    canvas: ctx && ctx.canvas ? ctx.canvas : { width: 420 },
    set font(v) { if (ctx) ctx.font = v; },
    get font() { return ctx ? ctx.font : ""; },
    set fillStyle(v) {}, set textAlign(v) {},
  };
  return drawReadout(probe, lines, options);
}
