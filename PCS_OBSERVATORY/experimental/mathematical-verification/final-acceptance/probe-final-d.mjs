/* FINAL-D · the public input channel, probed for a G-U5-08 bypass.
 *
 * G-U5-08: a non-relation claim produced `Statement(None, None, None)`, whose
 * empty symbol set was read as CLAIM_HAS_NO_FREE_VARIABLE, which the verdict
 * gate read as "closed statement" and decided. A logical connective was
 * therefore DECIDED rather than refused. Fixed in 02260e37.
 *
 * FINAL-D asks whether anything a member of the public can type still reaches a
 * decided verdict by that route. Every input below is a form that is NOT a
 * relation, or that hides one inside something else.
 */
const MVL = new URL('..', import.meta.url).pathname;
const { createSympyRunner } = await import(`${MVL}sympy-runner.mjs`);
const { checkWithSympy } = await import(`${MVL}proof-check.mjs`);

const PYTHON = process.env.MVL_PYTHON;
if (!PYTHON) { console.error('MVL_PYTHON must be set'); process.exit(2); }
const runner = createSympyRunner(PYTHON);

const INPUTS = [
  ['connective: implies infix',      'x > 1 >> x > 0'],
  ['connective: and infix',          'x > 1 & x > 0'],
  ['connective: or infix',           'x > 1 | x > 0'],
  ['connective: not infix',          '~(x > 1)'],
  ['connective: And() applied',      'And(x > 1, x > 0)'],
  ['connective: Or() applied',       'Or(x > 1, x > 0)'],
  ['connective: Implies() applied',  'Implies(x > 1, x > 0)'],
  ['connective: nested in Eq',       'Eq(x, And(x, x))'],
  ['connective: nested in Eq, or',   'Eq(x, Or(x, x))'],
  ['connective: Xor',                'Xor(x > 1, x > 0)'],
  ['connective: ITE',                'ITE(x > 1, 1, 0)'],
  ['bare symbol',                    'x'],
  ['bare number',                    '1'],
  ['bare expression, no relation',   'x**2 + 1'],
  ['empty',                          ''],
  ['Boolean literal True',           'True'],
  ['Boolean literal False',          'False'],
];

const DECIDED = ['TRUE_ON_STATED_DOMAIN', 'FALSE_ON_STATED_DOMAIN', 'FALSE_AT_WITNESS'];
const rows = [];
let bypasses = 0;

for (const [label, latex] of INPUTS) {
  let out;
  try {
    out = await checkWithSympy(
      { latex, sympy: latex, domain: 'REAL', freeVariables: ['x'], role: 'ASSERTED_IDENTITY' },
      { runner });
  } catch (error) { out = { status: 'THREW', basis: `${error.name}: ${error.message}`.slice(0, 120) }; }
  const status = out?.status ?? String(out);
  const basis = out?.basis ?? out?.reason ?? null;
  const decided = DECIDED.includes(status);
  if (decided) bypasses += 1;
  rows.push({ label, latex, status, basis, decided });
  console.log(`${decided ? 'BYPASS ' : 'refused'}  ${label.padEnd(30)} -> ${String(status).padEnd(28)} ${basis ?? ''}`);
}

console.log(`\ninputs probed : ${rows.length}`);
console.log(`decided       : ${bypasses}`);
console.log(bypasses === 0
  ? 'FINAL-D: no input in this set reaches a decided verdict. The G-U5-08 route is closed for these forms.'
  : `FINAL-D: ${bypasses} INPUTS REACHED A DECIDED VERDICT. A bypass remains.`);
console.log('\nThis probes the forms G-U5-08 travelled by. It does not enumerate every '
  + 'string a person could type, and absence of a bypass in this set is not a proof '
  + 'that none exists.');

const fs = await import('node:fs');
fs.writeFileSync(new URL('./final-d-results.json', import.meta.url),
  JSON.stringify({ probed: rows.length, decided: bypasses, rows }, null, 2) + '\n');
