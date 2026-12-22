/* PCS-MVL U4 phase 1 · the source and semantic contract.
 *
 * What these tests are, and are not. They check that the CONTRACT behaves:
 * that an unestablished permission is not derived, that a declared
 * equivalence is not believed, and that a result is not attributed to a paper
 * whose claim never reached the engines. They do NOT check that PCS reads
 * quantifiers, because it does not, and a passing suite here is not evidence
 * that it does.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PERMISSION, EQUIVALENCE_STATUS, EQUIVALENCE_BASIS, ATTRIBUTION, LAYER,
  SEMANTIC_FIELD, QUANTIFIER,
  licenceTriple, mayPublishSourceText, transcriptionRecord, semanticRecord,
  eligibility, attributeResult, ContractError,
  REVIEW_MARK, REVIEW_COVERAGE, contentDigest, contractVerdict, wasComputedHere, semanticSnapshotHash,
  evidenceProvenance, publishableRecord, PUBLISHABLE_FIELDS, EVIDENCE_KIND, HASH_RULE,
} from './source-contract.mjs';
import { registerPaper, addExtraction, addTranscription, mayPublishText } from './paper-registry.mjs';
import { classifyInput, importSource, SOURCE_KIND, IMPORT_STATUS } from './import-paper.mjs';
import { buildReport } from './verification-report.mjs';

/* A contract that genuinely holds: one source, the bytes it was hashed from,
 * an extraction bound to it, a transcription of that extraction, and a review
 * that names the bytes it covered. Built once so the stricter gate is
 * exercised through the real registry rather than through hand-made objects.
 */
const CONTENT = 'Theorem. For every real x, x^2 >= x is PCS-TEST-BODY-GAMMA.';
const LATEX = 'x^2 \\ge x';
const MACHINE = 'x**2 >= x';

function completeContract() {
  const semantics = semanticRecord({
    quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }],
    quantifierScope: 'over the reals', boundVariables: ['x'],
    assumptions: ['x is real'], domain: 'REAL',
  });
  let record = registerPaper({
    id: 'pc', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v2',
    sourceUrl: 'https://example.org/pc', sourceKind: 'LATEX', sourceLicense: 'self-authored test text',
    retrievalTimestamp: '2026-01-01T00:00:00.000Z', content: CONTENT,
    permissions: { localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'written for this test' },
  });
  record = addExtraction(record, {
    id: 'e1', kind: 'THEOREM', latex: LATEX, producedBy: 'ORIGINAL_LATEX',
    equationNumber: '1', status: 'EXTRACTION_VERIFIED',
  });
  record = addTranscription(record, {
    extractionId: 'e1', id: 't1', originalRepresentation: LATEX,
    machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer',
    reviewScope: 'the inequality, its domain, its assumptions, its quantifier and its scope',
    reviewMarks: {
      formula: REVIEW_MARK.REVIEWED, domain: REVIEW_MARK.REVIEWED,
      assumptions: REVIEW_MARK.REVIEWED, quantifiers: REVIEW_MARK.REVIEWED,
      scope: REVIEW_MARK.REVIEWED,
    },
    reviewedOriginalHash: contentDigest(LATEX),
    reviewedMachineReadableHash: contentDigest(MACHINE),
    reviewedSemanticsHash: semanticSnapshotHash(semantics),
    evidence: ['side-by-side comparison recorded 2026-12-22'],
  });
  return {
    record,
    source: record.source,
    content: CONTENT,
    extraction: record.extractions[0],
    transcription: record.transcriptions[0],
    licence: record.source.permissions,
    semantics,
  };
}

/* ------------------------------------------------------- 02 licence triple */

test('every permission defaults to NOT_ESTABLISHED', () => {
  const t = licenceTriple();
  assert.equal(t.obtain.status, PERMISSION.NOT_ESTABLISHED);
  assert.equal(t.localAnalysis.status, PERMISSION.NOT_ESTABLISHED);
  assert.equal(t.redistribute.status, PERMISSION.NOT_ESTABLISHED);
});

test('one permission does not imply another', () => {
  // arXiv's non-exclusive licence: obtainable and readable, NOT redistributable.
  const t = licenceTriple({
    licenceName: 'arXiv nonexclusive-distrib 1.0',
    obtain: PERMISSION.ESTABLISHED, obtainBasis: 'published on arXiv',
    localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'reading a published paper',
  });
  assert.equal(t.obtain.status, PERMISSION.ESTABLISHED);
  assert.equal(t.localAnalysis.status, PERMISSION.ESTABLISHED);
  // The one that matters for a public repository stays unestablished.
  assert.equal(t.redistribute.status, PERMISSION.NOT_ESTABLISHED);
  assert.equal(t.inferenceBetweenPermissions, 'NONE');
  assert.equal(mayPublishSourceText(t), false);
});

