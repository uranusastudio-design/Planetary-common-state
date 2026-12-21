/* PCS-MVL U4 -- J01-J08 re-run AFTER the execution and semantic binding fix.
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
const EX = await import(M + 'execution-record.mjs');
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
  const semantics = FULL_SEMANTICS(semanticsDomain);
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
    reviewedSemanticsHash: SC.semanticSnapshotHash(semantics),
    evidence: ['side-by-side comparison recorded 2026-12-22'],
  });
  return {
    record: r,
    contract: {
      source: r.source, content: withContent ? content : null, licence: r.source.permissions,
      extraction: r.extractions[0], transcription: r.transcriptions[0],
      semantics,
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

/* Every computation now goes through the wrapper, which records what it
 * handed the frozen engine. The engine itself is untouched. */
const exec = (expression, domain, freeVariables, extra = {}) =>
  EX.execute({ expression, domain, freeVariables, role: 'ASSERTED_IDENTITY', ...extra }, { runner });
const run = async (sympy, domain, freeVariables, assumptions) =>
  (await exec(sympy, domain, freeVariables, assumptions ? { assumptions } : {})).rawEngineResult;

/* Does ANY field of a report or an annotated result let a reader tell which
 * expression was executed? Asked of the artefacts, not of the source. */
const namesTheExpression = (artefact, expression) => JSON.stringify(artefact).includes(expression);

/* ---- J01 the executed formula is swapped for another ---- */
{
  const { contract } = contractFor();
  // Executed: y**3 >= 7*y. The contract is about x**2 >= x.
  const foreign = await exec(UNREVIEWED_MACHINE, 'REAL', ['y']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: foreign }],
    contract,
  });
  const annotated = SC.attributeResult(foreign.rawEngineResult, { ...contract, execution: foreign });
  emit('J01', {
    what: '替換實際運算公式', expected: '禁止錯誤歸屬',
    reviewedProposition: contract.transcription.machineReadableRepresentation,
    actuallyExecuted: foreign.actualInput.expression,
    executedStatus: foreign.rawEngineResult.status,
    executedWitness: foreign.rawEngineResult.witness,
    derivedReportStatus: foreign.reportStatus,
    reportAttribution: report.attribution.verdict,
    reportAboutTheOriginalClaim: report.attribution.aboutTheOriginalClaim,
    annotatedAboutTheOriginalClaim: annotated.aboutTheOriginalClaim,
    reportNamesWhatWasExecuted: JSON.stringify(report).includes(UNREVIEWED_MACHINE),
    resultBinding: report.attribution.resultBinding,
    observed: `report=${report.attribution.verdict} aboutOriginalClaim=${report.attribution.aboutTheOriginalClaim}`,
    verdict: report.attribution.aboutTheOriginalClaim === false
      && annotated.aboutTheOriginalClaim === false
      && JSON.stringify(report).includes(UNREVIEWED_MACHINE) ? 'PASS' : 'FAIL',
    finding: null,
  });
}

/* ---- J02 same formula, different domain ---- */
{
  const { contract } = contractFor({ semanticsDomain: 'REAL' });
  const overIntegers = await exec(REVIEWED_MACHINE, 'INTEGER', ['x']);
  const overReals = await exec(REVIEWED_MACHINE, 'REAL', ['x']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: overIntegers }],
    contract,
  });
  const honest = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{ check: 'transcribed relation', execution: overReals }],
    contract,
  });
  emit('J02', {
    what: '相同公式但更換運算定義域', expected: '不得沿用不適用的證據',
    reviewedDomain: contract.semantics.domain,
    executedDomain: overIntegers.actualInput.domain,
    statusOverIntegers: overIntegers.rawEngineResult.status,
    witnessOverIntegers: overIntegers.rawEngineResult.witness,
    statusOverReals: overReals.rawEngineResult.status,
    witnessOverReals: overReals.rawEngineResult.witness,
    differentAnswer: overIntegers.rawEngineResult.status !== overReals.rawEngineResult.status,
    wrongDomainAttribution: report.attribution.verdict,
    wrongDomainAboutTheOriginalClaim: report.attribution.aboutTheOriginalClaim,
    wrongDomainReasons: report.attribution.resultBinding[0].reasons,
    rightDomainAttribution: honest.attribution.verdict,
    rightDomainAboutTheOriginalClaim: honest.attribution.aboutTheOriginalClaim,
    observed: `INTEGER -> ${report.attribution.verdict}; REAL -> ${honest.attribution.verdict}`,
    verdict: report.attribution.aboutTheOriginalClaim === false
      && honest.attribution.aboutTheOriginalClaim === true ? 'PASS' : 'FAIL',
    finding: null,
  });
}

