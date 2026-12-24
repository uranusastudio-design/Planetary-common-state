/** PCS-MVL · Research axis · the checks.
 *
 * Geometry, time t and temperature T, computed. Each check has a control: the same
 * computation with one thing made wrong on purpose. A check counts only when the
 * claim survives AND the control is refused, so a check that could not fail
 * cannot pass.
 *
 * Nothing here proves a Millennium problem or bears on whether one is solved.
 * Every number is computed at the points named, by the engines PCS already has:
 * the geometric-evolution expression context and runner, and the laboratory's
 * own special functions. `cross_check.py` computes the same quantities again
 * without this file.
 */
import { createContext } from '../../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';
import { runExperiment } from '../../pcs-4d-layered-viewer/geometric-evolution/engine.mjs';
import { createSpecialFunctions } from '../special-functions.mjs';
import { checkResult } from '../verification-status.mjs';

export const CHECKS_VERSION = 'pcs-mvl-research-axis-checks-0.1.0';

const ctx = createContext({ precision: 50 });
const D = ctx.D;
const PI = D.acos(-1);
const d = (x) => new D(x);
const num = (x) => (x instanceof D ? x.toNumber() : x);
const worst = (values) => Math.max(...values.map((v) => Math.abs(num(v))));

/* Central differences at 50 digits. h = 1e-12 leaves an error near 1e-24. */
const H = d('1e-12');
const d1 = (f, x) => f(x.plus(H)).minus(f(x.minus(H))).div(H.times(2));
const d2 = (f, x) => f(x.plus(H)).minus(f(x).times(2)).plus(f(x.minus(H))).div(H.times(H));

/* ---------------- geometry, time and temperature themselves ---------------- */

/** The rod the 5D engine draws: length L, ends held at 0, one bump cooling. */
export const rodExperiment = (length) => ({
  schemaVersion: 'pcs-geometric-experiment-v0.1', name: `Cooling rod, length ${length}`, mode: 'PURE_MATHEMATICS', unit: 'u', precision: 50,
  parameters: { L: String(length) },
  objects: [{
    id: 'temperature', type: 'curve', coordinates: ['L*u', 'exp(-(pi/L)^2*t)*sinpi(u)', '0'], domain: ['0', '1'], resolution: 5, unit: 'u', transforms: [],
    layer: { visible: true, opacity: 0.85, color: '#f1a073', width: 1.5, locked: false, order: 0 },
  }],
  time: { start: '0', end: '1', samples: 3, method: 'LINEAR', tolerance: '0.01' },
  analysis: { mode: 'FINITE_DOMAIN', direction: 'POSITIVE', timeA: '0', timeB: '1', tolerance: '1e-8' },
  limitations: ['A solution of the heat equation, not an observation.'],
});

/** How fast the middle of the rod cools, read off the engine's own output. */
function engineCoolingRate(length) {
  const result = runExperiment(rodExperiment(length));
  const middle = (frame) => d(String(frame.objects[0].vertices[2].coordinates?.[1] ?? frame.objects[0].vertices[2][1]));
  const first = result.frames[0], last = result.frames.at(-1);
  return middle(first).div(middle(last)).ln().div(d(last.t).minus(first.t));
}

function rodCoolsByItsLength() {
  const one = engineCoolingRate(1), two = engineCoolingRate(2);
  const heat = (L) => (x, t) => PI.div(L).pow(2).neg().times(t).exp().times(PI.times(x).div(L).sin());
  const residual = (rate) => {
    const u = (x, t) => heat(1)(x, t.times(rate));
    const x = d('0.3'), t = d('0.05');
    return d1((s) => u(x, s), t).minus(d2((s) => u(s, t), x));
  };
  return {
    values: { rateLength1: num(one), rateLength2: num(two), ratio: num(one.div(two)) },
    residual: worst([one.minus(PI.pow(2)), one.div(two).minus(4), residual(1)]),
    control: worst([residual('1.1')]),
    tolerance: 1e-18,
  };
}

/** Sum of e^(-t·eigenvalue) over a rectangle with edges held at 0. */
export function heatTrace(a, b, t) {
  const side = (length) => {
    let sum = 0;
    for (let m = 1; m < 4000; m += 1) {
      const term = Math.exp(-((Math.PI * m / length) ** 2) * t);
      sum += term;
      if (term < 1e-18 * sum) break;
    }
    return sum;
  };
  return side(a) * side(b);
}

