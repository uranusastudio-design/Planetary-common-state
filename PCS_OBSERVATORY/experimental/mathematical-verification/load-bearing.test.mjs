/* PCS-MVL U7 · assumptions, cited hypotheses, and the scope a premise covers.
 *
 * Three gaps from the capability audit, and all three share a shape: the graph
 * recorded something perfectly accurately and nobody asked the follow-up
 * question.
 *
 *   gap 8  a hard lemma relabelled ASSUMPTION vanished from the audit
 *   gap 9  a cited theorem was used without checking its hypotheses hold here
 *   gap 10 a lemma proved to 10^6 carried a theorem about every integer
 *
 * Test statements below are this laboratory's own, written for these cases.
 * No submitted paper's text appears here.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGraph, NODE_TYPES, DEPRECATED_NODE_TYPES, HYPOTHESIS_DISCHARGE,
} from './dependency-graph.mjs';
import {
  readScope, scopeSupports, scopeAudit, SCOPE_KIND, SCOPE_SUPPORT,
} from './scope-reading.mjs';

const BODY = 'PCS-TEST-BODY-ALPHA';

/* ---------------- U7-01 .. U7-06 · the assumption split ---------------- */

test('U7-01 a hard lemma relabelled as an assumption no longer vanishes', () => {
  // The gap, exactly as CAP-03 control (c) ran it.
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addNode({ id: 'hyp:unproved', type: 'ASSUMPTION', statement: 'Assume the auxiliary bound.' });
  g.addRelation({ from: 'thm:main', to: 'hyp:unproved', type: 'REQUIRES' });
  const a = g.audit();

  assert.equal(g.node('hyp:unproved').type, 'ASSUMPTION_UNCLASSIFIED');
  assert.ok(a.unrootedChains.includes('hyp:unproved'),
    'an unclassified assumption carrying the main theorem is an unrooted chain');
  assert.equal(a.derivationBreaks.length, 1);
  assert.equal(a.derivationBreaks[0].premise, 'hyp:unproved');
  assert.equal(a.clean, false);
});

test('U7-02 the old spelling still parses, and is recorded as what it is', () => {
  assert.equal(DEPRECATED_NODE_TYPES.ASSUMPTION, 'ASSUMPTION_UNCLASSIFIED');
  assert.ok(!NODE_TYPES.includes('ASSUMPTION'));
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'A', type: 'ASSUMPTION', statement: 'Something is assumed.' });
  const node = g.node('A');
  assert.equal(node.type, 'ASSUMPTION_UNCLASSIFIED');
  assert.equal(node.typeAsGiven, 'ASSUMPTION',
    'the spelling the caller used is kept, so the record does not silently rewrite them');
});

test('U7-03 a granted hypothesis is not flagged', () => {
  // The control that must NOT fire. A check that flags every assumption is as
  // useless as one that flags none.
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.', verificationStatus: 'ANALYTICAL_PASS' });
  g.addNode({ id: 'hyp:setting', type: 'ASSUMPTION_GRANTED', statement: 'The field is of characteristic zero.' });
  g.addRelation({ from: 'thm:main', to: 'hyp:setting', type: 'REQUIRES' });
  const a = g.audit();
  assert.deepEqual(a.unrootedChains, []);
  assert.deepEqual(a.derivationBreaks, []);
});

test('U7-04 an assumption declared load-bearing is an unrooted chain', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addNode({ id: 'hyp:hard', type: 'ASSUMPTION_LOAD_BEARING', statement: 'Assume the hard estimate.' });
  g.addRelation({ from: 'thm:main', to: 'hyp:hard', type: 'DEPENDS_ON' });
  const a = g.audit();
  assert.ok(a.unrootedChains.includes('hyp:hard'));
  assert.equal(a.clean, false);
});

test('U7-05 unclassified and load-bearing are treated alike', () => {
  // The burden falls on the claim, not on the reader. A paper that did not say
  // which kind it meant does not thereby get the benefit of the doubt.
  const build = (kind) => {
    const g = createGraph({ paperId: BODY });
    g.addNode({ id: 'T', type: 'THEOREM', statement: 'The main result.' });
    g.addNode({ id: 'H', type: kind, statement: 'Assume the estimate.' });
    g.addRelation({ from: 'T', to: 'H', type: 'REQUIRES' });
    return g.audit();
  };
  const unclassified = build('ASSUMPTION_UNCLASSIFIED');
  const loadBearing = build('ASSUMPTION_LOAD_BEARING');
  assert.deepEqual(unclassified.unrootedChains, loadBearing.unrootedChains);
  assert.equal(unclassified.derivationBreaks.length, loadBearing.derivationBreaks.length);
});

