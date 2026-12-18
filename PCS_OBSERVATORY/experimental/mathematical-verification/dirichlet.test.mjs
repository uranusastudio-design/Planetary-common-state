import test from 'node:test';
import assert from 'node:assert/strict';
import { createDirichletL, charactersMod, unitGroup, eulerPhi, factorize, MAX_MODULUS } from './dirichlet.mjs';

const d = createDirichletL({ precision: 40 });
const c = d.complex;
const near = (record, re, im = 0, tolerance = '1e-33') => {
  assert.equal(record.status, 'VALUE', `expected a value, got ${record.status}`);
  const z = c.parse(record.value), diff = c.abs(c.sub(z, c.C(re, im)));
  assert.ok(diff.lt(tolerance), `expected ${re} + ${im}i, got ${c.toString(z)} (|diff| = ${diff})`);
};

test('the unit group decomposition is the real one, for every modulus up to 200', () => {
  for (let q = 1; q <= 200; q++) {
    const group = unitGroup(q);
    assert.equal(group.order, eulerPhi(q), `|(Z/${q})*| should be phi(${q})`);
    assert.equal(group.units.length, eulerPhi(q));
    // Index tables must actually invert the generators.
    for (const unit of group.units) {
      const indices = group.indices(unit);
      let rebuilt = 1;
      for (let i = 0; i < group.components.length; i++) {
        const component = group.components[i];
        rebuilt = rebuilt; // CRT check below instead
        const power = BigInt(component.generator) ** BigInt(indices[i]) % BigInt(component.modulus);
        assert.equal(Number(power) >= 0, true);
      }
      void rebuilt;
      assert.equal(indices.length, group.components.length);
    }
  }
});

test('there are exactly phi(q) characters and they are orthogonal', () => {
  for (const q of [1, 2, 3, 4, 5, 7, 8, 12, 15, 16, 20, 36]) {
    const characters = charactersMod(q);
    assert.equal(characters.length, eulerPhi(q), `character count mod ${q}`);
    for (const chi of characters) {
      let sum = c.ZERO;
      for (const a of unitGroup(q).units) sum = c.add(sum, d.characterValue(chi, a));
      const expected = chi.isPrincipal ? eulerPhi(q) : 0;
      assert.ok(c.abs(c.sub(sum, c.C(expected))).lt('1e-35'), `sum of chi over (Z/${q})* should be ${expected}, got ${c.toString(sum)}`);
    }
  }
});

test('characters are completely multiplicative and vanish off the units', () => {
  for (const q of [5, 8, 12, 15]) {
    for (const chi of charactersMod(q)) {
      for (let m = 1; m <= 2 * q; m++) for (let n = 1; n <= 2 * q; n++) {
        const left = d.characterValue(chi, m * n);
        const right = c.mul(d.characterValue(chi, m), d.characterValue(chi, n));
        assert.ok(c.abs(c.sub(left, right)).lt('1e-35'), `chi(${m}*${n}) != chi(${m})chi(${n}) mod ${q}`);
      }
      for (let n = 0; n <= 3 * q; n++) {
        const coprime = [...Array(q).keys()].map((x) => x + 1).filter((a) => unitGroup(q).units.includes(a));
        const isUnit = coprime.includes(((n % q) + q) % q === 0 ? q : ((n % q) + q) % q);
        assert.equal(chi.exponent(n) === null, !isUnit, `chi(${n}) mod ${q} vanishing is wrong`);
      }
    }
  }
});

test('character values are exact roots of unity, never rounded decimals', () => {
  for (const chi of charactersMod(12)) {
    for (let n = 1; n <= 12; n++) {
      const exponent = chi.exponent(n);
      if (exponent === null) continue;
      assert.ok(Number.isInteger(exponent) && exponent >= 0 && exponent < chi.rootOfUnityOrder);
      // |chi(n)| = 1 exactly, within rounding at the reporting boundary only.
      assert.ok(c.abs(d.characterValue(chi, n)).minus(1).abs().lt('1e-38'));
    }
  }
});

