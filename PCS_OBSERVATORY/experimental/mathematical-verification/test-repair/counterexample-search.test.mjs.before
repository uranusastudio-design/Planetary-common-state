/* PCS-MVL U2 · Counterexample search, restricted solving, execution budget.
 *
 * U1 made the backend honest about domains. It left every claim simplify
 * could not decide sitting at UNDECIDED, including claims a single exact
 * point refutes. U2 is the chain that runs after simplify gives up — and
 * the limits that stop it running forever.
 *
 * The asymmetry these tests are built around: a finite search can REFUTE a
 * universal claim and can never ESTABLISH one. The only path here that
 * establishes a claim runs through an empty negation solution set, and it
 * is gated three ways.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkWithSympy, CHECK_STATUS } from './proof-check.mjs';
import {
  createSympyRunner, readRss, isAlive, DEFAULT_BUDGET, memoryEnforcement,
} from './sympy-runner.mjs';

const VENV = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const haveSympy = existsSync(VENV);
const skip = !haveSympy && 'no local sympy venv';

const claim = (expression, domain = 'REAL') => ({
  latex: expression, sympy: expression, domain,
  freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
});

/* ---- what simplify left behind -------------------------------------- */

test('an exact integer refutes what simplify would not decide', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  for (const expression of ['Eq((x+1)**2, x**2+1)', 'Eq(sqrt(x**2), x)']) {
    const r = await checkWithSympy(claim(expression), { runner });
    assert.equal(r.status, CHECK_STATUS.FALSE_WITH_WITNESS, expression);
    assert.equal(r.basis, 'EXACT_RELATION_FAILS_AT_POINT', expression);
    assert.ok(r.witness.x, expression);
  }
});

test('a claim true at every integer and false between them is still refuted', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('x**2 >= x'), { runner });

  // The integers-only scan U1 inherited reports nothing here: every integer
  // satisfies x**2 >= x. The counterexample is rational.
  assert.equal(r.status, CHECK_STATUS.FALSE_WITH_WITNESS);
  assert.equal(r.witness.x, '1/2');
  // Exact, not a decimal. A float near-miss is not a refutation.
  assert.doesNotMatch(r.witness.x, /\./);
});

test('an empty negation solution set can establish a claim, under three conditions', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('x**2+1 >= 2*x'), { runner });

  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.basis, 'EMPTY_NEGATION_SOLUTION_SET');
  assert.equal(r.solutionSet, 'EmptySet');
  // The basis is recorded because this is a different kind of evidence from
  // simplify returning True, and a reader must be able to tell them apart.
  assert.match(r.detail, /complete/);
});

test('a solver answer is verified by exact substitution before it is believed', () => {
  const source = readFileSync(fileURLToPath(new URL('./counterexample_search.py', import.meta.url)), 'utf8');
  // Every extracted point goes through verify_counterexample, which checks
  // domain membership, definedness, and that the claim actually fails.
  assert.match(source, /def verify_counterexample/);
  assert.match(source, /the point is not in the declared domain/);
  assert.match(source, /the expression is undefined at this point/);
  assert.match(source, /CANDIDATE_FAILED_VERIFICATION/);
});

/* ---- what a search may not conclude ---------------------------------- */

test('a silent search establishes nothing, and says so', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // Two free variables. simplify does not decide it, the scan finds no
  // counterexample, and restricted solving is out of scope. None of that
  // amounts to the claim being true, and the gate it failed is named.
  const r = await checkWithSympy({
    latex: 'Eq(sqrt(x**2*y**2), x*y)', sympy: 'Eq(sqrt(x**2*y**2), x*y)', domain: 'REAL',
    freeVariables: ['x', 'y'], role: 'ASSERTED_IDENTITY',
  }, { runner });

  assert.equal(r.status, CHECK_STATUS.UNDECIDED);
  assert.equal(r.basis, 'SOLVER_NOT_APPLICABLE');
  assert.match(r.detail, /one free variable/);
  assert.match(r.establishes, /does not establish the claim/);
});

test('a ConditionSet is the question restated and never counts as a solution', () => {
  const source = readFileSync(fileURLToPath(new URL('./counterexample_search.py', import.meta.url)), 'utf8');
  assert.match(source, /def _is_complete/);
  assert.match(source, /ConditionSet/);
  assert.match(source, /INCOMPLETE_SOLUTION_SET/);
  // An empty solution set is not enough on its own: completeness and the U1
  // domain verdict are both required before it establishes anything.
  assert.match(source, /EMPTY_SOLUTION_SET_NOT_SUFFICIENT/);
  assert.match(source, /complete and domain_established/);
});

