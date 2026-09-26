/**
 * Phase 3A.2 — the four boundaries, as fixed A/B witnesses and code-level ablations.
 *
 *   1. SEMANTIC IDENTITY ≠ PARAMETER VALIDITY ≠ BUILDABILITY
 *   2. a SYMBOL is a parameter only with a referent / definition / schema anchor
 *   3. Chinese (and English) dimension semantics are explicit; S^3 never authorizes 01 Sphere
 *   4. (in pcs-semantic-declared.test.mjs) SOURCE_TEXT / DECLARED_DATA / PCS_INTERNAL admission paths
 *
 * The expected values are the fixture's (semantic-corpus-v1.json, W-3A2-*), written before the code.
 * Here each rule is also switched off in code to show that it is the rule — not the input — that decides.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { analyseSemantics } from "./semantic-core/pcs-semantic-gate.js";
import { CORPUS, checkCase } from "./semantic-core/corpus-check.mjs";
import { cylinder } from "./pcs-primitive-cylinder.js";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { runSemanticShadow } from "./semantic-core/pcs-semantic-shadow.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8");
const all = (text, ablate = []) => analyseSemantics(text, { ablate }).decisions;
const one = (text, ablate = [], pick = () => true) => all(text, ablate).find(pick);
const fixture = (id) => CORPUS.cases.find((c) => c.id === id);
const holds = (id) => assert.deepEqual(checkCase(fixture(id)).failures, [], id);

// ── 1. identity ≠ validity ≠ buildability ────────────────────────────────────

test("A/B: invalid parameters keep identity; the source's validity denial is a second, separate buildability reason", () => {
  for (const id of ["SC-40", "W-3A2-IB-01", "W-3A2-IB-02", "W-3A2-IB-03", "W-3A2-IB-04"]) holds(id);
  const a = one("A cylinder of radius -1 and height 2.");                      // invalid values, no validity claim
  const b = one("A cylinder of radius 1 and height 2 is not a valid solid.");  // valid values, validity denied
  assert.equal(a.identity.status, b.identity.status);
  assert.equal(a.identity.status, "DIRECT_BIND");
  assert.deepEqual([a.parameter_validation.status, a.buildability.reasons], ["INVALID", ["INVALID_PARAMETERS"]]);
  assert.deepEqual([b.parameter_validation.status, b.buildability.reasons], ["VALID", ["VALIDITY_DENIED_BY_SOURCE"]]);
});

test("ablation NEGATION_TARGET: with sentence-level negation back, SC-40 loses its identity (the 3A.1 behaviour)", () => {
  const text = fixture("SC-40").text;
  assert.equal(one(text).identity.status, "DIRECT_BIND");
  const ablated = one(text, ["NEGATION_TARGET"]);
  assert.equal(ablated.identity.status, "NOT_BOUND");
  assert.ok(ablated.identity.reasons.includes("SCOPE_NOT_ASSERTED"));
});

test("parameter validation reuses the frozen primitive constructor: same verdict, same message, no copy of its rule", () => {
  const d = one("A cylinder of radius -1 and height 2.");
  let message = null;
  try { cylinder({ radius: -1, height: 2 }); } catch (error) { message = error.message; }
  assert.ok(message, "the frozen constructor itself must refuse");
  assert.equal(d.parameter_validation.detail, message);
  assert.equal(d.parameter_validation.validator, "3D.PRIMITIVE.CYLINDER");
  for (const f of ["pcs-semantic-gate.js", "pcs-semantic-registry.js", "pcs-semantic-extract.js"]) {
    const code = read(`semantic-core/${f}`).replace(/\/\*[^]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    assert.doesNotMatch(code, /radius\s*(?:<=?|>=?)\s*0|height\s*(?:<=?|>=?)\s*0/, `${f} re-implements a primitive parameter domain`);
  }
});

test("ordering: nothing is validated or built before identity (a non-geometric object denied validity stays NOT_EVALUATED)", () => {
  const d = one("The nilpotent cone of radius 2 and height 3 is not a valid solid.");
  assert.equal(d.identity.status, "NOT_BOUND");
  assert.equal(d.buildability.status, "NOT_EVALUATED");
  assert.equal(d.parameter_validation.status, "NOT_EVALUATED");
});

// ── 2. negation targets ──────────────────────────────────────────────────────

test("A/B: type negation denies identity; validity negation does not", () => {
  for (const id of ["W-3A2-NEG-01", "W-3A2-NEG-02", "W-3A2-NEG-03", "W-3A2-NEG-04"]) holds(id);
  const type = one("C is not a cylinder.");
  const validity = one("C is a cylinder with radius -1 and is not a valid solid.");
  assert.deepEqual(type.negations.map((n) => [n.target, n.effect]), [["TYPE", "IDENTITY_NOT_ASSERTED"]]);
  assert.deepEqual(validity.negations.map((n) => [n.target, n.effect]), [["VALIDITY", "BUILDABILITY_DENIED"]]);
  assert.equal(type.identity.status, "NOT_BOUND");
  assert.equal(validity.identity.status, "DIRECT_BIND");
});

test("a negation is not attached to every claim of its sentence: the cylinder's parameters stay AFFIRMED", () => {
  const d = one("C is a cylinder with radius -1 and is not a valid solid.");
  assert.ok(d.parameters.filter((p) => p.name === "radius").every((p) => p.polarity === "AFFIRMED"));
});

// ── 3. symbols ───────────────────────────────────────────────────────────────

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("A/B: a symbol with a resolved geometric referent becomes a parameter; the same bare symbol creates nothing", () => {
  for (const id of ["W-3A2-SYM-01", "W-3A2-SYM-02", "W-3A2-SYM-03", "W-3A2-SYM-04", "W-3A2-SYM-05", "W-3A2-SYM-06",
    "W-3A2-SYM-07", "W-3A2-SYM-08", "W-3A2-SYM-09", "W-3A2-SYM-10", "W-3A2-SYM-11", "W-3A2-SYM-12"]) holds(id);
  const bare = one("A sphere with r = 2.");
  const anchored = one("Let S be a round sphere. S has r = 2.");
  assert.equal(bare.identity.status, "NOT_BOUND");
  assert.equal(anchored.identity.status, "DIRECT_BIND");
  assert.equal(anchored.buildability.parameters_used.find((p) => p.name === "radius").method, "SYMBOL_RESOLVED_REFERENT_SCHEMA");
});

test("ablation SYMBOL_ANCHOR: with the global convention back, a bare 'r = 2' creates a sphere — the guard is the rule", () => {
  assert.equal(one("A sphere with r = 2.").identity.status, "NOT_BOUND");
  const ablated = one("A sphere with r = 2.", ["SYMBOL_ANCHOR"]);
  assert.equal(ablated.identity.status, "DIRECT_BIND");
  assert.equal(ablated.buildability.status, "BUILDABLE");
});

test("a symbol-derived parameter is never evidence for the sense (no circularity)", () => {
  const d = one("A sphere with r = 2.");
  assert.equal(d.semantic.status, "AMBIGUOUS");
  assert.ok(!d.semantic.context.some((c) => /COMPATIBLE_PARAMETER/.test(c)));
});

// Migrated in the 3B final fix (HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID): "solid sphere" is now the solid B³, so the surface sphere is written "round sphere".
test("symbol locality: the same symbol means different quantities of different referents", () => {
  const ds = all("Let S be a round sphere. S has r = 2. Let C be a right circular cone. C has r = 3 and h = 1.");
  const S = ds.find((d) => d.symbol === "S"), C = ds.find((d) => d.symbol === "C");
  assert.deepEqual(S.symbol_parameters.map((x) => [x.symbol, x.name, x.value]), [["r", "radius", 2]]);
  assert.deepEqual(C.symbol_parameters.map((x) => [x.symbol, x.name, x.value]), [["r", "radius", 3], ["h", "height", 1]]);
});

test("a symbol-derived parameter records its derivation: DERIVED, with the equation (and definition) as inputs", () => {
  const d = one("Let S be a sphere of radius r. S has r = 2.");
  const p = d.parameters.find((x) => x.name === "radius" && x.origin === "DERIVED");
  assert.equal(p.method, "SYMBOL_LOCAL_DEFINITION");
});

// ── 4. dimension ─────────────────────────────────────────────────────────────

test("A/B: S^2 may be represented by 01 Sphere; S^3 may not (English and Chinese)", () => {
  for (const c of CORPUS.cases.filter((x) => x.group === "dimension")) holds(c.id);
  const auth = (text) => one(text).primitive_authorization;
  assert.deepEqual(auth("The space is homeomorphic to S^2."), { primitive: "3D.PRIMITIVE.SPHERE", via: "REPRESENTATION" });
  assert.deepEqual(auth("The space is homeomorphic to S^3."), { primitive: null, via: "NONE" });
  assert.deepEqual(auth("該空間同胚於二維球面。"), { primitive: "3D.PRIMITIVE.SPHERE", via: "REPRESENTATION" });
  assert.deepEqual(auth("該流形同胚於三維球面。"), { primitive: null, via: "NONE" });
});

test("ablation ZH_DIMENSION: without the Chinese dimension rule, 三維球面 falls back to UNKNOWN (the 3A.1 regression)", () => {
  const on = one("一個三維球面 appears here.");
  assert.deepEqual([on.semantic.sense, on.identity.reasons.includes("DIMENSION_MISMATCH")], ["TOP.SPHERE_K", true]);
  const off = one("一個三維球面 appears here.", ["ZH_DIMENSION"]);
  assert.equal(off.semantic.status, "UNKNOWN");
  assert.ok(!off.identity.reasons.includes("DIMENSION_MISMATCH"));
});

test("ablation DIMENSION: without the dimension rule a sphere in R^4 would bind as 01 Sphere", () => {
  assert.equal(one("Consider a sphere in R^4.").identity.status, "NOT_BOUND");
  assert.equal(one("Consider a sphere in R^4.", ["DIMENSION"]).identity.status, "DIRECT_BIND");
});

test("surface ≠ solid: 三維球面 is a surface of intrinsic dimension 3, 三維球 a solid of dimension 3; neither is 01 Sphere", () => {
  const surface = one("該流形同胚於三維球面。"), solid = one("考慮一個三維球。");
  assert.deepEqual([surface.dimension.carrier, surface.dimension.intrinsic.value, surface.semantic.sense], ["SURFACE", 3, "TOP.SPHERE_K"]);
  assert.deepEqual([solid.dimension.carrier, solid.dimension.intrinsic.value, solid.semantic.sense], ["SOLID", 3, "GEOM.BALL"]);
  for (const d of [surface, solid]) assert.equal(d.primitive_authorization.via, "NONE");
});

test("RENDER_DIMENSION ≠ OBJECT_DIMENSION: a 3D renderer on S^3 is not evidence, and the gate cannot even see it", async () => {
  const text = "The manifold is homeomorphic to the three-sphere S^3.";
  const artifact = await Core.normalizeTextArtifact({ id: "render-dim", title: "render-dim", text, pages: [{ page: 1, text }] });
  const graph = buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
  const shadow = runSemanticShadow({ artifact, graph });
  // Migrated in Phase 3B: before cutover the production renderer was armed for this text (profile_renders_3d
  // true); after cutover the refused canonical sphere never reaches it.
  assert.equal(shadow.old_math_view.profile_renders_3d, false, "the production renderer is still armed for S^3");
  const s3 = shadow.decisions.find((d) => d.terms.includes("three-sphere"));
  assert.deepEqual(s3.dimension.intrinsic, { value: 3, basis: "NOTATION" });
  assert.equal(s3.dimension.ambient, null, "ℝ⁴ is not stated, so it stays missing");
  assert.equal(s3.dimension.render_dimension_read, false);
  assert.equal(s3.primitive_authorization.via, "NONE");
  // Structural: nothing that decides semantics names a renderer or its dimensions.
  for (const f of ["pcs-semantic-gate.js", "pcs-semantic-extract.js", "pcs-semantic-registry.js", "pcs-semantic-schema.js", "pcs-semantic-admission.js"]) {
    assert.doesNotMatch(read(`semantic-core/${f}`), /mathematicalRendererProfile|canRender3D|rendererCapabilit|profile_renders_3d/, f);
  }
});

test("an unknown source dimension stays unknown: the canonical unit sphere gets no intrinsic dimension from the renderer", () => {
  const d = one("The theorem explicitly concerns a unit sphere and its surface topology.");
  assert.equal(d.semantic.status, "AMBIGUOUS");
  assert.equal(d.dimension.intrinsic, null);
});
