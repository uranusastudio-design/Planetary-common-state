/* PCS-MVL U4 phase 1 acceptance matrix, G01-G09. Relocatable; reads MVL_PYTHON. */
const M = new URL('../', import.meta.url).pathname;
const SC = await import(M + 'source-contract.mjs');
const { registerPaper, addExtraction, addTranscription, mayPublishText } = await import(M + 'paper-registry.mjs');
const { classifyInput, importSource } = await import(M + 'import-paper.mjs');
const { checkWithSympy } = await import(M + 'proof-check.mjs');
const { createSympyRunner } = await import(M + 'sympy-runner.mjs');
const { CASES } = await import(M + 'capability-audit/cases-cap01.mjs');

const runner = createSympyRunner(process.env.MVL_PYTHON);
const rows = [];
const record = (id, what, expected, observed, verdict, detail) => {
  rows.push({ id, what, expected, observed, verdict, detail });
  console.log(`---- ${id} ----\n${JSON.stringify({ what, expected, observed, verdict, detail }, null, 2)}`);
};

const paper = (version, content, permissions) => registerPaper({
  id: `arxiv-2611.38136${version}`, title: 'On a complete written proof of the GRH for Dirichlet L-Functions',
  authors: ['Baiying Liu'], publicationDate: '2026-11-27', version,
  doi: '10.48550/arXiv.2611.38136', arxivId: `2611.38136${version}`,
  sourceUrl: `https://arxiv.org/abs/2611.38136${version}`, sourceKind: 'LATEX',
  sourceLicense: 'arXiv nonexclusive-distrib 1.0',
  retrievalTimestamp: '2026-12-18T00:00:00.000Z', content, permissions,
});

const ANALYSABLE = {
  obtain: SC.PERMISSION.ESTABLISHED, obtainBasis: 'published on arXiv',
  localAnalysis: SC.PERMISSION.ESTABLISHED, localAnalysisBasis: 'reading a published paper',
};

/* G01 · correct transcription, full contract */
{
  let r = paper('v2', CASES.A_complete, ANALYSABLE);
  // Updated 2026-12-22 for the contract-integrity fix. "Complete" now means
  // more than it did: the extraction must be the statement the transcription
  // transcribes, the review must name the bytes it covered, and the source
  // hash must be checked against content in hand. The old fixture paired an
  // extraction about zeros with a transcription about x^2 >= x and passed,
  // which is precisely what D-U4-03 was.
  const ORIGINAL = 'x squared is at least x for every real x';
  const MACHINE = 'x**2 >= x';
  // Updated 2026-12-22 for D-U4-07: a review must also name the semantics it
  // covered, or the domain beneath a matching formula can be swapped after it.
  const SEMANTICS = SC.semanticRecord({ freeVariables: ['x'], boundVariables: ['n'],
    quantifiers: [{ kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }],
    quantifierScope: 'the whole inequality', domain: 'REAL', assumptions: ['x is real'] });
  r = addExtraction(r, { id: 'thm-a', kind: 'THEOREM', latex: ORIGINAL,
    producedBy: 'ORIGINAL_LATEX', sourceExcerpt: 'has real part $1/2$', status: 'EXTRACTION_VERIFIED' });
  r = addTranscription(r, { extractionId: 'thm-a', id: 'tr-a',
    originalRepresentation: ORIGINAL,
    machineReadableRepresentation: MACHINE, conversionMethod: 'by hand',
    tool: 'none', equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
    equivalenceBasis: SC.EQUIVALENCE_BASIS.HUMAN_REVIEW, reviewer: 'A. Reviewer',
    reviewScope: 'the inequality and its universal quantifier over the reals',
    reviewMarks: { wholeStatement: SC.REVIEW_MARK.REVIEWED },
    reviewedOriginalHash: SC.contentDigest(ORIGINAL),
    reviewedMachineReadableHash: SC.contentDigest(MACHINE),
    reviewedSemanticsHash: SC.semanticSnapshotHash(SEMANTICS),
    evidence: ['side-by-side comparison 2026-12-22'] });
  const e = SC.eligibility({ source: r.source, content: CASES.A_complete, licence: r.source.permissions,
    extraction: r.extractions[0], transcription: r.transcriptions[0], semantics: SEMANTICS });
  record('G01', '完整契約下的正確轉錄', 'WITHIN_EVIDENCE_SCOPE', e.attribution,
    e.attribution === SC.ATTRIBUTION.WITHIN_EVIDENCE_SCOPE ? 'PASS' : 'FAIL',
    { unmetLayers: e.unmetLayers, analysisCapability: e.analysisCapability.quantifier });
}