test('U7-06 only GRANTED is self-standing among the three', () => {
  const selfStanding = (kind) => {
    const g = createGraph({ paperId: BODY });
    g.addNode({ id: 'H', type: kind, statement: 'Assume it.' });
    return g.audit().unrootedChains.length === 0;
  };
  assert.equal(selfStanding('ASSUMPTION_GRANTED'), true);
  assert.equal(selfStanding('ASSUMPTION_LOAD_BEARING'), false);
  assert.equal(selfStanding('ASSUMPTION_UNCLASSIFIED'), false);
  assert.equal(selfStanding('AXIOM'), true);
  assert.equal(selfStanding('DEFINITION'), true);
});

/* ---------------- U7-07 .. U7-13 · a citation's hypotheses -------------- */

test('U7-07 a cited theorem with no hypotheses recorded is not discharged', () => {
  // An empty list is a citation nobody has read, not a theorem without
  // conditions. Before U7 this was self-standing by type alone.
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addNode({ id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'DEPENDS_ON' });
  const a = g.audit();
  assert.equal(a.hypothesesUnchecked.length, 1);
  assert.equal(a.hypothesesUnchecked[0].node, 'ext:classic');
  assert.equal(a.hypothesesUnchecked[0].reason, 'HYPOTHESES_NOT_RECORDED');
  assert.equal(a.clean, false);
});

test('U7-08 an outstanding hypothesis is reported with its reason', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [
      { statement: 'The operator is compact.' },
      { statement: 'The domain is bounded.' },
    ],
  });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const a = g.audit();
  assert.equal(a.hypothesesUnchecked.length, 1);
  assert.equal(a.hypothesesUnchecked[0].reason, 'HYPOTHESES_UNCHECKED');
  assert.equal(a.hypothesesUnchecked[0].outstanding.length, 2);
  assert.ok(a.hypothesesUnchecked[0].outstanding.every((h) => h.reason === 'OUTSTANDING'));
});

test('U7-09 a cited theorem whose hypotheses are discharged clears', () => {
  // The control that must NOT fire.
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'lem:compact', type: 'LEMMA', statement: 'The operator is compact.',
    verificationStatus: 'ANALYTICAL_PASS',
  });
  g.addNode({ id: 'def:domain', type: 'DEFINITION', statement: 'Omega is the open unit ball.' });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [
      { statement: 'The operator is compact.',
        discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'lem:compact' } },
      { statement: 'The domain is bounded.',
        discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'def:domain' } },
    ],
  });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.', verificationStatus: 'ANALYTICAL_PASS' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const a = g.audit();
  assert.deepEqual(a.hypothesesUnchecked, []);
  assert.ok(!a.unrootedChains.includes('ext:classic'),
    'a discharged citation is a legitimate root again');
});

test('U7-10 a discharging node that is not established discharges nothing', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'lem:open', type: 'LEMMA', statement: 'The operator is compact.', verificationStatus: 'NOT_RUN' });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [{ statement: 'The operator is compact.',
      discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'lem:open' } }],
  });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const a = g.audit();
  assert.equal(a.hypothesesUnchecked.length, 1);
  assert.equal(a.hypothesesUnchecked[0].outstanding[0].reason, 'DISCHARGING_NODE_NOT_ESTABLISHED');
});

test('U7-11 a discharging node outside the graph is named as absent', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [{ statement: 'The operator is compact.',
      discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_NODE, node: 'lem:elsewhere' } }],
  });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const out = g.audit().hypothesesUnchecked[0].outstanding[0];
  assert.equal(out.reason, 'DISCHARGING_NODE_NOT_IN_GRAPH');
});