test('a permission claimed without a basis is refused', () => {
  assert.throws(() => licenceTriple({ redistribute: PERMISSION.ESTABLISHED }),
                (e) => e instanceof ContractError && e.code === 'INVALID_FIELD');
});

test('security and confirmation fields are not licences', () => {
  const record = registerPaper({
    id: 'p1', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v1',
    sourceUrl: 'https://example.org/p1', sourceKind: 'LATEX',
    sourceLicense: 'all rights reserved', retrievalTimestamp: '2026-01-01T00:00:00.000Z',
    content: '\\begin{theorem}x\\end{theorem}',
  });
  // SOURCE_VERIFIED and contentIsUntrusted are both set...
  assert.equal(record.source.status, 'SOURCE_VERIFIED');
  assert.equal(record.source.contentIsUntrusted, true);
  // ...and neither has granted anything.
  assert.equal(record.source.permissions.localAnalysis.status, PERMISSION.NOT_ESTABLISHED);
  assert.equal(mayPublishText(record), false);
});

/* ------------------------------------------------- 03 semantic equivalence */

test('a caller cannot declare equivalence into existence', () => {
  const t = transcriptionRecord({
    id: 't1', originalRepresentation: 'every zero has real part 1/2',
    machineReadableRepresentation: 'Eq(re(s), 1/2)', conversionMethod: 'by hand',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
  });
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.equal(t.equivalenceRequested, EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE);
  assert.match(t.statusForced, /Declaring equivalence is not evidence/);
});

test('an AI reading never establishes equivalence', () => {
  const t = transcriptionRecord({
    id: 't2', originalRepresentation: 'o', machineReadableRepresentation: 'm',
    conversionMethod: 'model transcription',
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.AI_ASSISTED,
    reviewer: 'a language model', reviewScope: 'the whole statement',
    evidence: ['the model said so'],
  });
  // Reviewer, scope and evidence are all present. The basis still decides.
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(t.statusForced, /whoever asks/);
});

test('a formal basis cannot be claimed in a build with no formal checker', () => {
  const t = transcriptionRecord({
    id: 't3', originalRepresentation: 'o', machineReadableRepresentation: 'm',
    conversionMethod: 'c', equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.FORMAL_PROOF,
    reviewer: 'lean', reviewScope: 'all', evidence: ['a .olean'],
  });
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(t.statusForced, /Lean is not installed/);
});

test('a human review without a stated scope establishes nothing', () => {
  const t = transcriptionRecord({
    id: 't4', originalRepresentation: 'o', machineReadableRepresentation: 'm',
    conversionMethod: 'c', equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', evidence: ['side-by-side comparison'],
  });
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.match(t.statusForced, /scope is unstated/);
});

test('a complete human review does establish it, within its scope', () => {
  const t = transcriptionRecord({
    id: 't5', originalRepresentation: 'x squared is at least x for every real x',
    machineReadableRepresentation: 'x**2 >= x', conversionMethod: 'by hand',
    tool: 'none', toolVersion: null,
    equivalence: EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer',
    reviewScope: 'the inequality and its universal quantifier over the reals; NOT the surrounding lemma',
    reviewMarks: { wholeStatement: REVIEW_MARK.REVIEWED },
    reviewedOriginalHash: contentDigest('x squared is at least x for every real x'),
    reviewedMachineReadableHash: contentDigest('x**2 >= x'),
    reviewedSemanticsHash: 'any-nonempty-hash-is-enough-here',
    evidence: ['side-by-side comparison recorded 2026-12-22'],
  });
  assert.equal(t.equivalence, EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE);
  assert.equal(t.statusForced, null);
  assert.match(t.means, /within that scope|WITHIN THAT SCOPE|for the scope/i);
});

/* ----------------------------------------------------- semantics recording */

test('an empty semantic record says each field is NOT_STATED', () => {
  const r = semanticRecord();
  assert.equal(r.recorded.quantifiers, SEMANTIC_FIELD.NOT_STATED);
  assert.equal(r.recorded.quantifierScope, SEMANTIC_FIELD.NOT_STATED);
  assert.equal(r.recorded.assumptions, SEMANTIC_FIELD.NOT_STATED);
});

