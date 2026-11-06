import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const root = new URL("./", import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), "utf8");
const manager = read("deep-space.js");
const html = read("index.html");
const card = read("unified-object-card.js");
const css = read("deep-space.css");

test("three-axis routing loads before the existing Deep Space manager", () => {
  const routing = html.indexOf('src="./deep-space-routing.js');
  const deepSpace = html.indexOf('src="./deep-space.js');
  assert.ok(routing > 0 && deepSpace > routing);
  assert.match(manager, /THREE-AXIS SCIENTIFIC ROUTING/);
  assert.match(manager, /WHERE · PHYSICAL SCALE/);
  assert.match(manager, /WHAT · OBJECTS \/ EVENTS/);
  assert.match(manager, /HOW · OBSERVATIONS/);
});

test("routing UI reuses the manager and does not add a viewer canvas or animation loop", () => {
  assert.doesNotMatch(manager, /new Cesium\.Viewer/);
  assert.match(manager, /wheelZoomFrame=requestAnimationFrame\(/);
  assert.doesNotMatch(manager, /createElement\(["']canvas["']\)/);
  assert.match(manager, /installScientificAxisControls/);
  assert.match(manager, /syncScientificAxisControls/);
});

test("catalog selection opens a position-fidelity Object Card and model-derived distance cannot exact-focus", () => {
  assert.match(manager, /ObjectCard\.transient\(record,placement,routingScaleId\)/);
  assert.match(manager, /positionFidelity!==CompactSpatial\.FIDELITY\.MODEL_DERIVED/);
  assert.match(manager, /independent physical Focus unavailable/);
  assert.match(card, /ANGULAR SKY PROJECTION/);
  assert.match(card, /Physical Cartesian focus prohibited/);
});

test("responsive routing controls preserve the existing physical-scale panel", () => {
  assert.match(css, /deep-space-axis-panel/);
  assert.match(css, /deep-space-routing-grid/);
  assert.match(css, /grid-template-columns:1fr 1fr/);
  assert.match(css, /@media\(max-width:700px\)/);
  assert.match(css, /deep-space-routing-grid\{grid-template-columns:1fr\}/);
});

test("Galactic Center and Magellanic System remain explicit Milky Way views", () => {
  assert.match(manager, /enterMilkyWay\(\{view:"galactic-center"\}\)/);
  assert.match(manager, /setMilkyWayCamera\("magellanic"/);
  assert.match(manager, /if\(canonicalSelected&&scaleContext==="milky-way"\)/);
  assert.match(manager, /targetId:canonicalSelected\.pcsObjectId/);
});

test("cross-scale disabling does not erase a user filter preference", () => {
  assert.doesNotMatch(manager, /if\(input\.disabled\)input\.checked=false/);
  assert.match(manager, /checked:not\(:disabled\)/);
  assert.match(manager, /input\.disabled=!relevant\|\|awaiting\|\|unavailable/);
});

test("nearby-galaxy compact catalogs are opt-in and controls show scale-aware states", () => {
  assert.match(manager, /nearbyAcceptanceScale\?\[\]:Routing\.defaultObjectClasses/);
  assert.match(manager, /Routing\.objectAvailability/);
  assert.match(manager, /Routing\.observationAvailability/);
  assert.match(manager, /NO MATCHING OBJECTS/);
});
