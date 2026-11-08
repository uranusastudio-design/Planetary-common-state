import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");

test("Batch 2 production endpoints feed dedicated aviation and maritime streams", () => {
  assert.match(app, /\/api\/aviation/); assert.match(app, /\/api\/maritime/);
  assert.match(html, /id="aviation-list"/); assert.match(html, /id="maritime-list"/);
});

test("global transport globe rendering is batched and coordinate gated", () => {
  const renderer = app.match(/function replaceTransportPrimitiveCollection[\s\S]*?\n\}/)?.[0] || "";
  assert.match(renderer, /PointPrimitiveCollection/); assert.match(renderer, /DistanceDisplayCondition/); assert.match(renderer, /NearFarScalar/);
  assert.match(renderer, /Number\.isFinite\(latitude\)/); assert.doesNotMatch(renderer, /upsertGeographicEntity/);
});

test("current multi-provider aviation capability overrides the stale metadata-only registry", () => {
  assert.match(app, /function alignCurrentTransportCapabilities/);
  assert.match(app, /layer\.id === "aviation" && latestAviationSnapshot/);
  assert.match(app, /provider: snapshot\.provider \|\| layer\.provider/);
  assert.match(app, /OpenSky Network terms \+ ADSB\.lol provider terms/);
  assert.match(app, /OpenSky OAuth is handled server-side; ADSB\.lol remains a regional fallback/);
  assert.match(app, /runtime_status: renderable \? \(stale \? "STALE_LAST_GOOD" : "AVAILABLE"\)/);
  assert.match(app, /cesium_renderer_available: renderable, checkbox_connected: renderable/);
  assert.match(app, /visualization_type: renderable \? "batched_position"/);
  assert.match(app, /createBatchedPositionEntry/);
  assert.match(app, /PointPrimitiveCollection/);
  assert.doesNotMatch(app.match(/createBatchedPositionEntry[\s\S]*?\n  \}/)?.[0] || "", /Cesium\.Entity|viewer\.entities/);
});

test("shipping and satellite blockers remain disabled with specific expanded reasons", () => {
  assert.match(app, /No verified geolocated AIS records are currently available from the upstream provider/);
  assert.match(app, /\["Connector", "READY"\].*\["Upstream", "SILENT \/ BLOCKED"\]/s);
  // Satellite: until 2026-11-08 these were fixed "Worker access BLOCKED / HTTP
  // 403 / pipeline NOT YET ENABLED" rows. The backend now reads a 6-hourly
  // CelesTrak summary from R2, so the rows must come from the layer itself,
  // the globe renderer stays disabled, and the fixed blocker text must be gone.
  const satellite = app.match(/if \(layer\.id === "satellite-observations"\) return \[[\s\S]*?\n  \];/)?.[0] || "";
  assert.match(satellite, /\["Active objects", layer\.value/);
  assert.match(satellite, /\["Newest GP epoch", formatPcsTime\(layer\.observation_time\)\]/);
  assert.match(satellite, /\["Visualization", "DISABLED"\]/);
  assert.doesNotMatch(satellite, /HTTP 403|NOT YET ENABLED|EGRESS IP RESTRICTION/);
});

test("global mean sea level stays metadata-only with a truthful geometry explanation", () => {
  assert.match(app, /\["Indicator", "GLOBAL MEAN SEA LEVEL"\]/);
  assert.match(app, /It is NOT a spatial local sea-level raster/);
  assert.match(app, /without validated local geometry/);
  assert.doesNotMatch(app, /Sea level · Honolulu station/);
});

test("transport semantics forbid inference and require mock zero for aviation rendering", () => {
  assert.match(app, /records\.length > 0 && snapshot\.mock_count === 0/);
  assert.match(app, /No passenger count, destination, risk, intent, or occupancy inference/);
  assert.match(app, /validTransportCoordinates/);
});

test("Batch 2 cards expose provider state without risk, passenger, cargo or intent inference", () => {
  const renderer = app.match(/function createTransportObservationRow[\s\S]*?\n\}/)?.[0] || "";
  assert.doesNotMatch(renderer, /risk score|threat score|danger index|estimated passenger|estimated cargo|military intent/i);
  assert.match(renderer, /No destination inference/);
  assert.match(html, /No passenger, cargo, risk, threat, or intent inference/);
});
