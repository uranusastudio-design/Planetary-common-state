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
  assert.match(app, /\["weather", "gibs_wmts", "external_raster", "marine_wmts", "population_raster"\]\.includes\(config\.kind\)/);
  assert.match(app, /datasetId: "marine-sea-level"/);
  const batch3 = app.slice(app.indexOf('"sentinel-true-color"'), app.indexOf("const celestialTargetConfig"));
  assert.doesNotMatch(batch3, /Entity|PointPrimitive/);
});

test("ERA5 stays pending while population baseline exposes modelled raster semantics", () => {
  assert.match(html, /ERA5 REANALYSIS · raster derivative pending/);
  assert.match(html, /Dataset: WorldPop Global2 Population Counts · Release: R2025A v1 · Reference year: 2025 · Resolution: ~1 km · Data class: MODELLED Population Estimate/i);
  assert.match(app, /kind: "population_raster"/);
  assert.match(app, /Estimated resident population distribution.*SPARSE → DENSE.*Visual scale: LOG.*Reference year: 2025.*Dataset: WorldPop Global2 Population Counts.*Data class: MODELLED POPULATION ESTIMATE/);
  assert.match(app, /\["weather", "population_raster"\]\.includes\(config\.kind\)\s*\? selectors\.weatherLegends/);
  assert.match(app, /artifact_status !== "PASS"/);
  assert.match(app, /renderer_status !== "PASS"/);
  assert.doesNotMatch(`${html}\n${app}`, /LIVE POPULATION|CURRENT PEOPLE|CURRENT CROWD/i);
});

test("Population remains lazy Cesium imagery with a dedicated legend and no entity grid", () => {
  const populationConfig = app.slice(app.indexOf('"population-baseline"'), app.indexOf("const regionConfig"));
  assert.match(populationConfig, /kind: "population_raster"/);
  assert.doesNotMatch(populationConfig, /Entity|PointPrimitive/);
  assert.match(app, /activeEarthLayers\.set\(layerId, entry\)/);
  assert.doesNotMatch(app, /config\.kind === "population_raster" && code === 404/);
});
