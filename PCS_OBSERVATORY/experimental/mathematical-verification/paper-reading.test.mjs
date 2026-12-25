/* What the second round of papers taught the reader (2026-12-25), D1 to D10.
 * All but D8 failed before the repair.
 * Every sample is written here; none is taken from a paper. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { analyse, announcements, buildFromTex } from './build-paper-manifest.mjs';
import { readLatexStructure } from './import-paper.mjs';
import { locateProof } from './audit-statements.mjs';

const registration = {
  id: 'TEST-TEX', title: 'A test paper', authors: ['A Writer'], publicationDate: '2026-01-01', version: 'v1',
  sourceUrl: 'https://example.org/p', sourceKind: 'LATEX', sourceLicense: 'test', retrievalTimestamp: '2026-12-25T00:00:00.000Z',
};
const paper = (body, preamble = '') => `\\documentclass{article}\n${preamble}\n\\begin{document}\n${body}\n\\end{document}\n`;
const env = (name, body, label) => `\\begin{${name}}${label ? `\\label{${label}}` : ''}\n${body}\n\\end{${name}}\n`;
const labels = (a) => a.statements.map((s) => s.label);

test('D1: a statement known only by the label of its equation is one thing in the graph', () => {
  const tex = paper(env('conjecture', env('equation', 'x=1', 'eq:in')) + env('theorem', `Second. ${env('equation', 'y=1', 'eq:two')}`, 'thm:own') + env('proof', 'By \\eqref{eq:in}.'));
  assert.deepEqual(labels(analyse(tex)), ['eq:in', 'thm:own']);
  assert.deepEqual(buildFromTex({ tex, registration }).graph.edges().map((e) => [e.from, e.to]), [['thm:own', 'eq:in']]);
});

test('D1: an equation inside a statement does not take the place of the label after it', () => {
  const tex = paper(`\\begin{theorem}\n${env('equation', 'x=1', 'eq:in')}\\label{thm:late}\n\\end{theorem}\n`);
  assert.deepEqual(labels(analyse(tex)), ['thm:late']);
});

test('D2: statement names a paper defines for itself are read', () => {
  const a = analyse(paper(env('Th', 'A claim.', 'th:a') + env('proof', 'Clear.'), '\\newtheorem{Th}{Theorem}\n\\newtheorem{Le}[Th]{Lemma}'));
  assert.deepEqual(labels(a), ['th:a']);
  assert.ok(a.proofFor.has('th:a'));
});

test('D3: a paper held for want of statements says why and what to do', () => {
  const r = readLatexStructure(paper('Only prose.'));
  assert.match(JSON.stringify(r), /HOLD/);
  assert.ok(r.why && r.whatToDoInstead, JSON.stringify(r).slice(0, 300));
});

const announcing = (words) => paper(env('theorem', 'Main.', 'thm:main') + '\\section{Work}\n' + env('lemma', 'Helper.', 'lem:h') + env('proof', `Compute. ${words}`));

test('D4: "this proves the theorem" is not read as leaning on the theorem', () => {
  const built = buildFromTex({ tex: announcing('Taking $m=2$ proves Theorem~\\ref{thm:main}.'), registration });
  assert.deepEqual(built.graph.edges().map((e) => [e.from, e.to]), []);
  assert.deepEqual(announcements(analyse(announcing('Taking $m=2$ proves Theorem~\\ref{thm:main}.'))).map((x) => [x.label, x.insideProofOf]), [['thm:main', 'lem:h']]);
});

test('D4: "proves it by the theorem" is still a premise', () => {
  const tex = announcing('This proves the lemma by Theorem~\\ref{thm:main}.');
  assert.deepEqual(announcements(analyse(tex)), []);
  assert.deepEqual(buildFromTex({ tex, registration }).graph.edges().map((e) => [e.from, e.to]), [['lem:h', 'thm:main']]);
});

test('D5: a proof after a new section heading is not given to the statement before it', () => {
  const a = analyse(paper(env('theorem', 'A claim.', 'thm:c') + '\\section{Another matter}\nText.\n' + env('proof', 'Of something else.')));
  assert.equal(a.proofFor.has('thm:c'), false);
});

test('D6: an announcement in running text is used to say where to look', () => {
  const a = analyse(paper(env('theorem', 'A claim.', 'thm:c') + '\\section{End}\nWe count. This completes the proof of Theorem~\\ref{thm:c}.'));
  assert.deepEqual(announcements(a).map((x) => x.label), ['thm:c']);
});

test('D7: a statement that is commented out is not in the paper', () => {
  const a = analyse(paper(`% \\begin{theorem}\\label{thm:old}\n% Gone.\n% \\end{theorem}\n${env('theorem', 'Kept, with 5\\% in it.', 'thm:new')}`));
  assert.deepEqual(labels(a), ['thm:new']);
});

// Not a repair: the two counts were always there. What was missing was saying so
// in the record of a paper, because a statement without a name is not in the graph.
test('D8: a statement without a label is counted, and the count of labelled ones shows it', () => {
  const { structure } = buildFromTex({ tex: paper(env('theorem', 'No name.') + env('proof', 'Clear.') + env('lemma', 'Named.', 'lem:x')), registration });
  assert.deepEqual([structure.statements, structure.labelledStatements], [2, 1]);
});

test('D9: a proof written inside the statement belongs to it', () => {
  const a = analyse(paper(env('theorem', `A claim. ${env('proof', 'By \\ref{lem:x}.')}`, 'thm:in') + env('lemma', 'Named.', 'lem:x')));
  assert.equal(a.proofFor.get('thm:in')?.attachedBy, 'INSIDE_THE_STATEMENT');
  assert.equal(a.proofFor.has('lem:x'), false);
});

test('D10: a conjecture without a proof is not a proof that was lost', () => {
  const a = analyse(paper(env('conjecture', 'We expect this.', 'conj:a') + env('theorem', 'Claimed.', 'thm:b')));
  const said = announcements(a);
  const at = (label) => locateProof({ tex: a.tex, label, statement: a.byLabel.get(label), attachedProof: a.proofFor.get(label), allLabels: a.allLabels, announcements: said }).proofLocation;
  assert.equal(at('conj:a'), 'NOT_CLAIMED_AS_PROVED');
  assert.notEqual(at('thm:b'), 'NOT_CLAIMED_AS_PROVED');
});

test('a label the paper gives twice is listed and does not stop the reading', () => {
  const { structure } = buildFromTex({ tex: paper(env('theorem', 'One.', 'thm:x') + env('theorem', 'Two.', 'thm:x')), registration });
  assert.deepEqual(structure.repeatedLabels.map((x) => x.label), ['thm:x']);
});
