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

const vm = require('node:vm');
test('image-byte failure retries packaged texture once; stale target never retries', async () => {
  const code = app.slice(app.indexOf('async function loadPlanetImagery('), app.indexOf('\nfunction updateMoonStatusMessage'));
  const config = { id: 'mercury', displayName: 'Mercury', statusLabel: 'Mosaic', renderMode: 'globe-texture' };
  const seen = [];
  const context = {
    PLANET_IMAGERY_CONFIG: { mercury: config }, LOCAL_PLANETARY_ASSET_FALLBACKS: { mercury: {} },
    cesiumViewer: {}, planetImageryRequestId: 1, activeCelestialTargetId: 'mercury',
    planetImageryCache: new Map([['mercury', { image_url: 'broken' }]]),
    AbortController, clearCelestialImagery() {}, renderPlanetImageryMetadata() {}, updateText() {},
    selectors: {}, showObservatoryMessage() {},
    localPlanetaryFallbackMetadata: () => ({ image_url: 'packaged', local_fallback: true }),
    selectCelestialTextureSequence: m => [m],
    loadCelestialTextureVariant: async m => { seen.push(m.image_url); if (m.image_url === 'broken') throw Error('404'); return {}; },
    applyPlanetTexture: async () => true,
    showPlanetImageryFallback: () => { throw Error('unexpected sphere'); },
  };
  vm.createContext(context);
  vm.runInContext(code, context);
  assert.equal(await context.loadPlanetImagery('mercury'), true);
  assert.deepEqual(seen, ['broken', 'packaged']);
  context.activeCelestialTargetId = 'venus';
  seen.length = 0;
  assert.equal(await context.loadPlanetImagery('mercury'), false);
  assert.deepEqual(seen, []);
});

test('Moon retries identical official mosaic through Worker after direct failure', async () => {
  const code = app.slice(app.indexOf('async function loadMoonImagery('), app.indexOf('\nasync function setEarthImageryMode'));
  const urls = [];
  const context = {
    activeCelestialTargetId: 'moon', LUNAR_IMAGERY_CONFIG: { url: 'direct' }, ASTRONOMY_PROXY_BASE: 'https://worker.test',
    clearCelestialImagery() {}, renderMoonImageryMetadata() {}, updateMoonStatusMessage() {},
    Cesium: { Rectangle: { fromDegrees() {} }, SingleTileImageryProvider: { async fromUrl(url) {
      urls.push(url); if (url === 'direct') throw Error('CORS');
      return { errorEvent: { addEventListener() {} } };
    } } },
    cesiumViewer: { imageryLayers: { addImageryProvider: p => p } },
  };
  vm.createContext(context); vm.runInContext(code, context);
  assert.equal(await context.loadMoonImagery(), true);
  assert.deepEqual(urls, ['direct', 'https://worker.test/api/astronomy/lunar-image']);
});
