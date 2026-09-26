/**
 * report-3b.mjs — prints the generated tables of PCS_SEMANTIC_AUTHORITY_CUTOVER_3B_REPORT.md.
 *
 *   node PCS_OBSERVATORY/semantic-core/report-3b.mjs
 *
 * Every row is computed from the production pipeline (checkpoint 0 = the pre-cutover pipeline, reproduced and
 * checked against the census recorded from v4; checkpoint 7 = production). These tables describe the
 * implementation; the independent evidence is the fixtures and the tests.
 */
import { createRequire } from "node:module";
import "../pcs-math-structure-bridge.js";
import { buildUnifiedProductionGraph } from "../pcs-production-unification.js";
import { runCheckpoints } from "./cutover-checkpoints.mjs";
import { PRODUCERS, ADMISSION_ENFORCEMENT } from "./pcs-semantic-producers.js";
import { CORPUS, checkCase } from "./corpus-check.mjs";
import { ADMISSION_RULES } from "./pcs-representation-admission.js";

const require = createRequire(import.meta.url);
const Core = require("../research-workspace.js");
const cell = (s) => String(s ?? "—").replace(/\|/g, "\\|").replace(/\n/g, " ");
async function graph(text, checkpoint) {
  const artifact = await Core.normalizeTextArtifact({ id: "r", title: "r", text, pages: [{ page: 1, text }] });
  return buildUnifiedProductionGraph(artifact, Core.buildResearchGraph, checkpoint === undefined ? undefined : { cutoverCheckpoint: checkpoint });
}
const drawnOf = (g) => g.primitiveFigures.figures.filter((f) => f.status !== "UNBOUND" && f.admission?.status === "ADMITTED");

let pass = 0; const failing = [];
for (const c of CORPUS.cases) (checkCase(c).failures.length ? failing.push(c.id) : pass++);
console.log(`### Corpus: ${pass} / ${CORPUS.cases.length} cases hold${failing.length ? ` — failing: ${failing.join(", ")}` : ""}`);

const { steps } = await runCheckpoints();
console.log("\n### Cutover sequence\n\n| Cutover | Target producers | Producers whose visible candidates changed | Unrelated changes | Visible totals before → after (changed producers) |\n|---|---|---|---|---|");
for (const s of steps) {
  const moved = Object.keys(s.totals_after).filter((k) => s.totals_after[k] !== s.totals_before[k]).map((k) => `${k} ${s.totals_before[k]} → ${s.totals_after[k]}`);
  console.log(`| CUTOVER-${s.cutover} | ${s.targets.join(", ") || "— (no visible candidates)"} | ${s.changed.join(", ") || "none"} | ${s.unrelated.join(", ") || "none"} | ${moved.join("; ") || "no change"} |`);
}
const t0 = steps[0].totals_before, t7 = steps[6].totals_after;
console.log(`\nTotals over ${Object.keys((await runCheckpoints()).stages[0]).length} inputs, pre-cutover → production: ${Object.keys(t0).map((k) => `${k} ${t0[k]} → ${t7[k]}`).join(" · ")}`);

console.log("\n### Suppressed and newly admitted, per cutover (input: producer: items)\n");
for (const s of steps) {
  const sup = [], adm = [];
  for (const [p, list] of Object.entries(s.changes)) for (const c of list) {
    if (c.suppressed?.length) sup.push(`${c.input}: ${p}: ${c.suppressed.join(", ")}`);
    if (c.admitted?.length) adm.push(`${c.input}: ${p}: ${c.admitted.join(", ")}`);
  }
  console.log(`**CUTOVER-${s.cutover}** — suppressed ${sup.length} input-producer pairs, newly admitted ${adm.length}.`);
  if (sup.length) console.log(`\n- Suppressed: ${sup.slice(0, 60).join(" · ")}${sup.length > 60 ? ` · … (${sup.length - 60} more)` : ""}`);
  if (adm.length) console.log(`- Newly admitted: ${adm.slice(0, 60).join(" · ")}${adm.length > 60 ? ` · … (${adm.length - 60} more)` : ""}`);
  console.log("");
}

