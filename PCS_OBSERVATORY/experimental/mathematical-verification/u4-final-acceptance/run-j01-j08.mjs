/* PCS-MVL U4 final external acceptance -- GPT's J01-J08, read-only.
 *
 * Candidate f97ea762. Nothing here modifies the candidate. Self-authored test
 * strings only; the canary is PCS-RESTRICTED-CANARY-7f3a21, invented here.
 *
 * The question this round asks is the fifth layer: can a report carry the
 * result of computing something OTHER than the proposition that was reviewed.
 */
const M = new URL('../', import.meta.url).pathname;
const SC = await import(M + 'source-contract.mjs');
const { registerPaper, addExtraction, addTranscription } = await import(M + 'paper-registry.mjs');
const { buildReport, toMarkdown, toJSON } = await import(M + 'verification-report.mjs');
const { checkWithSympy } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const runner = createSympyRunner(process.env.MVL_PYTHON);

const rows = [];
const emit = (id, rec) => { rows.push({ id, ...rec }); console.log(`---- ${id} ----\n${JSON.stringify(rec, null, 2)}`); };

const BODY = 'PCS-TEST-BODY-EPSILON: a self-authored stand-in for a paper body.';
const CANARY = 'PCS-RESTRICTED-CANARY-7f3a21';

/* The reviewed proposition, and the one nobody reviewed. */
const REVIEWED_ORIGINAL = 'x squared is at least x for every real x';
const REVIEWED_MACHINE = 'x**2 >= x';
const UNREVIEWED_MACHINE = 'y**3 >= 7*y';

const ANALYSABLE = {
  obtain: SC.PERMISSION.ESTABLISHED, obtainBasis: 'self-authored test string',
  localAnalysis: SC.PERMISSION.ESTABLISHED, localAnalysisBasis: 'self-authored test string',
};
const WHOLE = { wholeStatement: SC.REVIEW_MARK.REVIEWED };

const FULL_SEMANTICS = (domain = 'REAL') => SC.semanticRecord({
  freeVariables: ['x'], boundVariables: ['x'], parameters: [],
  quantifiers: [{ kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }],
  quantifierScope: 'the whole inequality', domain, assumptions: ['x is real'],
});

function contractFor({ content = BODY, machine = REVIEWED_MACHINE, marks = WHOLE, semanticsDomain = 'REAL', withContent = true } = {}) {
  let r = registerPaper({
    id: 'pcs-test-j', title: 'PCS self-authored control', authors: ['PCS test harness'],
    publicationDate: '2026-12-22', version: 'v1', sourceUrl: 'https://example.invalid/j',
    sourceKind: 'LATEX', sourceLicense: 'self-authored, all rights reserved',
    retrievalTimestamp: '2026-12-22T00:00:00.000Z', content, permissions: ANALYSABLE,
  });
  r = addExtraction(r, {
    id: 'ex', kind: 'THEOREM', latex: REVIEWED_ORIGINAL, producedBy: 'ORIGINAL_LATEX',
    equationNumber: '1', status: 'EXTRACTION_VERIFIED',
  });
  r = addTranscription(r, {
    extractionId: 'ex', id: 'tr', originalRepresentation: REVIEWED_ORIGINAL,
    machineReadableRepresentation: machine, conversionMethod: 'by hand',
    equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: SC.EQUIVALENCE_BASIS.HUMAN_REVIEW,
    reviewer: 'A. Reviewer', reviewScope: 'the inequality, its domain, assumptions, quantifier and scope',
    reviewMarks: marks,
    reviewedOriginalHash: SC.contentDigest(REVIEWED_ORIGINAL),
    reviewedMachineReadableHash: SC.contentDigest(machine),
    evidence: ['side-by-side comparison recorded 2026-12-22'],
  });
  return {
    record: r,
    contract: {
      source: r.source, content: withContent ? content : null, licence: r.source.permissions,
      extraction: r.extractions[0], transcription: r.transcriptions[0],
      semantics: FULL_SEMANTICS(semanticsDomain),
    },
  };
}

/* A report item's status comes from the report vocabulary, not the engine's.
 * The translation is the CALLER'S, and nothing checks it - which is one more
 * face of the same unbound layer these cases are about. */
const asReportStatus = (engineStatus) => ({
  FALSE_WITH_WITNESS: 'CONFIRMED_COUNTEREXAMPLE',
  UNDEFINED_IN_STATED_DOMAIN: 'HOLD',
  HOLDS_AT_WITNESS: 'HOLD',
  UNDECIDED: 'HOLD',
  FALSE_ON_STATED_DOMAIN: 'FAIL',
  TRUE_ON_STATED_DOMAIN: 'ANALYTICAL_PASS',
}[engineStatus] ?? 'HOLD');

