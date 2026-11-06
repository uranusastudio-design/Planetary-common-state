const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = __dirname;
const phase3 = { FRAME:{sun:[-8,0,0]}, sceneRadiusKpc: (radius) => radius * 10,scenePosition:value=>value,icrsToHeliocentricGalactic:(ra,dec,distance)=>[ra*distance,dec*distance,distance],heliocentricGalacticToGalactocentric:value=>[value[0]-8,value[1],value[2]] };
const phase4 = {
  sceneRadiusMpc: (radius) => radius * 100,
  sphericalToCartesian: (ra, dec, radius) => [ra, dec, radius],
};
const sandbox = { PCSPhase3Coordinates: phase3, PCSPhase4Coordinates: phase4 };
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "compact-object-spatial.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(root, "compact-transient-layer.js"), "utf8"), sandbox);
const Layer = sandbox.PCSCompactTransientLayer;

test("compact transient renderer deterministically bounds dense catalogs", () => {
  const records = Array.from({ length: 20 }, (_, index) => index);
  assert.deepEqual([...Layer.deterministicSample(records, 5)], [0, 4, 8, 12, 16]);
});

test("fixed physical shell helpers are removed", () => { assert.equal(Layer.shellRadius,undefined);assert.equal(Layer.directionalPosition,undefined); });

test("Deep Space exposes separate physical and angular position modes", () => {
  const app = fs.readFileSync(path.join(root, "deep-space.js"), "utf8");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /compact-transient-layer\.js/);
  assert.match(app, /void renderRoutingCatalogs\(\)/);
  assert.match(app, /PHYSICAL 3D/);
  assert.match(app, /ANGULAR SKY/);
  assert.match(app, /Observer: Sun/);
  assert.match(app, /routingObject/);
  assert.match(app, /GWOSC/);
  assert.match(app, /COMPACT_CLASS_SOURCES/);
  assert.match(app, /observations\.add\(sourceId\)/);
});
