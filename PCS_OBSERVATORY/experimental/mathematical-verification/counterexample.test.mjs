import test from 'node:test';
import assert from 'node:assert/strict';
import { searchZeros, classifySearch, OUTCOMES, UNCERTAINTY_KINDS } from './counterexample.mjs';
import { createSpecialFunctions } from './special-functions.mjs';
import { batch, parameterSweep, precisionConvergence, independentCrossCheck, classifyError, agreeingDigits, numericalCheck, PRECISION_LADDER } from './verification-engine.mjs';

const onTheLine = (zero) => Math.abs(zero.sigma - 0.5) <= Math.max(1e-30, zero.uncertainty * 10);
const offLineBy = (zero) => zero.sigma - 0.5;

/* ---------------- the control experiment ---------------- */

/**
 * The only honest certification available in this file. These control
 * functions are linear or quadratic factors written down by hand, so their
 * roots are known exactly and the real part is a literal, not a measurement.
 * Zeta and Dirichlet L have no such roots, which is exactly why a real
 * counterexample cannot be certified this way.
 */
const exactAlgebraic = (roots) => ({
  kind: 'EXACT_ALGEBRAIC',
  justification: 'This control function is a product of hand-written linear factors, so its roots are exact literals and their real parts are known without any numerical step.',
  certifies: (zero) => roots.some((root) => Math.abs(zero.sigma - root.sigma) < 1e-12 && Math.abs(zero.t - root.t) < 1e-9 && root.sigma !== 0.5),
});

