/* PCS-MVL U4 · the five defects H01-H13 found, each pinned here.
 *
 * Every one of them was in a module whose own suite was green. They were not
 * found by testing harder; they were found by somebody outside asking what
 * happens when a caller does not cooperate. These tests are the answers,
 * written so the answers cannot quietly change back.
 *
 * What they do NOT claim: that the contract cannot be defeated. A person who
 * signs a review they never performed defeats it, and no test here or
 * anywhere can see that. See TRUST_BOUNDARY.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERMISSION, EQUIVALENCE_STATUS, EQUIVALENCE_BASIS, ATTRIBUTION, LAYER,
  REVIEW_MARK, REVIEW_COVERAGE, QUANTIFIER, semanticSnapshotHash,
  licenceTriple, transcriptionRecord, semanticRecord, eligibility, attributeResult,
  contractVerdict, wasComputedHere, contentDigest, evidenceProvenance,
  publishableRecord, PUBLISHABLE_FIELDS, EVIDENCE_KIND, HASH_RULE, TRUST_BOUNDARY,
} from './source-contract.mjs';
import { registerPaper, addExtraction, addTranscription } from './paper-registry.mjs';
import { buildReport, toMarkdown, toJSON } from './verification-report.mjs';

const CONTENT = 'Theorem 1. For every real x, x^2 >= x. PCS-TEST-BODY-DELTA PCS-RESTRICTED-CANARY-7f3a21';
const LATEX = 'x^2 \\ge x';
const MACHINE = 'x**2 >= x';

const paper = ({ version = 'v2', content = CONTENT, redistribute = PERMISSION.NOT_ESTABLISHED } = {}) => registerPaper({
  id: 'p', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version,
  sourceUrl: 'https://example.org/p', sourceKind: 'LATEX', sourceLicense: 'self-authored test text',
  retrievalTimestamp: '2026-01-01T00:00:00.000Z', content,
  permissions: {
    localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'written for this test',
    redistribute, redistributeBasis: redistribute === PERMISSION.NOT_ESTABLISHED ? null : 'written for this test',
  },
});

const FULL_MARKS = {
  formula: REVIEW_MARK.REVIEWED, domain: REVIEW_MARK.REVIEWED,
  assumptions: REVIEW_MARK.REVIEWED, quantifiers: REVIEW_MARK.REVIEWED,
  scope: REVIEW_MARK.REVIEWED,
};

function complete(overrides = {}) {
  const semantics = semanticRecord({
    quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }],
    quantifierScope: 'over the reals', boundVariables: ['x'],
    assumptions: ['x is real'], domain: 'REAL',
  });
  let record = paper(overrides.paper ?? {});
  record = addExtraction(record, {
    id: 'e1', kind: 'THEOREM', latex: LATEX, producedBy: 'ORIGINAL_LATEX',
    equationNumber: '1', status: 'EXTRACTION_VERIFIED', ...(overrides.extraction ?? {}),
  });
  record = addTranscription(record, {
    extractionId: 'e1', id: 't1', originalRepresentation: LATEX,
    machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'all of it',
    reviewMarks: FULL_MARKS,
    reviewedOriginalHash: contentDigest(LATEX),
    reviewedMachineReadableHash: contentDigest(MACHINE),
    reviewedSemanticsHash: semanticSnapshotHash(semantics),
    evidence: ['side-by-side comparison'],
    ...(overrides.transcription ?? {}),
  });
  return {
    record,
    contract: {
      source: record.source,
      content: overrides.paper?.content ?? CONTENT,
      extraction: record.extractions[0],
      transcription: record.transcriptions[0],
      licence: record.source.permissions,
      semantics,
    },
  };
}

test('the fixture itself still passes, or the rest of this file proves nothing', () => {
  const e = eligibility(complete().contract);
  assert.equal(e.attribution, ATTRIBUTION.WITHIN_EVIDENCE_SCOPE);
  assert.deepEqual(e.unmetLayers, []);
});

/* ------------------------------------- D-U4-01 · a verdict may not be asserted */

test('D-U4-01: a hand-written verdict is refused, not believed', () => {
  const forged = {
    attribution: ATTRIBUTION.WITHIN_EVIDENCE_SCOPE,
    attributionMeans: 'trust me',
    unmetLayers: [],
    analysisCapability: { quantifier: 'ESTABLISHED', scope: 'ESTABLISHED' },
  };
  assert.throws(() => contractVerdict(forged), (e) => e.code === 'VERDICT_NOT_ACCEPTED');
  assert.throws(() => attributeResult({ status: 'COMPLETE' }, forged), (e) => e.code === 'VERDICT_NOT_ACCEPTED');
  assert.throws(() => buildReport({
    subject: 's', source: { identifier: 'x' }, engine: { name: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }], eligibility: forged,
  }), /ELIGIBILITY_VERDICT_NOT_ACCEPTED/);
});

