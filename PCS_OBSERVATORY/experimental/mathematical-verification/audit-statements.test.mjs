import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { locateProof, reachableFrom, collectLabels, PROOF_LOCATION, PROOF_VALIDITY } from './audit-statements.mjs';
import { buildAudit } from './build-proof-audit.mjs';
import { analyse } from './build-paper-manifest.mjs';

const AUDIT = JSON.parse(
  readFileSync(new URL('./papers/arxiv-2611.38136v2.proof-audit.json', import.meta.url), 'utf8'),
);

/* A small document exercising the four ways a proof can be placed. */
const DOC = String.raw`
\begin{proposition}\label{prop:attached}
A statement with its proof after it.
\end{proposition}
\begin{proof}
Because of things.
\end{proof}

\begin{proposition}\label{prop:deferred}
A statement proved elsewhere.
\end{proposition}
The proof is in Section~\ref{sec:later}.

\begin{proposition}\label{prop:dangling}
A statement deferred into thin air.
\end{proposition}
The proof is in Section~\ref{sec:nowhere}.

Hence the bound holds. Therefore, substituting, the following estimate holds.
\begin{proposition}\label{prop:prose}
A statement the prose above has just derived.
\end{proposition}

\begin{proposition}\label{prop:silent}
A statement with nothing around it at all.
\end{proposition}

\section{Later}\label{sec:later}
`;

const located = (label) => {
  const a = analyse(DOC);
  return locateProof({
    tex: DOC,
    label,
    statement: a.byLabel.get(label),
    attachedProof: a.proofFor.get(label),
    allLabels: collectLabels(DOC),
  });
};

test('a proof environment after the statement is located as one', () => {
  assert.equal(located('prop:attached').proofLocation, 'PROOF_ENVIRONMENT');
});

test('a deferral to a section that exists is distinguished from one that does not', () => {
  const ok = located('prop:deferred');
  assert.equal(ok.proofLocation, 'DEFERRED_PROOF');
  assert.deepEqual(ok.evidence.targetsDefinedInDocument, ['sec:later']);

  const dangling = located('prop:dangling');
  assert.equal(dangling.proofLocation, 'DEFERRED_PROOF_TARGET_MISSING');
  assert.deepEqual(dangling.evidence.targetsDefinedInDocument, []);
});

test('prose that derives toward a statement is a hint, labelled as one', () => {
  const r = located('prop:prose');
  assert.equal(r.proofLocation, 'INLINE_PROOF');
  assert.match(r.evidence.caution, /not a proof/);
});

test('finding nothing is reported as a fact about the search', () => {
  const r = located('prop:silent');
  assert.equal(r.proofLocation, 'PROOF_NOT_LOCATED');
  assert.match(
    PROOF_LOCATION.PROOF_NOT_LOCATED.doesNotEstablish,
    /statement about the search, not about the paper/,
  );
});

test('the locator cannot express a confirmed gap, by construction', () => {
  // The two verdicts that accuse a paper are absent from the vocabulary, so
  // no classification path can reach them.
  assert.equal(PROOF_LOCATION.LOGICAL_GAP_CANDIDATE, undefined);
  assert.equal(PROOF_LOCATION.LOGICAL_GAP_CONFIRMED, undefined);
  const emitted = new Set(
    ['prop:attached', 'prop:deferred', 'prop:dangling', 'prop:prose', 'prop:silent']
      .map((l) => located(l).proofLocation),
  );
  for (const id of emitted) assert.ok(PROOF_LOCATION[id], `${id} is not a declared location`);
});

test('every statement carries proof validity NOT_ASSESSED, in the toy document and in the real audit', () => {
  for (const label of ['prop:attached', 'prop:deferred', 'prop:prose', 'prop:silent']) {
    assert.equal(located(label).proofValidity, PROOF_VALIDITY.NOT_ASSESSED);
  }
  for (const s of AUDIT.statements) assert.equal(s.proofValidity, PROOF_VALIDITY.NOT_ASSESSED);
  assert.match(AUDIT.proofValidity.why, /did not read one/);
});

test('reachability walks the graph outward and stops', () => {
  const edges = [
    { from: 'a', to: 'b' },
    { from: 'b', to: 'c' },
    { from: 'c', to: 'a' }, // a cycle must not hang the walk
    { from: 'x', to: 'y' },
  ];
  const r = reachableFrom({ edges, root: 'a' });
  assert.deepEqual([...r.entries()].sort(), [['a', 0], ['b', 1], ['c', 2]]);
  assert.ok(!r.has('x'));
});

test('the committed audit of the paper keeps its counts honest', () => {
  assert.equal(AUDIT.counts.logicalGapsConfirmed, 0);
  assert.match(AUDIT.counts.logicalGapsConfirmedMeans, /cannot raise it/);
  assert.match(AUDIT.counts.proofNotLocatedMeans, /not a number of missing proofs/);
  // The census reported 80 statements and 55 attached proofs. The hand pass
  // located every remaining argument; if a future parser change reopens one,
  // this test is where it shows up.
  assert.equal(AUDIT.counts.labelledStatements, 80);
  assert.equal(AUDIT.counts.byProofLocation.PROOF_ENVIRONMENT, 55);
  assert.equal(AUDIT.counts.byProofLocation.DEFERRED_PROOF, 2);
  assert.equal(AUDIT.counts.byProofLocation.DEFERRED_PROOF_TARGET_MISSING, 0);
  assert.equal(AUDIT.counts.proofNotLocated, 0);
});

test('the audit reads outward from the root, not down the page', () => {
  assert.equal(AUDIT.readingOrder.root, 'thm:rh');
  assert.equal(AUDIT.readingOrder.first[0].label, 'thm:rh');
  assert.equal(AUDIT.readingOrder.first[0].depth, 0);
  const depths = AUDIT.readingOrder.first.map((r) => r.depth);
  for (let i = 1; i < depths.length; i++) assert.ok(depths[i] >= depths[i - 1]);
  // Reading order is by depth, so it must not coincide with line order.
  const lines = AUDIT.readingOrder.first.map((r) => r.line);
  assert.ok(lines.some((l, i) => i > 0 && l < lines[i - 1]), 'reading order collapsed to page order');
});

test('the audit says what its reachability misses', () => {
  assert.ok(AUDIT.counts.reachabilityNotEstablished > 0);
  assert.match(AUDIT.counts.reachabilityNotEstablishedMeans, /property of the parsing rule/);
  assert.ok(AUDIT.limitations.some((x) => /without referencing its label is invisible/.test(x)));
  assert.ok(AUDIT.limitations.some((x) => /proofValidity is NOT_ASSESSED everywhere/.test(x)));
});

test('the audit records no text from the paper', () => {
  const serialised = JSON.stringify(AUDIT);
  assert.ok(!/\\begin\{proposition\}|\\documentclass/.test(serialised));
  assert.match(AUDIT.textWithheld, /not recorded here/);
  assert.equal(AUDIT.source.sha256.length, 64);
});

test('buildAudit is deterministic apart from its timestamp', () => {
  const tex = DOC;
  const a = buildAudit({ tex, root: 'prop:attached' });
  const b = buildAudit({ tex, root: 'prop:attached' });
  delete a.builtAtUtc;
  delete b.builtAtUtc;
  assert.deepEqual(a, b);
});
