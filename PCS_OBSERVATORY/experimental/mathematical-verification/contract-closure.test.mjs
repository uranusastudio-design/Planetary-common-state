/* PCS-MVL U3 final contract closure.
 *
 * GPT's bounded acceptance V01-V12 found two things candidate 751a1da9 got
 * wrong and one it described too generously, and asked for a third thing to be
 * forbidden whether or not it was ever observed. These tests pin all four.
 *
 *   P0-A  the original structure survives algebraic cancellation   (V07-V09)
 *   P0-B  a finite sample may not be promoted into a universal
 *   P1-A  an irrelevant witness is refused by contract, not KeyError (V11)
 *   P1-B  a partial assignment is an input record, not a witness     (V12)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWithSympy, refuteWithWitness, CHECK_STATUS, DOMAIN_STATUS_MEANING }
  from './proof-check.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

const VENV = process.env.MVL_PYTHON;
const skip = VENV ? false : 'MVL_PYTHON is not set';
const claim = (sympyText, domain = 'REAL', freeVariables = ['x']) => ({
  latex: sympyText, sympy: sympyText, domain, freeVariables, role: 'ASSERTED_IDENTITY',
});

/* ---- P0-A: cancellation changes the form, not the conditions ---- */

test('a cancelled denominator still excludes its zero', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // x/x parses to the constant 1, whose free symbols are empty. On 751a1da9
  // that is how this came back as "no point can bear on this claim".
  const r = await refuteWithWitness(claim('Eq(x/x, 1)'), { x: '0' }, { runner });

  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.notEqual(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.notEqual(r.status, CHECK_STATUS.UNDECIDED);
  // Here it is the UNSIMPLIFIED tree that answers - the mirror of the
  // (x**2-1)/(x-1) case, where only the evaluated one does. Neither
  // representation alone is sufficient, which is why both are kept.
  assert.equal(r.evidence.establishedOn, 'UNSIMPLIFIED_STRUCTURE');
  assert.equal(r.undefinedSides.lhs, 'x/x');
});

test('a factor of zero does not excuse the undefined factor beside it',
     { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // 0*(1/x) evaluates to 0 before anything can ask about 1/x.
  const r = await refuteWithWitness(claim('Ge(0*(1/x), 0)'), { x: '0' }, { runner });
  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
});

test('the undefined point is found on both relation heads', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Ne collapses to BooleanTrue where Eq collapses to BooleanTrue-or-False.
  // Both must reach the same answer about the same point.
  const eq = await refuteWithWitness(claim('Eq(x/x, 1)'), { x: '0' }, { runner });
  const ne = await refuteWithWitness(claim('Ne(x/x, 2)'), { x: '0' }, { runner });
  assert.equal(eq.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.equal(ne.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
});

test('a defined point of a cancelled expression still decides', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Keeping the structure must not turn every such claim into "undefined".
  const r = await refuteWithWitness(claim('Eq(x/x, 1)'), { x: '1' }, { runner });
  assert.equal(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
});

/* ---- P0-B: sampling is not a proof ---- */

test('the status contract forbids a sample from establishing a universal',
     { skip: false }, () => {
  const meaning = DOMAIN_STATUS_MEANING.FALSE_ON_STATED_DOMAIN;
  assert.match(meaning, /FINITE SAMPLE OF THE DOMAIN NEVER ESTABLISHES THIS/);
  assert.match(meaning, /different statement whenever S is not D/);
  // The scope value that advertised sampling as the basis is gone.
  assert.doesNotMatch(meaning, /FAILS_AT_EVERY_SAMPLED_POINT/);
});

test('no status path consults the sample to reach a global verdict',
     { skip: false }, async () => {
  const source = await (await import('node:fs/promises'))
    .readFile(new URL('./sympy_check.py', import.meta.url), 'utf8');
  // _fails_everywhere is kept for the distinction it draws, but nothing may
  // read it on the way to a status. Its definition is the only mention.
  const mentions = source.split('\n')
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => line.includes('_fails_everywhere'));
  assert.equal(mentions.length, 1, 'expected only the definition');
  assert.match(mentions[0].line, /^def _fails_everywhere/);
  assert.doesNotMatch(source, /FAILS_AT_EVERY_SAMPLED_POINT/);
});

test('a closed false statement still reaches the global status, with its scope',
     { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(2, 3)'), { runner });
  assert.equal(r.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(r.scope, 'CLOSED_STATEMENT_DECIDED_EXACTLY');
  assert.equal(r.witness, null);
});

/* ---- P1-A: refusal by contract, not by exception ---- */

test('an irrelevant witness is refused without blaming the formula',
     { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await refuteWithWitness(claim('Eq(x+1, 2)'), { y: '1' }, { runner });

  assert.equal(r.status, CHECK_STATUS.UNDECIDED);
  // NOT_PARSED said the author's formula could not be read. It reads fine.
  assert.notEqual(r.status, CHECK_STATUS.NOT_PARSED);
  assert.equal(r.witnessLegitimacy.legitimate, false);
  assert.equal(r.witnessLegitimacy.reason, 'NOT_A_FREE_VARIABLE_OF_THE_SIDES');
  assert.deepEqual(r.witnessLegitimacy.unknownNames, ['y']);
  assert.doesNotMatch(JSON.stringify(r), /KeyError/);
});

/* ---- P1-B: legal, complete, defined and decided are four questions ---- */

test('a partial assignment is an input record and not a witness', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await refuteWithWitness(
    claim('Eq(x+y, 2)', 'REAL', ['x', 'y']), { x: '1' }, { runner });

  assert.equal(r.status, CHECK_STATUS.UNDECIDED);
  const legitimacy = r.witnessLegitimacy;
  assert.equal(legitimacy.assignmentIsLegal, true);
  assert.equal(legitimacy.assignmentIsComplete, false);
  assert.equal(legitimacy.establishesANumericalWitness, false);
  assert.deepEqual(legitimacy.unassignedFreeVariables, ['y']);
  // y was not invented to close the gap.
  assert.doesNotMatch(JSON.stringify(r.witness ?? {}), /"y"/);
});

test('a complete assignment says so', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await refuteWithWitness(claim('Eq(x+1, 2)'), { x: '1' }, { runner });
  assert.equal(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.equal(r.witnessLegitimacy.assignmentIsComplete, true);
  assert.equal(r.witnessLegitimacy.establishesANumericalWitness, true);
  assert.deepEqual(r.witnessLegitimacy.unassignedFreeVariables, []);
});
