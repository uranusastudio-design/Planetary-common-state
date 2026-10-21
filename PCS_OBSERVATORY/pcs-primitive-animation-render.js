/**
 * Entry 24 — the renderer.
 *
 * Built after the picture was settled over three rounds, and it carries the
 * two rules no version of the picture could keep.
 *
 * The first is the one entry 23 handed over and this entry needs twice as
 * much. Panels (B), (D) and (F2) of the schematic each ask for one frame to
 * appear twice — the same four samples under two rhythms, the same endpoints
 * either side of three transitions, X₁ again at the end of a declared period
 * under the equation X(λ + T) = X(λ). Across two entries and five versions the
 * ink counts came within 3% and the pixels never once agreed, because every
 * regeneration is a fresh drawing.
 *
 * A renderer has the opposite problem, which is to say none: a frame that
 * repeats in a sequence is handed back the *same frozen object*, so the two
 * occurrences are identical by construction and a witness can prove it with
 * `===`. That is not decoration. `duplicateFrames()` and `displayStationary()`
 * both turn on frames being equal rather than merely alike, and a renderer
 * that redrew them would have made the module's own questions unanswerable.
 *
 *     A FRAME THAT REPEATS IS ONE OBJECT, NOT TWO DRAWINGS
 *
 * The second is smaller and stranger. The schematic's panel (C) is headed
 * `Three clocks: λ ≠ t ≠` in v1, v2 and v3 — the τ dropped from the heading of
 * the panel about τ, three times, while the same request fixed a misspelling
 * on the first try. `clockStrip()` builds that heading from the three symbols
 * rather than from a string, so the axiom arrives whole however the picture
 * prints it.
 *
 * And the thing this entry draws that no entry before it had to: the
 * schematic cannot move. `PERCEPTUAL CONTINUITY ≠ SOURCE CONTINUITY` is about
 * what a human visual system does when frames arrive in succession, so the
 * picture had to draw the consequences — a contact sheet and a τ axis beneath
 * it — rather than the phenomenon. The renderer draws the same way, and
 * deliberately so: nothing here animates. A moving demonstration of "looking
 * like movement is not movement" would be the entry arguing against itself.
 */

import { VECTOR_STYLE, drawGateStrip, GATE_SEQUENCE } from "./pcs-primitive-4d-vector-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  ANIMATION_STATUS, ORDER_SOURCE, MAPPING_KIND, OWNER, TRANSITION_KIND,
  LOOP_KIND, SCRUB_RESULT, PARAMETER_ROLE, INTEGRITY,
  clocks, animationProvenance, duplicateFrames, displayStationary,
  admissionTrace, isRoadmapBoundary,
} from "./pcs-primitive-animation.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { drawGateStrip, GATE_SEQUENCE };

export const ANIMATION_STYLE = Object.freeze({
  ...VECTOR_STYLE,
  frame: "#3f3f46",
  frameEdge: "#a1a1aa",
  parameter: "#1d4ed8",
  sourceTime: "#15803d",
  playbackTime: "#b91c1c",
  context: "#1e3a5f",
  contextFill: "#dbeafe",
  claim: "#b45309",
  refused: "#dc2626",
});

export function gateStripModel(result) {
  const trace = admissionTrace(result);
  return Object.freeze({
    kind: "GATE_STRIP_ANIMATION",
    stoppedAt: trace.stoppedAt,
    steps: trace.steps,
    passedCount: trace.passedCount,
    level: trace.level,
    attribution: trace.attribution,
    roadmapBoundary: trace.roadmapBoundary,
  });
}

// ---------------------------------------------------------------------------
// The one object rule
// ---------------------------------------------------------------------------

/**
 * The drawable object for one frame.
 *
 * Interning is the whole point. Two calls with the same frame identity return
 * the same frozen object, so a frame that appears at the start of a period and
 * again at its end is *one* object appearing twice — which is what the picture
 * could never manage and what `duplicateFrames()` needs in order to mean
 * anything.
 *
 * The cache is per-sequence, built by `frameObjects()` below, so that two
 * unrelated animations never share identity by accident.
 */
