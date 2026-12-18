import test from 'node:test';
import assert from 'node:assert/strict';
import { reference, tally, REFERENCE_KINDS } from './reference-values.mjs';
import { createSpecialFunctions } from './special-functions.mjs';

test('a value with no known closed form cannot be recorded as one', () => {
  assert.throws(() => reference({ label: 'zeta(3)', kind: 'CLOSED_FORM', value: '1.2020569' }), (e) => e.code === 'MISSING_IDENTITY');
  assert.throws(() => reference({ label: 'zeta(3)', kind: 'DECIMAL_EXPANSION', value: '1.2020569' }), (e) => e.code === 'MISSING_PROVENANCE');
  assert.throws(() => reference({ label: 'zeta(2)', kind: 'DECIMAL_EXPANSION', value: '1.6449', provenance: 'x', identity: 'pi^2/6' }), (e) => e.code === 'CONFLICTING_REFERENCE');
  assert.throws(() => reference({ label: 'x', kind: 'VIBES', value: '1' }), (e) => e.code === 'UNKNOWN_REFERENCE_KIND');
});

test('the three kinds are counted apart and never summed', () => {
  const refs = [
    reference({ label: 'zeta(2)', kind: 'CLOSED_FORM', value: '1.644934066848226436472415166646025189219', identity: 'zeta(2) = pi^2/6 (Euler)' }),
    reference({ label: 'zeta(3)', kind: 'DECIMAL_EXPANSION', value: '1.202056903159594285399738161511449990765', provenance: "Apery's constant, published expansion; no closed form is known.", digits: 40 }),
    reference({ label: 'first nontrivial zero', kind: 'ZERO_LOCATION', value: '14.134725141734693790457251983562', provenance: 'published zero ordinate' }),
  ];
  const counts = tally(refs);
  assert.deepEqual({ ...counts, combinedTotalMeans: undefined }, { CLOSED_FORM: 1, DECIMAL_EXPANSION: 1, ZERO_LOCATION: 1, combinedTotal: null, combinedTotalMeans: undefined });
  assert.match(counts.combinedTotalMeans, /would hide which one/);
  assert.match(refs[1].doesNotEstablish, /agreement, not proof/);
});

test('each kind is checked against the engine under its own label', () => {
  const sf = createSpecialFunctions({ precision: 60 });
  const agree = (a, b, digits) => {
    const x = String(a), y = String(b);
    return x.slice(0, digits + 2) === y.slice(0, digits + 2);
  };

  // CLOSED_FORM: the identity fixes the value.
  const zeta2 = reference({ label: 'zeta(2)', kind: 'CLOSED_FORM', value: '1.644934066848226436472415166646025189219', identity: 'zeta(2) = pi^2/6' });
  assert.ok(agree(sf.zeta({ re: '2', im: '0' }).value.re, zeta2.value, 38), String(sf.zeta({ re: '2', im: '0' }).value.re));

  // DECIMAL_EXPANSION: no identity exists, so this is agreement only.
  const zeta3 = reference({ label: 'zeta(3)', kind: 'DECIMAL_EXPANSION', value: '1.202056903159594285399738161511449990765', provenance: "Apery's constant, published expansion", digits: 38 });
  assert.ok(agree(sf.zeta({ re: '3', im: '0' }).value.re, zeta3.value, 38));
  const zetaHalf = reference({ label: 'zeta(1/2)', kind: 'DECIMAL_EXPANSION', value: '-1.460354508809586812889499152515298012467', provenance: 'published expansion; no closed form is known', digits: 38 });
  assert.ok(agree(sf.zeta({ re: '0.5', im: '0' }).value.re, zetaHalf.value, 36), String(sf.zeta({ re: '0.5', im: '0' }).value.re));

  assert.equal(REFERENCE_KINDS.DECIMAL_EXPANSION.id, 'DECIMAL_EXPANSION');
});