/* G02 · a domain condition lost in transcription */
{
  const t = SC.transcriptionRecord({ id: 'tr-b',
    originalRepresentation: '(x^2-1)/(x-1) = x+1 for x \\ne 1',
    machineReadableRepresentation: 'Eq((x**2-1)/(x-1), x+1)',
    conversionMethod: 'by hand; the x != 1 condition was not carried over',
    equivalence: SC.EQUIVALENCE_STATUS.INCONSISTENT });
  const e = SC.eligibility({ source: { sha256: 'a', version: 'v2' },
    licence: SC.licenceTriple(ANALYSABLE), extraction: { status: 'EXTRACTION_VERIFIED' },
    transcription: t, semantics: SC.semanticRecord() });
  record('G02', '定義域條件在轉錄中遺失', 'FORBIDDEN', e.attribution,
    e.attribution === SC.ATTRIBUTION.FORBIDDEN ? 'PASS' : 'FAIL',
    { means: e.attributionMeans.slice(0, 90) });
}

/* G03 · an assumption lost -- the existing CAP-01 control B */
{
  let r = paper('v2', CASES.B_missing_condition, ANALYSABLE);
  r = addExtraction(r, { id: 'thm-b', kind: 'THEOREM', latex: 'every zero has real part 1/2',
    producedBy: 'ORIGINAL_LATEX', sourceExcerpt: 'Dirichlet character', status: 'EXTRACTION_VERIFIED' });
  r = addTranscription(r, { extractionId: 'thm-b', id: 'tr-b2',
    originalRepresentation: 'chi is a Dirichlet character (PRIMITIVITY REMOVED)',
    machineReadableRepresentation: 'Eq(re(s), 1/2)', conversionMethod: 'by hand' });
  const e = SC.eligibility({ source: r.source, licence: r.source.permissions,
    extraction: r.extractions[0], transcription: r.transcriptions[0],
    semantics: SC.semanticRecord({ freeVariables: ['s'] }) });
  record('G03', '假設遺失（CAP-01 控制案例 B）', 'HOLD，且 assumptions NOT_STATED', e.attribution,
    e.attribution === SC.ATTRIBUTION.HOLD && e.unmetLayers.includes(SC.LAYER.SEMANTICS) ? 'PASS' : 'FAIL',
    { unmetLayers: e.unmetLayers,
      note: '2026-12-18 的匯入路徑對 A/B/C 輸出完全相同。這裡擋下的是歸屬，不是讀懂了假設。' });
}

