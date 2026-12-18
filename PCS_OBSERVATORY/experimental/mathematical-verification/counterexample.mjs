/** PCS-MVL · Counterexample search.
 *
 * The search examines a REGION, never a line. When the claim under test is
 * "every nontrivial zero has real part 1/2", restricting the search to
 * Re(s) = 1/2 would assume the conclusion, so `searchZeros` sweeps a
 * rectangle in sigma and t and reports the real part it actually finds.
 *
 * Outcomes, kept apart on purpose:
 *   CANDIDATE_COUNTEREXAMPLE  a point where the claim appears to fail
 *   CONFIRMED_COUNTEREXAMPLE  that point is certified, by mathematics and not
 *                             by a numerical threshold, to fail the claim
 *   NO_COUNTEREXAMPLE_FOUND   the search ran and found nothing
 *   SEARCH_INCONCLUSIVE       the search could not complete its own checks
 *
 * NO_COUNTEREXAMPLE_FOUND is not a proof and the record says so in words.
 *
 * On the two kinds of uncertainty (GPT ruling, 2026-12-18). The secant step
 * this module reports is a NUMERICAL_UNCERTAINTY_ESTIMATE: a convergence
 * diagnostic. A small step does NOT prove the true zero lies within it.
 * A CERTIFIED_ROOT_ENCLOSURE — an interval with a mathematical argument
 * behind it — is a different object, and this module does not produce one.
 * Therefore no amount of agreement between precision passes can, on its own,
 * promote a candidate to CONFIRMED_COUNTEREXAMPLE for a real mathematical
 * claim. `classifySearch` requires a `certification` for that promotion, and
 * without one the ceiling is CANDIDATE_COUNTEREXAMPLE however clean the
 * numbers look. This is the rule that stops the laboratory from announcing
 * its own rounding as a refutation of the Riemann Hypothesis — which the
 * first version of this file did.
 */
import { createComplexContext } from './complex.mjs';

export const COUNTEREXAMPLE_VERSION = 'pcs-mvl-counterexample-0.1.0';
export const OUTCOMES = Object.freeze({
  CANDIDATE_COUNTEREXAMPLE: 'CANDIDATE_COUNTEREXAMPLE',
  CONFIRMED_COUNTEREXAMPLE: 'CONFIRMED_COUNTEREXAMPLE',
  NO_COUNTEREXAMPLE_FOUND: 'NO_COUNTEREXAMPLE_FOUND',
  SEARCH_INCONCLUSIVE: 'SEARCH_INCONCLUSIVE',
});

/** How much a reported interval is actually worth. */
export const UNCERTAINTY_KINDS = Object.freeze({
  NUMERICAL_UNCERTAINTY_ESTIMATE: {
    id: 'NUMERICAL_UNCERTAINTY_ESTIMATE',
    establishes: 'How fast the refinement was still moving when it stopped.',
    doesNotEstablish: 'That the true zero lies inside it. It is a diagnostic, not a bound.',
  },
  CERTIFIED_ROOT_ENCLOSURE: {
    id: 'CERTIFIED_ROOT_ENCLOSURE',
    establishes: 'That a zero exists in the stated region, by a mathematical argument (interval arithmetic, an argument-principle count, or exact algebra).',
    doesNotEstablish: 'Anything about zeros outside the stated region.',
  },
});

/** What is allowed to promote a candidate to a confirmed counterexample. */
export const CERTIFICATION_KINDS = Object.freeze({
  /** The function's roots are known exactly, in closed form. Only honest for
   *  artificial control functions; zeta and Dirichlet L have no such roots. */
  EXACT_ALGEBRAIC: 'EXACT_ALGEBRAIC',
  /** A rigorous enclosure from interval arithmetic or an argument-principle
   *  count. Not implemented here; declaring it requires supplying the proof. */
  CERTIFIED_ROOT_ENCLOSURE: 'CERTIFIED_ROOT_ENCLOSURE',
});

export class SearchError extends Error {
  constructor(code, message) { super(message); this.name = 'SearchError'; this.code = code; }
}
const fail = (code, message) => { throw new SearchError(code, message); };

/**
 * Grid-scan a rectangle for local minima of |f|, then refine each by the
 * secant method in the complex plane.
 *
 * `evaluate(context, s)` returns a complex value in that context, or null
 * where the function is not defined.
 */
