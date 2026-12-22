const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { checkWithSympy, refuteWithWitness } = await import(`${MVL}/proof-check.mjs`);
const { createSympyRunner } = await import(`${MVL}/sympy-runner.mjs`);
const { extractFormulas } = await import(`${MVL}/formulas.mjs`);
const runner = createSympyRunner('/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python');

/* 1. The extraction -> check pipeline, run end to end with no human step. */
console.log('=== PCS_AUTOMATED: extract from LaTeX, then check, with nobody intervening ===');
const tex = String.raw`\begin{equation}\label{eq:p} (x+1)^2 = x^2 + 2x + 1 \end{equation}`;
const extracted = extractFormulas(tex)[0];
const auto = await checkWithSympy(extracted, { runner });
console.log(`  extracted domain = ${extracted.domain}, freeVariables = ${JSON.stringify(extracted.freeVariables ?? null)}`);
console.log(`  -> ${auto.status}: ${auto.reason ?? ''}`);

/* 2. The same checks with a human supplying domain and variables. */
console.log('\n=== PCS_TOOL_ASSISTED: a human supplies the domain and the variables ===');
const F = (sympy, domain, vars = ['x'], role = 'ASSERTED_IDENTITY', relation = 'Eq') =>
  ({ sympy, domain, freeVariables: vars, role, relation });
const cases = [
  ['TRUE  algebraic identity',   F('Eq((x+1)**2, x**2 + 2*x + 1)', 'REAL'),             'hold'],
  ['FALSE algebraic identity',   F('Eq((x+1)**2, x**2 + 1)', 'REAL'),                   'refute'],
  ['TRUE  on a sub-domain',      F('Eq(sqrt(x**2), x)', 'POSITIVE_REAL'),               'hold'],
  ['FALSE on stated domain',     F('Eq(sqrt(x**2), x)', 'REAL'),                        'refute'],
  ['TRUE  trig identity',        F('Eq(sin(x)**2 + cos(x)**2, 1)', 'REAL'),             'hold'],
  ['FALSE sign slip',            F('Eq(sin(2*x), 2*sin(x)*cos(x) + 1)', 'REAL'),        'refute'],
  ['HIDDEN division by zero',    F('Eq((x**2 - 1)/(x - 1), x + 1)', 'REAL'),            'x=1 undefined'],
  ['FALSE inequality',           F('x**2 >= x', 'REAL', ['x'], 'ASSERTED_INEQUALITY', 'Ge'), 'refute'],
  ['TRUE  inequality',           F('x**2 + 1 >= 2*x', 'REAL', ['x'], 'ASSERTED_INEQUALITY', 'Ge'), 'hold'],
  ['infinite series',            F('Eq(Sum(1/n**2, (n, 1, oo)), pi**2/6)', 'REAL', ['n']), 'hold or undecided'],
];
const results = [];
for (const [name, formula, expect] of cases) {
  let r;
  try { r = await checkWithSympy(formula, { runner }); }
  catch (e) { r = { status: `THREW:${e.code ?? e.name}`, reason: e.message?.slice(0,100) }; }
  results.push({ name, sympy: formula.sympy, domain: formula.domain, expect, status: r.status,
    detail: r.witness ?? r.sides ?? r.reason ?? r.detail ?? null });
  console.log(`  ${String(r.status).padEnd(22)} ${name.padEnd(26)} ${expect}`);
  if (r.witness || r.sides) console.log(`      ${JSON.stringify(r.witness ?? r.sides)}`);
}
console.log('\n=== witness refutation: an exact point settles what the solver left open ===');
for (const [f, w] of [[F('Eq(sqrt(x**2), x)', 'REAL'), { x: -1 }], [F('Eq((x**2-1)/(x-1), x+1)', 'REAL'), { x: 1 }]]) {
  const r = await refuteWithWitness(f, w, { runner });
  console.log(`  ${String(r.status).padEnd(22)} ${f.sympy} at ${JSON.stringify(w)} sides=${JSON.stringify(r.sides ?? null)}`);
  results.push({ name: 'witness', sympy: f.sympy, witness: w, status: r.status, detail: r.sides ?? null });
}
const fs = await import('node:fs');
fs.writeFileSync('cap02-results.json', JSON.stringify({ automated: { extracted, result: auto }, assisted: results }, null, 2));
