(function (global) {
  "use strict";

  const AVAILABILITY = new Set(["AVAILABLE", "PARTIAL", "STALE", "FETCH_ERROR", "UNAVAILABLE"]);
  const VALIDATION = new Set(["VALIDATED", "PENDING_VALIDATION", "REJECTED", "NOT_APPLICABLE"]);
  const DOMAIN_ORDER = Object.freeze([
    "CLIMATE", "ATMOSPHERE", "ENERGY", "POPULATION", "HEALTH",
    "FOOD", "LAND", "BIODIVERSITY", "ECONOMY", "HUMAN_ACTIVITY",
    "EDUCATION", "POVERTY_INEQUALITY", "ENVIRONMENT",
  ]);
  const CATEGORY_CONFIG = Object.freeze([
    ["POPULATION", "人口"], ["HEALTH", "健康"], ["CLIMATE", "氣候與 CO₂"],
    ["ENERGY", "能源"], ["ECONOMY", "經濟"], ["FOOD", "糧食與農業"],
    ["EDUCATION", "教育"], ["POVERTY_INEQUALITY", "貧窮與不平等"], ["ENVIRONMENT", "環境"],
  ]);
  const state = {
    root: null,
    baseUrl: "",
    fetcher: null,
    payload: null,
    selectedDomain: "ALL",
    selectedCategory: "POPULATION",
    selectedDataset: "",
    details: new Map(),
    cards: new Map(),
  };

  function tr(key, fallback) {
    return global.PCSI18n?.translate(key, fallback) || fallback;
  }

  function normalizeStatus(value, allowed, fallback) {
    const normalized = String(value || "").toUpperCase();
    return allowed.has(normalized) ? normalized : fallback;
  }

  function availabilityLabel(value) {
    return tr("owid_status_" + value.toLowerCase(), value.replaceAll("_", " "));
  }

  function validationLabel(value) {
    return tr("owid_validation_" + value.toLowerCase(), value.replaceAll("_", " "));
  }

  function domainLabel(value) {
    return tr("owid_domain_" + String(value || "UNASSIGNED").toLowerCase(), String(value || "UNASSIGNED").replaceAll("_", " "));
  }

  function formatNumber(value) {
    const number = Number(value);
    if (!Number.isFinite(number)) return tr("owid_not_available", "NOT AVAILABLE");
    const absolute = Math.abs(number);
    const maximumFractionDigits = absolute >= 1000 ? 0 : absolute >= 100 ? 1 : absolute >= 10 ? 2 : 4;
    try {
      return new Intl.NumberFormat(global.PCSI18n?.getLanguage?.() || "en", { maximumFractionDigits }).format(number);
    } catch {
      return String(number);
    }
  }

  /*
   * "12:34 AM" for a timestamp from yesterday reads as "just now". A time
   * with no date is the whole defect: the panel was not wrong about the
   * number, it was wrong about which day the number belongs to.
   */
  function ageOf(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    const hours = Math.floor((Date.now() - date.getTime()) / 3600000);
    if (hours < 0) return null;
    if (hours < 1) return tr("owid_age_under_hour", "under an hour ago");
    if (hours < 48) return `${hours}h`;
    return `${Math.floor(hours / 24)}d`;
  }

  function stampWithAge(value) {
    if (!value) return tr("owid_not_available", "NOT AVAILABLE");
    const age = ageOf(value);
    const stamp = `${formatDate(value)} ${formatDate(value, "time")}`;
    return age ? `${stamp} · ${age}` : stamp;
  }

  function formatDate(value, mode) {
    if (!value) return tr("owid_not_available", "NOT AVAILABLE");
    if (/^\d{4}$/.test(String(value))) return String(value);
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    try {
      return new Intl.DateTimeFormat(global.PCSI18n?.getLanguage?.() || "en", mode === "time"
        ? { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }
        : { year: "numeric", month: "short", day: "numeric" }).format(date);
    } catch {
      return String(value);
    }
  }

  function latestObservation(dataset) {
    const rows = Array.isArray(dataset?.latestObservations) ? dataset.latestObservations : [];
    return rows.find((row) => Number.isFinite(Number(row?.value))) || null;
  }

  function geographyModel(dataset, observations) {
    const rows = (Array.isArray(observations) && observations.length ? observations : dataset?.latestObservations) || [];
    const entities = new Map();
    rows.forEach((row) => {
      const name = String(row?.entity || "").trim();
      if (name) entities.set(name, row?.entityCode || null);
    });
    const entityCount = Number(dataset?.entityCount) || entities.size;
    const entries = [...entities.entries()];
    if (entries.length === 1 && (entries[0][0] === "World" || entries[0][1] === "OWID_WRL")) {
      return { scope: "GLOBAL_AGGREGATE", entity: entries[0][0], coverage: tr("owid_coverage_world", "World") };
    }
    if (entityCount > 1) {
      const aggregateCount = entries.filter((entry) => String(entry[1] || "").startsWith("OWID_")).length;
      const countryCount = Math.max(0, entityCount - aggregateCount);
      const coverage = countryCount && aggregateCount
        ? tr("owid_coverage_countries_aggregates", "{countries} countries + {aggregates} aggregates")
          .replace("{countries}", String(countryCount)).replace("{aggregates}", String(aggregateCount))
        : tr("owid_coverage_entities", "{count} entities").replace("{count}", String(entityCount));
      return { scope: "MULTI_ENTITY", entity: tr("owid_multiple_entities", "Multiple entities"), coverage };
    }
    if (entries.length === 1) {
      const code = String(entries[0][1] || "");
      return {
        scope: code.startsWith("OWID_") ? "REGION" : code ? "COUNTRY" : "REGION",
        entity: entries[0][0],
        coverage: entries[0][0],
      };
    }
    return { scope: "MULTI_ENTITY", entity: tr("owid_scope_unknown", "Scope unknown"), coverage: tr("owid_scope_unknown", "Scope unknown") };
  }

  function datasetCardModel(dataset) {
    const latest = latestObservation(dataset);
    const availability = normalizeStatus(dataset?.availabilityStatus, AVAILABILITY, dataset?.ok === false ? "FETCH_ERROR" : "UNAVAILABLE");
    const validation = normalizeStatus(dataset?.validationStatus, VALIDATION, "PENDING_VALIDATION");
    const geography = geographyModel(dataset);
    return {
      id: dataset?.datasetId || dataset?.datasetSlug || "owid-dataset",
      slug: dataset?.datasetSlug || "",
      title: dataset?.datasetTitle || dataset?.datasetSlug || tr("owid_dataset", "OWID dataset"),
      domain: DOMAIN_ORDER.includes(dataset?.pcsDomain) ? dataset.pcsDomain : "UNASSIGNED",
      role: dataset?.production
        ? tr("owid_production_dataset", "PCS PRODUCTION DATASET")
        : String(dataset?.role || tr("owid_registered_dataset", "REGISTERED DATASET")).replaceAll("_", " "),
      production: dataset?.production === true,
      latestValue: latest ? formatNumber(latest.value) : tr("owid_no_observation", "NO NORMALIZED OBSERVATION"),
      unit: latest?.unit || latest?.shortUnit || tr("owid_unit_not_reported", "UNIT NOT REPORTED"),
      latestTime: dataset?.latestObservationTime || latest?.time || tr("owid_not_available", "NOT AVAILABLE"),
      entity: latest?.entity || geography.entity,
      geography,
      availability,
      validation,
      provider: dataset?.provider || "Our World in Data",
      originalSource: dataset?.upstreamCitation || tr("owid_upstream_not_returned", "UPSTREAM ATTRIBUTION NOT RETURNED"),
      retrievedAt: dataset?.retrievedAt || dataset?.checkedAt || null,
      cacheStatus: dataset?.cacheStatus || "UNKNOWN",
      sourceUrl: dataset?.sourceUrl || null,
      metadataUrl: dataset?.metadataUrl || null,
      observationCount: Number(dataset?.observationCount) || 0,
      entityCount: Number(dataset?.entityCount) || 0,
      automaticPcsMapping: dataset?.automaticPcsMapping === true,
      analysisEligible: dataset?.analysisEligible === true,
      raw: dataset,
    };
  }

  function groupDatasets(datasets) {
    const groups = new Map();
    (Array.isArray(datasets) ? datasets : []).forEach((dataset) => {
      const model = datasetCardModel(dataset);
      if (!groups.has(model.domain)) groups.set(model.domain, []);
      groups.get(model.domain).push(model);
    });
    return [...groups.entries()]
      .sort((a, b) => {
        const ai = DOMAIN_ORDER.indexOf(a[0]);
        const bi = DOMAIN_ORDER.indexOf(b[0]);
        return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      })
      .map(([domain, items]) => ({ domain, datasets: items.sort((a, b) => a.title.localeCompare(b.title)) }));
  }

  function aggregateAvailability(models) {
    if (!models.length) return "AVAILABLE";
    const statuses = models.map((item) => item.availability);
    if (statuses.every((item) => item === "AVAILABLE")) return "AVAILABLE";
    if (statuses.every((item) => ["FETCH_ERROR", "UNAVAILABLE"].includes(item))) return "FETCH_ERROR";
    if (statuses.some((item) => item === "STALE")) return "STALE";
    return "PARTIAL";
  }

  function aggregateValidation(models) {
    if (!models.length) return "NOT_APPLICABLE";
    const statuses = [...new Set(models.map((item) => item.validation))];
    return statuses.length === 1 ? statuses[0] : "MIXED";
  }

  function panelModel(payload) {
    const datasets = Array.isArray(payload?.datasets) ? payload.datasets.map(datasetCardModel) : [];
    const scopes = [...new Set(datasets.map((item) => item.geography.scope))];
    return {
      datasets,
      groups: groupDatasets(payload?.datasets),
      connection: aggregateAvailability(datasets),
      validation: aggregateValidation(datasets),
      coverage: scopes.length === 1 && scopes[0] === "GLOBAL_AGGREGATE" ? "GLOBAL" : scopes.length === 1 ? scopes[0] : "MULTI_ENTITY",
      generatedAt: payload?.generatedAt || datasets.map((item) => item.retrievedAt).filter(Boolean).sort().at(-1) || null,
      /*
       * When the upstream last answered, which is not when this response was
       * built. The panel printed generatedAt under "Last fetch" and the two
       * were nearly a day apart: the envelope was fresh and the data in it
       * was not.
       */
      upstreamRetrievedAt: datasets.map((item) => item.retrievedAt).filter(Boolean).sort().at(-1) || null,
      productionDatasetCount: Number(payload?.productionDatasetCount) || 0,
    };
  }

  function element(doc, tag, className, text) {
    const node = doc.createElement(tag);
    if (className) node.className = className;
    if (typeof text === "string") node.textContent = text;
    return node;
  }

  function addFact(doc, list, label, value, wide) {
    const row = element(doc, "div", wide ? "owid-fact-row owid-fact-row-wide" : "owid-fact-row");
    row.append(element(doc, "dt", "", label), element(doc, "dd", "", value || tr("owid_not_available", "NOT AVAILABLE")));
    list.append(row);
    return row;
  }

  function statusBadge(doc, type, value) {
    const label = type === "availability" ? availabilityLabel(value) : validationLabel(value);
    const kind = type === "availability" ? tr("owid_availability", "Data availability") : tr("owid_pcs_validation", "PCS validation");
    const badge = element(doc, "span", "owid-state owid-" + type + " owid-" + type + "-" + value.toLowerCase());
    badge.append(element(doc, "small", "owid-state-kind", kind), element(doc, "strong", "owid-state-value", label));
    badge.dataset.status = value;
    badge.setAttribute("aria-label", kind + ": " + label);
    return badge;
  }

  function normalizedSeries(observations) {
    return (Array.isArray(observations) ? observations : [])
      .filter((row) => Number.isFinite(Number(row?.value)) && row?.time != null)
      .map((row) => ({ time: String(row.time), value: Number(row.value) }))
      .sort((a, b) => a.time.localeCompare(b.time));
  }

  function sparkline(doc, observations, expanded) {
    const series = normalizedSeries(observations);
    const figure = element(doc, "figure", expanded ? "owid-sparkline owid-sparkline-expanded" : "owid-sparkline");
    if (series.length < 2) {
      figure.append(element(doc, "p", "owid-sparkline-empty", tr("owid_time_series_pending", "Time-series preview unavailable")));
      return figure;
    }
    const width = expanded ? 520 : 260;
    const height = expanded ? 150 : 66;
    const padding = expanded ? 18 : 8;
    const values = series.map((point) => point.value);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const range = max - min || 1;
    const points = series.map((point, index) => {
      const x = padding + (index / (series.length - 1)) * (width - padding * 2);
      const y = height - padding - ((point.value - min) / range) * (height - padding * 2);
      return [x, y];
    });
    const svg = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "svg") : element(doc, "svg", "");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", tr("owid_time_series_aria", "Historical trajectory from {start} to {end}").replace("{start}", series[0].time).replace("{end}", series.at(-1).time));
    const line = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "path") : element(doc, "path", "");
    line.setAttribute("d", points.map((point, index) => (index ? "L" : "M") + point[0].toFixed(2) + " " + point[1].toFixed(2)).join(" "));
    line.setAttribute("class", "owid-sparkline-line");
    const latest = doc.createElementNS ? doc.createElementNS("http://www.w3.org/2000/svg", "circle") : element(doc, "circle", "");
    latest.setAttribute("cx", points.at(-1)[0].toFixed(2));
    latest.setAttribute("cy", points.at(-1)[1].toFixed(2));
    latest.setAttribute("r", expanded ? "4" : "3");
    latest.setAttribute("class", "owid-sparkline-latest");
    svg.append(line, latest);
    const caption = element(doc, "figcaption", "owid-sparkline-caption");
    caption.append(element(doc, "span", "", series[0].time), element(doc, "span", "", tr("owid_latest_point", "Latest") + " " + series.at(-1).time));
    figure.append(svg, caption);
    return figure;
  }

  function detailModel(dataset, detail, metadataPayload) {
    const metadata = metadataPayload?.metadata || metadataPayload || {};
    const column = Array.isArray(metadata.columns) ? metadata.columns[0] || {} : {};
    const observations = Array.isArray(detail?.observations) ? detail.observations : [];
    const card = datasetCardModel({ ...dataset, ...detail });
    const geography = geographyModel({ ...dataset, ...detail }, observations);
    return {
      ...card,
      geography,
      observations,
      temporalResolution: detail?.temporalResolution || (observations[0]?.timeType === "YEAR" ? "ANNUAL" : tr("owid_not_available", "NOT AVAILABLE")),
      timeRange: column.timespan || (observations.length ? observations[0].time + "–" + observations.at(-1).time : tr("owid_not_available", "NOT AVAILABLE")),
      description: column.description || metadata.description || tr("owid_description_not_returned", "Description not returned by metadata."),
      originalSource: column.originalSourceCitation || column.citation || metadata.citation || card.originalSource,
      provider: detail?.provider || dataset?.provider || "Our World in Data",
      sourceUrl: metadata.originalChartUrl || card.sourceUrl,
      metadataUrl: column.fullMetadataUrl || card.metadataUrl,
      sourceLastUpdated: column.lastUpdated || metadata.dateDownloaded || null,
      metadataAvailable: Boolean(metadata && Object.keys(metadata).length),
      normalized: detail?.ok === true,
    };
  }

  function renderPipeline(doc, model) {
    const pipeline = element(doc, "ol", "owid-pipeline");
    const steps = [
      ["OBSERVATION", model.availability === "AVAILABLE" || model.availability === "PARTIAL" || model.availability === "STALE"],
      ["NORMALIZED", model.normalized],
      ["S(t)", false], ["R(t)", false], ["Λ(t)", false], ["L⃗(t)", false], ["L(t)", false],
    ];
    steps.forEach(([label, complete]) => {
      const item = element(doc, "li", complete ? "is-complete" : "is-unassigned");
      item.append(element(doc, "span", "", label), element(doc, "strong", "", complete ? "✓" : "—"));
      pipeline.append(item);
    });
    const validation = element(doc, "li", model.validation === "VALIDATED" ? "is-complete" : "is-pending");
    validation.append(element(doc, "span", "", tr("owid_validation", "VALIDATION")), element(doc, "strong", "", validationLabel(model.validation)));
    pipeline.append(validation);
    return pipeline;
  }

  function externalLink(doc, label, href) {
    const link = element(doc, "a", "owid-source-link", label);
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    return link;
  }

  function renderDetail(doc, host, model) {
    host.replaceChildren();
    const observation = element(doc, "section", "owid-detail-section");
    observation.append(element(doc, "h4", "", tr("owid_observation", "OBSERVATION")));
    const observationGrid = element(doc, "dl", "owid-detail-grid");
    addFact(doc, observationGrid, tr("owid_current_value", "Current / latest value"), model.latestValue + " " + model.unit);
    addFact(doc, observationGrid, tr("owid_entity_geography", "Entity / geography"), model.entity + " · " + model.geography.scope.replaceAll("_", " "));
    addFact(doc, observationGrid, tr("owid_latest_observation", "Latest observation"), model.latestTime);
    addFact(doc, observationGrid, tr("owid_temporal_resolution", "Temporal resolution"), model.temporalResolution);
    addFact(doc, observationGrid, tr("owid_available_range", "Available time range"), model.timeRange);
    addFact(doc, observationGrid, tr("owid_retrieved", "Retrieval timestamp"), formatDate(model.retrievedAt));
    observation.append(observationGrid, sparkline(doc, model.observations, true));

    const provenance = element(doc, "section", "owid-detail-section");
    provenance.append(element(doc, "h4", "", tr("owid_provenance", "SOURCE PROVENANCE")));
    const provenanceGrid = element(doc, "dl", "owid-detail-grid");
    addFact(doc, provenanceGrid, tr("owid_original_source", "Original upstream source"), model.originalSource, true);
    addFact(doc, provenanceGrid, tr("owid_distributed_by", "Distributed / processed by"), model.provider);
    addFact(doc, provenanceGrid, tr("owid_source_updated", "Source last updated"), formatDate(model.sourceLastUpdated));
    addFact(doc, provenanceGrid, tr("owid_description", "Description"), model.description, true);
    provenance.append(provenanceGrid);
    const links = element(doc, "div", "owid-source-links");
    if (model.sourceUrl) links.append(externalLink(doc, tr("owid_view_source", "VIEW SOURCE"), model.sourceUrl));
    if (model.metadataUrl) links.append(externalLink(doc, tr("owid_view_metadata", "VIEW METADATA"), model.metadataUrl));
    provenance.append(links);

    const pcs = element(doc, "section", "owid-detail-section");
    pcs.append(element(doc, "h4", "", tr("owid_pcs_analysis", "PCS DERIVED ANALYSIS")));
    const analysisStatus = element(doc, "p", "owid-analysis-boundary", model.automaticPcsMapping
      ? tr("owid_transformation_assigned", "PCS TRANSFORMATION ASSIGNED")
      : tr("owid_transformation_not_assigned", "PCS TRANSFORMATION · NOT ASSIGNED"));
    pcs.append(analysisStatus, renderPipeline(doc, model));
    host.append(observation, provenance, pcs);
  }

  function renderDatasetCard(doc, groupList, model) {
    const item = element(doc, "li", "owid-dataset-item");
    const details = element(doc, "details", "owid-dataset-card");
    details.dataset.datasetSlug = model.slug;
    const summary = element(doc, "summary", "owid-card-summary");
    const heading = element(doc, "div", "owid-dataset-heading");
    const identity = element(doc, "div", "owid-dataset-identity");
    identity.append(element(doc, "span", "owid-dataset-domain", domainLabel(model.domain)), element(doc, "h4", "", model.title));
    heading.append(identity, element(doc, "span", "owid-dataset-role", model.role));
    const metric = element(doc, "div", "owid-latest-observation");
    const valueNode = element(doc, "strong", "owid-latest-value", model.latestValue);
    const unitNode = element(doc, "span", "owid-latest-unit", model.unit);
    const timeNode = element(doc, "time", "owid-latest-time", model.latestTime);
    metric.append(valueNode, unitNode, timeNode);
    const states = element(doc, "div", "owid-dataset-states");
    states.append(statusBadge(doc, "availability", model.availability), statusBadge(doc, "validation", model.validation));
    const facts = element(doc, "dl", "owid-card-facts");
    addFact(doc, facts, tr("owid_geography", "Geography"), model.entity + " · " + model.geography.scope.replaceAll("_", " "));
    addFact(doc, facts, tr("owid_original_source", "Original source"), model.originalSource, true);
    const preview = element(doc, "div", "owid-card-preview");
    preview.append(sparkline(doc, model.raw.latestObservations, false));
    const disclosure = element(doc, "span", "owid-detail-prompt", tr("owid_open_details", "OPEN DATASET DETAIL"));
    summary.append(heading, metric, states, facts, preview, disclosure);
    const detailHost = element(doc, "div", "owid-detail-host");
    detailHost.setAttribute("aria-live", "polite");
    detailHost.append(element(doc, "p", "owid-detail-loading", tr("owid_loading_detail", "Loading normalized observations and metadata…")));
    details.append(summary, detailHost);
    item.append(details);
    groupList.append(item);
    state.cards.set(model.slug, { dataset: model.raw, details, preview, detailHost, valueNode, unitNode, timeNode });
    details.addEventListener("toggle", () => {
      if (details.open) hydrateDataset(model.slug);
    });
    return item;
  }

  function appendOption(doc, select, value, label, disabled) {
    const option = element(doc, "option", "", label);
    option.value = value;
    option.disabled = disabled === true;
    select.append(option);
  }

  function renderDataControls(doc, datasets) {
    const availableCategories = CATEGORY_CONFIG.map(([value]) => value).filter((value) => datasets.some((item) => item.domain === value));
    if (!availableCategories.includes(state.selectedCategory)) state.selectedCategory = availableCategories[0] || "POPULATION";
    const candidates = datasets.filter((item) => item.domain === state.selectedCategory);
    if (!candidates.some((item) => item.slug === state.selectedDataset)) state.selectedDataset = candidates[0]?.slug || datasets[0]?.slug || "";
    const category = state.root?.querySelector("#owid-category-select");
    const indicator = state.root?.querySelector("#owid-indicator-select");
    const form = state.root?.querySelector("#owid-data-controls");
    if (!category || !indicator || !form) return;
    category.replaceChildren();
    CATEGORY_CONFIG.forEach(([value, label]) => {
      const count = datasets.filter((item) => item.domain === value).length;
      appendOption(doc, category, value, label + (count ? ` (${count})` : " · 待新增"), !count);
    });
    category.value = state.selectedCategory;
    indicator.replaceChildren();
    candidates.forEach((item) => appendOption(doc, indicator, item.slug, item.title));
    indicator.value = state.selectedDataset;
    if (!form.dataset.bound) {
      form.dataset.bound = "true";
      category.addEventListener("change", () => {
        state.selectedCategory = category.value;
        state.selectedDataset = "";
        render(state.payload, state.root);
      });
      indicator.addEventListener("change", () => {
        state.selectedDataset = indicator.value;
        render(state.payload, state.root);
      });
      form.addEventListener("submit", (event) => {
        event?.preventDefault?.();
        if (state.selectedDataset) void hydrateDataset(state.selectedDataset, true);
      });
    }
  }

  function renderFilters(doc, groups) {
    const host = state.root?.querySelector("#owid-domain-filters");
    if (!host) return;
    host.replaceChildren();
    const domains = ["ALL", ...groups.map((group) => group.domain)];
    domains.forEach((domain) => {
      const button = element(doc, "button", "owid-filter" + (state.selectedDomain === domain ? " is-active" : ""), domain === "ALL" ? tr("owid_filter_all", "ALL") : domainLabel(domain));
      button.type = "button";
      button.dataset.owidDomain = domain;
      button.setAttribute("aria-pressed", String(state.selectedDomain === domain));
      button.addEventListener("click", () => {
        state.selectedDomain = domain;
        render(state.payload, state.root);
      });
      host.append(button);
    });
    host.hidden = domains.length <= 2;
  }

  function updateSummary(model) {
    const root = state.root;
    if (!root) return;
    const values = {
      connection: availabilityLabel(model.connection),
      datasets: String(model.datasets.length),
      update: formatDate(model.generatedAt),
      coverage: tr("owid_scope_" + model.coverage.toLowerCase(), model.coverage.replaceAll("_", " ")),
      validation: model.validation === "MIXED" ? tr("owid_validation_mixed", "MIXED") : validationLabel(model.validation),
    };
    Object.entries(values).forEach(([key, value]) => {
      const node = root.querySelector("[data-owid-summary='" + key + "']");
      if (node) node.textContent = value;
    });
    const statusNode = root.querySelector("#owid-source-status");
    if (statusNode) {
      statusNode.textContent = availabilityLabel(model.connection);
      statusNode.dataset.status = model.connection;
      statusNode.className = "owid-connection-state owid-availability-" + model.connection.toLowerCase();
    }
  }

  function updateSourceHealth() {
    const root = state.root;
    if (!root || !state.payload) return;
    const model = panelModel(state.payload);
    const metadataAvailable = model.datasets.filter((dataset) => state.details.get(dataset.slug)?.model?.metadataAvailable).length;
    const available = model.datasets.filter((dataset) => ["AVAILABLE", "PARTIAL", "STALE"].includes(dataset.availability)).length;
    const cache = model.datasets.some((dataset) => dataset.cacheStatus === "STALE_FALLBACK") ? "STALE"
      : model.datasets.some((dataset) => ["MISS", "HIT"].includes(dataset.cacheStatus)) ? "CURRENT" : "UNKNOWN";
    const host = root.querySelector("#owid-source-health");
    if (!host) return;
    const doc = host.ownerDocument || document;
    host.replaceChildren();
    const rows = [
      [tr("owid_api", "API"), availabilityLabel(model.connection)],
      [tr("owid_metadata", "Metadata"), metadataAvailable === model.datasets.length && model.datasets.length ? availabilityLabel("AVAILABLE") : metadataAvailable ? availabilityLabel("PARTIAL") : tr("owid_pending", "PENDING")],
      [tr("owid_datasets", "Datasets"), available + " / " + model.datasets.length],
      // What the reader needs is the day, and how old it is.
      [tr("owid_last_fetch", "Last fetch"), stampWithAge(model.upstreamRetrievedAt)],
      // Kept separate, because a freshly built response can carry old data.
      [tr("owid_response_built", "Response built"), stampWithAge(model.generatedAt)],
      [tr("owid_cache", "Cache"), tr("owid_cache_" + cache.toLowerCase(), cache)],
      [tr("owid_production", "Production"), model.productionDatasetCount + " / " + model.datasets.length],
    ];
    rows.forEach(([label, value]) => {
      const row = element(doc, "div", "owid-health-item");
      row.append(element(doc, "span", "", label), element(doc, "strong", "", value));
      host.append(row);
    });
  }

  async function hydrateDataset(slug, force) {
    const card = state.cards.get(slug);
    if (!card || !slug || !state.fetcher) return null;
    const geography = state.root?.querySelector("#owid-geography-select")?.value || latestObservation(card.dataset)?.entityCode || "OWID_WRL";
    const start = state.root?.querySelector("#owid-start-year")?.value || "";
    const end = state.root?.querySelector("#owid-end-year")?.value || "";
    const selectionKey = [slug, geography, start, end].join(":");
    if (!force && state.details.has(selectionKey)) {
      const cached = state.details.get(selectionKey);
      card.preview.replaceChildren(sparkline(card.preview.ownerDocument || document, cached.model.observations, false));
      renderDetail(card.detailHost.ownerDocument || document, card.detailHost, cached.model);
      return cached.model;
    }
    if (card.loading) return card.loading;
    const loadPromise = (async () => {
      try {
        const metadataResponse = await state.fetcher(state.baseUrl + "/api/owid/datasets/" + encodeURIComponent(slug) + "/metadata", { cache: "no-store", headers: { accept: "application/json" } });
        if (!metadataResponse.ok) throw new Error("OWID metadata route returned HTTP " + metadataResponse.status);
        const metadataPayload = await metadataResponse.json();
        const timespan = metadataPayload?.metadata?.columns?.[0]?.timespan;
        const queryTimespan = typeof timespan === "string"
          ? timespan.replace(/^(-?\d+)-(-?\d+)$/, "$1..$2")
          : timespan;
        const latest = latestObservation(card.dataset);
        const params = new URLSearchParams({ csvType: "filtered" });
        const selectedTimespan = start || end ? (start || end) + ".." + (end || "latest") : queryTimespan;
        if (selectedTimespan) params.set("time", selectedTimespan);
        params.set("country", "~" + geography);
        const detailResponse = await state.fetcher(state.baseUrl + "/api/owid/datasets/" + encodeURIComponent(slug) + "?" + params.toString(), { cache: "no-store", headers: { accept: "application/json" } });
        if (!detailResponse.ok) throw new Error("OWID dataset route returned HTTP " + detailResponse.status);
        const detail = await detailResponse.json();
        const model = detailModel(card.dataset, detail, metadataPayload);
        state.details.set(selectionKey, { model, metadataPayload, detail });
        state.details.set(slug, { model, metadataPayload, detail });
        card.valueNode.textContent = model.latestValue;
        card.unitNode.textContent = model.unit;
        card.timeNode.textContent = model.latestTime;
        card.preview.replaceChildren(sparkline(card.preview.ownerDocument || document, model.observations, false));
        renderDetail(card.detailHost.ownerDocument || document, card.detailHost, model);
        updateSourceHealth();
        return model;
      } catch (error) {
        card.detailHost.replaceChildren(element(card.detailHost.ownerDocument || document, "p", "owid-detail-error", tr("owid_detail_error", "Dataset detail temporarily unavailable.") + " " + (error?.message || "")));
        card.preview.replaceChildren(element(card.preview.ownerDocument || document, "p", "owid-sparkline-empty", tr("owid_time_series_error", "Time-series preview unavailable.")));
        updateSourceHealth();
        return null;
      } finally {
        card.loading = null;
      }
    })();
    card.loading = loadPromise;
    return loadPromise;
  }

  function render(payload, root) {
    state.root = root || document;
    state.payload = payload || {};
    state.cards.clear();
    const doc = state.root.ownerDocument || state.root;
    const host = state.root.querySelector("#owid-dataset-list");
    if (!host) return [];
    const model = panelModel(payload);
    updateSummary(model);
    renderDataControls(doc, model.datasets);
    host.replaceChildren();
    if (!model.datasets.length) {
      const empty = element(doc, "div", "owid-panel-state owid-panel-empty");
      empty.append(element(doc, "strong", "", tr("owid_connected", "OWID connected.")), element(doc, "p", "", tr("owid_no_registered", "No production datasets registered.")));
      host.append(empty);
      updateSourceHealth();
      return [];
    }
    const visibleGroups = model.groups
      .map((group) => ({ ...group, datasets: group.datasets.filter((dataset) => dataset.slug === state.selectedDataset) }))
      .filter((group) => group.datasets.length);
    visibleGroups.forEach((group) => {
      const section = element(doc, "section", "owid-domain-group");
      section.dataset.owidDomain = group.domain;
      const heading = element(doc, "div", "owid-domain-heading");
      heading.append(element(doc, "h3", "", domainLabel(group.domain)), element(doc, "span", "", String(group.datasets.length)));
      const list = element(doc, "ul", "owid-dataset-grid");
      group.datasets.forEach((dataset) => renderDatasetCard(doc, list, dataset));
      section.append(heading, list);
      host.append(section);
    });
    model.datasets.forEach((dataset) => {
      if (state.cards.has(dataset.slug) && ["AVAILABLE", "PARTIAL", "STALE"].includes(dataset.availability)) void hydrateDataset(dataset.slug);
    });
    updateSourceHealth();
    return model.datasets;
  }

  function renderFailure(error, root) {
    state.root = root || document;
    const checkedAt = new Date().toISOString();
    const payload = {
      source: "OWID",
      provider: "Our World in Data",
      generatedAt: checkedAt,
      productionDatasetCount: 0,
      datasets: [{
        ok: false,
        datasetTitle: tr("owid_connector", "OWID connector"),
        datasetSlug: "connector-status",
        pcsDomain: "UNASSIGNED",
        role: "CONNECTOR STATUS",
        availabilityStatus: "FETCH_ERROR",
        validationStatus: "PENDING_VALIDATION",
        checkedAt,
        upstreamCitation: error?.message || tr("owid_worker_failed", "Worker request failed"),
        automaticPcsMapping: false,
      }],
    };
    render(payload, state.root);
    const host = state.root.querySelector("#owid-dataset-list");
    if (host) {
      const notice = element(host.ownerDocument || document, "div", "owid-panel-state owid-panel-error", tr("owid_source_unavailable", "OWID source temporarily unavailable."));
      host.prepend(notice);
    }
    return payload;
  }

  async function load(options) {
    const settings = options || {};
    state.root = settings.root || document;
    state.baseUrl = settings.baseUrl || "";
    state.fetcher = settings.fetcher || global.fetch?.bind(global);
    const host = state.root.querySelector("#owid-dataset-list");
    if (host) host.textContent = tr("owid_loading", "Loading OWID observations…");
    try {
      const response = await state.fetcher(state.baseUrl + "/api/owid/datasets", { cache: "no-store", headers: { accept: "application/json" } });
      if (!response.ok) throw new Error("OWID Worker route returned HTTP " + response.status);
      const payload = await response.json();
      render(payload, state.root);
      return payload;
    } catch (error) {
      return { ok: false, availabilityStatus: "FETCH_ERROR", validationStatus: "PENDING_VALIDATION", error: error?.message || "OWID request failed", payload: renderFailure(error, state.root) };
    }
  }

  global.addEventListener?.("pcs:languagechange", () => {
    if (state.payload && state.root) render(state.payload, state.root);
  });

  global.PCSOWIDDataSource = Object.freeze({
    datasetCardModel,
    detailModel,
    geographyModel,
    groupDatasets,
    panelModel,
    normalizedSeries,
    render,
    renderFailure,
    hydrateDataset,
    load,
  });
})(typeof window !== "undefined" ? window : globalThis);
