/** PCS-MVL · Complex arithmetic.
 *
 * This is NOT a second numerical engine. Every value is a pair of the same
 * Decimal type the PCS expression engine already uses: the context is built by
 * `createContext()` from
 * `../pcs-4d-layered-viewer/geometric-evolution/expression.mjs`, so precision,
 * ROUND_HALF_EVEN rounding, and the engine's refusal to substitute a finite
 * stand-in for an undefined value are inherited rather than redefined.
 *
 * Working precision is carried above the reported precision by GUARD_DIGITS.
 * Results are rounded back to the reported precision only at the boundary, by
 * `round()`. Intermediate values are never rounded down and back up.
 *
 * Branch choices are fixed and stated:
 *   arg(z) in (-pi, pi]      principal argument, atan2(im, re)
 *   log(z)  principal branch, log|z| + i*arg(z); log(0) is UNDEFINED
 *   sqrt(z) principal branch, the root with non-negative real part
 *   z^w = exp(w * log z), principal; 0^0 is UNDEFINED, as in the real engine
 */
import { createContext, MathError } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';

export const COMPLEX_VERSION = 'pcs-mvl-complex-0.1.0';
export const GUARD_DIGITS = 20;
export const BRANCHES = Object.freeze({
  arg: 'PRINCIPAL_MINUS_PI_EXCLUSIVE_TO_PI_INCLUSIVE',
  log: 'PRINCIPAL',
  sqrt: 'PRINCIPAL_NON_NEGATIVE_REAL_PART',
  pow: 'PRINCIPAL_VIA_EXP_LOG',
});

const fail = (code, message) => { throw new MathError(code, message); };

