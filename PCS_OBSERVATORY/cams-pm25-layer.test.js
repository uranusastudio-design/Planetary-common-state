// The air-quality layer draws CAMS's own PM2.5 forecast through ECMWF's WMS
// (2026-11-09). It is a model forecast and must stay labelled as one.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");

test("cams_wms is routed to the imagery renderer", () => {
  assert.match(app, /if \(config\.kind === "cams_wms"\) return this\.createImageryEntry\(config, viewer\);/);
});

test("the CAMS map uses the backend's forecast time and refuses to draw without one", () => {
  const branch = app.match(/config\.kind === "cams_wms"\) \{[\s\S]*?else if \(config\.kind === "population_raster"\)/)?.[0] || "";
  assert.match(branch, /config\.record\?\.details\?\.map_valid_time/);
  assert.match(branch, /forecast time is unavailable/);
  assert.match(branch, /validateImageResource\(probe\.toString\(\)/);
  assert.match(branch, /WebMapServiceImageryProvider/);
});

test("the map is credited and legended as a model forecast, not an observation", () => {
  const branch = app.match(/config\.kind === "cams_wms"\) \{[\s\S]*?else if \(config\.kind === "population_raster"\)/)?.[0] || "";
  assert.match(branch, /MODELLED FORECAST/);
  assert.match(app, /cams_wms: \["MODELLED FORECAST · not an observation"/);
});