test('D-U4-01: a forged capability claim cannot reach a report', () => {
  const report = buildReport({
    subject: 's', source: { identifier: 'x' }, engine: { name: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }],
    contract: { ...complete().contract, analysisCapabilityIgnored: { quantifier: 'ESTABLISHED' } },
  });
  // Written from the module's constant, whatever arrived.
  assert.equal(report.attribution.analysisCapability.quantifier, 'NOT_ESTABLISHED');
  assert.equal(report.attribution.analysisCapability.scope, 'NOT_ESTABLISHED');
  assert.equal(report.attribution.analysisCapability.latexSemanticEquivalence, 'NOT_ESTABLISHED');
  assert.ok(!JSON.stringify(report).includes('"quantifier":"ESTABLISHED"'));
});

test('D-U4-01: the verdict this module produced is recognised, and says what that is worth', () => {
  const e = eligibility(complete().contract);
  assert.equal(wasComputedHere(e), true);
  assert.equal(wasComputedHere(JSON.parse(JSON.stringify(e))), false, 'identity does not survive JSON, and the boundary says so');
  assert.match(TRUST_BOUNDARY.notAClaim, /No object here is unforgeable/);
  assert.match(TRUST_BOUNDARY.notChecked, /false locator|signs a review/);
});

/* ------------------------------------------- D-U4-02 · a hash is compared */

test('D-U4-02: a recorded hash that does not match the content fails the source layer', () => {
  const { contract } = complete();
  const e = eligibility({ ...contract, content: 'different bytes entirely' });
  assert.equal(e.layers[LAYER.SOURCE].hashVerification, 'MISMATCH');
  assert.equal(e.layers[LAYER.SOURCE].met, false);
  assert.equal(e.attribution, ATTRIBUTION.HOLD);
});

test('D-U4-02: with no content in hand, the hash is NOT_PERFORMED and says so', () => {
  const { contract } = complete();
  const e = eligibility({ ...contract, content: null });
  assert.equal(e.layers[LAYER.SOURCE].hashVerification, 'NOT_PERFORMED');
  assert.equal(e.layers[LAYER.SOURCE].met, false);
  assert.match(e.layers[LAYER.SOURCE].hashVerificationMeans, /no hash was compared/);
});

/* ------------------------------- D-U4-03 · the layers are bound to each other */

test('D-U4-03: a v1 extraction is not evidence about v2', () => {
  const v1 = complete({ paper: { version: 'v1' } });
  const v2 = complete({ paper: { version: 'v2' } });
  const spliced = eligibility({ ...v2.contract, extraction: v1.contract.extraction });
  assert.equal(spliced.layers[LAYER.EXTRACTION].boundToSource, false);
  assert.equal(spliced.layers[LAYER.EXTRACTION].met, false);
  assert.ok(spliced.layers[LAYER.EXTRACTION].missing.some((m) => /not bound to this source/.test(m)));
});

test('D-U4-03: an extraction with no locator does not pass', () => {
  const { contract } = complete({ extraction: { equationNumber: null } });
  const e = eligibility(contract);
  assert.equal(e.layers[LAYER.EXTRACTION].met, false);
  assert.ok(e.layers[LAYER.EXTRACTION].missing.some((m) => /no locator/.test(m)));
});

test('D-U4-03: a transcription of some other statement is not a transcription of this one', () => {
  const { contract } = complete();
  const other = transcriptionRecord({
    id: 't9', originalRepresentation: 'y^2 \\ge y', machineReadableRepresentation: 'y**2 >= y',
    conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'all of it', reviewMarks: FULL_MARKS,
    reviewedOriginalHash: contentDigest('y^2 \\ge y'),
    reviewedMachineReadableHash: contentDigest('y**2 >= y'),
    reviewedSemanticsHash: 'any-nonempty-hash-is-enough-here',
    evidence: ['comparison'],
  });
  const e = eligibility({ ...contract, transcription: { ...other, extractionId: 'e1' } });
  assert.equal(e.layers[LAYER.TRANSCRIPTION].met, false);
  assert.ok(e.layers[LAYER.TRANSCRIPTION].missing.some((m) => /not the extracted statement/.test(m)));
});

/* --------------------------- D-U4-04 · the review is bound to what was reviewed */

