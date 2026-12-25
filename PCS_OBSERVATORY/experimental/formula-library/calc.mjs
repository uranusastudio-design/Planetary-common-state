/* Works out a formula from its tree with the numbers a visitor gives. No eval: only the operations below exist.
 * Every step carries an estimate of its own rounding error, so that lost digits are noticed. */
const EPS = 2 ** -53;
const LANCZOS = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function gamma(x) {
  if (Number.isInteger(x)) { if (x <= 0) return NaN; let p = 1; for (let i = 2; i < x; i += 1) p *= i; return p; }
  if (x < 0.5) return Math.PI / (Math.sin(Math.PI * x) * gamma(1 - x));
  let a = LANCZOS[0]; for (let i = 1; i < 9; i += 1) a += LANCZOS[i] / (x - 1 + i);
  const t = x + 6.5; return Math.sqrt(2 * Math.PI) * t ** ((x - 0.5) / 2) * Math.exp(-t) * t ** ((x - 0.5) / 2) * a;
}
function binomial(n, k) {
  if (!Number.isInteger(k)) return gamma(n + 1) / (gamma(k + 1) * gamma(n - k + 1));
  if (k < 0) return 0;
  let p = 1; for (let i = 1; i <= k; i += 1) p = (p * (n - k + i)) / i; return p;
}
const F = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, cot: (x) => 1 / Math.tan(x), sec: (x) => 1 / Math.cos(x), csc: (x) => 1 / Math.sin(x),
  asin: Math.asin, acos: Math.acos, atan: Math.atan, acot: (x) => Math.atan(1 / x), asec: (x) => Math.acos(1 / x), acsc: (x) => Math.asin(1 / x),
  sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, coth: (x) => 1 / Math.tanh(x), sech: (x) => 1 / Math.cosh(x), csch: (x) => 1 / Math.sinh(x),
  asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh, acoth: (x) => Math.atanh(1 / x), asech: (x) => Math.acosh(1 / x), acsch: (x) => Math.asinh(1 / x),
  exp: Math.exp, log: (x, b) => (b === undefined ? Math.log(x) : Math.log(x) / Math.log(b)), Abs: Math.abs, factorial: (x) => gamma(x + 1), binomial, gamma,
  floor: Math.floor, ceiling: Math.ceil, sign: Math.sign, Min: Math.min, Max: Math.max, atan2: Math.atan2,
};
const STEPS = new Set(['floor', 'ceiling', 'sign', 'binomial', 'factorial']);

/* [value, estimated absolute error] */
export function work(t, env) {
  if (typeof t === 'number') return [t, Number.isInteger(t) ? 0 : Math.abs(t) * EPS];
  if (typeof t === 'string') { if (!Object.hasOwn(env, t)) throw new Error(`no number for ${t}`); const v = env[t]; return [v, Number.isInteger(v) ? 0 : Math.abs(v) * EPS]; }
  const [op, ...args] = t;
  if (op === 'sum' || op === 'prod') {
    const [body, k, from, to] = args; const a = work(from, env)[0]; const b = work(to, env)[0];
    if (!Number.isInteger(a) || !Number.isInteger(b) || b - a > 1e5) return [NaN, 0];
    let v = op === 'sum' ? 0 : 1; let e = 0;
    for (let i = a; i <= b; i += 1) { const [x, d] = work(body, { ...env, [k]: i }); if (op === 'sum') { v += x; e += d + Math.abs(v) * EPS; } else { e = Math.abs(v) * d + Math.abs(x) * e; v *= x; e += Math.abs(v) * EPS; } }
    return [v, e];
  }
  if (op === '+' && args.length === 2) { // e^x - 1 without losing digits
    const i = args.indexOf(-1); const x = args[1 - i];
    if (i >= 0 && Array.isArray(x) && x[0] === 'exp') { const [p, d] = work(x[1], env); const v = Math.expm1(p); return [v, (v + 1) * d + Math.abs(v) * EPS]; }
  }
  const parts = args.map((x) => work(x, env)); const x = parts.map((p) => p[0]); const d = parts.map((p) => p[1]);
  if (op === '+') { let v = 0; let e = 0; for (let i = 0; i < x.length; i += 1) { v += x[i]; e += d[i] + Math.abs(v) * EPS; } return [v, e]; }
  if (op === '*') { // small and large factors in turn, so that a product in range is not lost on the way
    const up = []; const down = []; for (const f of x) (Math.abs(f) >= 1 ? up : down).push(f);
    let v = 1; while (up.length || down.length) v *= (Math.abs(v) >= 1 && down.length) || !up.length ? down.pop() : up.pop();
    const others = (i) => (v !== 0 ? v / x[i] : x.reduce((p, f, j) => (j === i ? p : p * f), 1));
    return [v, d.reduce((s, e, i) => s + (e ? Math.abs(others(i) * e) : 0), 0) + Math.abs(v) * EPS * x.length];
  }
  if (op === '^') {
    const v = x[1] === 0.5 ? Math.sqrt(x[0]) : x[0] ** x[1];
    return [v, (x[0] ? Math.abs((v * x[1] * d[0]) / x[0]) : 0) + (x[0] > 0 && d[1] ? Math.abs(v * Math.log(x[0]) * d[1]) : 0) + Math.abs(v) * EPS * 2];
  }
  const f = Object.hasOwn(F, op) ? F[op] : null; if (!f) throw new Error(`unknown operation ${op}`);
  const v = f(...x); let e = Math.abs(v) * EPS * 8;
  if (!STEPS.has(op)) for (let i = 0; i < x.length; i += 1) if (d[i]) { const h = Math.max(d[i], Math.abs(x[i]) * 1e-7); const s = x.slice(); s[i] += h; const r = x.slice(); r[i] -= h; const g = Math.abs(f(...s) - f(...r)) / (2 * h); if (Number.isFinite(g)) e += g * d[i]; }
  return [v, e];
}

