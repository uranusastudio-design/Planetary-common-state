/* CROSS-01 to CROSS-05: does each repair have a test that would miss it?
 *
 *   node cross-review-01/run-mutations.mjs
 *
 * `before` puts the files of 8757ad60 back under the new tests, which must
 * fail. Then each repair is undone alone, in a private copy. A mutation whose
 * text is not found exactly once is NOT_APPLIED and fails the round. A trial
 * whose browser died or which ran out of time says nothing about the tests: it
 * is NO_RESULT, is run once more, and is never counted as caught.
 */
import { spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = fileURLToPath(new URL('../', import.meta.url));
const EXPERIMENTAL = dirname(HERE.replace(/\/$/, ''));
const OBSERVATORY = 'PCS_OBSERVATORY/experimental';
const R = 'verification-report.mjs'; const P = 'mvl.mjs';
const page = (pattern) => ['--test', `--test-name-pattern=${pattern}`, 'browser-e2e.test.mjs'];
const BUILT = 'a report is built and exported';
const TESTS = {
  [R]: ['--test', 'report-evidence.test.mjs'],
  [P]: page(`CROSS-0|${BUILT}`),
  // A mutation of the page is given only the test written for it.
  '03': page('CROSS-03'), '04': page(BUILT), '05': page('CROSS-05'),
};

const MUTATIONS = [
  ['01 a binding from the caller is no longer refused', R, 'if (binding !== undefined) {', 'if (false) {'],
  ['01 nothing computed counts as bound', R, 'binding: BINDING.NO_EXECUTION_RECORD, reasons', 'binding: BINDING.BOUND, reasons'],
  ['01 an unbacked item beside a real one is not noticed', R, 'entry.binding.binding !== BINDING.BOUND', 'entry.binding.binding === BINDING.NOT_BOUND'],
  ['02 the caller’s evidence is used', R, 'row.evidence = raw?.evidence ?? null;', 'row.evidence = evidence ?? raw?.evidence ?? null;'],
  ['02 the caller’s certification is used', R, 'row.certification = raw?.witnessLegitimacy ?? null;', 'row.certification = certification ?? raw?.witnessLegitimacy ?? null;'],
  ['02 a replacement is dropped without a word', R, 'supplied != null && resultText(supplied) !== resultText(row[field])', 'false'],
  ['02 an empty replacement slips past', R, 'supplied != null &&', 'supplied &&'],
  ['02 only the evidence is compared', R, 'Object.entries({ evidence, certification })', 'Object.entries({ evidence })'],
  ['   the status may be chosen again', R, 'if (status !== undefined && status !== row.status)', 'if (false)'],
  ['   an item is read twice', R, 'const row = { check, status, execution', 'const row = { check, status: item?.status, execution'],
  ['   any inherited name is a status', R, 'Object.hasOwn(ROW_MEANING, item.status)', '(item.status in ROW_MEANING)'],
  ['04 a value is said to settle something', R, 'Any claim. No statement was tested here, so nothing passed and nothing failed.', 'That the claim holds elsewhere.'],
  ['04 the page says NUMERICAL_PASS again', P, 'status: VALUE_COMPUTED,', "status: 'NUMERICAL_PASS',"],
  ['03 computing leaves the old report current', P, '  outdateReport();\n}\n\nfunction buildCurrentReport', '}\n\nfunction buildCurrentReport'],
  ['03 a refused computation leaves it current', P, '  outdateReport();\n}\n\nfunction buildCurrentReport', '  if (lastCompute) outdateReport();\n}\n\nfunction buildCurrentReport'],
  ['03 it is marked when computing starts, not when it ends', P, ["  outdateReport();\n}\n\nfunction buildCurrentReport", "  out.textContent = '';\n  out.hidden = false;\n  const source"], ["}\n\nfunction buildCurrentReport", "  out.textContent = '';\n  out.hidden = false;\n  outdateReport();\n  const source"]],
  ['03 importing leaves it current', P, '  renderImport(result);\n  outdateReport();', '  renderImport(result);'],
  ['03 the downloads stay on', P, "  showReport(null);\n  $('report-stale')", "  $('report-stale')"],
  ['03 one download stays on', P, "$('dl-md').disabled = !report;", "$('dl-md').disabled = false;"],
  ['03 nothing is said', P, "$('report-stale').hidden = false;", ''],
  ['03 the notice outlives the rebuild', P, "$('report-stale').hidden = true;", ''],
  ['05 the file is cut again', P, "setImport(whole ? importSource(text) : heldForLength(text.slice(0, 4096), file.size));", 'setImport(importSource(text.slice(0, MAX_FILE_CHARACTERS)));'],
  ['05 a file of exactly the limit is refused', P, 'text.length <= MAX_FILE_CHARACTERS', 'text.length < MAX_FILE_CHARACTERS'],
  ['05 bytes are taken for characters', P, 'file.size > 3 * (MAX_FILE_CHARACTERS + 1)', 'file.size > MAX_FILE_CHARACTERS'],
  ['05 the beginning is left in the box', P, "whole ? text : ''", 'whole ? text : text.slice(0, 4096)'],
  ['05 the size shown is of the part', P, 'heldForLength(text.slice(0, 4096), file.size)', 'heldForLength(text.slice(0, 4096), 4096)'],
  ['05 the report does not mention it', P, "${lastImport.tooLong ? ', not imported: file too long' : ''}", ''],
];

const run = (args, cwd) => new Promise((resolve) => {
  const env = { ...process.env, MVL_PYTHON: '' };
  delete env.MVL_BASE_URL; // set but empty, it is taken for a site
  const child = spawn(process.execPath, args, { cwd, env, detached: true });
  let late = false; // the whole group, or a waiting test process outlives its runner
  const timer = setTimeout(() => { late = true; process.kill(-child.pid, 'SIGKILL'); }, 60_000);
  let out = ''; child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => { clearTimeout(timer); resolve({ code, out, late }); });
});