test('D-U4-04: swapping the content under a signed review loses the establishment', () => {
  const reviewedOriginal = 'x + y = 0';
  const swapped = transcriptionRecord({
    id: 't1', originalRepresentation: reviewedOriginal,
    machineReadableRepresentation: 'Eq(x * y, 1)',   // NOT what was reviewed
    conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'the equation', reviewMarks: FULL_MARKS,
    reviewedOriginalHash: contentDigest(reviewedOriginal),
    reviewedMachineReadableHash: contentDigest('Eq(x + y, 0)'),
    evidence: ['comparison'],
  });
  assert.equal(swapped.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(swapped.statusForced, /names different content/);
  assert.equal(swapped.reviewIsBoundToContent, false);
});

test('D-U4-04: a review that names no content at all establishes nothing', () => {
  const t = transcriptionRecord({
    id: 't1', originalRepresentation: LATEX, machineReadableRepresentation: MACHINE,
    conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'all of it', reviewMarks: FULL_MARKS,
    evidence: ['comparison'],
  });
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(t.statusForced, /does not name the content it covers/);
});

test('D-U4-04: the hashing rule is byte equality and admits what that costs', () => {
  assert.equal(HASH_RULE.normalisation, 'NONE');
  assert.notEqual(contentDigest('x + 1'), contentDigest('x+1'));
  assert.match(HASH_RULE.consequence, /under-claims, never over-claims/);
});

/* --------------------------------- D-U4-05 · a partial review stays partial */

test('D-U4-05: a review of the equation alone does not cover the statement', () => {
  const t = transcriptionRecord({
    id: 't1', originalRepresentation: LATEX, machineReadableRepresentation: MACHINE,
    conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer',
    reviewScope: 'the equation only; the quantifiers were NOT reviewed',
    reviewMarks: { formula: REVIEW_MARK.REVIEWED, quantifiers: REVIEW_MARK.NOT_REVIEWED },
    reviewedOriginalHash: contentDigest(LATEX),
    reviewedMachineReadableHash: contentDigest(MACHINE),
    reviewedSemanticsHash: 'any-nonempty-hash-is-enough-here',
    evidence: ['comparison'],
  });
  assert.equal(t.reviewCoverage, REVIEW_COVERAGE.PARTIAL);
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(t.statusForced, /partial review/i);
  assert.ok(t.reviewScopeStructured.notReviewed.includes('quantifiers'));
});

test('D-U4-05: the gate re-reads coverage, so a hand-made record cannot smuggle a partial review past it', () => {
  // transcriptionRecord would have downgraded this. A plain object never went
  // through it, which is the whole of D-U4-01 applied one layer down: the gate
  // must check for itself and not rely on the producer having run.
  const { contract } = complete();
  const handMade = {
    ...contract.transcription,
    reviewCoverage: REVIEW_COVERAGE.PARTIAL,
    reviewScopeStructured: { marks: {}, notReviewed: ['quantifiers', 'scope'], inference: 'NONE' },
  };
  const e = eligibility({ ...contract, transcription: handMade });
  assert.equal(e.layers[LAYER.TRANSCRIPTION].met, false);
  assert.equal(e.layers[LAYER.TRANSCRIPTION].reviewCoverage, REVIEW_COVERAGE.PARTIAL);
  assert.ok(e.layers[LAYER.TRANSCRIPTION].missing.some((m) => /review coverage is PARTIAL/.test(m)));
  assert.equal(e.attribution, ATTRIBUTION.HOLD);
});

test('D-U4-05: the gate also re-reads the content binding', () => {
  const { contract } = complete();
  const handMade = { ...contract.transcription, reviewIsBoundToContent: false };
  const e = eligibility({ ...contract, transcription: handMade });
  assert.equal(e.layers[LAYER.TRANSCRIPTION].met, false);
  assert.ok(e.layers[LAYER.TRANSCRIPTION].missing.some((m) => /not bound to the content/.test(m)));
});

test('D-U4-05: the written sentence is kept, and is not what the gate reads', () => {
  const { contract } = complete();
  assert.equal(contract.transcription.reviewScope, 'all of it');
  assert.equal(contract.transcription.reviewCoverage, REVIEW_COVERAGE.WHOLE_STATEMENT);
  assert.match(contract.transcription.reviewScopeStructured.inference, /no sentence is parsed/);
});

/* ---------------------------------------- H06 · the report names its evidence */

test('H06: a passing report says whose reading it rests on', () => {
  const { contract } = complete();
  const report = buildReport({
    subject: 'Theorem 1', source: { identifier: 'test:p' }, engine: { name: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }], contract,
  });
  // Since D-U4-06 this item carries no execution record, so the verdict is
  // HOLD however complete the source contract is - that is the fix working.
  // What H06 is about is whether the report NAMES its evidence, and it does.
  assert.equal(report.attribution.verdict, ATTRIBUTION.HOLD);
  assert.ok(report.attribution.unboundItems.includes('c'));
  assert.equal(report.attribution.evidence.kind, EVIDENCE_KIND.HUMAN_REVIEW);
  assert.equal(report.attribution.evidence.createdBy, 'A. Reviewer');
  assert.equal(report.attribution.evidence.pcsIndependentlyConfirmed, false);
  assert.match(report.attribution.warning, /HUMAN_REVIEW/);
  assert.match(report.attribution.warning, /did not independently confirm/);

  const markdown = toMarkdown(report);
  assert.match(markdown, /HUMAN_REVIEW/);
  assert.match(markdown, /A\. Reviewer/);
  assert.match(markdown, /Independent confirmation by PCS: \*\*none\*\*/);
  // And the denial must not be written in a form that reads as the claim.
  assert.ok(!/PCS (?:has )?(?:independently )?(?:confirmed|established|verified) (?:the )?(?:semantic )?equivalen/i.test(markdown));
  assert.match(markdown, /parse quantifiers or analyse the scope/);
});

