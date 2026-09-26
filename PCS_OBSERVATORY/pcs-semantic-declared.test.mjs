/**
 * Phase 3A.2 — distinct admission paths that converge before render, and the no-bypass invariant.
 *
 *   PATH A  SOURCE_TEXT    (semantic gate)        PATH B  DECLARED_DATA  (Earth, Deep Space, CSV, tables)
 *   PATH C  PCS_INTERNAL   (analysis-core emblem, built-in demos)
 *
 * Expected outcomes for the path witnesses come from fixtures/admission-witnesses-v1.json, written before
 * the admission module. Earth and Deep Space are observed from the very declarations index.html loads;
 * their calculations are neither called nor changed.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { analyseSemantics } from "./semantic-core/pcs-semantic-gate.js";
import {
  envelopeFromDecision, envelopeFromDeclared, envelopeFromInternal, ENVELOPE_KEYS, SOURCE_CLASS, ADMISSION_PATH, AUTHORITY_BASIS,
} from "./semantic-core/pcs-semantic-admission.js";
import { PRODUCERS, SHADOW_STATUS, OBSERVATION, ADMISSION_ENFORCEMENT } from "./semantic-core/pcs-semantic-producers.js";
import { loadDeclaredObservations, loadEarthLayerConfig, indexScripts } from "./semantic-core/declared-sources.mjs";
import { drawSphereBody, ANALYSIS_CORE_STATE } from "./semantic-core/pcs-semantic-declared.js";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { runSemanticShadow } from "./semantic-core/pcs-semantic-shadow.js";
import { CORPUS } from "./semantic-core/corpus-check.mjs";
import { BUILT_IN_PROFILES } from "./pcs-math-profile.js";
import { BUILT_IN_PHENOMENON_PROFILES } from "./pcs-phenomenon-profile.js";
import { BUILT_IN_BEHAVIOR_PROFILES } from "./pcs-dynamic-behavior-profile.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8");
const WITNESSES = JSON.parse(read("semantic-core/fixtures/admission-witnesses-v1.json"));
const observations = loadDeclaredObservations();

async function production(text, extra = {}) {
  const artifact = await Core.normalizeTextArtifact({ id: extra.id ?? "declared", title: extra.title ?? "declared", text, pages: [{ page: 1, text }] });
  Object.assign(artifact, extra.artifact || {});
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

function envelopeFor(input) {
  if (input.path === "A") {
    const all = analyseSemantics(input.text).decisions.map((d) => envelopeFromDecision(d));
    // A multi-referent text names the referent it is about (amendment AW-06); otherwise its first referent.
    return input.match ? all.filter((e) => e.provenance.some((p) => p.term === input.match.term)) : all;
  }
  if (input.path === "B") return [envelopeFromDeclared(input.record)];
  return [envelopeFromInternal(input.record)];
}

// ── the path witnesses (fixture) ─────────────────────────────────────────────

for (const c of WITNESSES.cases) {
  test(`admission witness ${c.id}: ${c.title}`, () => {
    if (c.expect.throws) { assert.throws(() => envelopeFor(c.input), TypeError); return; }
    const [e] = envelopeFor(c.input);
    const x = c.expect;
    for (const k of ["source_class", "path", "authority_basis", "admission_status", "semantic_status"]) if (k in x) assert.equal(e[k], x[k], `${c.id} ${k}`);
    if ("identity_sense" in x) assert.equal(e.identity_claim ? e.identity_claim.sense : null, x.identity_sense, `${c.id} identity`);
    if ("representation_primitive" in x) assert.equal(e.representation.primitive, x.representation_primitive, `${c.id} primitive`);
    if ("representation_type" in x) assert.equal(e.representation.type, x.representation_type);
    if (x.missing) assert.deepEqual([...e.missing], x.missing, `${c.id} missing`);
    if (x.reasons) assert.deepEqual([...e.reasons], x.reasons);
    if (x.reasons_include) assert.ok(e.reasons.includes(x.reasons_include), `${c.id} ${e.reasons}`);
    if (x.provenance_nonempty) assert.ok(e.provenance.length > 0, `${c.id} lost its provenance`);
  });
}

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("A/B: a source-text sphere and a declared-data sphere stay distinguishable after convergence", () => {
  const [text] = envelopeFor(WITNESSES.cases.find((c) => c.id === "AW-01-SURFACE").input);
  const [declared] = envelopeFor(WITNESSES.cases.find((c) => c.id === "AW-02").input);
  assert.notEqual(text.source_class, declared.source_class);
  assert.notEqual(text.path, declared.path);
  assert.equal(text.authority_basis, AUTHORITY_BASIS.SEMANTIC_IDENTITY);
  assert.equal(declared.authority_basis, AUTHORITY_BASIS.DECLARATION);
  assert.ok(text.identity_claim && !declared.identity_claim, "only the source-text path carries a semantic identity");
  assert.equal(declared.representation.primitive, null, "a declaration names its representation; it is not turned into a PCS primitive identity");
});

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("A/B: a PCS-internal sphere is not a source-derived sphere", async () => {
  const [internal] = (await observations).analysisCore.map((r) => envelopeFromInternal(r));
  const [derived] = envelopeFor({ path: "A", text: "A round sphere of radius 2 cm." });
  assert.equal(internal.path, ADMISSION_PATH.C);
  assert.equal(internal.identity_claim, null);
  assert.equal(internal.authority_basis, AUTHORITY_BASIS.PCS_REPRESENTATION);
  assert.equal(derived.identity_claim.sense, "GEOM.SPHERE");
  assert.notEqual(internal.source_class, derived.source_class);
});

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("convergence: every path produces the same envelope shape, and none loses provenance", async () => {
  const o = await observations;
  const envelopes = [
    ...analyseSemantics("A round sphere of radius 2 cm. The nilpotent cone has r = 3.").decisions.map((d) => envelopeFromDecision(d)),
    ...o.deepSpace.map(envelopeFromDeclared), ...o.earth.map(envelopeFromDeclared),
    ...o.analysisCore.map(envelopeFromInternal), ...o.builtIn.map(envelopeFromInternal),
  ];
  for (const e of envelopes) {
    for (const k of ENVELOPE_KEYS) assert.ok(k in e, `${e.source_id} lacks ${k}`);
    assert.equal(e.canonical, false);
    assert.equal(e.mode, "SHADOW");
    assert.ok(Object.isFrozen(e));
    if (e.path === ADMISSION_PATH.A) assert.ok(e.provenance.length > 0, `${e.source_id} lost its source spans`);
    if (e.admission_status === "SHADOW_CANDIDATE" && e.path !== ADMISSION_PATH.A) assert.ok(e.provenance.length > 0, `${e.source_id} is a candidate without provenance`);
    if (e.path !== ADMISSION_PATH.A) assert.equal(e.identity_claim, null, `${e.source_id} carries an identity claim`);
  }
  assert.deepEqual(new Set(envelopes.map((e) => e.source_class)), new Set(Object.values(SOURCE_CLASS)));
});

// ── Deep Space (declared celestial state; calculations untouched) ────────────

test("Deep Space: one record per dataset manifest, body and loaded layer module — counted independently", async () => {
  const o = await observations;
  const deepScripts = indexScripts().filter((s) => /deep-space|solar-system|small-body|tno-|comet|interstellar|astronomical|pointer-anchored|unified-object|kepler|roman|nearby-stars|phase[34]-coordinates|milky-way|cosmic|local-group|galaxy-groups|virgo|laniakea|observable-universe|compact-|canonical-object-search|planck/.test(s));
  const dataFiles = deepScripts.filter((s) => s.startsWith("./data/solar-system/normalized/")).length;
  const bodies = (read("deep-space-registry.js").match(/\["[a-z]+",\s*"[A-Z][a-z]+",\s*(?:"[a-z]+",\s*)?\d+/g) || []).length + 1; // + the Sun
  const modules = deepScripts.length - dataFiles - 1;                                                            // − the registry itself
  const depth = (d) => o.deepSpace.filter((r) => r.observation_depth === d).length;
  assert.deepEqual([depth("DATASET"), depth("OBJECT"), depth("MODULE")], [dataFiles, bodies, modules]);
  assert.ok(o.deepSpace.every((r) => r.source_class === "DECLARED_DATA"));
});

test("Deep Space: frame, epoch and provenance are the manifest's own words; nothing missing is filled in", async () => {
  const o = await observations;
  for (const { value, file } of o.inputs.deep.datasets) {
    const r = o.deepSpace.find((x) => x.provenance?.[0]?.file === file);
    assert.ok(r, file);
    if (value.referenceFrame) assert.equal(r.frame, value.referenceFrame, `${file}: frame was rewritten`);
    if (!value.visualizationContract && !value.classification) assert.ok(r.missing.includes("purpose"), `${file}: a purpose was invented`);
  }
  const sun = o.deepSpace.find((r) => r.source_id === "deep-space-registry:sun");
  assert.equal(sun.epoch, null, "the registry declares no orbit epoch for the Sun");
  assert.ok(sun.missing.includes("epoch"));
  const mars = o.deepSpace.find((r) => r.source_id === "deep-space-registry:mars");
  assert.equal(mars.epoch, o.inputs.deep.bodyRegistry.mars.orbit.epoch);
  assert.equal(mars.frame, o.inputs.deep.bodyRegistry.mars.coordinateFrame);
});

// ── Earth ────────────────────────────────────────────────────────────────────

test("Earth: one record per declared layer config entry and per loaded Earth layer module; frame is never inferred", async () => {
  const o = await observations;
  const app = read("app.js");
  const block = app.slice(app.indexOf("const WEATHER_LAYER_CONFIG = {"), app.indexOf("\n};", app.indexOf("const WEATHER_LAYER_CONFIG = {")));
  const entries = (block.match(/^\s+"?[\w-]+"?: \{ id:/gm) || []).length;
  assert.equal(Object.keys(loadEarthLayerConfig()).length, entries);
  assert.equal(o.earth.filter((r) => r.declared_by === "WEATHER_LAYER_CONFIG").length, entries);
  assert.equal(o.earth.filter((r) => r.observation_depth === "MODULE").length, 2);
  for (const r of o.earth) {
    assert.equal(r.frame, null, `${r.source_id}: the Earth layer config declares no frame`);
    assert.ok(r.missing.includes("frame"));
  }
});

// ── analysis core ────────────────────────────────────────────────────────────

test("analysis core: the sphere is a PCS-internal emblem — drawSphere reads no engine or observation state", async () => {
  const src = read("pcs-analysis-core.js");
  const body = drawSphereBody(src);
  assert.ok(body && body.includes("ctx.arc"), "drawSphere not found");
  for (const name of ANALYSIS_CORE_STATE) assert.doesNotMatch(body, new RegExp(`\\b${name}\\b`), `drawSphere reads ${name}`);
  assert.match(body, /fillText\("S\(t\)"/);
  const [r] = (await observations).analysisCore;
  assert.equal(r.source_class, "PCS_INTERNAL");
  assert.deepEqual([...r.driven_by], ["canvas size", "animation angle"]);
});

test("built-in profiles: one PCS-internal record per authored object, phenomenon and behavior", async () => {
  const o = await observations;
  const count = Object.values(BUILT_IN_PROFILES).reduce((n, p) => n + (p.objects || []).length, 0)
    + Object.values(BUILT_IN_PHENOMENON_PROFILES).reduce((n, l) => n + l.length, 0)
    + Object.values(BUILT_IN_BEHAVIOR_PROFILES).reduce((n, l) => n + l.length, 0);
  assert.equal(o.builtIn.length, count);
  assert.ok(o.builtIn.every((r) => r.source_class === "PCS_INTERNAL"));
});

// ── the Workspace shadow carries PATH A and PATH B envelopes ─────────────────

test("Workspace shadow: one envelope per gate referent (PATH A) and per declared figure (PATH B)", async () => {
  const texts = [...CORPUS.cases.map((c) => c.text), "A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1"];
  for (const text of texts) {
    const sh = runSemanticShadow(await production(text));
    assert.equal(sh.admission.error, null, text);
    const declared = (sh.producers.records["P02-DECLARED-DATA-PRIMITIVE"] || []).length + (sh.producers.records["P05-S5-DATA"] || []).length;
    assert.equal(sh.admission.envelopes.length, sh.decisions.length + declared, text);
    assert.equal(sh.admission.counts.SOURCE_TEXT, sh.decisions.length);
    assert.equal(sh.admission.counts.PCS_INTERNAL, 0);
  }
  const csv = runSemanticShadow(await production("x,y,z\n0,0,0\n1,1,1", { title: "cloud.csv", artifact: { format: "csv", rawData: "x,y,z\n0,0,0\n1,1,1", title: "cloud.csv" } }));
  const b = csv.admission.envelopes.find((e) => e.path === ADMISSION_PATH.B);
  assert.deepEqual([b.declaration.declared_by, b.representation.type, b.identity_claim], ["CSV_UPLOAD", "POINT_CLOUD", null]);
});

// ── the no-bypass invariant (§18) ────────────────────────────────────────────

test("no-bypass: every producer is SHADOW_OBSERVED, NOT_APPLICABLE or UNREACHABLE — none unclassified or unobserved", () => {
  const allowed = new Set(Object.values(SHADOW_STATUS));
  for (const p of PRODUCERS) {
    assert.ok(allowed.has(p.shadow_status), `${p.id}: ${p.shadow_status}`);
    assert.notEqual(p.coverage, "NOT_OBSERVED", `${p.id} is still an unexplained NOT_OBSERVED producer`);
    assert.ok(Object.values(SOURCE_CLASS).includes(p.source_class), `${p.id} source class`);
    assert.equal(p.admission_path, { SOURCE_TEXT: ADMISSION_PATH.A, DECLARED_DATA: ADMISSION_PATH.B, PCS_INTERNAL: ADMISSION_PATH.C }[p.source_class], p.id);
    if (p.source_class === "SOURCE_TEXT" && p.id !== "P07-RESEARCH-GRAPH") assert.equal(p.semantic_classification_required, true, p.id);
    if (p.source_class !== "SOURCE_TEXT") assert.equal(p.semantic_classification_required, false, `${p.id} must not be forced through paper semantics`);
    if (p.source_class === "DECLARED_DATA") assert.equal(p.declared_contract_required, true, p.id);
    if (p.shadow_status === SHADOW_STATUS.UNREACHABLE) assert.equal(p.visible_now, false, `${p.id} is reachable`);
    if (p.shadow_status !== SHADOW_STATUS.SHADOW_OBSERVED) assert.ok(p.bypass.length > 10, `${p.id} must give its reason`);
    if (p.shadow_status === SHADOW_STATUS.SHADOW_OBSERVED) assert.ok(p.observer && Object.values(OBSERVATION).includes(p.observation), p.id);
  }
  // Every reachable visible producer is observed or explicitly NOT_APPLICABLE.
  for (const p of PRODUCERS.filter((x) => x.visible_now)) assert.ok([SHADOW_STATUS.SHADOW_OBSERVED, SHADOW_STATUS.NOT_APPLICABLE].includes(p.shadow_status), p.id);
});

test("no-bypass: each STATIC observation actually yields records from the real declarations", async () => {
  const o = await observations;
  const byProducer = { "P18-BUILT-IN-PROFILES": o.builtIn, "P23-ANALYSIS-CORE-SPHERE": o.analysisCore, "P24-EARTH-LAYERS": o.earth, "P25-DEEP-SPACE": o.deepSpace };
  for (const p of PRODUCERS.filter((x) => String(x.observation).startsWith("STATIC_"))) {
    assert.ok(byProducer[p.id]?.length > 0, `${p.id} is classified SHADOW_OBSERVED but observes nothing`);
    const cls = new Set(byProducer[p.id].map((r) => r.source_class));
    assert.deepEqual([...cls], [p.source_class], `${p.id}: records disagree with the producer's source class`);
  }
});

test("shadow only: no production page or script loads the declared-data observers or the admission module", () => {
  const files = readdirSync(here).filter((f) => /\.(js|mjs|html)$/.test(f) && !/\.test\.|\.acceptance\./.test(f));
  for (const f of files) assert.doesNotMatch(read(f), /pcs-semantic-declared|declared-sources|pcs-semantic-admission/, `${f} reads a shadow module`);
});

test("3B no-bypass: every observed producer that can draw names where admission is enforced, or its gap", () => {
  assert.deepEqual(Object.keys(ADMISSION_ENFORCEMENT).sort(), PRODUCERS.map((p) => p.id).sort());
  for (const p of PRODUCERS) {
    const e = ADMISSION_ENFORCEMENT[p.id];
    if (p.shadow_status === SHADOW_STATUS.SHADOW_OBSERVED && p.visible_now) assert.ok(e.pipeline || e.host || e.gap, `${p.id} has no admission enforcement`);
    if (p.observation === OBSERVATION.WORKSPACE_GRAPH && p.visible_now) assert.ok(e.pipeline, `${p.id}: a Workspace producer that draws must be admitted in the pipeline`);
    if (p.shadow_status !== SHADOW_STATUS.SHADOW_OBSERVED) assert.ok(e.gap, `${p.id} must state why it is not enforced`);
  }
  // The admission functions named here exist in the canonical module.
  const src = readFileSync(path.join(here, "semantic-core/pcs-representation-admission.js"), "utf8");
  for (const e of Object.values(ADMISSION_ENFORCEMENT)) {
    const fn = /^(admit[A-Za-z]+)/.exec(e.pipeline || "")?.[1];
    if (fn) assert.match(src, new RegExp(`export function ${fn}\\(`), fn);
  }
});

test("3B final: the semantic-core → admitted representation → figures boundary is a declared lane interface", () => {
  const guard = readFileSync(path.join(here, "..", "scripts", "lane-guard.mjs"), "utf8");
  assert.match(guard, /"admitted-representation": \{/);
  assert.match(guard, /lanes: \["semantic-core", "figures"\]/);
  for (const f of ["pcs-primitive-scene.js", "pcs-structural-scientific-figures-view.js", "pcs-primitive-scene.test.mjs", "pcs-evidence-panel.test.mjs"]) {
    assert.match(read(f), /@pcs-interface admitted-representation/, `${f} does not declare the interface`);
    assert.ok(guard.includes(f.replace(/\./g, "\\.")), `${f} is not listed in the interface`);
  }
  // The interface files are exactly the renderer entry points that read admission tokens.
  assert.match(read("pcs-primitive-scene.js"), /isAdmitted\(f\)/);
  assert.match(read("pcs-structural-scientific-figures-view.js"), /f\.admission\?\.status === "ADMITTED"/);
});
