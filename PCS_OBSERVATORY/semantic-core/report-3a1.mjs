/**
 * report-3a1.mjs — prints the generated tables of PCS_SEMANTIC_GATE_SHADOW_3A1_REPORT.md.
 *
 *   node PCS_OBSERVATORY/semantic-core/report-3a1.mjs
 *
 * Every row is computed at run time from the fixture, the gate, the producer
 * inventory and real production graphs. Nothing is hand-edited. These tables
 * describe the implementation; they are not independent evidence of it.
 */
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "../pcs-math-structure-bridge.js";
import { CORPUS, checkCase } from "./corpus-check.mjs";
import { analyseSemantics } from "./pcs-semantic-gate.js";
import { runSemanticShadow } from "./pcs-semantic-shadow.js";
import { PRODUCERS, COVERAGE } from "./pcs-semantic-producers.js";
import { REGISTRY } from "./pcs-semantic-registry.js";
import { buildUnifiedProductionGraph } from "../pcs-production-unification.js";

const require = createRequire(import.meta.url);
const Core = require("../research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const cell = (s) => String(s ?? "—").replace(/\|/g, "\\|").replace(/\n/g, " ");
const sentenceWith = (text, words) => {
  const sentences = String(text).split(/(?<=[.!?。])\s+|\n+/);
  const hit = sentences.find((x) => words.some((w) => w && x.toLowerCase().includes(String(w).toLowerCase())));
  return (hit || sentences[0] || "").trim();
};
const brief = (d) => `${d.symbol ? `${d.symbol}: ` : ""}${d.terms.join(" / ")} → ${d.semantic.status}${d.semantic.sense ? ` ${d.semantic.sense}` : ""}; ${d.identity.status}${d.identity.reasons.length ? ` (${d.identity.reasons.join(", ")})` : ""}; build ${d.buildability.status}${d.buildability.reasons.length ? ` (${d.buildability.reasons.join(", ")})` : ""}`;

async function production(text, id) {
  const artifact = await Core.normalizeTextArtifact({ id, title: id, text, pages: [{ page: 1, text }] });
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

const RICH = [
  ["RICH-1", "We study the velocity field u of an incompressible fluid flow. Let R be a rotation matrix in SO(3). The metric has a coordinate singularity at r = 2M."],
  ["RICH-2", "The manifold is homeomorphic to the three-sphere S^3. A state trajectory x: [0,T] -> R^3 is continuous. The function f(x) = x^2 is continuous."],
  ["RICH-3", "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A), then a = {aij }, where aij ∈ A."],
  ["RICH-4", "A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1"],
  ["RICH-5", "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. Consider a periodic orbit of the flow."],
];

// ── core witnesses ─────────────────────────────────────────────────────────
console.log("### Core witnesses (§4)\n\n| Witness | Source text | New gate decision |\n|---|---|---|");
for (const [w, t] of [["A", "A sphere of radius 1 m."], ["B", "A sphere of radius 1 km."], ["B (pair)", "A sphere of radius 1 m. A sphere of radius 1 km."],
  ["C", "The nilpotent cone has r = 3 and h = 4."], ["D", "Let C be the nilpotent cone. The cone C has radius 2."],
  ["E", "A right circular cone has radius 3 cm and height 4 cm."], ["F", "The manifold is homeomorphic to the three-sphere S^3."]]) {
  const r = analyseSemantics(t);
  console.log(`| ${w} | ${cell(t)} | ${cell(r.decisions.map((d) => `${brief(d)}; params ${d.parameters.map((p) => `${p.name}=${p.value}${p.unit_text ? ` ${p.unit_text}` : ""} (${p.origin})`).join(", ") || "none"}`).join("<br>"))} |`);
}

// ── changed fixtures ─────────────────────────────────────────────────────────
console.log("\n### Changed fixtures (HUMAN_DECISION_D1_CORRECTION)\n\n| Case | Source text | Old expectation (identity / semantic) | New expectation | Reason |\n|---|---|---|---|---|");
const idOf = (e) => (e.referents || []).map((r) => `${JSON.stringify(r.match)}: ${r.semantic_status ?? "—"} / ${r.identity?.status ?? "—"}${r.identity?.reasons ? ` (${r.identity.reasons.join(",")})` : ""}${r.buildability ? ` / build ${r.buildability.status}${r.buildability.reasons ? ` (${r.buildability.reasons.join(",")})` : ""}` : ""}`).join("<br>") + (e.no_direct_bind ? "<br>no_direct_bind" : "");
for (const { case: id } of CORPUS.d1_corrections) {
  const c = CORPUS.cases.find((x) => x.id === id); const h = c.history.at(-1);
  console.log(`| ${id} | ${cell(c.text)} | ${cell(idOf(h.old_expectation))} | ${cell(idOf(h.new_expectation))} | ${cell(h.reason.replace(/^Human decision D1 correction \(Phase 3A\.1\): /, "").slice(0, 240))} |`);
}

// ── corpus ─────────────────────────────────────────────────────────────────
let pass = 0; const failing = [];
for (const c of CORPUS.cases) { const { failures } = checkCase(c); if (failures.length) failing.push(c.id); else pass += 1; }
console.log(`\n### Corpus: ${pass} / ${CORPUS.cases.length} cases hold${failing.length ? ` — failing: ${failing.join(", ")}` : ""}`);

// ── producer inventory ─────────────────────────────────────────────────────
console.log("\n### Producer inventory\n\n| PRODUCER_ID | MODULE | ENTRY FUNCTION | INPUT TYPE | CURRENT ADMISSION RULE | OUTPUT TYPE | VISIBLE PATH | SEMANTIC SHADOW COVERAGE | BYPASS POSSIBLE? |\n|---|---|---|---|---|---|---|---|---|");
for (const p of PRODUCERS) console.log(`| ${p.id} | ${cell(p.module)} | ${cell(p.entry)} | ${cell(p.input)} | ${cell(p.admission)} | ${cell(p.output)} | ${cell(p.visible)} | ${p.coverage} | ${cell(p.bypass)} |`);

// ── coverage matrix over real production graphs ──────────────────────────────
const inputs = [...CORPUS.cases.map((c) => [c.id, c.text]), ["TEST-PAPER", readFileSync(path.join(here, "..", "primitive-binding-test-paper.md"), "utf8")], ...RICH];
const agg = {}; const diag = {}; const tally = {}; const senseUse = new Map(); const ruleUse = new Map(); const phenUse = new Map();
for (const [id, text] of inputs) {
  const { artifact, graph } = await production(text, id);
  const sh = runSemanticShadow({ artifact, graph });
  for (const c of sh.comparisons) tally[c.difference] = (tally[c.difference] || 0) + 1;
  for (const d of sh.decisions) {
    if (d.semantic.sense && !senseUse.has(d.semantic.sense)) senseUse.set(d.semantic.sense, sentenceWith(text, d.terms));
    if (d.representation.rule && !ruleUse.has(d.representation.rule)) ruleUse.set(d.representation.rule, sentenceWith(text, d.terms));
  }
  for (const [pid, records] of Object.entries(sh.producers.records)) {
    const a = agg[pid] ??= { inputs: 0, candidates: 0, classified: 0, unknown: 0, na: 0, declared: 0, bind: 0, notBound: 0 };
    if (records.length) a.inputs += 1;
    for (const r of records) {
      a.candidates += 1;
      if (r.semantic.status === "UNKNOWN") a.unknown += 1; else if (r.semantic.status === "NOT_APPLICABLE") a.na += 1; else a.classified += 1;
      if (r.shadow_decision === "OBSERVED_DECLARED") a.declared += 1;
      if (r.shadow_decision === "DIRECT_BIND" || r.shadow_decision === "REPRESENTATION_BIND") a.bind += 1;
      if (r.shadow_decision === "NOT_BOUND") a.notBound += 1;
      for (const dg of r.diagnostics || []) { const k = String(dg).split(" ")[0]; if (k && !Object.values({ a: "SAME" }).includes(k)) diag[`${pid} · ${k}`] = (diag[`${pid} · ${k}`] || 0) + 1; }
      if ((pid === "P08-PHENOMENON-SCHEMATIC") && r.semantic.sense && !phenUse.has(r.semantic.sense)) phenUse.set(r.semantic.sense, sentenceWith(text, [...String(text).matchAll(r.semantic.sense === "MATH.SINGULARITY" ? /singular\w*/gi : /rotation\s+\w+|SO\(\d\)/gi)].map((m) => m[0])));
    }
  }
}
console.log(`\n### Producer coverage matrix (${inputs.length} inputs: ${CORPUS.cases.length} corpus cases, the test paper, ${RICH.length} mixed papers)\n\n| Producer | Coverage | Inputs with candidates | Candidates = records | Classified (KNOWN/AMBIGUOUS) | UNKNOWN | NOT_APPLICABLE | OBSERVED_DECLARED | Bind in shadow | NOT_BOUND in shadow |\n|---|---|---|---|---|---|---|---|---|---|`);
for (const p of PRODUCERS) {
  const a = agg[p.id];
  if (!a) { console.log(`| ${p.id} | ${p.coverage} | — | — (not observed: ${cell(p.bypass.slice(0, 60))}) | — | — | — | — | — | — |`); continue; }
  console.log(`| ${p.id} | ${p.coverage} | ${a.inputs} | ${a.candidates} | ${a.classified} | ${a.unknown} | ${a.na} | ${a.declared} | ${a.bind} | ${a.notBound} |`);
}
console.log("\n### Diagnostics raised (producer · code: count)\n");
for (const [k, v] of Object.entries(diag).sort()) console.log(`- ${k}: ${v}`);
console.log(`\n### Old vs new (text primitives, P01): ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(", ")}`);

// ── registry review table ────────────────────────────────────────────────────
console.log("\n### Registry review table (entries used by the corpus or the observed inputs; all PROPOSED)\n\n| TERM / PATTERN | PROPOSED SEMANTIC SENSE | IDENTITY_BIND_ALLOWED? | REPRESENTATION_BIND_ALLOWED? | EVIDENCE REQUIREMENT | EXAMPLE | STATUS |\n|---|---|---|---|---|---|---|");
const geomReq = (g) => `establishing modifier (${g.establishing.join(", ") || "none"}) OR compatible stated parameter OR stated coordinates / ambient ℝ³; no specialised modifier${g.requires_establishing ? "; head requires an establishing modifier" : ""}`;
for (const g of REGISTRY.geometric) if (senseUse.has(g.id)) console.log(`| ${cell([g.head.toLowerCase(), ...Object.keys(g.zh || {})].join(", "))} | ${g.id} | ${g.primitive ? `YES → ${g.primitive}` : "NO (no frozen primitive: NOT_IMPLEMENTED)"} | NO | ${cell(geomReq(g))} | ${cell(senseUse.get(g.id).slice(0, 90))} | ${g.review_status} |`);
for (const s of REGISTRY.non_geometric) if (senseUse.has(s.id)) console.log(`| ${cell([...s.phrases, ...(s.zh || [])].join(", "))} | ${s.id} | NO | ${s.rules?.length ? `YES via ${s.rules.join(", ")}` : "NO (no registered rule)"} | full-phrase match | ${cell(senseUse.get(s.id).slice(0, 90))} | ${s.review_status} |`);
if (senseUse.has(REGISTRY.sphere_k.id)) console.log(`| S^k, k-sphere, three-sphere, hypersphere | ${REGISTRY.sphere_k.id} | NO | k = 2 only, via ${REGISTRY.sphere_k.rules.join(", ")} | notation; k ≠ 2 → DIMENSION_MISMATCH | ${cell(senseUse.get(REGISTRY.sphere_k.id).slice(0, 90))} | ${REGISTRY.sphere_k.review_status} |`);
if (senseUse.has(REGISTRY.manifold.id)) console.log(`| manifold (+ ${REGISTRY.manifold.modifiers.slice(0, 6).join(", ")}, …) | ${REGISTRY.manifold.id} | NO | YES via REP.SKETCH.MANIFOLD_CONTRACTING_LOOP, only when SIMPLY_CONNECTED is STATED and not negated | stated property | ${cell(senseUse.get(REGISTRY.manifold.id).slice(0, 90))} | ${REGISTRY.manifold.review_status} |`);
for (const r of REGISTRY.rules) if (ruleUse.has(r.id)) console.log(`| rule ${r.id} | (representation rule) | — | YES → ${r.primitive} | requires ${JSON.stringify(r.requires || [])}; refused if the source negates ${JSON.stringify(r.asserts || [])} | ${cell(ruleUse.get(r.id).slice(0, 90))} | ${r.review_status} |`);
for (const s of REGISTRY.phenomenon_senses) if (phenUse.has(s.id)) console.log(`| ${cell(s.pattern.slice(0, 90))}… | ${s.id} (family ${s.family}, not physical) | NO | NO | phrase pattern in the phenomenon's own evidence | ${cell(phenUse.get(s.id).slice(0, 90))} | ${s.review_status} |`);
const unusedGeom = REGISTRY.geometric.filter((g) => !senseUse.has(g.id)).map((g) => g.id);
const unusedNg = REGISTRY.non_geometric.filter((s) => !senseUse.has(s.id)).map((s) => s.id);
console.log(`\nRegistry entries not used by any corpus case or observed input (omitted above): ${[...unusedGeom, ...unusedNg].join(", ") || "none"}`);
console.log(`\nCoverage classes present: ${[...new Set(PRODUCERS.map((p) => p.coverage))].join(", ")}; NOT_OBSERVED producers: ${PRODUCERS.filter((p) => p.coverage === COVERAGE.NOT_OBSERVED).map((p) => p.id).join(", ")}`);
