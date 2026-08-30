import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { buildRequest, normalizeRow, diff } from "./scripts/roman/roman_pipeline.mjs";

const base = new URL("./", import.meta.url);
const read = name => fs.readFileSync(new URL(name, base), "utf8");
const json = name => JSON.parse(read(name));
const state = json("assets/deep-space/roman/mission-state.json");
const manifest = json("assets/deep-space/roman/archive-manifest.json");
const manager = read("deep-space.js");
const context = { globalThis: {} };
vm.createContext(context);
vm.runInContext(read("roman-observation.js"), context);
const Roman = context.globalThis.PCSRomanObservation;

test("mission state records commissioning without fabricating observations", () => {
  assert.equal(state.state, "COMMISSIONING");
  assert.equal(state.publicAvailability.scienceObservation, "NOT_FOUND_IN_PUBLIC_MAST_CAOM_QUERY");
  assert.equal(state.publicAvailability.queryResultCount, 0);
});

test("WFI and CGI remain separate instrument families", () => {
  assert.deepEqual(state.instruments.map(x => x.id), ["WFI", "CGI"]);
  assert.deepEqual(state.instruments[0].modes, ["IMAGING", "GRISM", "PRISM"]);
});

test("current RDox L0 through L5 hierarchy is preserved", () => {
  assert.deepEqual(manifest.productLevels.map(x => x.level), ["L0", "L1", "L2", "L3", "L4", "L5"]);
  assert.equal(manifest.productLevels[0].public, false);
});

test("ground tests and simulations are explicitly not observed sky", () => {
  for (const product of manifest.availableDevelopmentResources) {
    assert.equal(product.observedSky, false);
    assert.ok(["GROUND_TEST", "SIMULATION"].includes(product.classification));
  }
});

test("MAST discovery uses supported API and Roman collection filter", () => {
  const request = buildRequest();
  assert.equal(request.service, "Mast.Caom.Filtered");
  assert.deepEqual(request.params.filters[0].values, ["Roman"]);
});

test("normalization preserves WFI observation identity and coordinate frame", () => {
  const row = normalizeRow({ obsid: 42, obs_id: "r00042", obs_collection: "Roman", instrument_name: "WFI", calib_level: 2, s_ra: 10, s_dec: -20 });
  assert.equal(row.instrument, "WFI");
  assert.equal(row.productLevel, "L2");
  assert.equal(row.coordinates.frame, "ICRS");
  assert.equal(row.scienceObservation, true);
});

test("candidate diff never auto-promotes", () => {
  const oldRows = [{ productId: "a", version: 1 }];
  const newRows = [{ productId: "a", version: 2 }, { productId: "b", version: 1 }];
  const result = diff(oldRows, newRows);
  assert.equal(result.added.length, 1);
  assert.equal(result.changed.length, 1);
  assert.equal(result.automaticPromotion, false);
});

test("scientific classification rejects simulated science observations", () => {
  const result = Roman.validateProduct({ canonicalId: "pcs-observation:roman:test", instrument: "WFI", productLevel: "L2", source: "fixture", simulation: true, scienceObservation: true });
  assert.equal(result.valid, false);
  assert.ok(Array.from(result.errors).includes("invalid:test-marked-as-science"));
});

test("prompt and formal data release cannot be simultaneous", () => {
  const result = Roman.validateProduct({ canonicalId: "x", instrument: "CGI", productLevel: "L3", source: "fixture", prompt: true, dataRelease: true });
  assert.equal(result.valid, false);
});

test("cache keys include mission, instrument, level, identity, checksum", () => {
  assert.equal(Roman.cacheKey({ instrument: "WFI", productLevel: "L2", productId: "R 1", checksum: "abc" }), "roman:wfi:l2:r-1:abc");
});

test("search supports mission, instrument, and all core surveys", () => {
  assert.equal(Roman.search(state, "Roman")[0].type, "MISSION");
  assert.equal(Roman.search(state, "WFI")[0].type, "INSTRUMENT");
  for (const survey of ["HLWAS", "HLTDS", "GBTDS"]) assert.equal(Roman.search(state, survey)[0].type, "SURVEY");
});

test("observation card exposes provenance and scientific fidelity", () => {
  const card = Roman.buildObservationCard({ productId: "triplet", instrument: "WFI", productLevel: "L1", groundTest: true, source: "MAST", crdsContext: "UNKNOWN" }, "zh-TW");
  assert.equal(card.fields["Scientific Fidelity"], "GROUND TEST / NOT OBSERVED");
  assert.equal(card.fields["來源"], "MAST");
});

test("Deep Space exposes a collapsible Roman status panel without fake enabled products", () => {
  assert.match(manager, /data-roman-panel/);
  assert.match(manager, /installRomanControls/);
  assert.match(manager, /WFI.*Surveys.*Time Domain.*Microlensing.*Galaxies.*Spectroscopy.*Cosmology.*CGI.*Exoplanets/);
  assert.match(manager, /disabled aria-disabled="true"/);
});
