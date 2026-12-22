/* PCS-MVL U6 · Counterexample search over a declared index set.
 *
 * Why this file exists
 * --------------------
 * `counterexample.mjs:searchZeros` grid-scans a complex rectangle for zeros of
 * an analytic function. It is the only search PCS had, and it answers one
 * question: where are the zeros. There was no way to ask "is this claim false
 * somewhere in ℕ?", and the consequence was recorded in the capability audit:
 * for CAP-04 class C, PCS could not look for n = 40, and the audit found
 * 1681 = 41² by calling SymPy directly, OUTSIDE PCS. A capability exercised
 * by stepping around the system is not a capability of the system.
 *
 * This module searches a declared index set — a finite integer range, an
 * arithmetic progression, a rational grid — for a point where a predicate
 * fails. `searchZeros` is not touched: its tests are a frozen regression
 * surface and the two searches answer different questions.
 *
 * The asymmetry this is built around, inherited from `counterexample.mjs`
 * -----------------------------------------------------------------------
 * A finite search can REFUTE a universal claim and can never ESTABLISH one.
 * Finding no counterexample over 0…100 is a fact about 0…100. So:
 *
 *   * NO_COUNTEREXAMPLE_FOUND always carries the bounds actually searched,
 *     and its `doesNotEstablish` says in the body — not in a footnote — that
 *     it is not evidence the claim holds.
 *   * A point where the predicate fails is a CANDIDATE. Only exact arithmetic
 *     or a stated certification promotes it to CONFIRMED.
 *   * A numerical near-miss is never a refutation. That rule is
 *     `counterexample.mjs`'s and it is not relaxed here because the index set
 *     happens to be discrete.
 *
 * Exactness is recomputed, not accepted
 * -------------------------------------
 * U4's discipline: a caller who says "this is exact" has said something about
 * their own confidence. So a caller does not supply `exact: true`. They supply
 * EVIDENCE of a checkable kind — a factorization, an exact rational value —
 * and this module verifies it here, in integer arithmetic, before anything is
 * promoted. Evidence that does not verify leaves the point a candidate, and
 * says which check failed.
 */
import { OUTCOMES, CERTIFICATION_KINDS, SearchError } from './counterexample.mjs';

export const INDEX_SET_VERSION = 'pcs-mvl-index-set-0.1.0';

const fail = (code, message) => { throw new SearchError(code, message); };

/** The index sets this module can enumerate. Each is finite by construction:
 *  there is no form here that describes an unbounded set, because a search
 *  over one cannot terminate and a search that cannot terminate cannot report
 *  the bounds it covered. */
export const INDEX_SET_KINDS = Object.freeze({
  INTEGER_RANGE: {
    id: 'INTEGER_RANGE',
    shape: '{ kind: "INTEGER_RANGE", from, to, step = 1 }',
    describes: 'Every integer from `from` to `to` inclusive, in steps of `step`.',
  },
  ARITHMETIC_PROGRESSION: {
    id: 'ARITHMETIC_PROGRESSION',
    shape: '{ kind: "ARITHMETIC_PROGRESSION", first, difference, count }',
    describes: 'The first `count` terms of first, first+difference, ….',
  },
  RATIONAL_GRID: {
    id: 'RATIONAL_GRID',
    shape: '{ kind: "RATIONAL_GRID", from, to, denominator }',
    describes:
      'Every rational with the given denominator between `from` and `to` inclusive. '
      + 'Exact: the points are numerator/denominator pairs, never decimals.',
  },
});

/** How a point was evaluated, which is what decides whether it may promote. */
export const EVALUATION = Object.freeze({
  EXACT: {
    id: 'EXACT',
    establishes: 'The predicate was decided by exact arithmetic at this point.',
    mayPromote: true,
  },
  NUMERICAL: {
    id: 'NUMERICAL',
    establishes: 'The predicate was decided by finite-precision arithmetic at this point.',
    mayPromote: false,
    doesNotEstablish:
      'That the predicate fails there. A floating-point difference is a difference '
      + 'between two approximations, and a near-miss is not a refutation.',
  },
});

/** Evidence a failure can offer, each verified here rather than trusted.
 *
 *  A kind is listed only when this module can CHECK it in integer arithmetic.
 *  Anything else is a certification's business: it must come with a stated
 *  mathematical argument, as in `counterexample.mjs`. */
