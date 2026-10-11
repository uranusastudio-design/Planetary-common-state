/**
 * READOUT_GEOMETRY_LAYOUT_CONTRACT
 *
 * The contract GPT set on 2026-10-12 after a measurement on the served page
 * found entry 18 drawing a vector label through a readout line for 112.6px:
 *
 *     READOUT REGION ∩ GEOMETRY LABEL REGION = ∅
 *     MEASURE → ALLOCATE → RENDER → VERIFY
 *     INSUFFICIENT SPACE ⇒ REFLOW OR EXPAND OR EXPLICIT REFUSAL
 *
 * The first test here is the negative witness it asked for, built before the
 * allocator was wired to anything: the old fixed coordinates must fail. A
 * contract whose test cannot be made to fail is not a contract.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  LAYOUT_STRATEGY, MIN_GAP, CONTRACT_WIDTHS,
  textRect, boundsOf, allocate, overflowRefusal, overlapArea, verifyLayout,
} from "./pcs-card-layout.js";

// A measuring context with no drawing in it. Monospace at 0.6 em is what the
// real font does closely enough for a structural test; the browser test is
// where the real metrics are checked.
const measurer = () => ({
  font: "10px ui-monospace, monospace",
  measureText(t) {
    const size = Number((/(\d+(?:\.\d+)?)px/.exec(this.font) || [])[1]) || 10;
    return { width: String(t).length * size * 0.6, actualBoundingBoxAscent: size * 0.78, actualBoundingBoxDescent: size * 0.22 };
  },
});

// ---------------------------------------------------------------------------
// 1 · The negative witness
// ---------------------------------------------------------------------------

test("entry 18's measured rectangles fail the contract, in both ways", () => {
  // These are transcribed from the served page on 2026-10-12, at a 280x200
  // card, as the renderer actually drew them — not re-derived here, because
  // re-deriving with an estimated advance width is the mistake that hid this
  // for five entries. Each row is y, x0, x1 as measured.
  const card = { x0: 0, x1: 280, y0: 0, y1: 226 };
  const rect = (text, y, x0, x1) => ({ text, x0, x1, y0: y - 7.8, y1: y + 2.2 });

  const readout = [
    rect("SOURCE VECTOR (4D)", 40, 8, 106),
    rect("v4 = 4 · not shown on an axis", 94, 8, 165),
    rect("TAIL", 106, 8, 30),
    rect("display anchor · PCS representation · the tail is not a claim", 116, 8, 366),
  ];
  const labels = [
    rect("v1 (role UNKNOWN)", 143, 170, 283),
    rect("v2 (role UNKNOWN)", 101, 170, 283),
    rect("v3 (role UNKNOWN)", 63, 140, 253),
  ];

  const before = verifyLayout({ readout, geometry: labels, card });
  assert.equal(before.ok, false, "the measured card must fail this contract");

  // Half of the defect is the overrun the canvas silently clipped: a value
  // 366px wide on a 280px card, and three labels ending at 283.
  assert.ok(before.outside.length >= 1);
  assert.ok(before.outside.some((o) => o.x1 === 366),
    "the readout line that ran 86px past the edge");
  assert.ok(before.outside.some((o) => /role UNKNOWN/.test(o.text)),
    "and the labels that ran past it too");
});

test("a readout line and a label sharing a row is a collision, which is the other half", () => {
  // The shape of the defect rather than a transcript: the 112.6px figure was
  // measured at 360x260, where the geometry is larger and the label lands on
  // a readout row. Written as the shape so the contract catches it at any
  // size rather than only at the one that was photographed.
  const card = { x0: 0, x1: 360, y0: 0, y1: 286 };
  const rect = (text, y, x0, x1) => ({ text, x0, x1, y0: y - 7.8, y1: y + 2.2 });
  const readout = [rect("display anchor · PCS representation · the tail", 120, 8, 272)];
  const labels = [rect("v2 (role UNKNOWN)", 120, 159, 272)];

  const v = verifyLayout({ readout, geometry: labels, card });
  assert.equal(v.ok, false);
  assert.equal(v.collisions.length, 1);
  assert.ok(v.collisions[0].area > 0);
  assert.equal(v.collisions[0].label, "v2 (role UNKNOWN)");

  // And moving the label clear of the row is all it takes — nothing is cut.
  const moved = [rect("v2 (role UNKNOWN)", 160, 159, 272)];
  assert.equal(verifyLayout({ readout, geometry: moved, card }).ok, true);
});

test("the same strings in allocated lanes pass it", () => {
  // The positive half of the same witness: nothing about the text changed,
  // only who owns which part of the card.
  const ctx = measurer();
  const card = { x0: 0, x1: 280, y0: 0, y1: 226 };
  const lanes = allocate({
    width: 280, height: 226, safeTop: 26,
    readoutWidthNeeded: 264, readoutHeightNeeded: 110,
    geometryWidthNeeded: 120, geometryHeightNeeded: 70,
  });
  assert.equal(lanes.strategy, LAYOUT_STRATEGY.STACKED, "280px cannot hold both side by side");

  const readout = ["SOURCE VECTOR (4D)", "display anchor · PCS representation"]
    .map((t, i) => textRect(ctx, t, "9px ui-monospace, monospace", lanes.readout.x0, lanes.readout.y0 + 10 + i * 11));
  const labels = ["v1 (role UNKNOWN)", "v2 (role UNKNOWN)"]
    .map((t, i) => textRect(ctx, t, "10px ui-monospace, monospace", lanes.geometry.x0, lanes.geometry.y0 + 14 + i * 20));

  const after = verifyLayout({ readout, geometry: labels, card });
  assert.equal(after.ok, true, after.collisions.map((c) => `${c.readout} ✕ ${c.label}`).join("; "));
});

// ---------------------------------------------------------------------------
// 2 · Allocation falls through in the stated order
// ---------------------------------------------------------------------------

test("allocation prefers side by side, then stacked, then expanded", () => {
  const wide = allocate({ width: 640, height: 400, safeTop: 26, readoutWidthNeeded: 300, readoutHeightNeeded: 120, geometryWidthNeeded: 240, geometryHeightNeeded: 200 });
  assert.equal(wide.strategy, LAYOUT_STRATEGY.SIDE_BY_SIDE);
  assert.equal(overlapArea(wide.readout, wide.geometry), 0, "the two lanes never overlap");

  const narrow = allocate({ width: 320, height: 300, safeTop: 26, readoutWidthNeeded: 300, readoutHeightNeeded: 120, geometryWidthNeeded: 240, geometryHeightNeeded: 120 });
  assert.equal(narrow.strategy, LAYOUT_STRATEGY.STACKED);
  assert.equal(overlapArea(narrow.readout, narrow.geometry), 0);

  const short = allocate({ width: 320, height: 160, safeTop: 26, readoutWidthNeeded: 300, readoutHeightNeeded: 200, geometryWidthNeeded: 240, geometryHeightNeeded: 150 });
  assert.equal(short.strategy, LAYOUT_STRATEGY.EXPANDED);
  assert.equal(short.everythingShown, false);
  assert.ok(short.shortfall > 0);
  assert.ok(short.requiredHeight > 160, "it reports the height it would need");
});

test("a host that cannot grow is told to refuse, never to hide", () => {
  // The one strategy I had not thought of, and the one that matters: a card
  // locked to a size that cannot hold its own verdict is an insoluble space
  // problem, and an insoluble problem is said rather than clipped.
  const short = allocate({ width: 320, height: 160, safeTop: 26, readoutWidthNeeded: 300, readoutHeightNeeded: 200, geometryWidthNeeded: 240, geometryHeightNeeded: 150 });

  assert.equal(overflowRefusal(short, { canExpand: true }), null, "a host that can grow simply grows");

  const refusal = overflowRefusal(short, { canExpand: false });
  assert.equal(refusal.strategy, LAYOUT_STRATEGY.OVERFLOW_REFUSAL);
  assert.equal(refusal.hidden, false, "nothing is hidden to make the box fit");
  assert.match(refusal.line, /nothing was dropped/);

  // And a layout that fits says nothing at all.
  const fine = allocate({ width: 640, height: 400, safeTop: 26, readoutWidthNeeded: 300, readoutHeightNeeded: 120, geometryWidthNeeded: 240, geometryHeightNeeded: 200 });
  assert.equal(overflowRefusal(fine, { canExpand: false }), null);
});

// ---------------------------------------------------------------------------
// 3 · Measurement, not estimation
// ---------------------------------------------------------------------------

test("a rectangle comes from the font's own metrics, in both directions", () => {
  const ctx = measurer();
  const r = textRect(ctx, "display anchor", "9px ui-monospace, monospace", 8, 100);
  assert.ok(r.w > 0 && r.h > 0);
  assert.ok(r.y0 < 100 && r.y1 > 100, "the box straddles the baseline, ascent above and descent below");
  // Height is not the font size: it is what the glyphs reported.
  assert.ok(r.h > 9 * 0.9 && r.h < 9 * 1.2);

  // Alignment is honoured, because a right-aligned string starts where it ends
  // minus its width — which is the arithmetic entry 23's header got wrong.
  const left = textRect(ctx, "q4 = 0", "10px m", 100, 50, "left");
  const right = textRect(ctx, "q4 = 0", "10px m", 100, 50, "right");
  const centre = textRect(ctx, "q4 = 0", "10px m", 100, 50, "center");
  assert.equal(left.x0, 100);
  assert.equal(right.x1, 100);
  assert.ok(Math.abs((centre.x0 + centre.x1) / 2 - 100) < 0.01);
});

test("the gap is clear space, not a shared edge", () => {
  // "Touching" is not "not overlapping" — adjacent text has to be separable.
  const a = { text: "a", x0: 0, x1: 50, y0: 0, y1: 10 };
  const b = { text: "b", x0: 51, x1: 100, y0: 0, y1: 10 };
  assert.equal(overlapArea(a, b), 0, "they do not overlap");
  const v = verifyLayout({ readout: [a], geometry: [b], gap: MIN_GAP });
  assert.equal(v.ok, false, "but one pixel apart is not clear space");
});

test("text outside the card is a failure even when nothing collides", () => {
  const card = { x0: 0, x1: 280, y0: 0, y1: 226 };
  const r = { text: "display anchor · PCS representation · the tail", x0: 8, x1: 366, y0: 110, y1: 120 };
  const v = verifyLayout({ readout: [r], geometry: [], card });
  assert.equal(v.ok, false);
  assert.equal(v.outside.length, 1);
  assert.equal(v.outside[0].x1, 366, "the measured overrun, which is what the canvas clipped");
});

test("the contract names the widths a card must survive", () => {
  // 420x300 measured worse than 280x200, so the smallest card is not the test.
  assert.ok(CONTRACT_WIDTHS.includes(280));
  assert.ok(CONTRACT_WIDTHS.includes(420));
  assert.ok(CONTRACT_WIDTHS.includes(640));
  assert.ok(CONTRACT_WIDTHS.length >= 7);
});

test("bounds cover every rectangle given and nothing when given none", () => {
  const ctx = measurer();
  const rs = ["one", "two longer"].map((t, i) => textRect(ctx, t, "9px m", 8, 20 + i * 12));
  const b = boundsOf(rs);
  assert.ok(b.x1 >= Math.max(...rs.map((r) => r.x1)));
  assert.ok(b.y0 <= Math.min(...rs.map((r) => r.y0)));
  assert.equal(boundsOf([]), null);
  assert.equal(boundsOf(null), null);
});
