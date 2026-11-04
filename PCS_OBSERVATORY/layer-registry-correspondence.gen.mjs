import { readFileSync, writeFileSync } from "node:fs";

const acceptance = Object.values(JSON.parse(readFileSync("marker-layer-acceptance.json", "utf8")));
const result = (id) => acceptance.find((r) => r.id === id)?.result ?? null;

const STATIC_HTML = {
  clouds: "clouds", rain: "rain", temp: "temperature", wind: "wind",
  "sentinel-true-color": null, "sentinel-ndvi": null, "sentinel-no2": null,
  "marine-sst": null, "marine-sea-level": null,
  "population-baseline": null, "owid-population": null,
  "regional-earthquakes": null, "regional-coastal": null,
};
const GENERATED = ["global-temperature", "sea-level", "precipitation", "tropical-cyclones",
  "wildfire", "co2", "air-quality-composition", "ndvi", "sea-ice", "shipping",
  "aviation", "satellite-observations"];
const MARKERS = ["visitor-locations", "visitor-heat", "visitor-network", "user-location", "moon-landing-sites"];
const NOT_LAYERS = {
  "nasa-smap": "舊紀錄已判定不以圖層實作",
  "coastal-sea-surface-temperature": "由 regional-coastal 提供,不是獨立圖層",
  "alerts-hazards": "舊紀錄已判定不以標記圖層實作",
};
const DEEP_SPACE = {
  "galaxy-groups-layer": { global: "PCSGalaxyGroups", assets: ["phase-4a/"] },
  "virgo-cluster-layer": { global: "PCSVirgoCluster", assets: ["phase-4b/"] },
  "laniakea-layer": { global: "PCSLaniakea", assets: ["phase-4c/", "local-cosmic-web/"] },
  "local-cosmic-web-layer": { global: "PCSLocalCosmicWeb", assets: ["local-cosmic-web/", "phase-4c/"] },
  "cosmic-web-layer": { global: "PCSCosmicWeb", assets: ["phase-4d/"] },
  "observable-universe-layer": { global: "PCSObservableUniverse", assets: ["phase-4e/", "phase-4f/"] },
  "local-group-layer": { global: "PCSLocalGroup", assets: ["phase-3/"] },
  "milky-way-layer": { global: "PCSMilkyWay", assets: ["phase-3/", "milky-way-scientific-scale/", "magellanic-system/", "milky-way-kepler/"] },
  "compact-transient-layer": { global: "PCSCompactTransientLayer", assets: ["compact-transient/"], fedBy: "deep-space.js / deep-space-routing.js" },
};

const entries = [];
for (const [id, cap] of Object.entries(STATIC_HTML))
  entries.push({ id, sourceClass: "live_provider", control: { present: true, origin: "static_html" },
    backendSourceId: cap, coveredByApiLayers: Boolean(cap), acceptance2026_09_05: result(id) });
for (const id of GENERATED)
  entries.push({ id, sourceClass: "live_provider", control: { present: true, origin: "generated_from_api_layers" },
    backendSourceId: id, coveredByApiLayers: true, acceptance2026_09_05: result(id) });
for (const id of MARKERS)
  entries.push({ id, sourceClass: "programmatic_marker", control: { present: false, origin: "app_js_marker" },
    backendSourceId: null, coveredByApiLayers: false, acceptance2026_09_05: result(id) });
for (const [id, why] of Object.entries(NOT_LAYERS))
  entries.push({ id, sourceClass: "not_a_layer", control: { present: false, origin: null },
    backendSourceId: null, coveredByApiLayers: false, acceptance2026_09_05: result(id), note: why });
for (const [id, d] of Object.entries(DEEP_SPACE))
  entries.push({ id, sourceClass: "vendored_asset", control: { present: false, origin: "deep_space_runtime" },
    backendSourceId: null, coveredByApiLayers: false, acceptance2026_09_05: null,
    globalName: d.global, assetFamilies: d.assets, ...(d.fedBy ? { fedBy: d.fedBy } : {}) });

const doc = {
  schemaVersion: "pcs-layer-registry-phase-b-1",
  recordedOn: "2026-11-04",
  status: "CORRESPONDENCE_ONLY",
  note: "Phase B 對照表。只記錄對應關係,不定義狀態機、不發佈給執行期讀取、不取代任何現有登記表。ID 尚未正式配發 —— 這裡用的是既有的執行期識別碼。",
  reconciliation: {
    frontEndControls: 25,
    derivation: "13 寫死在 index.html + 12 由 /api/layers 產生(16 個來源扣掉 clouds/rain/temperature/wind 這 4 個已有寫死控制項者)",
    backendSources: 16,
    deepSpaceLayers: 9,
    acceptanceRecords2026_09_05: 33,
    acceptanceBreakdown: "25 對應今日控制項 + 5 程式標記圖層 + 3 判定不以圖層實作 = 33",
    newSinceAcceptance: ["air-quality-composition"],
    unexplained: 0,
  },
  disableRule: {
    source: "app.js · checkbox.disabled = !config || blocked",
    blockedStatuses: ["AUTH_REQUIRED", "ERROR", "UNAVAILABLE", "METADATA_ONLY"],
    observed2026_11_03: ["sea-level", "air-quality-composition", "shipping", "aviation", "satellite-observations"],
    note: "這 5 個全部 cesium_renderer_available=false,所以 !config 已經成立;blockedStatuses 這一支今天沒有單獨生效。",
  },
  entries,
};
writeFileSync("layer-registry-correspondence.json", JSON.stringify(doc, null, 2) + "\n");
console.log("entries", entries.length);
const by = {};
for (const e of entries) by[e.sourceClass] = (by[e.sourceClass] ?? 0) + 1;
console.log(by);
