/* Does each repair of the cross-platform closure have a test that notices when
 * it is taken away?
 *
 *   MVL_PYTHON=... node cross-platform-01/run-mutations.mjs [no-browser]
 *
 * Each repair is undone alone, in a private copy, and the tests written for it
 * are run. Some repairs only matter where the kernel holds a memory limit, or
 * only where it refuses one, so the list says where a mutation can be seen, and
 * elsewhere it is NOT_APPLICABLE. The two platforms together must catch all of
 * them. A mutation whose text is not found exactly once fails the round. A run
 * without a result is repeated once and never counted as caught.
 */
import { spawn } from 'node:child_process';
import { constants, cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url));
const OBSERVATORY = fileURLToPath(new URL('../../../', import.meta.url));
const MV = 'experimental/mathematical-verification';
const only = (pattern, file) => ['--test', `--test-name-pattern=${pattern}`, file];
const SEARCH = 'counterexample-search.test.mjs';
const T = {
  limits: only('memory|refused allocation|in-process|limit already|accepted but|somebody else|its own words|real process|lets a refused', SEARCH),
  report: ['--test', 'report-attack.test.mjs', 'report-evidence.test.mjs'],
  records: ['--test', 'records.test.mjs'],
  lean: only('CROSS-08', 'lean-integration.test.mjs'),
  layout: only('scrollbar that takes room|NEGATIVE CONTROL: what really', 'browser-e2e.test.mjs'),
  dies: only('a browser that dies', 'browser-e2e.test.mjs'),
};
const B = 'execution_budget.py'; const S = 'sympy-runner.mjs'; const X = 'execution-record.mjs'; const R = 'verification-report.mjs';
const LINUX = 'linux';
const MUTATIONS = [
  // [what is undone, tests, file, from, to, where it can be seen]
  ['a limit the kernel accepted counts as working', 'limits', B, 'self.verified[name] = possible_without and not can_map(self.memory_bytes)', 'self.verified[name] = True'],
  ['accepted is reported as enforced', 'limits', B, 'any(self.verified.values())', 'any(v is True for v in self.applied.values())'],
  ['the test for a limit is not repeated after setting it', 'limits', B, 'possible_without and not can_map(self.memory_bytes)', 'possible_without and False', LINUX],
  ['a limit already set by the machine is raised', 'limits', B, 'for n in (self.memory_bytes, soft, hard)', 'for n in (self.memory_bytes,)'],
  ['the limits are tried and never put in force', 'limits', B, '        for which in self._previous_limits:\n            self._set_limit(which)\n', '', LINUX],
  ['one analysis step swallows a refused allocation', 'limits', 'domain_analysis.py', '    except MemoryError:  # not an answer: see execution_budget.py\n        raise\n', '', null, 1],
  ['another one does', 'limits', 'semantic_fidelity.py', '    except MemoryError:  # not an answer: see execution_budget.py\n        raise\n', '', null, 1],
  ['a refused allocation becomes UNDECIDED', 'limits', 'sympy_check.py', ['except (execution_budget.BudgetExhausted, MemoryError) as ended', '    except MemoryError:\n        budget = armed[0]'], ['except execution_budget.BudgetExhausted as ended', '    except ZeroDivisionError:\n        budget = armed[0]']],
  ['a hard limit is claimed everywhere', 'limits', S, 'memoryHardLimit: verified,', 'memoryHardLimit: true,', 'darwin'],
  ['a hard limit is denied everywhere, as before', 'limits', S, 'memoryHardLimit: verified,', 'memoryHardLimit: false,'],
  ['a spike between samples is said to be caught', 'limits', S, 'memorySpikeBetweenSamplesGuaranteedCaught: false', 'memorySpikeBetweenSamplesGuaranteedCaught: verified'],
  ['accepted and refused share a word', 'limits', S, "accepted ? 'ACCEPTED_NOT_VERIFIED' : 'REFUSED_BY_PLATFORM'", "'REFUSED_BY_PLATFORM'"],
  ['memory is read in the wrong unit', 'limits', S, 'Number(kib) * 1024 : null', 'Number(kib) : null', LINUX],
  ['compressed memory is not counted, as before', 'limits', S, '          compare(held.bytes);\n', ''],
  ['what RSS misses is not said', 'limits', S, 'and only RSS could be read, so more may have been held than was seen.', 'and only RSS could be read.'],
  ['a child ended by somebody else is not said to be', 'limits', S, 'child.on(\'close\', (_code, signal) => {', 'child.on(\'close\', (_code) => { const signal = null;'],

  ['freezing stops at what is frozen already, as before', 'report', X, '!seen.has(value)', '!seen.has(value) && !Object.isFrozen(value)'],
  ['a record made elsewhere is not marked', 'report', R, 'row.recordProblems = executionRecordProblems(execution);', 'row.recordProblems = [];'],
  ['a line break is let through', 'report', R, "replace(/\\s*[\\r\\n\\u2028\\u2029\\u0085\\v\\f]+\\s*/g, ' ')", "replace(/\\u0000/g, ' ')"],
  ['a name can write in the report’s own style', 'report', R, "inert(s).replace(/`/g, '\\\\`')", 'inert(s)'],
  ['a name can open a comment', 'report', R, ".replace(/<(?=[A-Za-z/!?])/g, '\\\\<')", ''],
  ['a note can be a heading', 'report', R, "inert(s).replace(/^\\s*(?=[#>]|```|~~~)/, '\\\\')", 'inert(s)'],
  ['a command can close its block', 'report', R, "const fence = ticks(reproducible.map((item) => String(item.reproduceWith)).join('\\n'), 3);", "const fence = '```';"],

  ['the science is upgraded', 'records', 'PCS-MVL-CURRENT-STATUS.md', 'SCIENTIFIC_CAPABILITY               = PARTIALLY_DEMONSTRATED', 'SCIENTIFIC_CAPABILITY               = DEMONSTRATED'],
  ['a historical record loses its date', 'records', 'PCS-MVL-V2-U5-FREEZE-01.md', '> **Record of 2026-12-22.**', '> Statuses.'],
  ['the cause of the first failure is stated as fact again', 'records', 'PCS-MVL-V2-PRODUCTION-ACCEPTANCE-01.md', 'What was not recorded: the bytes that browser received.', ''],
  ['a guess is called a declaration again', 'records', 'CHANGELOG.md', 'guessed from nearby words, not declared by anyone;', 'declared;'],
  ['the false axiom returns to the library', 'lean', '../../lean/cap04/Cap04/ClassB.lean', 'namespace Cap04.ClassB\n', 'namespace Cap04.ClassB\naxiom two_eq_one_if_claimed : (2 : Nat) = 1\n'],
  ['the library imports the control', 'lean', '../../lean/cap04/Cap04.lean', 'import Cap04.ClassB', 'import Cap04.ClassB\nimport controls.ClaimedAxiom'],
  ['a theorem is left out of the audit', 'lean', '../../lean/cap04/controls/Audit.lean', '#print axioms Cap04.ClassC.f40_is_composite\n', ''],

  ['the page is wider than the room beside a scrollbar', 'layout', 'mvl.css', null, '\nmain { box-sizing: border-box; min-width: 1272px; }\n'],
  ['a browser that dies is waited for', 'dies', 'test-support/chrome.mjs', ["  child.once('exit', (code, signal) => died(signal ?? `exit code ${code}`));\n", "  socket.onclose = () => died('its connection closed');\n"], ['', '']],
];

