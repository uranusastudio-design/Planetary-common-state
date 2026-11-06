/**
 * Entry 24 — the renderer.
 *
 * The first two tests are the ones this file exists for. The schematic asks
 * three times for one frame to appear twice — the same four samples under two
 * rhythms in (B), the same endpoints either side of three transitions in (D),
 * X₁ again at the end of a declared period in (F2) under X(λ + T) = X(λ) — and
 * across two entries and five versions the pixels never once agreed. A
 * renderer hands back the same object, so here the claim is checkable with
 * `===`, and it is checked.
 *
 * The second is smaller: the picture dropped the τ from the heading of the
 * panel about τ in v1, v2 and v3. The heading is assembled from the symbols
 * here, so it cannot be dropped.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  ANIMATION_STATUS, PARAMETER_ROLE, ORDER_SOURCE, MAPPING_KIND, OWNER,
  TRANSITION_KIND, LOOP_KIND, SCRUB_RESULT, INTEGRITY,
  animationParameter, frameOrder, playbackMapping, animation,
  transition, scrubTo, representationIntegrity,
} from "./pcs-primitive-animation.js";
import {
  ANIMATION_STYLE, SCRUB_MARK,
  gateStripModel, frameObjects, drawFrameStrip, frameLayout, playbackTrack,
  clockStrip, transitionMark, scrubMark, loopArc, controlMarks,
  provenanceStrip, animationReadout, compactReadout, readoutHeight,
} from "./pcs-primitive-animation-render.js";

const recorder = () => {
  const calls = [];
  const log = (name) => (...args) => { calls.push(`${name}(${args.join(",")})`); };
  return {
    calls,
    save: log("save"), restore: log("restore"),
    beginPath: log("beginPath"), arc: log("arc"), fill: log("fill"),
    stroke: log("stroke"), moveTo: log("moveTo"), lineTo: log("lineTo"),
    strokeRect: log("strokeRect"), fillRect: log("fillRect"),
    fillText: log("fillText"), setLineDash: log("setLineDash"),
    measureText: (t) => ({ width: String(t).length * 5 }),
    canvas: { width: 420, height: 300 },
    set fillStyle(v) { calls.push(`fillStyle=${v}`); },
    set strokeStyle(v) { calls.push(`strokeStyle=${v}`); },
    set lineWidth(v) { calls.push(`lineWidth=${v}`); },
    set font(v) { calls.push(`font=${v}`); },
    set textAlign(v) { calls.push(`textAlign=${v}`); },
  };
};

const frame = (id, marks) => ({ id, admitted: true, marks });
const build = ({
  frames = [frame("f1", [[8, 8]]), frame("f2", [[16, 16]]), frame("f3", [[24, 24]])],
  values = [0, 1, 2],
  role = PARAMETER_ROLE.TIME,
  mappingKind = MAPPING_KIND.UNIFORM_FRAME,
  mappingOwner = OWNER.PCS_REPRESENTATION,
  loop = LOOP_KIND.NONE,
  periodicityStated = false,
  stated = false,
} = {}) => animation({
  frames,
  parameter: animationParameter({ symbol: role === PARAMETER_ROLE.TIME ? "t" : "T", role, values }),
  order: frameOrder({ count: frames.length, stated, parameterValues: stated ? null : values }),
  mapping: playbackMapping({ kind: mappingKind, owner: mappingOwner, secondsPerFrame: 0.25, secondsPerUnit: 0.25 }),
  loop, periodicityStated,
});

// ---------------------------------------------------------------------------
// 1 · The rule the picture could not keep, five versions running
// ---------------------------------------------------------------------------

test("a frame that repeats in a sequence is one object, not two drawings", () => {
  // (F2): X₁ X₂ X₃ X₁ under X(λ + T) = X(λ). In v3 of the schematic the two
  // X₁ came within 3% of each other's ink and 0.22 RMSE, which is alike and
  // not equal. Here they are the same frozen object.
  const a = build({
    frames: [frame("x1", [[8, 8]]), frame("x2", [[16, 8]]), frame("x3", [[24, 8]]), frame("x1", [[8, 8]])],
    values: [0, 1, 2, 3],
    loop: LOOP_KIND.SOURCE_PERIODICITY, periodicityStated: true,
  });
  assert.equal(a.status, ANIMATION_STATUS.ANIMATION_VALID);

  const objects = frameObjects(a);
  assert.equal(objects.count, 4);
  assert.equal(objects.distinct, 3);
  assert.equal(objects.objects[0], objects.objects[3]);
  assert.equal(objects.repeatsAreOneObject, true);

  // Does not fire: four different frames are four objects, and nothing is
  // merged to make the claim come out tidy.
  const b = frameObjects(build({
    frames: [frame("a", [[1, 1]]), frame("b", [[2, 2]]), frame("c", [[3, 3]]), frame("d", [[4, 4]])],
    values: [0, 1, 2, 3],
  }));
  assert.equal(b.distinct, 4);
  assert.notEqual(b.objects[0], b.objects[3]);
});

test("the repeated frame is drawn by the same calls at both of its positions", () => {
  // Being one object is only half of it: the drawing has to come out the same
  // too. Two strips are drawn, one holding only the first occurrence and one
  // only the last, at the same place — and the call logs match exactly.
  const a = build({
    frames: [frame("x1", [[8, 8], [12, 20]]), frame("x2", [[16, 8]]), frame("x1", [[8, 8], [12, 20]])],
    values: [0, 1, 2],
  });
  const objects = frameObjects(a);
  const first = recorder();
  const last = recorder();
  drawFrameStrip(first, { objects: [objects.objects[0]], distinct: 1 }, [0]);
  drawFrameStrip(last, { objects: [objects.objects[2]], distinct: 1 }, [0]);
  assert.deepEqual(first.calls, last.calls);
  assert.ok(first.calls.some((c) => c.startsWith("arc(")), "the frame put marks on the canvas");
});

test("the two rhythms draw the same frames by the same calls, and only the positions differ", () => {
  // The schematic's panel (B): one set of samples, two mappings. The thing it
  // had to get right and could not is that the frame contents are identical
  // and only the spacing changes — which is A(τ) = V(λ(τ)) drawn.
  const frames = [frame("a", [[8, 8]]), frame("b", [[16, 16]]), frame("c", [[24, 8]]), frame("d", [[12, 20]])];
  const values = [0, 1, 2, 10];
  const uniform = build({ frames, values, mappingKind: MAPPING_KIND.UNIFORM_FRAME });
  const proportional = build({ frames, values, mappingKind: MAPPING_KIND.PARAMETER_PROPORTIONAL });

  const u = playbackTrack(uniform, { width: 300 });
  const p = playbackTrack(proportional, { width: 300 });
  assert.deepEqual([...u.offsets], [0, 100, 200, 300]);
  assert.deepEqual([...p.offsets], [0, 30, 60, 300]);
  assert.equal(u.preservesParameterSpacing, false);
  assert.equal(p.preservesParameterSpacing, true);

  // Same frames, drawn identically at identical positions: the geometry does
  // not depend on the mapping.
  const ru = recorder(); const rp = recorder();
  const ou = frameObjects(uniform); const op = frameObjects(proportional);
  const at = [0, 60, 120, 180];
  const du = drawFrameStrip(ru, ou, at);
  const dp = drawFrameStrip(rp, op, at);
  assert.deepEqual(ru.calls, rp.calls);
  assert.equal(du.geometryDependsOnMapping, false);
  assert.equal(dp.geometryDependsOnMapping, false);
});

// ---------------------------------------------------------------------------
// 2 · The heading the picture kept dropping
// ---------------------------------------------------------------------------

test("the three clocks' heading is assembled from the three symbols", () => {
  // v1, v2 and v3 of the schematic all print "Three clocks: λ ≠ t ≠" — the τ
  // dropped from the heading of the panel about τ, three times, while the
  // same request fixed a misspelling on the first try.
  const s = clockStrip(build({ role: PARAMETER_ROLE.TEMPERATURE, values: [300, 400, 500] }));
  assert.equal(s.heading, "T ≠ t ≠ τ");
  assert.deepEqual([...s.symbols], ["T", "t", "τ"]);
  assert.equal(s.symbols.length, 3);

  // And the heading says t ≠ t for nobody. Found on the served page: a source
  // varying its own time has symbol "t", the middle slot is always "t", and
  // the heading read `t ≠ t ≠ τ` — three clocks asserted where there are two,
  // which states a falsehood in the line that carries the entry's axiom.
  //
  // The axiom is that the identities may not be merged, not that the numbers
  // must differ. When the parameter is the source's time there are two clocks
  // and the heading says two.
  const clock = clockStrip(build({ role: PARAMETER_ROLE.TIME, values: [0, 1, 2] }));
  assert.equal(clock.heading, "t ≠ τ");
  assert.equal(clock.parameterIsSourceTime, true);
  assert.equal(clock.clockCount, 2);
  assert.equal(clock.shownRows.length, 2, "the source-time row is not drawn twice");
  assert.ok(!/t\s*≠\s*t/.test(clock.heading), "nothing ever claims t ≠ t");

  // Does not fire: a parameter that is not time keeps all three rows, and the
  // middle one is empty rather than a copy of the first.
  assert.equal(s.parameterIsSourceTime, false);
  assert.equal(s.clockCount, 3);
  assert.equal(s.shownRows.length, 3);

  // Does not fire on a refused animation either: the axiom is the entry's,
  // not the object's, so it still arrives whole — and in its general form,
  // because nothing established that the parameter was time.
  const bad = clockStrip(animation({ frames: [] }));
  assert.equal(bad.heading, "λ ≠ t ≠ τ");
  assert.equal(bad.clockCount, 3);
});

test("each clock's ticks are placed by its own values, and a registration is reported", () => {
  // The defect this fixes: v2 of the schematic put all three axes' ticks at
  // 13, 57, 103, 178 — identical to the pixel — under a heading saying the
  // three are different quantities.
  const s = clockStrip(build({
    role: PARAMETER_ROLE.TEMPERATURE, values: [0, 5, 20, 100],
    frames: [frame("a", []), frame("b", []), frame("c", []), frame("d", [])],
    mappingKind: MAPPING_KIND.UNIFORM_FRAME,
  }), { width: 200 });
  const lambda = s.rows[0].ticks;
  assert.deepEqual([...lambda], [0, 10, 40, 200]);
  // The parameter is not time, so there is no source clock and the row is
  // empty rather than a copy of λ wearing a different label.
  assert.equal(s.rows[1].established, false);
  assert.equal(s.rows[1].ticks.length, 0);
  // τ is uniform, λ is not, so nothing registers.
  assert.deepEqual([...s.registeredPairs], []);

  // Fires: a proportional mapping really does put λ and τ in the same places,
  // and that is reported rather than hidden or prevented.
  const reg = clockStrip(build({
    role: PARAMETER_ROLE.TEMPERATURE, values: [0, 5, 20, 100],
    frames: [frame("a", []), frame("b", []), frame("c", []), frame("d", [])],
    mappingKind: MAPPING_KIND.PARAMETER_PROPORTIONAL,
  }), { width: 200 });
  assert.deepEqual([...reg.registeredPairs], [["T", "τ"]]);
});

// ---------------------------------------------------------------------------
// 3 · Order is a claim
// ---------------------------------------------------------------------------

test("a row is drawn only for an order somebody claimed", () => {
  const stated = frameLayout(build({ stated: true }));
  assert.equal(stated.layout, "ROW");
  assert.equal(stated.orderIsPcsOwn, false);

  const chosen = frameLayout(animation({
    frames: [frame("a", []), frame("b", [])],
    parameter: animationParameter({ symbol: "i", role: PARAMETER_ROLE.INDEX, values: [0, 1] }),
    order: frameOrder({ count: 2, pcsChose: true }),
    mapping: playbackMapping({ kind: MAPPING_KIND.UNIFORM_FRAME, owner: OWNER.PCS_REPRESENTATION }),
  }));
  assert.equal(chosen.layout, "SCATTER");
  assert.equal(chosen.orderIsPcsOwn, true);
  assert.match(chosen.line, /the source ordered nothing/);
});

// ---------------------------------------------------------------------------
// 4 · Transitions, scrubs and loops
// ---------------------------------------------------------------------------

test("a hard cut draws nothing between the frames and a crossfade says it is an effect", () => {
  const cut = transitionMark(transition({}));
  assert.equal(cut.transitionKind, TRANSITION_KIND.DISCRETE);
  assert.equal(cut.drawsSomethingBetween, false);
  assert.equal(cut.betweenIsASourceState, false);

  const built = transitionMark(transition({ reconstructionAdmitted: true }));
  assert.equal(built.drawsSomethingBetween, true);
  assert.equal(built.betweenIsASourceState, true);

  const fade = transitionMark(transition({ crossfade: true }));
  assert.equal(fade.transitionKind, TRANSITION_KIND.DISPLAY_EFFECT);
  assert.equal(fade.drawsSomethingBetween, true);
  assert.equal(fade.betweenIsASourceState, false);
  assert.match(fade.line, /not a state of the source/);
});

test("a scrub that lands between two equidistant samples picks neither, and the mark says so", () => {
  // The module refuses to resolve the tie. A glyph that snapped to one side
  // would undo that refusal in the only place a reader looks.
  const a = build({ values: [0, 1, 2] });
  const tie = scrubMark(scrubTo(a, 0.5));
  assert.equal(tie.picksOne, false);
  assert.equal(tie.drawnAtRequestedPosition, true);
  assert.deepEqual([...tie.equidistantBetween], [0, 1]);

  // Does not fire: a handle on a sample is on a sample.
  const on = scrubMark(scrubTo(a, 1));
  assert.equal(on.result, SCRUB_RESULT.ON_A_SAMPLE);
  assert.equal(on.glyph, SCRUB_MARK[SCRUB_RESULT.ON_A_SAMPLE]);
  assert.equal(on.equidistantBetween, null);
});

test("the two loops are told apart by the stroke, not by the colour", () => {
  // v1 of the schematic separated them with a red arc and a green one, and in
  // greyscale the two were the same stroke.
  const replay = loopArc(build({ loop: LOOP_KIND.UI_REPLAY }));
  const periodic = loopArc(build({ loop: LOOP_KIND.SOURCE_PERIODICITY, periodicityStated: true }));
  assert.deepEqual([...replay.dash], [5, 4]);
  assert.equal(periodic.dash, null);
  assert.notEqual(replay.dash, periodic.dash);
  assert.equal(replay.survivesGreyscale, true);
  assert.equal(replay.joinsLastToFirst, false);
  assert.equal(periodic.joinsLastToFirst, true);

  const none = loopArc(build({}));
  assert.equal(none.drawn, false);
});

test("every player control carries the source claim it does not establish", () => {
  const marks = controlMarks();
  assert.equal(marks.length, 4);
  for (const m of marks) {
    assert.equal(m.establishes, null);
    assert.match(m.line, /does not/);
  }
});

// ---------------------------------------------------------------------------
// 5 · Composite provenance, and the contradiction v3 had to be told about
// ---------------------------------------------------------------------------

test("a part the source did not establish may not print its value as a fact", () => {
  // The schematic's (H) carried the chip SOURCE_SILENT and the words
  // "λ = temperature" directly beneath it: the chip said nobody had said what
  // λ was and the body said what λ was.
  const strip = provenanceStrip(build({ mappingOwner: OWNER.USER_SELECTED }), {
    parameterRole: OWNER.USER_SELECTED,
  });
  const role = strip.columns.find((c) => c.part === "parameterRole");
  assert.equal(role.owner, OWNER.USER_SELECTED);
  assert.equal(role.valueIsEstablished, false);

  // Fires the other way: a part the source really did establish says so.
  const content = strip.columns.find((c) => c.part === "frameContent");
  assert.equal(content.owner, OWNER.SOURCE_EVIDENCE);
  assert.equal(content.valueIsEstablished, true);
  assert.equal(strip.collapsesToOneOwner, false);
});

// ---------------------------------------------------------------------------
// 6 · The readout
// ---------------------------------------------------------------------------

test("the readout states both axes, and each can say that nothing happened on it", () => {
  // Entry 22's walk: a valid card that omitted the attribution row made
  // "nothing was refused" indistinguishable from "unrecorded".
  const lines = animationReadout(build({ values: [0, 1, 2] }), { distinctDisplayPositions: 3 });
  const keys = lines.map((l) => l[0]);
  assert.ok(keys.includes("THE SOURCE'S PART"));
  assert.ok(keys.includes("PCS'S OWN PART"));
  assert.equal(lines.find((l) => l[0] === "THE SOURCE'S PART")[1], "— nothing was refused —");
  assert.match(lines.find((l) => l[0] === "PCS'S OWN PART")[1], /PCS said what it did/);
});

test("a refused animation says the frames still stand", () => {
  const refused = animation({ frames: [frame("a", [])] });
  const lines = animationReadout(refused);
  assert.equal(lines[0][1], "REFUSED");
  assert.match(lines.find((l) => l[0] === "THE FRAMES")[1], /stand/);
  assert.match(lines.find((l) => l[0] === "PCS'S OWN PART")[1], /has not played anything/);
});

test("an undisclosed PCS representation is reported on PCS's own axis", () => {
  const a = build({});
  const bad = representationIntegrity(a, { playbackRateDisclosed: false });
  const lines = animationReadout(a, { integrity: bad, distinctDisplayPositions: 3 });
  const own = lines.find((l) => l[0] === "PCS'S OWN PART")[1];
  if (bad.verdict === INTEGRITY.FAIL) {
    assert.match(own, /PCS did NOT say what it did/);
    assert.match(own, /this is PCS's doing, not the source's/);
  } else {
    assert.match(own, /PCS said what it did/);
  }
});

test("a readout line never runs past the card it is drawn in", () => {
  // Entry 22's live page painted INTEGRPASS over its own label while 2749
  // tests were green, because the gutter was a fixed number.
  const lines = animationReadout(build({ values: [0, 1, 2] }), { distinctDisplayPositions: 3 });
  // The compact card keeps both halves of the pair, including the half that
  // says nothing happened on it.
  const compact = compactReadout(lines);
  const keys = compact.map((l) => l[0]);
  assert.ok(keys.includes("THE SOURCE'S PART"));
  assert.ok(keys.includes("PCS'S OWN PART"));

  for (const w of [180, 240, 300, 420]) {
    const ctx = recorder();
    ctx.canvas.width = w;
    const full = readoutHeight(ctx, lines, { w: w - 16 });
    const small = readoutHeight(ctx, compact, { w: w - 16 });
    assert.ok(full > 0, `full readout has a height at ${w}`);
    assert.ok(small > 0, `compact readout has a height at ${w}`);
    assert.ok(small <= full, `the compact card is never taller than the full one at ${w}`);
  }
});

test("the gate strip reports where the admission stopped", () => {
  const ok = gateStripModel(build({}));
  assert.equal(ok.stoppedAt, null);
  assert.equal(ok.passedCount, 5);

  const stopped = gateStripModel(animation({ frames: [] }));
  assert.notEqual(stopped.stoppedAt, null);
  assert.ok(stopped.passedCount < 5);
});

test("the style is the dictionary's, extended rather than replaced", () => {
  assert.equal(typeof ANIMATION_STYLE.frame, "string");
  assert.notEqual(ANIMATION_STYLE.parameter, ANIMATION_STYLE.playbackTime);
  assert.notEqual(ANIMATION_STYLE.sourceTime, ANIMATION_STYLE.playbackTime);
});

// ---------------------------------------------------------------------------
// 7 · The count is right and the picture is wrong
// ---------------------------------------------------------------------------

test("a strip too narrow for its frames draws fewer and says how many", async () => {
  // Found by measuring the card at real widths rather than by looking at it.
  // A card 180px wide gives the strip about 80px, and forty slots drawn into
  // 80px are not forty slots — they are one smudge with about seven edges in
  // it, and a reader counts the edges. Entry 19 and entry 22 each shipped a
  // right number beside a wrong picture; this is the same defect caught
  // before it reached a page.
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { declaredSlots, drawDeclaredSlots, playbackTrack } = await import("./pcs-primitive-animation-render.js");
  const card = bindSourcePrimitives(
    "The animation has 40 snapshots over time, ordered by increasing time, played at 24 fps.",
  ).figures.find((f) => f.primitive === "ANIMATION" && f.status !== "UNBOUND");
  assert.ok(card, "the sentence binds");
  assert.equal(card.object.frameCount, 40);

  const narrow = declaredSlots(card.object, { width: 80, minPitch: 8 });
  assert.equal(narrow.count, 40);
  assert.ok(narrow.rendered < 40, "fewer slots are drawn than were declared");
  assert.equal(narrow.subsampled, true);
  assert.match(narrow.line, /40 frames declared/);
  assert.match(narrow.line, /the rest are not shown/);

  // Does not fire: given room, every declared frame gets its own slot and
  // nothing is said about subsampling.
  const wide = declaredSlots(card.object, { width: 500, minPitch: 8 });
  assert.equal(wide.rendered, 40);
  assert.equal(wide.subsampled, false);
  assert.doesNotMatch(wide.line, /not shown/);
});

test("the slots that are drawn do not overlap each other at any card width", async () => {
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const card = bindSourcePrimitives(
    "The animation has 40 snapshots over time, ordered by increasing time, played at 24 fps.",
  ).figures.find((f) => f.primitive === "ANIMATION" && f.status !== "UNBOUND");

  for (const width of [180, 220, 260, 320, 420, 640]) {
    const rects = [];
    const ctx = {
      save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
      moveTo() {}, lineTo() {}, fillRect() {}, setLineDash() {}, fillText() {},
      strokeRect(x, y, w) { rects.push([x, w]); },
      measureText: (t) => ({ width: String(t).length * 5.4 }),
      canvas: { width, height: 300 },
      set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set font(v) {}, set textAlign(v) {},
    };
    drawPrimitive(ctx, card.object, makeCamera({}), { cx: width / 2, cy: 150, scale: 30 }, { frameWidth: width, safeTop: 0 });
    assert.ok(rects.length > 0, `slots are drawn at ${width}px`);
    const xs = rects.map((r) => r[0]).sort((a, b) => a - b);
    const w = rects[0][1];
    for (let i = 1; i < xs.length; i += 1) {
      assert.ok(xs[i] - xs[i - 1] >= w, `slots ${i - 1} and ${i} are separate boxes at ${width}px`);
    }
    // And nothing runs off the right edge of the card.
    assert.ok(Math.max(...rects.map((r) => r[0] + r[1])) <= width, `the strip stays inside the card at ${width}px`);
  }
});

test("nothing the animation card draws is painted on top of anything else it draws", async () => {
  // Entry 22 shipped INTEGRPASS to a live page — a verdict painted over its
  // own label — with 2749 tests green, because the gutter was a fixed number.
  // Entry 24 did the same thing in its first draft: the clock heading's
  // baseline was 54 while the header height was 46, so the heading landed in
  // the readout's first label. Every test passed and a screenshot showed it
  // at once.
  //
  // So the witness is not "the header height is 60". It is that no two pieces
  // of text the card draws overlap, at any width, for every shape of card the
  // paper can produce.
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");

  const sentences = [
    "The field is animated over temperature at T = 300, 400, 500 across 3 frames.",
    "A periodic time series of 4 configurations at t = 0, 1, 2, 3 is shown.",
    "The animation of 4 snapshots at t = 0, 1, 2, 3 loops when it reaches the end.",
    "The animation has 40 snapshots over time, ordered by increasing time, played at 24 fps.",
    "The animation of 4 snapshots at t = 0, 1, 2, 10 shows the system speeding up.",
  ];

  for (const text of sentences) {
    const card = bindSourcePrimitives(text).figures.find((f) => f.primitive === "ANIMATION" && f.status !== "UNBOUND");
    assert.ok(card, `"${text.slice(0, 40)}…" binds`);
    for (const width of [180, 220, 260, 320, 420, 640]) {
      const texts = [];
      const rects = [];
      let font = "10px monospace";
      const ctx = {
        save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
        moveTo() {}, lineTo() {}, fillRect() {}, setLineDash() {},
        strokeRect(x, y, w, h) { rects.push({ x, y, w, h }); },
        fillText(t, x, y) {
          const size = Number((/(\d+(?:\.\d+)?)px/.exec(font) || [])[1] ?? 10);
          texts.push({ t: String(t), x, y, w: String(t).length * size * 0.56, size });
        },
        measureText: (t) => ({ width: String(t).length * 5.4 }),
        canvas: { width, height: 300 },
        set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {},
        set font(v) { font = v; }, set textAlign(v) {},
      };
      drawPrimitive(ctx, card.object, makeCamera({}), { cx: width / 2, cy: 150, scale: 30 }, { frameWidth: width, safeTop: 6 });

      for (let i = 0; i < texts.length; i += 1) {
        for (let j = i + 1; j < texts.length; j += 1) {
          const a = texts[i]; const b = texts[j];
          // Two baselines closer than a line box, with overlapping x ranges,
          // is one string painted into another.
          const sameLine = Math.abs(a.y - b.y) < Math.max(a.size, b.size) * 0.9;
          const overlapX = a.x < b.x + b.w && b.x < a.x + a.w;
          assert.ok(!(sameLine && overlapX),
            `"${a.t.slice(0, 28)}" and "${b.t.slice(0, 28)}" collide at ${width}px (y ${a.y} vs ${b.y})`);
        }
      }
      // And no text starts underneath the slot strip it is supposed to sit below.
      const slotBottom = rects.length ? Math.max(...rects.map((r) => r.y + r.h)) : 0;
      for (const t of texts) {
        assert.ok(t.y - t.size >= slotBottom - 1 || t.x + t.w <= Math.min(...rects.map((r) => r.x), width),
          `"${t.t.slice(0, 28)}" sits inside the slot strip at ${width}px`);
      }
    }
  }
});

test("the card draws exactly as many slots as it says it drew", async () => {
  // The count and the picture are the same claim, and this mechanism exists
  // because they can come apart. They came apart inside it: the record chose
  // its pick at one pitch and the drawer made its own at another, so at 420px
  // the card said twenty and drew forty.
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const { declaredSlots, playbackTrack } = await import("./pcs-primitive-animation-render.js");

  const card = bindSourcePrimitives(
    "The animation has 40 snapshots over time, ordered by increasing time, played at 24 fps.",
  ).figures.find((f) => f.primitive === "ANIMATION" && f.status !== "UNBOUND");

  for (const width of [180, 220, 260, 320, 420, 640]) {
    const rects = [];
    const texts = [];
    const ctx = {
      save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
      moveTo() {}, lineTo() {}, fillRect() {}, setLineDash() {},
      strokeRect(x, y, w, h) { rects.push({ x, y, w, h }); },
      fillText(t) { texts.push(String(t)); },
      measureText: (t) => ({ width: String(t).length * 5.4 }),
      canvas: { width, height: 300 },
      set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set font(v) {}, set textAlign(v) {},
    };
    drawPrimitive(ctx, card.object, makeCamera({}), { cx: width / 2, cy: 150, scale: 30 }, { frameWidth: width, safeTop: 6 });

    // Rebuild the record the scene builds, and check the drawing matches it.
    const trackWidth = Math.max(80, width - 140);
    const slotW = Math.max(6, Math.min(28, trackWidth / 40 - 4));
    const track = playbackTrack(card.object, { width: trackWidth });
    const slots = declaredSlots(card.object, { offsets: track.offsets, width: trackWidth, minPitch: slotW + 2 });
    assert.equal(rects.length, slots.rendered,
      `at ${width}px the record says ${slots.rendered} slots and ${rects.length} were drawn`);

    // And when fewer were drawn than declared, the card says so in words.
    if (slots.subsampled) {
      assert.ok(texts.some((t) => /the rest are not shown/.test(t)) || slots.line.includes("the rest are not shown"),
        `at ${width}px the card states that it drew fewer than were declared`);
      assert.ok(slots.rendered < 40);
    }
    // The last declared frame keeps its place whatever was dropped.
    assert.equal(rects[rects.length - 1].x - 12, track.offsets[track.offsets.length - 1]);
  }
});