async function trial(label, test, change) {
  const tmp = mkdtempSync(join(tmpdir(), 'pcs-mvl-cross-'));
  try {
    const layer = join(tmp, OBSERVATORY, 'mathematical-verification');
    cpSync(HERE, layer, { recursive: true, filter: (p) => !/\/(papers|raw|experiments|__pycache__)(\/|$)/.test(p.slice(HERE.length - 1)) || p.length < HERE.length });
    cpSync(join(EXPERIMENTAL, 'pcs-4d-layered-viewer/geometric-evolution'), join(tmp, OBSERVATORY, 'pcs-4d-layered-viewer/geometric-evolution'), { recursive: true });
    const applied = change((file) => readFileSync(join(layer, file), 'utf8'), (file, text) => writeFileSync(join(layer, file), text));
    if (applied === false) return { label, verdict: 'NOT_APPLIED', failing: [] };
    const { code, out, late } = await run(TESTS[test], layer);
    if (late || /BROWSER_DID_NOT_START|BROWSER_EXITED|NO_DEVTOOLS_SOCKET/.test(out)) return { label, verdict: 'NO_RESULT', failing: [], out };
    const failing = [...new Set([...out.matchAll(/^ *✖ (.+?) \([\d.]+ms\)/gm)].map((m) => m[1]))].filter((n) => !/^the public page/.test(n));
    // A run that executed nothing also exits 0. It must not pass for a control.
    const ran = Number(out.match(/^ℹ tests (\d+)/m)?.[1] ?? 0);
    return { label, verdict: code === 0 && ran > 0 ? 'SURVIVED' : 'CAUGHT', failing, ran, out };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}

const before = (file) => readFileSync(new URL(`./raw/before/${file}.before`, import.meta.url), 'utf8');
// The old module had no VALUE_COMPUTED to import; the name is added so that the
// tests load and fail one by one for their own reasons.
const oldReport = `${before(R)}\nexport const VALUE_COMPUTED = 'VALUE_COMPUTED';\n`;
const jobs = [
  ...[R, P].map((test) => () => trial(`control: ${test} unchanged`, test, () => {})),
  () => trial(`before: ${R} of 8757ad60`, R, (_, write) => write(R, oldReport)),
  () => trial(`before: the page of 8757ad60`, P, (_, write) => { write(R, oldReport); write(P, before(P)); write('index.html', before('index.html')); }),
  ...MUTATIONS.map(([label, file, from, to]) => () => trial(label, file === P ? label.slice(0, 2) : file, (read, write) => {
    let source = read(file);
    for (const [i, text] of [from].flat().entries()) {
      if (source.split(text).length !== 2) return false;
      source = source.replace(text, () => [to].flat()[i]);
    }
    write(file, source); return true;
  })),
];
// Two at a time that need a browser and two that do not: four browsers at once
// exhausted an 8 GB machine, and one died while starting.
const rows = new Array(jobs.length);
const needsBrowser = (i) => i === 1 || i === 3 || (i > 3 && MUTATIONS[i - 4][1] === P);
const queues = [[], []];
jobs.forEach((_, i) => queues[needsBrowser(i) ? 1 : 0].push(i));
await Promise.all([queues[0], queues[0], queues[1], queues[1]].map(async (queue) => {
  while (queue.length) {
    const i = queue.shift();
    rows[i] = await jobs[i]();
    if (rows[i].verdict === 'NO_RESULT') { console.log(`no result, run again: ${rows[i].label}`); rows[i] = await jobs[i](); }
  }
}));

const [controlR, controlP, ...rest] = rows;
for (const c of [controlR, controlP]) {
  if (c.verdict !== 'SURVIVED') { console.log(c.out?.slice(-3000)); throw new Error(`CONTROL_FAILED: ${c.label}`); }
  console.log(`control     ${c.label.slice(9)}: ${c.ran} tests pass`);
}
for (const r of rest.slice(0, 2)) { console.log(`\n${r.label}: ${r.failing.length} fail`); for (const name of r.failing) console.log(`  ✖ ${name}`); }
console.log('');
const mutants = rest.slice(2);
for (const r of mutants) console.log(`${r.verdict.padEnd(11)} ${r.label}${r.failing.length ? `  <- ${r.failing[0].slice(0, 80)}${r.failing.length > 1 ? ` (+${r.failing.length - 1})` : ''}` : ''}`);
const caught = mutants.filter((r) => r.verdict === 'CAUGHT' && r.failing.length).length;
console.log(`\n${caught} of ${MUTATIONS.length} caught`);
process.exitCode = caught === MUTATIONS.length && rest.slice(0, 2).every((r) => r.failing.length) ? 0 : 1;
