const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { createGraph } = await import(`${MVL}/dependency-graph.mjs`);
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

/* (c) an unproved assumption carrying the main theorem */
{
  const g = createGraph({ paperId: 'control-c' });
  g.addNode(N('thm:main', 'THEOREM', 'The main result.', { proofAuthorship: 'ORIGINAL_PAPER' }));
  g.addNode(N('hyp:unproved', 'ASSUMPTION', 'Assume the auxiliary bound.', { proofAuthorship: 'ABSENT' }));
  g.addRelation({ from: 'thm:main', to: 'hyp:unproved', type: 'REQUIRES' });
  const audit = g.audit();
  report.c_unprovedAssumption = audit;
  console.log('(c) unproved assumption:', JSON.stringify(audit).slice(0, 400));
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
  console.log('(d) AI proof as the author\'s:', JSON.stringify(report.d_misattribution));
}

/* (e) finite -> infinite, and (f) a citation that is not a dependency */
for (const [key, tex, root, label] of [
  ['e_finiteToInfinite', String.raw`
\begin{lemma}\label{lem:finite}For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.\end{lemma}
\begin{theorem}\label{thm:all}For every integer $n \ge 1$, $P(n)$ holds.\end{theorem}
\begin{proof}By Lemma~\ref{lem:finite}.\end{proof}`, 'thm:all', '(e) finite -> infinite'],
  ['f_citationNotDependency', String.raw`
\begin{lemma}\label{lem:x}The bound holds.\end{lemma}
\section{Discussion}\label{sec:disc}
Our approach differs from Lemma~\ref{lem:x} in spirit only; we do not use it.
\begin{theorem}\label{thm:y}The result.\end{theorem}
\begin{proof}By Lemma~\ref{lem:x}.\end{proof}`, 'thm:y', '(f) citation vs dependency'],
]) {
  const L = buildLayers({ tex, root });
  report[key] = {
    explicit: L.l1.map((e) => `${e.from} -> ${e.to} [${e.matchMethod}]`),
    candidate: L.l2.map((e) => `${e.from} -> ${e.to} [${e.matchMethod}] ${e.reviewStatus}`),
    flaggedGeneralization: JSON.stringify(L).includes('GENERALIZ'),
  };
  console.log(`\n${label}:`, JSON.stringify(report[key], null, 1));
}
const fs = await import('node:fs');
fs.writeFileSync('cap03-results.json', JSON.stringify(report, null, 2));
