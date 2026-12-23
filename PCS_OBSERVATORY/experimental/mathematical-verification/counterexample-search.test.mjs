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
import { execFile, execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkWithSympy, refuteWithWitness, CHECK_STATUS } from './proof-check.mjs';
import {
  createSympyRunner, readRss, readHeld, isAlive, DEFAULT_BUDGET, memoryEnforcement,
} from './sympy-runner.mjs';
// A controllable worker process, so the two resource tests below state their
// own conditions instead of inheriting them from how fast this machine is.
// Nothing in the engine is modified to allow it: `createSympyRunner`'s first
// parameter already is the interpreter path, and a launcher goes there.
import { launcherFor, cleanupLaunchers } from './test-support/worker-launcher.mjs';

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

/** Python with the budget module loaded as `b`; what it prints, parsed. */
const withBudgetModule = (code) => JSON.parse(execFileSync(VENV, ['-I', '-c', `
import importlib.util, json, mmap, resource
spec = importlib.util.spec_from_file_location('b', ${JSON.stringify(fileURLToPath(new URL('./execution_budget.py', import.meta.url)))})
b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
${code}`], { encoding: 'utf8' }));

/* Whether THIS machine's kernel holds a memory limit of the default size inside
 * a process. Asked here with four system calls and without the code under test,
 * so the tests below compare what PCS reports with what is so. They used to
 * assert the answer of one Mac, `false`, on every machine; Linux says `true`,
 * and the assertion failed there (Muse, 2026-12-24). */
const kernelHoldsTheLimit = haveSympy && JSON.parse(execFileSync(VENV, ['-I', '-c', `
import mmap, resource
size = ${DEFAULT_BUDGET.memoryBytes}
def take():
    try: mmap.mmap(-1, size, flags=mmap.MAP_PRIVATE | mmap.MAP_ANON).close(); return True
    except OSError: return False
before = take()
try: resource.setrlimit(resource.RLIMIT_AS, (size, resource.getrlimit(resource.RLIMIT_AS)[1]))
except (ValueError, OSError): pass
print('true' if before and not take() else 'false')`], { encoding: 'utf8' }));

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
  // REPAIRED 2026-12-22. The version before this one armed a 50 ms budget and
  // asked SymPy to decide Eq(sin(x)**2+cos(x)**2, 1), on the premise that
  // simplify would still be running when the deadline landed. That premise is
  // a measurement of this machine's speed, not a property of the budget: at
  // load average 36 simplify was slow enough and the test passed, at 4.52 it
  // finished in under 50 ms and the test failed with TRUE_ON_STATED_DOMAIN.
  // The budget was never at fault. The raw before-and-after evidence is kept
  // under u5-acceptance/raw/ and test-repair/raw/.
  //
  // The condition is now set by the test, not by the machine: a worker that
  // burns a busy loop for twelve times its own budget. A slower machine makes
  // the overrun more certain, never less. The budget being armed is the real
  // production `execution_budget.Budget`; only the workload is substituted.
  const runner = createSympyRunner(
    launcherFor(VENV, 'overrun', 6), { wallClockSeconds: 0.5, graceSeconds: 30 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, 'WALL_CLOCK');
  assert.ok(r.stage, 'the report names where it died');
  assert.match(r.stage, /overrunning stage/, 'the stage is the one that was entered');
  // The child reported for itself. Nothing had to kill it.
  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.residualProcess, false);
  assert.match(r.establishes, /not evidence that the claim holds/);
  assert.match(r.establishes, /not evidence that it fails/);
  // The grace period is thirty seconds against a half-second budget, so a
  // WALL_CLOCK_HARD here would mean the child's own clock never fired.
  assert.notEqual(r.reason, 'WALL_CLOCK_HARD');
});