test('recording a quantifier is not analysing one', () => {
  const r = semanticRecord({
    freeVariables: ['s'], boundVariables: [], parameters: [],
    quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 's' }],
    quantifierScope: 'over the non-trivial zeros',
    domain: 'COMPLEX', assumptions: ['chi is primitive'],
  });
  assert.equal(r.recorded.quantifiers, SEMANTIC_FIELD.RECORDED);
  // The whole point of rule 4.
  assert.equal(r.analysisCapability, 'NOT_ESTABLISHED');
  assert.match(r.analysisCapabilityMeans, /no quantifier parser/);
});

/* ------------------------------------------------------- 04 eligibility */

test('with no source claimed, attribution does not arise and computing is free', () => {
  const e = eligibility({});
  assert.equal(e.attribution, ATTRIBUTION.NOT_APPLICABLE);
  assert.equal(e.mayComputeIndependently, true);
});

test('an incomplete contract holds attribution and still permits computation', () => {
  const e = eligibility({
    source: { sha256: 'abc', version: 'v2' },
    licence: licenceTriple({ localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'published' }),
    extraction: { status: 'EXTRACTION_VERIFIED' },
    transcription: transcriptionRecord({
      id: 't', originalRepresentation: 'o', machineReadableRepresentation: 'm', conversionMethod: 'c',
    }),
    semantics: semanticRecord(),
  });
  assert.equal(e.attribution, ATTRIBUTION.HOLD);
  assert.equal(e.mayComputeIndependently, true);
  assert.ok(e.unmetLayers.includes(LAYER.TRANSCRIPTION));
  assert.ok(e.unmetLayers.includes(LAYER.SEMANTICS));
});

test('an inconsistent transcription forbids attribution, not research', () => {
  const e = eligibility({
    source: { sha256: 'abc', version: 'v2' },
    licence: licenceTriple({ localAnalysis: PERMISSION.ESTABLISHED, localAnalysisBasis: 'published' }),
    extraction: { status: 'EXTRACTION_VERIFIED' },
    transcription: transcriptionRecord({
      id: 't', originalRepresentation: 'o', machineReadableRepresentation: 'm', conversionMethod: 'c',
      equivalence: EQUIVALENCE_STATUS.INCONSISTENT,
    }),
    semantics: semanticRecord({ quantifiers: [{ kind: QUANTIFIER.UNIVERSAL, variable: 'x' }], quantifierScope: 's', boundVariables: ['n'], assumptions: ['a'], domain: 'REAL' }),
  });
  assert.equal(e.attribution, ATTRIBUTION.FORBIDDEN);
  assert.equal(e.mayComputeIndependently, true);
  assert.match(e.attributionMeans, /legitimate research/);
});

test('a complete contract attributes within the evidence scope', () => {
  const e = eligibility(completeContract());
  assert.equal(e.attribution, ATTRIBUTION.WITHIN_EVIDENCE_SCOPE);
  assert.deepEqual(e.unmetLayers, []);
  // And even here, the capability has not changed.
  assert.equal(e.analysisCapability.quantifier, 'NOT_ESTABLISHED');
});

test('a missing local-analysis permission alone holds the source layer', () => {
  const e = eligibility({ source: { sha256: 'abc', version: 'v2' } });
  assert.equal(e.layers[LAYER.SOURCE].met, false);
  assert.ok(e.layers[LAYER.SOURCE].missing.some((m) => /local-analysis/.test(m)));
});

/* ------------------------------------------------------ result attribution */

test('attribution annotates a result and changes none of its findings', () => {
  const engineResult = Object.freeze({
    status: 'FALSE_WITH_WITNESS', witness: { x: '1/2' }, sides: { lhs: '1/4', rhs: '1/2' },
  });
  const annotated = attributeResult(engineResult, eligibility({ source: { sha256: 'a', version: 'v' } }));
  assert.equal(annotated.status, 'FALSE_WITH_WITNESS');
  assert.deepEqual(annotated.witness, { x: '1/2' });
  assert.deepEqual(annotated.sides, { lhs: '1/4', rhs: '1/2' });
  assert.equal(annotated.attribution, ATTRIBUTION.HOLD);
  assert.equal(annotated.aboutTheOriginalClaim, false);
  assert.equal(annotated.aboutTheInputAsGiven, true);
});

