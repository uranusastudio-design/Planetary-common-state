/* PCS-MVL U3 · Mathematical semantic fidelity.
 *
 * U1 kept the domain. U2 learned to refute and, under three conditions, to
 * affirm. U3 is about something earlier than either: whether the statement
 * being decided is the statement that was written.
 *
 * C09 is why. `Eq(f(x), f*x)` over the reals came back
 * TRUE_ON_STATED_DOMAIN with domainValid ESTABLISHED and an empty unknown
 * list. The undeclared f(x) was read as the product f*x, Eq collapsed the
 * two identical sides to the Boolean True at parse time, and every stage
 * after that did the right thing with a Boolean. The engine was not wrong
 * about its arithmetic; it was answering a different question.
 *
 * The nine classes below are GPT's, specified before this code existed.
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
const haveSympy = existsSync(VENV);
const skip = !haveSympy && 'no local sympy venv';

const claim = (expression, { domain = 'REAL', vars = ['x'], declared = null } = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: vars, role: 'ASSERTED_IDENTITY',
  ...(declared ? { declaredFunctions: declared } : {}),
});

/* ---- 1. the P0 defect itself ---------------------------------------- */

test('C09: a name used as both a function and a factor settles nothing', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(f(x), f*x)'), { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'NAME_ROLE_COLLISION');
  // Not true, and not false either. A refutation of a statement that may have
  // been misread is not a refutation of the author's statement.
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.notEqual(r.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  // And the engine must not report a domain it was in no position to analyse.
  assert.equal(r.domainAnalysis, null, 'no domain claim about a statement not established');
  assert.match(r.semantics.establishes, /no verdict - true or false - would be a verdict/);
});

test('the fix is general, not keyed to C09', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // No collision here, no `f*x` anywhere: just a function the claim never
  // declared. A patch written for C09's shape would let this through.
  const r = await checkWithSympy(claim('Eq(f(x), 2*x)'), { runner });
  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.reason, 'UNKNOWN_FUNCTION_APPLIED');
  assert.equal(r.semantics.roles.f, 'UNKNOWN_FUNCTION');
  assert.equal(r.semantics.roles.x, 'VARIABLE');
});

/* ---- 2. declared functions get function semantics, and no more ------- */

test('a declared function is a function with no assumed properties', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(f(x), f(x))', { declared: { f: 1 } }), { runner });

  assert.equal(r.semantics.roles.f, 'DECLARED_FUNCTION');
  // Declaring f does NOT make `f(x) = f(x)` true on the reals: it is true
  // only where f is defined, and the claim never said where that is. The
  // honest answer is U1's, reached because the function survived the parse.
  assert.equal(r.status, CHECK_STATUS.DOMAIN_NOT_ESTABLISHED);
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});

test('multi-argument and composed functions keep their arguments', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const two = await checkWithSympy(
    claim('Eq(g(x, y), g(x, y))', { vars: ['x', 'y'], declared: { g: 2 } }), { runner });
  const composed = await checkWithSympy(
    claim('Eq(f(g(x)), f(g(x)))', { declared: { f: 1, g: 1 } }), { runner });

  assert.equal(two.semantics.roles.g, 'DECLARED_FUNCTION');
  assert.equal(composed.semantics.roles.f, 'DECLARED_FUNCTION');
  assert.equal(composed.semantics.roles.g, 'DECLARED_FUNCTION');
  for (const r of [two, composed]) {
    assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
    assert.notEqual(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  }
});

test('an argument count that contradicts the declaration stops the verdict', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const declared = await checkWithSympy(
    claim('Eq(g(x), g(x, y))', { vars: ['x', 'y'], declared: { g: 1 } }), { runner });
  // And the same for a function SymPy itself restricts: sin takes one.
  const known = await checkWithSympy(
    claim('Eq(sin(x, y), 0)', { vars: ['x', 'y'] }), { runner });

  assert.equal(declared.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(declared.reason, 'ARGUMENT_COUNT');
  assert.equal(known.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(known.reason, 'ARGUMENT_COUNT');
});

/* ---- 3. legitimate notation must keep working ------------------------ */

test('implicit multiplication is still implicit multiplication', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The defect was not implicit multiplication. Removing it would have been
  // a cure that broke `2x`, which is how most papers write it.
  const r = await checkWithSympy(claim('Eq(2x, 2*x)'), { runner });
  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.deepEqual(r.semantics.roles, { x: 'VARIABLE' });
});

