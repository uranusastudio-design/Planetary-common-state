/** PCS-MVL · Special functions, each with a declared domain, branch,
 * algorithm, convergence condition and truncation-error estimate.
 *
 * HARD RULE, from the task contract and from the mathematics:
 *   The Dirichlet series sum 1/n^s converges only for Re(s) > 1. It is NOT
 *   used anywhere inside the critical strip. `zeta()` refuses to fall back to
 *   it, and `DIRICHLET_SERIES_VALID_HALFPLANE` records where it would have
 *   been legitimate.
 *
 * Every function returns a record, never a bare number:
 *   { value, status, method, domain, singularities, branch, convergence,
 *     truncationError, precision, limitations }
 * `status` is one of VALUE | POLE | UNDEFINED | INDETERMINATE_FORM |
 * OUT_OF_SUPPORTED_DOMAIN. A record without `value` has no number to read.
 */
import { createComplexContext } from './complex.mjs';
import { MathError } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';

export const SPECIAL_FUNCTIONS_VERSION = 'pcs-mvl-special-functions-0.1.0';
export const DIRICHLET_SERIES_VALID_HALFPLANE = 'Re(s) > 1';

const fail = (code, message) => { throw new MathError(code, message); };

/* ------------------------------------------------------------------ *
 * Exact rational Bernoulli numbers (BigInt). Used by Euler–Maclaurin.
 * Computing them exactly removes one whole class of silent error.
 * ------------------------------------------------------------------ */
