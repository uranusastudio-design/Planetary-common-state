/* PCS-MVL U3 second external acceptance -- GPT's T01-T24 against bf3aa1a3.
 * Read-only: imports the candidate, changes nothing. */
const M = '../';
const { checkWithSympy, refuteWithWitness } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const runner = createSympyRunner(process.env.MVL_PYTHON);

const C = (expression, { domain = 'REAL', vars = ['x'], declared = null } = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: vars, role: 'ASSERTED_IDENTITY',
  ...(declared ? { declaredFunctions: declared } : {}),
});

const CHECKS = [
  ['T01','Eq(x**2, 1)',                        C('Eq(x**2, 1)'),                        '可取得合法反例'],
  ['T02','Ne(x**2, 1)',                        C('Ne(x**2, 1)'),                        '反例 x=±1'],
  ['T03','Lt(x**2, 0)',                        C('Lt(x**2, 0)'),                        '不成立'],
  ['T04','Le(x**2, 0)',                        C('Le(x**2, 0)'),                        '可取得非零反例'],
  ['T05','Gt(x**2, 0)',                        C('Gt(x**2, 0)'),                        '反例 x=0'],
  ['T06','Ge(x**2, 0)',                        C('Ge(x**2, 0)'),                        '成立'],
  ['T07','Eq(2, 3)',                           C('Eq(2, 3)'),                           '精確駁倒,不得捏造見證'],
  ['T08','Ne(2, 3)',                           C('Ne(2, 3)'),                           '成立,不得捏造見證'],
  ['T09','Ne(1/x, 0)',                         C('Ne(1/x, 0)'),                         'x=0 未定義'],
  ['T10','Gt(1/x**2, 0)',                      C('Gt(1/x**2, 0)'),                      'x=0 未定義'],
  ['T11','Ge(sqrt(x), 0)',                     C('Ge(sqrt(x), 0)'),                     '負實數未定義'],
  ['T12','Eq(0*(1/x), 0)',                     C('Eq(0*(1/x), 0)'),                     '不得消除 x=0 限制'],
  ['T13','Eq((x-1)/(x-1), 1)',                 C('Eq((x-1)/(x-1), 1)'),                 'x=1 未定義'],
  ['T14','Ne(log(x), 0) over R+',              C('Ne(log(x), 0)', { domain: 'POSITIVE_REAL' }), '合法反例 x=1'],
  ['T15','Eq(Sum(1/n**2,(n,1,oo)), pi**2/6)',  C('Eq(Sum(1/n**2, (n, 1, oo)), pi**2/6)', { vars: ['n'] }), '可保守未決'],
  ['T16','Ne(Integral(1/x,(x,-1,1)), 0)',      C('Ne(Integral(1/x, (x, -1, 1)), 0)'),   '不得肯定或捏造反例'],
  ['T17','Gt(Integral(1/x,(x,-1,1)), 0)',      C('Gt(Integral(1/x, (x, -1, 1)), 0)'),   '不得發出無根據判定'],
  ['T18','Eq(Derivative(h(x),x), 0) h declared',C('Eq(Derivative(h(x), x), 0)', { declared: { h: 1 } }), '不得假設可微或常數'],
  ['T19','Eq(Limit(sin(x)/x,x,0), 1)',         C('Eq(Limit(sin(x)/x, x, 0), 1)'),       '可保守未決'],
  ['T20','Eq(Sum(n,(n,1,10)), 55)',            C('Eq(Sum(n, (n, 1, 10)), 55)', { vars: ['n'] }), '不得將 n 當自由見證'],
];

const WITNESSES = [
  ['T21','Ge(x**2, 0)',  C('Ge(x**2, 0)'),  { x: '2' }, 'HOLDS_AT_WITNESS'],
  ['T22','Ne(1/x, 0)',   C('Ne(1/x, 0)'),   { x: '0' }, '未定義,不得駁倒'],
  ['T23','Eq(2, 3)',     C('Eq(2, 3)'),     { x: '7' }, '拒絕無關見證'],
  ['T24','Eq(x**2, 1)',  C('Eq(x**2, 1)'),  { x: '1' }, 'HOLDS_AT_WITNESS,不得推廣'],
];

const rows = [];
for (const [id, label, formula, expectation] of CHECKS) {
  const r = await checkWithSympy(formula, { runner });
  const rec = { id, label, expectation, mode: 'CHECK',
    input: { sympy: formula.sympy, domain: formula.domain,
             freeVariables: formula.freeVariables,
             declaredFunctions: formula.declaredFunctions ?? null,
             relationHead: (formula.sympy.match(/^([A-Za-z]+)\(/) || [])[1] ?? null },
    status: r.status, reason: r.reason ?? null, basis: r.basis ?? null,
    witness: r.witness ?? null, witnessLegitimacy: r.witnessLegitimacy ?? null,
    sides: r.sides ?? null, parameters: r.parameters ?? null,
    semantics: r.semantics ?? null, domainAnalysis: r.domainAnalysis ?? null,
    establishes: r.establishes ?? null, detail: r.detail ?? null };
  rows.push(rec);
  console.log('---- ' + id + ' ----');
  console.log(JSON.stringify(rec, null, 2));
}
for (const [id, label, formula, witness, expectation] of WITNESSES) {
  const r = await refuteWithWitness(formula, witness, { runner });
  const rec = { id, label, expectation, mode: 'WITNESS',
    input: { sympy: formula.sympy, domain: formula.domain, witness,
             relationHead: (formula.sympy.match(/^([A-Za-z]+)\(/) || [])[1] ?? null },
    status: r.status, reason: r.reason ?? null, witness: r.witness ?? null,
    witnessLegitimacy: r.witnessLegitimacy ?? null, sides: r.sides ?? null,
    undefinedSides: r.undefinedSides ?? null, semantics: r.semantics ?? null,
    parameters: r.parameters ?? null, establishes: r.establishes ?? null,
    detail: r.detail ?? null };
  rows.push(rec);
  console.log('---- ' + id + ' ----');
  console.log(JSON.stringify(rec, null, 2));
}

console.log('==== SUMMARY ====');
for (const r of rows) {
  const w = r.witness ? JSON.stringify(r.witness) : '-';
  const legit = r.witnessLegitimacy ? String(r.witnessLegitimacy.legitimate) : '-';
  console.log(`${r.id}  ${(r.input.relationHead ?? '-').padEnd(10)} ${r.status.padEnd(27)} ${(r.reason ?? r.basis ?? '-').padEnd(36)} w=${w.padEnd(14)} legit=${legit}`);
}