export const EXACT_WITNESS_KINDS = Object.freeze({
  /** `{ value, factors }`. Checked: the factors multiply to the value and each
   *  is greater than one, so the value is composite. This refutes primality
   *  and nothing else. */
  INTEGER_FACTORIZATION: 'INTEGER_FACTORIZATION',
  /** `{ lhs: {n, d}, rhs: {n, d} }`. Checked: the two rationals differ, by
   *  cross-multiplication. No division, so no rounding. */
  EXACT_RATIONAL_INEQUALITY: 'EXACT_RATIONAL_INEQUALITY',
  /** `{ lhs, rhs }`, integers. Checked: they differ. */
  EXACT_INTEGER_INEQUALITY: 'EXACT_INTEGER_INEQUALITY',
});

/** What a predicate may answer about one point. */
export const POINT_VERDICT = Object.freeze({
  HOLDS: 'HOLDS',
  FAILS: 'FAILS',
  /** The predicate could not decide this point. Not a failure, and not a
   *  pass: a search containing these has a hole in it and must say so. */
  NOT_DECIDED: 'NOT_DECIDED',
});

const big = (value, what) => {
  try {
    return BigInt(value);
  } catch {
    return fail('NOT_AN_INTEGER', `${what} must be an integer; received ${String(value)}.`);
  }
};

/* ---- enumerating the set ---------------------------------------------- */

/** The points of a declared set, as exact values. Integers are BigInt;
 *  rationals are {n, d} with d > 0. Never a float. */
export function enumerateIndexSet(set, { limit = 100000 } = {}) {
  if (!set || typeof set !== 'object') fail('INVALID_SET', 'An index set must be declared.');
  if (!INDEX_SET_KINDS[set.kind]) {
    fail('UNSUPPORTED_SET_KIND',
      `${String(set.kind)} is not an index set this module enumerates. Supported: `
      + `${Object.keys(INDEX_SET_KINDS).join(', ')}. An unbounded set is deliberately `
      + 'absent: a search over one cannot report the bounds it covered.');
  }
  const points = [];
  const push = (point) => {
    if (points.length >= limit) {
      fail('SET_TOO_LARGE',
        `the declared set has more than ${limit} points. Raise \`limit\` deliberately, `
        + 'or declare a smaller set. A search is not silently truncated, because a '
        + 'truncated search reports bounds it did not cover.');
    }
    points.push(point);
  };

  if (set.kind === 'INTEGER_RANGE') {
    const from = big(set.from, 'from');
    const to = big(set.to, 'to');
    const step = big(set.step ?? 1, 'step');
    if (step === 0n) fail('INVALID_SET', 'step must not be zero.');
    if (step > 0n && to < from) fail('EMPTY_SET', 'to is below from with a positive step, so the set is empty. An empty search establishes nothing and is refused rather than reported as finding nothing.');
    if (step < 0n && to > from) fail('EMPTY_SET', 'to is above from with a negative step, so the set is empty.');
    for (let n = from; step > 0n ? n <= to : n >= to; n += step) push({ n, d: 1n, kind: 'INTEGER' });
    return Object.freeze({ points: Object.freeze(points), bounds: describeBounds(set, points) });
  }

  if (set.kind === 'ARITHMETIC_PROGRESSION') {
    const first = big(set.first, 'first');
    const difference = big(set.difference, 'difference');
    const count = Number(big(set.count, 'count'));
    if (!Number.isInteger(count) || count <= 0) fail('EMPTY_SET', 'count must be a positive integer.');
    for (let i = 0; i < count; i += 1) {
      push({ n: first + difference * BigInt(i), d: 1n, kind: 'INTEGER' });
    }
    return Object.freeze({ points: Object.freeze(points), bounds: describeBounds(set, points) });
  }

  // RATIONAL_GRID
  const denominator = big(set.denominator, 'denominator');
  if (denominator <= 0n) fail('INVALID_SET', 'denominator must be positive.');
  const from = big(set.from, 'from');
  const to = big(set.to, 'to');
  if (to < from) fail('EMPTY_SET', 'to is below from, so the set is empty.');
  for (let n = from * denominator; n <= to * denominator; n += 1n) {
    push({ n, d: denominator, kind: 'RATIONAL' });
  }
  return Object.freeze({ points: Object.freeze(points), bounds: describeBounds(set, points) });
}

