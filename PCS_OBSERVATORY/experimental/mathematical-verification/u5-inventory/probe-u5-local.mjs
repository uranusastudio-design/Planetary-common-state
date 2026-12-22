/* U5 local-verification probe, L01-L08. READ-ONLY.
 *
 * The first probe (K01-K07) asked what the structural modules do. It led me
 * to write that two of GPT's six requirements were "not buildable". That
 * under-claimed, and GPT said so. This probe asks the opposite question:
 * handed a PROOF STEP rather than a paper-level claim, what does the FROZEN
 * U1-U4 engine actually decide?
 *
 * Nothing is modified. The engine is called exactly as the existing tests
 * call it. Test strings are PCS's own.
 *
 *   MVL_PYTHON=<venv python> node probe-u5-local.mjs
 */
import { execute } from '../execution-record.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';

const runner = createSympyRunner(process.env.MVL_PYTHON);
const head = (id, q) => console.log(`\n=== ${id} — ${q}`);
const line = (k, v) => console.log(`  ${k}: ${v}`);

const run = (spec) => execute({ role: 'ASSERTED_IDENTITY', ...spec }, { runner });

/* L01. The classic illegal rewrite: cancelling (x-1) off a quotient, on a
 * domain that contains x = 1. Does U1 see the point the cancellation hides? */
head('L01', 'an algebraic rewrite that is undefined at a point of its own domain');
{
  const r = await run({ expression: 'Eq((x**2 - 1)/(x - 1), x + 1)', domain: 'REAL', freeVariables: ['x'] });
  line('status', r.rawEngineResult.status);
  line('basis', JSON.stringify(r.rawEngineResult.basis));
  line('domainAnalysis', JSON.stringify(r.rawEngineResult.domainAnalysis));
  line('READS AS', 'the step is not valid on the domain it was stated over');
}

/* L02. A rewrite that is actually sound. The engine must confirm it, or the
 * whole idea of checking a step is worthless. */
head('L02', 'a sound algebraic rewrite');
{
  const r = await run({ expression: 'Eq((x + 1)**2, x**2 + 2*x + 1)', domain: 'REAL', freeVariables: ['x'] });
  line('status', r.rawEngineResult.status);
  line('basis', JSON.stringify(r.rawEngineResult.basis));
  line('READS AS', 'this step IS verified, on this domain, under these assumptions');
}

/* L03. sqrt(x**2) = x. True on the positive reals, false on the reals. The
 * same step text, two domains. */
head('L03', 'the same step under two domains');
{
  const wide = await run({ expression: 'Eq(sqrt(x**2), x)', domain: 'REAL', freeVariables: ['x'] });
  const narrow = await run({ expression: 'Eq(sqrt(x**2), x)', domain: 'POSITIVE_REAL', freeVariables: ['x'] });
  line('REAL', wide.rawEngineResult.status);
  line('POSITIVE_REAL', narrow.rawEngineResult.status);
  line('READS AS', 'a step is valid relative to a domain; the wider one is not reported as true');
}

/* L04. Exact refutation of a step. This is the strongest thing available. */
head('L04', 'can a step be REFUTED exactly?');
{
  const r = await execute({ expression: 'x**2 >= x', domain: 'REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '1/2' } }, { runner });
  line('status', r.rawEngineResult.status);
  line('sides', JSON.stringify(r.rawEngineResult.sides));
  line('witnessLegitimacy', JSON.stringify(r.rawEngineResult.witnessLegitimacy));
  line('READS AS', 'an exact point where the step fails — a finding, not bookkeeping');
}

/* L05. A specialisation to a point outside the domain. */
head('L05', 'is an out-of-domain specialisation caught?');
{
  const r = await execute({ expression: 'x**2 >= x', domain: 'POSITIVE_REAL', freeVariables: ['x'],
    role: 'ASSERTED_INEQUALITY', witness: { x: '-2' } }, { runner });
  line('status', r.rawEngineResult.status);
  line('witnessLegitimacy', JSON.stringify(r.rawEngineResult.witnessLegitimacy));
  line('READS AS', 'the step may not be instantiated there, and no verdict is produced');
}

/* L06. A step of ordinary mathematical prose, reduced to an undeclared
 * function. U3 must refuse rather than affirm. */
head('L06', 'a step whose content cannot be read as a definite statement');
{
  const r = await run({ expression: 'Eq(f(x), f(x))', domain: 'REAL', freeVariables: ['x'] });
  line('status', r.rawEngineResult.status);
  line('semantics', JSON.stringify(r.rawEngineResult.semantics)?.slice(0, 200));
  line('READS AS', 'refusal, not a verdict — the honest answer for an unformalisable step');
}

/* L07. Positive control. A design that passes acceptance by refusing
 * everything has failed. Something must still come back TRUE. */
head('L07', 'positive control: a true step must still be confirmed');
{
  const r = await run({ expression: 'Eq(sin(x)**2 + cos(x)**2, 1)', domain: 'REAL', freeVariables: ['x'] });
  line('status', r.rawEngineResult.status);
  line('reportStatus', r.reportStatus);
  line('READS AS', r.rawEngineResult.status === 'TRUE_ON_STATED_DOMAIN'
    ? 'confirmed — the engine is not simply refusing'
    : 'NOT CONFIRMED — investigate before designing on this');
}

/* L08. The J02 pair at step scale: the scope escalation U5 must prevent. */
head('L08', 'the J02 pair, one layer up');
{
  const int = await run({ expression: 'x**2 >= x', domain: 'INTEGER', freeVariables: ['x'], role: 'ASSERTED_INEQUALITY' });
  const real = await run({ expression: 'x**2 >= x', domain: 'REAL', freeVariables: ['x'], role: 'ASSERTED_INEQUALITY' });
  line('INTEGER', int.rawEngineResult.status);
  line('REAL', real.rawEngineResult.status);
  line('witness over REAL', JSON.stringify(real.rawEngineResult.witness));
  line('READS AS', 'a step verified over the integers does not discharge a step asserted over the reals');
}

console.log('\nEvery case called the frozen engine. Nothing written, nothing modified.');
