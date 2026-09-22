/**
 * Ordered data → 07 Curve. A table becomes a POLYLINE only when its order is
 * declared (contract or upload metadata); without the declaration the same
 * table stays a point cloud. Row order is never evidence.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { bindPointClouds, ORDER_REASON } from "./pcs-point-cloud-binding.js";
import { admitArtifact, validateContract, CONTRACT_REASON } from "./pcs-scientific-artifact-contract.js";

const TABLE = "x,y,z,t\n2,0,0,2\n0,0,0,0\n1,1,0,1\n3,1,1,3";
const upload = (text, metadata) => bindPointClouds({ format: "csv", rawData: text, title: "u.csv", metadata })[0];

test("without a declaration the table is a point cloud, even with a column called t", () => {
  const f = upload(TABLE);
  assert.equal(f.primitive, "POINT_CLOUD");
  assert.match(f.frame.topology, /row order not used/);
});

test("a declared order_by makes a POLYLINE, ordered by the key and not by the rows", () => {
  const f = upload(TABLE, { order_by: "t" });
  assert.equal(f.status, "BOUND_LOCAL_FRAME");
  assert.equal(f.primitive, "CURVE");
  assert.equal(f.object.representation, "POLYLINE");
  assert.deepEqual(f.object.points.map((p) => [...p]), [[0, 0, 0], [1, 1, 0], [2, 0, 0], [3, 1, 1]]);
  assert.equal(f.frame.topology, "ORDERED by t (declared in UPLOAD_METADATA)");
  assert.deepEqual([...f.order.range], [0, 3]);
});

test("the CSV itself can declare its order in a leading comment", () => {
  const f = upload(`# order_by: t\n${TABLE}`);
  assert.equal(f.primitive, "CURVE");
  assert.equal(f.frame.topology, "ORDERED by t (declared in CSV_HEADER)");
  assert.equal(upload(`# note: rows are in time order\n${TABLE}`).primitive, "POINT_CLOUD", "prose about order is not a declaration");
});

test("a time column is recorded as time beside the geometry — the curve is not a trajectory", () => {
  const f = upload("x,y,z,time (s)\n0,0,0,0\n1,0,0,1", { order_by: "time" });
  assert.equal(f.primitive, "CURVE");
  assert.equal(f.order.time, true);
  assert.equal(f.order.unit, "s");
  assert.equal(f.object.kind, "CURVE");
  assert.equal("velocity" in f.object || "speed" in f.object, false);
});

test("refusals: row order, a missing column, a coordinate, ties, non-finite keys, one point", () => {
  const cases = [
    [TABLE, "row_order", ORDER_REASON.ORDER_NOT_DECLARED],
    [TABLE, "s", ORDER_REASON.ORDER_COLUMN_MISSING],
    [TABLE, "x", ORDER_REASON.ORDER_ON_A_COORDINATE],
    ["x,y,z,t\n0,0,0,1\n1,0,0,1\n2,0,0,2", "t", ORDER_REASON.ORDER_AMBIGUOUS],
    ["x,y,z,t\n0,0,0,1\n1,0,0,\n2,0,0,2", "t", ORDER_REASON.ORDER_VALUES_INVALID],
    ["x,y,z,t\n0,0,0,1", "t", null],
  ];
  for (const [text, by, reason] of cases) {
    const f = upload(text, { order_by: by });
    assert.equal(f.status, "UNBOUND", `${by} was drawn`);
    if (reason) assert.equal(f.reason, reason, `${by}: ${f.reason} · ${f.detail}`);
  }
});

test("a tie is refused, not broken by row order", () => {
  const f = upload("x,y,z,t\n0,0,0,1\n5,5,5,1\n1,0,0,2", { order_by: "t" });
  assert.equal(f.reason, ORDER_REASON.ORDER_AMBIGUOUS);
  assert.match(f.detail, /rows 1 and 2/);
});

test("the coordinate rules still hold on the ordered path", () => {
  assert.equal(upload("x (m),y (m),z (km),t\n0,0,0,0\n1,0,0,1", { order_by: "t" }).reason, "UNITS_INCONSISTENT");
  assert.equal(upload("x,y,z,t\n0,0,,0\n1,0,0,1", { order_by: "t" }).reason, "INVALID_ROWS_PRESENT");
});

// ── through the Scientific Artifact Contract ────────────────────────────────

const contract = (patch = {}) => ({
  contract: "PCS_SCIENTIFIC_ARTIFACT", contract_version: "0.1",
  artifact_id: "test-fixture.ordered-path", artifact_version: "0.0.1",
  title: "TEST_FIXTURE · ordered path",
  representation: { type: "CURVE", dimensions: { intrinsic: 1, ambient: 3 } },
  coordinates: { system: "SUPERGALACTIC_CARTESIAN", axes: ["SGX", "SGY", "SGZ"], units: ["Mpc", "Mpc", "Mpc"] },
  data_source: { kind: "DATASET", id: "fixture-path", format: "CSV", uri: "fixture://path.csv" },
  geometry_binding: { x: "SGX", y: "SGY", z: "SGZ", topology: "ORDERED", order_by: "step" },
  provenance: { producer: "TEST_FIXTURE", source_reference: "pcs-ordered-curve-binding.test.mjs", dataset_version: "fixture-1" },
  transforms: [],
  ...patch,
});
const resolve = (text) => (ds) => (ds?.uri === "fixture://path.csv" ? text : null);

test("a CURVE contract with a declared order is admitted as a POLYLINE in its stated frame", () => {
  const r = admitArtifact(contract(), resolve("SGX,SGY,SGZ,step\n1,0,0,1\n0,0,0,0\n1,1,0,2"));
  assert.equal(r.contract.status, "CONTRACT_VALID", JSON.stringify(r.contract.reasons));
  assert.equal(r.admitted, true, JSON.stringify(r.source?.reasons));
  assert.equal(r.figure.primitive, "CURVE");
  assert.equal(r.figure.frame.coordinate_system, "SUPERGALACTIC_CARTESIAN");
  assert.equal(r.figure.frame.units, "Mpc");
  assert.deepEqual(r.figure.object.points.map((p) => [...p]), [[0, 0, 0], [1, 0, 0], [1, 1, 0]]);
  assert.equal(r.figure.order.declared_in, "CONTRACT");
});

test("the source layer refuses a curve whose order column is absent or tied", () => {
  const absent = admitArtifact(contract(), resolve("SGX,SGY,SGZ\n0,0,0\n1,0,0"));
  assert.equal(absent.source.status, "SOURCE_MISMATCH");
  assert.match(absent.source.reasons[0].detail, /step/);
  const tied = admitArtifact(contract(), resolve("SGX,SGY,SGZ,step\n0,0,0,1\n1,0,0,1"));
  assert.equal(tied.source.status, "SOURCE_MISMATCH");
  assert.equal(tied.source.reasons[0].code, CONTRACT_REASON.GEOMETRY_BINDING_INVALID);
  assert.match(tied.source.reasons[0].detail, /ORDER_AMBIGUOUS/);
});

test("the CURVE representation is admitted only because 07 is frozen", () => {
  assert.equal(validateContract(contract()).status, "CONTRACT_VALID");
});

// ── through the production pipeline into the Model Space ────────────────────

import { createRequire } from "node:module";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { drawPrimitive, describeParameters, isDataFigure } from "./pcs-primitive-scene.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const Workspace = require("./generic-model-workspace.js");

const PATH_CSV = "# order_by: t\nx (km),y (km),z (km),t (s)\n0,0,0,0\n1,0,0,1\n1,1,0,2\n0,1,1,3\n0,0,0,4";

test("an uploaded CSV that declares its order reaches the MATHEMATICAL view as a CURVE", async () => {
  const artifact = await Core.normalizeModelArtifact({ title: "path.csv", name: "path.csv", format: "csv", rawData: PATH_CSV });
  const graph = buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
  const curves = graph.primitiveFigures.figures.filter((f) => f.primitive === "CURVE");
  assert.equal(curves.length, 1);
  assert.equal(graph.primitiveFigures.figures.filter((f) => f.primitive === "POINT_CLOUD").length, 0, "the same table was also drawn as a cloud");
  assert.equal(curves[0].status, "BOUND_LOCAL_FRAME");
  assert.ok(isDataFigure(curves[0]));
  assert.deepEqual(Workspace.secondaryViewAvailability("MATHEMATICAL", graph), { available: true, reason: null });
  assert.ok(graph.rendererCapabilities.records.some((r) => r.renderer === "PRIMITIVE_CURVE" && r.status === "AVAILABLE"));
  assert.equal(describeParameters(curves[0]),
    "5 ordered points · length 4.828 km · CLOSED_POSITIONALLY · ordered by t (s) (declared in CSV_HEADER) · range 0–4 s · time recorded, not motion · columns x (km), y (km), z (km) · frame UNSTATED · units km · own frame · not merged");
});

test("the Model Space draws the curve with its own renderer: segments and vertices, no smooth frame", () => {
  const f = upload(PATH_CSV);
  const calls = { lineTo: 0, arc: 0 };
  const ctx = new Proxy({}, { get: (_, k) => (k in calls ? () => { calls[k] += 1; } : typeof k === "string" && /^[a-z]/.test(k) ? () => {} : undefined), set: () => true });
  drawPrimitive(ctx, f.object, makeCamera(), { cx: 200, cy: 200, scale: 150 });
  assert.equal(calls.lineTo, 4, "four segments between five ordered points");
  assert.equal(calls.arc, 5, "five vertices marked, and nothing else");
});
