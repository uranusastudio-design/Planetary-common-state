import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";

const read = path => fs.readFileSync(new URL(path, import.meta.url));
const text = path => read(path).toString();
const neutronStars = JSON.parse(read("./assets/deep-space/compact-transient/neutron-stars.json"));
const context = {};
vm.createContext(context);
vm.runInContext(text("./deep-space-routing.js"), context);
const routing = context.PCSDeepSpaceRouting;

test("Phase 3D UI counts are derived from the admitted HEASARC records", () => {
  const counts = neutronStars.records.reduce((result, record) => {
    result[record.confirmationStatus] = (result[record.confirmationStatus] || 0) + 1;
    return result;
  }, {});
  assert.deepEqual(counts, { CONFIRMED_PULSAR: 1, CANDIDATE: 1, CATALOG_INS: 2 });
  assert.deepEqual({ ...routing.DATASETS.NEUTRON_STAR.eligibility }, {
    confirmedPulsar: 1, candidate: 1, catalogIns: 2, unknown: 0, angularOnly: 4, distanceSupported: 0,
  });
});

test("Phase 3D changes representation only and preserves placement restrictions", () => {
  assert.equal(routing.compactMatchCount("NEUTRON_STAR", "MILKY_WAY", "ANGULAR_SKY"), 4);
  assert.equal(routing.compactMatchCount("NEUTRON_STAR", "MILKY_WAY", "PHYSICAL_3D"), 0);
  assert.ok(neutronStars.records.every(record => record.distanceKpc === null && record.distanceMethod === "NOT_PROVIDED"));
  assert.match(text("./deep-space.js"), /physical Focus stays disabled/);
});

test("TDE and GW gaps remain explicit", () => {
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.status, "SOURCE_GAP");
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.count, 0);
  assert.equal(routing.DATASETS.GRAVITATIONAL_WAVE_EVENT.status, "PARTIAL");
  assert.match(routing.OBSERVATION_SOURCES.GWOSC.note, /HEALPix probability rendering is not implemented/);
});

test("all four locales and responsive summary styles are present", () => {
  const source = text("./deep-space.js"), css = text("./deep-space.css");
  for (const marker of ["HEASARC RASSCNDINS eligibility", "納入摘要", "適格性", "적격성"]) assert.match(source, new RegExp(marker));
  assert.match(css, /neutron-star-eligibility/);
  assert.match(css, /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
});

test("frozen 114 and 68 registries remain byte-identical", () => {
  const sha = path => createHash("sha256").update(read(path)).digest("hex");
  assert.equal(sha("./scientific-cartography/product-gallery-registry.json"), "eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7");
  assert.equal(sha("./scientific-cartography/output/temporal-4d-v1/registry.json"), "ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24");
});