/** Area, perimeter and corner term, read back from three moments of cooling. */
export function readShapeFromHeat(trace, times = [0.005, 0.01, 0.02]) {
  const rows = times.map((t) => [1 / (4 * Math.PI * t), -1 / (8 * Math.sqrt(Math.PI * t)), 1, trace(t)]);
  for (let i = 0; i < 3; i += 1) {
    const pivot = rows.slice(i).reduce((best, row, k) => (Math.abs(row[i]) > Math.abs(rows[best][i]) ? i + k : best), i);
    [rows[i], rows[pivot]] = [rows[pivot], rows[i]];
    for (let j = 0; j < 3; j += 1) if (j !== i) {
      const factor = rows[j][i] / rows[i][i];
      for (let k = i; k < 4; k += 1) rows[j][k] -= factor * rows[i][k];
    }
  }
  const [area, perimeter, corners] = rows.map((row, i) => row[3] / row[i]);
  return { area, perimeter, corners };
}

function shapeIsHeardInTheHeat() {
  const read = readShapeFromHeat((t) => heatTrace(1.5, 1, t));
  const other = readShapeFromHeat((t) => heatTrace(3, 0.5, t));
  const miss = (shape) => worst([shape.area - 1.5, shape.perimeter - 5, shape.corners - 0.25]);
  return { values: read, residual: miss(read), control: miss(other), tolerance: 1e-9 };
}

/* ---------------- Poincaré ---------------- */

/** Ricci curvature of dr² + f(r)²·(unit 2-sphere), from f alone. */
function ricciOfWarpedMetric(f, r) {
  const value = f(r), bend = d2(f, r).div(value), slope = d1(f, r);
  return [bend.times(-2), bend.neg().plus(d(1).minus(slope.pow(2)).div(value.pow(2)))];
}

/** Curvature spreading on a torus: g = v(x)(dx²+dy²), ∂v/∂t = (ln v)''. */
export function torusFlow({ sign = 1, end = 3, n = 48 } = {}) {
  const dx = 2 * Math.PI / n;
  let v = Array.from({ length: n }, (_, i) => Math.exp(0.8 * Math.sin(i * dx) + 0.3 * Math.cos(2 * i * dx)));
  const second = (w) => w.map((x, i) => (w[(i + 1) % n] - 2 * x + w[(i + n - 1) % n]) / dx ** 2);
  const spread = (w) => {
    const curvature = second(w.map(Math.log)).map((x, i) => -x / (2 * w[i]));
    return Math.max(...curvature) - Math.min(...curvature);
  };
  const area = (w) => w.reduce((a, b) => a + b, 0) * dx * 2 * Math.PI;
  const before = { spread: spread(v), area: area(v) };
  for (let t = 0; t < end;) {
    const dt = Math.min(0.2 * dx ** 2 * Math.min(...v), end - t);
    const bend = second(v.map(Math.log));
    v = v.map((x, i) => x + sign * dt * bend[i]);
    t += dt;
    if (v.some((x) => !(x > 1e-6))) return { before, after: { spread: Infinity, area: NaN }, brokeAt: t };
  }
  return { before, after: { spread: spread(v), area: area(v) }, brokeAt: null };
}

function curvatureFlowsLikeHeat() {
  const start = d(4);
  const sphere = (radiusSquared) => (r) => { const R = radiusSquared.sqrt(); return R.times(r.div(R).sin()); };
  // ∂g/∂t = −2 Ric, for the round 3-sphere of radius² = 4 + rate·t, at t = 0.3.
  const miss = (rate) => {
    const t = d('0.3'), size = start.plus(d(rate).times(t));
    return ricciOfWarpedMetric(sphere(size), d('0.7')).map((ricci) => d(rate).div(size).plus(ricci.times(2)));
  };
  const flow = torusFlow(), backwards = torusFlow({ sign: -1, end: 0.2 });
  return {
    values: { sphereVanishesAt: num(start.div(4)), curvatureSpreadBefore: flow.before.spread, curvatureSpreadAfter: flow.after.spread, areaChange: flow.after.area / flow.before.area - 1 },
    residual: worst([...miss(-4), flow.after.area / flow.before.area - 1, flow.after.spread < flow.before.spread / 10 ? 0 : 1]),
    control: Math.min(worst(miss(-3)), backwards.after.spread > backwards.before.spread ? 1 : 0),
    tolerance: 1e-10,
  };
}

