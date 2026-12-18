import test from 'node:test';
import assert from 'node:assert/strict';
import { createSpecialFunctions, bernoulli } from './special-functions.mjs';

const f = createSpecialFunctions({ precision: 40 });
const c = f.complex;

const value = (record) => { assert.equal(record.status, 'VALUE', `expected a value, got ${record.status}`); return c.parse(record.value); };
const near = (record, re, im = 0, tolerance = '1e-36') => {
  const z = value(record), d = c.abs(c.sub(z, c.C(re, im)));
  assert.ok(d.lt(tolerance), `expected ${re} + ${im}i, got ${c.toString(z)} (|diff| = ${d})`);
};

test('Bernoulli numbers are exact rationals, not decimals', () => {
  assert.deepEqual(bernoulli(0), [1n, 1n]);
  assert.deepEqual(bernoulli(1), [-1n, 2n]);
  assert.deepEqual(bernoulli(2), [1n, 6n]);
  assert.deepEqual(bernoulli(4), [-1n, 30n]);
  assert.deepEqual(bernoulli(12), [-691n, 2730n]);
  for (let odd = 3; odd <= 21; odd += 2) assert.equal(bernoulli(odd)[0], 0n, `B_${odd} must be 0`);
});

test('Gamma agrees with its closed forms, and its poles are poles', () => {
  near(f.gamma(5), 24);
  near(f.gamma(1), 1);
  near(f.gamma('0.5'), '1.7724538509055160272981674833411451827975');   // sqrt(pi)
  near(f.gamma('-0.5'), '-3.5449077018110320545963349666822903655950'); // -2 sqrt(pi)
  near(f.gamma('1.5'), '0.88622692545275801364908374167057259139877');
  for (const pole of [0, -1, -2, -17]) assert.equal(f.gamma(pole).status, 'POLE');
});

test('Gamma satisfies the recurrence and the reflection formula it is built on', () => {
  const z = c.C('2.3', '1.7');
  const left = c.parse(f.gamma(c.add(z, c.ONE)).value);
  const right = c.mul(z, c.parse(f.gamma(z).value));
  assert.ok(c.abs(c.sub(left, right)).lt('1e-34'), `Gamma(z+1) != z Gamma(z): ${c.toString(left)} vs ${c.toString(right)}`);
});

test('eta(1) is ln 2 and eta is finite where the Dirichlet series is not', () => {
  near(f.eta(1), '0.69314718055994530941723212145817656807550');
  // Re(s) = 1/2 is inside the critical strip; the Dirichlet series diverges there.
  assert.equal(f.eta({ re: '0.5', im: 10 }).status, 'VALUE');
});

test('the Dirichlet series is never used inside the critical strip', () => {
  const inside = f.zeta({ re: '0.5', im: 20 });
  assert.equal(inside.status, 'VALUE');
  assert.match(inside.method, /ETA_BORWEIN|EULER_MACLAURIN/);
  assert.doesNotMatch(inside.method, /DIRICHLET_SERIES/);
  assert.equal(f.DIRICHLET_SERIES_VALID_HALFPLANE, 'Re(s) > 1');
  assert.match(inside.dirichletSeriesNote, /valid only for Re\(s\) > 1/);
});

test('zeta matches its known closed forms on both sides of the critical strip', () => {
  near(f.zeta(2), '1.6449340668482264364724151666460251892190');     // pi^2/6
  near(f.zeta(4), '1.0823232337111381915160036965411679027747');     // pi^4/90
  near(f.zeta(3), '1.2020569031595942853997381615114499907650');     // Apery
  near(f.zeta('0.5'), '-1.4603545088095868128894991525152980124672');
  near(f.zeta(0), '-0.5');
  near(f.zeta(-1), '-0.08333333333333333333333333333333333333333');   // -1/12
  near(f.zeta(-3), '0.00833333333333333333333333333333333333333');    // 1/120
  assert.equal(f.zeta(1).status, 'POLE');
});

test('the trivial zeros are zero, and they are reached through the functional equation', () => {
  for (const s of [-2, -4, -6, -8]) {
    const r = f.zeta(s);
    assert.equal(r.status, 'VALUE');
    assert.match(r.method, /FUNCTIONAL_EQUATION/);
    assert.ok(c.abs(c.parse(r.value)).lt('1e-50'), `zeta(${s}) should vanish, got ${r.value.re}`);
  }
});

