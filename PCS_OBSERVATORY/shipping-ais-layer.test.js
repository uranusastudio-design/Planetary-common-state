// Shipping draws the backend's AISstream snapshot (2026-11-09). It draws only
// real geolocated records with a zero mock count, says the snapshot is a sample,
// and still reports the blocked state when there is nothing real to draw.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const renderer = app.match(/createVesselPositionEntry\(config\) \{[\s\S]*?\n  \}\n/)?.[0] || "";
const align = app.match(/if \(layer\.id === "shipping" && latestMaritimeSnapshot\) \{[\s\S]*?\n    \}\n/)?.[0] || "";

test("vessels are coordinate gated and refuse any mock record", () => {
  assert.match(renderer, /filter\(validTransportCoordinates\)/);
  assert.match(renderer, /latestMaritimeSnapshot\?\.mock_count !== 0/);
  assert.match(renderer, /No verified geolocated AIS records/);
  assert.match(renderer, /replaceTransportPrimitiveCollection/);
  assert.doesNotMatch(renderer, /Entity/);
});

test("the layer is available only when real positions exist, and blocked otherwise", () => {
  assert.match(align, /const renderable = records\.length > 0 && snapshot\.mock_count === 0;/);
  assert.match(align, /renderable \? \(stale \? "STALE_LAST_GOOD" : "AVAILABLE"\) : "UPSTREAM_BLOCKED"/);
  assert.match(align, /cesium_renderer_available: renderable/);
  assert.match(align, /kind: "vessel_positions"/);
});

test("the snapshot is presented as a sample, not a census of the world's ships", () => {
  assert.match(app, /vessel_positions: \["AIS vessel position", "Sample of selected port regions · not a complete census"\]/);
  assert.match(app, /\["Coverage", latestMaritimeSnapshot\?\.coverage_limitation/);
  assert.match(app, /if \(config\.kind === "vessel_positions"\) return this\.createVesselPositionEntry\(config\);/);
});
