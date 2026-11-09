// Live Weather Layers acceptance fixes (2026-11-09): an occasional Copernicus
// Marine tile error must not close the layer, each card names its provider,
// only a real observation time is called "observed", and OpenWeather's faint
// tiles are made visible without touching any other layer's opacity.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const configBlock = app.slice(app.indexOf("const WEATHER_LAYER_CONFIG = {"), app.indexOf("const regionConfig = {"));
const line = (id) => configBlock.split("\n").find((row) => row.trim().startsWith(`${id}:`) || row.trim().startsWith(`"${id}":`)) || "";

test("every live weather card names its provider", () => {
  for (const id of ["clouds", "rain", "temp", "wind"]) assert.match(line(id), /provider: "OpenWeather"/);
  for (const id of ["sentinel-true-color", "sentinel-ndvi", "sentinel-no2"]) assert.match(line(id), /provider: "Copernicus Data Space"/);
  for (const id of ["marine-sst", "marine-sea-level"]) assert.match(line(id), /provider: "Copernicus Marine Service"/);
});

test("times that are not observations are not called observed", () => {
  for (const id of ["clouds", "rain", "temp", "wind"]) assert.match(line(id), /timeLabel: "tile updated"/);
  for (const id of ["sentinel-true-color", "sentinel-ndvi"]) assert.match(line(id), /timeLabel: "30-day mosaic · newest scene over Taiwan"/);
  assert.match(line("sentinel-no2"), /timeLabel: "2-day composite · newest scene over Taiwan"/);
  assert.match(line("marine-sea-level"), /timeLabel: "reanalysis valid"/);
  assert.match(app, /isFutureValidTime \? "forecast valid"/);
});

test("a transient tile failure is retried and skipped; only a run of failures closes the layer", () => {
  const branch = app.match(/const transientTileFailure = [\s\S]*?\n        \}\n/)?.[0] || "";
  assert.match(branch, /config\.kind === "marine_wmts" && code >= 500/);
  assert.match(branch, /config\.kind === "external_raster" && \(!code \|\| code >= 500 \|\| code === 429\)/);
  assert.match(branch, /error\.timesRetried < 2/);
  assert.match(branch, /error\.retry = true/);
  assert.match(branch, /entry\.skippedTiles < TRANSIENT_TILE_FAILURE_LIMIT/);
  assert.match(app, /const TRANSIENT_TILE_FAILURE_LIMIT = 8;/);
});

test("a refused Sentinel tile is not treated as transient", () => {
  const branch = app.match(/const transientTileFailure = [\s\S]*?;\n/)?.[0] || "";
  assert.doesNotMatch(branch, /401|403/);
});

test("the visibility gain applies only to layers that declare one", () => {
  assert.equal((app.match(/entry\.layer\.alpha = (?:opacity|value) \* \(config\.alphaGain \|\| 1\)/g) || []).length, 2);
  for (const id of ["clouds", "rain", "temp", "wind"]) assert.match(line(id), /alphaGain: [23]/);
  for (const id of ["sentinel-true-color", "sentinel-ndvi", "sentinel-no2", "marine-sst", "marine-sea-level", "population-baseline", "owid-population"]) assert.doesNotMatch(line(id), /alphaGain/);
});

test("NO2 tiles leave the browser's day-long cache of the old single-scene tiles", () => {
  assert.match(line("sentinel-no2"), /tileQuery: "\?composite=orbit-1"/);
  assert.match(app, /\/\{z\}\/\{x\}\/\{y\}\.png\$\{config\.tileQuery \|\| ""\}`/);
  for (const id of ["sentinel-true-color", "sentinel-ndvi"]) assert.doesNotMatch(line(id), /tileQuery/);
});

test("each Sentinel card reads its own mission's newest scene", () => {
  assert.match(app, /config\.path === "no2" \? "Sentinel-5P" : "Sentinel-2"/);
  assert.match(app, /scene\.mission === mission/);
  assert.doesNotMatch(app, /observationTime: satellite\?\.latest_acquisition/);
});

test("population estimates are not called observations", async () => {
  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  assert.match(line("population-baseline"), /provider: "WorldPop"/);
  assert.match(app, /modelled estimate · reference year/);
  assert.match(html, /country-level annual estimates on modern borders/);
  assert.doesNotMatch(html, /country-level annual observation|Population observation year/);
});
