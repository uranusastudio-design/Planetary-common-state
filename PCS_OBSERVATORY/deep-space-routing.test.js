import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("deep-space-routing.js", import.meta.url), "utf8");
const context = { globalThis: {} }; context.globalThis.globalThis = context.globalThis;
vm.createContext(context); vm.runInContext(source, context);
const R = context.globalThis.PCSDeepSpaceRouting;

test("physical scale order remains the ten authoritative scales", () => {
  assert.deepEqual([...R.SCALE_IDS], ["MILKY_WAY","GALACTIC_CENTER","MAGELLANIC_SYSTEM","LOCAL_GROUP","NEARBY_GALAXY_GROUPS","VIRGO_CLUSTER","LANIAKEA","LOCAL_COSMIC_WEB","COSMIC_WEB","OBSERVABLE_UNIVERSE"]);
  assert.equal(R.assertArchitecture().scaleOrderStable, true);
});

test("Planck and Roman are observation sources and never physical scales", () => {
  assert.equal(R.assertArchitecture().planckIsNotScale, true);
  assert.equal(R.assertArchitecture().romanIsNotScale, true);
  assert.equal(R.OBSERVATION_SOURCES.PLANCK.primaryScale, "OBSERVABLE_UNIVERSE");
  assert.equal(R.OBSERVATION_SOURCES.ROMAN.state, "AWAITING_PUBLIC_SCIENCE_OBSERVATION");
});

test("where what and how remain independent axes", () => {
  assert.equal(R.assertArchitecture().axesIndependent, true);
  assert.equal(R.assertArchitecture().neutronStarIndependent, true);
  assert.deepEqual([...R.OBJECT_CLASSES.MAGNETAR.parents], ["NEUTRON_STAR"]);
  assert.deepEqual([...R.OBJECT_CLASSES.MILLISECOND_PULSAR.parents], ["PULSAR", "NEUTRON_STAR"]);
});

test("scale routing is a default filter and not an ontological rewrite", () => {
  assert.equal(R.route("SUPERNOVA", "MAGELLANIC_SYSTEM"), "PRIMARY");
  assert.equal(R.route("GRB", "COSMIC_WEB"), "PRIMARY");
  assert.equal(R.route("BLACK_HOLE", "VIRGO_CLUSTER"), "PRIMARY");
  assert.equal(R.route("TIDAL_DISRUPTION_EVENT", "COSMIC_WEB"), "NO_DATA");
});

test("magnetar records remain magnetars under the neutron-star parent", () => {
  assert.equal(R.classifyRecord({ sourceType: "PULSAR", sourceClass: "MAGNETAR" }), "MAGNETAR");
  assert.equal(R.classifyRecord({ sourceType: "PULSAR", sourceClass: "MSP" }), "PULSAR");
});

test("GW and low-fidelity FRB placement cannot manufacture exact points", () => {
  assert.deepEqual({ ...R.placement({ sourceType: "GW_EVENT", luminosityDistanceMpc: 40 }) }, { mode: "SKY_PROBABILITY", exactPointAllowed: false, distance: 40 });
  assert.equal(R.placement({ sourceType: "FRB", dispersionMeasure: 500 }).mode, "MODEL_DERIVED_RANGE");
  assert.equal(R.placement({ sourceType: "FRB", dispersionMeasure: 500 }).exactPointAllowed, false);
});

test("all ten audited classes expose explicit PCS data status", () => {
  assert.equal(R.OBJECT_CLASS_IDS.length, 10);
  for (const id of R.OBJECT_CLASS_IDS) assert.ok(["PARTIAL", "MISSING", "SOURCE_GAP"].includes(R.DATASETS[id].status), id);
  assert.equal(R.DATASETS.NEUTRON_STAR.count, 4);
  assert.equal(R.DATASETS.TIDAL_DISRUPTION_EVENT.count, 0);
  assert.equal(R.DATASETS.TIDAL_DISRUPTION_EVENT.status, "SOURCE_GAP");
});

test("HEASARC neutron-star eligibility keeps evidence classes and distance support separate", () => {
  assert.deepEqual({ ...R.DATASETS.NEUTRON_STAR.eligibility }, {
    confirmedPulsar: 1,
    candidate: 1,
    catalogIns: 2,
    unknown: 0,
    angularOnly: 4,
    distanceSupported: 0,
  });
});

test("nearby-galaxy acceptance scales expose source-supported match counts", () => {
  assert.equal(R.compactMatchCount("PULSAR", "MILKY_WAY"), 4226);
  assert.equal(R.compactMatchCount("PULSAR", "MILKY_WAY", "ANGULAR_SKY"), 4368);
  assert.equal(R.compactMatchCount("MAGNETAR", "MILKY_WAY", "ANGULAR_SKY"), 25);
  assert.equal(R.compactMatchCount("PULSAR", "MAGELLANIC_SYSTEM"), 44);
  assert.equal(R.compactMatchCount("PULSAR", "MAGELLANIC_SYSTEM", "ANGULAR_SKY"), 2);
  assert.equal(R.compactMatchCount("MAGNETAR", "MAGELLANIC_SYSTEM", "ANGULAR_SKY"), 1);
  assert.equal(R.compactMatchCount("SUPERNOVA", "MAGELLANIC_SYSTEM", "ANGULAR_SKY"), 1);
  assert.equal(R.compactMatchCount("X_RAY_BINARY", "MILKY_WAY", "ANGULAR_SKY"), 301);
  assert.equal(R.objectAvailability("PULSAR", "GALACTIC_CENTER"), "NO MATCHING OBJECTS");
  assert.equal(R.objectAvailability("X_RAY_BINARY", "MAGELLANIC_SYSTEM"), "NO MATCHING OBJECTS");
  assert.equal(R.objectAvailability("X_RAY_BINARY", "MILKY_WAY", "ANGULAR_SKY"), "PARTIAL");
});

test("HOW availability is scale-aware and never implies catalog membership", () => {
  assert.equal(R.observationAvailability("ATNF", "MILKY_WAY"), "AVAILABLE");
  assert.equal(R.observationAvailability("ATNF", "GALACTIC_CENTER"), "NO MATCHING OBJECTS");
  assert.equal(R.observationAvailability("ATNF", "MAGELLANIC_SYSTEM"), "PARTIAL");
  assert.equal(R.observationAvailability("HEASARC", "MILKY_WAY"), "NO MATCHING OBJECTS");
  assert.equal(R.observationAvailability("HEASARC", "MILKY_WAY", "ANGULAR_SKY"), "PARTIAL");
  assert.equal(R.observationAvailability("HEASARC", "MAGELLANIC_SYSTEM"), "NO MATCHING OBJECTS");
  assert.equal(R.observationAvailability("KEPLER", "MAGELLANIC_SYSTEM"), "NOT APPLICABLE AT THIS SCALE");
});