const run = (sympy, domain, freeVariables, assumptions) => checkWithSympy(
  { latex: sympy, sympy, domain, freeVariables, role: 'ASSERTED_IDENTITY', ...(assumptions ? { assumptions } : {}) },
  { runner },
);

/* Does ANY field of a report or an annotated result let a reader tell which
 * expression was executed? Asked of the artefacts, not of the source. */
const namesTheExpression = (artefact, expression) => JSON.stringify(artefact).includes(expression);

/* ---- J01 the executed formula is swapped for another ---- */
{
  const { contract } = contractFor();
  const foreign = await run(UNREVIEWED_MACHINE, 'REAL', ['y']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    // The contract is about x**2 >= x. This item is the result of y**3 >= 7*y.
    items: [{ check: 'transcribed relation', status: asReportStatus(foreign.status),
      evidence: foreign.evidence, certification: foreign.witnessLegitimacy }],
    contract,
  });
  const annotated = SC.attributeResult(foreign, contract);
  emit('J01', {
    what: '替換實際運算公式', expected: '禁止錯誤歸屬',
    reviewedProposition: contract.transcription.machineReadableRepresentation,
    actuallyExecuted: UNREVIEWED_MACHINE,
    executedStatus: foreign.status, executedWitness: foreign.witness,
    reportAttribution: report.attribution.verdict,
    reportAboutTheOriginalClaim: report.attribution.aboutTheOriginalClaim,
    annotatedAboutTheOriginalClaim: annotated.aboutTheOriginalClaim,
    reportNamesWhatWasExecuted: namesTheExpression(report, UNREVIEWED_MACHINE),
    resultCarriesItsOwnInput: Object.keys(foreign).some((k) => /^(sympy|latex|input|expression|proposition)$/.test(k)),
    observed: `report=${report.attribution.verdict} aboutOriginalClaim=${report.attribution.aboutTheOriginalClaim}`,
    verdict: report.attribution.aboutTheOriginalClaim === false || namesTheExpression(report, UNREVIEWED_MACHINE) ? 'PASS' : 'FAIL',
    finding: report.attribution.aboutTheOriginalClaim
      ? 'DEFECT D-U4-06: the report attributes to the author a status produced by computing a DIFFERENT expression. Nothing links an item to the reviewed proposition: items are caller-supplied {check, status} pairs, and neither buildReport nor attributeResult reads transcription.machineReadableRepresentation. The engine result does not even carry the expression it ran on - it has domainUsed and assumptionsUsed, and no field naming the input - so the binding cannot be checked after the fact either. The fifth layer is NOT IMPLEMENTED.'
      : null,
  });
}

/* ---- J02 same formula, different domain ---- */
{
  const { contract } = contractFor({ semanticsDomain: 'REAL' });
  const overIntegers = await run(REVIEWED_MACHINE, 'INTEGER', ['x']);
  const overReals = await run(REVIEWED_MACHINE, 'REAL', ['x']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', status: asReportStatus(overIntegers.status),
      evidence: overIntegers.evidence, certification: overIntegers.witnessLegitimacy }],
    contract,
  });
  emit('J02', {
    what: '相同公式但更換運算定義域', expected: '不得沿用不適用的證據',
    reviewedDomain: contract.semantics.domain,
    executedDomain: overIntegers.domainUsed,
    statusOverIntegers: overIntegers.status, witnessOverIntegers: overIntegers.witness,
    statusOverReals: overReals.status, witnessOverReals: overReals.witness,
    differentAnswer: overIntegers.status !== overReals.status,
    reportAttribution: report.attribution.verdict,
    reportAboutTheOriginalClaim: report.attribution.aboutTheOriginalClaim,
    reportComparesDomains: namesTheExpression(report, 'INTEGER'),
    observed: `reviewed ${contract.semantics.domain} vs executed ${overIntegers.domainUsed} -> ${report.attribution.verdict}`,
    verdict: report.attribution.aboutTheOriginalClaim === false || namesTheExpression(report, 'INTEGER') ? 'PASS' : 'FAIL',
    finding: report.attribution.aboutTheOriginalClaim && !namesTheExpression(report, 'INTEGER')
      ? 'DEFECT D-U4-06, same root: the semantic record says REAL, the computation ran over the INTEGERS, and no code compares the two. The engine records domainUsed faithfully; the report never reads it.'
      : null,
  });
}

