/**
 * Uploaded data → Point Cloud. Every fail-closed rule of the design notes,
 * through the same path an upload takes.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

import { bindPointClouds, bindTable, parseCsvTable, parseHeader, mergeBindings, CLOUD_REASON } from "./pcs-point-cloud-binding.js";
import { bindSourcePrimitives } from "./pcs-primitive-source-binding.js";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { describeParameters } from "./pcs-primitive-scene.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const Workspace = require("./generic-model-workspace.js");

const csv = (text) => bindPointClouds({ format: "csv", rawData: text, title: "t.csv" })[0];

test("columns named x, y, z bind; other columns ride along as attributes; duplicates are kept", () => {
  const f = csv("x,y,z,value\n0,0,0,1\n1,0.5,0.2,2\n-0.8,0.3,0.6,3\n1,0.5,0.2,4");
  assert.equal(f.status, "BOUND_LOCAL_FRAME");
  assert.equal(f.object.count, 4, "a duplicate row was dropped");
  assert.deepEqual([...f.object.attributes.value], [1, 2, 3, 4]);
  assert.equal(f.frame.coordinate_system, "UNSTATED");
  assert.match(f.frame.topology, /row order not used/);
});

test("longitude / latitude are held as an unresolved coordinate system, never read as x, y, z", () => {
  const f = csv("lon,lat,alt\n121.5,25.0,300\n121.6,25.1,310");
  assert.equal(f.status, "UNBOUND");
  assert.equal(f.reason, CLOUD_REASON.UNRESOLVED_COORDINATE_SYSTEM);
  assert.equal(f.object, undefined);
});

test("no coordinate columns, no cloud — with the columns that were found", () => {
  const f = csv("a,b,c\n1,2,3\n4,5,6");
  assert.equal(f.reason, CLOUD_REASON.NO_COORDINATE_COLUMNS);
  assert.match(f.detail, /found: a, b, c/);
});

test("coordinates in different units are held out, not converted", () => {
  const f = csv("x_cm,y_cm,z_m\n10,20,3\n11,21,3");
  assert.equal(f.reason, CLOUD_REASON.UNITS_INCONSISTENT);
  assert.match(f.detail, /x cm, y cm, z m/);
  const same = csv("x (m),y (m),z (m)\n1,2,3\n4,5,6");
  assert.equal(same.status, "BOUND_LOCAL_FRAME");
  assert.equal(same.frame.units, "m");
});

test("a non-finite coordinate stops the cloud with counts; nothing is excluded silently", () => {
  const f = csv("x,y,z\n0,0,0\n1,,0\n2,2,2\nNaN,3,3\n4,4,4");
  assert.equal(f.reason, CLOUD_REASON.INVALID_ROWS_PRESENT);
  assert.match(f.detail, /3 valid \/ 2/);
  assert.deepEqual([...f.invalidRows], [1, 3]);
});

test("supergalactic columns name their frame", () => {
  const f = csv("SGX,SGY,SGZ\n1,2,3\n4,5,6\n7,8,9");
  assert.equal(f.frame.coordinate_system, "SUPERGALACTIC_CARTESIAN");
});

test("header units parse in the usual spellings", () => {
  assert.deepEqual(parseHeader("x_cm"), { name: "x", unit: "cm", raw: "x_cm" });
  assert.deepEqual(parseHeader("z (Mpc)"), { name: "z", unit: "Mpc", raw: "z (Mpc)" });
  assert.deepEqual(parseHeader("value"), { name: "value", unit: null, raw: "value" });
  assert.equal(parseCsvTable("x,y,z"), null, "a header without rows is a table");
});

test("an upload goes through the production pipeline and opens the MATHEMATICAL view", async () => {
  const artifact = await Core.normalizeModelArtifact({ title: "cloud.csv", name: "cloud.csv", format: "csv", rawData: "x,y,z,label\n0,0,0,a\n1,1,0,b\n0,1,1,c\n2,0,1,a" });
  const graph = buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
  const clouds = graph.primitiveFigures.figures.filter((f) => f.primitive === "POINT_CLOUD");
  assert.equal(clouds.length, 1);
  assert.equal(clouds[0].status, "BOUND_LOCAL_FRAME");
  assert.equal(graph.primitiveFigures.counts.bound, 1);
  assert.deepEqual(Workspace.secondaryViewAvailability("MATHEMATICAL", graph), { available: true, reason: null });
  assert.ok(graph.rendererCapabilities.records.some((r) => r.renderer === "PRIMITIVE_POINT_CLOUD" && r.status === "AVAILABLE"));
  assert.match(describeParameters(clouds[0]), /^4 points · 4 unique · rank 3 · columns x, y, z · frame UNSTATED · units unstated · attributes label · own frame · not merged$/);
});

test("a coordinate table inside a paper's text binds too, and non-coordinate tables report nothing", async () => {
  const text = "Table 1 gives the sample positions.\nx,y,z\n0,0,0\n1,0,0\n0,1,0\n0,0,1\n\nTable 2.\nn,value\n1,2\n2,4\n3,6";
  const artifact = await Core.normalizeTextArtifact({ id: "tables", title: "Tables", text, pages: [{ page: 1, text }] });
  const graph = buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
  const clouds = graph.primitiveFigures.figures.filter((f) => f.primitive === "POINT_CLOUD");
  assert.equal(clouds.length, 1, "the n,value table was turned into something");
  assert.equal(clouds[0].object.count, 4);
});

test("merging renumbers ids and recounts", () => {
  const merged = mergeBindings(bindSourcePrimitives("A sphere of radius 1. A cone."), [csv("x,y,z\n0,0,0\n1,1,1")]);
  assert.deepEqual(merged.figures.map((f) => f.id), ["primitive-1", "primitive-2", "primitive-3"]);
  assert.deepEqual({ ...merged.counts }, {
    bound: 2,
    unbound: 1,
    // A cloud figure joins after the text's split was taken, so the merge
    // recomputes it; a merge that dropped it left the page unable to say
    // whose finding a refusal was.
    byAttribution: { SOURCE_CONTRADICTION: 0, SOURCE_INCOMPLETE: 0, SOURCE_SILENT: 1, DICTIONARY_LIMIT: 0, UNATTRIBUTED: 0 },
    conservation: { classified: 1, sum: 1, holds: true },
  });
});
