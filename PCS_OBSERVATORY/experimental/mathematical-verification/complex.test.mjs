import test from 'node:test';
import assert from 'node:assert/strict';
import { createComplexContext, GUARD_DIGITS } from './complex.mjs';
import { createContext } from '../pcs-4d-layered-viewer/geometric-evolution/expression.mjs';

const c = createComplexContext({ precision: 50 });

test('it is the PCS decimal engine, not a second one', () => {
  // Same library, same rounding, same precision window. If this ever stops
  // holding, the complex layer has silently forked the numeric core.
  assert.equal(c.realContext.precision, 50);
  assert.equal(c.workingPrecision, 50 + GUARD_DIGITS);
  assert.equal(c.D.rounding, createContext({ precision: 50 }).D.rounding);
  assert.throws(() => createComplexContext({ precision: 19 }), (error) => error.code === 'PRECISION_LIMIT');
  assert.throws(() => createComplexContext({ precision: 513 }), (error) => error.code === 'PRECISION_LIMIT');
});

test('the real engine refuses sqrt(-1); the complex layer answers it', () => {
  assert.throws(() => createContext({ precision: 50 }).evaluate('sqrt(0-1)'), (error) => error.code === 'DOMAIN');
  assert.deepEqual(c.round(c.sqrt(c.C(-1))), { re: '0', im: '1' });
});

test('undefined stays undefined: nothing is replaced by a finite stand-in', () => {
  for (const [name, run] of [
    ['log(0)', () => c.log(c.ZERO)],
    ['arg(0)', () => c.arg(c.ZERO)],
    ['0^0', () => c.pow(c.ZERO, c.ZERO)],
    ['0^(-1)', () => c.pow(c.ZERO, c.C(-1))],
    ['1/0', () => c.div(c.ONE, c.ZERO)],
  ]) {
    assert.throws(run, (error) => error.name === 'MathError', name + ' must raise, not return a number');
  }
});

test('identities hold to the reported precision', () => {
  const near = (z, re, im, tolerance = '1e-45') => {
    const d = c.abs(c.sub(z, c.C(re, im)));
    assert.ok(d.lt(tolerance), `expected ${re} + ${im}i, got ${c.toString(z)} (|diff| = ${d})`);
  };
  near(c.mul(c.I, c.I), -1, 0);
  near(c.exp(c.mul(c.I, c.C(c.pi.toString()))), -1, 0, '1e-60');
  near(c.pow(c.C(1, 1), c.C(8)), 16, 0);
  near(c.div(c.ONE, c.C(3, 4)), '0.12', '-0.16');
  assert.equal(c.abs(c.C(3, 4)).toString(), '5');
  // Euler: sin(i) = i sinh(1)
  near(c.sin(c.I), 0, '1.1752011936438014568823818505956008151557179813341');
});

test('branch choices are the declared ones, not whatever came out', () => {
  assert.equal(c.branches.arg, 'PRINCIPAL_MINUS_PI_EXCLUSIVE_TO_PI_INCLUSIVE');
  // arg(-1) = +pi, not -pi.
  assert.ok(c.arg(c.C(-1)).isPositive());
  // sqrt picks the root with non-negative real part.
  assert.ok(c.sqrt(c.C(-4)).re.gte(0));
  assert.ok(c.sqrt(c.C(0, -4)).im.isNegative());
  // log is the principal branch: log(z) has imaginary part in (-pi, pi].
  for (const z of [c.C(-1), c.C(1, 1), c.C(-1, -1), c.C(0, -1)]) {
    const imaginary = c.log(z).im;
    assert.ok(imaginary.gt(c.pi.neg()) && imaginary.lte(c.pi));
  }
});

test('an unresolvable phase is refused rather than approximated', () => {
  assert.throws(() => c.sin(c.C('1e100', 0)), (error) => error.code === 'PRECISION_LIMIT');
  assert.throws(() => c.exp(c.C(0, '1e100')), (error) => error.code === 'PRECISION_LIMIT');
});

test('inputs are validated and frozen; a complex value cannot be mutated in place', () => {
  assert.throws(() => c.C('not a number'), (error) => error.code === 'INVALID_NUMBER');
  assert.throws(() => c.C(Infinity), (error) => error.code === 'NON_FINITE');
  assert.throws(() => c.add(c.ONE, { re: 1, im: 1 }), (error) => error.code === 'INVALID_NUMBER');
  const z = c.C(1, 2);
  assert.ok(Object.isFrozen(z));
  const before = c.toString(z);
  try { z.re = c.D(99); } catch { /* strict-mode callers throw; non-strict silently ignore */ }
  assert.equal(c.toString(z), before);
});

test('parse accepts the three input shapes and nothing else', () => {
  assert.equal(c.toString(c.parse([1, 2])), c.toString(c.C(1, 2)));
  assert.equal(c.toString(c.parse({ re: 1, im: 2 })), c.toString(c.C(1, 2)));
  assert.equal(c.toString(c.parse('3.5')), c.toString(c.C('3.5', 0)));
  assert.throws(() => c.parse([1, 2, 3]), (error) => error.code === 'INVALID_NUMBER');
});
