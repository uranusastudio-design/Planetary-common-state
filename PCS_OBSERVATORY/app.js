const GLOBAL_STATE_SOURCE = "../PCS_ENGINE/output/latest_state.json";
const REFRESH_INTERVAL_MS = 10000;
const MOON_LIGHTING_REFRESH_INTERVAL_MS = 20 * 60 * 1000;
const VISITOR_STATS_REFRESH_INTERVAL_MS = 30 * 1000;
const VISITOR_LOCATIONS_REFRESH_INTERVAL_MS = 60 * 1000;
const VISITOR_ANALYTICS_REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const REGION_STORAGE_KEY = "pcs_observatory_region";
const VISITOR_SESSION_STORAGE_KEY = "pcs_visitor_session_id";
const OBSERVATION_HEAT_STORAGE_KEY = "pcs_observation_heat_enabled";
const NETWORK_CONNECTIONS_STORAGE_KEY = "pcs_network_connections_enabled";
const IS_LOCAL_DEVELOPMENT = ["localhost", "127.0.0.1"].includes(window.location.hostname);
const MARKER_DEBUG_ENABLED = IS_LOCAL_DEVELOPMENT && new URLSearchParams(window.location.search).get("markerDebug") === "1";
const geographicMarkers = window.PCSGeographicMarkers;
if (!geographicMarkers) throw new Error("PCS geographic marker pipeline failed to load.");
const historyReplayRuntime = window.PCSHistoryReplayRuntime;
if (!historyReplayRuntime) throw new Error("PCS history replay runtime failed to load.");
geographicMarkers.setDebugEnabled(MARKER_DEBUG_ENABLED);
// The Observatory is normally served by a static localhost server. Use the
// production Worker unless a developer explicitly starts a local Worker and
// opts in with ?backend=local.
const USE_LOCAL_BACKEND = IS_LOCAL_DEVELOPMENT && new URLSearchParams(window.location.search).get("backend") === "local";
const WEATHER_PROXY_BASE = USE_LOCAL_BACKEND
  ? "http://127.0.0.1:8787"
  : "https://pcs-backend.uranusastudio.workers.dev";
const ASTRONOMY_PROXY_BASE = WEATHER_PROXY_BASE;
const VISITOR_API_BASE = WEATHER_PROXY_BASE;
const LUNAR_IMAGERY_CONFIG = Object.freeze({
  // The official USGS WMS permits cross-origin image retrieval. Keep this
  // rendering path direct so a Worker outage cannot replace available LROC
  // global imagery with a non-scientific preview sphere.
  url: "https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/earth/moon_simp_cyl.map&SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=LROC_WAC&STYLES=&SRS=EPSG:4326&BBOX=0,-90,360,90&WIDTH=1024&HEIGHT=512&FORMAT=image/png",
  source: "NASA/ASU LROC via USGS Astrogeology",
  product: "LROC WAC Global Mosaic (LOLA-controlled), WMS layer LROC_WAC",
  mosaicDate: "Not published by the WMS service",
  attribution: "ASU/NASA via USGS Astrogeology",
  serviceUrl: "https://planetarymaps.usgs.gov/cgi-bin/mapserv?map=/maps/earth/moon_simp_cyl.map",
  // The same kind of LROC mosaic at four times the width, served with the page. Tried first; the
  // two paths above and below it stay as they were.
  packagedMap: { path: "./assets/planetary-maps/moon-lroc-wac-4096.jpg", product: "LROC WAC Global Morphologic Map 100m, 4096 × 2048" },
});
let moonPackagedMapFailed = false;
// Sharper maps served with the page, tried before the Worker. Provenance and SHA-256 of each file:
// assets/planetary-maps/manifest.json. Relief is light computed on measured heights, not an observation.
const hubbleMap = (date) => ({
  source: "NASA / ESA Hubble Space Telescope, MAST", mission: "Hubble OPAL", instrument: "WFC3 / UVIS", product_type: "global cloud map",
  projection: "equirectangular", observed_at: date, status_label: "Hubble global cloud map",
  attribution: "NASA, ESA, Hubble OPAL program (A. Simon, NASA GSFC)",
});
const PACKAGED_PLANET_MAPS = Object.freeze({
  mercury: { path: "./assets/planetary-maps/mercury-messenger-loi-relief-4096.jpg", resolution: "4096 × 2048", product: "Mercury MESSENGER MDIS Basemap LOI Global Mosaic 166m, with relief shaded from the MESSENGER global DEM (heights ×5)" },
  venus: { path: "./assets/planetary-maps/venus-magellan-c3-mdir-relief-4096.jpg", resolution: "4096 × 2048", product: "Venus Magellan C3-MDIR Colorized Topographic Mosaic 6600m, with relief shaded from Magellan topography (heights ×12)" },
  mars: { path: "./assets/planetary-maps/mars-viking-mola-relief-4096.jpg", resolution: "4096 × 2048", product: "Mars Viking MDIM 2.1 colorized global mosaic, with relief shaded from MOLA/HRSC heights (heights ×6)" },
  // The giants have no ground: these are the cloud tops as Hubble saw them on the dates given, not a live view.
  jupiter: { path: "./assets/planetary-maps/jupiter-hubble-opal-2025-3600.jpg", resolution: "3600 × 1800", product: "Jupiter global map, Hubble OPAL Cycle 32 (F631N, F502N, F395N)", about: hubbleMap("2025-12-11") },
  saturn: { path: "./assets/planetary-maps/saturn-hubble-opal-2026-1800.jpg", resolution: "1800 × 900", product: "Saturn global map, Hubble OPAL Cycle 33 (F631N, F502N, F395N); the band behind the rings and the far north are filled in, not seen", about: hubbleMap("2026-09-14"), viewLatitude: -18 },
  uranus: { path: "./assets/planetary-maps/uranus-hubble-opal-2025-720.jpg", resolution: "720 × 360", product: "Uranus global map, Hubble OPAL Cycle 33 (F657N, F547M, F467M); the southern half is turned away from Earth and is one plain color", about: hubbleMap("2025-10-23"), viewLatitude: 35 },
  neptune: { path: "./assets/planetary-maps/neptune-hubble-opal-2026-720.jpg", resolution: "720 × 360", product: "Neptune global map, Hubble OPAL Cycle 33 (F657N, F547M, F467M); the far north is turned away from Earth and is one plain color", about: hubbleMap("2026-08-31"), viewLatitude: -20 },
});
const packagedPlanetMapFailures = new Set();
const packagedGlobeOf = (id) => (packagedPlanetMapFailures.has(id) ? null : PACKAGED_PLANET_MAPS[id] || null);
const PLANET_IMAGERY_CONFIG = Object.freeze({
  mercury: { id: "mercury", displayName: "Mercury", packagedMap: true, radius: 2439700, sourceAgency: "NASA / USGS Astrogeology", mission: "MESSENGER", instrument: "MDIS", productName: "Mercury MESSENGER MDIS Global Mosaic 250m", productType: "mission-derived global surface mosaic", textureType: "image/jpeg", projection: "equirectangular", renderMode: "globe-texture", attribution: "NASA MESSENGER / USGS Astrogeology Science Center", fallbackColor: "#8d8780", pcsAvailability: false, supportsRings: false, statusLabel: "Mission-derived global mosaic", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 1200000, maximumZoomDistance: 50000000, lighting: false, atmosphereVisibility: false, axialOrientation: 0 },
  venus: { id: "venus", displayName: "Venus", packagedMap: true, radius: 6051800, sourceAgency: "NASA / USGS Astrogeology", mission: "Magellan", instrument: "SAR / GEDR", productName: "Venus Magellan Global C3-MDIR Colorized Topographic Mosaic 6600m", productType: "radar and topography-derived global mosaic", textureType: "image/jpeg", projection: "equirectangular", renderMode: "globe-texture", textureVersion: "venus-mosaic-2", seamBlendColumns: 2, attribution: "NASA Magellan / PDS Geosciences Node / USGS Astrogeology", fallbackColor: "#c89345", pcsAvailability: false, supportsRings: false, statusLabel: "Radar/topography-derived global mosaic", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 1200000, maximumZoomDistance: 50000000, lighting: false, atmosphereVisibility: false, axialOrientation: 177.4 },
  mars: { id: "mars", displayName: "Mars", packagedMap: true, radius: 3389500, sourceAgency: "NASA / USGS Astrogeology", mission: "Viking Orbiter", instrument: "VIS", productName: "Mars Viking Global Color Mosaic 925m", productType: "mission-derived global surface mosaic", textureType: "image/jpeg", projection: "simple_cylindrical", renderMode: "globe-texture", attribution: "NASA Viking Orbiter / USGS Astrogeology Science Center", fallbackColor: "#a84f32", pcsAvailability: false, supportsRings: false, statusLabel: "Mission-derived global mosaic", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 900000, maximumZoomDistance: 50000000, lighting: true, atmosphereVisibility: false, axialOrientation: 25.2 },
  jupiter: { id: "jupiter", displayName: "Jupiter", packagedMap: true, radius: 69911000, sourceAgency: "NASA / JPL Photojournal", mission: "Cassini-Huygens", instrument: "Imaging Science Subsystem", productName: "PIA02873 High Resolution Globe of Jupiter", productType: "atmospheric observation", textureType: "image/jpeg", projection: "observation_disc", renderMode: "observation-disc", attribution: "NASA/JPL/University of Arizona", fallbackColor: "#b58b67", pcsAvailability: false, supportsRings: false, statusLabel: "Observation disc", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 3000000, maximumZoomDistance: 50000000, lighting: false, atmosphereVisibility: false, axialOrientation: 3.1, discRadiusRatio: 0.465 },
  saturn: { id: "saturn", displayName: "Saturn", packagedMap: true, radius: 58232000, sourceAgency: "NASA / JPL Photojournal", mission: "Cassini-Huygens", instrument: "ISS Narrow Angle Camera", productName: "PIA05389 Saturn and its Rings", productType: "atmospheric observation", textureType: "image/jpeg", projection: "observation_disc", renderMode: "scientific-preview", attribution: "NASA/JPL/Space Science Institute", fallbackColor: "#cbb77b", pcsAvailability: false, supportsRings: true, statusLabel: "Scientific observation preview", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 3500000, maximumZoomDistance: 50000000, lighting: true, atmosphereVisibility: false, axialOrientation: 26.7, ringInnerRadius: 1.25, ringOuterRadius: 2.25, ringOpacity: 0.34 },
  uranus: { id: "uranus", displayName: "Uranus", packagedMap: true, radius: 25362000, sourceAgency: "NASA / JPL Photojournal", mission: "Voyager 2", instrument: "VG ISS Wide Angle Camera", productName: "PIA00143 Uranus - Final Image", productType: "archival atmospheric observation", textureType: "image/jpeg", projection: "observation_disc", renderMode: "scientific-preview", attribution: "NASA/JPL", fallbackColor: "#78b8c4", pcsAvailability: false, supportsRings: false, statusLabel: "Scientific observation preview", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 3000000, maximumZoomDistance: 50000000, lighting: true, atmosphereVisibility: false, axialOrientation: 97.8 },
  neptune: { id: "neptune", displayName: "Neptune", packagedMap: true, radius: 24622000, sourceAgency: "NASA / JPL Photojournal", mission: "Voyager 2", instrument: "VG ISS Narrow Angle Camera", productName: "PIA00046 Neptune Full Disk", productType: "archival atmospheric observation", textureType: "image/jpeg", projection: "observation_disc", renderMode: "scientific-preview", attribution: "NASA/JPL", fallbackColor: "#4169b1", pcsAvailability: false, supportsRings: false, statusLabel: "Scientific observation preview", fallbackMessage: "imagery unavailable — fallback preview active", minimumZoomDistance: 3000000, maximumZoomDistance: 50000000, lighting: true, atmosphereVisibility: false, axialOrientation: 28.3 },
});
// Exact local copies of fixed official products. Used only when the Worker
// cannot deliver the same product; neither asset is live or generated.
const LOCAL_PLANETARY_ASSET_FALLBACKS = Object.freeze({
  mercury: { path: "./assets/planetary-textures/mercury-messenger-mdis-1024.jpg", resolution: "1024 × 512", sha256: "4a047a09da2374973a27f4478fa1ce2c721e9e670eac8e8fc3711b8fda569d2a" },
  venus: { path: "./assets/planetary-textures/venus-magellan-c3-mdir-1024.jpg", resolution: "1024 × 512", sha256: "d2bb8d1bfa52a5dda75380074d17d1fdc77a94def35c451afc5db0c8f7177e90" },
});
const SOLAR_IMAGE_MODE_LABELS = Object.freeze({
  "hmi-continuum": "HMI Continuum",
  "hmi-magnetogram": "HMI Magnetogram",
  "aia-171": "AIA 171 Å",
  "aia-193": "AIA 193 Å",
  "aia-304": "AIA 304 Å",
  coronagraph: "Coronagraph",
});
const SPACE_WEATHER_UI_THRESHOLDS = { kp: { medium: 4, high: 5 }, solarWindSpeed: { medium: 500, high: 700 }, xrayFlux: { medium: 1e-6, high: 1e-5 } };
const EARTH_SOURCE_REGISTRY = Object.freeze({
  openweather: { name: "OpenWeather", modes: ["live", "key-required"] },
  nasaGibs: { name: "NASA GIBS", modes: ["imagery", "archive"] },
  usgs: { name: "USGS", modes: ["live", "event"] },
  nasaFirms: { name: "NASA FIRMS", modes: ["event", "key-required"] },
  era5: { name: "ERA5", modes: ["archive", "account-required"] },
  copernicus: { name: "Copernicus", modes: ["imagery", "archive", "account-required"] },
});
const PLANET_EPHEMERIS_TARGETS = new Set(["mercury", "venus", "mars", "jupiter", "saturn", "uranus", "neptune"]);
const SATELLITE_REGISTRY = window.PCSSatelliteRegistry?.bodies || Object.freeze({});
const SATELLITE_TARGETS = new Set(Object.keys(SATELLITE_REGISTRY).filter((id) => id !== "moon"));
const WEATHER_TILE_MAX_ZOOM = 8;
const EARTH_IMAGERY_CONFIG = {
  highResolution: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    credit: "Earth imagery: Esri, Maxar, Earthstar Geographics, and contributors",
    maximumLevel: 19,
  },
  fallback: { assetPath: "Assets/Textures/NaturalEarthII" },
};
// Copernicus Marine and the Sentinel tile proxy each fail an occasional tile
// that loads fine moments later. A tile is retried, then skipped; only this
// many skipped tiles in one activation means the service is really down.
const TRANSIENT_TILE_FAILURE_LIMIT = 8;
// OpenWeather paints its tiles at most about half opaque (temperature at 30%),
// so these layers were close to invisible. timeLabel says what the time on a
// card is: only a real observation time may be called "observed".
const WEATHER_LAYER_CONFIG = {
  clouds: { id: "clouds", capabilityId: "clouds", kind: "weather", label: "Clouds", path: "clouds", provider: "OpenWeather", timeLabel: "tile updated", alphaGain: 2, opacity: 0.5, order: 10, legend: ["Clear", "Cloud cover", "Dense cloud"] },
  rain: { id: "rain", capabilityId: "rain", kind: "weather", label: "Rain", path: "rain", provider: "OpenWeather", timeLabel: "tile updated", alphaGain: 2, opacity: 0.6, order: 20, legend: ["Light", "Moderate", "Heavy"] },
  temp: { id: "temp", capabilityId: "temperature", kind: "weather", label: "Temperature", path: "temperature", provider: "OpenWeather", timeLabel: "tile updated", alphaGain: 3, opacity: 0.6, order: 30, legend: ["Cold", "Temperate", "Hot"] },
  wind: { id: "wind", capabilityId: "wind", kind: "weather", label: "Wind", path: "wind", provider: "OpenWeather", timeLabel: "tile updated", alphaGain: 2, opacity: 0.6, order: 40, legend: ["Low", "Moderate", "High"] },
  "sentinel-true-color": { id: "sentinel-true-color", capabilityId: "sentinel-2-true-color", kind: "external_raster", label: "Sentinel-2 True Color", path: "true_color", provider: "Copernicus Data Space", timeLabel: "30-day mosaic · newest scene over Taiwan", opacity: 0.85, order: 45, minimumLevel: 7, maximumLevel: 10, legend: ["OBSERVED REMOTE SENSING", "Sentinel-2 L2A"] },
  "sentinel-ndvi": { id: "sentinel-ndvi", capabilityId: "sentinel-2-ndvi", kind: "external_raster", label: "Sentinel-2 NDVI", path: "ndvi", provider: "Copernicus Data Space", timeLabel: "30-day mosaic · newest scene over Taiwan", opacity: 0.75, order: 46, minimumLevel: 7, maximumLevel: 10, legend: ["LOW VEGETATION", "HIGH VEGETATION", "DERIVED FROM SENTINEL-2"] },
  "sentinel-no2": { id: "sentinel-no2", capabilityId: "sentinel-5p-no2", kind: "external_raster", label: "Sentinel-5P NO₂", path: "no2", provider: "Copernicus Data Space", timeLabel: "2-day composite · newest scene over Taiwan", tileQuery: "?composite=orbit-1", opacity: 0.7, order: 47, maximumLevel: 8, legend: ["LOW NO₂", "HIGH NO₂", "OBSERVED REMOTE SENSING"] },
  "marine-sst": { id: "marine-sst", capabilityId: "marine-sst", datasetId: "marine-sst", kind: "marine_wmts", label: "Copernicus Marine SST", provider: "Copernicus Marine Service", timeLabel: "analysis valid", opacity: 0.7, order: 48, maximumLevel: 8, legend: ["LOW SST", "HIGH SST", "FORECAST"] },
  "marine-sea-level": { id: "marine-sea-level", capabilityId: "marine-sea-level", datasetId: "marine-sea-level", kind: "marine_wmts", label: "Copernicus Marine Sea Level Anomaly", provider: "Copernicus Marine Service", timeLabel: "reanalysis valid", opacity: 0.7, order: 49, maximumLevel: 8, legend: ["LOW SLA", "HIGH SLA", "REANALYSIS"] },
  "population-baseline": { id: "population-baseline", capabilityId: "population-baseline", kind: "population_raster", provider: "WorldPop", label: "POPULATION BASELINE", opacity: 0.72, order: 50, maximumLevel: 7, legend: ["Estimated resident population distribution", "SPARSE → DENSE", "Visual scale: LOG", "Reference year: 2025", "Dataset: WorldPop Global2 Population Counts", "Data class: MODELLED POPULATION ESTIMATE"] },
  "owid-population": { id: "owid-population", capabilityId: "owid-population", kind: "owid_choropleth", slug: "population", label: "Population", metricLabel: "Population", provider: "Our World in Data", baseUrl: WEATHER_PROXY_BASE, opacity: 0.78, order: 51, availableStatus: "AVAILABLE", legend: ["Low → High", "Scale: LOG", "Year: LATEST", "Unit: metadata", "Source: Our World in Data", "PCS validation: PENDING_VALIDATION"] },
};

const regionConfig = {
  global: {
    id: "global",
    displayName: "Global",
    lat: 20,
    lon: 120,
    altitude: 30000000,
  },
  japan: {
    id: "japan",
    displayName: "Japan",
    lat: 36.2048,
    lon: 138.2529,
    altitude: 6000000,
  },
  taiwan: {
    id: "taiwan",
    displayName: "Taiwan",
    lat: 23.6978,
    lon: 120.9605,
    altitude: 2500000,
  },
  korea: {
    id: "korea",
    displayName: "Korea",
    lat: 36.5,
    lon: 127.8,
    altitude: 3500000,
  },
  canada: {
    id: "canada",
    displayName: "Canada",
    lat: 56.1304,
    lon: -106.3468,
    altitude: 9000000,
  },
  uk: {
    id: "uk",
    displayName: "United Kingdom",
    lat: 55.3781,
    lon: -3.436,
    altitude: 3500000,
  },
  usa: {
    id: "usa",
    displayName: "United States",
    lat: 37.0902,
    lon: -95.7129,
    altitude: 8000000,
  },
  china: {
    id: "china",
    displayName: "China",
    lat: 35.8617,
    lon: 104.1954,
    altitude: 8000000,
  },
  singapore: {
    id: "singapore",
    displayName: "Singapore",
    lat: 1.3521,
    lon: 103.8198,
    altitude: 1500000,
  },
  dubai: {
    id: "dubai",
    displayName: "Dubai",
    lat: 25.2048,
    lon: 55.2708,
    altitude: 1800000,
  },
};

Object.assign(regionConfig, {
  global: { ...regionConfig.global, group: "COUNTRY", timeZone: "UTC", suggestions: ["global-temperature", "precipitation", "tropical-cyclones", "sea-ice"] },
  taiwan: { ...regionConfig.taiwan, group: "COUNTRY", timeZone: "Asia/Taipei", suggestions: ["regional-earthquakes", "regional-coastal", "precipitation", "tropical-cyclones"] },
  japan: { ...regionConfig.japan, group: "COUNTRY", timeZone: "Asia/Tokyo", suggestions: ["regional-earthquakes", "regional-coastal", "precipitation", "sea-ice"] },
  korea: { ...regionConfig.korea, group: "COUNTRY", timeZone: "Asia/Seoul", suggestions: ["precipitation", "regional-earthquakes"] },
  canada: { ...regionConfig.canada, group: "COUNTRY", timeZone: "America/Toronto", suggestions: ["wildfire", "sea-ice", "ndvi"] },
  uk: { ...regionConfig.uk, group: "COUNTRY", timeZone: "Europe/London", suggestions: ["precipitation", "wind"] },
  usa: { ...regionConfig.usa, group: "COUNTRY", timeZone: "America/Chicago", suggestions: ["regional-earthquakes", "regional-coastal", "tropical-cyclones", "wildfire"] },
  china: { ...regionConfig.china, group: "COUNTRY", timeZone: "Asia/Shanghai", suggestions: ["regional-earthquakes", "precipitation", "global-temperature"] },
  singapore: { ...regionConfig.singapore, group: "COUNTRY", timeZone: "Asia/Singapore", suggestions: ["precipitation", "global-temperature"] },
  dubai: { ...regionConfig.dubai, group: "COUNTRY", timeZone: "Asia/Dubai", suggestions: ["global-temperature", "ndvi"] },
  himalaya: { id: "himalaya", displayName: "Tibetan Plateau & Himalaya", group: "CRITICAL REGION", lat: 30.5, lon: 84, altitude: 5000000, timeZone: "Asia/Kathmandu", suggestions: ["regional-earthquakes", "global-temperature", "ndvi"] },
  iceland_glaciers: { id: "iceland_glaciers", displayName: "Iceland Glaciers", group: "CRITICAL REGION", lat: 64.8, lon: -18.8, altitude: 2300000, timeZone: "Atlantic/Reykjavik", suggestions: ["regional-earthquakes", "sea-ice"] },
  new_zealand_glaciers: { id: "new_zealand_glaciers", displayName: "New Zealand Glaciers", group: "CRITICAL REGION", lat: -43.5, lon: 170.2, altitude: 2600000, timeZone: "Pacific/Auckland", suggestions: ["regional-earthquakes", "sea-ice"] },
  alaska_glaciers: { id: "alaska_glaciers", displayName: "Alaska Glaciers", group: "CRITICAL REGION", lat: 61.2, lon: -149.5, altitude: 4500000, timeZone: "America/Anchorage", suggestions: ["regional-earthquakes", "regional-coastal", "sea-ice"] },
  drylands: { id: "drylands", displayName: "Global Drylands & Desertification", group: "CRITICAL REGION", lat: 23, lon: 15, altitude: 16000000, timeZone: "UTC", suggestions: ["ndvi", "global-temperature"] },
  amazon: { id: "amazon", displayName: "Amazon Basin", group: "CRITICAL REGION", lat: -3.5, lon: -62, altitude: 6500000, timeZone: "America/Manaus", suggestions: ["ndvi", "wildfire", "precipitation"] },
  african_savanna: { id: "african_savanna", displayName: "African Savanna", group: "CRITICAL REGION", lat: -2, lon: 25, altitude: 9500000, timeZone: "Africa/Nairobi", suggestions: ["ndvi", "wildfire", "global-temperature"] },
  niagara: { id: "niagara", displayName: "Niagara Falls", group: "CRITICAL REGION", lat: 43.08, lon: -79.07, altitude: 500000, timeZone: "America/Toronto", suggestions: ["precipitation", "global-temperature"] },
  iguazu: { id: "iguazu", displayName: "Iguazú Falls", group: "CRITICAL REGION", lat: -25.69, lon: -54.44, altitude: 500000, timeZone: "America/Argentina/Cordoba", suggestions: ["precipitation", "ndvi"] },
  victoria_falls: { id: "victoria_falls", displayName: "Victoria Falls", group: "CRITICAL REGION", lat: -17.925, lon: 25.856, altitude: 500000, timeZone: "Africa/Harare", suggestions: ["precipitation", "ndvi"] },
  new_year: { id: "new_year", displayName: "Global New Year Observatory", group: "SEASONAL & CIVILIZATION", lat: 20, lon: 0, altitude: 30000000, timeZone: "UTC", suggestions: ["precipitation", "temp", "wind"] },
  taiwan_festivals: { id: "taiwan_festivals", displayName: "Taiwan Seasonal Observatory", group: "SEASONAL & CIVILIZATION", lat: 23.7, lon: 121, altitude: 2500000, timeZone: "Asia/Taipei", suggestions: ["regional-coastal", "precipitation"] },
  japan_seasons: { id: "japan_seasons", displayName: "Japan Seasonal Observatory", group: "SEASONAL & CIVILIZATION", lat: 36.2, lon: 138.3, altitude: 6000000, timeZone: "Asia/Tokyo", suggestions: ["regional-earthquakes", "precipitation"] },
});

const REGION_GROUPS = ["COUNTRY", "CRITICAL REGION", "SEASONAL & CIVILIZATION"];
const REGIONAL_LAYER_CONFIG = {
  "regional-earthquakes": { id: "regional-earthquakes", kind: "regional_earthquakes", label: "Recent earthquakes", opacity: 0.85, order: 70, color: "#ffb74d", legend: ["M2.5–3.9", "M4.0–5.9", "M6.0+"] },
  "regional-coastal": { id: "regional-coastal", kind: "regional_coastal", label: "Coastal stations", opacity: 0.8, order: 75, color: "#4dd0e1", legend: ["Forecast model available", "Observed / predicted available", "Unavailable / authorization required"] },
};

const celestialTargetConfig = {
  earth: { id: "earth", displayName: "Earth", subtitle: "Living Planet", status: "Active", bodyType: "planet", texture: "ArcGIS World Imagery tiled layer", cameraDestination: [120, 20, 30000000], availableMonitoringScales: ["Planet", "Continent", "Country", "City", "Satellite View"], enabledDataDomains: ["earth-system", "weather", "location"], color: "#1565c0" },
  moon: { id: "moon", displayName: "Moon", subtitle: "Lunar Surface", status: "Scientific imagery", bodyType: "moon", texture: "NASA/USGS LROC WAC global mosaic", cameraDestination: [180, 0, 22000000], availableMonitoringScales: ["Global", "Near Side", "Far Side", "Landing Sites", "Satellite View"], enabledDataDomains: ["imagery", "ephemeris"], color: "#9aa3ad" },
  mars: { id: "mars", displayName: "Mars", subtitle: "The Red Planet", status: "Preview", bodyType: "planet", texture: "Preview color texture — not live scientific imagery", cameraDestination: [0, 10, 26000000], availableMonitoringScales: ["Global", "Region", "Crater", "Landing Sites", "Satellite View"], enabledDataDomains: [], color: "#a84f32" },
  venus: { id: "venus", displayName: "Venus", subtitle: "Radar World", status: "Preview", bodyType: "planet", texture: "Preview color texture — not live scientific imagery", cameraDestination: [0, 0, 26000000], availableMonitoringScales: ["Global", "Region", "Radar Surface"], enabledDataDomains: [], color: "#c89345" },
  jupiter: { id: "jupiter", displayName: "Jupiter", subtitle: "Gas Giant", status: "Preview", bodyType: "gas-giant", texture: "Preview color texture — not live scientific imagery", cameraDestination: [0, 0, 34000000], availableMonitoringScales: ["Global", "Atmosphere", "Great Red Spot"], enabledDataDomains: [], color: "#b58b67" },
  saturn: { id: "saturn", displayName: "Saturn", subtitle: "Ringed Giant", status: "Preview", bodyType: "gas-giant", texture: "Preview color texture — not live scientific imagery", cameraDestination: [0, 0, 34000000], availableMonitoringScales: ["Global", "Atmosphere", "Ring System"], enabledDataDomains: [], color: "#cbb77b" },
  "solar-activity": { id: "solar-activity", displayName: "Solar Activity", subtitle: "Heliophysics", status: "Preview", bodyType: "star", texture: "Preview color texture — not live solar imagery", cameraDestination: [0, 0, 38000000], availableMonitoringScales: ["Photosphere", "Sunspots", "Corona", "Solar Wind"], enabledDataDomains: [], color: "#f6a623" },
  "deep-space": { id: "deep-space", displayName: "Deep Space", subtitle: "Beyond the Solar System", status: "Preview", bodyType: "space", texture: "Cesium star field preview — not a scientific sky survey", cameraDestination: [0, 0, 50000000], availableMonitoringScales: ["Solar System", "Nearby Stars", "Galaxy", "Deep Field"], enabledDataDomains: [], color: "#020712" },
};

Object.assign(celestialTargetConfig, {
  sun: { id: "sun", displayName: "Sun", subtitle: "Heliophysics", status: "Observation", bodyType: "star", renderMode: "observation-disc", texture: "Latest available NASA SDO full-disc observation; procedural-emissive is failure fallback only", cameraDestination: [0, 0, 38000000], availableMonitoringScales: ["Photosphere", "Magnetogram", "AIA 171 Å", "AIA 193 Å", "AIA 304 Å", "Coronagraph"], enabledDataDomains: ["solar-imagery", "space-weather", "ephemeris"], color: "#f6a623" },
  mercury: { id: "mercury", displayName: "Mercury", subtitle: "Inner Planet", status: "Scientific imagery", bodyType: "planet", texture: "MESSENGER mission-derived global mosaic; JPL ephemeris remains separate", cameraDestination: [0, 0, 23000000], availableMonitoringScales: ["Global", "Surface", "Caloris Basin", "Craters", "Magnetic Field", "Missions"], enabledDataDomains: ["imagery", "ephemeris"], color: "#8d8780" },
  venus: { id: "venus", displayName: "Venus", subtitle: "Radar World", status: "Scientific imagery", bodyType: "planet", texture: "Magellan radar-derived surface map; not natural visible-light color", cameraDestination: [0, 0, 26000000], availableMonitoringScales: ["Radar Surface", "Topography", "Atmosphere", "Global", "Missions"], enabledDataDomains: ["imagery", "ephemeris"], color: "#c89345" },
  mars: { id: "mars", displayName: "Mars", subtitle: "The Red Planet", status: "Scientific imagery", bodyType: "planet", texture: "Viking optical global color mosaic", cameraDestination: [0, 10, 26000000], availableMonitoringScales: ["Surface", "Topography", "Olympus Mons", "Valles Marineris", "Polar Regions", "Landing Sites", "Missions"], enabledDataDomains: ["imagery", "ephemeris"], color: "#a84f32" },
  jupiter: { id: "jupiter", displayName: "Jupiter", subtitle: "Gas Giant", status: "Archival imagery", bodyType: "gas-giant", texture: "Cassini atmospheric observation disc; no solid surface", cameraDestination: [0, 0, 34000000], availableMonitoringScales: ["Global Atmosphere", "Great Red Spot", "Cloud Bands", "Polar Cyclones", "Auroras", "Juno Mission"], enabledDataDomains: ["imagery", "ephemeris"], color: "#b58b67" },
  saturn: { id: "saturn", displayName: "Saturn", subtitle: "Ringed Giant", status: "Archival imagery", bodyType: "gas-giant", texture: "Cassini atmospheric observation with separate ring primitive", cameraDestination: [0, 0, 34000000], availableMonitoringScales: ["Global Atmosphere", "Ring System", "North Polar Hexagon", "Cloud Bands", "Auroras", "Cassini Mission"], enabledDataDomains: ["imagery", "ephemeris"], color: "#cbb77b" },
  uranus: { id: "uranus", displayName: "Uranus", subtitle: "Ice Giant", status: "Archival imagery", bodyType: "gas-giant", texture: "Voyager 2 atmospheric observation disc", cameraDestination: [0, 0, 36000000], availableMonitoringScales: ["Global Atmosphere", "Rings", "Axial Tilt", "Clouds", "Auroras", "Voyager 2"], enabledDataDomains: ["imagery", "ephemeris"], color: "#78b8c4" },
  neptune: { id: "neptune", displayName: "Neptune", subtitle: "Ice Giant", status: "Archival imagery", bodyType: "gas-giant", texture: "Voyager 2 processed atmospheric observation disc", cameraDestination: [0, 0, 36000000], availableMonitoringScales: ["Global Atmosphere", "Cloud Systems", "Dark Spots", "Winds", "Rings", "Voyager 2"], enabledDataDomains: ["imagery", "ephemeris"], color: "#4169b1" },
});
delete celestialTargetConfig["solar-activity"];

Object.values(SATELLITE_REGISTRY).forEach((satellite) => {
  if (satellite.id === "moon") return;
  celestialTargetConfig[satellite.id] = {
    id: satellite.id,
    displayName: satellite.name,
    subtitle: `${celestialTargetConfig[satellite.parentBodyId]?.displayName || satellite.parentBodyId} system`,
    status: "Visualization",
    bodyType: "natural-satellite",
    texture: satellite.texture,
    cameraDestination: [0, 0, Math.max(satellite.radiusKm * 1000 * 4.2, 32000)],
    availableMonitoringScales: ["Global", "Surface", "Missions"],
    enabledDataDomains: ["verified-static-metadata"],
    color: satellite.fallbackTexture,
  };
});

const REGION_TRANSLATION_KEYS = {
  global: "global",
  japan: "japan",
  taiwan: "taiwan",
  korea: "korea",
  canada: "canada",
  uk: "united_kingdom",
  usa: "united_states",
  china: "china",
  singapore: "singapore",
  dubai: "dubai",
};

let latestStateSignature = "";
let lastJsonUpdateValue = null;
let nextRefreshAt = Date.now() + REFRESH_INTERVAL_MS;
let cesiumViewer = null;
let activeCelestialTargetId = "earth";
let earthBaseLayer = null;
let earthImageryErrorUnsubscribe = null;
let celestialImageryLayer = null;
let celestialImageryErrorUnsubscribe = null;
let celestialDiscEntity = null;
let celestialSatelliteEntities = [];
let celestialSatellitePrimitives = [];
let satelliteTextureGeneration = 0;
const satelliteTextureCache = new Map();
const satelliteTextureWarnings = new Set();
const MAX_SATELLITE_TEXTURE_CACHE_ENTRIES = 6;
let celestialRingPrimitives = [];
let celestialDataSources = [];
let celestialEventRemovers = [];
let celestialAnimationTimers = [];
let defaultSceneLight = null;
let moonDirectionalLight = null;
let moonLightingActive = false;
let latestMoonEphemeris = null;
let lastMoonLightingTimestamp = null;
let moonLandingSiteEntities = [];
let sunVisualizationActive = false;
let sunVisualizationTextureUrl = null;
let planetImageryRequestController = null;
let planetImageryRequestId = 0;
const planetImageryCache = new Map();
const celestialImageCache = new Map();
const MAX_CELESTIAL_IMAGE_CACHE_ENTRIES = 6;
let earthPcsReference = null;
let moonImageryActive = false;
let moonNumericalActive = false;
let solarImageryActive = false;
let solarNumericalActive = false;
let activeSolarImageMode = "hmi-continuum";
let activeSolarObservationPayload = null;
let visitorDataSource = null;
let visitorHeatDataSource = null;
let visitorNetworkDataSource = null;
let dataConnectionDataSource = null;
let selectedPopulationRecordId = null;
let aviationPrimitiveCollection = null;
let shippingPrimitiveCollection = null;
let maritimePrimitiveCollection = null;
let latestAviationSnapshot = null;
let latestMaritimeSnapshot = null;
let earthRenderContextActive = true;
let earthRenderContextGeneration = 0;
let visitorLocationByEntityId = new Map();
let visitorSessionId = null;
let visitorAnalyticsRange = "24h";
let latestVisitorAnalytics = null;
let latestVisitorAnalyticsAt = 0;
let userLocationEntity = null;
let userAccuracyEntity = null;
let lastUserPosition = null;
let activeRegionId = "global";
let activeRegionalObservation = null;
let regionalObservationGeneration = 0;
let regionalObservationAbortController = null;
let translations = {};
let selectedScientificAnalysisContext = null;
const activeEarthLayers = new Map();
const earthLayerCapabilityMatrix = new Map();
let earthLayerRuntime = null;
let latestLayerSnapshotSucceededAt = null;
let latestLayerSnapshotFailed = false;
let layerSnapshotTimer = null;
const LAYER_SNAPSHOT_INTERVAL_MS = 10 * 60 * 1000;
const LAYER_SNAPSHOT_STALE_MS = 20 * 60 * 1000;
let cameraTransitionOperational = false;
let cameraTransitionFailed = false;
let earthViewerMode = "normal";
let earthViewerResizeObserver = null;
let earthViewerPreviousBodyOverflow = "";
let earthViewerToolbarInitialized = false;
const earthViewerEscapeHandler = (event) => {
  if (event.key === "Escape" && earthViewerMode === "expanded") setEarthViewerMode("normal");
};
let latestActiveAlertCount = 0;
let latestRuntimeStatus = null;
let latestPcsSystemStatus = null;
let latestEventDetails = [];
// Read state of the most recent /api/events response, kept beside the rows it
// produced so re-renders cannot silently lose it.
const LATEST_EVENT_PAYLOAD = { value: null };
let timelineFrames = [];
let timelineFrameIndex = 0;
let timelinePlaybackTimer = null;
let pcsSystemMode = "LIVE";
let historyStatus = null;
let historyDays = [];
let historyTimelineFrames = [];
let historyFrameIndex = 0;
let historyAppliedFrameIndex = 0;
let historyFrameLoadPending = false;
let historyGapThresholdSeconds = 21600;
let historyCurrentFrame = null;
let historyRequestGeneration = 0;
let historyAbortController = null;
let replaySelectedLayers = new Set();
let replaySelectionInitialized = false;
let liveStateBeforeReplay = null;

const selectors = {
  currentState: document.querySelector("#current-state"),
  pcsStateLabel: document.querySelector("#pcs-state-label"),
  pcsStateNote: document.querySelector("#pcs-state-note"),
  coverage: document.querySelector("#coverage"),
  coverageDetail: document.querySelector("#coverage-detail"),
  latestYear: document.querySelector("#latest-year"),
  lastJsonUpdate: document.querySelector("#last-json-update"),
  localBrowserTime: document.querySelector("#local-browser-time"),
  autoRefreshCountdown: document.querySelector("#auto-refresh-countdown"),
  projections: {
    L_T: document.querySelector("#projection-thermal"),
    L_C: document.querySelector("#projection-chemical"),
    L_S: document.querySelector("#projection-structural"),
    L_I: document.querySelector("#projection-informational"),
    L_F: document.querySelector("#projection-flow"),
  },
  progress: {
    L_T: document.querySelector("#progress-thermal"),
    L_C: document.querySelector("#progress-chemical"),
    L_S: document.querySelector("#progress-structural"),
    L_I: document.querySelector("#progress-informational"),
  },
  dataMessage: document.querySelector("#data-message"),
  cesiumGlobe: document.querySelector("#cesium-globe"),
  earthViewerShell: document.querySelector("#pcs-earth-viewer-shell"),
  earthViewerControls: document.querySelectorAll("[data-earth-viewer-action]"),
  cesiumFallback: document.querySelector("#cesium-fallback"),
  observatoryViewLabel: document.querySelector("#observatory-view-label"),
  observatoryViewTitle: document.querySelector("#observatory-view-title"),
  celestialTargetStatus: document.querySelector("#celestial-target-status"),
  observationFreshnessBadge: document.querySelector("#observation-freshness-badge"),
  layerControlMessage: document.querySelector("#layer-control-message"),
  pcsLayerList: document.querySelector("#pcs-layer-list"),
  layerConnectorHealth: document.querySelector("#layer-connector-health"),
  layerControls: document.querySelectorAll("[data-layer-status]"),
  buildTimestamp: document.querySelector("#build-timestamp"),
  updateBanner: document.querySelector("#pcs-update-banner"),
  updatePhase: document.querySelector("#pcs-update-phase"),
  updateStatus: document.querySelector("#pcs-update-status"),
  updateTitle: document.querySelector("#pcs-update-title"),
  updateSummary: document.querySelector("#pcs-update-summary"),
  updateTime: document.querySelector("#pcs-update-time"),
  updateDetails: document.querySelector("#pcs-update-details"),
  updateToggle: document.querySelector("#pcs-update-toggle"),
  updateContent: document.querySelector("#pcs-update-content"),
  languageSelector: document.querySelector("#language-selector"),
  regionSelector: document.querySelector("#region-selector"),
  dataSourceSelector: document.querySelector("#data-source-selector"),
  aiModeSelector: document.querySelector("#ai-mode-selector"),
  activeRegionName: document.querySelector("#active-region-name"),
  navCurrentRegion: document.querySelector("#nav-current-region"),
  regionalModeStatus: document.querySelector("#regional-mode-status"),
  regionalObservationTitle: document.querySelector("#regional-observation-title"),
  regionalObservationStatus: document.querySelector("#regional-observation-status"),
  regionalLocalTime: document.querySelector("#regional-local-time"),
  regionalSuggestions: document.querySelector("#regional-suggestions"),
  regionalLegends: document.querySelector("#regional-legends"),
  regionalWeather: document.querySelector("#regional-weather"),
  regionalCoastal: document.querySelector("#regional-coastal"),
  regionalHazards: document.querySelector("#regional-hazards"),
  regionalSeasonal: document.querySelector("#regional-seasonal"),
  regionalSources: document.querySelector("#regional-sources"),
  regionalLayerControls: document.querySelectorAll('[data-pcs-layer^="regional-"]'),
  regionalOpacityControls: document.querySelectorAll('[data-pcs-opacity^="regional-"]'),
  navLocalTime: document.querySelector("#nav-local-time"),
  navUtcTime: document.querySelector("#nav-utc-time"),
  historyModeIndicator: document.querySelector("#history-mode-indicator"),
  historyModeSelector: document.querySelector("#history-mode-selector"),
  historyDate: document.querySelector("#history-date"),
  historyPlaybackStatus: document.querySelector("#history-playback-status"),
  historyGapPolicy: document.querySelector("#history-gap-policy"),
  historyAvailableRange: document.querySelector("#history-available-range"),
  historyUtcTime: document.querySelector("#history-utc-time"),
  historyLocalTime: document.querySelector("#history-local-time"),
  historyCompleteness: document.querySelector("#history-completeness"),
  historyMissingFrame: document.querySelector("#history-missing-frame"),
  historyPanel: document.querySelector("#history-reconstruction-panel"),
  historyPanelTitle: document.querySelector("#history-panel-title"),
  historyPanelStatus: document.querySelector("#history-panel-status"),
  historySummary: document.querySelector("#history-summary"),
  historyDailyBrief: document.querySelector("#history-daily-brief"),
  historyEvents: document.querySelector("#history-events"),
  historySources: document.querySelector("#history-sources"),
  aiCopilotMessage: document.querySelector("#ai-copilot-message"),
  scientificAnalysisContext: document.querySelector("#scientific-analysis-context"),
  solarSystemControls: document.querySelectorAll("[data-solar-target]"),
  solarSystemStatus: document.querySelector("#solar-system-status"),
  observatoryModeControls: document.querySelectorAll("[data-observatory-mode]"),
  observatoryModeStatus: document.querySelector("#observatory-mode-status"),
  monitoringScaleControls: document.querySelector("#monitoring-scale-controls"),
  monitoringScaleStatus: document.querySelector("#monitoring-scale-status"),
  locationPanel: document.querySelector("#location-panel"),
  locateMe: document.querySelector("#locate-me"),
  locationStatus: document.querySelector("#location-status"),
  locationCoordinates: document.querySelector("#location-coordinates"),
  locationLatitude: document.querySelector("#location-latitude"),
  locationLongitude: document.querySelector("#location-longitude"),
  locationAccuracy: document.querySelector("#location-accuracy"),
  timelineControls: document.querySelectorAll("[data-timeline-action]"),
  timelineStatus: document.querySelector("#timeline-status"),
  timelineSpeed: document.querySelector("#timeline-speed"),
  soundToggle: document.querySelector("#sound-toggle"),
  voiceToggle: document.querySelector("#voice-toggle"),
  audioStatus: document.querySelector("#audio-status"),
  weatherLayerControls: document.querySelectorAll("[data-weather-layer]"),
  weatherProxyStatus: document.querySelector("#weather-proxy-status"),
  weatherActiveLayers: document.querySelector("#weather-active-layers"),
  weatherTileError: document.querySelector("#weather-tile-error"),
  weatherOpacityControls: document.querySelectorAll("[data-weather-opacity]"),
  weatherLegends: document.querySelector("#weather-legends"),
  copernicusLayerStatus: document.querySelector("#copernicus-layer-status"),
  weatherLayerMetadata: document.querySelectorAll("[data-weather-metadata]"),
  owidGeographicYearControls: document.querySelectorAll("[data-owid-year]"),
  owidCountryHover: document.querySelector("#owid-country-hover"),
  domainGrid: document.querySelector("#domain-readiness-grid"),
  domainReadinessStatus: document.querySelector("#domain-readiness-status"),
  connectedDatasetCount: document.querySelector("#connected-dataset-count"),
  connectedDatasetList: document.querySelector("#connected-dataset-list"),
  dailyBriefList: document.querySelector("#daily-brief-list"),
  dailyBriefStatus: document.querySelector("#daily-brief-status"),
  dailyBriefCount: document.querySelector("#daily-brief-count"),
  dailyBriefFilters: document.querySelectorAll("[data-daily-brief-filter]"),
  dailyBriefSort: document.querySelector("#daily-brief-sort"),
  eventStreamList: document.querySelector("#event-stream-list"),
  eventStreamCount: document.querySelector("#event-stream-count"),
  eventAnalysisWorkspaceStatus: document.querySelector("#event-analysis-workspace-status"),
  eventSearch: document.querySelector("#event-search"),
  eventCategoryFilter: document.querySelector("#event-category-filter"),
  eventSeverityFilter: document.querySelector("#event-severity-filter"),
  eventSourceFilter: document.querySelector("#event-source-filter"),
  eventDateFrom: document.querySelector("#event-date-from"),
  eventDateTo: document.querySelector("#event-date-to"),
  selectedEventSection: document.querySelector(".selected-event-section"),
  selectedEventStatus: document.querySelector("#selected-event-analysis-status"),
  selectedEventEmpty: document.querySelector("#selected-event-empty"),
  selectedEventFields: document.querySelectorAll("[data-event-analysis-field]"),
  alertEvidenceSection: document.querySelector(".alert-evidence-section"),
  alertEvidenceStatus: document.querySelector("#alert-evidence-status"),
  alertEvidenceEmpty: document.querySelector("#alert-evidence-empty"),
  alertEvidenceFields: document.querySelectorAll("[data-alert-evidence-field]"),
  moreIntelligenceList: document.querySelector("#more-intelligence-list"),
  massGatheringList: document.querySelector("#mass-gathering-list"),
  massGatheringCount: document.querySelector("#mass-gathering-count"),
  aviationList: document.querySelector("#aviation-list"),
  aviationCount: document.querySelector("#aviation-count"),
  maritimeList: document.querySelector("#maritime-list"),
  maritimeCount: document.querySelector("#maritime-count"),
  populationFilters: document.querySelectorAll("[data-population-filter]"),
  populationRegionFilter: document.querySelector("#population-region-filter"),
  populationTimeFilter: document.querySelector("#population-time-filter"),
  populationSourceFilter: document.querySelector("#population-source-filter"),
  populationEventTypeFilter: document.querySelector("#population-event-type-filter"),
  populationScaleFilter: document.querySelector("#population-scale-filter"),
  evidenceLedgerList: document.querySelector("#evidence-ledger-list"),
  pcsApiStatus: document.querySelector("#pcs-api-status"),
  systemModules: document.querySelectorAll("[data-system-module]"),
  animationStatuses: document.querySelectorAll("[data-animation-status]"),
  animationDetails: document.querySelectorAll("[data-animation-detail]"),
  evidenceExplorerForm: document.querySelector("#evidence-explorer-form"),
  evidenceRegion: document.querySelector("#evidence-region"),
  evidenceEventType: document.querySelector("#evidence-event-type"),
  evidenceCoverage: document.querySelector("#evidence-coverage"),
  evidenceEvent: document.querySelector("#evidence-event"),
  evidencePrimaryRegion: document.querySelector("#evidence-primary-region"),
  evidenceComparisonRegion: document.querySelector("#evidence-comparison-region"),
  evidenceWindowStart: document.querySelector("#evidence-window-start"),
  evidenceWindowEnd: document.querySelector("#evidence-window-end"),
  evidenceBaselineStart: document.querySelector("#evidence-baseline-start"),
  evidenceBaselineEnd: document.querySelector("#evidence-baseline-end"),
  evidenceVariables: document.querySelector("#evidence-variables"),
  evidenceResults: document.querySelector("#evidence-explorer-results"),
  evidenceCausalStatus: document.querySelector("#evidence-causal-status"),
  visitorDetails: document.querySelector("#visitor-network-details"),
  visitorOnline: document.querySelector("#visitor-online"),
  visitorToday: document.querySelector("#visitor-today"),
  visitorTotal: document.querySelector("#visitor-total"),
  visitorUnique: document.querySelector("#visitor-unique"),
  visitorCountries: document.querySelector("#visitor-countries"),
  visitorLatest: document.querySelector("#visitor-latest"),
  visitorUpdated: document.querySelector("#visitor-updated"),
  visitorRecentRegions: document.querySelector("#visitor-recent-regions"),
  visitorNetworkStatus: document.querySelector("#visitor-network-status"),
  visitorAnalyticsStatus: document.querySelector("#visitor-analytics-status"),
  visitorRangeTabs: document.querySelectorAll("[data-visitor-range]"),
  visitorHeatToggle: document.querySelector("#visitor-heat-toggle"),
  visitorNetworkToggle: document.querySelector("#visitor-network-toggle"),
  visitorTrendChart: document.querySelector("#visitor-trend-chart"),
  visitorCountryRanking: document.querySelector("#visitor-country-ranking"),
  moonPanel: document.querySelector("#moon-observation-panel"),
  moonError: document.querySelector("#moon-error"),
  moonPhaseGraphic: document.querySelector("#moon-phase-graphic"),
  moonValues: document.querySelectorAll("[data-moon-value]"),
  moonImageryValues: document.querySelectorAll("[data-moon-imagery-value]"),
  moonProvenance: document.querySelector("#moon-provenance"),
  solarPanel: document.querySelector("#solar-observation-panel"),
  solarError: document.querySelector("#solar-error"),
  solarImage: document.querySelector("#solar-scientific-image"),
  solarImageError: document.querySelector("#solar-image-error"),
  solarImageControls: document.querySelectorAll("[data-solar-image-mode]"),
  solarImageValues: document.querySelectorAll("[data-solar-image-value]"),
  solarValues: document.querySelectorAll("[data-solar-value]"),
  solarAlertCount: document.querySelector("#solar-alert-count"),
  solarAlertList: document.querySelector("#solar-alert-list"),
  solarProvenance: document.querySelector("#solar-provenance"),
  sunValues: document.querySelectorAll("[data-sun-value]"),
  sunEphemerisTime: document.querySelector("#sun-ephemeris-time"),
  planetPanel: document.querySelector("#planet-observation-panel"),
  planetTitle: document.querySelector("#planet-observation-title"),
  planetError: document.querySelector("#planet-error"),
  planetValues: document.querySelectorAll("[data-planet-value]"),
  planetMeta: document.querySelectorAll("[data-planet-meta]"),
  planetImageryValues: document.querySelectorAll("[data-planet-imagery-value]"),
  planetImageryStatus: document.querySelector("#planet-imagery-status"),
  planetScientificPreview: document.querySelector("#planet-scientific-preview"),
  planetScientificImage: document.querySelector("#planet-scientific-image"),
  planetScientificPreviewNote: document.querySelector("#planet-scientific-preview-note"),
  satellitePanel: document.querySelector("#satellite-observation-panel"),
  satelliteTitle: document.querySelector("#satellite-observation-title"),
  satelliteDescription: document.querySelector("#satellite-description"),
  satelliteValues: document.querySelectorAll("[data-satellite-value]"),
  satelliteHighlights: document.querySelector("#satellite-highlights"),
  satelliteDataSource: document.querySelector("#satellite-data-source"),
  celestialSystems: document.querySelectorAll("[data-celestial-system]"),
};

function t(key) {
  return translations[key] ?? window.PCSI18n?.translate(key, key) ?? key;
}

function readStorageValue(key, fallbackValue) {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ?? fallbackValue;
  } catch (error) {
    return fallbackValue;
  }
}

function writeStorageValue(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch (error) {
    // Ignore storage write failures; UI should stay functional.
  }
}

const PROJECT_UPDATE_STATUS_KEYS = {
  DEPLOYED: "update_status_deployed",
  CHECKPOINT: "update_status_checkpoint",
  IN_PROGRESS: "update_status_in_progress",
  MAINTENANCE: "update_status_maintenance",
  DATA_UPDATE: "update_status_data_update",
  FIXED: "update_status_fixed",
  SECURITY_UPDATE: "update_status_security",
  ARCHIVED: "update_status_archived",
};
let currentProjectUpdate = null;
let projectUpdateCollapsed = false;

function getCurrentLanguage() {
  return window.PCSI18n?.getLanguage() ?? "en";
}

function projectUpdateLanguageField(prefix, update) {
  const language = getCurrentLanguage();
  const suffix = language === "zh-TW" ? "zh" : language;
  return update?.[`${prefix}_${suffix}`] || update?.[`${prefix}_en`] || "";
}

function validProjectUpdate(value) {
  if (!value || typeof value !== "object") return null;
  if (typeof value.id !== "string" || !value.id || typeof value.status !== "string") return null;
  if (!PROJECT_UPDATE_STATUS_KEYS[value.status]) return null;
  if (!projectUpdateLanguageField("title", value) || !projectUpdateLanguageField("summary", value)) return null;
  return value;
}

function formatProjectUpdateTime(value) {
  if (!value || Number.isNaN(Date.parse(value))) return null;
  try {
    return new Intl.DateTimeFormat(getCurrentLanguage(), {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZoneName: "short",
    }).format(new Date(value));
  } catch {
    return null;
  }
}

function renderProjectUpdate() {
  const update = validProjectUpdate(currentProjectUpdate);
  if (!update || !selectors.updateBanner) {
    if (selectors.updateBanner) selectors.updateBanner.hidden = true;
    return;
  }
  updateText(selectors.updatePhase, update.phase || update.version || "");
  updateText(selectors.updateStatus, t(PROJECT_UPDATE_STATUS_KEYS[update.status]));
  updateText(selectors.updateTitle, projectUpdateLanguageField("title", update));
  updateText(selectors.updateSummary, projectUpdateLanguageField("summary", update));
  const displayTime = formatProjectUpdateTime(update.deployed_at || update.published_at || update.updated_at);
  selectors.updateTime.hidden = !displayTime;
  updateText(selectors.updateTime, displayTime ? `${t("update_time")}: ${displayTime}` : "");
  const detailsUrl = typeof update.details_url === "string" && /^https?:\/\//.test(update.details_url) ? update.details_url : null;
  selectors.updateDetails.hidden = !detailsUrl;
  if (detailsUrl) {
    selectors.updateDetails.href = detailsUrl;
    updateText(selectors.updateDetails, t("view_details"));
  } else {
    selectors.updateDetails.removeAttribute("href");
  }
  selectors.updateBanner.hidden = false;
  selectors.updateBanner.classList.toggle("is-collapsed", projectUpdateCollapsed);
  selectors.updateToggle.setAttribute("aria-expanded", String(!projectUpdateCollapsed));
  selectors.updateToggle.setAttribute("aria-label", t(projectUpdateCollapsed ? "expand" : "collapse"));
  updateText(selectors.updateToggle, t(projectUpdateCollapsed ? "expand" : "collapse"));
}

async function loadLatestProjectUpdate() {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const response = await fetch(`${WEATHER_PROXY_BASE}/api/project-updates/latest`, { cache: "no-store", signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) throw new Error(`Project update API returned ${response.status}`);
    const payload = await response.json();
    currentProjectUpdate = validProjectUpdate(payload?.update);
    if (!currentProjectUpdate) {
      selectors.updateBanner.hidden = true;
      return;
    }
    projectUpdateCollapsed = readStorageValue(`pcs-update-dismissed:${currentProjectUpdate.id}`, "false") === "true";
    renderProjectUpdate();
  } catch {
    currentProjectUpdate = null;
    if (selectors.updateBanner) selectors.updateBanner.hidden = true;
  }
}

function initializeProjectUpdateBanner() {
  selectors.updateToggle?.addEventListener("click", () => {
    if (!currentProjectUpdate) return;
    projectUpdateCollapsed = !projectUpdateCollapsed;
    writeStorageValue(`pcs-update-dismissed:${currentProjectUpdate.id}`, String(projectUpdateCollapsed));
    renderProjectUpdate();
  });
  window.addEventListener("pcs:languagechange", () => queueMicrotask(renderProjectUpdate));
  void loadLatestProjectUpdate();
}

async function setLanguage(lang) {
  if (!window.PCSI18n) return;
  await window.PCSI18n.setLanguage(lang);
}

function translateUI() {
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    const key = element.dataset.i18n;
    if (key && translations[key]) {
      element.textContent = translations[key];
    }
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
    const key = element.dataset.i18nAriaLabel;
    if (key && translations[key]) element.setAttribute("aria-label", translations[key]);
  });
  updateRegionContext(activeRegionId);
  renderScientificAnalysisContext();
  if (pcsSystemMode !== "LIVE" && historyCurrentFrame) renderHistoryPanel(historyCurrentFrame, pcsSystemMode === "ARCHIVED");
}

function regionLabel(regionId) {
  const key = REGION_TRANSLATION_KEYS[regionId];
  return key ? t(key) : regionConfig[regionId]?.displayName ?? regionConfig.global.displayName;
}

function stateSourceForRegion(regionId) {
  // The PCS state is global. Region-specific observations are loaded
  // independently from the Worker API and must not probe missing generated
  // state files before falling back to this same global state.
  return GLOBAL_STATE_SOURCE;
}

function formatDisplayValue(value, digits = 3) {
  if (value === null || typeof value === "undefined" || Number.isNaN(value)) {
    return "Waiting for data";
  }

  if (typeof value === "number") {
    return value.toFixed(digits);
  }

  return String(value);
}

function formatTimestamp(value) {
  if (value === null || typeof value === "undefined") {
    return "Waiting for data";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleString();
}

function updateText(element, value) {
  if (!element) {
    return;
  }

  if (element.textContent !== value) {
    element.textContent = value;
  }
}

function displayValue(element, value, digits = 3) {
  const isMissing = value === null || typeof value === "undefined" || Number.isNaN(value);
  updateText(element, formatDisplayValue(value, digits));
  element?.classList.toggle("is-missing", isMissing);
}

function displayCoverage(element, value) {
  const isMissing = value === null || typeof value === "undefined" || Number.isNaN(value);
  if (isMissing) {
    updateText(element, "Waiting for data");
  } else {
    const connected = Number(value);
    const waiting = Math.max(0, 4 - connected);
    updateText(element, `Connected: ${connected} / 4\nUnavailable: ${waiting} / 4`);
  }
  element?.classList.toggle("is-missing", isMissing);
}

function renderCurrentPcsCoverage(payload) {
  const components = payload?.pcs_state?.components || [];
  if (!components.length) return false;
  const inputComplete = components.filter((component) => !(component.missing_datasets || []).length);
  const incomplete = components.filter((component) => (component.missing_datasets || []).length);
  updateText(selectors.coverage, `Input complete: ${inputComplete.length} / ${components.length}\nMissing inputs: ${incomplete.length} / ${components.length}`);
  selectors.coverage?.classList.remove("is-missing");
  const missing = incomplete.flatMap((component) => (component.missing_datasets || []).map((dataset) => `${component.component} → ${dataset.id}`));
  const formulaPending = components.filter((component) => !component.formula_version).map((component) => component.component);
  const detail = [
    missing.length ? `Missing: ${missing.join("; ")}` : "All mandatory inputs connected",
    formulaPending.length ? `Formula / validation pending: ${formulaPending.join(", ")}` : null,
  ].filter(Boolean).join(" · ");
  updateText(selectors.coverageDetail, detail);
  if (selectors.coverage) selectors.coverage.title = detail;
  const dates = [payload.generated_at, ...components.flatMap((component) => (component.connected_datasets || []).map((dataset) => dataset.observation_time))]
    .map((value) => Date.parse(value || ""))
    .filter(Number.isFinite);
  const latest = dates.length ? new Date(Math.max(...dates)).toISOString() : payload.generated_at;
  if (latest) {
    displayValue(selectors.latestYear, new Date(latest).getUTCFullYear(), 0);
    lastJsonUpdateValue = payload.generated_at || latest;
    updateText(selectors.lastJsonUpdate, formatTimestamp(lastJsonUpdateValue));
  }
  return true;
}

function displayProgressBar(element, value) {
  if (!element) {
    return;
  }

  if (value === null || typeof value === "undefined" || Number.isNaN(Number(value))) {
    element.style.transform = "scaleX(0)";
    element.classList.add("is-missing");
    return;
  }

  const clampedValue = Math.max(0, Math.min(1, Number(value)));
  element.style.transform = `scaleX(${clampedValue})`;
  element.classList.remove("is-missing");
}
function renderState(state, source, fallbackToGlobal = false) {
  const stateSignature = JSON.stringify(state);
  latestStateSignature = stateSignature;
  lastJsonUpdateValue = state.metadata?.generated_at_utc ?? state.timestamp ?? null;

  earthPcsReference = null;
  // HOLD, as L(t) reads in the residual panel: the inputs are connected, but no
  // scalar combination operator is calibrated, so there is no state to show.
  updateText(selectors.currentState, "HOLD");
  selectors.currentState?.classList.add("is-missing");
  displayCoverage(selectors.coverage, state.coverage_count);
  displayValue(selectors.latestYear, state.latest_year, 0);
  // The residual coordinates are NOT written here. renderResidualState() is
  // their single writer, driven by /api/residual-readiness (PCS_ENGINE's
  // Step07 artifact). renderState() runs on the legacy latest_state.json
  // dashboard payload, which never carried these coordinates -- so blanking
  // them here just clobbered the real computed vector a moment after it was
  // rendered, which is why L_T and L_C read UNAVAILABLE on the live site
  // while the API was returning 9.218 and 3.647.
  //
  // The progress bars stay cleared deliberately: they draw a fraction of a
  // bar, which only means something for the legacy threshold model's
  // [0,1]-clipped projection. A Step07 z-score is unbounded and must not be
  // clipped, so there is no honest bar to draw for it.
  Object.values(selectors.progress).forEach((element) => displayProgressBar(element, null));

  updateText(selectors.lastJsonUpdate, formatTimestamp(lastJsonUpdateValue));
  if (latestPcsSystemStatus) renderCurrentPcsCoverage(latestPcsSystemStatus);
  if (fallbackToGlobal) {
    updateText(selectors.dataMessage, `${t("regional_data_pending")}. Using global fallback from ${GLOBAL_STATE_SOURCE}`);
  } else {
    updateText(selectors.dataMessage, `JSON load status: loaded from ${source}`);
  }
  updatePcsAvailability(celestialTargetConfig[activeCelestialTargetId]);
}

function normalizeDashboardData(rawData) {
  // latest_state is the canonical PCS_ENGINE envelope.
  // state/data support backward-compatible wrappers used by earlier pipeline outputs.
  return rawData?.latest_state ?? rawData?.state ?? rawData?.data ?? rawData;
}

function renderConnectionFailure(error, source) {
  console.error("Failed to load PCS data:", error);
  latestStateSignature = "";
  lastJsonUpdateValue = "DATA CONNECTION FAILED";

  [
    selectors.currentState,
    selectors.coverage,
    selectors.latestYear,
    selectors.lastJsonUpdate,
    selectors.projections.L_T,
    selectors.projections.L_C,
    selectors.projections.L_S,
    selectors.projections.L_I,
  ].forEach((element) => {
    updateText(element, "DATA CONNECTION FAILED");
    element?.classList.add("is-missing");
  });

  Object.values(selectors.progress).forEach((element) => {
    displayProgressBar(element, null);
  });

  updateText(selectors.dataMessage, `DATA CONNECTION FAILED: ${source}`);
}

function renderClock() {
  const now = Date.now();
  const replayTime = historyCurrentFrame?.frame_timestamp_utc;
  const nowDate = pcsSystemMode === "LIVE" || !replayTime ? new Date(now) : new Date(replayTime);
  const secondsRemaining = Math.max(0, Math.ceil((nextRefreshAt - now) / 1000));

  updateText(selectors.localBrowserTime, nowDate.toLocaleString());
  const region = regionConfig[activeRegionId] || regionConfig.global;
  const regionalTime = new Intl.DateTimeFormat(getCurrentLanguage(), { timeZone: region.timeZone || "UTC", year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZoneName: "short" }).format(nowDate);
  updateText(selectors.navLocalTime, regionalTime);
  updateText(selectors.regionalLocalTime, `Local time · ${regionalTime} · ${region.timeZone || "UTC"}`);
  updateText(selectors.navUtcTime, nowDate.toISOString().replace("T", " ").replace(/\.\d{3}Z$/, " UTC"));
  updateText(selectors.historyUtcTime, pcsSystemMode === "LIVE" ? "LIVE" : nowDate.toISOString());
  updateText(selectors.historyLocalTime, pcsSystemMode === "LIVE" ? regionalTime : `${regionalTime} · ${region.timeZone || "UTC"}`);
  updateText(selectors.lastJsonUpdate, formatTimestamp(lastJsonUpdateValue));
  updateText(selectors.autoRefreshCountdown, pcsSystemMode === "LIVE" ? `Next refresh in ${secondsRemaining}s` : t("live_refresh_paused"));
}

async function updateDashboardData() {
  if (pcsSystemMode !== "LIVE") return { ok: false, skipped: true, reason: "LIVE_DATA_DISABLED_IN_HISTORICAL_MODE" };
  const requestedSource = stateSourceForRegion(activeRegionId);

  try {
    const response = await fetch(requestedSource, { cache: "no-store" });

    if (!response.ok) {
      throw new Error(`State file unavailable: ${response.status}`);
    }

    const rawData = await response.json();
    const state = normalizeDashboardData(rawData);
    renderState(state, requestedSource);
  } catch (error) {
    if (activeRegionId !== "global") {
      // Regional mode falls back to global latest_state when regional output is unavailable.
      try {
        const fallbackResponse = await fetch(GLOBAL_STATE_SOURCE, { cache: "no-store" });
        if (!fallbackResponse.ok) {
          throw new Error(`Failed to load regional and global state data (${requestedSource}).`);
        }
        const fallbackRaw = await fallbackResponse.json();
        const fallbackState = normalizeDashboardData(fallbackRaw);
        renderState(fallbackState, GLOBAL_STATE_SOURCE, true);
      } catch (fallbackError) {
        renderConnectionFailure(fallbackError, GLOBAL_STATE_SOURCE);
      }
    } else {
      renderConnectionFailure(error, requestedSource);
    }
  } finally {
    nextRefreshAt = Date.now() + REFRESH_INTERVAL_MS;
    renderClock();
  }
}

const loadLatestState = updateDashboardData;

function updateRegionContext(regionId) {
  const region = regionConfig[regionId] ?? regionConfig.global;
  activeRegionId = region.id;
  const label = regionLabel(region.id);
  updateText(selectors.activeRegionName, label);
  updateText(selectors.navCurrentRegion, label);

  if (region.id === "global") {
    updateText(selectors.regionalModeStatus, "Global mode selected.");
  } else {
    updateText(selectors.regionalModeStatus, `${region.group || "COUNTRY"} profile selected. Regional observations update independently.`);
  }
  updateText(selectors.regionalObservationTitle, label);
  updateText(selectors.regionalSuggestions, `Suggested, not forced: ${(region.suggestions || []).map((id) => REGIONAL_LAYER_CONFIG[id]?.label || layerDisplayName(id)).join(", ") || "none"}.`);
}

function rebuildRegionSelector() {
  if (!selectors.regionSelector) return;
  const groups = REGION_GROUPS.map((groupName) => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = groupName;
    Object.values(regionConfig).filter((region) => region.group === groupName).forEach((region) => {
      const option = document.createElement("option"); option.value = region.id; option.textContent = regionLabel(region.id); optgroup.append(option);
    });
    return optgroup;
  });
  selectors.regionSelector.replaceChildren(...groups);
  selectors.regionSelector.value = activeRegionId;
}

function regionalStatusLine(name, status, detail = "") {
  const line = document.createElement("p"); line.className = "regional-status-line";
  const strong = document.createElement("strong"); strong.textContent = name;
  line.append(strong, document.createTextNode(`${status || "UNAVAILABLE"}${detail ? ` · ${detail}` : ""}`));
  return line;
}

function renderRegionalWeather(payload) {
  if (!selectors.regionalWeather) return;
  const heading = document.createElement("h3"); heading.textContent = "Weather · OBSERVED vs FORECAST";
  const observed = payload.weather?.observed || []; const forecast = payload.weather?.forecast || [];
  const observedStatus = regionalStatusLine("OBSERVED", observed.length ? "AVAILABLE" : "UNAVAILABLE", observed.length ? `${observed.length} CWA official station records` : "No official station observations are currently cached; model output is not relabeled as observed.");
  const point = payload.weather?.observation_point;
  const forecastStatus = regionalStatusLine("FORECAST", forecast.some((item) => item.status === "AVAILABLE") ? "AVAILABLE" : "UNAVAILABLE", `Open-Meteo weather and CAMS air-quality grids · ${point?.name || "profile center"} (${point?.lat ?? "?"}, ${point?.lon ?? "?"})`);
  const grid = document.createElement("dl"); grid.className = "regional-data-grid";
  observed.slice(0, 20).forEach((item) => {
    const wrap = document.createElement("div"); const dt = document.createElement("dt"); const dd = document.createElement("dd");
    dt.textContent = `${item.station?.name || item.station?.id || "CWA station"} · OBSERVED`;
    const metrics = [["Temperature", item.temperature], ["RH", item.relative_humidity], ["Wind", item.wind_speed], ["Pressure", item.pressure], ["Rain", item.rainfall]]
      .filter(([, metric]) => metric?.value !== null && metric?.value !== undefined)
      .map(([label, metric]) => `${label} ${metric.value} ${metric.unit || ""}`);
    dd.textContent = metrics.join(" · ") || "Measurements unavailable";
    const meta = document.createElement("small"); meta.textContent = `Provider: ${item.provider} · Dataset: ${item.dataset} · Station: ${item.station?.id || "—"} · Observed: ${formatPcsTime(item.observation_time)} · Retrieved: ${formatPcsTime(item.retrieved_at)} · Quality: ${item.quality}`;
    dd.append(document.createElement("br"), meta); wrap.append(dt, dd); grid.append(wrap);
  });
  forecast.forEach((item) => {
    const wrap = document.createElement("div"); const dt = document.createElement("dt"); const dd = document.createElement("dd");
    dt.textContent = `${item.label} · ${item.data_class}`;
    dd.textContent = item.status === "AVAILABLE" ? `${item.value} ${item.unit}` : item.status;
    const meta = document.createElement("small"); meta.textContent = `Provider: ${item.provider} · Valid: ${formatPcsTime(item.valid_time)} · Retrieved: ${formatPcsTime(item.retrieval_time)} · Quality: ${item.quality} · Uncertainty: ${item.uncertainty}`;
    dd.append(document.createElement("br"), meta); wrap.append(dt, dd); grid.append(wrap);
  });
  selectors.regionalWeather.replaceChildren(heading, observedStatus, forecastStatus, grid);
}

function renderRegionalCoastal(payload) {
  if (!selectors.regionalCoastal) return;
  const heading = document.createElement("h3"); heading.textContent = "Tide & coastal observation";
  const note = regionalStatusLine("Provider status", payload.coastal?.status || "UNAVAILABLE", payload.coastal?.navigation_warning || payload.coastal?.reason || "No coastal profile");
  const list = document.createElement("div");
  (payload.coastal?.stations || []).forEach((station) => {
    const details = document.createElement("details"); const summary = document.createElement("summary"); summary.textContent = `${station.name} · ${station.status}`;
    const rows = document.createElement("div"); rows.className = "regional-data-grid";
    const values = [station.modelled_sea_level, station.wave_height, station.sea_surface_temperature, station.predicted_tide, station.observed_water_level, station.storm_surge_residual, station.tsunami_alert];
    values.forEach((item, index) => {
      if (!item) return; const names = ["MODELLED_SEA_LEVEL_FORECAST", "Wave height", "Sea-surface temperature", "PREDICTED_TIDE", "OBSERVED_WATER_LEVEL", "STORM_SURGE_RESIDUAL", "Tsunami alert"];
      const row = document.createElement("div"); const title = document.createElement("dt"); const value = document.createElement("dd");
      title.textContent = names[index]; value.textContent = item.value !== null && item.value !== undefined ? `${item.value} ${item.unit || ""} · ${item.status}` : item.status || "UNAVAILABLE";
      const meta = document.createElement("small"); meta.textContent = `Provider: ${item.provider || station.authority || "Unavailable"} · Time: ${formatPcsTime(item.observation_time || item.prediction_time || item.valid_time)} · Datum: ${item.datum || "UNAVAILABLE"} · ${item.uncertainty || item.reason || "No published uncertainty"}`;
      value.append(document.createElement("br"), meta); row.append(title, value); rows.append(row);
    });
    details.append(summary, rows); list.append(details);
  });
  if (!list.childElementCount) list.append(regionalStatusLine("Stations", "UNAVAILABLE", "No station positions are invented."));
  selectors.regionalCoastal.replaceChildren(heading, note, list);
}

function renderRegionalHazards(payload) {
  if (!selectors.regionalHazards) return;
  const heading = document.createElement("h3"); heading.textContent = "Earthquake, tsunami & tropical cyclone";
  const earthquake = regionalStatusLine("Earthquakes", payload.earthquakes?.status, `${payload.earthquakes?.events?.length || 0} USGS events · ${formatPcsTime(payload.earthquakes?.retrieved_at)}`);
  const list = document.createElement("div");
  (payload.earthquakes?.events || []).slice(0, 8).forEach((event) => list.append(regionalStatusLine(`M${event.magnitude ?? "?"} · ${event.place}`, event.reviewed_status?.toUpperCase(), `${event.depth_km ?? "?"} km · ${formatPcsTime(event.time)} · tsunami linkage ${event.tsunami_flag ? "YES" : "NO"} · ${event.source}`)));
  const tsunami = regionalStatusLine("Tsunami alert", payload.alerts?.tsunami?.status, payload.alerts?.tsunami?.reason);
  const cyclone = regionalStatusLine("Cyclones", payload.tropical_cyclones?.status, `${payload.tropical_cyclones?.source} · ${payload.tropical_cyclones?.normalized_model}`);
  selectors.regionalHazards.replaceChildren(heading, earthquake, list, tsunami, cyclone);
}

function renderRegionalSeasonal(payload) {
  if (!selectors.regionalSeasonal) return;
  const heading = document.createElement("h3"); heading.textContent = "Seasonal & civilization";
  const list = document.createElement("div");
  (payload.seasonal || []).forEach((item) => list.append(regionalStatusLine(item.name, item.status, item.data_status)));
  (payload.features || []).forEach((item) => list.append(regionalStatusLine(item.name, item.status, item.provider || item.reason)));
  (payload.new_year_cities || []).forEach((city) => list.append(regionalStatusLine(city.name, "COUNTDOWN", `${city.local_time} · ${city.countdown_seconds}s · event ${city.public_event_status} · aggregate crowd ${city.aggregate_crowd_status}`)));
  if (!list.childElementCount) list.append(regionalStatusLine("Seasonal feeds", "UNAVAILABLE", "Profile contains no current validated seasonal feed."));
  selectors.regionalSeasonal.replaceChildren(heading, list);
}

// The regional layer cards say what the selected region actually offers: how
// many earthquakes and from which window, and whether it has coastal stations
// at all (17 of 23 profiles have none, and the box used to fail only on click).
function updateRegionalLayerControls(payload) {
  const earthquakeNote = document.querySelector('[data-pcs-layer="regional-earthquakes"]')?.closest("label")?.querySelector("small");
  const quakes = payload?.earthquakes;
  if (earthquakeNote && quakes) {
    earthquakeNote.textContent = quakes.status === "AVAILABLE"
      ? `${(quakes.events || []).length} ${(quakes.events || []).length === 1 ? "event" : "events"} · ${quakes.scope_label || quakes.source || "USGS"}`
      : `UNAVAILABLE · ${quakes.scope_label || quakes.source || "earthquake source"}`;
  }
  const coastalControl = document.querySelector('[data-pcs-layer="regional-coastal"]');
  const coastalNote = coastalControl?.closest("label")?.querySelector("small");
  const stationCount = (payload?.coastal?.stations || []).length;
  if (coastalControl && !coastalControl.checked) coastalControl.disabled = stationCount === 0;
  if (coastalNote) coastalNote.textContent = stationCount ? `${stationCount} ${stationCount === 1 ? "station" : "stations"} · official catalog + model/observation status` : "No coastal stations configured for this region";
}

function renderRegionalObservation(payload) {
  activeRegionalObservation = payload;
  selectors.regionalObservationStatus.textContent = "AVAILABLE"; selectors.regionalObservationStatus.className = "status-pill status-normal";
  renderRegionalWeather(payload); renderRegionalCoastal(payload); renderRegionalHazards(payload); renderRegionalSeasonal(payload);
  updateRegionalLayerControls(payload);
  if (selectors.regionalSources) selectors.regionalSources.replaceChildren(...(payload.sources || []).map((source) => { const item = document.createElement("li"); item.textContent = source; return item; }));
}

async function loadRegionalObservation(regionId = activeRegionId) {
  if (pcsSystemMode !== "LIVE") return { ok: false, skipped: true, reason: "LIVE_REGIONAL_DATA_DISABLED_IN_HISTORICAL_MODE" };
  const generation = ++regionalObservationGeneration;
  regionalObservationAbortController?.abort(); regionalObservationAbortController = new AbortController(); activeRegionalObservation = null;
  selectors.regionalObservationStatus.textContent = "LOADING"; selectors.regionalObservationStatus.className = "status-pill status-muted";
  [selectors.regionalWeather, selectors.regionalCoastal, selectors.regionalHazards, selectors.regionalSeasonal].forEach((element) => { if (element) element.replaceChildren(regionalStatusLine("Data", "LOADING", "Previous region data cleared")); });
  try {
    const response = await fetch(`${WEATHER_PROXY_BASE}/api/regional/observation?region=${encodeURIComponent(regionId)}`, { cache: "no-store", signal: regionalObservationAbortController.signal });
    if (!response.ok) throw new Error(`Regional API ${response.status}`); const payload = await response.json();
    if (generation !== regionalObservationGeneration || regionId !== activeRegionId) return { ok: false, stale: true };
    renderRegionalObservation(payload); return { ok: true, payload };
  } catch (error) {
    if (error?.name === "AbortError") return { ok: false, aborted: true };
    if (generation === regionalObservationGeneration) { selectors.regionalObservationStatus.textContent = "UNAVAILABLE"; selectors.regionalObservationStatus.className = "status-pill status-alert"; selectors.regionalWeather.replaceChildren(regionalStatusLine("Regional API", "UNAVAILABLE", error.message)); }
    return { ok: false, error: error.message };
  }
}

function setCesiumCameraForRegion(regionId) {
  const region = regionConfig[regionId] ?? regionConfig.global;
  if (!cesiumViewer || !window.Cesium || activeCelestialTargetId !== "earth") {
    if (selectors.regionalModeStatus) selectors.regionalModeStatus.dataset.cameraAction = "unavailable";
    return;
  }

  flyToWithRuntime({
    destination: Cesium.Cartesian3.fromDegrees(region.lon, region.lat, region.altitude),
    orientation: {
      heading: Cesium.Math.toRadians(0),
      pitch: Cesium.Math.toRadians(-90),
      roll: Cesium.Math.toRadians(0),
    },
    duration: 1.6,
  });
  if (selectors.regionalModeStatus) {
    selectors.regionalModeStatus.dataset.cameraAction = "flyTo";
    selectors.regionalModeStatus.dataset.lastFlyToRegion = region.id;
    selectors.regionalModeStatus.dataset.lastFlyToLatitude = String(region.lat);
    selectors.regionalModeStatus.dataset.lastFlyToLongitude = String(region.lon);
  }
}

// Monitoring Scale Phase 2 bridge. This exposes the existing regional runtime
// without creating a second Cesium Viewer or a parallel country camera system.
window._pcsRegionConfig = regionConfig;
window._pcsGeoRuntime = Object.freeze({
  countries: () => Object.entries(window.PCS_GEO?.COUNTRY_META || {}).map(([id, meta]) => ({
    id,
    name: regionLabel(id),
    center: { lat: regionConfig[id]?.lat, lon: regionConfig[id]?.lon },
    height: regionConfig[id]?.altitude,
    ...meta,
  })),
  setPlanet() {
    writeStorageValue(REGION_STORAGE_KEY, "global");
    regionalObservationGeneration += 1;
    regionalObservationAbortController?.abort();
    updateRegionContext("global");
    if (selectors.regionSelector) selectors.regionSelector.value = "global";
    setCesiumCameraForRegion("global");
  },
  setCountry(regionId) {
    if (!regionConfig[regionId] || regionId === "global") return false;
    writeStorageValue(REGION_STORAGE_KEY, regionId);
    earthLayerRuntime?.deactivate("regional-earthquakes");
    earthLayerRuntime?.deactivate("regional-coastal");
    updateRegionContext(regionId);
    if (selectors.regionSelector) selectors.regionSelector.value = regionId;
    setCesiumCameraForRegion(regionId);
    if (pcsSystemMode === "LIVE") void loadRegionalObservation(regionId);
    return true;
  },
  flyTo(lat, lon, height = 2500000) {
    if (!cesiumViewer || !window.Cesium || activeCelestialTargetId !== "earth") return false;
    flyToWithRuntime({ destination: Cesium.Cartesian3.fromDegrees(lon, lat, height), duration: 1.2 });
    return true;
  },
  isEarth: () => activeCelestialTargetId === "earth",
});
window._pcsGeoFlyTo = (lat, lon, height) => window._pcsGeoRuntime.flyTo(lat, lon, height);
window._pcsSetRegion = (regionId) => window._pcsGeoRuntime.setCountry(regionId);

function resizeEarthViewer() {
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (!cesiumViewer || cesiumViewer.isDestroyed()) return;
    cesiumViewer.resize();
    cesiumViewer.scene.requestRender();
  }));
}

function updateEarthViewerControls() {
  selectors.earthViewerControls.forEach((button) => {
    const action = button.dataset.earthViewerAction;
    button.hidden = (action === "pin" && earthViewerMode !== "normal")
      || (action === "restore" && earthViewerMode === "normal")
      || (action === "expand" && earthViewerMode === "expanded");
    button.setAttribute("aria-pressed", String((action === "pin" && earthViewerMode === "pinned") || (action === "expand" && earthViewerMode === "expanded")));
  });
}

function setEarthViewerMode(nextMode, { focus = true } = {}) {
  if (!selectors.earthViewerShell || !["normal", "pinned", "expanded"].includes(nextMode)) return false;
  earthViewerMode = nextMode;
  selectors.earthViewerShell.dataset.earthViewerMode = nextMode;
  if (nextMode === "expanded") {
    earthViewerPreviousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  } else {
    document.body.style.overflow = earthViewerPreviousBodyOverflow;
  }
  updateEarthViewerControls();
  resizeEarthViewer();
  if (focus) {
    const focusAction = nextMode === "normal" ? "pin" : "restore";
    selectors.earthViewerShell.querySelector(`[data-earth-viewer-action="${focusAction}"]:not([hidden])`)?.focus();
  }
  return true;
}

function initializeEarthViewerToolbar() {
  if (earthViewerToolbarInitialized || !selectors.earthViewerShell || !selectors.earthViewerControls.length) return;
  updateEarthViewerControls();
  selectors.earthViewerControls.forEach((button) => button.addEventListener("click", () => {
    const action = button.dataset.earthViewerAction;
    if (action === "reset") setCesiumCameraForRegion(activeRegionId);
    else if (action === "pin") setEarthViewerMode("pinned");
    else if (action === "expand") setEarthViewerMode("expanded");
    else if (action === "restore") setEarthViewerMode("normal");
  }));
  document.addEventListener("keydown", earthViewerEscapeHandler);
  if (window.ResizeObserver) {
    earthViewerResizeObserver = new ResizeObserver(resizeEarthViewer);
    earthViewerResizeObserver.observe(selectors.earthViewerShell);
  }
  earthViewerToolbarInitialized = true;
}

window.addEventListener("pagehide", () => {
  earthViewerResizeObserver?.disconnect();
  earthViewerResizeObserver = null;
  document.removeEventListener("keydown", earthViewerEscapeHandler);
  if (earthViewerMode === "expanded") document.body.style.overflow = earthViewerPreviousBodyOverflow;
}, { once: true });

function showCesiumFallback(message) {
  updateText(selectors.cesiumFallback, message);
  selectors.cesiumFallback?.classList.add("is-error");
}

function showObservatoryMessage(message, type = "info") {
  updateText(selectors.cesiumFallback, message);
  selectors.cesiumFallback?.classList.toggle("is-error", type === "error" || type === "warning");
}

function calculateMoonSunDirection(ephemeris) {
  return window.PCSMoonLighting?.calculateMoonSunDirection(ephemeris) || null;
}

function applyMoonLighting(ephemeris) {
  if (!cesiumViewer || activeCelestialTargetId !== "moon" || !window.Cesium) return false;
  const geometry = calculateMoonSunDirection(ephemeris);
  if (!geometry) {
    clearMoonLighting();
    return false;
  }
  const source = geometry.moon_to_sun_display_direction;
  moonDirectionalLight = new Cesium.DirectionalLight({
    // Cesium expects the direction in which rays travel, opposite Moon-to-Sun.
    direction: Cesium.Cartesian3.normalize(new Cesium.Cartesian3(-source.x, -source.y, -source.z), new Cesium.Cartesian3()),
    color: new Cesium.Color(1.0, 0.985, 0.94, 1.0),
    intensity: 1.2,
  });
  cesiumViewer.scene.light = moonDirectionalLight;
  cesiumViewer.scene.globe.enableLighting = true;
  moonLightingActive = true;
  lastMoonLightingTimestamp = ephemeris.calculation_time || ephemeris.observed_at || new Date().toISOString();
  return true;
}

function updateMoonPhaseLighting(ephemeris = latestMoonEphemeris) {
  if (!ephemeris || activeCelestialTargetId !== "moon") return false;
  return applyMoonLighting(ephemeris);
}

function clearMoonLighting() {
  if (cesiumViewer && !cesiumViewer.isDestroyed() && moonDirectionalLight && cesiumViewer.scene.light === moonDirectionalLight) {
    cesiumViewer.scene.light = defaultSceneLight || new Cesium.SunLight();
  }
  moonDirectionalLight = null;
  moonLightingActive = false;
  lastMoonLightingTimestamp = null;
}

function restoreEarthLighting() {
  if (!cesiumViewer || cesiumViewer.isDestroyed()) return;
  clearMoonLighting();
  cesiumViewer.scene.light = defaultSceneLight || cesiumViewer.scene.light;
  cesiumViewer.scene.globe.enableLighting = true;
}

function clearMoonLandingSites() {
  geographicMarkers.removeLayer("moon-landing-sites");
  moonLandingSiteEntities = [];
}

function showMoonLandingSites() {
  clearMoonLandingSites();
  if (!cesiumViewer || activeCelestialTargetId !== "moon") return;
  const sites = [
    ["Apollo 11", -156.527, 0.674], ["Apollo 12", 156.579, -3.013],
    ["Apollo 14", 162.529, -3.645], ["Apollo 15", -176.367, 26.132],
    ["Apollo 16", -164.499, -8.973], ["Apollo 17", -149.229, 20.191],
  ];
  moonLandingSiteEntities = sites.map(([name, longitude, latitude]) => upsertGeographicEntity({
    layerId: "moon-landing-sites",
    markerId: name,
    coordinates: { longitude, latitude, height: 100 },
    type: "point+label",
    label: name,
    entityOptions: {
      name,
      point: { pixelSize: 8, color: Cesium.Color.CYAN, outlineColor: Cesium.Color.BLACK, outlineWidth: 2 },
      label: { text: name, font: "12px sans-serif", fillColor: Cesium.Color.WHITE, outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -18) },
    },
  })).filter(Boolean);
}

function clearEarthImagery() {
  earthImageryErrorUnsubscribe?.();
  earthImageryErrorUnsubscribe = null;
  if (earthBaseLayer && cesiumViewer && !cesiumViewer.isDestroyed()) {
    cesiumViewer.imageryLayers.remove(earthBaseLayer, true);
  }
  earthBaseLayer = null;
}

function clearCelestialScene() {
  satelliteTextureGeneration += 1;
  celestialImageryErrorUnsubscribe?.();
  celestialImageryErrorUnsubscribe = null;
  celestialEventRemovers.forEach((removeListener) => removeListener?.());
  celestialEventRemovers = [];
  celestialAnimationTimers.forEach((timerId) => {
    window.clearInterval(timerId);
    window.clearTimeout(timerId);
  });
  celestialAnimationTimers = [];
  if (celestialImageryLayer && cesiumViewer && !cesiumViewer.isDestroyed()) {
    cesiumViewer.imageryLayers.remove(celestialImageryLayer, true);
  }
  celestialImageryLayer = null;
  if (celestialDiscEntity && cesiumViewer && !cesiumViewer.isDestroyed()) {
    cesiumViewer.entities.remove(celestialDiscEntity);
  }
  celestialDiscEntity = null;
  if (cesiumViewer && !cesiumViewer.isDestroyed()) {
    celestialSatelliteEntities.forEach((entity) => cesiumViewer.entities.remove(entity));
  }
  celestialSatelliteEntities = [];
  if (cesiumViewer && !cesiumViewer.isDestroyed()) {
    celestialSatellitePrimitives.forEach((primitive) => cesiumViewer.scene.primitives.remove(primitive));
  }
  celestialSatellitePrimitives = [];
  if (cesiumViewer && !cesiumViewer.isDestroyed()) {
    celestialRingPrimitives.forEach((primitive) => cesiumViewer.scene.primitives.remove(primitive));
    celestialDataSources.forEach((dataSource) => cesiumViewer.dataSources.remove(dataSource, true));
  }
  celestialRingPrimitives = [];
  celestialDataSources = [];
  if (selectors.planetScientificPreview) selectors.planetScientificPreview.hidden = true;
  if (selectors.planetScientificImage) {
    selectors.planetScientificImage.removeAttribute("src");
    selectors.planetScientificImage.alt = "";
  }
  sunVisualizationActive = false;
}

function clearCelestialImagery() {
  clearCelestialScene();
}

function cancelPlanetImageryLoad() {
  planetImageryRequestId += 1;
  planetImageryRequestController?.abort();
  planetImageryRequestController = null;
}

function planetProductTypeLabel(value) {
  return ({
    global_mosaic: "Global scientific mosaic",
    radar_map: "Radar-derived surface map",
    radar_topography_map: "Radar/topography-derived surface map",
    atmosphere_map: "Reconstructed global atmosphere map",
    observation_disc: "Mission observation image",
    ring_texture: "Mission-derived ring texture",
  })[value] || value || "Unavailable";
}

function renderPlanetImageryMetadata(config, result = null, unavailable = false) {
  const date = result?.observed_at || result?.product_date || config.imageryDate || config.productDate;
  const values = {
    source: result?.source || config.sourceAgency,
    mission: result?.mission || config.mission,
    instrument: result?.instrument || config.instrument || "Not published",
    product: result?.product || config.productName,
    product_type: planetProductTypeLabel(result?.product_type) || config.productType,
    projection: result?.projection || config.projection,
    date: date ? String(date).slice(0, 10) : "Not published",
    status: unavailable ? "Scientific imagery unavailable" : result?.local_fallback
      ? `Official packaged source asset active — Worker delivery unavailable (${result.local_asset_resolution})`
      : result?.status_label || config.statusLabel,
    attribution: result?.attribution || config.attribution,
  };
  selectors.planetImageryValues.forEach((element) => {
    element.textContent = values[element.dataset.planetImageryValue] || "Unavailable";
  });
}

function localPlanetaryFallbackMetadata(config) {
  const asset = LOCAL_PLANETARY_ASSET_FALLBACKS[config.id];
  if (!asset) return null;
  return {
    success: true,
    body: config.id,
    source: config.sourceAgency,
    mission: config.mission,
    instrument: config.instrument || null,
    product: config.productName,
    product_type: config.productType,
    projection: config.projection,
    image_url: asset.path,
    attribution: config.attribution,
    status: "archival-local-fallback",
    local_fallback: true,
    local_asset_resolution: asset.resolution,
    local_asset_sha256: asset.sha256,
  };
}

function packagedPlanetMapMetadata(config) {
  const map = packagedGlobeOf(config.id);
  if (!map) return null;
  return {
    success: true, body: config.id, source: config.sourceAgency, mission: config.mission,
    instrument: config.instrument || null, product: map.product, product_type: config.productType,
    projection: config.projection, image_url: map.path, attribution: config.attribution,
    status: "archival-packaged-map", packaged_map: true, ...map.about,
  };
}

function showPlanetImageryFallback(targetId) {
  const config = PLANET_IMAGERY_CONFIG[targetId];
  if (!config || !cesiumViewer) return;
  const fallbackMessage = targetId === "mercury" ? "Mercury imagery unavailable" : config.fallbackMessage;
  clearCelestialScene();
  cesiumViewer.scene.globe.show = true;
  cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString(targetId === "mercury" ? "#777777" : config.fallbackColor);
  renderPlanetaryRings(config);
  renderPlanetImageryMetadata(config, null, true);
  updateText(selectors.planetImageryStatus, fallbackMessage);
  updateText(selectors.solarSystemStatus, fallbackMessage);
  showObservatoryMessage(fallbackMessage, "warning");
}

function preloadPlanetImage(url) {
  const cached = celestialImageCache.get(url);
  if (cached) {
    cached.lastUsed = Date.now();
    return cached.promise;
  }
  const entry = { lastUsed: Date.now(), promise: null };
  entry.promise = new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.crossOrigin = "anonymous";
    image.onload = () => {
      entry.lastUsed = Date.now();
      resolve(image);
    };
    image.onerror = () => {
      celestialImageCache.delete(url);
      reject(new Error("planet image failed to load"));
    };
    image.src = url;
  });
  celestialImageCache.set(url, entry);
  trimCelestialImageCache(url);
  return entry.promise;
}

function trimCelestialImageCache(protectedKey) {
  if (celestialImageCache.size > MAX_CELESTIAL_IMAGE_CACHE_ENTRIES) {
    const removable = [...celestialImageCache.entries()]
      .filter(([key]) => key !== protectedKey)
      .sort((left, right) => left[1].lastUsed - right[1].lastUsed)[0];
    if (removable) celestialImageCache.delete(removable[0]);
  }
}

function maximumSafeCelestialTextureWidth() {
  const canvas = cesiumViewer?.scene?.canvas;
  const webgl = canvas?.getContext("webgl2") || canvas?.getContext("webgl");
  const rendererLimit = webgl ? Number(webgl.getParameter(webgl.MAX_TEXTURE_SIZE)) : 2048;
  const deviceMemory = Number(navigator.deviceMemory) || 4;
  const mobile = window.matchMedia("(max-width: 820px)").matches;
  const memoryLimit = mobile || deviceMemory <= 2 ? 2048 : deviceMemory <= 4 ? 4096 : 8192;
  return Math.min(rendererLimit, memoryLimit, 8192);
}

function loadCelestialTextureVariant(variant) {
  if (variant.image_url) return preloadPlanetImage(variant.image_url);
  if (variant.assembly !== "horizontal" || !Array.isArray(variant.tile_urls) || variant.tile_urls.length < 2) {
    return Promise.reject(new Error("unsupported celestial texture assembly"));
  }
  const cacheKey = `horizontal:${variant.tile_urls.join("|")}`;
  const cached = celestialImageCache.get(cacheKey);
  if (cached) {
    cached.lastUsed = Date.now();
    return cached.promise;
  }
  const entry = { lastUsed: Date.now(), promise: null };
  entry.promise = Promise.all(variant.tile_urls.map(preloadPlanetImage)).then((tiles) => {
    const canvas = document.createElement("canvas");
    canvas.width = variant.width;
    canvas.height = variant.height;
    const context = canvas.getContext("2d", { alpha: false });
    const tileWidth = variant.width / tiles.length;
    tiles.forEach((tile, index) => context.drawImage(tile, index * tileWidth, 0, tileWidth, variant.height));
    entry.lastUsed = Date.now();
    return canvas;
  }).catch((error) => {
    celestialImageCache.delete(cacheKey);
    throw error;
  });
  celestialImageCache.set(cacheKey, entry);
  trimCelestialImageCache(cacheKey);
  return entry.promise;
}

function selectCelestialTextureSequence(metadata) {
  const variants = Array.isArray(metadata.texture_variants)
    ? metadata.texture_variants
      .filter((variant) => Number.isFinite(Number(variant.width))
        && (variant.image_url || (variant.assembly === "horizontal" && variant.tile_urls?.length)))
      .sort((left, right) => left.width - right.width)
    : [];
  if (!variants.length) return [{ image_url: metadata.image_url, width: null, height: null, quality: "native" }];
  const preview = variants[0];
  const safeWidth = maximumSafeCelestialTextureWidth();
  const full = variants.filter((variant) => variant.width <= safeWidth).at(-1) || preview;
  return full.width === preview.width ? [preview] : [preview, full];
}

function selectPrimaryObservationProduct(bodyId, preferredMode = null) {
  if (bodyId === "sun") {
    const fallbackOrder = ["hmi-continuum", "aia-193", "aia-171", "aia-304"];
    return [...new Set([preferredMode, ...fallbackOrder].filter((mode) => SOLAR_IMAGE_MODE_LABELS[mode]))];
  }
  if (bodyId === "jupiter") return [PLANET_IMAGERY_CONFIG.jupiter.productName];
  return [];
}

function createCircularAlphaTexture(image, radiusRatio = 0.465) {
  const sourceWidth = image.naturalWidth || image.width;
  const sourceHeight = image.naturalHeight || image.height;
  const size = Math.min(sourceWidth, sourceHeight);
  const sourceX = Math.round((sourceWidth - size) / 2);
  const sourceY = Math.round((sourceHeight - size) / 2);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.clearRect(0, 0, size, size);
  context.drawImage(image, sourceX, sourceY, size, size, 0, 0, size, size);
  const pixels = context.getImageData(0, 0, size, size);
  const center = (size - 1) / 2;
  const radius = size * radiusRatio;
  const feather = Math.max(2, size * 0.004);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const distance = Math.hypot(x - center, y - center);
      const alphaIndex = (y * size + x) * 4 + 3;
      if (distance >= radius) pixels.data[alphaIndex] = 0;
      else if (distance > radius - feather) {
        pixels.data[alphaIndex] = Math.round(pixels.data[alphaIndex] * (radius - distance) / feather);
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

function renderObservationDisc(config, image, metadata) {
  if (!cesiumViewer || cesiumViewer.isDestroyed()) return false;
  clearCelestialScene();
  cesiumViewer.scene.globe.show = false;
  cesiumViewer.scene.globe.enableLighting = false;
  cesiumViewer.scene.skyAtmosphere.show = false;
  const radiusRatio = config.discRadiusRatio || 0.465;
  const texture = createCircularAlphaTexture(image, radiusRatio);
  const displaySize = window.matchMedia("(max-width: 820px)").matches ? 360 : 720;
  // Documented exception: this is a non-geographic, screen-facing observation disc at Cartesian3.ZERO.
  // The globe is hidden in this mode, so Earth-side occlusion and the geographic marker pipeline do not apply.
  celestialDiscEntity = cesiumViewer.entities.add({
    name: `${config.displayName} observation disc`,
    position: Cesium.Cartesian3.ZERO,
    billboard: {
      image: texture,
      width: displaySize,
      height: displaySize,
      verticalOrigin: Cesium.VerticalOrigin.CENTER,
      horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      scaleByDistance: new Cesium.NearFarScalar(1000000, 1.08, 50000000, 0.82),
    },
  });
  const observedAt = formatAstronomyValue(metadata.observed_at || metadata.product_date);
  if (config.id === "sun") {
    const message = `Live / latest available solar observation — ${metadata.instrument}, ${metadata.wavelength}. Observation time: ${observedAt}. Source: ${metadata.source}. Observation disc — not a complete 3D solar surface.`;
    updateText(selectors.solarSystemStatus, message);
    showObservatoryMessage(message, "info");
  } else {
    updateText(selectors.planetImageryStatus, "Observation disc — not used as a global texture.");
    updateText(selectors.solarSystemStatus,
      `${metadata.product}. Observation disc — not used as a global texture. ${metadata.attribution}`);
  }
  return true;
}

async function validateCelestialTexture(config, metadata, preloadedImage = null) {
  const image = preloadedImage || await preloadPlanetImage(metadata.image_url);
  const projection = String(metadata.projection || config.projection || "").toLowerCase();
  const globalProjection = ["equirectangular", "simple_cylindrical", "simple cylindrical"].includes(projection);
  const textureWidth = image.naturalWidth || image.width;
  const textureHeight = image.naturalHeight || image.height;
  const aspectRatio = textureWidth / textureHeight;
  const wholeGlobe = config.renderMode === "globe-texture" || metadata.packaged_map;
  if (wholeGlobe && !globalProjection) {
    return { valid: false, reason: "unsupported projection", image, aspectRatio };
  }
  if (wholeGlobe && Math.abs(aspectRatio - 2) > 0.02) {
    return { valid: false, reason: "unsupported projection — global texture must be 2:1", image, aspectRatio };
  }
  return { valid: true, image, aspectRatio };
}

function createRingGeometry(innerRadius, outerRadius, segments = 192) {
  const positions = new Float64Array((segments + 1) * 2 * 3);
  const indices = new Uint32Array(segments * 6);
  for (let index = 0; index <= segments; index += 1) {
    const angle = (index / segments) * Math.PI * 2;
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const offset = index * 6;
    positions.set([0, cosine * innerRadius, sine * innerRadius, 0, cosine * outerRadius, sine * outerRadius], offset);
    if (index < segments) {
      const vertex = index * 2;
      indices.set([vertex, vertex + 1, vertex + 2, vertex + 1, vertex + 3, vertex + 2], index * 6);
    }
  }
  return new Cesium.Geometry({
    attributes: { position: new Cesium.GeometryAttribute({
      componentDatatype: Cesium.ComponentDatatype.DOUBLE,
      componentsPerAttribute: 3,
      values: positions,
    }) },
    indices,
    primitiveType: Cesium.PrimitiveType.TRIANGLES,
    boundingSphere: Cesium.BoundingSphere.fromVertices(positions),
  });
}

function renderPlanetaryRings(config, overEquator = false) {
  if (!config.supportsRings || !config.ringInnerRadius || !cesiumViewer) return;
  const normalizedRadius = 6378137;
  const tilt = Cesium.Math.toRadians(config.axialOrientation || 0);
  const bands = [
    [config.ringInnerRadius, config.ringInnerRadius + 0.18, 0.18],
    [config.ringInnerRadius + 0.24, config.ringOuterRadius - 0.22, config.ringOpacity || 0.3],
    [config.ringOuterRadius - 0.16, config.ringOuterRadius, 0.14],
  ];
  bands.forEach(([inner, outer, opacity]) => {
    const geometry = createRingGeometry(inner * normalizedRadius, outer * normalizedRadius);
    const instance = new Cesium.GeometryInstance({
      geometry,
      attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(new Cesium.Color(0.82, 0.74, 0.55, opacity)) },
    });
    const primitive = cesiumViewer.scene.primitives.add(new Cesium.Primitive({
      geometryInstances: instance,
      appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: true, closed: false }),
      asynchronous: false,
      modelMatrix: Cesium.Matrix4.fromRotationTranslation(Cesium.Matrix3.fromRotationY(overEquator ? Math.PI / 2 : tilt)),
    }));
    celestialRingPrimitives.push(primitive);
  });
}

function createSeamSafeGlobalTexture(image, blendColumns = 2) {
  const width = image.naturalWidth || image.width;
  const height = image.naturalHeight || image.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height);
  const columns = Math.max(1, Math.min(blendColumns, Math.floor(width / 4)));
  for (let y = 0; y < height; y += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      const leftInner = (y * width + columns) * 4 + channel;
      const rightInner = (y * width + width - columns - 1) * 4 + channel;
      const seamValue = Math.round((pixels.data[leftInner] + pixels.data[rightInner]) / 2);
      for (let column = 0; column < columns; column += 1) {
        const amount = columns === 1 ? 1 : 1 - column / columns;
        const left = (y * width + column) * 4 + channel;
        const right = (y * width + width - column - 1) * 4 + channel;
        pixels.data[left] = Math.round(pixels.data[left] * (1 - amount) + seamValue * amount);
        pixels.data[right] = Math.round(pixels.data[right] * (1 - amount) + seamValue * amount);
      }
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

async function renderGlobalBodyTexture(config, metadata, image, requestId) {
  if (metadata.use_preloaded_image) {
    if (requestId !== planetImageryRequestId || activeCelestialTargetId !== config.id) return false;
    cesiumViewer.scene.globe.show = false;
    celestialDiscEntity = cesiumViewer.entities.add({
      name: `${config.displayName} validated global texture`,
      position: Cesium.Cartesian3.ZERO,
      ellipsoid: {
        radii: Cesium.Ellipsoid.WGS84.radii,
        material: new Cesium.ImageMaterialProperty({ image, transparent: false }),
        outline: false,
      },
    });
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    updateText(selectors.planetImageryStatus, `Validated ${width} x ${height} 2:1 global texture active.`);
    return true;
  }
  if (config.seamBlendColumns) {
    const textureCanvas = createSeamSafeGlobalTexture(image, config.seamBlendColumns);
    if (requestId !== planetImageryRequestId || activeCelestialTargetId !== config.id) return false;
    cesiumViewer.scene.globe.show = false;
    celestialDiscEntity = cesiumViewer.entities.add({
      name: `${config.displayName} validated global texture`,
      position: Cesium.Cartesian3.ZERO,
      ellipsoid: {
        radii: Cesium.Ellipsoid.WGS84.radii,
        material: new Cesium.ImageMaterialProperty({
          image: textureCanvas,
          transparent: false,
        }),
        outline: false,
      },
    });
    updateText(selectors.planetImageryStatus, "Validated 2:1 global texture active on ellipsoid material.");
    return true;
  }
  const textureSource = metadata.image_url;
  const provider = await Cesium.SingleTileImageryProvider.fromUrl(textureSource, {
    rectangle: Cesium.Rectangle.fromDegrees(-180, -90, 180, 90),
    credit: `${metadata.attribution} — ${metadata.product}`,
  });
  if (requestId !== planetImageryRequestId || activeCelestialTargetId !== config.id) return false;
  celestialImageryLayer = cesiumViewer.imageryLayers.addImageryProvider(provider, 0);
  celestialImageryErrorUnsubscribe = provider.errorEvent.addEventListener(() => {
    if (activeCelestialTargetId === config.id) showPlanetImageryFallback(config.id);
  });
  cesiumViewer.scene.globe.show = true;
  celestialImageryLayer.minificationFilter = Cesium.TextureMinificationFilter.LINEAR;
  celestialImageryLayer.magnificationFilter = Cesium.TextureMagnificationFilter.LINEAR;
  updateText(selectors.planetImageryStatus, "Validated 2:1 global texture active.");
  return true;
}

function releaseActiveCelestialTexture() {
  celestialImageryErrorUnsubscribe?.();
  celestialImageryErrorUnsubscribe = null;
  if (celestialImageryLayer && cesiumViewer && !cesiumViewer.isDestroyed()) {
    cesiumViewer.imageryLayers.remove(celestialImageryLayer, true);
  }
  celestialImageryLayer = null;
  if (celestialDiscEntity && cesiumViewer && !cesiumViewer.isDestroyed()) {
    cesiumViewer.entities.remove(celestialDiscEntity);
  }
  celestialDiscEntity = null;
}

function renderScientificPreview(config, metadata, image) {
  cesiumViewer.scene.globe.show = true;
  cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString(config.fallbackColor);
  renderPlanetaryRings(config);
  if (selectors.planetScientificPreview && selectors.planetScientificImage) {
    selectors.planetScientificImage.src = metadata.image_url;
    selectors.planetScientificImage.alt = `${config.displayName} — ${metadata.product} scientific observation preview`;
    selectors.planetScientificImage.width = image.naturalWidth;
    selectors.planetScientificImage.height = image.naturalHeight;
    selectors.planetScientificPreview.hidden = false;
    updateText(selectors.planetScientificPreviewNote,
      `${metadata.projection}: non-global observation imagery — not used as a globe texture. ${metadata.attribution}`);
  }
  updateText(selectors.planetImageryStatus, "Scientific Observation Preview active — unsupported as a global texture.");
  return true;
}

async function applyPlanetTexture(config, metadata, requestId, preloadedImage = null) {
  const validation = await validateCelestialTexture(config, metadata, preloadedImage);
  if (requestId !== planetImageryRequestId || activeCelestialTargetId !== config.id) return false;
  if (!validation.valid) {
    updateText(selectors.planetImageryStatus, validation.reason);
    return renderScientificPreview(config, metadata, validation.image);
  }
  if (config.renderMode === "globe-texture" || metadata.packaged_map) {
    const rendered = await renderGlobalBodyTexture(config, metadata, validation.image, requestId);
    if (rendered) renderPlanetaryRings(config, true);
    return rendered;
  }
  if (config.renderMode === "observation-disc") {
    const rendered = renderObservationDisc(config, validation.image, metadata);
    if (selectors.planetScientificPreview && selectors.planetScientificImage) {
      selectors.planetScientificImage.src = metadata.image_url;
      selectors.planetScientificImage.alt = `${config.displayName} — ${metadata.product}`;
      selectors.planetScientificPreview.hidden = false;
      updateText(selectors.planetScientificPreviewNote,
        `${metadata.projection}: Observation disc — not used as a global texture. ${metadata.attribution}`);
    }
    return rendered;
  }
  if (config.renderMode === "scientific-preview") return renderScientificPreview(config, metadata, validation.image);
  showPlanetImageryFallback(config.id);
  return false;
}

async function loadPlanetImagery(targetId, packagedOnly = false) {
  const config = PLANET_IMAGERY_CONFIG[targetId];
  if (!config || !cesiumViewer) return false;
  clearCelestialImagery();
  const requestId = planetImageryRequestId;
  planetImageryRequestController = new AbortController();
  renderPlanetImageryMetadata(config);
  updateText(selectors.solarSystemStatus, `Loading ${config.displayName} scientific imagery…`);
  try {
    let metadata = packagedOnly ? localPlanetaryFallbackMetadata(config)
      : planetImageryCache.get(targetId) || (config.packagedMap ? packagedPlanetMapMetadata(config) : null);
    if (!metadata) {
      try {
        const versionQuery = config.textureVersion ? `?v=${encodeURIComponent(config.textureVersion)}` : "";
        const response = await fetch(`${ASTRONOMY_PROXY_BASE}/api/astronomy/planet-image/${targetId}${versionQuery}`, {
          signal: planetImageryRequestController.signal,
          headers: { accept: "application/json" },
          cache: "no-store",
        });
        if (!response.ok) throw new Error("planet metadata unavailable");
        metadata = await response.json();
        if (!metadata.success || !metadata.image_url) throw new Error("planet image unavailable");
      } catch (proxyError) {
        metadata = localPlanetaryFallbackMetadata(config);
        if (!metadata) throw proxyError;
      }
      planetImageryCache.set(targetId, metadata);
    }
    if (requestId !== planetImageryRequestId || activeCelestialTargetId !== targetId) return false;
    const textureSequence = selectCelestialTextureSequence(metadata);
    const previewTexture = textureSequence[0];
    const usesProgressiveTextures = Array.isArray(metadata.texture_variants);
    const previewMetadata = {
      ...metadata,
      image_url: previewTexture.image_url || metadata.image_url,
      use_preloaded_image: usesProgressiveTextures,
    };
    const previewImage = await loadCelestialTextureVariant(previewTexture);
    const applied = await applyPlanetTexture(config, previewMetadata, requestId, previewImage);
    if (!applied) return false;
    renderPlanetImageryMetadata(config, metadata);
    const fullTexture = textureSequence[1];
    if (fullTexture && requestId === planetImageryRequestId && activeCelestialTargetId === targetId) {
      updateText(selectors.planetImageryStatus,
        `${previewTexture.width} x ${previewTexture.height} preview active; loading ${fullTexture.width} x ${fullTexture.height} texture…`);
      try {
        const fullImage = await loadCelestialTextureVariant(fullTexture);
        if (requestId === planetImageryRequestId && activeCelestialTargetId === targetId) {
          releaseActiveCelestialTexture();
          await applyPlanetTexture(config, {
            ...metadata,
            image_url: fullTexture.image_url || metadata.image_url,
            use_preloaded_image: true,
          }, requestId, fullImage);
        }
      } catch {
        if (requestId === planetImageryRequestId && activeCelestialTargetId === targetId && !celestialImageryLayer && !celestialDiscEntity) {
          await applyPlanetTexture(config, previewMetadata, requestId, previewImage);
        }
        updateText(selectors.planetImageryStatus,
          `${previewTexture.width} x ${previewTexture.height} validated texture active; higher-resolution texture unavailable.`);
      }
    }
    if (metadata.local_fallback) {
      updateText(selectors.solarSystemStatus,
        `${config.displayName} official packaged source asset active; Worker delivery is unavailable. Source, projection, and SHA-256 are recorded locally.`);
      showObservatoryMessage(`${config.displayName} official source fallback active — not a generated texture.`, "warning");
    } else if (config.renderMode !== "observation-disc" || metadata.packaged_map) {
      updateText(selectors.solarSystemStatus, `${metadata.status_label || config.statusLabel} active. JPL numerical observations remain separate.`);
    }
    showObservatoryMessage(`${config.displayName} ${metadata.status_label || config.statusLabel.toLowerCase()} active.`);
    return true;
  } catch (error) {
    if (error.name === "AbortError" || requestId !== planetImageryRequestId || activeCelestialTargetId !== targetId) return false;
    if (!packagedOnly && config.packagedMap && !packagedPlanetMapFailures.has(targetId)) {
      packagedPlanetMapFailures.add(targetId);
      planetImageryCache.delete(targetId);
      return loadPlanetImagery(targetId);
    }
    if (!packagedOnly && LOCAL_PLANETARY_ASSET_FALLBACKS[targetId]) {
      planetImageryCache.delete(targetId);
      return loadPlanetImagery(targetId, true);
    }
    showPlanetImageryFallback(targetId);
    return false;
  }
}

function updateMoonStatusMessage() {
  if (activeCelestialTargetId !== "moon") return;
  if (moonImageryActive && moonLightingActive) {
    const message = "NASA/USGS lunar imagery active; illumination follows current ephemeris.";
    updateText(selectors.solarSystemStatus, message);
    showObservatoryMessage(message);
  } else {
    const message = "Scientific lunar imagery or phase geometry unavailable — preview mode active.";
    updateText(selectors.solarSystemStatus, message);
    showObservatoryMessage(message, "warning");
  }
}

function updateSunStatusMessage() {
  if (activeCelestialTargetId !== "sun") return;
  const message = solarImageryActive && activeSolarObservationPayload
    ? `Live / latest available solar observation — ${activeSolarObservationPayload.instrument}, ${activeSolarObservationPayload.wavelength}. Observation time: ${formatAstronomyValue(activeSolarObservationPayload.observed_at)}. Source: ${activeSolarObservationPayload.source}. Observation disc — not a complete 3D solar surface.`
    : "Solar observation imagery unavailable. Procedural-emissive fallback active — visualization only.";
  updateText(selectors.solarSystemStatus, message);
  showObservatoryMessage(message, solarImageryActive || sunVisualizationActive ? "info" : "warning");
  if (!solarImageryActive && solarNumericalActive) {
    updateText(selectors.solarImageError, "Live numerical observations active; latest solar imagery unavailable.");
  }
}

function sunHash3(x, y, z) {
  let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967295;
}

function sunSmoothStep(value) {
  return value * value * (3 - 2 * value);
}

function sunValueNoise3(x, y, z) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const z0 = Math.floor(z);
  const tx = sunSmoothStep(x - x0);
  const ty = sunSmoothStep(y - y0);
  const tz = sunSmoothStep(z - z0);
  const interpolate = (start, end, amount) => start + (end - start) * amount;
  const x00 = interpolate(sunHash3(x0, y0, z0), sunHash3(x0 + 1, y0, z0), tx);
  const x10 = interpolate(sunHash3(x0, y0 + 1, z0), sunHash3(x0 + 1, y0 + 1, z0), tx);
  const x01 = interpolate(sunHash3(x0, y0, z0 + 1), sunHash3(x0 + 1, y0, z0 + 1), tx);
  const x11 = interpolate(sunHash3(x0, y0 + 1, z0 + 1), sunHash3(x0 + 1, y0 + 1, z0 + 1), tx);
  return interpolate(interpolate(x00, x10, ty), interpolate(x01, x11, ty), tz);
}

function sunMultiScaleNoise(x, y, z) {
  let total = 0;
  let weight = 0.54;
  let scale = 3.15;
  let normalization = 0;
  for (let octave = 0; octave < 4; octave += 1) {
    total += sunValueNoise3(x * scale + 17.3, y * scale - 8.7, z * scale + 31.1) * weight;
    normalization += weight;
    scale *= 2.07;
    weight *= 0.48;
  }
  return total / normalization;
}

function createSunVisualizationTexture() {
  if (sunVisualizationTextureUrl) return sunVisualizationTextureUrl;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  const pixels = context.createImageData(canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const index = (y * canvas.width + x) * 4;
      const longitude = x / (canvas.width - 1) * Math.PI * 2;
      const latitude = (y / (canvas.height - 1) - 0.5) * Math.PI;
      const latitudeRadius = Math.cos(latitude);
      const sphereX = latitudeRadius * Math.cos(longitude);
      const sphereY = Math.sin(latitude);
      const sphereZ = latitudeRadius * Math.sin(longitude);
      const noise = sunMultiScaleNoise(sphereX, sphereY, sphereZ);
      const disturbance = (noise - 0.5) * 2;
      pixels.data[index] = Math.round(252 + disturbance * 3);
      pixels.data[index + 1] = Math.round(203 + disturbance * 18);
      pixels.data[index + 2] = Math.round(92 + disturbance * 15);
      pixels.data[index + 3] = 255;
    }
  }
  context.putImageData(pixels, 0, 0);
  sunVisualizationTextureUrl = canvas.toDataURL("image/png");
  return sunVisualizationTextureUrl;
}

function renderSunLimbGlow() {
  if (!cesiumViewer || cesiumViewer.isDestroyed()) return;
  const radii = Cesium.Ellipsoid.WGS84.radii;
  const glowScale = 1.012;
  celestialDiscEntity = cesiumViewer.entities.add({
    name: "Procedural solar limb glow",
    position: Cesium.Cartesian3.ZERO,
    ellipsoid: {
      radii: new Cesium.Cartesian3(radii.x * glowScale, radii.y * glowScale, radii.z * glowScale),
      material: new Cesium.Color(1, 0.72, 0.28, 0.055),
      outline: false,
    },
  });
}

async function loadSunVisualization() {
  if (!cesiumViewer || activeCelestialTargetId !== "sun") return false;
  clearCelestialImagery();
  cesiumViewer.scene.globe.show = true;
  cesiumViewer.scene.globe.enableLighting = false;
  cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#f6a623");
  try {
    const provider = await Cesium.SingleTileImageryProvider.fromUrl(createSunVisualizationTexture(), {
      rectangle: Cesium.Rectangle.fromDegrees(-180, -90, 180, 90),
      credit: "PCS procedural photospheric visualization — not a live observation",
    });
    if (activeCelestialTargetId !== "sun") return false;
    celestialImageryLayer = cesiumViewer.imageryLayers.addImageryProvider(provider, 0);
    celestialImageryLayer.minificationFilter = Cesium.TextureMinificationFilter.LINEAR;
    celestialImageryLayer.magnificationFilter = Cesium.TextureMagnificationFilter.LINEAR;
    celestialImageryLayer.contrast = 0.94;
    celestialImageryLayer.saturation = 0.88;
    renderSunLimbGlow();
    celestialImageryErrorUnsubscribe = provider.errorEvent.addEventListener(() => {
      if (activeCelestialTargetId !== "sun") return;
      clearCelestialImagery();
      cesiumViewer.scene.globe.show = true;
      cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#f6a623");
      updateSunStatusMessage();
    });
    sunVisualizationActive = true;
    updateSunStatusMessage();
    return true;
  } catch {
    sunVisualizationActive = false;
    updateSunStatusMessage();
    return false;
  }
}

function renderMoonImageryMetadata(status) {
  const values = {
    source: LUNAR_IMAGERY_CONFIG.source,
    product: LUNAR_IMAGERY_CONFIG.packagedMap && !moonPackagedMapFailed ? LUNAR_IMAGERY_CONFIG.packagedMap.product : LUNAR_IMAGERY_CONFIG.product,
    mosaic_date: LUNAR_IMAGERY_CONFIG.mosaicDate,
    status,
    attribution: LUNAR_IMAGERY_CONFIG.attribution,
  };
  selectors.moonImageryValues.forEach((element) => {
    element.textContent = values[element.dataset.moonImageryValue] || "Unavailable";
  });
}

async function loadMoonImagery(useProxy = false) {
  moonImageryActive = false;
  clearCelestialImagery();
  renderMoonImageryMetadata("Loading");
  try {
    const packagedMap = !useProxy && LUNAR_IMAGERY_CONFIG.packagedMap && !moonPackagedMapFailed ? LUNAR_IMAGERY_CONFIG.packagedMap : null;
    const provider = await Cesium.SingleTileImageryProvider.fromUrl(useProxy ? `${ASTRONOMY_PROXY_BASE}/api/astronomy/lunar-image` : packagedMap?.path || LUNAR_IMAGERY_CONFIG.url, {
      rectangle: Cesium.Rectangle.fromDegrees(-180, -90, 180, 90),
      credit: `${LUNAR_IMAGERY_CONFIG.attribution} · ${LUNAR_IMAGERY_CONFIG.product}`,
    });
    if (activeCelestialTargetId !== "moon") return false;
    celestialImageryLayer = cesiumViewer.imageryLayers.addImageryProvider(provider, 0);
    celestialImageryErrorUnsubscribe = provider.errorEvent.addEventListener(() => {
      if (activeCelestialTargetId !== "moon") return;
      moonImageryActive = false;
      clearCelestialImagery();
      renderMoonImageryMetadata("Unavailable — preview sphere active");
      updateMoonStatusMessage();
    });
    moonImageryActive = true;
    renderMoonImageryMetadata("Validated scientific imagery active");
    updateMoonStatusMessage();
    return true;
  } catch {
    if (activeCelestialTargetId !== "moon") return false;
    if (!useProxy && LUNAR_IMAGERY_CONFIG.packagedMap && !moonPackagedMapFailed) {
      moonPackagedMapFailed = true;
      return loadMoonImagery();
    }
    if (!useProxy) return loadMoonImagery(true);
    renderMoonImageryMetadata("Unavailable — preview sphere active");
    updateMoonStatusMessage();
    return false;
  }
}

async function setEarthImageryMode(mode = "highResolution") {
  if (!cesiumViewer || !window.Cesium) return;
  clearEarthImagery();
  try {
    let provider;
    if (mode === "highResolution") {
      const config = EARTH_IMAGERY_CONFIG.highResolution;
      provider = new Cesium.UrlTemplateImageryProvider({
        url: config.url, credit: config.credit, maximumLevel: config.maximumLevel,
        tilingScheme: new Cesium.WebMercatorTilingScheme(), enablePickFeatures: false,
      });
      earthImageryErrorUnsubscribe = provider.errorEvent.addEventListener(() => {
        if (activeCelestialTargetId === "earth") void setEarthImageryMode("fallback");
      });
    } else {
      provider = await Cesium.TileMapServiceImageryProvider.fromUrl(
        Cesium.buildModuleUrl(EARTH_IMAGERY_CONFIG.fallback.assetPath),
      );
    }
    if (activeCelestialTargetId !== "earth") return;
    earthBaseLayer = cesiumViewer.imageryLayers.addImageryProvider(provider, 0);
    showObservatoryMessage(mode === "fallback"
      ? "High-resolution imagery unavailable — fallback layer active."
      : "High-resolution tiled Earth imagery active. Visualization only.", mode === "fallback" ? "warning" : "info");
  } catch (error) {
    if (mode !== "fallback") return setEarthImageryMode("fallback");
    showObservatoryMessage("Earth imagery unavailable. Base globe remains active.", "error");
  }
}

async function initializeCesiumGlobe() {
  if (!selectors.cesiumGlobe) {
    return;
  }

  if (!window.Cesium) {
    showCesiumFallback("3D Earth unavailable. PCS data display remains operational.");
    return;
  }

  try {
    cesiumViewer = new Cesium.Viewer(selectors.cesiumGlobe, {
      animation: false,
      baseLayer: false,
      baseLayerPicker: false,
      fullscreenButton: false,
      geocoder: false,
      homeButton: false,
      infoBox: false,
      navigationHelpButton: false,
      sceneModePicker: false,
      selectionIndicator: false,
      shouldAnimate: false,
      timeline: false,
      vrButton: false,
    });

    defaultSceneLight = cesiumViewer.scene.light;
    cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString("#1565c0");
    cesiumViewer.scene.globe.maximumScreenSpaceError = window.matchMedia("(max-width: 820px)").matches ? 2 : 1;
    cesiumViewer.resolutionScale = Math.min(window.devicePixelRatio || 1, 2);
    cesiumViewer.scene.skyAtmosphere.show = true;
    cesiumViewer.scene.globe.enableLighting = true;
    cesiumViewer.scene.globe.depthTestAgainstTerrain = true;
    let markerCameraBand = null;
    cesiumViewer.camera.moveEnd.addEventListener(() => {
      const height = currentCameraHeight();
      const nextBand = height > 10000000 ? "far" : height > 2000000 ? "medium" : height > 500000 ? "near" : "close";
      if (nextBand !== markerCameraBand) {
        markerCameraBand = nextBand;
        geographicMarkers.updateVisualOffsetsForCamera(height, Cesium);
      }
      geographicMarkers.updateCesiumVisibility(cesiumViewer.scene, Cesium);
      cesiumViewer.scene.requestRender();
    });
    const cameraController = cesiumViewer.scene.screenSpaceCameraController;
    cameraController.minimumZoomDistance = 100;
    cameraController.maximumZoomDistance = 50000000;
    cameraController.enableRotate = true;
    cameraController.enableTranslate = true;
    cameraController.enableZoom = true;
    cameraController.inertiaZoom = 0;
    setCesiumCameraForRegion(activeRegionId);
    initializeEarthViewerToolbar();
    ensureVisitorDataSources();

    window.PCSMarkerDebug = Object.freeze({
      enabled: MARKER_DEBUG_ENABLED,
      snapshot: () => geographicMarkers.debugSnapshot(cesiumViewer.scene, Cesium),
      log: () => geographicMarkers.logDebugSnapshot(cesiumViewer.scene, Cesium),
      assertNoDrift: (toleranceMeters = 0.01) => geographicMarkers.verifyNoDrift({ toleranceMeters, CesiumApi: Cesium }),
    });

    window.PCSDeepSpaceManager?.initialize({ viewer: cesiumViewer, host: selectors.cesiumGlobe });
    await setEarthImageryMode();
  } catch (error) {
    showCesiumFallback("3D Earth unavailable. PCS data display remains operational.");
  }
}

function seedFromString(value) {
  let seed = 2166136261;
  for (const character of value) {
    seed ^= character.charCodeAt(0);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6D2B79F5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function withAlpha(hexColor, alpha) {
  const value = hexColor.replace("#", "");
  const normalized = value.length === 3 ? [...value].map((part) => part + part).join("") : value;
  const number = Number.parseInt(normalized, 16);
  return `rgba(${(number >> 16) & 255},${(number >> 8) & 255},${number & 255},${alpha})`;
}

function drawWrappedEllipse(context, canvas, x, y, radiusX, radiusY, rotation, fillStyle, strokeStyle = null) {
  [-canvas.width, 0, canvas.width].forEach((offset) => {
    context.beginPath();
    context.ellipse(x + offset, y, radiusX, radiusY, rotation, 0, Math.PI * 2);
    context.fillStyle = fillStyle;
    context.fill();
    if (strokeStyle) {
      context.strokeStyle = strokeStyle;
      context.lineWidth = Math.max(1, Math.min(radiusX, radiusY) * 0.14);
      context.stroke();
    }
  });
}

function drawScientificMottling(context, canvas, profile, random, count, radiusRange, opacity) {
  const palette = profile.palette;
  for (let index = 0; index < count; index += 1) {
    const radius = radiusRange[0] + random() * (radiusRange[1] - radiusRange[0]);
    drawWrappedEllipse(context, canvas, random() * canvas.width, random() * canvas.height,
      radius * (0.7 + random() * 1.2), radius * (0.35 + random() * 0.7), random() * Math.PI,
      withAlpha(palette[1 + (index % Math.max(1, palette.length - 1))], opacity * (0.35 + random() * 0.65)));
  }
}

function drawConfiguredSurfaceFeatures(context, canvas, profile, random) {
  const palette = profile.palette;
  const craterScale = profile.craterScale || [3, 24];
  for (let index = 0; index < (profile.craterDensity || 0); index += 1) {
    const radius = craterScale[0] + random() * (craterScale[1] - craterScale[0]);
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    drawWrappedEllipse(context, canvas, x, y, radius, radius * (0.72 + random() * 0.24), random() * Math.PI,
      withAlpha(palette[Math.min(2, palette.length - 1)], 0.2 + random() * 0.28), "rgba(12,13,15,.42)");
    drawWrappedEllipse(context, canvas, x - radius * 0.17, y - radius * 0.16, radius * 0.72, radius * 0.48, 0,
      "rgba(8,10,12,.16)");
  }

  context.lineCap = "round";
  context.lineJoin = "round";
  for (let index = 0; index < (profile.fractures || 0); index += 1) {
    const y = random() * canvas.height;
    const widthRange = profile.fractureWidth || profile.canyonWidth || [2, 11];
    const lineWidth = widthRange[0] + random() * (widthRange[1] - widthRange[0]);
    context.beginPath();
    context.moveTo(-16, y);
    context.bezierCurveTo(canvas.width * 0.25, y + random() * 150 - 75,
      canvas.width * 0.72, y + random() * 190 - 95, canvas.width + 16, y);
    context.strokeStyle = withAlpha(palette[palette.length - 1], 0.45 + random() * 0.38);
    context.lineWidth = lineWidth;
    context.stroke();
    context.strokeStyle = "rgba(38,28,28,.34)";
    context.lineWidth = Math.max(1, lineWidth * 0.34);
    context.stroke();
  }

  for (let index = 0; index < (profile.banding || 0); index += 1) {
    const y = random() * canvas.height;
    context.beginPath();
    context.moveTo(0, y);
    for (let segment = 1; segment <= 16; segment += 1) {
      context.lineTo((canvas.width / 16) * segment, y + Math.sin(segment * 1.7 + index) * (5 + random() * 15));
    }
    context.strokeStyle = withAlpha(palette[(index + 1) % palette.length], 0.16 + random() * 0.2);
    context.lineWidth = 9 + random() * 34;
    context.stroke();
  }

  for (let index = 0; index < (profile.volcanicCenters || 0); index += 1) {
    const dark = index % 4 !== 0;
    drawWrappedEllipse(context, canvas, random() * canvas.width, random() * canvas.height,
      7 + random() * 38, 4 + random() * 23, random() * Math.PI,
      dark ? "rgba(82,26,18,.72)" : "rgba(247,230,137,.78)", dark ? "rgba(36,18,15,.45)" : null);
  }

  for (let index = 0; index < (profile.groovedTerrain || 0); index += 1) {
    const x = random() * canvas.width;
    const width = 22 + random() * 66;
    context.fillStyle = withAlpha(palette[palette.length - 1], 0.13 + random() * 0.16);
    context.fillRect(x, 0, width, canvas.height);
    context.fillRect(x - canvas.width, 0, width, canvas.height);
  }

  if (profile.largeBasin || profile.radialBasin) {
    const x = canvas.width * (profile.radialBasin ? 0.67 : 0.28);
    const y = canvas.height * (profile.radialBasin ? 0.48 : 0.55);
    const rings = profile.radialBasin ? 5 : 2;
    for (let ring = rings; ring >= 1; ring -= 1) {
      const radius = canvas.height * (0.055 + ring * 0.045);
      drawWrappedEllipse(context, canvas, x, y, radius * 1.18, radius, 0,
        withAlpha(palette[palette.length - 1], 0.06 + (rings - ring) * 0.04), withAlpha(palette[palette.length - 1], 0.42));
    }
  }

  if (profile.tigerStripes) {
    context.strokeStyle = withAlpha(palette[palette.length - 1], 0.82);
    context.lineWidth = 7;
    for (let stripe = 0; stripe < profile.tigerStripes; stripe += 1) {
      const x = canvas.width * (0.58 + stripe * 0.025);
      context.beginPath();
      context.moveTo(x, canvas.height * 0.7);
      context.bezierCurveTo(x - 20, canvas.height * 0.8, x + 24, canvas.height * 0.9, x - 8, canvas.height);
      context.stroke();
    }
  }

  if (profile.polarContrast) {
    const polarGradient = context.createLinearGradient(0, 0, 0, canvas.height);
    polarGradient.addColorStop(0, "rgba(243,231,215,.42)");
    polarGradient.addColorStop(0.48, "rgba(243,231,215,0)");
    polarGradient.addColorStop(1, "rgba(137,91,89,.34)");
    context.fillStyle = polarGradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  for (let index = 0; index < (profile.darkJets || 0); index += 1) {
    const x = random() * canvas.width;
    const y = canvas.height * (0.55 + random() * 0.36);
    context.strokeStyle = "rgba(55,48,49,.48)";
    context.lineWidth = 2 + random() * 5;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + 10 + random() * 54, y - 8 - random() * 30);
    context.stroke();
  }

  if (profile.haze) {
    context.fillStyle = `rgba(215,125,48,${profile.haze})`;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
}

function createSatelliteCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context || canvas.width === 0 || canvas.height === 0) throw new Error("satellite texture canvas unavailable");
  return { canvas, context };
}

function canvasToLoadedSatelliteImage(canvas, metadata) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("satellite texture canvas encoding failed"));
        return;
      }
      const objectUrl = URL.createObjectURL(blob);
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        resolve({
        image,
        bodyId: metadata.bodyId,
        sourceType: metadata.sourceType,
        sourceLabel: metadata.sourceLabel,
        status: "ready",
        isFallback: metadata.isFallback,
        width: image.naturalWidth,
        height: image.naturalHeight,
        dispose() {
          URL.revokeObjectURL(objectUrl);
          image.removeAttribute("src");
        },
        });
      };
      image.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("encoded satellite texture did not decode"));
      };
      image.src = objectUrl;
    }, "image/png");
  });
}

async function createScientificSatelliteTexture(bodyConfig, options = {}) {
  const profile = bodyConfig.visualizationProfile;
  if (!profile) throw new Error("satellite visualization profile missing");
  const lowPerformanceMode = options.lowPerformanceMode ?? window.matchMedia("(max-width: 820px)").matches;
  const { canvas, context } = createSatelliteCanvas(lowPerformanceMode ? 1024 : 2048, lowPerformanceMode ? 512 : 1024);
  const random = seededRandom(seedFromString(profile.seed || bodyConfig.id));
  context.fillStyle = profile.palette[0];
  context.fillRect(0, 0, canvas.width, canvas.height);
  drawScientificMottling(context, canvas, profile, random, Math.round(70 * profile.mottling), [canvas.width * 0.035, canvas.width * 0.13], 0.18);
  drawScientificMottling(context, canvas, profile, random, Math.round(260 * profile.mottling), [8, 55], 0.15);
  drawScientificMottling(context, canvas, profile, random, Math.round(980 * profile.roughness), [1.5, 9], 0.1);
  drawConfiguredSurfaceFeatures(context, canvas, profile, random);
  context.drawImage(canvas, 0, 0, 3, canvas.height, canvas.width - 3, 0, 3, canvas.height);
  return canvasToLoadedSatelliteImage(canvas, {
    bodyId: bodyConfig.id,
    sourceType: "procedural-scientific",
    sourceLabel: bodyConfig.textureProvider?.sourceLabel || "PCS scientific procedural approximation",
    isFallback: false,
  });
}

async function createSatelliteFallbackTexture(bodyConfig) {
  const { canvas, context } = createSatelliteCanvas(512, 256);
  const gradient = context.createLinearGradient(0, 0, 0, canvas.height);
  gradient.addColorStop(0, "#77797a");
  gradient.addColorStop(0.5, "#989a9a");
  gradient.addColorStop(1, "#686a6b");
  context.fillStyle = gradient;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "rgba(255,255,255,.06)";
  context.fillRect(0, canvas.height * 0.34, canvas.width, canvas.height * 0.22);
  return canvasToLoadedSatelliteImage(canvas, {
    bodyId: bodyConfig.id,
    sourceType: "simplified-fallback",
    sourceLabel: "PCS simplified non-scientific fallback",
    isFallback: true,
  });
}

function logSatelliteTextureWarning({ bodyId, stage, source, error, fallbackApplied }) {
  const warningKey = `${bodyId}:${stage}:${source}`;
  if (satelliteTextureWarnings.has(warningKey)) return;
  satelliteTextureWarnings.add(warningKey);
  console.warn("[PCS Satellite Texture]", { bodyId, stage, source, error, fallbackApplied });
}

function disposeSatelliteTexture(textureResult) {
  textureResult?.dispose?.();
}

function cacheSatelliteTexture(bodyId, result) {
  satelliteTextureCache.delete(bodyId);
  satelliteTextureCache.set(bodyId, result);
  while (satelliteTextureCache.size > MAX_SATELLITE_TEXTURE_CACHE_ENTRIES) {
    const eviction = [...satelliteTextureCache.entries()].find(([cachedBodyId]) => cachedBodyId !== activeCelestialTargetId);
    if (!eviction) break;
    satelliteTextureCache.delete(eviction[0]);
    disposeSatelliteTexture(eviction[1]);
  }
  return result;
}

function loadSatelliteTextureUrl(bodyConfig, url, sourceType, sourceLabel) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    if (new URL(url, document.baseURI).origin !== window.location.origin) image.crossOrigin = "anonymous";
    image.onload = () => resolve({
      image, bodyId: bodyConfig.id, sourceType, sourceLabel, status: "ready", isFallback: false,
      width: image.naturalWidth, height: image.naturalHeight, metadata: bodyConfig.missionImagery,
      dispose() { image.removeAttribute("src"); },
    });
    image.onerror = () => reject(new Error(`satellite texture failed to load: ${url}`));
    image.src = new URL(url, document.baseURI).href;
  });
}

async function getSatelliteTexture(bodyId, options = {}) {
  const cached = satelliteTextureCache.get(bodyId);
  if (cached) return cacheSatelliteTexture(bodyId, cached);
  const bodyConfig = SATELLITE_REGISTRY[bodyId];
  if (!bodyConfig) {
    logSatelliteTextureWarning({ bodyId, stage: "registry-lookup", source: "registry", error: "body not found", fallbackApplied: false });
    throw new Error(`unknown satellite: ${bodyId}`);
  }
  const candidates = [
    bodyConfig.publicTextureUrl && { url: bodyConfig.publicTextureUrl, type: "public-texture", label: bodyConfig.publicTextureSource || "Public planetary imagery" },
    bodyConfig.localTextureUrl && { url: bodyConfig.localTextureUrl, type: "mission-imagery", label: bodyConfig.localTextureSource || "Mission imagery texture" },
  ].filter(Boolean);
  for (const candidate of candidates) {
    try {
      return cacheSatelliteTexture(bodyId, await loadSatelliteTextureUrl(bodyConfig, candidate.url, candidate.type, candidate.label));
    } catch (error) {
      logSatelliteTextureWarning({ bodyId, stage: "texture-load", source: candidate.url, error, fallbackApplied: false });
    }
  }
  logSatelliteTextureWarning({ bodyId, stage: "fallback", source: "mission-imagery", error: "all mission imagery candidates failed", fallbackApplied: true });
  return cacheSatelliteTexture(bodyId, await createSatelliteFallbackTexture(bodyConfig));
}

function applySatelliteTexture(target, textureResult, requestContext) {
  const stillActive = requestContext.generation === satelliteTextureGeneration
    && activeCelestialTargetId === requestContext.bodyId
    && target
    && cesiumViewer
    && !cesiumViewer.isDestroyed();
  if (!stillActive) {
    logSatelliteTextureWarning({ bodyId: requestContext.bodyId, stage: "async-stale", source: textureResult?.sourceType, error: "request superseded", fallbackApplied: false });
    return false;
  }
  if (!textureResult?.image || !textureResult.width || !textureResult.height) {
    throw new Error("satellite texture result has no decoded image");
  }
  target.material = Cesium.Material.fromType("Image", {
    image: textureResult.image,
    repeat: new Cesium.Cartesian2(1, 1),
    color: Cesium.Color.WHITE,
  });
  return true;
}

async function updateSatelliteTexture(body, targetAppearance) {
  const generation = ++satelliteTextureGeneration;
  const requestContext = { generation, bodyId: body.id };
  try {
    const result = await getSatelliteTexture(body.id);
    if (!targetAppearance) {
      if (generation !== satelliteTextureGeneration || activeCelestialTargetId !== body.id) return null;
      return result;
    }
    return applySatelliteTexture(targetAppearance, result, requestContext) ? result : null;
  } catch (error) {
    if (generation !== satelliteTextureGeneration || activeCelestialTargetId !== body.id) return null;
    logSatelliteTextureWarning({ bodyId: body.id, stage: "material-apply", source: "mission-imagery", error, fallbackApplied: true });
    const fallback = await createSatelliteFallbackTexture(body);
    if (!targetAppearance) return fallback;
    if (!applySatelliteTexture(targetAppearance, fallback, requestContext)) {
      disposeSatelliteTexture(fallback);
      return null;
    }
    return fallback;
  }
}

function satelliteTexturePresentation(textureResult) {
  if (!textureResult) return { source: "Preparing texture…", type: "Loading", status: "Loading", accuracy: "Visualization-only texture" };
  if (textureResult.sourceType === "public-texture") return { source: textureResult.sourceLabel, type: "Public planetary imagery", status: "Public planetary imagery", accuracy: "Source: NASA / JPL / USGS" };
  if (textureResult.sourceType === "mission-imagery") return { source: textureResult.sourceLabel, type: "Mission imagery texture", status: "Mission-derived global map", accuracy: "Public planetary imagery; coverage and processing are documented below" };
  if (textureResult.isFallback) return { source: textureResult.sourceLabel, type: "Simplified non-scientific fallback", status: "Mission imagery unavailable — Using simplified non-scientific fallback", accuracy: "Texture unavailable; no scientific surface details are represented" };
  return { source: textureResult.sourceLabel, type: "Unknown texture source", status: "Texture source unavailable", accuracy: "Not verified" };
}

function renderSatelliteInformation(satellite, textureResult = null) {
  const parentName = celestialTargetConfig[satellite.parentBodyId]?.displayName || satellite.parentBodyId;
  const texturePresentation = satellite.id === "moon"
    ? { source: "NASA / USGS LROC WAC", type: "Public planetary imagery", status: satellite.visualizationStatus, accuracy: "Verified global lunar mosaic in the existing Moon renderer" }
    : satelliteTexturePresentation(textureResult);
  const imagery = satellite.missionImagery || textureResult?.metadata || {};
  const values = {
    name: satellite.name,
    parent: parentName,
    type: "Natural satellite",
    radius: `${satellite.radiusKm.toLocaleString()} km (verified)`,
    distance: `${satellite.meanOrbitalRadiusKm.toLocaleString()} km (approximate mean)`,
    orbit: `${satellite.orbitalPeriodDays.toLocaleString()} Earth days (approximate mean)`,
    rotation: `${satellite.rotationPeriodDays.toLocaleString()} Earth days; synchronous (approximate)`,
    elements: `Inclination ${satellite.inclinationDeg}°; eccentricity ${satellite.eccentricity} (approximate mean)`,
    surface: satellite.surfaceAtmosphereSummary,
    missions: satellite.majorMissions.join(", "),
    visualizationSource: texturePresentation.source,
    mission: imagery.mission,
    instrument: imagery.instrument,
    productId: imagery.productId,
    projection: imagery.projection,
    colorMode: imagery.colorMode,
    coverage: imagery.coverage,
    textureResolution: textureResult?.isFallback ? `${textureResult.width} × ${textureResult.height}` : imagery.deployedResolution,
    processingStatus: imagery.processingNotes,
    textureType: texturePresentation.type,
    visualization: texturePresentation.status,
    scientificAccuracy: satellite.renderProfile?.shapeAxesKm
      ? `${texturePresentation.accuracy}; approximate shape visualization, not a high-resolution shape model`
      : texturePresentation.accuracy,
  };
  updateText(selectors.satelliteTitle, `${satellite.name} Observation`);
  updateText(selectors.satelliteDescription, satellite.description);
  selectors.satelliteValues.forEach((element) => {
    const value = values[element.dataset.satelliteValue];
    element.textContent = value || "";
    element.closest("div")?.toggleAttribute("hidden", !value);
  });
  selectors.satelliteHighlights?.replaceChildren(...satellite.scientificHighlights.map((highlight) => {
    const item = document.createElement("li");
    item.textContent = highlight;
    return item;
  }));
  if (selectors.satelliteDataSource) {
    selectors.satelliteDataSource.textContent = satellite.dataSource;
    selectors.satelliteDataSource.href = satellite.dataSourceUrl;
  }
}

const SATELLITE_VIEW_LATITUDE = Object.freeze({ titania: -45, triton: -30 });

// A map much finer than the screen sparkles when every pixel takes one point of it. Each pixel here
// takes the mean of 16 points spread over the piece of the map that it covers.
function createEvenImageMaterial(image) {
  return new Cesium.Material({
    fabric: {
      uniforms: { image },
      source: `czm_material czm_getMaterial(czm_materialInput materialInput) {
        czm_material material = czm_getDefaultMaterial(materialInput);
        vec2 st = materialInput.st;
        vec2 across = dFdx(st);
        vec2 down = dFdy(st);
        vec3 sum = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          for (int j = 0; j < 4; j++) {
            sum += texture(image, st + across * ((float(i) - 1.5) / 4.0) + down * ((float(j) - 1.5) / 4.0)).rgb;
          }
        }
        material.diffuse = sum / 16.0;
        material.alpha = 1.0;
        return material;
      }`,
    },
    translucent: false,
  });
}

async function renderSatellite(satellite) {
  if (!cesiumViewer || !window.Cesium) return false;
  const profile = satellite.renderProfile;
  const radiusMeters = satellite.radiusKm * 1000;
  const startTime = Cesium.JulianDate.now();
  cesiumViewer.scene.globe.show = false;
  cesiumViewer.scene.skyAtmosphere.show = false;
  cesiumViewer.scene.globe.enableLighting = false;
  const shapeAxesMeters = profile?.shapeAxesKm?.map((value) => value * 1000);
  const radii = shapeAxesMeters
    ? new Cesium.Cartesian3(...shapeAxesMeters)
    : new Cesium.Cartesian3(radiusMeters, radiusMeters, radiusMeters);
  renderSatelliteInformation(satellite);
  const textureResult = await updateSatelliteTexture(satellite, null);
  if (!textureResult) return false;
  const appearance = new Cesium.MaterialAppearance({
    material: createEvenImageMaterial(textureResult.image),
    materialSupport: Cesium.MaterialAppearance.MaterialSupport.TEXTURED,
    translucent: false,
    closed: true,
    flat: true,
    faceForward: true,
  });
  const primitive = cesiumViewer.scene.primitives.add(new Cesium.Primitive({
    geometryInstances: new Cesium.GeometryInstance({
      geometry: new Cesium.EllipsoidGeometry({
        radii,
        stackPartitions: 96,
        slicePartitions: 96,
        vertexFormat: Cesium.MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat,
      }),
    }),
    appearance,
    asynchronous: false,
    releaseGeometryInstances: true,
    modelMatrix: Cesium.Matrix4.clone(Cesium.Matrix4.IDENTITY),
  }));
  celestialSatellitePrimitives.push(primitive);
  const removeRotationListener = cesiumViewer.clock.onTick.addEventListener((clock) => {
    if (activeCelestialTargetId !== satellite.id || primitive.isDestroyed()) return;
    const seconds = Cesium.JulianDate.secondsDifference(clock.currentTime, startTime);
    const rotation = Cesium.Matrix3.fromRotationZ((seconds / 45) * Math.PI * 2);
    primitive.modelMatrix = Cesium.Matrix4.fromRotationTranslation(rotation, Cesium.Cartesian3.ZERO, primitive.modelMatrix);
  });
  celestialEventRemovers.push(removeRotationListener);
  const cameraController = cesiumViewer.scene.screenSpaceCameraController;
  cameraController.minimumZoomDistance = radiusMeters * 1.12;
  cameraController.maximumZoomDistance = radiusMeters * 60;
  // Look straight at the center with north up. A direction that misses the center by a hair turns the view
  // upside down. Titania and Triton are seen from the south: Voyager 2 photographed that side only.
  const viewLatitude = Cesium.Math.toRadians(SATELLITE_VIEW_LATITUDE[satellite.id] ?? 4.4);
  const outward = new Cesium.Cartesian3(Math.cos(viewLatitude), 0, Math.sin(viewLatitude));
  flyToWithRuntime({
    destination: Cesium.Cartesian3.multiplyByScalar(outward, radiusMeters * 4.212, new Cesium.Cartesian3()),
    orientation: { direction: Cesium.Cartesian3.negate(outward, new Cesium.Cartesian3()), up: Cesium.Cartesian3.UNIT_Z },
    duration: 1.2,
  });
  renderSatelliteInformation(satellite, textureResult);
  if (profile?.atmosphereHaloColor && activeCelestialTargetId === satellite.id) {
    celestialSatelliteEntities.push(cesiumViewer.entities.add({
      name: `${satellite.name} dense-atmosphere visualization`,
      position: Cesium.Cartesian3.ZERO,
      ellipsoid: {
        radii: new Cesium.Cartesian3(radiusMeters * 1.035, radiusMeters * 1.035, radiusMeters * 1.035),
        material: Cesium.Color.fromCssColorString(profile.atmosphereHaloColor).withAlpha(0.13),
      },
    }));
  }
  updateText(selectors.solarSystemStatus,
    `${satellite.name} visualization active. ${textureResult.sourceLabel}; ${textureResult.width} × ${textureResult.height}. Physical radius is verified and inter-body distance is not rendered to scale.`);
  showObservatoryMessage(`${satellite.name} texture ready — ${textureResult.isFallback ? "simplified non-scientific fallback" : "mission imagery"}.`);
  cesiumViewer.scene.requestRender();
  return true;
}

function updateMonitoringScales(targetId) {
  const target = celestialTargetConfig[targetId];
  if (!target || !selectors.monitoringScaleControls) return;
  selectors.monitoringScaleControls.replaceChildren(...target.availableMonitoringScales.map((label, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `framework-button${index === 0 ? " is-active" : ""}`;
    button.dataset.observatoryMode = label.toLowerCase().replaceAll(" ", "-");
    button.textContent = label;
    button.setAttribute("aria-pressed", String(index === 0));
    return button;
  }));
  updateText(selectors.observatoryModeStatus, `${target.availableMonitoringScales[0]} scale active for ${target.displayName}.`);
  updateText(selectors.monitoringScaleStatus, `${target.availableMonitoringScales[0]} active`);
}

function updateCelestialNavigation(targetId) {
  const selectedSatellite = SATELLITE_REGISTRY[targetId];
  const selectedParentId = selectedSatellite?.parentBodyId || null;
  selectors.solarSystemControls.forEach((button) => {
    const active = button.dataset.solarTarget === targetId;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  selectors.celestialSystems.forEach((system) => {
    const parentId = system.dataset.celestialSystem;
    system.classList.toggle("has-active-satellite", parentId === selectedParentId);
    if (parentId === selectedParentId) {
      system.classList.add("is-expanded");
      system.querySelector("[data-satellite-submenu]")?.removeAttribute("hidden");
      system.querySelector(":scope > [data-solar-target]")?.setAttribute("aria-expanded", "true");
    }
  });
}

function toggleCelestialSystem(parentButton) {
  const system = parentButton.closest("[data-celestial-system]");
  const submenu = system?.querySelector("[data-satellite-submenu]");
  if (!system || !submenu) return;
  const expanded = !system.classList.contains("is-expanded");
  system.classList.toggle("is-expanded", expanded);
  submenu.toggleAttribute("hidden", !expanded);
  parentButton.setAttribute("aria-expanded", String(expanded));
}

function flyToWithRuntime(options) {
  if (!cesiumViewer || cesiumViewer.isDestroyed()) return false;
  const originalComplete = options.complete;
  const originalCancel = options.cancel;
  try {
    cesiumViewer.camera.flyTo({
      ...options,
      complete: () => {
        cameraTransitionOperational = true;
        cameraTransitionFailed = false;
        originalComplete?.();
        refreshAnimationStatus();
      },
      cancel: () => {
        originalCancel?.();
        refreshAnimationStatus();
      },
    });
    return true;
  } catch (error) {
    cameraTransitionFailed = true;
    refreshAnimationStatus();
    return false;
  }
}

function clearEarthLayers() {
  [...activeEarthLayers.keys()].forEach(removeWeatherLayer);
  selectors.weatherLayerControls.forEach((control) => { control.checked = false; });
  clearEarthImagery();
  clearUserLocation();
}

function updatePcsAvailability(config) {
  if (!config || !selectors.currentState) return;
  if (config.id === "earth") {
    updateText(selectors.pcsStateLabel, "PCS State");
    updateText(selectors.pcsStateNote,
      "HOLD — inputs are connected, but the scalar combination operator F_theta is not calibrated: an equal-weight baseline must be computed and tested first. Same status as L(t) in the residual panel.");
    updateText(selectors.currentState, "HOLD");
    return;
  }
  updateText(selectors.pcsStateLabel, "Earth PCS Reference");
  updateText(selectors.currentState, "N/A");
  updateText(selectors.pcsStateNote, "N/A — planetary PCS model not implemented. PCS_ENGINE remains Earth-derived and unchanged.");
}

async function setCelestialTarget(targetId) {
  const target = celestialTargetConfig[targetId];
  if (!target || !cesiumViewer || !window.Cesium || targetId === activeCelestialTargetId) return;
  showObservatoryMessage(`Loading ${target.displayName}…`);
  cancelPlanetImageryLoad();
  if (activeCelestialTargetId === "moon") {
    clearMoonLighting();
    clearMoonLandingSites();
  }
  if (activeCelestialTargetId === "earth") clearEarthLayers();
  else clearCelestialImagery();
  activeCelestialTargetId = targetId;
  updateVisitorLayerVisibility();
  updatePcsAvailability(target);
  updateCelestialNavigation(targetId);
  updateText(selectors.observatoryViewLabel, `${target.bodyType === "space" ? "Deep Space" : "3D Celestial"} Observatory`);
  updateText(selectors.observatoryViewTitle, `${target.displayName} — ${target.subtitle}`);
  updateText(selectors.celestialTargetStatus, `${target.displayName} ${target.status.toLowerCase()}`);
  selectors.celestialTargetStatus.className = `status-pill ${target.status === "Active" ? "status-normal" : "status-attention"}`;
  if (selectors.observationFreshnessBadge) selectors.observationFreshnessBadge.hidden = true;
  updateText(selectors.solarSystemStatus, `${target.displayName} ${target.status}. ${target.texture}`);
  updateMonitoringScales(targetId);
  selectors.locationPanel?.toggleAttribute("hidden", targetId !== "earth");
  document.querySelectorAll(".layer-control-panel").forEach((panel) => panel.toggleAttribute("hidden", targetId !== "earth"));
  if (selectors.moonPanel) selectors.moonPanel.hidden = targetId !== "moon";
  if (selectors.satellitePanel) selectors.satellitePanel.hidden = !SATELLITE_REGISTRY[targetId];
  if (selectors.solarPanel) selectors.solarPanel.hidden = targetId !== "sun";
  if (selectors.planetPanel) selectors.planetPanel.hidden = !PLANET_EPHEMERIS_TARGETS.has(targetId);
  cesiumViewer.scene.globe.show = target.bodyType !== "space";
  cesiumViewer.scene.skyAtmosphere.show = targetId === "earth";
  cesiumViewer.scene.globe.enableLighting = targetId === "earth";
  // Cesium lays the Earth's blue air over whatever the globe shows; the planets and the Moon must not wear it.
  // The Sun keeps the drawing it had.
  cesiumViewer.scene.globe.showGroundAtmosphere = targetId === "earth" || targetId === "sun";
  cesiumViewer.scene.globe.baseColor = Cesium.Color.fromCssColorString(target.color);
  const imageryConfig = PLANET_IMAGERY_CONFIG[targetId];
  const cameraController = cesiumViewer.scene.screenSpaceCameraController;
  cameraController.minimumZoomDistance = imageryConfig?.minimumZoomDistance || 100;
  cameraController.maximumZoomDistance = imageryConfig?.maximumZoomDistance || 50000000;
  if (imageryConfig) {
    // The night side of the globe follows the Sun over the Earth. On another planet it means nothing, and it
    // left Mars in the dark for half of every day, so the maps served with the page are shown without it.
    cesiumViewer.scene.globe.enableLighting = imageryConfig.lighting && !packagedGlobeOf(targetId);
    cesiumViewer.scene.skyAtmosphere.show = imageryConfig.atmosphereVisibility;
  }
  if (!SATELLITE_TARGETS.has(targetId)) {
    const [lon, lat, altitude] = target.cameraDestination;
    flyToWithRuntime({ destination: Cesium.Cartesian3.fromDegrees(lon, packagedGlobeOf(targetId)?.viewLatitude ?? lat, altitude), duration: 1.2 });
  }
  if (targetId === "earth") {
    restoreEarthLighting();
    await setEarthImageryMode();
    if (lastUserPosition) showUserLocation(lastUserPosition);
    updateVisitorLayerVisibility();
  } else if (targetId === "moon") {
    moonImageryActive = false;
    moonNumericalActive = false;
    renderSatelliteInformation(SATELLITE_REGISTRY.moon);
    await Promise.allSettled([loadMoonImagery(), loadMoonObservation()]);
    updateMoonStatusMessage();
  } else if (targetId === "sun") {
    solarImageryActive = false;
    solarNumericalActive = false;
    activeSolarObservationPayload = null;
    await loadSunObservation();
    updateSunStatusMessage();
  } else if (SATELLITE_TARGETS.has(targetId)) {
    await renderSatellite(SATELLITE_REGISTRY[targetId]);
  } else if (PLANET_EPHEMERIS_TARGETS.has(targetId)) {
    await Promise.allSettled([loadPlanetImagery(targetId), loadPlanetObservation(targetId)]);
  }
}

function clearUserLocation() {
  if (!cesiumViewer) return;
  geographicMarkers.removeLayer("user-location");
  userLocationEntity = userAccuracyEntity = null;
}

function showUserLocation(position) {
  if (!cesiumViewer || activeCelestialTargetId !== "earth" || !earthRenderContextActive) return;
  clearUserLocation();
  lastUserPosition = position;
  const { latitude, longitude, accuracy } = position.coords;
  const coordinates = { longitude, latitude, height: 10 };
  userAccuracyEntity = upsertGeographicEntity({
    layerId: "user-location", markerId: "accuracy", coordinates, type: "ellipse",
    entityOptions: { ellipse: { semiMajorAxis: accuracy, semiMinorAxis: accuracy, material: Cesium.Color.CYAN.withAlpha(0.14), outline: true, outlineColor: Cesium.Color.CYAN.withAlpha(0.65), heightReference: Cesium.HeightReference.RELATIVE_TO_GROUND } },
  });
  userLocationEntity = upsertGeographicEntity({
    layerId: "user-location", markerId: "position", coordinates, type: "point+label", label: "You are here",
    entityOptions: {
      point: { pixelSize: 12, color: Cesium.Color.CYAN, outlineColor: Cesium.Color.WHITE, outlineWidth: 2, heightReference: Cesium.HeightReference.NONE },
      label: { text: "You are here", font: "14px sans-serif", fillColor: Cesium.Color.WHITE, showBackground: true, backgroundColor: Cesium.Color.BLACK.withAlpha(0.7), pixelOffset: new Cesium.Cartesian2(0, -28), heightReference: Cesium.HeightReference.NONE },
    },
  });
  updateText(selectors.locationLatitude, latitude.toFixed(6));
  updateText(selectors.locationLongitude, longitude.toFixed(6));
  updateText(selectors.locationAccuracy, `${Math.round(accuracy)} m`);
  selectors.locationCoordinates.hidden = false;
  updateText(selectors.locationStatus, "Location found on this device. Select Locate Me again to fly to it.");
}

function flyToUserLocation() {
  if (!lastUserPosition || !cesiumViewer || activeCelestialTargetId !== "earth") return;
  const { longitude, latitude, accuracy } = lastUserPosition.coords;
  flyToWithRuntime({ destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, Math.max(accuracy * 8, 2500)), duration: 1.8 });
}

function requestUserLocation() {
  if (lastUserPosition) { flyToUserLocation(); return; }
  if (!navigator.geolocation) { updateText(selectors.locationStatus, "Location is not supported by this browser."); return; }
  updateText(selectors.locationStatus, "Requesting device location…");
  const onError = (error) => {
    const messages = { 1: "Location permission was denied.", 2: "Position is unavailable.", 3: "Location request timed out." };
    updateText(selectors.locationStatus, messages[error.code] || "Location could not be determined.");
  };
  navigator.geolocation.getCurrentPosition(showUserLocation, (error) => {
    if (error.code === 2 || error.code === 3) navigator.geolocation.getCurrentPosition(showUserLocation, onError, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
    else onError(error);
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 });
}

function initializeRegionalMode() {
  const storedRegion = readStorageValue(REGION_STORAGE_KEY, "global");
  activeRegionId = regionConfig[storedRegion] ? storedRegion : "global";
  rebuildRegionSelector();

  if (selectors.regionSelector) {
    selectors.regionSelector.value = activeRegionId;
    selectors.regionSelector.addEventListener("change", () => {
      const selectedRegion = selectors.regionSelector.value;
      writeStorageValue(REGION_STORAGE_KEY, selectedRegion);
      earthLayerRuntime?.deactivate("regional-earthquakes");
      earthLayerRuntime?.deactivate("regional-coastal");
      updateRegionContext(selectedRegion);
      setCesiumCameraForRegion(activeRegionId);
      if (pcsSystemMode === "LIVE") {
        loadLatestState();
        void loadRegionalObservation(selectedRegion);
      } else {
        void loadSelectedHistoryFrame();
      }
    });
  }

  updateRegionContext(activeRegionId);
  rebuildRegionSelector();
  if (pcsSystemMode === "LIVE") void loadRegionalObservation(activeRegionId);
}

function initializeLanguageSelector() {
  if (!selectors.languageSelector) {
    return;
  }

  selectors.languageSelector.value = getCurrentLanguage();
  selectors.languageSelector.addEventListener("change", () => {
    setLanguage(selectors.languageSelector.value);
  });

  window.addEventListener("pcs:languagechange", (event) => {
    const language = event.detail?.language ?? "en";
    translations = event.detail?.translations ?? {};
    selectors.languageSelector.value = language;
    document.documentElement.lang = language;
    translateUI();
    if (pcsSystemMode === "LIVE") void runSafeAsync("PCS evidence panels language refresh", loadPcsEvidencePanels);
    else renderClock();
  });
}

function initializePlaceholderSelectors() {
  selectors.dataSourceSelector?.addEventListener("change", () => {
    updateText(selectors.dataMessage, "Source registry selection does not alter raw observations.");
  });

  selectors.aiModeSelector?.addEventListener("change", () => {
    renderScientificAnalysisContext();
  });

  window.addEventListener("pcs:analysis-context", (event) => {
    const model = event.detail?.model;
    if (!model?.id) return;
    selectedScientificAnalysisContext = model;
    if (event.detail?.activate && selectors.aiModeSelector) selectors.aiModeSelector.value = "scientific_analysis";
    renderScientificAnalysisContext();
  });
}

function renderScientificAnalysisContext() {
  const container = selectors.scientificAnalysisContext;
  if (!container) return;
  const scientificMode = selectors.aiModeSelector?.value === "scientific_analysis";
  container.replaceChildren();
  container.hidden = !scientificMode || !selectedScientificAnalysisContext;
  if (!selectedScientificAnalysisContext) {
    updateText(selectors.aiCopilotMessage, t("analysis_context_empty") || t("ai_copilot_inactive"));
    return;
  }
  if (!scientificMode) {
    updateText(selectors.aiCopilotMessage, t("analysis_context_ready") || "Selected object context is ready. Choose Scientific Analysis to inspect it.");
    return;
  }
  updateText(selectors.aiCopilotMessage, t("analysis_context_disclaimer") || "Validated selection context loaded. Deterministic data only; AI inference remains inactive.");
  const model = selectedScientificAnalysisContext;
  const title = document.createElement("h3");
  title.textContent = `${t("analysis_selected_object") || "Selected object"}: ${model.localizedName || model.canonicalName}`;
  const list = document.createElement("dl");
  const fields = [
    [t("analysis_object_type") || "Object type", model.objectType],
    [t("analysis_coordinates") || "Coordinates", model.coordinates],
    [t("analysis_frame") || "Reference frame", model.coordinateFrame],
    [t("analysis_orbit") || "Orbital data", model.orbitalData],
    [t("analysis_epoch") || "Epoch", model.epoch],
    [t("analysis_uncertainty") || "Uncertainty", model.distanceUncertainty],
    [t("analysis_sources") || "Sources", model.dataSources?.join("; ")],
    [t("analysis_status") || "Data status", model.dataStatus],
    [t("analysis_limitations") || "Known limitations", model.knownLimitations?.join("; ")],
  ];
  for (const [label, value] of fields) {
    const term = document.createElement("dt");
    const detail = document.createElement("dd");
    term.textContent = label;
    detail.textContent = value || t("not_reported") || "Not provided";
    list.append(term, detail);
  }
  container.append(title, list);
}

function formatAstronomyValue(value, unit, digits = 1) {
  if (value === null || value === undefined || value === "") return "Unavailable";
  if (typeof value === "number") return `${value.toLocaleString(undefined, { maximumFractionDigits: digits })}${unit ? ` ${unit}` : ""}`;
  if (/^\d{4}-\d\d-\d\dT/.test(String(value))) return new Date(value).toLocaleString();
  return String(value);
}

function setObservationBadge(status, stale = false) {
  const badge = selectors.observationFreshnessBadge;
  if (!badge) return;
  badge.hidden = false;
  badge.textContent = stale ? "Delayed · stale" : status === "live" ? "Live" : status === "delayed" ? "Delayed" : "Unavailable";
  badge.className = `status-pill ${status === "live" && !stale ? "status-normal" : status === "delayed" || stale ? "status-muted" : "status-alert"}`;
}

function renderProvenance(container, provenance, payload) {
  if (!container) return;
  container.replaceChildren();
  Object.entries(provenance || {}).forEach(([field, item]) => {
    const entry = document.createElement("div");
    entry.className = "provenance-entry";
    entry.textContent = `${field}: ${item.source || "Unavailable"} · ${item.type || "unknown"} · ${item.unit || "unit unavailable"} · observation/calculation: ${formatAstronomyValue(item.time)} · retrieved: ${formatAstronomyValue(payload.retrieved_at)} · status: ${payload.stale ? "stale" : payload.status}`;
    container.append(entry);
  });
}

function drawMoonPhase(fraction) {
  const canvas = selectors.moonPhaseGraphic;
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const size = canvas.width, radius = size * 0.42, center = size / 2;
  context.clearRect(0, 0, size, size);
  const phase = window.PCSMoonLighting?.normalizePhaseFraction(fraction);
  const illumination = window.PCSMoonLighting?.calculateIlluminatedFraction(phase, null);
  if (phase !== null && illumination !== null) {
    const pixels = context.createImageData(size, size);
    const cosine = illumination * 2 - 1;
    const lateral = Math.sqrt(Math.max(0, 1 - cosine * cosine)) * (phase < 0.5 ? 1 : -1);
    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const nx = (x + 0.5 - center) / radius;
        const ny = (y + 0.5 - center) / radius;
        const radial = nx * nx + ny * ny;
        if (radial > 1) continue;
        const nz = Math.sqrt(1 - radial);
        const lit = nx * lateral + nz * cosine > 0;
        const index = (y * size + x) * 4;
        const shade = lit ? Math.round(205 + nz * 38) : Math.round(10 + nz * 9);
        pixels.data[index] = shade;
        pixels.data[index + 1] = lit ? shade : shade + 3;
        pixels.data[index + 2] = lit ? Math.min(255, shade + 8) : shade + 9;
        pixels.data[index + 3] = 255;
      }
    }
    context.putImageData(pixels, 0, 0);
  }
  context.strokeStyle = "rgba(210,225,239,.5)"; context.lineWidth = 2; context.beginPath(); context.arc(center, center, radius, 0, Math.PI * 2); context.stroke();
}

async function fetchAstronomy(path) {
  const response = await fetch(`${ASTRONOMY_PROXY_BASE}${path}`, { cache: "no-store" });
  const payload = await response.json();
  if (!response.ok || !payload.success) throw new Error(payload.error || "data unavailable");
  return payload;
}

async function loadMoonObservation() {
  updateText(selectors.moonError, "");
  try {
    const payload = await fetchAstronomy("/api/astronomy/moon"), data = payload.data || {};
    const units = { moon_age_days: "days", illumination_percent: "%", earth_distance_km: "km" };
    selectors.moonValues.forEach((element) => { const field = element.dataset.moonValue; element.textContent = formatAstronomyValue(data[field], units[field], field === "earth_distance_km" ? 0 : 2); });
    drawMoonPhase(data.phase_fraction); renderProvenance(selectors.moonProvenance, data.provenance, payload); setObservationBadge(payload.status, payload.stale);
    latestMoonEphemeris = data;
    updateMoonPhaseLighting(data);
    moonNumericalActive = true;
  } catch { updateText(selectors.moonError, "Moon ephemeris temporarily unavailable"); moonNumericalActive = false; latestMoonEphemeris = null; clearMoonLighting(); setObservationBadge("unavailable"); drawMoonPhase(null); }
  updateMoonStatusMessage();
}

function statusCategory(value, thresholds) {
  if (!Number.isFinite(value)) return "";
  return value >= thresholds.high ? "status-category-high" : value >= thresholds.medium ? "status-category-medium" : "status-category-low";
}

function renderAlerts(payload) {
  const alerts = Array.isArray(payload?.data) ? payload.data : [];
  latestActiveAlertCount = alerts.length;
  updateText(selectors.solarAlertCount, String(alerts.length)); selectors.solarAlertList?.replaceChildren();
  alerts.forEach((alert) => { const entry = document.createElement("article"); entry.className = "alert-entry"; entry.textContent = `${alert.title || "NOAA alert"}\n${alert.severity || "information"} · ${formatAstronomyValue(alert.issued_at)}\n${alert.summary || "No summary supplied."}`; selectors.solarAlertList?.append(entry); });
}

function renderSolarImageMetadata(payload) {
  const values = {
    instrument: payload.instrument,
    wavelength: payload.wavelength,
    observed_at: formatAstronomyValue(payload.observed_at),
    source: payload.source,
    status: payload.status,
  };
  selectors.solarImageValues.forEach((element) => {
    element.textContent = values[element.dataset.solarImageValue] || "Unavailable";
  });
}

function preloadScientificImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image could not be decoded"));
    image.src = url;
  });
}

async function loadSolarImage(mode = activeSolarImageMode) {
  const preferredMode = SOLAR_IMAGE_MODE_LABELS[mode] ? mode : "hmi-continuum";
  const candidates = selectPrimaryObservationProduct("sun", preferredMode);
  solarImageryActive = false;
  activeSolarObservationPayload = null;
  updateText(selectors.solarImageError, `Loading ${SOLAR_IMAGE_MODE_LABELS[preferredMode]}…`);
  if (selectors.solarImage) {
    selectors.solarImage.hidden = true;
    selectors.solarImage.removeAttribute("src");
  }
  for (const candidate of candidates) {
    activeSolarImageMode = candidate;
    selectors.solarImageControls.forEach((control) => {
      const active = control.dataset.solarImageMode === activeSolarImageMode;
      control.classList.toggle("is-active", active);
      control.setAttribute("aria-pressed", String(active));
    });
    try {
      const payload = await fetchAstronomy(`/api/space-weather/solar-image?mode=${encodeURIComponent(candidate)}`);
      const image = await preloadScientificImage(payload.image_url);
      if (activeCelestialTargetId !== "sun" || payload.mode !== candidate) return false;
      selectors.solarImage.src = payload.image_url;
      selectors.solarImage.alt = `${payload.instrument} ${payload.wavelength} solar observation from ${formatAstronomyValue(payload.observed_at)}`;
      selectors.solarImage.hidden = false;
      updateText(selectors.solarImageError,
        candidate === preferredMode ? "" : `${SOLAR_IMAGE_MODE_LABELS[preferredMode]} unavailable; ${SOLAR_IMAGE_MODE_LABELS[candidate]} fallback active.`);
      renderSolarImageMetadata(payload);
      renderObservationDisc(celestialTargetConfig.sun, image, payload);
      activeSolarObservationPayload = payload;
      solarImageryActive = true;
      updateSunStatusMessage();
      return true;
    } catch {
      // Try the next validated full-disc product before using the procedural fallback.
    }
  }
  updateText(selectors.solarImageError, "HMI and AIA full-disc observations unavailable; procedural fallback active.");
  renderSolarImageMetadata({ status: "unavailable" });
  await loadSunVisualization();
  updateSunStatusMessage();
  return false;
}

async function loadSolarObservation() {
  updateText(selectors.solarError, "");
  const [summaryResult, alertsResult] = await Promise.allSettled([fetchAstronomy("/api/space-weather/summary"), fetchAstronomy("/api/space-weather/alerts")]);
  if (summaryResult.status === "rejected") { updateText(selectors.solarError, "NOAA space-weather data temporarily unavailable"); solarNumericalActive = false; setObservationBadge("unavailable"); if (alertsResult.status === "fulfilled") renderAlerts(alertsResult.value); updateSunStatusMessage(); return; }
  const payload = summaryResult.value, data = payload.data || {};
  const units = { solar_wind_speed_km_s: "km/s", solar_wind_density_p_cm3: "p/cm³", imf_bz_nt: "nT", xray_flux_w_m2: "W/m²" };
  selectors.solarValues.forEach((element) => {
    const field = element.dataset.solarValue, value = field === "source_status" ? `${payload.status}${payload.partial ? " · partial" : ""}${payload.stale ? " · stale" : ""}` : data[field];
    element.textContent = formatAstronomyValue(value, units[field], field === "xray_flux_w_m2" ? 8 : 2); element.classList.remove("status-category-low", "status-category-medium", "status-category-high");
    let category = "";
    if (field === "kp_index") category = statusCategory(data[field], SPACE_WEATHER_UI_THRESHOLDS.kp);
    if (field === "solar_wind_speed_km_s") category = statusCategory(data[field], SPACE_WEATHER_UI_THRESHOLDS.solarWindSpeed);
    if (field === "xray_flux_w_m2") category = statusCategory(data[field], SPACE_WEATHER_UI_THRESHOLDS.xrayFlux);
    if (category) element.classList.add(category);
  });
  renderProvenance(selectors.solarProvenance, data.provenance, payload); setObservationBadge(payload.status, payload.stale);
  solarNumericalActive = true;
  if (alertsResult.status === "fulfilled") renderAlerts(alertsResult.value);
  updateSunStatusMessage();
}

function renderBodyValues(elements, data) {
  const units = {
    earth_distance_km: "km", sun_distance_km: "km", light_time_minutes: "min",
    apparent_magnitude: "mag", illumination_percent: "%", phase_angle_deg: "deg",
  };
  elements.forEach((element) => {
    const field = element.dataset.planetValue || element.dataset.sunValue;
    element.textContent = formatAstronomyValue(data?.[field], units[field], field?.endsWith("_km") ? 0 : 3);
  });
}

async function loadPlanetObservation(body) {
  updateText(selectors.planetError, "");
  updateText(selectors.planetTitle, `${celestialTargetConfig[body].displayName} Observation`);
  try {
    const payload = await fetchAstronomy(`/api/astronomy/body/${body}`);
    if (activeCelestialTargetId !== body) return;
    renderBodyValues(selectors.planetValues, payload.data || {});
    selectors.planetMeta.forEach((element) => {
      const field = element.dataset.planetMeta;
      const value = field === "source" ? payload.source : payload[field];
      element.textContent = formatAstronomyValue(value);
    });
    setObservationBadge(payload.status, payload.stale || payload.status === "stale");
    const imageryConfig = PLANET_IMAGERY_CONFIG[body];
    if (imageryConfig?.renderMode === "observation-disc" && !packagedGlobeOf(body)) {
      const imagery = planetImageryCache.get(body);
      updateText(selectors.solarSystemStatus,
        `${imagery?.product || imageryConfig.productName}. Observation disc — not used as a global texture. JPL ephemeris ${payload.status}; observation time ${formatAstronomyValue(payload.observed_at)}.`);
    } else {
      updateText(selectors.solarSystemStatus, `${celestialTargetConfig[body].displayName} ephemeris ${payload.status}. Observation time ${formatAstronomyValue(payload.observed_at)}.`);
    }
  } catch {
    if (activeCelestialTargetId !== body) return;
    selectors.planetValues.forEach((element) => { element.textContent = "Unavailable"; });
    selectors.planetMeta.forEach((element) => { element.textContent = "Unavailable"; });
    updateText(selectors.planetError, `${celestialTargetConfig[body].displayName} ephemeris temporarily unavailable`);
    setObservationBadge("unavailable");
  }
}

async function loadSunObservation() {
  const [, , ephemerisResult] = await Promise.allSettled([
    loadSolarImage(activeSolarImageMode),
    loadSolarObservation(),
    fetchAstronomy("/api/astronomy/body/sun"),
  ]);
  if (activeCelestialTargetId !== "sun") return;
  if (ephemerisResult.status === "fulfilled") {
    renderBodyValues(selectors.sunValues, ephemerisResult.value.data || {});
    updateText(selectors.sunEphemerisTime, formatAstronomyValue(ephemerisResult.value.observed_at));
  } else {
    selectors.sunValues.forEach((element) => { element.textContent = "Unavailable"; });
    updateText(selectors.sunEphemerisTime, "Unavailable");
  }
  if (ephemerisResult.status === "fulfilled") solarNumericalActive = true;
  updateSunStatusMessage();
}

function setHistoryPlaybackStatus(status, detail = "") {
  const value = String(status || "ERROR").toUpperCase();
  updateText(selectors.historyPlaybackStatus, value);
  updateText(selectors.historyModeIndicator, pcsSystemMode);
  if (selectors.historyPlaybackStatus) selectors.historyPlaybackStatus.className = `status-pill ${["LIVE", "REPLAY_READY", "PLAYING", "PAUSED", "ARCHIVED"].includes(value) ? "status-normal" : value === "FRAME_LOADING" ? "status-muted" : "status-alert"}`;
  if (selectors.historyModeIndicator) selectors.historyModeIndicator.className = `status-pill ${pcsSystemMode === "LIVE" ? "status-normal" : "status-attention"}`;
  if (detail) updateText(selectors.timelineStatus, detail);
}

function historyLocalTimestamp(value) {
  if (!value) return "—";
  const region = regionConfig[activeRegionId] || regionConfig.global;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat(getCurrentLanguage(), { timeZone: region.timeZone || "UTC", dateStyle: "medium", timeStyle: "long" }).format(date);
}

function setReplayLayerControls(availableLayerIds = new Set()) {
  document.querySelectorAll("[data-weather-layer], [data-pcs-layer]").forEach((control) => {
    const layerId = control.dataset.weatherLayer || control.dataset.pcsLayer;
    if (pcsSystemMode === "LIVE") {
      control.disabled = false;
      control.title = "";
      return;
    }
    const available = availableLayerIds.has(layerId);
    control.disabled = !available;
    control.checked = available && replaySelectedLayers.has(layerId);
    control.title = available ? t("historical_layer_available") : t("historical_layer_unavailable");
    const opacity = earthLayerOpacityControl(layerId);
    if (opacity) opacity.disabled = !available || !control.checked;
    const config = earthLayerRuntime?.registry.get(layerId) || REGIONAL_LAYER_CONFIG[layerId] || EARTH_IMAGERY_CONFIG[layerId];
    if (config) renderWeatherLegend(config, available && control.checked);
  });
}

function historyListItem(title, detail, status = null) {
  const item = document.createElement("li");
  const strong = document.createElement("strong"); strong.textContent = title || t("unavailable"); item.append(strong);
  if (status) { const badge = document.createElement("span"); badge.className = "status-pill status-muted"; badge.textContent = status; item.append(" ", badge); }
  if (detail) { const small = document.createElement("small"); small.textContent = detail; item.append(small); }
  return item;
}

function renderHistoryPanel(payload, archived = false) {
  if (!selectors.historyPanel) return;
  selectors.historyPanel.hidden = false;
  const day = payload.day || {};
  updateText(selectors.historyPanelTitle, day.date_utc || payload.replay_date || t("historical_day"));
  const status = archived ? "ARCHIVED" : payload.playback_status || day.reconstruction_status || "FRAME_UNAVAILABLE";
  updateText(selectors.historyPanelStatus, status);
  selectors.historyPanelStatus.className = `status-pill ${["ARCHIVED", "REPLAY_READY"].includes(status) ? "status-normal" : "status-muted"}`;
  const completeness = payload.completeness || day.reconstruction_completeness || {};
  const score = completeness.score;
  updateText(selectors.historyCompleteness, score == null ? `${t("insufficient_data")} · ${(completeness.missing_components || []).join(", ") || t("archive_coverage_partial")}` : `${(Number(score) * 100).toFixed(1)}% · ${completeness.formula_version}`);
  const summary = document.createDocumentFragment();
  summary.append(
    createDefinitionRow(t("mode_live"), pcsSystemMode),
    createDefinitionRow(t("utc_timestamp"), payload.frame_timestamp_utc || day.date_utc || "—"),
    createDefinitionRow(t("snapshot_count"), archived ? day.snapshot_count ?? 0 : payload.snapshots?.length ?? 0),
    createDefinitionRow(t("source_count"), archived ? day.source_count ?? 0 : payload.sources?.length ?? 0),
    createDefinitionRow(t("archive_coverage"), day.reconstruction_status || payload.playback_status || "NOT_ARCHIVED"),
  );
  selectors.historySummary?.replaceChildren(summary);

  const briefItems = payload.daily_brief_items || [];
  const briefNodes = briefItems.map((snapshot) => {
    const item = snapshot.value_json || snapshot;
    const times = `${t("published_at")}: ${formatPcsTime(item.published_at || snapshot.published_at)} · ${t("retrieval_time")}: ${formatPcsTime(item.retrieved_at || snapshot.retrieved_at)} · ${t("available_to_pcs_at")}: ${formatPcsTime(snapshot.available_to_pcs_at || item.retrieved_at)}`;
    return historyListItem(item.title || snapshot.dataset, `${item.source_name || snapshot.source_name} · ${times}`, item.historical_status || snapshot.data_state_at_request || snapshot.data_state);
  });
  selectors.historyDailyBrief?.replaceChildren(...(briefNodes.length ? briefNodes : [historyListItem(t("daily_brief_history"), t("not_archived"), "NOT_ARCHIVED")]));

  const eventNodes = (payload.events || payload.event_candidates || []).map((event) => {
    const wrapper = document.createElement("article"); wrapper.className = "history-event-section";
    const title = document.createElement("strong"); title.textContent = event.title; wrapper.append(title);
    const before = document.createElement("div"); before.className = "history-event-before";
    const beforeTitle = document.createElement("h4"); beforeTitle.textContent = t("before_event");
    const beforeText = document.createElement("p"); beforeText.textContent = `${t("information_available")}: ${event.before_event?.information_available?.length ?? (event.event_status === "AVAILABLE_AT_TIME" ? 1 : 0)} · ${t("causal_status")}: ${event.before_event?.causal_status || event.causal_status || "NOT_ESTABLISHED"} · ${t("uncertainty")}: ${event.before_event?.uncertainty ?? "—"}`;
    before.append(beforeTitle, beforeText); wrapper.append(before);
    const after = document.createElement("div"); after.className = "history-event-after";
    const afterTitle = document.createElement("h4"); afterTitle.textContent = t("after_event");
    const confirmations = event.after_event?.official_confirmation || [];
    const afterText = document.createElement("p"); afterText.textContent = confirmations.length ? `${t("official_confirmation_time")}: ${confirmations.map((item) => formatPcsTime(item.official_confirmation_time)).join(", ")}` : t("not_available_at_time");
    after.append(afterTitle, afterText); wrapper.append(after); return wrapper;
  });
  selectors.historyEvents?.replaceChildren(...(eventNodes.length ? eventNodes : [historyListItem(t("historical_event_view"), t("not_archived"), "NOT_ARCHIVED")]));

  const sources = payload.sources || payload.source_availability || [];
  const sourceNodes = sources.map((source) => historyListItem(`${source.provider} · ${source.dataset}`, `${source.source_name || ""} · ${t("publication_time")}: ${formatPcsTime(source.publication_time)} · ${t("retrieval_time")}: ${formatPcsTime(source.retrieval_time)} · ${t("available_to_pcs_at")}: ${formatPcsTime(source.first_known_available_time)}`, source.access_status || "AVAILABLE_AT_TIME"));
  selectors.historySources?.replaceChildren(...(sourceNodes.length ? sourceNodes : [historyListItem(t("source_availability"), t("not_archived"), "NOT_ARCHIVED")]));
}

async function loadHistoryStatus() {
  const response = await fetch(`${WEATHER_PROXY_BASE}/api/history/status`, { cache: "no-store" });
  if (!response.ok) throw new Error(`History status HTTP ${response.status}`);
  historyStatus = await response.json();
  const daysResponse = await fetch(`${WEATHER_PROXY_BASE}/api/history/days?start=2026-07-01&limit=100`, { cache: "no-store" });
  if (!daysResponse.ok) throw new Error(`History days HTTP ${daysResponse.status}`);
  historyDays = (await daysResponse.json()).days || [];
  const first = historyStatus.earliest_reconstructed_day || historyDays[0]?.date_utc;
  const last = historyStatus.latest_reconstructed_day || historyDays.at(-1)?.date_utc;
  if (selectors.historyDate) {
    if (first) selectors.historyDate.min = first;
    if (last) selectors.historyDate.max = last;
    selectors.historyDate.value = selectors.historyDate.value || last || new Date().toISOString().slice(0, 10);
  }
  updateText(selectors.historyAvailableRange, first && last ? `${first} — ${last}` : "NOT_ARCHIVED");
  return historyStatus;
}

async function loadHistoryTimeline(date) {
  const generation = ++historyRequestGeneration;
  historyAbortController?.abort(); historyAbortController = new AbortController();
  const region = activeRegionId === "global" ? "" : `&region=${encodeURIComponent(activeRegionId)}`;
  const response = await fetch(`${WEATHER_PROXY_BASE}/api/history/replay/timeline?date=${encodeURIComponent(date)}${region}`, { cache: "no-store", signal: historyAbortController.signal });
  if (generation !== historyRequestGeneration) return null;
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Timeline HTTP ${response.status}`);
  }
  const timeline = await response.json();
  if (generation !== historyRequestGeneration) return null;
  historyTimelineFrames = (timeline.frames?.length
    ? timeline.frames
    : (timeline.available_frame_timestamps || []).map((timestamp) => ({ timestamp, availability: "AVAILABLE" })))
    .map((frame) => typeof frame === "string" ? { timestamp: frame, availability: "AVAILABLE" } : frame);
  historyGapThresholdSeconds = Number(timeline.gap_threshold_seconds) || 21600;
  historyFrameIndex = Math.max(0, Math.min(historyFrameIndex, historyTimelineFrames.length - 1));
  updateText(selectors.historyMissingFrame, timeline.gaps?.length ? `${timeline.gaps.length} · ${selectors.historyGapPolicy?.value || "stop"}` : t("none"));
  return timeline;
}

async function loadArchivedDay() {
  const date = selectors.historyDate?.value;
  if (!date) return;
  const generation = ++historyRequestGeneration;
  historyAbortController?.abort(); historyAbortController = new AbortController();
  setHistoryPlaybackStatus("FRAME_LOADING", `${t("mode_archived")} · ${date}`);
  const response = await fetch(`${WEATHER_PROXY_BASE}/api/history/day/${encodeURIComponent(date)}`, { cache: "no-store", signal: historyAbortController.signal });
  if (generation !== historyRequestGeneration) return;
  if (!response.ok) {
    earthLayerRuntime?.clearReplayFrame();
    setHistoryPlaybackStatus("FRAME_UNAVAILABLE", `${date} · ${t("not_archived")}`);
    renderHistoryPanel({ day: { date_utc: date, reconstruction_status: "NOT_ARCHIVED" }, snapshots: [], sources: [], event_candidates: [], daily_brief_items: [] }, true);
    return;
  }
  const payload = await response.json();
  historyCurrentFrame = { ...payload, frame_timestamp_utc: `${date}T23:59:59.999Z`, replay_date: date };
  earthLayerRuntime?.clearReplayFrame();
  setReplayLayerControls(new Set());
  renderHistoryPanel(payload, true);
  setHistoryPlaybackStatus("ARCHIVED", `${t("mode_archived")} · ${date} · ${payload.day?.snapshot_count || 0} ${t("snapshots")}`);
  renderClock();
}

async function loadSelectedHistoryFrame(timestamp = null) {
  if (pcsSystemMode !== "REPLAY") return;
  const date = selectors.historyDate?.value;
  if (!date) return;
  const generation = ++historyRequestGeneration;
  historyAbortController?.abort(); historyAbortController = new AbortController();
  const selectedEntry = historyTimelineFrames[historyFrameIndex] || null;
  const selectedTimestamp = timestamp || selectedEntry?.timestamp || `${date}T23:59:59.999Z`;
  historyFrameLoadPending = true;
  setHistoryPlaybackStatus("FRAME_LOADING", `${t("frame_loading")} · ${selectedTimestamp}`);
  const parameters = new URLSearchParams({ date, timestamp: selectedTimestamp, region: activeRegionId });
  if (selectedEntry?.frame_id && selectedEntry.timestamp === selectedTimestamp) parameters.set("frame_id", selectedEntry.frame_id);
  if (replaySelectionInitialized) parameters.set("layers", replaySelectedLayers.size ? [...replaySelectedLayers].join(",") : "__none__");
  try {
    const response = await fetch(`${WEATHER_PROXY_BASE}/api/history/replay/frame?${parameters}`, { cache: "no-store", signal: historyAbortController.signal });
    if (generation !== historyRequestGeneration) return;
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || `Replay frame HTTP ${response.status}`);
    historyCurrentFrame = payload;
    const availableLayers = new Set(payload.available_layer_ids || (payload.snapshots || []).map((item) => item.layer_id).filter(Boolean));
    if (!replaySelectionInitialized && availableLayers.size) {
      replaySelectedLayers = new Set(availableLayers);
      replaySelectionInitialized = true;
    }
    setReplayLayerControls(availableLayers);
    const applied = await earthLayerRuntime.applyReplayFrame(payload, generation);
    if (generation !== historyRequestGeneration || applied.stale) return;
    historyAppliedFrameIndex = historyFrameIndex;
    renderHistoryPanel(payload, false);
    updateText(selectors.historyUtcTime, payload.frame_timestamp_utc);
    updateText(selectors.historyLocalTime, historyLocalTimestamp(payload.frame_timestamp_utc));
    updateText(selectors.historyMissingFrame, payload.missing_frame ? t("frame_unavailable") : t("none"));
    const regionalDetail = payload.regional_status === "NO_REGIONAL_HISTORICAL_DATA_GLOBAL_FRAME_AVAILABLE"
      ? " · NO REGIONAL HISTORICAL DATA · GLOBAL FRAME AVAILABLE" : "";
    setHistoryPlaybackStatus(payload.playback_status, `${payload.playback_status} · ${historyFrameIndex + 1}/${Math.max(1, historyTimelineFrames.length)} · ${payload.frame_timestamp_utc} · ${applied.layer_count || 0} ${t("active_layer_count")}${regionalDetail}`);
    renderClock();
  } catch (error) {
    if (error?.name === "AbortError") return;
    if (generation !== historyRequestGeneration) return;
    earthLayerRuntime?.clearReplayFrame();
    setHistoryPlaybackStatus("FRAME_UNAVAILABLE", `${t("frame_unavailable")} · ${error.message}`);
  } finally {
    if (generation === historyRequestGeneration) historyFrameLoadPending = false;
  }
}

async function setPcsSystemMode(mode) {
  const requested = ["LIVE", "REPLAY", "ARCHIVED"].includes(mode) ? mode : "LIVE";
  if (requested === pcsSystemMode && requested === "LIVE") return;
  clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null;
  historyAbortController?.abort(); historyAbortController = null; historyRequestGeneration += 1;
  if (requested !== "LIVE" && pcsSystemMode === "LIVE") {
    liveStateBeforeReplay = {
      regionId: activeRegionId,
      layers: [...activeEarthLayers.entries()].map(([layerId, entry]) => ({ layerId, opacity: entry.opacity })),
    };
    earthLayerRuntime?.deactivateAll();
    regionalObservationAbortController?.abort();
  }
  pcsSystemMode = requested;
  document.body.dataset.pcsSystemMode = requested;
  if (selectors.historyModeSelector) selectors.historyModeSelector.value = requested;
  updateText(selectors.historyModeIndicator, requested);
  selectors.historyPanel.hidden = requested === "LIVE";
  if (requested === "LIVE") {
    historyCurrentFrame = null; historyTimelineFrames = []; historyFrameIndex = 0; historyAppliedFrameIndex = 0; historyFrameLoadPending = false;
    replaySelectionInitialized = false; replaySelectedLayers.clear();
    earthLayerRuntime?.clearReplayFrame();
    earthLayerRuntime?.registry.forEach((_, layerId) => earthLayerRuntime.synchronizeControl(layerId, false));
    setReplayLayerControls(new Set());
    setHistoryPlaybackStatus("LIVE", t("live_restored"));
    await loadLayerCapabilitySnapshot();
    const restore = liveStateBeforeReplay; liveStateBeforeReplay = null;
    if (restore) {
      for (const item of restore.layers) {
        const opacity = earthLayerOpacityControl(item.layerId); if (opacity && Number.isFinite(item.opacity)) opacity.value = String(item.opacity);
        await earthLayerRuntime?.activate(item.layerId);
      }
    }
    await Promise.allSettled([loadLatestState(), loadRegionalObservation(activeRegionId), loadPcsEvidencePanels(), loadBatch3LayerStatus()]);
    renderClock(); return;
  }
  setReplayLayerControls(new Set());
  setHistoryPlaybackStatus("LOADING HISTORY", t("frame_loading"));
  try { await loadHistoryStatus(); } catch (error) {
    setHistoryPlaybackStatus("HISTORY SERVICE UNAVAILABLE", error.message);
    return;
  }
  if (requested === "ARCHIVED") { await loadArchivedDay(); return; }
  replaySelectionInitialized = false; replaySelectedLayers.clear();
  await loadHistoryTimeline(selectors.historyDate.value);
  historyFrameIndex = 0;
  historyAppliedFrameIndex = 0;
  await loadSelectedHistoryFrame();
}

function initializeHistoricalMode() {
  document.body.dataset.pcsSystemMode = pcsSystemMode;
  selectors.historyModeSelector?.addEventListener("change", () => { void runSafeAsync("historical mode switch", () => setPcsSystemMode(selectors.historyModeSelector.value)); });
  selectors.historyDate?.addEventListener("change", () => {
    historyFrameIndex = 0; replaySelectionInitialized = false; replaySelectedLayers.clear();
    if (pcsSystemMode === "ARCHIVED") void runSafeAsync("archived day loading", loadArchivedDay);
    if (pcsSystemMode === "REPLAY") void runSafeAsync("replay date loading", async () => { await loadHistoryTimeline(selectors.historyDate.value); await loadSelectedHistoryFrame(); });
  });
  selectors.historyGapPolicy?.addEventListener("change", () => updateText(selectors.historyMissingFrame, `${selectors.historyGapPolicy.value.toUpperCase()} · ${historyTimelineFrames.length} ${t("frames")}`));
  void runSafeAsync("historical status initialization", loadHistoryStatus);
}

function initializeFrameworkControls() {
  selectors.solarSystemControls.forEach((control) => {
    control.setAttribute("aria-pressed", String(control.dataset.solarTarget === "earth"));
    control.addEventListener("click", () => {
      if (control.closest("[data-celestial-system]") && !SATELLITE_REGISTRY[control.dataset.solarTarget]) {
        toggleCelestialSystem(control);
      }
      void setCelestialTarget(control.dataset.solarTarget);
    });
  });
  selectors.solarImageControls.forEach((control) => {
    control.setAttribute("aria-pressed", String(control.dataset.solarImageMode === activeSolarImageMode));
    control.addEventListener("click", () => { void loadSolarImage(control.dataset.solarImageMode); });
  });

  selectors.monitoringScaleControls?.addEventListener("click", (event) => {
    const control = event.target.closest("[data-observatory-mode]");
    if (!control) return;
    selectors.monitoringScaleControls.querySelectorAll("[data-observatory-mode]").forEach((button) => {
      const active = button === control;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateText(selectors.observatoryModeStatus, `${control.textContent} scale active for ${celestialTargetConfig[activeCelestialTargetId].displayName}.`);
    updateText(selectors.monitoringScaleStatus, `${control.textContent} active`);
    if (activeCelestialTargetId === "moon" && cesiumViewer) {
      const mode = control.dataset.observatoryMode;
      clearMoonLandingSites();
      if (mode === "landing-sites") showMoonLandingSites();
      const view = mode === "far-side"
        ? { lon: 0, lat: 0, altitude: 16000000 }
        : mode === "landing-sites"
          ? { lon: -156.53, lat: 0.67, altitude: 4500000 }
          : { lon: 180, lat: 0, altitude: mode === "satellite-view" ? 7000000 : 16000000 };
      flyToWithRuntime({
        destination: Cesium.Cartesian3.fromDegrees(view.lon, view.lat, view.altitude),
        duration: 1.1,
      });
      updateText(selectors.observatoryModeStatus, `${control.textContent} active for Moon. Orientation is simplified; physical libration is not implemented.`);
    }
  });

  selectors.locateMe?.addEventListener("click", requestUserLocation);

  selectors.timelineControls.forEach((control) => {
    control.addEventListener("click", () => {
      const action = control.dataset.timelineAction || "timeline";
      if (action === "return-live") { void runSafeAsync("return to live", () => setPcsSystemMode("LIVE")); return; }
      if (pcsSystemMode === "ARCHIVED") { setHistoryPlaybackStatus("ARCHIVED", t("archived_no_playback")); return; }
      if (pcsSystemMode === "REPLAY") {
        if (!historyTimelineFrames.length) { setHistoryPlaybackStatus("FRAME_UNAVAILABLE", t("missing_frames")); return; }
        const frameTimestamp = (index) => historyReplayRuntime.timestamp(historyTimelineFrames[index]);
        const loadAtIndex = () => loadSelectedHistoryFrame(frameTimestamp(historyFrameIndex));
        if (action === "pause") {
          clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null;
          historyAbortController?.abort(); historyAbortController = null; historyRequestGeneration += 1;
          historyFrameLoadPending = false; historyFrameIndex = historyAppliedFrameIndex;
          setHistoryPlaybackStatus("PAUSED", `${t("pause")} · ${frameTimestamp(historyFrameIndex)}`); return;
        }
        if (action === "step-back") historyFrameIndex = historyReplayRuntime.previous(historyFrameIndex);
        if (action === "step-forward") {
          const transition = historyReplayRuntime.next({ frames: historyTimelineFrames, index: historyFrameIndex,
            gapThresholdSeconds: historyGapThresholdSeconds, gapPolicy: selectors.historyGapPolicy?.value });
          if (transition.state === "END_OF_ARCHIVE") { setHistoryPlaybackStatus(transition.state, t("end_of_archive")); return; }
          if (transition.state === "STOPPED_AT_MISSING_FRAME") { setHistoryPlaybackStatus(transition.state, t("stopped_at_missing_frame")); return; }
          historyFrameIndex = transition.index;
          if (transition.state === "MISSING_FRAME_SKIPPED") setHistoryPlaybackStatus(transition.state, t("missing_frame_skipped"));
        }
        if (action === "play") {
          clearInterval(timelinePlaybackTimer);
          const speed = Math.max(0.5, Number(selectors.timelineSpeed?.value) || 1);
          setHistoryPlaybackStatus("PLAYING", `${t("play")} · ${speed}`);
          timelinePlaybackTimer = setInterval(() => {
            if (historyFrameLoadPending) return;
            if (historyFrameIndex >= historyTimelineFrames.length - 1) {
              clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null;
              setHistoryPlaybackStatus("END_OF_ARCHIVE", t("end_of_archive")); return;
            }
            const transition = historyReplayRuntime.next({ frames: historyTimelineFrames, index: historyFrameIndex,
              gapThresholdSeconds: historyGapThresholdSeconds, gapPolicy: selectors.historyGapPolicy?.value });
            if (transition.state === "STOPPED_AT_MISSING_FRAME") {
              clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null;
              setHistoryPlaybackStatus("STOPPED_AT_MISSING_FRAME", t("stopped_at_missing_frame")); return;
            }
            historyFrameIndex = transition.index;
            if (transition.state === "MISSING_FRAME_SKIPPED") setHistoryPlaybackStatus(transition.state, t("missing_frame_skipped"));
            void loadAtIndex();
          }, historyReplayRuntime.delayMs(speed));
          return;
        }
        void loadAtIndex(); return;
      }
      if (!timelineFrames.length) { updateText(selectors.timelineStatus, `${pcsStatusLabel("waiting_for_time_series")}. ${t("validated_timeline_unavailable")}`); return; }
      const showFrame = () => {
        const frame = timelineFrames[timelineFrameIndex];
        updateText(selectors.timelineStatus, `${pcsStatusLabel("active")} · ${timelineFrameIndex + 1}/${timelineFrames.length} · ${formatPcsTime(frame?.occurred_at)} · ${frame?.description || frame?.milestone_type || ""}`);
      };
      if (action === "pause") { clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null; showFrame(); return; }
      if (action === "step-back") timelineFrameIndex = (timelineFrameIndex - 1 + timelineFrames.length) % timelineFrames.length;
      if (action === "step-forward") timelineFrameIndex = (timelineFrameIndex + 1) % timelineFrames.length;
      if (action === "play") {
        clearInterval(timelinePlaybackTimer);
        const speed = Math.max(0.5, Number(selectors.timelineSpeed?.value) || 1);
        timelinePlaybackTimer = setInterval(() => { timelineFrameIndex = (timelineFrameIndex + 1) % timelineFrames.length; showFrame(); }, 2000 / speed);
      }
      showFrame();
    });
  });

  selectors.timelineSpeed?.addEventListener("change", () => {
    if (pcsSystemMode === "REPLAY" && timelinePlaybackTimer) {
      document.querySelector('[data-timeline-action="play"]')?.click();
      return;
    }
    updateText(selectors.timelineStatus, `${t("timeline_speed")}: ${selectors.timelineSpeed.value}×`);
  });

  selectors.soundToggle?.addEventListener("change", () => {
    selectors.soundToggle.checked = false;
    updateText(selectors.audioStatus, "NOT_CONFIGURED. No audio assets loaded.");
  });

  selectors.voiceToggle?.addEventListener("change", () => {
    selectors.voiceToggle.checked = false;
    updateText(selectors.audioStatus, "NOT_CONFIGURED. No voice assets loaded.");
  });
}

function initializeLayerControls() {
  if (!selectors.layerControls.length) {
    return;
  }

  selectors.layerControls.forEach((control) => {
    control.addEventListener("change", () => {
      if (!control.checked) {
        updateText(selectors.layerControlMessage, "Select a layer to view connection status.");
        return;
      }

      const status = control.dataset.layerStatus;

      if (status === "connected") {
        updateText(selectors.layerControlMessage, "Layer selected. Visualization overlay is not implemented in this milestone.");
        return;
      }

      if (status === "waiting") {
        updateText(selectors.layerControlMessage, "Dataset not connected yet.");
        return;
      }

      updateText(selectors.layerControlMessage, "UNAVAILABLE. No provider-backed observation is connected.");
    });
  });
}

function renderBuildTimestamp() {
  updateText(selectors.buildTimestamp, document.lastModified || "Static prototype");
}

function visitorApiUrl(path) {
  return `${VISITOR_API_BASE}${path}`;
}

function setVisitorMetric(element, value) {
  updateText(element, value === null || typeof value === "undefined" ? "—" : String(value));
}

function setVisitorUnavailable() {
  [
    selectors.visitorOnline,
    selectors.visitorToday,
    selectors.visitorTotal,
    selectors.visitorUnique,
    selectors.visitorCountries,
    selectors.visitorLatest,
    selectors.visitorUpdated,
  ].forEach((element) => updateText(element, "Unavailable"));
  updateText(selectors.visitorNetworkStatus, "Unavailable");
}

function getVisitorSessionId() {
  const existing = readStorageValue(VISITOR_SESSION_STORAGE_KEY, "");
  if (existing) return existing;
  let generated = "";
  if (window.crypto?.randomUUID) {
    generated = window.crypto.randomUUID();
  } else if (window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    generated = [...bytes].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  } else {
    generated = `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`;
  }
  writeStorageValue(VISITOR_SESSION_STORAGE_KEY, generated);
  return generated;
}

async function postVisitorEvent(path) {
  if (!visitorSessionId) return null;
  const response = await fetch(visitorApiUrl(path), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ sessionId: visitorSessionId }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Visitor API failed: ${path}`);
  return response.json();
}

function formatVisitorNumber(value) {
  return typeof value === "number" ? value.toLocaleString() : "—";
}

function formatVisitorPlace(location) {
  if (!location) return "—";
  if (location.city && location.country) return `${location.city}, ${location.country}`;
  if (location.city) return location.city;
  if (location.country) return location.country;
  return "Unknown Region";
}

function formatVisitorLocalTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString([], {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function refreshVisitorStats() {
  try {
    const response = await fetch(visitorApiUrl("/api/visitors/stats"), { cache: "no-store" });
    if (!response.ok) throw new Error("visitor_stats_unavailable");
    const stats = await response.json();
    setVisitorMetric(selectors.visitorOnline, formatVisitorNumber(stats.online));
    setVisitorMetric(selectors.visitorToday, formatVisitorNumber(stats.todayVisits));
    setVisitorMetric(selectors.visitorTotal, formatVisitorNumber(stats.totalVisits));
    setVisitorMetric(selectors.visitorUnique, formatVisitorNumber(stats.uniqueSessions));
    setVisitorMetric(selectors.visitorCountries, formatVisitorNumber(stats.countries));
    setVisitorMetric(selectors.visitorLatest, formatVisitorPlace(stats.latestVisitor));
    setVisitorMetric(selectors.visitorUpdated, formatVisitorLocalTime(stats.lastUpdated));
    updateText(selectors.visitorNetworkStatus, "PCS Global Observatory Network active.");
  } catch (error) {
    setVisitorUnavailable();
  }
}

function updateVisitorLayerVisibility() {
  const isEarth = activeCelestialTargetId === "earth" && earthRenderContextActive;
  const heatEnabled = readStorageValue(OBSERVATION_HEAT_STORAGE_KEY, "false") === "true";
  const networkEnabled = readStorageValue(NETWORK_CONNECTIONS_STORAGE_KEY, "false") === "true";
  if (visitorDataSource) visitorDataSource.show = isEarth;
  if (visitorHeatDataSource) visitorHeatDataSource.show = isEarth && heatEnabled;
  if (visitorNetworkDataSource) visitorNetworkDataSource.show = isEarth && networkEnabled;
  if (dataConnectionDataSource) dataConnectionDataSource.show = isEarth;
  if (aviationPrimitiveCollection) aviationPrimitiveCollection.show = isEarth;
  if (shippingPrimitiveCollection && !shippingPrimitiveCollection.isDestroyed()) shippingPrimitiveCollection.show = isEarth;
  if (maritimePrimitiveCollection) maritimePrimitiveCollection.show = isEarth;
}

function deactivateEarthRenderingForDeepSpace() {
  earthRenderContextGeneration += 1;
  earthRenderContextActive = false;
  geographicMarkers.setRenderingEnabled(false, cesiumViewer?.scene, window.Cesium);
  earthLayerRuntime?.setRenderVisibility?.(false);
  updateVisitorLayerVisibility();
  return earthRenderContextGeneration;
}

function restoreEarthRenderingAfterDeepSpace() {
  earthRenderContextGeneration += 1;
  earthRenderContextActive = activeCelestialTargetId === "earth";
  earthLayerRuntime?.setRenderVisibility?.(earthRenderContextActive);
  geographicMarkers.setRenderingEnabled(earthRenderContextActive, cesiumViewer?.scene, window.Cesium);
  updateVisitorLayerVisibility();
  return earthRenderContextActive;
}

function ensureVisitorDataSources() {
  if (!cesiumViewer || !window.Cesium) return;
  if (!visitorDataSource) {
    visitorDataSource = new Cesium.CustomDataSource("visitorDataSource");
    cesiumViewer.dataSources.add(visitorDataSource);
  }
  if (!visitorHeatDataSource) {
    visitorHeatDataSource = new Cesium.CustomDataSource("visitorHeatDataSource");
    cesiumViewer.dataSources.add(visitorHeatDataSource);
  }
  if (!visitorNetworkDataSource) {
    visitorNetworkDataSource = new Cesium.CustomDataSource("visitorNetworkDataSource");
    cesiumViewer.dataSources.add(visitorNetworkDataSource);
  }
  updateVisitorLayerVisibility();
}

function renderVisitorLocations(locations = []) {
  ensureVisitorDataSources();
  if (!visitorDataSource || !window.Cesium) return;
  visitorLocationByEntityId = new Map();
  const activeMarkerIds = new Set();
  locations.slice(0, 100).forEach((location) => {
    const coordinates = geographicMarkers.normalizeCoordinates(location);
    const count = Math.max(1, Number(location.count || 1));
    const markerId = [location.countryCode, location.country, location.city, coordinates.latitude, coordinates.longitude].filter((value) => value !== null && value !== undefined && value !== "").join("|");
    const entity = upsertGeographicEntity({
      collection: visitorDataSource.entities,
      layerId: "visitor-locations",
      markerId,
      canonicalRegionId: "global",
      coordinates,
      type: "visitor-point",
      metadata: location,
      entityOptions: { name: formatVisitorPlace(location), point: {
        pixelSize: Math.min(11, 5 + Math.log2(count + 1) * 1.6),
        color: Cesium.Color.fromCssColorString("#38bdf8").withAlpha(0.82),
        outlineColor: Cesium.Color.WHITE.withAlpha(0.9),
        outlineWidth: 1.5,
        heightReference: Cesium.HeightReference.NONE,
      } },
    });
    if (!entity) return;
    activeMarkerIds.add(markerId);
    visitorLocationByEntityId.set(entity.id, location);
  });
  geographicMarkers.reconcileLayer("visitor-locations", activeMarkerIds);
  updateVisitorLayerVisibility();
}

function renderRecentVisitorRegions(locations = []) {
  if (!selectors.visitorRecentRegions) return;
  const items = locations.slice(0, 5).map((location) => {
    const item = document.createElement("li");
    item.textContent = formatVisitorPlace(location);
    return item;
  });
  if (!items.length) {
    const item = document.createElement("li");
    item.textContent = "—";
    items.push(item);
  }
  selectors.visitorRecentRegions.replaceChildren(...items);
}

async function refreshVisitorLocations() {
  const requestGeneration = earthRenderContextGeneration;
  try {
    const response = await fetch(visitorApiUrl("/api/visitors/locations"), { cache: "no-store" });
    if (!response.ok) throw new Error("visitor_locations_unavailable");
    const payload = await response.json();
    if (!earthRenderContextActive || requestGeneration !== earthRenderContextGeneration || activeCelestialTargetId !== "earth") return;
    const locations = Array.isArray(payload.locations) ? payload.locations : [];
    renderVisitorLocations(locations);
    renderRecentVisitorRegions(locations);
  } catch (error) {
    updateText(selectors.visitorNetworkStatus, "Visitor locations unavailable; keeping previous markers.");
  }
}

function renderVisitorTrendChart(trend = [], range = "24h") {
  if (!selectors.visitorTrendChart) return;
  if (!trend.length) {
    updateText(selectors.visitorTrendChart, "—");
    return;
  }
  const width = 260;
  const height = 112;
  const pad = 16;
  const maxValue = Math.max(1, ...trend.map((bucket) => Math.max(bucket.visits || 0, bucket.uniqueSessions || 0)));
  const pointsFor = (key) => trend.map((bucket, index) => {
    const x = trend.length <= 1 ? pad : pad + (index / (trend.length - 1)) * (width - pad * 2);
    const y = height - pad - ((bucket[key] || 0) / maxValue) * (height - pad * 2);
    return `${x},${y}`;
  }).join(" ");
  const labels = [trend[0], trend[trend.length - 1]].filter(Boolean).map((bucket) => {
    const date = new Date(bucket.time);
    return range === "24h"
      ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : date.toLocaleDateString([], { month: "short", day: "numeric" });
  });
  selectors.visitorTrendChart.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" aria-hidden="true">
      <line x1="${pad}" y1="${height - pad}" x2="${width - pad}" y2="${height - pad}" stroke="rgba(159,183,213,.36)"></line>
      <polyline points="${pointsFor("visits")}" fill="none" stroke="#22d3ee" stroke-width="2"></polyline>
      <polyline points="${pointsFor("uniqueSessions")}" fill="none" stroke="#9d7cff" stroke-width="1.5" opacity=".86"></polyline>
    </svg>
    <div class="visitor-section-heading"><small>${labels[0] || ""}</small><small>${labels[1] || ""}</small></div>
    <small><span style="color:#22d3ee">Visits</span> / <span style="color:#9d7cff">Unique sessions</span></small>`;
}

function renderVisitorCountryRanking(countries = []) {
  if (!selectors.visitorCountryRanking) return;
  const items = countries.slice(0, 5).map((country, index) => {
    const item = document.createElement("li");
    item.innerHTML = `<strong>${index + 1}. ${country.country || country.countryCode}</strong> <span>${formatVisitorNumber(country.visits)} visits</span><br><small>${formatVisitorNumber(country.uniqueSessions)} unique sessions</small>`;
    return item;
  });
  if (!items.length) {
    const item = document.createElement("li");
    item.textContent = "—";
    items.push(item);
  }
  selectors.visitorCountryRanking.replaceChildren(...items);
}

function renderVisitorHeat(heatLocations = []) {
  ensureVisitorDataSources();
  if (!visitorHeatDataSource || !window.Cesium) return;
  const activeMarkerIds = new Set();
  heatLocations.slice(0, 100).forEach((location) => {
    const coordinates = geographicMarkers.normalizeCoordinates(location);
    const weight = Math.max(1, Math.min(100, Number(location.weight || 1)));
    const alpha = Math.min(0.34, 0.08 + weight / 380);
    const markerId = `${coordinates.latitude}|${coordinates.longitude}`;
    const entity = upsertGeographicEntity({
      collection: visitorHeatDataSource.entities,
      layerId: "visitor-heat",
      markerId,
      canonicalRegionId: "global",
      coordinates,
      type: "heat-point",
      metadata: { weight },
      entityOptions: { point: {
        pixelSize: Math.min(26, 8 + Math.sqrt(weight) * 2.1),
        color: Cesium.Color.fromCssColorString("#0ea5e9").withAlpha(alpha),
        outlineColor: Cesium.Color.fromCssColorString("#7dd3fc").withAlpha(alpha + 0.12),
        outlineWidth: 1,
        heightReference: Cesium.HeightReference.NONE,
      } },
    });
    if (entity) activeMarkerIds.add(markerId);
  });
  geographicMarkers.reconcileLayer("visitor-heat", activeMarkerIds);
  updateVisitorLayerVisibility();
}

function renderVisitorNetwork(heatLocations = []) {
  ensureVisitorDataSources();
  if (!visitorNetworkDataSource || !window.Cesium) return;
  const locations = heatLocations
    .filter((location) => Number.isFinite(Number(location.latitude)) && Number.isFinite(Number(location.longitude)))
    .slice(0, 20);
  if (locations.length < 2) {
    visitorNetworkDataSource.entities.removeAll();
    updateVisitorLayerVisibility();
    return;
  }
  const totalWeight = locations.reduce((total, location) => total + Math.max(1, Number(location.weight || 1)), 0);
  const hubLon = locations.reduce((total, location) => total + Number(location.longitude) * Math.max(1, Number(location.weight || 1)), 0) / totalWeight;
  const hubLat = locations.reduce((total, location) => total + Number(location.latitude) * Math.max(1, Number(location.weight || 1)), 0) / totalWeight;
  const hub = geographicCartesianPosition({ longitude: hubLon, latitude: hubLat, height: 150000 }, { layerId: "visitor-network", markerId: "hub", type: "polyline-hub" });
  const activeIds = new Set();
  locations.forEach((location) => {
    const weight = Math.max(1, Math.min(100, Number(location.weight || 1)));
    const markerId = `${Number(location.latitude)}|${Number(location.longitude)}`;
    const id = `visitor-network:${markerId}`;
    const start = geographicCartesianPosition({ ...location, height: 30000 }, { layerId: "visitor-network", markerId, type: "polyline-origin" });
    if (!start || !hub) return;
    activeIds.add(id);
    const entity = visitorNetworkDataSource.entities.getById(id) || visitorNetworkDataSource.entities.add({ id, name: "PCS Observatory Network" });
    entity.polyline = new Cesium.PolylineGraphics({
        positions: [start, hub],
        width: Math.min(2.2, 0.8 + Math.sqrt(weight) / 12),
        arcType: Cesium.ArcType.GEODESIC,
        material: Cesium.Color.fromCssColorString("#38bdf8").withAlpha(0.18),
    });
  });
  [...visitorNetworkDataSource.entities.values].forEach((entity) => { if (!activeIds.has(entity.id)) visitorNetworkDataSource.entities.remove(entity); });
  updateVisitorLayerVisibility();
}

async function refreshVisitorAnalytics(range = visitorAnalyticsRange) {
  try {
    const response = await fetch(visitorApiUrl(`/api/visitors/analytics?range=${encodeURIComponent(range)}`), { cache: "no-store" });
    if (!response.ok) throw new Error("visitor_analytics_unavailable");
    const analytics = await response.json();
    latestVisitorAnalytics = analytics;
    latestVisitorAnalyticsAt = Date.now();
    visitorAnalyticsRange = analytics.range || range;
    renderVisitorTrendChart(analytics.trend || [], visitorAnalyticsRange);
    renderVisitorCountryRanking(analytics.countryRanking || []);
    renderVisitorHeat(analytics.heatLocations || []);
    renderVisitorNetwork(analytics.heatLocations || []);
    updateText(selectors.visitorAnalyticsStatus, "Updated");
  } catch (error) {
    updateText(selectors.visitorAnalyticsStatus, "Unavailable");
    if (latestVisitorAnalytics) {
      renderVisitorTrendChart(latestVisitorAnalytics.trend || [], latestVisitorAnalytics.range || visitorAnalyticsRange);
      renderVisitorCountryRanking(latestVisitorAnalytics.countryRanking || []);
    }
  }
}

function initializeVisitorControls() {
  if (selectors.visitorDetails) {
    selectors.visitorDetails.open = !window.matchMedia("(max-width: 820px)").matches;
  }
  if (selectors.visitorHeatToggle) {
    selectors.visitorHeatToggle.checked = readStorageValue(OBSERVATION_HEAT_STORAGE_KEY, "false") === "true";
    selectors.visitorHeatToggle.addEventListener("change", () => {
      writeStorageValue(OBSERVATION_HEAT_STORAGE_KEY, String(selectors.visitorHeatToggle.checked));
      if (!selectors.visitorHeatToggle.checked) geographicMarkers.removeLayer("visitor-heat");
      else renderVisitorHeat(latestVisitorAnalytics?.heatLocations || []);
      updateVisitorLayerVisibility();
    });
  }
  if (selectors.visitorNetworkToggle) {
    selectors.visitorNetworkToggle.checked = readStorageValue(NETWORK_CONNECTIONS_STORAGE_KEY, "false") === "true";
    selectors.visitorNetworkToggle.addEventListener("change", () => {
      writeStorageValue(NETWORK_CONNECTIONS_STORAGE_KEY, String(selectors.visitorNetworkToggle.checked));
      if (!selectors.visitorNetworkToggle.checked) visitorNetworkDataSource?.entities.removeAll();
      else renderVisitorNetwork(latestVisitorAnalytics?.heatLocations || []);
      updateVisitorLayerVisibility();
    });
  }
  selectors.visitorRangeTabs.forEach((button) => {
    button.addEventListener("click", () => {
      visitorAnalyticsRange = button.dataset.visitorRange || "24h";
      selectors.visitorRangeTabs.forEach((tab) => {
        const active = tab === button;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      });
      void runSafeAsync("visitor analytics range refresh", () => refreshVisitorAnalytics(visitorAnalyticsRange));
    });
  });
}

async function initializeVisitorNetwork() {
  initializeVisitorControls();
  ensureVisitorDataSources();
  visitorSessionId = getVisitorSessionId();
  try {
    await postVisitorEvent("/api/visitors/register");
  } catch (error) {
    updateText(selectors.visitorNetworkStatus, "Unavailable");
  }
  await Promise.allSettled([
    refreshVisitorStats(),
    refreshVisitorLocations(),
    refreshVisitorAnalytics(visitorAnalyticsRange),
  ]);
}

async function pingVisitorPresence() {
  try {
    await postVisitorEvent("/api/visitors/ping");
  } catch {
    updateText(selectors.visitorNetworkStatus, "Visitor presence ping unavailable; retrying automatically.");
  }
}

function reportStartupError(label, error) {
  console.error(`[PCS_OBSERVATORY] ${label} failed:`, error);
  const currentMessage = selectors.dataMessage?.textContent || "";
  if (!currentMessage.includes("Initialization warning")) {
    updateText(selectors.dataMessage, `Initialization warning: ${label}. Core UI remains available.`);
  }
}

function runSafe(label, operation) {
  try {
    operation();
  } catch (error) {
    reportStartupError(label, error);
  }
}

async function runSafeAsync(label, operation) {
  try {
    await operation();
  } catch (error) {
    if (error?.name === "AbortError") return;
    reportStartupError(label, error);
  }
}

function buildWeatherTileUrl(layerPath) {
  return `${WEATHER_PROXY_BASE}/tiles/openweather/${layerPath}/{z}/{x}/{y}.png`;
}

function updateWeatherActiveLayersStatus() {
  const labels = [...activeEarthLayers.keys()]
    .map((id) => earthLayerRuntime?.registry.get(id)?.label ?? WEATHER_LAYER_CONFIG[id]?.label ?? id)
    .join(", ");
  updateText(selectors.weatherActiveLayers, labels ? `Active layers: ${labels}` : "Active layers: none");
  if (selectors.weatherActiveLayers) {
    selectors.weatherActiveLayers.dataset.activeLayerCount = String(activeEarthLayers.size);
    selectors.weatherActiveLayers.dataset.activeResourceCount = String([...activeEarthLayers.values()].reduce((count, entry) => count + (entry.layer ? 1 : 0) + (entry.entities?.length || 0) + (entry.dataSources?.length || 0), 0));
    const viewer = earthLayerRuntime?.viewerProvider?.();
    if (viewer && !viewer.isDestroyed()) {
      selectors.weatherActiveLayers.dataset.cesiumImageryLayerCount = String(viewer.imageryLayers.length);
      selectors.weatherActiveLayers.dataset.cesiumEntityCount = String(viewer.entities.values.length);
      selectors.weatherActiveLayers.dataset.cesiumDataSourceCount = String(viewer.dataSources.length);
      selectors.weatherActiveLayers.dataset.cesiumImageryOrder = [...activeEarthLayers.entries()]
        .filter(([, entry]) => entry.layer)
        .sort((left, right) => viewer.imageryLayers.indexOf(left[1].layer) - viewer.imageryLayers.indexOf(right[1].layer))
        .map(([id]) => id)
        .join(",");
    }
  }
  refreshAnimationStatus();
}

function setWeatherProxyStatus(message) {
  updateText(selectors.weatherProxyStatus, message);
}

function setWeatherTileError(message) {
  updateText(selectors.weatherTileError, message);
}

function resetWeatherStatusDisplay() {
  updateWeatherActiveLayersStatus();
  setWeatherTileError("");
}

function weatherControl(layerId) {
  return [...selectors.weatherLayerControls].find((control) => control.dataset.weatherLayer === layerId) || null;
}

function weatherOpacityControl(layerId) {
  return [...selectors.weatherOpacityControls].find((control) => control.dataset.weatherOpacity === layerId) || null;
}

function earthLayerControl(layerId) {
  return weatherControl(layerId) || document.querySelector(`[data-pcs-layer="${CSS.escape(layerId)}"]`);
}

function earthLayerOpacityControl(layerId) {
  return weatherOpacityControl(layerId) || document.querySelector(`[data-pcs-opacity="${CSS.escape(layerId)}"]`);
}

function updateWeatherLayerMetadata(layerId, status, observationTime = null, retrievalTime = null, reason = null) {
  const source = weatherControl(layerId)?.closest(".weather-layer")?.querySelector("small");
  if (!source) return;
  const config = WEATHER_LAYER_CONFIG[layerId];
  const isAnnualObservation = config?.kind === "owid_choropleth";
  const isFutureValidTime = config?.kind === "marine_wmts" && observationTime && retrievalTime && new Date(observationTime) > new Date(retrievalTime);
  const timeLabel = isFutureValidTime ? "forecast valid" : config?.timeLabel || "observed";
  const isModelledBaseline = config?.kind === "population_raster";
  const times = [
    observationTime ? (isAnnualObservation ? `year ${observationTime}` : isModelledBaseline ? `modelled estimate · reference year ${String(observationTime).slice(0, 4)}` : `${timeLabel} ${formatPcsTime(observationTime)}`) : "observation time not supplied",
    retrievalTime ? `retrieved ${formatPcsTime(retrievalTime)}` : null,
  ].filter(Boolean).join("; ");
  source.textContent = `${config?.provider || "Provider unavailable"} · ${status}${times ? ` · ${times}` : ""}${reason ? ` · ${reason}` : ""}`;
}

function updateLayerCapabilityRuntime(layerId, runtimeStatus, failureReason = null, timestamps = {}) {
  const config = WEATHER_LAYER_CONFIG[layerId];
  const capabilityId = config?.capabilityId || layerId;
  const current = earthLayerCapabilityMatrix.get(capabilityId) || { layer_id: capabilityId };
  earthLayerCapabilityMatrix.set(capabilityId, {
    ...current,
    runtime_status: runtimeStatus,
    failure_reason: failureReason,
    latest_observation_time: timestamps.observationTime || current.latest_observation_time || null,
    latest_retrieval_time: timestamps.retrievalTime || current.latest_retrieval_time || null,
  });
  if (config) updateWeatherLayerMetadata(layerId, runtimeStatus, timestamps.observationTime, timestamps.retrievalTime, failureReason);
  const providerStatus = document.querySelector(`[data-pcs-layer-entry="${CSS.escape(capabilityId)}"] [data-pcs-provider-status]`);
  if (providerStatus) {
    const layer = earthLayerCapabilityMatrix.get(capabilityId);
    providerStatus.textContent = `${runtimeStatus} · ${layer.provider || "Provider unavailable"} · ${layerValueText(layer)}`;
  }
  const wrapper = document.querySelector(`[data-pcs-layer-entry="${CSS.escape(capabilityId)}"]`);
  const mapObservation = wrapper?.querySelector("[data-pcs-map-observation]");
  const mapObservationEnd = wrapper?.querySelector("[data-pcs-map-observation-end]");
  const mapRetrieval = wrapper?.querySelector("[data-pcs-map-retrieval]");
  if (mapObservation && timestamps.observationTime) mapObservation.textContent = formatPcsTime(timestamps.observationTime);
  if (mapObservationEnd && timestamps.observationEndTime) mapObservationEnd.textContent = formatPcsTime(timestamps.observationEndTime);
  if (mapRetrieval && timestamps.retrievalTime) mapRetrieval.textContent = formatPcsTime(timestamps.retrievalTime);
}

function renderWeatherLegend(config, visible) {
  const host = config.kind === "owid_choropleth"
    ? selectors.weatherLegends
    : ["weather", "population_raster"].includes(config.kind)
    ? selectors.weatherLegends
    : config.kind.startsWith("regional_")
      ? selectors.regionalLegends
      : document.querySelector(`[data-pcs-layer-entry="${CSS.escape(config.id)}"] [data-scientific-legend]`);
  if (!host) return;
  let legend = host.querySelector(`[data-weather-legend="${config.id}"]`);
  if (!legend) {
    legend = document.createElement("div");
    legend.className = "weather-legend";
    legend.dataset.weatherLegend = config.id;
    const label = document.createElement("span");
    label.textContent = `${config.label}: ${(config.legend || []).join(" · ")}`;
    legend.append(label);
    if (config.legendUrl) {
      const image = document.createElement("img");
      image.className = "scientific-legend-image";
      image.src = config.legendUrl;
      image.alt = `${config.label} legend`;
      legend.append(image);
    } else {
      const scale = document.createElement("span");
      scale.className = "weather-legend-scale";
      scale.setAttribute("aria-hidden", "true");
      legend.append(scale);
    }
    host.append(legend);
  }
  legend.hidden = !visible;
}

function updateOwidGeographicUi(config, renderer) {
  const controls = document.querySelector(`[data-owid-geographic-controls="${CSS.escape(config.id)}"]`);
  const slider = document.querySelector(`[data-owid-year="${CSS.escape(config.id)}"]`);
  const output = document.querySelector(`#${CSS.escape(config.id)}-year-output`);
  const column = renderer.metadata?.columns?.find((item) => item.unit || item.timespan) || renderer.metadata?.columns?.[0] || {};
  const range = window.PCSOwidGeographicLayer.parseYearRange(column.timespan, null);
  if (slider && Number.isFinite(range.min) && Number.isFinite(range.max)) {
    slider.min = String(range.min); slider.max = String(range.max); slider.value = String(renderer.year);
  }
  if (output) output.textContent = String(renderer.year) === String(range.max) ? `LATEST · ${renderer.year}` : String(renderer.year);
  if (controls) controls.hidden = false;
  config.legend = ["Low → High", "Scale: LOG", `Year: ${renderer.year}`, `Unit: ${column.unit || "not reported"}`, `Source: ${config.provider}`, "PCS validation: PENDING_VALIDATION"];
  const legend = selectors.weatherLegends?.querySelector(`[data-weather-legend="${CSS.escape(config.id)}"]`);
  if (legend) legend.querySelector("span").textContent = `${config.label}: ${config.legend.join(" · ")}`;
}

async function validateWeatherTile(config) {
  const response = await fetch(`${WEATHER_PROXY_BASE}/tiles/openweather/${config.path}/1/1/1.png`, { cache: "default" });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} from ${config.label} tile proxy`);
    error.status = response.status;
    throw error;
  }
  const contentType = response.headers.get("content-type") || "";
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!contentType.startsWith("image/") || bytes.length < 4 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) {
    throw new Error(`${config.label} tile proxy returned a non-PNG response`);
  }
  const observationHeader = response.headers.get("x-pcs-observation-time");
  return {
    observationTime: observationHeader && observationHeader !== "unavailable" ? observationHeader : null,
    retrievalTime: response.headers.get("x-pcs-retrieved-at") || new Date().toISOString(),
  };
}

let gibsCapabilitiesPromise = null;

function directXmlChildText(element, localName) {
  return element ? [...element.children].find((child) => child.localName === localName)?.textContent?.trim() || null : null;
}

async function resolveGibsDefinition(config) {
  if (!gibsCapabilitiesPromise) {
    gibsCapabilitiesPromise = fetch(config.capabilitiesUrl, { cache: "no-store" }).then(async (response) => {
      if (!response.ok) throw new Error(`NASA GIBS capabilities returned HTTP ${response.status}`);
      return new DOMParser().parseFromString(await response.text(), "application/xml");
    }).catch((error) => {
      gibsCapabilitiesPromise = null;
      throw error;
    });
  }
  const xml = await gibsCapabilitiesPromise;
  const layer = [...xml.getElementsByTagNameNS("*", "Layer")].find((item) => directXmlChildText(item, "Identifier") === config.gibsLayer);
  if (!layer) throw new Error(`NASA GIBS layer ${config.gibsLayer} is unavailable`);
  const time = [...layer.getElementsByTagNameNS("*", "Dimension")].find((item) => directXmlChildText(item, "Identifier") === "Time");
  const observationTime = directXmlChildText(time, "Default");
  if (!observationTime) throw new Error(`NASA GIBS did not publish a current time for ${config.gibsLayer}`);
  let observationEndTime = null;
  if (config.compositeDays) {
    const end = new Date(observationTime);
    end.setUTCDate(end.getUTCDate() + config.compositeDays - 1);
    observationEndTime = end.toISOString();
  }
  return { observationTime, observationEndTime, retrievalTime: new Date().toISOString() };
}

async function validateImageResource(url, label) {
  const response = await fetch(url, { cache: "default" });
  if (!response.ok) {
    const error = new Error(`HTTP ${response.status} from ${label}`);
    error.status = response.status;
    throw error;
  }
  const contentType = response.headers.get("content-type") || "";
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!contentType.startsWith("image/") || bytes.length < 4 || bytes[0] !== 0x89 || bytes[1] !== 0x50 || bytes[2] !== 0x4e || bytes[3] !== 0x47) throw new Error(`${label} returned a non-PNG response`);
}

function escapeLayerText(value) {
  return String(value ?? "Unavailable").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
}

function layerEntityDescription(rows) {
  return `<table>${rows.map(([label, value]) => `<tr><th>${escapeLayerText(label)}</th><td>${escapeLayerText(value)}</td></tr>`).join("")}</table>`;
}

function entityColor(config, opacity) {
  return Cesium.Color.fromCssColorString(config.color || "#ff7043").withAlpha(opacity);
}

function markerCategoryForType(type = "") {
  if (type.includes("earthquake")) return "earthquake";
  if (type.includes("fire")) return "fire";
  if (type.includes("cyclone")) return "cyclone";
  if (type.includes("coastal")) return "coastalStation";
  if (type.includes("station")) return "scienceStation";
  if (type.includes("visitor") || type.includes("heat")) return "visitor";
  if (type.includes("user")) return "userLocation";
  if (type.includes("alert")) return "alert";
  return "regionalObservation";
}

function currentCameraHeight() {
  return Number(cesiumViewer?.camera?.positionCartographic?.height) || Number.POSITIVE_INFINITY;
}

const geographicPointIconCache = new Map();

function cssColorValue(color, fallback) {
  try {
    return color?.toCssColorString?.() || fallback;
  } catch (_error) {
    return fallback;
  }
}

function geographicPointBillboard(point) {
  if (!point || typeof document === "undefined") return null;
  const pixelSize = Math.max(4, Math.ceil(Number(point.pixelSize) || 8));
  const outlineWidth = Math.max(0, Math.ceil(Number(point.outlineWidth) || 0));
  const fill = cssColorValue(point.color, "rgba(0, 229, 255, 1)");
  const outline = cssColorValue(point.outlineColor, "rgba(0, 0, 0, 1)");
  const cacheKey = `${pixelSize}|${outlineWidth}|${fill}|${outline}`;
  if (!geographicPointIconCache.has(cacheKey)) {
    const padding = Math.max(2, outlineWidth + 1);
    const canvas = document.createElement("canvas");
    canvas.width = pixelSize + padding * 2;
    canvas.height = pixelSize + padding * 2;
    const context = canvas.getContext("2d");
    const radius = pixelSize / 2;
    context.beginPath();
    context.arc(canvas.width / 2, canvas.height / 2, radius, 0, Math.PI * 2);
    context.fillStyle = fill;
    context.fill();
    if (outlineWidth > 0) {
      context.lineWidth = outlineWidth;
      context.strokeStyle = outline;
      context.stroke();
    }
    geographicPointIconCache.set(cacheKey, canvas);
  }
  return {
    image: geographicPointIconCache.get(cacheKey),
    verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
    horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
    heightReference: Cesium.HeightReference.NONE,
    distanceDisplayCondition: point.distanceDisplayCondition,
    scaleByDistance: point.scaleByDistance,
    translucencyByDistance: point.translucencyByDistance,
    show: point.show,
  };
}

function normalizeMarkerGraphics(entityOptions) {
  const normalized = { ...entityOptions };
  // Cesium PointGraphics is centred on its Cartesian anchor. At grazing globe
  // angles its lower half can be depth-clipped, appearing as an arc. Geographic
  // symbols use the same position but a bottom-anchored billboard so the full
  // marker remains above the surface while normal far-side occlusion is kept.
  if (normalized.point && !normalized.billboard) {
    const billboard = geographicPointBillboard(normalized.point);
    if (billboard) {
      normalized.billboard = billboard;
      delete normalized.point;
    }
  }
  if (normalized.billboard) normalized.billboard = { verticalOrigin: Cesium.VerticalOrigin.BOTTOM, ...normalized.billboard, heightReference: Cesium.HeightReference.NONE };
  if (normalized.point) normalized.point = { ...normalized.point, heightReference: Cesium.HeightReference.NONE };
  if (normalized.label) normalized.label = { verticalOrigin: Cesium.VerticalOrigin.BOTTOM, ...normalized.label, heightReference: Cesium.HeightReference.NONE };
  return normalized;
}

function upsertGeographicEntity({ collection = cesiumViewer?.entities, layerId, markerId, canonicalRegionId = activeRegionId || "global", coordinates, height = 0, visualOffsetMeters, type = "point", label = null, metadata = null, entityOptions = {} }) {
  const category = markerCategoryForType(type);
  const normalized = geographicMarkers.normalizeCoordinates(coordinates, {
    defaultObservedAltitudeMeters: height,
    visualOffsetMeters: visualOffsetMeters ?? geographicMarkers.visualOffsetForCamera(currentCameraHeight(), category),
  });
  return geographicMarkers.upsertCesiumEntity({
    collection,
    layerId,
    markerId,
    canonicalRegionId,
    longitude: normalized.longitude,
    latitude: normalized.latitude,
    observedAltitudeMeters: normalized.observedAltitudeMeters,
    visualOffsetMeters: normalized.visualOffsetMeters,
    visualCategory: category,
    type,
    label,
    metadata: { ...metadata, observedAltitudeMeters: normalized.observedAltitudeMeters, visualOffsetMeters: normalized.visualOffsetMeters },
    entityOptions: normalizeMarkerGraphics(entityOptions),
    CesiumApi: Cesium,
  });
}

function geographicCartesianPosition(coordinates, options = {}) {
  return geographicMarkers.geographicCartesianPosition(coordinates, options, Cesium);
}

function applyEntityOpacity(entry, config, opacity) {
  const color = entityColor(config, opacity);
  if (entry.points?.length) {
    const outline = Cesium.Color.YELLOW.withAlpha(opacity);
    entry.points.forEach((point) => {
      if (!point) return;
      point.color = color;
      point.outlineColor = outline;
    });
  }
  [...(entry.entities || []), ...(entry.dataSources || []).flatMap((source) => source.entities?.values || [])].forEach((entity) => {
    if (entity.point) entity.point.color = color;
    if (entity.label) entity.label.fillColor = color;
    if (entity.billboard) entity.billboard.color = Cesium.Color.WHITE.withAlpha(opacity);
    if (entity.polyline) entity.polyline.material = color;
    if (entity.polygon) entity.polygon.material = color.withAlpha(Math.min(opacity, 0.35));
    if (entity.ellipse) entity.ellipse.material = color.withAlpha(Math.min(opacity, 0.25));
  });
}

class CesiumLayerRuntimeController {
  constructor(viewerProvider) {
    this.viewerProvider = viewerProvider;
    this.registry = new Map();
    this.refreshingLayers = new Map();
    this.lastActivationError = null;
    this.operationGeneration = new Map();
    this.cameraPreservationResults = [];
    this.replayScope = { generation: 0, imageryLayers: [], dataSources: [], resourcesByLayer: new Map() };
  }

  captureCameraState(viewer = this.viewerProvider()) {
    if (!viewer?.camera || !window.Cesium) return null;
    const camera = viewer.camera;
    return {
      positionWC: { x: Number(camera.positionWC.x), y: Number(camera.positionWC.y), z: Number(camera.positionWC.z) },
      heading: Number(camera.heading),
      pitch: Number(camera.pitch),
      roll: Number(camera.roll),
      height: Number(camera.positionCartographic?.height),
    };
  }

  recordCameraPreservation(layerId, operation, before, viewer = this.viewerProvider()) {
    const after = this.captureCameraState(viewer);
    if (!before || !after) return null;
    const angularDifference = (left, right) => Math.abs(Cesium.Math.negativePiToPi(left - right));
    const record = {
      layerId,
      operation,
      cameraPositionPreserved: Cesium.Cartesian3.distance(before.positionWC, after.positionWC) <= 0.5,
      cameraOrientationPreserved: Math.max(angularDifference(before.heading, after.heading), angularDifference(before.pitch, after.pitch), angularDifference(before.roll, after.roll)) <= Cesium.Math.toRadians(0.001),
      cameraHeightPreserved: Math.abs(before.height - after.height) <= 0.5,
      measuredAt: new Date().toISOString(),
    };
    this.cameraPreservationResults.push(record);
    if (this.cameraPreservationResults.length > 200) this.cameraPreservationResults.shift();
    return record;
  }

  register(config) {
    const activeEntry = activeEarthLayers.get(config.id);
    this.registry.set(config.id, config);
    renderWeatherLegend(config, activeEarthLayers.has(config.id));
    const nextRetrievalTime = config.record?.latest_retrieval_time || config.record?.retrieved_at;
    if (activeEntry && nextRetrievalTime && nextRetrievalTime !== activeEntry.timestamps?.retrievalTime) {
      void this.refresh(config.id);
    }
  }

  get activeCount() {
    return activeEarthLayers.size;
  }

  setRenderVisibility(visible) {
    const enabled = Boolean(visible);
    activeEarthLayers.forEach((entry) => {
      (entry.entities || []).forEach((entity) => { entity.show = enabled; });
      (entry.dataSources || []).forEach((source) => { source.show = enabled; });
    });
    this.replayScope.dataSources.forEach((source) => { source.show = enabled; });
    return enabled;
  }

  synchronizeControl(layerId, active) {
    const control = earthLayerControl(layerId);
    const opacity = earthLayerOpacityControl(layerId);
    if (control) control.checked = active;
    if (opacity) opacity.disabled = !active;
    if (opacity && !active) delete opacity.dataset.appliedOpacity;
    const config = this.registry.get(layerId);
    if (config) renderWeatherLegend(config, active);
  }

  preserveOrder() {
    const viewer = this.viewerProvider();
    if (!viewer || viewer.isDestroyed()) return;
    [...activeEarthLayers.entries()]
      .filter(([, entry]) => entry.layer)
      .sort((left, right) => (this.registry.get(left[0])?.order || 0) - (this.registry.get(right[0])?.order || 0))
      .forEach(([, entry]) => viewer.imageryLayers.raiseToTop(entry.layer));
  }

  async createImageryEntry(config, viewer) {
    let timestamps;
    let url;
    let credit;
    let maximumLevel;
    if (config.kind === "weather") {
      timestamps = await validateWeatherTile(config);
      url = buildWeatherTileUrl(config.path);
      credit = "Weather data · OpenWeather";
      maximumLevel = WEATHER_TILE_MAX_ZOOM;
    } else if (config.kind === "external_raster") {
      url = `${WEATHER_PROXY_BASE}/tiles/sentinel/${config.path}/{z}/{x}/{y}.png${config.tileQuery || ""}`;
      const probe = config.path === "no2" ? ["2", "3", "1"] : ["7", "107", "55"];
      await validateImageResource(url.replace("{z}", probe[0]).replace("{x}", probe[1]).replace("{y}", probe[2]), `${config.label} CDSE tile`);
      const satellite = await fetch(`${WEATHER_PROXY_BASE}/api/satellite`).then((response) => response.ok ? response.json() : null);
      // Each card shows its own mission's scene; the backend's single
      // latest_acquisition is whichever mission happened to pass last.
      const mission = config.path === "no2" ? "Sentinel-5P" : "Sentinel-2";
      const acquired = (satellite?.products || []).filter((scene) => scene.mission === mission).map((scene) => scene.acquisition_time).filter(Boolean).sort().at(-1);
      timestamps = { observationTime: acquired || null, retrievalTime: satellite?.retrieved_at || null };
      credit = `Copernicus Data Space · ${config.label}`;
      maximumLevel = config.maximumLevel;
    } else if (config.kind === "marine_wmts") {
      const ocean = await fetch(`${WEATHER_PROXY_BASE}/api/ocean`).then((response) => response.ok ? response.json() : null);
      const dataset = ocean?.datasets?.find((item) => item.id === config.datasetId);
      if (!dataset?.wmts || !dataset.valid_time) throw new Error(`${config.label} WMTS metadata is unavailable.`);
      const provider = new Cesium.WebMapTileServiceImageryProvider({
        url: dataset.wmts.url, layer: dataset.wmts.layer, style: dataset.wmts.style, format: dataset.wmts.format,
        tileMatrixSetID: dataset.wmts.tile_matrix_set, tilingScheme: new Cesium.GeographicTilingScheme(),
        minimumLevel: 0, maximumLevel: config.maximumLevel, tileWidth: 256, tileHeight: 256,
        dimensions: { time: dataset.valid_time }, credit: "Copernicus Marine Service", enablePickFeatures: false,
      });
      const layer = viewer.imageryLayers.addImageryProvider(provider);
      return { kind: "imagery", layer, provider, timestamps: { observationTime: dataset.valid_time, retrievalTime: ocean.retrieved_at } };
    } else if (config.kind === "cams_wms") {
      // CAMS's global PM2.5 forecast (ECMWF ecCharts WMS, public token), at the
      // 3-hour step the backend matched to the CAMS sample values. A model
      // forecast, credited and labelled as one; not an observation.
      const validTime = config.record?.details?.map_valid_time;
      if (!validTime || !config.wmsUrl || !config.wmsLayer) throw new Error(`${config.label} forecast time is unavailable.`);
      const parameters = { ...(config.wmsParameters || {}), version: "1.3.0", transparent: true, format: "image/png", styles: config.wmsStyle || "", time: validTime };
      const probe = new URL(config.wmsUrl);
      Object.entries({ ...parameters, service: "WMS", request: "GetMap", layers: config.wmsLayer, crs: "EPSG:3857", bbox: "-20037508.34,-20037508.34,20037508.34,20037508.34", width: 256, height: 256 })
        .forEach(([key, value]) => probe.searchParams.set(key, String(value)));
      await validateImageResource(probe.toString(), `${config.label} CAMS WMS`);
      const provider = new Cesium.WebMapServiceImageryProvider({
        url: config.wmsUrl, layers: config.wmsLayer, parameters, crs: "EPSG:3857", tilingScheme: new Cesium.WebMercatorTilingScheme(),
        minimumLevel: 0, maximumLevel: config.maximumLevel || 6, tileWidth: 256, tileHeight: 256, enablePickFeatures: false,
        credit: `${config.attribution || "Copernicus Atmosphere Monitoring Service"} ${validTime.slice(0, 4)} · ECMWF · MODELLED FORECAST`,
      });
      const layer = viewer.imageryLayers.addImageryProvider(provider);
      return { kind: "imagery", layer, provider, timestamps: { observationTime: validTime, retrievalTime: config.record?.latest_retrieval_time || null } };
    } else if (config.kind === "population_raster") {
      const population = await fetch(`${WEATHER_PROXY_BASE}/api/population-baseline`, { cache: "no-store" }).then((response) => response.ok ? response.json() : null);
      if (population?.status !== "LIVE" || population?.artifact_status !== "PASS" || population?.renderer_status !== "PASS" || population?.reference_year !== 2025) throw new Error("Validated WorldPop population imagery is unavailable.");
      url = `${WEATHER_PROXY_BASE}${population.tile_metadata.url_template}`;
      await validateImageResource(url.replace("{z}", "7").replace("{x}", "107").replace("{y}", "55"), "WorldPop Taipei population tile");
      timestamps = { observationTime: `${population.reference_year}-01-01T00:00:00Z`, retrievalTime: population.retrieved_at };
      credit = "WorldPop Global2 · R2025A v1 · modelled population estimate";
      maximumLevel = population.tile_metadata.maximum_zoom;
    } else {
      timestamps = await resolveGibsDefinition(config);
      const encodedTime = encodeURIComponent(timestamps.observationTime);
      url = `${config.tileBaseUrl}/${config.gibsLayer}/default/${encodedTime}/${config.matrixSet}/{z}/{y}/{x}.png`;
      await validateImageResource(url.replace("{z}", "1").replace("{y}", "1").replace("{x}", "1"), `${config.label} NASA GIBS tile`);
      credit = `Scientific imagery · ${config.product}`;
      maximumLevel = config.maximumLevel;
    }
    const provider = new Cesium.UrlTemplateImageryProvider({
      url, tilingScheme: new Cesium.WebMercatorTilingScheme(), credit, minimumLevel: config.minimumLevel || 0, maximumLevel,
      tileWidth: 256, tileHeight: 256, enablePickFeatures: false,
    });
    const layer = viewer.imageryLayers.addImageryProvider(provider);
    return { kind: "imagery", layer, provider, timestamps };
  }

  createStationEntry(config, viewer) {
    const visualization = config.record.visualization;
    const entity = upsertGeographicEntity({
      layerId: config.id, markerId: visualization.station_id, coordinates: visualization, type: "station-point+label", label: visualization.station_name, metadata: config.record,
      entityOptions: {
        name: `${visualization.station_name} · ${config.label}`,
        point: { pixelSize: 12, color: entityColor(config, config.opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 2, heightReference: Cesium.HeightReference.NONE },
        label: { text: `${visualization.station_name}\n${layerValueText(config.record)}`, font: "12px sans-serif", fillColor: entityColor(config, config.opacity), outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -24), heightReference: Cesium.HeightReference.NONE },
        description: layerEntityDescription([
          ["Product", visualization.product], ["Value", layerValueText(config.record)], ["Observation time", formatPcsTime(config.record.latest_observation_time)],
          ["Retrieved", formatPcsTime(config.record.latest_retrieval_time)], ["Datum", visualization.datum || "Not applicable"], ["Uncertainty", config.record.uncertainty],
        ]),
      },
    });
    if (!entity) throw new Error(`${config.label} station coordinates are invalid.`);
    return { kind: "entities", entities: [entity], dataSources: [], timestamps: { observationTime: config.record.latest_observation_time, retrievalTime: config.record.latest_retrieval_time } };
  }

  async createCycloneEntry(config, viewer) {
    const storms = (config.record.details?.storms || []).filter((storm) => Number.isFinite(storm.latitude) && Number.isFinite(storm.longitude));
    if (!storms.length) {
      const error = new Error("NOAA NHC reports no active storm center with usable coordinates.");
      error.runtimeStatus = "UNAVAILABLE";
      throw error;
    }
    const entities = storms.map((storm) => upsertGeographicEntity({
      layerId: config.id, markerId: storm.id, coordinates: storm, type: "cyclone-point+label", label: storm.name, metadata: storm,
      entityOptions: {
        name: `${storm.name} · ${storm.classification?.regional_name || "tropical cyclone"}`,
        point: { pixelSize: 15, color: entityColor(config, config.opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 3, heightReference: Cesium.HeightReference.NONE },
        label: { text: `${storm.name} · ${storm.classification?.regional_name || "cyclone"}\n${storm.intensity_kt ?? "?"} kt`, font: "bold 13px sans-serif", fillColor: entityColor(config, config.opacity), outlineColor: Cesium.Color.BLACK, outlineWidth: 3, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -28), heightReference: Cesium.HeightReference.NONE },
        description: layerEntityDescription([
          ["Classification", storm.classification?.regional_name], ["Intensity", `${storm.intensity_kt ?? "Unavailable"} kt`], ["Pressure", `${storm.pressure_hpa ?? "Unavailable"} hPa`],
          ["Advisory", storm.advisory_number], ["Advisory time", formatPcsTime(storm.advisory_time)], ["Source", storm.source], ["Uncertainty", storm.uncertainty],
        ]),
      },
    })).filter(Boolean);
    if (!entities.length) throw new Error("NOAA NHC returned only invalid storm-center coordinates.");
    const gisUrls = [...new Set(storms.flatMap((storm) => Object.values(storm.gis || {})).filter(Boolean))];
    const settled = await Promise.allSettled(gisUrls.map((url) => Cesium.KmlDataSource.load(`${WEATHER_PROXY_BASE}/api/layers/nhc-gis?url=${encodeURIComponent(url)}`, { camera: viewer.scene.camera, canvas: viewer.scene.canvas, clampToGround: false })));
    const dataSources = [];
    for (const result of settled) if (result.status === "fulfilled") dataSources.push(await viewer.dataSources.add(result.value));
    return { kind: "entities", entities, dataSources, timestamps: { observationTime: config.record.latest_observation_time, retrievalTime: config.record.latest_retrieval_time } };
  }

  createFireEntry(config, viewer) {
    const detections = (config.record.details?.detections || [])
      .filter((detection) => Number.isFinite(detection.latitude) && Number.isFinite(detection.longitude));
    if (!detections.length) {
      const error = new Error("NASA FIRMS returned no usable fire detections.");
      error.runtimeStatus = config.record.runtime_status === "AUTH_REQUIRED" ? "AUTH_REQUIRED" : "UNAVAILABLE";
      throw error;
    }
    // Global VIIRS detections can number in the thousands. Render as a single
    // batched PointPrimitiveCollection instead of one Cesium Entity per point,
    // so the globe stays responsive regardless of detection count.
    const color = entityColor(config, config.opacity);
    const collection = new Cesium.PointPrimitiveCollection();
    const points = detections.map((detection) => collection.add({
      position: Cesium.Cartesian3.fromDegrees(detection.longitude, detection.latitude),
      color,
      pixelSize: 6,
      outlineColor: Cesium.Color.YELLOW.withAlpha(config.opacity),
      outlineWidth: 1,
      scaleByDistance: new Cesium.NearFarScalar(1.0e6, 1.4, 2.0e7, 0.55),
      id: {
        layerId: config.id,
        type: "fire-point",
        detection,
        description: layerEntityDescription([["Acquired", formatPcsTime(detection.observation_time)], ["Satellite", detection.satellite], ["Sensor", detection.instrument], ["Confidence", detection.confidence], ["Status", detection.status]]),
      },
    }));
    viewer.scene.primitives.add(collection);
    return {
      kind: "primitives",
      primitiveCollection: collection,
      points,
      entities: [],
      dataSources: [],
      detectionCount: detections.length,
      timestamps: { observationTime: config.record.latest_observation_time, retrievalTime: config.record.latest_retrieval_time },
    };
  }

  createBatchedPositionEntry(config, viewer) {
    const rows = (latestAviationSnapshot?.data || []).filter(validTransportCoordinates);
    if (!rows.length || latestAviationSnapshot?.mock_count !== 0) {
      const error = new Error("No verified geolocated aircraft records are available.");
      error.runtimeStatus = "UNAVAILABLE";
      throw error;
    }
    aviationPrimitiveCollection = replaceTransportPrimitiveCollection(aviationPrimitiveCollection, rows, { layerId: "aviation", type: "aircraft-position", color: Cesium.Color.fromCssColorString("#facc15").withAlpha(config.opacity), pixelSize: 5 });
    const points = Array.from({ length: aviationPrimitiveCollection.length }, (_, index) => aviationPrimitiveCollection.get(index));
    return { kind: "primitives", primitiveCollection: aviationPrimitiveCollection, points, entities: [], dataSources: [], timestamps: { observationTime: latestAviationSnapshot.latest_timestamp, retrievalTime: latestAviationSnapshot.retrieved_at } };
  }

  // AIS positions from the backend's periodic AISstream snapshot, drawn only
  // from records with real coordinates and a zero mock count. The snapshot is
  // a sample of selected port regions, not a census of the world's ships.
  createVesselPositionEntry(config) {
    const rows = (latestMaritimeSnapshot?.data || []).filter(validTransportCoordinates);
    if (!rows.length || latestMaritimeSnapshot?.mock_count !== 0) {
      const error = new Error("No verified geolocated AIS records are currently available from the upstream provider.");
      error.runtimeStatus = "UNAVAILABLE";
      throw error;
    }
    shippingPrimitiveCollection = replaceTransportPrimitiveCollection(null, rows, { layerId: "shipping", type: "vessel-position", color: Cesium.Color.fromCssColorString(config.color).withAlpha(config.opacity), pixelSize: 5 });
    const points = Array.from({ length: shippingPrimitiveCollection.length }, (_, index) => shippingPrimitiveCollection.get(index));
    return { kind: "primitives", primitiveCollection: shippingPrimitiveCollection, points, entities: [], dataSources: [], timestamps: { observationTime: latestMaritimeSnapshot.latest_timestamp, retrievalTime: latestMaritimeSnapshot.retrieved_at } };
  }

  async regionalPayload() {
    if (activeRegionalObservation?.profile_id === activeRegionId) return activeRegionalObservation;
    const result = await loadRegionalObservation(activeRegionId);
    if (!result.ok || !activeRegionalObservation) throw new Error(result.error || "Regional observations are unavailable.");
    return activeRegionalObservation;
  }

  async createRegionalEarthquakeEntry(config, viewer) {
    const payload = await this.regionalPayload(); const events = payload.earthquakes?.events || [];
    if (!events.length) { const error = new Error(`No qualifying earthquakes for this region in the source window (${payload.earthquakes?.scope_label || "USGS"}).`); error.runtimeStatus = "UNAVAILABLE"; throw error; }
    const entities = events.map((event) => upsertGeographicEntity({
      layerId: config.id, markerId: event.id, coordinates: event, type: "earthquake-point", metadata: event,
      entityOptions: {
        name: `M${event.magnitude ?? "?"} · ${event.place}`,
        point: { pixelSize: Math.max(7, Math.min(20, 4 + (Number(event.magnitude) || 0) * 2)), color: entityColor(config, config.opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 1, heightReference: Cesium.HeightReference.NONE },
        description: layerEntityDescription([["Magnitude", event.magnitude], ["Depth", `${event.depth_km} km`], ["Time", formatPcsTime(event.time)], ["Official intensity CDI / MMI", `${event.intensity_cdi ?? "Unavailable"} / ${event.intensity_mmi ?? "Unavailable"}`], ["Reviewed status", event.reviewed_status], ["Tectonic context", event.tectonic_context || "Unavailable"], ["Tsunami linkage flag", event.tsunami_flag ? "YES · follow official warning authority" : "NO"], ["Source", event.source], ["Cluster label", "None · PCS does not infer foreshock/aftershock clusters"]]),
      },
    })).filter(Boolean);
    return { kind: "entities", entities, dataSources: [], timestamps: { observationTime: events[0]?.time, retrievalTime: payload.earthquakes?.retrieved_at } };
  }

  async createRegionalCoastalEntry(config, viewer) {
    const payload = await this.regionalPayload(); const stations = payload.coastal?.stations || [];
    if (!stations.length) { const error = new Error("This regional profile has no configured coastal station positions."); error.runtimeStatus = "UNAVAILABLE"; throw error; }
    const entities = stations.map((station) => upsertGeographicEntity({
      layerId: config.id, markerId: `${activeRegionId}|${station.id}`, coordinates: station, type: "coastal-station-point+label", label: station.name, metadata: station,
      entityOptions: {
        name: `${station.name} coastal station`,
        point: { pixelSize: 11, color: entityColor(config, station.status === "AVAILABLE" ? config.opacity : 0.35), outlineColor: Cesium.Color.WHITE, outlineWidth: 2, heightReference: Cesium.HeightReference.NONE },
        label: { text: station.name, font: "12px sans-serif", fillColor: entityColor(config, config.opacity), outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -21), heightReference: Cesium.HeightReference.NONE },
        description: layerEntityDescription([["Station authority", station.authority], ["Model sea level", station.modelled_sea_level?.status === "AVAILABLE" ? `${station.modelled_sea_level.value} ${station.modelled_sea_level.unit} · global MSL` : "Unavailable"], ["PREDICTED_TIDE", station.predicted_tide?.status], ["OBSERVED_WATER_LEVEL", station.observed_water_level?.status], ["STORM_SURGE_RESIDUAL", station.storm_surge_residual?.status], ["Wave height", station.wave_height?.status === "AVAILABLE" ? `${station.wave_height.value} ${station.wave_height.unit}` : "Unavailable"], ["Sea-surface temperature", station.sea_surface_temperature?.status === "AVAILABLE" ? `${station.sea_surface_temperature.value} ${station.sea_surface_temperature.unit}` : "Unavailable"], ["Observation / forecast time", formatPcsTime(station.observation_time)], ["Navigation warning", payload.coastal.navigation_warning]]),
      },
    })).filter(Boolean);
    return { kind: "entities", entities, dataSources: [], timestamps: { observationTime: stations[0]?.observation_time, retrievalTime: payload.retrieved_at } };
  }

  async createEntry(config, viewer) {
    if (["weather", "gibs_wmts", "external_raster", "marine_wmts", "population_raster"].includes(config.kind)) return this.createImageryEntry(config, viewer);
    if (config.kind === "cams_wms") return this.createImageryEntry(config, viewer);
    if (config.kind === "owid_choropleth") {
      if (!window.PCSOwidGeographicLayer) throw new Error("OWID geographic renderer is unavailable.");
      const renderer = new window.PCSOwidGeographicLayer.OwidChoroplethRenderer(config, viewer, { hoverHost: selectors.owidCountryHover });
      const entry = await renderer.load();
      updateOwidGeographicUi(config, renderer);
      return entry;
    }
    if (config.kind === "station") return this.createStationEntry(config, viewer);
    if (config.kind === "tropical_cyclones") return this.createCycloneEntry(config, viewer);
    if (config.kind === "fire_detections") return this.createFireEntry(config, viewer);
    if (config.kind === "batched_position") return this.createBatchedPositionEntry(config, viewer);
    if (config.kind === "vessel_positions") return this.createVesselPositionEntry(config);
    if (config.kind === "regional_earthquakes") return this.createRegionalEarthquakeEntry(config, viewer);
    if (config.kind === "regional_coastal") return this.createRegionalCoastalEntry(config, viewer);
    throw new Error(`Unsupported Cesium layer kind: ${config.kind}`);
  }

  async activate(layerId) {
    const config = this.registry.get(layerId);
    const viewer = this.viewerProvider();
    if (!config) return this.activationFailure(layerId, "Layer is not registered.");
    if (!viewer || viewer.isDestroyed() || !window.Cesium || activeCelestialTargetId !== "earth" || !earthRenderContextActive) return this.activationFailure(layerId, "Earth Cesium globe is not available.");
    if (activeEarthLayers.has(layerId)) {
      this.synchronizeControl(layerId, true);
      return { ok: true, duplicatePrevented: true, resource: activeEarthLayers.get(layerId) };
    }
    const cameraBefore = this.captureCameraState(viewer);
    const requestedRegionId = activeRegionId;
    const generation = (this.operationGeneration.get(layerId) || 0) + 1;
    const earthGeneration = earthRenderContextGeneration;
    this.operationGeneration.set(layerId, generation);
    try {
      const entry = await this.createEntry(config, viewer);
      if (this.operationGeneration.get(layerId) !== generation || activeRegionId !== requestedRegionId || !earthRenderContextActive || earthGeneration !== earthRenderContextGeneration) {
        if (entry.layer) viewer.imageryLayers.remove(entry.layer, true);
        (entry.entities || []).forEach((entity) => viewer.entities.remove(entity));
        (entry.dataSources || []).forEach((source) => viewer.dataSources.remove(source, true));
        if (entry.primitiveCollection) viewer.scene.primitives.remove(entry.primitiveCollection);
        geographicMarkers.removeLayer(layerId);
        this.recordCameraPreservation(layerId, "activate-stale", cameraBefore, viewer);
        return { ok: false, stale: true, layerId };
      }
      const opacity = Number(earthLayerOpacityControl(layerId)?.value) || config.opacity;
      entry.opacity = opacity;
      if (entry.layer) entry.layer.alpha = opacity * (config.alphaGain || 1);
      else if (entry.renderer?.setOpacity) entry.renderer.setOpacity(opacity);
      else applyEntityOpacity(entry, config, opacity);
      const opacityControl = earthLayerOpacityControl(layerId);
      if (opacityControl) opacityControl.dataset.appliedOpacity = String(opacity);
      if (entry.provider) entry.unsubscribeErrorListener = entry.provider.errorEvent.addEventListener((error) => {
        const code = error.error?.statusCode || error.statusCode || null;
        if (config.kind === "gibs_wmts" && code === 404) {
          error.retry = false;
          return;
        }
        const transientTileFailure = (config.kind === "marine_wmts" && code >= 500)
          || (config.kind === "external_raster" && (!code || code >= 500 || code === 429));
        if (transientTileFailure) {
          if (error.timesRetried < 2) {
            error.retry = true;
            return;
          }
          entry.skippedTiles = (entry.skippedTiles || 0) + 1;
          if (entry.skippedTiles < TRANSIENT_TILE_FAILURE_LIMIT) {
            error.retry = false;
            return;
          }
        }
        const message = `${config.label} tile failed${code ? ` with HTTP ${code}` : ""}`;
        this.deactivate(layerId, { preserveError: true });
        updateLayerCapabilityRuntime(layerId, [401, 403].includes(code) ? "AUTH_REQUIRED" : "ERROR", message);
        this.activationFailure(layerId, message);
      });
      activeEarthLayers.set(layerId, entry);
      geographicMarkers.updateCesiumVisibility(viewer.scene, Cesium);
      this.lastActivationError = null;
      this.synchronizeControl(layerId, true);
      this.preserveOrder();
      updateLayerCapabilityRuntime(layerId, "ACTIVE", null, entry.timestamps);
      if (config.kind === "weather") setWeatherProxyStatus("Weather proxy: connected");
      setWeatherTileError("");
      updateWeatherActiveLayersStatus();
      const cameraPreservation = this.recordCameraPreservation(layerId, "activate", cameraBefore, viewer);
      return { ok: true, resource: entry, timestamps: entry.timestamps, cameraPreservation };
    } catch (error) {
      const reason = error?.message || `${config.label} activation failed`;
      const status = error?.runtimeStatus || ([401, 403].includes(error?.status) ? "AUTH_REQUIRED" : "ERROR");
      updateLayerCapabilityRuntime(layerId, status, reason);
      return this.activationFailure(layerId, reason);
    }
  }

  activationFailure(layerId, reason) {
    this.lastActivationError = { layerId, reason, at: new Date().toISOString() };
    this.synchronizeControl(layerId, false);
    const config = this.registry.get(layerId);
    setWeatherTileError(config?.kind === "owid_choropleth" ? `DATA PENDING / UNAVAILABLE: ${reason}` : `Activation failed: ${reason}`);
    updateWeatherActiveLayersStatus();
    return { ok: false, layerId, error: reason };
  }

  deactivate(layerId, options = {}) {
    const entry = activeEarthLayers.get(layerId);
    const viewer = this.viewerProvider();
    const cameraBefore = this.captureCameraState(viewer);
    this.operationGeneration.set(layerId, (this.operationGeneration.get(layerId) || 0) + 1);
    if (entry) {
      entry.unsubscribeErrorListener?.();
      entry.renderer?.destroy?.();
      geographicMarkers.removeLayer(layerId);
      if (viewer && !viewer.isDestroyed()) {
        if (entry.layer) viewer.imageryLayers.remove(entry.layer, true);
        (entry.entities || []).forEach((entity) => viewer.entities.remove(entity));
        (entry.dataSources || []).forEach((source) => viewer.dataSources.remove(source, true));
        if (entry.primitiveCollection) viewer.scene.primitives.remove(entry.primitiveCollection);
      }
      activeEarthLayers.delete(layerId);
    }
    this.synchronizeControl(layerId, false);
    if (!options.preserveError) {
      const config = this.registry.get(layerId);
      updateLayerCapabilityRuntime(layerId, config?.availableStatus || "AVAILABLE");
      if (!activeEarthLayers.size) setWeatherTileError("");
    }
    updateWeatherActiveLayersStatus();
    const cameraPreservation = this.recordCameraPreservation(layerId, "deactivate", cameraBefore, viewer);
    return { ok: true, removed: Boolean(entry), cameraPreservation };
  }

  deactivateAll() {
    [...activeEarthLayers.keys()].forEach((layerId) => this.deactivate(layerId));
  }

  refresh(layerId) {
    if (this.refreshingLayers.has(layerId)) return this.refreshingLayers.get(layerId);
    if (!activeEarthLayers.has(layerId)) return Promise.resolve({ ok: true, skipped: true });
    const operation = (async () => {
      this.deactivate(layerId, { preserveError: true });
      return this.activate(layerId);
    })().finally(() => this.refreshingLayers.delete(layerId));
    this.refreshingLayers.set(layerId, operation);
    return operation;
  }

  updateOpacity(layerId, opacity) {
    const entry = activeEarthLayers.get(layerId);
    const config = this.registry.get(layerId);
    const value = Math.max(0, Math.min(1, Number(opacity)));
    if (!entry || !config || !Number.isFinite(value)) return { ok: false, error: "Layer is not active." };
    if (entry.layer) entry.layer.alpha = value * (config.alphaGain || 1);
    else if (entry.renderer?.setOpacity) entry.renderer.setOpacity(value);
    else applyEntityOpacity(entry, config, value);
    entry.opacity = value;
    const control = earthLayerOpacityControl(layerId);
    if (control) control.dataset.appliedOpacity = String(value);
    return { ok: true, opacity: value };
  }

  debugLayer(layerId) {
    const entry = activeEarthLayers.get(layerId);
    return entry ? {
      active: true,
      kind: entry.kind,
      dataSourceCount: entry.dataSources?.length || 0,
      entityCount: entry.dataSources?.reduce((total, source) => total + source.entities.values.length, 0) || entry.entities?.length || 0,
      renderer: entry.renderer?.debug || null,
      year: entry.renderer?.year || entry.timestamps?.observationTime || null,
    } : { active: false, kind: this.registry.get(layerId)?.kind || null };
  }

  clearReplayFrame() {
    const viewer = this.viewerProvider();
    if (viewer && !viewer.isDestroyed()) {
      this.replayScope.imageryLayers.forEach((layer) => viewer.imageryLayers.remove(layer, true));
      this.replayScope.dataSources.forEach((source) => viewer.dataSources.remove(source, true));
    }
    this.replayScope = { generation: this.replayScope.generation + 1, imageryLayers: [], dataSources: [], resourcesByLayer: new Map() };
    return { ok: true };
  }

  async applyReplayFrame(frame, generation) {
    const viewer = this.viewerProvider();
    if (!viewer || viewer.isDestroyed() || !window.Cesium || activeCelestialTargetId !== "earth" || !earthRenderContextActive) return { ok: false, error: "Shared Earth Viewer is unavailable." };
    this.clearReplayFrame();
    this.replayScope.generation = generation;
    const dataSource = new Cesium.CustomDataSource(`pcs-history-frame-${generation}`);
    await viewer.dataSources.add(dataSource);
    if (this.replayScope.generation !== generation) {
      viewer.dataSources.remove(dataSource, true);
      return { ok: false, stale: true };
    }
    this.replayScope.dataSources.push(dataSource);
    const resources = frame.cesium_resources || [];
    for (const resource of resources) {
      if (this.replayScope.generation !== generation) return { ok: false, stale: true };
      const visualization = resource.visualization || {};
      const record = resource.data || {};
      const opacity = Math.max(0, Math.min(1, Number(resource.opacity ?? earthLayerOpacityControl(resource.layer_id)?.value ?? 0.8)));
      const scoped = this.replayScope.resourcesByLayer.get(resource.layer_id) || { imageryLayers: [], entities: [], opacity };
      if (visualization.kind === "gibs_wmts" && visualization.tile_base_url && visualization.layer && visualization.matrix_set) {
        const imageryDate = String(resource.observation_time || frame.replay_date).slice(0, 10);
        const provider = new Cesium.UrlTemplateImageryProvider({
          url: `${visualization.tile_base_url}/${visualization.layer}/default/${encodeURIComponent(imageryDate)}/${visualization.matrix_set}/{z}/{y}/{x}.png`,
          tilingScheme: new Cesium.WebMercatorTilingScheme(), minimumLevel: 0,
          maximumLevel: Number(visualization.maximum_level || 7), tileWidth: 256, tileHeight: 256,
          enablePickFeatures: false, credit: `${resource.provider} · archived ${imageryDate}`,
        });
        const layer = viewer.imageryLayers.addImageryProvider(provider); layer.alpha = opacity;
        this.replayScope.imageryLayers.push(layer); scoped.imageryLayers.push(layer);
      } else if (visualization.kind === "station" && Number.isFinite(Number(visualization.latitude)) && Number.isFinite(Number(visualization.longitude))) {
        const entity = upsertGeographicEntity({
          collection: dataSource.entities, layerId: `history-${resource.layer_id}`, markerId: resource.snapshot_id,
          canonicalRegionId: activeRegionId, coordinates: visualization, type: "station-point+label", name: `${visualization.station_name || resource.dataset} · archived`,
          entityOptions: { name: `${visualization.station_name || resource.dataset} · archived`,
          point: { pixelSize: 12, color: Cesium.Color.CYAN.withAlpha(opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
          label: { text: `${visualization.station_name || resource.dataset}\n${record.value ?? "UNAVAILABLE"} ${record.unit || ""}`, font: "12px sans-serif", fillColor: Cesium.Color.WHITE.withAlpha(opacity), outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -24) },
          description: layerEntityDescription([["Mode", "REPLAY"], ["Provider", resource.provider], ["Dataset", resource.dataset], ["Observation time", formatPcsTime(resource.observation_time)], ["Available to PCS", formatPcsTime(resource.available_to_pcs_at)]])
        }});
        scoped.entities.push(entity);
      } else if (visualization.kind === "tropical_cyclones") {
        (record.details?.storms || []).filter((storm) => Number.isFinite(storm.latitude) && Number.isFinite(storm.longitude)).forEach((storm) => {
          const entity = upsertGeographicEntity({ collection: dataSource.entities, layerId: `history-${resource.layer_id}`, markerId: `${resource.snapshot_id}|${storm.id}`, canonicalRegionId: activeRegionId, coordinates: storm, type: "cyclone-point+label",
            entityOptions: { name: storm.name,
            point: { pixelSize: 14, color: Cesium.Color.ORANGE.withAlpha(opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 2 },
            label: { text: `${storm.name} · ${storm.classification?.regional_name || "cyclone"}`, font: "12px sans-serif", fillColor: Cesium.Color.WHITE.withAlpha(opacity), outlineColor: Cesium.Color.BLACK, outlineWidth: 2, style: Cesium.LabelStyle.FILL_AND_OUTLINE, pixelOffset: new Cesium.Cartesian2(0, -24) } } });
          scoped.entities.push(entity);
        });
      } else if (visualization.kind === "fire_detections") {
        (record.details?.detections || []).filter((item) => Number.isFinite(item.latitude) && Number.isFinite(item.longitude)).forEach((item, index) => {
          const entity = upsertGeographicEntity({ collection: dataSource.entities, layerId: `history-${resource.layer_id}`, markerId: `${resource.snapshot_id}|fire|${index}`, canonicalRegionId: activeRegionId, coordinates: item, type: "fire-point",
            entityOptions: { point: { pixelSize: 6, color: Cesium.Color.RED.withAlpha(opacity), outlineColor: Cesium.Color.YELLOW, outlineWidth: 1 } } });
          scoped.entities.push(entity);
        });
      } else if (visualization.kind === "earthquake_point" && Number.isFinite(Number(visualization.latitude)) && Number.isFinite(Number(visualization.longitude))) {
        const entity = upsertGeographicEntity({ collection: dataSource.entities, layerId: `history-${resource.layer_id}`, markerId: `${resource.snapshot_id}|earthquake`, canonicalRegionId: activeRegionId, coordinates: visualization, type: "earthquake-point",
          entityOptions: { name: record.title || resource.dataset,
          point: { pixelSize: Math.max(7, Math.min(20, 4 + (Number(record.magnitude) || 0) * 2)), color: Cesium.Color.YELLOW.withAlpha(opacity), outlineColor: Cesium.Color.WHITE, outlineWidth: 1 },
          description: layerEntityDescription([["Mode", "REPLAY"], ["Magnitude", record.magnitude], ["Depth", `${record.depth_km ?? "—"} km`], ["Observation time", formatPcsTime(resource.observation_time)], ["Available to PCS", formatPcsTime(resource.available_to_pcs_at)], ["Reviewed status", record.reviewed_status]]) } });
        scoped.entities.push(entity);
      }
      this.replayScope.resourcesByLayer.set(resource.layer_id, scoped);
    }
    return { ok: true, resource_count: resources.length, layer_count: this.replayScope.resourcesByLayer.size };
  }

  updateReplayOpacity(layerId, opacity) {
    const scoped = this.replayScope.resourcesByLayer.get(layerId);
    const value = Math.max(0, Math.min(1, Number(opacity)));
    if (!scoped || !Number.isFinite(value)) return { ok: false, error: "Historical layer is not active." };
    scoped.imageryLayers.forEach((layer) => { layer.alpha = value; });
    scoped.entities.forEach((entity) => {
      if (entity.point) entity.point.color = entity.point.color?.getValue?.()?.withAlpha(value) || Cesium.Color.CYAN.withAlpha(value);
      if (entity.label) entity.label.fillColor = Cesium.Color.WHITE.withAlpha(value);
    });
    scoped.opacity = value;
    return { ok: true, opacity: value };
  }
}

async function checkWeatherProxyHealth() {
  if (!selectors.weatherProxyStatus) return { ok: false, error: "Weather controls unavailable" };
  const openWeatherLayerIds = new Set(["clouds", "rain", "temp", "wind"]);
  const openWeatherControls = [...selectors.weatherLayerControls].filter((control) => openWeatherLayerIds.has(control.dataset.weatherLayer));
  setWeatherProxyStatus("Weather proxy: checking...");
  try {
    const response = await fetch(`${WEATHER_PROXY_BASE}/health/openweather`, { cache: "no-store" });
    const payload = response.ok ? await response.json() : {};
    if (!response.ok || payload.key_configured === false || payload.upstream_ok === false) {
      const authRequired = payload.key_configured === false;
      const reason = authRequired ? "OPENWEATHER_API_KEY is not configured" : payload.error_message || `HTTP ${response.status}`;
      openWeatherControls.forEach((control) => { control.disabled = true; control.checked = false; });
      openWeatherLayerIds.forEach((layerId) => updateLayerCapabilityRuntime(layerId, authRequired ? "AUTH_REQUIRED" : "ERROR", reason));
      setWeatherProxyStatus(`Weather proxy: ${authRequired ? "authentication required" : "unavailable"} (${reason})`);
      return { ok: false, error: reason };
    }
    openWeatherControls.forEach((control) => { control.disabled = false; });
    openWeatherLayerIds.forEach((layerId) => {
      if (!activeEarthLayers.has(layerId)) updateLayerCapabilityRuntime(layerId, "AVAILABLE");
    });
    setWeatherProxyStatus("Weather proxy: connected");
    return { ok: true };
  } catch (error) {
    const reason = error?.message || "Weather health request failed";
    openWeatherControls.forEach((control) => { control.disabled = true; control.checked = false; });
    openWeatherLayerIds.forEach((layerId) => updateLayerCapabilityRuntime(layerId, "ERROR", reason));
    setWeatherProxyStatus(`Weather proxy: unavailable (${reason})`);
    return { ok: false, error: reason };
  }
}

async function addWeatherLayer(layerId) {
  return earthLayerRuntime?.activate(layerId) || { ok: false, layerId, error: "Layer runtime is not initialized." };
}

function removeWeatherLayer(layerId) {
  return earthLayerRuntime?.deactivate(layerId) || { ok: true, removed: false };
}

function initializeWeatherLayers() {
  if (!selectors.weatherLayerControls.length) return;
  earthLayerRuntime = new CesiumLayerRuntimeController(() => cesiumViewer);
  window.PCSEarthLayerRuntime = earthLayerRuntime;
  Object.values(WEATHER_LAYER_CONFIG).forEach((config) => earthLayerRuntime.register(config));
  Object.values(REGIONAL_LAYER_CONFIG).forEach((config) => earthLayerRuntime.register(config));
  resetWeatherStatusDisplay();
  selectors.weatherLayerControls.forEach((control) => {
    control.addEventListener("change", async () => {
      const layerId = control.dataset.weatherLayer;
      if (pcsSystemMode !== "LIVE") {
        if (control.checked) replaySelectedLayers.add(layerId); else replaySelectedLayers.delete(layerId);
        replaySelectionInitialized = true;
        await loadSelectedHistoryFrame();
        return;
      }
      if (control.checked) {
        control.disabled = true;
        const result = await addWeatherLayer(layerId);
        control.disabled = false;
        if (!result.ok) control.checked = false;
      } else removeWeatherLayer(layerId);
    });
  });
  selectors.weatherOpacityControls.forEach((control) => {
    control.addEventListener("input", () => pcsSystemMode === "LIVE" ? earthLayerRuntime.updateOpacity(control.dataset.weatherOpacity, control.value) : earthLayerRuntime.updateReplayOpacity(control.dataset.weatherOpacity, control.value));
  });
  selectors.owidGeographicYearControls.forEach((control) => {
    control.addEventListener("change", async () => {
      const layerId = control.dataset.owidYear;
      const entry = activeEarthLayers.get(layerId);
      const config = earthLayerRuntime.registry.get(layerId);
      if (!entry?.renderer || !config) return;
      control.disabled = true;
      try {
        await entry.renderer.updateYear(control.value);
        entry.timestamps.observationTime = entry.renderer.year;
        updateOwidGeographicUi(config, entry.renderer);
        updateLayerCapabilityRuntime(layerId, "ACTIVE", null, entry.timestamps);
      } catch (error) {
        setWeatherTileError(`DATA PENDING / UNAVAILABLE: ${error?.message || "OWID year unavailable"}`);
      } finally { control.disabled = false; }
    });
  });
  selectors.regionalLayerControls.forEach((control) => {
    control.addEventListener("change", async () => {
      const layerId = control.dataset.pcsLayer;
      if (pcsSystemMode !== "LIVE") {
        if (control.checked) replaySelectedLayers.add(layerId); else replaySelectedLayers.delete(layerId);
        replaySelectionInitialized = true;
        await loadSelectedHistoryFrame();
        return;
      }
      if (control.checked) {
        control.disabled = true; const result = await earthLayerRuntime.activate(layerId); control.disabled = false;
        if (!result.ok) control.checked = false;
      } else earthLayerRuntime.deactivate(layerId);
    });
  });
  selectors.regionalOpacityControls.forEach((control) => control.addEventListener("input", () => pcsSystemMode === "LIVE" ? earthLayerRuntime.updateOpacity(control.dataset.pcsOpacity, control.value) : earthLayerRuntime.updateReplayOpacity(control.dataset.pcsOpacity, control.value)));
  installEarthViewerAuditApi();
  void checkWeatherProxyHealth();
}

function normalizedEarthRegionRegistry() {
  return Object.values(regionConfig).map((region) => ({
    regionId: region.id,
    regionLabel: region.displayName,
    regionType: region.group === "COUNTRY" ? (region.id === "global" ? "global" : "country") : region.group === "CRITICAL REGION" ? "regional-observation-profile" : "seasonal-profile",
    canonicalProfileId: region.id,
    aliases: [],
    isFallback: false,
    cameraProfileId: region.id,
    camera: { longitude: region.lon, latitude: region.lat, altitudeMeters: region.altitude, headingRadians: 0, pitchRadians: -Math.PI / 2, rollRadians: 0 },
    availableLayers: [...(region.suggestions || [])],
  }));
}

function normalizedMarkerLayerRegistry() {
  const configured = earthLayerRuntime ? [...earthLayerRuntime.registry.values()] : [...Object.values(REGIONAL_LAYER_CONFIG)];
  const rendered = configured.filter((config) => ["station", "tropical_cyclones", "fire_detections", "regional_earthquakes", "regional_coastal"].includes(config.kind)).map((config) => ({
    layerId: config.id,
    layerLabel: config.label,
    rendererType: config.kind === "tropical_cyclones" ? "cesium-native+kml" : "cesium-native",
    providerId: config.record?.provider || config.record?.dataset || config.kind,
    createsMarkers: true,
    regional: config.kind.startsWith("regional_"),
    requiresAuthorization: config.record?.runtime_status === "AUTH_REQUIRED",
  }));
  const automatic = [
    ["co2", "Atmospheric CO₂ · Mauna Loa station", "cesium-native", "NOAA GML", false, false],
    ["tropical-cyclones", "Tropical cyclones", "cesium-native+kml", "NOAA NHC", false, false],
    ["wildfire", "Wildfire detections", "cesium-native", "NASA FIRMS", false, true],
    ["visitor-locations", "Visitor locations", "cesium-native", "visitor-api", false, false],
    ["visitor-heat", "Observation heat", "cesium-native", "visitor-api", false, false],
    ["visitor-network", "Visitor network", "cesium-polyline", "visitor-api", false, false],
    ["user-location", "User location", "cesium-native", "browser-geolocation", false, false],
    ["moon-landing-sites", "Moon landing sites", "cesium-native", "static-official-registry", false, false],
  ].map(([layerId, layerLabel, rendererType, providerId, regional, requiresAuthorization]) => ({ layerId, layerLabel, rendererType, providerId, createsMarkers: true, regional, requiresAuthorization }));
  return [...new Map([...rendered, ...automatic].map((layer) => [layer.layerId, layer])).values()];
}

function installEarthViewerAuditApi() {
  window.PCSEarthViewerAudit = Object.freeze({
    regions: normalizedEarthRegionRegistry,
    markerLayers: normalizedMarkerLayerRegistry,
    state: () => ({
      activeRegionId,
      viewerMode: earthViewerMode,
      viewerCount: document.querySelectorAll(".cesium-viewer").length,
      cesiumCanvasCount: selectors.earthViewerShell?.querySelectorAll("canvas").length || 0,
      camera: earthLayerRuntime?.captureCameraState() || null,
      cameraPreservationResults: [...(earthLayerRuntime?.cameraPreservationResults || [])],
      markers: geographicMarkers.debugSnapshot(cesiumViewer?.scene, Cesium),
      activeLayers: [...activeEarthLayers.keys()],
    }),
    setRegion: async (regionId) => {
      if (!regionConfig[regionId]) return false;
      selectors.regionSelector.value = regionId;
      selectors.regionSelector.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    },
    setViewerMode: setEarthViewerMode,
    setLayer: async (layerId, enabled) => {
      const result = enabled ? await earthLayerRuntime.activate(layerId) : earthLayerRuntime.deactivate(layerId);
      return { ok: result.ok, stale: Boolean(result.stale), error: result.error || null, timestamps: result.timestamps || null, cameraPreservation: result.cameraPreservation || null };
    },
    resetView: () => setCesiumCameraForRegion(activeRegionId),
    rotateForAudit: (radians = Math.PI) => { cesiumViewer.camera.rotateRight(Number(radians)); cesiumViewer.scene.requestRender(); return true; },
    zoomForAudit: (amountMeters = 100000) => { cesiumViewer.camera.zoomIn(Number(amountMeters)); cesiumViewer.scene.requestRender(); return true; },
  });
}

function pcsStatusClass(status) {
  if (["connected", "live", "observed", "validated", "confirmed"].includes(status)) return "active";
  if (["delayed", "partial", "stale", "stale_last_good", "inferred", "estimated", "partially_confirmed"].includes(status)) return "waiting";
  return "unavailable";
}

function pcsStatusLabel(status) {
  const normalized = normalizedStatus(status);
  const key = `status_${normalized}`;
  const translated = t(key);
  return translated === key ? normalized.toUpperCase().replaceAll("_", " ") : translated;
}

function formatPcsTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString(getCurrentLanguage());
}

function createDefinitionRow(label, value) {
  const wrapper = document.createElement("div");
  const term = document.createElement("dt");
  const definition = document.createElement("dd");
  term.textContent = label;
  definition.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
  wrapper.append(term, definition);
  return wrapper;
}

function normalizedStatus(status) {
  return String(status || "unavailable").toLowerCase().replaceAll(" ", "_");
}

function layerDisplayName(id) {
  const key = `layer_${String(id).replaceAll("-", "_")}`;
  const translated = t(key);
  return translated === key ? String(id).replaceAll("-", " ") : translated;
}

function layerValueText(layer) {
  if (layer.value === null || layer.value === undefined) return pcsStatusLabel(normalizedStatus(layer.data_state));
  return `${Number.isFinite(Number(layer.value)) ? Number(layer.value).toLocaleString(getCurrentLanguage(), { maximumFractionDigits: 3 }) : layer.value}${layer.unit ? ` ${layer.unit}` : ""}`;
}

function scientificLayerConfig(layer, index) {
  const visualization = layer.visualization || {};
  const legends = {
    station: ["Station observation", visualization.units || layer.unit || "units unavailable"],
    tropical_cyclones: ["Depression", "Tropical storm", "Hurricane / Typhoon / Cyclone", "NHC forecast uncertainty"],
    fire_detections: ["VIIRS active-fire detection", "confidence in feature details"],
    batched_position: ["Verified aircraft position", "STALE indicates last-good provider state"],
    vessel_positions: ["AIS vessel position", "Sample of selected port regions · not a complete census"],
    cams_wms: ["MODELLED FORECAST · not an observation", `${visualization.units || "μg/m³"} · ${visualization.product || "CAMS PM2.5"}`],
  };
  const colors = { "sea-level": "#29b6f6", co2: "#ab47bc", "tropical-cyclones": "#ef5350", wildfire: "#ff6d00", shipping: "#f472b6" };
  return {
    id: layer.id, capabilityId: layer.id, kind: visualization.kind, label: layerDisplayName(layer.id), record: layer,
    opacity: 0.65, order: 100 + index, color: colors[layer.id] || "#00acc1",
    legend: legends[visualization.kind] || [visualization.units || "Provider color scale", visualization.product || layer.dataset],
    legendUrl: visualization.legend_url || null, availableStatus: ["DELAYED", "STALE", "STALE_LAST_GOOD"].includes(layer.runtime_status) ? layer.runtime_status : "AVAILABLE",
    capabilitiesUrl: visualization.capabilities_url, tileBaseUrl: visualization.tile_base_url, gibsLayer: visualization.layer,
    matrixSet: visualization.matrix_set, maximumLevel: visualization.maximum_level, compositeDays: visualization.composite_days || null, product: visualization.product || layer.dataset,
    wmsUrl: visualization.wms_url || null, wmsLayer: visualization.kind === "cams_wms" ? visualization.layer : null, wmsStyle: visualization.style || null,
    wmsParameters: visualization.wms_parameters || null, attribution: visualization.attribution || null,
  };
}

function validTransportCoordinates(row) {
  const latitude = Number(row?.coordinates?.latitude ?? row?.latitude);
  const longitude = Number(row?.coordinates?.longitude ?? row?.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function alignCurrentTransportCapabilities(layers) {
  return layers.map((layer) => {
    if (layer.id === "aviation" && latestAviationSnapshot) {
      const snapshot = latestAviationSnapshot;
      const records = Array.isArray(snapshot.data) ? snapshot.data.filter(validTransportCoordinates) : [];
      const renderable = records.length > 0 && snapshot.mock_count === 0;
      const stale = snapshot.status === "STALE" || snapshot.cache_status === "STALE_LAST_SUCCESS";
      return {
        ...layer,
        provider: snapshot.provider || layer.provider,
        dataset: "Verified aircraft position snapshot",
        endpoint: `${WEATHER_PROXY_BASE}/api/aviation`, data_endpoint: `${WEATHER_PROXY_BASE}/api/aviation`,
        license: "OpenSky Network terms + ADSB.lol provider terms", source_type: "multi_provider_json_position_snapshot",
        authentication_requirement: "OpenSky OAuth is handled server-side; ADSB.lol remains a regional fallback.", planned_adapter_interface: null,
        data_state: "LIVE_POSITION", retrieval_status: snapshot.status,
        runtime_status: renderable ? (stale ? "STALE_LAST_GOOD" : "AVAILABLE") : "UPSTREAM_BLOCKED",
        value: snapshot.aircraft_count ?? records.length, unit: "verified aircraft positions",
        observation_time: snapshot.latest_timestamp, latest_observation_time: snapshot.latest_timestamp,
        retrieved_at: snapshot.retrieved_at, latest_retrieval_time: snapshot.retrieved_at,
        spatial_data_available: renderable, time_series_available: false,
        cesium_renderer_available: renderable, checkbox_connected: renderable,
        legend_available: renderable, opacity_control_available: renderable,
        visualization_type: renderable ? "batched_position" : "metadata_only",
        visualization: renderable ? { kind: "batched_position", product: "Provider-reported aircraft positions", units: "position", renderer: "PointPrimitiveCollection" } : null,
        failure_reason: renderable ? (stale ? `Last-good verified aircraft remain viewable; current refresh is unavailable or rate-limited. ${snapshot.error || ""}`.trim() : null) : snapshot.error || "No verified geolocated aircraft records are available.",
        details: { provider_status: snapshot.status, source_status: snapshot.source_status, freshness: stale ? "STALE_LAST_GOOD" : "CURRENT", verified_aircraft_records: snapshot.aircraft_count ?? records.length, geolocated_aircraft: snapshot.geolocated_count ?? records.length, coverage: snapshot.coverage, coverage_limitation: snapshot.coverage_limitation, mock_count: snapshot.mock_count, passenger_count_inferred: snapshot.passenger_count_inferred, destination_inferred: snapshot.destination_inferred, risk_inferred: snapshot.risk_inferred },
      };
    }
    if (layer.id === "shipping" && latestMaritimeSnapshot) {
      const snapshot = latestMaritimeSnapshot;
      const records = Array.isArray(snapshot.data) ? snapshot.data.filter(validTransportCoordinates) : [];
      const renderable = records.length > 0 && snapshot.mock_count === 0;
      const stale = snapshot.status === "STALE" || snapshot.cache_status === "STALE_LAST_SUCCESS";
      return {
        ...layer, provider: snapshot.provider || "AISstream", dataset: "AISstream vessel position snapshot",
        endpoint: `${WEATHER_PROXY_BASE}/api/maritime`, data_endpoint: `${WEATHER_PROXY_BASE}/api/maritime`,
        license: "AISstream provider terms", spatial_resolution: "provider-reported vessel positions", temporal_resolution: "periodic WebSocket snapshot",
        data_state: "LIVE_POSITION", retrieval_status: snapshot.status, runtime_status: renderable ? (stale ? "STALE_LAST_GOOD" : "AVAILABLE") : "UPSTREAM_BLOCKED",
        value: snapshot.vessel_count ?? 0, unit: "verified vessel positions",
        observation_time: snapshot.latest_timestamp, latest_observation_time: snapshot.latest_timestamp,
        retrieved_at: snapshot.retrieved_at, latest_retrieval_time: snapshot.retrieved_at,
        source_type: "authenticated_websocket_snapshot", visualization_type: renderable ? "vessel_positions" : "metadata_only",
        spatial_data_available: renderable, time_series_available: false, cesium_renderer_available: renderable, checkbox_connected: renderable, legend_available: renderable, opacity_control_available: renderable,
        visualization: renderable ? { kind: "vessel_positions", product: "AISstream periodic vessel position snapshot", units: "position", renderer: "PointPrimitiveCollection" } : null,
        failure_reason: renderable ? (stale ? `Last-good vessel positions remain viewable; current refresh is unavailable. ${snapshot.error || ""}`.trim() : null) : "No verified geolocated AIS records are currently available from the upstream provider.",
        authentication_requirement: snapshot.auth_status,
        planned_adapter_interface: null,
        details: { connector: "READY", upstream: "SILENT / BLOCKED", authentication: snapshot.auth_status, verified_vessel_records: snapshot.vessel_count ?? 0, geolocated_vessels: snapshot.geolocated_count ?? 0, visualization: "DISABLED", mock_count: snapshot.mock_count },
      };
    }
    return layer;
  });
}

// Compatibility entry point retained by the aviation connection contract.
// Transport alignment also preserves the explicitly blocked maritime state.
function alignCurrentAviationCapability(layers) {
  return alignCurrentTransportCapabilities(layers);
}

// PCS-SOURCE-LIFECYCLE (2026-12-15, GPT MFU ruling): a limited-scope amendment
// to the frozen Layers panel. A provider that has announced its own shutdown
// must say so on its card before the date arrives. Rows only: no status value,
// checkbox, legend or globe geometry changes. Guarded so that a missing module
// leaves the frozen rows exactly as they were.
function sourceLifecycleRows(layerId) {
  try {
    return globalThis.PCSSourceLifecycle?.lifecycleExplanationRows(layerId, new Date()) || [];
  } catch (error) {
    console.warn("source lifecycle rows unavailable", error);
    return [];
  }
}

function capabilityExplanationRows(layer) {
  if (layer.id === "sea-level") return [
    ["Indicator", "GLOBAL MEAN SEA LEVEL"],
    ["Scientific meaning", "This value represents a global mean sea-level indicator."],
    ["Spatial limitation", "It is NOT a spatial local sea-level raster. It does NOT mean every coastline experiences the same local sea-level change."],
    ["Visualization", "DISABLED"],
    ["Visualization reason", "Visualization unavailable because this source is a global mean indicator without validated local geometry."],
  ];
  if (layer.id === "shipping" && layer.cesium_renderer_available) return [
    ["Connector", "READY"], ["Authentication", latestMaritimeSnapshot?.auth_status || "NOT_CONFIRMED"],
    ["Vessels in snapshot", latestMaritimeSnapshot?.vessel_count ?? 0], ["Geolocated vessels", latestMaritimeSnapshot?.geolocated_count ?? 0],
    ["Capture window", `${latestMaritimeSnapshot?.snapshot_window_seconds ?? "?"} s`], ["Freshness", latestMaritimeSnapshot?.cache_status || latestMaritimeSnapshot?.status],
    ["Latest vessel timestamp", formatPcsTime(latestMaritimeSnapshot?.latest_timestamp)], ["Retrieved", formatPcsTime(latestMaritimeSnapshot?.retrieved_at)],
    ["Renderer", "BATCHED POSITION · PointPrimitiveCollection"], ["Mock count", latestMaritimeSnapshot?.mock_count],
    ["Coverage", latestMaritimeSnapshot?.coverage_limitation || "Selected shipping regions; not a complete global vessel census."],
    ["Semantic boundary", "No crew, cargo, risk, or intent inference."],
    ...sourceLifecycleRows("shipping"),
  ];
  if (layer.id === "shipping") return [
    ["Connector", "READY"], ["Upstream", "SILENT / BLOCKED"], ["Authentication", latestMaritimeSnapshot?.auth_status || "NOT_CONFIRMED"],
    ["Verified vessel records", latestMaritimeSnapshot?.vessel_count ?? 0], ["Geolocated vessels", latestMaritimeSnapshot?.geolocated_count ?? 0], ["Visualization", "DISABLED"],
    ["Reason", "No verified geolocated AIS records are currently available from the upstream provider."],
    ...sourceLifecycleRows("shipping"),
  ];
  // Until 2026-11-08 these rows were fixed text ("Worker access BLOCKED, HTTP
  // 403, cached orbital pipeline NOT YET ENABLED"). The Worker now reads a
  // 6-hourly CelesTrak summary from R2, so the rows report that summary.
  if (layer.id === "satellite-observations") return [
    ["Route", layer.details?.route || "GitHub Actions -> R2"], ["Retrieval", layer.retrieval_status || "UNAVAILABLE"],
    ["Active objects", layer.value ?? "—"], ["Newest GP epoch", formatPcsTime(layer.observation_time)],
    ["Downloaded from CelesTrak", formatPcsTime(layer.details?.upstream_retrieved_at)],
    ["Visualization", "DISABLED"], ["Reason", layer.error || layer.failure_reason || "No globe renderer for orbital elements yet."],
  ];
  if (layer.id === "aviation") return [
    ["Current provider", latestAviationSnapshot?.provider], ["Verified aircraft records", latestAviationSnapshot?.aircraft_count], ["Geolocated aircraft", latestAviationSnapshot?.geolocated_count],
    ["Freshness", latestAviationSnapshot?.cache_status || latestAviationSnapshot?.status], ["Latest aircraft timestamp", formatPcsTime(latestAviationSnapshot?.latest_timestamp)],
    ["Retrieved", formatPcsTime(latestAviationSnapshot?.retrieved_at)], ["Renderer", layer.cesium_renderer_available ? "BATCHED POSITION · PointPrimitiveCollection" : "DISABLED"],
    ["Mock count", latestAviationSnapshot?.mock_count], ["Semantic boundary", "No passenger count, destination, risk, intent, or occupancy inference."],
  ];
  return [];
}
function compactLayerDetails(layer) {
  const details = layer.details || {};
  return Object.entries(details)
    .filter(([key]) => !["storms", "detections"].includes(key))
    .map(([key, value]) => `${key.replaceAll("_", " ")}: ${Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : value}`)
    .join(" · ") || null;
}

function compactVisualizationDetails(visualization = {}) {
  return Object.entries(visualization || {})
    .filter(([key]) => !["kind", "capabilities_url", "tile_base_url", "legend_url", "layer", "matrix_set", "format", "maximum_level", "product", "units"].includes(key))
    .map(([key, value]) => `${key.replaceAll("_", " ")}: ${Array.isArray(value) ? value.join(", ") : typeof value === "object" ? JSON.stringify(value) : value}`)
    .join(" · ") || null;
}

function createRuntimeMetadataRow(label, dataAttribute, value) {
  const row = createDefinitionRow(label, value);
  const definition = row.querySelector("dd");
  if (definition) definition.dataset[dataAttribute] = "";
  return row;
}

function renderPcsLayers(payload) {
  if (!selectors.pcsLayerList) return;
  const layers = alignCurrentAviationCapability(Array.isArray(payload.layers) ? payload.layers : []).map((layer) => {
    const activeEntry = activeEarthLayers.get(layer.id);
    if (!activeEntry) return layer;
    return {
      ...layer,
      runtime_status: "ACTIVE",
      latest_observation_time: activeEntry.timestamps?.observationTime || layer.latest_observation_time,
      latest_retrieval_time: activeEntry.timestamps?.retrievalTime || layer.latest_retrieval_time,
      failure_reason: null,
    };
  });
  layers.forEach((layer) => earthLayerCapabilityMatrix.set(layer.layer_id || layer.id, { ...layer }));
  Object.entries(WEATHER_LAYER_CONFIG).forEach(([layerId, config]) => {
    const capability = earthLayerCapabilityMatrix.get(config.capabilityId);
    if (!capability || activeEarthLayers.has(layerId)) return;
    updateLayerCapabilityRuntime(layerId, capability.runtime_status, capability.failure_reason, {
      observationTime: capability.latest_observation_time,
      retrievalTime: capability.latest_retrieval_time,
    });
  });
  const weatherCapabilityIds = new Set(["clouds", "rain", "temperature", "wind"]);
  const earthScienceLayers = layers.filter((layer) => !weatherCapabilityIds.has(layer.id));
  selectors.pcsLayerList.replaceChildren(...earthScienceLayers.map((layer, index) => {
    const config = layer.cesium_renderer_available ? scientificLayerConfig(layer, index) : null;
    const blocked = ["AUTH_REQUIRED", "ERROR", "UNAVAILABLE", "METADATA_ONLY"].includes(layer.runtime_status);
    const wrapper = document.createElement("section");
    wrapper.className = `layer-entry pcs-provider-layer ${pcsStatusClass(normalizedStatus(layer.runtime_status))}`;
    wrapper.dataset.pcsLayerEntry = layer.id;
    const label = document.createElement("label");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.pcsLayer = layer.id;
    checkbox.disabled = !config || blocked;
    checkbox.checked = activeEarthLayers.has(layer.id);
    checkbox.setAttribute("aria-label", `${layerDisplayName(layer.id)} Cesium layer`);
    const summary = document.createElement("span");
    const title = document.createElement("strong");
    title.textContent = layerDisplayName(layer.id);
    const status = document.createElement("small");
    status.dataset.pcsProviderStatus = "";
    status.textContent = `${layer.runtime_status || "METADATA_ONLY"} · ${layer.provider} · ${layerValueText(layer)}`;
    summary.append(title, status);
    label.append(checkbox, summary);
    const opacity = document.createElement("input");
    opacity.type = "range";
    opacity.min = "0";
    opacity.max = "1";
    opacity.step = "0.05";
    opacity.className = "weather-opacity-input";
    opacity.value = String(activeEarthLayers.get(layer.id)?.opacity ?? config?.opacity ?? 0.65);
    opacity.dataset.pcsOpacity = layer.id;
    opacity.setAttribute("aria-label", `${layerDisplayName(layer.id)} opacity`);
    opacity.disabled = !activeEarthLayers.has(layer.id);
    const legendHost = document.createElement("div");
    legendHost.className = "weather-legends scientific-legends";
    legendHost.dataset.scientificLegend = "";
    const details = document.createElement("details");
    details.className = "layer-provider-details";
    const detailsSummary = document.createElement("summary");
    detailsSummary.textContent = "Provider metadata";
    const metadata = document.createElement("dl");
    metadata.className = "layer-metadata";
    metadata.append(
      createDefinitionRow(t("provider"), layer.provider), createDefinitionRow(t("dataset"), layer.dataset),
      createDefinitionRow(t("endpoint"), layer.data_endpoint || layer.endpoint), createDefinitionRow(t("observation_time"), formatPcsTime(layer.latest_observation_time || layer.observation_time)),
      createDefinitionRow(t("retrieval_time"), formatPcsTime(layer.latest_retrieval_time || layer.retrieved_at)), createDefinitionRow(t("data_latency"), layer.latency === null ? pcsStatusLabel("unavailable") : `${layer.latency} min`),
      createDefinitionRow(t("spatial_resolution"), layer.spatial_resolution), createDefinitionRow(t("temporal_resolution"), layer.temporal_resolution),
      createDefinitionRow(t("data_state"), pcsStatusLabel(normalizedStatus(layer.data_state))), createDefinitionRow(t("data_quality"), layer.data_quality || layer.quality_flag),
      createDefinitionRow(t("uncertainty"), layer.uncertainty), createDefinitionRow(t("license"), layer.license),
      createDefinitionRow("Source type", layer.source_type), createDefinitionRow("Visualization", layer.visualization_type),
      createDefinitionRow("Spatial data available", layer.spatial_data_available), createDefinitionRow("Time series available", layer.time_series_available),
      createDefinitionRow("Cesium renderer available", layer.cesium_renderer_available), createDefinitionRow("Checkbox connected", layer.checkbox_connected),
      createDefinitionRow("Legend available", layer.legend_available), createDefinitionRow("Opacity control available", layer.opacity_control_available),
      createDefinitionRow("Runtime status", layer.runtime_status), createDefinitionRow("Failure reason", layer.failure_reason),
      createDefinitionRow("Value semantics", layer.data_state === "OBSERVED" ? "Provider-observed or provider-published; no PCS calculation" : layer.data_state),
      createDefinitionRow("Scientific details", compactLayerDetails(layer)), createDefinitionRow("Map product", layer.visualization?.product),
      createDefinitionRow("Map units", layer.visualization?.units), createDefinitionRow("Visualization details", compactVisualizationDetails(layer.visualization)), createDefinitionRow("Authentication requirement", layer.authentication_requirement),
      createRuntimeMetadataRow("Map observation time", "pcsMapObservation", layer.cesium_renderer_available ? "Resolved from provider when loaded" : null),
      createRuntimeMetadataRow("Map observation end", "pcsMapObservationEnd", layer.visualization?.composite_days ? "Resolved from composite length when loaded" : null),
      createRuntimeMetadataRow("Map retrieval time", "pcsMapRetrieval", layer.cesium_renderer_available ? "Resolved when loaded" : null),
      createDefinitionRow("Last successful request", formatPcsTime(layer.last_successful_request)), createDefinitionRow("Planned adapter interface", layer.planned_adapter_interface),
    );
    capabilityExplanationRows(layer).forEach(([term, value]) => metadata.append(createDefinitionRow(term, value)));
    details.append(detailsSummary, metadata);
    if (config) {
      checkbox.addEventListener("change", async () => {
        if (pcsSystemMode !== "LIVE") {
          if (checkbox.checked) replaySelectedLayers.add(layer.id); else replaySelectedLayers.delete(layer.id);
          replaySelectionInitialized = true;
          await loadSelectedHistoryFrame();
          return;
        }
        if (checkbox.checked) {
          checkbox.disabled = true;
          const result = await earthLayerRuntime.activate(layer.id);
          checkbox.disabled = blocked;
          if (!result.ok) checkbox.checked = false;
        } else earthLayerRuntime.deactivate(layer.id);
        updateText(selectors.layerControlMessage, checkbox.checked ? `${layerDisplayName(layer.id)} · ACTIVE` : t("select_layer_status"));
      });
      opacity.addEventListener("input", () => pcsSystemMode === "LIVE" ? earthLayerRuntime.updateOpacity(layer.id, opacity.value) : earthLayerRuntime.updateReplayOpacity(layer.id, opacity.value));
    }
    wrapper.append(label);
    if (config) wrapper.append(opacity, legendHost);
    wrapper.append(details);
    return wrapper;
  }));
  earthScienceLayers.forEach((layer, index) => {
    if (!layer.cesium_renderer_available || !layer.visualization?.kind) return;
    const config = scientificLayerConfig(layer, index);
    earthLayerRuntime?.register(config);
    earthLayerRuntime?.synchronizeControl(layer.id, activeEarthLayers.has(layer.id));
  });
  if (selectors.layerConnectorHealth) selectors.layerConnectorHealth.replaceChildren(...layers.map((layer) => {
    const item = document.createElement("li");
    const name = document.createElement("strong");
    name.textContent = `${layer.provider} · ${layer.dataset}`;
    const badge = document.createElement("span");
    badge.className = `status-pill status-${["ACTIVE", "AVAILABLE"].includes(layer.runtime_status) ? "normal" : "muted"}`;
    badge.textContent = layer.runtime_status || "UNAVAILABLE";
    item.title = layer.failure_reason || layer.data_quality || "";
    item.append(name, badge);
    return item;
  }));
  latestLayerSnapshotSucceededAt = payload.generated_at || new Date().toISOString();
  latestLayerSnapshotFailed = false;
  refreshAnimationStatus();
}

function renderInformationObservationSystem(system) {
  const host = document.querySelector("#information-observation-note");
  if (!host) return;
  if (!system) { host.textContent = ""; return; }
  const parts = [t("describes_observing_system")];
  if (system.baseline_status === "NOT_ACCUMULATED") {
    parts.push(`${t("baseline")}: ${t("not_accumulated")}`);
  } else {
    parts.push(`${t("baseline")}: ${system.baseline_status} (${system.baseline_days} ${t("days")})`);
  }
  // Named, so a reader can tell a proxy from the thing it stands in for.
  parts.push(`${system.proxy.quantity} · ${system.proxy.status}`);
  host.textContent = parts.join(" · ");
  host.title = system.raw_observables_are_not_residuals;
}

function renderResidualState(state) {
  (state?.components || []).forEach((component) => {
    const ids = { thermal: "L_T", chemical: "L_C", structural: "L_S", informational: "L_I", flow: "L_F" };
    // Sole writer of the residual coordinate readouts -- see renderState().
    // Rendered to 3 dp: the raw float carries ~16 significant digits, which
    // reads as precision the measurement does not have. `is-missing` is
    // toggled, not just added, so a coordinate that starts reporting stops
    // being styled as absent.
    const projection = selectors.projections[ids[component.component]];
    if (projection) {
      const missing = component.value === null || component.value === undefined;
      // HOLD is not "unavailable": no observable is registered to compute
      // from (L_I, 2026-11-08). Same wording as the scalar's "L(t): HOLD".
      const held = missing && component.computation_status === "HOLD";
      updateText(projection, held ? "HOLD" : missing ? pcsStatusLabel("unavailable") : Number(component.value).toFixed(3));
      projection.classList.toggle("is-missing", missing);
      projection.title = missing
        ? (component.unavailable_reason || "")
        : `z = ${component.value} (${component.formula_version || "step07"}), ${component.computation_status}`;
    }
    // The fifth slot is not a fifth residual. The other four are standardised
    // residuals of physical quantities, so a large z there says something
    // about the Earth; this one would say something about how PCS sees it.
    // GPT 2026-11-16 ruled it keeps its place in the row but must declare
    // what it describes, and must not borrow their scale: a raw ratio of
    // 0.7996 beside 11.616 implies the two are measured the same way.
    if (component.component === "informational") renderInformationObservationSystem(component.observation_system);
    const host = document.querySelector(`[data-residual-reason="${component.component}"]`);
    if (!host) return;
    const details = document.createElement("details"); details.className = "residual-readiness-details";
    const summary = document.createElement("summary"); summary.textContent = pcsStatusLabel(component.readiness_state);
    const list = document.createElement("dl"); list.className = "evidence-grid";
    const fields = [
      ["connected_datasets", (component.connected_datasets || []).map((item) => `${item.provider}: ${item.dataset}`).join("; ")],
      ["required_datasets", (component.required_datasets || []).map((item) => item.id).join(", ")],
      ["missing_datasets", (component.missing_datasets || []).map((item) => item.id).join(", ")],
      ["spatial_coverage", component.spatial_coverage], ["temporal_coverage", component.temporal_coverage],
      ["formula_version", component.formula_version], ["baseline_period", component.baseline_period],
      ["normalization_method", component.normalization_method], ["weights", component.weights],
      ["uncertainty", component.uncertainty], ["validation_method", component.validation_method],
      ["last_calculated_at", component.last_calculated_at], ["validation_status", component.validation_status],
      ["unavailable_reason", component.unavailable_reason],
    ];
    fields.forEach(([label, value]) => list.append(createDefinitionRow(t(label), value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length) ? pcsStatusLabel("unavailable") : typeof value === "string" ? value : JSON.stringify(value))));
    details.append(summary, list); host.replaceChildren(details);
  });
  // vec{L}(t) and the scalar L(t) are reported separately: the vector is
  // computed from whatever coordinates have real observations, while the
  // scalar stays on HOLD until its compression operator is calibrated.
  // A scalar on HOLD must never be presented as "the residual is unavailable".
  const vectorState = state?.vector_l;
  const scalarState = state?.scalar_l || state?.total_l_t;
  const vectorText = vectorState
    ? `vec L(t): COMPUTATION ${vectorState.computation_status} · VALIDATION ${vectorState.validation_status || "UNVALIDATED"}${vectorState.vector_order?.length ? ` · [${vectorState.vector_order.join(", ")}]` : ""}`
    : `vec L(t): ${pcsStatusLabel("unavailable")}`;
  const scalarText = scalarState?.status === "HOLD"
    ? `L(t): HOLD — ${scalarState.hold_reason || scalarState.unavailable_reason || t("residual_unavailable_reason")}`
    : `L(t): ${scalarState?.status || "UNAVAILABLE"} — ${scalarState?.unavailable_reason || t("residual_unavailable_reason")}`;
  updateText(document.querySelector("#total-l-status"), `${vectorText} | ${scalarText}`);
  window.dispatchEvent(new CustomEvent("pcs:residual-state", { detail: state }));
}

function renderSystemStatus(payload) {
  latestPcsSystemStatus = payload;
  latestRuntimeStatus = payload.runtime || null;
  renderCurrentPcsCoverage(payload);
  selectors.systemModules.forEach((container) => {
    const module = container.dataset.systemModule;
    const list = document.createElement("ul"); list.className = "system-module-list";
    const add = (label, value) => { const item = document.createElement("li"); item.textContent = `${label}: ${value ?? pcsStatusLabel("unavailable")}`; list.append(item); };
    if (module === "observation") (payload.observation?.variables || []).forEach((item) => add(`${item.provider} · ${item.dataset}`, `${layerValueText(item)} · ${formatPcsTime(item.observation_time)} · ${item.quality_flag} · ${item.uncertainty || t("not_reported")}`));
    if (module === "connectors") (payload.connectors || []).forEach((item) => add(`${item.provider} · ${item.dataset}`, `${item.status} · ${item.latency === null ? "—" : `${item.latency} min`} · ${item.last_successful_retrieval || "—"} · ${item.error_details || t("none")}`));
    if (module === "validation") Object.entries(payload.validation || {}).forEach(([key, value]) => add(key, Array.isArray(value) ? value.join(", ") : value));
    if (module === "engine") (payload.engine || []).forEach((item) => add(item.id.replaceAll("_", " "), item.status));
    if (module === "pcs_state") (payload.pcs_state?.components || []).forEach((item) => add(item.component, `${item.data_state} · ${item.reason}`));
    if (module === "data_flow") add(t("data_flow"), (payload.data_flow || []).join(" → "));
    if (module === "review") {
      add(t("ai_proposal_status"), payload.review?.ai_proposal?.review_status || "NO_PROPOSAL");
      add(t("human_review_status"), payload.review?.human_review_status || "NOT_REVIEWED");
      add(t("model_version"), payload.review?.ai_proposal?.model_version || pcsStatusLabel("unavailable"));
      (payload.review?.review_history || []).forEach((item) => add(formatPcsTime(item.reviewed_at), `${item.reviewer_type} · ${item.status} · ${item.warning_rule_version || "—"}`));
    }
    if (!list.children.length) add(t("empty_state"), pcsStatusLabel("unavailable"));
    container.replaceChildren(list);
  });
  renderResidualState(payload.pcs_state);
  refreshAnimationStatus();
}

function refreshAnimationStatus() {
  const lastSnapshotMs = latestLayerSnapshotSucceededAt ? new Date(latestLayerSnapshotSucceededAt).getTime() : 0;
  const snapshotConfigured = Boolean(layerSnapshotTimer);
  const dataUpdateStatus = !snapshotConfigured ? "NOT_CONFIGURED"
    : latestLayerSnapshotFailed ? "ERROR"
      : lastSnapshotMs && Date.now() - lastSnapshotMs <= LAYER_SNAPSHOT_STALE_MS ? "ACTIVE" : "STALE";
  const status = {
    earth_rotation: latestRuntimeStatus?.earth_rotation?.status || "DISABLED",
    layer_activation: earthLayerRuntime?.lastActivationError ? "ERROR" : activeEarthLayers.size ? "ACTIVE" : "DISABLED",
    alert_pulse: latestRuntimeStatus?.alert_pulse?.status || (latestActiveAlertCount > 0 ? "ACTIVE" : "NO_ACTIVE_ALERT"),
    data_update: latestRuntimeStatus?.data_update?.status || dataUpdateStatus,
    timeline_playback: latestRuntimeStatus?.timeline_playback?.status === "ACTIVE" ? "ACTIVE" : "WAITING_FOR_TIME_SERIES",
    camera_transition: cameraTransitionFailed ? "ERROR" : cameraTransitionOperational ? "ACTIVE" : "NOT_CONFIGURED",
  };
  selectors.animationStatuses.forEach((element) => updateText(element, status[element.dataset.animationStatus]));
  const details = {
    earth_rotation: latestRuntimeStatus?.earth_rotation?.reason,
    layer_activation: `${activeEarthLayers.size} ${t("active_layer_count")}`,
    alert_pulse: `${latestRuntimeStatus?.alert_pulse?.active_advisories ?? latestActiveAlertCount} ${t("active_advisories")}`,
    data_update: latestRuntimeStatus?.data_update ? `${t("last_successful_update")}: ${formatPcsTime(latestRuntimeStatus.data_update.last_successful_update)} · ${t("next_expected_update")}: ${formatPcsTime(latestRuntimeStatus.data_update.next_expected_update)} · ${latestRuntimeStatus.data_update.scheduled_run_result || "—"}` : null,
    timeline_playback: latestRuntimeStatus?.timeline_playback ? `${formatPcsTime(latestRuntimeStatus.timeline_playback.available_start_time)} — ${formatPcsTime(latestRuntimeStatus.timeline_playback.available_end_time)} · ${latestRuntimeStatus.timeline_playback.frame_count || 0} ${t("frames")}` : null,
    camera_transition: cameraTransitionOperational ? t("camera_transition_verified") : null,
  };
  selectors.animationDetails.forEach((element) => updateText(element, details[element.dataset.animationDetail] || ""));
}

// Reachability only: the endpoint answered. Kept for the per-domain card
// colouring, which is genuinely about connectivity -- but it must never be
// used to count observations. Use datasetIsIngested for that.
function datasetHasAvailableData(dataset) {
  return ["connected", "live", "delayed", "partial"].includes(dataset?.status) && dataset?.availability !== "unavailable";
}

// Does PCS actually take data from this source? Decided by the backend's
// declared ingestion linkage, never by the HTTP result. Falls back to the
// observation_status vocabulary, and finally to false -- an older payload
// without these fields must not be assumed to be ingesting.
function datasetIsIngested(dataset) {
  if (typeof dataset?.ingestion_connected === "boolean") return dataset.ingestion_connected;
  return ["OBSERVATION_CURRENT", "OBSERVATION_INGESTED", "OBSERVATION_PARSED", "NO_OBSERVATION_TIME"]
    .includes(dataset?.observation_status);
}

function renderDomainReadiness(payload) {
  if (!selectors.domainGrid) return;
  const cards = (payload.domains || []).map((domain) => {
    const card = document.createElement("article");
    const availableDatasets = domain.datasets.filter(datasetHasAvailableData);
    const statuses = availableDatasets.map((dataset) => dataset.status);
    const status = statuses.includes("live") ? "live" : statuses.includes("delayed") ? "delayed" : availableDatasets.length ? "partial" : "unavailable";
    card.className = `domain-card ${pcsStatusClass(status)}`;
    card.title = domain.datasets.map((dataset) => `${dataset.provider}: ${dataset.dataset}`).join("\n");
    const heading = document.createElement("h3");
    heading.textContent = domain.id.replaceAll("_", " ");
    const badge = document.createElement("span");
    badge.textContent = pcsStatusLabel(status);
    const count = document.createElement("strong");
    count.textContent = `${availableDatasets.length} / ${domain.total} ${t("datasets_connected")}`;
    const details = document.createElement("details");
    const summary = document.createElement("summary");
    summary.textContent = t("dataset_list");
    details.append(summary);
    domain.datasets.forEach((dataset) => {
      const item = document.createElement("section");
      item.className = "dataset-readiness-item";
      const title = document.createElement("b");
      title.textContent = `${dataset.provider} · ${dataset.dataset}`;
      const itemBadge = document.createElement("span");
      itemBadge.className = `pcs-evidence-tag ${pcsStatusClass(dataset.status)}`;
      // The backend reports a probe that did not answer in time as "delayed",
      // which read as data waiting for its time. Here it says what happened.
      itemBadge.textContent = dataset.validation_status === "timeout" ? pcsStatusLabel("probe_timeout") : pcsStatusLabel(dataset.status);
      const metadata = document.createElement("dl");
      metadata.append(
        createDefinitionRow(t("last_update"), formatPcsTime(dataset.timestamp)),
        createDefinitionRow(t("data_latency"), dataset.latency === null ? "—" : `${dataset.latency} min`),
        createDefinitionRow(t("validation_status"), dataset.validation_status),
        createDefinitionRow(t("data_quality"), dataset.quality_flag),
        createDefinitionRow(t("availability"), dataset.availability),
      );
      item.append(title, itemBadge, metadata);
      details.append(item);
    });
    card.append(heading, badge, count, details);
    return card;
  });
  selectors.domainGrid.replaceChildren(...cards);
  // "Connected datasets" must count sources PCS actually ingests, not sources
  // whose URL answered. datasetHasAvailableData() only ever tested the HTTP
  // probe result, so a provider with no adapter at all still counted as
  // connected -- that is what produced the 24/24 claim.
  const datasets = payload.datasets || [];
  const total = payload.summary?.total ?? datasets.length;
  const ingesting = datasets.filter(datasetIsIngested);
  const reachable = payload.summary?.endpoints_reachable
    ?? datasets.filter((dataset) => dataset.connectivity === "ENDPOINT_REACHABLE").length;

  updateText(selectors.domainReadinessStatus, `${t("connected_datasets")}: ${ingesting.length} / ${total}`);
  updateText(selectors.connectedDatasetCount, `${ingesting.length} / ${total}`);
  if (selectors.domainReadinessStatus) {
    selectors.domainReadinessStatus.title =
      `${ingesting.length} of ${total} sources have an ingestion path into PCS. `
      + `${reachable} of ${total} endpoints answered an HTTP probe — reachability is not an observation.`;
  }
  if (selectors.connectedDatasetList) {
    // Probe-only providers are still listed, but labelled as such rather than
    // presented alongside ingested sources as if they were equivalent.
    selectors.connectedDatasetList.replaceChildren(...datasets.map((dataset) => {
      const item = document.createElement("li");
      const ingested = datasetIsIngested(dataset);
      item.textContent = ingested
        ? `${dataset.provider}: ${dataset.dataset} (${pcsStatusLabel(dataset.status)})`
        : `${dataset.provider}: ${dataset.dataset} — PROBE ONLY, no ingestion`;
      if (!ingested) item.classList.add("is-missing");
      item.title = dataset.observation_evidence || "";
      return item;
    }));
  }
  // Notify PCS Analysis Core of domain readiness update
  window.dispatchEvent(new CustomEvent("pcs:domain-readiness", { detail: payload }));
}

function eventSeverity(event) {
  const text = `${event?.title || ""} ${event?.why_it_matters || ""}`.toLowerCase();
  if (/critical|extreme|emergency/.test(text)) return "CRITICAL";
  if (/warning/.test(text)) return "WARNING";
  if (/watch|advisory/.test(text)) return "WATCH";
  return "INFO";
}

function eventTimestamp(event) {
  return event?.observed_event_time || event?.published_at || event?.updated_at || null;
}

function evidenceText(value, fallback = "UNAVAILABLE") {
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return fallback;
  if (Array.isArray(value)) return value.map((item) => typeof item === "string" ? item : JSON.stringify(item)).join(" · ");
  return typeof value === "string" ? value : JSON.stringify(value);
}

function setEvidenceFields(elements, values) {
  elements.forEach((element) => {
    const key = element.dataset.eventAnalysisField || element.dataset.alertEvidenceField;
    updateText(element, evidenceText(values[key]));
    element.classList.toggle("is-missing", ["UNAVAILABLE", "NOT CONNECTED", "NOT REPORTED", "INSUFFICIENT EVIDENCE"].includes(element.textContent));
  });
}

function renderSelectedEvent(event) {
  if (!event) return;
  const analysis = event.retrospective_analysis || {};
  const severity = eventSeverity(event);
  const observedAt = eventTimestamp(event);
  const sourceEvidence = (event.evidence || []).length
    ? `${event.evidence.length} explicit evidence record(s)`
    : event.source_type
      ? `${event.source_type} event record; no separate evidence bundle supplied`
      : "INSUFFICIENT EVIDENCE";
  selectors.selectedEventSection?.setAttribute("data-state", "connected");
  selectors.alertEvidenceSection?.setAttribute("data-state", "connected");
  selectors.selectedEventEmpty?.setAttribute("hidden", "");
  selectors.alertEvidenceEmpty?.setAttribute("hidden", "");
  updateText(selectors.selectedEventStatus, event.retrospective_analysis ? `ANALYSIS CONNECTED · ${analysis.validation_status || "UNVALIDATED"}` : "OBSERVATION CONNECTED · RETROSPECTIVE ANALYSIS NOT PROVIDED");
  updateText(selectors.alertEvidenceStatus, `${severity} · SOURCE EVIDENCE CONNECTED`);
  setEvidenceFields(selectors.selectedEventFields, {
    summary: event.event_summary,
    reason: event.why_it_matters || event.research_relevance,
    observation: `${event.event_type || event.category || "event"} · ${event.region || "region not reported"} · ${formatPcsTime(observedAt)}`,
    model: analysis.model || analysis.model_version || "NOT CONNECTED",
    baseline: analysis.baseline || analysis.baseline_period || "UNAVAILABLE",
    deviation: analysis.deviation || "UNAVAILABLE",
    residual: analysis.residual || analysis.residuals || "UNAVAILABLE",
    trend: analysis.trend || event.timeline || "UNAVAILABLE",
    persistence: analysis.persistence || (event.published_at && event.observed_event_time ? `${formatPcsTime(event.published_at)} → ${formatPcsTime(event.observed_event_time)}` : "UNAVAILABLE"),
    confidence: event.confidence ?? analysis.analyst_confidence ?? "NOT REPORTED",
    papers: analysis.related_papers || "NOT CONNECTED",
    related: event.cluster_id || analysis.related_events || "UNAVAILABLE",
  });
  setEvidenceFields(selectors.alertEvidenceFields, {
    trigger: event.title,
    evidence: sourceEvidence,
    source: `${event.source_name || "UNKNOWN SOURCE"}${event.source_url ? ` · ${event.source_url}` : ""}`,
    timestamp: formatPcsTime(observedAt),
    confidence: event.confidence ?? analysis.analyst_confidence ?? "NOT REPORTED",
    reason: event.research_relevance || event.why_it_matters || "INSUFFICIENT EVIDENCE",
    model: analysis.model || analysis.model_version || "NOT CONNECTED",
    observations: (event.sources || []).length ? event.sources : event.source_name || "UNAVAILABLE",
    literature: analysis.related_literature || analysis.related_papers || "NOT CONNECTED",
  });
}

function normalizedFilterValue(value) {
  return String(value || "").toLowerCase().replaceAll("_", " ").trim();
}

function renderEventStream(events, payload = LATEST_EVENT_PAYLOAD.value) {
  latestEventDetails = [...(events || [])];
  // The filter controls re-render from cached rows and pass no payload. The
  // read state has to persist across those re-renders, or changing a filter on
  // a successful-but-empty feed would report a read failure that never happened.
  LATEST_EVENT_PAYLOAD.value = payload;
  const readFailed = pcsReadFailed(payload);
  const readDegraded = pcsReadDegraded(payload);
  if (!selectors.eventStreamList) return;
  const currentSource = selectors.eventSourceFilter?.value || "all";
  if (selectors.eventSourceFilter) {
    const sources = [...new Set(latestEventDetails.map((event) => event.source_name).filter(Boolean))].sort();
    selectors.eventSourceFilter.replaceChildren(Object.assign(document.createElement("option"), { value: "all", textContent: "ALL SOURCES" }), ...sources.map((source) => Object.assign(document.createElement("option"), { value: source, textContent: source })));
    selectors.eventSourceFilter.value = sources.includes(currentSource) ? currentSource : "all";
  }
  const search = selectors.eventSearch?.value.trim().toLowerCase() || "";
  const category = normalizedFilterValue(selectors.eventCategoryFilter?.value || "all");
  const severity = selectors.eventSeverityFilter?.value || "all";
  const source = selectors.eventSourceFilter?.value || "all";
  const from = selectors.eventDateFrom?.value ? Date.parse(`${selectors.eventDateFrom.value}T00:00:00Z`) : null;
  const to = selectors.eventDateTo?.value ? Date.parse(`${selectors.eventDateTo.value}T23:59:59Z`) : null;
  const filtered = latestEventDetails.filter((event) => {
    const timestamp = Date.parse(eventTimestamp(event) || "");
    const haystack = `${event.title || ""} ${event.event_summary || ""} ${event.region || ""} ${event.source_name || ""}`.toLowerCase();
    return (!search || haystack.includes(search))
      && (category === "all" || normalizedFilterValue(event.category).includes(category) || normalizedFilterValue(event.event_type).includes(category))
      && (severity === "all" || eventSeverity(event) === severity)
      && (source === "all" || event.source_name === source)
      && (!from || (Number.isFinite(timestamp) && timestamp >= from))
      && (!to || (Number.isFinite(timestamp) && timestamp <= to));
  });
  const rows = filtered.map((event) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "event-stream-row";
    row.setAttribute("role", "row");
    row.dataset.eventId = event.id;
    const status = event.retrospective_analysis ? "ANALYZED" : "OBSERVED";
    [formatPcsTime(eventTimestamp(event)), normalizedFilterValue(event.category || event.event_type).toUpperCase(), `${event.title || "UNTITLED EVENT"}${event.region ? ` · ${event.region}` : ""}`, event.source_name || "UNKNOWN", status, event.confidence ?? "NOT REPORTED"].forEach((value) => {
      const cell = document.createElement("span");
      cell.setAttribute("role", "cell");
      cell.textContent = String(value);
      row.append(cell);
    });
    row.addEventListener("click", () => {
      selectors.eventStreamList.querySelectorAll(".event-stream-row").forEach((candidate) => candidate.setAttribute("aria-selected", String(candidate === row)));
      renderSelectedEvent(event);
    });
    return row;
  });
  if (!rows.length) {
    const empty = document.createElement("div");
    empty.className = "event-empty-state";
    empty.setAttribute("role", "row");
    // Three genuinely different situations, which used to share one message:
    //   filters hid everything        -> the feed is fine
    //   the store was read, 0 rows    -> there really are no events
    //   the store could not be read   -> we do not know what is in it
    let heading;
    let detail;
    if (latestEventDetails.length) {
      heading = "NO MATCHING EVENTS";
      detail = "Adjust the event filters.";
    } else if (readFailed) {
      const notice = pcsUnavailableNotice(payload, "the event store");
      heading = notice.heading;
      detail = notice.body;
    } else {
      heading = "NO EVENTS IN RANGE";
      detail = "The event store was read successfully and contains no events for this query.";
    }
    empty.innerHTML = `<strong></strong><p></p>`;
    empty.querySelector("strong").textContent = heading;
    empty.querySelector("p").textContent = detail;
    selectors.eventStreamList.replaceChildren(empty);
    updateText(selectors.eventAnalysisWorkspaceStatus,
      latestEventDetails.length ? "EVENT FEED CONNECTED · NO FILTER MATCH"
        : readFailed ? `EVENT FEED ${heading}`
          : "EVENT FEED CONNECTED · NO EVENTS IN RANGE");
  } else {
    selectors.eventStreamList.replaceChildren(...rows);
    // One write, not two. Writing the degraded label and then unconditionally
    // overwriting it with "CONNECTED" is how snapshot rows get presented as
    // live -- the exact collision this change set exists to remove.
    if (readDegraded) {
      const notice = pcsUnavailableNotice(payload, "the event store");
      updateText(selectors.eventAnalysisWorkspaceStatus,
        `EVENT FEED ${notice.heading} · ${latestEventDetails.length} RECORDS`);
      if (selectors.eventAnalysisWorkspaceStatus) selectors.eventAnalysisWorkspaceStatus.title = notice.body;
    } else {
      updateText(selectors.eventAnalysisWorkspaceStatus, `EVENT FEED CONNECTED · ${latestEventDetails.length} RECORDS`);
      if (selectors.eventAnalysisWorkspaceStatus) selectors.eventAnalysisWorkspaceStatus.title = "";
    }
    rows[0].click();
  }
  updateText(selectors.eventStreamCount, `${filtered.length} / ${latestEventDetails.length} EVENTS`);
}

function initializeEventAnalysisWorkspace() {
  [selectors.eventSearch, selectors.eventCategoryFilter, selectors.eventSeverityFilter, selectors.eventSourceFilter, selectors.eventDateFrom, selectors.eventDateTo]
    .filter(Boolean)
    .forEach((control) => control.addEventListener(control.tagName === "INPUT" && control.type === "search" ? "input" : "change", () => renderEventStream(latestEventDetails)));
}

function appendRetrospectiveField(list, labelKey, value, status = null) {
  const row = document.createElement("div");
  const term = document.createElement("dt");
  const definition = document.createElement("dd");
  term.textContent = t(labelKey);
  const missing = value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length);
  definition.textContent = missing ? "—" : typeof value === "string" ? value : JSON.stringify(value);
  const badge = document.createElement("span");
  badge.className = `pcs-evidence-tag ${pcsStatusClass(status || (missing ? "unavailable" : "observed"))}`;
  badge.textContent = pcsStatusLabel(status || (missing ? "unavailable" : "observed"));
  row.append(term, badge, definition);
  list.append(row);
}

function renderDailyBrief(events, target = selectors.dailyBriefList) {
  if (!target) return;
  const items = events.map((event) => {
    const details = document.createElement("details");
    details.className = "pcs-event-card";
    details.dataset.feedCategory = normalizeFeedCategory(event.category || event.event_type);
    details.dataset.feedTime = event.observed_event_time || event.published_at || "";
    const summary = document.createElement("summary");
    summary.textContent = `${event.title} · ${event.region}`;
    const meta = document.createElement("p");
    meta.textContent = `${event.event_type} · ${formatPcsTime(event.observed_event_time || event.published_at)}`;
    const analysisTitle = document.createElement("h3");
    analysisTitle.textContent = "PCS RETROSPECTIVE ANALYSIS";
    const list = document.createElement("dl");
    const analysis = event.retrospective_analysis || {};
    appendRetrospectiveField(list, "event_outcome", event.event_summary, event.observed_event_time ? "observed" : "unavailable");
    appendRetrospectiveField(list, "event_timeline", event.timeline, event.timeline?.length ? "observed" : "unavailable");
    appendRetrospectiveField(list, "earliest_signal", analysis.earliest_detectable_time, analysis.earliest_detectable_time ? "observed" : "unavailable");
    appendRetrospectiveField(list, "precursor_window", analysis.precursor_window_start && analysis.precursor_window_end ? `${analysis.precursor_window_start} — ${analysis.precursor_window_end}` : null);
    appendRetrospectiveField(list, "causal_chain", analysis.causal_chain, analysis.causal_chain?.length ? "inferred" : "unavailable");
    appendRetrospectiveField(list, "amplification_factors", analysis.amplification_factors);
    appendRetrospectiveField(list, "human_exposure", analysis.exposure_factors, analysis.exposure_factors?.length ? "estimated" : "unavailable");
    appendRetrospectiveField(list, "pcs_observability", analysis.pcs_observability, "observed");
    appendRetrospectiveField(list, "missing_data", analysis.missing_data, "unavailable");
    appendRetrospectiveField(list, "candidate_warning_rule", analysis.proposed_warning_rules, "unvalidated");
    appendRetrospectiveField(list, "intervention_points", analysis.proposed_interventions, "unvalidated");
    appendRetrospectiveField(list, "validation_status", analysis.validation_status, analysis.validation_status || "unvalidated");
    appendRetrospectiveField(list, "lead_time", analysis.estimated_lead_time_hours === null || analysis.estimated_lead_time_hours === undefined ? null : `${analysis.estimated_lead_time_hours} h`);
    appendRetrospectiveField(list, "confidence", analysis.analyst_confidence);
    const ledgerLink = document.createElement("a");
    ledgerLink.href = "#pcs-evidence-ledger";
    ledgerLink.textContent = t("evidence_ledger_link");
    details.append(summary, meta, analysisTitle, list, ledgerLink);
    return details;
  });
  target.replaceChildren(...items);
}

function normalizeFeedCategory(value) {
  const category = String(value || "").toLowerCase();
  if (/population|mobility|gather|crowd|transport|urban/.test(category)) return "population";
  if (/research|paper|journal|publication|model/.test(category)) return "research";
  if (/space|solar|astronom|orbit|satellite/.test(category)) return "space";
  if (/climate|weather|atmosphere|ocean/.test(category)) return "climate";
  if (/alert|warning|critical|hazard/.test(category)) return "alert";
  if (/earth|geolog|seismic|volcan/.test(category)) return "earth";
  return "other";
}

function activeDailyBriefFilter() {
  return [...selectors.dailyBriefFilters].find((button) => button.getAttribute("aria-pressed") === "true")?.dataset.dailyBriefFilter || "all";
}

function applyDailyBriefView() {
  const filter = activeDailyBriefFilter();
  const containers = [selectors.dailyBriefList, selectors.moreIntelligenceList].filter(Boolean);
  let visible = 0;
  let total = 0;
  containers.forEach((container) => {
    const cards = [...container.children].filter((item) => item.matches(".brief-item, .pcs-event-card"));
    cards.forEach((card) => {
      total += 1;
      const show = filter === "all" || card.dataset.feedCategory === filter;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (selectors.dailyBriefSort?.value !== "priority") {
      const direction = selectors.dailyBriefSort?.value === "oldest" ? 1 : -1;
      cards.sort((a, b) => direction * ((Date.parse(a.dataset.feedTime || "") || 0) - (Date.parse(b.dataset.feedTime || "") || 0))).forEach((card) => container.append(card));
    }
  });
  updateText(selectors.dailyBriefCount, filter === "all" ? `${total} ITEMS` : `${visible} / ${total} ITEMS`);
}

function initializeDailyBriefFeed() {
  selectors.dailyBriefFilters.forEach((button) => button.addEventListener("click", () => {
    selectors.dailyBriefFilters.forEach((candidate) => {
      const active = candidate === button;
      candidate.classList.toggle("is-active", active);
      candidate.setAttribute("aria-pressed", String(active));
    });
    applyDailyBriefView();
  }));
  selectors.dailyBriefSort?.addEventListener("change", applyDailyBriefView);
}

function createBriefCard(item) {
  const card = document.createElement("article");
  card.className = "pcs-ledger-entry brief-item";
  card.dataset.feedCategory = normalizeFeedCategory(item.category || item.event_type);
  card.dataset.feedTime = item.published_at || "";
  const title = document.createElement("strong"); title.textContent = item.title;
  const badge = document.createElement("span"); badge.className = "pcs-evidence-tag active"; badge.textContent = item.data_state || "PUBLICATION_METADATA";
  const summary = document.createElement("p"); summary.textContent = item.summary || t("summary_unavailable");
  const metadata = document.createElement("dl");
  metadata.append(
    createDefinitionRow(t("source"), `${item.source_name} · ${item.source_type} · ${item.reliability}`),
    createDefinitionRow(t("published_at"), formatPcsTime(item.published_at)),
    createDefinitionRow(t("category"), item.category), createDefinitionRow(t("region"), item.region),
    createDefinitionRow(t("event_type"), item.event_type), createDefinitionRow(t("pcs_domain_mapping"), (item.pcs_domains || []).join(", ") || "—"),
    createDefinitionRow(t("event_candidate"), item.event_candidate ? "YES" : `NO · ${item.event_candidate_reason}`),
    createDefinitionRow(t("data_state"), item.data_state || "PUBLICATION_METADATA"),
  );
  const link = document.createElement("a"); link.href = item.source_url; link.target = "_blank"; link.rel = "noreferrer"; link.textContent = t("open_source");
  card.append(title, badge, summary, metadata, link); return card;
}

function renderDailyBriefPayload(payload, eventDetails) {
  updateText(selectors.dailyBriefStatus, `${payload.operational_status || "UNAVAILABLE"} · ${t("brief_item_count")}: ${payload.counts?.brief_items ?? 0} · ${t("event_candidate_count")}: ${payload.counts?.event_candidates ?? 0} · ${t("retrospective_count")}: ${payload.counts?.retrospective_analyses ?? 0}`);
  selectors.dailyBriefList?.replaceChildren(...(payload.primary || []).map(createBriefCard));
  if (selectors.moreIntelligenceList) {
    const temporary = document.createElement("div");
    renderDailyBrief(eventDetails || [], temporary);
    selectors.moreIntelligenceList.replaceChildren(...(payload.more_intelligence || []).map(createBriefCard), ...temporary.children);
  }
  applyDailyBriefView();
}

function renderEvidenceLedger(entries, payload = null) {
  if (!selectors.evidenceLedgerList) return;
  const readFailed = pcsReadFailed(payload);
  const items = entries.map((entry) => {
    const item = document.createElement("article");
    item.className = "pcs-ledger-entry"; item.id = `ledger-${entry.analysis_id}`;
    const title = document.createElement("strong");
    title.textContent = `${entry.region} · ${entry.event_type}`;
    const badge = document.createElement("span");
    badge.className = `pcs-evidence-tag ${pcsStatusClass(entry.result)}`;
    badge.textContent = pcsStatusLabel(entry.result);
    const details = document.createElement("details");
    const summary = document.createElement("summary"); summary.textContent = t("ledger_record_details");
    const list = document.createElement("dl"); list.className = "evidence-grid";
    const fields = ["analysis_id", "issued_at", "region", "event_type", "expected_event_window", "input_data_snapshot", "precursor_signals", "causal_chain", "warning_rule_version", "confidence", "proposed_actions", "actual_event", "official_confirmation_time", "news_publication_time", "lead_time_hours", "false_positive", "false_negative", "partial_hit", "data_missing", "retrospective_score", "lessons_learned", "model_revision", "reviewed_at"];
    fields.forEach((field) => {
      const value = entry[field];
      list.append(createDefinitionRow(t(field), value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length) ? pcsStatusLabel("unavailable") : typeof value === "object" ? JSON.stringify(value) : String(value)));
    });
    details.append(summary, list); item.append(title, badge, details);
    return item;
  });

  // With no entries this panel used to render nothing at all, so a storage
  // outage looked identical to a ledger with no findings. "No new verified
  // evidence" is a real claim -- it means the ledger was read and held nothing
  // new -- and may only be said when the read actually happened.
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "feed-empty-state";
    if (readFailed) {
      const notice = pcsUnavailableNotice(payload, "the evidence ledger");
      const heading = document.createElement("strong");
      heading.textContent = notice.heading;
      empty.append(heading, document.createElement("br"), document.createTextNode(notice.body));
    } else {
      const heading = document.createElement("strong");
      heading.textContent = "NO NEW VERIFIED EVIDENCE";
      empty.append(heading, document.createElement("br"),
        document.createTextNode("The evidence ledger was read successfully and holds no verified entries."));
    }
    selectors.evidenceLedgerList.replaceChildren(empty);
    return;
  }

  if (pcsReadDegraded(payload)) {
    // Entries are present but came from a snapshot, not a live read. Label
    // them, rather than presenting cached rows as current.
    const notice = pcsUnavailableNotice(payload, "the evidence ledger");
    const banner = document.createElement("p");
    banner.className = "feed-empty-state";
    const heading = document.createElement("strong");
    heading.textContent = notice.heading;
    banner.append(heading, document.createElement("br"), document.createTextNode(notice.body));
    selectors.evidenceLedgerList.replaceChildren(banner, ...items);
    return;
  }

  selectors.evidenceLedgerList.replaceChildren(...items);
}

let massGatheringRows = [];
let massGatheringCategoryStatus = {};

const MASS_GATHERING_CATEGORY_STATUS_LABEL = {
  ZERO_CURRENT_DATA: "PIPELINE LIVE — 0 CURRENT EVENTS",
  SOURCE_BLOCKED: "SOURCE BLOCKED",
  SOURCE_UNAVAILABLE: "SOURCE UNAVAILABLE",
  BROKEN_PIPELINE: "PIPELINE ERROR",
};

function populationEventKind(row) {
  if (row.record_type === "mobility") return "transport";
  const category = String(row.event_category || row.category || "").toLowerCase();
  if (category.includes("population")) return "population";
  if (category.includes("transport")) return "transport";
  if (category.includes("urban")) return "urban";
  if (category.includes("anomaly")) return "anomaly";
  if (category.includes("event")) return "event";
  return "gathering";
}

function populationEventScale(row) {
  const values = [];
  const hasNumber = (value) => value !== null && value !== undefined && value !== "" && Number.isFinite(Number(value));
  if (hasNumber(row.attendance_observed)) values.push(`Attendance OBSERVED ${Number(row.attendance_observed).toLocaleString()}`);
  else if (hasNumber(row.attendance_estimated)) values.push(`Attendance ESTIMATED ${Number(row.attendance_estimated).toLocaleString()}`);
  if (hasNumber(row.volume)) values.push(`Official volume ${Number(row.volume).toLocaleString()}`);
  if (hasNumber(row.occupancy)) values.push(`Official occupancy ${Number(row.occupancy).toFixed(2)}`);
  if (hasNumber(row.traffic_measure?.value)) values.push(`${row.traffic_measure.measure || "Traffic measure"} ${Number(row.traffic_measure.value).toFixed(2)} ${row.traffic_measure.unit || ""}`);
  if (values.length) return values.join(" · ");
  if (row.record_type === "event") return "Attendance UNKNOWN";
  return "DATA PENDING";
}

function createPopulationField(label, primary, secondary = "") {
  const field = document.createElement("dl");
  field.className = "population-event-field";
  const term = document.createElement("dt");
  term.textContent = label;
  const value = document.createElement("dd");
  value.textContent = primary || "DATA PENDING";
  field.append(term, value);
  if (secondary) {
    const extra = document.createElement("dd");
    extra.textContent = secondary;
    field.append(extra);
  }
  return field;
}

function createPopulationEventRow(row) {
  const item = document.createElement("article");
  item.className = "population-event-row";
  const recordId = populationRecordIdentifier(row);
  item.dataset.populationRecordId = recordId;
  item.tabIndex = 0;
  item.setAttribute("role", "button");
  item.setAttribute("aria-pressed", String(selectedPopulationRecordId === recordId));
  item.classList.toggle("is-selected", selectedPopulationRecordId === recordId);
  item.dataset.populationKind = populationEventKind(row);
  item.dataset.populationRegion = row.region || row.country || "";
  item.dataset.populationSource = row.source || "";
  item.dataset.populationTimeState = row.start_time ? "reported" : "pending";
  item.dataset.populationScaleState = populationEventScale(row) === "DATA PENDING" ? "pending" : "reported";
  if (row.record_type === "event" && row.attendance_observed == null && row.attendance_estimated == null && !row.expected_scale) item.dataset.populationScaleState = "pending";
  const location = [row.city, row.region, row.country].filter(Boolean).join(", ") || "DATA PENDING";
  const source = row.source || row.provider || "DATA PENDING";
  const confidence = row.confidence !== null && row.confidence !== undefined && row.confidence !== "" && Number.isFinite(Number(row.confidence)) ? `Confidence ${Number(row.confidence).toFixed(2)}` : "Confidence DATA PENDING";
  const status = row.event_status || (row.data_status ? pcsStatusLabel(row.data_status) : "DATA PENDING");
  item.append(
    createPopulationField("TIME / LOCATION", row.start_time ? formatPcsTime(row.start_time) : "DATA PENDING", location),
    createPopulationField("EVENT / MOBILITY TYPE", row.event_name || row.route || row.station || "DATA PENDING", row.event_type || row.event_category || row.mode || "DATA PENDING"),
    createPopulationField("SCALE", populationEventScale(row)),
    createPopulationField("SOURCE / CONFIDENCE", source, confidence),
    createPopulationField("STATUS", status, row.source_limitations || ""),
  );
  const toggleSelection = () => selectPopulationEventLocation(row, item);
  item.addEventListener("click", toggleSelection);
  item.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggleSelection();
  });
  return item;
}

function populationRecordIdentifier(row) {
  const coordinates = row.coordinates || {};
  return String(row.id || `${row.provider || row.source}|${row.dataset || row.event_id || row.event_name || row.route || row.station}|${coordinates.latitude ?? row.latitude ?? ""}|${coordinates.longitude ?? row.longitude ?? ""}`);
}

function verifiedPopulationCoordinates(row) {
  const coordinates = row.coordinates || (row.latitude !== null && row.latitude !== undefined && row.longitude !== null && row.longitude !== undefined ? { latitude: row.latitude, longitude: row.longitude } : null);
  const latitude = Number(coordinates?.latitude);
  const longitude = Number(coordinates?.longitude);
  return Number.isFinite(latitude) && Number.isFinite(longitude) && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180 ? { latitude, longitude } : null;
}

function clearSelectedPopulationLocation() {
  selectedPopulationRecordId = null;
  selectors.massGatheringList?.querySelectorAll(".population-event-row.is-selected").forEach((item) => {
    item.classList.remove("is-selected");
    item.setAttribute("aria-pressed", "false");
  });
  if (dataConnectionDataSource) {
    dataConnectionDataSource.entities.removeAll();
    dataConnectionDataSource.show = false;
  }
  geographicMarkers.reconcileLayer("selected-data-connection", new Set());
}

function selectPopulationEventLocation(row, item) {
  const recordId = populationRecordIdentifier(row);
  if (selectedPopulationRecordId === recordId) {
    clearSelectedPopulationLocation();
    updateText(selectors.layerControlMessage, "Event location cleared.");
    return;
  }
  clearSelectedPopulationLocation();
  const coordinates = verifiedPopulationCoordinates(row);
  if (!coordinates) {
    updateText(selectors.layerControlMessage, "This event has no verified location to display.");
    return;
  }
  if (!dataConnectionDataSource) {
    dataConnectionDataSource = new Cesium.CustomDataSource("selectedDataConnectionLocation");
    cesiumViewer.dataSources.add(dataConnectionDataSource);
  }
  const eventMarker = row.record_type === "event";
  const entity = upsertGeographicEntity({
    collection: dataConnectionDataSource.entities, layerId: "selected-data-connection", markerId: recordId, canonicalRegionId: "global", coordinates,
    type: eventMarker ? "event-point" : "transport-point", metadata: row,
    entityOptions: { name: row.event_name || row.route || row.station || row.provider, point: { pixelSize: 10, color: eventMarker ? Cesium.Color.ORANGE : Cesium.Color.CYAN, outlineColor: Cesium.Color.WHITE, outlineWidth: 2, heightReference: Cesium.HeightReference.NONE } },
  });
  if (!entity) return;
  selectedPopulationRecordId = recordId;
  item.classList.add("is-selected");
  item.setAttribute("aria-pressed", "true");
  dataConnectionDataSource.show = activeCelestialTargetId === "earth" && earthRenderContextActive;
  geographicMarkers.reconcileLayer("selected-data-connection", new Set([recordId]));
  cesiumViewer.camera.flyTo({ destination: Cesium.Cartesian3.fromDegrees(coordinates.longitude, coordinates.latitude, 1_500_000), duration: 0.8 });
  updateText(selectors.layerControlMessage, `${eventMarker ? "Event" : "Mobility"} location selected.`);
}

function activePopulationFilter() {
  return [...selectors.populationFilters].find((button) => button.getAttribute("aria-pressed") === "true")?.dataset.populationFilter || "all";
}

function replaceFilterOptions(select, values, allLabel) {
  if (!select) return;
  const previous = select.value;
  const options = [new Option(allLabel, "all"), ...[...new Set(values.filter(Boolean))].sort().map((value) => new Option(value, value))];
  select.replaceChildren(...options);
  select.value = options.some((option) => option.value === previous) ? previous : "all";
}

function applyPopulationEventView() {
  if (!selectors.massGatheringList) return;
  clearSelectedPopulationLocation();
  const kind = activePopulationFilter();
  const region = selectors.populationRegionFilter?.value || "all";
  const source = selectors.populationSourceFilter?.value || "all";
  const time = selectors.populationTimeFilter?.value || "all";
  const scale = selectors.populationScaleFilter?.value || "all";
  const eventType = selectors.populationEventTypeFilter?.value || "all";
  const visibleRows = massGatheringRows.filter((row) => {
    if (kind !== "all" && populationEventKind(row) !== kind) return false;
    if (region !== "all" && (row.region || row.country || "") !== region) return false;
    if (source !== "all" && (row.source || "") !== source) return false;
    if (eventType !== "all" && row.event_type !== eventType) return false;
    if (time !== "all" && (row.start_time ? "reported" : "pending") !== time) return false;
    if (scale !== "all" && (populationEventScale(row) === "DATA PENDING" ? "pending" : "reported") !== scale) return false;
    return true;
  });
  if (!visibleRows.length) {
    const empty = document.createElement("p");
    empty.className = "feed-empty-state";
    const categoryState = eventType !== "all" ? massGatheringCategoryStatus[eventType] : null;
    if (categoryState && categoryState.state !== "LIVE_DATA") {
      empty.textContent = MASS_GATHERING_CATEGORY_STATUS_LABEL[categoryState.state] || categoryState.state;
      if (categoryState.reason) {
        const reason = document.createElement("span");
        reason.className = "feed-empty-state-reason";
        reason.textContent = categoryState.reason;
        empty.append(document.createElement("br"), reason);
      }
    } else {
      empty.textContent = massGatheringRows.length ? "NO MATCHING VERIFIED EVENTS" : "DATA PENDING";
    }
    selectors.massGatheringList.replaceChildren(empty);
  } else {
    selectors.massGatheringList.replaceChildren(...visibleRows.map(createPopulationEventRow));
  }
  updateText(selectors.massGatheringCount, kind === "all" && region === "all" && source === "all" && time === "all" && scale === "all" && eventType === "all" ? `${massGatheringRows.length} EVENTS` : `${visibleRows.length} / ${massGatheringRows.length} EVENTS`);
}

function renderMassGatherings(rows, categoryStatus) {
  massGatheringRows = Array.isArray(rows) ? rows : [];
  massGatheringCategoryStatus = categoryStatus || {};
  replaceFilterOptions(selectors.populationRegionFilter, massGatheringRows.map((row) => row.region || row.country), "ALL REGIONS");
  replaceFilterOptions(selectors.populationSourceFilter, massGatheringRows.map((row) => row.source), "ALL SOURCES");
  applyPopulationEventView();
}

function normalizeTicketmasterRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    ...row, record_type: "event", event_category: row.event_type || row.category, region: row.city || row.country,
    source: row.provider, data_status: row.event_status || row.status,
    source_limitations: `Attendance ${row.attendance_quality || "UNKNOWN"}; analysis ${row.analysis_status || "NOT_ENABLED"}.`,
  }));
}

function normalizeMobilityRows(rows) {
  return (Array.isArray(rows) ? rows : []).map((row) => ({
    ...row, record_type: "mobility", event_name: row.route || row.station || row.route_system,
    event_category: row.mode, start_time: row.timestamp, city: row.region, source: `${row.provider} · ${row.dataset}`,
    data_status: row.status, source_limitations: "Official aggregate service/traffic data; no passenger count is inferred.",
  }));
}

// Retained as a coordinate-gated renderer contract. Phase 2 event UX does not
// call this bulk renderer; only explicit row selection places a visible marker.
function renderDataConnectionMarkers(rows) {
  if (!cesiumViewer || !window.Cesium) return;
  if (!dataConnectionDataSource) {
    dataConnectionDataSource = new Cesium.CustomDataSource("dataConnectionDataSource");
    cesiumViewer.dataSources.add(dataConnectionDataSource);
  }
  const activeMarkerIds = new Set();
  rows.forEach((row) => {
    const coordinates = row.coordinates || (row.latitude !== null && row.latitude !== undefined && row.longitude !== null && row.longitude !== undefined ? { latitude: row.latitude, longitude: row.longitude } : null);
    if (!coordinates) return;
    const markerId = row.id || `${row.provider}|${row.dataset || row.event_id}|${coordinates.latitude}|${coordinates.longitude}`;
    const entity = upsertGeographicEntity({
      collection: dataConnectionDataSource.entities, layerId: "data-connection", markerId, canonicalRegionId: "global", coordinates,
      type: row.record_type === "event" ? "event-point" : "transport-point", metadata: row,
      entityOptions: { name: row.event_name || row.route || row.station || row.provider, point: { pixelSize: 8, color: row.record_type === "event" ? Cesium.Color.ORANGE : Cesium.Color.CYAN, outlineColor: Cesium.Color.WHITE, outlineWidth: 1, heightReference: Cesium.HeightReference.NONE } },
    });
    if (entity) activeMarkerIds.add(markerId);
  });
  geographicMarkers.reconcileLayer("data-connection", activeMarkerIds);
  dataConnectionDataSource.show = activeCelestialTargetId === "earth" && earthRenderContextActive;
}

function createTransportObservationRow(row, mode) {
  const item = document.createElement("article"); item.className = "population-event-row";
  const position = row.coordinates ? `${Number(row.coordinates.latitude).toFixed(4)}, ${Number(row.coordinates.longitude).toFixed(4)}` : "NO PROVIDER COORDINATES";
  const identity = mode === "aviation" ? row.callsign || row.hex : row.vessel_name || row.mmsi;
  const secondaryIdentity = mode === "aviation" ? `HEX ${row.hex || "UNKNOWN"}` : `MMSI ${row.mmsi || "UNKNOWN"}`;
  const observed = mode === "aviation"
    ? [`Altitude ${row.altitude ?? "UNKNOWN"} ${row.altitude_unit || ""}`, `Speed ${row.ground_speed ?? "UNKNOWN"} ${row.ground_speed_unit || ""}`, `Track ${row.track ?? "UNKNOWN"}°`, `Latency ${row.latency_seconds ?? "UNKNOWN"} s`].join(" · ")
    : [`SOG ${row.speed_over_ground ?? "UNKNOWN"} ${row.speed_over_ground_unit || ""}`, `COG ${row.course_over_ground ?? "UNKNOWN"}°`, `Heading ${row.true_heading ?? "UNKNOWN"}°`, `Nav ${row.navigational_status ?? "UNKNOWN"}`].join(" · ");
  const providerNote = mode === "aviation" ? `${row.provider} · ${row.coverage_region || "multi-region sample"}` : `${row.provider} · periodic WebSocket snapshot`;
  item.append(
    createPopulationField("TIME / POSITION", formatPcsTime(row.timestamp), position),
    createPopulationField(mode === "aviation" ? "AIRCRAFT" : "VESSEL", identity || "UNKNOWN", secondaryIdentity),
    createPopulationField("OBSERVED STATE", observed),
    createPopulationField("PROVIDER", providerNote, row.source || ""),
    createPopulationField("STATUS", row.quality || row.snapshot_semantics || "PROVIDER DATA", row.destination ? `Provider destination: ${row.destination}` : "No destination inference"),
  );
  return item;
}

function renderTransportObservationLists(aviation, maritime) {
  const aircraft = Array.isArray(aviation?.data) ? aviation.data : [];
  const vessels = Array.isArray(maritime?.data) ? maritime.data : [];
  updateText(selectors.aviationCount, `${aviation?.aircraft_count ?? aircraft.length} AIRCRAFT · ${aviation?.status || "UNAVAILABLE"}`);
  updateText(selectors.maritimeCount, `${maritime?.vessel_count ?? vessels.length} VESSELS · ${maritime?.status || "UNAVAILABLE"}`);
  selectors.aviationList?.replaceChildren(...(aircraft.length ? aircraft.slice(0, 40).map((row) => createTransportObservationRow(row, "aviation")) : [Object.assign(document.createElement("p"), { className: "feed-empty-state", textContent: aviation?.error || "DATA PENDING" })]));
  selectors.maritimeList?.replaceChildren(...(vessels.length ? vessels.slice(0, 40).map((row) => createTransportObservationRow(row, "maritime")) : [Object.assign(document.createElement("p"), { className: "feed-empty-state", textContent: maritime?.error || "DATA PENDING" })]));
}

function replaceTransportPrimitiveCollection(existing, rows, options) {
  if (!cesiumViewer || !window.Cesium) return existing;
  if (existing) cesiumViewer.scene.primitives.remove(existing);
  const collection = new Cesium.PointPrimitiveCollection();
  rows.forEach((row) => {
    const latitude = Number(row.coordinates?.latitude ?? row.latitude); const longitude = Number(row.coordinates?.longitude ?? row.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return;
    collection.add({
      position: Cesium.Cartesian3.fromDegrees(longitude, latitude), color: options.color, pixelSize: options.pixelSize,
      outlineColor: Cesium.Color.BLACK.withAlpha(0.6), outlineWidth: 1,
      scaleByDistance: new Cesium.NearFarScalar(5.0e5, 1.25, 2.5e7, 0.45),
      distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3.0e7),
      id: { layerId: options.layerId, type: options.type, record: row },
    });
  });
  collection.show = activeCelestialTargetId === "earth" && earthRenderContextActive;
  cesiumViewer.scene.primitives.add(collection);
  return collection;
}

function renderGlobalTransportPrimitives(aviation, maritime) {
  if (!cesiumViewer || !window.Cesium) return;
  latestAviationSnapshot = aviation;
  latestMaritimeSnapshot = maritime;
  if (maritimePrimitiveCollection) cesiumViewer.scene.primitives.remove(maritimePrimitiveCollection);
  maritimePrimitiveCollection = null;
}

function initializePopulationEventFeed() {
  selectors.populationFilters.forEach((button) => button.addEventListener("click", () => {
    selectors.populationFilters.forEach((candidate) => {
      const active = candidate === button;
      candidate.classList.toggle("is-active", active);
      candidate.setAttribute("aria-pressed", String(active));
    });
    applyPopulationEventView();
  }));
  [selectors.populationRegionFilter, selectors.populationTimeFilter, selectors.populationSourceFilter, selectors.populationEventTypeFilter, selectors.populationScaleFilter].forEach((select) => select?.addEventListener("change", applyPopulationEventView));
}

function evidenceParameters() {
  const parameters = new URLSearchParams();
  if (selectors.evidenceRegion?.value) parameters.set("region", selectors.evidenceRegion.value);
  if (selectors.evidenceEventType?.value) parameters.set("event_type", selectors.evidenceEventType.value);
  if (selectors.evidenceEvent?.value) parameters.set("event_id", selectors.evidenceEvent.value);
  if (selectors.evidencePrimaryRegion?.value) parameters.set("primary_region", selectors.evidencePrimaryRegion.value);
  if (selectors.evidenceComparisonRegion?.value) parameters.set("comparison_region", selectors.evidenceComparisonRegion.value);
  if (selectors.evidenceWindowStart?.value) parameters.set("window_start", selectors.evidenceWindowStart.value);
  if (selectors.evidenceWindowEnd?.value) parameters.set("window_end", selectors.evidenceWindowEnd.value);
  if (selectors.evidenceBaselineStart?.value) parameters.set("baseline_start", selectors.evidenceBaselineStart.value);
  if (selectors.evidenceBaselineEnd?.value) parameters.set("baseline_end", selectors.evidenceBaselineEnd.value);
  String(selectors.evidenceVariables?.value || "").split(",").map((value) => value.trim()).filter(Boolean).forEach((value) => parameters.append("variable", value));
  return parameters;
}

// Two different things must not read the same way. An event at 10.9S 165.6E in
// the Solomon Islands is located precisely; it simply falls outside all 21
// rectangles, most of which are in Asia. Calling that "unplaced" -- the word
// for an event with no coordinates and no national feed -- would report a
// known position as a missing one. A third of the global events are in this
// state, so it shows the point instead.
let evidenceRegionNames = new Map();

function evidencePlacementLabel(placement) {
  if (!placement) return t("unplaced_region");
  const named = (id) => evidenceRegionNames.get(id) || id;
  if (placement.primary_region) return named(placement.primary_region);
  if (placement.basis === "SOURCE_COUNTRY") return placement.regions.length ? named(placement.regions[0]) : t("unplaced_region");
  if (placement.latitude !== null && placement.longitude !== null) {
    const lat = `${Math.abs(placement.latitude).toFixed(1)}°${placement.latitude < 0 ? "S" : "N"}`;
    const lon = `${Math.abs(placement.longitude).toFixed(1)}°${placement.longitude < 0 ? "W" : "E"}`;
    return `${lat} ${lon}`;
  }
  return t("unplaced_region");
}

// A region option is a rectangle, not a claim: the label carries its own
// bounds so a reader can see what "Taiwan" or "Amazon Basin" actually selects.
function evidenceRegionOption(region) {
  const option = document.createElement("option");
  option.value = region.id;
  option.textContent = region.bounds
    ? `${region.name} · ${region.bounds[0]}…${region.bounds[2]}°N ${region.bounds[1]}…${region.bounds[3]}°E`
    : region.name;
  option.title = region.group;
  return option;
}

function fillEvidenceRegionSelect(select, regions, keepFirstOption) {
  if (!select) return;
  const chosen = select.value;
  const head = keepFirstOption && select.options.length ? [select.options[0]] : [];
  select.replaceChildren(...head, ...regions.map(evidenceRegionOption));
  if ([...select.options].some((option) => option.value === chosen)) select.value = chosen;
}

// A gridded variable is read at the event's point for each day of the window,
// so what it cannot answer has to be as legible as what it can: a gauge-based
// product has no value over the ocean, and a day outside the retained range
// was never ingested. Neither is reported as zero rainfall.
function describeGriddedVariables(variables) {
  if (!Array.isArray(variables) || !variables.length) return pcsStatusLabel("insufficient_data");
  return variables.map((item) => {
    const units = item.units ? ` ${item.units}` : "";
    if (item.status === "OBSERVED") {
      const total = item.window_total?.value !== null && item.window_total?.value !== undefined
        ? `${t("window_total")} ${item.window_total.value}${units} (${item.window_total.days} ${t("days")})`
        : `${t("window_total")} ${pcsStatusLabel("insufficient_data")}`;
      const daily = item.series.map((entry) => `${entry.date_utc.slice(5)} ${entry.value ?? "—"}`).join(", ");
      return `${item.variable}: ${total} · ${daily}`;
    }
    const reason = { NOT_COVERED: t("not_covered"), NOT_RETAINED: t("not_retained"),
      NOT_APPLICABLE: t("no_event_coordinates"), UNAVAILABLE: pcsStatusLabel("unavailable") }[item.status] || item.status;
    return `${item.variable}: ${reason}`;
  }).join("; ");
}

function renderEvidenceExplorer(payload) {
  if (!selectors.evidenceResults) return;
  const regions = payload.regions || [];
  if (regions.length) {
    evidenceRegionNames = new Map(regions.map((region) => [region.id, region.name]));
    fillEvidenceRegionSelect(selectors.evidenceRegion, regions, true);
    fillEvidenceRegionSelect(selectors.evidencePrimaryRegion, regions, true);
    fillEvidenceRegionSelect(selectors.evidenceComparisonRegion, regions, true);
  }
  if (selectors.evidenceEventType && payload.event_types) {
    const chosen = selectors.evidenceEventType.value;
    const head = selectors.evidenceEventType.options.length ? [selectors.evidenceEventType.options[0]] : [];
    selectors.evidenceEventType.replaceChildren(...head, ...payload.event_types.map((type) => {
      const option = document.createElement("option"); option.value = type; option.textContent = type; return option;
    }));
    if ([...selectors.evidenceEventType.options].some((option) => option.value === chosen)) selectors.evidenceEventType.value = chosen;
  }
  // The list is rebuilt on every query: it is the answer to the current region
  // and type, not a one-time population.
  if (selectors.evidenceEvent) {
    const chosen = selectors.evidenceEvent.value;
    selectors.evidenceEvent.replaceChildren(...(payload.events || []).map((event) => {
      const option = document.createElement("option");
      option.value = event.id;
      option.textContent = `${event.title} · ${evidencePlacementLabel(event.placement)}`;
      option.title = `${event.source_name || ""} · ${event.placement?.basis || ""}`;
      return option;
    }));
    if ([...selectors.evidenceEvent.options].some((option) => option.value === chosen)) selectors.evidenceEvent.value = chosen;
  }
  if (selectors.evidenceCoverage) {
    const coverage = payload.coverage;
    updateText(selectors.evidenceCoverage, coverage
      ? `${coverage.events} ${t("events_shown")} · ${t("placed_by_coordinates")} ${coverage.placed_by_coordinates} · ${t("placed_by_source_country")} ${coverage.placed_by_source_country} · ${t("unplaced")} ${coverage.unplaced}`
      : "");
  }
  if (!payload.selection) { updateText(selectors.evidenceCausalStatus, "NOT_ESTABLISHED"); return; }
  timelineFrames = payload.timeline_frames || []; timelineFrameIndex = 0;
  const grid = document.createElement("dl"); grid.className = "evidence-grid";
  grid.append(
    createDefinitionRow(t("observed_variables"), (payload.observed_variables || []).map((item) => `${item.provider}: ${item.dataset}`).join("; ") || pcsStatusLabel("unavailable")),
    createDefinitionRow(t("gridded_variables"), describeGriddedVariables(payload.gridded_variables)),
    createDefinitionRow(t("calculated_variables"), (payload.calculated_variables || []).map((item) => `${item.variable}: ${item.anomaly}`).join("; ") || pcsStatusLabel("insufficient_data")),
    createDefinitionRow(t("missing_variables"), (payload.missing_variables || []).map((item) => item.variable || item).join(", ") || t("none")),
    createDefinitionRow(t("anomalies"), (payload.anomalies || []).length ? JSON.stringify(payload.anomalies) : pcsStatusLabel("insufficient_data")),
    createDefinitionRow(t("temporal_correlation"), `${payload.temporal_correlation?.status}: ${payload.temporal_correlation?.value ?? "—"}`),
    createDefinitionRow(t("spatial_overlap"), `${payload.spatial_overlap?.status}: ${payload.spatial_overlap?.value ?? "—"}`),
    createDefinitionRow(t("lead_time"), `${payload.lead_time?.status || "INSUFFICIENT_DATA"}: ${payload.lead_time?.value ?? "—"}`),
    createDefinitionRow(t("uncertainty"), `${payload.uncertainty?.status || "INSUFFICIENT_DATA"}: ${payload.uncertainty?.value ?? "—"}`),
    createDefinitionRow(t("data_completeness"), payload.data_completeness?.value === null || payload.data_completeness?.value === undefined ? pcsStatusLabel("insufficient_data") : `${(payload.data_completeness.value * 100).toFixed(1)}% (${payload.data_completeness.status})`),
    createDefinitionRow(t("inferred_relationships"), (payload.inferred_relationships || []).length ? JSON.stringify(payload.inferred_relationships) : t("none")),
    createDefinitionRow(t("source_list"), (payload.source_list || []).map((item) => `${item.provider}: ${item.dataset}`).join("; ") || pcsStatusLabel("unavailable")),
    createDefinitionRow(t("validation_state"), payload.validation_state),
  );
  selectors.evidenceResults.replaceChildren(grid);
  if (payload.evidence_ledger_url) {
    const link = document.createElement("a"); link.href = "#pcs-evidence-ledger"; link.textContent = t("evidence_ledger_link"); selectors.evidenceResults.append(link);
  }
  updateText(selectors.evidenceCausalStatus, payload.causal_status || "NOT_ESTABLISHED");
}

async function loadEvidenceExplorer(withSelection = false) {
  const query = withSelection ? `?${evidenceParameters()}` : "";
  const response = await fetch(`${WEATHER_PROXY_BASE}/api/evidence-explorer${query}`, { cache: "no-store" });
  if (!response.ok) throw new Error("evidence_explorer_unavailable");
  renderEvidenceExplorer(await response.json());
}

function initializeEvidenceExplorer() {
  selectors.evidenceExplorerForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    void runSafeAsync("Evidence Explorer query", () => loadEvidenceExplorer(true));
  });
  // Region and type decide which events exist, so the list has to be refetched
  // when either changes -- otherwise the dropdown keeps offering events from a
  // region the reader has navigated away from.
  const refilter = () => {
    if (selectors.evidenceEvent) selectors.evidenceEvent.value = "";
    void runSafeAsync("Evidence Explorer region filter", () => loadEvidenceExplorer(true));
  };
  selectors.evidenceRegion?.addEventListener("change", refilter);
  selectors.evidenceEventType?.addEventListener("change", refilter);
}

async function loadLayerCapabilitySnapshot() {
  if (pcsSystemMode !== "LIVE") return { ok: false, skipped: true, reason: "LIVE_LAYER_REFRESH_DISABLED_IN_HISTORICAL_MODE" };
  try {
    const response = await fetch(`${WEATHER_PROXY_BASE}/api/layers`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Layer capability endpoint returned HTTP ${response.status}`);
    const payload = await response.json();
    renderPcsLayers(payload);
    latestLayerSnapshotSucceededAt = payload.generated_at || new Date().toISOString();
    latestLayerSnapshotFailed = false;
    refreshAnimationStatus();
    return { ok: true, payload };
  } catch (error) {
    latestLayerSnapshotFailed = true;
    refreshAnimationStatus();
    updateText(selectors.layerControlMessage, `Layer capability audit unavailable: ${error?.message || "request failed"}`);
    return { ok: false, error: error?.message || "Layer capability request failed" };
  }
}

function initializeLayerSnapshotRuntime() {
  if (layerSnapshotTimer) clearInterval(layerSnapshotTimer);
  layerSnapshotTimer = setInterval(() => { void loadLayerCapabilitySnapshot(); }, LAYER_SNAPSHOT_INTERVAL_MS);
  refreshAnimationStatus();
}

async function loadBatch3LayerStatus() {
  const endpoints = ["climate", "satellite", "ocean", "population-baseline"];
  try {
    const responses = await Promise.all(endpoints.map((endpoint) => fetch(`${WEATHER_PROXY_BASE}/api/${endpoint}`)));
    const payloads = await Promise.all(responses.map((response) => response.ok ? response.json() : null));
    const [climate, satellite, ocean, population] = payloads;
    updateText(selectors.copernicusLayerStatus,
      `ERA5 REANALYSIS ${climate?.status || "UNAVAILABLE"} · SENTINEL ${satellite?.status || "UNAVAILABLE"} · OCEAN ${ocean?.status || "UNAVAILABLE"} · POPULATION BASELINE ${population?.status || "UNAVAILABLE"}`);
    const sentinelReady = satellite?.status === "LIVE";
    ["sentinel-true-color", "sentinel-ndvi", "sentinel-no2"].forEach((id) => {
      const control = earthLayerControl(id); if (control) control.disabled = !sentinelReady;
    });
    ["marine-sst", "marine-sea-level"].forEach((id) => {
      const marineReady = ocean?.datasets?.some((dataset) => dataset.id === id && dataset.wmts && dataset.valid_time);
      const marineControl = earthLayerControl(id); if (marineControl) marineControl.disabled = !marineReady;
    });
    const populationReady = population?.status === "LIVE" && population?.artifact_status === "PASS" && population?.renderer_status === "PASS" && population?.mock_count === 0;
    const populationControl = earthLayerControl("population-baseline");
    if (populationControl) populationControl.disabled = !populationReady;
    return { climate, satellite, ocean, population };
  } catch (error) {
    updateText(selectors.copernicusLayerStatus, `COPERNICUS / WORLDPOP METADATA UNAVAILABLE · ${error?.message || "request failed"}`);
    return null;
  }
}

// Each panel's fetch is independent: one endpoint failing (a D1-quota 500,
// a transient network error) must not blank out every other panel that
// fetched fine. Previously this was one Promise.all with a single
// every(response.ok) gate, so e.g. a failing /api/events silently wiped out
// Mass Gathering, Aviation, and Maritime too, even though those endpoints
// had returned real data.
// Returning null for every non-OK response is what let a storage outage be
// rendered as "no records": the error body -- which says exactly why the read
// failed -- was discarded, and downstream a null was indistinguishable from an
// empty result. The body is now always parsed, so a caller can tell
// "read succeeded, nothing there" from "could not read".
async function fetchPcsJson(path) {
  try {
    const response = await fetch(`${WEATHER_PROXY_BASE}${path}`);
    const body = await response.json().catch(() => null);
    if (response.ok) return body;
    if (body && typeof body === "object") {
      // The backend already classified this failure; carry it through intact.
      return { ...body, http_status: response.status, status: body.status || "FETCH_ERROR" };
    }
    return { status: "FETCH_ERROR", http_status: response.status, records_read: false, empty_result_asserted: false,
      reason: `The PCS API returned HTTP ${response.status} with no diagnostic body.` };
  } catch (error) {
    // Network-level failure: we never reached the API, so we know nothing
    // about the data.
    return { status: "FETCH_ERROR", http_status: null, records_read: false, empty_result_asserted: false,
      reason: error?.message || "The PCS API could not be reached." };
  }
}

// The single question every panel must ask before writing an "empty" message.
// A payload may only be described as empty if the backend actually read the
// store; anything else is a failure to observe, not an observation of absence.
const PCS_FAILURE_STATUSES = ["BLOCKED_BY_INFRASTRUCTURE", "QUERY_ERROR", "FETCH_ERROR"];
const PCS_DEGRADED_STATUSES = ["DEGRADED", "STALE_FALLBACK"];

function pcsReadFailed(payload) {
  return !payload || PCS_FAILURE_STATUSES.includes(payload.status);
}

function pcsReadDegraded(payload) {
  return Boolean(payload) && PCS_DEGRADED_STATUSES.includes(payload.status);
}

// Names a timestamp for what it is. An event time is not an observation time
// is not an ingestion time, and only some of them say anything about how
// recent the data is -- an event time may legitimately be in the future.
const PCS_TIME_SEMANTICS_LABEL = {
  EVENT_TIME: "latest event time",
  OBSERVATION_TIME: "latest observation time",
  PROVIDER_PUBLISHED_AT: "latest source publication",
  EVIDENCE_ISSUED_AT: "latest evidence issued",
  INGESTED_AT: "latest ingested",
  SNAPSHOT_CAPTURED_AT: "snapshot captured",
};

function pcsTimeSemanticsLabel(semantics) {
  return PCS_TIME_SEMANTICS_LABEL[semantics] || "latest record timestamp";
}

// Headline + explanation for a panel that cannot show current data. Never
// phrased as an absence of records.
function pcsUnavailableNotice(payload, resourceLabel) {
  if (pcsReadDegraded(payload)) {
    const known = payload.last_known || {};
    const captured = known.captured_at ? formatTimestamp(known.captured_at) : "an earlier read";
    return {
      heading: payload.status === "STALE_FALLBACK" ? "STALE — LAST KNOWN DATA" : "DEGRADED — LAST KNOWN DATA",
      body: `Could not read ${resourceLabel} (${payload.reason || "reason not reported"}). `
        + `Showing the last successful read from ${captured}`
        + (known.record_count !== null && known.record_count !== undefined ? `, ${known.record_count} record(s)` : "")
        // How recent the DATA is comes from when we ingested it, never from a
        // record's own timestamp.
        + (known.latest_ingested_at ? `, newest ingested ${formatTimestamp(known.latest_ingested_at)}` : "")
        // The newest record timestamp is reported under the name of whatever
        // it actually is. For the event feed that is an event time, which is
        // routinely in the future (an advisory's onset), so calling it "most
        // recent" would misdescribe both the value and the feed's freshness.
        + (known.latest_record_at ? `, ${pcsTimeSemanticsLabel(known.latest_record_semantics)} ${formatTimestamp(known.latest_record_at)}` : "")
        + `. Source: ${payload.storage || "unknown"}.`,
    };
  }
  const status = payload?.status || "FETCH_ERROR";
  return {
    heading: status === "BLOCKED_BY_INFRASTRUCTURE" ? "BLOCKED BY INFRASTRUCTURE"
      : status === "QUERY_ERROR" ? "QUERY ERROR" : "READ FAILED",
    // Deliberately says what we do and do not know. This is the sentence that
    // replaces "The PCS event endpoint returned no records."
    body: `${payload?.reason || "The read failed."} `
      + `This is a failure to read ${payload?.storage || resourceLabel}, not a statement that there are none.`,
  };
}

async function loadPcsEvidencePanels() {
  updateText(selectors.pcsApiStatus, t("loading"));
  const [readiness, eventList, ledger, gatherings, mobility, aviation, maritime, brief, system] = await Promise.all([
    fetchPcsJson("/api/domain-readiness"),
    fetchPcsJson("/api/events?limit=20"),
    fetchPcsJson("/api/evidence-ledger"),
    fetchPcsJson("/api/mass-gatherings"),
    fetchPcsJson("/api/human-mobility"),
    fetchPcsJson("/api/aviation"),
    fetchPcsJson("/api/maritime"),
    fetchPcsJson("/api/daily-brief"),
    fetchPcsJson("/api/system-status"),
  ]);

  if (!pcsReadFailed(readiness)) renderDomainReadiness(readiness);
  if (!pcsReadFailed(system)) { renderPcsLayers({ generated_at: system.generated_at, layers: system.observation?.variables || [] }); renderSystemStatus(system); }

  // Events. A failed read still renders the panel, but as a read failure --
  // the events themselves are only fetched in detail when we actually got a list.
  const eventsFailed = pcsReadFailed(eventList);
  const eventDetails = eventsFailed ? [] : await Promise.all((eventList.events || []).map(async (event) => {
    const response = await fetch(`${WEATHER_PROXY_BASE}/api/events/${encodeURIComponent(event.id)}`);
    return response.ok ? response.json() : event;
  }));
  renderEventStream(eventDetails, eventList);

  // Daily brief. "Could not produce a brief" and "there is nothing to brief"
  // are different statements and must not share a message.
  if (pcsReadFailed(brief)) {
    const notice = pcsUnavailableNotice(brief, "the daily brief");
    selectors.dailyBriefList?.replaceChildren(Object.assign(document.createElement("p"), {
      className: "feed-empty-state", textContent: notice.body,
    }));
    selectors.moreIntelligenceList?.replaceChildren();
    updateText(selectors.dailyBriefCount, "UNAVAILABLE");
    updateText(selectors.dailyBriefStatus, notice.heading);
  } else {
    renderDailyBriefPayload(brief, eventDetails);
    if (pcsReadDegraded(brief)) {
      const notice = pcsUnavailableNotice(brief, "the daily brief");
      updateText(selectors.dailyBriefStatus, notice.heading);
      if (selectors.dailyBriefStatus) selectors.dailyBriefStatus.title = notice.body;
    }
  }

  renderEvidenceLedger(pcsReadFailed(ledger) ? [] : (ledger.entries || []), ledger);

  // fetchPcsJson now returns a failure envelope rather than null, so a bare
  // truthiness check would treat "the read failed" as "here is your data".
  // Every consumer below tests the read state explicitly instead.
  const gatheringsOk = !pcsReadFailed(gatherings);
  const mobilityOk = !pcsReadFailed(mobility);
  if (gatheringsOk || mobilityOk) {
    const dataConnectionRows = [
      ...normalizeTicketmasterRows(gatheringsOk ? (gatherings.data || []) : []),
      ...normalizeMobilityRows(mobilityOk ? (mobility.data || []) : []),
    ];
    renderMassGatherings(dataConnectionRows, gatheringsOk ? gatherings.category_status : undefined);
  } else {
    renderMassGatherings([]);
  }

  // A failure envelope must never become the aviation/maritime snapshot --
  // downstream code reads snapshot.mock_count and friends off these, and an
  // error object would silently answer undefined for all of them.
  const aviationOk = !pcsReadFailed(aviation);
  const maritimeOk = !pcsReadFailed(maritime);
  if (aviationOk) latestAviationSnapshot = aviation;
  if (maritimeOk) latestMaritimeSnapshot = maritime;
  if (aviationOk || maritimeOk) {
    renderTransportObservationLists(aviationOk ? aviation : null, maritimeOk ? maritime : null);
    renderGlobalTransportPrimitives(aviationOk ? aviation : null, maritimeOk ? maritime : null);
  }

  updateText(selectors.pcsApiStatus, pcsReadFailed(readiness)
    ? t("pcs_api_unavailable")
    : `${t("last_update")}: ${formatPcsTime(readiness.generated_at)}`);
  refreshAnimationStatus();
}

window.PCSEarthRenderOwnership = Object.freeze({
  deactivateForDeepSpace: deactivateEarthRenderingForDeepSpace,
  restoreAfterDeepSpace: restoreEarthRenderingAfterDeepSpace,
  isActive: () => earthRenderContextActive,
  debug: () => ({
    owner: "earth",
    active: earthRenderContextActive,
    generation: earthRenderContextGeneration,
    activeCelestialTargetId,
    geographicRenderingEnabled: geographicMarkers.isRenderingEnabled(),
    visitorDataSource: visitorDataSource ? { id: visitorDataSource.name, show: visitorDataSource.show, entities: visitorDataSource.entities.values.length } : null,
    visitorHeatDataSource: visitorHeatDataSource ? { id: visitorHeatDataSource.name, show: visitorHeatDataSource.show } : null,
    visitorNetworkDataSource: visitorNetworkDataSource ? { id: visitorNetworkDataSource.name, show: visitorNetworkDataSource.show } : null,
  }),
});

async function initializeApp() {
  // The versioned local release center owns the PCS Updates panel.
  runSafe("regional mode initialization", initializeRegionalMode);
  runSafe("language selector initialization", initializeLanguageSelector);
  await runSafeAsync("language loading", () => setLanguage(getCurrentLanguage()));
  await runSafeAsync("OWID data source initialization", () => window.PCSOWIDDataSource.load({ baseUrl: WEATHER_PROXY_BASE }));
  renderClock();
  await runSafeAsync("Cesium globe initialization", initializeCesiumGlobe);
  runSafe("Earth viewer toolbar initialization", initializeEarthViewerToolbar);
  runSafe("animation status initialization", refreshAnimationStatus);
  runSafe("placeholder selector initialization", initializePlaceholderSelectors);
  runSafe("Daily Brief feed initialization", initializeDailyBriefFeed);
  runSafe("event analysis workspace initialization", initializeEventAnalysisWorkspace);
  runSafe("population event feed initialization", initializePopulationEventFeed);
  runSafe("framework controls initialization", initializeFrameworkControls);
  runSafe("layer controls initialization", initializeLayerControls);
  runSafe("Evidence Explorer initialization", initializeEvidenceExplorer);
  runSafe("weather layer initialization", initializeWeatherLayers);
  runSafe("historical reconstruction initialization", initializeHistoricalMode);
  runSafe("layer snapshot runtime initialization", initializeLayerSnapshotRuntime);
  await loadLayerCapabilitySnapshot();
  await runSafeAsync("Copernicus and WorldPop layer status initialization", loadBatch3LayerStatus);
  await runSafeAsync("visitor network initialization", initializeVisitorNetwork);
  await runSafeAsync("PCS evidence panels initialization", loadPcsEvidencePanels);
  await runSafeAsync("Evidence Explorer event loading", () => loadEvidenceExplorer(false));
  runSafe("build timestamp rendering", renderBuildTimestamp);
  await runSafeAsync("PCS evidence panels translation refresh", loadPcsEvidencePanels);
  await runSafeAsync("dashboard data loading", () => loadLatestState());
}

window.addEventListener("error", (event) => {
  // Chromium reports this benign ResizeObserver delivery condition as a global
  // error even though the observer retries on the next frame. Do not mislabel
  // it as a PCS runtime failure in acceptance telemetry.
  if (/ResizeObserver loop (?:limit exceeded|completed with undelivered notifications)/i.test(String(event.message || event.error?.message || ""))) return;
  reportStartupError("runtime error", event.error ?? new Error(String(event.message)));
});
window.addEventListener("unhandledrejection", (event) => {
  reportStartupError("unhandled promise rejection", event.reason ?? new Error("Unknown rejection"));
});

initializeApp().catch((error) => {
  reportStartupError("app initialization", error);
});
window.addEventListener("resize", () => {
  if (cesiumViewer) {
    runSafe("Cesium resize", () => cesiumViewer.resize());
  }
});
setInterval(() => runSafe("clock rendering", renderClock), 1000);
setInterval(() => {
  if (pcsSystemMode === "LIVE") void runSafeAsync("auto dashboard refresh", () => loadLatestState());
}, REFRESH_INTERVAL_MS);
setInterval(() => {
  if (activeCelestialTargetId === "moon") {
    void runSafeAsync("Moon ephemeris and lighting refresh", () => loadMoonObservation());
  }
}, MOON_LIGHTING_REFRESH_INTERVAL_MS);
setInterval(() => {
  if (document.visibilityState === "visible") {
    void pingVisitorPresence();
    void runSafeAsync("visitor stats refresh", refreshVisitorStats);
  }
}, VISITOR_STATS_REFRESH_INTERVAL_MS);
setInterval(() => {
  if (document.visibilityState === "visible") {
    void runSafeAsync("visitor locations refresh", refreshVisitorLocations);
  }
}, VISITOR_LOCATIONS_REFRESH_INTERVAL_MS);
setInterval(() => {
  if (document.visibilityState === "visible") {
    void runSafeAsync("visitor analytics refresh", () => refreshVisitorAnalytics(visitorAnalyticsRange));
  }
}, VISITOR_ANALYTICS_REFRESH_INTERVAL_MS);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") {
    if (pcsSystemMode === "REPLAY" && timelinePlaybackTimer) {
      clearInterval(timelinePlaybackTimer); timelinePlaybackTimer = null;
      setHistoryPlaybackStatus("PAUSED", `${t("pause")} · tab hidden`);
    }
    return;
  }
  void runSafeAsync("visitor visibility stats refresh", refreshVisitorStats);
  void runSafeAsync("visitor visibility locations refresh", refreshVisitorLocations);
  if (Date.now() - latestVisitorAnalyticsAt > VISITOR_ANALYTICS_REFRESH_INTERVAL_MS) {
    void runSafeAsync("visitor visibility analytics refresh", () => refreshVisitorAnalytics(visitorAnalyticsRange));
  }
});
