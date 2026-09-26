/**
 * Producer coverage (Phase 3A.1): every production path that can put a
 * mathematical or scientific representation on screen is observed by the
 * semantic shadow — or is listed, with a reason, as not observed.
 *
 * Coverage means OBSERVED, not APPROVED. The shadow controls nothing.
 *
 * The no-bypass tests are structural: a new draw site in a host, a new field
 * on the production graph, or a new script on a production page fails here
 * until it is classified in semantic-core/pcs-semantic-producers.js.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import "./pcs-math-structure-bridge.js";   // the page loads it; it registers globalThis.PCSMathStructure
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { PRODUCERS, COVERAGE, OBSERVATION, HOSTS, GRAPH_FIELDS, LOADED_SCRIPTS, PHENOMENON_RENDERER_MAP, scanHostCalls } from "./semantic-core/pcs-semantic-producers.js";
import { OBSERVERS, SHADOW_DECISION, phenomenonSense } from "./semantic-core/pcs-semantic-observers.js";
import { runSemanticShadow } from "./semantic-core/pcs-semantic-shadow.js";
import { CORPUS } from "./semantic-core/corpus-check.mjs";
import { createCorpus, formulaEntry, CORPUS_PROVENANCE, FORMULA_DOMAIN } from "./pcs-formula-corpus.js";
import { alignArtifactWithCorpus } from "./pcs-formula-wiring.js";
import { CORPUS_STATUS } from "./pcs-corpus-runtime.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8");

async function production(text, extra = {}) {
  const artifact = await Core.normalizeTextArtifact({ id: extra.id ?? "producers", title: extra.title ?? "producers", text, pages: [{ page: 1, text }] });
  Object.assign(artifact, extra.artifact || {});
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

const RICH = [
  "We study the velocity field u of an incompressible fluid flow. Let R be a rotation matrix in SO(3). The metric has a coordinate singularity at r = 2M.",
  "The manifold is homeomorphic to the three-sphere S^3. A state trajectory x: [0,T] -> R^3 is continuous. The function f(x) = x^2 is continuous.",
  "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A), then a = {aij }, where aij ∈ A.",
  "A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1",
  "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected. Consider a periodic orbit of the flow.",
];

// ── the inventory is complete (structural, no-bypass) ─────────────────────────

const claimed = new Set(PRODUCERS.flatMap((p) => p.calls));
const unclaimed = (source) => scanHostCalls(source).filter((name) => !claimed.has(name));

test("every draw site in every visible host is claimed by an inventoried producer", () => {
  for (const host of HOSTS) {
    const calls = scanHostCalls(read(host));
    assert.ok(calls.length > 0, `${host}: the scanner found no draw site at all`);
    assert.deepEqual(unclaimed(read(host)), [], `${host} has draw sites no producer claims`);
  }
});

test("the host scanner catches a new, unclaimed draw site (it can trigger)", () => {
  // Counterpart of the test above: the check fires on a draw site nobody registered.
  assert.deepEqual(unclaimed("panel.append(x); view = createTorusView(el, graph.tori);"), ["createTorusView"]);
  assert.deepEqual(unclaimed("const svg = el(\"svg\", { class: \"phenomenon-svg\" });"), []);
  assert.deepEqual(unclaimed("function createFooView(el) {}"), [], "a definition is not a call");
});

test("every claimed draw site of an observed producer still exists (no stale inventory)", () => {
  const hosts = HOSTS.map(read).join("\n");
  for (const p of PRODUCERS.filter((x) => [COVERAGE.OBSERVED, COVERAGE.OBSERVED_UNCLASSIFIED].includes(x.coverage))) {
    for (const call of p.calls) assert.ok(scanHostCalls(hosts).includes(call), `${p.id} claims ${call}, which no host calls`);
  }
});

test("every field a production graph carries is classified", async () => {
  const keys = new Set();
  const texts = [...CORPUS.cases.map((c) => c.text), read("primitive-binding-test-paper.md"), ...RICH];
  for (const text of texts) Object.keys((await production(text)).graph).forEach((k) => keys.add(k));
  const csv = await production("x,y,z\n0,0,0\n1,1,1", { artifact: { format: "csv", rawData: "x,y,z\n0,0,0\n1,1,1", title: "cloud.csv" } });
  Object.keys(csv.graph).forEach((k) => keys.add(k));
  // Fields the runtime adds after the production graph.
  const runtime = read("research-workspace-runtime.js");
  const body = runtime.slice(runtime.indexOf("async function buildUnifiedGraph"), runtime.indexOf("function openDb"));
  for (const m of body.matchAll(/graph\.(\w+)\s*=/g)) keys.add(m[1]);
  const missing = [...keys].filter((k) => !(k in GRAPH_FIELDS));
  assert.deepEqual(missing, [], "a production graph field is not classified in GRAPH_FIELDS");
});

test("every script a production page loads is classified", () => {
  for (const page of ["index.html", "generic-model-space.html"]) {
    const srcs = [...read(page).matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1].replace(/\?v=[^"]*$/, ""));
    const unknown = srcs.filter((s) => !(s in LOADED_SCRIPTS) && !(`./${s.replace(/^\.\//, "")}` in LOADED_SCRIPTS));
    assert.deepEqual(unknown, [], `${page} loads scripts the inventory does not classify`);
  }
});

test("the phenomenon renderer map copy matches the runtime, so fallbacks are diagnosed correctly", () => {
  const src = read("research-workspace-runtime.js");
  const literal = /const rendererMap = (\{[^}]+\});/.exec(src)[1];
  const runtimeMap = Function(`return ${literal}`)();
  assert.deepEqual(runtimeMap, { ...PHENOMENON_RENDERER_MAP });
});

// 3A.2: P18, P23, P24, P25 are observed outside the Workspace graph (STATIC_* observation, see
// pcs-semantic-declared.test.mjs). The Workspace-graph checks below apply to WORKSPACE_GRAPH producers only.
const graphObserved = (p) => p.observation === OBSERVATION.WORKSPACE_GRAPH;

test("every Workspace producer that can draw has an observer; every other one says why not", () => {
  for (const p of PRODUCERS) {
    if (graphObserved(p)) {
      assert.equal(p.lane, "WORKSPACE", p.id);
      assert.ok(p.observer && OBSERVERS[p.observer], `${p.id} has no observer`);
    } else {
      assert.ok(p.bypass && p.bypass.length > 10, `${p.id} (${p.coverage}) must say why it is not observed`);
      if (p.coverage === COVERAGE.NOT_OBSERVED) assert.match(p.bypass, /^YES/, `${p.id} is a bypass and must say so`);
    }
    for (const f of ["id", "module", "entry", "input", "admission", "output", "visible", "coverage", "bypass"]) assert.ok(p[f] !== undefined, `${p.id} lacks ${f}`);
  }
  const used = new Set(PRODUCERS.filter(graphObserved).map((p) => p.observer).filter(Boolean));
  assert.deepEqual(Object.keys(OBSERVERS).filter((k) => !used.has(k)), [], "an observer is not attached to any producer");
});

// ── every candidate has a record (counted independently of the observers) ──

const INDEPENDENT_COUNT = {
  "P01-SOURCE-PRIMITIVE": (g) => (g.primitiveFigures?.figures || []).filter((f) => !["POINT_CLOUD", "CURVE"].includes(f.primitive)).length,
  "P02-DECLARED-DATA-PRIMITIVE": (g) => (g.primitiveFigures?.figures || []).filter((f) => ["POINT_CLOUD", "CURVE"].includes(f.primitive)).length,
  "P03-CANONICAL-PROFILE-3D": (g) => (g.mathematicalRendererProfile?.objects || []).length,
  "P04-S5-STRUCTURAL": (g) => (g.structuralScientificFigures || []).length,
  "P05-S5-DATA": (g) => (g.dataScientificFigures || []).length,
  "P06-SKETCH-PIPELINE": (g) => (g.mathematicalRepresentation?.representation_candidates || []).filter((c) => c.renderer_status === "AVAILABLE").length,
  "P07-RESEARCH-GRAPH": (g) => (g.nodes || []).length,
  "P08-PHENOMENON-SCHEMATIC": (g) => (g.phenomena || []).length,
  "P09-PHENOMENON-INSPECTOR": (g) => (g.phenomena || []).length,
  "P10-BEHAVIOR-MAP": (g) => (g.behaviors || []).length,
  "P11-INTEGRATED-MODEL": (g) => (g.integratedVisualModel?.components || []).length,
  "P12-PHENOMENON-SIGNATURE": (g) => (g.phenomenonSignature?.phenomenon_families?.values || []).length,
  "P13-FIND-IN-PCS": (g) => (g.findInPcs?.candidates || []).length,
  "P14-OBSERVATION-MATCHING": (g) => (g.observationMatching && g.observationMatching.status !== "NO_CANDIDATE" ? 1 : 0),
  "P15-CAPABILITY-LABELS": (g) => (g.rendererCapabilities?.records || []).length,
  "P16-MATH-INSPECTOR": (g) => (g.mathematicalRepresentation?.mathematical_objects || []).length + (g.mathematicalRepresentation?.spaces || []).length,
  "P17-FORMULA": (g) => (g.formulaAlignment?.matched || []).length,
};

test("every draw candidate of every observed producer has exactly one shadow record", async () => {
  const observed = PRODUCERS.filter(graphObserved).map((p) => p.id);
  assert.deepEqual(Object.keys(INDEPENDENT_COUNT).sort(), [...observed].sort(), "a producer lacks an independent candidate count");
  const texts = [...CORPUS.cases.map((c) => c.text), read("primitive-binding-test-paper.md"), ...RICH];
  let total = 0;
  for (const text of texts) {
    const { artifact, graph } = await production(text);
    const shadow = runSemanticShadow({ artifact, graph });
    assert.equal(shadow.producers.error, null, text);
    for (const id of observed) {
      const records = shadow.producers.records[id];
      assert.ok(Array.isArray(records), `${id} produced no record list`);
      assert.equal(records.length, INDEPENDENT_COUNT[id](graph), `${id}: records ≠ candidates for ${text.slice(0, 50)}`);
      assert.equal(new Set(records.map((r) => r.candidate_id)).size, records.length, `${id}: duplicate candidate ids`);
      for (const r of records) {
        assert.ok(["KNOWN", "AMBIGUOUS", "UNKNOWN", "NOT_APPLICABLE"].includes(r.semantic.status), `${id} ${r.semantic.status}`);
        assert.ok(Object.values(SHADOW_DECISION).includes(r.shadow_decision), `${id} ${r.shadow_decision}`);
      }
      total += records.length;
    }
  }
  assert.ok(total > 500, `only ${total} records across the corpus: the observers are not seeing the graphs`);
});

test("no observer invents an authorization: a bind always traces to a gate referent", async () => {
  for (const text of [...CORPUS.cases.map((c) => c.text), ...RICH]) {
    const { artifact, graph } = await production(text);
    const shadow = runSemanticShadow({ artifact, graph });
    const referents = new Set(shadow.decisions.map((d) => d.referent_id));
    for (const records of Object.values(shadow.producers.records)) {
      for (const r of records) {
        if (![SHADOW_DECISION.DIRECT_BIND, SHADOW_DECISION.REPRESENTATION_BIND].includes(r.shadow_decision)) continue;
        assert.ok(r.inherits_from.some((id) => referents.has(id)), `${r.producer_id} ${r.label}: a bind with no gate referent behind it`);
      }
    }
  }
});

// ── the paths the brief names ────────────────────────────────────────────────

// Migrated in Phase 3B (OBSOLETE_SEMANTICS under the core authority rule NO ADMISSION → NO DRAW): in 3A.1 the
// shadow diagnosed these phenomena while production still drew them. After cutover the admission boundary
// refuses them, so they never reach graph.phenomena; the assertion moves to the canonical admission result.
test("phenomenon: 'rotation matrix in SO(3)' and 'coordinate singularity' are refused as mathematical, and nothing downstream inherits them", async () => {
  const { graph } = await production(RICH[0]);
  const denied = graph.representationAdmission.entries.filter((e) => e.producer_id === "P08-PHENOMENON-SCHEMATIC" && e.admission === "DENIED");
  const rot = denied.find((e) => e.object.family === "ROTATION"), ins = denied.find((e) => e.object.family === "INSTABILITY");
  assert.deepEqual([rot?.semantic.sense, rot?.reason], ["MATH.ROTATION_TRANSFORMATION", "SEMANTIC_TYPE_MISMATCH"]);
  assert.deepEqual([ins?.semantic.sense, ins?.reason], ["MATH.SINGULARITY", "SEMANTIC_TYPE_MISMATCH"]);
  assert.ok(!graph.phenomena.some((p) => ["ROTATION", "INSTABILITY"].includes(p.phenomenon_family.value)), "a refused phenomenon reached the graph");
  assert.ok(!graph.behaviors.some((b) => denied.some((e) => e.candidate_id === b.source_phenomenon_id)), "a behavior of a refused phenomenon survived");
  assert.ok(!(graph.phenomenonSignature?.phenomenon_families?.values || []).some((v) => ["ROTATION", "INSTABILITY"].includes(v.value ?? v)));
});

test("phenomenon counterparts: a physical-looking use stays UNKNOWN, never KNOWN physical", () => {
  assert.deepEqual(phenomenonSense("ROTATION", ["the rotating fluid in the tank"]), { status: "UNKNOWN", sense: null, physical: null });
  assert.deepEqual(phenomenonSense("INSTABILITY", ["a Kelvin–Helmholtz instability develops"]), { status: "UNKNOWN", sense: null, physical: null });
  assert.equal(phenomenonSense("ROTATION", ["R is a rotation matrix"]).physical, false);
});

test("formula: alignment, decision and admission stay three different records", async () => {
  const entry = formulaEntry({ formulaId: "LA-INVOLUTION", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA, statement: "T² = I",
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } }, variables: [{ name: "$T", role: "OPERATOR" }],
    conditions: ["T acts on a vector space"], figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, source: "FIXTURE", locator: "fixture §1", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A" });
  const corpus = createCorpus([entry]);
  const { artifact, graph } = await production("Let γ be the grading operator with γ² = I.");
  graph.formulaAlignment = alignArtifactWithCorpus(artifact, { status: CORPUS_STATUS.CORPUS_LOADED, corpus });  // what the runtime attaches

  const [r] = runSemanticShadow({ artifact, graph, corpus }).producers.records["P17-FORMULA"];
  assert.equal(r.formula_alignment.status, "STRUCTURAL_MATCH");
  assert.equal(r.formula_decision.status, "LICENSED");
  assert.deepEqual(r.formula_decision.figure_kinds, ["EIGENSPACE_DECOMPOSITION"]);
  assert.equal(r.semantic_authorization.status, "UNKNOWN", "a formula match is not semantic authorization");
  assert.equal(r.representation_admission.status, "NONE_VISIBLE", "and a licence is not admission: nothing draws it");
  assert.notEqual(r.shadow_decision, "DIRECT_BIND");

  const [none] = runSemanticShadow({ artifact, graph }).producers.records["P17-FORMULA"];
  assert.equal(none.formula_decision.status, "NOT_EVALUATED", "without the corpus the decision is not guessed");
});

test("S5: each structural figure records its authorizing claim, object, relation, evidence and scope", async () => {
  const { artifact, graph } = await production(RICH[2]);
  const recs = runSemanticShadow({ artifact, graph }).producers.records["P04-S5-STRUCTURAL"];
  const a = recs.find((r) => r.represented_object === "a");
  assert.ok(a, "the symbolic matrix a was not observed");
  assert.equal(a.relation, "REPRESENTATION");
  assert.equal(a.support_status, "EXPLICIT");
  assert.match(a.authorizing_claim, /support_status EXPLICIT/);
  assert.equal(a.scope, "ASSERTED");
  assert.ok(a.source_evidence.length > 0);
  const fn = runSemanticShadow(await production(RICH[1])).producers.records["P04-S5-STRUCTURAL"].find((r) => r.label.includes("FUNCTION"));
  assert.ok(fn.diagnostics.includes("NO_SUPPORT_GATE_FOR_FUNCTION_FIGURE"));
});

test("sketch: every AVAILABLE sketch term is observed; injected scene defaults and contradictions are named", async () => {
  const two = await production(RICH[1]);
  const sk = runSemanticShadow(two).producers.records["P06-SKETCH-PIPELINE"];
  assert.ok(sk.find((r) => r.label === "TRAJECTORY").diagnostics.some((d) => d.includes("GROUND_BOUNDARY")));
  const m = await production(RICH[4]);
  const man = runSemanticShadow(m).producers.records["P06-SKETCH-PIPELINE"].find((r) => r.label === "MANIFOLD");
  assert.ok(man.diagnostics.includes("SKETCH_DISAGREEMENT"));
  assert.ok(man.reasons.includes("REPRESENTATION_CONTRADICTS_SOURCE"));
});

test("declared data: CSV and in-text tables are observed as declarations, never as text semantics", async () => {
  const csv = await production("x,y,z\n0,0,0\n1,1,1", { title: "cloud.csv", artifact: { format: "csv", rawData: "x,y,z\n0,0,0\n1,1,1", title: "cloud.csv" } });
  const [c] = runSemanticShadow(csv).producers.records["P02-DECLARED-DATA-PRIMITIVE"];
  assert.deepEqual([c.shadow_decision, c.semantic.status, c.declaration.declared_by, c.declaration.representation_type], ["OBSERVED_DECLARED", "NOT_APPLICABLE", "CSV_UPLOAD", "POINT_CLOUD"]);
  // The in-text table beside a sentence: the point cloud (offset 0) is not paired with the sphere referent.
  const mixed = await production(RICH[3]);
  const sh = runSemanticShadow(mixed);
  assert.equal(sh.producers.records["P02-DECLARED-DATA-PRIMITIVE"][0].declaration.declared_by, "SOURCE_TABLE_IN_TEXT");
  const sphere = sh.comparisons.find((x) => x.terms.includes("sphere"));
  assert.equal(sphere.old_decision.primitive, "3D.PRIMITIVE.SPHERE", "the sphere was matched to the point cloud (offset-0 bug)");
});

test("coverage summary: observed producers report records; the rest report their static coverage", async () => {
  const sh = runSemanticShadow(await production(RICH[0]));
  for (const c of sh.producers.coverage) {
    assert.equal(c.observed, true, c.producer_id);
    const p = PRODUCERS.find((x) => x.id === c.producer_id);
    if (graphObserved(p)) assert.equal(typeof c.records, "number", c.producer_id);
    else assert.equal(c.records, null, c.producer_id);
  }
});
