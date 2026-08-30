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

test("Human Mass Concentration distinguishes observed, estimated and unknown attendance without risk", () => {
  const scaleFunction = source.match(/function populationEventScale\(row\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.doesNotMatch(scaleFunction, /risk_index|crowd_density|danger|threat/);
  assert.match(scaleFunction, /attendance_observed/);
  assert.match(scaleFunction, /attendance_estimated/);
  assert.match(scaleFunction, /Attendance UNKNOWN/);
  assert.match(source, /analysis_status/);
});

test("existing panel exposes Human Mass Concentration event types without a religion module", async () => {
  const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
  assert.match(html, /id="pcs-mass-gatherings"/);
  assert.match(html, /id="population-event-type-filter"/);
  for (const type of ["RELIGIOUS", "PILGRIMAGE", "SPORTS", "MUSIC", "FESTIVAL", "POLITICAL", "PARADE", "CIVIC", "OTHER"]) assert.match(html, new RegExp(`>${type}<`));
  assert.doesNotMatch(html, /religion-news|religious-news/i);
});

test("globe markers require provider coordinates", () => {
  const renderer = source.match(/function renderDataConnectionMarkers\(rows\) \{[\s\S]*?\n\}/)?.[0] || "";
  assert.match(renderer, /if \(!coordinates\) return/);
  assert.match(renderer, /upsertGeographicEntity/);
});
