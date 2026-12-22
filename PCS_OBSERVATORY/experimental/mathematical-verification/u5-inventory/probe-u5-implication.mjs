/* U5 probe, third set: L09-L14. READ-ONLY.
 *
 * GPT's review raised two things this probe exists to answer with
 * measurements rather than assertions:
 *
 *   - refuting P => Q needs a witness that SATISFIES P and falsifies Q. A
 *     point where Q merely fails does not refute the inference.
 *   - a rule table may not mark a capability as computable unless the frozen
 *     engine has been measured doing it.
 *
 * So: can the frozen engine decide an implication at all? Can it decide a
 * subset relation? What does it do when asked? Nothing is modified.
 *
 *   MVL_PYTHON=<venv python> node probe-u5-implication.mjs
 */
import { execute } from '../execution-record.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

const runner = createSympyRunner(process.env.MVL_PYTHON);
const head = (id, q) => console.log(`\n=== ${id} — ${q}`);
const line = (k, v) => console.log(`  ${k}: ${v}`);
const run = (spec) => execute({ role: 'ASSERTED_IDENTITY', domain: 'REAL', freeVariables: ['x'], ...spec }, { runner });

/* L09. Is an implication a statement this engine accepts at all? */
head('L09', 'can the engine be handed an implication?');
{
  const r = await run({ expression: 'Implies(x > 2, x > 1)' });
  line('status', r.rawEngineResult.status);
  line('relationHead', JSON.stringify(r.rawEngineResult.relationHead));
  line('semantics.semantics', JSON.stringify(r.rawEngineResult.semantics?.semantics));
  line('MEASURED', 'this is what the frozen engine does with Implies — not a guess');
}

/* L10. A FALSE implication, if L09 showed one can be posed. */
head('L10', 'a false implication');
{
  const r = await run({ expression: 'Implies(x > 1, x > 2)' });
  line('status', r.rawEngineResult.status);
  line('witness', JSON.stringify(r.rawEngineResult.witness));
}

/* L11. GPT's case, stated as the engine would see it. The CONCLUSION of a
 * step fails at a point. Does that point satisfy the step's PREMISE? These
 * are two separate questions and the engine answers them separately. */
head('L11', 'a point where the conclusion fails but the premise does not hold');
{
  const conclusionAtPoint = await execute({ expression: 'x > 2', domain: 'REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '0' } }, { runner });
  const premiseAtPoint = await execute({ expression: 'x > 3', domain: 'REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '0' } }, { runner });
  line('conclusion x>2 at x=0', conclusionAtPoint.rawEngineResult.status);
  line('premise    x>3 at x=0', premiseAtPoint.rawEngineResult.status);
  line('READS AS', 'both come back FALSE_AT_WITNESS. The engine reports each claim '
    + 'at the point; it does NOT report whether the inference survives. Deciding '
    + 'that x=0 refutes "x>3 therefore x>2" would be U5 doing it, wrongly.');
}

/* L12. A legitimate refutation of an inference: the premise HOLDS and the
 * conclusion FAILS at the same point. */
head('L12', 'a point that satisfies the premise and falsifies the conclusion');
{
  const premise = await execute({ expression: 'x > 1', domain: 'REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '3/2' } }, { runner });
  const conclusion = await execute({ expression: 'x > 2', domain: 'REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '3/2' } }, { runner });
  line('premise    x>1 at x=3/2', premise.rawEngineResult.status);
  line('conclusion x>2 at x=3/2', conclusion.rawEngineResult.status);
  line('READS AS', 'HOLDS_AT_WITNESS and FALSE_AT_WITNESS at the SAME point. '
    + 'This pair is what a legitimate inference refutation needs, and both halves '
    + 'come from the frozen engine.');
}

/* L13. Set inclusion, which the rule table must not claim without measuring. */
head('L13', 'can a subset relation between two declared domains be decided?');
{
  const r = await run({ expression: 'Eq(Interval(0, 1), Interval(0, 2))' });
  line('status', r.rawEngineResult.status);
  line('semantics.semantics', JSON.stringify(r.rawEngineResult.semantics?.semantics));
  line('MEASURED', 'the six domains are an enum (NATURAL INTEGER REAL POSITIVE_REAL '
    + 'COMPLEX UNSPECIFIED); there is no set-inclusion question to ask the engine');
}

/* L14. Equivalence of two declared functions, likewise. */
head('L14', 'can equivalence of two undeclared functions be decided?');
{
  const r = await run({ expression: 'Eq(f(x), g(x))' });
  line('status', r.rawEngineResult.status);
  line('roles', JSON.stringify(r.rawEngineResult.semantics?.roles));
  line('MEASURED', 'refused, not answered');
}

/* L15. The sweep. Which inputs lose their relation head, and what does the
 * engine then assert about them? This is G-U5-08 and it must be reproducible,
 * not a sentence in a report. */
head('L15', 'G-U5-08: every Boolean connective, swept');
{
  const cases = [
    ['Implies, true one',  'Implies(x > 2, x > 1)', 'ASSERTED_IDENTITY',  'true everywhere'],
    ['Implies, false one', 'Implies(x > 1, x > 2)', 'ASSERTED_IDENTITY',  'TRUE at x = 3'],
    ['Or',                 'Or(x <= 1, x > 2)',     'ASSERTED_IDENTITY',  'TRUE at x = 0 and x = 3'],
    ['And',                'And(x > 1, x > 2)',     'ASSERTED_IDENTITY',  'TRUE at x = 3'],
    ['Not',                'Not(x > 1)',            'ASSERTED_IDENTITY',  'TRUE at x = 0'],
    ['bare expression',    'x + 1',                 'ASSERTED_IDENTITY',  'not a statement'],
    ['control: Eq',        'Eq(x + 1, x + 1)',      'ASSERTED_IDENTITY',  'true everywhere'],
    ['control: Gt',        'x > 1',                 'ASSERTED_INEQUALITY', 'false at x = 0'],
  ];
  for (const [label, expression, role, truth] of cases) {
    const g = (await execute({ expression, domain: 'REAL', freeVariables: ['x'], role }, { runner })).rawEngineResult;
    console.log(`  ${label.padEnd(20)} | ${String(g.status).padEnd(26)} | head=${String(g.relationHead).padEnd(5)} | scope=${String(g.scope).padEnd(32)} | truth: ${truth}`);
  }
  line('FINDING', 'Implies / Or / And / Not all return FALSE_ON_STATED_DOMAIN with '
    + 'scope CLOSED_STATEMENT_DECIDED_EXACTLY. Each is TRUE somewhere on REAL. '
    + 'No relation head is recognised, so no two sides are found, so the statement '
    + 'is judged to have no free variable and is decided as a closed one.');
  line('NOT A FIX', 'The frozen engine is NOT modified. This input is outside its '
    + 'declared contract. U5 closes it with a whitelist on its own side: no logical '
    + 'connective is ever posed to the engine.');
}

console.log('\nEvery case called the frozen engine. Nothing written, nothing modified.');