const run = (args, cwd) => new Promise((resolve) => {
  const env = { ...process.env }; delete env.MVL_BASE_URL;
  const child = spawn(process.execPath, args, { cwd, env, detached: true });
  let late = false;
  const timer = setTimeout(() => { late = true; process.kill(-child.pid, 'SIGKILL'); }, 90_000);
  let out = ''; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => { clearTimeout(timer); resolve({ code, out, late }); });
});
/** `nth` picks one of several identical places; without it there must be one. */
function change(text, from, to, nth) {
  if (from === null) return text + to;
  for (const [i, part] of [from].flat().entries()) {
    const pieces = text.split(part);
    if (nth ? pieces.length <= nth : pieces.length !== 2) return null;
    text = pieces.slice(0, nth ?? 1).join(part) + [to].flat()[i] + pieces.slice(nth ?? 1).join(part);
  }
  return text;
}
async function trial([label, tests, file, from, to, , nth]) {
  const tmp = mkdtempSync(join(tmpdir(), 'pcs-mvl-xp-'));
  try {
    for (const part of [MV, 'experimental/pcs-4d-layered-viewer', 'lean']) cpSync(join(OBSERVATORY, part), join(tmp, 'PCS_OBSERVATORY', part), { recursive: true, mode: constants.COPYFILE_FICLONE, filter: (p) => !/\/(\.lake|__pycache__)(\/|$)/.test(p) });
    const layer = join(tmp, 'PCS_OBSERVATORY', MV);
    if (file) {
      const changed = change(readFileSync(join(layer, file), 'utf8'), from, to, nth);
      if (changed === null) return { label, verdict: 'NOT_APPLIED', failing: [] };
      writeFileSync(join(layer, file), changed);
    }
    const { code, out, late } = await run(T[tests], layer);
    const ran = Number(out.match(/^ℹ tests (\d+)/m)?.[1] ?? 0);
    const skipped = Number(out.match(/^ℹ skipped (\d+)/m)?.[1] ?? 0);
    const waited = tests === 'dies' && late; // here, waiting is the defect
    if (!waited && (late || !ran || skipped || /BROWSER_DID_NOT_START|BROWSER_EXITED|NO_DEVTOOLS_SOCKET/.test(out))) return { label, verdict: 'NO_RESULT', failing: [], out };
    const failing = [...new Set([...out.matchAll(/^ *✖ (.+?) \([\d.]+ms\)/gm)].map((m) => m[1]))].filter((n) => !/^the public page/.test(n));
    return { label, verdict: code === 0 ? 'SURVIVED' : 'CAUGHT', failing: waited ? ['the run had to be stopped after 90 s'] : failing, ran, out };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const browser = process.argv[2] !== 'no-browser';
const NEEDS_BROWSER = new Set(['layout', 'dies']);
const here = (m) => (browser || !NEEDS_BROWSER.has(m[1])) && (!m[5] || m[5] === process.platform);
const controls = Object.keys(T).filter((t) => browser || !NEEDS_BROWSER.has(t)).map((t) => [`control: ${t}, nothing undone`, t, null]);
const jobs = [...controls, ...MUTATIONS.filter(here)];
const rows = new Map(); const queue = [...jobs];
console.log(`${process.platform} ${process.arch}, Node ${process.version}`);
await Promise.all([1, 2].map(async () => {
  while (queue.length) {
    const job = queue.shift();
    let row = await trial(job);
    if (row.verdict === 'NO_RESULT') { console.log(`no result, run again: ${row.label}`); row = await trial(job); }
    rows.set(job, row);
  }
}));
let bad = 0;
for (const c of controls) { const r = rows.get(c); if (r.verdict !== 'SURVIVED') { bad += 1; console.log(r.out?.slice(-2500)); } console.log(`${r.verdict === 'SURVIVED' ? 'passes' : r.verdict}   ${c[0]}: ${r.ran} tests`); }
console.log('');
let caught = 0;
for (const m of MUTATIONS) {
  const r = rows.get(m);
  if (!r) { console.log(`NOT_APPLICABLE ${m[0]}  (${m[5] ? `seen on ${m[5]} only` : 'no browser asked for'})`); continue; }
  if (r.verdict === 'CAUGHT' && r.failing.length) caught += 1; else bad += 1;
  console.log(`${r.verdict.padEnd(14)} ${r.label}${r.failing.length ? `  <- ${r.failing[0].slice(0, 80)}${r.failing.length > 1 ? ` (+${r.failing.length - 1})` : ''}` : ''}`);
}
console.log(`\n${caught} of ${MUTATIONS.filter(here).length} applicable here caught, ${MUTATIONS.length} in all`);
process.exitCode = bad ? 1 : 0;
