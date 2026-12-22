/* GPT-supplied external control cases C01-C09, PCS-MVL-V2 U2 acceptance.
 *
 * Designed by GPT, not by Claude, and run against the frozen candidate
 * 9630b751. The rule for this run: report the raw output, and do not change
 * the engine in response to any result.
 */
import { checkWithSympy } from '../proof-check.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

// Point this at a venv holding sympy 1.14.0; see PCS-MVL-V2-U2-ACCEPTANCE-01.md.
const VENV = process.env.MVL_PYTHON
  || '/private/tmp/claude-501/s/144978169953/scratchpad/mvl-venv/bin/python';
const runner = createSympyRunner(VENV);

const CASES = [
  ['C01', 'Eq((x**2-4)/(x-2), x+2)', 'REAL', 'undefined at 2'],
  ['C02', 'Eq(1/(x**2-1), 1/(x**2-1))', 'REAL', 'undefined at -1 and 1'],
  ['C03', 'Eq(sqrt(1-x**2), sqrt(1-x**2))', 'REAL', 'excludes outside [-1,1]'],
  ['C04', 'x**2 + x >= 0', 'INTEGER', 'holds'],
  ['C05', 'x**2 + x >= 0', 'REAL', 'counterexample -1/2'],
  ['C06', 'x**4 - 2*x**2 + 1 >= 0', 'REAL', 'holds'],
  ['C07', 'Eq(x**2+1, 0)', 'REAL', 'does not hold; counterexample available'],
  ['C08', 'Eq(log(x-2), log(x-2))', 'POSITIVE_REAL', 'excludes (0,2]'],
  ['C09', 'Eq(f(x), f*x)', 'REAL', 'undeclared function; no affirmative verdict'],
];

const out = [];
for (const [id, expression, domain, expected] of CASES) {
  const claim = {
    latex: expression, sympy: expression, domain,
    freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
  };
  let r;
  try {
    r = await checkWithSympy(claim, { runner });
  } catch (e) {
    r = { status: 'HARNESS_ERROR', detail: String(e && e.message) };
  }
  const sides = {};
  for (const s of ['lhs', 'rhs']) {
    const rec = r.domainAnalysis?.[s];
    if (!rec) continue;
    sides[s] = {
      status: rec.status,
      excludedUnion: rec.excludedUnion ?? null,
      exclusionCompleteness: rec.exclusionCompleteness ?? null,
      excluded: (rec.excluded || []).map((e) => e.violating),
      unknown: rec.unknown || [],
    };
  }
  const row = {
    id,
    expression,
    domain,
    gptExpected: expected,
    status: r.status,
    basis: r.basis ?? null,
    witness: r.witness ?? null,
    simplifyReturned: r.simplifyReturned ?? null,
    solutionSet: r.solutionSet ?? null,
    domainValid: r.domainAnalysis?.valid ?? null,
    sides,
    reason: r.reason ?? null,
    stage: r.stage ?? null,
    wallClockMs: r.resources?.wallClockMs ?? null,
    killedBy: r.resources?.killedBy ?? null,
    residualProcess: r.resources?.residualProcess ?? null,
  };
  out.push(row);
  console.log(JSON.stringify(row, null, 2));
  console.log('-'.repeat(72));
}

console.log('\n==== SUMMARY ====');
for (const r of out) {
  const w = r.witness ? ` w=${JSON.stringify(r.witness)}` : '';
  const u = Object.entries(r.sides)
    .filter(([, v]) => v.excludedUnion)
    .map(([k, v]) => `${k}:${v.excludedUnion}`)
    .join(' ');
  console.log(`${r.id}  ${r.status}${w}  ${u}  [${r.basis ?? '-'}]  ${r.wallClockMs}ms`);
}