test('the U1 domain contract is not bypassed by going through a solver', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // The cancelled singularity still reports as a domain defect. The U2 chain
  // never sees it, because a proven defect is decided first.
  const r = await checkWithSympy(claim('Eq((x**2-1)/(x-1), x+1)'), { runner });
  assert.equal(r.status, CHECK_STATUS.UNDEFINED_IN_STATED_DOMAIN);
});

/* ---- the execution budget -------------------------------------------- */

test('the deadline survives contact with defensive error handling', { skip }, async () => {
  // The bug this test exists for. BudgetExhausted was an Exception, and the
  // analysis code is full of `except Exception` clauses so that one failing
  // constraint does not take down the whole check. The first of them caught
  // the deadline and the run carried on past it: a budget that looked like
  // it was in force and was doing nothing.
  const { execFileSync } = await import('node:child_process');
  const probe = `
import importlib.util, pathlib, time, sys
spec = importlib.util.spec_from_file_location("eb", pathlib.Path(sys.argv[1]) / "execution_budget.py")
eb = importlib.util.module_from_spec(spec); spec.loader.exec_module(eb)
try:
    with eb.Budget(wall_clock_seconds=0.3) as b:
        b.enter_stage("a stage that swallows exceptions")
        try:
            t = time.time()
            while time.time() - t < 3: pass
            print("LOOP_FINISHED")
        except Exception:
            print("SWALLOWED")
except eb.BudgetExhausted as ex:
    print("PROPAGATED", ex.stage)
`;
  const dir = fileURLToPath(new URL('.', import.meta.url));
  const out = execFileSync(VENV, ['-I', '-c', probe, dir], { encoding: 'utf8', timeout: 30000 });

  assert.match(out, /^PROPAGATED/);
  assert.doesNotMatch(out, /SWALLOWED/);
  assert.doesNotMatch(out, /LOOP_FINISHED/);
});

test('the wall clock ends a run that overruns, and names the stage', { skip }, async () => {
  // Measured: roughly one second of every check is interpreter start plus
  // the SymPy import, and that happens before the budget is armed. The
  // budget covers the mathematics; the parent's hard deadline covers the
  // whole process. A budget below the cost of simplify fires inside it.
  const runner = createSympyRunner(VENV, { wallClockSeconds: 0.05, graceSeconds: 30 });
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, 'WALL_CLOCK');
  assert.ok(r.stage, 'the report names where it died');
  // The child reported for itself. Nothing had to kill it.
  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.residualProcess, false);
  assert.match(r.establishes, /not evidence that the claim holds/);
  assert.match(r.establishes, /not evidence that it fails/);
});

test('the child ends itself cleanly when its wall clock runs out', { skip }, async () => {
  const runner = createSympyRunner(VENV, { wallClockSeconds: 1, graceSeconds: 20 });
  // A grace period far longer than the child's own clock, so if this comes
  // back BUDGET_EXHAUSTED it was the child's doing, not the hard kill.
  const r = await checkWithSympy(
    claim('Eq(besselj(x, x) + gamma(x)**3 + zeta(x+2), exp(sin(x))*log(x**4+7))'), { runner },
  );

  if (r.status === CHECK_STATUS.BUDGET_EXHAUSTED) {
    assert.equal(r.resources.killedBy, null, 'the child reported, so nothing killed it');
    assert.match(r.establishes, /not evidence that the claim holds/);
    assert.ok(r.stage, 'an exhausted run names the stage it died in');
  }
  // Whatever it answered, exhaustion must never have become a verdict.
  assert.notEqual(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.resources.residualProcess, false);
});

test('a memory ceiling is enforced from the parent, and the child is killed', { skip }, async () => {
  // SymPy's own import costs tens of megabytes, so a ceiling below that is
  // breached immediately. The point is the mechanism, not the number.
  const runner = createSympyRunner(VENV, { memoryBytes: 8 * 1024 * 1024, memorySampleMs: 20 });
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, 'MEMORY');
  assert.equal(r.resources.killedBy, 'MEMORY');
  assert.ok(r.resources.peakRssBytes > 0, 'RSS was actually measured, not assumed');
  assert.match(r.establishes, /not evidence that the claim holds/);
  // The whole reason the ceiling lives out here.
  assert.equal(r.resources.residualProcess, false);
});