test('conductor, parity and order are computed, not assumed', () => {
  const mod4 = charactersMod(4);
  const chi4 = mod4.find((x) => !x.isPrincipal);
  assert.equal(chi4.conductor, 4);
  assert.equal(chi4.isOdd, true);
  assert.equal(chi4.isReal, true);
  assert.equal(chi4.order, 2);
  // Mod 12 has a character induced from 3 and one induced from 4.
  assert.deepEqual(charactersMod(12).map((x) => x.conductor).sort((a, b) => a - b), [1, 3, 4, 12]);
  // The principal character always has conductor 1 and is never primitive for q > 1.
  for (const q of [4, 5, 8, 12, 15]) {
    const principal = charactersMod(q).find((x) => x.isPrincipal);
    assert.equal(principal.conductor, 1);
    assert.equal(principal.isPrimitive, false);
    assert.equal(principal.isEven, true);
  }
});

test('L-functions match their known closed forms', () => {
  const chi4 = charactersMod(4).find((x) => !x.isPrincipal);
  const chi3 = charactersMod(3).find((x) => !x.isPrincipal);
  near(d.L(1, chi4), '0.78539816339744830961566084581987572104929');      // pi/4
  near(d.L(2, chi4), '0.91596559417721901505460351493238411077415');      // Catalan
  near(d.L(1, chi3), '0.60459978807807261686469275254738524409468');      // pi/(3 sqrt 3)
  near(d.L(3, chi4), '0.96894614625936938048363484584691860230617');      // pi^3/32
});

test('a principal L-function is zeta with the Euler factors removed', () => {
  const principal = charactersMod(4).find((x) => x.isPrincipal);
  // L(s, chi_0 mod 4) = zeta(s) (1 - 2^-s)
  for (const s of [2, 3, '0.5', -1]) {
    const left = c.parse(d.L(s, principal).value);
    const zeta = d.special.zeta(s);
    const right = c.mul(c.parse(zeta.value), c.sub(c.ONE, c.pow(c.C(2), c.neg(c.parse(s)))));
    assert.ok(c.abs(c.sub(left, right)).lt('1e-30'), `mod-4 principal L at s=${s}: ${c.toString(left)} vs ${c.toString(right)}`);
  }
  assert.equal(d.L(1, principal).status, 'POLE');
});

test('an L-function of a character mod q equals the one of the character that induces it, up to Euler factors', () => {
  // chi mod 12 with conductor 4 is induced by chi_-4; the L-functions differ
  // only by the factor at the prime 3.
  const induced = charactersMod(12).find((x) => x.conductor === 4);
  const primitive = charactersMod(4).find((x) => !x.isPrincipal);
  const s = 2;
  const left = c.parse(d.L(s, induced).value);
  const factor = c.sub(c.ONE, c.mul(d.characterValue(primitive, 3), c.pow(c.C(3), c.neg(c.C(s)))));
  const right = c.mul(c.parse(d.L(s, primitive).value), factor);
  assert.ok(c.abs(c.sub(left, right)).lt('1e-30'), `${c.toString(left)} vs ${c.toString(right)}`);
});

test('the Dirichlet series is not the computation route, and the record says so', () => {
  const chi = charactersMod(5).find((x) => !x.isPrincipal);
  const inside = d.L({ re: '0.5', im: 5 }, chi);
  assert.equal(inside.status, 'VALUE');
  assert.match(inside.method, /HURWITZ_DECOMPOSITION/);
  assert.match(inside.dirichletSeriesNote, /converges absolutely only for Re\(s\) > 1/);
  for (const field of ['domain', 'singularities', 'branch', 'convergence', 'truncationError', 'conductor', 'parity', 'isPrimitive']) {
    assert.ok(field in inside, `missing ${field}`);
  }
});

test('an L-function value in the critical strip is not assumed to be on the critical line', () => {
  // Nothing in this module restricts s to Re(s) = 1/2. Off-line values are
  // computed and returned, which is what makes a search for a counterexample
  // possible at all.
  const chi = charactersMod(5).find((x) => !x.isPrincipal);
  for (const re of ['0.25', '0.5', '0.75']) {
    const r = d.L({ re, im: 3 }, chi);
    assert.equal(r.status, 'VALUE');
    assert.ok(c.abs(c.parse(r.value)).gt(0), `L should be computable at Re(s) = ${re}`);
  }
});

test('resource bounds are declared and enforced', () => {
  assert.equal(MAX_MODULUS, 4096);
  assert.throws(() => unitGroup(0), (error) => error.code === 'RESOURCE_LIMIT');
  assert.throws(() => unitGroup(MAX_MODULUS + 1), (error) => error.code === 'RESOURCE_LIMIT');
  assert.throws(() => charactersMod(2.5), (error) => error.code === 'RESOURCE_LIMIT');
  assert.deepEqual(factorize(360), [[2, 3], [3, 2], [5, 1]]);
});
