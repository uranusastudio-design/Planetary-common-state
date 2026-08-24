import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const app = readFileSync(new URL("./app.js", import.meta.url), "utf8");

test("data-connection event markers are not rendered without an explicit layer selection", () => {
  const loader = app.match(/async function loadPcsEvidencePanels\(\)[\s\S]*?\n\}/)?.[0] || "";
  assert.match(app, /function selectPopulationEventLocation/);
  assert.match(app, /eventMarker \? Cesium\.Color\.ORANGE : Cesium\.Color\.CYAN/);
  assert.doesNotMatch(loader, /renderDataConnectionMarkers\(dataConnectionRows\)/);
});

test("only the selected event or mobility row owns one map marker", () => {
  assert.match(app, /dataConnectionDataSource\.entities\.removeAll\(\)/);
  assert.match(app, /selectedPopulationRecordId = recordId/);
  assert.match(app, /new Set\(\[recordId\]\)/);
  assert.match(app, /This event has no verified location to display/);
  assert.match(app, /event\.key !== "Enter" && event\.key !== " "/);
});
