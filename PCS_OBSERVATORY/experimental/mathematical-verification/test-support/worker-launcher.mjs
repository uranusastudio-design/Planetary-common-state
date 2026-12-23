/* PCS-MVL · Launchers that put a controllable worker behind the real runner.
 *
 * `createSympyRunner(pythonPath, options)` spawns `pythonPath` with
 * `['-I', sympy_check.py]`. That first parameter is the whole injection
 * point: a launcher script passed as `pythonPath` receives the runner's argv,
 * ignores it, and `exec`s the venv interpreter on `budget-worker.py` with a
 * mode of the test's choosing.
 *
 * `exec` is load-bearing. It replaces the shell's image without forking, so
 * the pid the parent is sampling, deadlining and checking for residue is the
 * pid of the worker itself. A launcher that spawned a child instead would
 * leave the parent measuring a shell that does nothing, and the residual-
 * process assertion would be measuring the wrong process.
 *
 * Nothing in the engine is modified or monkey-patched to make this work, and
 * the launcher is not on any production path: the only caller is a test.
 */
import { mkdtempSync, writeFileSync, chmodSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const WORKER = fileURLToPath(new URL('./budget-worker.py', import.meta.url));

const made = [];

/**
 * A path usable as `pythonPath`, which runs the worker in `mode`.
 *
 * @param {string} python   the venv interpreter
 * @param {string} mode     overrun | complete | ignore-deadline | allocate |
 *                          need-more | killed-from-outside
 * @param {number} seconds  duration the mode should last
 * @param {number} mib      resident megabytes, for `allocate` and `need-more`
 */
export function launcherFor(python, mode, seconds = 0, mib = 0) {
  const dir = mkdtempSync(join(tmpdir(), 'pcs-mvl-worker-'));
  made.push(dir);
  const path = join(dir, 'launcher.sh');
  // "$@" is deliberately dropped: the runner's own ['-I', SCRIPT] names the
  // production worker, and this launcher is standing in for it.
  writeFileSync(path, [
    '#!/bin/sh',
    `exec ${JSON.stringify(python)} -I ${JSON.stringify(WORKER)} ${mode} ${seconds} ${mib}`,
    '',
  ].join('\n'));
  chmodSync(path, 0o755);
  return path;
}

/** Remove every launcher this module created. Safe to call more than once. */
export function cleanupLaunchers() {
  while (made.length) rmSync(made.pop(), { recursive: true, force: true });
}