/** Build a complex context on top of a PCS expression context. */
export function createComplexContext({ precision = 50 } = {}) {
  const reported = createContext({ precision });          // validates 20..512
  const workingPrecision = precision + GUARD_DIGITS;
  if (workingPrecision > 512 + GUARD_DIGITS) fail('PRECISION_LIMIT', 'Working precision out of range.');
  const D = reported.D.clone({ precision: workingPrecision });

  const dec = (value) => {
    if (value instanceof D) return value;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) fail('NON_FINITE', 'Non-finite numbers are not admissible complex components.');
      return new D(value);
    }
    if (typeof value === 'string') {
      if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(value.trim())) {
        fail('INVALID_NUMBER', `Complex components must be finite decimal strings: ${value}`);
      }
      const n = new D(value.trim());
      if (!n.isFinite()) fail('NUMERICAL_RANGE', 'Component outside the representable decimal range.');
      if (n.isZero() && /[1-9]/.test(value.split(/[eE]/)[0])) fail('UNDERFLOW', 'A nonzero component underflowed; it was not replaced by zero.');
      return n;
    }
    if (value && typeof value === 'object' && value.constructor && typeof value.toString === 'function' && value.d) return new D(value.toString());
    fail('INVALID_NUMBER', 'Complex components must be decimal strings, finite numbers or Decimals.');
  };

  const ensure = (x, what = 'Value') => {
    if (x.isNaN()) fail('DOMAIN', `${what} is undefined here.`);
    if (!x.isFinite()) fail('OVERFLOW', `${what} exceeded the representable decimal range.`);
    return x;
  };

  /** A complex number. Components are working-precision Decimals. */
  const C = (re, im = 0) => Object.freeze({ re: dec(re), im: dec(im), __pcsComplex: true });
  const isC = (z) => Boolean(z && z.__pcsComplex);
  const need = (z) => { if (!isC(z)) fail('INVALID_NUMBER', 'Expected a complex value from this context.'); return z; };

  const ZERO = C(0), ONE = C(1), I = C(0, 1);

  const add = (a, b) => C(need(a).re.plus(need(b).re), a.im.plus(b.im));
  const sub = (a, b) => C(need(a).re.minus(need(b).re), a.im.minus(b.im));
  const neg = (a) => C(need(a).re.neg(), a.im.neg());
  const conj = (a) => C(need(a).re, a.im.neg());
  const isZero = (a) => need(a).re.isZero() && a.im.isZero();
  const eqExact = (a, b) => need(a).re.eq(need(b).re) && a.im.eq(b.im);

  const mul = (a, b) => {
    need(a); need(b);
    return C(
      ensure(a.re.times(b.re).minus(a.im.times(b.im)), 'Product real part'),
      ensure(a.re.times(b.im).plus(a.im.times(b.re)), 'Product imaginary part'),
    );
  };

  const div = (a, b) => {
    need(a); need(b);
    if (isZero(b)) fail('DIVISION_BY_ZERO', 'Division by complex zero.');
    // Smith's method: scale by the larger component to avoid intermediate overflow.
    if (b.re.abs().gte(b.im.abs())) {
      const r = b.im.div(b.re), d = b.re.plus(b.im.times(r));
      return C(ensure(a.re.plus(a.im.times(r)).div(d), 'Quotient'), ensure(a.im.minus(a.re.times(r)).div(d), 'Quotient'));
    }
    const r = b.re.div(b.im), d = b.re.times(r).plus(b.im);
    return C(ensure(a.re.times(r).plus(a.im).div(d), 'Quotient'), ensure(a.im.times(r).minus(a.re).div(d), 'Quotient'));
  };

  /** |z|, computed without squaring both components. */
  const abs = (a) => {
    need(a);
    if (a.im.isZero()) return a.re.abs();
    if (a.re.isZero()) return a.im.abs();
    const x = a.re.abs(), y = a.im.abs(), big = D.max(x, y), small = D.min(x, y);
    return ensure(big.times(small.div(big).pow(2).plus(1).sqrt()), 'Modulus');
  };

  const abs2 = (a) => ensure(need(a).re.pow(2).plus(a.im.pow(2)), 'Squared modulus');

  /** Principal argument in (-pi, pi]. arg(0) is undefined, not 0. */
  const arg = (a) => {
    need(a);
    if (isZero(a)) fail('UNDEFINED', 'arg(0) has no defined direction; no zero was substituted.');
    return D.atan2(a.im, a.re);
  };

  // Phase guard mirroring the real engine's: an unreduced huge phase cannot be
  // resolved at this precision, and we refuse rather than return noise.
  const phaseGuard = (x, where) => {
    if (x.abs().gt(0) && x.e > workingPrecision - 16) {
      fail('PRECISION_LIMIT', `Unreduced phase in ${where} exceeds the reliable precision at ${precision} digits.`);
    }
    return x;
  };

  const exp = (a) => {
    need(a);
    if (a.re.abs().gt('2.072326583694641e16')) fail(a.re.isNegative() ? 'UNDERFLOW' : 'OVERFLOW', 'Complex exponential exceeds the representable range.');
    phaseGuard(a.im, 'exp');
    const m = ensure(a.re.exp(), 'Exponential magnitude');
    if (m.isZero() && !a.re.isZero()) fail('UNDERFLOW', 'Exponential underflowed; no zero was substituted.');
    return C(ensure(m.times(a.im.cos()), 'Exponential'), ensure(m.times(a.im.sin()), 'Exponential'));
  };

  const log = (a) => {
    need(a);
    if (isZero(a)) fail('UNDEFINED', 'log(0) is undefined; the principal branch has a singularity at the origin.');
    return C(ensure(abs(a).ln(), 'Logarithm'), arg(a));
  };

  const sqrt = (a) => {
    need(a);
    if (isZero(a)) return ZERO;
    if (a.im.isZero() && a.re.isPositive()) return C(a.re.sqrt(), 0);
    const r = abs(a);
    const re = r.plus(a.re).div(2).sqrt();
    const im = r.minus(a.re).div(2).sqrt();
    return C(re, a.im.isNegative() ? im.neg() : im);
  };

  /** z^w, principal branch. Integer exponents of a nonzero base are exact-path. */
  const pow = (a, b) => {
    need(a); need(b);
    if (isZero(a) && isZero(b)) fail('UNDEFINED', '0^0 is undefined in this laboratory, as in the real engine.');
    if (isZero(a)) {
      if (b.im.isZero() && b.re.isPositive()) return ZERO;
      fail('DOMAIN', 'Zero raised to a non-positive or complex power is undefined.');
    }
    if (b.im.isZero() && b.re.isInteger() && b.re.abs().lte(4096)) {
      let result = ONE, base = a, n = b.re.abs().toNumber();
      while (n > 0) { if (n & 1) result = mul(result, base); base = mul(base, base); n >>= 1; }
      return b.re.isNegative() ? div(ONE, result) : result;
    }
    return exp(mul(b, log(a)));
  };

  const sin = (a) => {
    need(a); phaseGuard(a.re, 'sin');
    return C(ensure(a.re.sin().times(a.im.cosh()), 'sin'), ensure(a.re.cos().times(a.im.sinh()), 'sin'));
  };
  const cos = (a) => {
    need(a); phaseGuard(a.re, 'cos');
    return C(ensure(a.re.cos().times(a.im.cosh()), 'cos'), ensure(a.re.sin().times(a.im.sinh()).neg(), 'cos'));
  };

  const pi = (() => { const G = D.clone({ precision: workingPrecision + 10 }); return new D(G.acos(-1).toString()); })();

  /** Round to the reported precision and return plain decimal strings. */
  const round = (a) => {
    need(a);
    const r = a.re.toSignificantDigits(precision), i = a.im.toSignificantDigits(precision);
    return Object.freeze({ re: r.toString(), im: i.toString() });
  };

  const toString = (a) => { const r = round(a); return r.im.startsWith('-') ? `${r.re} - ${r.im.slice(1)}i` : `${r.re} + ${r.im}i`; };

  /** Parse "a+bi"-free input: {re, im} | [re, im] | number | decimal string. */
  const parse = (value) => {
    if (isC(value)) return value;
    if (Array.isArray(value)) { if (value.length !== 2) fail('INVALID_NUMBER', 'A complex pair needs exactly two components.'); return C(value[0], value[1]); }
    if (value && typeof value === 'object' && ('re' in value || 'im' in value)) return C(value.re ?? 0, value.im ?? 0);
    return C(value, 0);
  };

  return Object.freeze({
    version: COMPLEX_VERSION, branches: BRANCHES,
    precision, workingPrecision, guardDigits: GUARD_DIGITS,
    D, realContext: reported,
    C, I, ZERO, ONE, pi, isComplex: isC, parse,
    add, sub, mul, div, neg, conj, isZero, eqExact,
    abs, abs2, arg, exp, log, sqrt, pow, sin, cos,
    round, toString,
  });
}
