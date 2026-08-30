/**
 * pcs-scale-controller.test.js
 * Tests for Phase 2 Monitoring Scale implementation.
 * Uses node:test (Node.js built-in). Reads source files as text.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFile(path.join(__dirname, f), "utf8");

// ── Source files loaded once ──────────────────────────────────────────────────
const [registry, controller, analysis, html, appJs] = await Promise.all([
  read("pcs-geographic-registry.js"),
  read("pcs-scale-controller.js"),
  read("pcs-analysis-core.js"),
  read("index.html"),
  read("app.js"),
]);

// ── index.html: scale buttons must be enabled ─────────────────────────────────
test("scale buttons are not disabled in index.html", () => {
  const modes = ["planet", "continent", "country", "city", "satellite-view"];
  modes.forEach((mode) => {
    assert.match(html, new RegExp(`data-observatory-mode="${mode}"`), `missing button for ${mode}`);
  });
  // None of the monitoring-scale buttons should carry disabled attribute
  const scaleStrip = html.match(/<div id="monitoring-scale-controls"[\s\S]*?<\/div>/)?.[0] || "";
  assert.ok(!scaleStrip.includes(' disabled'), "Scale buttons must not have disabled attribute");
});

// ── index.html: script order correct ──────────────────────────────────────────
test("script load order: registry → app → controller → module", () => {
  // Use src attribute patterns to avoid false matches inside other strings
  const regIdx  = html.indexOf('"./pcs-geographic-registry.js"');
  const appIdx  = html.indexOf('"./app.js');            // matches app.js and app.js?v=...
  const ctrlIdx = html.indexOf('"./pcs-scale-controller.js');
  const coreIdx = html.indexOf('type="module"');
  assert.ok(regIdx  > 0 && appIdx  > regIdx,  "app.js must come after pcs-geographic-registry.js");
  assert.ok(appIdx  > 0 && ctrlIdx > appIdx,  "pcs-scale-controller.js must come after app.js");
  assert.ok(ctrlIdx > 0 && coreIdx > ctrlIdx, "pcs-analysis-core.js (module) must come after pcs-scale-controller.js");
});

// ── index.html: CSS links present ────────────────────────────────────────────
test("pcs-scale-controller.css is linked in index.html", () => {
  assert.ok(html.includes("pcs-scale-controller.css"), "CSS link missing");
});

// ── index.html: geo context display elements exist ────────────────────────────
test("pcs-context-scale and pcs-context-region elements exist in index.html", () => {
  assert.ok(html.includes('id="pcs-context-scale"'), "pcs-context-scale element missing");
  assert.ok(html.includes('id="pcs-context-region"'), "pcs-context-region element missing");
});

// ── index.html: pcs-geographic-controls container exists ─────────────────────
test("pcs-geographic-controls container exists in index.html", () => {
  assert.ok(html.includes('id="pcs-geographic-controls"'), "pcs-geographic-controls container missing");
});

// ── pcs-geographic-registry.js: 7 continents ─────────────────────────────────
test("registry defines 7 continents", () => {
  const continents = ["africa", "asia", "europe", "north_america", "south_america", "oceania", "antarctica"];
  continents.forEach((c) => {
    assert.ok(registry.includes(`"${c}"`), `continent ${c} missing from registry`);
  });
});

// ── pcs-geographic-registry.js: 5 satellite sources ─────────────────────────
test("registry defines 5 satellite sources (Earth-observation only)", () => {
  const sources = [
    "sentinel-true-color",
    "sentinel-ndvi",
    "sentinel-no2",
    "marine-sst",
    "marine-sea-level",
  ];
  sources.forEach((s) => {
    assert.ok(registry.includes(`"${s}"`), `satellite source ${s} missing from registry`);
  });
});

// ── pcs-geographic-registry.js: all country meta matches app.js regionConfig ─
test("registry COUNTRY_META keys match app.js regionConfig keys", () => {
  const keys = ["taiwan", "japan", "korea", "china", "singapore", "dubai", "usa", "canada", "uk"];
  keys.forEach((k) => {
    // Keys appear as unquoted object property names (e.g., `china:`) or quoted (e.g., `"china"`)
    const inRegistry = registry.includes(`"${k}"`) || registry.includes(`${k}:`) || registry.includes(`${k} :`);
    assert.ok(inRegistry, `COUNTRY_META missing key: ${k}`);
    const inApp = appJs.includes(`"${k}"`) || appJs.includes(`${k}:`);
    assert.ok(inApp, `app.js regionConfig missing key: ${k}`);
  });
});

// ── pcs-geographic-registry.js: satellite status text ───────────────────────
test("satellite sources have correct status text (not fake data)", () => {
  assert.ok(
    registry.includes("DATA CONNECTED — VISUALIZATION NOT AVAILABLE"),
    "Satellite status must reflect actual state"
  );
  assert.ok(
    !registry.includes("VISUALIZATION AVAILABLE") || registry.includes("hasRenderer: false"),
    "No satellite source should claim visualization is available with hasRenderer: false"
  );
});

// ── pcs-scale-controller.js: pcsGeoState defined ────────────────────────────
test("controller defines window.pcsGeoState with set()", () => {
  assert.ok(controller.includes("window.pcsGeoState"), "pcsGeoState not set on window");
  assert.ok(controller.includes("set("), "pcsGeoState.set() missing");
});

// ── pcs-scale-controller.js: fires pcs:geographic-context ────────────────────
test("controller dispatches pcs:geographic-context CustomEvent", () => {
  assert.ok(
    controller.includes("pcs:geographic-context"),
    "pcs:geographic-context event not dispatched"
  );
});

// ── pcs-scale-controller.js: breadcrumb navigation present ───────────────────
test("controller builds breadcrumb navigation", () => {
  assert.ok(controller.includes("geo-breadcrumb"), "breadcrumb CSS class missing");
  assert.ok(controller.includes("geo-breadcrumb-btn"), "breadcrumb button class missing");
  assert.ok(controller.includes("Earth"), "Earth crumb missing");
});

// ── pcs-scale-controller.js: continent picker uses PCS_GEO.CONTINENTS ────────
test("continent picker iterates PCS_GEO.CONTINENTS", () => {
  assert.ok(controller.includes("PCS_GEO"), "PCS_GEO not referenced in controller");
  assert.ok(controller.includes("CONTINENTS"), "CONTINENTS not referenced in controller");
  assert.ok(controller.includes("continent-picker"), "continent-picker class missing");
  assert.ok(controller.includes("geo-continent-btn"), "continent button class missing");
});

// ── pcs-scale-controller.js: country search input ───────────────────────────
test("country picker has search input", () => {
  assert.ok(controller.includes("country-picker"), "country-picker class missing");
  assert.ok(controller.includes("Search country"), "country search placeholder missing");
  assert.ok(controller.includes("country-result-item"), "country result item class missing");
});

// ── pcs-scale-controller.js: city search with Nominatim + debounce ────────────
test("city picker uses Nominatim with 350ms debounce", () => {
  assert.ok(controller.includes("nominatim.openstreetmap.org"), "Nominatim URL missing");
  assert.ok(controller.includes("350"), "Nominatim debounce delay missing");
  assert.ok(controller.includes("AbortController"), "AbortController for race prevention missing");
  assert.ok(controller.includes("city-picker"), "city-picker class missing");
});

// ── pcs-scale-controller.js: city fallback list ──────────────────────────────
test("city fallback list contains at least 10 cities", () => {
  const matches = controller.match(/CITY_FALLBACK\s*=\s*\[[\s\S]*?\]/)?.[0] || "";
  const cityCount = (matches.match(/\{/g) || []).length;
  assert.ok(cityCount >= 10, `CITY_FALLBACK has only ${cityCount} cities (need ≥ 10)`);
});

// ── pcs-scale-controller.js: satellite view picker ───────────────────────────
test("satellite view picker renders satellite sources", () => {
  assert.ok(controller.includes("satellite-picker"), "satellite-picker class missing");
  assert.ok(controller.includes("satellite-source-row"), "satellite-source-row class missing");
  assert.ok(controller.includes("satellite-source-status"), "satellite-source-status class missing");
});

// ── pcs-scale-controller.js: satellite disambiguation note ───────────────────
test("satellite view includes disambiguation note separating Earth-obs from solar system satellites", () => {
  assert.ok(
    controller.includes("Solar System") || controller.includes("natural satellite"),
    "Satellite view must clarify it is Earth-observation (not Solar System satellites)"
  );
});

// ── pcs-scale-controller.js: URL state persistence ───────────────────────────
test("controller persists scale state to URL", () => {
  assert.ok(controller.includes("history.replaceState"), "URL state persistence (history.replaceState) missing");
  assert.ok(controller.includes("URLSearchParams"), "URLSearchParams usage missing");
});

// ── pcs-scale-controller.js: flyTo uses coordinates, not string match ────────
test("flyTo uses lat/lon coordinates only (no string title matching)", () => {
  assert.ok(controller.includes("flyTo"), "flyTo call missing in controller");
  assert.ok(
    !controller.includes(".title") && !controller.includes(".name.includes"),
    "Spatial filtering must not use string title matching"
  );
  assert.ok(controller.includes("lat"), "lat coordinate required for flyTo");
  assert.ok(controller.includes("lon"), "lon coordinate required for flyTo");
});

// ── pcs-scale-controller.js: bridge functions used correctly ─────────────────
test("controller uses _pcsGeoRuntime bridge (not direct cesiumViewer)", () => {
  assert.ok(controller.includes("_pcsGeoRuntime"), "_pcsGeoRuntime bridge missing");
  assert.ok(!controller.includes("cesiumViewer"), "controller must not directly reference cesiumViewer");
  assert.ok(!controller.includes("new Cesium.Viewer"), "controller must not create a second Cesium.Viewer");
});

// ── app.js: exactly ONE new Cesium.Viewer ────────────────────────────────────
test("app.js contains exactly one new Cesium.Viewer instantiation", () => {
  const count = (appJs.match(/new Cesium\.Viewer\(/g) || []).length;
  assert.equal(count, 1, `Expected 1 Cesium.Viewer, found ${count}`);
});

// ── app.js: bridge functions exposed ─────────────────────────────────────────
test("app.js exposes _pcsGeoRuntime bridge object", () => {
  assert.ok(appJs.includes("window._pcsGeoRuntime"), "_pcsGeoRuntime bridge not in app.js");
  assert.ok(appJs.includes("window._pcsGeoFlyTo"),   "_pcsGeoFlyTo bridge not in app.js");
  assert.ok(appJs.includes("window._pcsSetRegion"),   "_pcsSetRegion bridge not in app.js");
});

// ── pcs-analysis-core.js: listens for pcs:geographic-context ─────────────────
test("pcs-analysis-core.js listens for pcs:geographic-context", () => {
  assert.ok(
    analysis.includes("pcs:geographic-context"),
    "pcs-analysis-core.js does not listen for pcs:geographic-context"
  );
});

// ── pcs-analysis-core.js: pcs:domain-readiness still dispatched in app.js ────
test("pcs:domain-readiness event is still dispatched in app.js", () => {
  assert.ok(
    appJs.includes("pcs:domain-readiness"),
    "pcs:domain-readiness event missing from app.js (regression)"
  );
});

// ── No fake numeric values for pipeline vars ──────────────────────────────────
test("controller introduces no fake numeric values for L(t)/R(t)/Λ(t)/L⃗(t)", () => {
  const fakePat = /L\(t\)\s*[:=]\s*[0-9.]+|R\(t\)\s*[:=]\s*[0-9.]+|Λ\(t\)\s*[:=]\s*[0-9.]+/;
  assert.ok(!fakePat.test(controller), "Controller must not set fake numeric pipeline values");
});

// ── No fake geographic scores ─────────────────────────────────────────────────
test("controller does not produce fake region-specific PCS scores", () => {
  const scorePatterns = [/score\s*[:=]\s*[0-9.]+/, /pcsScore\s*[:=]\s*[0-9.]+/, /residual\s*[:=]\s*[0-9.]+/i];
  scorePatterns.forEach((pat) => {
    assert.ok(!pat.test(controller), `Controller must not generate fake PCS scores (${pat})`);
  });
});
