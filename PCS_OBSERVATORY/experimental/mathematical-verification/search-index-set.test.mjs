/* PCS-MVL U6 · Acceptance for counterexample search over a declared index set.
 *
 * The acceptance condition from the V2 plan, verbatim:
 *
 *   Given "n²+n+41 is prime for all n ∈ ℕ" and the range 0 ≤ n ≤ 100, PCS
 *   returns CONFIRMED_COUNTEREXAMPLE at n = 40 with the factorization
 *   1681 = 41² as exact evidence — found by PCS, through its own interface.
 *
 * The last clause is the point of the whole module. The capability audit found
 * n = 40 by calling SymPy directly, around PCS. A capability exercised by
 * stepping around the system is not a capability of the system.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  searchIndexSet, searchIndexSetAsync, enumerateIndexSet, verifyExactWitness,
  integerIsPrime, INDEX_SET_KINDS, EVALUATION, EXACT_WITNESS_KINDS, POINT_VERDICT,
  INDEX_SET_VERSION,
} from './search-index-set.mjs';
import { OUTCOMES, SearchError } from './counterexample.mjs';
import { refuteWithWitness, CHECK_STATUS } from './proof-check.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

// U6-01 through U6-15 need no Python: the acceptance case is exact integer
// arithmetic, which is the point of the GitHub note in the V2 plan. Only the
// integration case at the end reaches the backend.
const VENV = process.env.MVL_PYTHON
  ?? '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const skip = !existsSync(VENV) && 'no local sympy venv';
const runner = existsSync(VENV) ? createSympyRunner(VENV) : null;

const EULER = 'n**2 + n + 41 is prime for all n in the natural numbers';

/** The predicate for Euler's polynomial, offering checkable evidence. */
const eulerPrime = (point) => {
  const n = point.value;
  if (n === null) return { verdict: POINT_VERDICT.NOT_DECIDED, detail: 'primality is asked of integers' };
  const value = n * n + n + 41n;
  const result = integerIsPrime(value);
  if (!result.decided) return { verdict: POINT_VERDICT.NOT_DECIDED, detail: result.reason };
  if (result.prime) return { verdict: POINT_VERDICT.HOLDS };
  return {
    verdict: POINT_VERDICT.FAILS,
    evaluation: EVALUATION.EXACT.id,
    evidence: {
      kind: EXACT_WITNESS_KINDS.INTEGER_FACTORIZATION,
      value, factors: result.factors,
    },
    detail: `n = ${n} gives ${value}, which is composite`,
  };
};

/* ---- U6-01 the acceptance condition ------------------------------------ */

