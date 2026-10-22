import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync(new URL("./owid-data-source.js", import.meta.url), "utf8");

class Element {
  constructor(tag, ownerDocument) {
    this.tagName = tag;
    this.ownerDocument = ownerDocument;
    this.children = [];
    this._textContent = "";
    this.className = "";
    this.dataset = {};
    this.attributes = {};
    this.listeners = {};
    this.hidden = false;
    this.open = false;
    this.href = "";
    this.target = "";
    this.rel = "";
    this.type = "";
  }
  set textContent(value) { this._textContent = String(value ?? ""); this.children = []; }
  get textContent() { return this._textContent; }
  append(...nodes) { this.children.push(...nodes); }
  prepend(...nodes) { this.children.unshift(...nodes); }
  replaceChildren(...nodes) { this._textContent = ""; this.children = [...nodes]; }
  setAttribute(key, value) { this.attributes[key] = String(value); }
  getAttribute(key) { return this.attributes[key] ?? null; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
}

class Document {
  constructor() {
    this.nodes = {
      "#owid-dataset-list": new Element("div", this),
      "#owid-source-status": new Element("span", this),
      "#owid-domain-filters": new Element("nav", this),
      "#owid-source-health": new Element("div", this),
    };
    for (const key of ["connection", "datasets", "update", "coverage", "validation"]) {
      this.nodes["[data-owid-summary='" + key + "']"] = new Element("dd", this);
    }
  }
  createElement(tag) { return new Element(tag, this); }
  createElementNS(_namespace, tag) { return new Element(tag, this); }
  querySelector(selector) { return this.nodes[selector] || null; }
}

function createOWID() {
  const window = {
    addEventListener() {},
    PCSI18n: {
      translate(_key, fallback) { return fallback; },
      getLanguage() { return "en"; },
    },
  };
  const context = { window, URLSearchParams, Response, Intl, Date, console };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.window.PCSOWIDDataSource;
}

function allText(node) {
  return [node.textContent, ...node.children.flatMap((child) => allText(child))].filter(Boolean).join(" | ");
}

function findAll(node, predicate) {
  const matches = predicate(node) ? [node] : [];
  return matches.concat(node.children.flatMap((child) => findAll(child, predicate)));
}

const base = {
  ok: true,
  datasetId: "owid-life-expectancy-connector-fixture",
  datasetTitle: "Life expectancy",
  datasetSlug: "life-expectancy",
  pcsDomain: "HEALTH",
  role: "CONNECTOR_ACCEPTANCE_FIXTURE",
  production: false,
  latestObservationTime: "2023",
  latestObservations: [{
    variableTitle: "Life expectancy",
    variable: "life_expectancy_0",
    value: 73.1694,
    unit: "years",
    entity: "World",
    entityCode: "OWID_WRL",
    time: "2023",
    timeType: "YEAR",
  }],
  availabilityStatus: "AVAILABLE",
  validationStatus: "PENDING_VALIDATION",
  retrievedAt: "2026-09-01T04:02:44Z",
  cacheStatus: "HIT",
  sourceUrl: "https://ourworldindata.org/grapher/life-expectancy.csv",
  metadataUrl: "https://ourworldindata.org/grapher/life-expectancy.metadata.json",
  upstreamCitation: "Riley (2005); Zijdeman et al. (2015); HMD (2025); UN WPP (2024)",
  automaticPcsMapping: false,
  analysisEligible: false,
  observationCount: 1,
  entityCount: 1,
  variableCount: 1,
};

const payload = {
  source: "OWID",
  provider: "Our World in Data",
  generatedAt: "2026-09-01T04:02:44Z",
  productionDatasetCount: 0,
  datasets: [base],
};

const metadataPayload = {
  ok: true,
  metadata: {
    title: "Life expectancy",
    citation: base.upstreamCitation,
    originalChartUrl: "https://ourworldindata.org/grapher/life-expectancy",
    columns: [{
      title: "Life expectancy",
      unit: "years",
      description: "Period life expectancy at birth.",
      originalSourceCitation: "UN WPP (2024) – with major processing by Our World in Data",
      timespan: "1543-2023",
      lastUpdated: "2025-10-22",
      fullMetadataUrl: "https://api.ourworldindata.org/v1/indicators/1118466.metadata.json",
    }],
  },
};

const detailPayload = {
  ...base,
  temporalResolution: "ANNUAL",
  observationCount: 3,
  observations: [
    { ...base.latestObservations[0], time: "1770", value: 28.5 },
    { ...base.latestObservations[0], time: "1950", value: 46.4 },
    { ...base.latestObservations[0], time: "2023", value: 73.1694 },
  ],
  provenance: { distributor: "Our World in Data", upstreamCitation: base.upstreamCitation, metadataStatus: "AVAILABLE" },
};

test("panel renders when OWID is available and reports the dynamic dataset count", () => {
  const OWID = createOWID();
  const doc = new Document();
  const models = OWID.render(payload, doc);
  assert.equal(models.length, 1);
  assert.equal(doc.nodes["[data-owid-summary='datasets']"].textContent, "1");
  assert.match(allText(doc.nodes["#owid-dataset-list"]), /Life expectancy/);
  assert.match(doc.nodes["#owid-source-status"].textContent, /AVAILABLE/);
});

test("dataset grouping uses only populated PCS domains", () => {
  const OWID = createOWID();
  const groups = OWID.groupDatasets([base, { ...base, datasetSlug: "world-population", datasetTitle: "World population", pcsDomain: "POPULATION" }]);
  assert.equal(groups.map((group) => group.domain).join(","), "POPULATION,HEALTH");
  assert.equal(OWID.groupDatasets([]).length, 0);
});

test("latest value, unit, and observation year remain separate visible fields", () => {
  const OWID = createOWID();
  const model = OWID.datasetCardModel(base);
  assert.equal(model.latestValue, "73.17");
  assert.equal(model.unit, "years");
  assert.equal(model.latestTime, "2023");
});

test("World remains a valid aggregate entity rather than a country", () => {
  const OWID = createOWID();
  const geography = OWID.geographyModel(base);
  assert.equal(geography.scope, "GLOBAL_AGGREGATE");
  assert.equal(geography.entity, "World");
});

test("multi-entity geography does not assume all OWID rows are countries", () => {
  const OWID = createOWID();
  const geography = OWID.geographyModel({ entityCount: 3 }, [
    { entity: "France", entityCode: "FRA" },
    { entity: "Europe", entityCode: "OWID_EUR" },
    { entity: "World", entityCode: "OWID_WRL" },
  ]);
  assert.equal(geography.scope, "MULTI_ENTITY");
  assert.match(geography.coverage, /1 countries \+ 2 aggregates/);
});

test("original source provenance and OWID attribution are both retained", () => {
  const OWID = createOWID();
  const model = OWID.detailModel(base, detailPayload, metadataPayload);
  assert.match(model.originalSource, /UN WPP/);
  assert.equal(model.provider, "Our World in Data");
  assert.equal(model.sourceUrl, "https://ourworldindata.org/grapher/life-expectancy");
  assert.match(model.metadataUrl, /api\.ourworldindata\.org/);
});

test("availability vocabulary stays independent from PCS validation", () => {
  const OWID = createOWID();
  for (const availabilityStatus of ["AVAILABLE", "PARTIAL", "STALE", "FETCH_ERROR", "UNAVAILABLE"]) {
    const model = OWID.datasetCardModel({ ...base, availabilityStatus });
    assert.equal(model.availability, availabilityStatus);
    assert.equal(model.validation, "PENDING_VALIDATION");
  }
});

test("PENDING VALIDATION and VALIDATED are represented without changing availability", () => {
  const OWID = createOWID();
  for (const validationStatus of ["PENDING_VALIDATION", "VALIDATED", "REJECTED", "NOT_APPLICABLE"]) {
    const model = OWID.datasetCardModel({ ...base, validationStatus });
    assert.equal(model.availability, "AVAILABLE");
    assert.equal(model.validation, validationStatus);
  }
});

test("new registry categories remain assigned to their frontend domains", () => {
  const OWID = createOWID();
  for (const pcsDomain of ["FOOD", "EDUCATION", "POVERTY_INEQUALITY", "ENVIRONMENT"]) {
    const model = OWID.datasetCardModel({ ...base, datasetSlug: pcsDomain.toLowerCase(), pcsDomain });
    assert.equal(model.domain, pcsDomain);
  }
});

test("PARTIAL source health is derived when one dataset fails", () => {
  const OWID = createOWID();
  const model = OWID.panelModel({ datasets: [base, { ...base, datasetSlug: "failed", availabilityStatus: "FETCH_ERROR" }] });
  assert.equal(model.connection, "PARTIAL");
});

test("dataset rendering uses the Observatory native details disclosure", () => {
  const OWID = createOWID();
  const doc = new Document();
  OWID.render(payload, doc);
  const details = findAll(doc.nodes["#owid-dataset-list"], (node) => node.tagName === "details");
  assert.equal(details.length, 1);
  assert.equal(details[0].dataset.datasetSlug, "life-expectancy");
});

test("detail hydration renders source and metadata links plus PCS pipeline boundary", async () => {
  const OWID = createOWID();
  const doc = new Document();
  const urls = [];
  const fetcher = async (url) => {
    urls.push(url);
    if (url.endsWith("/api/owid/datasets")) return new Response(JSON.stringify(payload));
    if (url.endsWith("/metadata")) return new Response(JSON.stringify(metadataPayload));
    return new Response(JSON.stringify(detailPayload));
  };
  await OWID.load({ baseUrl: "https://pcs.test", root: doc, fetcher });
  await OWID.hydrateDataset("life-expectancy");
  const links = findAll(doc.nodes["#owid-dataset-list"], (node) => node.tagName === "a");
  assert.equal(links.length, 2);
  assert.equal(links[0].target, "_blank");
  assert.match(links[0].href, /ourworldindata\.org\/grapher/);
  assert.match(allText(doc.nodes["#owid-dataset-list"]), /PCS TRANSFORMATION · NOT ASSIGNED/);
  assert.match(allText(doc.nodes["#owid-dataset-list"]), /S\(t\)/);
  assert.equal(urls[0], "https://pcs.test/api/owid/datasets");
  assert.ok(urls.some((url) => url.includes("time=1543..2023")));
});

test("time-series normalization preserves historical order and latest point", () => {
  const OWID = createOWID();
  const series = OWID.normalizedSeries(detailPayload.observations.slice().reverse());
  assert.equal(series[0].time, "1770");
  assert.equal(series.at(-1).time, "2023");
  assert.equal(series.at(-1).value, 73.1694);
});

test("BCE metadata ranges use Grapher's double-dot time syntax", async () => {
  const OWID = createOWID();
  const doc = new Document();
  const population = { ...base, datasetSlug: "population", datasetTitle: "Population", pcsDomain: "POPULATION" };
  const urls = [];
  const fetcher = async (url) => {
    urls.push(url);
    if (url.endsWith("/api/owid/datasets")) return new Response(JSON.stringify({ ...payload, datasets: [population] }));
    if (url.endsWith("/metadata")) return new Response(JSON.stringify({ metadata: { columns: [{ timespan: "-10000-2023" }] } }));
    return new Response(JSON.stringify({ ...detailPayload, datasetSlug: "population" }));
  };
  await OWID.load({ baseUrl: "https://pcs.test", root: doc, fetcher });
  await OWID.hydrateDataset("population");
  assert.ok(urls.some((url) => url.includes("time=-10000..2023")));
});

test("empty registry state teaches that OWID is connected without inventing datasets", () => {
  const OWID = createOWID();
  const doc = new Document();
  OWID.render({ source: "OWID", productionDatasetCount: 0, datasets: [] }, doc);
  const text = allText(doc.nodes["#owid-dataset-list"]);
  assert.match(text, /OWID connected/);
  assert.match(text, /No production datasets registered/);
  assert.equal(doc.nodes["[data-owid-summary='datasets']"].textContent, "0");
});

test("FETCH ERROR state is explicit and does not imply failed scientific validation", () => {
  const OWID = createOWID();
  const doc = new Document();
  OWID.renderFailure(new Error("Worker offline"), doc);
  const text = allText(doc.nodes["#owid-dataset-list"]);
  assert.match(text, /OWID source temporarily unavailable/);
  assert.match(text, /FETCH ERROR/);
  assert.match(text, /PENDING VALIDATION/);
});

test("browser loader uses only normalized PCS Worker routes", async () => {
  const OWID = createOWID();
  const doc = new Document();
  const urls = [];
  const fetcher = async (url) => {
    urls.push(url);
    if (url.endsWith("/api/owid/datasets")) return new Response(JSON.stringify(payload));
    if (url.endsWith("/metadata")) return new Response(JSON.stringify(metadataPayload));
    return new Response(JSON.stringify(detailPayload));
  };
  await OWID.load({ baseUrl: "https://pcs.test", root: doc, fetcher });
  await OWID.hydrateDataset("life-expectancy");
  assert.ok(urls.every((url) => url.startsWith("https://pcs.test/api/owid/datasets")));
  assert.doesNotMatch(source, /fetch\([^)]*ourworldindata\.org/);
});

test("mobile CSS contains single-column detail and 44px touch-target gates", () => {
  const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  assert.match(css, /@media \(max-width: 560px\)/);
  assert.match(css, /\.owid-detail-grid\s*\{\s*grid-template-columns: 1fr;/);
  assert.match(css, /\.owid-filter\s*\{\s*min-height: 44px;/);
  assert.match(css, /repeat\(auto-fit, minmax\(min\(100%, 240px\), 1fr\)\)/);
  assert.doesNotMatch(html, /id="owid-dataset-list"[^>]*data-i18n/);
  assert.doesNotMatch(html, /id="owid-source-status"[^>]*data-i18n/);
});

/*
 * Reported from the live panel: 快取過期. The panel was right and its own
 * clock was not. "Last fetch" printed generatedAt — when the Worker built
 * the envelope — formatted as a bare hour and minute. The data inside had
 * been retrieved almost a day earlier, so a 21-hour-old number read as
 * "12:34 AM", which a reader takes for this morning.
 */
test("last fetch is when the upstream answered, not when the response was built", () => {
  const { panelModel } = createOWID();
  const model = panelModel({
    generatedAt: "2026-10-20T18:19:38.117Z",
    productionDatasetCount: 1,
    datasets: [{
      datasetSlug: "population", datasetTitle: "Population",
      retrievedAt: "2026-10-20T03:10:16.866Z",
      availabilityStatus: "STALE", cacheStatus: "STALE_FALLBACK",
      latestObservations: [],
    }],
  });
  assert.equal(model.upstreamRetrievedAt, "2026-10-20T03:10:16.866Z");
  assert.equal(model.generatedAt, "2026-10-20T18:19:38.117Z");
  // The two are different quantities and the panel may not collapse them.
  assert.notEqual(model.upstreamRetrievedAt, model.generatedAt);
});
