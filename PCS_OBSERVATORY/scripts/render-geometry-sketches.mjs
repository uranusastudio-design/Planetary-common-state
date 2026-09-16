/**
 * Renders every view in the phenomenon-geometry library to SVG, plus a contact
 * sheet for looking at them together.
 *
 * The figures are generated, never committed: they are a function of the view
 * list and the renderer, and a committed copy is one that can disagree with
 * the code that claims to produce it.
 *
 *   node PCS_OBSERVATORY/scripts/render-geometry-sketches.mjs [outDir]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const { runViews } = await import(join(here, "../pcs-kakeya-rain-views.js"));
const { runPhenomenonViews, sharedStructure } = await import(join(here, "../pcs-phenomenon-views.js"));
const { renderSketchSvg, rendererCoverage } = await import(join(here, "../pcs-geometry-svg.js"));

const outDir = resolve(process.argv[2] ?? join(here, "../artifacts/geometry-sketches"));
mkdirSync(outDir, { recursive: true });

const rows = [];
const cells = [];

const allViews = [
  ...runViews().map((v) => ({ id: v.spec.sketch_id, label: v.spec.sketch_id, sketch: v.sketch })),
  ...runPhenomenonViews().map((v) => ({ id: v.id, label: `${v.id} ${v.name_zh}`, sketch: v.sketch })),
];
for (const view of allViews) {
  const { svg, drawn, refused, complete } = renderSketchSvg(view.sketch, { width: 380, height: 430 });
  writeFileSync(join(outDir, `${view.id}.svg`), svg);
  rows.push({ id: view.label, drawn: [...new Set(drawn)], refused, complete });
  cells.push(`<figure style="margin:0"><div>${svg}</div></figure>`);
}

writeFileSync(join(outDir, "contact-sheet.html"), [
  '<meta charset="utf-8"><title>PCS geometry sketches</title>',
  "<style>body{background:#eef1f5;font:12px system-ui;margin:0;padding:14px}",
  ".grid{display:grid;grid-template-columns:repeat(auto-fill,380px);gap:12px}",
  "figure div{background:#fff;border:1px solid #c7ced8}</style>",
  `<div class="grid">${cells.join("")}</div>`,
].join(""));

const coverage = rendererCoverage();
for (const row of rows) {
  console.log(
    row.id.padEnd(26),
    row.drawn.join(" ").padEnd(50),
    row.complete ? "complete" : `NOT DRAWN: ${row.refused.join(",")}`,
  );
}
console.log("");
console.log(`${rows.length} figures -> ${outDir}`);
console.log(`renderer covers ${coverage.supported}/${coverage.declared} declared kinds`);
console.log(`still unsupported: ${coverage.unsupported.join(", ")}`);
console.log("");
console.log("phenomena sharing a geometric rule (same shape; no claim of same mechanism):");
for (const group of sharedStructure()) {
  if (group.shares_structure) console.log(`  ${group.rule.padEnd(20)} ${group.members.join(", ")}`);
}

// An incomplete figure is not a build failure — it is a reported gap — but the
// exit code says so, because a pipeline that treats a partial picture as a
// finished one is the thing this subsystem exists to prevent.
process.exitCode = rows.every((r) => r.complete) ? 0 : 1;
