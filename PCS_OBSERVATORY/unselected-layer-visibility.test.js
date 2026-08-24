import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

test("data-connection event markers are not rendered without an explicit layer selection", () => {
  const loader = app.match(/async function loadPcsEvidencePanels\(\)[\s\S]*?\n\}/)?.[0] || "";
  assert.match(app, /function renderDataConnectionMarkers/);
  assert.match(app, /record_type === "event" \? Cesium\.Color\.ORANGE/);
  assert.doesNotMatch(loader, /renderDataConnectionMarkers\(dataConnectionRows\)/);
});