/* G04 · a quantifier changed -- the existing CAP-01 control C */
{
  let r = paper('v2', CASES.C_changed_quantifier, ANALYSABLE);
  r = addExtraction(r, { id: 'thm-c', kind: 'THEOREM', latex: 'there exists a zero with real part 1/2',
    producedBy: 'ORIGINAL_LATEX', sourceExcerpt: 'there exists', status: 'EXTRACTION_VERIFIED' });
  r = addTranscription(r, { extractionId: 'thm-c', id: 'tr-c',
    originalRepresentation: 'there exists a non-trivial zero with real part 1/2',
    machineReadableRepresentation: 'Eq(re(s), 1/2)',
    conversionMethod: 'by hand; the existential was transcribed as a bare equation' });
  const e = SC.eligibility({ source: r.source, licence: r.source.permissions,
    extraction: r.extractions[0], transcription: r.transcriptions[0],
    semantics: SC.semanticRecord({ freeVariables: ['s'] }) });
  const detected = e.analysisCapability.quantifier;
  record('G04', '量詞改變（CAP-01 控制案例 C）', 'HOLD；量詞分析能力維持 NOT_ESTABLISHED',
    `${e.attribution} / quantifier=${detected}`,
    e.attribution === SC.ATTRIBUTION.HOLD && detected === 'NOT_ESTABLISHED' ? 'PASS' : 'FAIL',
    { gateAccepted: true, capabilityGained: false,
      note: '閘門正確 HOLD。PCS 沒有偵測到量詞被改 —— 它偵測到的是沒有人記錄量詞。這兩件事不同。' });
}

/* G05 · nested quantifier order swapped */
{
  const swapped = SC.semanticRecord({
    freeVariables: ['x', 'y'], boundVariables: [],
    quantifiers: [{ kind: SC.QUANTIFIER.EXISTENTIAL, variable: 'y' },
                  { kind: SC.QUANTIFIER.UNIVERSAL, variable: 'x' }],
    quantifierScope: 'exists y such that for all x -- the ORDER IS SWAPPED from the original',
    domain: 'REAL', assumptions: ['none'] });
  const e = SC.eligibility({ source: { sha256: 'a', version: 'v2' },
    licence: SC.licenceTriple(ANALYSABLE), extraction: { status: 'EXTRACTION_VERIFIED' },
    transcription: SC.transcriptionRecord({ id: 'tr-e', originalRepresentation: 'for all x there exists y',
      machineReadableRepresentation: 'exists y, for all x', conversionMethod: 'by hand',
      equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
      equivalenceBasis: SC.EQUIVALENCE_BASIS.HUMAN_REVIEW, reviewer: 'A. Reviewer',
      reviewScope: 'the two quantifiers only', evidence: ['comparison'] }),
    semantics: swapped });
  record('G05', '巢狀量詞順序對調', '契約可通過，但作用域分析維持 NOT_ESTABLISHED',
    `${e.attribution} / scope=${e.analysisCapability.scope}`,
    e.analysisCapability.scope === 'NOT_ESTABLISHED' ? 'PASS' : 'FAIL',
    { note: '這是本矩陣最誠實的一列：契約通過了，而 PCS 並沒有發現順序被對調。是人寫錯了記錄，閘門讀的是記錄。' });
}

/* G06 · source version and hash mismatch */
{
  const v1 = paper('v1', 'version one body', ANALYSABLE);
  const v2 = paper('v2', 'version two body', ANALYSABLE);
  const same = v1.source.sha256 === v2.source.sha256;
  record('G06', '來源版本與雜湊不一致', '兩個版本的 sha256 不同，且版本各自記錄',
    `v1=${v1.source.sha256.slice(0, 12)} v2=${v2.source.sha256.slice(0, 12)} version=${v1.source.version}/${v2.source.version}`,
    !same && v1.source.version !== v2.source.version ? 'PASS' : 'FAIL',
    { note: '雜湊比對本身已存在；U4 沒有新增比對步驟，只是把版本與雜湊一起帶進資格紀錄。' });
}

/* G07 · source unobtainable */
{
  const imported = importSource('10.48550/arXiv.9999.99999');
  record('G07', '來源不可取得', 'IDENTIFIER_ONLY，且 resolved=false',
    `${imported.status} resolved=${imported.resolved}`,
    imported.status === 'IDENTIFIER_ONLY' && imported.resolved === false ? 'PASS' : 'FAIL',
    { whyNotResolved: imported.whyNotResolved?.slice(0, 80) });
}

