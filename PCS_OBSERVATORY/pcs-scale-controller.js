/** Monitoring Scale Phase 2 — one geographic state, shared by UI/runtime/core. */
(function () {
  "use strict";

  const GEO = window.PCS_GEO;
  const runtime = window._pcsGeoRuntime;
  if (!GEO || !runtime) return;

  const state = {
    scale: "planet",
    continent: null,
    country: null,
    city: null,
    center: null,
    bounds: null,
    label: "Earth",
  };
  let selectionGeneration = 0;
  window.pcsGeoState = state;

  const controls = document.getElementById("monitoring-scale-controls");
  const detail = document.getElementById("pcs-geographic-controls");
  const status = document.getElementById("monitoring-scale-status");
  if (!controls || !detail || !status) return;

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function setState(next, options = {}) {
    selectionGeneration += 1;
    Object.assign(state, next);
    for (const key of ["continent", "country", "city", "center", "bounds"]) {
      if (!(key in next) && options.reset?.includes(key)) state[key] = null;
    }
    render();
    const payload = clone(state);
    window.dispatchEvent(new CustomEvent("pcs:geographic-context", { detail: payload }));
    if (options.url !== false) persistUrl();
  }

  function countryRecord(id) {
    return runtime.countries().find((country) => country.id === id) || null;
  }

  function continentRecord(id) {
    return GEO.CONTINENTS[id] || null;
  }

  function selectPlanet(options = {}) {
    runtime.setPlanet();
    setState({ scale: "planet", label: "Earth", continent: null, country: null, city: null, center: null, bounds: null }, { ...options, reset: [] });
  }

  function selectContinent(id, options = {}) {
    const continent = continentRecord(id);
    if (!continent) return false;
    runtime.flyTo(continent.center.lat, continent.center.lon, continent.height);
    setState({ scale: "continent", continent: clone(continent), country: null, city: null, center: clone(continent.center), bounds: clone(continent.bounds), label: continent.name }, { ...options, reset: [] });
    return true;
  }

  function selectCountry(id, options = {}) {
    const country = countryRecord(id);
    if (!country || !runtime.setCountry(id)) return false;
    const continent = continentRecord(country.continent);
    setState({
      scale: "country",
      continent: clone(continent),
      country: clone(country),
      city: null,
      center: clone(country.center),
      bounds: clone(country.bounds),
      label: country.name,
    }, { ...options, reset: [] });
    return true;
  }

  function selectCity(city, options = {}) {
    if (!city || !Number.isFinite(Number(city.lat)) || !Number.isFinite(Number(city.lon))) return false;
    const country = countryRecord(city.countryId);
    const continent = country ? continentRecord(country.continent) : null;
    const normalized = { ...city, lat: Number(city.lat), lon: Number(city.lon) };
    runtime.flyTo(normalized.lat, normalized.lon, Math.max(100000, (normalized.radiusKm || 25) * 10000));
    setState({
      scale: "city",
      continent: clone(continent),
      country: clone(country),
      city: clone(normalized),
      center: { lat: normalized.lat, lon: normalized.lon },
      bounds: clone(normalized.bounds),
      label: `${normalized.name}, ${normalized.country}`,
    }, { ...options, reset: [] });
    return true;
  }

  function selectSatelliteView(options = {}) {
    setState({ ...state, scale: "satellite-view", label: "Earth Observation / Remote Sensing" }, options);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function labeledSelect(id, labelText, values, selected, onChange) {
    const wrap = el("div", "geo-selector-field");
    const label = el("label", "satellite-picker-heading", labelText);
    label.htmlFor = id;
    const select = el("select", "geo-search-input");
    select.id = id;
    select.setAttribute("aria-label", labelText);
    const placeholder = el("option", "", `Select ${labelText.toLowerCase()}`);
    placeholder.value = "";
    select.append(placeholder);
    values.forEach(({ value, text }) => {
      const option = el("option", "", text);
      option.value = value;
      option.selected = value === selected;
      select.append(option);
    });
    select.addEventListener("change", () => onChange(select.value));
    wrap.append(label, select);
    return wrap;
  }

  function renderBreadcrumb() {
    const nav = el("nav", "geo-breadcrumb");
    nav.setAttribute("aria-label", "Geographic breadcrumb");
    const items = [{ label: "Earth", level: "planet", id: "earth", action: () => selectPlanet() }];
    if (state.continent) items.push({ label: state.continent.name, level: "continent", id: state.continent.id, action: () => selectContinent(state.continent.id) });
    if (state.country) items.push({ label: state.country.name, level: "country", id: state.country.id, action: () => selectCountry(state.country.id) });
    if (state.city) items.push({ label: state.city.name, level: "city", id: state.city.id, action: () => selectCity(state.city) });
    items.forEach((item, index) => {
      if (index) nav.append(el("span", "geo-breadcrumb-separator", "›"));
      if (index === items.length - 1 && state.scale !== "satellite-view") nav.append(el("span", "geo-breadcrumb-current", item.label));
      else {
        const button = el("button", "geo-breadcrumb-btn", item.label);
        button.type = "button";
        button.dataset.geoLevel = item.level;
        button.dataset.geoId = item.id;
        button.addEventListener("click", item.action);
        nav.append(button);
      }
    });
    return nav;
  }

  function renderCitySearch() {
    const wrap = el("div", "geo-selector-field");
    const label = el("label", "satellite-picker-heading", "City search");
    label.htmlFor = "pcs-city-search";
    const input = el("input", "geo-search-input");
    input.id = "pcs-city-search";
    input.type = "search";
    input.placeholder = "Taipei, Tokyo, Seoul…";
    input.autocomplete = "off";
    input.setAttribute("aria-controls", "pcs-city-results");
    const list = el("ul", "geo-results-list");
    list.id = "pcs-city-results";
    list.setAttribute("role", "listbox");
    let timer = null;
    const show = (query) => {
      const token = ++selectionGeneration;
      const needle = query.trim().toLowerCase();
      const cities = GEO.FALLBACK_CITIES.filter((city) => !needle || `${city.name} ${city.country}`.toLowerCase().includes(needle));
      if (token !== selectionGeneration) return;
      list.replaceChildren();
      cities.forEach((city) => {
        const item = el("li", "city-result-item", `${city.name}, ${city.country}`);
        item.tabIndex = 0;
        item.setAttribute("role", "option");
        const choose = () => selectCity(city);
        item.addEventListener("click", choose);
        item.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") { event.preventDefault(); choose(); }
        });
        list.append(item);
      });
      if (!cities.length) list.append(el("li", "city-result-empty", "No local fallback result."));
    };
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(() => show(input.value), 250);
    });
    show("");
    wrap.append(label, input, list);
    return wrap;
  }

  function renderSatelliteSources() {
    const wrap = el("section", "satellite-picker");
    wrap.append(el("h3", "satellite-picker-heading", "Earth Observation / Remote Sensing"));
    wrap.append(el("p", "satellite-picker-note", "Separate from Solar System natural-satellite views. No imagery is synthesized."));
    GEO.SATELLITE_SOURCES.forEach((source) => {
      const row = el("article", "satellite-source-row");
      const fields = [
        ["SOURCE", source.label], ["PRODUCT", source.product], ["AGENCY", source.agency],
        ["STATUS", source.status], ["OBSERVED AT", source.observedAt],
        ["COVERAGE", source.coverage], ["RESOLUTION", source.resolution],
      ];
      fields.filter(([, value]) => value).forEach(([name, value]) => {
        const line = el("div", name === "STATUS" ? "satellite-source-status" : "satellite-source-product");
        const strong = el("strong", "", `${name}: `);
        line.append(strong, document.createTextNode(value));
        row.append(line);
      });
      wrap.append(row);
    });
    return wrap;
  }

  function render() {
    controls.querySelectorAll("[data-observatory-mode]").forEach((button) => {
      const active = button.dataset.observatoryMode === state.scale;
      button.disabled = false;
      button.removeAttribute("aria-disabled");
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    status.textContent = `${state.scale === "satellite-view" ? "Satellite View" : state.scale[0].toUpperCase() + state.scale.slice(1)} / ${state.label}`;
    detail.replaceChildren(renderBreadcrumb());
    if (state.scale === "continent") {
      detail.append(labeledSelect("pcs-continent-select", "Continent", Object.values(GEO.CONTINENTS).map((item) => ({ value: item.id, text: item.name })), state.continent?.id, (id) => id && selectContinent(id)));
    } else if (state.scale === "country") {
      const countries = runtime.countries().filter((country) => !state.continent || country.continent === state.continent.id);
      detail.append(labeledSelect("pcs-country-select", "Country", countries.map((item) => ({ value: item.id, text: item.name })), state.country?.id, (id) => id && selectCountry(id)));
    } else if (state.scale === "city") {
      detail.append(renderCitySearch());
    } else if (state.scale === "satellite-view") {
      detail.append(renderSatelliteSources());
    }
    const context = el("dl", "pcs-geo-context-fields");
    context.innerHTML = `<dt>SCALE</dt><dd id="pcs-context-scale"></dd><dt>REGION</dt><dd id="pcs-context-region"></dd>`;
    const contextWrap = el("div", "pcs-geo-context-display");
    contextWrap.append(context);
    detail.append(contextWrap);
    document.getElementById("pcs-context-scale").textContent = state.scale === "satellite-view" ? "Satellite View" : state.scale[0].toUpperCase() + state.scale.slice(1);
    document.getElementById("pcs-context-region").textContent = state.label;
  }

  function persistUrl() {
    const url = new URL(location.href);
    url.searchParams.set("scale", state.scale);
    for (const key of ["region", "city"]) url.searchParams.delete(key);
    if (state.scale === "country" && state.country) url.searchParams.set("region", state.country.iso2);
    if (state.scale === "city" && state.city) url.searchParams.set("city", state.city.name);
    history.replaceState(null, "", url);
  }

  function restoreUrl() {
    const params = new URLSearchParams(location.search);
    const scale = params.get("scale");
    if (scale === "country") {
      const code = (params.get("region") || "").toUpperCase();
      const match = runtime.countries().find((country) => [country.id.toUpperCase(), country.iso2, country.iso3].includes(code));
      if (match && selectCountry(match.id, { url: false })) return;
    }
    if (scale === "city") {
      const name = (params.get("city") || "").toLowerCase();
      const match = GEO.FALLBACK_CITIES.find((city) => city.name.toLowerCase() === name);
      if (match && selectCity(match, { url: false })) return;
    }
    if (scale === "continent" && params.get("region") && selectContinent(params.get("region"), { url: false })) return;
    if (scale === "satellite-view") { selectSatelliteView({ url: false }); return; }
    selectPlanet({ url: false });
  }

  controls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-observatory-mode]");
    if (!button || !runtime.isEarth()) return;
    const scale = button.dataset.observatoryMode;
    if (scale === "planet") selectPlanet();
    else if (scale === "continent") {
      if (state.continent) selectContinent(state.continent.id);
      else setState({ scale, continent: null, country: null, city: null, center: null, bounds: null, label: "Select a continent" });
    } else if (scale === "country") {
      if (state.country) selectCountry(state.country.id);
      else setState({ ...state, scale, country: null, city: null, label: "Select a country" });
    } else if (scale === "city") {
      if (state.city) selectCity(state.city);
      else setState({ ...state, scale, city: null, label: "Select a city" });
    }
    else if (scale === "satellite-view") selectSatelliteView();
  });

  /** Only formal spatial evidence is accepted; titles and free text are ignored. */
  function isObservationInsideBounds(observation, bounds) {
    if (!observation || !bounds) return false;
    const lat = Number(observation.lat ?? observation.latitude ?? observation.geometry?.coordinates?.[1]);
    const lon = Number(observation.lon ?? observation.longitude ?? observation.geometry?.coordinates?.[0]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) return lat <= bounds.n && lat >= bounds.s && lon <= bounds.e && lon >= bounds.w;
    const bbox = observation.bbox;
    if (Array.isArray(bbox) && bbox.length === 4) return bbox[0] <= bounds.e && bbox[2] >= bounds.w && bbox[1] <= bounds.n && bbox[3] >= bounds.s;
    return false;
  }
  function filterObservationsByRegion(observations, bounds = state.bounds) {
    return (observations || []).filter((observation) => isObservationInsideBounds(observation, bounds));
  }

  window.PCSGeography = Object.freeze({
    state,
    setPlanet: selectPlanet,
    setContinent: selectContinent,
    setCountry: selectCountry,
    setCity: selectCity,
    setSatelliteView: selectSatelliteView,
    isObservationInsideBounds,
    filterObservationsByRegion,
  });

  restoreUrl();
})();
