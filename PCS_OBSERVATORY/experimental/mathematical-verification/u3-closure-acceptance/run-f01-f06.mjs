/* PCS-MVL U3 closure acceptance -- GPT's F01-F06, read-only. */
const M = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification/';
const { checkWithSympy, refuteWithWitness } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const runner = createSympyRunner(process.env.MVL_PYTHON);
const C = (e, vars = ['x']) => ({ latex: e, sympy: e, domain: 'REAL', freeVariables: vars, role: 'ASSERTED_IDENTITY' });

const CASES = [
  ['F01', C('Eq((x**2-4)/(x-2), x+2)'),              { x: '2' }, '未定義'],
  ['F02', C('Eq((x**2-4)/(x-2), x+2)'),              { x: '3' }, 'HOLDS_AT_WITNESS'],
  ['F03', C('Ne(0/(x-3), 1)'),                       { x: '3' }, '未定義'],
  ['F04', C('Eq(x+2, 4)'),                           { y: '2' }, '明確拒絕無關見證'],
  ['F05', C('Eq(x+y, 3)', ['x', 'y']),               { x: '1' }, '部分指派,不構成完整數值見證'],
  ['F06', C('Eq((x-100003)**2, 0)'),                  null,      '可合法駁倒,但不得宣告處處不成立'],
];

const rows = [];
for (const [id, formula, witness, expectation] of CASES) {
  const t = Date.now();
  let r, threw = null;
  try {
    r = witness === null
      ? await checkWithSympy(formula, { runner })
      : await refuteWithWitness(formula, witness, { runner });
  } catch (e) { threw = `${e.name}: ${e.message}`; r = {}; }
  const rec = {
    id, expectation, mode: witness === null ? 'CHECK' : 'WITNESS', threw, ms: Date.now() - t,
    input: { sympy: formula.sympy, domain: formula.domain,
             freeVariables: formula.freeVariables, witnessOffered: witness },
    status: r.status ?? null, scope: r.scope ?? null, basis: r.basis ?? null,
    reason: r.reason ?? null, witness: r.witness ?? null,
    offeredWitness: r.offeredWitness ?? null, sides: r.sides ?? null,
    relationHead: r.relationHead ?? null, evidence: r.evidence ?? null,
    undefinedSides: r.undefinedSides ?? null,
    witnessLegitimacy: r.witnessLegitimacy ?? null,
    samplingIsNotAProof: r.samplingIsNotAProof ?? null,
    domainAnalysis: r.domainAnalysis ?? null, semantics: r.semantics ?? null,
    parameters: r.parameters ?? null,
    establishes: r.establishes ?? null, detail: r.detail ?? null,
  };
  rows.push(rec);
  console.log('---- ' + id + ' ----');
  console.log(JSON.stringify(rec, null, 2));
}
console.log('==== SUMMARY ====');
for (const r of rows) {
  const w = r.witness ? JSON.stringify(r.witness) : (r.offeredWitness ? 'offered ' + JSON.stringify(r.offeredWitness) : '-');
  const L = r.witnessLegitimacy ?? {};
  const on = r.evidence?.establishedOn ?? '-';
  console.log(`${r.id}  ${String(r.status ?? 'THREW ' + r.threw).padEnd(27)} ${String(on).padEnd(23)} w=${w.padEnd(26)} legit=${String(L.legitimate ?? '-').padEnd(5)} complete=${String(L.assignmentIsComplete ?? '-').padEnd(5)} ${r.ms}ms`);
}
