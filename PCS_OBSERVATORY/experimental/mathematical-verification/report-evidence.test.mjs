/* What a report believes, and from whom. Found by GPT's cross review of V2.
 *
 * CROSS-01: a result nobody computed could be attributed to an author by
 * writing the word BOUND on it. CROSS-02: the evidence and certification
 * beside a computed result could be replaced. CROSS-04: working out a number
 * was reported as a check that passed.
 *
 * The engine's answers are the recorded ones in test-support/, so this file
 * needs no Python. Every statement here is self-authored.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildReport, toJSON, toMarkdown, VALUE_COMPUTED } from './verification-report.mjs';
import { VERIFICATION_STATUS } from './verification-status.mjs';
import { execute } from './execution-record.mjs';
import { CLAIMS, completeContract, responseKey } from './test-support/cross-env-scenarios.mjs';

const responses = JSON.parse(readFileSync(new URL('./test-support/engine-responses.json', import.meta.url), 'utf8'));
const { contract } = completeContract();
const run = (claim) => execute({ ...claim, transcription: contract.transcription, semantics: contract.semantics }, { runner: async (p) => responses[responseKey(p)] });
const good = await run(CLAIMS.falseOverReals);
const report = (...items) => buildReport({
  subject: 'self-authored control', source: { identifier: 'PCS-TEST-BODY-ZETA' }, engine: { module: 'recorded engine response' }, items, contract,
});
const about = (r) => [r.attribution.verdict, r.attribution.aboutTheOriginalClaim];
const BINDING_REFUSED = /^Error: ITEM_BINDING_NOT_ACCEPTED: item \d/;
const EVIDENCE_REFUSED = /^Error: ITEM_EVIDENCE_NOT_DERIVED: item \d .* came with (evidence|certification) /;

test('control: an item with its execution record is about the claim, and carries the engine’s own evidence', () => {
  const r = report({ check: 'c', execution: good });
  assert.deepEqual(about(r), ['WITHIN_EVIDENCE_SCOPE', true]);
  assert.equal(r.items[0].status, 'CONFIRMED_COUNTEREXAMPLE');
  assert.equal(r.items[0].executionId, good.executionId);
  assert.deepEqual(r.items[0].evidence, good.rawEngineResult.evidence);
  assert.deepEqual(r.items[0].certification, good.rawEngineResult.witnessLegitimacy);
});

test('CROSS-01: an item may not say that it is bound', () => {
  const forged = { binding: 'BOUND', reasons: [] };
  const inherited = Object.assign(Object.create({ binding: forged }), { check: 'c', status: 'ANALYTICAL_PASS' });
  const attempts = {
    'nothing was computed': { check: 'c', status: 'ANALYTICAL_PASS', binding: forged },
    'nothing was computed, and a counterexample is claimed': { check: 'c', status: 'CONFIRMED_COUNTEREXAMPLE', certification: { kind: 'EXACT_ALGEBRAIC' }, binding: forged },
    'the word arrives through the prototype': inherited,
    'the word alone': { check: 'c', status: 'ANALYTICAL_PASS', binding: 'BOUND' },
    'even a modest one': { check: 'c', status: 'HOLD', binding: { binding: 'NOT_BOUND', reasons: [] } },
    'beside a real execution': { check: 'c', execution: good, binding: forged },
  };
  for (const [label, item] of Object.entries(attempts)) assert.throws(() => report(item), BINDING_REFUSED, label);
  assert.throws(() => report({ check: 'real', execution: good }, attempts['nothing was computed']), /item 1 \("c"\)/);
});

test('CROSS-01: without a computation nothing is about the claim, whatever else the item says', () => {
  const unbacked = [
    { check: 'c', status: 'ANALYTICAL_PASS' },
    { check: 'c', status: 'FORMAL_PASS', evidence: { executionId: good.executionId, resultHash: good.resultHash } },
    { check: 'c', status: 'CONFIRMED_COUNTEREXAMPLE', certification: good.rawEngineResult.witnessLegitimacy, evidence: good.rawEngineResult.evidence },
  ];
  for (const item of unbacked) {
    const r = report(item);
    assert.deepEqual(about(r), ['HOLD', false]);
    assert.equal(r.attribution.resultBinding[0].binding, 'NO_EXECUTION_RECORD');
    assert.match(toMarkdown(r), /_not recorded_/);
    // One real result does not carry an unbacked one along with it.
    const mixed = report({ check: 'real', execution: good }, item);
    assert.deepEqual(about(mixed), ['HOLD', false]);
    assert.deepEqual(mixed.attribution.unboundItems, ['c']);
  }
});

test('CROSS-02: the evidence and certification of a computed result cannot be replaced', () => {
  const { evidence, witnessLegitimacy } = good.rawEngineResult;
  const attempts = [
    { evidence: { note: 'written by the caller' } },
    { certification: { note: 'written by the caller' } },
    { evidence: { ...evidence, verdict: 'HOLDS' } },
    { evidence: { ...evidence, reviewedBy: 'a famous name' } },
    { certification: { ...witnessLegitimacy, legitimate: false } },
    { evidence, certification: evidence },
    { evidence: 'proved' }, { evidence: '' }, { certification: false }, { evidence: 0 }, { evidence: [] },
  ];
  for (const extra of attempts) assert.throws(() => report({ check: 'c', execution: good, ...extra }), EVIDENCE_REFUSED, JSON.stringify(extra));

  // Repeating what the engine said is not replacing it.
  const plain = report({ check: 'c', execution: good });
  for (const same of [{ evidence, certification: witnessLegitimacy }, { evidence: structuredClone(evidence) }, { evidence: null, certification: undefined }]) {
    assert.deepEqual(report({ check: 'c', execution: good, ...same }).items, plain.items);
  }
});

test('CROSS-02: an engine that recorded no evidence cannot be given some', async () => {
  const silent = await execute({ ...CLAIMS.falseOverReals, transcription: contract.transcription, semantics: contract.semantics }, { runner: async () => ({ status: 'UNDECIDED' }) });
  const { evidence } = silent.rawEngineResult;
  assert.equal(evidence ?? null, null, 'this control needs a result without evidence');
  assert.equal(report({ check: 'c', execution: silent }).items[0].evidence, null);
  assert.throws(() => report({ check: 'c', execution: silent, evidence: { note: 'written by the caller' } }), EVIDENCE_REFUSED);
});

test('an item is read once, so it cannot show one thing to the check and another to the report', () => {
  let reads = 0;
  const shifting = { check: 'c', get status() { reads += 1; return reads === 1 ? 'HOLD' : 'FORMAL_PASS'; } };
  assert.equal(report(shifting).items[0].status, 'HOLD');
  assert.equal(reads, 1);
});

test('CROSS-04: working out a value is its own word, and passes nothing', () => {
  const r = buildReport({ subject: 's', source: { identifier: 'pasted' }, engine: { module: 'm' }, items: [{ check: 'Evaluate 41*41 at 50 digits', status: VALUE_COMPUTED, evidence: { value: '1681' } }] });
  assert.deepEqual(r.tally.byStatus, { VALUE_COMPUTED: 1 });
  assert.match(r.items[0].establishes, /evaluated to the recorded value/);
  assert.match(r.items[0].doesNotEstablish, /Any claim\. No statement was tested/);
  assert.doesNotMatch(toMarkdown(r) + toJSON(r), /_PASS/);
  // The twelve mathematical statuses are as they were: this is not one of them.
  assert.equal(Object.hasOwn(VERIFICATION_STATUS, VALUE_COMPUTED), false);
  // Nor may an engine result be played down to it.
  assert.throws(() => report({ check: 'c', execution: good, status: VALUE_COMPUTED }), /ITEM_STATUS_NOT_DERIVED/);
  assert.deepEqual(about(report({ check: 'c', status: VALUE_COMPUTED })), ['HOLD', false]);
});

test('a status is one of the listed words, and an empty or malformed list is no report', () => {
  for (const status of ['constructor', 'toString', '__proto__', 'PROVED', '', undefined]) assert.throws(() => report({ check: 'c', status }), /UNKNOWN_STATUS/, String(status));
  for (const items of [[], null, 'c', {}]) assert.throws(() => buildReport({ subject: 's', source: { identifier: 'i' }, items }), /EMPTY_REPORT/);
  for (const item of [null, undefined, {}, { status: 'HOLD' }]) assert.throws(() => report(item), /ITEM_WITHOUT_CHECK/);
});