test('known functions resolve to SymPy, including the constructor aliases', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const powers = await checkWithSympy(claim('Eq(sin(x)**2, sin(x)*sin(x))'), { runner });
  // sqrt is NOT a FunctionClass in SymPy - it is a plain function returning a
  // Pow. The first version of this module called it an unknown function and
  // broke seven passing tests, so this case is pinned.
  const root = await checkWithSympy(claim('Eq(sqrt(x**2), Abs(x))'), { runner });

  assert.equal(powers.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(powers.semantics.roles.sin, 'KNOWN_FUNCTION');
  assert.equal(root.semantics.roles.sqrt, 'KNOWN_FUNCTION');
  assert.equal(root.semantics.roles.Abs, 'KNOWN_FUNCTION');
  assert.notEqual(root.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
});

test('an operation on mathematics is not mathematics a paper states', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // sympy.simplify is callable and sits in the same namespace as sympy.sin.
  // Admitting every callable would have let `simplify(x)` through as a
  // mathematical function; the rule is expression CONSTRUCTORS only.
  const r = await checkWithSympy(claim('Eq(simplify(x), x)'), { runner });
  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.equal(r.semantics.roles.simplify, 'UNKNOWN_FUNCTION');
});

/* ---- 4. the domain must survive algebraic cancellation --------------- */

test('a function cancelled away does not take the claim with it', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // `f(x) - f(x)` is 0 for every x where f is DEFINED, and the claim never
  // said where that is. Before U3 the undeclared f vanished into `f*x - f*x`
  // and the statement came back true.
  const r = await checkWithSympy(claim('Eq(f(x) - f(x), 0)', { declared: { f: 1 } }), { runner });

  assert.equal(r.semantics.roles.f, 'DECLARED_FUNCTION');
  assert.equal(r.status, CHECK_STATUS.DOMAIN_NOT_ESTABLISHED);
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.match(DOMAIN_STATUS_MEANING.DOMAIN_NOT_ESTABLISHED, /not a defect and not a clean bill of health/);
});

/* ---- 5. parameters are recorded, not refused ------------------------- */

test('an undeclared symbol is a parameter, and says its quantifier is unstated', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // A symbol is a well-defined mathematical object whether or not the claim
  // named it. What its quantifier is belongs to the contract separation of
  // U4; refusing it here would refuse most of mathematics.
  const r = await checkWithSympy(claim('Eq(a*x, x*a)'), { runner });

  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.semantics.roles.a, 'PARAMETER');
  const parameter = r.semantics.names.find((entry) => entry.name === 'a');
  assert.match(parameter.detail, /quantifier is not stated/);
});

/* ---- 6. the record, and the witness path ----------------------------- */

test('the transformation record keeps the text, the parse and the roles', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.semantics.sourceText, 'Eq(sin(x)**2+cos(x)**2, 1)');
  assert.equal(r.semantics.semantics, 'ESTABLISHED');
  // A reader given only the parsed form cannot tell whether the mathematics
  // survived the parse. Both halves have to be present to compare them.
  assert.ok(r.semantics.parsedForm, 'the parsed form is recorded next to the source');
  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});

test('an exact witness refutes nothing when the statement is not established', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The substitution path is cheaper than deciding the claim and was the one
  // place a misread statement could still have produced a confident answer.
  const r = await refuteWithWitness(claim('Eq(f(x), f*x)'), { x: '-1' }, { runner });

  assert.equal(r.status, CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED);
  assert.match(r.establishes, /refutes nothing about the author claim/);
});

test('SEMANTICS_NOT_ESTABLISHED outranks every other status', { skip }, () => {
  // Being unable to say WHAT was claimed comes before deciding whether it
  // holds -- including before refutation, which U2 made the strongest
  // verdict. The contract has to keep saying so.
  assert.equal(CHECK_STATUS.SEMANTICS_NOT_ESTABLISHED, 'SEMANTICS_NOT_ESTABLISHED');
  assert.match(DOMAIN_STATUS_MEANING.SEMANTICS_NOT_ESTABLISHED, /outranks every other status/);
  assert.match(DOMAIN_STATUS_MEANING.SEMANTICS_NOT_ESTABLISHED, /refutation included/);
});