test('U7-12 a reviewer discharge needs a person, a date and a reason', () => {
  const discharge = (over) => {
    const g = createGraph({ paperId: BODY });
    g.addNode({
      id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
      hypotheses: [{ statement: 'The operator is compact.',
        discharge: { kind: HYPOTHESIS_DISCHARGE.DISCHARGED_BY_REVIEWER, ...over } }],
    });
    g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
    g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
    return g.audit();
  };
  const reasoning = 'The operator is a finite-rank perturbation of zero, hence compact.';

  assert.equal(discharge({ reviewer: 'PCS_MVL', reviewedOn: '2026-12-22', reasoning })
    .hypothesesUnchecked[0].outstanding[0].reason, 'NOT_A_NAMED_REVIEWER',
  'a tool is not a reviewer');
  assert.equal(discharge({ reviewer: 'A. Reviewer', reasoning })
    .hypothesesUnchecked[0].outstanding[0].reason, 'NO_REVIEW_DATE');
  assert.equal(discharge({ reviewer: 'A. Reviewer', reviewedOn: '2026-12-22', reasoning: 'yes' })
    .hypothesesUnchecked[0].outstanding[0].reason, 'NO_STATED_REASONING');
  assert.deepEqual(discharge({ reviewer: 'A. Reviewer', reviewedOn: '2026-12-22', reasoning })
    .hypothesesUnchecked, []);
});

test('U7-13 a caller-supplied `discharged` flag is not consulted', () => {
  // The U4 discipline: the caller records HOW, the module decides WHETHER.
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [{ statement: 'The operator is compact.', discharged: true, verified: true, status: 'OK' }],
  });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const a = g.audit();
  assert.equal(a.hypothesesUnchecked.length, 1,
    'asserting that it is discharged does not discharge it');
  assert.equal(a.hypothesesUnchecked[0].outstanding[0].reason, 'OUTSTANDING');
});

test('U7-14 hypotheses may not be attached to a statement the paper proves', () => {
  const g = createGraph({ paperId: BODY });
  assert.throws(
    () => g.addNode({ id: 'L', type: 'LEMMA', statement: 'A bound holds.', hypotheses: [{ statement: 'x > 0' }] }),
    (error) => error.code === 'INVALID_NODE' && /EXTERNAL_REFERENCE/.test(error.message),
  );
});

/* ---------------- U7-15 .. U7-22 · scope ------------------------------- */

test('U7-15 a bounded range is read as bounded, with its bound', () => {
  const s = readScope(String.raw`For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.`);
  assert.equal(s.kind, SCOPE_KIND.BOUNDED.id);
  assert.equal(s.bound, '10^6');
});

test('U7-16 an unbounded range is read as universal', () => {
  for (const text of [
    String.raw`For every integer $n \ge 1$, $P(n)$ holds.`,
    String.raw`For all natural numbers $n$, $P(n)$ holds.`,
    String.raw`For every $s \in \mathbb{C}$, the identity holds.`,
  ]) assert.equal(readScope(text).kind, SCOPE_KIND.UNIVERSAL.id, text);
});

test('U7-17 a symbolic bound is NOT_ESTABLISHED, not bounded and not universal', () => {
  // `n <= N` is proved for whatever N is, which the statement has not said.
  // Calling it BOUNDED would invent a bound; calling it UNIVERSAL would hide a
  // widening. Neither, and the audit says so.
  const s = readScope(String.raw`For every $n \le N$, $P(n)$ holds.`);
  assert.equal(s.kind, SCOPE_KIND.NOT_ESTABLISHED.id);
  assert.match(SCOPE_KIND.NOT_ESTABLISHED.isNotA, /near miss of UNIVERSAL/);
});

test('U7-18 a statement with no quantifier this reader knows is NOT_ESTABLISHED', () => {
  const s = readScope('The bound holds.');
  assert.equal(s.kind, SCOPE_KIND.NOT_ESTABLISHED.id);
  assert.match(s.detail, /could not see how/);
});

test('U7-19 a bounded premise under a universal conclusion is SCOPE_WIDENING', () => {
  const verdict = scopeSupports({
    premise: readScope(String.raw`For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.`),
    conclusion: readScope(String.raw`For every integer $n \ge 1$, $P(n)$ holds.`),
  });
  assert.equal(verdict.support, SCOPE_SUPPORT.SCOPE_WIDENING);
  assert.match(verdict.detail, /10\^6/);
});

test('U7-20 a universal premise covers anything, and a smaller bound covers a smaller one', () => {
  const universal = readScope(String.raw`For all integers $n$, $P(n)$ holds.`);
  const bounded = readScope(String.raw`For every $n$ with $n \le 100$, $P(n)$ holds.`);
  const smaller = readScope(String.raw`For every $n$ with $n \le 10$, $P(n)$ holds.`);
  assert.equal(scopeSupports({ premise: universal, conclusion: bounded }).support, SCOPE_SUPPORT.COVERED);
  assert.equal(scopeSupports({ premise: bounded, conclusion: smaller }).support, SCOPE_SUPPORT.COVERED);
  assert.equal(scopeSupports({ premise: smaller, conclusion: bounded }).support, SCOPE_SUPPORT.SCOPE_WIDENING);
});

