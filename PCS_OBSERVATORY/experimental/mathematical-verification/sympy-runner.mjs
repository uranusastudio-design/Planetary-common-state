/* Runs sympy_check.py. Separated from proof-check.mjs so the contract can be
 * tested without a Python install, and so the page never loads it: this is a
 * repository-side tool, not part of the browser laboratory.
 *
 * U2 — the resource ceiling, and which half of it lives here.
 *
 * `solveset` over the reals on a negated relation is not bounded. The child
 * carries its own wall clock and ends itself cleanly when it runs out, which
 * is the good path: a clean BUDGET_EXHAUSTED with the stage it died in.
 *
 * This file holds the half the child cannot do.
 *
 *   MEMORY. Measured on darwin 2026-12-20: RLIMIT_AS and RLIMIT_DATA cannot
 *   be set at all ("current limit exceeds maximum limit"), and a 512 MiB
 *   allocation succeeds under a 256 MiB cap. RLIMIT_CPU sets without error
 *   and then never fires. So the memory ceiling is enforced from out here,
 *   by sampling the child's RSS and killing it. There is no in-process
 *   fallback to hide behind, and the result says which mechanism acted.
 *
 *   THE BACKSTOP. A child that is wedged below the Python level — stuck in a
 *   C extension, or with its signal handler never reached — will not honour
 *   its own timer. The hard deadline here is deliberately later than the
 *   child's own, so the clean path wins when it can, and SIGKILL follows
 *   when it cannot.
 *
 *   NO RESIDUE. Every exit path clears the timers and the sampler, and the
 *   promise settles exactly once. A killed check that leaves a Python
 *   process behind would quietly compete for the machine with every check
 *   after it.
 *
 * Exhaustion is never a mathematical answer. BUDGET_EXHAUSTED means the run
 * stopped, not that the claim holds and not that it fails.
 */
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./sympy_check.py', import.meta.url));

/** The defaults a caller gets without asking. Small on purpose: a check that
 *  needs longer is a deliberate research run, not something a test suite
 *  should wander into. */
export const DEFAULT_BUDGET = Object.freeze({
  wallClockSeconds: 20,
  memoryBytes: 1024 * 1024 * 1024,
  /** How much later than the child's own clock the hard kill lands. */
  graceSeconds: 5,
  /** How often the child's RSS is sampled. */
  memorySampleMs: 250,
});

/** What the memory ceiling actually is, stated in the machine-readable result
 *  rather than left to a comment a report can paraphrase away.
 *
 *  GPT's ruling of 2026-12-20: sampling RSS every `memorySampleMs` is
 *  monitoring followed by termination. It is NOT an operating-system hard
 *  limit, and it cannot guarantee that the child stayed under the ceiling
 *  between two samples. The in-process rlimits that WOULD be a hard limit are
 *  refused by darwin (see execution_budget.py). So the limit is accepted as
 *  it is and its gap is reported, because a limit that is weaker than it looks
 *  is exactly the kind of thing a later reader must not have to rediscover. */
export function memoryEnforcement(sampleIntervalMs) {
  return {
    memoryEnforcement: 'PARENT_RSS_SAMPLING_THEN_KILL',
    memorySampleIntervalMs: sampleIntervalMs,
    memoryHardLimit: false,
    memorySpikeBetweenSamplesGuaranteedCaught: false,
    memoryEnforcementNote:
      'peakRssBytes is the highest value SAMPLED, not the highest value reached. '
      + `A spike that rises and falls inside one ${sampleIntervalMs} ms interval is not `
      + 'seen and not caught. No in-process hard limit is in force: RLIMIT_AS and '
      + 'RLIMIT_DATA are refused on this platform and RLIMIT_CPU never fires. '
      + 'Treat this as monitoring with termination, never as a guaranteed ceiling.',
  };
}

/** Resident set size of a process in bytes, or null if it cannot be read. */
export function readRss(pid) {
  try {
    const out = execFileSync('ps', ['-o', 'rss=', '-p', String(pid)], {
      encoding: 'utf8', timeout: 2000,
    }).trim();
    if (!out) return null;
    const kib = Number.parseInt(out, 10);
    return Number.isFinite(kib) ? kib * 1024 : null;
  } catch {
    // The process ended between the spawn and the sample. Not an error.
    return null;
  }
}

/** Whether a pid is still alive. Used to prove no residue was left. */
export function isAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function createSympyRunner(pythonPath, options = {}) {
  const budget = { ...DEFAULT_BUDGET, ...options };
  return (payload) =>
    new Promise((resolve) => {
      // -I isolates the interpreter: no site packages from the working
      // directory, so a stray sympy.py next to a downloaded paper cannot run.
      const child = spawn(pythonPath, ['-I', SCRIPT], { stdio: ['pipe', 'pipe', 'pipe'] });
      const startedAt = Date.now();
      let out = '';
      let err = '';
      let peakRss = 0;
      let settled = false;
      let killedBy = null;

      const sampler = setInterval(() => {
        const rss = readRss(child.pid);
        if (rss === null) return;
        if (rss > peakRss) peakRss = rss;
        if (rss > budget.memoryBytes) {
          killedBy = 'MEMORY';
          child.kill('SIGKILL');
        }
      }, budget.memorySampleMs);

      const deadline = setTimeout(() => {
        killedBy = 'WALL_CLOCK_HARD';
        child.kill('SIGKILL');
      }, (budget.wallClockSeconds + budget.graceSeconds) * 1000);

      const finish = (value) => {
        if (settled) return;
        settled = true;
        clearInterval(sampler);
        clearTimeout(deadline);
        resolve({
          ...value,
          resources: {
            wallClockMs: Date.now() - startedAt,
            peakRssBytes: peakRss,
            memoryBytesAllowed: budget.memoryBytes,
            hardDeadlineSeconds: budget.wallClockSeconds + budget.graceSeconds,
            killedBy,
            // Proof, not assertion: the pid is checked after the child is
            // gone, so a surviving process would show up here.
            residualProcess: isAlive(child.pid),
            ...memoryEnforcement(budget.memorySampleMs),
            // The child's own clock starts only once the interpreter is up
            // and sympy is imported. wallClockMs above covers the whole
            // process; the mathematics gets the smaller of the two.
            wallClockScope: 'TOTAL_PROCESS_INCLUDING_INTERPRETER_START_AND_IMPORT',
          },
        });
      };

      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', (e) => finish({ status: 'BACKEND_NOT_AVAILABLE', detail: e.message }));
      child.on('close', () => {
        if (killedBy) {
          // The child was killed, so it wrote no verdict. Saying anything
          // mathematical here would be inventing it.
          finish({
            status: 'BUDGET_EXHAUSTED',
            reason: killedBy,
            stage: 'unknown: the child was killed before it could report one',
            detail: killedBy === 'MEMORY'
              ? `the child exceeded the ${budget.memoryBytes}-byte memory ceiling and was killed`
              : `the child passed the hard deadline of ${budget.wallClockSeconds + budget.graceSeconds}s and was killed`,
            establishes: 'nothing. The run stopped before reaching a conclusion. This is not '
              + 'evidence that the claim holds and not evidence that it fails.',
          });
          return;
        }
        try {
          finish(JSON.parse(out));
        } catch {
          finish({ status: 'UNDECIDED', detail: (err || out).slice(0, 300) || 'no output' });
        }
      });

      child.stdin.end(JSON.stringify({
        ...payload,
        budget: {
          wallClockSeconds: budget.wallClockSeconds,
          memoryBytes: budget.memoryBytes,
        },
      }));
    });
}
