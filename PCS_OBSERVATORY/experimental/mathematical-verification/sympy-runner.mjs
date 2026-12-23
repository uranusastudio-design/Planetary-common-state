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
 *   MEMORY. From out here the ceiling is enforced by sampling the child's RSS
 *   and killing it, on every platform. Whether the kernel also holds a limit
 *   inside the child depends on the platform: Linux accepts one, macOS refuses
 *   one this small (see execution_budget.py, corrected 2026-12-24). The child
 *   tests its own limits and reports them, and the result repeats what this
 *   run's child found, never what was once measured on somebody's machine.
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
import { spawn, execFile, execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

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
 *  between two samples. That gap is reported, because a limit that is weaker
 *  than it looks is exactly the kind of thing a later reader must not have to
 *  rediscover.
 *
 *  `childBudget` is the budget report of the child of THIS run, or null when it
 *  was killed before it could write one. `memoryHardLimit` is true only when
 *  that child saw the kernel refuse memory at the ceiling. It then covers the
 *  budgeted analysis and nothing before it, which is why a spike is still not
 *  guaranteed to be caught over the whole run. `measures` names what was read
 *  in this run and compared with the ceiling. */
export function memoryEnforcement(sampleIntervalMs, childBudget = null, measures = []) {
  const accepted = Object.values(childBudget?.inProcessLimits ?? {}).includes(true);
  const inProcessMemoryLimit = !childBudget?.inProcessLimits ? 'NOT_REPORTED'
    : childBudget.memoryEnforcedInProcess === true ? 'VERIFIED_IN_FORCE'
      : accepted ? 'ACCEPTED_NOT_VERIFIED' : 'REFUSED_BY_PLATFORM';
  const verified = inProcessMemoryLimit === 'VERIFIED_IN_FORCE';
  return {
    memoryEnforcement: 'PARENT_RSS_SAMPLING_THEN_KILL',
    memorySampleIntervalMs: sampleIntervalMs,
    memoryMeasures: [...measures],
    inProcessMemoryLimit,
    memoryHardLimit: verified,
    memoryHardLimitScope: verified ? 'CHILD_ADDRESS_SPACE_DURING_BUDGETED_ANALYSIS' : null,
    memorySpikeBetweenSamplesGuaranteedCaught: false,
    memoryEnforcementNote:
      'peakRssBytes is the highest value SAMPLED, not the highest value reached. '
      + `A spike that rises and falls inside one ${sampleIntervalMs} ms interval is not `
      + `seen and not caught. ${measureNote(measures)} ${IN_PROCESS_NOTE[inProcessMemoryLimit]} `
      + 'Treat the sampling as monitoring with termination, never as a guaranteed ceiling.',
  };
}

const measureNote = (measures) => {
  const held = measures.find((m) => m !== 'RSS');
  const missing = 'RSS leaves out memory that the system has compressed or swapped out';
  if (held) return `${missing}, so all that the process held (${held}) was compared with the ceiling too.`;
  return measures.length ? `${missing}, and only RSS could be read, so more may have been held than was seen.`
    : 'No sample was taken in this run.';
};

const IN_PROCESS_NOTE = Object.freeze({
  VERIFIED_IN_FORCE: 'In this run the kernel also held a limit inside the child, and was seen to '
    + 'refuse memory at the ceiling. It counts address space, not resident memory, and covers the '
    + 'budgeted analysis only: interpreter start, imports and parsing had the sampling alone.',
  ACCEPTED_NOT_VERIFIED: 'The platform accepted a limit inside the child, but it was not seen to '
    + 'refuse anything, so no in-process hard limit is claimed.',
  REFUSED_BY_PLATFORM: 'No in-process hard limit is in force: this platform refused the one asked for.',
  NOT_REPORTED: 'No in-process hard limit is claimed: the child ended without reporting on one.',
});

/** What a process holds in all, in bytes, with the name of the measure; null if
 *  it cannot be read.
 *
 *  RSS is only what is in memory at the moment. On 2026-12-24 a Mac short of
 *  memory showed an RSS of 9 to 88 MiB for a process holding 530 MiB: the rest
 *  had been compressed. The ceiling was not enforced just when it was needed.
 *  macOS counts those pages in the `footprint`, Linux lists the swapped ones. */
export async function readHeld(pid) {
  try {
    if (process.platform === 'linux') {
      const swap = readFileSync(`/proc/${pid}/status`, 'utf8').match(/^VmSwap:\s+(\d+) kB$/m)?.[1];
      const rss = readRss(pid);
      return swap && rss !== null ? { bytes: rss + Number(swap) * 1024, measure: 'RSS_PLUS_SWAP' } : null;
    }
    if (process.platform === 'darwin') {
      const { stdout } = await promisify(execFile)('/usr/bin/footprint', ['--noCategories', '-f', 'bytes', '-p', String(pid)], { timeout: 5000 });
      const bytes = stdout.match(/^\s*phys_footprint: (\d+) B$/m)?.[1];
      return bytes ? { bytes: Number(bytes), measure: 'PHYS_FOOTPRINT' } : null;
    }
  } catch { /* the process is gone, or the tool is missing */ }
  return null;
}

/** Resident set size of a process in bytes, or null if it cannot be read. */
export function readRss(pid) {
  // Linux: the kernel says it directly. A small container may have no `ps`, or
  // one without `-p`, and the sampler would then watch nothing without a word.
  if (process.platform === 'linux') {
    try {
      const kib = readFileSync(`/proc/${pid}/status`, 'utf8').match(/^VmRSS:\s+(\d+) kB$/m)?.[1];
      return kib ? Number(kib) * 1024 : null;
    } catch {
      return null;
    }
  }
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

export function createSympyRunner(pythonPath, options = {}, { rss: rssOf = readRss, held: heldOf = readHeld } = {}) {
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
      let peakHeld = 0;
      const measures = new Set();
      const samples = { attempted: 0, taken: 0 };
      let settled = false;
      let killedBy = null;

      const compare = (bytes) => {
        // A child that has ended by itself was not ended by the ceiling.
        if (bytes <= budget.memoryBytes || child.exitCode !== null || child.signalCode !== null) return;
        killedBy = 'MEMORY';
        child.kill('SIGKILL');
      };
      let asking = false;
      const sampler = setInterval(() => {
        samples.attempted += 1;
        const rss = rssOf(child.pid);
        if (rss !== null) {
          samples.taken += 1;
          measures.add('RSS');
          if (rss > peakRss) peakRss = rss;
          compare(rss);
        }
        // Asked apart, because on macOS the answer takes a while and must not
        // hold up the next look at RSS or the deadline.
        if (asking) return;
        asking = true;
        heldOf(child.pid).then((held) => {
          asking = false;
          if (!held || settled) return;
          measures.add(held.measure);
          if (held.bytes > peakHeld) peakHeld = held.bytes;
          compare(held.bytes);
        });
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
            peakHeldBytes: peakHeld,
            // Attempts with nothing taken mean that nobody watched the memory.
            memorySamples: samples,
            memoryBytesAllowed: budget.memoryBytes,
            hardDeadlineSeconds: budget.wallClockSeconds + budget.graceSeconds,
            killedBy,
            // Proof, not assertion: the pid is checked after the child is
            // gone, so a surviving process would show up here.
            residualProcess: isAlive(child.pid),
            ...memoryEnforcement(budget.memorySampleMs, value.budget, [...measures]),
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
      child.on('close', (_code, signal) => {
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
          finish({
            status: 'UNDECIDED',
            detail: signal
              // On Linux the kernel itself may do this when memory runs out.
              ? `the child was ended by ${signal}, which this runner did not send, and wrote no answer`
              : (err || out).slice(0, 300) || 'no output',
          });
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
