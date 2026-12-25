import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { attempt, gamma, halfDigit, read, work } from './calc.mjs';

const json = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const E = json('./data.json').entries.filter((x) => x.q);
const CASES = json('./calc-cases.json');
const texts = (env) => Object.fromEntries(Object.entries(env).map(([k, v]) => [k, String(v)]));

test('every formula that can be tried gives the values SymPy gave at 40 digits, for every set of numbers', () => {
  assert.ok(E.length > 1000); assert.deepEqual(E.map((x) => x.i).sort(), Object.keys(CASES).sort());
  const wrong = []; let n = 0; let few = 0;
  for (const x of E) for (const [env, L, R] of CASES[x.i]) for (const [tree, want] of [[x.q.L, L], [x.q.R, R]]) {
    if (want === null) continue;
    const [v, e] = work(tree, env); n += 1;
    if (!(Math.abs(v - want) <= Math.max(1e-11 * Math.abs(want), 4 * e))) wrong.push([x.i, v, want, e]);
    if (e > 1e-6 * Math.abs(v) && Math.abs(want) > 1e-9) few += 1;
  }
  assert.deepEqual(wrong.slice(0, 12), [], `${wrong.length} of ${n}`);
  assert.ok(few <= 10, `the estimate says that digits were lost ${few} times, too often to be useful`);
});

test('the numbers a visitor sees first fit; a changed number does not', () => {
  const bad = []; let caught = 0; let tried = 0;
  for (const x of E) {
    const first = attempt(x.q, texts(x.q.d));
    if (first.state !== (x.q.one ? 'VALUE' : 'FITS') || first.digits < 6 && first.L !== 0 && first.R !== 0) bad.push([x.i, first]);
    if (x.q.one) { tried += 1; const own = { ...texts(x.q.d), [x.q.L]: String(first.R * 1.01) }; if (attempt(x.q, own).state === 'DOES_NOT_FIT') caught += 1; else bad.push([x.i, 'one per cent off was accepted']); assert.equal(attempt(x.q, { ...own, [x.q.L]: String(first.R) }).state, 'FITS', x.i); }
    if (x.q.law) { tried += 1; if (Object.keys(x.q.d).some((k) => attempt(x.q, { ...texts(x.q.d), [k]: String(x.q.d[k] * 1.01 + (x.q.d[k] ? 0 : 1)) }).state === 'DOES_NOT_FIT')) caught += 1; else bad.push([x.i, 'no change was noticed']); }
  }
  assert.deepEqual(bad.slice(0, 12), [], `${bad.length}`); assert.equal(caught, tried);
});

test('numbers are read as people write them, and nothing else is', () => {
  for (const [s, v] of [['3', 3], ['-0.5', -0.5], ['−2', -2], ['6.02e23', 6.02e23], ['6.02×10^23', 6.02e23], ['1.6 x 10^-19', 1.6e-19], ['1/4', 0.25], ['12,000', 12000], ['３．５', 3.5], ['.5', 0.5]]) assert.equal(read(s), v, s);
  for (const s of ['', 'abc', '1+1', 'alert(1)', '1e', '0x10', 'Infinity', '1/2/3', '--1']) assert.ok(Number.isNaN(read(s)), s);
  assert.equal(halfDigit('9.81'), 0.005); assert.equal(halfDigit('12'), 0.5); assert.ok(Math.abs(halfDigit('6.02e23') - 5e20) < 1e6);
});

test('blank, wrong and impossible numbers are said to be so', () => {
  const q = { L: 'F', r: '=', R: ['*', 'm', 'a'], d: { m: 2, a: 3 }, one: 1 };
  assert.deepEqual([attempt(q, { m: '2', a: '9.81' }).R, attempt(q, { m: '2', a: '9.81' }).state], [19.62, 'VALUE']);
  assert.equal(attempt(q, { m: '2', a: '9.81', F: '19.6' }).state, 'FITS'); assert.equal(attempt(q, { m: '2', a: '9.81', F: '19.7' }).state, 'DOES_NOT_FIT');
  assert.deepEqual(attempt(q, { m: '', a: '3' }), { state: 'MISSING', at: 'm' }); assert.deepEqual(attempt(q, { m: 'two', a: '3' }), { state: 'NOT_A_NUMBER', at: 'm' });
  assert.equal(attempt({ L: 'y', r: '=', R: ['^', 'x', -1], d: { x: 1 }, one: 1 }, { x: '0' }).state, 'NO_VALUE'); assert.equal(attempt({ L: 'y', r: '=', R: ['log', 'x'], d: { x: 1 }, one: 1 }, { x: '-1' }).state, 'NO_VALUE');
  assert.throws(() => work(['constructor', 1], {})); assert.throws(() => work('toString', {}));
  const lost = attempt({ L: 'y', r: '=', R: ['+', ['+', 1, 'x'], -1], d: { x: 1 }, one: 1 }, { x: '1.234e-13' }); assert.ok(lost.digits < 5, `lost digits go unnoticed: ${lost.digits}`);
  assert.ok(Math.abs(gamma(0.5) - Math.sqrt(Math.PI)) < 1e-14 && gamma(5) === 24);
});
