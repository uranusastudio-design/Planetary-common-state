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
  // `zeta` has no domain rule recorded in the analyser, so coverage cannot
  // be established. No defect has been proven either, and the gap between
  // those two is the point.
  //
  // Note the function has to be one SymPy knows. A bare `f(x)` is not an
  // unknown function here: `implicit_multiplication_application` reads it
  // as f times x, which is a separate and pre-existing problem with how
  // claims are parsed, recorded in the U2 report.
  const r = await checkWithSympy(claim('Eq(zeta(x)-zeta(x), 0)', 'REAL'), { runner });

  assert.equal(r.status, CHECK_STATUS.DOMAIN_NOT_ESTABLISHED);
  assert.equal(r.domainAnalysis.valid, 'NOT_ESTABLISHED');
  assert.notEqual(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
});

test('a relation that died in its own constructor is recovered from the source', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // `Eq` reduces identical sides to a truth value before anything can look
  // at them, and evaluate=False does not stop it. U1 first answered
  // DOMAIN_NOT_ESTABLISHED here — honest, and useless on a claim whose
  // domain is plain. Splitting the source text recovers both sides.
  const collapsed = await checkWithSympy(claim('Eq(1/(x-1), 1/(x-1))', 'NATURAL'), { runner });
  assert.equal(collapsed.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
  assert.equal(collapsed.domainAnalysis.lhs.excluded[0].violating, '{1}');

  // And the same recovery must not invent a defect where there is none.
  const clean = await checkWithSympy(claim('Eq(x**2, x*x)', 'INTEGER'), { runner });
  assert.equal(clean.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);

  // The whole point of parsing the sides apart: Mul keeps both roots.
  const onPositives = await checkWithSympy(claim('Eq(sqrt(x)*sqrt(x), x)', 'POSITIVE_REAL'), { runner });
  const onReals = await checkWithSympy(claim('Eq(sqrt(x)*sqrt(x), x)', 'REAL'), { runner });
  assert.equal(onPositives.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(onReals.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
});

test('the source split refuses anything it is not sure of', { skip }, async () => {
  const { execFileSync } = await import('node:child_process');
  const dir = fileURLToPath(new URL('.', import.meta.url));
  const probe = `
import importlib.util, pathlib, sys
spec = importlib.util.spec_from_file_location("sc", pathlib.Path(sys.argv[1]) / "sympy_check.py")
sc = importlib.util.module_from_spec(spec); spec.loader.exec_module(sc)
for text in ["Eq(f(a, b), g(c))", "x**2 >= x", "Eq(x, y", "sin(x)", "Eq(x)", "Eq(a, b, evaluate=False)"]:
    print(repr(text), "->", sc.split_relation(text))
`;
  const out = execFileSync(VENV, ['-I', '-c', probe, dir], { encoding: 'utf8', timeout: 30000 });

  // A comma inside a call is not the comma between the sides.
  assert.match(out, /'Eq\(f\(a, b\), g\(c\)\)' -> \('f\(a, b\)', 'g\(c\)'\)/);
  assert.match(out, /'x\*\*2 >= x' -> \('x\*\*2', 'x'\)/);
  // Malformed, one-sided, non-relational, or carrying a third argument:
  // guessing would analyse an expression the author did not write.
  assert.match(out, /'Eq\(x, y' -> None/);
  assert.match(out, /'sin\(x\)' -> None/);
  assert.match(out, /'Eq\(x\)' -> None/);
  assert.match(out, /'Eq\(a, b, evaluate=False\)' -> None/);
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
  // The side as the AUTHOR wrote it. Until the 2026-12-21 close-out this was
  // SymPy's rendering of whichever internal tree answered; a reader of a
  // verdict is owed the text they wrote, and P0-A keeps it.
  assert.equal(r.undefinedSides.lhs, '(x**2-1)/(x-1)');
  assert.match(r.establishes, /undefined point inside the domain/);
  // And it says which representation established it. Here the evaluated one:
  // with evaluate=False the denominator arrives as `x - 1*1`, which SymPy's
  // own analysis does not read as a quotient condition at all.
  assert.equal(r.evidence.establishedOn, 'EVALUATED_STRUCTURE');
  assert.equal(r.evidence.reason, 'ORIGINAL_OPERATION_UNDEFINED_AT_POINT');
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

test('BUDGET_EXHAUSTED means the run stopped, never that the claim was settled', () => {
  // U1 declared this name and deliberately shipped no mechanism for it, so
  // that U2 would add one to a settled contract. U2 did; the behaviour is
  // tested in counterexample-search.test.mjs. What must not drift is the
  // meaning: exhaustion is not a mathematical conclusion in either
  // direction, and the contract has to keep saying so.
  assert.equal(CHECK_STATUS.BUDGET_EXHAUSTED, 'BUDGET_EXHAUSTED');
  assert.match(DOMAIN_STATUS_MEANING.BUDGET_EXHAUSTED, /neither that the claim holds nor that it fails/);
});

test('the sibling import does not reopen the isolated-interpreter hole', () => {
  const backend = readFileSync(fileURLToPath(new URL('./sympy_check.py', import.meta.url)), 'utf8');
  // -I keeps the script's directory off sys.path precisely so a planted
  // sympy.py next to a downloaded paper cannot be imported. Loading the
  // sibling by absolute path keeps that; appending to sys.path would not.
  assert.match(backend, /spec_from_file_location/);
  assert.doesNotMatch(backend, /sys\.path\.(append|insert)/);
});

/* ---- U2 close-out: one constraint's evidence is not the exclusion set --- */

test('a defect reports the union, not just the first constraint that proved it',
  { skip }, async () => {
    const runner = createSympyRunner(VENV);
    // GPT's case, 2026-12-20. The acceptance report quoted {0} and presented
    // it as the exclusion set; the mathematics requires {0, 1}. The engine had
    // both entries all along, so the field that matters is the one a report
    // cannot compress: the union.
    const r = await checkWithSympy(
      claim('Eq(1/x + 1/(1-x), 1/(x*(1-x)))', 'REAL'), { runner });

    assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
    for (const side of ['lhs', 'rhs']) {
      const record = r.domainAnalysis[side];
      assert.equal(record.status, 'DEFECT', side);
      assert.equal(record.excludedUnion, '{0, 1}', `${side} union`);
      assert.equal(record.exclusionCompleteness, 'COMPLETE_FOR_RECORDED_CONSTRAINTS', side);
      assert.match(record.exclusionNote, /is NOT the exclusion set/, side);
    }
    // The left side proves it with two separate constraints, and each entry
    // alone understates the set. That is the trap, stated in the data.
    assert.equal(r.domainAnalysis.lhs.excluded.length, 2);
    assert.deepEqual(r.domainAnalysis.lhs.excluded.map((e) => e.violating), ['{0}', '{1}']);
  });

test('an exclusion found beside an undecided constraint is evidence, not a set',
  { skip }, async () => {
    const runner = createSympyRunner(VENV);
    // zeta has no recorded domain rule, so it lands in `unknown`. The 1/x
    // defect is still established - but the exclusion set is not, and the
    // record must not let the two be read as one.
    const r = await checkWithSympy(claim('Eq(1/x + zeta(x), 0)', 'REAL'), { runner });
    const lhs = r.domainAnalysis.lhs;
    assert.equal(lhs.status, 'DEFECT');
    assert.ok(lhs.unknown.length > 0, 'zeta is undecided');
    assert.equal(lhs.exclusionCompleteness, 'PARTIAL_EVIDENCE_ONLY');
    assert.match(lhs.exclusionNote, /EVIDENCE OF A DEFECT, not the complete exclusion set/);
    assert.match(lhs.exclusionNote, /Do not quote `excludedUnion` as the domain's complement/);
  });