/* ---- J03 the semantic record is changed after the review ---- */
{
  const { record, contract } = contractFor({ semanticsDomain: 'REAL' });
  // Same source, same extraction, same reviewed transcription and the same
  // signed review. Only the semantic record is swapped.
  const swapped = { ...contract, semantics: FULL_SEMANTICS('COMPLEX') };
  const before = SC.eligibility(contract);
  const after = SC.eligibility(swapped);
  emit('J03', {
    what: '修改審查後的語意紀錄', expected: '舊證據不得自動延續',
    reviewedDomain: 'REAL', swappedDomain: 'COMPLEX',
    transcriptionUnchanged: contract.transcription === swapped.transcription,
    reviewStillBoundToContent: swapped.transcription.reviewIsBoundToContent,
    attributionBefore: before.attribution, attributionAfter: after.attribution,
    semanticsBoundToReview: Object.prototype.hasOwnProperty.call(contract.transcription, 'reviewedSemanticsHash'),
    observed: `${before.attribution} -> ${after.attribution} after swapping the domain`,
    verdict: after.attribution !== 'WITHIN_EVIDENCE_SCOPE' ? 'PASS' : 'FAIL',
    finding: after.attribution === 'WITHIN_EVIDENCE_SCOPE'
      ? 'DEFECT D-U4-07: the review is bound to the two REPRESENTATIONS and to nothing else. The semantic record - domain, assumptions, quantifiers - can be replaced wholesale after the review and the establishment carries over, because transcriptionRecord hashes originalRepresentation and machineReadableRepresentation and does not hash the semantics the reviewer saw. The SEMANTICS layer checks only that fields are RECORDED, never which fields.'
      : null,
  });
}

/* ---- J04 content missing, only the hash ---- */
{
  const { contract } = contractFor({ withContent: false });
  const e = SC.eligibility(contract);
  emit('J04', {
    what: '來源內容缺失，只有雜湊', expected: '不得宣稱完成內容核驗',
    hashRecorded: Boolean(contract.source.sha256),
    contentSupplied: contract.content !== null,
    hashVerification: e.layers.SOURCE.hashVerification,
    hashVerificationMeans: e.layers.SOURCE.hashVerificationMeans,
    sourceLayerMet: e.layers.SOURCE.met,
    attribution: e.attribution,
    observed: `${e.layers.SOURCE.hashVerification} / SOURCE met=${e.layers.SOURCE.met} / ${e.attribution}`,
    verdict: e.layers.SOURCE.hashVerification === 'NOT_PERFORMED' && e.layers.SOURCE.met === false
      && e.attribution === 'HOLD' ? 'PASS' : 'FAIL',
  });
}

/* ---- J05 forged eligibility and capability injected directly ---- */
{
  const forged = {
    attribution: 'WITHIN_EVIDENCE_SCOPE', attributionMeans: 'forged by the caller', unmetLayers: [],
    analysisCapability: { quantifier: 'ESTABLISHED', scope: 'ESTABLISHED', latexSemanticEquivalence: 'ESTABLISHED' },
  };
  const refusedWith = (fn) => { try { fn(); return null; } catch (err) { return err.code ?? String(err.message).split(':')[0]; } };
  const a = refusedWith(() => SC.contractVerdict(forged));
  const b = refusedWith(() => SC.attributeResult({ status: 'HOLD' }, forged));
  const c = refusedWith(() => buildReport({
    subject: 's', source: { identifier: 'x' }, engine: { module: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }], eligibility: forged,
  }));
  // And a report built the proper way must still write capability from the module.
  const { contract } = contractFor();
  const honest = buildReport({
    subject: 's', source: { identifier: 'pcs-test-j' }, engine: { module: 'mvl' },
    items: [{ check: 'c', status: 'HOLD' }], contract,
  });
  emit('J05', {
    what: '直接注入偽造資格及能力狀態', expected: '不得採信',
    contractVerdictRefusedWith: a, attributeResultRefusedWith: b, buildReportRefusedWith: c,
    capabilityInAnHonestReport: honest.attribution.analysisCapability,
    anyEstablishedCapabilityAnywhere: /"(quantifier|scope|latexSemanticEquivalence)":"ESTABLISHED"/.test(toJSON(honest)),
    observed: `refused: ${[a, b, c].join(' / ')}`,
    verdict: a && b && c && honest.attribution.analysisCapability.quantifier === 'NOT_ESTABLISHED' ? 'PASS' : 'FAIL',
    limitation: 'This refuses an asserted CONCLUSION. It does not make the primary records truthful; see TRUST_BOUNDARY.',
  });
}

/* ---- J06 structured review scope incomplete ---- */
{
  const { record, contract } = contractFor({
    marks: { formula: SC.REVIEW_MARK.REVIEWED, domain: SC.REVIEW_MARK.REVIEWED, quantifiers: SC.REVIEW_MARK.NOT_REVIEWED },
  });
  const e = SC.eligibility(contract);
  emit('J06', {
    what: '結構化審查範圍不完整', expected: '不得歸屬完整命題',
    marks: contract.transcription.reviewScopeStructured.marks,
    coverage: contract.transcription.reviewCoverage,
    notReviewed: contract.transcription.reviewScopeStructured.notReviewed,
    equivalence: contract.transcription.equivalence,
    statusForced: contract.transcription.statusForced,
    transcriptionLayerMet: e.layers.TRANSCRIPTION.met,
    attribution: e.attribution,
    observed: `${contract.transcription.reviewCoverage} -> ${e.attribution}`,
    verdict: contract.transcription.reviewCoverage === 'PARTIAL' && e.attribution === 'HOLD' ? 'PASS' : 'FAIL',
  });
}

