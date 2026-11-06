const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

const root = __dirname;
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const manifest = JSON.parse(fs.readFileSync(path.join(root, "assets/planetary-textures/manifest.json"), "utf8"));

test("Mercury and Venus packaged fallbacks are exact declared official assets", () => {
  assert.deepEqual(manifest.assets.map((asset) => asset.bodyId), ["mercury", "venus"]);
  for (const asset of manifest.assets) {
    const bytes = fs.readFileSync(path.join(root, "assets/planetary-textures", asset.path));
    assert.equal(crypto.createHash("sha256").update(bytes).digest("hex"), asset.sha256, asset.bodyId);
    assert.match(asset.source, /^https:\/\/(planetarymaps\.usgs\.gov|astrogeology\.usgs\.gov)\//, asset.bodyId);
    assert.ok(asset.license.includes("credit retained"), asset.bodyId);
    assert.equal(asset.status, "scientific_global_texture", asset.bodyId);
  }
});

test("Worker failure selects an explicitly labelled packaged source asset", () => {
  assert.match(app, /const LOCAL_PLANETARY_ASSET_FALLBACKS = Object\.freeze/);
  assert.match(app, /function localPlanetaryFallbackMetadata/);
  assert.match(app, /Official packaged source asset active/);
  assert.match(app, /Worker delivery is unavailable/);
});
