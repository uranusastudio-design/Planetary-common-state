const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { checkWithSympy, refuteWithWitness } = await import(`${MVL}/proof-check.mjs`);
const { createSympyRunner } = await import(`${MVL}/sympy-runner.mjs`);
const runner = createSympyRunner('/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python');

/* Each case: what it is, and what a correct checker must answer. */
const cases = [
  ['TRUE  algebraic identity',      '(x+1)**2 = x**2 + 2*x + 1',            'REAL',          'should hold'],
  ['FALSE algebraic identity',      '(x+1)**2 = x**2 + 1',                  'REAL',          'should be refuted'],
  ['TRUE  only on a sub-domain',    'sqrt(x**2) = x',                       'POSITIVE_REAL', 'should hold'],
  ['FALSE on the stated domain',    'sqrt(x**2) = x',                       'REAL',          'should be refuted (x=-1)'],
  ['TRUE  trig identity',           'sin(x)**2 + cos(x)**2 = 1',            'REAL',          'should hold'],
  ['FALSE sign slip',               'sin(2*x) = 2*sin(x)*cos(x) + 1',       'REAL',          'should be refuted'],
  ['DIVISION BY ZERO hidden',       '(x**2 - 1)/(x - 1) = x + 1',           'REAL',          'false at x=1: undefined lhs'],
  ['FALSE inequality',              'x**2 >= x',                            'REAL',          'false for 0<x<1'],
  ['TRUE  inequality',              'x**2 + 1 >= 2*x',                      'REAL',          'should hold (AM-GM)'],
  ['NOT a closed form',             'Sum(1/n**2, (n, 1, oo)) = pi**2/6',    'REAL',          'true; may be UNDECIDED'],
];

const results = [];
for (const [name, formula, domain, expectation] of cases) {
  let r;
  try { r = await checkWithSympy(formula, { domain, runner }); }
  catch (e) { r = { status: `THREW:${e.code ?? e.name}`, message: e.message?.slice(0,120) }; }
  results.push({ name, formula, domain, expectation, status: r.status, detail: r.witness ?? r.sides ?? r.note ?? null });
  console.log(`${String(r.status).padEnd(24)} ${name.padEnd(28)} ${formula}`);
}
console.log('\n--- witness refutation, the same claim settled by an exact point ---');
for (const [f, w, d] of [['sqrt(x**2) = x', {x: -1}, 'REAL'], ['(x**2-1)/(x-1) = x+1', {x: 1}, 'REAL']]) {
  const r = await refuteWithWitness(f, w, { runner });
  console.log(`  ${String(r.status).padEnd(24)} ${f}  at ${JSON.stringify(w)}  sides=${JSON.stringify(r.sides ?? null)}`);
}
import('node:fs').then(fs => fs.writeFileSync('cap02-results.json', JSON.stringify(results, null, 2)));
