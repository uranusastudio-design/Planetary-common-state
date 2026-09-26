/**
 * report-corpus.mjs — prints the tables used in PCS_SEMANTIC_GATE_SHADOW_REPORT.md.
 *
 *   node PCS_OBSERVATORY/semantic-core/report-corpus.mjs
 *
 * Every row is computed from the code at the time of running: the corpus
 * verdict comes from corpus-check.mjs, the old decision from the production
 * pipeline, the new one from the shadow gate. Nothing here is hand-edited.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CORPUS, checkCase } from "./corpus-check.mjs";
import { runSemanticShadow } from "./pcs-semantic-shadow.js";
import { buildUnifiedProductionGraph } from "../pcs-production-unification.js";

const require = createRequire(import.meta.url);
const Core = require("../research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const cell = (s) => String(s ?? "—").replace(/\|/g, "\\|");
const brief = (d) => {
  const id = d.identity.status === "DIRECT_BIND" ? `DIRECT_BIND ${d.identity.primitive.replace("3D.PRIMITIVE.", "")}` : `NOT_BOUND (${d.identity.reasons.join(", ")})`;
  const rep = d.representation.status === "REPRESENTATION_BIND" ? `REP ${d.representation.rule}` : d.representation.status === "NOT_EVALUATED" ? "—" : `no rep (${d.representation.reasons.join(", ")})`;
  return `${d.symbol ? `${d.symbol}: ` : ""}${d.terms.join(" / ")} → ${d.semantic.status}${d.semantic.sense ? ` ${d.semantic.sense}` : ""}; ${id}; ${rep}; build ${d.buildability.status}${d.buildability.reasons.length ? ` (${d.buildability.reasons.join(", ")})` : ""}; place ${d.placement.status}`;
};

async function production(text, id) {
  const artifact = await Core.normalizeTextArtifact({ id, title: id, text, pages: [{ page: 1, text }] });
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

const rows = [];
let pass = 0;
for (const c of CORPUS.cases) {
  const { result, failures } = checkCase(c);
  if (!failures.length) pass += 1;
  rows.push(`| ${c.id} | ${cell(c.text)} | ${cell(result.decisions.map(brief).join("<br>") || "no referent")} | ${failures.length ? `FAIL: ${cell(failures.join("; "))}` : "PASS"} |`);
}
console.log(`### Corpus: ${pass} / ${CORPUS.cases.length} cases hold\n`);
console.log("| Case | Source text | New gate decision (shadow) | Fixture |\n|---|---|---|---|");
console.log(rows.join("\n"));

console.log("\n### Old vs new on production graphs\n");
console.log("| Case | Referent | Old decision (binder) | New decision (gate) | Difference |\n|---|---|---|---|---|");
const tally = {};
const diags = [];
const inputs = [...CORPUS.cases.map((c) => [c.id, c.text]), ["TEST-PAPER", readFileSync(path.join(here, "..", "primitive-binding-test-paper.md"), "utf8")]];
for (const [id, text] of inputs) {
  const { artifact, graph } = await production(text, id);
  const shadow = runSemanticShadow({ artifact, graph });
  for (const c of shadow.comparisons) {
    tally[c.difference] = (tally[c.difference] || 0) + 1;
    if (c.difference === "SAME") continue;
    const o = c.old_decision, n = c.new_decision;
    console.log(`| ${id} | ${cell((c.terms || []).join(" / "))} | ${cell(`${o.kind}${o.primitive ? ` ${o.primitive.replace("3D.PRIMITIVE.", "")}` : ""}${o.reason ? ` (${o.reason})` : ""}`)} | ${cell(n ? `${n.kind}${n.primitive ? ` ${String(n.primitive).replace("3D.PRIMITIVE.", "")}` : ""} — ${c.reason ?? ""}` : "—")} | ${c.difference} |`);
  }
  for (const d of shadow.diagnostics) if (d.code !== "SKETCH_NOT_ASSESSED") diags.push(`| ${id} | ${d.code} | ${d.severity} | ${cell(d.representation ?? d.old_math_view_branch ?? "")} | ${cell((d.new_referents || []).map((r) => `${r.terms.join("/")}: ${r.identity ?? ""} ${(r.identity_reasons || r.reasons || []).join(",")}`).join("; "))} |`);
}
console.log(`\nDifference tally over ${inputs.length} inputs: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(", ")}`);
console.log("\n### Diagnostics (canonical sphere, sketch panel)\n\n| Input | Code | Severity | Path / term | New gate on the related referents |\n|---|---|---|---|---|");
console.log(diags.join("\n"));
