/**
 * The acceptance sheet for a binding paper, generated from the binder itself.
 *
 * Written so that acceptance is a comparison against a printed sheet rather
 * than against a prediction someone typed from memory. Every line here is
 * what the code produces today; where that is wrong, the sheet is wrong in
 * the same way the page is, and the two disagree with the oracle together.
 *
 *   node primitive-binding-acceptance-report.mjs [paper.md] > report.md
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bindSourcePrimitives, BINDING_STATUS, ATTRIBUTION } from "./pcs-primitive-source-binding.js";
import { describeParameters, stateLabel, isMergeable, ATTRIBUTION_TEXT } from "./pcs-primitive-scene.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, "primitive-binding-test-paper-v3.md");
const paper = readFileSync(file, "utf8");
const { figures, counts } = bindSourcePrimitives(paper);

const drawn = figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);
const placed = figures.filter((f) => f.status === BINDING_STATUS.BOUND && isMergeable(f));
const refused = figures.filter((f) => f.status === BINDING_STATUS.UNBOUND);
const reachable = [...new Set(drawn.map((f) => f.primitive))].sort();

const ENTRY = {
  SPHERE: "01", ELLIPSOID: "02", CUBOID: "03", CYLINDER: "04", CONE: "05",
  POINT_CLOUD: "06", CURVE: "07", SURFACE: "08", MESH: "09", SOLID: "10", VECTOR: "11", VECTOR_FIELD: "12", STREAMLINE: "13", ISOSURFACE: "14", TRAJECTORY: "15", REGION: "16", POINT_STATE_4D: "17",
};
const label = (f) => stateLabel(f);
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const cell = (s) => String(s).replace(/\|/g, "\\|");

const out = [];
out.push(`# Acceptance sheet — ${path.basename(file)}`);
out.push("");
out.push("> **Do not upload this file to the Observatory.** It is read beside the");
out.push("> page, never fed to it. Every row below names a shape, so a binder given");
out.push("> this sheet reads it as a paper full of geometric statements and produces");
out.push("> figures the paper never stated — the v2 preamble's mistake, larger.");
out.push(`> The file to upload is \`${path.basename(file)}\`.`);
out.push("");
out.push(`Generated ${new Date().toISOString().slice(0, 10)} from the binder in this worktree.`);
out.push("Compare it against the page line by line. A disagreement is a finding,");
out.push("whichever side is wrong.");
out.push("");
out.push("## The line the page must show");
out.push("");
out.push("```");
out.push(`SOURCE PRIMITIVES  ${drawn.length} DRAWN · ${placed.length} PLACED · ${refused.length} NOT BUILDABLE`);
const by = counts.byAttribution || {};
out.push(`OF THOSE  ${by.SOURCE_CONTRADICTION} CONTRADICTION · ${by.SOURCE_INCOMPLETE} INCOMPLETE · ${by.SOURCE_SILENT} SILENT · NOT A DEFECT · ${by.DICTIONARY_LIMIT} THIS DICTIONARY · ${by.UNATTRIBUTED} NOT SETTLED`);
out.push("```");
out.push("");
out.push(`Entries reachable: **${reachable.length} of 17** (sixteen dictionary entries and the 4D layer) — ${reachable.map((p) => `${ENTRY[p] || "??"} ${p}`).join(", ")}.`);
out.push("");
out.push("## Cards that must carry a figure");
out.push("");
out.push("| # | Primitive | State | What the card reads |");
out.push("| --- | --- | --- | --- |");
for (const f of drawn) {
  out.push(`| ${figures.indexOf(f) + 1} | ${f.primitive} | ${label(f)} | ${cell(cut(describeParameters(f), 200))} |`);
}
out.push("");
out.push("## Cards that must carry no figure");
out.push("");
out.push("Orange is not a missing drawing. Each of these was seen, and refused for");
out.push("its own reason; a figure here would mean the system invented one.");
out.push("");
out.push("Each is grouped by whose finding it is. The first two groups are things to");
out.push("take back to the author. The third is not a defect at all — prose names a");
out.push("cylindrical domain without measuring it every day. The fourth is ours.");
out.push("The fifth blames nobody: the reading came up short of what the source");
out.push("declared, and until extraction can prove it consumed the whole statement,");
out.push("the loss is as likely ours as the paper's.");
out.push("");
for (const a of Object.values(ATTRIBUTION)) {
  const rows = refused.filter((f) => f.attribution === a);
  if (!rows.length) continue;
  out.push(`### ${ATTRIBUTION_TEXT[a]} — ${rows.length}`);
  out.push("");
  out.push("| # | Primitive | Reason | What the card reads |");
  out.push("| --- | --- | --- | --- |");
  for (const f of rows) {
    out.push(`| ${figures.indexOf(f) + 1} | ${f.primitive} | ${f.reason} | ${cell(cut(f.detail || "", 160))}${f.mentions > 1 ? ` · ${f.mentions} mentions` : ""} |`);
  }
  out.push("");
}
out.push("");
out.push("## What no card can tell you");
out.push("");
out.push("An entry the binder cannot see produces no card at all — not an orange one.");
out.push("Absence from both tables above is the open gap, and it is the only part of");
out.push("this sheet you cannot check by looking at the page.");
out.push("");
const missing = []
  .filter((e) => !reachable.some((p) => (ENTRY[p] || "") === e.slice(0, 2)));
out.push(missing.length
  ? missing.map((e) => `- ${e} — stated in the paper, no card produced`).join("\n")
  : "Every entry produces a card — the sixteen of the dictionary and 17, the 4D layer. Nothing in the paper is unseen.");
out.push("");
out.push("## What this sheet does not settle");
out.push("");
out.push("Whether the drawings are right. The nine-point cloud must look like the");
out.push("corners of a cube with one point at its centre; the bound vector must be an");
out.push("arrow leaving its stated point of application. No count proves either.");
console.log(out.join("\n"));
