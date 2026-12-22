/* CAP-02, third acceptance criterion, per formula.
 *
 * Criterion: "the automatic extraction->check path reaches a verdict other than
 * CONTRACT_REFUSED on at least one real formula."
 *
 * FINAL DELIVERY CLOSURE item 2 asks for this per formula over the formulas
 * whose domain is not UNSPECIFIED, recording for each: identifier, source
 * location, domain, semantic completeness, contract compliance, execution
 * result, refusal reason, non-execution reason, evidence attribution.
 *
 * Binding constraint from the same item: a condition the paper does not provide
 * may NOT be written in to obtain an executable result. Each formula is passed
 * to the contract EXACTLY as extraction produced it. Where the contract
 * refuses, the refusal IS the result.
 *
 * Usage: MVL_PYTHON=... node final-delivery/run-cap02-third.mjs <path-to-tex>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { extractFormulas, assertCheckable, DOMAIN } from '../formulas.mjs';
import { createSympyRunner } from '../sympy-runner.mjs';
import { checkWithSympy } from '../proof-check.mjs';

const texPath = process.argv[2];
const PYTHON = process.env.MVL_PYTHON;
if (!texPath || !PYTHON) {
  console.error('usage: MVL_PYTHON=... node run-cap02-third.mjs <tex>');
  process.exit(2);
}

const tex = readFileSync(texPath, 'utf8');
const sourceHash = createHash('sha256').update(readFileSync(texPath)).digest('hex');
console.log(`source      : ${texPath.split('/').pop()}`);
console.log(`sha256      : ${sourceHash}`);

const all = extractFormulas(tex, { limit: 3000 });
console.log(`extracted   : ${all.length}`);

const withDomain = all.filter((f) => f.domain !== DOMAIN.UNSPECIFIED);
console.log(`with a declared domain: ${withDomain.length}\n`);

const runner = createSympyRunner(PYTHON);
const rows = [];
let satisfied = 0;
let reachedVerdict = 0;

for (const f of withDomain) {
  const line = tex.slice(0, f.offset).split('\n').length;

  let contract = 'SATISFIED';
  let refusal = null;
  try {
    assertCheckable(f);
  } catch (error) {
    contract = 'CONTRACT_REFUSED';
    refusal = `${error.code ?? error.name}: ${error.message}`;
  }

  let execution = null;
  let notExecuted = null;
  if (contract === 'SATISFIED') {
    satisfied += 1;
    const r = await checkWithSympy(
      { latex: f.latex, sympy: f.latex, domain: f.domain, freeVariables: f.freeVariables, role: f.role },
      { runner },
    );
    execution = { status: r.status, reason: r.reason ?? null, basis: r.basis ?? null };
    if (r.status && !/CONTRACT_REFUSED/.test(r.status)) reachedVerdict += 1;
  } else {
    notExecuted = 'The contract refused the formula, so no checker was invoked. '
      + 'Supplying the missing condition here would be writing in what the paper did not provide.';
  }

  rows.push({
    identifier: f.label ?? `display#${f.index}`,
    sourceLocation: { file: texPath.split('/').pop(), line, characterOffset: f.offset },
    domain: f.domain,
    role: f.role,
    semanticCompleteness: {
      domainRecorded: true,
      freeVariablesDeclared: Array.isArray(f.freeVariables),
      semanticContractAttached: Boolean(f.semanticContractIsRecorded),
    },
    contractCompliance: contract,
    executionResult: execution,
    refusalReason: refusal,
    nonExecutionReason: notExecuted,
    evidenceAttribution: {
      domainFrom: 'inferDomain() over the 400-character cue window before the display, in formulas.mjs',
      domainIsInferred: true,
      formulaBodyWithheld: 'The LaTeX is the author\u2019s and is not recorded in this file.',
      source: 'arXiv:2611.38136v2',
      sourceSha256: sourceHash,
    },
  });
}

const byDomain = {};
const byRefusal = {};
for (const r of rows) {
  byDomain[r.domain] = (byDomain[r.domain] ?? 0) + 1;
  const key = (r.refusalReason ?? 'NONE').split(':')[0];
  byRefusal[key] = (byRefusal[key] ?? 0) + 1;
}
console.log('by domain :', JSON.stringify(byDomain));
console.log('by refusal:', JSON.stringify(byRefusal));
console.log(`\ncontract satisfied      : ${satisfied}`);
console.log(`reached a verdict       : ${reachedVerdict}`);

const met = reachedVerdict > 0;
console.log(`\nCAP-02 third criterion  : ${met ? 'MET' : 'NOT MET'}`);
if (!met) {
  console.log('Every formula with a declared domain is still refused. extractFormulas never sets '
    + 'freeVariables and assertCheckable requires it to be an array, so the domain is only half the '
    + 'contract. This is a structural property of the extraction path, not of this paper: no formula '
    + 'extracted by this code can satisfy the contract unaided, whatever its domain.');
}

writeFileSync(new URL('./cap02-third-results.json', import.meta.url), JSON.stringify({
  criterion: 'the automatic extraction-to-check path reaches a verdict other than CONTRACT_REFUSED on at least one real formula',
  source: { arxiv: '2611.38136v2', sha256: sourceHash },
  extracted: all.length,
  withDeclaredDomain: withDomain.length,
  byDomain,
  byRefusal,
  contractSatisfied: satisfied,
  reachedVerdict,
  verdict: met ? 'MET' : 'NOT_MET',
  formulaBodiesWithheld: 'Identifiers, locations, domains and verdicts only. The extracted LaTeX is the author\u2019s work and is not recorded here.',
  rows,
}, null, 2) + '\n');