test('a normal run leaves no residual process and reports what it used', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.resources.residualProcess, false);
  assert.equal(r.resources.killedBy, null);
  assert.ok(r.resources.peakRssBytes > 0);
  assert.ok(r.resources.wallClockMs > 0);
});

test('the in-process limits report what took and what was refused', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  // Measured on darwin: both address-space limits are refused outright. A
  // limit that did nothing must be reported as refused, never as in force,
  // or the next reader will believe in a ceiling that is not there.
  assert.equal(typeof r.budget.memoryEnforcedInProcess, 'boolean');
  assert.match(r.budget.note, /enforced by the parent process measuring RSS/);
  for (const value of Object.values(r.budget.inProcessLimits)) {
    assert.ok(value === true || typeof value === 'string');
  }
});

test('the measurement helpers answer about a real process', () => {
  assert.ok(readRss(process.pid) > 0);
  assert.equal(isAlive(process.pid), true);
  assert.equal(isAlive(0x7ffffff), false);
  assert.ok(DEFAULT_BUDGET.wallClockSeconds > 0);
  assert.ok(DEFAULT_BUDGET.graceSeconds > 0, 'the hard kill lands after the child own clock');
});

/* ---- the reuse rule --------------------------------------------------- */

test('there is one witness scanner, not two', () => {
  const backend = readFileSync(fileURLToPath(new URL('./sympy_check.py', import.meta.url)), 'utf8');
  const search = readFileSync(fileURLToPath(new URL('./counterexample_search.py', import.meta.url)), 'utf8');

  // find_witness stays where it was and gained a candidate list. The search
  // module receives it as an argument instead of growing its own.
  assert.equal((backend.match(/^def find_witness/gm) ?? []).length, 1);
  assert.doesNotMatch(search, /^def find_witness/m);
  assert.match(search, /find_witness\(expr, symbols, candidates_for\(domain_name\)\)/);
  assert.match(search, /This module does NOT contain a witness scanner/);
});

/* ---- U2 close-out: the limit must not read stronger than it is -------- */

test('the result says the memory ceiling is sampling, not a hard limit',
  { skip }, async () => {
    const runner = createSympyRunner(VENV);
    const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

    // GPT's ruling of 2026-12-20: sampling RSS is monitoring followed by
    // termination. Every one of these fields exists so that a later reader
    // cannot mistake it for an OS-enforced ceiling, and so a report cannot
    // paraphrase the gap away.
    assert.equal(r.resources.memoryEnforcement, 'PARENT_RSS_SAMPLING_THEN_KILL');
    assert.equal(r.resources.memoryHardLimit, false);
    assert.equal(r.resources.memorySpikeBetweenSamplesGuaranteedCaught, false);
    assert.equal(r.resources.memorySampleIntervalMs, DEFAULT_BUDGET.memorySampleMs);
    assert.match(r.resources.memoryEnforcementNote, /highest value SAMPLED, not the highest value reached/);

    // And the two clocks stay distinguishable: the in-process budget starts
    // after `import sympy`, the reported wall clock covers the whole process.
    assert.equal(r.resources.wallClockScope,
      'TOTAL_PROCESS_INCLUDING_INTERPRETER_START_AND_IMPORT');
    assert.equal(r.budget.wallClockSeconds, DEFAULT_BUDGET.wallClockSeconds);
    assert.equal(r.budget.memoryEnforcedInProcess, false);
  });

test('the sampling interval reported is the one actually in force', () => {
  // Not DEFAULT_BUDGET's: a caller that samples every two seconds must not
  // have the result claim it sampled four times a second.
  const stated = memoryEnforcement(2000);
  assert.equal(stated.memorySampleIntervalMs, 2000);
  assert.match(stated.memoryEnforcementNote, /inside one 2000 ms interval/);
  assert.equal(stated.memoryHardLimit, false);
});

test('BaseException is what makes the deadline survive, and it is pinned', () => {
  const source = readFileSync(fileURLToPath(new URL('./execution_budget.py', import.meta.url)), 'utf8');
  // The controlled experiment is the evidence for this, and the file must
  // keep saying so rather than offering a whole-check timing: roughly a
  // second of any such timing is interpreter start and `import sympy`,
  // before the timer is armed, so the number cannot carry the conclusion.
  assert.match(source, /class BudgetExhausted\(BaseException\)/);
  assert.match(source, /controlled experiment, not a timing/);
  assert.match(source, /interpreter\s*\n?\s*start and `import sympy`/);
});
