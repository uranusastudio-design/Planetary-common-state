/**
 * report-3a2.mjs — prints the generated tables of PCS_SEMANTIC_GATE_SHADOW_3A2_REPORT.md.
 *
 *   node PCS_OBSERVATORY/semantic-core/report-3a2.mjs
 *
 * Every row is computed from the fixtures, the gate, the admission module, the producer inventory and the
 * real declarations the production pages load. They describe the implementation; the independent evidence
 * is the fixtures (written first) and the tests.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import "../pcs-math-structure-bridge.js";
import { CORPUS, checkCase, findReferent } from "./corpus-check.mjs";
import { analyseSemantics } from "./pcs-semantic-gate.js";
import { PRODUCERS } from "./pcs-semantic-producers.js";
import { loadDeclaredObservations } from "./declared-sources.mjs";
import { envelopeFromDecision, envelopeFromDeclared, envelopeFromInternal } from "./pcs-semantic-admission.js";
import { runSemanticShadow } from "./pcs-semantic-shadow.js";
import { buildUnifiedProductionGraph } from "../pcs-production-unification.js";

const require = createRequire(import.meta.url);
const Core = require("../research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const cell = (s) => String(s ?? "—").replace(/\|/g, "\\|").replace(/\n/g, " ");
const dimv = (x) => (x ? `${x.value} (${x.basis})` : "not established");
const decisionOf = (c) => {
  const want = c.expect.referents?.[0];
  const r = analyseSemantics(c.text);
  return want ? findReferent(r, want.match) : r.decisions[0];
};

const byGroup = (g) => CORPUS.cases.filter((c) => c.group === g);
let pass = 0; const failing = [];
for (const c of CORPUS.cases) (checkCase(c).failures.length ? failing.push(c.id) : pass++);
console.log(`### Corpus: ${pass} / ${CORPUS.cases.length} cases hold${failing.length ? ` — failing: ${failing.join(", ")}` : ""}`);

console.log("\n### Identity vs buildability witnesses\n\n| Case | Text | Sense | Identity | Parameters | Parameter validation | Buildability | Negation target → effect |\n|---|---|---|---|---|---|---|---|");
for (const c of [CORPUS.cases.find((x) => x.id === "SC-40"), ...byGroup("identity-buildability")]) {
  const d = decisionOf(c);
  console.log(`| ${c.id} | ${cell(c.text)} | ${d.semantic.sense ?? d.semantic.status} | ${d.identity.status} | ${cell(d.parameters.filter((p) => p.origin === "STATED").map((p) => `${p.name}=${p.value}`).join(", "))} | ${d.parameter_validation.status}${d.parameter_validation.reasons.length ? ` (${d.parameter_validation.reasons.join(", ")})` : ""} | ${d.buildability.status} (${d.buildability.reasons.join(", ") || "—"}) | ${cell(d.negations.map((n) => `${n.target} → ${n.effect}`).join("; ") || "none")} |`);
}

console.log("\n### Negation witnesses\n\n| Case | Text | Negation (target → effect, predicate) | Identity | Buildability |\n|---|---|---|---|---|");
for (const c of byGroup("negation")) {
  const d = decisionOf(c);
  console.log(`| ${c.id} | ${cell(c.text)} | ${cell(d.negations.map((n) => `${n.target} → ${n.effect} ("${n.predicate}")`).join("; "))} | ${d.identity.status} (${d.identity.reasons.join(", ") || "—"}) | ${d.buildability.status} (${d.buildability.reasons.join(", ") || "—"}) |`);
}

console.log("\n### Symbol witnesses\n\n| Case | Text | Referent sense | Identity | Symbols (status, anchor / reason) | Parameters used | Buildability |\n|---|---|---|---|---|---|---|");
for (const c of byGroup("symbol")) {
  const d = decisionOf(c);
  if (!d) { console.log(`| ${c.id} | ${cell(c.text)} | no referent | — | — | — | — |`); continue; }
  console.log(`| ${c.id} | ${cell(c.text)} | ${d.semantic.sense ?? d.semantic.status} | ${d.identity.status} | ${cell(d.symbol_parameters.map((s) => `${s.symbol}=${s.value}: ${s.status}${s.name ? ` → ${s.name}${s.index != null ? `[${s.index}]` : ""}` : ""} (${s.anchor ?? s.reason})`).join("; ") || "none")} | ${cell(d.buildability.parameters_used.map((p) => `${p.name}=${JSON.stringify(p.value)} ${p.origin}${p.method ? `/${p.method}` : ""}`).join(", ") || "—")} | ${d.buildability.status} (${d.buildability.reasons.join(", ") || "—"}) |`);
}

console.log("\n### Dimension witnesses\n\n| Case | Text | Term | Semantic sense | Intrinsic dim | Ambient dim | Carrier | Identity bind | Representation bind | 01 Sphere authorization | Reason |\n|---|---|---|---|---|---|---|---|---|---|---|");
for (const c of byGroup("dimension")) {
  const d = decisionOf(c);
  const pa = d.primitive_authorization;
  const auth = pa.primitive === "3D.PRIMITIVE.SPHERE" ? pa.via : "NONE";
  console.log(`| ${c.id} | ${cell(c.text)} | ${cell(d.terms.join(" / "))} | ${d.semantic.sense} | ${dimv(d.dimension.intrinsic)} | ${dimv(d.dimension.ambient)} | ${d.dimension.carrier ?? "—"} | ${d.identity.status} | ${d.representation.status}${d.representation.rule ? ` (${d.representation.rule})` : ""} | ${auth} | ${cell([...d.identity.reasons, ...(d.representation.reasons || [])].join(", ") || "—")} |`);
}

const o = await loadDeclaredObservations();
console.log("\n### Deep Space declared records (dataset manifests)\n\n| source_id | declared_by | frame | epoch | provenance | declared representation | missing |\n|---|---|---|---|---|---|---|");
for (const r of o.deepSpace.filter((x) => x.observation_depth === "DATASET")) {
  console.log(`| ${r.source_id} | ${r.declared_by} | ${cell(r.frame)} | ${cell(r.epoch ? JSON.stringify(r.epoch) : null)} | ${cell(r.provenance?.map((p) => p.source).join("; "))} | ${cell(String(r.declared_representation ?? "—").slice(0, 70))} | ${r.missing.join(", ") || "—"} |`);
}
const depth = (list, d) => list.filter((r) => r.observation_depth === d).length;
console.log(`\nDeep Space records: ${o.deepSpace.length} = ${depth(o.deepSpace, "DATASET")} dataset manifests + ${depth(o.deepSpace, "OBJECT")} registry bodies + ${depth(o.deepSpace, "MODULE")} layer modules (module level only).`);
console.log("\n### Deep Space body registry sample\n\n| source_id | declared type | frame | epoch | purpose | missing |\n|---|---|---|---|---|---|");
for (const r of o.deepSpace.filter((x) => x.observation_depth === "OBJECT").slice(0, 4)) console.log(`| ${r.source_id} | ${r.declared_representation} | ${cell(r.frame)} | ${cell(r.epoch)} | ${cell(r.purpose)} | ${r.missing.join(", ") || "—"} |`);

console.log("\n### Earth declared records\n\n| source_id | declared_by | declared representation | quantity | frame | epoch | provenance | missing |\n|---|---|---|---|---|---|---|---|");
for (const r of o.earth) console.log(`| ${r.source_id} | ${r.declared_by} | ${r.declared_representation ?? "—"} | ${cell(r.quantity)} | ${r.frame ?? "—"} | ${r.epoch ?? "—"} | ${cell(r.provenance ? JSON.stringify(r.provenance[0]) : null)} | ${r.missing.join(", ")} |`);

console.log("\n### PCS-internal records\n");
for (const r of [...o.analysisCore, ...o.builtIn.slice(0, 3)]) console.log(`- \`${r.source_id}\` — representation ${r.representation}; purpose: ${r.purpose}; driven by: ${(r.driven_by || []).join(", ")}`);
console.log(`- … ${o.builtIn.length} built-in records in all (P18).`);

console.log("\n### Admission path counts over the real declarations\n");
const envs = [...o.deepSpace.map(envelopeFromDeclared), ...o.earth.map(envelopeFromDeclared), ...o.analysisCore.map(envelopeFromInternal), ...o.builtIn.map(envelopeFromInternal)];
const tally = {};
for (const e of envs) tally[`${e.path} ${e.admission_status}`] = (tally[`${e.path} ${e.admission_status}`] || 0) + 1;
for (const [k, v] of Object.entries(tally)) console.log(`- ${k}: ${v}`);
const notAdmitted = {};
for (const e of envs.filter((x) => x.admission_status === "SHADOW_NOT_ADMITTED")) for (const r of e.reasons) notAdmitted[r] = (notAdmitted[r] || 0) + 1;
console.log(`- not-admitted reasons: ${Object.entries(notAdmitted).map(([k, v]) => `${k} ${v}`).join(", ") || "none"}`);

// Workspace envelopes over the corpus + test paper
let a = 0, b = 0, cand = 0;
for (const text of [...CORPUS.cases.map((c) => c.text), readFileSync(path.join(here, "..", "primitive-binding-test-paper.md"), "utf8"), "A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1"]) {
  const artifact = await Core.normalizeTextArtifact({ id: "r", title: "r", text, pages: [{ page: 1, text }] });
  const sh = runSemanticShadow({ artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) });
  a += sh.admission.counts.SOURCE_TEXT; b += sh.admission.counts.DECLARED_DATA; cand += sh.admission.envelopes.filter((e) => e.admission_status === "SHADOW_CANDIDATE").length;
}
console.log(`- Workspace shadow over ${CORPUS.cases.length + 2} inputs: ${a} PATH A envelopes, ${b} PATH B envelopes, ${cand} SHADOW_CANDIDATE.`);

console.log("\n### Updated 25-producer matrix\n\n| PRODUCER_ID | SOURCE_CLASS | ADMISSION_PATH | SHADOW_OBSERVED? | OBSERVATION | SEMANTIC_CLASSIFICATION_REQUIRED? | DECLARED_CONTRACT_REQUIRED? | VISIBLE? | BYPASS? |\n|---|---|---|---|---|---|---|---|---|");
for (const p of PRODUCERS) {
  console.log(`| ${p.id} | ${p.source_class} | ${p.admission_path.replace(/^PATH_/, "")} | ${p.shadow_status === "SHADOW_OBSERVED" ? "YES" : p.shadow_status} | ${p.observation ?? "—"} | ${p.semantic_classification_required ? "YES" : "NO"} | ${p.declared_contract_required ? "YES" : "NO"} | ${p.visible_now ? "YES" : "NO"} | ${cell(p.bypass)} |`);
}

const paper = analyseSemantics(readFileSync(path.join(here, "..", "primitive-binding-test-paper.md"), "utf8"));
console.log(`\n### Test paper: ${paper.decisions.length} referents; ${paper.counts.direct_bind} DIRECT_BIND; ${paper.decisions.filter((d) => d.buildability.status === "BUILDABLE").length} BUILDABLE; ${paper.counts.representation_bind} REPRESENTATION_BIND.`);
