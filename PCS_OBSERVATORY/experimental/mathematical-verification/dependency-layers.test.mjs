import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLayeredGraph, LAYER, MATCH_METHOD, LayerError } from './dependency-layers.mjs';
import { buildLayers } from './build-dependency-layers.mjs';

const LAYERS = JSON.parse(
  readFileSync(new URL('./papers/arxiv-2611.38136v2.layers.json', import.meta.url), 'utf8'),
);

const candidate = (over = {}) => ({
  from: 'sec:a',
  to: 'lem:b',
  sourceLocator: { charStart: 100, charEnd: 220, sourceSha256: 'a'.repeat(64), note: 'open your own copy here' },
  line: 42,
  matchMethod: MATCH_METHOD.LABEL_IN_SECTION_PROSE,
  ambiguity: 'may be a signpost',
  reviewStatus: 'UNREVIEWED',
  ...over,
});

test('a candidate edge must carry everything a reviewer needs', () => {
  const g = createLayeredGraph();
  for (const field of ['from', 'to', 'sourceLocator', 'line', 'matchMethod', 'ambiguity']) {
    assert.throws(
      () => g.addCandidate(candidate({ [field]: undefined })),
      (e) => e instanceof LayerError && e.code === 'INCOMPLETE_CANDIDATE',
      `missing ${field} was accepted`,
    );
  }
  g.addCandidate(candidate());
  assert.equal(g.l2.length, 1);
  assert.equal(g.l2[0].layer, 'CANDIDATE_REFERENCE');
});

test('a candidate cannot be filed already judged', () => {
  const g = createLayeredGraph();
  assert.throws(
    () => g.addCandidate(candidate({ reviewStatus: 'CONFIRMED' })),
    (e) => e.code === 'CANDIDATE_PRE_JUDGED',
  );
});

test('no tool can write a confirmed dependency', () => {
  const g = createLayeredGraph();
  const reason = 'The bound in step three is quoted verbatim from the target and the argument does not reprove it.';
  assert.throws(() => g.confirm({ from: 'a', to: 'b', reasoning: reason }), (e) => e.code === 'NO_REVIEWER');
  for (const name of ['tool', 'parser', 'AUTO', 'script', 'automatic']) {
    assert.throws(
      () => g.confirm({ from: 'a', to: 'b', reviewer: name, reasoning: reason }),
      (e) => e.code === 'NOT_A_READER',
      `${name} was accepted as a reviewer`,
    );
  }
  assert.throws(
    () => g.confirm({ from: 'a', to: 'b', reviewer: 'A. Reader', reasoning: 'yes' }),
    (e) => e.code === 'NO_REASONING',
  );
  g.confirm({ from: 'a', to: 'b', reviewer: 'A. Reader', reasoning: reason });
  assert.equal(g.l3.length, 1);
});

test('L3 is declared not machine-writable, and the built graph has none', () => {
  assert.equal(LAYER.L1.machineWritable, true);
  assert.equal(LAYER.L2.machineWritable, true);
  assert.equal(LAYER.L3.machineWritable, false);
  assert.deepEqual(LAYERS.l3, []);
  assert.match(LAYERS.l3Note, /no part of this tool can add one/);
});

