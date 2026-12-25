import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { CHECKS, MARKS, PLACES, TIERS, counts, latin, nameOf, number, place, select, sorted, say, warnings } from './library.mjs';

const at = (f) => new URL(f, import.meta.url);
const data = JSON.parse(readFileSync(at('./data.json'), 'utf8'));
const E = data.entries;

test('every entry can be shown: a mark, a check, a level, a field, names, a formula and a place', () => {
  assert.equal(new Set(E.map((x) => x.i)).size, E.length);
  for (const x of E) {
    assert.ok(MARKS[x.j] && CHECKS[x.c] && TIERS.en[x.t] && x.F && x.f && x.e && x.z && (x.m || x.x), x.i);
    if (x.k === 'f') assert.ok(['NEEDS_SOURCE', 'IN_RECORD'].includes(x.l) || (PLACES[x.l] && x.s), x.i);
    assert.match(x.i, /^[A-Z][A-Z0-9-]+$/);
  }
});

test('nothing is called passed when less than that was done', () => {
  for (const x of E) {
    if (['UNITS_ONLY', 'NOTHING', 'REARRANGED'].includes(x.c)) assert.notEqual(x.j, 'PASSED', x.i);
    if (x.c === 'INSTANCES') assert.notEqual(x.j, 'PASSED', x.i);
    if (/RIEMANN-HYP|ZEROS-ON-LINE|BSD|HODGE-NUMBERS|HASSE/.test(x.i)) assert.notEqual(x.j, 'PASSED', x.i);
  }
  assert.ok(E.filter((x) => x.k === 'f' && x.o === 0).every((x) => x.j !== 'PASSED'), 'the 44 original formulas were checked on one example each');
  assert.ok(E.some((x) => /ZEROS-ON-LINE/.test(x.i)) && E.some((x) => /BSD/.test(x.i)));
});

test('a model that is off by more than its own tolerance would be seen: every result is near what was expected', () => {
  for (const x of E.filter((y) => y.k === 'm' && y.j === 'PASSED')) for (const r of x.R) assert.ok(Math.abs(r[1] - r[2]) <= Math.max(0.06 * Math.abs(r[2]), 0.06), `${x.i} ${r}`);
});

test('search and filters', () => {
  assert.equal(select(E, {}).length, E.length);
  assert.ok(select(E, { q: 'snell' }).length > 0 && select(E, { q: '重力' }).length > 0);
  assert.equal(select(E, { q: 'no such formula at all' }).length, 0);
  let total = 0; for (const j of Object.keys(MARKS)) { const got = select(E, { j }); total += got.length; assert.ok(got.every((x) => x.j === j)); }
  assert.equal(total, E.length);
  assert.ok(select(E, { k: 'm', o: '0' }).every((x) => x.k === 'm' && x.o === 0));
  assert.equal(select([{ ...E[0], j: 'FAILED' }], { j: 'FAILED' }).length, 1);
});

test('the counts add up, and the original entries come first', () => {
  const N = counts(E); assert.equal(N.flatMap((r) => r[2]).reduce((a, b) => a + b, 0), E.length);
  assert.equal(sorted(E)[0].o, 0); assert.equal(N[0][2].reduce((a, b) => a + b, 0), 44); assert.equal(N[2][2].reduce((a, b) => a + b, 0), 11);
});

test('typeset formulas carry only MathML: no script, no link, no handler', () => {
  const tags = new Set(); for (const x of E) if (x.m) { for (const t of x.m.matchAll(/<\/?([a-zA-Z0-9]+)([^>]*)>/g)) { tags.add(t[1].toLowerCase()); assert.doesNotMatch(t[2], /\bon\w+\s*=|href|src|javascript:|style=/i, x.i); } }
  for (const t of tags) assert.match(t, /^(math|semantics|m[a-z]+)$/, t);
});

test('both languages say everything; numbers read well', () => {
  for (const k of ['title', 'how', 'limits', 'search', 'sources', 'failed', 'allMarks']) { assert.ok(say(k, 'en')); assert.ok(say(k, 'zh')); assert.notEqual(say(k, 'en'), say(k, 'zh')); }
  assert.ok(E.every((x) => nameOf(x, 'en') && nameOf(x, 'zh')));
  assert.equal(number(299792458), '2.9979e+8'); assert.equal(number(2), '2'); assert.equal(number(0.1 + 0.2), '0.3');
});

test('there is a way in and a way back, and the page sends nothing', () => {
  assert.match(readFileSync(at('../../index.html'), 'utf8'), /data-formula-library-entry href="\.\/experimental\/formula-library\/"/);
  const page = readFileSync(at('./index.html'), 'utf8'); assert.match(page, /href="\.\.\/\.\.\/"/);
  const code = readFileSync(at('./library.mjs'), 'utf8'); assert.deepEqual([...code.matchAll(/fetch\('([^']+)'/g)].map((m) => m[1]), ['./data.json?v=lib-3']);
  assert.doesNotMatch(code, /XMLHttpRequest|sendBeacon|WebSocket|localStorage|eval\(/);
  assert.doesNotMatch(page + readFileSync(at('./library.css'), 'utf8'), /(src|href)="https?:|url\(/);
});

test('the English page has no Chinese left in it', () => {
  const han = /[\p{Script=Han}\u3000-\u303f\uff00-\uffef]/u; const left = [];
  for (const x of E) {
    const shown = [x.e, x.F, x.g, x.w, x.N ?? x.n, x.m ?? latin(x.X ?? x.x), ...(x.R ?? []).map((r) => r[3]), ...(x.v ?? []).map((v) => (x.k === 'm' ? `${v[0]} ${v[3]}` : `${v[0]} ${v[2]} ${v[3]}`)), x.s];
    for (const t of shown) if (t && han.test(t)) left.push([x.i, t]);
  }
  assert.deepEqual(left.slice(0, 10), [], `${left.length}`);
  assert.ok(data.sources.every((s) => !han.test(JSON.stringify(s))));
  assert.equal(latin('u = f：∂ₜu = 0，f > 0（實）'.replace('實', 'real')), 'u = f: ∂ₜu = 0, f > 0 (real)');
});

test('a place in a source reads in the language of the page, and an entry without a source says so', () => {
  assert.equal(place('A Book, PDF page 12', 'zh'), 'A Book，PDF 第 12 頁'); assert.equal(place('A Book, chapter 6.2', 'zh'), 'A Book，第 6.2 章'); assert.equal(place('A Book, PDF page 12', 'en'), 'A Book, PDF page 12');
  const none = E.filter((x) => x.l === 'NEEDS_SOURCE'); assert.equal(none.length, 37); assert.ok(none.every((x) => !x.s));
  for (const x of E.filter((y) => y.l === 'PAGE')) assert.match(x.s, /, PDF page \d+$/, x.i);
  for (const s of data.sources) assert.match([s.u].flat()[0], /^https?:\/\//, s.t);
});

test('a number outside what was checked is pointed out', () => {
  assert.equal(warnings('+', -1), 'positive'); assert.equal(warnings('+', 2), null); assert.equal(warnings('n', 2.5), 'whole'); assert.equal(warnings('n 1 6', 9), 'outside'); assert.equal(warnings('r -1 1', 0.5), null);
  assert.ok(select(E, { s: 'try' }).length > 1000 && select(E, { s: 'try' }).every((x) => x.q));
});
