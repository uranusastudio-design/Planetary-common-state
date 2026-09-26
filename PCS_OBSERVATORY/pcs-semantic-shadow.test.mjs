/**
 * The semantic gate in SHADOW MODE, on real production graphs.
 *
 * What these tests hold:
 *   - the shadow sees the same input the production pipeline sees;
 *   - it reports old decision, new decision, difference, reason and evidence;
 *   - it catches the Phase 2 disagreement (S^3 refused by the binder, drawn by the canonical-sphere path);
 *   - it changes nothing the production pipeline or the page reads.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { buildUnifiedProductionGraph, PRODUCTION_PIPELINE_VERSION } from "./pcs-production-unification.js";
import { runSemanticShadow, DIFFERENCE } from "./semantic-core/pcs-semantic-shadow.js";
import { CORPUS } from "./semantic-core/corpus-check.mjs";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8");

async function production(text, id = "shadow-test") {
  const artifact = await Core.normalizeTextArtifact({ id, title: id, text, pages: [{ page: 1, text }] });
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

// Migrated in Phase 3B (OBSOLETE_SEMANTICS, human decision: ADMISSION DENIAL IS TERMINAL). In 3A the shadow
// proved the fallthrough (binder refuses S^3, the canonical-sphere renderer draws 01 Sphere anyway). After
// cutover the fallthrough is gone; the shadow still records the legacy binder for comparison.
test("S^3: refused by the admission boundary, and no renderer falls through to 01 Sphere", async () => {
  const { artifact, graph } = await production("The manifold is homeomorphic to the three-sphere S^3.");
  const shadow = runSemanticShadow({ artifact, graph });
  assert.equal(graph.primitiveFigures.counts.bound, 0);
  assert.notEqual(shadow.old_math_view.branch, "PROFILE_RENDERER", "the canonical-sphere renderer is still reachable");
  assert.ok(!graph.mathematicalRendererProfile.objects.some((o) => o.type === "SPHERE"), "the refused canonical sphere reached the renderer's profile");
  const denied = graph.representationAdmission.entries.find((e) => e.producer_id === "P03-CANONICAL-PROFILE-3D" && e.object.type === "SPHERE");
  assert.deepEqual([denied.admission, denied.reason], ["DENIED", "DIMENSION_MISMATCH"]);
  const s3 = shadow.decisions.find((d) => d.terms.includes("three-sphere"));
  assert.equal(s3.semantic.sense, "TOP.SPHERE_K");
  assert.ok(s3.identity.reasons.includes("DIMENSION_MISMATCH"));
  assert.ok(!shadow.diagnostics.some((d) => d.code === "CANONICAL_SPHERE_DISAGREEMENT"), "the 3A disagreement no longer exists");
  assert.match(shadow.comparison_basis, /LEGACY_BINDER_RECOMPUTED/);
});

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("counterpart: a stated geometric sphere raises no canonical-sphere disagreement", async () => {
  const { artifact, graph } = await production("A round sphere of radius 2 cm is centered at the origin.");
  const shadow = runSemanticShadow({ artifact, graph });
  assert.ok(!shadow.diagnostics.some((d) => d.code === "CANONICAL_SPHERE_DISAGREEMENT"));
  assert.equal(shadow.comparisons[0].difference, DIFFERENCE.SAME);
});

test("old versus new, per referent: nilpotent cone drawn by the old binder, refused by the new gate", async () => {
  const { artifact, graph } = await production("The nilpotent cone has dimension 2 and r = 3 and h = 4.");
  const shadow = runSemanticShadow({ artifact, graph });
  const c = shadow.comparisons.find((x) => x.terms.includes("nilpotent cone"));
  assert.equal(c.old_decision.kind, "BOUND_LOCAL_FRAME");
  assert.equal(c.old_decision.primitive, "3D.PRIMITIVE.CONE");
  assert.equal(c.new_decision.kind, "REFUSED");
  assert.equal(c.new_decision.sense, "ALG.NILPOTENT_CONE");
  assert.equal(c.difference, DIFFERENCE.OLD_DRAWS_NEW_REFUSES);
  assert.match(c.reason, /identity:SEMANTIC_TYPE_MISMATCH/);
  assert.equal(c.evidence[0].text, "nilpotent cone");
});

test("old versus new: a normal geometric cone is drawn by both, as the same primitive", async () => {
  const { artifact, graph } = await production("A right circular cone with base radius 1 and height 2 has its base centered at (0, 0, -3).");
  const c = runSemanticShadow({ artifact, graph }).comparisons[0];
  assert.equal(c.difference, DIFFERENCE.SAME);
  assert.equal(c.old_decision.primitive, c.new_decision.primitive);
  assert.equal(c.new_decision.kind, "IDENTITY");
});

test("a +x cone: refused by the old binder for +z, admitted by the new gate with a rotation", async () => {
  const { artifact, graph } = await production("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0).");
  const c = runSemanticShadow({ artifact, graph }).comparisons[0];
  assert.equal(c.old_decision.kind, "UNBOUND");
  assert.equal(c.old_decision.reason, "CONFLICTING_PARAMETERS");
  assert.equal(c.new_decision.placement, "ROTATION_REQUIRED");
  assert.equal(c.difference, DIFFERENCE.NEW_ADMITS_OLD_REFUSES);
});

test("the sketch panel's manifold figure is flagged where the source denies simple connectedness", async () => {
  const { artifact, graph } = await production("Let M be a compact manifold with nontrivial fundamental group; M is not simply connected.");
  const shadow = runSemanticShadow({ artifact, graph });
  const sketch = shadow.diagnostics.find((d) => d.representation === "MANIFOLD");
  assert.ok(sketch, "the analyser's AVAILABLE MANIFOLD term was not compared");
  assert.equal(sketch.code, "SKETCH_DISAGREEMENT");
  assert.ok(sketch.new_referents[0].reasons.includes("REPRESENTATION_CONTRADICTS_SOURCE"));
});

// ── shadow means shadow ────────────────────────────────────────────────────

/** Everything the page or the runtime reads from a production graph. */
const VISIBLE = ["primitiveFigures", "mathematicalRepresentation", "mathematicalRendererProfile", "structuralScientificFigures",
  "dataScientificFigures", "s5ScientificFigures", "rendererCapabilities", "sourceFigures", "integratedVisualModel", "phenomena", "behaviors", "nodes", "edges", "evidence"];