test('a run that finishes inside its budget is not reported as exhausted', { skip }, async () => {
  // The positive control for the test above. Without it, an assertion chain
  // ending in BUDGET_EXHAUSTED could be satisfied by a worker that always
  // exhausts, and nothing would notice. Same worker, same runner, same
  // assertions inverted: only the duration changes.
  const runner = createSympyRunner(
    launcherFor(VENV, 'complete', 0), { wallClockSeconds: 20, graceSeconds: 5 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.notEqual(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, null, 'a run that was not ended by a budget names no reason');
  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.residualProcess, false);
  // The fixture says so itself, in the field a reader would quote.
  assert.equal(r.basis, 'TEST_WORKER_FIXED_VERDICT');
  assert.match(r.establishes, /nothing mathematical/);
});

test('a child that ignores its deadline is killed, and leaves nothing behind', { skip }, async () => {
  // 驗證程序終止及清理. The worker arms no budget at all and sleeps for sixty
  // seconds against a two-second hard deadline, so the parent's kill is the
  // only thing that can end it. Deterministic in the safe direction: a
  // slower machine does not shorten a sleep.
  const runner = createSympyRunner(
    launcherFor(VENV, 'ignore-deadline', 60), { wallClockSeconds: 1, graceSeconds: 1 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, 'WALL_CLOCK_HARD');
  assert.equal(r.resources.killedBy, 'WALL_CLOCK_HARD');
  // Checked after the child is gone, by signalling the pid. A survivor shows
  // up here, which is the whole reason the field exists.
  assert.equal(r.resources.residualProcess, false);
  assert.equal(r.resources.hardDeadlineSeconds, 2);
  // A killed child wrote no verdict, so nothing mathematical may be read out
  // of its silence.
  assert.match(r.establishes, /not evidence that the claim holds/);
  assert.match(r.stage, /killed before it could report/);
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

test('a normal run leaves no residual process', { skip }, async () => {
  // REPAIRED 2026-12-22, part one of three. The version before this one
  // asserted clean exit AND clean termination AND a positive RSS reading in
  // one test, against a real SymPy run. `DEFAULT_BUDGET.memorySampleMs` is
  // 250 and that run took about 210 ms, so on an idle machine no sample ever
  // landed, `peakRssBytes` stayed 0, and a test about residual processes
  // failed over a sampling interval. Three questions, three tests now.
  //
  // This one keeps only the question it is named for, and keeps it against
  // the real mathematical backend.
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.resources.residualProcess, false);
  assert.equal(r.resources.killedBy, null);
  assert.ok(r.resources.wallClockMs > 0, 'the elapsed time is measured by the parent, always');
});

test('RSS is measured when the run outlives a sample interval', { skip }, async () => {
  // Part two. A worker that holds 64 MiB resident for a second and a half,
  // sampled every 25 ms, so roughly sixty samples land inside the allocation.
  // The condition is the test's, not the machine's: a slower machine takes
  // longer and is sampled more.
  const runner = createSympyRunner(
    launcherFor(VENV, 'allocate', 1.5, 64), { memorySampleMs: 25 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.residualProcess, false);
  // Not merely greater than zero: greater than half of what was deliberately
  // held. A reading of a few hundred kilobytes would mean one stray sample
  // from before the allocation, which is what the old assertion accepted.
  assert.ok(
    r.resources.peakRssBytes > 32 * 1024 * 1024,
    `64 MiB was held and sampled; the peak reported was ${r.resources.peakRssBytes}`,
  );
  assert.equal(r.resources.memorySampleIntervalMs, 25);
  assert.ok(r.resources.memorySamples.taken > 10, 'the sampler says how often it really looked');
  // What the number is and is not. GPT's ruling of 2026-12-20, carried in the
  // contract itself rather than in a comment a report can paraphrase away.
  assert.equal(r.resources.memoryEnforcement, 'PARENT_RSS_SAMPLING_THEN_KILL');
  assert.equal(r.resources.memoryHardLimit, kernelHoldsTheLimit);
  assert.equal(r.resources.memorySpikeBetweenSamplesGuaranteedCaught, false);
  assert.match(r.resources.memoryEnforcementNote, /highest value SAMPLED, not the highest value reached/);
});

test('a run shorter than one sample interval reports no sample, not zero memory', { skip }, async () => {
  // Part three, and the defect itself, now a test instead of a surprise.
  // The sampler is set to ten minutes and the worker exits at once, so no
  // sample can possibly land. `peakRssBytes` is 0 — and a process that ran
  // Python to completion plainly did not use zero bytes of memory.
  //
  // The assertion is therefore not "memory was zero". It is that the result
  // carries, next to the zero, the statement of what the zero means, so a
  // later reader or a later report cannot turn an unsampled run into a
  // measurement of nothing. This is the distinction PCS's resource reporting
  // depends on everywhere else.
  const runner = createSympyRunner(
    launcherFor(VENV, 'complete', 0), { memorySampleMs: 600000 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.equal(r.resources.residualProcess, false);
  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.peakRssBytes, 0, 'nothing was sampled, so nothing was recorded');
  assert.ok(r.resources.wallClockMs > 0, 'the process did run, and for a measurable time');
  assert.equal(r.resources.memorySampleIntervalMs, 600000);
  assert.deepEqual(r.resources.memorySamples, { attempted: 0, taken: 0 });
  assert.equal(r.resources.memoryHardLimit, kernelHoldsTheLimit);
  assert.equal(r.resources.memorySpikeBetweenSamplesGuaranteedCaught, false);
  assert.match(r.resources.memoryEnforcementNote, /highest value SAMPLED/);
  // The contract never claims the sampled peak is the real peak, so a zero
  // here is an absence of evidence and the result says so on its face.
  assert.match(r.resources.memoryEnforcementNote, /never as a guaranteed ceiling/);
  assert.match(r.resources.memoryEnforcementNote, /monitoring with termination/);
});

test('the in-process limits report what took and what was refused', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  // A limit that did nothing must be reported as refused, never as in force,
  // or the next reader will believe in a ceiling that is not there.
  assert.equal(r.budget.memoryEnforcedInProcess, kernelHoldsTheLimit);
  assert.equal(r.budget.platform, process.platform);
  assert.match(r.budget.note, /enforced by the parent process measuring RSS/);
  assert.deepEqual(Object.keys(r.budget.inProcessLimits), ['RLIMIT_AS', 'RLIMIT_DATA']);
  for (const [name, value] of Object.entries(r.budget.inProcessLimits)) {
    assert.ok(value === true || typeof value === 'string');
    if (value !== true) assert.equal(r.budget.inProcessLimitsVerified[name], false);
  }
  // Two platforms are known, and pinned. On a third the measurement decides.
  if (process.platform === 'darwin') assert.equal(kernelHoldsTheLimit, false);
  if (process.platform === 'linux') assert.equal(kernelHoldsTheLimit, true);
});

test('the measurement helpers answer about a real process', () => {
  // Against Node's own reading of itself, so that a wrong unit is noticed.
  const ratio = readRss(process.pid) / process.memoryUsage.rss();
  assert.ok(ratio > 0.5 && ratio < 2, `readRss is off by a factor of ${ratio}`);
  assert.equal(readRss(0x7ffffff), null);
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

test('the result says what the memory ceiling is here: sampling everywhere, a kernel limit only where one works',
  { skip }, async () => {
    const runner = createSympyRunner(VENV);
    const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

    // GPT's ruling of 2026-12-20: sampling RSS is monitoring followed by
    // termination. Every one of these fields exists so that a later reader
    // cannot mistake it for an OS-enforced ceiling, and so a report cannot
    // paraphrase the gap away.
    assert.equal(r.resources.memoryEnforcement, 'PARENT_RSS_SAMPLING_THEN_KILL');
    assert.equal(r.resources.memoryHardLimit, kernelHoldsTheLimit);
    assert.equal(r.resources.inProcessMemoryLimit, kernelHoldsTheLimit ? 'VERIFIED_IN_FORCE' : 'REFUSED_BY_PLATFORM');
    assert.equal(r.resources.memoryHardLimitScope,
      kernelHoldsTheLimit ? 'CHILD_ADDRESS_SPACE_DURING_BUDGETED_ANALYSIS' : null);
    // Not even a kernel limit covers the interpreter's start and the parse.
    assert.equal(r.resources.memorySpikeBetweenSamplesGuaranteedCaught, false);
    assert.equal(r.resources.memorySampleIntervalMs, DEFAULT_BUDGET.memorySampleMs);
    assert.match(r.resources.memoryEnforcementNote, /highest value SAMPLED, not the highest value reached/);

    // And the two clocks stay distinguishable: the in-process budget starts
    // after `import sympy`, the reported wall clock covers the whole process.
    assert.equal(r.resources.wallClockScope,
      'TOTAL_PROCESS_INCLUDING_INTERPRETER_START_AND_IMPORT');
    assert.equal(r.budget.wallClockSeconds, DEFAULT_BUDGET.wallClockSeconds);
    assert.equal(r.budget.memoryEnforcedInProcess, kernelHoldsTheLimit);
  });

/* ---- 2026-12-24: the same contract on Linux as on macOS ---------------- */

test('needing more memory than allowed ends as MEMORY on every platform, and says what ended it', { skip }, async () => {
  // Half a gigabyte is wanted against a quarter. Where the kernel holds the
  // limit the child is refused and says so itself; elsewhere the parent sees it.
  const runner = createSympyRunner(
    launcherFor(VENV, 'need-more', 5, 512), { memoryBytes: 256 * 1024 * 1024, memorySampleMs: 25 },
  );
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner });

  assert.equal(r.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(r.reason, 'MEMORY');
  assert.equal(r.resources.killedBy, kernelHoldsTheLimit ? null : 'MEMORY');
  assert.equal(r.resources.memoryHardLimit, kernelHoldsTheLimit);
  assert.equal(r.resources.inProcessMemoryLimit, kernelHoldsTheLimit ? 'VERIFIED_IN_FORCE' : 'NOT_REPORTED');
  if (kernelHoldsTheLimit) assert.equal(r.stage, 'a stage that needs more memory than it may have');
  assert.match(r.establishes, /not evidence that the claim holds/);
  assert.equal(r.resources.residualProcess, false);
});

test('a refused allocation is never an answer, wherever in the analysis it happens', { skip }, async () => {
  // Before the repair every one of these came back as UNDECIDED,
  // DOMAIN_NOT_ESTABLISHED or a verdict. The full run is 480 trials:
  // cross-platform-01/raw/memory/.
  const out = await new Promise((resolve, reject) => {
    execFile(VENV, ['-I', fileURLToPath(new URL('./test-support/inject-memory-error.py', import.meta.url)), '6'],
      { encoding: 'utf8' }, (error, stdout) => (error ? reject(error) : resolve(JSON.parse(stdout))));
  });
  assert.deepEqual(out.notReported, []);
  assert.ok(out.outcomes.reported_as_exhaustion >= 40, JSON.stringify(out.outcomes));
  assert.ok(out.claims.every((c) => c.normally !== 'BUDGET_EXHAUSTED' && c.normally !== 'UNDECIDED'),
    'without an injection every one of these claims is decided');
});

test('a limit that was accepted but refuses nothing is not reported as in force', { skip }, async () => {
  // A pebibyte: both systems accept the number, and neither could have handed
  // out that much anyway, so a refusal proves nothing about the limit.
  const runner = createSympyRunner(VENV, { memoryBytes: 2 ** 50 });
  const r = await checkWithSympy(claim('Eq(sin(x)**2+cos(x)**2, 1)'), { runner });

  assert.equal(r.status, CHECK_STATUS.TRUE_ON_STATED_DOMAIN);
  assert.equal(r.budget.inProcessLimits.RLIMIT_AS, true, 'accepted');
  assert.equal(r.budget.memoryEnforcedInProcess, false, 'and still not claimed');
  assert.equal(r.resources.inProcessMemoryLimit, 'ACCEPTED_NOT_VERIFIED');
  assert.equal(r.resources.memoryHardLimit, false);
});

test('a limit already set by the machine is respected, not refused', { skip }, () => {
  // Containers and batch systems set a hard limit. The old call asked to raise
  // it to infinity, which an ordinary user may not, and so got no limit at all.
  // The sizes are large because macOS refuses small ones; the rule is the same.
  const out = withBudgetModule(`
outer, inner = 2 ** 50, 2 ** 49
resource.setrlimit(resource.RLIMIT_AS, (outer, outer))
budget = b.Budget(memory_bytes=inner)
with budget:
    during = resource.getrlimit(resource.RLIMIT_AS)
    budget.release_memory_limit()
    released = resource.getrlimit(resource.RLIMIT_AS)
tighter = 2 ** 48
resource.setrlimit(resource.RLIMIT_AS, (tighter, outer))
with b.Budget(memory_bytes=inner): kept = resource.getrlimit(resource.RLIMIT_AS)
print(json.dumps({'applied': budget.applied['RLIMIT_AS'], 'during': during, 'released': released, 'kept': kept}))`);
  assert.deepEqual(out, {
    applied: true, during: [2 ** 49, 2 ** 50], released: [2 ** 50, 2 ** 50], kept: [2 ** 48, 2 ** 50],
  });
});

test('a child ended by somebody else is not an answer, and the signal is named', { skip }, async () => {
  const r = await checkWithSympy(claim('Eq(x, x)'), { runner: createSympyRunner(launcherFor(VENV, 'killed-from-outside')) });
  assert.equal(r.status, CHECK_STATUS.UNDECIDED);
  assert.match(r.detail, /ended by SIGKILL, which this runner did not send/);
  assert.equal(r.resources.killedBy, null);
  assert.equal(r.resources.inProcessMemoryLimit, 'NOT_REPORTED');
  assert.equal(r.resources.residualProcess, false);
});

test('memory that was compressed or swapped out still counts', { skip }, async () => {
  // The machine decides when it compresses, so the runner is told a small RSS
  // here and a large total. That is what a Mac short of memory really showed.
  const small = 5 * 1024 * 1024; const large = 600 * 1024 * 1024;
  const run = (held) => checkWithSympy(claim('Eq(x, x)'), { runner: createSympyRunner(
    launcherFor(VENV, 'allocate', 4, 1), { memoryBytes: 256 * 1024 * 1024, memorySampleMs: 25 }, { rss: () => small, held },
  ) });
  const over = await run(async () => ({ bytes: large, measure: 'PHYS_FOOTPRINT' }));
  assert.equal(over.status, CHECK_STATUS.BUDGET_EXHAUSTED);
  assert.equal(over.reason, 'MEMORY');
  assert.equal(over.resources.killedBy, 'MEMORY');
  assert.equal(over.resources.peakHeldBytes, large);
  assert.equal(over.resources.peakRssBytes, small, 'the two measures must not be mixed');
  assert.deepEqual(over.resources.memoryMeasures, ['RSS', 'PHYS_FOOTPRINT']);
  assert.match(over.resources.memoryEnforcementNote, /all that the process held \(PHYS_FOOTPRINT\) was compared/);

  // Where only RSS can be read, the result says what that misses.
  const blind = await run(async () => null);
  assert.equal(blind.resources.killedBy, null);
  assert.deepEqual(blind.resources.memoryMeasures, ['RSS']);
  assert.match(blind.resources.memoryEnforcementNote, /only RSS could be read, so more may have been held than was seen/);
});

test('what a process holds is measured on this platform, however little of it is in memory', async () => {
  const child = spawn(process.execPath, ['-e', "const b = require('node:crypto').randomBytes(192 * 1024 * 1024); console.log('ready'); setInterval(() => b[0], 1e6)"], { stdio: ['ignore', 'pipe', 'ignore'] });
  try {
    await new Promise((resolve, reject) => { child.stdout.once('data', resolve); child.once('exit', reject); });
    const held = await readHeld(child.pid);
    assert.equal(held?.measure, { darwin: 'PHYS_FOOTPRINT', linux: 'RSS_PLUS_SWAP' }[process.platform]);
    assert.ok(held.bytes > 190 * 1024 * 1024 && held.bytes < 400 * 1024 * 1024, `${held.bytes}`);
  } finally { child.kill('SIGKILL'); }
  assert.equal(await readHeld(2 ** 22 + 1), null, 'a process that is not there holds nothing that could be read');
});

test('each state of the in-process limit has its own words, and none borrows another platform', () => {
  const report = (limits, enforced) => ({ inProcessLimits: limits, memoryEnforcedInProcess: enforced });
  const refused = 'refused: current limit exceeds maximum limit';
  const states = {
    NOT_REPORTED: [null, false], REFUSED_BY_PLATFORM: [report({ RLIMIT_AS: refused, RLIMIT_DATA: refused }, false), false],
    ACCEPTED_NOT_VERIFIED: [report({ RLIMIT_AS: true, RLIMIT_DATA: refused }, false), false],
    VERIFIED_IN_FORCE: [report({ RLIMIT_AS: true, RLIMIT_DATA: true }, true), true],
  };
  const notes = new Set();
  for (const [state, [budget, hard]] of Object.entries(states)) {
    const m = memoryEnforcement(250, budget);
    assert.equal(m.inProcessMemoryLimit, state);
    assert.equal(m.memoryHardLimit, hard, state);
    assert.equal(m.memorySpikeBetweenSamplesGuaranteedCaught, false, state);
    assert.match(m.memoryEnforcementNote, /never as a guaranteed ceiling/);
    assert.equal(/No in-process hard limit is/.test(m.memoryEnforcementNote) || state === 'ACCEPTED_NOT_VERIFIED', !hard, state);
    notes.add(m.memoryEnforcementNote);
  }
  assert.equal(notes.size, 4);
});

/* FINAL DELIVERY mutation m2. A mutation that made createSympyRunner ignore its
 * options entirely -
 *
 *     const budget = { ...DEFAULT_BUDGET, ...options };
 *  -> const budget = { ...DEFAULT_BUDGET };
 *
 * - SURVIVED the whole suite. Nothing asserted that a budget passed in is the
 * budget used. That matters directly: the G-U7-01 repair works by passing
 * { wallClockSeconds: 180 } to this function, so under that mutation the repair
 * would have silently reverted to the 20 s default with every test still green.
 *
 * A repair whose mechanism no test exercises is not a repair, it is a hope.
 *
 * The observable is `resources.hardDeadlineSeconds`, which is the configured
 * wall clock plus the grace period - the runner does not echo the budget back
 * under its own name, so the assertion is written against what it does report. */
test('a budget passed to createSympyRunner is the budget used and reported', async (t) => {
  if (skip) return t.skip(skip);
  const widened = 123;
  assert.notEqual(widened, DEFAULT_BUDGET.wallClockSeconds,
    'the override must differ from the default, or this test proves nothing');

  const claim = { latex: 'x**2 >= 0', sympy: 'x**2 >= 0', domain: 'REAL',
                  freeVariables: ['x'], role: 'ASSERTED_IDENTITY' };

  const overridden = await createSympyRunner(VENV, { wallClockSeconds: widened })(claim);
  assert.equal(overridden.resources.hardDeadlineSeconds, widened + DEFAULT_BUDGET.graceSeconds,
    'the configured wall clock must be the deadline actually armed, not the default');

  // And a runner given no options still gets the shipped default, so this is an
  // override rather than a change to the budget PCS ships.
  const plain = await createSympyRunner(VENV)(claim);
  assert.equal(plain.resources.hardDeadlineSeconds,
    DEFAULT_BUDGET.wallClockSeconds + DEFAULT_BUDGET.graceSeconds);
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

test('the launchers this file created are removed', () => {
  cleanupLaunchers();
  assert.ok(true, 'nothing is asserted about the worker here; this is the teardown');
});

test('every handler that catches everything lets a refused allocation through first', () => {
  let seen = 0;
  for (const file of ['sympy_check.py', 'counterexample_search.py', 'domain_analysis.py', 'semantic_fidelity.py']) {
    const lines = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8').split('\n');
    for (const [i, line] of lines.entries()) {
      const indent = /^(\s*)except(?: Exception\b.*| BaseException\b.*|\s*):/.exec(line)?.[1];
      if (indent === undefined || /^\s*except (?!Exception|BaseException)/.test(line)) continue;
      seen += 1;
      const before = lines.slice(0, i).findLast((l) => l.startsWith(indent) && /^(except|try)\b/.test(l.slice(indent.length)));
      assert.match(before ?? '', /\bexcept .*MemoryError/, `${file}:${i + 1} turns a MemoryError into an ordinary failure`);
    }
  }
  assert.ok(seen >= 30, `${seen} handlers were looked at`);
});

/* ---- a counterexample must lie where the claim was made ------------------
 * Found 2026-12-24 while checking a step of a published paper: the claim was
 * stated for positive reals and PCS refuted it at n = -8. The scan offered
 * the same integers whatever the declared domain was, and nothing after it
 * asked whether the point belonged there. A correct claim came back FALSE. */

test('a claim is never refuted by a point outside its declared domain', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // True for every x > 0, false at x = -8.
  const text = 'x/(1+x)**3 <= 1/(1+x)**2';
  for (const domain of ['POSITIVE_REAL', 'NATURAL']) {
    const r = await checkWithSympy(claim(text, domain), { runner });
    assert.notEqual(r.status, CHECK_STATUS.FALSE_WITH_WITNESS, `${domain}: ${JSON.stringify(r.witness)}`);
  }
  // Still refuted where it is false: the check became stricter, not blinder.
  const everywhere = await checkWithSympy(claim('x**3 >= x**2 - x', 'REAL'), { runner });
  assert.equal(everywhere.status, CHECK_STATUS.FALSE_WITH_WITNESS);
});

test('a false claim on a positive domain is refuted by a point of that domain', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  for (const [text, domain] of [['x**3 < 0', 'POSITIVE_REAL'], ['Eq(x**2+1, 0)', 'POSITIVE_REAL'],
    ['Eq(x, x+1)', 'NATURAL'], ['Eq(x**2, x)', 'NATURAL']]) {
    const r = await checkWithSympy(claim(text, domain), { runner });
    assert.equal(r.status, CHECK_STATUS.FALSE_WITH_WITNESS, text);
    assert.ok(Number(r.witness.x) > 0, `${text} on ${domain}: ${r.witness.x}`);
  }
});

test('a declared assumption binds the counterexample too', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  const text = 'x**3 >= x**2 - x';
  const r = await checkWithSympy({ ...claim(text), assumptions: { nonnegative: true } }, { runner });
  assert.notEqual(r.status, CHECK_STATUS.FALSE_WITH_WITNESS, JSON.stringify(r.witness));
  const offered = await refuteWithWitness({ ...claim(text), assumptions: { nonnegative: true } }, { x: '-8' }, { runner });
  assert.equal(offered.status, 'WITNESS_OUTSIDE_DOMAIN');
  // 1/x is undefined at 0, and x = 0 is exactly what `nonzero` removed.
  const removed = await checkWithSympy({ ...claim('Eq(x/x, 1)'), assumptions: { nonzero: true } }, { runner });
  assert.notEqual(removed.status, 'UNDEFINED_IN_STATED_DOMAIN');
});

test('an assumption the engine cannot apply is refused, not dropped', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  for (const assumptions of [{ x: 'positive' }, { x: { positive: true } }, ['x is positive'], { wobbly: true }]) {
    const r = await checkWithSympy({ ...claim('Eq(sqrt(x**2), x)'), assumptions }, { runner });
    assert.equal(r.status, CHECK_STATUS.CONTRACT_REFUSED, JSON.stringify(assumptions));
    assert.match(r.detail, /assumption/i);
  }
});

test('a claim in two variables gets an answer, not a crash', { skip }, async () => {
  const runner = createSympyRunner(VENV);
  // True for all x, y > 0. The old scan stepped outside the domain, came back
  // with an exact rational it could not write down, and the run died.
  const r = await checkWithSympy({ ...claim('x*y/(1+x)**3 <= y/(1+x)**2', 'POSITIVE_REAL'), freeVariables: ['x', 'y'] }, { runner });
  assert.doesNotMatch(String(r.detail), /Traceback/);
  assert.equal(r.status, CHECK_STATUS.UNDECIDED);
  assert.equal(r.basis, 'SOLVER_NOT_APPLICABLE');
});
