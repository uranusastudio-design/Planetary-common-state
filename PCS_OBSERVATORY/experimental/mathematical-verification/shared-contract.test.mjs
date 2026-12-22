/* PCS-MVL U3 · the two decision paths share one contract.
 *
 * Four defects, one cause. C09 read a function as a product and affirmed.
 * S15 turned a divergent integral into a Boolean and refuted. T22 lost the
 * domain structure when Ne(1/x, 0) collapsed to BooleanTrue and called an
 * undefined point a satisfied one. T23 computed witnessLegitimacy, wrote it
 * into the result, and issued FALSE_AT_WITNESS anyway.
 *
 * Each was patched where it appeared. The cause was the same every time:
 * checkWithSympy and refuteWithWitness each re-derived what the statement
 * was from `expr.lhs` and `expr.rhs`, attributes that a relation collapsed by
 * SymPy's constructor does not have. These tests are about the contract the
 * two paths now share, not about any one of those cases.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { checkWithSympy, refuteWithWitness, CHECK_STATUS, DOMAIN_STATUS_MEANING } from './proof-check.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

/* MVL_PYTHON first. This was a bare absolute path into the session scratchpad,
 * which is cleared by routine cleanup - and when it was, every SymPy-dependent
 * test in this file went to SKIP while the suite still reported green. Seven
 * files shared that line; search-index-set.test.mjs already read the
 * environment, and now all of them do. The literal stays as a fallback so
 * recorded runs remain reproducible on the machine that made them. */
const VENV = process.env.MVL_PYTHON
  ?? '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const skip = !existsSync(VENV) && 'no local sympy venv';

const claim = (expression, { domain = 'REAL', vars = ['x'], declared = null } = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: vars, role: 'ASSERTED_IDENTITY',
  ...(declared ? { declaredFunctions: declared } : {}),
});

/* ---- the six relation heads, each by its own meaning ------------------ */

/* G-U7-01 repair. These SymPy stages cost 0.6-2.9 s on a quiet machine, and
 * the shipped DEFAULT_BUDGET allows 20 s. At load average 32.78 the same two
 * stages took 48.6 s and 100.7 s, blew that budget, and the engine correctly
 * returned BUDGET_EXHAUSTED - while these tests assert the completed verdict,
 * because what they are testing is the mathematics (INTEGER against REAL; Gt
 * against Ge), not the resource contract.
 *
 * The repair follows the pattern of PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02:
 * size the budget the assertion is written against, and state the margin.
 * 180 s against a quiet cost of 0.7 s and 2.9 s is a margin of about 257x and
 * 63x, where the shipped default gave 28x and 7x. The observed failure needed
 * a 70x slowdown.
 *
 * NO ASSERTION IS RELAXED. The expected verdicts are unchanged, the budget
 * shipped in sympy-runner.mjs is unchanged, and the resource contract keeps its
 * own dedicated tests at the default.
 *
 * LIMIT, stated rather than left to be rediscovered: this raises the threshold,
 * it does not remove the dependency. A machine loaded far enough still fails
 * here, and the margin is an argument about the direction of an inequality, not
 * a proof. The sibling tests in this file still run at DEFAULT_BUDGET and are
 * equally load-sensitive; G-U7-01 names these two and only these two were
 * repaired. The class is recorded as open. See
 * PCS-MVL-V2-G-U7-01-CLOSURE-01.md: the defect did NOT reproduce under
 * synthetic CPU load, so this mitigation is UNVERIFIED against its real
 * trigger. */
const G_U7_01_BUDGET = Object.freeze({ wallClockSeconds: 180 });

test('each relation head is decided by its own semantics', { skip }, async () => {
  const runner = createSympyRunner(VENV, G_U7_01_BUDGET);
  // The same two sides, x**2 against 0, answered six ways. If "the sides
  // differ" were the refutation test, Gt and Ge would come out identical and
  // both would be wrong: Ge(x**2, 0) is TRUE and Gt(x**2, 0) fails at the
  // single point where they are equal.
  const cases = [
    ['Lt(x**2, 0)', CHECK_STATUS.FALSE_WITH_WITNESS],
    ['Le(x**2, 0)', CHECK_STATUS.FALSE_WITH_WITNESS],
    ['Gt(x**2, 0)', CHECK_STATUS.FALSE_WITH_WITNESS],
    ['Ge(x**2, 0)', CHECK_STATUS.TRUE_ON_STATED_DOMAIN],
  ];
  for (const [expression, expected] of cases) {
    const r = await checkWithSympy(claim(expression), { runner });
    assert.equal(r.status, expected, expression);
  }
  // Gt's counterexample must be the equality point itself: 0 > 0 is false,
  // and no other candidate refutes it.
  const strict = await checkWithSympy(claim('Gt(x**2, 0)'), { runner });
  assert.deepEqual(strict.sides, { lhs: '0', rhs: '0' });
  assert.equal(strict.relationHead, 'Gt');
});

test('equality and inequality of the same sides differ', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const equality = await checkWithSympy(claim('Eq(x**2, 1)'), { runner });
  const inequality = await checkWithSympy(claim('Ne(x**2, 1)'), { runner });

  assert.equal(equality.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.equal(inequality.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  // Ne can only be refuted where the sides are EQUAL. A shared "sides differ"
  // test would have had to report no counterexample here.
  assert.deepEqual(inequality.sides, { lhs: '1', rhs: '1' });
  assert.notDeepEqual(equality.sides, inequality.sides);
});

/* ---- a verdict is verified, not merely well-formed -------------------- */

test('a witness is held against the relation, not just checked for shape', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // find_witness substitutes into the PARSED expression, so against a
  // collapsed Boolean it returns the first candidate untested. x = -8
  // happened to refute Lt(x**2, 0); being right by accident is not evidence,
  // so the point is re-verified against the sides and their exact values are
  // reported with it.
  const r = await checkWithSympy(claim('Lt(x**2, 0)'), { runner });
  assert.equal(r.basis, 'EXACT_RELATION_FAILS_AT_POINT');
  assert.deepEqual(r.sides, { lhs: '64', rhs: '0' });
  assert.equal(r.evidence.test, '(lhs - rhs).is_negative');
  assert.equal(r.evidence.testResult, false);
});