/* ---------------- Riemann ---------------- */

export function theta(x) {
  let sum = d(1);
  for (let n = 1; n < 400; n += 1) {
    const term = PI.times(n * n).times(x).neg().exp().times(2);
    sum = sum.plus(term);
    if (term.lt('1e-60')) break;
  }
  return sum;
}
const PHI = (u) => {
  let sum = 0;
  for (let n = 1; n < 12; n += 1) sum += (2 * Math.PI ** 2 * n ** 4 * Math.exp(9 * u) - 3 * Math.PI * n ** 2 * Math.exp(5 * u)) * Math.exp(-Math.PI * n ** 2 * Math.exp(4 * u));
  return sum;
};
/** de Bruijn's H_t(z), by the trapezoid rule. H_0(z) = ξ(1/2 + iz/2)/8. */
export function deBruijnH(t, z, step = 0.004) {
  let sum = PHI(0) / 2;
  for (let u = step; u < 1.4; u += step) sum += Math.exp(t * u * u) * PHI(u) * Math.cos(z * u);
  return sum * step;
}
export const FIRST_ZERO = 14.134725141734693;

function zetaComesFromHeat() {
  const inversion = (power) => ['0.7', '1.9'].map((x) => theta(d(1).div(x)).minus(d(x).pow(power).times(theta(d(x)))));
  const wave = (t, z, u) => t.times(u).times(u).exp().times(z.times(u).cos());
  const heat = (sign) => { const t = d('0.1'), z = d('28.2'), u = d('0.4'); return d1((s) => wave(s, z, u), t).plus(d2((s) => wave(t, s, u), z).times(sign)); };
  let low = 28, high = 28.5;
  for (let i = 0; i < 50; i += 1) { const mid = (low + high) / 2; if (Math.sign(deBruijnH(0, mid)) === Math.sign(deBruijnH(0, low))) low = mid; else high = mid; }
  // The same number from the laboratory's own Γ and ζ, which know nothing of heat.
  const special = createSpecialFunctions({ precision: 30 });
  const part = (record) => Number(String(record.value.re));
  const centre = -part(special.zeta({ re: '0.5', im: '0' })) * part(special.gamma({ re: '0.25', im: '0' })) * Math.PI ** -0.25 / 64;
  const exact = worst([...inversion('0.5'), heat(1)]);
  return {
    values: { firstZeroFromHeat: low / 2, firstZeroReference: FIRST_ZERO, centreFromHeat: deBruijnH(0, 0), centreFromZeta: centre, inversionResidual: exact },
    residual: worst([exact, low / 2 - FIRST_ZERO, deBruijnH(0, 0) - centre]),
    control: Math.min(worst(inversion(d(1).div(3))), worst([heat(-1)])),
    tolerance: 1e-9,
  };
}

/* ---------------- Navier–Stokes ---------------- */

function vortexCoolsLikeHeat() {
  const nu = d('0.1');
  const at = [d('0.4'), d('1.1'), d('0.7')];
  const miss = (rate) => {
    const fade = (t) => nu.times(rate).times(t).neg().exp();
    const u = (x, y, t) => x.cos().times(y.sin()).times(fade(t));
    const v = (x, y, t) => x.sin().times(y.cos()).times(fade(t)).neg();
    const p = (x, y, t) => x.times(2).cos().plus(y.times(2).cos()).times(fade(t).pow(2)).div(-4);
    const [x, y, t] = at;
    const momentum = (w, gradient) => d1((s) => w(x, y, s), t)
      .plus(u(x, y, t).times(d1((s) => w(s, y, t), x))).plus(v(x, y, t).times(d1((s) => w(x, s, t), y)))
      .plus(gradient).minus(nu.times(d2((s) => w(s, y, t), x).plus(d2((s) => w(x, s, t), y))));
    return [momentum(u, d1((s) => p(s, y, t), x)), momentum(v, d1((s) => p(x, s, t), y)), d1((s) => u(s, y, t), x).plus(d1((s) => v(x, s, t), y))];
  };
  return { values: { viscosity: 0.1, speedLeftAfterTime10: Math.exp(-2) }, residual: worst(miss(2)), control: worst(miss(1)), tolerance: 1e-18 };
}

/* ---------------- Yang–Mills ---------------- */