const WITNESS = [
  ["nilpotent cone", "The nilpotent cone has dimension 2 and r = 3 and h = 4."],
  ["light cone", "Consider the light cone at the event, with h = 1 and radius 2."],
  ["Hilbert cube", "The Hilbert cube has side 1."],
  ["cylinder set", "A cylinder set in the path space with radius 2 and height 3."],
  ["S^3", "The manifold is homeomorphic to the three-sphere S^3."],
  ["unit sphere, no context", "The theorem explicitly concerns a unit sphere and its surface topology."],
  ["球體", "一個球體，半徑 1。"],
  ["UNKNOWN phrase", "A toroidal cone of radius 2 and height 3."],
  ["sphere 1 m", "A sphere of radius 1 m."],
  ["sphere 1 m + 1 km", "A sphere of radius 1 m. A sphere of radius 1 km."],
  ["right circular cone", "A right circular cone has radius 3 cm and height 4 cm."],
  ["+x cone", "A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0)."],
  ["S^2 (representation)", "Let X be homeomorphic to S^2."],
  ["Riemann sphere (representation)", "The Riemann sphere of radius 1 centered at (0, 0, 0)."],
  ["球面 radius 1", "一個球面，半徑 1。"],
  ["cylinder radius −1", "A cylinder of radius -1 and height 2."],
  ["cylinder not a valid solid", "A cylinder of radius 1 and height 2 is not a valid solid."],
  ["cylinder not a solid", "A cylinder of radius 1 and height 2 is not a solid."],
  ["cone, base only", "A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, -3)."],
  ["cone, ambiguous point", "A cone of radius 1 and height 3 is centered at (5, 5, 0)."],
];
console.log("\n### Production witnesses (pre-cutover → production)\n\n| Witness | Text | Pre-cutover visible | Production visible | Canonical admission (P01 / P03) |\n|---|---|---|---|---|");
for (const [name, text] of WITNESS) {
  const old = await graph(text, 0), now = await graph(text);
  const oldVis = [...old.primitiveFigures.figures.filter((f) => f.status !== "UNBOUND").map((f) => `${f.primitive} ${f.status}`), ...(!old.primitiveFigures.counts.bound && !old.structuralScientificFigures.length && old.mathematicalRendererProfile.objects.some((o) => o.type === "SPHERE") ? ["canonical 01 SPHERE (profile renderer)"] : [])];
  const nowVis = drawnOf(now).map((f) => `${f.primitive} ${f.admission.binding}${f.pose ? " · ROTATED" : ""} · ${f.status}`);
  const ents = now.representationAdmission.entries.filter((e) => ["P01-SOURCE-PRIMITIVE", "P03-CANONICAL-PROFILE-3D"].includes(e.producer_id) && (e.producer_id === "P01-SOURCE-PRIMITIVE" || e.representation_type?.startsWith("CANONICAL")));
  console.log(`| ${name} | ${cell(text)} | ${cell(oldVis.join("; ") || "nothing")} | ${cell(nowVis.join("; ") || "nothing")} | ${cell(ents.map((e) => `${e.producer_id.slice(0, 3)} ${e.admission} ${e.binding}${e.reason ? ` (${e.reason})` : ""}`).join("; "))} |`);
}

console.log("\n### Buildability and placement (production)\n\n| Witness | Identity | Buildability | Parameter validation | Placement | Pose |\n|---|---|---|---|---|---|");
for (const [name, text] of WITNESS.filter(([n]) => /cone|cylinder|sphere 1 m$|球面/.test(n))) {
  const now = await graph(text);
  for (const d of now.representationAdmission.decisions.filter((x) => x.identity === "DIRECT_BIND")) {
    const f = now.primitiveFigures.figures.find((x) => x.admission?.entry_id?.endsWith(d.referent_id));
    console.log(`| ${name} | ${d.identity} ${d.authorization.primitive ?? ""} | ${d.buildability}${d.buildability_reasons.length ? ` (${d.buildability_reasons.join(", ")})` : ""} | ${f?.status === "UNBOUND" ? cell(f.detail) : "VALID"} | ${d.placement} | ${f?.pose ? `R·ẑ = (${f.pose.source_axis.join(", ")})` : "—"} |`);
  }
}

console.log("\n### Producer no-bypass after cutover\n\n| Producer | Source class | Shadow status | Cutover | Admission decided in (pipeline) | Renderer-side guard (host) | Gap |\n|---|---|---|---|---|---|---|");
for (const p of PRODUCERS) {
  const e = ADMISSION_ENFORCEMENT[p.id];
  console.log(`| ${p.id} | ${p.source_class} | ${p.shadow_status} | ${e.cutover ?? "—"} | ${cell(e.pipeline)} | ${cell(e.host)} | ${cell(e.gap)} |`);
}

console.log("\n### Admission rules used by the cutover (all PROPOSED)\n");
for (const [id, r] of Object.entries(ADMISSION_RULES)) console.log(`- \`${id}\` (${r.producer}, ${r.review_status}): ${r.requires}`);

// Entry totals by producer over the whole input set
const { INPUTS } = await import("./cutover-inputs.mjs");
const agg = {};
for (const [, text] of INPUTS) {
  const g = await graph(text);
  for (const e of g.representationAdmission.entries) { const a = agg[e.producer_id] ??= { ADMITTED: 0, DENIED: 0, NOT_A_CANDIDATE: 0, reasons: {} }; a[e.admission] += 1; if (e.admission === "DENIED") a.reasons[e.reason] = (a.reasons[e.reason] || 0) + 1; }
}
console.log(`\n### Canonical admission entries over ${INPUTS.length} inputs\n\n| Producer | ADMITTED | DENIED | NOT_A_CANDIDATE | Denial reasons |\n|---|---|---|---|---|`);
for (const [p, a] of Object.entries(agg).sort()) console.log(`| ${p} | ${a.ADMITTED} | ${a.DENIED} | ${a.NOT_A_CANDIDATE} | ${cell(Object.entries(a.reasons).map(([k, v]) => `${k} ${v}`).join("; "))} |`);
