/**
 * pcs-geographic-registry.js
 * Centralized geographic metadata for PCS Observatory Scale Controller.
 * Sets window.PCS_GEO — loaded before pcs-scale-controller.js.
 */
(function () {
  "use strict";

  /** 7 continents with camera center and approximate bounding boxes */
  const CONTINENTS = Object.freeze({
    africa:        { id: "africa",        name: "Africa",        center: { lat: -8.78,  lon:  34.5  }, height: 8e6,  bounds: { n:  37.4, s: -34.8, e:  51.4, w: -17.5 } },
    asia:          { id: "asia",          name: "Asia",          center: { lat:  34.0,  lon: 100.0  }, height: 9e6,  bounds: { n:  77.7, s: -10.3, e: 168.9, w:  26.0 } },
    europe:        { id: "europe",        name: "Europe",        center: { lat:  54.0,  lon:  15.0  }, height: 5e6,  bounds: { n:  71.2, s:  35.9, e:  40.2, w: -24.5 } },
    north_america: { id: "north_america", name: "North America", center: { lat:  48.0,  lon: -100.0 }, height: 8e6,  bounds: { n:  83.6, s:   7.2, e: -52.6, w:-168.5 } },
    south_america: { id: "south_america", name: "South America", center: { lat: -15.0,  lon: -60.0  }, height: 7e6,  bounds: { n:  12.5, s: -55.9, e: -34.8, w: -81.4 } },
    oceania:       { id: "oceania",       name: "Oceania",       center: { lat: -25.0,  lon: 135.0  }, height: 7e6,  bounds: { n:  21.3, s: -47.3, e: 180.0, w: 112.9 } },
    antarctica:    { id: "antarctica",    name: "Antarctica",    center: { lat: -82.0,  lon:   0.0  }, height: 5e6,  bounds: { n: -60.0, s: -90.0, e: 180.0, w:-180.0 } },
  });

  /**
   * Country metadata keyed by existing regionConfig keys in app.js.
   * Adds ISO codes, continent membership, and bounding boxes.
   * Keys must match app.js regionConfig keys exactly.
   */
  const COUNTRY_META = Object.freeze({
    taiwan:    { iso2: "TW", iso3: "TWN", continent: "asia",          bounds: { n:  25.3, s:  21.9, e: 122.0, w: 119.9 } },
    japan:     { iso2: "JP", iso3: "JPN", continent: "asia",          bounds: { n:  45.5, s:  24.2, e: 145.8, w: 122.9 } },
    korea:     { iso2: "KR", iso3: "KOR", continent: "asia",          bounds: { n:  38.6, s:  33.1, e: 129.6, w: 124.6 } },
    china:     { iso2: "CN", iso3: "CHN", continent: "asia",          bounds: { n:  53.6, s:  18.2, e: 134.8, w:  73.6 } },
    singapore: { iso2: "SG", iso3: "SGP", continent: "asia",          bounds: { n:   1.5, s:   1.2, e: 104.1, w: 103.6 } },
    dubai:     { iso2: "AE", iso3: "ARE", continent: "asia",          bounds: { n:  26.1, s:  22.6, e:  56.4, w:  51.6 } },
    usa:       { iso2: "US", iso3: "USA", continent: "north_america",  bounds: { n:  71.5, s:  18.9, e: -66.9, w:-179.2 } },
    canada:    { iso2: "CA", iso3: "CAN", continent: "north_america",  bounds: { n:  83.1, s:  41.7, e: -52.6, w:-141.0 } },
    uk:        { iso2: "GB", iso3: "GBR", continent: "europe",        bounds: { n:  60.9, s:  49.9, e:   1.8, w:  -8.6 } },
  });

  /** Offline city search fallback. Bounds are deliberately city-scale. */
  const FALLBACK_CITIES = Object.freeze([
    { id: "taipei", name: "Taipei", country: "Taiwan", countryId: "taiwan", lat: 25.0330, lon: 121.5654, bounds: { n: 25.210, s: 24.790, e: 121.730, w: 121.430 }, radiusKm: 25 },
    { id: "tokyo", name: "Tokyo", country: "Japan", countryId: "japan", lat: 35.6762, lon: 139.6503, bounds: { n: 35.898, s: 35.528, e: 139.922, w: 139.562 }, radiusKm: 30 },
    { id: "seoul", name: "Seoul", country: "South Korea", countryId: "korea", lat: 37.5665, lon: 126.9780, bounds: { n: 37.701, s: 37.428, e: 127.183, w: 126.764 }, radiusKm: 25 },
    { id: "singapore-city", name: "Singapore", country: "Singapore", countryId: "singapore", lat: 1.3521, lon: 103.8198, bounds: { n: 1.470, s: 1.240, e: 104.030, w: 103.610 }, radiusKm: 25 },
    { id: "london", name: "London", country: "United Kingdom", countryId: "uk", lat: 51.5074, lon: -0.1278, bounds: { n: 51.691, s: 51.286, e: 0.334, w: -0.510 }, radiusKm: 30 },
    { id: "new-york", name: "New York", country: "United States", countryId: "usa", lat: 40.7128, lon: -74.0060, bounds: { n: 40.917, s: 40.477, e: -73.700, w: -74.259 }, radiusKm: 30 },
    { id: "toronto", name: "Toronto", country: "Canada", countryId: "canada", lat: 43.6532, lon: -79.3832, bounds: { n: 43.855, s: 43.581, e: -79.116, w: -79.639 }, radiusKm: 25 },
    { id: "dubai-city", name: "Dubai", country: "United Arab Emirates", countryId: "dubai", lat: 25.2048, lon: 55.2708, bounds: { n: 25.358, s: 24.792, e: 55.565, w: 54.890 }, radiusKm: 35 },
  ]);

  /**
   * Satellite sources actually connected in app.js layer registry.
   * Audited from the LAYER_CONFIG in app.js (sentinel-*, marine-*).
   * hasRenderer: false = data connected but no tile renderer configured yet.
   */
  const SATELLITE_SOURCES = Object.freeze([
    {
      id: "sentinel-true-color",
      label: "Sentinel-2 True Color",
      product: "True Colour composite (L2A)",
      agency: "ESA / Copernicus",
      status: "DATA CONNECTED — VISUALIZATION NOT AVAILABLE",
      hasRenderer: false,
    },
    {
      id: "sentinel-ndvi",
      label: "Sentinel-2 NDVI",
      product: "Normalized Difference Vegetation Index",
      agency: "ESA / Copernicus",
      status: "DATA CONNECTED — VISUALIZATION NOT AVAILABLE",
      hasRenderer: false,
    },
    {
      id: "sentinel-no2",
      label: "Sentinel-5P NO₂",
      product: "Tropospheric Nitrogen Dioxide Column",
      agency: "ESA / Copernicus",
      status: "DATA CONNECTED — VISUALIZATION NOT AVAILABLE",
      hasRenderer: false,
    },
    {
      id: "marine-sst",
      label: "Copernicus Marine SST",
      product: "Sea Surface Temperature",
      agency: "CMEMS / Copernicus Marine",
      status: "DATA CONNECTED — VISUALIZATION NOT AVAILABLE",
      hasRenderer: false,
    },
    {
      id: "marine-sea-level",
      label: "Copernicus Marine Sea Level Anomaly",
      product: "Sea Level Anomaly (SLA)",
      agency: "CMEMS / Copernicus Marine",
      status: "DATA CONNECTED — VISUALIZATION NOT AVAILABLE",
      hasRenderer: false,
    },
  ]);

  window.PCS_GEO = Object.freeze({ CONTINENTS, COUNTRY_META, FALLBACK_CITIES, SATELLITE_SOURCES });
})();