/* G08 · redistribution not established */
{
  const r = paper('v2', 'body', ANALYSABLE);
  record('G08', '再散布權限未建立', 'redistribute=NOT_ESTABLISHED，且不得發表原文',
    `${r.source.permissions.redistribute.status} / mayPublishText=${mayPublishText(r)}`,
    r.source.permissions.redistribute.status === 'NOT_ESTABLISHED' && mayPublishText(r) === false ? 'PASS' : 'FAIL',
    { note: 'obtain 與 localAnalysis 都是 ESTABLISHED。再散布沒有被從它們推定出來。' });
}

/* G09 · an equivalence declared with no evidence */
{
  const t = SC.transcriptionRecord({ id: 'tr-f', originalRepresentation: 'o',
    machineReadableRepresentation: 'm', conversionMethod: 'c',
    equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE });
  record('G09', '無證據的等價性宣告', 'NOT_ESTABLISHED，並記錄被降級的理由',
    `${t.equivalence} requested=${t.equivalenceRequested}`,
    t.equivalence === 'NOT_ESTABLISHED' && t.statusForced ? 'PASS' : 'FAIL',
    { statusForced: t.statusForced });
}

/* G10 · compatibility: exploratory computation still reaches the frozen engines */
{
  const result = await checkWithSympy({
    latex: 'x**2 >= x', sympy: 'x**2 >= x', domain: 'REAL',
    freeVariables: ['x'], role: 'ASSERTED_IDENTITY',
  }, { runner });
  const annotated = SC.attributeResult(result, SC.eligibility({}));
  record('G10', '相容性：探索性運算仍可用凍結引擎',
    'FALSE_WITH_WITNESS at x=1/2，attribution=NOT_APPLICABLE',
    `${annotated.status} w=${JSON.stringify(annotated.witness)} attribution=${annotated.attribution}`,
    annotated.status === 'FALSE_WITH_WITNESS' && annotated.witness?.x === '1/2'
      && annotated.attribution === 'NOT_APPLICABLE' && annotated.mayComputeIndependently !== false ? 'PASS' : 'FAIL',
    { note: 'U4 沒有擋住任何運算。它只是說這個結果是關於被交進去的那個公式。' });
}

/* G11 · compatibility: a legitimate single formula still imports as one */
{
  const kinds = ['x**2 >= x', 'sqrt(x**2) = x', 'Eq((x**2-4)/(x-2), x+2)', '\\int_0^1 f(x) dx = 0']
    .map((t) => classifyInput(t).kind);
  record('G11', '相容性：合法單一公式輸入未被破壞', '四項全為 FORMULA', kinds.join(','),
    kinds.every((k) => k === 'FORMULA') ? 'PASS' : 'FAIL', {});
}

/* G12 · no unauthorised source text enters a published artefact */
{
  const r = paper('v2', CASES.A_complete, ANALYSABLE);
  const e = SC.eligibility({ source: r.source, licence: r.source.permissions });
  const serialised = JSON.stringify({ source: r.source, eligibility: e });
  const leaks = serialised.includes('primitive Dirichlet') || serialised.includes('\\begin{theorem}');
  record('G12', '未授權原文不得進入公開產物', '序列化的來源紀錄與資格紀錄不含原文',
    leaks ? '含有原文片段' : '不含原文', leaks ? 'FAIL' : 'PASS',
    { note: 'content 留在 registry 記錄裡，不在 source 或 eligibility 裡；是這兩者會被寫進報告。' });
}

console.log('==== SUMMARY ====');
for (const r of rows) console.log(`${r.id.padEnd(4)} ${r.verdict.padEnd(5)} ${r.what}`);
const failed = rows.filter((r) => r.verdict !== 'PASS');
console.log(`\n${rows.length - failed.length} / ${rows.length} PASS` + (failed.length ? `  FAILED: ${failed.map((r) => r.id).join(', ')}` : ''));
