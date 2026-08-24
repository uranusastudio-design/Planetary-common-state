import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");

test("Batch 3 endpoints remain independent cached data connections", () => {
  for (const endpoint of ["climate", "satellite", "ocean", "population-baseline"]) assert.match(app, new RegExp(`\\b${endpoint.replace("-", "\\-")}\\b`));
  assert.match(app, /\/api\/\$\{endpoint\}/);
  assert.match(app, /loadBatch3LayerStatus/);
  assert.doesNotMatch(app, /combined.?risk|climate.?residual|temperature.*firms.*correlation/i);
});

test("Sentinel, Marine, and WorldPop use lazy imagery without global grid entities", () => {
  for (const id of ["sentinel-true-color", "sentinel-ndvi", "sentinel-no2", "marine-sst", "marine-sea-level", "population-baseline"]) assert.match(html, new RegExp(`data-weather-layer="${id}"`));
  assert.match(app, /UrlTemplateImageryProvider/);
  assert.match(app, /WebMapTileServiceImageryProvider/);
  assert.match(app, /GeographicTilingScheme/);
  assert.match(app, /\["weather", "gibs_wmts", "marine_wmts", "population_raster"\]\.includes\(config\.kind\)/);
  assert.match(app, /datasetId: "marine-sea-level"/);
  const batch3 = app.slice(app.indexOf('"sentinel-true-color"'), app.indexOf("const celestialTargetConfig"));
  assert.doesNotMatch(batch3, /Entity|PointPrimitive/);
});

test("ERA5 stays pending while population baseline exposes modelled raster semantics", () => {
  assert.match(html, /ERA5 REANALYSIS · raster derivative pending/);
  assert.match(html, /Dataset: WorldPop Global2 · Release: R2025A v1 · Reference year: 2025 · Resolution: ~1 km · Data class: MODELLED POPULATION ESTIMATE/);
  assert.match(app, /kind: "population_raster"/);
  assert.match(app, /SPARSE.*DENSE.*MODELLED · 2025 · LOG SCALE/);
  assert.match(app, /artifact_status !== "PASS"/);
  assert.match(app, /renderer_status !== "PASS"/);
  assert.doesNotMatch(`${html}\n${app}`, /LIVE POPULATION|CURRENT PEOPLE|CURRENT CROWD/i);
});