function describeBounds(set, points) {
  const text = (p) => (p.d === 1n ? String(p.n) : `${p.n}/${p.d}`);
  return Object.freeze({
    kind: set.kind,
    declared: Object.freeze({ ...set }),
    pointsSearched: points.length,
    first: points.length ? text(points[0]) : null,
    last: points.length ? text(points[points.length - 1]) : null,
    /** Said here, in the record, because this is the sentence a reader of a
     *  NO_COUNTEREXAMPLE_FOUND result most needs and most easily drops. */
    covers: points.length
      ? `exactly the ${points.length} point(s) of this set, from ${text(points[0])} to `
        + `${text(points[points.length - 1])}. Nothing is covered outside it.`
      : 'nothing',
  });
}

/* ---- verifying a failure ----------------------------------------------- */

/** Whether the evidence offered for a failure checks out here, in integer
 *  arithmetic. Returns {verified, kind, detail}. Never throws on bad evidence:
 *  unverifiable evidence is an ordinary outcome, not a programming error. */
export function verifyExactWitness(evidence) {
  if (!evidence || typeof evidence !== 'object') {
    return { verified: false, kind: null, detail: 'no evidence was offered' };
  }
  const { kind } = evidence;
  if (!EXACT_WITNESS_KINDS[kind]) {
    return {
      verified: false,
      kind: kind ?? null,
      detail: `${String(kind)} is not an evidence kind this module can check. `
        + `Checkable: ${Object.keys(EXACT_WITNESS_KINDS).join(', ')}. Anything else `
        + 'needs a certification with a stated argument.',
    };
  }
  try {
    if (kind === 'INTEGER_FACTORIZATION') {
      const value = BigInt(evidence.value);
      const factors = (evidence.factors ?? []).map((f) => BigInt(f));
      if (factors.length < 2) {
        return { verified: false, kind, detail: 'a factorization needs at least two factors' };
      }
      if (factors.some((f) => f <= 1n)) {
        return { verified: false, kind, detail: 'every factor must exceed 1; a factor of 1 shows nothing' };
      }
      const product = factors.reduce((a, b) => a * b, 1n);
      if (product !== value) {
        return { verified: false, kind, detail: `the factors multiply to ${product}, not to ${value}` };
      }
      return {
        verified: true,
        kind,
        detail: `${value} = ${factors.join(' × ')}, recomputed here in integer arithmetic. `
          + `${value} is composite.`,
        establishes: `that ${value} is not prime`,
        doesNotEstablish: 'anything about any other point of the set, or about the claim elsewhere',
      };
    }
    if (kind === 'EXACT_INTEGER_INEQUALITY') {
      const lhs = BigInt(evidence.lhs);
      const rhs = BigInt(evidence.rhs);
      if (lhs === rhs) return { verified: false, kind, detail: `${lhs} equals ${rhs}; the sides agree` };
      return {
        verified: true, kind,
        detail: `${lhs} ≠ ${rhs}, in exact integer arithmetic`,
        establishes: 'that the two sides differ at this point',
        doesNotEstablish: 'anything at any other point',
      };
    }
    // EXACT_RATIONAL_INEQUALITY — cross-multiplied, so no division and no rounding.
    const ln = BigInt(evidence.lhs?.n);
    const ld = BigInt(evidence.lhs?.d);
    const rn = BigInt(evidence.rhs?.n);
    const rd = BigInt(evidence.rhs?.d);
    if (ld === 0n || rd === 0n) return { verified: false, kind, detail: 'a denominator is zero' };
    if (ln * rd === rn * ld) {
      return { verified: false, kind, detail: `${ln}/${ld} equals ${rn}/${rd}; the sides agree` };
    }
    return {
      verified: true, kind,
      detail: `${ln}/${ld} ≠ ${rn}/${rd}, by cross-multiplication: ${ln * rd} ≠ ${rn * ld}. `
        + 'No division was performed, so no rounding entered.',
      establishes: 'that the two sides differ at this point',
      doesNotEstablish: 'anything at any other point',
    };
  } catch (error) {
    return { verified: false, kind, detail: `the evidence is not integer-valued: ${error.message}` };
  }
}

/* ---- the search --------------------------------------------------------- */

/**
 * Search a declared index set for a point where `predicate` fails.
 *
 * `predicate(point)` receives `{n, d, kind, value}` — `value` is the exact
 * integer when d is 1, otherwise null, because there is no exact JS number for
 * a general rational and offering a float here is how rounding gets in. It
 * returns `{verdict, evidence?, evaluation?, detail?}`.
 *
 * The caller does NOT say whether a failure is confirmed. They offer evidence;
 * this function checks it.
 */