/** The heat kernel on SU(2), as a function of the class angle φ and the area A. */
function su2Kernel(phi, area, level = (n) => (n * n - 1) / 4) {
  let sum = d(0);
  for (let n = 1; n < 60; n += 1) sum = sum.plus(area.times(level(n)).neg().exp().times(n).times(phi.times(n).sin()).div(phi.sin()));
  return sum;
}

function gaugeGroupHasAGap() {
  const phi = d('0.9'), area = d('0.8');
  const miss = (level) => {
    const k = (p, a) => su2Kernel(p, a, level);
    const laplacian = d2((s) => k(s, area), phi).plus(phi.cos().div(phi.sin()).times(2).times(d1((s) => k(s, area), phi))).div(4);
    return d1((s) => k(phi, s), area).minus(laplacian);
  };
  let excess = 0;
  for (let n = 2; n < 40; n += 1) excess += n * n * Math.exp(-40 * (n * n - 1) / 4);
  const gap = -Math.log(excess / 4) / 40;
  return { values: { gap, expectedGap: 0.75 }, residual: worst([miss(), gap - 0.75]), control: worst([miss((n) => ((n - 1) / 2) ** 2)]), tolerance: 1e-12 };
}

/* ---------------- Hodge ---------------- */

const TORUS = Array.from({ length: 7 }, (_, i) => [[i, (i + 1) % 7, (i + 3) % 7], [i, (i + 2) % 7, (i + 3) % 7]]).flat();
const SPHERE = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];

/** Eigenvalues of a real symmetric matrix, by Jacobi rotations. */
export function eigenvalues(matrix) {
  const a = matrix.map((row) => [...row]), n = a.length;
  for (let sweep = 0; sweep < 60; sweep += 1) {
    let off = 0;
    for (let p = 0; p < n; p += 1) for (let q = p + 1; q < n; q += 1) {
      off += a[p][q] ** 2;
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const ratio = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(ratio || 1) / (Math.abs(ratio) + Math.sqrt(ratio ** 2 + 1)), c = 1 / Math.sqrt(t ** 2 + 1), s = t * c;
      for (let k = 0; k < n; k += 1) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - s * y; a[k][q] = s * x + c * y; }
      for (let k = 0; k < n; k += 1) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - s * y; a[q][k] = s * x + c * y; }
    }
    if (off < 1e-26) break;
  }
  return a.map((row, i) => row[i]);
}

/** Heat on the corners, edges and faces of a surface made of triangles. */
export function heatOnSurface(triangles) {
  const faces = triangles.map((f) => [...f].sort((x, y) => x - y));
  const edges = [...new Set(faces.flatMap(([a, b, c]) => [`${a},${b}`, `${a},${c}`, `${b},${c}`]))].map((e) => e.split(',').map(Number));
  const corners = [...new Set(faces.flat())];
  const boundary = (cells, parts) => parts.map((part) => cells.map((cell) => {
    const missing = cell.findIndex((_, i) => cell.filter((__, j) => j !== i).join() === [part].flat().join());
    return missing < 0 ? 0 : (-1) ** missing;
  }));
  const one = boundary(edges, corners), two = boundary(faces, edges);
  const gram = (rows) => rows.map((x) => rows.map((y) => x.reduce((sum, value, i) => sum + value * y[i], 0)));
  const flip = (m) => m[0].map((_, i) => m.map((row) => row[i]));
  const add = (x, y) => x.map((row, i) => row.map((value, j) => value + y[i][j]));
  const spectra = [gram(one), add(gram(flip(one)), gram(two)), gram(flip(two))].map(eigenvalues);
  const heat = (t) => spectra.map((s) => s.reduce((sum, value) => sum + Math.exp(-t * value), 0));
  return {
    euler: corners.length - edges.length + faces.length,
    alternating: (t) => { const [a, b, c] = heat(t); return a - b + c; },
    plain: (t) => heat(t).reduce((a, b) => a + b, 0),
    holes: spectra.map((s) => s.filter((value) => Math.abs(value) < 1e-9).length),
  };
}

function heatCountsHoles() {
  const sphere = heatOnSurface(SPHERE), torus = heatOnSurface(TORUS), torn = heatOnSurface(SPHERE.slice(1));
  const times = [0.05, 0.4, 3];
  return {
    values: { sphereEuler: sphere.alternating(0.4), torusEuler: torus.alternating(0.4), sphereHoles: sphere.holes, torusHoles: torus.holes },
    residual: worst([...times.map((t) => sphere.alternating(t) - 2), ...times.map((t) => torus.alternating(t)), `${sphere.holes}|${torus.holes}` === '1,0,1|1,2,1' ? 0 : 1]),
    control: Math.min(worst([torn.alternating(0.4) - 2]), worst([sphere.plain(0.05) - sphere.plain(3)])),
    tolerance: 1e-9,
  };
}

