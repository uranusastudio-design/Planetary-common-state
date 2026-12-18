/** PCS-MVL · Dirichlet characters and Dirichlet L-functions.
 *
 * Characters are held EXACTLY, as rational exponents of a root of unity:
 * chi(a) = exp(2*pi*i * numerator/denominator). No character value is ever a
 * rounded decimal, so the only numerical error in L(s, chi) comes from the
 * Hurwitz zeta evaluations, not from the character.
 *
 * L(s, chi) = q^(-s) * sum_{a=1..q, gcd(a,q)=1} chi(a) * zeta(s, a/q)
 * This is an identity valid by analytic continuation for all s != 1, which is
 * why the Dirichlet series is not used. For the principal character L has a
 * pole at s = 1; for every non-principal character it does not.
 */
import { createSpecialFunctions } from './special-functions.mjs';
import { MathError } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';

export const DIRICHLET_VERSION = 'pcs-mvl-dirichlet-0.1.0';
export const MAX_MODULUS = 4096;

const fail = (code, message) => { throw new MathError(code, message); };
const gcd = (a, b) => { while (b) { [a, b] = [b, a % b]; } return a; };

export function factorize(n) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_MODULUS) fail('RESOURCE_LIMIT', `Modulus must be an integer in 1..${MAX_MODULUS}.`);
  const factors = [];
  let m = n;
  for (let p = 2; p * p <= m; p++) {
    if (m % p) continue;
    let e = 0;
    while (m % p === 0) { m /= p; e++; }
    factors.push([p, e]);
  }
  if (m > 1) factors.push([m, 1]);
  return factors;
}

export const eulerPhi = (n) => factorize(n).reduce((acc, [p, e]) => acc * (p ** e - p ** (e - 1)), n === 1 ? 1 : 1);

const powMod = (base, exponent, modulus) => {
  let result = 1, b = base % modulus;
  while (exponent > 0) { if (exponent & 1) result = (result * b) % modulus; b = (b * b) % modulus; exponent >>= 1; }
  return result;
};

/** A primitive root modulo an odd prime power. */
function primitiveRoot(p, e) {
  const modulus = p ** e, order = modulus - modulus / p;
  const primes = factorize(order).map(([q]) => q);
  for (let g = 2; g < modulus; g++) {
    if (gcd(g, modulus) !== 1) continue;
    if (primes.every((q) => powMod(g, order / q, modulus) !== 1)) return g;
  }
  fail('NUMERICAL_ERROR', `No primitive root found modulo ${p}^${e}.`);
}

/** Decompose (Z/qZ)* into cyclic factors with explicit index tables. */
export function unitGroup(q) {
  if (!Number.isInteger(q) || q < 1 || q > MAX_MODULUS) fail('RESOURCE_LIMIT', `Modulus must be an integer in 1..${MAX_MODULUS}.`);
  const units = [];
  for (let a = 1; a <= q; a++) if (gcd(a, q) === 1) units.push(a);
  const components = [];
  for (const [p, e] of factorize(q)) {
    const modulus = p ** e;
    if (p === 2) {
      if (e === 1) continue;
      if (e === 2) components.push({ modulus, generator: 3, order: 2 });
      else { components.push({ modulus, generator: modulus - 1, order: 2 }); components.push({ modulus, generator: 5, order: 2 ** (e - 2) }); }
    } else {
      components.push({ modulus, generator: primitiveRoot(p, e), order: modulus - modulus / p });
    }
  }
  // Index tables: for each component, ind(x) for every unit x.
  for (const component of components) {
    const table = new Map();
    let value = 1;
    for (let k = 0; k < component.order; k++) { table.set(value, k); value = (value * component.generator) % component.modulus; }
    component.indexTable = table;
  }
  // For a modulus 2^e with e >= 3, a unit is (-1)^a * 5^b; the two tables above
  // overlap, so that pair is indexed jointly.
  const pairIndex = new Map();
  const twoPower = components.filter((x) => x.modulus % 2 === 0 && x.generator === 5);
  if (twoPower.length) {
    const m = twoPower[0].modulus, n = twoPower[0].order;
    for (let a = 0; a < 2; a++) for (let b = 0; b < n; b++) {
      pairIndex.set((powMod(m - 1, a, m) * powMod(5, b, m)) % m, [a, b]);
    }
  }
  const indices = (x) => {
    if (gcd(x, q) !== 1) fail('DOMAIN', `${x} is not a unit modulo ${q}.`);
    const out = [];
    for (let i = 0; i < components.length; i++) {
      const component = components[i];
      const residue = ((x % component.modulus) + component.modulus) % component.modulus;
      if (component.generator === component.modulus - 1 && component.modulus % 8 === 0) {
        const pair = pairIndex.get(residue); out.push(pair[0]); continue;
      }
      if (component.generator === 5 && component.modulus % 8 === 0) {
        const pair = pairIndex.get(residue); out.push(pair[1]); continue;
      }
      const index = component.indexTable.get(residue);
      if (index === undefined) fail('NUMERICAL_ERROR', `No index for ${x} modulo ${component.modulus}.`);
      out.push(index);
    }
    return out;
  };
  const order = components.reduce((acc, x) => acc * x.order, 1);
  if (order !== units.length) fail('NUMERICAL_ERROR', `Unit group decomposition is wrong: ${order} != ${units.length}.`);
  return Object.freeze({ modulus: q, units, components, orders: components.map((x) => x.order), order, indices });
}

