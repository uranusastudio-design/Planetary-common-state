/* PCS-MVL U1 · Original-domain preservation.
 *
 * The regression these tests exist for: `simplify` reduced
 * `(x**2 - 1)/(x - 1) = x + 1` to True, and the backend stamped it
 * TRUE_ON_STATED_DOMAIN over the reals. The cancellation removed the one
 * thing that mattered — the left side is undefined at x = 1 — and nothing
 * between simplify and the verdict asked whether either side was defined.
 *
 * Nothing in `domain_analysis.py` keys on a particular expression. The
 * control cases below are inputs, not entries in a table of answers; the
 * verdicts come from walking the tree and solving the requirements each
 * operation imposes.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  checkWithSympy, refuteWithWitness, CHECK_STATUS, DOMAIN_STATUS_MEANING,
} from './proof-check.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

const VENV = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const haveSympy = existsSync(VENV);
const skip = !haveSympy && 'no local sympy venv';

const claim = (expression, domain, extra = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: ['x'], role: 'ASSERTED_IDENTITY', ...extra,
});

/* ---- the false positive ---------------------------------------------- */

test('a cancelled singularity is no longer reported as true', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq((x**2-1)/(x-1), x+1)', 'REAL'), { runner });

  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.domainAnalysis.valid, 'DEFECT');
  assert.equal(r.domainAnalysis.lhs.status, 'DEFECT');
  assert.equal(r.domainAnalysis.rhs.status, 'ESTABLISHED');
  // The excluded point is reported, not merely the fact that one exists.
  assert.equal(r.domainAnalysis.lhs.excluded[0].violating, '{1}');
  assert.equal(r.isProof, false);
});

test('an identity with no excluded point is still reported as true', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  for (const expression of ['Eq(sin(x)**2+cos(x)**2, 1)', 'Eq((x+1)**2, x**2+2*x+1)']) {
    const r = await checkWithSympy(claim(expression, 'REAL'), { runner });
    assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN, expression);
    assert.equal(r.domainAnalysis.valid, 'ESTABLISHED', expression);
  }
});

/* ---- the operations the ruling named ---------------------------------- */

test('the declared domain decides whether a logarithm is a defect', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const onReals = await checkWithSympy(claim('Eq(log(x)+log(1/x), 0)', 'REAL'), { runner });
  const onPositives = await checkWithSympy(claim('Eq(log(x)+log(1/x), 0)', 'POSITIVE_REAL'), { runner });

  // Same string. The narrower domain earns the verdict the wider one cannot.
  assert.equal(onReals.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.equal(onPositives.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});

test('an inverse trigonometric bound is an excluded set, not a warning', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(asin(x)+acos(x), pi/2)', 'REAL'), { runner });
  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  const sources = r.domainAnalysis.lhs.excluded.map((e) => e.source).join(' ');
  assert.match(sources, /asin/);
  assert.match(sources, /acos/);
});

test('an infinite exclusion set gets a verdict, not a shrug', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(tan(x)*cos(x), sin(x))', 'REAL'), { runner });

  // tan's singularities are a Union of ImageSets. SymPy answers None to
  // `is_empty` on their intersection with the reals, and None must never be
  // read as EmptySet. Resolving it through the subset question is what turns
  // this from DOMAIN_NOT_ESTABLISHED into the defect it actually is.
  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.match(r.domainAnalysis.lhs.excluded[0].violating, /ImageSet/);
});

/* ---- proven defect is not the same answer as unknown ------------------ */

test('an undetermined domain is its own verdict, neither true nor defective', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // An undeclared function has no recorded domain rule, so the analysis
  // cannot establish coverage. It has also proven no defect.
  const r = await checkWithSympy(claim('Eq(f(x)-f(x), 0)', 'REAL', { freeVariables: ['x'] }), { runner });

  assert.equal(r.status, CHECK_STATUS.DOMAIN_NOT_ESTABLISHED);
  assert.equal(r.domainAnalysis.valid, 'NOT_ESTABLISHED');
  assert.notEqual(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});