/* ---------------- Birch and Swinnerton-Dyer ---------------- */

/** Coefficients of the modular form of y² + y = x³ + a2·x² + a4·x + a6, by counting points. */
export function curveCoefficients({ a2, a4, a6, conductor }, limit = 90) {
  const a = Array(limit + 1).fill(1);
  const isPrime = (n) => { for (let q = 2; q * q <= n; q += 1) if (n % q === 0) return false; return n > 1; };
  const at = new Map();
  for (let p = 2; p <= limit; p += 1) if (isPrime(p)) {
    let points = 0;
    for (let x = 0; x < p; x += 1) for (let y = 0; y < p; y += 1) if ((y * y + y - x * x * x - a2 * x * x - a4 * x - a6) % p === 0) points += 1;
    at.set(p, p - points);
  }
  const power = (p, k) => { let [before, now] = [0, 1]; for (let i = 0; i < k; i += 1) [before, now] = [now, at.get(p) * now - (conductor % p ? p : 0) * before]; return now; };
  for (let n = 2; n <= limit; n += 1) {
    let rest = n;
    for (const p of at.keys()) { let k = 0; while (rest % p === 0) { rest /= p; k += 1; } if (k) a[n] *= power(p, k); }
  }
  return a.map((x) => x + 0); // −0 becomes 0
}
export const CURVE_37 = Object.freeze({ a2: 0, a4: -1, a6: 0, conductor: 37 });
export const CURVE_11 = Object.freeze({ a2: -1, a4: -10, a6: -20, conductor: 11 });

function curveHasTheSameMirror() {
  const form = (a, conductor) => (y) => { let sum = 0; for (let n = 1; n < a.length; n += 1) sum += a[n] * Math.exp(-2 * Math.PI * n * y / Math.sqrt(conductor)); return sum; };
  const miss = (a, conductor, sign) => [1.2, 1.5].map((y) => form(a, conductor)(1 / y) - sign * y * y * form(a, conductor)(y));
  const a37 = curveCoefficients(CURVE_37), a11 = curveCoefficients(CURVE_11);
  const spoiled = [...a37]; spoiled[2] += 1;
  return {
    values: { a37: a37.slice(1, 12), a11: a11.slice(1, 12), centre37: form(a37, 37)(1), centre11: form(a11, 11)(1) },
    residual: worst([...miss(a37, 37, -1), ...miss(a11, 11, 1), form(a37, 37)(1)]),
    control: Math.min(worst(miss(spoiled, 37, -1)), worst(miss(a37, 37, 1))),
    tolerance: 1e-12,
  };
}

/* ---------------- P vs NP ---------------- */

const SATISFIABLE = [[1, 2, -3], [-1, 3, 4], [2, -4, 5], [-2, 3, 6], [1, -5, -6], [-3, 4, 5], [-1, -2, 6], [3, -5, 6]];
const IMPOSSIBLE = Array.from({ length: 8 }, (_, i) => [1, 2, 3].map((v, k) => ((i >> k) & 1 ? v : -v)));

/** Every assignment, weighted by e^(−β·broken clauses). Exact, by listing them all. */
export function clauseEnergy(clauses, beta) {
  const variables = Math.max(...clauses.flat().map(Math.abs)), states = 2 ** variables;
  let total = 0, weighted = 0, least = Infinity;
  for (let s = 0; s < states; s += 1) {
    const broken = clauses.filter((clause) => !clause.some((v) => ((s >> (Math.abs(v) - 1)) & 1) === (v > 0 ? 1 : 0))).length;
    const weight = Math.exp(-beta * broken);
    total += weight; weighted += broken * weight; least = Math.min(least, broken);
  }
  return { mean: weighted / total, least, states };
}

