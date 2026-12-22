/* PCS-MVL U3 corrective close-out · verification and refutation held to the
 * same standard of evidence.
 *
 * U3's first candidate stopped a false AFFIRMATION (C09) and let a false
 * REFUTATION through. GPT's external case S15 found it:
 *
 *     Eq(Integral(1/x, (x, -1, 1)), 0)   ->   FALSE_WITH_WITNESS, x = -8
 *
 * Three separate things were wrong at once. The integral does not exist as an
 * ordinary improper integral (SymPy's own .doit() is nan) while its Cauchy
 * principal value IS 0, so the author may well have written something true,
 * and the engine ruled on neither reading. `x` is the integration variable,
 * BOUND by the integral, so it is not a free variable a witness could be
 * assigned to. And -8 lies outside [-1, 1] entirely.
 *
 * The cause, measured rather than assumed: SymPy's Eq constructor attempts a
 * NUMERICAL evaluation, the quadrature hits the pole at x = 0 and raises, and
 * `is_eq` swallows that exception and returns False. A refutation produced by
 * a failed numerical attempt is not a refutation.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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

/* ---- P0-A: a relation that became a Boolean decides nothing ---------- */

test('S15: a divergent integral is not refuted by a failed evaluation', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(Integral(1/x, (x, -1, 1)), 0)'), { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'RELATION_COLLAPSED');
  assert.notEqual(r.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.equal(r.witness, null, 'no point is offered for a claim that was never decided');
  assert.equal(r.semantics.relationSurvivedParse, false);
  assert.match(r.detail, /Cauchy principal value|cannot be asked for a value/);
});

test('S14: a divergent series is not decided either', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Here SymPy raises instead of returning a Boolean - the same event with
  // the exception not swallowed. It must reach the same answer.
  const r = await checkWithSympy(
    claim('Eq(Sum(1/n, (n, 1, oo)), 1)', { vars: ['n'] }), { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'RELATION_COLLAPSED');
  assert.equal(r.semantics.parseable, false);
});

test('a Boolean is not rejected for being a Boolean', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // GPT's P0-A item 5. Eq(1, 1) and Eq(x, x) collapse to True in the same
  // constructor, and both are legitimate: their sides can be asked for a
  // value and give one. A blanket refusal of Boolean parses would have
  // broken every closed statement in the suite.
  const closed = await checkWithSympy(claim('Eq(1, 1)', { vars: [] }), { runner });
  const trivial = await checkWithSympy(claim('Eq(x, x)'), { runner });

  for (const r of [closed, trivial]) {
    assert.notEqual(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  }
});

test('implicit multiplication and ordinary identities are untouched', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // S08 parses to the Boolean True as well. If the gate keyed on "Boolean"
  // rather than on whether the sides are values, this would have regressed.
  const r = await checkWithSympy(claim('Eq(2*(x+1), 2*x+2)'), { runner });
  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.semantics.relationSurvivedParse, false);
  assert.equal(r.semantics.parseable, true);
});

/* ---- P0-B: built is not established ----------------------------------- */

test('an operation SymPy can build is not one whose object exists', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // This integral CONVERGES and equals 1/2, and SymPy will say so. U3 still
  // declines to affirm it, because nothing here established that the
  // integral exists - SymPy's numeric evaluation is evidence, not a proof,
  // and the bound variable's semantics are U4's. Conservative, per the
  // ruling, and recorded as a limit rather than as a finding about the claim.
  const r = await checkWithSympy(
    claim('Eq(Integral(x, (x, 0, 1)), Rational(1,2))'), { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'OPERATION_NOT_ESTABLISHED');
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.match(r.detail, /declared limit of U3, not a finding about the claim/);
});

test('parseable and semantics-established are separate fields', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(Integral(1/x, (x, -1, 1)), 0)'), { runner });
  // The whole point of the pair: this statement PARSED. Reporting one status
  // for both facts is how a construction gets read as an understanding.
  assert.equal(r.semantics.parseable, true);
  assert.equal(r.semantics.semantics, 'NOT_ESTABLISHED');
});

/* ---- P0-C: a witness has to be a point -------------------------------- */

