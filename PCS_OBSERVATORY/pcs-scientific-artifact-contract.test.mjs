/**
 * Scientific Artifact Contract v0.1 — validator and source resolver, tested
 * with fixtures marked TEST_FIXTURE. No Deep Space file is read or touched:
 * when that lane hands over its first contract, only the fixture changes.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { validateContract, resolveSource, admitArtifact, checkVersion, CONTRACT_REASON } from "./pcs-scientific-artifact-contract.js";
import { describeParameters } from "./pcs-primitive-scene.js";

const CSV = "SGX,SGY,SGZ,class\n0,0,0,A\n1,2,3,B\n-2,1,4,A\n3,-1,2,B";

/** A valid contract, in the shape of the Local Cosmic Web, marked as a test fixture. */
function fixture(patch = {}) {
  const base = {
    contract: "PCS_SCIENTIFIC_ARTIFACT",
    contract_version: "0.1",
    artifact_id: "test-fixture.local-cosmic-web",
    artifact_version: "0.0.1",
    title: "TEST_FIXTURE · Local Cosmic Web shape",
    representation: { type: "POINT_CLOUD", dimensions: { intrinsic: 0, ambient: 3 } },
    coordinates: { system: "SUPERGALACTIC_CARTESIAN", axes: ["SGX", "SGY", "SGZ"], units: ["Mpc", "Mpc", "Mpc"] },
    data_source: { kind: "DATASET", id: "fixture-source", format: "CSV", uri: "fixture://local-cosmic-web.csv" },
    geometry_binding: { x: "SGX", y: "SGY", z: "SGZ", topology: "NONE" },
    attributes: [{ name: "class", role: "CATEGORY" }],
    provenance: { producer: "TEST_FIXTURE", source_reference: "pcs-scientific-artifact-contract.test.mjs", dataset_version: "fixture-1" },
    transforms: [],
    preview: { kind: "IMAGE", uri: "fixture://preview.png", authoritative: false },
    validation: { status: "PASS" },
  };
  const out = structuredClone(base);
  for (const [path, value] of Object.entries(patch)) {
    const keys = path.split("."); let o = out;
    for (const k of keys.slice(0, -1)) o = o[k];
    if (value === undefined) delete o[keys.at(-1)]; else o[keys.at(-1)] = value;
  }
  return out;
}
const resolver = (text = CSV) => (ds) => (ds?.uri === "fixture://local-cosmic-web.csv" ? text : null);
const codes = (r) => r.reasons.map((x) => x.code);

test("a valid contract passes both layers and draws through the existing Point Cloud binding", () => {
  const r = admitArtifact(fixture(), resolver());
  assert.equal(r.contract.status, "CONTRACT_VALID", JSON.stringify(r.contract.reasons));
  assert.equal(r.source.status, "SOURCE_RESOLVED");
  assert.equal(r.admitted, true);
  assert.equal(r.figure.primitive, "POINT_CLOUD");
  assert.equal(r.figure.object.count, 4);
  assert.equal(r.figure.frame.coordinate_system, "SUPERGALACTIC_CARTESIAN");
  assert.equal(r.figure.frame.units, "Mpc");
  assert.match(describeParameters(r.figure), /4 points · 4 unique · rank 3 · columns SGX, SGY, SGZ · frame SUPERGALACTIC_CARTESIAN · units Mpc/);
});

test("a correct contract whose dataset cannot be reached is valid, with the source unavailable", () => {
  const r = admitArtifact(fixture(), () => null);
  assert.equal(r.contract.status, "CONTRACT_VALID");
  assert.equal(r.source.status, "SOURCE_UNAVAILABLE");
  assert.deepEqual(codes(r.source), [CONTRACT_REASON.DATA_SOURCE_UNRESOLVED]);
  assert.equal(r.admitted, false);
});

test("the contract's own 'validation: PASS' is never trusted", () => {
  const r = validateContract(fixture({ "representation.type": "LOCAL_COSMIC_WEB", "validation.status": "PASS" }));
  assert.equal(r.status, "CONTRACT_INVALID");
  assert.equal(r.claimed_validation, "PASS");
});

