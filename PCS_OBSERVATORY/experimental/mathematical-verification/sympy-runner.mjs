/* Runs sympy_check.py. Separated from proof-check.mjs so the contract can be
 * tested without a Python install, and so the page never loads it: this is a
 * repository-side tool, not part of the browser laboratory. */
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('./sympy_check.py', import.meta.url));

export function createSympyRunner(pythonPath) {
  return (payload) =>
    new Promise((resolve) => {
      // -I isolates the interpreter: no site packages from the working
      // directory, so a stray sympy.py next to a downloaded paper cannot run.
      const child = spawn(pythonPath, ['-I', SCRIPT], { stdio: ['pipe', 'pipe', 'pipe'] });
      let out = '';
      let err = '';
      child.stdout.on('data', (d) => { out += d; });
      child.stderr.on('data', (d) => { err += d; });
      child.on('error', (e) => resolve({ status: 'BACKEND_NOT_AVAILABLE', detail: e.message }));
      child.on('close', () => {
        try {
          resolve(JSON.parse(out));
        } catch {
          resolve({ status: 'UNDECIDED', detail: (err || out).slice(0, 300) || 'no output' });
        }
      });
      child.stdin.end(JSON.stringify(payload));
    });
}
