import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const html = await readFile(new URL("./index.html", import.meta.url), "utf8");

test("Batch 2 production endpoints feed dedicated aviation and maritime streams", () => {
  assert.match(app, /\/api\/aviation/); assert.match(app, /\/api\/maritime/);
  assert.match(html, /id="aviation-list"/); assert.match(html, /id="maritime-list"/);
});

test("global transport globe rendering is batched and coordinate gated", () => {
  const renderer = app.match(/function replaceTransportPrimitiveCollection[\s\S]*?\n\}/)?.[0] || "";
  assert.match(renderer, /PointPrimitiveCollection/); assert.match(renderer, /DistanceDisplayCondition/); assert.match(renderer, /NearFarScalar/);
  assert.match(renderer, /Number\.isFinite\(latitude\)/); assert.doesNotMatch(renderer, /upsertGeographicEntity/);
});

test("Batch 2 cards expose provider state without risk, passenger, cargo or intent inference", () => {
  const renderer = app.match(/function createTransportObservationRow[\s\S]*?\n\}/)?.[0] || "";
  assert.doesNotMatch(renderer, /risk score|threat score|danger index|estimated passenger|estimated cargo|military intent/i);
  assert.match(renderer, /No destination inference/);
  assert.match(html, /No passenger, cargo, risk, threat, or intent inference/);
});