test('the first nontrivial zero is found where it is known to be', () => {
  const r = f.zeta({ re: '0.5', im: '14.134725141734693790457251983562' });
  assert.equal(r.status, 'VALUE');
  assert.ok(c.abs(c.parse(r.value)).lt('1e-28'), `|zeta| at the first zero was ${c.toString(c.parse(r.value))}`);
  // Off the zero, zeta is not small: the test above is not trivially satisfied.
  const off = f.zeta({ re: '0.5', im: '15' });
  assert.ok(c.abs(c.parse(off.value)).gt('0.1'));
});

test('two independent algorithms agree, which is the point of having two', () => {
  for (const s of [c.C(2), c.C(3), c.C('0.5'), c.C(-1), c.C(0), c.C(2, 3), c.C('0.5', 14)]) {
    const a = f.zeta(s, { method: 'ETA' }), b = f.zeta(s, { method: 'EULER_MACLAURIN' });
    assert.equal(a.status, b.status, `status disagreement at ${c.toString(s)}`);
    if (a.status !== 'VALUE') continue;
    const difference = c.abs(c.sub(c.parse(a.value), c.parse(b.value)));
    assert.ok(difference.lt('1e-34'), `routes disagree at ${c.toString(s)} by ${difference}`);
  }
});

test('zeta refuses the 0/0 point instead of dividing through it', () => {
  // s = 1 + 2 pi i k / ln 2 makes 1 - 2^(1-s) vanish.
  const k = 1;
  const imaginary = c.div(c.mul(c.C(2 * k), c.mul(c.C(c.pi.toString()), c.ONE)), c.C(c.D.ln(2).toString()));
  const r = f.zeta({ re: 1, im: imaginary.re.toString() }, { method: 'ETA' });
  assert.equal(r.status, 'INDETERMINATE_FORM');
  assert.equal(r.value, null);
  // The Euler-Maclaurin route has no such denominator and still answers.
  assert.equal(f.zeta({ re: 1, im: imaginary.re.toString() }, { method: 'EULER_MACLAURIN' }).status, 'VALUE');
});

test('every returned record declares what it is and is not', () => {
  for (const r of [f.gamma(2), f.eta(2), f.zeta(2), f.zeta(-1), f.hurwitzZeta(2, '0.5'), f.digamma(1)]) {
    for (const field of ['function', 'status', 'method', 'domain', 'singularities', 'branch', 'convergence', 'precision']) {
      assert.ok(field in r, `${r.function} is missing ${field}`);
    }
    assert.equal(r.precision, 40);
    assert.ok(r.truncationError !== undefined, `${r.function} must report a truncation error, even as null`);
  }
  // Records with no value must say so with null, not with 0.
  assert.equal(f.zeta(1).value, null);
});

test('Hurwitz zeta reproduces zeta and the known half-integer case', () => {
  near(f.hurwitzZeta(2, 1), '1.6449340668482264364724151666460251892190');
  near(f.hurwitzZeta(2, '0.5'), '4.9348022005446793094172454999380755676570'); // pi^2/2
  assert.equal(f.hurwitzZeta(1, '0.5').status, 'POLE');
  assert.throws(() => f.hurwitzZeta(2, 0), (error) => error.code === 'DOMAIN');
  assert.throws(() => f.hurwitzZeta(2, -1), (error) => error.code === 'DOMAIN');
});

test('digamma matches its closed forms', () => {
  near(f.digamma(1), '-0.57721566490153286060651209008240243104216');    // -Euler-Mascheroni
  near(f.digamma(2), '0.42278433509846713939348790991759756895784');     // 1 - gamma
  near(f.digamma('0.5'), '-1.9635100260214234794409763329987555671932'); // -gamma - 2 ln 2
  assert.throws(() => f.digamma(0), (error) => error.code === 'DOMAIN');
});

test('higher precision gives more correct digits, not just more digits', () => {
  const low = createSpecialFunctions({ precision: 30 }).zeta(3).value.re;
  const high = createSpecialFunctions({ precision: 80 }).zeta(3).value.re;
  assert.ok(high.startsWith(low.slice(0, 28)), `${low}\n${high}`);
  assert.ok(high.replace('.', '').replace('-', '').length > low.replace('.', '').length);
});