/** Every Dirichlet character modulo q, as exact rational exponents. */
export function charactersMod(q) {
  const group = unitGroup(q);
  const orders = group.orders;
  const tuples = orders.reduce((acc, n) => acc.flatMap((prefix) => Array.from({ length: n }, (_, k) => [...prefix, k])), [[]]);
  return tuples.map((tuple, index) => buildCharacter(group, tuple, index));
}

function buildCharacter(group, tuple, index) {
  const q = group.modulus;
  const denominators = group.orders;
  const lcm = denominators.reduce((a, b) => (a * b) / gcd(a, b), 1);
  const values = new Map(); // residue -> numerator over lcm
  for (const unit of group.units) {
    const ind = group.indices(unit);
    let numerator = 0;
    for (let i = 0; i < tuple.length; i++) numerator += tuple[i] * ind[i] * (lcm / denominators[i]);
    values.set(unit, ((numerator % lcm) + lcm) % lcm);
  }
  const order = (() => { let o = 1; for (const v of values.values()) { const n = lcm / gcd(v, lcm); o = (o * n) / gcd(o, n); } return o; })();
  const principal = [...values.values()].every((v) => v === 0);
  const parity = q <= 2 ? 0 : values.get(q - 1);
  const isEven = parity === 0;
  const isReal = [...values.values()].every((v) => v === 0 || v * 2 === lcm);
  // chi is induced by a character mod d (d | q) exactly when chi(n) = 1 for
  // every unit n congruent to 1 mod d. The least such d is the conductor.
  let conductor = q;
  for (const d of divisors(q)) {
    let induced = true;
    for (const unit of group.units) { if (unit % d === 1 % d && values.get(unit) !== 0) { induced = false; break; } }
    if (induced) { conductor = d; break; }
  }
  return Object.freeze({
    modulus: q, index, tuple: Object.freeze([...tuple]), rootOfUnityOrder: lcm,
    order, isPrincipal: principal, isReal, isEven, isOdd: !isEven,
    conductor, isPrimitive: conductor === q,
    /** Exact exponent: chi(n) = exp(2*pi*i * exponent(n) / rootOfUnityOrder), or null when chi(n) = 0. */
    exponent(n) {
      if (!Number.isInteger(n)) fail('DOMAIN', 'A Dirichlet character is defined on the integers.');
      const residue = ((n % q) + q) % q, key = residue === 0 ? q : residue;
      if (gcd(key, q) !== 1) return null;
      const value = values.get(key);
      if (value === undefined) fail('NUMERICAL_ERROR', `Character has no value at ${n} modulo ${q}.`);
      return value;
    },
  });
}

const divisors = (n) => { const out = []; for (let d = 1; d <= n; d++) if (n % d === 0) out.push(d); return out; };

