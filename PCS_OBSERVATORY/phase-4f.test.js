const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = __dirname;
const base4f = path.join(root, "assets/deep-space/phase-4f");
const bundle = JSON.parse(fs.readFileSync(path.join(base4f, "cmb-map.json")));
const contract = JSON.parse(fs.readFileSync(path.join(base4f, "source-contract.json")));

test("Phase 4F source contract checksum is locked", () => {
  const sha = (name) =>
    crypto.createHash("sha256").update(fs.readFileSync(path.join(base4f, name))).digest("hex");
  for (const [name, expected] of Object.entries(contract.rawChecksums)) {
    assert.equal(sha(name), expected, `${name} checksum mismatch`);
  }
  assert.equal(bundle.schemaVersion, "pcs-deep-space-phase4f-v1");
  assert.equal(bundle.model.id, "pcs-cmb-synthetic-planck18-seeds-v1");
});

test("Phase 4F CMB dataset is a synthetic representative visualization, not measured data", () => {
  assert.match(bundle.dataStatus, /Synthetic Representative Visualization/);
  assert.match(bundle.visualizationStatus, /measured CMB data/i);
  assert.match(bundle.visualizationStatus, /visualization aid only/);
  assert.ok(bundle.lastScatteringRedshift > 1000, "last-scattering redshift must be > 1000");
  assert.ok(Math.abs(bundle.lastScatteringComovingMpc - 13884.382) < 0.01, "last-scattering comoving Mpc mismatch");
});

test("Phase 4F point arrays are consistent and well-formed", () => {
  const n = bundle.nPoints;
  assert.equal(n, 3072);
  assert.equal(bundle.xyz.length, n * 3, "xyz flat array length");
  assert.equal(bundle.deltaTUK.length, n, "deltaTUK array length");
  assert.equal(bundle.rgb.length, n * 3, "rgb flat array length");

  // Verify unit vectors are approximately unit length
  let magnitudeErrors = 0;
  for (let i = 0; i < n; i++) {
    const bi = i * 3;
    const mag = Math.sqrt(bundle.xyz[bi] ** 2 + bundle.xyz[bi + 1] ** 2 + bundle.xyz[bi + 2] ** 2);
    if (Math.abs(mag - 1) > 0.001) magnitudeErrors++;
  }
  assert.equal(magnitudeErrors, 0, `${magnitudeErrors} unit vectors are not unit length`);

  // Verify RGB values are in valid byte range
  for (const v of bundle.rgb) {
    assert.ok(v >= 0 && v <= 255, `RGB value ${v} out of range`);
  }
});

test("Phase 4F CMB temperature statistics match Planck18 RMS target", () => {
  const temps = bundle.deltaTUK;
  const rms = Math.sqrt(temps.reduce((s, t) => s + t * t, 0) / temps.length);
  // Allow ±5 μK tolerance around the 110 μK target
  assert.ok(rms > 105 && rms < 115, `CMB RMS ${rms.toFixed(1)} μK is outside expected range 105–115 μK`);
  assert.ok(bundle.stats.rmsUK > 105 && bundle.stats.rmsUK < 115, "stats.rmsUK out of range");
  assert.ok(bundle.stats.minUK < -100, "CMB should have cold spots below -100 μK");
  assert.ok(bundle.stats.maxUK > 100, "CMB should have hot spots above +100 μK");
});

test("Phase 4F layer adds CMB flag to ObservableUniverseLayer without banned APIs", () => {
  const runtime = fs.readFileSync(path.join(root, "observable-universe-layer.js"), "utf8");
  assert.match(runtime, /flags.*cmb:/);
  assert.match(runtime, /collections.*cmb:/);
  assert.match(runtime, /_loadCmb/);
  assert.match(runtime, /_buildCmbCollection/);
  assert.match(runtime, /phase-4f/);
  assert.match(runtime, /cmbAbort/);
  assert.doesNotMatch(runtime, /Math\.random/);
  assert.doesNotMatch(runtime, /ImageMaterialProperty/);
  assert.doesNotMatch(runtime, /SingleTileImageryProvider/);
});

test("Phase 4F CMB toggle exists in observable controls HTML for all four languages", () => {
  const manager = fs.readFileSync(path.join(root, "deep-space.js"), "utf8");
  assert.match(manager, /data-ds-observable-layer="cmb"/);
  const copy = manager.match(/const PHASE4E_COPY=Object\.freeze\(\{([\s\S]*?)\n  \}\);/)?.[1] || "";
  assert.equal((copy.match(/cmb:/g) || []).length, 4, "cmb key must exist in all four language dictionaries");
  assert.match(copy, /Synthetic representative visualization/);
  assert.match(copy, /合成代表性視覺化/);
  assert.match(copy, /合成代表可視化/);
  assert.match(copy, /합성 대표 시각화/);
});

test("Phase 4F CMB unload aborts in-flight fetch and clears collection", () => {
  const runtime = fs.readFileSync(path.join(root, "observable-universe-layer.js"), "utf8");
  assert.match(runtime, /cmbAbort\?\.abort\(\)/);
  // collections object is reset as a whole including cmb: null
  assert.match(runtime, /cmb: null/);
  assert.match(runtime, /cmbBundle = null/);
});

test("Phase 4F coverage gap layer exists with galactic coordinate conversion and reproducible seed", () => {
  const runtime = fs.readFileSync(path.join(root, "observable-universe-layer.js"), "utf8");
  assert.match(runtime, /_buildCoverageGapCollection/);
  assert.match(runtime, /_applyCoverageGapVisibility/);
  assert.match(runtime, /coverageGap: null/);
  assert.match(runtime, /coverageGap: false/);
  assert.match(runtime, /coverageGapLoaded:/);
  // Galactic pole constants (Zone of Avoidance requires coordinate transform)
  assert.match(runtime, /192\.85948/);
  assert.match(runtime, /27\.12825/);
  assert.match(runtime, /122\.93192/);
  // Reproducible seeded LCG
  assert.match(runtime, /0xDEAD5EED/);
  assert.doesNotMatch(runtime, /Math\.random/);
});

test("Phase 4F coverage gap and conclusion exist in all four UI language dictionaries", () => {
  const manager = fs.readFileSync(path.join(root, "deep-space.js"), "utf8");
  assert.match(manager, /data-ds-observable-layer="coverageGap"/);
  assert.match(manager, /data-p4e="conclusion"/);
  const copy = manager.match(/const PHASE4E_COPY=Object\.freeze\(\{([\s\S]*?)\n  \}\);/)?.[1] || "";
  assert.equal((copy.match(/coverageGap:/g) || []).length, 4, "coverageGap must exist in all four dictionaries");
  assert.equal((copy.match(/conclusion:/g) || []).length, 4, "conclusion must exist in all four dictionaries");
  assert.match(copy, /unexplored directions/);
  assert.match(copy, /未探索方向/);
  assert.match(copy, /望遠鏡還沒指向/);
  assert.match(copy, /望遠鏡がまだ向いていない/);
  assert.match(copy, /망원경이 아직 향하지 않은/);
});