test('a closed false statement is still refuted, without a fabricated point', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Candidate 11e08349 answered FALSE_WITH_WITNESS at x = -8 here, where no
  // free variable exists at all: substituting into an already-Boolean parse
  // left it Boolean, and the search read that as the point refuting it.
  const r = await checkWithSympy(claim('Eq(1, 2)'), { runner });

  assert.equal(r.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(r.witness, null);
  assert.equal(r.witnessLegitimacy.legitimate, false);
  assert.equal(r.witnessLegitimacy.reason, 'CLAIM_HAS_NO_FREE_VARIABLE');
  // The refutation is NOT withdrawn. 1 = 2 is false.
  assert.notEqual(r.status, CHECK_STATUS.UNDECIDED);
  // The contract was narrowed on 2026-12-21: this status now asserts failure
  // at EVERY point of a non-empty domain, or an exact decision on a closed
  // statement, and says which in `scope`. A claim merely false somewhere does
  // not come here.
  assert.match(DOMAIN_STATUS_MEANING.FALSE_ON_STATED_DOMAIN,
               /fails at EVERY point of a non-empty declared domain/);
  assert.match(DOMAIN_STATUS_MEANING.FALSE_ON_STATED_DOMAIN, /different facts/);
  assert.equal(r.scope, 'CLOSED_STATEMENT_DECIDED_EXACTLY');
});

test('a genuine witness is kept', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // U2's case. x is free, both sides are defined at -8, and sqrt(64) is 8,
  // not -8. Tightening P0-C must not cost U2 its exact refutations.
  const r = await checkWithSympy(claim('Eq(sqrt(x**2), x)'), { runner });

  assert.equal(r.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.ok(r.witness, 'the point is reported');
  assert.equal(r.witnessLegitimacy.legitimate, true);
});

test('a bound variable is not a witness', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The witness path is the cheaper of the two and was the one a misread
  // statement would reach first, so it carries the same gate.
  const r = await refuteWithWitness(
    claim('Eq(Integral(1/x, (x, -1, 1)), 0)'), { x: '-8' }, { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'RELATION_COLLAPSED');
  assert.match(r.establishes, /nothing/);
});

/* ---- P1-A: the record travels with every verdict ---------------------- */

test('the witness path records the transformation when it SUCCEEDS too', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // On candidate 11e08349 the record was written only when the semantic gate
  // rejected the statement. A verdict a reader cannot audit is not evidence,
  // and the passing runs are exactly the ones worth auditing.
  const holds = await refuteWithWitness(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { x: '1' }, { runner });
  const fails = await refuteWithWitness(claim('Eq(sqrt(x**2), x)'), { x: '-1' }, { runner });

  assert.equal(holds.status, CHECK_STATUS.HOLDS_AT_WITNESS);
  assert.equal(holds.semantics.semantics, 'ESTABLISHED');
  assert.equal(holds.semantics.roles.sin, 'KNOWN_FUNCTION');
  assert.equal(fails.status, CHECK_STATUS.FALSE_AT_WITNESS);
  assert.ok(fails.semantics, 'a refutation at a point carries its record');
  assert.equal(fails.semantics.sourceText, 'Eq(sqrt(x**2), x)');
});

/* ---- P1-B: the condition is in the verdict, not three levels down ----- */

test('an undeclared parameter is reported with the verdict', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const identity = await checkWithSympy(claim('Eq(a*x + x, (a+1)*x)'), { runner });
  const inequality = await checkWithSympy(claim('Ge(a*x, 0)'), { runner });

  // S13's algebraic identity is NOT withdrawn - it holds for every a. What
  // is withdrawn is presenting it as unconditional when the claim never said
  // what a ranges over.
  assert.equal(identity.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.deepEqual(identity.parameters.undeclaredParameters, ['a']);
  assert.equal(identity.parameters.verdictIsConditional, true);
  assert.equal(identity.parameters.quantifier, 'NOT_STATED');
  assert.match(identity.parameters.note, /the quantifier contract is U4's/);

  // S12 must not become an unconditional affirmation either.
  assert.equal(inequality.status, CHECK_STATUS.UNDECIDED);
  assert.deepEqual(inequality.parameters.undeclaredParameters, ['a']);
});

test('a claim with no undeclared parameter reports none', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // A conditionality field that is always populated says nothing.
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });
  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.parameters, null);
});

test('C07: a sound Boolean collapse keeps the witness it earned', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The first attempt at P0-C tied "no witness" to "the parse is a Boolean"
  // and took x = -8 away from this claim. That was wrong and C07 caught it:
  // Eq(x**2 + 1, 0) collapses because SymPy deduced x**2 + 1 > 0 over the
  // reals, which is CORRECT, and 65 is still not 0. A tightening that costs
  // U2 a refutation it earned is not a tightening.
  const r = await checkWithSympy(claim('Eq(x**2+1, 0)'), { runner });

  assert.equal(r.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.ok(r.witness, 'the point survives');
  assert.equal(r.basis, 'EXACT_RELATION_FAILS_AT_POINT');
  assert.equal(r.witnessLegitimacy.establishedAgainst, 'THE_TWO_SIDES_AS_WRITTEN');
});

test('the recovered point must be a point that matters', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Recovering a witness from the two sides re-opened the fabrication one
  // layer down: Eq(1, 2) has sides holding no symbol, so x = -8 changes
  // nothing and 1 - 2 != 0 would read as that point refuting it. Only
  // symbols that actually occur in a side may be assigned.
  const r = await checkWithSympy(claim('Eq(1, 2)'), { runner });
  assert.equal(r.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(r.witness, null);
});