/* ---- undefined is neither outcome, on BOTH paths --------------------- */

test('an undefined point is undefined on whichever path reaches it', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // T22. SymPy returns BooleanTrue for Ne(1/x, 0) - true where 1/x is
  // DEFINED, which says nothing at x = 0. The main path caught it through
  // domain analysis; the witness path had no expr.lhs to look at and
  // answered HOLDS_AT_WITNESS. Both must now agree.
  const main = await checkWithSympy(claim('Ne(1/x, 0)'), { runner });
  const atPoint = await refuteWithWitness(claim('Ne(1/x, 0)'), { x: '0' }, { runner });

  assert.equal(main.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.equal(atPoint.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.notEqual(atPoint.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.equal(atPoint.witnessLegitimacy.reason, 'ORIGINAL_OPERATION_UNDEFINED');
});

test('a defined point of the same claim still decides', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The undefined gate must not swallow the whole claim: 1/2 is a value and
  // 1/x != 0 holds there.
  const r = await refuteWithWitness(claim('Ne(1/x, 0)'), { x: '2' }, { runner });
  assert.equal(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.equal(r.witnessLegitimacy.legitimate, true);
});

/* ---- legitimacy is enforced, not recorded ---------------------------- */

test('an irrelevant point yields no verdict at a point', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // T23. x does not occur in Eq(2, 3). The old result carried
  // witnessLegitimacy.legitimate false and FALSE_AT_WITNESS side by side,
  // with an establishes line saying the claim failed at that point.
  const r = await refuteWithWitness(claim('Eq(2, 3)'), { x: '7' }, { runner });

  assert.notEqual(r.status, CHECK_STATUS.FALSE_AT_WITNESS);
  assert.notEqual(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.equal(r.witnessLegitimacy.legitimate, false);
  assert.equal(r.witnessLegitimacy.reason, 'CLAIM_HAS_NO_FREE_VARIABLE');
  assert.match(r.establishes, /nothing/);
});

test('a bound index is not a free variable', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // T20. `n` occurs in the text of Sum(n, (n, 1, 10)) and is bound by it.
  // The sides' own free_symbols answers this without a scope analyser,
  // which would be U4's work.
  const r = await refuteWithWitness(
    claim('Eq(Sum(n, (n, 1, 10)), 55)', { vars: ['n'] }), { n: '3' }, { runner });
  assert.notEqual(r.status, CHECK_STATUS.FALSE_AT_WITNESS);
  assert.notEqual(r.status, CHECK_STATUS.HOLDS_AT_WITNESS);
});

test('status never contradicts its own evidence field', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // GPT's P0 consistency rule, as a property rather than a case: wherever
  // legitimacy is false, no witness-bearing verdict may be issued.
  const offered = [
    [claim('Eq(2, 3)'), { x: '7' }],
    [claim('Ne(1/x, 0)'), { x: '0' }],
    [claim('Eq(Sum(n, (n, 1, 10)), 55)', { vars: ['n'] }), { n: '3' }],
  ];
  for (const [formula, witness] of offered) {
    const r = await refuteWithWitness(formula, witness, { runner });
    if (r.witnessLegitimacy && r.witnessLegitimacy.legitimate === false) {
      assert.ok(
        r.status !== CHECK_STATUS.FALSE_AT_WITNESS && r.status !== CHECK_STATUS.HOLDS_AT_WITNESS,
        `${formula.sympy} issued ${r.status} on an illegitimate point`,
      );
    }
  }
});

/* ---- the status contract says which kind of false it means ----------- */

test('a universal claim being false is not the negation holding everywhere', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // GPT's first point. Eq(x**2, 1) is false as a universal claim and TRUE at
  // x = 1 and x = -1. It must never reach the status that asserts the claim
  // fails everywhere.
  const somewhere = await checkWithSympy(claim('Eq(x**2, 1)'), { runner });
  const atOne = await refuteWithWitness(claim('Eq(x**2, 1)'), { x: '1' }, { runner });

  assert.equal(somewhere.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.notEqual(somewhere.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(atOne.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.match(atOne.establishes, /never establishes the universal claim/);
  assert.match(DOMAIN_STATUS_MEANING.FALSE_ON_STATED_DOMAIN, /different facts/);
});

test('a closed statement says it was decided exactly, not sampled', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(2, 3)'), { runner });
  assert.equal(r.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(r.scope, 'CLOSED_STATEMENT_DECIDED_EXACTLY');
  assert.equal(r.witness, null);
});

/* ---- the correction of my own account -------------------------------- */

test('the S15 mechanism is recorded as traced, not as first guessed', { skip }, () => {
  // D-U3-05. I told GPT twice what caused S15 and was wrong twice: first
  // that Eq compared objects, then that is_eq swallowed a numerical
  // exception. Traced with _n2 instrumented, _n2 is never called and nothing
  // is swallowed - SymPy's assumption system answers is_zero as False for
  // the unevaluated divergent integral. The retraction stays in the file.
  const source = readFileSync(new URL('./semantic_fidelity.py', import.meta.url), 'utf8');
  assert.match(source, /CORRECTION, 2026-12-21/);
  assert.match(source, /`_n2` is never called on this\n    input and no exception is raised or swallowed/);
  assert.match(source, /ASSUMPTION system asserts/);
});
