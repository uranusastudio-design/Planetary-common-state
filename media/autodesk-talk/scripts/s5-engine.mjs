// §5 numbers from the production temporal engine (PCS_OBSERVATORY/deep-space-temporal-state.js),
// run unchanged in a VM context over the cached JPL Horizons DE441 dataset the site loads.
// For each planet, at one epoch: SYNCHRONIZED (geometric state at the common reference epoch) and
// OBSERVED from Earth (state at the retarded emission time of light arriving at that epoch).
// Usage: node scripts/s5-engine.mjs 2026-10-13T00:00:00Z
import {readFileSync, writeFileSync} from 'node:fs';
import vm from 'node:vm';
const OBS = new URL('../../../PCS_OBSERVATORY/', import.meta.url);
const epoch = process.argv[2] ?? '2026-10-13T00:00:00Z';
const ctx = {console}; vm.createContext(ctx); vm.runInContext('var window = globalThis;', ctx);
// The page's own load order (index.html), minus rendering and the on-demand loader.
for (const f of ['deep-space-registry.js', 'solar-system-core.js', 'deep-space-ephemeris-cache.js',
  'data/solar-system/normalized/major-bodies-horizons-de441.js', 'data/solar-system/normalized/major-bodies-long-horizon.js',
  'solar-system-long-horizon.js', 'deep-space-ephemeris.js', 'deep-space-temporal-state.js'])
  vm.runInContext(readFileSync(new URL(f, OBS), 'utf8'), ctx, {filename: f});
ctx.PCSDeepSpaceEphemeris.attachDatasets?.();
const T = ctx.PCSDeepSpaceTemporalState;
const sub = (a, b) => a.map((v, i) => v - b[i]); const norm = (a) => Math.hypot(...a);
const angle = (a, b) => Math.acos(Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0) / (norm(a) * norm(b)))) * 180 / Math.PI;
const rows = [];
for (const id of ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune']) {
  const sync = T.derive({mode: 'SYNCHRONIZED', objectId: id, referenceEpoch: epoch});
  const obs = T.derive({mode: 'OBSERVED', objectId: id, observerId: 'earth', arrivalEpoch: epoch});
  if (!sync.available || !obs.available) { rows.push({id, sync: sync.synchronizationStatus, obs: obs.synchronizationStatus}); continue; }
  const earth = obs.observerPositionAu;
  const shiftKm = norm(sub(sync.positionAu, obs.positionAu)) * T.AU_KM;
  rows.push({
    id, lightTravelTimeSeconds: obs.lightTravelTimeSeconds, lightTravelTimeMinutes: obs.lightTravelTimeSeconds / 60,
    sourceEpoch: obs.sourceEpoch, arrivalEpoch: obs.arrivalEpoch,
    distanceFromEarthAu: norm(sub(obs.positionAu, earth)),
    observedVsSynchronizedKm: shiftKm,
    observedVsSynchronizedArcsecFromEarth: angle(sub(obs.positionAu, earth), sub(sync.positionAu, earth)) * 3600,
    synchronizedPositionAu: [...sync.positionAu], observedPositionAu: [...obs.positionAu], earthPositionAu: [...earth],
    frame: sync.frame, timeStandard: sync.timeStandard, source: sync.provenance?.source, solutionId: sync.provenance?.solutionId,
    synchronizedStatus: sync.synchronizationStatus, observedStatus: obs.synchronizationStatus,
  });
}
const out = {engine: 'PCS_OBSERVATORY/deep-space-temporal-state.js', dataset: 'major-bodies-horizons-de441.js', epoch, observer: 'earth',
  c_km_s: T.C_KM_S, au_km: T.AU_KM, computedAt: new Date().toISOString(), rows};
writeFileSync(`data/s5-engine-${epoch.slice(0, 10)}.json`, JSON.stringify(out, null, 2) + '\n');
for (const r of rows) console.log(r.id.padEnd(8), r.lightTravelTimeSeconds?.toFixed(3).padStart(10), 's', (r.lightTravelTimeMinutes?.toFixed(2) ?? '').padStart(7), 'min', r.observedVsSynchronizedKm?.toFixed(0).padStart(9), 'km', r.observedVsSynchronizedArcsecFromEarth?.toFixed(2).padStart(7), '″', r.frame ?? r.sync);