/* ---- G-U5-08, fixed at the root 2026-12-22 --------------------------- */

test('a logical connective is refused, not decided', { skip }, async () => {
  // The defect, measured during U5 and guarded there, now closed where it
  // lived. Two forms, one cause.
  //
  // Outermost: `relation_sides` returns None for a statement that is not a
  // relation at its top level, so the Statement was built with no head and no
  // sides, `side_symbols` was empty for want of anywhere to look, and the
  // engine read that as "a closed statement with no free variable" and
  // decided it. Implies(x>1, x>2) came back FALSE_ON_STATED_DOMAIN, scope
  // CLOSED_STATEMENT_DECIDED_EXACTLY, with no head, no sides and no witness.
  //
  // Nested: found while testing the fix above. `Eq(x, And(x, x))` reads as a
  // perfectly ordinary Eq, SymPy reduces And(x, x) to x at parse time, and
  // the engine returned TRUE_ON_STATED_DOMAIN for a claim that treats a real
  // variable as a truth value. That was an alternative entry past the same
  // guard, which FINAL-D forbids leaving open.
  //
  // This engine tests one relation at one point and has no inference rules.
  // A statement built from connectives is not one relation, so the honest
  // answer is to decline it.
  const runner = createSympyRunner(VENV);
  for (const expression of [
    'Implies(x>1, x>2)', 'Or(x<=1, x>2)', 'And(x>1, x>2)', 'Not(x>1)',
    'Eq(x, And(x, x))', 'Eq(x, Or(x, x))',
  ]) {
    const r = await checkWithSympy(claim(expression), { runner });
    assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED, expression);
    assert.equal(r.reason, 'LOGICAL_CONNECTIVE_NOT_SUPPORTED', expression);
    assert.equal(r.scope, null, `${expression}: no scope is claimed`);
    assert.equal(r.witness, null, expression);
    assert.match(r.semantics.establishes, /nothing about the claim/, expression);
    assert.match(r.detail, /no inference rules/, expression);
  }
});

test('the connective check reads the text, because the parse eats it', { skip }, async () => {
  // Why the check is on the source text and not on the parsed tree, which is
  // the opposite of what relation_integrity does everywhere else. SymPy
  // evaluates a connective away inside its own constructors:
  //
  //     Not(x > 1)        ->  x <= 1   a Relational, no connective left
  //     Eq(x, And(x, x))  ->  True     a BooleanAtom, no connective left
  //
  // A tree walk catches Implies, which happens to persist, and misses both of
  // those. The infix spellings must be caught for the same reason.
  const runner = createSympyRunner(VENV);
  for (const expression of ['(x > 1) >> (x > 2)', '~(x > 1)']) {
    const r = await checkWithSympy(claim(expression), { runner });
    assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED, expression);
    assert.equal(r.reason, 'LOGICAL_CONNECTIVE_NOT_SUPPORTED', expression);
  }
});

test('ordinary relations are untouched by the connective refusal', { skip }, async () => {
  // The positive controls. A refusal that also refuses the engine's ordinary
  // work is not a fix, and the first attempt at this check did exactly that:
  // it tested isinstance(node, Boolean), and `Symbol` is a `Boolean` in
  // SymPy's hierarchy, so every claim containing a variable was refused.
  const runner = createSympyRunner(VENV);

  const refuted = await checkWithSympy(claim('Eq(sqrt(x**2), x)'), { runner });
  assert.equal(refuted.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.equal(refuted.basis, 'EXACT_RELATION_FAILS_AT_POINT');

  const scanned = await checkWithSympy(claim('x**2 >= x'), { runner });
  assert.equal(scanned.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.equal(scanned.witness.x, '1/2');

  const held = await checkWithSympy(claim('x**2+1 >= 2*x'), { runner });
  assert.equal(held.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(held.basis, 'EMPTY_NEGATION_SOLUTION_SET');

  // And a genuinely closed statement is still decided, with the same scope it
  // had before. The fix narrows nothing it should not: 1 = 2 is false.
  const closed = await checkWithSympy(claim('Eq(1, 2)'), { runner });
  assert.equal(closed.status, CHECK_STATUS.FALSE_ON_STATED_DOMAIN);
  assert.equal(closed.scope, 'CLOSED_STATEMENT_DECIDED_EXACTLY');
  assert.equal(closed.witnessLegitimacy.reason, 'CLAIM_HAS_NO_FREE_VARIABLE');

  const trueClosed = await checkWithSympy(claim('Eq(1, 1)'), { runner });
  assert.equal(trueClosed.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});