function frameKey(frame) {
  if (!frame) return "∅";
  if (frame.id !== undefined && frame.id !== null) return `id:${String(frame.id)}`;
  return `shape:${JSON.stringify(frame.appearance ?? frame)}`;
}

export function frameObjects(a) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const cache = new Map();
  const list = a.frames.map((f) => {
    const k = frameKey(f);
    if (!cache.has(k)) {
      cache.set(k, Object.freeze({
        kind: "FRAME_OBJECT",
        key: k,
        id: f.id ?? null,
        marks: Object.freeze([...(f.marks ?? f.points ?? [])]),
        // Said on the object, because the claim is about this object and not
        // about the sequence it happens to sit in.
        reusedNotRedrawn: true,
      }));
    }
    return cache.get(k);
  });
  return Object.freeze({
    kind: "FRAME_OBJECTS",
    objects: Object.freeze(list),
    distinct: cache.size,
    count: list.length,
    // The two occurrences of a repeated frame are the same object. A witness
    // asserts `objects[0] === objects[n-1]`, which an image cannot be asked.
    repeatsAreOneObject: true,
  });
}

/**
 * Draw the strip. One path, whichever rhythm the mapping asks for.
 *
 * The geometry call sequence does not depend on the mapping: the frames are
 * drawn by the same calls either way and only their *positions* differ, which
 * is the drawing of
 *
 *     A(τ) = V(λ(τ))
 *
 * and the reason panel (B) can show one set of samples under two rhythms at
 * all. `geometryDependsOnMapping` lets a witness prove it.
 */
