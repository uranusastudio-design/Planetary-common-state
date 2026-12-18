/** PCS-MVL · Verification orchestrator.
 *
 * Wraps the EXISTING PCS engine (`runExperiment` from
 * `../pcs-4d-layered-viewer/geometric-evolution/engine.mjs`) for batch and
 * sweep work, and adds precision cross-checking and error-source
 * classification on top of it. It does not reimplement any arithmetic.
 *
 * Precision cross-check is the load-bearing idea here: a value is reported
 * with the number of digits that two different precisions agree on, not with
 * the number of digits the higher precision happened to print.
 */
import { runExperiment } from '../pcs-4d-layered-viewer/geometric-evolution/engine.mjs';
import { EXECUTION_STATUS, checkResult } from './verification-status.mjs';

export const ENGINE_VERSION = 'pcs-mvl-verification-engine-0.1.0';
export const PRECISION_LADDER = Object.freeze([50, 100, 200, 512]);

export const ERROR_SOURCES = Object.freeze({
  ROUNDING_ERROR: 'Finite significant digits in the arithmetic itself.',
  TRUNCATION_ERROR: 'A series, product or asymptotic expansion was cut off.',
  SAMPLING_ERROR: 'The domain was examined at finitely many points.',
  REPRESENTATION_LIMIT: 'The value is outside what the decimal implementation can hold.',
  MODEL_ERROR: 'The computed object is not the object the claim is about.',
  UNRESOLVED_ERROR: 'A discrepancy that none of the above accounts for.',
});

export class VerificationError extends Error {
  constructor(code, message) { super(message); this.name = 'VerificationError'; this.code = code; }
}
const fail = (code, message) => { throw new VerificationError(code, message); };

/** Run many PCS experiments, recording each one's own outcome. */
export function batch(experiments, { stopOnError = false } = {}) {
  if (!Array.isArray(experiments) || !experiments.length) fail('INVALID_BATCH', 'A batch needs at least one experiment.');
  if (experiments.length > 1024) fail('RESOURCE_LIMIT', 'A batch is limited to 1024 experiments.');
  const runs = [];
  for (let i = 0; i < experiments.length; i++) {
    const { label = `run-${i}`, experiment } = experiments[i];
    try {
      const result = runExperiment(experiment);
      runs.push(Object.freeze({ label, execution: result.status === 'COMPLETE' ? EXECUTION_STATUS.COMPLETE : EXECUTION_STATUS.PARTIAL, result, error: null }));
    } catch (error) {
      runs.push(Object.freeze({ label, execution: EXECUTION_STATUS.FAILED, result: null, error: { code: error.code || 'COMPUTATION_ERROR', message: error.message } }));
      if (stopOnError) break;
    }
  }
  const complete = runs.filter((r) => r.execution === EXECUTION_STATUS.COMPLETE).length;
  return Object.freeze({
    version: ENGINE_VERSION, requested: experiments.length, ran: runs.length,
    complete, partial: runs.filter((r) => r.execution === EXECUTION_STATUS.PARTIAL).length,
    failed: runs.filter((r) => r.execution === EXECUTION_STATUS.FAILED).length,
    runs: Object.freeze(runs),
    note: 'These counts describe execution. They say nothing about whether any mathematical claim held.',
  });
}

/** Vary one declared parameter over explicit values. No value is interpolated. */
export function parameterSweep(experiment, { parameter, values, label = 'sweep' }) {
  if (typeof parameter !== 'string' || !parameter) fail('INVALID_SWEEP', 'Name the parameter to sweep.');
  if (!Array.isArray(values) || !values.length || values.length > 1024) fail('INVALID_SWEEP', 'Supply 1-1024 explicit parameter values.');
  return batch(values.map((value) => ({
    label: `${label}:${parameter}=${value}`,
    experiment: { ...structuredClone(experiment), parameters: { ...(experiment.parameters || {}), [parameter]: String(value) } },
  })));
}

/** How many leading significant digits two decimal strings share. */
export function agreeingDigits(a, b) {
  const clean = (x) => String(x).replace('+', '');
  const [x, y] = [clean(a), clean(b)];
  if (x === y) return Math.max(countSignificant(x), countSignificant(y));
  const [xm, xe] = split(x), [ym, ye] = split(y);
  if (xe !== ye || (xm[0] === '-') !== (ym[0] === '-')) return 0;
  const dx = xm.replace('-', '').replace('.', ''), dy = ym.replace('-', '').replace('.', '');
  let n = 0;
  while (n < dx.length && n < dy.length && dx[n] === dy[n]) n++;
  return n;
  function split(v) { const [m, e = '0'] = v.split(/[eE]/); return [m, Number(e)]; }
  function countSignificant(v) { return v.split(/[eE]/)[0].replace('-', '').replace('.', '').replace(/^0+/, '').length; }
}

