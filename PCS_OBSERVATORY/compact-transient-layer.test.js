const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = __dirname;
const phase3 = { sceneRadiusKpc: (radius) => radius * 10 };
const phase4 = {
  sceneRadiusMpc: (radius) => radius * 100,
  sphericalToCartesian: (ra, dec, radius) => [ra, dec, radius],
};
const sandbox = { PCSPhase3Coordinates: phase3, PCSPhase4Coordinates: phase4 };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "compact-transient-layer.js"), "utf8"), sandbox);
const Layer = sandbox.PCSCompactTransientLayer;

test("compact transient renderer deterministically bounds dense catalogs", () => {
  const records = Array.from({ length: 20 }, (_, index) => index);
  assert.deepEqual([...Layer.deterministicSample(records, 5)], [0, 4, 8, 12, 16]);
});

test("compact transient renderer uses scale-specific observer-centred shells", () => {
  assert.equal(Layer.shellRadius("MILKY_WAY", "exhibition", phase3, phase4), 300);
  assert.equal(Layer.shellRadius("OBSERVABLE_UNIVERSE", "exhibition", phase3, phase4), 1416500);
});

test("only records with finite RA and Dec become angular positions", () => {
  assert.deepEqual([...Layer.directionalPosition({ raDeg: 12, decDeg: -3 }, 99, phase4)], [12, -3, 99]);
  assert.equal(Layer.directionalPosition({ raDeg: null, decDeg: 2 }, 99, phase4), null);
});

test("Deep Space checkboxes drive a render layer without implying distance", () => {
  const app = fs.readFileSync(path.join(root, "deep-space.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /compact-transient-layer\.js/);
  assert.match(app, /void renderRoutingCatalogs\(\)/);
  assert.match(app, /distance not implied/);
  assert.match(app, /routingObject/);
  assert.match(app, /GWOSC/);
  assert.match(app, /COMPACT_CLASS_SOURCES/);
  assert.match(app, /observations\.add\(sourceId\)/);
});
