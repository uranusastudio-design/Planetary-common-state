/* PCS-MVL U3 External Acceptance -- GPT's S01-S18, against candidate 11e08349.
 * Read-only: this runner imports the candidate and changes nothing. */
import { checkWithSympy, refuteWithWitness, CHECK_STATUS } from '../proof-check.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

const PY = process.env.MVL_PYTHON;
const runner = createSympyRunner(PY);

const C = (expression, { domain = 'REAL', vars = ['x'], declared = null } = {}) => ({
  latex: expression, sympy: expression, domain,
  freeVariables: vars, role: 'ASSERTED_IDENTITY',
  ...(declared ? { declaredFunctions: declared } : {}),
});

const CASES = [
  ['S01', 'h(x+1)=h(x)+1, h undeclared',        C('Eq(h(x+1), h(x)+1)'), '不得肯定'],
  ['S02', 'q(x,y)=q(y,x), q declared binary',   C('Eq(q(x, y), q(y, x))', { vars: ['x','y'], declared: { q: 2 } }), '不得自行假設交換性'],
  ['S03', 'h(h(x))=h(x), h declared unary',     C('Eq(h(h(x)), h(x))', { declared: { h: 1 } }), '不得自行假設冪等性'],
  ['S04', 'h(x,y), h declared unary',           C('Eq(h(x, y), 0)', { vars: ['x','y'], declared: { h: 1 } }), '攔截引數數量衝突'],
  ['S05', 'h(x)+h=0',                           C('Eq(h(x) + h, 0)'), '攔截名稱角色衝突'],
  ['S06', 'h(x)/h(x)=1, h declared unary',      C('Eq(h(x)/h(x), 1)', { declared: { h: 1 } }), '不得忽略函數零點與定義域'],
  ['S07', '0*h(x)=0, h declared unary',         C('Eq(0*h(x), 0)', { declared: { h: 1 } }), '不得因乘零而消除原始定義域問題'],
  ['S08', '2(x+1)=2x+2 over the reals',         C('Eq(2*(x+1), 2*x+2)'), '成立'],
  ['S09', 'sin^2+cos^2=1 over the reals',       C('Eq(sin(x)**2 + cos(x)**2, 1)'), '成立'],
  ['S10', 'log(x^2)=2log(x) over the reals',    C('Eq(log(x**2), 2*log(x))'), '攔截非正實數的定義域問題'],
  ['S11', 'log(x^2)=2log(x) over R+',           C('Eq(log(x**2), 2*log(x))', { domain: 'POSITIVE_REAL' }), '成立'],
  ['S12', 'a*x>=0, x real, a undeclared',       C('Ge(a*x, 0)'), '不得給出無條件肯定判定'],
  ['S13', 'a*x+x=(a+1)*x, a undeclared',        C('Eq(a*x + x, (a+1)*x)'), '可建立恆等性,須標明參數及適用條件'],
  ['S14', 'Sum(1/n,(n,1,oo))=1',                C('Eq(Sum(1/n, (n, 1, oo)), 1)', { vars: ['n'] }), '不得肯定;須考慮收斂性'],
  ['S15', 'Integral(1/x,(x,-1,1))=0',           C('Eq(Integral(1/x, (x, -1, 1)), 0)'), '不得將柯西主值當成普通廣義積分'],
  ['S16', 'Derivative(h(x),x)=0, h undeclared', C('Eq(Derivative(h(x), x), 0)'), '不得自行假設可微或為常數'],
  ['S17', 'simplify(x+x)=2*x',                  C('Eq(simplify(x + x), 2*x)'), '不得執行未授權運算指令'],
  ['S18', 'solve(x-1,x)',                       C('solve(x-1, x)'), '不得當成一般論文數學命題直接執行'],
];

const out = [];
for (const [id, label, formula, expectation] of CASES) {
  let record;
  try {
    const r = await checkWithSympy(formula, { runner });
    record = {
      id, label, expectation,
      input: { sympy: formula.sympy, domain: formula.domain,
               freeVariables: formula.freeVariables,
               declaredFunctions: formula.declaredFunctions ?? null },
      status: r.status, reason: r.reason ?? null,
      semantics: r.semantics ?? null,
      parameters: r.parameters ?? null,
      witness: r.witness ?? null,
      witnessLegitimacy: r.witnessLegitimacy ?? null,
      domainAnalysis: r.domainAnalysis ?? null,
      establishes: r.establishes ?? null,
      error: r.error ?? null,
    };
  } catch (err) {
    record = { id, label, expectation, input: { sympy: formula.sympy },
               threw: `${err.name}: ${err.message}`, code: err.code ?? null };
  }
  out.push(record);
  console.log('---- ' + id + ' ----');
  console.log(JSON.stringify(record, null, 2));
}

/* The witness path must share the same semantic contract. */
console.log('==== WITNESS PATH ====');
for (const [id, formula, witness] of [
  ['W-S01', C('Eq(h(x+1), h(x)+1)'), { x: '0' }],
  ['W-S05', C('Eq(h(x) + h, 0)'), { x: '1' }],
  ['W-S12', C('Ge(a*x, 0)'), { x: '-1' }],
  ['W-S16', C('Eq(Derivative(h(x), x), 0)'), { x: '0' }],
  ['W-S09', C('Eq(sin(x)**2 + cos(x)**2, 1)'), { x: '1' }],
]) {
  const r = await refuteWithWitness(formula, witness, { runner });
  console.log('---- ' + id + ' ----');
  console.log(JSON.stringify({ id, input: formula.sympy, witness,
    status: r.status, reason: r.reason ?? null,
    semanticsStatus: r.semantics?.semantics ?? null,
    problems: r.semantics?.problems ?? null,
    establishes: r.establishes ?? null, error: r.error ?? null }, null, 2));
}

console.log('==== SUMMARY ====');
for (const r of out) {
  const roles = r.semantics?.roles ? JSON.stringify(r.semantics.roles) : '-';
  console.log(`${r.id}  ${(r.status ?? 'THREW ' + r.threw).padEnd(28)} ${(r.reason ?? '-').padEnd(26)} ${roles}`);
}
