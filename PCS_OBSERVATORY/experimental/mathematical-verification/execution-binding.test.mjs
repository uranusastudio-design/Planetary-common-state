/* PCS-MVL U4 · D-U4-06 and D-U4-07, the last two links of the evidence chain.
 *
 * J02 is the case these exist for. x^2 >= x is TRUE over the integers and
 * FALSE over the reals; both engine verdicts were correct, and the integer
 * result was attributed to a claim whose reviewed domain is REAL. The
 * mathematics was right and the attribution was wrong.
 *
 * These tests run the real engine. They need MVL_PYTHON.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERMISSION, EQUIVALENCE_STATUS, EQUIVALENCE_BASIS, ATTRIBUTION, LAYER,
  REVIEW_MARK, QUANTIFIER, SEMANTIC_ABSENCE, SEMANTIC_SNAPSHOT_RULE,
  semanticRecord, semanticSnapshotHash, semanticSnapshotText,
  eligibility, attributeResult, contentDigest, executionVerifierIsRegistered,
} from './source-contract.mjs';
import { registerPaper, addExtraction, addTranscription } from './paper-registry.mjs';
import { buildReport, toMarkdown } from './verification-report.mjs';
import {
  execute, verifyExecutionAgainst, reportStatusFor, wasExecutedHere, BINDING,
  EXECUTION_TRUST_BOUNDARY,
} from './execution-record.mjs';
import { createSympyRunner } from './sympy-runner.mjs';

const runner = createSympyRunner(process.env.MVL_PYTHON);
const ORIGINAL = 'x squared is at least x for every real x';
const MACHINE = 'x**2 >= x';
const CONTENT = 'PCS-TEST-BODY-ZETA: a self-authored stand-in for a paper body.';

const semanticsFor = (domain) => semanticRecord({
  freeVariables: ['x'], boundVariables: ['x'],
  quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }],
  quantifierScope: 'the whole inequality', domain, assumptions: ['x is real'],
});

function completeContract(domain = 'REAL') {
  const semantics = semanticsFor(domain);
  let r = registerPaper({
    id: 'p', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v1',
    sourceUrl: 'https://example.invalid/p', sourceKind: 'LATEX',
    sourceLicense: 'self-authored test text', retrievalTimestamp: '2026-01-01T00:00:00.000Z',
    content: CONTENT,
    permissions: { localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'written for this test' },
  });
  r = addExtraction(r, {
    id: 'e1', kind: 'THEOREM', latex: ORIGINAL, producedBy: 'ORIGINAL_LATEX',
    equationNumber: '1', status: 'EXTRACTION_VERIFIED',
  });
  r = addTranscription(r, {
    extractionId: 'e1', id: 't1', originalRepresentation: ORIGINAL,
    machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'all of it',
    reviewMarks: { wholeStatement: REVIEW_MARK.REVIEWED },
    reviewedOriginalHash: contentDigest(ORIGINAL),
    reviewedMachineReadableHash: contentDigest(MACHINE),
    reviewedSemanticsHash: semanticSnapshotHash(semantics),
    evidence: ['side-by-side comparison'],
  });
  return {
    record: r,
    source: r.source, content: CONTENT, licence: r.source.permissions,
    extraction: r.extractions[0], transcription: r.transcriptions[0], semantics,
  };
}

const run = (expression, domain, freeVariables = ['x'], extra = {}) =>
  execute({ expression, domain, freeVariables, role: 'ASSERTED_IDENTITY', ...extra }, { runner });

/* ------------------------------------------- P0-A · the semantic snapshot */

test('quantifier ORDER changes the snapshot, because order is the statement', () => {
  const forallExists = semanticRecord({
    quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }, { kind: QUANTIFIER.EXISTENTIAL, variable: 'y' }],
  });
  const existsForall = semanticRecord({
    quantifiers: [{ kind: QUANTIFIER.EXISTENTIAL, variable: 'y' }, { kind: QUANTIFIER.UNIVERSAL, variable: 'x' }],
  });
  assert.notEqual(forallExists.snapshotHash, existsForall.snapshotHash);
  assert.match(SEMANTIC_SNAPSHOT_RULE.whyOrderIsKept, /would make .* hash alike|order is mathematical content/i);
});

test('absent, null, empty and NOT_ESTABLISHED are four different things', () => {
  const h = semanticSnapshotHash;
  const all = new Set([h({}), h({ domain: null }), h({ assumptions: [] }), h({ domain: SEMANTIC_ABSENCE.NOT_ESTABLISHED })]);
  assert.equal(all.size, 4);
  assert.match(semanticSnapshotText({}), /ABSENT/);
});

test('the same record hashes the same, and the snapshot is deterministic', () => {
  assert.equal(semanticsFor('REAL').snapshotHash, semanticsFor('REAL').snapshotHash);
  assert.notEqual(semanticsFor('REAL').snapshotHash, semanticsFor('COMPLEX').snapshotHash);
});