const babs = (x) => (x < 0n ? -x : x);
const bgcd = (a, b) => { a = babs(a); b = babs(b); while (b) { [a, b] = [b, a % b]; } return a; };
const rat = (n, d) => { if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return [n / g, d / g]; };
const radd = (a, b) => rat(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const rmul = (a, b) => rat(a[0] * b[0], a[1] * b[1]);

const bernoulliCache = [[1n, 1n]];
/** B_m with B_1 = -1/2. Exact. */
export function bernoulli(m) {
  if (!Number.isInteger(m) || m < 0 || m > 4096) fail('RESOURCE_LIMIT', 'Bernoulli index must be an integer in 0..4096.');
  for (let i = bernoulliCache.length; i <= m; i++) {
    let sum = [0n, 1n];
    let binom = 1n; // C(i+1, j)
    for (let j = 0; j < i; j++) {
      sum = radd(sum, rmul([binom, 1n], bernoulliCache[j]));
      binom = (binom * BigInt(i + 1 - j)) / BigInt(j + 1);
    }
    bernoulliCache.push(rat(-sum[0], sum[1] * BigInt(i + 1)));
  }
  return bernoulliCache[m];
}

/* ------------------------------------------------------------------ *
 * Context
 * ------------------------------------------------------------------ */
export function createSpecialFunctions({ precision = 50 } = {}) {
  const c = createComplexContext({ precision });
  const D = c.D;
  const toD = (x) => (x instanceof D ? x : new D(String(x)));
  const target = new D(10).pow(-(precision + 3));

  const record = (fields) => Object.freeze({ precision, ...fields });

  /* ---------------- Gamma, by Spouge's approximation ---------------- */
  // Spouge's coefficients suffer internal cancellation, so they are built at a
  // deliberately higher precision and the loss is budgeted, not assumed away.
  const spougeA = Math.ceil(c.workingPrecision * 1.26) + 2;
  const SP = D.clone({ precision: c.workingPrecision + spougeA + 10 });
  const spougeCoefficients = (() => {
    const coefficients = [new SP(2).times(SP.acos(-1)).sqrt()];
    let factorial = new SP(1);
    for (let k = 1; k < spougeA; k++) {
      if (k > 1) factorial = factorial.times(k - 1);
      const ak = new SP(spougeA - k);
      const term = ak.pow(new SP(k).minus('0.5')).times(ak.exp()).div(factorial);
      coefficients.push(k % 2 === 1 ? term : term.neg());
    }
    return coefficients;
  })();
  const spougeErrorBound = new D(spougeA).sqrt().pow(-1)
    .times(new D(2).times(c.pi).pow(-(spougeA + 0.5)));

  function gammaPositive(z) {
    // Re(z) > 0 required by the stated Spouge error bound.
    const zm1 = c.sub(z, c.ONE);
    let series = c.C(spougeCoefficients[0].toString());
    for (let k = 1; k < spougeA; k++) {
      series = c.add(series, c.div(c.C(spougeCoefficients[k].toString()), c.add(zm1, c.C(k))));
    }
    const za = c.add(zm1, c.C(spougeA));
    return c.mul(c.mul(c.pow(za, c.sub(z, c.C('0.5'))), c.exp(c.neg(za))), series);
  }

  /** Gamma(z), principal, with reflection for Re(z) <= 0. */
  function gamma(input) {
    const z = c.parse(input);
    const base = {
      function: 'gamma', domain: 'All complex z except the non-positive integers',
      singularities: 'Simple poles at z = 0, -1, -2, ...',
      branch: 'Single-valued; no branch cut',
      limitations: ['Spouge truncation bound applies to Re(z) > 0; values with Re(z) <= 0 inherit it through the reflection formula and additionally through sin(pi z).'],
    };
    if (z.im.isZero() && z.re.isInteger() && !z.re.isPositive()) {
      return record({ ...base, status: 'POLE', method: 'EXACT_POLE_DETECTION', convergence: 'N/A', truncationError: null, value: null, note: `Gamma has a simple pole at z = ${z.re.toString()}.` });
    }
    if (z.re.gt(0)) {
      return record({ ...base, status: 'VALUE', method: `SPOUGE_a=${spougeA}`, convergence: 'Absolutely convergent finite sum; bound valid for Re(z) > 0', truncationError: spougeErrorBound.toSignificantDigits(5).toString(), value: c.round(gammaPositive(z)) });
    }
    // Gamma(z) = pi / ( sin(pi z) * Gamma(1 - z) )
    const piz = c.mul(c.C(c.pi.toString()), z);
    const s = c.sin(piz);
    if (c.isZero(s)) return record({ ...base, status: 'POLE', method: 'REFLECTION', convergence: 'N/A', truncationError: null, value: null });
    const value = c.div(c.C(c.pi.toString()), c.mul(s, gammaPositive(c.sub(c.ONE, z))));
    return record({ ...base, status: 'VALUE', method: `REFLECTION_THEN_SPOUGE_a=${spougeA}`, convergence: 'Reflection formula; exact identity', truncationError: spougeErrorBound.toSignificantDigits(5).toString(), value: c.round(value) });
  }

  /* ---------------- Dirichlet eta, by Borwein's algorithm ---------------- */
  // d_k are integers, so they are built exactly with BigInt: the coefficient
  // step contributes no rounding error at all.
  // d_k = sum_{j=0}^{k} n (n+j-1)! 4^j / ( (n-j)! (2j)! ). Each term is an
  // integer; BigInt division is checked to be exact so no rounding can hide.
  const borweinD = (n) => {
    const d = [];
    let total = 0n;
    for (let k = 0; k <= n; k++) {
      let numerator = BigInt(n);
      for (let i = n - k + 1; i <= n + k - 1; i++) numerator *= BigInt(i);
      numerator *= 4n ** BigInt(k);
      let denominator = 1n;
      for (let i = 1; i <= 2 * k; i++) denominator *= BigInt(i);
      if (numerator % denominator !== 0n) fail('NUMERICAL_ERROR', 'Borwein coefficient is not integral; the recurrence was applied incorrectly.');
      total += numerator / denominator;
      d.push(total);
    }
    return d;
  };

  const borweinTerms = (sIm) => {
    const t = Math.abs(Number(sIm));
    // |gamma_n| <= 3/(3+sqrt8)^n * (1+2t) e^{pi t/2} / |Gamma(s)| ; solve for n.
    const needed = (precision + 6) + (Math.PI / 2) * t / Math.LN10 + Math.log10(1 + 2 * t);
    return Math.max(8, Math.ceil(needed / Math.log10(3 + Math.sqrt(8))) + 4);
  };

  /** Dirichlet eta(s) = sum (-1)^(n-1) n^(-s). Converges for Re(s) > 0. */
  function eta(input, { n = null } = {}) {
    const s = c.parse(input);
    const terms = n ?? borweinTerms(s.im.toNumber());
    if (terms > 4000) fail('RESOURCE_LIMIT', 'Borwein term count exceeds the 4000-term budget; reduce precision or |Im s|.');
    const d = borweinD(terms), dn = d[terms];
    let sum = c.ZERO;
    for (let k = 0; k < terms; k++) {
      const coefficient = new D((dn - d[k]).toString()).div(new D(dn.toString()));
      const t = c.div(c.C(coefficient.toString()), c.pow(c.C(k + 1), s));
      sum = k % 2 === 0 ? c.add(sum, t) : c.sub(sum, t);
    }
    const bound = new D(3).div(new D(3).plus(new D(8).sqrt()).pow(terms))
      .times(new D(1).plus(s.im.abs().times(2)))
      .times(c.pi.div(2).times(s.im.abs()).exp());
    return record({
      function: 'dirichlet_eta', status: 'VALUE', value: c.round(sum),
      method: `BORWEIN_ALGORITHM_3_n=${terms}`,
      domain: 'Entire function of s',
      singularities: 'None',
      branch: 'Single-valued',
      convergence: 'Alternating series, convergent for Re(s) > 0; Borwein acceleration extends the usable region and supplies the bound below',
      truncationError: bound.toSignificantDigits(5).toString() + ' / |Gamma(s)|',
      limitations: ['The bound as published is stated for Re(s) >= 1/2. Outside that half-plane the returned value is still computed but the bound is not claimed.'],
    });
  }

  /* ---------------- Hurwitz zeta, by Euler–Maclaurin ---------------- */
  /** zeta(s, a) for Re(a) > 0, s != 1. Independent of the eta route. */
  function hurwitzZeta(input, aInput, { N = null, M = null } = {}) {
    const s = c.parse(input), a = c.parse(aInput);
    if (!a.im.isZero() || !a.re.gt(0)) fail('DOMAIN', 'This Hurwitz implementation requires a real a > 0.');
    if (s.im.isZero() && s.re.eq(1)) {
      return record({ function: 'hurwitz_zeta', status: 'POLE', value: null, method: 'EXACT_POLE_DETECTION', domain: 'All complex s except s = 1', singularities: 'Simple pole at s = 1 with residue 1', branch: 'Single-valued', convergence: 'N/A', truncationError: null, limitations: [] });
    }
    const m = M ?? Math.max(8, Math.ceil(precision * 0.75) + 4);
    let bigN = N ?? Math.max(12, Math.ceil(Math.abs(s.re.toNumber()) + Math.abs(s.im.toNumber()) + 2 * m));
    if (bigN > 20000 || m > 2000) fail('RESOURCE_LIMIT', 'Euler-Maclaurin parameters exceed the configured budget.');

    const compute = (bn, mm) => {
      let head = c.ZERO;
      for (let k = 0; k < bn; k++) head = c.add(head, c.pow(c.add(a, c.C(k)), c.neg(s)));
      const Na = c.add(a, c.C(bn));
      const tail = c.div(c.pow(Na, c.sub(c.ONE, s)), c.sub(s, c.ONE));
      const half = c.mul(c.C('0.5'), c.pow(Na, c.neg(s)));
      let corr = c.ZERO, pochhammer = c.ONE; // (s)_{2j-1}
      let lastTerm = null;
      for (let j = 1; j <= mm; j++) {
        // (s)_{2j-1} = s (s+1) ... (s+2j-2)
        pochhammer = j === 1 ? c.C(s.re, s.im) : c.mul(c.mul(pochhammer, c.add(s, c.C(2 * j - 3))), c.add(s, c.C(2 * j - 2)));
        const [bn2, bd2] = bernoulli(2 * j);
        let factorial = new D(1);
        for (let i = 2; i <= 2 * j; i++) factorial = factorial.times(i);
        const coefficient = new D(bn2.toString()).div(new D(bd2.toString())).div(factorial);
        lastTerm = c.mul(c.mul(c.C(coefficient.toString()), pochhammer), c.pow(Na, c.neg(c.add(s, c.C(2 * j - 1)))));
        corr = c.add(corr, lastTerm);
      }
      return { value: c.add(c.add(c.add(head, tail), half), corr), lastTerm, Na };
    };

    let result = compute(bigN, m), guard = 0;
    // Grow N until the last retained Euler-Maclaurin term is below target.
    while (c.abs(result.lastTerm).gt(target) && guard++ < 6 && bigN < 20000) {
      bigN = Math.min(20000, bigN * 2);
      result = compute(bigN, m);
    }
    return record({
      function: 'hurwitz_zeta', status: 'VALUE', value: c.round(result.value),
      method: `EULER_MACLAURIN_N=${bigN}_M=${m}`,
      domain: 'All complex s except s = 1; real a > 0',
      singularities: 'Simple pole at s = 1',
      branch: 'Principal powers (a+k)^(-s) via exp(-s log(a+k)) with a+k > 0, so no branch ambiguity arises',
      convergence: 'Asymptotic (Euler-Maclaurin). Not a convergent series: accuracy is governed by the last retained term, reported below.',
      truncationError: c.abs(result.lastTerm).toSignificantDigits(5).toString(),
      truncationErrorMeaning: 'Magnitude of the last retained Euler-Maclaurin correction term. This is the standard practical estimate, NOT a proved remainder bound.',
      limitations: ['Euler-Maclaurin gives the analytic continuation; it does not certify it. The estimate above is a last-term estimate, not a certified bound.'],
    });
  }

  /* ---------------- Digamma, by Euler-Maclaurin ---------------- */
  /** psi(z) = Gamma'(z)/Gamma(z), for Re(z) > 0. Needed because every Hurwitz
   *  term has a pole at s = 1 while a non-principal L-function does not: the
   *  poles cancel, and what survives is the digamma value. */
  function digamma(input, { N = null, M = null } = {}) {
    const z = c.parse(input);
    if (!z.re.gt(0)) fail('DOMAIN', 'This digamma implementation requires Re(z) > 0.');
    const m = M ?? Math.max(8, Math.ceil(precision * 0.75) + 4);
    const bigN = N ?? Math.max(12, Math.ceil(Math.abs(z.re.toNumber()) + Math.abs(z.im.toNumber()) + 2 * m));
    let head = c.ZERO;
    for (let k = 0; k < bigN; k++) head = c.add(head, c.div(c.ONE, c.add(z, c.C(k))));
    const w = c.add(z, c.C(bigN));
    let value = c.sub(c.sub(c.log(w), c.div(c.ONE, c.mul(c.C(2), w))), head);
    let lastTerm = null;
    for (let j = 1; j <= m; j++) {
      const [bn, bd] = bernoulli(2 * j);
      const coefficient = new D(bn.toString()).div(new D(bd.toString())).div(2 * j);
      lastTerm = c.mul(c.C(coefficient.toString()), c.pow(w, c.C(-2 * j)));
      value = c.sub(value, lastTerm);
    }
    return record({
      function: 'digamma', status: 'VALUE', value: c.round(value),
      method: `EULER_MACLAURIN_N=${bigN}_M=${m}`,
      domain: 'Re(z) > 0 in this implementation; poles of psi lie at the non-positive integers',
      singularities: 'Simple poles at z = 0, -1, -2, ...',
      branch: 'Principal logarithm of z + N, which has positive real part, so no branch cut is crossed',
      convergence: 'Asymptotic (Euler-Maclaurin); accuracy governed by the last retained term',
      truncationError: c.abs(lastTerm).toSignificantDigits(5).toString(),
      truncationErrorMeaning: 'Magnitude of the last retained correction term; a practical estimate, not a proved bound.',
      limitations: [],
    });
  }

  /* ---------------- Riemann zeta ---------------- */
  /** zeta(s). Two independent routes; neither is the Dirichlet series. */
  function zeta(input, { method = 'ETA' } = {}) {
    const s = c.parse(input);
    const base = {
      function: 'riemann_zeta',
      domain: 'All complex s except s = 1',
      singularities: 'Simple pole at s = 1 with residue 1',
      branch: 'Single-valued',
      dirichletSeriesNote: `The Dirichlet series sum n^(-s) is valid only for ${DIRICHLET_SERIES_VALID_HALFPLANE} and is deliberately not used here.`,
    };
    if (s.im.isZero() && s.re.eq(1)) {
      return record({ ...base, status: 'POLE', value: null, method: 'EXACT_POLE_DETECTION', convergence: 'N/A', truncationError: null, limitations: [] });
    }
    if (method === 'EULER_MACLAURIN') {
      const h = hurwitzZeta(s, 1);
      return record({ ...base, status: h.status, value: h.value, method: 'HURWITZ_' + h.method, convergence: h.convergence, truncationError: h.truncationError, truncationErrorMeaning: h.truncationErrorMeaning, limitations: h.limitations });
    }
    if (method !== 'ETA') fail('UNSUPPORTED', 'zeta method must be ETA or EULER_MACLAURIN.');

    // Below the critical line the eta route loses its published bound; reflect.
    if (s.re.lt('0.5')) {
      const oneMinus = c.sub(c.ONE, s);
      const inner = zeta(oneMinus, { method: 'ETA' });
      if (inner.status !== 'VALUE') {
        // s = 0 is the only point where 1 - s lands on zeta's pole. There the
        // functional equation is 0 * infinity: sin(pi s/2) vanishes while
        // zeta(1-s) diverges. The eta identity is finite there, so it is used,
        // and the substitution is named in the method rather than hidden.
        if (s.im.isZero() && s.re.isZero()) {
          const e0 = eta(s);
          const value0 = c.div(c.parse(e0.value), c.sub(c.ONE, c.pow(c.C(2), c.ONE)));
          return record({
            ...base, status: 'VALUE', value: c.round(value0),
            method: 'ETA_AT_ZERO_BECAUSE_FUNCTIONAL_EQUATION_IS_INDETERMINATE',
            convergence: 'At s = 0 the functional equation gives 0 * infinity. zeta(0) = eta(0)/(1 - 2) is used instead; both sides are the same analytic function.',
            truncationError: e0.truncationError,
            limitations: [...e0.limitations, 'Borwein\'s published bound is stated for Re(s) >= 1/2; at s = 0 the value is computed by the same accelerated series but the bound is not claimed.'],
          });
        }
        return record({ ...base, status: inner.status, value: null, method: 'FUNCTIONAL_EQUATION', convergence: 'N/A', truncationError: null, limitations: [] });
      }
      const g = gamma(oneMinus);
      if (g.status !== 'VALUE') return record({ ...base, status: g.status, value: null, method: 'FUNCTIONAL_EQUATION', convergence: 'N/A', truncationError: null, limitations: [] });
      const piC = c.C(c.pi.toString());
      const value = c.mul(c.mul(c.mul(c.pow(c.C(2), s), c.pow(piC, c.sub(s, c.ONE))),
        c.sin(c.div(c.mul(piC, s), c.C(2)))),
        c.mul(c.parse(g.value), c.parse(inner.value)));
      return record({
        ...base, status: 'VALUE', value: c.round(value),
        method: 'FUNCTIONAL_EQUATION_OVER_' + inner.method,
        convergence: 'Exact identity zeta(s) = 2^s pi^(s-1) sin(pi s/2) Gamma(1-s) zeta(1-s), applied because Re(s) < 1/2',
        truncationError: `${inner.truncationError} (reflected) + Gamma: ${g.truncationError}`,
        limitations: ['Errors from the reflected eta evaluation and from Gamma both propagate; they are reported separately rather than combined into one number.'],
      });
    }
    const e = eta(s);
    const denominator = c.sub(c.ONE, c.pow(c.C(2), c.sub(c.ONE, s)));
    if (c.abs(denominator).lt(new D(10).pow(-(precision - 4)))) {
      return record({ ...base, status: 'INDETERMINATE_FORM', value: null, method: 'ETA_OVER_ONE_MINUS_TWO_POW',
        convergence: 'N/A', truncationError: null,
        note: 'At s = 1 + 2*pi*i*k/ln2 the factor 1 - 2^(1-s) vanishes. eta(s)/(1-2^(1-s)) is 0/0 there for k != 0; this implementation refuses rather than dividing.',
        limitations: [] });
    }
    return record({
      ...base, status: 'VALUE', value: c.round(c.div(c.parse(e.value), denominator)),
      method: 'ETA_' + e.method + '_OVER_ONE_MINUS_TWO_POW',
      convergence: 'eta converges for Re(s) > 0; zeta = eta/(1 - 2^(1-s)) is an exact identity away from the zeros of the denominator',
      truncationError: e.truncationError,
      limitations: [...e.limitations, 'Division by 1 - 2^(1-s) amplifies the eta error near that factor\'s zeros.'],
    });
  }

  return Object.freeze({
    version: SPECIAL_FUNCTIONS_VERSION, precision, complex: c,
    gamma, eta, zeta, hurwitzZeta, digamma, bernoulli,
    DIRICHLET_SERIES_VALID_HALFPLANE,
  });
}