/** Dirichlet L-functions over the PCS special-function context. */
export function createDirichletL({ precision = 50 } = {}) {
  const f = createSpecialFunctions({ precision });
  const c = f.complex;
  const twoPiI = c.mul(c.C(2), c.mul(c.C(c.pi.toString()), c.I));

  /** chi(n) as a complex value, rounded only at this boundary. */
  const characterValue = (chi, n) => {
    const exponent = chi.exponent(n);
    if (exponent === null) return c.ZERO;
    if (exponent === 0) return c.ONE;
    const half = chi.rootOfUnityOrder / 2;
    if (exponent === half) return c.C(-1);
    return c.exp(c.mul(twoPiI, c.div(c.C(exponent), c.C(chi.rootOfUnityOrder))));
  };

  function L(input, chi) {
    const s = c.parse(input);
    const q = chi.modulus;
    const base = {
      function: 'dirichlet_L', modulus: q, characterIndex: chi.index,
      characterOrder: chi.order, conductor: chi.conductor,
      isPrincipal: chi.isPrincipal, isPrimitive: chi.isPrimitive, parity: chi.isEven ? 'EVEN' : 'ODD',
      domain: chi.isPrincipal ? 'All complex s except s = 1' : 'Entire function of s',
      singularities: chi.isPrincipal ? 'Simple pole at s = 1' : 'None',
      branch: 'Single-valued; character values are exact roots of unity',
      dirichletSeriesNote: `The Dirichlet series sum chi(n) n^(-s) converges absolutely only for ${f.DIRICHLET_SERIES_VALID_HALFPLANE} and is not used here.`,
    };
    if (s.im.isZero() && s.re.eq(1) && chi.isPrincipal) {
      return Object.freeze({ ...base, precision, status: 'POLE', value: null, method: 'EXACT_POLE_DETECTION', convergence: 'N/A', truncationError: null, limitations: [] });
    }
    if (s.im.isZero() && s.re.eq(1)) {
      // Every Hurwitz term has a pole at s = 1. For a non-principal character
      // sum chi(a) = 0, so the poles cancel exactly and the finite part is
      // -(1/q) sum chi(a) psi(a/q). The cancellation is done in closed form
      // rather than by evaluating near s = 1 and hoping.
      let finite = c.ZERO, worst = null;
      for (const a of unitGroup(q).units) {
        const d = f.digamma(c.div(c.C(a), c.C(q)));
        finite = c.sub(finite, c.mul(characterValue(chi, a), c.parse(d.value)));
        if (worst === null || Number(d.truncationError) > Number(worst)) worst = d.truncationError;
      }
      return Object.freeze({
        ...base, precision, status: 'VALUE', value: c.round(c.div(finite, c.C(q))),
        method: 'DIGAMMA_FINITE_PART_AT_S_EQUALS_ONE',
        convergence: 'L(1,chi) = -(1/q) sum_a chi(a) psi(a/q), valid because sum_a chi(a) = 0 for a non-principal character; the 1/(s-1) poles cancel identically',
        truncationError: worst,
        truncationErrorMeaning: 'Largest last-term digamma estimate; a practical estimate, not a certified bound.',
        limitations: ['This closed form is used only at s = 1 and only for non-principal characters. It is not an approximation of a nearby value.'],
      });
    }
    let sum = c.ZERO, worstError = null, parts = 0;
    for (const a of unitGroup(q).units) {
      const h = f.hurwitzZeta(s, c.div(c.C(a), c.C(q)));
      if (h.status !== 'VALUE') return Object.freeze({ ...base, precision, status: h.status, value: null, method: 'HURWITZ_DECOMPOSITION', convergence: 'N/A', truncationError: null, limitations: [] });
      sum = c.add(sum, c.mul(characterValue(chi, a), c.parse(h.value)));
      const e = h.truncationError;
      if (e && (worstError === null || Number(e) > Number(worstError))) worstError = e;
      parts++;
    }
    const value = c.mul(c.pow(c.C(q), c.neg(s)), sum);
    return Object.freeze({
      ...base, precision, status: 'VALUE', value: c.round(value),
      method: `HURWITZ_DECOMPOSITION_${parts}_PARTS`,
      convergence: 'Exact identity L(s,chi) = q^(-s) sum_a chi(a) zeta(s, a/q); each Hurwitz term is continued by Euler-Maclaurin',
      truncationError: worstError,
      truncationErrorMeaning: 'Largest last-term Euler-Maclaurin estimate among the Hurwitz evaluations. A practical estimate, not a certified bound; the sum of phi(q) terms can accumulate beyond it.',
      limitations: [
        'Character values are exact; all numerical error enters through the Hurwitz zeta terms.',
        `phi(${q}) = ${parts} Hurwitz evaluations are added, so the worst single-term estimate is a floor on the total error, not a ceiling.`,
      ],
    });
  }

  return Object.freeze({ version: DIRICHLET_VERSION, precision, special: f, complex: c, charactersMod, unitGroup, characterValue, L });
}