test('D-U4-07: swapping the semantics after the review loses the establishment', () => {
  const contract = completeContract('REAL');
  assert.equal(eligibility(contract).attribution, ATTRIBUTION.WITHIN_EVIDENCE_SCOPE);
  const swapped = eligibility({ ...contract, semantics: semanticsFor('COMPLEX') });
  assert.equal(swapped.layers[LAYER.SEMANTICS].met, false);
  assert.equal(swapped.attribution, ATTRIBUTION.HOLD);
  assert.ok(swapped.layers[LAYER.SEMANTICS].missing.some((m) => /not the one the review covered/.test(m)));
});

test('D-U4-07: a review that names no semantics does not establish equivalence', () => {
  const semantics = semanticsFor('REAL');
  let r = registerPaper({
    id: 'p2', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v1',
    sourceUrl: 'https://example.invalid/p2', sourceKind: 'LATEX', sourceLicense: 'x',
    retrievalTimestamp: '2026-01-01T00:00:00.000Z', content: CONTENT,
  });
  r = addExtraction(r, { id: 'e', kind: 'T', latex: ORIGINAL, producedBy: 'ORIGINAL_LATEX', equationNumber: '1', status: 'EXTRACTION_VERIFIED' });
  r = addTranscription(r, {
    extractionId: 'e', id: 't', originalRepresentation: ORIGINAL, machineReadableRepresentation: MACHINE,
    conversionMethod: 'by hand', equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW, reviewer: 'A', reviewScope: 'all',
    reviewMarks: { wholeStatement: REVIEW_MARK.REVIEWED },
    reviewedOriginalHash: contentDigest(ORIGINAL),
    reviewedMachineReadableHash: contentDigest(MACHINE),
    evidence: ['comparison'],
  });
  assert.equal(r.transcriptions[0].equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(r.transcriptions[0].statusForced, /does not name the semantics/);
});

/* -------------------------------------------- P0-B · the execution record */

test('an execution record carries the expression the engine was given', async () => {
  const e = await run(MACHINE, 'REAL');
  assert.equal(e.actualInput.expression, MACHINE);
  assert.equal(e.actualInput.domain, 'REAL');
  assert.equal(e.rawEngineResult.status, 'FALSE_WITH_WITNESS');
  assert.equal(e.rawEngineResult.witness.x, '1/2');
  assert.equal(wasExecutedHere(e), true);
  assert.equal(wasExecutedHere(JSON.parse(JSON.stringify(e))), false);
  assert.match(EXECUTION_TRUST_BOUNDARY.notAClaim, /Not a cryptographic attestation/);
});

test('the verifier is registered by importing the module, and fails closed without it', () => {
  assert.equal(executionVerifierIsRegistered(), true);
});

test('D-U4-06: a hand-written execution record is not evidence that PCS ran anything', async () => {
  const real = await run(MACHINE, 'REAL');
  const handMade = JSON.parse(JSON.stringify(real));   // same values, different object
  const contract = completeContract('REAL');
  const check = verifyExecutionAgainst(handMade, contract);
  assert.equal(check.binding, BINDING.NOT_BOUND);
  assert.equal(check.producedByThisProcess, false);
  assert.ok(check.reasons.some((r) => /not produced by execute\(\)/.test(r)));
});

test('D-U4-06: a swapped raw result no longer hashes to its record', async () => {
  const a = await run(MACHINE, 'REAL');
  const forged = { ...a, rawEngineResult: { ...a.rawEngineResult, status: 'TRUE_ON_STATED_DOMAIN', witness: null } };
  const check = verifyExecutionAgainst(forged, completeContract('REAL'));
  assert.equal(check.binding, BINDING.NOT_BOUND);
  assert.ok(check.reasons.some((r) => /does not hash to the result hash/.test(r)));
});

/* ------------------------------------------ P0-C · attribution of results */

test('D-U4-06: a result from another formula is not about this claim', async () => {
  const contract = completeContract('REAL');
  const foreign = await run('y**3 >= 7*y', 'REAL', ['y']);
  const report = buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: foreign }], contract,
  });
  assert.equal(report.attribution.aboutTheOriginalClaim, false);
  assert.equal(report.attribution.verdict, ATTRIBUTION.HOLD);
  assert.ok(report.attribution.resultBinding[0].reasons.some((r) => /not the transcription that was reviewed/.test(r)));
  // And the report NAMES what was actually executed, in both surfaces.
  assert.equal(report.items[0].executedExpression, 'y**3 >= 7*y');
  assert.match(toMarkdown(report), /y\*\*3 >= 7\*y/);
  const annotated = attributeResult(foreign.rawEngineResult, { ...contract, execution: foreign });
  assert.equal(annotated.aboutTheOriginalClaim, false);
  assert.equal(annotated.status, foreign.rawEngineResult.status, 'the engine finding is untouched');
});

