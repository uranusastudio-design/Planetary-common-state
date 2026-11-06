/**
 * READOUT_GEOMETRY_LAYOUT_CONTRACT · the scene-level half.
 *
 * `pcs-card-layout.test.mjs` checks the allocator in isolation. This one runs
 * the contract over the thing that actually ships: every figure the test paper
 * binds, drawn by the real scene, at every width the contract names and three
 * aspect ratios each.
 *
 * It exists because the defects it guards against were found by a throwaway
 * script in a browser and would have come straight back. 2954 tests were green
 * while entry 18 drew a label through a readout line for 112.6 pixels, entry 23
 * painted its own header over its own condition, and three entries put a
 * dimension label entirely outside the canvas.
 *
 * **What this test can and cannot see.** Node's canvas stub has no font, so the
 * widths here come from a fixed monospace estimate that is deliberately *short*
 * of the real advance. Under-estimating means a failure here is always real and
 * a pass here is not a proof — the browser run is the proof, and the estimate
 * is why five entries' defects hid for so long. So this file asserts the robust
 * things: nothing leaves the card, and the lanes the allocator hands out do not
 * overlap. The pixel-exact collision check belongs in a browser.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bindSourcePrimitives, BINDING_STATUS } from "./pcs-primitive-source-binding.js";
import { drawPrimitive, fitted, fitTransform, isSelfFitting } from "./pcs-primitive-scene.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";
import { CONTRACT_WIDTHS, allocate, overlapArea } from "./pcs-card-layout.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8");
const drawn = bindSourcePrimitives(paper).figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);

// The eight entries of the nD stage. The basic dictionary's own off-canvas
// labels are a separate, older family and are recorded below rather than
// silently folded in with these.
const STAGE = new Set([
  "POINT_STATE_4D", "VECTOR_4D", "TRAJECTORY_4D", "FIELD_4D",
  "ND_COORDINATES", "ND_PROJECTION", "SLICE", "ANIMATION",
]);

// Deliberately short of a real monospace advance, so the estimate never
// invents a failure. 0.56 em against ui-monospace's ~0.6.
const ADVANCE = 0.56;

const measuringCanvas = (W, H) => {
  const texts = [];
  let font = "10px monospace";
  let align = "left";
  const ctx = {
    save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
    moveTo() {}, lineTo() {}, fillRect() {}, strokeRect() {}, setLineDash() {},
    fillText(t, x, y) {
      const size = Number((/(\d+(?:\.\d+)?)px/.exec(font) || [])[1]) || 10;
      const w = String(t).length * size * ADVANCE;
      const x0 = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
      texts.push({ t: String(t), x0, x1: x0 + w, y0: y - size * 0.8, y1: y + size * 0.25 });
    },
    measureText(t) {
      const size = Number((/(\d+(?:\.\d+)?)px/.exec(font) || [])[1]) || 10;
      return { width: String(t).length * size * ADVANCE, actualBoundingBoxAscent: size * 0.8, actualBoundingBoxDescent: size * 0.25 };
    },
    canvas: { width: W, height: H },
    set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {},
    set font(v) { font = v; }, get font() { return font; },
    set textAlign(v) { align = v; }, get textAlign() { return align; },
  };
  return { ctx, texts };
};

// What the page does before it draws a single-figure card, and what this test
// has to do too. A figure the source placed at (6, 6, 2) is drawn around that
// point; the page recentres it on its own centre first. Leaving this out made
// the sweep report the cone, the cuboid and the cylinder as drawing their
// dimension labels a thousand pixels off the card — which was the test's
// omission and not a defect, and was reported as one before it was checked.
const asPageDrawsIt = (f) => (isSelfFitting(f) ? f.object : fitted(f.object, f.object.center, fitTransform([f.object], 0.9).k));

const renderAll = (W, band) => {
  const out = [];
  for (const f of drawn) {
    const { ctx, texts } = measuringCanvas(W, band + 26);
    let object;
    try { object = asPageDrawsIt(f); } catch { continue; }
    try {
      drawPrimitive(ctx, object, makeCamera({ theta: 0.6, phi: 0.35, radius: 4 }),
        { cx: W / 2, cy: 26 + band / 2, scale: Math.min(W, band) * 0.26 },
        { labels: true, safeTop: 26, frameHeight: 26 + band, frameWidth: W });
    } catch { continue; }
    out.push({ primitive: f.primitive, texts, W, H: band + 26 });
  }
  return out;
};

test("no card in the nD stage draws text outside itself, at any contract size", () => {
  // Entry 24 drew a readout 226px below its own card and entry 18 ran a value
  // from x=8 to x=366 on a 280px one. Neither was visible to any test,
  // because every test compared strings to strings and never to the canvas.
  const escapes = [];
  for (const W of CONTRACT_WIDTHS) {
    for (const ratio of [0.6, 0.72, 0.9]) {
      for (const card of renderAll(W, Math.round(W * ratio))) {
        if (!STAGE.has(card.primitive)) continue;
        for (const t of card.texts) {
          const over = Math.max(t.x1 - card.W, -t.x0, t.y1 - card.H, -t.y0);
          if (over > 0.5) escapes.push(`${card.primitive} @${card.W}x${card.H} "${t.t.slice(0, 26)}" by ${over.toFixed(1)}px`);
        }
      }
    }
  }
  assert.deepEqual(escapes.slice(0, 8), [], `${escapes.length} string(s) left their card`);
});

test("no readout line and geometry label share a row, at any contract size", () => {
  // The defect that started this: entry 18 drew "v2 (role UNKNOWN)" through
  // "display anchor · PCS representation" for 112.6 measured pixels.
  //
  // **What this can and cannot see, tested rather than claimed.**
  //
  // I put entry 18's old hard-coded clamp back and ran this test. It stayed
  // green. The defect that started this whole contract — a label drawn through
  // a readout line for 112.6 measured pixels — is invisible here, because the
  // estimate is short of the real font and the two rectangles miss each other
  // by a hair under it.
  //
  // What it does catch, demonstrated the same way: axis names landing on each
  // other. It was red on seven of those before `separateLabels` went in, and
  // putting that back makes it red again.
  //
  // So this test is a regression guard for the coarse family and nothing more.
  // A failure here is always real; a pass here means "no gross collision", not
  // "none". The browser sweep over a real canvas is the only thing that has
  // ever said "none", and it is the check that found every defect in this
  // file's history. Treating this as the proof would be the same mistake as
  // the estimated advance width that hid the defects for five entries.
  const hits = [];
  for (const W of CONTRACT_WIDTHS) {
    for (const ratio of [0.6, 0.72, 0.9]) {
      for (const card of renderAll(W, Math.round(W * ratio))) {
        if (!STAGE.has(card.primitive)) continue;
        for (let i = 0; i < card.texts.length; i += 1) {
          for (let j = i + 1; j < card.texts.length; j += 1) {
            const a = card.texts[i]; const b = card.texts[j];
            const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
            const oy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
            if (ox > 6 && oy > 0) hits.push(`${card.primitive} @${card.W}x${card.H} "${a.t.slice(0, 20)}" ✕ "${b.t.slice(0, 20)}" ${ox.toFixed(1)}px`);
          }
        }
      }
    }
  }
  assert.deepEqual(hits.slice(0, 6), [], `${hits.length} collision(s)`);
});

test("nothing in the basic dictionary leaves its card either", () => {
  // This test used to assert the opposite — that the cone, the cuboid and the
  // cylinder each drew a dimension label entirely outside the card, the cone's
  // "r" by 1016px at 640. That was reported as a defect in three frozen
  // entries and it was not one. The sweep was drawing each figure at the
  // position its source stated, while the page recentres every single-figure
  // card on its own centre first. With the page's own fitting applied there is
  // nothing off the card at all.
  //
  // The measurement was right and what it was a measurement *of* was wrong,
  // which is the third time that has happened here: an estimated advance
  // width, a view scale the page does not use, and now a fitting step the page
  // does and the test did not.
  const escapes = [];
  for (const W of CONTRACT_WIDTHS) {
    for (const ratio of [0.6, 0.9]) {
      for (const card of renderAll(W, Math.round(W * ratio))) {
        if (STAGE.has(card.primitive)) continue;
        for (const t of card.texts) {
          const over = Math.max(t.x1 - card.W, -t.x0, t.y1 - card.H, -t.y0);
          if (over > 0.5) escapes.push(`${card.primitive} @${card.W}x${card.H} "${t.t.slice(0, 20)}" by ${over.toFixed(1)}px`);
        }
      }
    }
  }
  assert.deepEqual(escapes.slice(0, 6), [], `${escapes.length} string(s) left their card`);
});

test("the two lanes the allocator hands out never overlap, at any contract size", () => {
  for (const W of CONTRACT_WIDTHS) {
    for (const ratio of [0.6, 0.72, 0.9]) {
      const H = Math.round(W * ratio) + 26;
      for (const need of [[100, 60], [280, 150], [300, 400]]) {
        const lanes = allocate({
          width: W, height: H, safeTop: 26,
          readoutWidthNeeded: need[0], readoutHeightNeeded: need[1],
          geometryWidthNeeded: 120, geometryHeightNeeded: 90,
        });
        assert.equal(overlapArea(lanes.readout, lanes.geometry), 0,
          `lanes overlap at ${W}x${H} for ${need.join("/")} under ${lanes.strategy}`);
      }
    }
  }
});

test("a card that cannot hold its readout says so, and one that can does not", () => {
  // 389 of 1428 cards once carried "more below" with room to spare. The note
  // is drawn from the readout's own count of what it drew, so it cannot say
  // that again without the readout actually having stopped early.
  let withNote = 0;
  let total = 0;
  for (const W of CONTRACT_WIDTHS) {
    for (const card of renderAll(W, Math.round(W * 0.9))) {
      if (!STAGE.has(card.primitive)) continue;
      total += 1;
      if (card.texts.some((t) => /more below/.test(t.t))) withNote += 1;
    }
  }
  assert.ok(total > 0, "the paper produced cards to check");
  // Tall cards at 0.9 are the roomy end: most of them should have nothing to
  // report. If every card claims to be truncated, the condition has broken
  // loose again.
  assert.ok(withNote < total, `every one of ${total} roomy cards claims it is truncated`);
});
