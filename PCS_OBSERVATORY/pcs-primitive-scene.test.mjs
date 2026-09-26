// @pcs-interface admitted-representation — this test exercises the admission-token contract between
// semantic-core (which admits) and the figures lane (which draws). See scripts/lane-guard.mjs INTERFACES.
/**
 * The primitive scene and its wiring into the workspace.
 *
 * The upload path is the one a person uses: the test paper goes through
 * normalizeTextArtifact and buildUnifiedProductionGraph, exactly as ANALYZE
 * runs it, and the Model Space's MATHEMATICAL view must then be available and
 * carry the figures.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { fitTransform, fitted, describeParameters } from "./pcs-primitive-scene.js";
import { bindSourcePrimitives } from "./pcs-primitive-source-binding.js";
import { sphere, boundingBox as sphereBox } from "./pcs-primitive-sphere.js";
import { cuboid, boundingBox as cuboidBox } from "./pcs-primitive-cuboid.js";
import { cylinder } from "./pcs-primitive-cylinder.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const Workspace = require("./generic-model-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper.md"), "utf8");

async function analyse(text, id = "primitive-paper") {
  const artifact = await Core.normalizeTextArtifact({ id, title: "Primitive Binding Test Paper v1", text, pages: [{ page: 1, text }] });
  return buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
}

// Migrated in Phase 3B (OBSOLETE_SEMANTICS). Old expectation: { bound: 12, unbound: 7 }, 19 routes, 12 available —
// the legacy binder's counts, which merged mentions by value and bound 球體, "unit sphere" and the invalid cylinder
// differently. New expectation follows from explicit human decisions, sentence by sentence:
//   D2 mention ≠ object (one card per referent, not per value) · D7 "unit sphere" needs context ·
//   3B-E 球體 is a solid B³, not 01 Sphere · 3A.2/3B identity ≠ buildability (TP13 keeps identity, not buildable) ·
//   FULL_PHRASE light cone · DIMENSION S³ · 3B core rule NO ADMISSION → NO DRAW.
test("uploading the test paper attaches the admitted primitives to the production graph", async () => {
  const graph = await analyse(paper);
  assert.deepEqual({ ...graph.primitiveFigures.counts }, { bound: 10, unbound: 12 });
  const byExcerpt = (t) => graph.primitiveFigures.figures.filter((f) => f.evidence.excerpt.includes(t));
  assert.deepEqual(byExcerpt("一個球體").map((f) => [f.primitive, f.status, f.reason]), [["GEOM.BALL", "UNBOUND", "REPRESENTATION_NOT_IMPLEMENTED"]]);
  assert.deepEqual(byExcerpt("radius −1").map((f) => [f.primitive, f.status, f.reason, f.admission.binding]), [["CYLINDER", "UNBOUND", "INVALID_PARAMETERS", "IDENTITY"]]);
  assert.deepEqual(byExcerpt("The unit sphere is used").map((f) => f.reason), ["INSUFFICIENT_EVIDENCE"]);
  assert.deepEqual(byExcerpt("light cone").map((f) => f.reason), ["SEMANTIC_TYPE_MISMATCH"]);
  assert.deepEqual(byExcerpt("three-sphere").map((f) => f.reason), ["DIMENSION_MISMATCH"]);
  const routes = graph.rendererCapabilities.records.filter((r) => r.renderer.startsWith("PRIMITIVE_"));
  assert.equal(routes.length, 22);
  assert.equal(routes.filter((r) => r.status === "AVAILABLE").length, 10);
  assert.ok(routes.filter((r) => r.status !== "AVAILABLE").every((r) => r.reason), "a refused primitive has no reason on its route");
});

test("the MATHEMATICAL view opens for a paper that states primitives, even with no other mathematics", async () => {
  const graph = await analyse("A cylinder with radius 1 and height 2 is centered at (0, 0, 0).", "plain");
  assert.equal(graph.primitiveFigures.counts.bound, 1);
  assert.deepEqual(Workspace.secondaryViewAvailability("MATHEMATICAL", graph), { available: true, reason: null });
});

test("a paper with no primitives gets none, and the view falls back to its old rule", async () => {
  const graph = await analyse("We study the growth rate of a population over time. The rate is r(t) = 2t.", "none");
  assert.equal(graph.primitiveFigures.figures.length, 0);
  assert.equal(graph.rendererCapabilities.records.filter((r) => r.renderer.startsWith("PRIMITIVE_")).length, 0);
});

test("the fit is one scale and one offset, and keeps every figure inside the view", () => {
  const objects = [
    sphere({ center: [10, 0, 0], radius: 2 }),
    cuboid({ center: [-6, 4, 1], size: [2, 2, 6] }),
    cylinder({ center: [0, -8, 0], radius: 1, height: 3 }),
  ];
  const fit = fitTransform(objects, 1.3);
  const moved = objects.map((o) => fitted(o, fit.offset, fit.k));
  for (const o of moved) {
    const bb = o.kind === "SPHERE" ? sphereBox(o) : o.kind === "CUBOID" ? cuboidBox(o) : null;
    if (!bb) continue;
    for (const v of [...bb.min, ...bb.max]) assert.ok(Math.abs(v) <= 1.3 + 1e-9, `a fitted figure reaches ${v}`);
  }
  // Similarity: ratios of sizes and of distances survive.
  assert.ok(Math.abs(moved[0].radius / moved[2].radius - 2) < 1e-12);
  const d = (a, b) => Math.hypot(...a.center.map((x, i) => x - b.center[i]));
  assert.ok(Math.abs(d(moved[0], moved[1]) / d(objects[0], objects[1]) - fit.k) < 1e-12);
});

test("a figure without a stated centre never enters the shared scene", () => {
  const binding = bindSourcePrimitives(paper);
  const placed = binding.figures.filter((f) => f.status === "BOUND");
  assert.equal(placed.length, 8);
  assert.ok(placed.every((f) => f.center), "a placed figure has no centre");
  const local = binding.figures.filter((f) => f.status === "BOUND_LOCAL_FRAME");
  for (const f of local) assert.match(describeParameters(f), /(centre not stated|not which point of the cone) · local frame$/);
});

test("the card text reads back the source's own numbers, units and derivations", () => {
  const [f] = bindSourcePrimitives("一個球體，直徑 3 m，中心在 (1, 2, 3)。").figures;
  assert.equal(describeParameters(f), "radius = 1.5 m (from diameter) · centre (1, 2, 3)");
});

test("the runtime rebuilds stored graphs under exactly the pipeline's version", async () => {
  // Two copies of one string: if they drift, stored papers are either never
  // rebuilt (and never gain primitives) or rebuilt on every load.
  const { PRODUCTION_PIPELINE_VERSION } = await import("./pcs-production-unification.js");
  const runtime = readFileSync(path.join(here, "research-workspace-runtime.js"), "utf8");
  const [, declared] = runtime.match(/const PRODUCTION_PIPELINE_SCHEMA = "([^"]+)"/) || [];
  assert.equal(declared, PRODUCTION_PIPELINE_VERSION);
  assert.ok(!/schema_version !== "pcs-production-/.test(runtime), "a hard-coded version is still compared somewhere");
  const graph = await analyse("A sphere of radius 1.", "versioned");
  assert.equal(graph.productionPipeline.schema_version, PRODUCTION_PIPELINE_VERSION);
});

test("ANALYZE selects the paper it just analysed, not the first stored one", () => {
  const runtime = readFileSync(path.join(here, "research-workspace-runtime.js"), "utf8");
  const body = runtime.slice(runtime.indexOf("async function analyze()"), runtime.indexOf("function compare()"));
  assert.match(body, /state\.selectedId = analysedNow\[analysedNow\.length - 1\]/);
});

test("the cone card says where its centre came from, or that the point was ambiguous", () => {
  const binding = bindSourcePrimitives(paper);
  const cones = binding.figures.filter((f) => f.primitive === "CONE" && f.status !== "UNBOUND").map(describeParameters);
  assert.ok(cones.some((t) => t.includes("centre (0, 0, -2) · derived from base centre (0, 0, -3)")), cones.join("\n"));
  assert.ok(cones.some((t) => t.includes("derived from vertex (3, 3, 1)")));
  assert.ok(cones.some((t) => t.includes("point (5, 5, 0) given, but not which point of the cone · local frame")));
});

test("a cone fits into the shared scene like every other primitive", async () => {
  const { cone } = await import("./pcs-primitive-cone.js");
  const k = cone({ center: [4, 0, 0], radius: 1, height: 2 });
  const fit = fitTransform([k, sphere({ center: [-4, 0, 0], radius: 1 })], 1.3);
  const moved = fitted(k, fit.offset, fit.k);
  assert.equal(moved.kind, "CONE");
  assert.ok(Math.abs(moved.height / moved.radius - 2) < 1e-12, "the fit changed the cone's proportions");
});
