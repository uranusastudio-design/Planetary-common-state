const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const root = __dirname;
const read = (name) => fs.readFileSync(`${root}/${name}`, "utf8");
const app = read("app.js");
const manager = read("deep-space.js");
const objectCard = read("unified-object-card.js");
const html = read("index.html");

function loadDataRuntime() {
  const window = {};
  const context = vm.createContext({ window, console, Date, Math, Object, RangeError, Number });
  ["deep-space-registry.js", "solar-system-core.js", "data/solar-system/normalized/major-bodies-horizons-de441.js", "deep-space-ephemeris-cache.js", "deep-space-ephemeris.js"].forEach((name) => vm.runInContext(read(name), context));
  return window;
}

test("Deep Space preserves the single existing Cesium Viewer and adds no animation loop", () => {
  assert.equal((app.match(/new Cesium\.Viewer\(/g) || []).length, 1);
  assert.equal((manager.match(/new Cesium\.Viewer\(/g) || []).length, 0);
  assert.match(manager, /wheelZoomFrame=requestAnimationFrame\(/);
  assert.doesNotMatch(manager, /setInterval/);
  assert.match(manager, /new ResizeObserver\(scheduleViewportResize\)/);
  assert.match(manager, /viewportResizeObserver\?\.disconnect\(\)/);
  assert.match(manager, /viewer\.clock\.onTick\.addEventListener/);
  assert.match(manager, /tickRemover\(\)/);
  assert.match(manager, /PCSEarthRenderOwnership\?\.deactivateForDeepSpace/);
  assert.match(manager, /saved\.dataSources=Array\.from\(\{length:viewer\.dataSources\.length\}/);
  assert.match(manager, /PCSEarthRenderOwnership\?\.restoreAfterDeepSpace/);
  assert.match(manager, /viewer\.camera\.setView\(\{destination:saved\.camera\.position/);
});

test("Deep Space initialization does not depend on Earth imagery success", () => {
  assert.ok(app.indexOf("PCSDeepSpaceManager?.initialize") < app.indexOf("await setEarthImageryMode()"));
});

test("Earth-owned marker lifecycle has a mode contract and async generation guards", () => {
  const geographic = read("geographic-markers.js");
  assert.match(app, /earthRenderContextActive/);
  assert.match(app, /earthRenderContextGeneration/);
  assert.match(app, /requestGeneration !== earthRenderContextGeneration/);
  assert.match(app, /activeCelestialTargetId !== "earth" \|\| !earthRenderContextActive/);
  assert.match(app, /window\.PCSEarthRenderOwnership/);
  assert.match(geographic, /renderingEnabled && isPositionVisible/);
  assert.match(geographic, /if \(!renderingEnabled\) entity\.show = false/);
});

test("the Phase 1 registry contains the Sun, eight planets, and exactly eleven satellites", () => {
  const { PCSDeepSpaceRegistry: registry } = loadDataRuntime();
  assert.equal(registry.PLANET_IDS.length, 8);
  assert.equal(registry.SATELLITE_IDS.length, 11);
  assert.deepEqual([...registry.PLANET_IDS], ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]);
  assert.equal(Object.keys(registry.BODY_REGISTRY).length, 20);
  Object.values(registry.BODY_REGISTRY).forEach((body) => {
    assert.ok(body.dataStatus);
    assert.ok(body.coordinateFrame);
    assert.ok(body.ephemerisSource);
    assert.ok(body.visualizationStatus);
  });
});

test("fallback positions solve non-circular inclined Keplerian orbits", () => {
  const runtime = loadDataRuntime();
  const state = runtime.PCSDeepSpaceEphemeris.getFallbackOrbitalState("mars", "2026-08-01T12:00:00Z");
  assert.equal(state.dataStatus, "approximate");
  assert.ok(state.heliocentricDistanceAu > 1.3 && state.heliocentricDistanceAu < 1.7);
  assert.notEqual(state.positionAu[2], 0);
  assert.match(state.notice, /not mission-navigation precision/i);
});

test("the legacy single-epoch cache remains evidence while the promoted multi-epoch dataset owns current state", () => {
  const runtime = loadDataRuntime();
  const cached = runtime.PCSDeepSpaceEphemeris.getCachedEphemeris("earth", "2026-08-01T00:00:00Z");
  const coherent = runtime.PCSDeepSpaceEphemeris.getBodyState("earth", "2026-08-01T00:00:00Z");
  const fallback = runtime.PCSDeepSpaceEphemeris.getBodyState("earth", "2026-09-01T00:00:00Z");
  assert.equal(cached.dataStatus, "ephemeris-derived");
  assert.match(cached.source, /JPL Horizons/);
  assert.equal(coherent.dataStatus, "ephemeris-derived");
  assert.match(coherent.solutionId, /pcs-ss02b-horizons-de441/);
  assert.equal(fallback.dataStatus, "ephemeris-derived");
});

test("all planet and satellite orbits expose an explicit precision contract", () => {
  const { PCSDeepSpaceRegistry: registry } = loadDataRuntime();
  for (const id of [...registry.PLANET_IDS, ...registry.SATELLITE_IDS]) {
    const body = registry.BODY_REGISTRY[id];
    assert.equal(body.orbit.objectId, id);
    assert.equal(body.orbit.parentBodyId, body.parentBodyId);
    assert.ok(body.orbit.dataSource);
    assert.ok(body.orbit.epoch);
    assert.ok(body.orbit.coordinateFrame);
    assert.ok(body.orbit.validTimeRange);
    assert.ok(body.orbit.sampleIntervalDays > 0);
    assert.ok(body.orbit.precisionStatus);
    assert.match(body.orbit.renderStatus, /available/);
    assert.ok(body.orbit.fallbackStatus);
    assert.ok(body.orbit.periapsisKm > 0);
    assert.ok(body.orbit.apoapsisKm >= body.orbit.periapsisKm);
    assert.ok(Number.isFinite(body.orbit.inclinationDeg));
  }
});

test("orbit sampling follows the active epoch and keeps satellites parent-relative", () => {
  const runtime = loadDataRuntime();
  const planet = runtime.PCSDeepSpaceEphemeris.sampleOrbit("earth", "2026-08-02T00:00:00Z", {sampleDensity:36});
  const moon = runtime.PCSDeepSpaceEphemeris.sampleOrbit("moon", "2026-08-02T00:00:00Z", {sampleDensity:36});
  assert.equal(planet.length, 37);
  assert.equal(moon.length, 37);
  assert.equal(planet[0].relativeTo, "sun");
  assert.equal(moon[0].relativeTo, "earth");
  assert.ok(planet.every(sample => sample.positionAu.every(Number.isFinite)));
  assert.ok(moon.every(sample => sample.positionAu.every(Number.isFinite)));
  assert.equal(moon[0].dataStatus, "ephemeris-derived");
  assert.match(moon[0].notice, /authoritative vectors/i);
});

test("solar rendering creates solution-bound planet and focused-satellite orbit entities without another renderer", () => {
  for (const token of ["function addOrbit(entry,parentPosition)","satelliteOrbitPoints",'id:`deep-space-orbit-${entry.id}`',"solutionId:solarSolution?.id","positionMode:solarSolution?.positionMode","fallbackStatus:solarSolution?.qualityStatus"]) assert.ok(manager.includes(token), token);
  assert.match(manager, /if\(showOrbits&&satelliteEntity\)addOrbit\(satellite,parentPosition\)/);
  assert.match(manager, /entry\.id===selected\?3:1/);
  assert.doesNotMatch(manager, /else\{renderAll\(\);resetView\(\);\}/);
  assert.doesNotMatch(manager, /new Cesium\.Viewer|setInterval/);
});

test("solid-body LOD overlaps point, intermediate marker, and colored sphere without a visibility gap", () => {
  for (const token of ["function solidBodyLod(entry)","sphereFar:transitionDistance*.45","discNear:transitionDistance*.35","discFar:transitionDistance*4.4","pointNear:transitionDistance*3.6","billboard:{image:bodyDiscImage(entry)","distanceDisplayCondition:new Cesium.DistanceDisplayCondition(lod.pointNear","distanceDisplayCondition:new Cesium.DistanceDisplayCondition(lod.discNear,lod.discFar)","distanceDisplayCondition:new Cesium.DistanceDisplayCondition(0,lod.sphereFar)","physicalRadius:lod.physicalRadius","displayRadius:lod.displayRadius","displayScaleMode:lod.displayScaleMode"]) assert.ok(manager.includes(token),token);
  assert.ok(.35 <= .45 && 3.6 <= 4.4, "sphere/disc and disc/point distance bands must overlap");
  assert.doesNotMatch(manager,/material:Cesium\.Color\.WHITE[,}]/);
});

test("Solar System overview camera frames the rendered registry instead of aiming away from it", () => {
  assert.match(manager,/function solarOverviewCenter\(\)/);
  assert.match(manager,/direction=Cesium\.Cartesian3\.normalize\(Cesium\.Cartesian3\.subtract\(target,destination/);
  assert.doesNotMatch(manager,/destination:new Cesium\.Cartesian3\(0,0,height\)[\s\S]{0,160}pitch:kind/);
});

test("Solar object focus uses the rendered camera flight pipeline", () => {
  const solarFocus = manager.match(/if\(scaleContext==="solar"\)\{[\s\S]*?return Boolean\(entity\);\}/)?.[0] || "";
  assert.match(solarFocus, /beginFocusHistory\(targetId\)/);
  assert.match(solarFocus, /viewportAdjustedCamera\(position,baseDestination,fit\.usable\)/);
  assert.match(solarFocus, /startCameraFlight\(\{destination:adjusted\.destination/);
  assert.match(solarFocus, /\{kind:"focus",targetId,historyId:history\?\.id\}/);
  assert.doesNotMatch(solarFocus, /viewer\.flyTo\(/);
});

test("Phase 2/3 catalogs, Phase 4A galaxy groups, and SS-02C–E small bodies share one manager", () => {
  assert.match(manager, /PCSNearbyStars/);
  assert.match(manager, /PCSMilkyWay/);
  assert.match(manager, /PCSLocalGroup/);
  assert.match(manager, /scaleContext="solar"/);
  assert.match(manager, /PCSGalaxyGroups/);
  assert.match(manager, /PCSPhase4Coordinates/);
  assert.match(manager, /function enterGalaxyGroups\(/);
  assert.match(manager, /function searchPhase4\(/);
  assert.match(manager, /smallBodyProvider=Object\.freeze\(\{status:"catalog-derived",getObjects:\(\)=>Promise\.resolve\(\[\.\.\.SmallBodies\.dataset\.mainBelt\.records,\.\.\.TNO\.dataset\.records,\.\.\.Comets\.dataset\.records\]\)/);
  assert.doesNotMatch(manager, /Math\.random/);
  assert.doesNotMatch(manager, /new Cesium\.Viewer|new Worker/);
});

test("Titania assets and metadata are not implemented or rewritten by Deep Space", () => {
  assert.doesNotMatch(manager, /titania-global-1440\.jpg|mission-imagery-registry/);
  assert.match(objectCard, /Known issue: mission texture has incomplete lower-hemisphere coverage/);
});

test("overlay is keyboard-modal, mobile-safe, and uses the existing language state", () => {
  assert.match(manager, /role="dialog" aria-modal="true"/);
  assert.match(manager, /event\.key==="Escape"/);
  assert.match(manager, /pcs:languagechange/);
  assert.match(manager, /global\.PCSI18n\?\.getLanguage/);
  assert.match(html, /deep-space\.css/);
});

test("Phase 3 interface vocabulary is complete in all four existing languages", () => {
  const phase3Copy = manager.match(/const PHASE3_COPY=Object\.freeze\(\{([\s\S]*?)\n  \}\);/)?.[1] || "";
  for (const key of ["milkyWay","galacticCenter","sagittarius","galacticDisk","galacticBar","spiralArms","magellanic","localGroup","catalogObservation","observationReconstruction","representative","uncertainty","reduced","retry","returnNearby","phase4"]) {
    assert.equal((phase3Copy.match(new RegExp(`${key}:`, "g")) || []).length, 4, `${key} must exist in four Phase 3 dictionaries`);
  }
  assert.match(manager, /data-ds-return-nearby/);
  assert.doesNotMatch(manager, /distanceKpc\?\?0/);
});

test("Milky Way scientific-scale controls and epistemic labels use the existing four-language runtime",()=>{
  const copy=manager.match(/const MILKY_WAY_COPY=Object\.freeze\(\{([\s\S]*?)\n  \}\);/)?.[1]||"";
  for(const key of ["milkyWay","galacticCenter","sgr","galacticPlane","local","orion","spiral","disk","bulge","stellarHalo","lmc","smc","representative","observationDerived","modelDerived","catalogStar","distanceUncertainty","modelEvolution","dynamicalReconstruction","observationEpoch","playEvolution","pauseEvolution","notExactFuture","modelRate","myr"]){
    assert.equal((copy.match(new RegExp(`${key}:`,"g"))||[]).length,4,`${key} must exist in four Milky Way dictionaries`);
  }
  for(const token of ["data-ds-fit-milky-way","data-ds-focus-sun","data-ds-focus-galactic-center","data-ds-focus-local-arm","data-ds-fit-magellanic","data-ds-mw-view=\"face-on\"","data-ds-mw-view=\"edge-on\"","data-ds-galactic-plane"])assert.ok(manager.includes(token),token);
  assert.match(manager,/searchPhase3\(term\)[\s\S]*scaleContext===\"milky-way\"[\s\S]*focusSelectedObject\(\)/);
});

test("Milky Way model evolution uses the one Deep Space clock and fixed scientific presets",()=>{
  assert.match(manager,/CosmicTime\.PRESETS\.map\(value=>`<button type="button" data-ds-mw-time-preset=/);
  assert.match(manager,/new CosmicTime\.CosmicTimeState\(\)/);
  assert.match(manager,/cosmicTime\.subscribe\(applyMilkyWayModelTime\)/);
  assert.match(manager,/function onTick\(\)[\s\S]*scaleContext==="milky-way"[\s\S]*cosmicTime\?\.tick/);
  assert.match(manager,/milkyWayLayer\.setModelTime\(snapshot\.offsetMyr\)/);
  assert.match(manager,/dynamicsContract:loaded\.dynamicsContract/);
  assert.match(manager,/ObjectCard\.withMotion/);
  assert.doesNotMatch(manager,/Exact Future|Guaranteed Prediction|rotate\(milkyWayRoot\)/);
});

test("Milky Way navigation extends the shared camera and camera-history systems",()=>{
  assert.match(manager,/function setMilkyWayCamera\(/);
  assert.match(manager,/function setMilkyWayCamera\([\s\S]*?viewer\.resize\(\)/);
  assert.match(manager,/CameraScale\.fitDistance\(/);
  assert.match(manager,/CameraScale\.clipPlanes\(/);
  assert.match(manager,/beginFocusHistory\(`milky-way-view:/);
  assert.match(manager,/function usableViewportBounds\(\)/);
  assert.match(manager,/transform:Cesium\.Matrix4\.clone\(viewer\.camera\.transform\)/);
  assert.match(manager,/rightWC:Cesium\.Cartesian3\.clone\(viewer\.camera\.rightWC\)/);
  assert.match(manager,/const snapshot=cameraHistory\.at\(-1\)/);
  assert.match(manager,/if\(cameraHistory\.at\(-1\)\?\.id===snapshot\.id\)cameraHistory\.pop\(\)/);
  assert.doesNotMatch(manager,/\[\"solar\",\"milky-way\"\]\.includes\(scaleContext\)/);
  assert.doesNotMatch(manager,/new Cesium\.Viewer|createElement\(["']canvas/);
});

test("runtime translation rerenders stable scale contexts instead of caching localized Phase 3 titles", () => {
  assert.match(manager, /function renderScaleTitle\(\)/);
  assert.match(manager, /scaleContext==="milky-way"[\s\S]*p3\(\)\.milkyWay/);
  assert.match(manager, /scaleContext==="local-group"[\s\S]*p3\(\)\.localGroup/);
  assert.match(manager, /function translate\(\)[\s\S]*renderScaleTitle\(\)/);
  assert.match(manager, /phase3Search\.placeholder=p3\(\)\.searchLabel/);
});

test("Phase 3 scales use the existing Deep Space state machine and cleanup path", () => {
  assert.match(manager, /let scaleContext="solar"/);
  for (const context of ["nearby", "milky-way", "local-group", "solar"]) assert.ok(manager.includes(`setScaleControls("${context}")`));
  assert.match(manager, /function clearScaleLayers\(\)\{canonicalCatalogLayer\?\.clear\(\);void canonicalCatalogLayer\?\.show\(scaleContext,mode\);nearbyLayer\?\.unload\(\);milkyWayLayer\?\.unload\(\);localGroupLayer\?\.unload\(\)/);
  assert.match(manager, /function close\(\)[\s\S]*milkyWayLayer\?\.dispose\(\)[\s\S]*localGroupLayer\?\.dispose\(\)/);
  assert.doesNotMatch(manager, /new Cesium\.Viewer|createElement\(["']canvas/);
});

test("Phase 4A uses the same state, selection card, language store, and cleanup path",()=>{
  assert.ok(manager.includes('setScaleControls("galaxy-groups")'));
  assert.match(manager,/galaxyGroupsLayer\?\.unload\(\)/);
  assert.match(manager,/galaxyGroupsLayer\?\.dispose\(\)/);
  assert.match(manager,/ObjectCard\.phase4/);
  assert.match(manager,/candidate\.phase4Object/);
  assert.match(manager,/data-ds-return-local-group/);
  const phase4Copy=manager.match(/const PHASE4_COPY=Object\.freeze\(\{([\s\S]*?)\n  \}\);/)?.[1]||"";
  for(const key of ["nearbyGroups","search","searchLabel","catalogObservation","derivedMeasurement","reconstruction","representative","notice","returnLocal"])assert.equal((phase4Copy.match(new RegExp(`${key}:`,"g"))||[]).length,4,`${key} must exist in four Phase 4 dictionaries`);
});
