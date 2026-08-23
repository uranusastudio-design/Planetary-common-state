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

test("Sentinel and Marine use lazy imagery without global grid entities", () => {
  for (const id of ["sentinel-true-color", "sentinel-ndvi", "sentinel-no2", "marine-sst", "marine-sea-level"]) assert.match(html, new RegExp(`data-weather-layer="${id}"`));
  assert.match(app, /UrlTemplateImageryProvider/);
  assert.match(app, /WebMapTileServiceImageryProvider/);
  assert.match(app, /GeographicTilingScheme/);
  assert.match(app, /\["weather", "gibs_wmts", "marine_wmts"\]\.includes\(config\.kind\)/);
  assert.match(app, /datasetId: "marine-sea-level"/);
  const batch3 = app.slice(app.indexOf('"sentinel-true-color"'), app.indexOf("const celestialTargetConfig"));
  assert.doesNotMatch(batch3, /Entity|PointPrimitive/);
});

test("ERA5 and population baseline expose honest pending renderer semantics", () => {
  assert.match(html, /ERA5 REANALYSIS · raster derivative pending/);
  assert.match(html, /WorldPop Global2 · ESTIMATED \/ MODELLED · raster derivative pending/);
  assert.match(html, /data-batch3-metadata-layer="population-baseline"/);
  assert.doesNotMatch(html, /CURRENT PEOPLE|OBSERVED_REALTIME|LIVE POPULATION/i);
});