function coolingFindsTheLeastBroken() {
  const cold = [SATISFIABLE, IMPOSSIBLE].map((c) => clauseEnergy(c, 45)), hot = [SATISFIABLE, IMPOSSIBLE].map((c) => clauseEnergy(c, 0));
  return {
    values: { satisfiableCold: cold[0].mean, impossibleCold: cold[1].mean, satisfiableHot: hot[0].mean, impossibleHot: hot[1].mean, statesListed: cold[0].states },
    residual: worst([cold[0].mean, cold[1].mean - 1, cold[0].least, cold[1].least - 1]),
    control: worst([hot[0].mean]),
    tolerance: 1e-12,
  };
}

/* ---------------- the Earth ---------------- */

/** NASA's Earth Fact Sheet, as printed (last updated 15 November 2024). Read 2026-12-24. */
export const EARTH_DATA = Object.freeze({
  source: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html',
  irradiance: 1361.0, albedo: 0.294, blackBody: 254.0, averageTemperature: 288,
});
const SIGMA = 5.670374419e-8;

/** Share of the sunlight a rotating ball receives per unit of its surface. */
export function sphereShare(steps = 2000) {
  let sum = 0;
  for (let i = 0; i < steps; i += 1) { const mu = -1 + (2 * (i + 0.5)) / steps; sum += Math.max(0, mu) * (2 / steps); }
  return sum / 2;
}
export const balanceTemperature = (share, albedo = EARTH_DATA.albedo) => (EARTH_DATA.irradiance * (1 - albedo) * share / SIGMA) ** 0.25;

/** C·dT/dt = sunlight − σT⁴. The heat capacity sets the speed, not where it ends. */
export function earthCooling(start, { years = 60, share = sphereShare(), heatCapacity = 2.9e8 } = {}) {
  const dt = 86400 * 5; let T = start; const path = [T];
  const rate = (x) => (EARTH_DATA.irradiance * (1 - EARTH_DATA.albedo) * share - SIGMA * x ** 4) / heatCapacity;
  for (let i = 1; i <= (years * 365.25 * 86400) / dt; i += 1) { const k = rate(T); T += dt * rate(T + dt * k / 2); if (i % 73 === 0) path.push(T); }
  return { end: T, path };
}

function ballSetsTheTemperature() {
  const share = sphereShare(), computed = balanceTemperature(share);
  const ends = [200, 288].map((start) => earthCooling(start).end);
  return {
    values: { share, computed, observed: EARTH_DATA.averageTemperature, leftOver: EARTH_DATA.averageTemperature - computed, printedBlackBody: EARTH_DATA.blackBody, flatDisc: balanceTemperature(1) },
    residual: worst([share - 0.25, ...ends.map((x) => (x - computed) / computed)]),
    control: worst([(balanceTemperature(1) - computed) / computed]),
    tolerance: 1e-6,
  };
}

/* ---------------- the list ---------------- */

export const CHECKS = Object.freeze({
  'core/rod-cools-by-its-length': rodCoolsByItsLength,
  'core/shape-is-heard-in-the-heat': shapeIsHeardInTheHeat,
  'poincare/curvature-flows-like-heat': curvatureFlowsLikeHeat,
  'riemann/zeta-comes-from-heat': zetaComesFromHeat,
  'navier-stokes/vortex-cools-like-heat': vortexCoolsLikeHeat,
  'yang-mills/gauge-group-has-a-gap': gaugeGroupHasAGap,
  'hodge/heat-counts-holes': heatCountsHoles,
  'bsd/curve-has-the-same-mirror': curveHasTheSameMirror,
  'p-vs-np/cooling-finds-the-least-broken': coolingFindsTheLeastBroken,
  'earth/ball-sets-the-temperature': ballSetsTheTemperature,
});

/** Run one check. It passes only if the claim holds and the wrong version is refused. */
export function runCheck(id) {
  if (!Object.hasOwn(CHECKS, id)) throw new RangeError(`Unknown check: ${String(id)}`);
  const { values, residual, control, tolerance } = CHECKS[id]();
  const holds = Number.isFinite(residual) && residual <= tolerance;
  const controlRefused = control > tolerance * 1000;
  const passed = holds && controlRefused;
  return Object.freeze({
    values, residual, control, tolerance, holds, controlRefused, passed,
    record: checkResult({
      id, kind: 'research-axis', execution: 'COMPLETE', verification: passed ? 'NUMERICAL_PASS' : 'FAIL',
      method: CHECKS_VERSION, evidence: [`residual ${residual.toExponential(2)} against ${tolerance}`, `control ${control.toExponential(2)}, ${controlRefused ? 'refused' : 'NOT refused'}`],
    }),
  });
}