export function searchZeros({
  evaluate, sigmaRange, tRange, sigmaSteps = 9, tSteps = 200,
  precision = 50, refinePrecision = null, label = 'zero-search',
  zeroThreshold = null, maxZeros = 64,
}) {
  if (typeof evaluate !== 'function') fail('INVALID_SEARCH', 'searchZeros needs an evaluate(context, s) function.');
  if (!Array.isArray(sigmaRange) || sigmaRange.length !== 2) fail('INVALID_SEARCH', 'sigmaRange must be [low, high].');
  if (!Array.isArray(tRange) || tRange.length !== 2) fail('INVALID_SEARCH', 'tRange must be [low, high].');
  if (sigmaSteps < 2 || tSteps < 2 || sigmaSteps * tSteps > 400000) fail('RESOURCE_LIMIT', 'Grid must be at least 2x2 and at most 400,000 points.');

  const c = createComplexContext({ precision });
  const sigmaLow = Number(sigmaRange[0]), sigmaHigh = Number(sigmaRange[1]);
  const tLow = Number(tRange[0]), tHigh = Number(tRange[1]);
  const sigmaStep = (sigmaHigh - sigmaLow) / (sigmaSteps - 1);
  const tStep = (tHigh - tLow) / (tSteps - 1);

  // |f| on the grid. Undefined points are recorded, not skipped silently.
  const magnitude = [], undefinedPoints = [];
  for (let i = 0; i < sigmaSteps; i++) {
    const row = [];
    for (let j = 0; j < tSteps; j++) {
      const s = c.C(String(sigmaLow + i * sigmaStep), String(tLow + j * tStep));
      let m = null;
      try {
        const value = evaluate(c, s);
        if (value !== null) m = Number(c.abs(value).toString());
      } catch (error) {
        undefinedPoints.push({ sigma: sigmaLow + i * sigmaStep, t: tLow + j * tStep, code: error.code || 'ERROR' });
      }
      row.push(m);
    }
    magnitude.push(row);
  }

  // Local minima over the 8-neighbourhood.
  const seeds = [];
  for (let i = 0; i < sigmaSteps; i++) for (let j = 0; j < tSteps; j++) {
    const here = magnitude[i][j];
    if (here === null) continue;
    let minimal = true;
    for (let di = -1; di <= 1 && minimal; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const a = i + di, b = j + dj;
      if (a < 0 || b < 0 || a >= sigmaSteps || b >= tSteps) continue;
      const other = magnitude[a][b];
      if (other !== null && other < here) { minimal = false; break; }
    }
    if (minimal) seeds.push({ sigma: sigmaLow + i * sigmaStep, t: tLow + j * tStep, magnitude: here });
  }
  seeds.sort((a, b) => a.magnitude - b.magnitude);
  const used = seeds.slice(0, maxZeros);

  const refineAt = (digits) => {
    const rc = createComplexContext({ precision: digits });
    // The stopping threshold has to follow the precision. A fixed one makes a
    // higher-precision pass stop in the same place as a lower one, which would
    // turn "it reproduced at higher precision" into a tautology.
    const threshold = zeroThreshold ? new rc.D(zeroThreshold) : new rc.D(10).pow(-Math.floor(digits * 0.8));
    const found = [];
    for (const seed of used) {
      let s0 = rc.C(String(seed.sigma), String(seed.t));
      let s1 = rc.add(s0, rc.C(String(sigmaStep / 8), String(tStep / 8)));
      let f0, f1;
      try { f0 = evaluate(rc, s0); f1 = evaluate(rc, s1); } catch { continue; }
      if (!f0 || !f1) continue;
      let converged = false, lastStep = null;
      for (let step = 0; step < 200; step++) {
        const denominator = rc.sub(f1, f0);
        if (rc.isZero(denominator)) break;
        let next;
        try { next = rc.sub(s1, rc.mul(f1, rc.div(rc.sub(s1, s0), denominator))); } catch { break; }
        lastStep = rc.abs(rc.sub(next, s1));
        s0 = s1; f0 = f1; s1 = next;
        try { f1 = evaluate(rc, s1); } catch { break; }
        if (!f1) break;
        if (rc.abs(f1).lt(threshold)) { converged = true; break; }
        // The secant step has stopped moving: this is as close as this
        // precision can get, and the step size is the honest uncertainty.
        if (lastStep.lt(new rc.D(10).pow(-Math.floor(digits * 0.9)))) { converged = true; break; }
      }
      if (!converged) continue;
      // Keep only points inside the searched rectangle, and deduplicate.
      const sigma = Number(s1.re.toString()), t = Number(s1.im.toString());
      if (sigma < sigmaLow - sigmaStep || sigma > sigmaHigh + sigmaStep || t < tLow - tStep || t > tHigh + tStep) continue;
      if (found.some((z) => Math.abs(z.t - t) < Math.abs(tStep) / 4 && Math.abs(z.sigma - sigma) < 1e-6)) continue;
      // How far the true zero could still be from the reported point: the
      // secant step that WOULD be taken next, |f| * |ds| / |df|. At an exact
      // root this is zero; the last step actually taken is not a usable
      // estimate, because on a linear function it is the whole first jump.
      let uncertainty;
      try {
        const df = rc.sub(f1, f0);
        uncertainty = rc.isZero(df)
          ? Number(rc.abs(f1).toString())
          : Number(rc.abs(rc.mul(f1, rc.div(rc.sub(s1, s0), df))).toString());
      } catch { uncertainty = Number(rc.abs(f1).toString()); }
      if (!Number.isFinite(uncertainty)) uncertainty = Number(rc.abs(f1).toString());
      void lastStep;
      found.push({
        sigma, t,
        re: s1.re.toSignificantDigits(digits).toString(),
        im: s1.im.toSignificantDigits(digits).toString(),
        residual: rc.abs(f1).toSignificantDigits(5).toString(),
        uncertainty,
        // The name travels with the number, so no caller can mistake a
        // convergence diagnostic for a proved bound on where the zero is.
        uncertaintyKind: UNCERTAINTY_KINDS.NUMERICAL_UNCERTAINTY_ESTIMATE.id,
        precision: digits,
      });
    }
    return found.sort((a, b) => a.t - b.t);
  };

  const zeros = refineAt(precision);
  const confirmPrecision = refinePrecision ?? precision * 2;
  const zerosHigh = zeros.length ? refineAt(confirmPrecision) : [];

  return Object.freeze({
    version: COUNTEREXAMPLE_VERSION, label,
    region: Object.freeze({ sigmaRange: [sigmaLow, sigmaHigh], tRange: [tLow, tHigh], sigmaSteps, tSteps, sigmaStep, tStep }),
    regionNote: 'The real part was swept across the whole declared range. No zero was assumed to lie on any particular line.',
    gridPoints: sigmaSteps * tSteps,
    undefinedPoints: Object.freeze(undefinedPoints),
    seedCount: seeds.length,
    zeros: Object.freeze(zeros.map(Object.freeze)),
    zerosAtHigherPrecision: Object.freeze(zerosHigh.map(Object.freeze)),
    confirmPrecision,
    samplingLimitation: `Between grid points nothing was examined. Spacing is ${sigmaStep} in sigma and ${tStep} in t; a zero closer together than that can be missed entirely.`,
  });
}