export function drawFrameStrip(ctx, objects, positions, { x = 0, y = 0, w = 44, h = 56 } = {}) {
  const list = objects && objects.objects ? objects.objects : [];
  const at = Array.isArray(positions) ? positions : list.map((_, i) => i * (w + 8));
  ctx.save();
  list.forEach((obj, i) => {
    const fx = x + (at[i] ?? i * (w + 8));
    ctx.strokeStyle = ANIMATION_STYLE.frameEdge;
    ctx.lineWidth = 1;
    ctx.strokeRect(fx, y, w, h);
    ctx.fillStyle = ANIMATION_STYLE.frame;
    for (const m of obj.marks) {
      const [mx, my] = Array.isArray(m) ? m : [m.x ?? 0, m.y ?? 0];
      ctx.beginPath();
      ctx.arc(fx + mx, y + my, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
  return Object.freeze({
    kind: "FRAME_STRIP_DRAW",
    drawn: list.length,
    distinctObjects: objects ? objects.distinct : 0,
    geometryDependsOnMapping: false,
  });
}

/**
 * The contact sheet for a declaration — frames counted but not handed over.
 *
 * A paper that says it animated forty snapshots over temperature has not
 * thereby given PCS forty display states. The sheet draws forty *slots*, so
 * that the count and the rhythm are visible and no slot pretends to hold a
 * state nobody admitted.
 */
/**
 * Which of a track's offsets can hold a separate box, taken left to right and
 * always keeping the last so the final frame stays where the mapping puts it.
 */
export function slotPicks(offsets, minPitch = 6) {
  const list = Array.isArray(offsets) ? offsets : [];
  if (list.length === 0) return Object.freeze([]);
  const out = [0];
  for (let i = 1; i < list.length - 1; i += 1) {
    if (list[i] - list[out[out.length - 1]] >= minPitch) out.push(i);
  }
  const last = list.length - 1;
  if (last > 0) {
    // The last frame is kept, and whatever it would have crowded is dropped
    // rather than drawn on top of it.
    while (out.length > 0 && list[last] - list[out[out.length - 1]] < minPitch) out.pop();
    out.push(last);
  }
  return Object.freeze(out);
}

export function declaredSlots(a, { width = null, offsets = null, minPitch = 6 } = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  if (Array.isArray(a.frames)) return null;
  const count = a.frameCount;
  // How many slots the strip can hold and still have them be separate boxes.
  //
  // A card 180px wide gives the strip about 80px, and forty slots drawn into
  // 80px are not forty slots — they are one smudge with about seven edges in
  // it, and a reader counts the edges. That is a right number beside a wrong
  // picture, which is the defect entry 22 shipped to a live page and entry 19
  // shipped before it.
  //
  // So the strip draws what it can draw and says what it did not. The module
  // already has the word for this: renderedFrameCount below frameCount is
  // DISPLAY_SUBSAMPLED, which `degenerationOf()` reports.
  // The pick is made from the track's own offsets whenever they are to hand,
  // greedily and from the left, always keeping the last: an index-based guess
  // can round two picks onto one offset, which is how this fix failed its own
  // witness at 320px before the witness was believed.
  const picked = Array.isArray(offsets) && offsets.length === count
    ? slotPicks(offsets, minPitch)
    : null;
  // The indices travel with the record. The first version let the drawer make
  // its own pick with its own pitch, and at 420px the card said twenty slots
  // were drawn while forty were drawn — the count right and the picture
  // wrong, which is the defect this whole mechanism exists to prevent,
  // arriving inside the fix for it.
  const fits = picked ? picked.length
    : Number.isFinite(width) ? Math.max(1, Math.floor(width / minPitch) + 1) : count;
  const rendered = Math.min(count, fits);
  const subsampled = rendered < count;
  return Object.freeze({
    kind: "DECLARED_SLOTS",
    count,
    rendered,
    subsampled,
    indices: picked,
    holdsAdmittedStates: false,
    line: subsampled
      ? `${count} frames declared · ${rendered} slots are drawn because ${count} will not fit here as separate boxes, and the rest are not shown`
      : `${count} frames declared · the slots are empty because no state was admitted here`,
  });
}

export function drawDeclaredSlots(ctx, slots, positions, { x = 0, y = 0, w = 28, h = 36 } = {}) {
  if (!slots) return 0;
  const n = slots.rendered ?? slots.count;
  // One source of truth: the indices the record already chose, never a second
  // pick made here with a different pitch.
  const pick = Array.isArray(positions) && positions.length === slots.count
    ? (slots.indices ? slots.indices.map((i) => positions[i]) : positions)
    : Array.from({ length: n }, (_, i) => i * (w + 6));
  ctx.save();
  ctx.strokeStyle = ANIMATION_STYLE.frameEdge;
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1;
  for (let i = 0; i < pick.length; i += 1) ctx.strokeRect(x + pick[i], y, w, h);
  ctx.setLineDash([]);
  ctx.restore();
  return pick.length;
}

// ---------------------------------------------------------------------------
// Order is a claim — the schematic's (A)
// ---------------------------------------------------------------------------

/**
 * Whether the frames are laid out as a row or scattered.
 *
 * A row is a claim. The schematic's (A1) draws the same three frames with no
 * left-to-right order precisely so that the reader can see the claim being
 * added in (A2), and a renderer that always drew a row would be making the
 * claim on the source's behalf every time.
 */
export function frameLayout(a) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const src = a.order.orderSource;
  const asserted = src === ORDER_SOURCE.SOURCE_STATED || src === ORDER_SOURCE.SOURCE_PARAMETER_VALUES;
  return Object.freeze({
    kind: "FRAME_LAYOUT",
    layout: asserted ? "ROW" : "SCATTER",
    orderSource: src,
    owner: a.order.owner,
    // A row drawn from an order PCS chose is still a row, and says so.
    orderIsPcsOwn: src === ORDER_SOURCE.PCS_CHOSEN,
    line: src === ORDER_SOURCE.SOURCE_STATED
      ? "the source states this order"
      : src === ORDER_SOURCE.SOURCE_PARAMETER_VALUES
        ? "the order follows the parameter values the source gave"
        : "PCS chose this order · the frames are drawn apart because the source ordered nothing",
  });
}

// ---------------------------------------------------------------------------
// The playback track — the schematic's (B)
// ---------------------------------------------------------------------------

/**
 * Where each frame sits on the τ axis, and how far apart the frames are drawn.
 *
 * Both mappings are legal and they are two representations, not one. Uniform
 * frame playback of unevenly spaced samples says the long gap took as long as
 * the short one, so the track states which it is rather than letting the
 * spacing speak for itself.
 */
export function playbackTrack(a, { width = 320 } = {}) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const n = a.frameCount;
  const values = a.parameter.values;
  const proportional = a.mapping.mappingKind === MAPPING_KIND.PARAMETER_PROPORTIONAL
    && Array.isArray(values) && values.length === n && n > 1;
  let offsets;
  if (proportional) {
    const lo = values[0];
    const span = values[n - 1] - lo;
    offsets = span === 0
      ? values.map(() => 0)
      : values.map((v) => ((v - lo) / span) * width);
  } else {
    offsets = Array.from({ length: n }, (_, i) => (n === 1 ? 0 : (i / (n - 1)) * width));
  }
  return Object.freeze({
    kind: "PLAYBACK_TRACK",
    mappingKind: a.mapping.mappingKind,
    owner: a.mapping.owner,
    offsets: Object.freeze(offsets),
    preservesParameterSpacing: proportional,
    // The sentence the picture needed a whole caption for.
    line: proportional
      ? "playback spacing follows the parameter's own spacing"
      : "every frame is shown for the same time, however unevenly the parameter was sampled",
    whose: a.mapping.owner === OWNER.SOURCE_EVIDENCE
      ? "the source states its own rate"
      : a.mapping.owner === OWNER.USER_SELECTED
        ? "a person chose this rate"
        : "PCS chose this rate",
  });
}

// ---------------------------------------------------------------------------
// Three clocks — the schematic's (C)
// ---------------------------------------------------------------------------

/**
 * Three axes, and the heading built from the three symbols.
 *
 * Two things the picture could not keep, kept here. The heading is assembled
 * from `clocks()` rather than written out, so the τ cannot fall off the end of
 * it. And the ticks are placed by value, so λ's own spacing is λ's: a sweep
 * over 0, 5, 20, 100 puts 100 far to the right, and no reader can draw a
 * finger down a column and read a correspondence the heading denies.
 */
export function clockStrip(a, { width = 220 } = {}) {
  const c = clocks(a);
  const valid = a && a.status === ANIMATION_STATUS.ANIMATION_VALID;
  const byValue = (vals) => {
    if (!Array.isArray(vals) || vals.length === 0) return Object.freeze([]);
    if (vals.length === 1) return Object.freeze([0]);
    const lo = vals[0];
    const span = vals[vals.length - 1] - lo;
    return Object.freeze(span === 0 ? vals.map(() => 0) : vals.map((v) => ((v - lo) / span) * width));
  };
  const values = valid ? a.parameter.values : null;
  // The source's parameter and the source's time are one quantity when the
  // source says its parameter is time. Then the middle row is not a second
  // clock, it is the first one again.
  const parameterIsSourceTime = Boolean(valid && a.parameter.isTime);
  const track = valid ? playbackTrack(a, { width }) : null;
  const rows = [
    Object.freeze({
      symbol: c.parameter, role: c.parameterRole, colour: ANIMATION_STYLE.parameter,
      ticks: byValue(values), values: values ? Object.freeze([...values]) : null,
      spacedByValue: true,
    }),
    Object.freeze({
      symbol: "t", role: PARAMETER_ROLE.TIME, colour: ANIMATION_STYLE.sourceTime,
      // Entry 17's rule, on the clock strip: a source time exists only if the
      // source established one. An empty row is the honest drawing of that —
      // and when the parameter *is* that time, the row is dropped rather than
      // drawn as a copy of the row above wearing a different letter.
      ticks: Object.freeze([]),
      values: null,
      established: c.sourceTimeExists,
      sameAsParameter: parameterIsSourceTime,
      spacedByValue: true,
    }),
    Object.freeze({
      symbol: "τ", role: null, colour: ANIMATION_STYLE.playbackTime,
      ticks: track ? track.offsets : Object.freeze([]),
      values: null, spacedByValue: false,
    }),
  ];
  const registered = [];
  for (let i = 0; i < rows.length; i += 1) {
    for (let j = i + 1; j < rows.length; j += 1) {
      const A = rows[i].ticks; const B = rows[j].ticks;
      if (A.length < 2 || A.length !== B.length) continue;
      if (A.every((v, k) => Math.abs(v - B[k]) < 0.5)) registered.push([rows[i].symbol, rows[j].symbol]);
    }
  }
  const shown = parameterIsSourceTime ? [rows[0], rows[2]] : rows;
  return Object.freeze({
    kind: "CLOCK_STRIP",
    shownRows: Object.freeze(shown),
    // Assembled, never written out, so the last symbol cannot be dropped —
    // and assembled from the roles that actually exist, so the first one
    // cannot be written twice.
    //
    // Found on the served page, 2026-10-12, on a card whose source varied its
    // own time: the symbol was "t", the middle slot is always "t", and the
    // heading read `t ≠ t ≠ τ`. Three clocks is the general case, not the
    // only one. When the parameter is the source's time there are two, and
    // saying there are three says t ≠ t, which is false and was on a page.
    //
    // The axiom is that the identities may not be merged, never that the
    // numbers must differ — so the heading states the count it actually has.
    heading: parameterIsSourceTime
      ? `${c.parameter} ≠ ${c.playbackTime}`
      : `${c.parameter} ≠ t ≠ ${c.playbackTime}`,
    parameterIsSourceTime,
    clockCount: parameterIsSourceTime ? 2 : 3,
    symbols: parameterIsSourceTime
      ? Object.freeze([c.parameter, c.playbackTime])
      : Object.freeze([c.parameter, "t", c.playbackTime]),
    rows: Object.freeze(rows),
    // Reported rather than prevented: t and τ landing together is what a
    // one-second-per-frame playback *is*, and saying so is different from
    // letting a reader discover it.
    registeredPairs: Object.freeze(registered.map((p) => Object.freeze(p))),
    line: c.line,
  });
}

// ---------------------------------------------------------------------------
// Transitions — the schematic's (D)
// ---------------------------------------------------------------------------

/**
 * The mark between two frames, and what it is allowed to look like.
 *
 * The endpoints are the same two frame objects in all three cases, which is
 * exactly what panel (D) asked for and could not deliver. Here it is not an
 * achievement, it is the only thing that can happen.
 */
export function transitionMark(t) {
  if (!t || t.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  const k = t.transitionKind;
  return Object.freeze({
    kind: "TRANSITION_MARK",
    transitionKind: k,
    // A hard cut draws nothing between the frames, which is the honest
    // drawing of "nothing is claimed to be there".
    drawsSomethingBetween: k !== TRANSITION_KIND.DISCRETE,
    betweenIsASourceState: k === TRANSITION_KIND.RECONSTRUCTED,
    stroke: k === TRANSITION_KIND.DISCRETE ? "ARROW"
      : k === TRANSITION_KIND.RECONSTRUCTED ? "SOLID_INTERMEDIATE" : "FAINT_BLEND",
    line: k === TRANSITION_KIND.DISCRETE
      ? "a hard change between admitted frames · nothing is shown in between because nothing is claimed to be there"
      : k === TRANSITION_KIND.RECONSTRUCTED
        ? "the state in between comes from a reconstruction rule someone admitted"
        : "a crossfade · it is a display effect and what it puts on the screen is not a state of the source",
  });
}

// ---------------------------------------------------------------------------
// Scrubbing — the schematic's (E)
// ---------------------------------------------------------------------------

export const SCRUB_MARK = Object.freeze({
  [SCRUB_RESULT.ON_A_SAMPLE]: "FILLED",
  [SCRUB_RESULT.SNAPPED]: "FILLED_WITH_ARROW",
  [SCRUB_RESULT.GAP]: "HOLLOW",
  [SCRUB_RESULT.RECONSTRUCTED]: "HOLLOW_WITH_RULE",
});

/**
 * Where the handle landed, and the one case the module refuses to resolve.
 *
 * A scrub that falls exactly between two samples reports the tie and picks
 * neither, and the mark has to carry that: a glyph that snapped to one side
 * would undo the refusal in the only place a reader looks.
 */
export function scrubMark(scrub) {
  if (!scrub || scrub.kind !== "SCRUB") return null;
  const tie = Array.isArray(scrub.equidistantBetween) && scrub.equidistantBetween.length > 1;
  return Object.freeze({
    kind: "SCRUB_MARK",
    result: scrub.result,
    glyph: SCRUB_MARK[scrub.result] ?? "HOLLOW",
    // Drawn at the handle's own position, not at either neighbour's.
    drawnAtRequestedPosition: tie || scrub.result === SCRUB_RESULT.GAP,
    picksOne: tie ? false : scrub.result === SCRUB_RESULT.SNAPPED,
    equidistantBetween: tie ? Object.freeze([...scrub.equidistantBetween]) : null,
    line: scrub.line,
  });
}

// ---------------------------------------------------------------------------
// Loops — the schematic's (F)
// ---------------------------------------------------------------------------

/**
 * The arc back to the start, and whose claim it is.
 *
 * v1 of the schematic separated the two by colour alone — a red arc and a
 * green one — and in greyscale they were the same stroke. The distinction
 * lives in the dash pattern here, so it survives a reader who cannot see
 * colour and a page printed in black.
 */
export function loopArc(a) {
  if (!a || a.status !== ANIMATION_STATUS.ANIMATION_VALID) return null;
  if (a.loop === LOOP_KIND.NONE) {
    return Object.freeze({ kind: "LOOP_ARC", drawn: false, loop: LOOP_KIND.NONE, line: "nothing loops" });
  }
  const source = a.loop === LOOP_KIND.SOURCE_PERIODICITY;
  return Object.freeze({
    kind: "LOOP_ARC",
    drawn: true,
    loop: a.loop,
    // The whole distinction, carried by the stroke rather than the hue.
    dash: source ? null : Object.freeze([5, 4]),
    colour: source ? ANIMATION_STYLE.sourceTime : ANIMATION_STYLE.playbackTime,
    survivesGreyscale: true,
    joinsLastToFirst: source,
    line: source
      ? "the source declares its own periodicity · the arc is evidence"
      : "a replay restarts the frames · it does not join the last to the first, and it says nothing about the source",
  });
}

// ---------------------------------------------------------------------------
// Controls — the schematic's (G)
// ---------------------------------------------------------------------------

/** Four controls, each with the source claim it does not establish. */
export function controlMarks() {
  return Object.freeze([
    Object.freeze({ control: "PAUSE", establishes: null, line: "pause stops playback time · it does not mean the source state is standing still" }),
    Object.freeze({ control: "REVERSE", establishes: null, line: "reverse changes the display order · it does not mean the source ran backwards" }),
    Object.freeze({ control: "PLAY", establishes: null, line: "a play button indicates display evolution · it does not establish time semantics" }),
    Object.freeze({ control: "SPEED", establishes: null, line: "playback speed is a display choice · it does not change the source's rate, duration or dynamics" }),
  ]);
}

// ---------------------------------------------------------------------------
// Composite provenance — the schematic's (H)
// ---------------------------------------------------------------------------

const OWNER_WORDS = Object.freeze({
  [OWNER.SOURCE_EVIDENCE]: "the source's",
  [OWNER.USER_SELECTED]: "a person chose it",
  [OWNER.PCS_REPRESENTATION]: "PCS's own representation",
  [OWNER.PCS_DERIVED]: "PCS computed it",
});

/**
 * Six parts, six owners, and the rule v3 of the schematic had to be told.
 *
 * A column whose owner is not the source may not print a value as though the
 * source established it: the picture's *Parameter role* column carried the
 * chip `SOURCE_SILENT` and the words **λ = temperature** directly beneath, so
 * the chip said nobody had said what λ was and the body said what λ was.
 * `valueIsEstablished` is false wherever the owner is not evidence, and the
 * readout prints the value as a label rather than a fact.
 */
export function provenanceStrip(a, opts = {}) {
  const p = animationProvenance(a, opts);
  if (!p) return null;
  const columns = Object.entries(p.parts)
    .filter(([, owner]) => owner !== null)
    .map(([part, owner]) => Object.freeze({
      part,
      owner,
      whose: OWNER_WORDS[owner] ?? owner,
      valueIsEstablished: owner === OWNER.SOURCE_EVIDENCE,
    }));
  return Object.freeze({
    kind: "PROVENANCE_STRIP",
    columns: Object.freeze(columns),
    distinctOwners: p.distinctOwners,
    collapsesToOneOwner: false,
    line: "each part of this animation has its own owner · the whole is a composite claim",
  });
}

// ---------------------------------------------------------------------------
// The readout
// ---------------------------------------------------------------------------

/**
 * The lines an animation card carries.
 *
 * Under the rule settled at entry 22: the source's words stay, PCS's own
 * accounting is said plainly.
 */
export function animationReadout(a, {
  integrity = null, transition: t = null, scrub = null,
  distinctDisplayPositions = null, provenance = {}, slots = null,
} = {}) {
  const lines = [];
  if (!a) return Object.freeze([]);

  if (a.status !== ANIMATION_STATUS.ANIMATION_VALID) {
    const trace = admissionTrace(a);
    lines.push(["THE ANIMATION", "REFUSED"]);
    lines.push(["WHY", a.detail || a.reason]);
    lines.push(["THE SOURCE'S PART", isRoadmapBoundary(a.reason)
      ? "— nothing was refused —"
      : trace.attribution]);
    lines.push(["THE FRAMES", "stand · the playing was refused, not what was drawn"]);
    lines.push(["PCS'S OWN PART", "nothing to judge yet · PCS has not played anything"]);
    return Object.freeze(lines.map((l) => Object.freeze(l)));
  }

  const layout = frameLayout(a);
  const track = playbackTrack(a);
  const strip = clockStrip(a);
  const arc = loopArc(a);
  // A card built from prose carries the three records and no frames: entry 24
  // admits nothing itself, so the binder leaves the sequence unassembled and
  // the readout says so rather than filling the gap.
  const declaration = !Array.isArray(a.frames);
  const dup = declaration ? null : duplicateFrames(a);
  const still = displayStationary({ distinctDisplayPositions, frameCount: a.frameCount });


  lines.push(["WHAT CHANGES BETWEEN FRAMES", a.parameter.role === PARAMETER_ROLE.UNKNOWN
    ? "not established · nobody said what varies"
    : `${a.parameter.symbol ?? "λ"} · ${a.parameter.role.toLowerCase().replace(/_/g, " ")}`]);
  lines.push(["IS THAT A CLOCK", strip.line]);
  lines.push(["WHO PUT THEM IN THIS ORDER", layout.line]);
  lines.push(["HOW FAST IT PLAYS", `${track.line} · ${track.whose}`]);
  if (t) lines.push(["BETWEEN TWO FRAMES", transitionMark(t).line]);
  if (scrub) lines.push(["WHERE THE HANDLE LANDED", scrubMark(scrub).line]);
  lines.push(["GOING BACK TO THE START", arc.line]);
  if (declaration) {
    lines.push(["THE FRAMES THEMSELVES", `${a.frameCount} declared · they are admitted by the entry that draws them, not by this one`]);
    if (slots && slots.subsampled) {
      lines.push(["HOW MANY ARE DRAWN", slots.line]);
    }
  }
  if (dup && dup.groups.length > 0) lines.push(["FRAMES THAT LOOK ALIKE", dup.line]);
  if (still.displayStationary) lines.push(["NOTHING MOVES ON SCREEN", still.line]);
  lines.push(["WHOSE ANIMATION IS THIS", `${provenanceStrip(a, provenance).distinctOwners} different owners · the whole is a composite claim`]);

  lines.push(["THE SOURCE'S PART", "— nothing was refused —"]);
  lines.push(["PCS'S OWN PART", !integrity || integrity.verdict === INTEGRITY.PASS
    ? "PCS said what it did"
    : integrity.verdict === INTEGRITY.NOT_APPLICABLE
      ? "nothing to judge yet · PCS has not played anything"
      : `PCS did NOT say what it did · ${integrity.reasons.join(" · ")} · this is PCS's doing, not the source's`]);
  return Object.freeze(lines.map((l) => Object.freeze(l)));
}

export {
  compactReadout, readoutHeight, drawReadout,
} from "./pcs-primitive-nd-projection-render.js?v=closure-walks-offgraph-v45-ff5c8e6c";