/* A number as people write it: 3, -0.5, 6.02e23, 6.02×10^23, 1/3. NaN if it is not one. */
export function read(text) {
  const s = String(text).normalize('NFKC').trim().replace(/[−–]/g, '-').replace(/\s*[×x*·]\s*10\s*\^?\s*\(?([+-]?\d+)\)?$/, 'e$1').replace(/,(?=\d{3}(\D|$))/g, '');
  const N = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i; if (N.test(s)) return Number(s);
  const q = s.split('/'); return q.length === 2 && q.every((p) => N.test(p.trim())) ? Number(q[0]) / Number(q[1]) : NaN;
}
/* half a unit in the last digit that was written */
export function halfDigit(text) {
  const s = String(text).normalize('NFKC').trim().replace(/\s*[×x*·]\s*10\s*\^?\s*\(?([+-]?\d+)\)?$/, 'e$1');
  const m = /^[+-−]?\d*\.?(\d*)(?:e([+-]?\d+))?$/i.exec(s); return m ? 0.5 * 10 ** (Number(m[2] ?? 0) - m[1].length) : 0;
}

/* texts: symbol -> what was written. Says what both sides are and whether these numbers fit; nothing about the formula in general. */
export function attempt(q, texts) {
  const env = {}; const blank = [];
  for (const k of Object.keys(q.d).concat(q.one ? [q.L] : [])) {
    const written = (texts[k] ?? '').trim(); if (!written) { blank.push(k); continue; }
    env[k] = read(written); if (Number.isNaN(env[k])) return { state: 'NOT_A_NUMBER', at: k };
  }
  const own = q.one && blank.includes(q.L); const missing = blank.filter((k) => !(own && k === q.L));
  if (missing.length) return { state: 'MISSING', at: missing[0] };
  const [R, eR] = work(q.R, env); const [L, eL] = own ? [R, 0] : work(q.L, env);
  if (!Number.isFinite(R) || !Number.isFinite(L)) return { state: 'NO_VALUE' };
  const digits = (v, e) => (e === 0 ? 16 : v === 0 ? 0 : Math.max(0, Math.min(16, Math.floor(-Math.log10(Math.abs(e / v))))));
  const out = { L, R, digits: Math.min(digits(R, eR), own ? 16 : digits(L, eL)) };
  if (own) return { ...out, state: 'VALUE' };
  const near = Math.abs(L - R) <= Math.max(1e-9 * Math.max(Math.abs(L), Math.abs(R)), 4 * (eL + eR));
  if (q.r !== '=') return { ...out, state: near || (q.r === '<=' ? L < R : L > R) ? 'FITS' : 'DOES_NOT_FIT' };
  const rounded = !near && q.one && Math.abs(L - R) <= halfDigit(texts[q.L]) * (1 + 1e-9);
  return { ...out, state: near || rounded ? 'FITS' : 'DOES_NOT_FIT', rounded, off: Math.abs(L - R) / Math.max(Math.abs(L), Math.abs(R)) };
}
