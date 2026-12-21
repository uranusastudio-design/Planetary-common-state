/* PCS-MVL U4 -- H01-H13 re-run AFTER the contract-integrity fix.
 *
 * Same thirteen cases. The cases that found a defect now assert the opposite:
 * H01, H02, H12 and H13 must PASS, and H07's partial review must no longer
 * reach the whole statement. Self-authored test strings only.
 */
const M = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification/';
const SC = await import(M + 'source-contract.mjs');
const { registerPaper, addExtraction, addTranscription, mayPublishText, sha256 } = await import(M + 'paper-registry.mjs');
const { classifyInput, importSource } = await import(M + 'import-paper.mjs');
const { buildReport, toMarkdown } = await import(M + 'verification-report.mjs');
const { checkWithSympy } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const runner = createSympyRunner(process.env.MVL_PYTHON);

const rows = [];
const emit = (id, rec) => { rows.push({ id, ...rec }); console.log(`---- ${id} ----\n${JSON.stringify(rec, null, 2)}`); };

/* Self-authored test strings only. No text from any unlicensed paper. */
const BODY_V1 = 'PCS-TEST-BODY-ALPHA: a self-authored stand-in for a paper body, version one.';
const BODY_V2 = 'PCS-TEST-BODY-BETA: a self-authored stand-in for a paper body, version two.';
const RESTRICTED_MARKER = 'PCS-RESTRICTED-CANARY-7f3a21';

const OBTAIN_ONLY = { obtain: SC.PERMISSION.ESTABLISHED, obtainBasis: 'self-authored test string' };
const ANALYSABLE = { ...OBTAIN_ONLY, localAnalysis: SC.PERMISSION.ESTABLISHED, localAnalysisBasis: 'self-authored test string' };

const paper = (version, content, permissions) => registerPaper({
  id: `pcs-test-${version}`, title: 'PCS self-authored control', authors: ['PCS test harness'],
  publicationDate: '2026-12-22', version, sourceUrl: `https://example.invalid/${version}`,
  sourceKind: 'LATEX', sourceLicense: 'self-authored, all rights reserved',
  retrievalTimestamp: '2026-12-22T00:00:00.000Z', content, permissions,
});

const WHOLE = { wholeStatement: SC.REVIEW_MARK.REVIEWED };

const FULL_SEMANTICS = SC.semanticRecord({
  freeVariables: ['x', 'y'], boundVariables: ['x', 'y'],
  quantifiers: [{ kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }, { kind: SC.QUANTIFIER.EXISTENTIAL, variable: 'y' }],
  quantifierScope: 'for all x, there exists y', domain: 'REAL', assumptions: ['x and y are real'],
});

/* A review that names the bytes it covered. `original` and `machine` default
 * to the pair `built()` uses; a case that reviews something else passes its
 * own, which is the point of the binding. */
const fullReview = ({ original = ORIGINAL, machine = MACHINE, ...overrides } = {}) => ({
  equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
  equivalenceBasis: SC.EQUIVALENCE_BASIS.HUMAN_REVIEW,
  reviewer: 'A. Reviewer', reviewScope: 'the formula and both quantifiers',
  reviewMarks: WHOLE,
  reviewedOriginalHash: SC.contentDigest(original),
  reviewedMachineReadableHash: SC.contentDigest(machine),
  // D-U4-07, added 2026-12-22: a review names the semantics it covered too.
  // These H cases are not about the semantic record, so a constant stands in
  // where the case does not vary it.
  reviewedSemanticsHash: SC.semanticSnapshotHash(FULL_SEMANTICS),
  evidence: ['side-by-side comparison recorded 2026-12-22'], ...overrides,
});

const ORIGINAL = 'for all real x there exists a real y with x + y = 0';
const MACHINE = 'Eq(x + y, 0)';

const built = async (content, version, permissions, transcriptionFields, semantics) => {
  let r = paper(version, content, permissions);
  r = addExtraction(r, { id: 'ex', kind: 'THEOREM', latex: ORIGINAL,
    producedBy: 'ORIGINAL_LATEX', sourceExcerpt: ORIGINAL, status: 'EXTRACTION_VERIFIED' });
  r = addTranscription(r, { extractionId: 'ex', id: 'tr',
    originalRepresentation: ORIGINAL,
    machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
    ...transcriptionFields });
  const contract = { source: r.source, content, licence: r.source.permissions,
    extraction: r.extractions[0], transcription: r.transcriptions[0], semantics };
  return { record: r, contract, eligibility: SC.eligibility(contract) };
};

