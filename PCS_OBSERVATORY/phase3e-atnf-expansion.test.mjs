import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";

const read = path => fs.readFileSync(new URL(path, import.meta.url));
const text = path => read(path).toString();
const pulsars = JSON.parse(read("./assets/deep-space/compact-transient/pulsars.json"));
const contract = JSON.parse(read("./assets/deep-space/compact-transient/atnf-eligibility-phase3e.json"));
const neutronStars = JSON.parse(read("./assets/deep-space/compact-transient/neutron-stars.json"));
const context = {};
vm.createContext(context);
vm.runInContext(text("./deep-space-routing.js"), context);
const routing = context.PCSDeepSpaceRouting;

const validDirection = record => Number.isFinite(record.raDeg) && record.raDeg >= 0 && record.raDeg < 360 && Number.isFinite(record.decDeg) && record.decDeg >= -90 && record.decDeg <= 90;
const count = predicate => pulsars.records.filter(predicate).length;

test("ATNF v2.8.1 snapshot identity and angular eligibility are reproducible", () => {
  assert.equal(pulsars.sources[0].version, "2.8.1");
  assert.equal(pulsars.records.length, 4393);
  assert.equal(count(validDirection), 4393);
  assert.equal(contract.eligibility.totalRecords, 4393);
  assert.equal(contract.eligibility.angularEligible, 4393);
  assert.equal(contract.eligibility.excluded, 0);
  assert.equal(createHash("sha256").update(read("./assets/deep-space/compact-transient/pulsars.json")).digest("hex"), contract.localSnapshot.sha256);
});

test("ATNF classifications remain distinct and duplicate-free", () => {
  assert.deepEqual(contract.classification, {
    catalogPulsar: 3551,
    millisecondPulsar: 817,
    magnetarSubset: 25,
    unknown: 0,
    policy: contract.classification.policy,
  });
  assert.equal(count(record => record.sourceClass === "PULSAR"), 3551);
  assert.equal(count(record => record.sourceClass === "MSP"), 817);
  assert.equal(count(record => record.sourceClass === "MAGNETAR"), 25);
  assert.equal(new Set(pulsars.records.map(record => record.id)).size, 4393);
  assert.equal(new Set(pulsars.records.map(record => record.canonicalName)).size, 4393);
});

test("distance quality distinguishes model, unresolved literature and unknown", () => {
  assert.equal(count(record => record.distanceMethod === "DM_BASED" && Number.isFinite(record.distanceKpc)), 4275);
  assert.equal(count(record => record.distanceMethod === "LITERATURE" && Number.isFinite(record.distanceKpc)), 44);
  assert.equal(count(record => !Number.isFinite(record.distanceKpc)), 74);
  assert.equal(contract.distanceQuality.independentlySupportedPhysicalFocus, 0);
  assert.match(text("./deep-space.js"), /positionFidelity!==CompactSpatial\.FIDELITY\.MODEL_DERIVED/);
});