test('the layers are never summed into one number', () => {
  const g = createLayeredGraph();
  g.addExplicit({ from: 'thm:x', to: 'lem:y', matchMethod: MATCH_METHOD.LABEL_IN_STATEMENT, line: 1 });
  const stats = g.statistics('thm:x', 2);
  assert.equal(stats.combined, null);
  assert.match(stats.combinedMeans, /not a measure of how much of the paper has been verified/);
  assert.match(stats.fullConnectivityIsNotTheGoal, /should be unreachable/);
  assert.equal(LAYERS.statistics.combined, null);
  // No percentage anywhere in the published artefact.
  assert.ok(!/"[a-zA-Z]*[Pp]ercent/.test(JSON.stringify(LAYERS)));
});

test('every layer states what it does not establish', () => {
  for (const key of ['L1', 'L2', 'L3']) {
    assert.ok(LAYERS.statistics[key].doesNotEstablish.length > 40, key);
  }
  assert.match(LAYER.L1.doesNotEstablish, /A reference may be background/);
  assert.match(LAYER.L2.doesNotEstablish, /a question for a reader, not a finding/);
});

test('an explicit reference is recorded as a reference, not a dependency', () => {
  assert.equal(LAYERS.statistics.L1.layer, 'EXPLICIT_REFERENCE');
  assert.match(LAYERS.statistics.L1.means, /\\ref or \\eqref/);
  // This is the correction: 27 reachable is a property of the rules.
  assert.equal(LAYERS.statistics.L1.reachable, 27);
  assert.equal(LAYERS.statistics.statementCount, 80);
});

test('the candidate layer does not report a misleading zero', () => {
  // Every candidate edge leaves a section; the root is a statement. Emitting
  // "0 added" would read as "the candidate layer found nothing".
  assert.ok(LAYERS.statistics.L2.edges > 0);
  assert.equal(LAYERS.statistics.L2.reachableWithCandidates, null);
  assert.match(LAYERS.statistics.L2.reachableWithCandidatesMeans, /not zero/);
  assert.match(LAYERS.statistics.L2.reachableWithCandidatesMeans, /would be a guess/);
  assert.equal(LAYERS.statistics.L2.unreviewed, LAYERS.statistics.L2.edges);
});

test('unresolved candidates keep no invented target', () => {
  const unresolved = LAYERS.l2.filter((e) => e.to.startsWith('UNRESOLVED:'));
  assert.ok(unresolved.length > 0);
  for (const edge of unresolved) {
    assert.ok(
      edge.matchMethod === MATCH_METHOD.HAND_TYPED_NUMBER ||
        edge.matchMethod === MATCH_METHOD.UNNAMED_BACK_REFERENCE,
    );
    assert.match(edge.ambiguity, /Unresolved|fabrication/);
  }
});

test('the unreachable list is offered as information, not as an accusation', () => {
  assert.equal(LAYERS.reachability.reachabilityNotEstablished.length, 53);
  const means = LAYERS.reachability.reachabilityNotEstablishedMeans;
  assert.match(means, /not an accusation/);
  assert.match(means, /should be here/);
  // The name was changed because the old one overclaimed: not reached by two
  // parsing rules is not unreachable under every mathematical dependency.
  assert.match(means, /does not assert that they are unreachable/);
});

test('the built graph records where a reference is and never what it says', () => {
  assert.match(LAYERS.textWithheld, /No text from the source is recorded/);
  assert.match(LAYERS.textWithheld, /non-exclusive licence/);
  assert.equal(LAYERS.licence.redistributionByPcs, 'NOT_AUTHORIZED');
  for (const edge of LAYERS.l2) {
    assert.ok(edge.sourceLocator, 'a candidate edge lost its locator');
    assert.equal(typeof edge.sourceLocator.charStart, 'number');
    assert.ok(edge.sourceLocator.charEnd > edge.sourceLocator.charStart);
    assert.equal(edge.sourceLocator.sourceSha256, LAYERS.source.sha256,
      'a locator points at a source this file does not identify');
    assert.ok(!('quotedReference' in edge), 'a quoted excerpt came back');
  }
  /* The whole published file, not only the fields we expect to be clean. */
  const whole = JSON.stringify(LAYERS.l2);
  assert.ok(!/\\(?:ref|eqref|begin|end|label)\s*\{/.test(whole),
    'source LaTeX is present somewhere in the candidate edges');
});

test('a candidate edge carrying source text is refused, not merely discouraged', () => {
  const g = createLayeredGraph();
  /* The removal of 20,241 published characters has to be enforced by the
   * contract, or the next builder re-introduces them. */
  for (const field of ['ambiguity', 'reviewStatus']) {
    assert.throws(
      () => g.addCandidate(candidate({ [field]: 'as shown in \\ref{lem:b}' })),
      (e) => e instanceof LayerError && e.code === 'SOURCE_TEXT_IN_EDGE',
      `source text in ${field} was accepted`,
    );
  }
  assert.throws(
    () => g.addCandidate(candidate({ ambiguity: 'the bound \\(x > 0\\) is assumed' })),
    (e) => e instanceof LayerError && e.code === 'SOURCE_TEXT_IN_EDGE',
  );
});

test('buildLayers separates a proof reference from a prose one', () => {
  const tex = String.raw`
\section{One}\label{sec:one}
\begin{theorem}\label{thm:root}Root.\end{theorem}
\begin{proof}
By Lemma~\ref{lem:used}.
\end{proof}

Elsewhere in this section we mention Lemma~\ref{lem:mentioned} in passing,
and we also appeal to the previous lemma.

\begin{lemma}\label{lem:used}Used.\end{lemma}
\begin{proof}Yes.\end{proof}
\begin{lemma}\label{lem:mentioned}Mentioned.\end{lemma}
\begin{proof}Yes.\end{proof}
`;
  const built = buildLayers({ tex, root: 'thm:root' });
  const l1 = built.l1.map((e) => `${e.from}->${e.to}`);
  assert.ok(l1.includes('thm:root->lem:used'), l1.join(', '));
  assert.ok(!l1.includes('thm:root->lem:mentioned'), 'a prose mention became an explicit edge');
  const l2 = built.l2.map((e) => `${e.from}->${e.to}`);
  assert.ok(l2.some((e) => e.endsWith('->lem:mentioned')), l2.join(', '));
  assert.ok(l2.some((e) => e.includes('UNRESOLVED:the previous lemma')), l2.join(', '));
  assert.deepEqual(built.l3, []);
});

test('buildLayers is deterministic apart from its timestamp', () => {
  const tex = '\\section{S}\\label{sec:s}\n\\begin{lemma}\\label{lem:a}A.\\end{lemma}\n\\begin{proof}P.\\end{proof}\n';
  const a = buildLayers({ tex, root: 'lem:a' });
  const b = buildLayers({ tex, root: 'lem:a' });
  delete a.builtAtUtc;
  delete b.builtAtUtc;
  assert.deepEqual(a, b);
});

/* ---- the wording the ruling fixed, and the reading record -------------- */

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('the census conclusion says what was found, not more', () => {
  const handRead = read('./papers/arxiv-2611.38136v2.hand-read.md');
  assert.match(handRead, /未發現完全無法定位論證的命題/);
  // The rejected claim may be quoted in order to be disclaimed, and must not
  // appear anywhere else. Banning the string outright would forbid saying
  // what was wrong, which is the part worth keeping.
  for (const line of handRead.split('\n')) {
    if (!/全部具有完整證明|all 80 statements have complete proofs/i.test(line)) continue;
    assert.match(line, /deliberately not 「/, `asserted rather than disclaimed: ${line}`);
  }
  assert.match(handRead, /Locating an argument says/);
  // And the four statuses, as ruled.
  for (const [status, count] of [['ADJACENT_PROOF', 55], ['DEFERRED_PROOF', 2], ['PRECEDING_PROSE', 23], ['PROOF_NOT_LOCATED', 0]]) {
    assert.ok(
      new RegExp(`\`${status}\`\\s*\\|\\s*${count}\\b`).test(handRead),
      `${status} is not recorded as ${count}`,
    );
  }
  assert.match(handRead, /No claim is made that this detects a proof in another paper/);
  // The disclosure about changing the detector after seeing the case it missed.
  assert.match(handRead, /Consequently/);
});

test('the reading record states its own progress and does not overstate it', () => {
  const review = read('./papers/arxiv-2611.38136v2.statement-review.md');
  assert.match(review, /\*\*4 of 27 read\.\*\*/);
  assert.match(review, /## Not yet read: 23/);
  assert.match(review, /Nothing about whether the paper proves RH/);
  assert.match(review, /Not even that the four read are correct/);
  assert.match(review, /NOT_ASSESSED/);
  // No verdict words anywhere.
  assert.ok(!/\bproof is (?:correct|valid|complete)\b/i.test(review));
  assert.ok(!/\bRH is (?:proved|established)\b/i.test(review));
  // The one thing it does claim must be the exact-arithmetic check, and the
  // unstated step must be recorded as a question rather than a gap.
  assert.match(review, /\*\*Identical\.\*\*/);
  assert.match(review, /question for the author\*\*, not a gap/);
});