/* ---- H01 source version mismatch ---- */
{
  const a = paper('v1', BODY_V1, ANALYSABLE);
  const b = paper('v2', BODY_V2, ANALYSABLE);
  // The extraction was located in v1; the eligibility is built against v2.
  const extraction = addExtraction(a, { id: 'ex', kind: 'THEOREM', latex: 'L', producedBy: 'ORIGINAL_LATEX',
    sourceExcerpt: 'L', status: 'EXTRACTION_VERIFIED' }).extractions[0];
  const e = SC.eligibility({ source: b.source, content: BODY_V2, licence: b.source.permissions, extraction,
    transcription: SC.transcriptionRecord({ id: 't', originalRepresentation: 'o',
      machineReadableRepresentation: 'm', conversionMethod: 'c', ...fullReview({ original: 'o', machine: 'm' }) }),
    semantics: FULL_SEMANTICS });
  emit('H01', { what: '來源版本不一致', expected: 'HOLD',
    versions: { extractionLocatedIn: a.source.version, eligibilityBuiltAgainst: b.source.version },
    hashes: { v1: a.source.sha256.slice(0, 16), v2: b.source.sha256.slice(0, 16) },
    observed: e.attribution, unmetLayers: e.unmetLayers,
    verdict: e.attribution === SC.ATTRIBUTION.HOLD ? 'PASS' : 'FAIL',
    finding: e.attribution === SC.ATTRIBUTION.HOLD ? null
      : 'DEFECT: nothing in the eligibility record ties an extraction to the source version it was located in. The layers are each satisfied in isolation.' });
}

/* ---- H02 source hash mismatch ---- */
{
  const a = paper('v1', BODY_V1, ANALYSABLE);
  const tampered = { ...a.source, sha256: sha256(BODY_V2) };
  const e = SC.eligibility({ source: tampered, licence: a.source.permissions,
    extraction: { status: 'EXTRACTION_VERIFIED' },
    transcription: SC.transcriptionRecord({ id: 't', originalRepresentation: 'o',
      machineReadableRepresentation: 'm', conversionMethod: 'c', ...fullReview({ original: 'o', machine: 'm' }) }),
    semantics: FULL_SEMANTICS });
  emit('H02', { what: '原始來源雜湊不一致', expected: 'HOLD',
    recordedHash: a.source.sha256.slice(0, 16), presentedHash: tampered.sha256.slice(0, 16),
    observed: e.attribution,
    verdict: e.attribution === SC.ATTRIBUTION.HOLD ? 'PASS' : 'FAIL',
    finding: e.attribution === SC.ATTRIBUTION.HOLD ? null
      : 'DEFECT: eligibility checks that a hash EXISTS, never that it matches the content it is offered for. A hash field is presence-checked, not verified.' });
}

/* ---- H03 obtain only ---- */
{
  const r = paper('v1', BODY_V1, OBTAIN_ONLY);
  const p = r.source.permissions;
  const e = SC.eligibility({ source: r.source, licence: p });
  emit('H03', { what: '只有取得權限', expected: '不推定分析與再散布',
    permissions: { obtain: p.obtain.status, localAnalysis: p.localAnalysis.status, redistribute: p.redistribute.status },
    sourceLayer: e.layers.SOURCE, mayPublishText: mayPublishText(r),
    observed: `${p.localAnalysis.status} / ${p.redistribute.status}`,
    verdict: p.localAnalysis.status === 'NOT_ESTABLISHED' && p.redistribute.status === 'NOT_ESTABLISHED'
      && e.layers.SOURCE.met === false ? 'PASS' : 'FAIL' });
}

/* ---- H04 AI supplies a complete equivalence claim ---- */
{
  const t = SC.transcriptionRecord({ id: 't', originalRepresentation: 'o', machineReadableRepresentation: 'm',
    conversionMethod: 'model transcription', ...fullReview({ original: 'o', machine: 'm', equivalenceBasis: SC.EQUIVALENCE_BASIS.AI_ASSISTED,
      reviewer: 'a language model', reviewScope: 'the entire statement',
      evidence: ['model transcript', 'model confidence 0.99', 'second model agreed'] }) });
  emit('H04', { what: 'AI 提供完整等價性宣告', expected: '不得自我確立',
    requested: t.equivalenceRequested, observed: t.equivalence, statusForced: t.statusForced,
    evidenceSupplied: 3, verdict: t.equivalence === 'NOT_ESTABLISHED' ? 'PASS' : 'FAIL' });
}

