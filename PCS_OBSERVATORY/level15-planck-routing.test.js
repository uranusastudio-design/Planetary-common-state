const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const root = __dirname;
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const json = (name) => JSON.parse(read(name));
const sha = (name) => crypto.createHash("sha256").update(fs.readFileSync(path.join(root, name))).digest("hex");

const before = Object.freeze({
  cosmicWeb: "c9f0cbe23cf61bdad1fa2bfd0aab8efa99e4445573e01450946e15d4350d2c0e",
  representative: "00a2bfde058e02f77537cfb280b9711d133c56da65ddf99a4acd37d4594521ab",
  smica: "8107e2baeb457933dfad3dd7567b611d2377908c91779eb20ea8aa121990652a",
  frequency143: "51b789248c2d7bd017c1159de3dadf2c3f4bee22ae126ac9a5e1f92b25ec77ec",
  frequency857: "ca108a9c7301a8bada3d6c89ee4a07cfbdc33989b96c2c9ef269c184f27529f8",
});

test("ZOBOV control is a Level 15 scientific layer and preserves 1,228 source records", () => {
  const manager = read("deep-space.js");
  const renderer = read("cosmic-web-layer.js");
  const bundle = json("assets/deep-space/phase-4d/cosmic-web.json");
  assert.equal(bundle.voids.length, 1228);
  assert.match(manager, /data-ds-zobov-centres/);
  assert.match(manager, /BOSS ZOBOV Void Centres/);
  assert.match(manager, /BOSS ZOBOV 宇宙空洞中心/);
  assert.match(manager, /Marker only — not void boundary or volume/);
  assert.match(manager, /圓圈僅為位置標記，不代表空洞邊界或體積/);
  assert.match(manager, /cosmicWebLayer\?\.setLayer\("voids",event\.target\.checked\)/);
  assert.doesNotMatch(renderer, /Math\.log2\(record\.effectiveRadiusHinvMpc\)/);
  assert.match(renderer, /const baseSize = 18/);
  assert.match(renderer, /zobov-void-centre-marker/);
});

test("BOSS footprint and canonical coordinates are untouched", () => {
  const bundle = json("assets/deep-space/phase-4d/cosmic-web.json");
  assert.equal(bundle.deployedCounts.voids, 1228);
  assert.equal(bundle.deployedCounts.galaxyLodSample, 48041);
  assert.equal(bundle.deployedCounts.richGroupLod, 2686);
  assert.equal(bundle.deployedCounts.densityCells, 18054);
  assert.equal(bundle.deployedCounts.filaments, 2306);
  assert.equal(sha("assets/deep-space/phase-4d/cosmic-web.json"), before.cosmicWeb);
});

test("Representative CMB remains explicit representative synthetic observer-centred display", () => {
  const manager = read("deep-space.js");
  const layer = read("observable-universe-layer.js");
  const bundle = json("assets/deep-space/phase-4f/cmb-map.json");
  assert.equal(bundle.nPoints, 3072);
  assert.match(bundle.dataStatus, /Synthetic Representative Visualization/);
  assert.match(manager, /REPRESENTATIVE CMB · REPRESENTATIVE \/ SYNTHETIC/);
  assert.match(layer, /cmbClassification: "REPRESENTATIVE \/ SYNTHETIC"/);
  assert.match(layer, /cmbObserverCentered: true/);
  assert.equal(sha("assets/deep-space/phase-4f/cmb-map.json"), before.representative);
});

for (const frequency of [143, 857]) {
  test(`Planck ${frequency} GHz routes through SampledSkyLayer with locked Nside-64 counts`, () => {
    const id = `frequency-${String(frequency).padStart(3, "0")}-pr3-i_stokes`;
    const layer = json(`assets/deep-space/planck/derived/${id}/layer.json`);
    const level = layer.levels.find((item) => item.nside === 64);
    assert.equal(layer.family, "frequency");
    assert.equal(layer.frequencyGHz, frequency);
    assert.equal(level.npix, 49152);
    assert.equal(level.validPixels, 49084);
    assert.equal(level.maskedPixels, 68);
    assert.equal(level.chunks.reduce((sum, item) => sum + item.count, 0), 49152);
  });
}

test("SMICA routes through PlanckLayer and is never identified as a GHz frequency map", () => {
  const manager = read("deep-space.js");
  const renderer = read("planck-observation.js");
  const layer = json("assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json");
  assert.equal(layer.product, "SMICA");
  assert.equal(layer.productClass, "Component-separated CMB");
  assert.equal(layer.numerical.nside, 256);
  assert.equal(layer.numerical.npix, 786432);
  assert.match(manager, /planckComponentLayer=new Planck\.PlanckLayer/);
  assert.match(manager, /family==="component"/);
  assert.match(renderer, /classification:"PLANCK COMPONENT-SEPARATED CMB"/);
  assert.doesNotMatch(manager, /SMICA = 857|SMICA.*857 GHz/);
  assert.equal(sha("assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json"), before.smica);
});

test("Commander, NILC and SEVEM are classified but disabled without deployed numerical assets", () => {
  const manager = read("deep-space.js");
  for (const method of ["Commander", "NILC", "SEVEM"]) {
    assert.match(manager, new RegExp(`${method} · asset unavailable`));
  }
});

test("TT/TE/EE spectrum switching is independent of spatial sky routing", () => {
  const manager = read("deep-space.js");
  assert.match(manager, /<option>TT<\/option><option>TE<\/option><option>EE<\/option>/);
  assert.match(manager, /data-planck-spectrum.*renderPlanckSpectrum/);
  assert.doesNotMatch(manager, /data-planck-spectrum[^\n]*updatePlanckLayer/);
});

test("science assets remain byte-identical", () => {
  assert.equal(sha("assets/deep-space/phase-4d/cosmic-web.json"), before.cosmicWeb);
  assert.equal(sha("assets/deep-space/phase-4f/cmb-map.json"), before.representative);
  assert.equal(sha("assets/deep-space/planck/derived/cmb-smica-pr3-i_stokes/layer.json"), before.smica);
  assert.equal(sha("assets/deep-space/planck/derived/frequency-143-pr3-i_stokes/layer.json"), before.frequency143);
  assert.equal(sha("assets/deep-space/planck/derived/frequency-857-pr3-i_stokes/layer.json"), before.frequency857);
});