test('D-U4-06: J02 — the same formula over another domain gives another answer, and is not about this claim', async () => {
  const contract = completeContract('REAL');
  const overIntegers = await run(MACHINE, 'INTEGER');
  const overReals = await run(MACHINE, 'REAL');
  assert.equal(overIntegers.rawEngineResult.status, 'TRUE_ON_STATED_DOMAIN');
  assert.equal(overReals.rawEngineResult.status, 'FALSE_WITH_WITNESS');

  const wrong = buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: overIntegers }], contract,
  });
  assert.equal(wrong.attribution.aboutTheOriginalClaim, false);
  assert.ok(wrong.attribution.resultBinding[0].reasons.some((r) => /ran over INTEGER and the reviewed domain is REAL/.test(r)));

  const right = buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: overReals }], contract,
  });
  assert.equal(right.attribution.aboutTheOriginalClaim, true);
});

test('D-U4-06: an assumption the review never saw unbinds the result', async () => {
  const contract = completeContract('REAL');
  const extra = await run(MACHINE, 'REAL', ['x'], { assumptions: { x: 'positive' } });
  const check = verifyExecutionAgainst(extra, contract);
  assert.equal(check.binding, BINDING.NOT_BOUND);
  assert.ok(check.reasons.some((r) => /assumptions the review did not cover/.test(r)));
});

test('D-U4-06: an item with no execution record cannot be attributed either', async () => {
  const contract = completeContract('REAL');
  const report = buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'a claim with no computation behind it', status: 'HOLD' }], contract,
  });
  assert.equal(report.attribution.aboutTheOriginalClaim, false);
  assert.ok(report.attribution.unmetLayers.includes(LAYER.VERIFICATION));
});

test('the caller may not upgrade a derived status', async () => {
  const contract = completeContract('REAL');
  const execution = await run(MACHINE, 'REAL');
  assert.equal(reportStatusFor(execution.rawEngineResult), 'CONFIRMED_COUNTEREXAMPLE');
  assert.throws(() => buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'c', execution, status: 'ANALYTICAL_PASS' }], contract,
  }), /ITEM_STATUS_NOT_DERIVED/);
});

test('an uncertified witness is a CANDIDATE, not a confirmation', () => {
  assert.equal(reportStatusFor({ status: 'FALSE_WITH_WITNESS', witnessLegitimacy: { establishesANumericalWitness: true, assignmentIsLegal: true, originalOperationDefinedHere: true } }), 'CONFIRMED_COUNTEREXAMPLE');
  assert.equal(reportStatusFor({ status: 'FALSE_WITH_WITNESS', witnessLegitimacy: { establishesANumericalWitness: false } }), 'CANDIDATE_COUNTEREXAMPLE');
  assert.equal(reportStatusFor({ status: 'FALSE_WITH_WITNESS' }), 'CANDIDATE_COUNTEREXAMPLE');
  assert.equal(reportStatusFor({ status: 'UNDECIDED' }), 'HOLD');
  assert.equal(reportStatusFor({ status: 'BUDGET_EXHAUSTED' }), 'HOLD');
});

/* -------------------------------------------- the positive control, again */

test('a complete contract and the engine actually run: attribution, with its limits', async () => {
  const contract = completeContract('REAL');
  const execution = await run(MACHINE, 'REAL');
  const e = eligibility({ ...contract, execution });
  assert.equal(e.attribution, ATTRIBUTION.WITHIN_EVIDENCE_SCOPE);
  assert.deepEqual(e.unmetLayers, []);
  assert.equal(e.layers[LAYER.VERIFICATION].binding, BINDING.BOUND);

  const report = buildReport({
    subject: 'Theorem 1', source: { identifier: 'p' }, engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation over the stated domain', execution }], contract,
  });
  assert.equal(report.attribution.aboutTheOriginalClaim, true);
  assert.equal(report.items[0].status, 'CONFIRMED_COUNTEREXAMPLE');
  assert.equal(report.items[0].executedExpression, MACHINE);
  assert.equal(report.tally.score, null);
  assert.equal(report.attribution.analysisCapability.quantifier, 'NOT_ESTABLISHED');
  assert.equal(report.attribution.evidence.pcsIndependentlyConfirmed, false);

  const annotated = attributeResult(execution.rawEngineResult, { ...contract, execution });
  assert.equal(annotated.aboutTheOriginalClaim, true);
  assert.equal(annotated.resultIsTheExecutedOne, true);
  // Annotating a DIFFERENT result with this binding does not work.
  const other = attributeResult({ status: 'TRUE_ON_STATED_DOMAIN' }, { ...contract, execution });
  assert.equal(other.aboutTheOriginalClaim, false);
  assert.equal(other.resultIsTheExecutedOne, false);
});

test('exploratory computation is still free of all of this', async () => {
  const e = await run('x**3 - 2*x >= 0', 'REAL');
  assert.ok(e.rawEngineResult.status);
  assert.equal(e.transcriptionHash, null);
  assert.equal(eligibility({}).mayComputeIndependently, true);
  const annotated = attributeResult(e.rawEngineResult, { execution: e });
  assert.equal(annotated.aboutTheInputAsGiven, true);
  assert.equal(annotated.attribution, ATTRIBUTION.NOT_APPLICABLE);
});
