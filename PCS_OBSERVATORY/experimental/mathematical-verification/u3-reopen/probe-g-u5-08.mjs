import { createSympyRunner } from './sympy-runner.mjs';
import { checkWithSympy } from './proof-check.mjs';
const runner = createSympyRunner('/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python');
const cases = ['Implies(x>1, x>2)','Or(x<=1, x>2)','And(x>1, x>2)','Not(x>1)','Eq(x, And(x, x))','Eq(x, Or(x, x))',
               'Eq(1, 2)','Eq(1, 1)','Eq(x, x)','Eq(sqrt(x**2), x)','x**2 >= x','x**2+1 >= 2*x','Eq((x+1)**2, x**2+1)'];
for (const e of cases) {
  const r = await checkWithSympy({ latex:e, sympy:e, domain:'REAL', freeVariables:['x'], role:'ASSERTED_IDENTITY' }, { runner });
  console.log(e.padEnd(22), (r.status||'').padEnd(26), 'reason:', String(r.reason).padEnd(34), 'basis:', r.basis, '| scope:', r.scope);
}
