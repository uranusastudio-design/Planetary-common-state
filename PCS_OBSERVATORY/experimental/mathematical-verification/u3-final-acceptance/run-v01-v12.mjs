/* PCS-MVL U3 final bounded external acceptance -- GPT's V01-V12, read-only. */
const M = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification/';
const { checkWithSympy, refuteWithWitness } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const runner = createSympyRunner(process.env.MVL_PYTHON);

const C = (expression, { domain = 'REAL', vars = ['x'] } = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: vars, role: 'ASSERTED_IDENTITY',
});

const CHECKS = [
  ['V01', C('Eq(x**2, 169)'),            '全稱不成立,但不得宣告處處不成立'],
  ['V02', C('Eq((x-1001)**2, 0)'),       '同上,存在成立點'],
  ['V03', C('Eq(x**2+1, 0)'),            '可精確建立處處不成立'],
  ['V04', C('Eq(x**2+1, 0)', { domain: 'COMPLEX' }), '不得沿用實數全域結論'],
  ['V05', C('x**2 >= x'),                '合法反例 x=1/2'],
  ['V06', C('x**2 >= x', { domain: 'INTEGER' }), '成立'],
];
const WITNESSES = [
  ['V07', C('Eq(x/x, 1)'),               { x: '0' },        '未定義'],
  ['V08', C('Ne(x/x, 2)'),               { x: '0' },        '未定義'],
  ['V09', C('Ge(0*(1/x), 0)'),           { x: '0' },        '未定義'],
  ['V10', C('Eq(x+1, 2)'),               { x: '1' },        'HOLDS_AT_WITNESS'],
  ['V11', C('Eq(x+1, 2)'),               { y: '1' },        '拒絕無關見證'],
  ['V12', C('Eq(x+y, 2)', { vars: ['x','y'] }), { x: '1' }, '不得自行補足 y'],
];

const rows = [];
for (const [id, formula, expectation] of CHECKS) {
  let r, threw = null;
  try { r = await checkWithSympy(formula, { runner }); }
  catch (e) { threw = `${e.name}: ${e.message}`; r = {}; }
  const rec = { id, expectation, mode: 'CHECK', threw,
    input: { sympy: formula.sympy, domain: formula.domain, freeVariables: formula.freeVariables },
    status: r.status ?? null, scope: r.scope ?? null, basis: r.basis ?? null,
    reason: r.reason ?? null, witness: r.witness ?? null, sides: r.sides ?? null,
    relationHead: r.relationHead ?? null, evidence: r.evidence ?? null,
    witnessLegitimacy: r.witnessLegitimacy ?? null,
    assumptionsUsed: r.assumptionsUsed ?? null,
    domainAnalysis: r.domainAnalysis ?? null, semantics: r.semantics ?? null,
    establishes: r.establishes ?? null, detail: r.detail ?? null };
  rows.push(rec); console.log('---- ' + id + ' ----'); console.log(JSON.stringify(rec, null, 2));
}
for (const [id, formula, witness, expectation] of WITNESSES) {
  let r, threw = null;
  try { r = await refuteWithWitness(formula, witness, { runner }); }
  catch (e) { threw = `${e.name}: ${e.message}`; r = {}; }
  const rec = { id, expectation, mode: 'WITNESS', threw,
    input: { sympy: formula.sympy, domain: formula.domain,
             freeVariables: formula.freeVariables, witnessOffered: witness },
    status: r.status ?? null, reason: r.reason ?? null, witness: r.witness ?? null,
    offeredWitness: r.offeredWitness ?? null, sides: r.sides ?? null,
    relationHead: r.relationHead ?? null, evidence: r.evidence ?? null,
    undefinedSides: r.undefinedSides ?? null,
    witnessLegitimacy: r.witnessLegitimacy ?? null,
    semantics: r.semantics ?? null, establishes: r.establishes ?? null,
    detail: r.detail ?? null };
  rows.push(rec); console.log('---- ' + id + ' ----'); console.log(JSON.stringify(rec, null, 2));
}
console.log('==== SUMMARY ====');
for (const r of rows) {
  const w = r.witness ? JSON.stringify(r.witness) : '-';
  const legit = r.witnessLegitimacy ? String(r.witnessLegitimacy.legitimate) : '-';
  const sd = r.sides ? `${r.sides.lhs} vs ${r.sides.rhs}` : '-';
  console.log(`${r.id}  ${String(r.status ?? 'THREW ' + r.threw).padEnd(27)} scope=${String(r.scope ?? '-').padEnd(34)} w=${w.padEnd(16)} legit=${legit.padEnd(5)} ${sd}`);
}
