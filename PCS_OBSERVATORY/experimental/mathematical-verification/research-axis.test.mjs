/* The research axis: the checks, a second calculation, the table and the page. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { AXES, LEVEL, SOURCES, PROBLEMS, CLAY_STATUS, VERDICT, CHECK_TEXT, heatEstablished, judge } from './research-axis/axis.mjs';
import { CHECKS, CURVE_11, CURVE_37, EARTH_DATA, balanceTemperature, clauseEnergy, curveCoefficients, eigenvalues, heatOnSurface, heatTrace, readShapeFromHeat, runCheck } from './research-axis/checks.mjs';
import { CENSUS } from './research-axis/official-text-census.mjs';
import { codeOnly, pageGraph, unguardedNodeGlobals } from './test-support/page-graph.mjs';

const HERE = new URL('./research-axis/', import.meta.url);
const read = (name) => readFileSync(new URL(name, HERE), 'utf8');
const outcomes = new Map(Object.keys(CHECKS).map((id) => [id, runCheck(id)]));
const second = JSON.parse(read('./cross-check-results.json')).results;
const near = (a, b, within, label) => assert.ok(Math.abs(a - b) <= within, `${label}: ${a} against ${b}`);

for (const [id, outcome] of outcomes) test(`${id}: the claim holds and the wrong version is refused`, () => {
  assert.ok(outcome.holds, `residual ${outcome.residual} over ${outcome.tolerance}`);
  assert.ok(outcome.controlRefused, `the control passed, at ${outcome.control}`);
  assert.equal(outcome.record.verification, 'NUMERICAL_PASS');
});

test('a second calculation, sharing no code, finds the same numbers', () => {
  assert.deepEqual(Object.keys(second).sort(), Object.keys(CHECKS).sort());
  for (const [id, { exact, values }] of Object.entries(second)) {
    assert.notEqual(exact, false, id);
    const mine = outcomes.get(id).values;
    if (id.startsWith('bsd/')) {
      for (const curve of ['a37', 'a11']) assert.deepEqual(values.primes.map((p) => mine[curve][p - 1]), values[curve], curve);
    } else if (id.startsWith('p-vs-np/')) {
      assert.deepEqual([values.satisfiable, values.impossible], [Math.round(mine.satisfiableCold) === 0, Math.round(mine.impossibleCold) === 0]);
    } else for (const [name, value] of Object.entries(values)) {
      if (Array.isArray(value)) assert.deepEqual(mine[name], value, `${id} ${name}`);
      else if (name in mine) near(mine[name], value, 1e-9 * Math.max(1, Math.abs(value)), `${id} ${name}`);
    }
  }
});

const python = process.env.MVL_PYTHON;
test('the second calculation, run again here, gives what is recorded', { skip: python ? false : 'no local sympy venv' }, () => {
  const run = spawnSync(python, [fileURLToPath(new URL('./cross_check.py', HERE))], { encoding: 'utf8', timeout: 120_000 });
  assert.equal(run.status, 0, run.stderr);
  assert.deepEqual(JSON.parse(run.stdout).results, second);
});

test('the parts the checks rest on are right where the answer is known', () => {
  assert.deepEqual(eigenvalues([[2, 1], [1, 2]]).map((x) => Math.round(x * 1e9) / 1e9).sort(), [1, 3]);
  // Counting points on the first curve must give q·Π(1−qⁿ)²(1−q¹¹ⁿ)², a product that knows no curve.
  let product = [1, ...Array(89).fill(0)];
  for (let n = 1; n < 90; n += 1) for (const step of [n, n, 11 * n, 11 * n]) product = product.map((c, k) => c - (k >= step ? product[k - step] : 0));
  assert.deepEqual(curveCoefficients(CURVE_11).slice(1), product);
  assert.deepEqual([2, 3, 5, 7, 11, 13].map((p) => curveCoefficients(CURVE_37)[p]), [-2, -3, -2, -1, -5, -2]);
  assert.equal(heatOnSurface([[0, 1, 2]]).euler, 1);
  assert.equal(clauseEnergy([[1], [-1]], 0).least, 1);
  for (const [a, b] of [[0.6, 0.6], [2, 0.6], [0.6, 1.4], [2, 1.4]]) {
    const shape = readShapeFromHeat((t) => heatTrace(a, b, t));
    near(shape.area, a * b, 5e-4, 'area'); near(shape.perimeter, 2 * (a + b), 5e-4, 'perimeter'); near(shape.corners * 16, 4, 5e-4, 'corners');
  }
  assert.throws(() => runCheck('toString'), RangeError);
});

test('every entry has a known level, a source, and both languages; every problem says what would refute it', () => {
  assert.equal(PROBLEMS.length, 7);
  for (const p of PROBLEMS) {
    assert.ok(p.check in CHECKS && p.clay in CLAY_STATUS && p.refute.zh && p.refute.en, p.id);
    for (const key of ['heat', ...Object.keys(AXES)]) {
      const entry = p[key];
      assert.ok(entry.level in LEVEL && entry.zh && entry.en && entry.sources.length, `${p.id} ${key}`);
      for (const source of entry.sources) assert.match(SOURCES[source].url, /^https:\/\//, `${p.id} ${key} ${source}`);
    }
  }
  assert.deepEqual(Object.keys(CHECK_TEXT), Object.keys(CHECKS));
  assert.deepEqual(new Set(PROBLEMS.map((p) => p.id)), new Set(Object.keys(CENSUS.documents)));
});

test('“in the problem itself” and “not found” agree with the words counted in Clay’s documents', () => {
  for (const p of PROBLEMS) {
    const { body } = CENSUS.documents[p.id];
    if (p.temperature.level === 'IN_STATEMENT') assert.ok(body.temperature > 0, `${p.id} has no temperature`);
    if (p.time.level === 'IN_STATEMENT') assert.ok(body.time > 0, `${p.id} has no time`);
    if (p.time.level === 'NOT_FOUND') assert.equal(body.time, 0, p.id);
    if (p.temperature.level === 'NOT_FOUND') assert.equal(body.temperature + body.heat, 0, p.id);
    if (p.geometry.level === 'IN_STATEMENT') assert.ok(body.geometry + body.manifold_variety_curve > 0, `${p.id} has no geometry`);
    if (p.geometry.level === 'NOT_FOUND') assert.equal(body.geometry + body.manifold_variety_curve, 0, p.id);
  }
});

test('one rule for every row: a temperature counts as established only where a theorem is about a temperature', () => {
  const established = PROBLEMS.filter((p) => LEVEL[p.temperature.level].established);
  assert.deepEqual(established.map((p) => [p.id, p.temperature.level, p.temperature.sources]), [['RIEMANN', 'NEARBY_THEOREM', ['BOST_CONNES']]]);
  // Perelman wrote the word and called it an analogy; Hodge's proof obeys the equation and has no temperature.
  for (const id of ['POINCARE', 'HODGE', 'P_VS_NP']) assert.equal(PROBLEMS.find((p) => p.id === id).temperature.level, 'SAME_SHAPE', id);
});

test('what the text says is in the sources beside it, and a kind of mechanism is not called one mechanism', () => {
  const row = (id) => PROBLEMS.find((p) => p.id === id);
  for (const source of ['HAMILTON', 'PERELMAN', 'PERELMAN_SURGERY', 'PERELMAN_EXTINCTION', 'MORGAN_TIAN']) assert.ok(row('POINCARE').heat.sources.includes(source), source);
  assert.deepEqual(row('RIEMANN').geometry.sources, ['THETA', 'CLAY_RIEMANN']);
  assert.deepEqual(row('BSD').heat.sources, ['MODULARITY', 'ATKIN_LEHNER']);
  const q2 = judge({ census: CENSUS, passed: () => true }).find((q) => q.id === 'Q2');
  assert.match(q2.ask.zh, /同一類/); assert.match(q2.ask.en, /one kind/); assert.match(q2.because.zh, /不是同一個/);
  assert.doesNotMatch(read('./axis.mjs') + read('./page.mjs'), /同一個數學機制|共同的機制|[Oo]ne mathematical mechanism|Shared mechanism|剩下的就是(形狀的)?洞/);
  // Every source is used somewhere, so the list at the foot of the page holds nothing nobody cites.
  const cited = new Set([...PROBLEMS.flatMap((p) => ['heat', ...Object.keys(AXES)].flatMap((k) => p[k].sources)), ...judge({ census: CENSUS, passed: () => true }).flatMap((q) => q.sources), CLAY_STATUS.source, 'NASA_EARTH']);
  assert.deepEqual(Object.keys(SOURCES).filter((key) => !cited.has(key)), []);
});

test('the verdicts follow the evidence, in both directions', () => {
  const verdicts = (evidence) => Object.fromEntries(judge(evidence).map((q) => [q.id, q.verdict]));
  const passed = (id) => outcomes.get(id).passed;
  assert.deepEqual(verdicts({ census: CENSUS, passed }), { Q1: 'SUPPORTED', Q2: 'SUPPORTED_IN_PART', Q3: 'REFUTED', Q4: 'NOT_ESTABLISHED' });
  assert.equal(heatEstablished().length, 5);
  // No check passed: nothing is supported.
  const none = verdicts({ census: CENSUS, passed: () => false });
  assert.deepEqual([none.Q1, none.Q2, none.Q4], ['NOT_ESTABLISHED', 'NOT_ESTABLISHED', 'NOT_ESTABLISHED']);
  // Had every document said "temperature", Q3 would not be refuted.
  const warm = { documents: Object.fromEntries(Object.entries(CENSUS.documents).map(([id, x]) => [id, { ...x, body: { ...x.body, temperature: 1 } }])) };
  assert.equal(verdicts({ census: warm, passed }).Q3, 'SUPPORTED');
  for (const q of judge({ census: CENSUS, passed })) assert.ok(q.verdict in VERDICT && q.because.zh && q.because.en);
});

test('a shared origin is not claimed anywhere, and no problem is called solved by PCS', () => {
  const text = read('./index.html') + read('./axis.mjs') + read('./page.mjs');
  assert.match(text, /是研究方向，不是結論/); assert.match(text, /PCS 沒有證明任何一題/);
  assert.match(text, /PCS has proved none of the seven/);
  assert.doesNotMatch(text, /PCS (has )?(proved|solved) (the|this|a)|PCS 已(經)?(證明|解開)/);
});

test('the Earth keeps the difference between value and data', () => {
  const { values } = outcomes.get('earth/ball-sets-the-temperature');
  near(values.computed + values.leftOver, EARTH_DATA.averageTemperature, 1e-9, 'sum');
  assert.ok(values.leftOver > 30, 'a formula without an atmosphere must miss by tens of degrees');
  near(balanceTemperature(0.25, 0.306), EARTH_DATA.blackBody, 0.1, 'the albedo NASA’s printed black body needs');
});

test('the page needs nothing from outside and sends nothing', () => {
  const { modules, unresolvable } = pageGraph(new URL('./page.mjs', HERE));
  assert.deepEqual(unresolvable, []);
  const names = [...modules.keys()].map((href) => href.split('/').pop());
  for (const expected of ['page.mjs', 'axis.mjs', 'checks.mjs', 'official-text-census.mjs', 'engine.mjs', 'special-functions.mjs']) assert.ok(names.includes(expected), expected);
  for (const [href, source] of modules) {
    assert.deepEqual(unguardedNodeGlobals(source), [], href);
    assert.doesNotMatch(codeOnly(source), /\bfetch\s*\(|\bnew\s+(XMLHttpRequest|WebSocket|EventSource|Image)\b|\bsendBeacon\s*\(|\bimportScripts\s*\(/, href);
  }
  assert.doesNotMatch(codeOnly(read('./page.mjs')), /innerHTML|insertAdjacentHTML|document\.write/);
});

test('the page can be reached from the laboratory and leads back, in both languages', () => {
  assert.match(read('../index.html'), /href="\.\/research-axis\/index\.html"/);
  for (const key of ['axis.title', 'axis.body', 'axis.link']) assert.ok(read('../mvl.mjs').includes(`'${key}'`) && read('../index.html').includes(`data-i18n="${key}"`), key);
  const page = read('./index.html');
  assert.match(page, /href="\.\.\/index\.html"/); assert.match(page, /href="\.\.\/\.\.\/\.\.\/index\.html"/);
  const count = (lang) => page.match(new RegExp(`<span lang="${lang}">`, 'g')).length;
  assert.equal(count('zh-Hant'), count('en'));
});

test('no text of the official documents or papers is kept here', () => {
  assert.ok(!readdirSync(HERE).some((name) => /\.(pdf|txt|tex)$/.test(name)));
  for (const [id, d] of Object.entries(CENSUS.documents)) {
    assert.match(d.sha256, /^[0-9a-f]{64}$/, id);
    assert.deepEqual(Object.keys(d).sort(), ['author', 'body', 'characters', 'references', 'referencesFound', 'sha256', 'url'], id);
  }
});