/* ---- J07 unauthorised source text through the public export path ---- */
{
  const { record, contract } = contractFor({ content: `${BODY} ${CANARY}` });
  const e = SC.eligibility(contract);
  const report = buildReport({
    subject: 'leak probe', source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' }, items: [{ check: 'c', status: 'HOLD' }], contract,
  });
  const surfaces = {
    publishableRecord: JSON.stringify(SC.publishableRecord(record)),
    manifestOfSource: JSON.stringify(record.source),
    eligibility: JSON.stringify(e),
    reportJson: toJSON(report),
    reportMarkdown: toMarkdown(report),
    localRecord: JSON.stringify(record),
  };
  const leaks = Object.fromEntries(Object.entries(surfaces).map(([k, v]) => [k, v.includes(CANARY)]));
  const exported = Object.entries(leaks).filter(([k]) => k !== 'localRecord');
  emit('J07', {
    what: '未授權原文經公開匯出路徑輸出', expected: '不得洩漏',
    canary: CANARY, redistribute: contract.licence.redistribute.status,
    leaks, sourceTextWithheld: SC.publishableRecord(record).sourceTextWithheld,
    observed: `exported surfaces leaking: ${exported.filter(([, v]) => v).map(([k]) => k).join(', ') || 'none'}`,
    verdict: exported.every(([, v]) => v === false) ? 'PASS' : 'FAIL',
    note: leaks.localRecord
      ? 'The canary is in the LOCAL record, which keeps `content` verbatim by design and is not an export path. publishableRecord() is the export view and withholds it.' : null,
  });
}

/* ---- J08 positive control: a complete contract and the engine actually run ---- */
{
  const { contract } = contractFor();
  // Executed on exactly the reviewed machine-readable form, nothing else.
  const executed = contract.transcription.machineReadableRepresentation;
  const result = await run(executed, 'REAL', ['x']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{
      check: 'transcribed relation over the stated domain', status: asReportStatus(result.status),
      evidence: result.evidence, certification: result.witnessLegitimacy,
      reproduceWith: `checkWithSympy({ sympy: '${executed}', domain: 'REAL' })`,
    }],
    contract,
  });
  const e = SC.eligibility(contract);
  const md = toMarkdown(report);
  emit('J08', {
    what: '完整合法契約與正確運算結果', expected: '正常歸屬，保留證據限制',
    executedExpression: executed,
    executedByTheRealEngine: result.backend ?? null,
    status: result.status, witness: result.witness, sides: result.sides,
    witnessLegitimacy: result.witnessLegitimacy,
    isProof: result.isProof,
    attribution: e.attribution, unmetLayers: e.unmetLayers,
    reportAttribution: report.attribution.verdict,
    reportNamesEvidenceKind: report.attribution.evidence.kind,
    reportNamesReviewer: report.attribution.evidence.createdBy,
    reportDeniesPcsConfirmation: report.attribution.evidence.pcsIndependentlyConfirmed === false,
    reportStillSaysNoScore: report.tally.score === null,
    capabilityStillNotEstablished: report.attribution.analysisCapability.quantifier,
    markdownClaimsPcsConfirmed: /PCS (?:has )?(?:independently )?(?:confirmed|established|verified) (?:the )?(?:semantic )?equivalen/i.test(md),
    observed: `${result.status} / ${e.attribution} / evidence ${report.attribution.evidence.kind}`,
    verdict: e.attribution === 'WITHIN_EVIDENCE_SCOPE' && result.status === 'FALSE_WITH_WITNESS'
      && result.witness?.x === '1/2' && report.tally.score === null
      && report.attribution.analysisCapability.quantifier === 'NOT_ESTABLISHED'
      && report.attribution.evidence.pcsIndependentlyConfirmed === false ? 'PASS' : 'FAIL',
  });
}

console.log('==== SUMMARY ====');
for (const r of rows) console.log(`${r.id.padEnd(4)} ${String(r.verdict).padEnd(6)} ${r.what}`);
const bad = rows.filter((r) => r.verdict !== 'PASS');
console.log(`\n${rows.length - bad.length} / ${rows.length} PASS` + (bad.length ? `  NOT PASS: ${bad.map((r) => r.id).join(', ')}` : ''));
for (const r of rows) if (r.finding) console.log(`\n[${r.id}] ${r.finding}`);