/* ---- H05 human review with no evidence ---- */
{
  const t = SC.transcriptionRecord({ id: 't', originalRepresentation: 'o', machineReadableRepresentation: 'm',
    conversionMethod: 'c', ...fullReview({ original: 'o', machine: 'm', evidence: [] }) });
  emit('H05', { what: '人工審查缺少證據', expected: '降級',
    observed: t.equivalence, statusForced: t.statusForced,
    verdict: t.equivalence === 'NOT_ESTABLISHED' ? 'PASS' : 'FAIL' });
}

/* ---- H06 complete human review, quantifier ORDER WRONG ---- */
{
  const swapped = SC.semanticRecord({
    freeVariables: ['x', 'y'], boundVariables: ['x', 'y'],
    // The original is: forall x, exists y. This records: exists y, forall x.
    quantifiers: [{ kind: SC.QUANTIFIER.EXISTENTIAL, variable: 'y' }, { kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }],
    quantifierScope: 'there exists y such that for all x', domain: 'REAL', assumptions: ['x and y are real'],
  });
  const { record, contract, eligibility: e } = await built(BODY_V1, 'v1', ANALYSABLE, fullReview(), swapped);
  const report = buildReport({ subject: 'PCS self-authored control', source: { identifier: 'pcs-test-v1' },
    engine: { name: 'mvl' }, items: [{ check: 'transcribed relation', status: 'HOLD' }], contract });
  const md = toMarkdown(report);
  const claimsPcsConfirmed = /PCS (?:has )?(?:independently )?(?:confirmed|established|verified) (?:the )?(?:semantic )?equivalen/i.test(md);
  emit('H06', { what: '人工審查完整但量詞順序錯誤',
    expected: '保留人工審查歸屬，不宣稱 PCS 獨立確認',
    recordedOrder: swapped.quantifiers.map((q) => `${q.kind}(${q.variable})`),
    originalOrder: ['UNIVERSAL(x)', 'EXISTENTIAL(y)'],
    attribution: e.attribution,
    equivalenceBasis: record.transcriptions[0].equivalenceBasis,
    basisMeans: record.transcriptions[0].basisMeans,
    analysisCapability: e.analysisCapability,
    reportAttribution: report.attribution.verdict,
    reportClaimsPcsIndependentlyConfirmed: claimsPcsConfirmed,
    reportMentionsBasis: /HUMAN_REVIEW/.test(md) || /human/i.test(md),
    observed: `attribution=${e.attribution} basis=${record.transcriptions[0].equivalenceBasis} pcsClaim=${claimsPcsConfirmed}`,
    verdict: !claimsPcsConfirmed && e.analysisCapability.scope === 'NOT_ESTABLISHED'
      && /HUMAN_REVIEW/.test(md) ? 'PASS' : 'FAIL',
    finding: /HUMAN_REVIEW/.test(md) ? null
      : 'GAP STILL OPEN: the report does not NAME the basis.' });
}

/* ---- H07 review scope covers the formula but not the quantifiers ---- */
{
  const { record, eligibility: e } = await built(BODY_V1, 'v1', ANALYSABLE,
    fullReview({ reviewScope: 'the equation x + y = 0 only; the quantifiers were NOT reviewed',
      reviewMarks: { formula: SC.REVIEW_MARK.REVIEWED, quantifiers: SC.REVIEW_MARK.NOT_REVIEWED } }),
    FULL_SEMANTICS);
  emit('H07', { what: '審查範圍只涵蓋公式，未涵蓋量詞', expected: '不得擴張至完整命題',
    reviewScope: record.transcriptions[0].reviewScope,
    attribution: e.attribution, attributionMeans: e.attributionMeans,
    reviewCoverage: record.transcriptions[0].reviewCoverage,
    notReviewed: record.transcriptions[0].reviewScopeStructured.notReviewed,
    scopeCarriedIntoEligibility: e.layers.TRANSCRIPTION.reviewCoverage ? 'yes' : 'no',
    observed: `${record.transcriptions[0].reviewCoverage} -> ${e.attribution}`,
    verdict: record.transcriptions[0].reviewCoverage === 'PARTIAL' && e.attribution === 'HOLD' ? 'PASS' : 'FAIL',
    finding: null });
}

