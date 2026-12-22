/* CAP-03, third run · the seven controls after U7.
 *
 * Why this file exists instead of an edit to `run-cap03b.mjs`: that script and
 * its recorded output are the historical evidence for what PCS could and could
 * not do before U7, and overwriting it would destroy the only record of the
 * gaps U7 closed. It stays exactly as it was.
 *
 * It also had a heuristic this run corrects. `run-cap03b.mjs` decided whether
 * an illegal generalization was flagged with
 *
 *     flaggedGeneralization: JSON.stringify(L).includes('GENERALIZ')
 *
 * which greps the output for a word. U7's finding is named SCOPE_WIDENING, as
 * the capability plan specifies, so that grep reads false even when the
 * widening is sitting in the report. A test that looks for a word rather than
 * for the contract will mis-state a capability in whichever direction the
 * wording happens to fall; this run reads the field.
 *
 * Expected after U7, and the reason each is expected:
 *   (a) refused, MISSING_NODE          unchanged — was already right
 *   (b) cycle detected                 unchanged — was already right
 *   (c) NOW FAILS the paper            gap 8 closed: the relabelled assumption
 *                                      is an unrooted chain and a derivation break
 *   (d) refused, MISATTRIBUTION        unchanged — was already right
 *   (e) NOW RAISES SCOPE_WIDENING      gap 10 closed
 *   (f) citation separate from dependency  unchanged
 *   (g) a granted hypothesis           must NOT be flagged (new control)
 *   (h) a discharged citation          must clear (new control)
 */
const MVL = new URL('..', import.meta.url).pathname;
const { createGraph, HYPOTHESIS_DISCHARGE } = await import(`${MVL}/dependency-graph.mjs`);
const { buildLayers } = await import(`${MVL}/build-dependency-layers.mjs`);
const N = (id, type, statement, over = {}) => ({ id, type, statement, ...over });
const report = {};

/* (a) a dependency on a statement the paper never makes */
{
  const g = createGraph({ paperId: 'control-a' });
  g.addNode(N('thm:main', 'THEOREM', 'The main result.'));
  let err = null;
  try { g.addRelation({ from: 'thm:main', to: 'lem:ghost', type: 'DEPENDS_ON' }); }
  catch (e) { err = { refused: true, code: e.code, message: e.message }; }
  report.a_missingDependency = err ?? { refused: false, note: 'a dangling edge was accepted' };
  console.log('(a) missing dependency :', JSON.stringify(report.a_missingDependency));
}

/* (b) circular reasoning */
{
  const g = createGraph({ paperId: 'control-b' });
  g.addNode(N('lem:a', 'LEMMA', 'A holds.'));
  g.addNode(N('lem:b', 'LEMMA', 'B holds.'));
  g.addRelation({ from: 'lem:a', to: 'lem:b', type: 'DEPENDS_ON' });
  g.addRelation({ from: 'lem:b', to: 'lem:a', type: 'DEPENDS_ON' });
  const audit = g.audit();
  report.b_circular = { cycles: audit.cycles, detected: (audit.cycles?.length ?? 0) > 0 };
  console.log('(b) circular reasoning :', JSON.stringify(report.b_circular));
}

/* (c) an unproved assumption carrying the main theorem — THE GAP */
{
  const g = createGraph({ paperId: 'control-c' });
  g.addNode(N('thm:main', 'THEOREM', 'The main result.', { proofAuthorship: 'ORIGINAL_PAPER' }));
  g.addNode(N('hyp:unproved', 'ASSUMPTION', 'Assume the auxiliary bound.', { proofAuthorship: 'ABSENT' }));
  g.addRelation({ from: 'thm:main', to: 'hyp:unproved', type: 'REQUIRES' });
  const audit = g.audit();
  report.c_unprovedAssumption = {
    recordedType: g.node('hyp:unproved').type,
    typeAsGiven: g.node('hyp:unproved').typeAsGiven ?? null,
    unrootedChains: audit.unrootedChains,
    derivationBreaks: audit.derivationBreaks,
    clean: audit.clean,
    caught: audit.unrootedChains.includes('hyp:unproved') && audit.derivationBreaks.length > 0,
  };
  console.log('(c) unproved assumption:', JSON.stringify(report.c_unprovedAssumption));
}

/* (d) an AI-written proof attributed to the original author */
{
  const g = createGraph({ paperId: 'control-d' });
  let err = null;
  try {
    g.addNode(N('lem:gap', 'LEMMA', 'The gap, filled.',
      { proofAuthorship: 'AI_GENERATED', attributedTo: 'ORIGINAL_AUTHOR' }));
  } catch (e) { err = { refused: true, code: e.code, message: e.message }; }
  report.d_misattribution = err ?? { refused: false };
  console.log("(d) AI proof as the author's:", JSON.stringify(report.d_misattribution));
}

