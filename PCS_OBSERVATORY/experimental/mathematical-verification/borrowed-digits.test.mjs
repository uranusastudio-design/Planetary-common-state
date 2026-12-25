/* LIB-01. A true formula was reported false because the sign of a rounding
 * error was read as a difference. Found by sending the formula library
 * through this engine; jn(0, x) = sin(x)/x is the case that showed it. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { checkWithSympy } from './proof-check.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

const python = process.env.MVL_PYTHON ?? null;
const skip = python ? false : 'MVL_PYTHON is not set; no SymPy to ask';
const ask = async (expression, domain = 'REAL', freeVariables = ['x']) =>
  checkWithSympy({ latex: expression, sympy: expression, role: 'ASSERTED_IDENTITY', domain, freeVariables },
    { runner: createSympyRunner(python) });

test('a true formula is not given a counterexample', { skip }, async () => {
  const r = await ask('Eq(jn(0, x), sin(x)/x)', 'POSITIVE_REAL');
  assert.equal(r.status, 'UNDECIDED');
  assert.equal(r.witness, null);
});

test('the same formula with a mistake in it is still refuted', { skip }, async () => {
  const r = await ask('Eq(jn(0, x), sin(x)/x + 1/7)', 'POSITIVE_REAL');
  assert.equal(r.status, 'FALSE_WITH_WITNESS');
});

test('two equal numbers are called neither different nor ordered', { skip }, async () => {
  const all = await Promise.all(['Eq', 'Ge', 'Gt', 'Lt', 'Le', 'Ne'].map((h) => ask(`${h}(jn(0, 7), sin(7)/7)`)));
  for (const r of all) assert.ok(!/^(FALSE|TRUE)/.test(r.status), r.status);
});

test('refutations that never needed digits are kept', { skip }, async () => {
  const cases = [['Eq(1, 2)', 'FALSE_ON_STATED_DOMAIN'], ['Eq(sqrt(2)*10**(-50), 0)', 'FALSE_ON_STATED_DOMAIN'],
    ['Lt(sin(1)**2 + cos(1)**2, 1)', 'FALSE_ON_STATED_DOMAIN'], ['Eq(x**2 + 1, 0)', 'FALSE_WITH_WITNESS'],
    ['Lt(x**2, 0)', 'FALSE_WITH_WITNESS'], ['Eq(sin(1)**2 + cos(1)**2, 1)', 'TRUE_ON_STATED_DOMAIN']];
  const got = await Promise.all(cases.map(([e]) => ask(e)));
  got.forEach((r, i) => assert.equal(r.status, cases[i][1], cases[i][0]));
});
