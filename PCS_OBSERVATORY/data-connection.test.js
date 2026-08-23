import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const source = await readFile(new URL("./app.js", import.meta.url), "utf8");

test("observed CWA records remain distinct from Open-Meteo forecast", () => {
  assert.match(source, /CWA official station records/);
  assert.match(source, /Weather · OBSERVED vs FORECAST/);
  assert.match(source, /Open-Meteo weather and CAMS air-quality grids/);
});

test("mobility and mass-gathering endpoints feed the existing panel", () => {
  assert.match(source, /\/api\/human-mobility/);
  assert.match(source, /\/api\/mass-gatherings/);
  assert.match(source, /normalizeTicketmasterRows/);
  assert.match(source, /normalizeMobilityRows/);
});

test("Batch 1 panel does not render risk or inferred attendance fields", () => {
  const scaleFunction = source.match(/function populationEventScale\(row\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.doesNotMatch(scaleFunction, /risk_index|estimated_attendance|crowd_density/);
  assert.match(scaleFunction, /row\.attendance/);
  assert.match(scaleFunction, /Attendance UNKNOWN/);
  assert.match(source, /attendance is null unless explicitly supplied/);
});

test("globe markers require provider coordinates", () => {
  const renderer = source.match(/function renderDataConnectionMarkers\(rows\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(renderer, /if \(!coordinates\) return/);
  assert.match(renderer, /upsertGeographicEntity/);
});