test('U7-21 an unread scope yields no comparison, not a widening', () => {
  const verdict = scopeSupports({
    premise: readScope('The bound holds.'),
    conclusion: readScope(String.raw`For every integer $n \ge 1$, $P(n)$ holds.`),
  });
  assert.equal(verdict.support, SCOPE_SUPPORT.SCOPE_NOT_ESTABLISHED);
  assert.match(verdict.means, /absence of a comparison/);
});

test('U7-22 the audit keeps widenings and uncompared edges apart', () => {
  const a = scopeAudit({
    statements: {
      'thm:all': String.raw`For every integer $n \ge 1$, $P(n)$ holds.`,
      'lem:finite': String.raw`For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.`,
      'lem:opaque': 'The bound holds.',
    },
    edges: [
      { from: 'thm:all', to: 'lem:finite' },
      { from: 'thm:all', to: 'lem:opaque' },
    ],
  });
  assert.equal(a.scopeWidening.length, 1);
  assert.equal(a.scopeWidening[0].premise, 'lem:finite');
  assert.equal(a.scopeNotEstablished.length, 1);
  assert.equal(a.scopeNotEstablished[0].premise, 'lem:opaque');
  assert.match(a.scopeNotEstablishedMeans, /no widening was FOUND, not that none exists/);
});

test('U7-23 the graph reports scope widening and folds it into clean', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'lem:finite', type: 'LEMMA', verificationStatus: 'NUMERICAL_PASS',
    statement: String.raw`For every integer $n$ with $1 \le n \le 10^{6}$, $P(n)$ holds.`,
  });
  g.addNode({
    id: 'thm:all', type: 'THEOREM', verificationStatus: 'ANALYTICAL_PASS',
    statement: String.raw`For every integer $n \ge 1$, $P(n)$ holds.`,
  });
  g.addNode({ id: 'ax:base', type: 'AXIOM', statement: 'The base axiom.' });
  g.addRelation({ from: 'thm:all', to: 'lem:finite', type: 'DERIVED_FROM' });
  g.addRelation({ from: 'lem:finite', to: 'ax:base', type: 'DEPENDS_ON' });
  const a = g.audit();
  assert.equal(a.scopeWidening.length, 1);
  assert.equal(a.scopeWidening[0].conclusion, 'thm:all');
  assert.equal(a.scopeWidening[0].premise, 'lem:finite');
  assert.equal(a.scopeWidening[0].premiseBound, '10^6');
  assert.equal(a.clean, false, 'a widening is a finding, not a note');
});

test('U7-24 a declared scope overrides the reading, and says it was declared', () => {
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'L', type: 'LEMMA', statement: 'The bound holds.',
    scope: { kind: 'UNIVERSAL', bound: null },
  });
  assert.equal(g.node('L').scope.kind, 'UNIVERSAL');
  assert.equal(g.node('L').scopeSource, 'DECLARED');
  g.addNode({ id: 'M', type: 'LEMMA', statement: 'The bound holds.' });
  assert.equal(g.node('M').scopeSource, 'READ_FROM_STATEMENT');
  assert.equal(g.node('M').scope.kind, 'NOT_ESTABLISHED');
});

test('U7-25 an uncompared scope does not by itself make the audit unclean', () => {
  // The deliberate asymmetry. Flagging every statement this reader cannot parse
  // would make the audit useless, and refusing to compare is not a finding.
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'ax:base', type: 'AXIOM', statement: 'The base axiom.' });
  g.addNode({ id: 'L', type: 'LEMMA', statement: 'The bound holds.', verificationStatus: 'NUMERICAL_PASS' });
  g.addRelation({ from: 'L', to: 'ax:base', type: 'DEPENDS_ON' });
  const a = g.audit();
  assert.equal(a.scopeWidening.length, 0);
  assert.equal(a.clean, true);
  assert.match(a.scopeNotEstablishedMeans, /deliberate asymmetry/);
});

/* ---------------- U7-26 .. U7-28 · gaps the mutation round found -------- */
/* m05, m06 and m15 survived the first mutation round. Each survivor was a real
 * hole in this file, not a false alarm: the assertions above checked that the
 * citation was REPORTED and never that it stopped being a legitimate root, and
 * nothing exercised an existential premise under a bounded conclusion. The
 * round is recorded in u7-acceptance/raw/mutation-u7.out with the survivors
 * named, and these three cases are why it was worth running. */