/**
 * Decide an outcome for a predicate over the located zeros.
 * `predicate(zero)` returns true when the zero satisfies the claim.
 */
export function classifySearch({ search, predicate, claim, deviation = null, uncertaintyFactor = 10, tolerance = 1e-20, certification = null }) {
  if (certification !== null) {
    if (!CERTIFICATION_KINDS[certification.kind]) fail('INVALID_CERTIFICATION', `certification.kind must be one of ${Object.keys(CERTIFICATION_KINDS).join(', ')}.`);
    if (typeof certification.certifies !== 'function') fail('INVALID_CERTIFICATION', 'certification.certifies(zero) must be a function that decides, without reference to the numerical threshold, whether this point genuinely fails the claim.');
    if (typeof certification.justification !== 'string' || certification.justification.length < 20) fail('INVALID_CERTIFICATION', 'certification.justification must state the mathematical grounds in words. A certification without a stated argument is not a certification.');
  }
  if (!search?.zeros) fail('INVALID_SEARCH', 'A completed search record is required.');
  if (typeof predicate !== 'function') fail('INVALID_SEARCH', 'A predicate is required.');
  // `deviation(zero)` says how far this zero is from satisfying the claim.
  // Without it every apparent failure is taken at face value.
  const deviationExceedsUncertainty = (zero) => {
    if (typeof deviation !== 'function') return true;
    const size = Math.abs(Number(deviation(zero)));
    const noise = Math.abs(Number(zero.uncertainty ?? 0)) * uncertaintyFactor;
    return Number.isFinite(size) && size > noise;
  };
  const base = { version: COUNTEREXAMPLE_VERSION, claim, region: search.region, zerosExamined: search.zeros.length };

  if (!search.zeros.length) {
    return Object.freeze({
      ...base, outcome: OUTCOMES.SEARCH_INCONCLUSIVE,
      reason: 'No zero was located in the region, so the claim about zeros was not exercised at all.',
      doesNotEstablish: 'Nothing. An empty search is not evidence either way.',
      samplingLimitation: search.samplingLimitation,
    });
  }

  const apparent = search.zeros.filter((zero) => !predicate(zero));
  // A deviation no larger than the refinement's own uncertainty is not a
  // deviation. Demoting these here is what keeps the search from announcing
  // its own rounding as a counterexample.
  const withinUncertainty = apparent.filter((zero) => !deviationExceedsUncertainty(zero));
  const failures = apparent.filter((zero) => deviationExceedsUncertainty(zero));
  if (!failures.length) {
    return Object.freeze({
      ...base, outcome: OUTCOMES.NO_COUNTEREXAMPLE_FOUND,
      uncertaintyKind: UNCERTAINTY_KINDS.NUMERICAL_UNCERTAINTY_ESTIMATE.id,
      withinUncertainty: Object.freeze(withinUncertainty.map(Object.freeze)),
      reason: withinUncertainty.length
        ? `All ${search.zeros.length} located zeros satisfied the claim at ${search.zeros[0].precision} digits once ${withinUncertainty.length} apparent deviation(s) smaller than the refinement uncertainty were set aside.`
        : `All ${search.zeros.length} located zeros satisfied the claim at ${search.zeros[0].precision} digits.`,
      doesNotEstablish: 'That the claim is true. Finding no counterexample in a finite region at finite precision is not a proof, and the region examined is a bounded rectangle.',
      samplingLimitation: search.samplingLimitation,
    });
  }

  // A failure must survive the higher-precision pass to be more than a
  // candidate, and must still exceed the uncertainty of THAT pass.
  const survived = failures.filter((zero) => {
    const match = search.zerosAtHigherPrecision.find((z) => Math.abs(z.t - zero.t) < Math.max(1e-6, Math.abs(search.region.tStep) / 4));
    return match ? (!predicate(match) && deviationExceedsUncertainty(match)) : false;
  });
  if (!survived.length) {
    return Object.freeze({
      ...base, outcome: OUTCOMES.CANDIDATE_COUNTEREXAMPLE,
      candidates: Object.freeze(failures.map(Object.freeze)),
      withinUncertainty: Object.freeze(withinUncertainty.map(Object.freeze)),
      reason: `${failures.length} located zero(s) failed the claim at ${failures[0].precision} digits but did not reproduce at ${search.confirmPrecision} digits.`,
      doesNotEstablish: 'That a counterexample exists. A discrepancy that vanishes with precision is a numerical artefact until shown otherwise.',
      nextStep: 'Re-run with a finer grid and an independent algorithm before this is reported as anything.',
      samplingLimitation: search.samplingLimitation,
    });
  }
  // Surviving two precision passes is NOT enough. Both passes use the same
  // code and the same unbounded diagnostic, so agreement between them is
  // agreement with itself. A promotion to CONFIRMED needs an argument from
  // outside the numerics.
  const certified = certification ? survived.filter((zero) => certification.certifies(zero) === true) : [];
  if (!certified.length) {
    return Object.freeze({
      ...base, outcome: OUTCOMES.CANDIDATE_COUNTEREXAMPLE,
      candidates: Object.freeze(failures.map(Object.freeze)),
      withinUncertainty: Object.freeze(withinUncertainty.map(Object.freeze)),
      reproducedAtHigherPrecision: Object.freeze(survived.map(Object.freeze)),
      confirmPrecision: search.confirmPrecision,
      uncertaintyKind: UNCERTAINTY_KINDS.NUMERICAL_UNCERTAINTY_ESTIMATE.id,
      reason: `${survived.length} located zero(s) failed the claim at both ${failures[0].precision} and ${search.confirmPrecision} digits${certification ? ', but the supplied certification did not certify any of them' : ', and no certification was supplied'}.`,
      doesNotEstablish: 'That a counterexample exists. Reproducing a deviation at higher precision shows the deviation is stable under this algorithm; it does not show the true zero is where the algorithm puts it.',
      nextStep: 'Obtain a CERTIFIED_ROOT_ENCLOSURE, or exact roots, and an independent high-precision computation that shares no code with this one. Until then this stays a candidate, whatever the digits say.',
      samplingLimitation: search.samplingLimitation,
    });
  }
  return Object.freeze({
    ...base, outcome: OUTCOMES.CONFIRMED_COUNTEREXAMPLE,
    candidates: Object.freeze(failures.map(Object.freeze)),
    withinUncertainty: Object.freeze(withinUncertainty.map(Object.freeze)),
    reproducedAtHigherPrecision: Object.freeze(survived.map(Object.freeze)),
    confirmed: Object.freeze(certified.map(Object.freeze)),
    confirmPrecision: search.confirmPrecision,
    certification: Object.freeze({ kind: certification.kind, justification: certification.justification }),
    uncertaintyKind: UNCERTAINTY_KINDS.CERTIFIED_ROOT_ENCLOSURE.id,
    reason: `${certified.length} located zero(s) failed the claim at ${failures[0].precision} and ${search.confirmPrecision} digits AND were certified by ${certification.kind}.`,
    doesNotEstablish: 'Where in the argument the error lies, nor that the rest of the work is wrong. It establishes that this claim, as stated, does not hold at this point.',
    required: 'Before this is published anywhere it must also be reproduced by an algorithm that shares no code with the one that found it.',
    tolerance,
  });
}
