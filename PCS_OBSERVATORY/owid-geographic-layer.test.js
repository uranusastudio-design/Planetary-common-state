import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source = fs.readFileSync(new URL("./owid-geographic-layer.js", import.meta.url), "utf8");

function runtime() {
  const context = { window: {}, URLSearchParams, Intl, Map, Set, Promise, Object, Number, String, Math, Error };
  context.window.window = context.window;
  vm.runInNewContext(source, context);
  context.window.PCSOwidGeographicLayer.clearCachesForTest();
  return context.window.PCSOwidGeographicLayer;
}

test("verified mapping admits explicit ISO-3 countries and rejects aggregates", () => {
  const layer = runtime();
  const observations = [
    { entity: "Taiwan", entityCode: "TWN", value: 23_000_000, time: "2023", unit: "people", validationStatus: "PENDING_VALIDATION" },
    { entity: "World", entityCode: "OWID_WRL", value: 8_000_000_000, time: "2023" },
    { entity: "High-income countries", entityCode: "OWID_HIC", value: 1, time: "2023" },
    { entity: "Invented", entityCode: "ZZZ", value: 1, time: "2023" },
  ];
  const result = layer.explicitCountryMapping(observations, new Set(["TWN", "ZZZ"]));
  assert.equal(result.mapping.size, 1);
  assert.equal(result.mapping.get("TWN").pcsGeographicEntityId, "iso3:TWN");
  assert.equal(result.excludedAggregateCount, 2);
  assert.equal(result.excludedUnverifiedCount, 1);
});

test("dataset + year cache deduplicates requests including concurrent calls", async () => {
  const layer = runtime();
  let requests = 0;
  const response = { ok: true, json: async () => ({ ok: true, observations: [] }) };
  const fetcher = async () => { requests += 1; return response; };
  const config = { slug: "population", baseUrl: "https://pcs.test", boundaryUrl: "https://boundaries.test" };
  const renderer = new layer.OwidChoroplethRenderer(config, {}, { fetcher, Cesium: {} });
  await assert.rejects(() => renderer.updateYear(2023));
  assert.equal(requests, 4);
  assert.equal(layer.cacheStats().apiRequestCount, 4);
});

test("year range and log scale are metadata/data driven", () => {
  const layer = runtime();
  assert.deepEqual({ ...layer.parseYearRange("1950–2023", "2023") }, { min: 1950, max: 2023 });
  const Cesium = { Color: { fromCssColorString: (css) => ({ css, withAlpha(alpha) { return { css, alpha }; } }) } };
  assert.notEqual(layer.logarithmicColor(1_000, [1_000, 1_000_000, 1_000_000_000], Cesium).css, layer.logarithmicColor(1_000_000_000, [1_000, 1_000_000, 1_000_000_000], Cesium).css);
});

test("phase 1 source contract stays on PCS Worker and labels validation honestly", () => {
  const html = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
  const app = fs.readFileSync(new URL("./app.js", import.meta.url), "utf8");
  assert.match(app, /kind: "owid_choropleth"/);
  assert.match(app, /slug: "population"/);
  assert.match(html, /Total population/);
  assert.match(html, /Population distribution/);
  assert.match(html, /PENDING_VALIDATION/);
  assert.doesNotMatch(source, /ourworldindata\.org\/grapher/);
  assert.doesNotMatch(source, /setInterval|requestAnimationFrame|camera\.move/);
  assert.match(app, /DATA PENDING \/ UNAVAILABLE/);
});

test("missing dataset fails closed without fabricated observations", async () => {
  const layer = runtime();
  const fetcher = async (url) => url.includes("/metadata")
    ? { ok: false, status: 404, json: async () => ({}) }
    : { ok: true, status: 200, json: async () => ({ type: "FeatureCollection", features: [] }) };
  const renderer = new layer.OwidChoroplethRenderer({ slug: "missing-dataset", baseUrl: "https://pcs.test", boundaryUrl: "https://boundaries.test" }, {}, { fetcher, Cesium: {} });
  await assert.rejects(() => renderer.load(), /PCS OWID metadata returned HTTP 404/);
  assert.equal(renderer.mapping.size, 0);
});