test('U6-01: n**2+n+41 is refuted at n = 40, by PCS, with 1681 = 41 x 41', () => {
  const r = searchIndexSet({
    claim: EULER,
    set: { kind: 'INTEGER_RANGE', from: 0, to: 100 },
    predicate: eulerPrime,
  });

  assert.equal(r.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  assert.equal(r.bounds.pointsSearched, 101);
  // n = 40 is the first failure, and 41² is the evidence.
  const first = r.confirmed[0];
  assert.equal(first.point, '40');
  assert.equal(first.evaluation, 'EXACT');
  assert.equal(first.witness.verified, true);
  assert.equal(first.witness.kind, 'INTEGER_FACTORIZATION');
  assert.match(first.witness.detail, /1681 = 41 × 41/);
  assert.match(first.witness.detail, /recomputed here in integer arithmetic/);
  // What one exact counterexample does and does not do.
  assert.match(r.establishes, /One exact counterexample refutes a universal claim/);
  assert.match(r.doesNotEstablish, /Where in the argument the error lies/);
  assert.match(r.doesNotEstablish, /any other point/);
  assert.equal(r.version, INDEX_SET_VERSION);
});

test('U6-02: n = 41 fails too, and both are reported, not just the first', () => {
  // 41² + 41 + 41 = 1763 = 41 × 43. A search that stops at the first failure
  // reports one; the default reports every point it examined.
  const r = searchIndexSet({
    claim: EULER,
    set: { kind: 'INTEGER_RANGE', from: 0, to: 100 },
    predicate: eulerPrime,
  });
  const points = r.confirmed.map((f) => f.point);
  assert.ok(points.includes('40'), 'n = 40');
  assert.ok(points.includes('41'), 'n = 41');
  assert.ok(r.confirmed.every((f) => f.witness.verified));

  const stopped = searchIndexSet({
    claim: EULER,
    set: { kind: 'INTEGER_RANGE', from: 0, to: 100 },
    predicate: eulerPrime,
    stopAtFirst: true,
  });
  assert.equal(stopped.confirmed.length, 1);
  assert.equal(stopped.confirmed[0].point, '40');
  // And it says how far it actually got, which is not to 100.
  assert.equal(stopped.pointsExamined, 41);
});

/* ---- U6-03 the first control: no counterexample, and no claim of truth -- */

test('U6-03: over 0..39 nothing fails, the bounds travel with the answer, and no truth is claimed', () => {
  const r = searchIndexSet({
    claim: EULER,
    set: { kind: 'INTEGER_RANGE', from: 0, to: 39 },
    predicate: eulerPrime,
  });

  assert.equal(r.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
  assert.equal(r.bounds.pointsSearched, 40);
  assert.equal(r.bounds.first, '0');
  assert.equal(r.bounds.last, '39');
  // The bounds are IN the answer, not in a comment about the answer.
  assert.match(r.reason, /from 0 to 39/);
  assert.match(r.bounds.covers, /Nothing is covered outside it/);
  // And the sentence this whole module exists to keep attached.
  assert.match(r.doesNotEstablish, /not a proof over any larger set/);
  assert.match(r.doesNotEstablish, /Not finding a counterexample is not finding that none exists/);
  assert.doesNotMatch(r.outcome, /TRUE|ESTABLISHED|VERIFIED/);
  // There is no field anywhere in the result that asserts the claim.
  assert.equal(r.establishes, undefined);
});

/* ---- U6-04 a true claim over a large range ----------------------------- */

test('U6-04: a true claim over a large range finds nothing, and still claims nothing', () => {
  // n² ≥ 0 over 1000 points. True, and the search must not say so.
  const r = searchIndexSet({
    claim: 'n**2 >= 0 for all integers n',
    set: { kind: 'INTEGER_RANGE', from: -500, to: 499 },
    predicate: (p) => (p.value * p.value >= 0n
      ? { verdict: POINT_VERDICT.HOLDS }
      : { verdict: POINT_VERDICT.FAILS }),
  });

  assert.equal(r.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
  assert.equal(r.bounds.pointsSearched, 1000);
  assert.match(r.doesNotEstablish, /That the claim is true/);
  assert.equal(r.establishes, undefined);
});

/* ---- U6-05 false only off the lattice ---------------------------------- */

test('U6-05: a claim false only at a non-integer point is not refuted by an integer search', () => {
  // x**2 >= x fails at x = 1/2 and holds at every integer. Searched over ℤ,
  // the honest answer is that nothing was found, with the bounds stated — not
  // that the claim holds.
  const overIntegers = searchIndexSet({
    claim: 'x**2 >= x for all x',
    set: { kind: 'INTEGER_RANGE', from: -100, to: 100 },
    predicate: (p) => (p.value * p.value >= p.value
      ? { verdict: POINT_VERDICT.HOLDS }
      : { verdict: POINT_VERDICT.FAILS }),
  });
  assert.equal(overIntegers.outcome, OUTCOMES.NO_COUNTEREXAMPLE_FOUND);
  assert.match(overIntegers.doesNotEstablish, /nothing at all about points outside/);

  // The same claim over a rational grid of halves finds 1/2, exactly: the
  // point is a numerator/denominator pair and the comparison is
  // cross-multiplied, so no decimal is ever formed.
  const overHalves = searchIndexSet({
    claim: 'x**2 >= x for all x',
    set: { kind: 'RATIONAL_GRID', from: 0, to: 1, denominator: 2 },
    predicate: (p) => {
      // x² ≥ x  ⟺  n²/d² ≥ n/d  ⟺  n² ≥ n·d   (d > 0)
      const holds = p.n * p.n >= p.n * p.d;
      if (holds) return { verdict: POINT_VERDICT.HOLDS };
      return {
        verdict: POINT_VERDICT.FAILS,
        evaluation: EVALUATION.EXACT.id,
        evidence: {
          kind: EXACT_WITNESS_KINDS.EXACT_RATIONAL_INEQUALITY,
          lhs: { n: p.n * p.n, d: p.d * p.d },
          rhs: { n: p.n, d: p.d },
        },
        detail: `${p.text} squared is below ${p.text}`,
      };
    },
  });
  assert.equal(overHalves.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  assert.equal(overHalves.confirmed[0].point, '1/2');
  assert.match(overHalves.confirmed[0].witness.detail, /No division was performed/);
});

/* ---- U6-06 the near-miss, which must never be promoted ----------------- */

test('U6-06: a floating-point near-miss stays a candidate, whatever the margin', () => {
  // The rule from counterexample.mjs, carried into a discrete search. 0.1+0.2
  // is not 0.3 in binary floating point, and that fact is about the
  // representation, not about arithmetic.
  const r = searchIndexSet({
    claim: 'the sum of the first n tenths is n/10 for all n',
    set: { kind: 'INTEGER_RANGE', from: 1, to: 5 },
    predicate: (p) => {
      let sum = 0;
      for (let i = 0; i < Number(p.value); i += 1) sum += 0.1;
      const target = Number(p.value) / 10;
      if (sum === target) return { verdict: POINT_VERDICT.HOLDS };
      return {
        verdict: POINT_VERDICT.FAILS,
        evaluation: EVALUATION.NUMERICAL.id,
        detail: `sum ${sum} differs from ${target}`,
      };
    },
  });

  assert.equal(r.outcome, OUTCOMES.CANDIDATE_COUNTEREXAMPLE);
  assert.ok(r.candidates.length > 0, 'the near-misses are reported');
  assert.ok(r.candidates.every((c) => c.evaluation === 'NUMERICAL'));
  assert.ok(r.candidates.every((c) => c.witness.verified === false));
  assert.match(r.doesNotEstablish, /A numerical \s*near-miss is not a refutation/s);
  assert.equal(r.confirmed, undefined);
  assert.match(r.nextStep, /Supply evidence of a checkable kind/);
});

test('U6-07: a caller cannot promote their own failure by declaring it exact', () => {
  // The U4 discipline. `evaluation: EXACT` is the caller's word for it; the
  // evidence is what this module checks, and without checkable evidence the
  // point stays a candidate no matter what the caller says.
  const r = searchIndexSet({
    claim: 'every integer in this range satisfies the claim',
    set: { kind: 'INTEGER_RANGE', from: 1, to: 3 },
    predicate: () => ({
      verdict: POINT_VERDICT.FAILS,
      evaluation: EVALUATION.EXACT.id,
      detail: 'trust me',
    }),
  });
  assert.equal(r.outcome, OUTCOMES.CANDIDATE_COUNTEREXAMPLE);
  assert.ok(r.candidates.every((c) => c.witness.verified === false));
  assert.match(r.reason, /none was established exactly/);
});

test('U6-08: evidence that does not check out names the check that failed', () => {
  const wrongProduct = verifyExactWitness({
    kind: 'INTEGER_FACTORIZATION', value: 1681, factors: [41, 42],
  });
  assert.equal(wrongProduct.verified, false);
  assert.match(wrongProduct.detail, /multiply to 1722, not to 1681/);

  const trivial = verifyExactWitness({
    kind: 'INTEGER_FACTORIZATION', value: 1681, factors: [1, 1681],
  });
  assert.equal(trivial.verified, false);
  assert.match(trivial.detail, /every factor must exceed 1/);

  const equal = verifyExactWitness({
    kind: 'EXACT_RATIONAL_INEQUALITY', lhs: { n: 1, d: 2 }, rhs: { n: 2, d: 4 },
  });
  assert.equal(equal.verified, false);
  assert.match(equal.detail, /equals/);

  const unknown = verifyExactWitness({ kind: 'A_PROOF_I_HAVE_IN_MIND' });
  assert.equal(unknown.verified, false);
  assert.match(unknown.detail, /needs a certification with a stated argument/);

  const good = verifyExactWitness({
    kind: 'INTEGER_FACTORIZATION', value: 1681, factors: [41, 41],
  });
  assert.equal(good.verified, true);
  assert.match(good.establishes, /1681 is not prime/);
});

/* ---- U6-09 undecided points are holes, not passes ---------------------- */

test('U6-09: a point the predicate could not decide is not a point it passed', () => {
  const r = searchIndexSet({
    claim: 'something about large numbers',
    set: { kind: 'INTEGER_RANGE', from: 1, to: 4 },
    predicate: (p) => (p.value === 3n
      ? { verdict: POINT_VERDICT.NOT_DECIDED, detail: 'the predicate gave up here' }
      : { verdict: POINT_VERDICT.HOLDS }),
  });

  assert.equal(r.outcome, OUTCOMES.SEARCH_INCONCLUSIVE);
  assert.equal(r.undecided.length, 1);
  assert.equal(r.undecided[0].point, '3');
  assert.match(r.reason, /has not covered its own set/);
  assert.match(r.doesNotEstablish, /not points it passed/);
});

test('U6-10: a predicate that throws leaves a hole, not a pass and not a failure', () => {
  const r = searchIndexSet({
    claim: 'something that breaks the predicate',
    set: { kind: 'INTEGER_RANGE', from: 1, to: 2 },
    predicate: () => { throw new TypeError('no'); },
  });
  assert.equal(r.outcome, OUTCOMES.SEARCH_INCONCLUSIVE);
  assert.equal(r.undecided.length, 2);
  assert.equal(r.undecided[0].reason, 'PREDICATE_THREW');
  assert.match(r.undecided[0].detail, /TypeError/);
});

/* ---- U6-11 the sets themselves ----------------------------------------- */

test('U6-11: every declared set is finite, exact, and reports its own bounds', () => {
  const range = enumerateIndexSet({ kind: 'INTEGER_RANGE', from: -2, to: 2 });
  assert.deepEqual(range.points.map((p) => String(p.n)), ['-2', '-1', '0', '1', '2']);
  assert.equal(range.bounds.pointsSearched, 5);

  const stepped = enumerateIndexSet({ kind: 'INTEGER_RANGE', from: 0, to: 10, step: 5 });
  assert.deepEqual(stepped.points.map((p) => String(p.n)), ['0', '5', '10']);

  const ap = enumerateIndexSet({ kind: 'ARITHMETIC_PROGRESSION', first: 7, difference: 11, count: 4 });
  assert.deepEqual(ap.points.map((p) => String(p.n)), ['7', '18', '29', '40']);

  const grid = enumerateIndexSet({ kind: 'RATIONAL_GRID', from: 0, to: 1, denominator: 4 });
  assert.deepEqual(grid.points.map((p) => `${p.n}/${p.d}`),
    ['0/4', '1/4', '2/4', '3/4', '4/4']);
  // Exact pairs, never decimals: 1/3 has no finite decimal and must not acquire one.
  const thirds = enumerateIndexSet({ kind: 'RATIONAL_GRID', from: 0, to: 1, denominator: 3 });
  assert.ok(thirds.points.every((p) => typeof p.n === 'bigint' && typeof p.d === 'bigint'));
});

test('U6-12: an unbounded, empty, oversized or unknown set is refused, not approximated', () => {
  const refused = (set, code, extra = {}) => {
    assert.throws(() => enumerateIndexSet(set, extra), (e) => {
      assert.ok(e instanceof SearchError, `${code}: a SearchError`);
      assert.equal(e.code, code);
      return true;
    });
  };
  refused({ kind: 'ALL_NATURAL_NUMBERS' }, 'UNSUPPORTED_SET_KIND');
  refused({ kind: 'INTEGER_RANGE', from: 10, to: 1 }, 'EMPTY_SET');
  refused({ kind: 'INTEGER_RANGE', from: 0, to: 10, step: 0 }, 'INVALID_SET');
  refused({ kind: 'INTEGER_RANGE', from: 0, to: 1000 }, 'SET_TOO_LARGE', { limit: 10 });
  refused({ kind: 'INTEGER_RANGE', from: 0.5, to: 3 }, 'NOT_AN_INTEGER');
  refused({ kind: 'RATIONAL_GRID', from: 0, to: 1, denominator: 0 }, 'INVALID_SET');
  refused({ kind: 'ARITHMETIC_PROGRESSION', first: 1, difference: 1, count: 0 }, 'EMPTY_SET');

  // An unbounded set has no shape here at all, deliberately.
  assert.ok(!Object.keys(INDEX_SET_KINDS).some((k) => /ALL|INFINITE|UNBOUNDED|NATURAL/.test(k)));
  // And a search is never silently truncated.
  assert.throws(() => searchIndexSet({
    claim: 'anything at all', set: { kind: 'INTEGER_RANGE', from: 0, to: 50 },
    predicate: () => ({ verdict: POINT_VERDICT.HOLDS }), limit: 5,
  }), (e) => e.code === 'SET_TOO_LARGE');
});

test('U6-13: the search refuses to run without a stated claim or a predicate', () => {
  assert.throws(() => searchIndexSet({
    set: { kind: 'INTEGER_RANGE', from: 0, to: 1 }, predicate: () => ({ verdict: 'HOLDS' }),
  }), (e) => e.code === 'INVALID_CLAIM');
  assert.throws(() => searchIndexSet({
    claim: 'a claim', set: { kind: 'INTEGER_RANGE', from: 0, to: 1 },
  }), (e) => e.code === 'INVALID_PREDICATE');
});

/* ---- U6-14 certification, on the same terms as counterexample.mjs ------- */

test('U6-14: a certification without a stated argument is not a certification', () => {
  const set = { kind: 'INTEGER_RANGE', from: 1, to: 2 };
  const predicate = () => ({ verdict: POINT_VERDICT.FAILS, detail: 'fails' });

  assert.throws(() => searchIndexSet({
    claim: 'a claim', set, predicate,
    certification: { kind: 'EXACT_ALGEBRAIC', certifies: () => true, justification: 'because' },
  }), (e) => e.code === 'INVALID_CERTIFICATION');

  assert.throws(() => searchIndexSet({
    claim: 'a claim', set, predicate,
    certification: { kind: 'I_CHECKED_IT', certifies: () => true, justification: 'a'.repeat(40) },
  }), (e) => e.code === 'INVALID_CERTIFICATION');

  // With a kind, a function and a stated argument, it promotes.
  const r = searchIndexSet({
    claim: 'a claim about two integers', set, predicate,
    certification: {
      kind: 'EXACT_ALGEBRAIC',
      certifies: (p) => p.value === 1n,
      justification: 'the roots of this control polynomial are known in closed form and 1 is one of them',
    },
  });
  assert.equal(r.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  assert.equal(r.confirmed.length, 1);
  assert.equal(r.confirmed[0].point, '1');
  assert.match(r.certification.justification, /closed form/);
});

/* ---- U6-15 the primality helper ---------------------------------------- */

test('U6-15: trial division is exact, and says when it will not answer', () => {
  assert.deepEqual(integerIsPrime(41n), { decided: true, prime: true, factors: null });
  assert.equal(integerIsPrime(1681n).prime, false);
  assert.deepEqual(integerIsPrime(1681n).factors, [41n, 41n]);
  assert.equal(integerIsPrime(1n).prime, false);
  assert.equal(integerIsPrime(0n).prime, false);
  assert.equal(integerIsPrime(2n).prime, true);
  // It refuses rather than guessing, and the refusal is not a verdict.
  const large = integerIsPrime(10n ** 20n);
  assert.equal(large.decided, false);
  assert.equal(large.prime, undefined);
  assert.match(large.reason, /says so rather than guessing/);
});

/* ---- U6-16 integration with U1-U3, the real engine ---------------------- */

test('U6-16: the index search drives the frozen engine as its predicate', { skip },
  async () => {
  // 與既有模組的整合. The predicate here is `refuteWithWitness` against the
  // real SymPy backend, asked at each integer of the set. This is the path a
  // paper's claim would actually travel: U6 chooses the points, U1-U3 decide
  // them, and U6 refuses to promote anything the engine did not establish.
  //
  // The claim is false exactly at n = 3, and nowhere else in the set.
  const r = await searchIndexSetAsync({
    claim: 'Eq(x**2, 2*x + 3) holds for every integer in the set',
    set: { kind: 'INTEGER_RANGE', from: 0, to: 6 },
    predicate: async (point) => {
      const formula = {
        latex: 'Eq(x**2, 2*x + 3)', sympy: 'Eq(x**2, 2*x + 3)',
        domain: 'REAL', freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
      };
      const witness = { x: String(point.value) };
      const out = await refuteWithWitness(formula, witness, { runner });
      if (out.status === CHECK_STATUS.FALSE_AT_WITNESS) {
        // The engine says the relation fails here, and reports both sides
        // exactly. Those exact values are the checkable evidence.
        const lhs = point.value * point.value;
        const rhs = 2n * point.value + 3n;
        return {
          verdict: POINT_VERDICT.FAILS,
          evaluation: EVALUATION.EXACT.id,
          evidence: { kind: EXACT_WITNESS_KINDS.EXACT_INTEGER_INEQUALITY, lhs, rhs },
          detail: `the engine refuted the relation at x = ${point.value}`,
        };
      }
      if (out.status === CHECK_STATUS.HOLDS_AT_WITNESS) return { verdict: POINT_VERDICT.HOLDS };
      return { verdict: POINT_VERDICT.NOT_DECIDED, detail: `engine returned ${out.status}` };
    },
  });

  assert.equal(r.outcome, OUTCOMES.CONFIRMED_COUNTEREXAMPLE);
  // x² = 2x + 3 holds at x = 3 and x = -1; over 0..6 every other point fails.
  const failed = r.confirmed.map((f) => f.point).sort((a, b) => Number(a) - Number(b));
  assert.deepEqual(failed, ['0', '1', '2', '4', '5', '6']);
  assert.ok(r.confirmed.every((f) => f.witness.verified && f.evaluation === 'EXACT'));
  assert.equal(r.undecided.length, 0, 'the engine decided every point');
});