/**
 * Evaluate the same quantity at several precisions and report only the digits
 * that survive. `evaluate(precision)` must return a decimal string, or
 * `{ re, im }` of decimal strings.
 */
export function precisionConvergence(evaluate, { ladder = [50, 100], label = 'value' } = {}) {
  if (typeof evaluate !== 'function') fail('INVALID_CHECK', 'precisionConvergence needs an evaluate(precision) function.');
  if (!Array.isArray(ladder) || ladder.length < 2) fail('INVALID_CHECK', 'A convergence check needs at least two precisions.');
  const samples = ladder.map((precision) => ({ precision, value: evaluate(precision) }));
  const pairs = [];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1].value, b = samples[i].value;
    const digits = typeof a === 'string'
      ? agreeingDigits(a, b)
      : Math.min(agreeingDigits(a.re, b.re), agreeingDigits(a.im, b.im));
    pairs.push({ from: samples[i - 1].precision, to: samples[i].precision, agreeingDigits: digits });
  }
  const stable = Math.min(...pairs.map((p) => p.agreeingDigits));
  return Object.freeze({
    label, ladder: Object.freeze([...ladder]),
    samples: Object.freeze(samples.map((s) => Object.freeze({ ...s }))),
    pairs: Object.freeze(pairs.map(Object.freeze)),
    stableDigits: stable,
    converged: stable >= Math.min(...ladder) / 2,
    note: 'Agreement across precisions bounds the arithmetic error only. It cannot detect an error in the formula being evaluated, and more digits are not a proof.',
  });
}

/** Two algorithms, one quantity. Disagreement is reported, never averaged. */
export function independentCrossCheck({ label, primary, secondary, tolerance = '1e-30' }) {
  const digits = typeof primary === 'string'
    ? agreeingDigits(primary, secondary)
    : Math.min(agreeingDigits(primary.re, secondary.re), agreeingDigits(primary.im, secondary.im));
  const required = Math.max(1, Math.ceil(-Math.log10(Number(tolerance))));
  const agreed = digits >= required;
  return Object.freeze({
    label, primary, secondary, agreeingDigits: digits, requiredDigits: required, agreed,
    resolution: agreed ? null : 'The two routes disagree. No combined or averaged value is produced; the disagreement is the result.',
  });
}

/** Attribute a discrepancy to a source rather than calling it noise. */
export function classifyError({ observed, arithmeticBound = null, truncationBound = null, sampleSpacing = null, representationLimited = false }) {
  const size = Math.abs(Number(observed));
  if (!Number.isFinite(size)) return source('UNRESOLVED_ERROR', 'The discrepancy is not a finite number.');
  if (representationLimited) return source('REPRESENTATION_LIMIT', 'The value left the representable decimal range.');
  if (truncationBound !== null && size <= Math.abs(Number(truncationBound))) return source('TRUNCATION_ERROR', `Within the declared truncation bound ${truncationBound}.`);
  if (arithmeticBound !== null && size <= Math.abs(Number(arithmeticBound))) return source('ROUNDING_ERROR', `Within the arithmetic bound ${arithmeticBound}.`);
  if (sampleSpacing !== null && size <= Math.abs(Number(sampleSpacing))) return source('SAMPLING_ERROR', `Comparable to the sample spacing ${sampleSpacing}; the domain between samples was not examined.`);
  return source('UNRESOLVED_ERROR', 'Larger than every declared bound. This is not attributed to rounding by default.');
  function source(kind, reason) { return Object.freeze({ kind, meaning: ERROR_SOURCES[kind], observed: String(observed), reason }); }
}

/** Package a numerical check as a two-status result. */
export function numericalCheck({ id, kind = 'numerical', passed, execution = EXECUTION_STATUS.COMPLETE, precision, method, evidence = [], notes = [] }) {
  return checkResult({
    id, kind, execution,
    verification: execution !== EXECUTION_STATUS.COMPLETE ? 'NOT_RUN' : (passed ? 'NUMERICAL_PASS' : 'FAIL'),
    precision, method, evidence, notes,
  });
}