// The adversarial fixtures, one reason each.
const CASES = [
  ["science label as representation", { "representation.type": "LOCAL_COSMIC_WEB" }, CONTRACT_REASON.SCIENTIFIC_LABEL_NOT_REPRESENTATION],
  ["unknown representation", { "representation.type": "BLOB" }, CONTRACT_REASON.UNKNOWN_REPRESENTATION_TYPE],
  ["wrong dimension (a solid, not points)", { "representation.dimensions.intrinsic": 3 }, CONTRACT_REASON.DIMENSION_MISMATCH],
  // This specimen names a representation with no frozen primitive behind it.
  // It moved up the dictionary as each entry was accepted — VECTOR_FIELD
  // (frozen 2026-09-25), STREAMLINES (2026-09-26), BOUNDARY_REGION (entry 16,
  // 2026-09-27) — and breaking each time was the correct signal that one just
  // had been. With all sixteen frozen there is no entry left for it to name,
  // so it now names ND_PROJECTION, which belongs to the stage after this
  // dictionary rather than inside it. That the fixture had to leave the
  // dictionary is what finishing the dictionary looks like from here.
  ["representation without a frozen primitive", { "representation.type": "ND_PROJECTION" }, CONTRACT_REASON.REPRESENTATION_NOT_SUPPORTED_YET],
  ["a curve without a declared order", { "representation.type": "CURVE", "representation.dimensions.intrinsic": 1 }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["a curve ordered by the row order", { "representation.type": "CURVE", "representation.dimensions.intrinsic": 1, "geometry_binding.topology": "ORDERED", "geometry_binding.order_by": "ROW_ORDER" }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["a curve ordered by a coordinate", { "representation.type": "CURVE", "representation.dimensions.intrinsic": 1, "geometry_binding.topology": "ORDERED", "geometry_binding.order_by": "SGX" }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["a point cloud that declares an order", { "geometry_binding.order_by": "t" }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["missing coordinate system", { "coordinates.system": undefined }, CONTRACT_REASON.MISSING_REQUIRED_FIELD],
  ["unnamed frame", { "coordinates.system": "LOCAL" }, CONTRACT_REASON.UNRESOLVED_COORDINATE_SYSTEM],
  ["bare XYZ as a frame", { "coordinates.system": "XYZ" }, CONTRACT_REASON.UNRESOLVED_COORDINATE_SYSTEM],
  ["supergalactic with the wrong axes", { "coordinates.axes": ["X", "Y", "Z"], "geometry_binding.x": "X", "geometry_binding.y": "Y", "geometry_binding.z": "Z" }, CONTRACT_REASON.AXIS_SCHEMA_MISMATCH],
  ["mixed units", { "coordinates.units": ["Mpc", "Mpc", "kpc"] }, CONTRACT_REASON.UNITS_INCONSISTENT],
  ["a unit missing", { "coordinates.units": ["Mpc", "", "Mpc"] }, CONTRACT_REASON.UNITS_MISSING],
  ["PNG as the data source", { "data_source.kind": "IMAGE", "data_source.format": "PNG" }, CONTRACT_REASON.IMAGE_AS_NUMERICAL_SOURCE],
  ["PDF figure as the data source", { "data_source.format": "PDF" }, CONTRACT_REASON.IMAGE_AS_NUMERICAL_SOURCE],
  ["no geometry binding", { geometry_binding: undefined }, CONTRACT_REASON.MISSING_REQUIRED_FIELD],
  ["binding off the axes", { "geometry_binding.z": "SGY" }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["a point cloud with order", { "geometry_binding.topology": "ORDERED" }, CONTRACT_REASON.GEOMETRY_BINDING_INVALID],
  ["missing provenance", { "provenance.source_reference": undefined }, CONTRACT_REASON.MISSING_REQUIRED_FIELD],
  ["placeholder provenance", { "provenance.source_reference": "SOURCE_REFERENCE_REQUIRED" }, CONTRACT_REASON.PROVENANCE_INCOMPLETE],
  ["a transform the Workspace cannot reproduce", { transforms: [{ kind: "EPOCH_ALIGNMENT", parameters: { epoch: "J2000" } }] }, CONTRACT_REASON.UNSUPPORTED_TRANSFORM],
  ["transformed data without a history", { "data_source.transformed": true }, CONTRACT_REASON.TRANSFORM_HISTORY_INCOMPLETE],
  ["unknown contract version", { contract_version: "9.9" }, CONTRACT_REASON.UNSUPPORTED_CONTRACT_VERSION],
];

for (const [name, patch, code] of CASES) {
  test(`refused: ${name} → ${code}`, () => {
    const r = validateContract(fixture(patch));
    assert.equal(r.status, "CONTRACT_INVALID");
    assert.ok(codes(r).includes(code), `expected ${code}, got ${codes(r).join(", ")}`);
  });
}

test("the same PNG is fine as a non-authoritative preview", () => {
  assert.equal(validateContract(fixture({ "preview.kind": "IMAGE", "preview.uri": "fixture://preview.png" })).status, "CONTRACT_VALID");
});

test("the source layer checks the dataset itself", () => {
  const missingCol = resolveSource(fixture(), resolver("SGX,SGY,class\n0,0,A\n1,2,B"));
  assert.equal(missingCol.status, "SOURCE_MISMATCH");
  assert.deepEqual(codes(missingCol), [CONTRACT_REASON.GEOMETRY_BINDING_INVALID]);
  const text = resolveSource(fixture(), resolver("SGX,SGY,SGZ\n0,0,0\n1,two,3"));
  assert.deepEqual(codes(text), [CONTRACT_REASON.NON_NUMERIC_COORDINATES]);
  const nan = resolveSource(fixture(), resolver("SGX,SGY,SGZ\n0,0,0\n1,NaN,3\n2,2,2"));
  assert.deepEqual(codes(nan), [CONTRACT_REASON.INVALID_ROWS_PRESENT]);
});

test("one id and version means one content", () => {
  const ledger = new Map();
  assert.equal(checkVersion(ledger, fixture(), "hash-a"), null);
  assert.equal(checkVersion(ledger, fixture(), "hash-a"), null);
  assert.equal(checkVersion(ledger, fixture(), "hash-b").code, CONTRACT_REASON.ARTIFACT_VERSION_CONFLICT);
});