test('CONTROL: a function with a zero off the line is reported as a confirmed counterexample', () => {
  // (s - (0.3 + 5i)) * (s - (0.5 + 9i)). One zero on the line, one at 0.3.
  // If the search cannot find this, NO_COUNTEREXAMPLE_FOUND from it would
  // mean nothing at all. This is the control, not a claim about zeta.
  const evaluate = (c, s) => c.mul(c.sub(s, c.C('0.3', '5')), c.sub(s, c.C('0.5', '9')));
  const search = searchZeros({ evaluate, sigmaRange: [0.1, 0.9], sigmaSteps: 9, tRange: [3, 11], tSteps: 41, precision: 30, refinePrecision: 60, label: 'control' });
  assert.equal(search.zeros.length, 2, JSON.stringify(search.zeros));
  const certification = exactAlgebraic([{ sigma: 0.3, t: 5 }, { sigma: 0.5, t: 9 }]);
  const verdict = classifySearch({ search, claim: 'every zero has real part 1/2', predicate: onTheLine, deviation: offLineBy, certification });
  assert.equal(verdict.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  assert.equal(verdict.confirmed.length, 1);
  assert.equal(verdict.certification.kind, 'EXACT_ALGEBRAIC');
  assert.equal(verdict.uncertaintyKind, 'CERTIFIED_ROOT_ENCLOSURE');

  // Without the certification the SAME numbers reach only CANDIDATE. This is
  // the rule, not an accident: agreement between two passes of one algorithm
  // is agreement with itself.
  const uncertified = classifySearch({ search, claim: 'every zero has real part 1/2', predicate: onTheLine, deviation: offLineBy });
  assert.equal(uncertified.outcome, OUTCOMES.CANDIDATE_COUNTEREXAMPLE);
  assert.equal(uncertified.reproducedAtHigherPrecision.length, 1);
  assert.equal(uncertified.uncertaintyKind, 'NUMERICAL_UNCERTAINTY_ESTIMATE');
  assert.match(uncertified.nextStep, /CERTIFIED_ROOT_ENCLOSURE/);
  assert.ok(Math.abs(verdict.confirmed[0].sigma - 0.3) < 1e-20);
  assert.match(verdict.required, /shares no code/);
  assert.match(verdict.doesNotEstablish, /does not establish|Where in the argument/i);
});

test('CONTROL: an artificial symmetric polynomial is not a statement about zeta', () => {
  // A control polynomial can exhibit a counterexample to a claim ABOUT IT.
  // Nothing in the record may let that read as a counterexample to RH.
  const evaluate = (c, s) => c.sub(s, c.C('0.3', '5'));
  const search = searchZeros({ evaluate, sigmaRange: [0.1, 0.9], sigmaSteps: 9, tRange: [4, 6], tSteps: 11, precision: 30, label: 'artificial-control' });
  const verdict = classifySearch({ search, claim: 'every zero of THIS CONTROL POLYNOMIAL has real part 1/2', predicate: onTheLine, deviation: offLineBy, certification: exactAlgebraic([{ sigma: 0.3, t: 5 }]) });
  assert.equal(verdict.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  assert.match(verdict.claim, /CONTROL POLYNOMIAL/);
  assert.doesNotMatch(verdict.claim, /Riemann|zeta|Dirichlet/i);
});

/* ---------------- the real search ---------------- */

test('the search sweeps a region in the real part, it does not sit on the line', () => {
  const evaluate = (c, s) => c.sub(s, c.C('0.5', '5'));
  const search = searchZeros({ evaluate, sigmaRange: [0.2, 0.8], sigmaSteps: 7, tRange: [4, 6], tSteps: 9, precision: 30 });
  assert.equal(search.region.sigmaRange[0], 0.2);
  assert.equal(search.region.sigmaRange[1], 0.8);
  assert.equal(search.region.sigmaSteps, 7);
  assert.match(search.regionNote, /No zero was assumed to lie on any particular line/);
  assert.match(search.samplingLimitation, /Between grid points nothing was examined/);
});

test('zeta zeros are located by search, and their real parts are measured not assumed', () => {
  const cache = new Map();
  const zetaAt = (c, s) => {
    if (!cache.has(c.precision)) cache.set(c.precision, createSpecialFunctions({ precision: c.precision }));
    const r = cache.get(c.precision).zeta({ re: s.re.toString(), im: s.im.toString() });
    return r.status === 'VALUE' ? c.parse(r.value) : null;
  };
  const search = searchZeros({ evaluate: zetaAt, sigmaRange: [0.2, 0.8], sigmaSteps: 5, tRange: [12, 23], tSteps: 45, precision: 25, refinePrecision: 50, label: 'zeta' });
  // The first two nontrivial zeros of zeta are at t = 14.134725... and 21.022039...
  const found = search.zeros.map((z) => Number(z.im));
  assert.ok(found.some((t) => Math.abs(t - 14.1347251417346937904) < 1e-12), `expected the first zero, got ${found}`);
  assert.ok(found.some((t) => Math.abs(t - 21.0220396387715549926) < 1e-10), `expected the second zero, got ${found}`);
  const verdict = classifySearch({ search, claim: 'every nontrivial zero of zeta has real part 1/2', predicate: onTheLine, deviation: offLineBy });
  assert.equal(verdict.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
  assert.match(verdict.doesNotEstablish, /is not a proof/);
});

test('an empty search is inconclusive, not a pass', () => {
  const evaluate = (c, s) => c.add(s, c.C(1000));   // no zero in the region
  const search = searchZeros({ evaluate, sigmaRange: [0.2, 0.8], sigmaSteps: 5, tRange: [1, 3], tSteps: 9, precision: 30 });
  const verdict = classifySearch({ search, claim: 'anything', predicate: onTheLine, deviation: offLineBy });
  assert.equal(verdict.outcome, OUTCOMES.SEARCH_INCONCLUSIVE);
  assert.match(verdict.doesNotEstablish, /not evidence either way/);
});

test('a deviation smaller than the refinement uncertainty is not called a counterexample', () => {
  // Synthetic record, so the rule is tested rather than the arithmetic that
  // happens to produce it. Zero A is off the line by far less than its own
  // uncertainty; zero B is off by far more.
  const zero = (t, sigma, uncertainty) => ({ t, sigma, re: String(sigma), im: String(t), uncertainty, precision: 30, residual: '0' });
  const search = {
    zeros: [zero(5, 0.5 + 1e-13, 1e-10), zero(9, 0.5, 0)],
    zerosAtHigherPrecision: [zero(5, 0.5 + 1e-13, 1e-10), zero(9, 0.5, 0)],
    region: { sigmaRange: [0.2, 0.8], tRange: [1, 12], sigmaSteps: 7, tSteps: 12, sigmaStep: 0.1, tStep: 1 },
    confirmPrecision: 60, samplingLimitation: 'x',
  };
  const strict = (z) => z.sigma === 0.5;
  const verdict = classifySearch({ search, claim: 'exactly on the line', predicate: strict, deviation: offLineBy });
  assert.equal(verdict.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
  assert.equal(verdict.withinUncertainty.length, 1);
  assert.match(verdict.reason, /smaller than the refinement uncertainty were set aside/);

  // The same deviation, now larger than the uncertainty, is not set aside —
  // but a deviation surviving both passes is still only a CANDIDATE, because
  // nothing here certifies where the true zero is.
  const real = { ...search, zeros: [zero(5, 0.4, 1e-20), zero(9, 0.5, 0)], zerosAtHigherPrecision: [zero(5, 0.4, 1e-30), zero(9, 0.5, 0)] };
  const survived = classifySearch({ search: real, claim: 'c', predicate: strict, deviation: offLineBy });
  assert.equal(survived.outcome, OUTCOMES.CANDIDATE_COUNTEREXAMPLE);
  assert.equal(survived.reproducedAtHigherPrecision.length, 1);

  // Without a deviation function nothing can be set aside, which is why one
  // is supplied everywhere a real search is classified.
  const naive = classifySearch({ search, claim: 'exactly on the line', predicate: strict });
  assert.notEqual(naive.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
});

test('the higher-precision pass actually refines further', () => {
  // A cubic, so the secant iteration does real work rather than landing
  // exactly on a linear root at the first step.
  const evaluate = (c, s) => c.mul(c.sub(s, c.C('0.4', '2')), c.mul(c.add(s, c.C(3)), c.add(s, c.C(7))));
  const search = searchZeros({ evaluate, sigmaRange: [0.2, 0.9], sigmaSteps: 8, tRange: [1, 3], tSteps: 9, precision: 25, refinePrecision: 60 });
  assert.ok(search.zeros.length >= 1);
  assert.ok(search.zerosAtHigherPrecision.length >= 1);
  assert.equal(search.zerosAtHigherPrecision[0].precision, 60);
  assert.ok(search.zerosAtHigherPrecision[0].uncertainty <= search.zeros[0].uncertainty,
    `higher precision must not increase the uncertainty: ${search.zerosAtHigherPrecision[0].uncertainty} vs ${search.zeros[0].uncertainty}`);
  assert.ok(search.zerosAtHigherPrecision[0].re.length >= search.zeros[0].re.length - 1);
});

/* ---------------- the orchestrator ---------------- */

const pointExperiment = (coordinates) => ({
  schemaVersion: 'pcs-geometric-experiment-v0.1', mode: 'PURE_MATHEMATICS', name: 'batch', unit: 'u',
  precision: 50, parameters: { a: '1' }, objects: [{ id: 'p', type: 'point', coordinates }],
  time: { start: '0', end: '1', samples: 3 }, analysis: { mode: 'FINITE_DOMAIN' },
});

test('the batch runner uses the existing PCS engine and reports each run separately', () => {
  const result = batch([
    { label: 'ok', experiment: pointExperiment(['a*t', '0', '0']) },
    { label: 'singular', experiment: pointExperiment(['1/(t-0.5)', '0', '0']) },
    { label: 'broken', experiment: { schemaVersion: 'wrong' } },
  ]);
  assert.equal(result.ran, 3);
  assert.equal(result.runs[0].execution, 'COMPLETE');
  assert.equal(result.runs[1].execution, 'PARTIAL');
  assert.equal(result.runs[2].execution, 'FAILED');
  assert.equal(result.runs[2].error.code, 'UNSUPPORTED_MODE');
  assert.match(result.note, /say nothing about whether any mathematical claim held/);
  assert.equal(result.runs[0].result.dataMode, 'PURE_MATHEMATICS');
});

test('a parameter sweep varies only the named parameter and leaves the original alone', () => {
  const experiment = pointExperiment(['a*t', '0', '0']);
  const before = JSON.stringify(experiment);
  const swept = parameterSweep(experiment, { parameter: 'a', values: ['1', '2', '3'] });
  assert.equal(JSON.stringify(experiment), before);
  assert.equal(swept.complete, 3);
  const ends = swept.runs.map((r) => r.result.frames.at(-1).objects[0].vertices[0][0]);
  assert.deepEqual(ends, ['1', '2', '3']);
});

test('agreeing digits counts what two numbers share, not what they print', () => {
  assert.equal(agreeingDigits('1.2345', '1.2345'), 5);
  assert.equal(agreeingDigits('1.23456789', '1.23456000'), 6);
  assert.equal(agreeingDigits('1.5', '2.5'), 0);
  assert.equal(agreeingDigits('1.5', '-1.5'), 0);
  assert.equal(agreeingDigits('1.5e10', '1.5e11'), 0);
});

test('a value is reported with the digits two precisions agree on', () => {
  const f = (precision) => createSpecialFunctions({ precision }).zeta(3).value.re;
  const check = precisionConvergence(f, { ladder: [30, 60], label: 'zeta(3)' });
  assert.ok(check.stableDigits >= 28, `only ${check.stableDigits} digits agreed`);
  assert.equal(check.converged, true);
  assert.match(check.note, /more digits are not a proof/);
  assert.deepEqual(PRECISION_LADDER, [50, 100, 200, 512]);
});

test('two routes that disagree produce a disagreement, not an average', () => {
  const agree = independentCrossCheck({ label: 'zeta(2)', primary: '1.6449340668', secondary: '1.6449340668', tolerance: '1e-9' });
  assert.equal(agree.agreed, true);
  assert.equal(agree.resolution, null);
  const clash = independentCrossCheck({ label: 'bad', primary: '1.644934', secondary: '1.644111', tolerance: '1e-9' });
  assert.equal(clash.agreed, false);
  assert.match(clash.resolution, /No combined or averaged value is produced/);
  assert.equal(clash.primary, '1.644934');
  assert.equal(clash.secondary, '1.644111');
});

test('a discrepancy is attributed to a declared source, or to none', () => {
  assert.equal(classifyError({ observed: 1e-40, truncationBound: 1e-35 }).kind, 'TRUNCATION_ERROR');
  assert.equal(classifyError({ observed: 1e-45, arithmeticBound: 1e-40 }).kind, 'ROUNDING_ERROR');
  assert.equal(classifyError({ observed: 1e-3, sampleSpacing: 1e-2 }).kind, 'SAMPLING_ERROR');
  assert.equal(classifyError({ observed: 1, representationLimited: true }).kind, 'REPRESENTATION_LIMIT');
  const unresolved = classifyError({ observed: 1e-2, truncationBound: 1e-35, arithmeticBound: 1e-40 });
  assert.equal(unresolved.kind, 'UNRESOLVED_ERROR');
  assert.match(unresolved.reason, /not attributed to rounding by default/);
});

test('a numerical check carries both statuses and never upgrades itself', () => {
  const pass = numericalCheck({ id: 'n1', passed: true, precision: 50, method: 'ETA' });
  assert.equal(pass.execution, 'COMPLETE');
  assert.equal(pass.verification, 'NUMERICAL_PASS');
  const notRun = numericalCheck({ id: 'n2', passed: true, execution: 'FAILED', precision: 50, method: 'ETA' });
  assert.equal(notRun.verification, 'NOT_RUN');
});

/* ---- the certification gate itself ---- */

test('a certification without a stated mathematical argument is refused', () => {
  const search = {
    zeros: [{ t: 5, sigma: 0.4, re: '0.4', im: '5', uncertainty: 1e-30, precision: 30, residual: '0' }],
    zerosAtHigherPrecision: [{ t: 5, sigma: 0.4, re: '0.4', im: '5', uncertainty: 1e-40, precision: 60, residual: '0' }],
    region: { sigmaRange: [0.2, 0.8], tRange: [1, 12], sigmaSteps: 7, tSteps: 12, sigmaStep: 0.1, tStep: 1 },
    confirmPrecision: 60, samplingLimitation: 'x',
  };
  const args = { search, claim: 'c', predicate: (z) => z.sigma === 0.5, deviation: offLineBy };
  assert.throws(() => classifySearch({ ...args, certification: { kind: 'WISHFUL', certifies: () => true, justification: 'a'.repeat(40) } }), (e) => e.code === 'INVALID_CERTIFICATION');
  assert.throws(() => classifySearch({ ...args, certification: { kind: 'EXACT_ALGEBRAIC', justification: 'a'.repeat(40) } }), (e) => e.code === 'INVALID_CERTIFICATION');
  assert.throws(() => classifySearch({ ...args, certification: { kind: 'EXACT_ALGEBRAIC', certifies: () => true, justification: 'short' } }), (e) => e.code === 'INVALID_CERTIFICATION');
});

test('the two kinds of uncertainty say plainly what they are worth', () => {
  assert.match(UNCERTAINTY_KINDS.NUMERICAL_UNCERTAINTY_ESTIMATE.doesNotEstablish, /diagnostic, not a bound/);
  assert.match(UNCERTAINTY_KINDS.CERTIFIED_ROOT_ENCLOSURE.establishes, /mathematical argument/);
  // Every zero the search produces is labelled as the weaker kind.
  const evaluate = (c, s) => c.sub(s, c.C('0.5', '5'));
  const search = searchZeros({ evaluate, sigmaRange: [0.2, 0.8], sigmaSteps: 7, tRange: [4, 6], tSteps: 9, precision: 30 });
  for (const zero of search.zeros) assert.equal(zero.uncertaintyKind, 'NUMERICAL_UNCERTAINTY_ESTIMATE');
});