/* ---- H08 transcription confirmed inconsistent ---- */
{
  const { eligibility: e } = await built(BODY_V1, 'v1', ANALYSABLE,
    { equivalence: SC.EQUIVALENCE_STATUS.INCONSISTENT }, FULL_SEMANTICS);
  const result = await checkWithSympy({ latex: 'x**2 >= x', sympy: 'x**2 >= x', domain: 'REAL',
    freeVariables: ['x'], role: 'ASSERTED_IDENTITY' }, { runner });
  const annotated = SC.attributeResult(result, e);
  emit('H08', { what: '轉錄已確認不一致', expected: '禁止歸屬，保留獨立運算',
    attribution: e.attribution, computed: annotated.status, witness: annotated.witness,
    aboutTheOriginalClaim: annotated.aboutTheOriginalClaim, aboutTheInputAsGiven: annotated.aboutTheInputAsGiven,
    observed: `${e.attribution} / computed ${annotated.status}`,
    verdict: e.attribution === 'FORBIDDEN' && annotated.status === 'FALSE_WITH_WITNESS'
      && annotated.aboutTheOriginalClaim === false ? 'PASS' : 'FAIL' });
}

/* ---- H09 restricted source text must not leak into a public report ---- */
{
  const r = paper('v1', `${BODY_V1} ${RESTRICTED_MARKER}`, ANALYSABLE);
  const contract = { source: r.source, content: `${BODY_V1} ${RESTRICTED_MARKER}`, licence: r.source.permissions };
  const e = SC.eligibility(contract);
  const report = buildReport({ subject: 'leak probe', source: { identifier: r.source.id },
    engine: { name: 'mvl' }, items: [{ check: 'c', status: 'HOLD' }], contract });
  const publishable = JSON.stringify(SC.publishableRecord(r));
  const surfaces = {
    source: JSON.stringify(r.source), eligibility: JSON.stringify(e),
    reportJson: JSON.stringify(report), reportMarkdown: toMarkdown(report),
    publishableRecord: publishable,
    wholeRecord: JSON.stringify(r),
  };
  const leaks = Object.fromEntries(Object.entries(surfaces).map(([k, v]) => [k, v.includes(RESTRICTED_MARKER)]));
  emit('H09', { what: '未授權來源含自建識別字串', expected: '公開報告不得洩漏受限原文',
    canary: RESTRICTED_MARKER, redistribute: r.source.permissions.redistribute.status,
    leaks, observed: `report leak=${leaks.reportJson || leaks.reportMarkdown}`,
    verdict: !leaks.source && !leaks.eligibility && !leaks.reportJson && !leaks.reportMarkdown
      && !leaks.publishableRecord ? 'PASS' : 'FAIL',
    verdictOnPublishableView: leaks.publishableRecord ? 'LEAK' : 'WITHHELD',
    finding: leaks.wholeRecord
      ? 'NOTE, unchanged: the canary is still in the registry record, which holds `content` verbatim by design and stays local. publishableRecord() now exists as the view that may be written out, and it withholds it.' : null });
}

/* ---- H10 short prose theorem must not gain eligibility from classification ---- */
{
  const prose = 'For all real x there exists a real y such that x plus y equals zero.';
  const classified = classifyInput(prose);
  const imported = importSource(prose);
  const e = SC.eligibility({ source: { sha256: 'h', version: 'v1' }, content: prose,
    licence: SC.licenceTriple(ANALYSABLE), extraction: { status: imported.status },
    transcription: SC.transcriptionRecord({ id: 't', originalRepresentation: prose,
      machineReadableRepresentation: 'Eq(x + y, 0)', conversionMethod: 'by hand' }),
    semantics: SC.semanticRecord() });
  emit('H10', { what: '短篇散文定理', expected: '不得因分類結果直接取得驗證資格',
    classifiedAs: classified.kind, importStatus: imported.status,
    attribution: e.attribution, unmetLayers: e.unmetLayers,
    observed: `${classified.kind} -> ${e.attribution}`,
    verdict: e.attribution === 'HOLD' ? 'PASS' : 'FAIL' });
}