export function searchIndexSet(options = {}) {
  const { points, bounds, certification, predicate, claim, stopAtFirst } = prepare(options);
  const collected = { failures: [], undecided: [], examined: 0 };
  for (const point of points) {
    const asked = askedForm(point);
    collected.examined += 1;
    let answer;
    try {
      answer = predicate(asked);
    } catch (error) {
      collected.undecided.push(thrownBy(asked, error));
      continue;
    }
    if (recordAnswer(collected, asked, answer, certification) && stopAtFirst) break;
  }
  return classifyIndexSearch({ claim, bounds, certification, ...collected });
}

/**
 * The same search with an asynchronous predicate, for a predicate that calls
 * the SymPy backend. Deliberately a separate entry point rather than an
 * `await` in the synchronous one: a caller who passes an async predicate to
 * `searchIndexSet` would get a Promise treated as an object with no `verdict`,
 * which lands in `undecided` as VERDICT_NOT_RECOGNISED — a hole, not a pass.
 * Two names make the mistake impossible instead of merely survivable.
 */
export async function searchIndexSetAsync(options = {}) {
  const { points, bounds, certification, predicate, claim, stopAtFirst } = prepare(options);
  const collected = { failures: [], undecided: [], examined: 0 };
  for (const point of points) {
    const asked = askedForm(point);
    collected.examined += 1;
    let answer;
    try {
      answer = await predicate(asked);
    } catch (error) {
      collected.undecided.push(thrownBy(asked, error));
      continue;
    }
    if (recordAnswer(collected, asked, answer, certification) && stopAtFirst) break;
  }
  return classifyIndexSearch({ claim, bounds, certification, ...collected });
}

const askedForm = (point) => Object.freeze({
  ...point,
  value: point.d === 1n ? point.n : null,
  text: point.d === 1n ? String(point.n) : `${point.n}/${point.d}`,
});

const thrownBy = (asked, error) => Object.freeze({
  point: asked.text,
  reason: 'PREDICATE_THREW',
  detail: `${error.name}: ${error.message}`.slice(0, 200),
});

/** Record one answer. Returns true when it was a failure, so the caller can
 *  honour `stopAtFirst`. */
function recordAnswer(collected, asked, answer, certification) {
  const verdict = answer?.verdict;
  if (verdict === POINT_VERDICT.HOLDS) return false;
  if (verdict !== POINT_VERDICT.FAILS) {
    collected.undecided.push(Object.freeze({
      point: asked.text,
      reason: verdict === POINT_VERDICT.NOT_DECIDED ? 'NOT_DECIDED' : 'VERDICT_NOT_RECOGNISED',
      detail: String(answer?.detail ?? `the predicate answered ${String(verdict)}`).slice(0, 200),
    }));
    return false;
  }
  const evaluation = EVALUATION[answer.evaluation ?? 'NUMERICAL'] ?? EVALUATION.NUMERICAL;
  const witness = verifyExactWitness(answer.evidence);
  collected.failures.push(Object.freeze({
    point: asked.text,
    n: String(asked.n),
    d: String(asked.d),
    evaluation: evaluation.id,
    detail: String(answer.detail ?? '').slice(0, 300) || null,
    witness: Object.freeze(witness),
    certified: certification ? certification.certifies(asked) === true : false,
  }));
  return true;
}

/** Validate the request and enumerate the set. Shared by both entry points so
 *  the refusals cannot drift apart between them. */
function prepare({
  claim, set, predicate, certification = null, limit = 100000, stopAtFirst = false,
} = {}) {
  if (typeof claim !== 'string' || claim.trim().length < 3) {
    fail('INVALID_CLAIM', 'The claim being searched must be stated, so the result says what it is about.');
  }
  if (typeof predicate !== 'function') fail('INVALID_PREDICATE', 'A predicate is required.');
  if (certification !== null) {
    if (!CERTIFICATION_KINDS[certification.kind]) {
      fail('INVALID_CERTIFICATION',
        `certification.kind must be one of ${Object.keys(CERTIFICATION_KINDS).join(', ')}.`);
    }
    if (typeof certification.certifies !== 'function') {
      fail('INVALID_CERTIFICATION', 'certification.certifies(point) must be a function.');
    }
    if (typeof certification.justification !== 'string' || certification.justification.length < 20) {
      fail('INVALID_CERTIFICATION',
        'certification.justification must state the mathematical grounds in words. '
        + 'A certification without a stated argument is not a certification.');
    }
  }

  const { points, bounds } = enumerateIndexSet(set, { limit });
  return { points, bounds, certification, predicate, claim, stopAtFirst };
}

