/**
 * The check that cost minutes and found what 2910 green tests did not.
 *
 * Entry 24's clock heading was painted into its readout's first label, and
 * nothing in the suite said so because the suite tests what was computed and
 * the page is where it is read. This scan is that page check, made cheap: it
 * draws every figure the test paper binds, at six card widths, onto a canvas
 * that records where each string was put, and reports any two strings that
 * share a line and overlap in x.
 *
 * It is a scan and not a test, deliberately. It reports candidates; the text
 * widths are estimated from the font the card set, so a hit is a place to go
 * and measure rather than a verdict. Three of the entries it names are frozen,
 * and a frozen entry's renderer does not change without Alvin's own words.
 *
 *     node card-collision-scan.mjs
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bindSourcePrimitives, BINDING_STATUS } from "./pcs-primitive-source-binding.js";
import { drawPrimitive } from "./pcs-primitive-scene.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8");
const drawn = bindSourcePrimitives(paper).figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);
const WIDTHS = [180, 220, 260, 320, 420, 640];

const hits = [];
for (const f of drawn) {
  for (const width of WIDTHS) {
    const texts = [];
    let font = "10px monospace";
    const ctx = {
      save() {}, restore() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
      moveTo() {}, lineTo() {}, fillRect() {}, strokeRect() {}, setLineDash() {},
      fillText(t, x, y) {
        const size = Number((/(\d+(?:\.\d+)?)px/.exec(font) || [])[1] ?? 10);
        // ui-monospace advances about 0.6 em. 0.56 is deliberately short of
        // that, so the scan under-reports rather than crying wolf.
        texts.push({ t: String(t), x, y, w: String(t).length * size * 0.56, size });
      },
      measureText: (t) => ({ width: String(t).length * 5.4 }),
      canvas: { width, height: 300 },
      set fillStyle(v) {}, set strokeStyle(v) {}, set lineWidth(v) {}, set font(v) { font = v; }, set textAlign(v) {},
    };
    try {
      drawPrimitive(ctx, f.object, makeCamera({}), { cx: width / 2, cy: 150, scale: 30 }, { frameWidth: width, safeTop: 6 });
    } catch { continue; }
    for (let i = 0; i < texts.length; i += 1) {
      for (let j = i + 1; j < texts.length; j += 1) {
        const a = texts[i]; const b = texts[j];
        const sameLine = Math.abs(a.y - b.y) < Math.max(a.size, b.size) * 0.9;
        const overlapX = a.x < b.x + b.w && b.x < a.x + a.w;
        if (sameLine && overlapX) {
          hits.push({ primitive: f.primitive, width, a: a.t, b: b.t, overlap: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) });
        }
      }
    }
  }
}

const seen = new Set();
const unique = hits.filter((h) => {
  const k = `${h.primitive}|${h.a}|${h.b}`;
  if (seen.has(k)) return false;
  seen.add(k);
  return true;
});
console.log(unique.length === 0 ? "no overlapping text at any width" : `${unique.length} candidate collision(s):`);
for (const h of unique.sort((x, y) => y.overlap - x.overlap)) {
  console.log(`  ${h.primitive} @ ${h.width}px  ${h.overlap.toFixed(0)}px  "${h.a.slice(0, 34)}" ✕ "${h.b.slice(0, 34)}"`);
}