/* ---------------------------------------------------- 05 import tightening */

test('legitimate single formulas still classify as formulas', () => {
  for (const text of ['x**2 >= x', 'sqrt(x**2) = x', 'Eq((x**2-4)/(x-2), x+2)',
                      '\\int_0^1 f(x) dx = 0', 'Ne(1/x, 0)', 'zeta(s) = 0']) {
    assert.equal(classifyInput(text).kind, SOURCE_KIND.FORMULA, text);
  }
});

test('a short theorem in prose is not silently a formula', () => {
  const grh = 'Let $q \\ge 1$ be an integer and let $\\chi$ be a primitive Dirichlet '
    + 'character modulo $q$. Then every zero $s$ of $L(s,\\chi)$ with $0 < \\Re s < 1$ '
    + 'has real part 1/2.';
  assert.equal(classifyInput(grh).kind, SOURCE_KIND.PROSE_STATEMENT);
  const imported = importSource(grh);
  assert.equal(imported.status, IMPORT_STATUS.EXTRACTION_HOLD.id);
  assert.match(imported.whatThisMeans, /conditions, quantifiers and a scope/);
});

test('the prose refusal says what to do instead', () => {
  const imported = importSource('Suppose f is continuous. Then for every x there exists y with f(y) = x.');
  assert.equal(imported.status, IMPORT_STATUS.EXTRACTION_HOLD.id);
  assert.ok(imported.whatToDoInstead.length >= 2);
});

/* ------------------------------------------------------------- 06 reports */

test('a report with no contract claims nothing about an original paper', () => {
  const report = buildReport({
    subject: 'an inequality', source: { identifier: 'typed by hand' },
    engine: { name: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }],
  });
  assert.equal(report.attribution.verdict, 'NOT_APPLICABLE');
  assert.equal(report.attribution.aboutTheOriginalClaim, false);
  assert.equal(report.attribution.aboutTheInputAsGiven, true);
});

test('a report on an incomplete contract warns that it is about the transcription', () => {
  const report = buildReport({
    subject: 'arXiv:2611.38136v2 Theorem 1', source: { identifier: 'arXiv:2611.38136v2' },
    engine: { name: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }],
    contract: { source: { sha256: 'a', version: 'v2' } },
  });
  assert.equal(report.attribution.verdict, ATTRIBUTION.HOLD);
  assert.match(report.attribution.warning, /establish nothing about what the author wrote/);
  assert.equal(report.attribution.analysisCapability.quantifier, 'NOT_ESTABLISHED');
});

/* -------------------------------------------------------- registry wiring */

test('a transcription of nothing is refused', () => {
  const record = registerPaper({
    id: 'p2', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v1',
    sourceUrl: 'https://example.org/p2', sourceKind: 'LATEX', sourceLicense: 'x',
    retrievalTimestamp: '2026-01-01T00:00:00.000Z', content: 'body',
  });
  assert.throws(() => addTranscription(record, {
    extractionId: 'nope', id: 't', originalRepresentation: 'o',
    machineReadableRepresentation: 'm', conversionMethod: 'c',
  }), (e) => e.code === 'UNKNOWN_EXTRACTION');
});

test('the registry keeps transcriptions without touching the source', () => {
  let record = registerPaper({
    id: 'p3', title: 'T', authors: ['A'], publicationDate: '2026-01-01', version: 'v1',
    sourceUrl: 'https://example.org/p3', sourceKind: 'LATEX', sourceLicense: 'x',
    retrievalTimestamp: '2026-01-01T00:00:00.000Z', content: 'body',
  });
  const hashBefore = record.source.sha256;
  record = addExtraction(record, {
    id: 'e1', kind: 'THEOREM', latex: 'x^2 \\ge x', producedBy: 'ORIGINAL_LATEX',
    sourceExcerpt: 'x^2 \\ge x', status: 'EXTRACTION_VERIFIED',
  });
  record = addTranscription(record, {
    extractionId: 'e1', id: 't1', originalRepresentation: 'x^2 \\ge x',
    machineReadableRepresentation: 'x**2 >= x', conversionMethod: 'by hand',
  });
  assert.equal(record.transcriptions.length, 1);
  assert.equal(record.transcriptions[0].equivalence, EQUIVALENCE_STATUS.NOT_ESTABLISHED);
  assert.equal(record.source.sha256, hashBefore);
  assert.ok(Object.isFrozen(record.source));
});