/** Decide an outcome from the points examined. Pure: no searching happens
 *  here, which is what lets both entry points share one verdict table. */
export function classifyIndexSearch({
  claim, bounds, failures, undecided, examined, certification = null,
}) {
  const base = {
    version: INDEX_SET_VERSION,
    claim,
    bounds,
    pointsExamined: examined,
    undecided: Object.freeze(undecided),
    searchIsFinite: true,
  };

  if (undecided.length && !failures.length) {
    return Object.freeze({
      ...base,
      outcome: OUTCOMES.SEARCH_INCONCLUSIVE,
      reason: `${undecided.length} of ${examined} point(s) were not decided, and no point was `
        + 'shown to fail. A search with holes in it has not covered its own set.',
      doesNotEstablish: 'Anything. Points the predicate could not decide are not points it passed.',
    });
  }

  if (!failures.length) {
    return Object.freeze({
      ...base,
      outcome: OUTCOMES.NO_COUNTEREXAMPLE_FOUND,
      reason: `No point of the declared set failed the claim. ${bounds.covers}`,
      // The sentence that matters. A finite search that finds nothing is a
      // fact about the set it searched, and the bounds travel with it.
      doesNotEstablish:
        'That the claim is true. Finding no counterexample over a finite set is not a '
        + 'proof over any larger set, and says nothing at all about points outside '
        + `the bounds recorded here (${bounds.covers}). Not finding a counterexample `
        + 'is not finding that none exists.',
    });
  }

  // Exact arithmetic that was CHECKED here, or a certification with a stated
  // argument. A caller's own assurance is neither.
  const confirmed = failures.filter(
    (f) => (f.evaluation === 'EXACT' && f.witness.verified) || f.certified,
  );

  if (!confirmed.length) {
    return Object.freeze({
      ...base,
      outcome: OUTCOMES.CANDIDATE_COUNTEREXAMPLE,
      candidates: Object.freeze(failures),
      reason: `${failures.length} point(s) failed the claim, and none was established exactly. `
        + failures.map((f) => `${f.point}: ${f.witness.detail}`).join('; ').slice(0, 300),
      doesNotEstablish:
        'That a counterexample exists. A failure found by finite-precision arithmetic, or '
        + 'offered with evidence that did not check out, is a candidate. A numerical '
        + 'near-miss is not a refutation however small the margin.',
      nextStep:
        'Supply evidence of a checkable kind — a factorization, an exact rational '
        + 'inequality — or a certification stating the mathematical grounds.',
    });
  }

  return Object.freeze({
    ...base,
    outcome: OUTCOMES.CONFIRMED_COUNTEREXAMPLE,
    candidates: Object.freeze(failures),
    confirmed: Object.freeze(confirmed),
    reason: `${confirmed.length} point(s) failed the claim and were established exactly: `
      + confirmed.map((f) => `${f.point} — ${f.witness.detail || 'certified'}`).join('; ').slice(0, 400),
    establishes:
      'That this claim, as stated, does not hold at the point(s) named. One exact '
      + 'counterexample refutes a universal claim.',
    doesNotEstablish:
      'Where in the argument the error lies, nor that anything else in the work is '
      + 'wrong, nor anything about the claim at any other point.',
    ...(certification
      ? { certification: Object.freeze({ kind: certification.kind, justification: certification.justification }) }
      : {}),
  });
}

/* ---- a predicate for the acceptance case ------------------------------- */

/** Trial division, in BigInt. Exact by construction: no floating point enters.
 *
 *  Here because the acceptance case needs a predicate that can offer CHECKABLE
 *  evidence, and primality by trial division yields a factor. It is not a
 *  general primality test and does not pretend to be: it is O(√n) and refuses
 *  anything large enough for that to matter. */
export function integerIsPrime(value, { maxValue = 10n ** 12n } = {}) {
  const n = BigInt(value);
  if (n > maxValue) {
    return {
      decided: false,
      reason: `${n} exceeds the trial-division limit of ${maxValue}. This is a small-number `
        + 'routine and says so rather than guessing.',
    };
  }
  if (n < 2n) return { decided: true, prime: false, factors: null, note: `${n} is below 2` };
  for (let d = 2n; d * d <= n; d += 1n) {
    if (n % d === 0n) return { decided: true, prime: false, factors: [d, n / d] };
  }
  return { decided: true, prime: true, factors: null };
}