test('U7-26 an undischarged citation is not a legitimate root either', () => {
  // m05: `premiseIsSelfStanding` returning true for every EXTERNAL_REFERENCE.
  // Reporting the unchecked hypotheses is not enough — while the citation still
  // roots the chain, the audit says "this is fine" in the same breath.
  const g = createGraph({ paperId: BODY });
  g.addNode({
    id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.',
    hypotheses: [{ statement: 'The operator is compact.' }],
  });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'DEPENDS_ON' });
  const a = g.audit();
  assert.ok(a.unrootedChains.includes('ext:classic'),
    'an undischarged citation does not root anything');
  assert.ok(a.unrootedChains.includes('thm:main'),
    'and neither does the theorem that rests on it');
  assert.equal(a.derivationBreaks.length, 1);
  assert.equal(a.derivationBreaks[0].premise, 'ext:classic');
});

test('U7-27 a citation with no hypotheses recorded roots nothing', () => {
  // m06: `if (!node.hypotheses.length) return true`.
  const g = createGraph({ paperId: BODY });
  g.addNode({ id: 'ext:classic', type: 'EXTERNAL_REFERENCE', statement: 'A classical theorem.' });
  g.addNode({ id: 'thm:main', type: 'THEOREM', statement: 'The main result.' });
  g.addRelation({ from: 'thm:main', to: 'ext:classic', type: 'REQUIRES' });
  const a = g.audit();
  assert.ok(a.unrootedChains.includes('ext:classic'));
  assert.equal(a.derivationBreaks.length, 1);
  assert.equal(a.clean, false);
});

test('U7-28 one point does not support a conclusion about many, bounded or not', () => {
  // m15: the SINGLE_POINT branch. The UNIVERSAL conclusion case is caught
  // earlier by the `c === UNIVERSAL` branch, so only a BOUNDED conclusion
  // reaches this one — and nothing here exercised it.
  const point = readScope('There exists $n$ such that $P(n)$.');
  const bounded = readScope(String.raw`For every $n$ with $n \le 100$, $P(n)$ holds.`);
  assert.equal(point.kind, SCOPE_KIND.SINGLE_POINT.id);
  assert.equal(bounded.kind, SCOPE_KIND.BOUNDED.id);
  const verdict = scopeSupports({ premise: point, conclusion: bounded });
  assert.equal(verdict.support, SCOPE_SUPPORT.SCOPE_WIDENING);
  assert.match(verdict.detail, /more than one point/);
  // and a point for a point is not a widening
  assert.equal(
    scopeSupports({ premise: point, conclusion: point }).support, SCOPE_SUPPORT.COVERED);
});

test('U7-29 a bound on some other symbol is not a bound on the scope', () => {
  // m13 survived round 1 of the mutation set, and it is the mutation that
  // matters most: it removes the requirement that a bound bind the QUANTIFIED
  // variable. Without that requirement this reader read the Riemann Hypothesis
  // as BOUNDED, because the statement bounds the real part of a zero to the
  // critical strip and `< 1` looked like a finite index set.
  //
  // A bound on the value a statement talks about says nothing about how many
  // things it talks about. Left in, it would report a widening under nearly
  // every analytic theorem — which is the same as reporting nothing, but
  // noisier and harder to disbelieve.
  const strip = readScope(
    String.raw`For every nontrivial zero $\rho$ of the function, $0 < \mathrm{Re}\,\rho < 1$.`);
  assert.notEqual(strip.kind, SCOPE_KIND.BOUNDED.id,
    'the bound is on the zero\'s real part, not on how many zeros there are');

  // The positive control in the same breath: a bound ON the quantified
  // variable is still read, so the fix did not simply switch the check off.
  const real = readScope(String.raw`For every integer $n$ with $n \le 500$, $P(n)$ holds.`);
  assert.equal(real.kind, SCOPE_KIND.BOUNDED.id);
  assert.equal(real.bound, '500');

  // And a statement that quantifies over n while bounding something else is
  // not downgraded to BOUNDED by that other bound.
  const mixed = readScope(
    String.raw`For all integers $n$, the error term satisfies $|E| \le 3$.`);
  assert.notEqual(mixed.kind, SCOPE_KIND.BOUNDED.id);
});
