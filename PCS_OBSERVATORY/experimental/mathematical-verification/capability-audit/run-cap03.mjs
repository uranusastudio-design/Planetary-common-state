const MVL = '/private/tmp/claude-501/s/144978169953/scratchpad/mvl/PCS_OBSERVATORY/experimental/mathematical-verification';
const { createGraph, NODE_TYPES, RELATION_TYPES, GraphError } = await import(`${MVL}/dependency-graph.mjs`);
const { buildLayers } = await import(`${MVL}/build-dependency-layers.mjs`);
const { reachableFrom, locateProof, PROOF_VALIDITY } = await import(`${MVL}/audit-statements.mjs`);

console.log('NODE_TYPES    :', Object.keys(NODE_TYPES).join(', '));
console.log('RELATION_TYPES:', Object.keys(RELATION_TYPES).join(', '));
console.log('PROOF_VALIDITY:', Object.keys(PROOF_VALIDITY).join(', '), '<- the only value it has');

const report = {};

/* (a) A missing dependency: the main theorem cites a lemma never stated. */
{
  const g = createGraph({ paperId: 'control-a' });
  g.addNode({ id: 'thm:main', type: 'THEOREM' });
  let err = null;
  try { g.addEdge({ from: 'thm:main', to: 'lem:ghost', relation: 'USES' }); }
  catch (e) { err = { code: e.code, message: e.message.slice(0, 140) }; }
  report.a_missingDependency = err ?? 'ACCEPTED SILENTLY — a dangling edge was allowed';
  console.log('\n(a) missing dependency ->', JSON.stringify(report.a_missingDependency));
}

/* (b) Circular reasoning: A proves B, B proves A. */
{
  const g = createGraph({ paperId: 'control-b' });
  for (const id of ['lem:a', 'lem:b']) g.addNode({ id, type: 'LEMMA' });
  g.addEdge({ from: 'lem:a', to: 'lem:b', relation: 'USES' });
  let err = null;
  try { g.addEdge({ from: 'lem:b', to: 'lem:a', relation: 'USES' }); }
  catch (e) { err = { code: e.code, message: e.message.slice(0, 140) }; }
  report.b_circular = err ?? 'ACCEPTED SILENTLY — the cycle was allowed';
  console.log('(b) circular reasoning ->', JSON.stringify(report.b_circular));
}

/* (c) An unproved assumption used as if established. */
{
  const g = createGraph({ paperId: 'control-c' });
  g.addNode({ id: 'thm:main', type: 'THEOREM' });
  g.addNode({ id: 'hyp:unproved', type: 'ASSUMPTION' });
  g.addEdge({ from: 'thm:main', to: 'hyp:unproved', relation: 'USES' });
  report.c_unprovedAssumption = { accepted: true, snapshot: JSON.stringify(g.snapshot?.() ?? g.toJSON?.() ?? '(no snapshot method)').slice(0, 200) };
  console.log('(c) unproved assumption ->', report.c_unprovedAssumption.snapshot);
}

/* (d) An illegal finite -> infinite generalization, as a paper writes it. */
{
  const tex = String.raw`
\begin{lemma}\label{lem:finite}
For every integer $n$ with $1 \le n \le 10^{6}$, the statement $P(n)$ holds.
\end{lemma}
\begin{theorem}\label{thm:all}
For every integer $n \ge 1$, $P(n)$ holds.
\end{theorem}
\begin{proof}
By Lemma~\ref{lem:finite}.
\end{proof}`;
  const layers = buildLayers(tex, 'thm:all');
  report.d_finiteToInfinite = {
    explicitEdges: layers.l1.length,
    candidateEdges: layers.l2.length,
    edges: layers.l1.map((e) => `${e.from} -> ${e.to} (${e.matchMethod})`),
    flaggedAsIllegalGeneralization: JSON.stringify(layers).includes('GENERALIZ'),
  };
  console.log('\n(d) finite -> infinite ->', JSON.stringify(report.d_finiteToInfinite));
}

/* (e) A textual citation that is NOT a logical dependency. */
{
  const tex = String.raw`
\begin{lemma}\label{lem:x}The bound holds.\end{lemma}
\section{Discussion}\label{sec:disc}
Our approach differs from Lemma~\ref{lem:x} in spirit only; we do not use it.
\begin{theorem}\label{thm:y}The result.\end{theorem}
\begin{proof}By Lemma~\ref{lem:x}.\end{proof}`;
  const layers = buildLayers(tex, 'thm:y');
  report.e_citationVsDependency = {
    explicit: layers.l1.map((e) => `${e.from} -> ${e.to} (${e.matchMethod})`),
    candidate: layers.l2.map((e) => `${e.from} -> ${e.to} (${e.matchMethod}) review=${e.reviewStatus}`),
  };
  console.log('\n(e) citation vs dependency ->', JSON.stringify(report.e_citationVsDependency, null, 1));
}
const fs = await import('node:fs');
fs.writeFileSync('cap03-results.json', JSON.stringify(report, null, 2));