test('the two domain statuses say different things in words, not just in name', () => {
  assert.match(DOMAIN_STATUS_MEANING.UNDEFINED_IN_STATED_DOMAIN, /PROVEN/);
  assert.match(DOMAIN_STATUS_MEANING.DOMAIN_NOT_ESTABLISHED, /not a defect/);
  assert.match(DOMAIN_STATUS_MEANING.DOMAIN_NOT_ESTABLISHED, /undetermined exclusion set is not an empty one/);
});

/* ---- None is not EmptySet --------------------------------------------- */

test('the analyser never reads an undetermined set as an empty one', () => {
  const source = readFileSync(fileURLToPath(new URL('./domain_analysis.py', import.meta.url)), 'utf8');
  // Emptiness is only ever acted on as an explicit True or False. A bare
  // truthiness test on `is_empty` would silently turn None into "empty".
  assert.match(source, /if empty is True:/);
  assert.match(source, /if empty is False:/);
  assert.doesNotMatch(source, /if\s+not\s+\w*\.is_empty/);
  assert.match(source, /None is not EmptySet/);
});

/* ---- the witness path ------------------------------------------------- */

test('an undefined point is not reported as a numeric mismatch', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await refuteWithWitness(
    claim('Eq((x**2-1)/(x-1), x+1)', 'REAL'), { x: '1' }, { runner },
  );

  // x = 1 is in the declared domain and the left side has no value there.
  // Reporting FALSE_AT_WITNESS would claim the sides differ; reporting
  // UNDECIDED would claim the backend ran out of road. Neither is true.
  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.equal(r.undefinedSides.lhs, '(x**2 - 1)/(x - 1)');
  assert.match(r.establishes, /undefined point inside the domain/);
});

test('exact witness refutation is unchanged', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const refuted = await refuteWithWitness(claim('Eq(sqrt(x**2), x)', 'REAL'), { x: '-1' }, { runner });
  const satisfied = await refuteWithWitness(claim('Eq(sqrt(x**2), x)', 'REAL'), { x: '2' }, { runner });
  const outside = await refuteWithWitness(claim('Eq(sqrt(x**2), x)', 'POSITIVE_REAL'), { x: '-1' }, { runner });

  assert.equal(refuted.status, CHECK_STATUS.FALSE_AT_WITNESS);
  assert.deepEqual(refuted.sides, { lhs: '1', rhs: '-1' });
  assert.equal(satisfied.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.match(satisfied.establishes, /never establishes the universal claim/);
  assert.equal(outside.status, CHECK_STATUS.WITNESS_OUTSIDE_DOMAIN);
});

/* ---- what U1 deliberately did not build ------------------------------- */

test('BUDGET_EXHAUSTED is a declared name with no mechanism behind it yet', () => {
  assert.equal(CHECK_STATUS.BUDGET_EXHAUSTED, 'BUDGET_EXHAUSTED');
  assert.match(DOMAIN_STATUS_MEANING.BUDGET_EXHAUSTED, /No mechanism raises this yet/);

  // U1 was authorized for domain preservation. The wall-clock limit, the
  // memory ceiling and killing the Python child are U2's, and claiming them
  // here by emitting the status would be claiming work that was not done.
  const backend = readFileSync(fileURLToPath(new URL('./sympy_check.py', import.meta.url)), 'utf8');
  assert.doesNotMatch(backend, /BUDGET_EXHAUSTED/);
});

test('the sibling import does not reopen the isolated-interpreter hole', () => {
  const backend = readFileSync(fileURLToPath(new URL('./sympy_check.py', import.meta.url)), 'utf8');
  // -I keeps the script's directory off sys.path precisely so a planted
  // sympy.py next to a downloaded paper cannot be imported. Loading the
  // sibling by absolute path keeps that; appending to sys.path would not.
  assert.match(backend, /spec_from_file_location/);
  assert.doesNotMatch(backend, /sys\.path\.(append|insert)/);
});
