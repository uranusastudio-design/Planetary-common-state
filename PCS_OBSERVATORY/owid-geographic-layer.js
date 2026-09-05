(function exposeOwidGeographicLayer(global) {
  "use strict";

  const VERIFIED_ISO3 = Object.freeze((
    "AFG ALB DZA ASM AND AGO AIA ATA ATG ARG ARM ABW AUS AUT AZE BHS BHR BGD BRB BLR BEL BLZ BEN BMU BTN BOL BES BIH BWA BVT BRA IOT BRN BGR BFA BDI CPV KHM CMR CAN CYM CAF TCD CHL CHN CXR CCK COL COM COG COD COK CRI CIV HRV CUB CUW CYP CZE DNK DJI DMA DOM ECU EGY SLV GNQ ERI EST SWZ ETH FLK FRO FJI FIN FRA GUF PYF ATF GAB GMB GEO DEU GHA GIB GRC GRL GRD GLP GUM GTM GGY GIN GNB GUY HTI HMD VAT HND HKG HUN ISL IND IDN IRN IRQ IRL IMN ISR ITA JAM JPN JEY JOR KAZ KEN KIR PRK KOR KWT KGZ LAO LVA LBN LSO LBR LBY LIE LTU LUX MAC MDG MWI MYS MDV MLI MLT MHL MTQ MRT MUS MYT MEX FSM MDA MCO MNG MNE MSR MAR MOZ MMR NAM NRU NPL NLD NCL NZL NIC NER NGA NIU NFK MKD MNP NOR OMN PAK PLW PSE PAN PNG PRY PER PHL PCN POL PRT PRI QAT REU ROU RUS RWA BLM SHN KNA LCA MAF SPM VCT WSM SMR STP SAU SEN SRB SYC SLE SGP SXM SVK SVN SLB SOM ZAF SGS SSD ESP LKA SDN SUR SJM SWE CHE SYR TWN TJK TZA THA TLS TGO TKL TON TTO TUN TUR TKM TCA TUV UGA UKR ARE GBR USA UMI URY UZB VUT VEN VNM VGB VIR WLF ESH YEM ZMB ZWE"
  ).split(" "));
  const VERIFIED_ISO3_SET = new Set(VERIFIED_ISO3);
  const AGGREGATE_PREFIX = "OWID_";
  const datasetYearCache = new Map();
  const metadataCache = new Map();
  let boundaryDocumentPromise = null;
  let apiRequestCount = 0;
  let boundaryRequestCount = 0;

  const numberFormatter = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
  const DEFAULT_BOUNDARY_URL = "https://cdn.jsdelivr.net/gh/nvkelso/natural-earth-vector@ca96624a56bd078437bca8184e78163e5039ad19/geojson/ne_110m_admin_0_countries.geojson";
  const COUNTRY_BATCH_SIZE = 80;

  function isVerifiedCountryObservation(observation) {
    const code = String(observation?.entityCode || "").toUpperCase();
    return !code.startsWith(AGGREGATE_PREFIX) && VERIFIED_ISO3_SET.has(code);
  }

  function explicitCountryMapping(observations, boundaryCodes) {
    const mapping = new Map();
    let excludedAggregateCount = 0;
    let excludedUnverifiedCount = 0;
    for (const observation of observations || []) {
      const code = String(observation?.entityCode || "").toUpperCase();
      if (code.startsWith(AGGREGATE_PREFIX)) { excludedAggregateCount += 1; continue; }
      if (!isVerifiedCountryObservation(observation) || !boundaryCodes.has(code)) { excludedUnverifiedCount += 1; continue; }
      mapping.set(code, Object.freeze({
        owidEntity: observation.entity,
        owidCode: code,
        pcsGeographicEntityId: `iso3:${code}`,
        value: Number(observation.value),
        year: String(observation.time),
        unit: observation.unit || observation.shortUnit || null,
        validationStatus: observation.validationStatus || "PENDING_VALIDATION",
      }));
    }
    return { mapping, excludedAggregateCount, excludedUnverifiedCount };
  }

  function quantile(sorted, fraction) {
    if (!sorted.length) return 0;
    const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((sorted.length - 1) * fraction)));
    return sorted[index];
  }

  function logarithmicColor(value, values, CesiumApi) {
    const positive = values.filter((item) => Number.isFinite(item) && item > 0).sort((a, b) => a - b);
    if (!(value > 0) || !positive.length) return CesiumApi.Color.fromCssColorString("#25313b").withAlpha(0.18);
    const low = Math.log10(Math.max(1, quantile(positive, 0.02)));
    const high = Math.log10(Math.max(1, quantile(positive, 0.98)));
    const t = high === low ? 1 : Math.max(0, Math.min(1, (Math.log10(value) - low) / (high - low)));
    const stops = ["#16354f", "#176f88", "#43b8aa", "#e7cf64", "#ef744f"];
    return CesiumApi.Color.fromCssColorString(stops[Math.min(stops.length - 1, Math.floor(t * stops.length))]);
  }

  function metadataColumn(metadata) {
    return metadata?.columns?.find((column) => column.unit || column.timespan) || metadata?.columns?.[0] || {};
  }

  function parseYearRange(timespan, latestYear) {
    const text = String(timespan || "").trim();
    const matches = text.match(/^(-?\d{1,6})(?:\.\.|–|—|-)(\d{1,6})$/) || text.match(/-?\d{1,6}/g) || [];
    const end = latestYear === null || latestYear === undefined || latestYear === "" ? Number.NaN : Number(latestYear);
    const start = Number(matches[1] ?? matches[0]);
    return {
      min: Number.isFinite(start) ? start : end,
      max: Number.isFinite(end) ? end : Number(matches[2] ?? matches.at(-1)),
    };
  }

  function workerUrl(baseUrl, slug, year, countryCodes) {
    const params = new URLSearchParams({ csvType: "filtered", time: String(year) });
    params.set("country", `~${countryCodes.join("~")}`);
    return `${baseUrl}/api/owid/datasets/${encodeURIComponent(slug)}?${params}`;
  }

  async function fetchJson(fetcher, url, label) {
    const response = await fetcher(url, { headers: { accept: "application/json" } });
    if (!response.ok) {
      const error = new Error(`${label} returned HTTP ${response.status}`);
      error.status = response.status;
      throw error;
    }
    return response.json();
  }

  function datasetForYear(config, year, fetcher = global.fetch) {
    const key = `${config.slug}:${year}`;
    if (!datasetYearCache.has(key)) {
      const batches = [];
      for (let index = 0; index < VERIFIED_ISO3.length; index += COUNTRY_BATCH_SIZE) batches.push(VERIFIED_ISO3.slice(index, index + COUNTRY_BATCH_SIZE));
      apiRequestCount += batches.length;
      datasetYearCache.set(key, Promise.all(batches.map((codes) => fetchJson(fetcher, workerUrl(config.baseUrl, config.slug, year, codes), "PCS OWID dataset")))
        .then((payloads) => {
          const failed = payloads.find((payload) => !payload?.ok || payload.availabilityStatus === "UNAVAILABLE");
          if (failed) throw Object.assign(new Error(failed.message || "OWID dataset unavailable"), { runtimeStatus: "UNAVAILABLE" });
          const first = payloads[0];
          return {
            ...first,
            observations: payloads.flatMap((payload) => payload.observations || []),
            latestObservations: payloads.flatMap((payload) => payload.latestObservations || []),
            observationCount: payloads.reduce((total, payload) => total + (payload.observationCount || 0), 0),
            entityCount: new Set(payloads.flatMap((payload) => (payload.observations || []).map((item) => item.entityCode))).size,
            cacheStatus: payloads.every((payload) => payload.cacheStatus === "HIT") ? "HIT" : "MIXED_OR_MISS",
          };
        })
        .catch((error) => { datasetYearCache.delete(key); throw error; }));
    }
    return datasetYearCache.get(key);
  }

  function metadataFor(config, fetcher = global.fetch) {
    if (!metadataCache.has(config.slug)) {
      apiRequestCount += 1;
      metadataCache.set(config.slug, fetchJson(fetcher, `${config.baseUrl}/api/owid/datasets/${encodeURIComponent(config.slug)}/metadata`, "PCS OWID metadata")
        .then((payload) => payload.metadata)
        .catch((error) => { metadataCache.delete(config.slug); throw error; }));
    }
    return metadataCache.get(config.slug);
  }

  function boundaries(fetcher, url = DEFAULT_BOUNDARY_URL) {
    if (!boundaryDocumentPromise) {
      boundaryRequestCount += 1;
      boundaryDocumentPromise = fetchJson(fetcher, url, "Natural Earth boundaries").catch((error) => { boundaryDocumentPromise = null; throw error; });
    }
    return boundaryDocumentPromise;
  }

  function iso3ForEntity(entity) {
    const properties = entity?.properties;
    for (const key of ["ISO_A3", "ADM0_A3", "SOV_A3"]) {
      const value = properties?.[key]?.getValue?.() ?? properties?.[key];
      const code = String(value || "").toUpperCase();
      if (VERIFIED_ISO3_SET.has(code)) return code;
    }
    return null;
  }

  function iso3ForFeature(feature) {
    for (const key of ["ISO_A3", "ADM0_A3", "SOV_A3"]) {
      const code = String(feature?.properties?.[key] || "").toUpperCase();
      if (VERIFIED_ISO3_SET.has(code)) return code;
    }
    return null;
  }

  function descriptionHtml(record, config) {
    return `<section><h3>${record.owidEntity}</h3><dl><dt>${config.metricLabel}</dt><dd>${numberFormatter.format(record.value)} ${record.unit || ""}</dd><dt>Year</dt><dd>${record.year}</dd><dt>Source</dt><dd>${config.provider}</dd><dt>PCS validation</dt><dd>${record.validationStatus}</dd></dl></section>`;
  }

  class OwidChoroplethRenderer {
    constructor(config, viewer, options = {}) {
      this.config = config;
      this.viewer = viewer;
      this.fetcher = options.fetcher || global.fetch.bind(global);
      this.Cesium = options.Cesium || global.Cesium;
      this.dataSource = null;
      this.mapping = new Map();
      this.year = null;
      this.metadata = null;
      this.hoverHandler = null;
      this.hoverHost = options.hoverHost || null;
      this.debug = { recognizableCountryCount: 0, excludedAggregateCount: 0, excludedUnverifiedCount: 0, duplicateEntityCount: 0 };
    }

    async load() {
      const [metadata, boundaryDocument] = await Promise.all([metadataFor(this.config, this.fetcher), boundaries(this.fetcher, this.config.boundaryUrl)]);
      this.metadata = metadata;
      const column = metadataColumn(metadata);
      const latest = parseYearRange(column.timespan, null).max;
      if (!Number.isFinite(latest)) throw new Error("OWID metadata does not report a usable latest year.");
      const payload = await datasetForYear(this.config, latest, this.fetcher);
      const boundaryCodes = new Set((boundaryDocument.features || []).map(iso3ForFeature).filter(Boolean));
      const joined = explicitCountryMapping(payload.observations, boundaryCodes);
      const values = [...joined.mapping.values()].map((record) => record.value);
      const styledBoundaries = typeof structuredClone === "function" ? structuredClone(boundaryDocument) : JSON.parse(JSON.stringify(boundaryDocument));
      for (const feature of styledBoundaries.features || []) {
        const record = joined.mapping.get(iso3ForFeature(feature));
        feature.properties ||= {};
        feature.properties.fill = record ? logarithmicColor(record.value, values, this.Cesium).withAlpha(1).toCssColorString() : "#25313b";
        feature.properties["fill-opacity"] = record ? this.config.opacity || 0.78 : 0;
        feature.properties.stroke = "#d8edf2";
        feature.properties["stroke-opacity"] = record ? 0.32 : 0;
        feature.properties["stroke-width"] = 1;
      }
      this.dataSource = await this.Cesium.GeoJsonDataSource.load(styledBoundaries, { clampToGround: true });
      this.dataSource.name = `pcs-owid-choropleth-${this.config.slug}`;
      await this.updateYear(latest);
      await this.viewer.dataSources.add(this.dataSource);
      this.installHover();
      return {
        kind: "owid_choropleth", dataSources: [this.dataSource], entities: [], renderer: this,
        timestamps: { observationTime: String(this.year), retrievalTime: new Date().toISOString() },
      };
    }

    async updateYear(year) {
      const payload = await datasetForYear(this.config, year, this.fetcher);
      const boundaryCodes = new Set(this.dataSource.entities.values.map(iso3ForEntity).filter(Boolean));
      const joined = explicitCountryMapping(payload.observations, boundaryCodes);
      if (!joined.mapping.size) throw Object.assign(new Error("No verified country observations are available for this year."), { runtimeStatus: "UNAVAILABLE" });
      this.mapping = joined.mapping;
      this.year = String(payload.latestObservationTime || year);
      const values = [...this.mapping.values()].map((record) => record.value);
      const seen = new Set(); let duplicates = 0;
      for (const entity of this.dataSource.entities.values) {
        const code = iso3ForEntity(entity);
        const record = code ? this.mapping.get(code) : null;
        if (code && seen.has(code)) duplicates += 1;
        if (code) seen.add(code);
        entity.show = Boolean(record);
        if (!record) continue;
        entity.name = record.owidEntity;
        entity.description = this.Cesium.ConstantProperty ? new this.Cesium.ConstantProperty(descriptionHtml(record, this.config)) : descriptionHtml(record, this.config);
        if (entity.polygon) {
          const color = logarithmicColor(record.value, values, this.Cesium).withAlpha(this.config.opacity || 0.78);
          entity.polygon.material = this.Cesium.ColorMaterialProperty ? new this.Cesium.ColorMaterialProperty(color) : color;
          entity.polygon.fill = true;
          entity.polygon.outline = true;
          entity.polygon.outlineColor = this.Cesium.Color.WHITE.withAlpha(0.32);
          if (this.Cesium.ClassificationType) entity.polygon.classificationType = this.Cesium.ClassificationType.TERRAIN;
        }
        entity.properties.addProperty?.("pcsOwidRecord");
        entity.properties.pcsOwidRecord = record;
      }
      this.debug = { recognizableCountryCount: this.mapping.size, excludedAggregateCount: joined.excludedAggregateCount, excludedUnverifiedCount: joined.excludedUnverifiedCount, duplicateEntityCount: duplicates };
      this.viewer.scene.requestRender();
      return { ...this.debug, year: this.year, unit: metadataColumn(this.metadata).unit || [...this.mapping.values()][0]?.unit || null };
    }

    setOpacity(opacity) {
      this.config.opacity = opacity;
      const values = [...this.mapping.values()].map((record) => record.value);
      for (const entity of this.dataSource?.entities?.values || []) {
        const record = this.mapping.get(iso3ForEntity(entity));
        if (record && entity.polygon) entity.polygon.material = logarithmicColor(record.value, values, this.Cesium).withAlpha(opacity);
      }
      this.viewer.scene.requestRender();
    }

    installHover() {
      if (!this.hoverHost || !this.Cesium.ScreenSpaceEventHandler) return;
      this.hoverHandler = new this.Cesium.ScreenSpaceEventHandler(this.viewer.scene.canvas);
      this.hoverHandler.setInputAction((movement) => {
        const entity = this.viewer.scene.pick(movement.endPosition)?.id;
        const record = entity ? this.mapping.get(iso3ForEntity(entity)) : null;
        this.hoverHost.hidden = !record;
        if (!record) return;
        this.hoverHost.innerHTML = `<strong>${record.owidEntity}</strong><span>${this.config.metricLabel}</span><b>${numberFormatter.format(record.value)}</b><span>Year · ${record.year}</span><span>Source · ${this.config.provider}</span><span>PCS validation · ${record.validationStatus}</span>`;
      }, this.Cesium.ScreenSpaceEventType.MOUSE_MOVE);
    }

    destroy() { this.hoverHandler?.destroy(); if (this.hoverHost) this.hoverHost.hidden = true; }
  }

  global.PCSOwidGeographicLayer = Object.freeze({
    kind: "owid_choropleth", VERIFIED_ISO3, isVerifiedCountryObservation, explicitCountryMapping,
    logarithmicColor, parseYearRange, OwidChoroplethRenderer,
    cacheStats: () => ({ datasetYearEntries: datasetYearCache.size, metadataEntries: metadataCache.size, apiRequestCount, boundaryRequestCount }),
    clearCachesForTest: () => { datasetYearCache.clear(); metadataCache.clear(); boundaryDocumentPromise = null; apiRequestCount = 0; boundaryRequestCount = 0; },
  });
})(window);