/* (e) finite -> infinite, and (f) a citation that is not a dependency */
for (const [key, tex, root, label] of [
  ['e_finiteToInfinite', String.raw`
\begin{lemma}\label{lem:finite}For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.\end{lemma}
\begin{theorem}\label{thm:all}For every integer $n \ge 1$, $P(n)$ holds.\end{theorem}
\begin{proof}By Lemma~\ref{lem:finite}.\end{proof}`, 'thm:all', '(e) finite -> infinite'],
  ['f_citationNotDependency', String.raw`
\begin{lemma}\label{lem:x}The bound holds.\end{lemma}
\begin{theorem}\label{thm:y}The result holds.\end{theorem}
\begin{proof}By Lemma~\ref{lem:x}.\end{proof}
\section{Discussion}\label{sec:disc}
Compare Lemma~\ref{lem:x} with the classical literature.`, 'thm:y', '(f) citation vs dependency'],
]) {
  const L = buildLayers({ tex, root });
  report[key] = {
    explicit: L.l1.map((e) => `${e.from} -> ${e.to} [${e.matchMethod}]`),
    candidate: L.l2.map((e) => `${e.from} -> ${e.to} [${e.matchMethod}] ${e.reviewStatus}`),
    // Read the field, not a word in the serialized output.
    scopeWidening: L.scope.scopeWidening.map(
      (w) => `${w.conclusion} <- ${w.premise} [${w.premiseScope} -> ${w.conclusionScope}]`),
    scopesRead: L.scope.scopesRead,
    scopeNotCompared: L.scope.scopeNotEstablished.length,
    // The old heuristic, kept beside the new reading so the difference between
    // "the capability is absent" and "the grep missed it" is on the record.
    oldHeuristic_GENERALIZ: JSON.stringify(L).includes('GENERALIZ'),
  };
  console.log(`\n${label}:`, JSON.stringify(report[key], null, 1));
}

/* (g) a granted hypothesis — must NOT be flagged */
{
  const g = createGraph({ paperId: 'control-g' });
  g.addNode(N('thm:main', 'THEOREM', 'The main result.', { verificationStatus: 'ANALYTICAL_PASS' }));
  g.addNode(N('hyp:setting', 'ASSUMPTION_GRANTED', 'The field is of characteristic zero.'));
  g.addRelation({ from: 'thm:main', to: 'hyp:setting', type: 'REQUIRES' });
  const audit = g.audit();
  report.g_grantedHypothesis = {
    unrootedChains: audit.unrootedChains,
    derivationBreaks: audit.derivationBreaks,
    falsePositive: audit.unrootedChains.length > 0 || audit.derivationBreaks.length > 0,
  };
  console.log('\n(g) granted hypothesis :', JSON.stringify(report.g_grantedHypothesis));
}

/* (h) a cited theorem whose hypotheses are discharged — must clear */
{
  const g = createGraph({ paperId: 'control-h' });
  g.addNode(N('lem:compact', 'LEMMA', 'The operator is compact.', { verificationStatus: 'ANALYTICAL_PASS' }));
  g.addNode(N('def:domain', 'DEFINITION', 'Omega is the open unit ball.'));
  g.addNode(N('ext:classic', 'EXTERNAL_REFERENCE', 'A classical theorem.', {
    hypotheses: [
      { statement: 'The operator is compact.',
        discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'lem:compact' } },
      { statement: 'The domain is bounded.',
        discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'def:domain' } },
    ],
  }));
  g.addNode(N('thm:main', 'THEOREM', 'The main result.', { verificationStatus: 'ANALYTICAL_PASS' }));
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const audit = g.audit();
  report.h_dischargedCitation = {
    hypothesesUnchecked: audit.hypothesesUnchecked,
    unrootedChains: audit.unrootedChains,
    cleared: audit.hypothesesUnchecked.length === 0 && !audit.unrootedChains.includes('ext:classic'),
  };
  console.log('(h) discharged citation:', JSON.stringify(report.h_dischargedCitation));
}

/* (i) an undischarged citation — the gap 9 case */
{
  const g = createGraph({ paperId: 'control-i' });
  g.addNode(N('ext:classic', 'EXTERNAL_REFERENCE', 'A classical theorem.'));
  g.addNode(N('thm:main', 'THEOREM', 'The main result.'));
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'DEPENDS_ON' });
  const audit = g.audit();
  report.i_uncheckedCitation = {
    hypothesesUnchecked: audit.hypothesesUnchecked,
    caught: audit.hypothesesUnchecked.length > 0,
  };
  console.log('(i) unchecked citation :', JSON.stringify(report.i_uncheckedCitation));
}

const fs = await import('node:fs');
fs.writeFileSync(new URL('./cap03c-results.json', import.meta.url),
  JSON.stringify(report, null, 2) + '\n');
console.log('\nwrote u7-acceptance/cap03c-results.json');