test("the shadow writes nothing into the production graph, for every corpus case and the test paper", async () => {
  const texts = [...CORPUS.cases.map((c) => c.text), read("primitive-binding-test-paper.md")];
  for (const [i, text] of texts.entries()) {
    const { artifact, graph } = await production(text, `shadow-${i}`);
    const before = JSON.stringify(graph);
    const visible = JSON.stringify(VISIBLE.map((k) => graph[k]));
    runSemanticShadow({ artifact, graph });
    assert.equal(JSON.stringify(graph), before, `graph changed for: ${text.slice(0, 60)}`);
    assert.equal(JSON.stringify(VISIBLE.map((k) => graph[k])), visible);
  }
});

test("the shadow's output is frozen, labelled SHADOW, and claims no authority", async () => {
  const { artifact, graph } = await production("A round sphere of radius 1 m.");
  const shadow = runSemanticShadow({ artifact, graph });
  assert.equal(shadow.mode, "SHADOW");
  assert.match(shadow.authority, /^NONE/);
  assert.deepEqual([...shadow.status_flags], ["DIAGNOSTIC", "NON_CANONICAL", "SHADOW_MODE"]);
  assert.equal(shadow.canonical, false);
  assert.match(shadow.notice, /not the canonical PCS semantic result/);
  assert.equal(shadow.registry_review_status, "PROPOSED");
  assert.ok(Object.isFrozen(shadow) && Object.isFrozen(shadow.comparisons) && Object.isFrozen(shadow.decisions[0]));
});

test("the shadow never throws on a malformed or empty graph", () => {
  for (const input of [{}, { artifact: null, graph: null }, { artifact: { text: "A cone." }, graph: { primitiveFigures: { figures: [{ id: "x" }] } } }]) {
    const s = runSemanticShadow(input);
    assert.equal(s.mode, "SHADOW");
  }
});

test("wiring: the runtime attaches graph.semanticShadow inside a try, after the production graph, and nothing else", () => {
  const runtime = read("research-workspace-runtime.js");
  const body = runtime.slice(runtime.indexOf("async function buildUnifiedGraph"), runtime.indexOf("function openDb"));
  assert.match(body, /import\("\.\/semantic-core\/pcs-semantic-shadow\.js\?v=semantic-shadow-v3"\)/);
  assert.match(body, /try \{\s*const shadow = await import[^]*?graph\.semanticShadow = shadow\.runSemanticShadow\(\{ artifact, graph, corpus: corpusBundle\?\.corpus \|\| null \}\);\s*\} catch/);
  assert.match(body, /catch \(error\) \{\s*graph\.semanticShadow = \{ status_flags: \["DIAGNOSTIC", "NON_CANONICAL", "SHADOW_MODE"\], canonical: false/, "even the failure record says it is diagnostic");
  assert.ok(body.indexOf("buildUnifiedProductionGraph") < body.indexOf("semantic-core"), "the shadow must read the finished graph");
  assert.equal((runtime.match(/semanticShadow/g) || []).length, 3, "semanticShadow is written in exactly the try and the catch (and named in one comment)");
});

// Migrated in Phase 3B (OBSOLETE_SEMANTICS: the cutover gives the gate authority). The invariant that remains:
// production reads semantic-core ONLY through the canonical admission module (pipeline) and the diagnostic
// shadow (runtime); no renderer or page script reads the gate or the shadow to decide anything.
test("only the pipeline (canonical admission) and the runtime (diagnostic shadow) read semantic-core", () => {
  const files = readdirSync(here).filter((f) => /\.(js|mjs|html)$/.test(f) && !/\.test\.|\.acceptance\./.test(f));
  // Code only: comments that name the admission module or the shadow are documentation, not reads.
  const code = (f) => read(f).replace(/\/\*[^]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
  const readers = files.filter((f) => /semantic-core\/|\.semanticShadow\b/.test(code(f)));
  assert.deepEqual(readers.sort(), ["pcs-production-unification.js", "research-workspace-runtime.js"]);
  assert.match(read("pcs-production-unification.js"), /semantic-core\/pcs-representation-admission\.js/);
  assert.doesNotMatch(read("pcs-production-unification.js"), /pcs-semantic-shadow|semanticShadow/);
  const runtime = read("research-workspace-runtime.js");
  assert.equal((runtime.match(/semantic-core\//g) || []).length, 1, "the runtime imports only the shadow");
});

// Migrated in Phase 3B (OBSOLETE_SEMANTICS): the cutover changes stored-output semantics, so the version moves
// to v5 on purpose; a stored v4 graph is re-analysed from its artifact, and the new graph records what it superseded.
test("the production pipeline version is v5 in both the pipeline and the runtime; a superseded stored version is recorded", () => {
  assert.equal(PRODUCTION_PIPELINE_VERSION, "pcs-production-s3-s5-v5");
  assert.match(read("research-workspace-runtime.js"), /PRODUCTION_PIPELINE_SCHEMA = "pcs-production-s3-s5-v5"/);
  assert.match(read("research-workspace-runtime.js"), /superseded_schema_version: superseded/);
});
