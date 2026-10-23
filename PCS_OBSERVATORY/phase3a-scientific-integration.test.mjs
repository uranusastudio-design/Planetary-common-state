import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";

const read = path => fs.readFileSync(new URL(path, import.meta.url));
const neutronStars = JSON.parse(read("./assets/deep-space/compact-transient/neutron-stars.json"));
const galacticCenter = JSON.parse(read("./assets/deep-space/milky-way-scientific-scale/source-contract.json"));

test("HEASARC neutron-star snapshot is bounded to four final INS records", () => {
  assert.equal(neutronStars.sourceSnapshot.table, "heasarc_rasscndins");
  assert.equal(neutronStars.sourceSnapshot.rows, 147);
  assert.equal(neutronStars.counts.catalogIns, 4);
  assert.equal(neutronStars.records.length, 4);
  assert.ok(neutronStars.records.every(record => record.catalogClassification === "INS"));
});

test("neutron-star classification preserves pulsar, candidate, and catalog INS semantics", () => {
  assert.equal(neutronStars.counts.pulsars, 1);
  assert.equal(neutronStars.counts.candidates, 1);
  assert.deepEqual(new Set(neutronStars.records.map(record => record.confirmationStatus)), new Set(["CONFIRMED_PULSAR", "CANDIDATE", "CATALOG_INS"]));
});

test("neutron-star records are angular-only and cannot imply physical 3D positions", () => {
  for (const record of neutronStars.records) {
    assert.equal(record.referenceEpoch, "J2000.0");
    assert.equal(record.distanceKpc, null);
    assert.equal(record.distanceMethod, "NOT_PROVIDED");
    assert.ok(Number.isFinite(record.raDeg) && Number.isFinite(record.decDeg));
  }
});

test("routing enables neutron stars only for supported Milky Way angular sky", () => {
  const context = {};
  vm.createContext(context);
  vm.runInContext(read("./deep-space-routing.js").toString(), context);
  const routing = context.PCSDeepSpaceRouting;
  assert.equal(routing.DATASETS.NEUTRON_STAR.count, 4);
  assert.equal(routing.route("NEUTRON_STAR", "MILKY_WAY"), "SUPPORTED");
  assert.equal(routing.objectAvailability("NEUTRON_STAR", "MILKY_WAY", "PHYSICAL_3D"), "NO MATCHING OBJECTS");
  assert.equal(routing.objectAvailability("NEUTRON_STAR", "MILKY_WAY", "ANGULAR_SKY"), "PARTIAL");
  assert.equal(routing.compactMatchCount("NEUTRON_STAR", "MILKY_WAY", "ANGULAR_SKY"), 4);
});

test("Sgr A* keeps angular position and geometric R0 as separate evidence", () => {
  const sgr = galacticCenter.anchors.sagittariusAStar;
  assert.match(sgr.angularPositionEvidence, /ICRS radio position/);
  assert.match(sgr.distanceEvidence, /Geometric Galactic Center distance R0/);
  assert.match(sgr.physicalPlacementPolicy, /remain separate provenance fields/);
  assert.equal(sgr.independentMemberCatalogStatus, "NOT_INGESTED");
});

test("frozen registries remain byte-identical", () => {
  const sha = path => createHash("sha256").update(read(path)).digest("hex");
  assert.equal(sha("./scientific-cartography/product-gallery-registry.json"), "eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7");
  assert.equal(sha("./scientific-cartography/output/temporal-4d-v1/registry.json"), "ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24");
});
