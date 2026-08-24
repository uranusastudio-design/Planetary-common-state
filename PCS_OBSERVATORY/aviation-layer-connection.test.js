import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

test("multi-provider aviation snapshot becomes a user-controlled batched Cesium layer", () => {
  assert.match(app, /function alignCurrentAviationCapability/);
  assert.match(app, /records\.length > 0 && snapshot\.mock_count === 0/);
  assert.match(app, /OpenSky Network terms \+ ADSB\.lol provider terms/);
  assert.match(app, /OpenSky OAuth is handled server-side; ADSB\.lol remains a regional fallback/);
  assert.match(app, /visualization_type: renderable \? "batched_position"/);
  assert.match(app, /createBatchedPositionEntry/);
  assert.match(app, /PointPrimitiveCollection/);
});

test("aviation rendering remains coordinate gated and does not create Cesium entities", () => {
  const renderer = app.match(/createBatchedPositionEntry[\s\S]*?\n  \}/)?.[0] || "";
  assert.match(app, /function validTransportCoordinates/);
  assert.match(renderer, /validTransportCoordinates/);
  assert.doesNotMatch(renderer, /viewer\.entities|new Cesium\.Entity/);
});
