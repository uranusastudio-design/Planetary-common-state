/**
 * pcs-scale-controller.js — Monitoring Scale Phase 2
 * Plain IIFE script. Loaded after pcs-geographic-registry.js and app.js.
 * Reads window.PCS_GEO (registry) and window._pcsGeoRuntime (app bridge).
 * Dispatches pcs:geographic-context for pcs-analysis-core.js.
 */
(function () {
  "use strict";

  // ── City fallback list (used when Nominatim is unavailable) ──────────────
  const CITY_FALLBACK = [
    { name: "Taipei",       country: "Taiwan",       lat:  25.0330, lon: 121.5654, radius: 120000 },
    { name: "Tokyo",        country: "Japan",        lat:  35.6762, lon: 139.6503, radius: 200000 },
    { name: "Seoul",        country: "South Korea",  lat:  37.5665, lon: 126.9780, radius: 150000 },
    { name: "Beijing",      country: "China",        lat:  39.9042, lon: 116.4074, radius: 300000 },
    { name: "Shanghai",     country: "China",        lat:  31.2304, lon: 121.4737, radius: 250000 },
    { name: "Singapore",    country: "Singapore",    lat:   1.3521, lon: 103.8198, radius:  40000 },
    { name: "Dubai",        country: "UAE",          lat:  25.2048, lon:  55.2708, radius:  80000 },
    { name: "New York",     country: "USA",          lat:  40.7128, lon: -74.0060, radius: 150000 },
    { name: "Los Angeles",  country: "USA",          lat:  34.0522, lon:-118.2437, radius: 150000 },
    { name: "Toronto",      country: "Canada",       lat:  43.6532, lon: -79.3832, radius: 120000 },
    { name: "London",       country: "UK",           lat:  51.5074, lon:  -0.1278, radius: 100000 },
    { name: "Paris",        country: "France",       lat:  48.8566, lon:   2.3522, radius: 100000 },
    { name: "Berlin",       country: "Germany",      lat:  52.5200, lon:  13.4050, radius: 100000 },
    { name: "Sydney",       country: "Australia",    lat: -33.8688, lon: 151.2093, radius: 100000 },
    { name: "São Paulo",    country: "Brazil",       lat: -23.5505, lon: -46.6333, radius: 200000 },
  ];

  // ── Geographic state — single source of truth ─────────────────────────────
  const _state = { scale: "planet", continent: null, country: null, city: null };

  window.pcsGeoState = {
    get scale()     { return _state.scale; },
    get continent() { return _state.continent; },
    get country()   { return _state.country; },
    get city()      { return _state.city; },
    set(patch) {
      Object.assign(_state, patch);
      window.dispatchEvent(new CustomEvent("pcs:geographic-context", {
        detail: { scale: _state.scale, continent: _state.continent, country: _state.country, city: _state.city },
        bubbles: false,
      }));
      _persistUrlState();
    },
  };

  // ── URL state persistence ─────────────────────────────────────────────────
  function _persistUrlState() {
    try {
      const params = new URLSearchParams(window.location.search);
      params.set("scale", _state.scale);
      if (_state.continent) params.set("region", _state.continent); else params.delete("region");
      if (_state.country)   params.set("country", _state.country);  else params.delete("country");
      if (_state.city)      params.set("city", _state.city);        else params.delete("city");
      history.replaceState(null, "", "?" + params.toString());
    } catch (_) {}
  }

  // ── DOM refs ──────────────────────────────────────────────────────────────
  const geoControls = document.getElementById("pcs-geographic-controls");
  const scaleButtons = document.querySelectorAll("[data-observatory-mode]");

  if (!geoControls) return; // guard: HTML not ready

  // ── Breadcrumb builder ────────────────────────────────────────────────────
  function _buildBreadcrumb() {
    const crumbs = [{ label: "Earth", action: () => activatePlanetMode(true) }];
    if (_state.continent) {
      const c = window.PCS_GEO?.CONTINENTS[_state.continent];
      if (c) crumbs.push({ label: c.name, action: () => activateContinentMode(true) });
    }
    if (_state.country) {
      const meta = window.PCS_GEO?.COUNTRY_META[_state.country];
      const name = meta ? _countryDisplayName(_state.country) : _state.country;
      crumbs.push({ label: name, action: () => activateCountryMode(true) });
    }
    if (_state.city) {
      crumbs.push({ label: _state.city, action: null });
    }

    const nav = document.createElement("nav");
    nav.className = "geo-breadcrumb";
    nav.setAttribute("aria-label", "Geographic scale breadcrumb");

    crumbs.forEach((crumb, i) => {
      if (i > 0) {
        const sep = document.createElement("span");
        sep.setAttribute("aria-hidden", "true");
        sep.textContent = "›";
        nav.append(sep);
      }
      if (crumb.action && i < crumbs.length - 1) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "geo-breadcrumb-btn";
        btn.textContent = crumb.label;
        btn.addEventListener("click", crumb.action);
        nav.append(btn);
      } else {
        const span = document.createElement("span");
        span.className = "geo-breadcrumb-current";
        span.textContent = crumb.label;
        nav.append(span);
      }
    });
    return nav;
  }

  function _countryDisplayName(id) {
    const LABELS = {
      taiwan: "Taiwan", japan: "Japan", korea: "South Korea", china: "China",
      singapore: "Singapore", dubai: "UAE", usa: "United States", canada: "Canada", uk: "United Kingdom",
    };
    return LABELS[id] || id;
  }

  function _setScaleButtonActive(mode) {
    scaleButtons.forEach((btn) => {
      const active = btn.dataset.observatoryMode === mode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  // ── PLANET MODE ──────────────────────────────────────────────────────────
  function activatePlanetMode(fromBreadcrumb) {
    _setScaleButtonActive("planet");
    window.pcsGeoState.set({ scale: "planet", continent: null, country: null, city: null });
    window._pcsGeoRuntime?.setPlanet?.();
    geoControls.innerHTML = "";
  }

  // ── CONTINENT MODE ────────────────────────────────────────────────────────
  function activateContinentMode(fromBreadcrumb) {
    _setScaleButtonActive("continent");
    window.pcsGeoState.set({ scale: "continent", country: null, city: null });
    geoControls.innerHTML = "";

    const continents = window.PCS_GEO?.CONTINENTS;
    if (!continents) {
      geoControls.appendChild(_buildBreadcrumb());
      return;
    }

    geoControls.appendChild(_buildBreadcrumb());

    const picker = document.createElement("div");
    picker.className = "continent-picker";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "Select continent");

    Object.values(continents).forEach((c) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "geo-continent-btn";
      if (_state.continent === c.id) btn.classList.add("is-active");
      btn.textContent = c.name;
      btn.dataset.continent = c.id;
      btn.addEventListener("click", () => _selectContinent(c.id));
      picker.append(btn);
    });

    geoControls.append(picker);
  }

  function _selectContinent(continentId) {
    const c = window.PCS_GEO.CONTINENTS[continentId];
    if (!c) return;
    window.pcsGeoState.set({ scale: "continent", continent: continentId, country: null, city: null });
    window._pcsGeoRuntime?.flyTo?.(c.center.lat, c.center.lon, c.height);
    activateContinentMode(false);
  }

  // ── COUNTRY MODE ──────────────────────────────────────────────────────────
  function activateCountryMode(fromBreadcrumb) {
    _setScaleButtonActive("country");
    window.pcsGeoState.set({ scale: "country", city: null });
    geoControls.innerHTML = "";
    geoControls.appendChild(_buildBreadcrumb());

    const wrapper = document.createElement("div");
    wrapper.className = "country-picker";

    const input = document.createElement("input");
    input.type = "search";
    input.className = "geo-search-input";
    input.placeholder = "Search country…";
    input.setAttribute("aria-label", "Search country");
    input.setAttribute("autocomplete", "off");

    const list = document.createElement("ul");
    list.className = "geo-results-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "Country results");

    const countries = _buildCountryList();
    _renderCountryResults(list, countries, input.value);

    input.addEventListener("input", () => _renderCountryResults(list, countries, input.value));

    wrapper.append(input, list);
    geoControls.append(wrapper);
    input.focus();
  }

  function _buildCountryList() {
    const meta = window.PCS_GEO?.COUNTRY_META || {};
    return Object.keys(meta).map((id) => ({
      id,
      name: _countryDisplayName(id),
      iso2: meta[id].iso2,
      iso3: meta[id].iso3,
      continent: meta[id].continent,
    }));
  }

  function _renderCountryResults(list, countries, query) {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? countries.filter(c =>
          c.name.toLowerCase().includes(q) ||
          c.iso2.toLowerCase().includes(q) ||
          c.iso3.toLowerCase().includes(q)
        )
      : countries;

    list.innerHTML = "";
    if (!filtered.length) {
      const empty = document.createElement("li");
      empty.className = "city-result-empty";
      empty.textContent = "No countries found.";
      list.append(empty);
      return;
    }
    filtered.forEach((c) => {
      const li = document.createElement("li");
      li.className = "country-result-item";
      li.setAttribute("role", "option");
      li.setAttribute("tabindex", "0");
      li.innerHTML = `${c.name} <small>${c.iso2} · ${c.iso3}</small>`;
      const select = () => _selectCountry(c.id);
      li.addEventListener("click", select);
      li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") select(); });
      list.append(li);
    });
  }

  function _selectCountry(countryId) {
    const meta = window.PCS_GEO?.COUNTRY_META[countryId];
    if (!meta) return;
    window.pcsGeoState.set({ scale: "country", continent: meta.continent, country: countryId, city: null });
    const ok = window._pcsGeoRuntime?.setCountry?.(countryId);
    if (!ok) {
      // No exact regionConfig match — fly to bounding box center
      const b = meta.bounds;
      const lat = (b.n + b.s) / 2;
      const lon = (b.e + b.w) / 2;
      const span = Math.max(b.n - b.s, Math.abs(b.e - b.w));
      const height = Math.min(Math.max(span * 60000, 500000), 8000000);
      window._pcsGeoRuntime?.flyTo?.(lat, lon, height);
    }
    activateCountryMode(false);
  }

  // ── CITY MODE ─────────────────────────────────────────────────────────────
  let _cityAbortCtrl = null;
  let _cityDebounceTimer = null;

  function activateCityMode(fromBreadcrumb) {
    _setScaleButtonActive("city");
    window.pcsGeoState.set({ scale: "city" });
    geoControls.innerHTML = "";
    geoControls.appendChild(_buildBreadcrumb());

    const wrapper = document.createElement("div");
    wrapper.className = "city-picker";

    const input = document.createElement("input");
    input.type = "search";
    input.className = "geo-search-input";
    input.placeholder = "Search city…";
    input.setAttribute("aria-label", "Search city");
    input.setAttribute("autocomplete", "off");

    const list = document.createElement("ul");
    list.className = "geo-results-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", "City results");

    _renderCityFallback(list, "");

    input.addEventListener("input", () => {
      clearTimeout(_cityDebounceTimer);
      const q = input.value.trim();
      if (!q) { _renderCityFallback(list, ""); return; }
      _cityDebounceTimer = setTimeout(() => _nominatimSearch(q, list), 350);
    });

    const locateBtn = document.createElement("button");
    locateBtn.type = "button";
    locateBtn.className = "geo-locate-btn";
    locateBtn.textContent = "⊙ Use my location";
    locateBtn.addEventListener("click", _locateUser);

    wrapper.append(input, list, locateBtn);
    geoControls.append(wrapper);
    input.focus();
  }

  function _renderCityFallback(list, query) {
    const q = query.toLowerCase();
    const items = q
      ? CITY_FALLBACK.filter(c => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q))
      : CITY_FALLBACK;
    list.innerHTML = "";
    items.forEach(c => _appendCityItem(list, c.name, c.country, c.lat, c.lon, c.radius));
  }

  async function _nominatimSearch(query, list) {
    if (_cityAbortCtrl) _cityAbortCtrl.abort();
    _cityAbortCtrl = new AbortController();

    list.innerHTML = "";
    const loading = document.createElement("li");
    loading.className = "city-result-loading";
    loading.textContent = "Searching…";
    list.append(loading);

    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&featuretype=city`;
      const resp = await fetch(url, {
        signal: _cityAbortCtrl.signal,
        headers: { "Accept-Language": "en" },
      });
      if (!resp.ok) throw new Error("Nominatim error");
      const results = await resp.json();
      list.innerHTML = "";
      if (!results.length) {
        _renderCityFallback(list, query);
        return;
      }
      results.forEach(r => {
        const lat = parseFloat(r.lat);
        const lon = parseFloat(r.lon);
        const name = r.display_name.split(",")[0].trim();
        const country = r.display_name.split(",").slice(-1)[0].trim();
        _appendCityItem(list, name, country, lat, lon, 80000);
      });
    } catch (err) {
      if (err.name === "AbortError") return;
      list.innerHTML = "";
      _renderCityFallback(list, query);
    }
  }

  function _appendCityItem(list, name, country, lat, lon, radius) {
    const li = document.createElement("li");
    li.className = "city-item city-result-item";
    li.setAttribute("role", "option");
    li.setAttribute("tabindex", "0");
    li.innerHTML = `${name} <small>${country}</small>`;
    const select = () => _selectCity(name, lat, lon, radius);
    li.addEventListener("click", select);
    li.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") select(); });
    list.append(li);
  }

  function _selectCity(name, lat, lon, radius) {
    const height = Math.min(Math.max(radius * 3, 80000), 2000000);
    window.pcsGeoState.set({ scale: "city", city: name });
    window._pcsGeoRuntime?.flyTo?.(lat, lon, height);
    activateCityMode(false);
  }

  function _locateUser() {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        window.pcsGeoState.set({ scale: "city", city: "Current Location" });
        window._pcsGeoRuntime?.flyTo?.(lat, lon, 150000);
        activateCityMode(false);
      },
      () => {}
    );
  }

  // ── SATELLITE VIEW MODE ───────────────────────────────────────────────────
  function activateSatelliteMode() {
    _setScaleButtonActive("satellite-view");
    window.pcsGeoState.set({ scale: "satellite-view" });
    geoControls.innerHTML = "";
    geoControls.appendChild(_buildBreadcrumb());

    const sources = window.PCS_GEO?.SATELLITE_SOURCES || [];

    const heading = document.createElement("p");
    heading.className = "satellite-picker-heading";
    heading.textContent = "Earth-Observation Satellite Sources";

    const note = document.createElement("p");
    note.className = "satellite-picker-note";
    note.textContent = "Distinct from Solar System natural satellites. These are orbital Earth-observation instruments.";

    const container = document.createElement("div");
    container.className = "satellite-picker";

    sources.forEach(src => {
      const row = document.createElement("div");
      row.className = "satellite-source-row";
      row.dataset.satelliteId = src.id;

      const label = document.createElement("span");
      label.className = "satellite-source-label";
      label.textContent = src.label;

      const product = document.createElement("span");
      product.className = "satellite-source-product";
      product.textContent = `${src.product} — ${src.agency}`;

      const status = document.createElement("span");
      status.className = "satellite-source-status";
      status.textContent = src.status;

      row.append(label, product, status);
      container.append(row);
    });

    const disclaimer = document.createElement("p");
    disclaimer.className = "satellite-picker-disclaimer";
    disclaimer.textContent =
      "Visualization not yet available. Data connections are established; tile renderers are pending integration.";

    geoControls.append(heading, note, container, disclaimer);
  }

  // ── Mode dispatch ─────────────────────────────────────────────────────────
  function _activateMode(mode) {
    switch (mode) {
      case "planet":         activatePlanetMode(false);    break;
      case "continent":      activateContinentMode(false); break;
      case "country":        activateCountryMode(false);   break;
      case "city":           activateCityMode(false);      break;
      case "satellite-view": activateSatelliteMode();      break;
    }
  }

  // ── Attach to scale buttons ───────────────────────────────────────────────
  const scaleControls = document.getElementById("monitoring-scale-controls");
  if (scaleControls) {
    scaleControls.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-observatory-mode]");
      if (!btn) return;
      const mode = btn.dataset.observatoryMode;
      // Only intercept Earth-scale modes
      if (!["planet", "continent", "country", "city", "satellite-view"].includes(mode)) return;
      // Only fire when Earth is the active celestial body
      const runtime = window._pcsGeoRuntime;
      if (runtime && typeof runtime.isEarth === "function" && !runtime.isEarth()) return;
      _activateMode(mode);
    });
  }

  // ── Restore URL state on load ─────────────────────────────────────────────
  (function _restoreFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const scale = params.get("scale");
      if (!scale || !["planet","continent","country","city","satellite-view"].includes(scale)) return;
      const region    = params.get("region")  || null;
      const country   = params.get("country") || null;
      const city      = params.get("city")    || null;
      Object.assign(_state, { scale, continent: region, country, city });
    } catch (_) {}
  })();

  // Expose mode activators for tests
  window._pcsScaleController = {
    activatePlanetMode,
    activateContinentMode,
    activateCountryMode,
    activateCityMode,
    activateSatelliteMode,
    CITY_FALLBACK,
  };
})();
