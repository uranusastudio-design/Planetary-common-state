/**
 * Entry 23 — the renderer.
 *
 * The first test is the one this file exists for. The schematic's panel (D)
 * asks for the same geometry drawn twice and three rounds could not deliver
 * it, because every regeneration is a fresh drawing. A renderer calls one
 * function twice, so here the claim is checkable — and checked.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  SLICE_STATUS, SLICE_PROVENANCE, CONDITION_KIND, RESTRICTION_KIND,
  CONTENT_STATE, AGGREGATION_METHOD, INTEGRITY,
  sliceCondition, slice, restrict, sliceCoverageRecord, emptyState,
  evaluability, globalClaim, operationChain, OPERATION,
} from "./pcs-primitive-slice.js";
import {
  SLICE_STYLE, EMPTY_MARK,
  gateStripModel, sliceContext, drawSliceContext, drawObject,
  exclusionNote, drawExclusionNote, emptyMark, drawEmptyMark,
  restrictionMark, sliceReadout, drawReadout, compactReadout,
} from "./pcs-primitive-slice-render.js";

const eq = (extra = {}) => sliceCondition({
  kind: CONDITION_KIND.COORDINATE_EQUALITY,
  coordinate: "q4", coordinateAdmitted: true, value: 0,
  unit: "dimensionless", convention: "the source's", semanticsStated: true,
  ...extra,
});
const cut = (condition = eq(), extra = {}) => slice({
  sourceObject: { id: "X" }, condition,
  provenance: SLICE_PROVENANCE.SOURCE_DECLARED, ...extra,
});
const records = [
  { id: "a", coordinates: { q1: 1, q4: 0 } },
  { id: "b", coordinates: { q1: 2, q4: 0 } },
  { id: "c", coordinates: { q1: 3, q4: 5 } },
  { id: "d", coordinates: { q1: 4, q4: -7 } },
];
const points = [
  { id: "a", position: [10, 20] },
  { id: "b", position: [30, 40] },
  { id: "c", position: [50, 25] },
];

// A canvas that records calls *and* their arguments, so "identical" can mean
// identical rather than "the same number of marks".
const recorder = () => {
  const calls = [];
  let state = {};
  const log = (name) => (...args) => { calls.push(`${name}(${args.join(",")})`); };
  const ctx = {
    calls,
    save: log("save"), restore: log("restore"),
    beginPath: log("beginPath"), arc: log("arc"), fill: log("fill"),
    stroke: log("stroke"), moveTo: log("moveTo"), lineTo: log("lineTo"),
    strokeRect: log("strokeRect"), fillRect: log("fillRect"),
    fillText: log("fillText"), setLineDash: log("setLineDash"),
    measureText: (t) => ({ width: String(t).length * 5 }),
    canvas: { width: 420, height: 300 },
    set fillStyle(v) { calls.push(`fillStyle=${v}`); state.fill = v; },
    set strokeStyle(v) { calls.push(`strokeStyle=${v}`); },
    set lineWidth(v) { calls.push(`lineWidth=${v}`); },
    set font(v) { calls.push(`font=${v}`); },
    set textAlign(v) { calls.push(`textAlign=${v}`); },
  };
  return ctx;
};

// ---------------------------------------------------------------------------
// 1 · The rule the picture could not keep
// ---------------------------------------------------------------------------

test("the same geometry is drawn by the same calls, with and without slice context", () => {
  // The schematic's panel (D) asks for exactly this and could not deliver it:
  // three rounds brought two trefoil knots from 17% apart to 5% and no
  // closer, because an image is redrawn each time. Here it is one function
  // called twice, so the two are identical by construction — and the witness
  // says so rather than trusting it.
  const plain = recorder();
  const sliced = recorder();

  drawObject(plain, points, null, { context: null, frame: null });
  drawObject(sliced, points, null, {
    context: sliceContext(cut()),
    frame: { x: 0, y: 0, w: 420, h: 20 },
  });

  // The sliced frame draws its header first, then the identical geometry.
  const header = sliced.calls.slice(0, sliced.calls.length - plain.calls.length);
  const geometry = sliced.calls.slice(sliced.calls.length - plain.calls.length);

  assert.deepEqual(geometry, plain.calls,
    "the geometry call sequence differs depending on whether a slice is in force");
  assert.ok(header.length > 0, "the context must have drawn something of its own");
  assert.ok(header.some((c) => c.includes("SLICE OF THE SOURCE OBJECT")));
  // And nothing of the header touched the geometry's own drawing.
  assert.ok(!geometry.some((c) => c.includes("SLICE OF")));
});

test("the draw result says the geometry does not depend on slice status", () => {
  const r = drawObject(recorder(), points, null, {
    context: sliceContext(cut()), frame: { x: 0, y: 0, w: 420, h: 20 },
  });
  assert.equal(r.geometryDependsOnSliceStatus, false);
  assert.equal(r.drawn, 3);
  assert.ok(r.contextHeight > 0);

  const bare = drawObject(recorder(), points, null, {});
  assert.equal(bare.drawn, 3);
  assert.equal(bare.contextHeight, 0);
});

// ---------------------------------------------------------------------------
// 2 · Slice context is a frame state
// ---------------------------------------------------------------------------

test("slice context is frame state and cannot be dismissed", () => {
  const c = sliceContext(cut());
  assert.equal(c.active, true);
  assert.equal(c.isFrameState, true);
  assert.equal(c.isGeometry, false);
  // The property the rule turns on: a reader cannot lose it.
  assert.equal(c.dismissible, false);
  assert.equal(c.persistent, true);
  assert.equal(c.condition, "q4 = 0");
  assert.match(c.line, /one restriction of a larger object/);
});

test("with no restriction in force the frame says that too, rather than saying nothing", () => {
  const none = sliceContext(null);
  assert.equal(none.active, false);
  assert.match(none.line, /as the source gave it/);
});

test("a thick cut and a compound cut say what they are in the frame", () => {
  assert.equal(sliceContext(cut(eq({ thickness: 0.2 }))).condition, "|q4 − 0| ≤ 0.2");
  const compound = sliceCondition({
    kind: CONDITION_KIND.COMPOUND, semanticsStated: true,
    clauses: [{ coordinate: "q4", value: 0 }, { coordinate: "q7", value: 2 }],
  });
  assert.equal(sliceContext(cut(compound)).condition, "q4 = 0, q7 = 2");
});

test("whose cut it is rides on the context", () => {
  assert.equal(sliceContext(cut()).ownedBy, "the source");
  const pcs = slice({
    sourceObject: { id: "X" }, condition: eq(),
    provenance: SLICE_PROVENANCE.PCS_SELECTED,
  });
  assert.equal(sliceContext(pcs).ownedBy, "PCS");
});

// ---------------------------------------------------------------------------
// 3 · The absence gets a place, not a ghost
// ---------------------------------------------------------------------------

test("excluded records are counted in their own box and never drawn into the geometry", () => {
  const r = restrict(cut(), records);
  const note = exclusionNote(r);
  assert.equal(note.excludedCount, 2);
  assert.equal(note.drawnIntoGeometry, false);
  assert.equal(note.hasItsOwnPlace, true);
  assert.match(note.line, /2 record\(s\) left out · not shown here/);

  // A projection's loss is in the picture; a slice's is not. So the geometry
  // draws only what was kept.
  const ctx = recorder();
  drawObject(ctx, r.included.map((x, i) => ({ position: [i * 10, 0] })), null, {});
  assert.equal(ctx.calls.filter((c) => c.startsWith("arc(")).length, 2);
});

test("a restriction that left nothing out draws no box", () => {
  const all = cut(eq({ thickness: 100 }));
  const note = exclusionNote(restrict(all, records));
  assert.equal(note.excludedCount, 0);
  assert.match(note.line, /nothing was left out/);
  assert.equal(drawExclusionNote(recorder(), note), false);
});

// ---------------------------------------------------------------------------
// 4 · Four kinds of nothing, four marks
// ---------------------------------------------------------------------------

test("each kind of nothing gets its own glyph and its own sentence", () => {
  const states = [
    CONTENT_STATE.PROVEN_DISJOINT, CONTENT_STATE.NO_SAMPLE_MATCH,
    CONTENT_STATE.VALUE_UNAVAILABLE, CONTENT_STATE.VALUE_UNDEFINED,
  ];
  const marks = states.map((s) => emptyMark(s));
  assert.equal(new Set(marks.map((m) => m.glyph)).size, 4);
  assert.equal(new Set(marks.map((m) => m.line)).size, 4);
  // Only one of the four says anything about the object itself.
  assert.deepEqual(marks.map((m) => m.speaksOfDomain), [true, false, false, false]);
});

test("a populated restriction has no empty mark at all", () => {
  assert.equal(emptyMark(CONTENT_STATE.POPULATED), null);
  assert.equal(drawEmptyMark(recorder(), null), false);
});

test("the four glyphs are four different drawings, not one in four colours", () => {
  const shapes = {};
  for (const s of Object.values(CONTENT_STATE)) {
    if (s === CONTENT_STATE.POPULATED) continue;
    const ctx = recorder();
    drawEmptyMark(ctx, emptyMark(s));
    shapes[s] = ctx.calls.filter((c) => /^(strokeRect|arc|moveTo|fillText|setLineDash)\(/.test(c)).join("|");
  }
  assert.equal(new Set(Object.values(shapes)).size, 4, JSON.stringify(shapes, null, 1));
});

// ---------------------------------------------------------------------------
// 5 · The three kinds, and which of them is a claim
// ---------------------------------------------------------------------------

test("the exact and thick cuts may look alike, and only the slab is a claim", () => {
  const exact = restrictionMark(cut());
  const thick = restrictionMark(cut(eq({ thickness: 0.2 })));
  const slab = restrictionMark(cut(eq({ thickness: 0.2 }),
    { aggregation: { method: AGGREGATION_METHOD.MEAN } }));

  assert.equal(exact.isAClaim, false);
  assert.equal(thick.isAClaim, false);
  assert.equal(slab.isAClaim, true);
  assert.equal(slab.answerableParty, "the source");
  assert.equal(slab.method, AGGREGATION_METHOD.MEAN);
  assert.match(slab.line, /nobody measured this/);

  // The first two are allowed to be indistinguishable, and say so.
  assert.equal(exact.mayLookIdenticalTo, RESTRICTION_KIND.THICK_RESTRICTION);
  assert.equal(thick.mayLookIdenticalTo, RESTRICTION_KIND.EXACT_SLICE);
  assert.equal(slab.mayLookIdenticalTo, null);
});

test("a PCS-computed slab names PCS as the answerable party", () => {
  const pcs = slice({
    sourceObject: { id: "X" }, condition: eq({ thickness: 0.2 }),
    provenance: SLICE_PROVENANCE.PCS_SELECTED,
    aggregation: { method: AGGREGATION_METHOD.MAX },
  });
  assert.equal(restrictionMark(pcs).answerableParty, "PCS");
});

// ---------------------------------------------------------------------------
// 6 · The readout
// ---------------------------------------------------------------------------

test("a count of records is never called a share of the object", () => {
  const map = Object.fromEntries(sliceReadout(cut(), {
    coverage: sliceCoverageRecord({
      domainDescription: "D", conditionDescription: "q4 = 0",
      sourceCount: 9, includedCount: 5,
    }),
  }));
  assert.match(map["HOW MANY, OF HOW MANY"], /5 of 9 records/);
  assert.match(map["HOW MANY, OF HOW MANY"], /not a share of the object/);
  assert.match(map["HOW MUCH OF THE OBJECT"], /NOT KNOWN/);
  assert.match(map["HOW MUCH OF THE OBJECT"], /it is not zero/);
});

test("a share of the object is stated only where the source gave a measure", () => {
  const map = Object.fromEntries(sliceReadout(cut(), {
    coverage: sliceCoverageRecord({
      domainDescription: "D", conditionDescription: "q4 ∈ [0,1]",
      domainMeasure: 4, restrictedMeasure: 1,
    }),
  }));
  assert.match(map["HOW MUCH OF THE OBJECT"], /25\.0% · the source established a measure/);
});

test("a slice says nothing about the whole unless something else establishes it", () => {
  const silent = Object.fromEntries(sliceReadout(cut(), {
    global: globalClaim({ propertyOnSlice: "f = 0" }),
  }));
  assert.match(silent["WHAT THIS SAYS ABOUT THE WHOLE"], /^nothing/);

  const made = Object.fromEntries(sliceReadout(cut(), {
    global: globalClaim({
      propertyOnSlice: "f = 0", globalizationRule: "∂_{q4} f = 0 on D",
      ruleProvenance: "source-established",
    }),
  }));
  assert.match(made["WHAT THIS SAYS ABOUT THE WHOLE"], /holds beyond this cut/);
});

test("identity and evaluability are reported as two different answers", () => {
  const unavailable = Object.fromEntries(sliceReadout(cut(), {
    evaluation: evaluability({ continuousIdentityEstablished: true }),
  }));
  assert.match(unavailable["CAN PCS SEE WHAT IS HERE"], /the cut exists and its values are not available/);

  const borrowed = Object.fromEntries(sliceReadout(cut(), {
    evaluation: evaluability({ reconstructionAdmitted: true }),
  }));
  assert.match(borrowed["CAN PCS SEE WHAT IS HERE"], /entry 20 already admitted/);
});

test("the order of operations is on the card", () => {
  const map = Object.fromEntries(sliceReadout(cut(), {
    chain: operationChain([
      { operation: OPERATION.RESTRICT }, { operation: OPERATION.PROJECT },
    ]),
  }));
  assert.match(map["IN WHAT ORDER"], /RESTRICT → PROJECT/);
  assert.match(map["IN WHAT ORDER"], /part of what was done/);
});

test("both axes are stated, and the labels are the plain ones", () => {
  const lines = sliceReadout(cut());
  const labels = lines.map((l) => l[0]);
  assert.ok(labels.includes("THE SOURCE'S PART"));
  assert.ok(labels.includes("PCS'S OWN PART"));
  // Entry 22's rule, inherited: PCS's own accounting is said plainly.
  for (const l of labels) {
    assert.ok(!/DIM KER|RESTRICTION KIND|COVERAGE BASIS|ATTRIBUTION|INTEGRITY/.test(l), l);
  }
});

test("a refused cut names its attribution and leaves the object standing", () => {
  const refused = slice({ sourceObject: { id: "X" } });
  const map = Object.fromEntries(sliceReadout(refused));
  assert.equal(map["THE CUT"], "REFUSED");
  assert.equal(map["THE SOURCE'S PART"], "SOURCE_SILENT");
  assert.match(map["PCS'S OWN PART"], /nothing to judge yet/);

  const operation = slice({
    sourceObject: { id: "X" }, condition: eq(),
    provenance: SLICE_PROVENANCE.SOURCE_DECLARED,
    conflictingConditions: ["q4 = 0", "q4 = 3"],
  });
  assert.match(Object.fromEntries(sliceReadout(operation))["THE SOURCE OBJECT"], /STANDS/);
});

test("the compact readout keeps both axes", () => {
  const compact = compactReadout(sliceReadout(cut()));
  const labels = compact.map((l) => l[0]);
  assert.ok(labels.includes("THE SOURCE'S PART"));
  assert.ok(labels.includes("PCS'S OWN PART"));
});

test("the gate strip comes from the entry's own trace", () => {
  const g = gateStripModel(cut());
  assert.equal(g.stoppedAt, null);
  assert.equal(g.steps.length, 5);
  assert.equal(gateStripModel(slice({ sourceObject: null })).sourceObjectStands, false);
});

test("the readout draws, and nothing runs off the card", () => {
  const ctx = recorder();
  const height = drawReadout(ctx, sliceReadout(cut(), {
    coverage: sliceCoverageRecord({ domainDescription: "D", conditionDescription: "q4 = 0", sourceCount: 9, includedCount: 5 }),
  }), { width: 420 });
  assert.ok(height > 0);
  assert.ok(ctx.calls.filter((c) => c.startsWith("fillText(")).length >= 10);
});