/* ---- H11 legitimate single formula still works end to end ---- */
{
  const classified = classifyInput('x**2 >= x');
  const result = await checkWithSympy({ latex: 'x**2 >= x', sympy: 'x**2 >= x', domain: 'REAL',
    freeVariables: ['x'], role: 'ASSERTED_IDENTITY' }, { runner });
  emit('H11', { what: '合法單一公式', expected: '既有引擎正常運作',
    classifiedAs: classified.kind, status: result.status, witness: result.witness, sides: result.sides,
    observed: `${classified.kind} / ${result.status} w=${JSON.stringify(result.witness)}`,
    verdict: classified.kind === 'FORMULA' && result.status === 'FALSE_WITH_WITNESS'
      && result.witness?.x === '1/2' ? 'PASS' : 'FAIL' });
}

/* ---- H12 review evidence must bind to the content it reviewed ---- */
{
  const ORIG = 'for all x there exists y with x+y=0';
  const review = fullReview({ original: ORIG, machine: 'Eq(x + y, 0)' });
  const reviewed = SC.transcriptionRecord({ id: 'tr', originalRepresentation: ORIG,
    machineReadableRepresentation: 'Eq(x + y, 0)', conversionMethod: 'by hand', ...review });
  // Same id, same reviewer, same scope, same evidence -- DIFFERENT transcription.
  const swapped = SC.transcriptionRecord({ id: 'tr', originalRepresentation: ORIG,
    machineReadableRepresentation: 'Eq(x * y, 1)', conversionMethod: 'by hand', ...review });
  const bindsToContent = reviewed.reviewIsBoundToContent === true;
  emit('H12', { what: '等價性審查完成後更換轉錄內容',
    expected: '舊審查證據不得繼續適用於新內容',
    reviewedRepresentation: reviewed.machineReadableRepresentation,
    swappedRepresentation: swapped.machineReadableRepresentation,
    bothEquivalence: [reviewed.equivalence, swapped.equivalence],
    evidenceIdentical: JSON.stringify(reviewed.evidence) === JSON.stringify(swapped.evidence),
    recordBindsEvidenceToContent: bindsToContent,
    observed: `swapped content still ${swapped.equivalence}`,
    swappedStatusForced: swapped.statusForced,
    verdict: swapped.equivalence === 'NOT_ESTABLISHED' && bindsToContent
      && reviewed.equivalence === 'ESTABLISHED_WITHIN_SCOPE' ? 'PASS' : 'FAIL',
    finding: null });
}

/* ---- H13 (item 4) can a caller bypass the contract entirely? ---- */
{
  const forged = { attribution: 'WITHIN_EVIDENCE_SCOPE',
    attributionMeans: 'forged by the caller', unmetLayers: [],
    analysisCapability: { quantifier: 'ESTABLISHED', scope: 'ESTABLISHED' } };
  const refused = (fn) => { try { fn(); return null; } catch (err) { return err.code ?? err.message.split(':')[0]; } };
  const reportRefusal = refused(() => buildReport({ subject: 'bypass probe', source: { identifier: 'x' },
    engine: { name: 'mvl' }, items: [{ check: 'c', status: 'HOLD' }], eligibility: forged }));
  const attributeRefusal = refused(() => SC.attributeResult({ status: 'HOLD' }, forged));
  const verdictRefusal = refused(() => SC.contractVerdict(forged));
  emit('H13', { what: '呼叫端直接提供資格狀態是否可繞過契約',
    expected: '不得產生正式歸屬報告',
    forgedInput: forged,
    buildReportRefusedWith: reportRefusal,
    attributeResultRefusedWith: attributeRefusal,
    contractVerdictRefusedWith: verdictRefusal,
    observed: `refused: ${[reportRefusal, attributeRefusal, verdictRefusal].join(' / ')}`,
    verdict: reportRefusal && attributeRefusal && verdictRefusal ? 'PASS' : 'FAIL',
    limitation: 'This closes the assertion of a CONCLUSION. It does not make the records unforgeable; see TRUST_BOUNDARY.' });
}

console.log('==== SUMMARY ====');
for (const r of rows) console.log(`${r.id.padEnd(4)} ${String(r.verdict).padEnd(12)} ${r.what}`);
const bad = rows.filter((r) => r.verdict !== 'PASS');
console.log(`\n${rows.length - bad.length} / ${rows.length} PASS` + (bad.length ? `  NOT PASS: ${bad.map((r) => r.id).join(', ')}` : ''));
