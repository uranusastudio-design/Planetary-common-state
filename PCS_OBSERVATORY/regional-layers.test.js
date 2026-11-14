// Regional layer acceptance (2026-11-10): the cards say how many earthquakes
// came from which window, and a region without coastal stations disables the
// coastal box instead of failing on click.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const fn = app.match(/function updateRegionalLayerControls\(payload\) \{[\s\S]*?\n\}\n/)?.[0] || "";

test("the regional render updates both layer cards", () => {
  assert.match(app, /renderRegionalSeasonal\(payload\);\n  updateRegionalLayerControls\(payload\);/);
});

test("the earthquake card states the count and the source window", () => {
  assert.match(fn, /quakes\.scope_label/);
  assert.match(fn, /=== 1 \? "event" : "events"/);
  assert.match(fn, /UNAVAILABLE · /);
});

test("a region with no coastal stations disables the box, and never unchecks an active layer", () => {
  assert.match(fn, /if \(coastalControl && !coastalControl\.checked\) coastalControl\.disabled = stationCount === 0;/);
  assert.match(fn, /No coastal stations configured for this region/);
  assert.match(fn, /stationCount === 1 \? "station" : "stations"/);
});

test("an empty earthquake window names its source instead of always blaming USGS", () => {
  assert.doesNotMatch(app, /USGS returned no qualifying earthquake points/);
  assert.match(app, /No qualifying earthquakes for this region in the source window/);
});