test("canonical physical focus requires independently supported geometry, never just a runtime marker", async () => {
  const src = text("./deep-space.js");
  const start = src.indexOf("  async function selectCanonical(record)"), end = src.indexOf("  function renderCanonicalChoices(", start);
  assert.ok(start >= 0 && end > start, "canonical focus implementation exists");
  const controls = new Map();
  const q = selector => {
    if (!controls.has(selector)) controls.set(selector, { messages: [], append(message) { this.messages.push(message); } });
    return controls.get(selector);
  };
  const calls = [];
  const sandbox = { q, global: { PCSCanonicalCatalogLayer: { validSky: r => Number.isFinite(r.raDeg) && Number.isFinite(r.decDeg) } }, scaleContext: "milky-way", active: true, canonicalSelected: null, ObjectCard: { canonical: r => r }, showObjectCard: r => calls.push(["card", r.pcsObjectId]), canonicalCatalogLayer: { locate: r => calls.push(["sky", r.pcsObjectId]) }, focusSelectedObject: () => calls.push(["focus"]), enterMilkyWay: async () => {}, milkyWayCatalog: { search: () => null }, milkyWayLayer: { searchNearby: () => null }, selectPhase3: () => {}, canonicalPoint: () => null, dataSource: { entities: { getById: () => ({ id: "existing-marker" }) } } };
  vm.createContext(sandbox);
  vm.runInContext(src.slice(start, end), sandbox);
  const focus = q("[data-object-card-focus]"), sky = q("[data-object-card-sky]"), status = q("[data-ds-routing-search-status]");
  const run = async (positionFidelity, focusCapability, marker, hasSky = true, runtimeMarker = false) => {
    calls.length = 0; status.messages.length = 0;
    sandbox.dataSource.entities.getById = () => marker ? { id: "existing-marker" } : null;
    sandbox.milkyWayCatalog.search = () => runtimeMarker ? { id: "runtime-marker" } : null;
    const record = { pcsObjectId: "test:source", canonicalName: "fixture source", physicalScale: runtimeMarker ? "MILKY_WAY" : null, positionFidelity, focusCapability, raDeg: hasSky ? 180 : null, decDeg: hasSky ? 0 : null };
    assert.equal(await sandbox.selectCanonical(record), record);
    assert.equal(sky.hidden, !hasSky);
    assert.equal(calls.some(c => c[0] === "sky"), hasSky);
    assert.ok(calls.some(c => c[0] === "card"));
    return calls.some(c => c[0] === "focus");
  };
  for (const fidelity of ["POSITION_3D_MODEL_DERIVED", "POSITION_ANGULAR_ONLY"]) {
    assert.equal(await run(fidelity, "FOCUS_READY", true), false);
    assert.equal(focus.disabled, true);
    assert.match(focus.title, /independent physical/);
    assert.match(status.messages.join(""), /physical focus unavailable/);
    assert.equal(await run(fidelity, "FOCUS_READY", false, true, true), false);
    assert.equal(focus.disabled, true);
  }
  assert.equal(await run("OBSERVATION_DERIVED", "FOCUS_READY", false), false);
  assert.equal(focus.disabled, true);
  assert.equal(await run("OBSERVATION_DERIVED", "FOCUS_DATA_NOT_YET_DEPLOYED", true), false);
  assert.equal(focus.disabled, true);
  assert.equal(await run("POSITION_ANGULAR_ONLY", "FOCUS_DATA_NOT_YET_DEPLOYED", false, false), false);
  assert.equal(focus.disabled, true);
  assert.match(status.messages.join(""), /Position unavailable/);
  assert.equal(await run("OBSERVATION_DERIVED", "FOCUS_READY", true), true);
  assert.equal(focus.disabled, false);
  assert.equal(focus.title, "Focus canonical object");
});

test("routing and HEASARC Phase 3D behavior remain stable", () => {
  assert.equal(routing.compactMatchCount("PULSAR", "MILKY_WAY", "ANGULAR_SKY"), 4368);
  assert.equal(routing.compactMatchCount("MAGNETAR", "MILKY_WAY", "ANGULAR_SKY"), 25);
  assert.equal(routing.DATASETS.PULSAR.eligibility.total, 4393);
  assert.equal(neutronStars.records.length, 4);
  assert.ok(neutronStars.records.every(record => record.distanceKpc === null && record.distanceMethod === "NOT_PROVIDED"));
  assert.deepEqual({ ...routing.DATASETS.NEUTRON_STAR.eligibility }, { confirmedPulsar: 1, candidate: 1, catalogIns: 2, unknown: 0, angularOnly: 4, distanceSupported: 0 });
});

test("TDE and GW remain disabled or partial without fabricated geometry", () => {
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.status, "SOURCE_GAP");
  assert.equal(routing.DATASETS.TIDAL_DISRUPTION_EVENT.count, 0);
  assert.equal(routing.DATASETS.GRAVITATIONAL_WAVE_EVENT.status, "PARTIAL");
  assert.match(routing.OBSERVATION_SOURCES.GWOSC.note, /HEALPix probability rendering is not implemented/);
});

test("frozen registries remain byte-identical", () => {
  const sha = path => createHash("sha256").update(read(path)).digest("hex");
  assert.equal(sha("./scientific-cartography/product-gallery-registry.json"), "eb57f556796a841772a3074b7ba5b986556c2a65776a39c7e5dba1c7948167e7");
  assert.equal(sha("./scientific-cartography/output/temporal-4d-v1/registry.json"), "ec716a5ea68fd4cf9fb3c2ef19a0d40caee2a75957780d942b8302bee5c13b24");
});