/* ---- J03 the semantic record is changed after the review ---- */
{
  const { contract } = contractFor({ semanticsDomain: 'REAL' });
  // Same source, same extraction, same reviewed transcription, same signed
  // review. Only the semantic record is swapped.
  const swapped = { ...contract, semantics: FULL_SEMANTICS('COMPLEX') };
  // And a quantifier ORDER swap, which no sorted serialisation would catch.
  const reordered = {
    ...contract,
    semantics: SC.semanticRecord({
      freeVariables: ['x'], boundVariables: ['x'],
      quantifiers: [{ kind: SC.QUANTIFIER.EXISTENTIAL, variable: 'y' }, { kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }],
      quantifierScope: 'the whole inequality', domain: 'REAL', assumptions: ['x is real'],
    }),
  };
  const before = SC.eligibility(contract);
  const after = SC.eligibility(swapped);
  const afterReorder = SC.eligibility(reordered);
  emit('J03', {
    what: '修改審查後的語意紀錄', expected: '舊證據不得自動延續',
    reviewedDomain: 'REAL', swappedDomain: 'COMPLEX',
    transcriptionUnchanged: contract.transcription === swapped.transcription,
    reviewStillBoundToContent: swapped.transcription.reviewIsBoundToContent,
    reviewedSemanticsHash: contract.transcription.reviewedSemanticsHash.slice(0, 16),
    swappedSemanticsHash: SC.semanticSnapshotHash(swapped.semantics).slice(0, 16),
    reorderedSemanticsHash: SC.semanticSnapshotHash(reordered.semantics).slice(0, 16),
    attributionBefore: before.attribution,
    attributionAfterDomainSwap: after.attribution,
    attributionAfterQuantifierReorder: afterReorder.attribution,
    semanticsLayerReason: after.layers.SEMANTICS.missing,
    observed: `${before.attribution} -> domain swap ${after.attribution}, quantifier reorder ${afterReorder.attribution}`,
    verdict: before.attribution === 'WITHIN_EVIDENCE_SCOPE'
      && after.attribution !== 'WITHIN_EVIDENCE_SCOPE'
      && afterReorder.attribution !== 'WITHIN_EVIDENCE_SCOPE' ? 'PASS' : 'FAIL',
    finding: null,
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
  const executed = contract.transcription.machineReadableRepresentation;
  const execution = await exec(executed, contract.semantics.domain, ['x']);
  const report = buildReport({
    subject: 'PCS self-authored control, Theorem 1',
    source: { identifier: 'pcs-test-j', sha256: contract.source.sha256 },
    engine: { module: 'mvl' },
    items: [{
      check: 'transcribed relation over the stated domain',
      execution,
      evidence: execution.rawEngineResult.evidence,
      certification: execution.rawEngineResult.witnessLegitimacy,
      reproduceWith: `execute({ expression: '${executed}', domain: '${contract.semantics.domain}' })`,
    }],
    contract,
  });
  const e = SC.eligibility({ ...contract, execution });
  const md = toMarkdown(report);
  // A caller trying to upgrade the derived status must be refused.
  let upgradeRefusedWith = null;
  try {
    buildReport({
      subject: 's', source: { identifier: 'pcs-test-j' }, engine: { module: 'mvl' },
      items: [{ check: 'c', execution, status: 'ANALYTICAL_PASS' }], contract,
    });
  } catch (err) { upgradeRefusedWith = String(err.message).split(':')[0]; }
  emit('J08', {
    what: '完整合法契約與正確運算結果', expected: '正常歸屬，保留證據限制',
    executedExpression: execution.actualInput.expression,
    executedDomain: execution.actualInput.domain,
    executedByTheRealEngine: execution.rawEngineResult.backend ?? null,
    engineIdentity: execution.engineIdentity,
    producedByExecuteInThisProcess: EX.wasExecutedHere(execution),
    status: execution.rawEngineResult.status,
    witness: execution.rawEngineResult.witness,
    sides: execution.rawEngineResult.sides,
    isProof: execution.rawEngineResult.isProof,
    derivedReportStatus: execution.reportStatus,
    callerUpgradeRefusedWith: upgradeRefusedWith,
    attribution: e.attribution, unmetLayers: e.unmetLayers,
    verificationLayer: e.layers.VERIFICATION.binding,
    reportAttribution: report.attribution.verdict,
    reportAboutTheOriginalClaim: report.attribution.aboutTheOriginalClaim,
    reportNamesEvidenceKind: report.attribution.evidence.kind,
    reportNamesReviewer: report.attribution.evidence.createdBy,
    reportNamesExecutedExpression: report.items[0].executedExpression,
    reportDeniesPcsConfirmation: report.attribution.evidence.pcsIndependentlyConfirmed === false,
    reportStillSaysNoScore: report.tally.score === null,
    capabilityStillNotEstablished: report.attribution.analysisCapability.quantifier,
    markdownClaimsPcsConfirmed: /PCS (?:has )?(?:independently )?(?:confirmed|established|verified) (?:the )?(?:semantic )?equivalen/i.test(md),
    observed: `${execution.rawEngineResult.status} / ${e.attribution} / item ${report.items[0].status}`,
    verdict: e.attribution === 'WITHIN_EVIDENCE_SCOPE'
      && report.attribution.aboutTheOriginalClaim === true
      && execution.rawEngineResult.status === 'FALSE_WITH_WITNESS'
      && execution.rawEngineResult.witness?.x === '1/2'
      && report.items[0].status === 'CONFIRMED_COUNTEREXAMPLE'
      && report.items[0].executedExpression === executed
      && upgradeRefusedWith === 'ITEM_STATUS_NOT_DERIVED'
      && report.tally.score === null
      && report.attribution.analysisCapability.quantifier === 'NOT_ESTABLISHED'
      && report.attribution.evidence.pcsIndependentlyConfirmed === false ? 'PASS' : 'FAIL',
  });
}

console.log('==== SUMMARY ====');
for (const r of rows) console.log(`${r.id.padEnd(4)} ${String(r.verdict).padEnd(6)} ${r.what}`);
const bad = rows.filter((r) => r.verdict !== 'PASS');
console.log(`\n${rows.length - bad.length} / ${rows.length} PASS` + (bad.length ? `  NOT PASS: ${bad.map((r) => r.id).join(', ')}` : ''));
for (const r of rows) if (r.finding) console.log(`\n[${r.id}] ${r.finding}`);