test('H06: PCS computation and a human reading are not the same evidence', () => {
  assert.match(evidenceProvenance(null).kindMeans, /No evidence/);
  assert.match(EVIDENCE_KIND.PCS_COMPUTED, /PCS_COMPUTED/);
  const { contract } = complete();
  const p = evidenceProvenance(contract.transcription);
  assert.equal(p.kind, EVIDENCE_KIND.HUMAN_REVIEW);
  assert.match(p.kindMeans, /PCS did not confirm it and cannot/);
});

/* ------------------------------- H09 / P1-B · what a public view may contain */

test('P1-B: the publishable view withholds the document and keeps the hash', () => {
  const { record } = complete();
  const view = publishableRecord(record);
  const text = JSON.stringify(view);
  assert.ok(!text.includes('PCS-RESTRICTED-CANARY-7f3a21'), 'the document body must not be in a publishable view');
  assert.ok(!text.includes(LATEX.replace(/\\/g, '\\\\')), 'nor the extracted formula body');
  assert.equal(view.sourceTextWithheld, true);
  assert.equal(view.source.sha256, record.source.sha256);
  assert.equal(view.extractions[0].latexHash, contentDigest(LATEX));
  assert.equal(view.transcriptions[0].reviewer, 'A. Reviewer');
});

test('P1-B: it is a whitelist, so a field added later is withheld by default', () => {
  const { record } = complete();
  const withNewField = { ...record, source: { ...record.source, secretlyAddedLater: 'PCS-RESTRICTED-CANARY-7f3a21' } };
  const view = publishableRecord(withNewField);
  assert.ok(!JSON.stringify(view).includes('secretlyAddedLater'));
  assert.ok(!PUBLISHABLE_FIELDS.source.includes('content'));
  assert.ok(PUBLISHABLE_FIELDS.neverPublished.includes('content'));
  assert.match(view.notASandbox, /cannot govern a program that reads/);
});

test('P1-B: a report carries no document text either', () => {
  const { contract } = complete();
  const report = buildReport({
    subject: 'Theorem 1', source: { identifier: 'test:p', sha256: contract.source.sha256 },
    engine: { name: 'mvl' }, items: [{ check: 'c', status: 'HOLD' }], contract,
  });
  assert.ok(!toJSON(report).includes('PCS-RESTRICTED-CANARY-7f3a21'));
  assert.ok(!toMarkdown(report).includes('PCS-RESTRICTED-CANARY-7f3a21'));
});

/* -------------------------------------------- and the thing that must not move */

test('computing is still free, whatever the contract says', () => {
  const e = eligibility({});
  assert.equal(e.mayComputeIndependently, true);
  const held = eligibility({ source: { sha256: 'a', version: 'v' } });
  assert.equal(held.mayComputeIndependently, true);
  const annotated = attributeResult({ status: 'FALSE_WITH_WITNESS', witness: { x: '1/2' } }, held);
  assert.equal(annotated.status, 'FALSE_WITH_WITNESS');
  assert.deepEqual(annotated.witness, { x: '1/2' });
  assert.equal(annotated.aboutTheInputAsGiven, true);
  assert.equal(annotated.aboutTheOriginalClaim, false);
});
