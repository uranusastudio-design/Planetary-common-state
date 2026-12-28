const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = __dirname;
const app = fs.readFileSync(path.join(root, "app.js"), "utf8");
const folder = path.join(root, "assets/planetary-maps");
const manifest = JSON.parse(fs.readFileSync(path.join(folder, "manifest.json"), "utf8"));
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
// width and height as written in the JPEG itself
function size(file) {
  const b = fs.readFileSync(file); let i = 2;
  while (i < b.length) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); }
  return null;
}

test("every packaged map is the declared file, 4096 by 2048, with its source written down", () => {
  assert.deepEqual(manifest.assets.map((a) => a.bodyId), ["mercury", "venus", "moon", "mars"]);
  for (const a of manifest.assets) {
    const file = path.join(folder, a.path);
    assert.equal(sha(file), a.sha256, a.bodyId); assert.deepEqual(size(file), [4096, 2048], a.bodyId);
    assert.match(a.source, /^https:\/\/alasky\.cds\.unistra\.fr\//); assert.ok(a.processing.length);
    assert.ok(app.includes(`./assets/planetary-maps/${a.path}`), a.bodyId);
  }
});

test("relief is named as light on measured heights, and only where heights were measured", () => {
  for (const a of manifest.assets) {
    assert.equal(Boolean(a.heights), a.bodyId !== "moon", a.bodyId);
    if (a.heights) assert.ok(a.processing.some((s) => s.includes("not an observation")), a.bodyId);
  }
  const maps = app.slice(app.indexOf("const PACKAGED_PLANET_MAPS"), app.indexOf("const packagedPlanetMapFailures"));
  assert.equal((maps.match(/with relief shaded from/g) || []).length, 3);
});

test("the moons' new maps match their records", () => {
  for (const id of ["io", "europa", "ganymede", "callisto", "titan"]) {
    const record = JSON.parse(fs.readFileSync(path.join(root, "assets/moons", id, "source.json"), "utf8"));
    const file = path.join(root, "assets/moons", id, `${id}-global-4096.jpg`);
    assert.equal(sha(file), record.sha256, id); assert.deepEqual(size(file), [4096, 2048], id);
  }
});

test("a packaged map that cannot be read hands over to the path that was there before", async () => {
  const code = app.slice(app.indexOf("async function loadPlanetImagery("), app.indexOf("\nfunction updateMoonStatusMessage"));
  const seen = [];
  const failures = new Set();
  const context = {
    PLANET_IMAGERY_CONFIG: { mars: { id: "mars", displayName: "Mars", packagedMap: true, renderMode: "globe-texture", statusLabel: "Mosaic" } },
    LOCAL_PLANETARY_ASSET_FALLBACKS: {}, ASTRONOMY_PROXY_BASE: "https://worker.test", packagedPlanetMapFailures: failures,
    packagedPlanetMapMetadata: () => (failures.has("mars") ? null : { image_url: "packaged" }),
    localPlanetaryFallbackMetadata: () => null,
    fetch: async (url) => { seen.push(url); return { ok: true, json: async () => ({ success: true, image_url: "worker" }) }; },
    cesiumViewer: {}, planetImageryRequestId: 1, activeCelestialTargetId: "mars", planetImageryCache: new Map(), AbortController,
    clearCelestialImagery() {}, renderPlanetImageryMetadata() {}, updateText() {}, selectors: {}, showObservatoryMessage() {},
    selectCelestialTextureSequence: (m) => [m], applyPlanetTexture: async () => true,
    loadCelestialTextureVariant: async (m) => { seen.push(m.image_url); if (m.image_url === "packaged") throw Error("404"); return {}; },
    showPlanetImageryFallback: () => { throw Error("unexpected sphere"); },
  };
  vm.createContext(context); vm.runInContext(code, context);
  assert.equal(await context.loadPlanetImagery("mars"), true);
  assert.deepEqual(seen, ["packaged", "https://worker.test/api/astronomy/planet-image/mars", "worker"]);
});

test("the Earth's blue air is drawn on the Earth and nowhere else but the Sun, which keeps its drawing", () => {
  assert.match(app, /showGroundAtmosphere = targetId === "earth" \|\| targetId === "sun";/);
  assert.equal((app.match(/showGroundAtmosphere/g) || []).length, 1);
});
