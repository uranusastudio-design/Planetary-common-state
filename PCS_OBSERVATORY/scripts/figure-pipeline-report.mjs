/**
 * How far is this paper from a figure?
 *
 * Reads any paper the workspace can read, runs the analyser it already uses,
 * and traces every representation it detects to the stage where it stops.
 * It is a measurement, not a fixture: point it at a PDF-extracted text file
 * and it reports that paper, not a document chosen because it passes.
 *
 *   pdftotext paper.pdf paper.txt
 *   node PCS_OBSERVATORY/scripts/figure-pipeline-report.mjs paper.txt [more.txt ...]
 *
 * Exit code is 0 when at least one representation reaches a figure and 1 when
 * none does — so "this paper produces nothing" is a result a pipeline can act
 * on rather than a number someone has to read.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const Core = require(join(here, "../research-workspace.js"));
const { tracePaper, STAGE } = await import(join(here, "../pcs-figure-pipeline.js"));
const { bindingFor } = await import(join(here, "../pcs-representation-binding.js"));

// `--out DIR` takes a value, so the value is consumed with the flag rather
// than falling through to the input list and being read as a paper.
const argv = process.argv.slice(2);
const files = [];
let outDir = null;
for (let i = 0; i < argv.length; i += 1) {
  if (argv[i] === "--out") { outDir = argv[i + 1] ? resolve(argv[i + 1]) : null; i += 1; continue; }
  if (argv[i].startsWith("--")) continue;
  files.push(argv[i]);
}
if (!files.length) {
  console.error("usage: node figure-pipeline-report.mjs <paper.txt> [...] [--out dir]  (pdftotext output)");
  process.exit(2);
}

let anyDrawn = false;
const unknownTerms = new Set();

for (const file of files) {
  const name = basename(file);
  const text = readFileSync(file, "utf8");
  const profile = Core.buildMathematicalRepresentationProfile({ artifactId: name, text });
  const report = tracePaper(profile);

  console.log(`\n${"═".repeat(74)}`);
  console.log(`${name}   ${text.length.toLocaleString()} chars   primary: ${profile.primary_representation.value}`);
  console.log("═".repeat(74));

  if (!report.total) {
    console.log("  no representation detected — nothing to draw, and nothing withheld");
    continue;
  }

  console.log(`  ${"rank".padEnd(5)}${"representation".padEnd(18)}${"stage".padEnd(10)}why`);
  for (const t of report.traces) {
    if (t.reason === "NOT_IN_BINDING_TABLE") unknownTerms.add(t.representation);
    if (t.stage === STAGE.DRAWN) anyDrawn = true;
    console.log(
      `  ${String(t.rank ?? "-").padEnd(5)}${t.representation.padEnd(18)}${t.stage.padEnd(10)}` +
      (t.stage === STAGE.DRAWN ? "figure produced" : `${t.reason}${t.note ? " — " + t.note : ""}`),
    );
    if (outDir && t.svg) {
      mkdirSync(outDir, { recursive: true });
      writeFileSync(join(outDir, `${name.replace(/\W+/g, "-")}-${t.representation.toLowerCase()}.svg`), t.svg);
    }
  }

  console.log("");
  console.log(`  reached a figure: ${report.drawn} of ${report.total}`);
  for (const [reason, count] of Object.entries(report.byReason).sort((a, b) => b[1] - a[1])) {
    console.log(`  ${String(count).padStart(3)}  ${reason}`);
  }
}

if (unknownTerms.size) {
  console.log("");
  console.log(`terms the analyser emits that the binding table has never been told about: ${[...unknownTerms].join(", ")}`);
  console.log("each one is reported here rather than defaulting to NOT_IMPLEMENTED, which would hide it");
}

console.log("");
console.log(anyDrawn ? "at least one figure is producible" : "no figure is producible from any input");
process.exitCode = anyDrawn ? 0 : 1;
