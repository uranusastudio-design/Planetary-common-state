/* U5 acceptance, M and P: structure and attribution. No engine. */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createDependencySet, dischargedBy, scopeCoverage, COVERAGE, SCOPE_KIND, EDGE_KIND, DISCHARGE,
} from './proof-dependency.mjs';
import { proofStep, generateObligations, INFERENCE_RULE, OBLIGATION, DISCHARGEABLE_BY } from './proof-step.mjs';
import { structuralAudit, buildStepReport, STRUCTURAL_AUDIT, STRUCTURAL_CHECK, dischargeCitedHypotheses } from './proof-audit.mjs';
import { STEP_OUTCOME } from './obligation-check.mjs';

const reviewedScope = (kind) => ({
  kind,
  semanticsHash: 'a'.repeat(64),
  sourceId: 'PCS-TEST-BODY-ALPHA',
  sourceVersion: 'v1',
  reviewer: 'Alvin Lin',
  reviewedOn: '2026-12-22',
});

const step = (over = {}) => proofStep({
  stepId: 's1', ofStatement: 'LEMMA-1', ordinal: 1,
  inferenceRule: INFERENCE_RULE.ALGEBRAIC_REWRITE,
  conclusion: 'Eq((x+1)**2, x**2+2*x+1)',
  domain: 'REAL',
  semantics: { freeVariables: ['x'], domain: 'REAL' },
  ...over,
});

/* ---------------- M — structural ---------------- */

test('M01 a tool-written derivation dependency is refused', () => {
  const set = createDependencySet();
  for (const who of ['tool', 'parser', 'PCS', 'claude', 'automatic']) {
    assert.throws(
      () => set.confirmDependency({
        from: 's2', to: 's1', reviewer: who, reviewedOn: '2026-12-22',
        reasoning: 'This reasoning is long enough to pass the length rule, easily.',
      }),
      (e) => e.code === 'NO_NAMED_READER',
      `${who} must not be accepted as a reader`,
    );
  }
});

test('M02 a candidate dependency cannot be promoted by any code path', () => {
  const set = createDependencySet();
  const candidate = set.proposeDependency({ from: 's2', to: 's1', proposedBy: 'import' });
  assert.equal(candidate.kind, EDGE_KIND.CANDIDATE_DEPENDENCY.id);
  assert.equal(candidate.machineWritable, true);
  /* There is no promote(), by construction. */
  assert.equal(typeof set.promote, 'undefined');
  assert.equal(typeof set.upgrade, 'undefined');
  assert.ok(Object.isFrozen(candidate));
  /* And the census never sums the kinds. */
  const census = set.census();
  assert.equal(census.CANDIDATE_DEPENDENCY, 1);
  assert.equal(census.establishedDependencies, 0);
});

test('M03 a caller-supplied discharge verdict is refused', () => {
  for (const key of ['discharge', 'discharged', 'verdict']) {
    assert.throws(
      () => dischargedBy({
        premise: { premiseId: 'p1', [key]: 'DISCHARGED_BY_COMPUTATION' },
        step: step(), evidence: null, verifyExecution: () => ({ binding: 'BOUND' }),
      }),
      (e) => e.code === 'DISCHARGE_VERDICT_NOT_ACCEPTED',
      `a premise carrying its own ${key} must be refused`,
    );
  }
});

test('M04 a premise with evidence for a different transcription is not discharged', () => {
  const verdict = dischargedBy({
    premise: { premiseId: 'p1', assertedScope: reviewedScope(SCOPE_KIND.UNIVERSAL) },
    step: step({ transcription: { machineReadableHash: 'b'.repeat(64) } }),
    evidence: {
      executionId: 'e1', actualInput: { domain: 'REAL' },
      evidenceScope: reviewedScope(SCOPE_KIND.UNIVERSAL),
    },
    verifyExecution: () => ({ binding: 'NOT_BOUND', reasons: ['TRANSCRIPTION_HASH_MISMATCH'] }),
  });
  assert.equal(verdict.discharge, DISCHARGE.OUTSTANDING);
  assert.equal(verdict.contractVerdict, false);
  assert.ok(verdict.reasons.some((r) => r.includes('NOT_BOUND')));
  assert.ok(verdict.reasons.includes('BINDING_TRANSCRIPTION_HASH_MISMATCH'));
});

test('M04b with no verifier available the discharge fails closed', () => {
  const verdict = dischargedBy({
    premise: { premiseId: 'p1', assertedScope: reviewedScope(SCOPE_KIND.UNIVERSAL) },
    step: step(),
    evidence: {
      executionId: 'e1', actualInput: { domain: 'REAL' },
      evidenceScope: reviewedScope(SCOPE_KIND.UNIVERSAL),
    },
    verifyExecution: undefined,
  });
  assert.equal(verdict.discharge, DISCHARGE.OUTSTANDING);
  assert.ok(verdict.reasons.includes('NO_EXECUTION_VERIFIER_AVAILABLE'));
});

test('M05 a premise whose evidence is bound to a different domain is not discharged', () => {
  const verdict = dischargedBy({
    premise: { premiseId: 'p1', assertedScope: reviewedScope(SCOPE_KIND.UNIVERSAL) },
    step: step({ domain: 'REAL' }),
    evidence: {
      executionId: 'e1', actualInput: { domain: 'INTEGER' },
      evidenceScope: reviewedScope(SCOPE_KIND.UNIVERSAL),
    },
    verifyExecution: () => ({ binding: 'BOUND' }),
  });
  assert.equal(verdict.discharge, DISCHARGE.OUTSTANDING);
  assert.ok(verdict.reasons.some((r) => r.startsWith('DOMAIN_MISMATCH')));
});

test('M06 a step justified by a later step is reported', () => {
  const s1 = step({ stepId: 's1', ordinal: 1 });
  const s2 = step({ stepId: 's2', ordinal: 2, premises: ['Eq(x, x)'] });
  const set = createDependencySet();
  set.confirmDependency({
    from: 's1', to: 's2', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
    reasoning: 'Step 1 is written as resting on step 2, which comes after it.',
  });
  const audit = structuralAudit({ steps: [s1, s2], dependencySet: set });
  assert.equal(audit.structuralAudit, STRUCTURAL_AUDIT.GAPS_FOUND);
  assert.ok(audit.findings.some((f) => f.check === STRUCTURAL_CHECK.ORDER));
});

test('M07 a cycle over confirmed dependencies is reported', () => {
  const a = step({ stepId: 'a', ordinal: 3, premises: ['Eq(x, x)'] });
  const b = step({ stepId: 'b', ordinal: 2, premises: ['Eq(x, x)'] });
  const set = createDependencySet();
  const why = 'Recorded so the cycle check has a confirmed edge to walk over.';
  set.confirmDependency({ from: 'a', to: 'b', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22', reasoning: why });
  set.confirmDependency({ from: 'b', to: 'a', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22', reasoning: why });
  const audit = structuralAudit({ steps: [b, a], dependencySet: set });
  assert.ok(audit.findings.some((f) => f.check === STRUCTURAL_CHECK.CIRCULARITY));
});

test('M07b a cycle over candidate edges only is NOT reported as a confirmed cycle', () => {
  const a = step({ stepId: 'a', ordinal: 2, premises: ['Eq(x, x)'] });
  const b = step({ stepId: 'b', ordinal: 1, premises: ['Eq(x, x)'] });
  const set = createDependencySet();
  set.proposeDependency({ from: 'a', to: 'b' });
  set.proposeDependency({ from: 'b', to: 'a' });
  const audit = structuralAudit({ steps: [b, a], dependencySet: set });
  assert.equal(audit.confirmedDependencies, 0);
  assert.ok(!audit.findings.some((f) => f.check === STRUCTURAL_CHECK.CIRCULARITY));
});

test('M08 a step with no justification is reported, and counted', () => {
  const s1 = step({ stepId: 's1', ordinal: 1 });
  const s2 = step({ stepId: 's2', ordinal: 2, premises: [] });
  const audit = structuralAudit({ steps: [s1, s2], dependencySet: createDependencySet() });
  const unsupported = audit.findings.filter((f) => f.check === STRUCTURAL_CHECK.UNSUPPORTED_STEP);
  assert.equal(unsupported.length, 1);
  assert.equal(unsupported[0].stepId, 's2');
  assert.equal(audit.recordedSteps, 2);
});

test('M09 positive control: a fully justified chain passes with no gap', () => {
  const s1 = step({ stepId: 's1', ordinal: 1 });
  const s2 = step({ stepId: 's2', ordinal: 2, premises: ['Eq((x+1)**2, x**2+2*x+1)'] });
  const set = createDependencySet();
  set.confirmDependency({
    from: 's2', to: 's1', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
    reasoning: 'Step 2 uses the identity established in step 1, read in both places.',
  });
  const audit = structuralAudit({ steps: [s1, s2], dependencySet: set });
  assert.equal(audit.structuralAudit, STRUCTURAL_AUDIT.NO_GAP_FOUND_IN_RECORDED_CHAIN);
  assert.deepEqual([...audit.findings], []);
  assert.equal(audit.confirmedDependencies, 1);
  /* And the finding is about what was recorded, not about the proof. */
  assert.match(audit.means, /unrecorded step cannot be audited/);
});

/* ---------------- P — attribution ---------------- */

test('P01 an obligation discharged by another step\'s execution record is not discharged', () => {
  const verdict = dischargedBy({
    premise: { premiseId: 'p1', assertedScope: reviewedScope(SCOPE_KIND.UNIVERSAL) },
    step: step({ stepId: 's1', semantics: { freeVariables: ['x'], domain: 'REAL' } }),
    evidence: {
      executionId: 'e-from-another-step', actualInput: { domain: 'REAL' },
      evidenceScope: reviewedScope(SCOPE_KIND.UNIVERSAL),
    },
    /* U4's verifier is what notices; the point is that U5 asks it. */
    verifyExecution: () => ({ binding: 'NOT_BOUND', reasons: ['SEMANTIC_SNAPSHOT_MISMATCH'] }),
  });
  assert.equal(verdict.discharge, DISCHARGE.OUTSTANDING);
  assert.ok(verdict.reasons.includes('BINDING_SEMANTIC_SNAPSHOT_MISMATCH'));
});

test('P02 NUMERICAL_EVIDENCE never discharges a universal assertion', () => {
  const s = step({
    inferenceRule: INFERENCE_RULE.NUMERICAL_EVIDENCE,
    assertionScope: { kind: SCOPE_KIND.UNIVERSAL },
  });
  const never = s.obligations.find((o) => o.kind === OBLIGATION.SAMPLING_DOES_NOT_REACH_A_UNIVERSAL.id);
  assert.ok(never, 'the obligation must be generated');
  assert.equal(never.dischargeableBy, DISCHARGEABLE_BY.NEVER);

  /* And the scope table itself refuses it. */
  const coverage = scopeCoverage({
    evidenceScope: reviewedScope(SCOPE_KIND.FINITE_SAMPLE),
    assertedScope: reviewedScope(SCOPE_KIND.UNIVERSAL),
  });
  assert.equal(coverage.coverage, COVERAGE.NOT_COVERED);
});

test('P03 a caller-supplied obligation list is refused', () => {
  assert.throws(
    () => proofStep({
      stepId: 's1', ofStatement: 'L1', ordinal: 1,
      inferenceRule: INFERENCE_RULE.ALGEBRAIC_REWRITE, obligations: [],
    }),
    (e) => e.code === 'OBLIGATIONS_NOT_ACCEPTED',
  );
  for (const key of ['discharge', 'verified', 'proofValidity', 'localMathematics']) {
    assert.throws(
      () => proofStep({
        stepId: 's1', ofStatement: 'L1', ordinal: 1,
        inferenceRule: INFERENCE_RULE.ALGEBRAIC_REWRITE, [key]: 'anything',
      }),
      (e) => e.code === 'VERDICT_NOT_ACCEPTED',
      `a step declaring its own ${key} must be refused`,
    );
  }
});

test('P04 PROSE_INFERENCE steps are counted and never reported as verified', () => {
  const s = step({ inferenceRule: INFERENCE_RULE.PROSE_INFERENCE, conclusion: 'and so the result follows' });
  assert.equal(s.obligations.length, 1);
  assert.equal(s.obligations[0].kind, OBLIGATION.THE_IMPLICATION_ITSELF.id);
  assert.equal(s.obligations[0].dischargeableBy, DISCHARGEABLE_BY.OUT_OF_SCOPE);
  /* Not sent to the engine at all. */
  assert.equal(s.expressionGuard, null);
  assert.equal(s.mayReachTheEngine, false);
});

test('P05 no outcome string meaning proved, valid, correct or verified can be produced', () => {
  const forbidden = /^(?:PROVED|VERIFIED|CORRECT|CONFIRMED|VALID|PROOF_VALID)$/;
  for (const v of Object.values(STEP_OUTCOME)) assert.ok(!forbidden.test(v), v);
  for (const v of Object.values(STRUCTURAL_AUDIT)) assert.ok(!forbidden.test(v), v);
  for (const v of Object.values(DISCHARGE)) assert.ok(!forbidden.test(v), v);
  /* MACHINE_VERIFIED_ON_DOMAIN carries its own domain bound in the name and
   * states what it does not establish. */
  assert.match(STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN, /ON_DOMAIN$/);
  assert.equal(step().proofValidity, 'NOT_ASSESSED');
});

test('P06 a step report names what was executed and never merges the two findings', () => {
  const s1 = step({ stepId: 's1', ordinal: 1 });
  const audit = structuralAudit({ steps: [s1], dependencySet: createDependencySet() });
  const report = buildStepReport({
    subject: { id: 'PCS-TEST-BODY-ALPHA', title: 'self-authored test body' },
    source: { identifier: 'PCS-TEST-BODY-ALPHA', version: 'v1' },
    steps: [s1],
    stepResults: [{
      stepId: 's1', ordinal: 1, inferenceRule: INFERENCE_RULE.ALGEBRAIC_REWRITE,
      outcome: STEP_OUTCOME.NOT_ESTABLISHED, obligationCount: 5, outstandingCount: 2, outOfScopeCount: 0,
      outstanding: ['EQUIVALENCE_DIRECTION_RETAINED'],
    }],
    audit,
    engine: { backend: 'sympy', version: '1.14.0' },
  });
  assert.equal(report.u5.proofValidity, 'NOT_ASSESSED');
  assert.ok('structuralAudit' in report.u5 && 'localMathematics' in report.u5);
  assert.notEqual(report.u5.structuralAudit, undefined);
  assert.match(report.u5.strongestStatement, /OUTSTANDING|OUT_OF_SCOPE/);
  // It said "unmodified" until CROSS-01 and CROSS-02 reopened that file.
  assert.match(report.u5.composes, /U4-frozen at 2d9e81d5, reopened on 2026-12-23 for CROSS-01 and CROSS-02/);
  /* The publication whitelist: no expression text leaves. */
  const asText = JSON.stringify(report.u5);
  assert.ok(!asText.includes('x**2+2*x+1'), 'no expression may appear in the report');
  assert.equal(report.u5.expressionsIncluded, false);
});

/* ---------------- obligation generation itself ---------------- */

test('an unrecognised rule generates one never-dischargeable obligation, not none', () => {
  const s = proofStep({
    stepId: 's9', ofStatement: 'L1', ordinal: 1,
    inferenceRule: 'HAND_WAVING', conclusion: 'Eq(x, x)',
  });
  assert.equal(s.ruleIsRecognised, false);
  assert.equal(s.obligations.length, 1);
  assert.equal(s.obligations[0].kind, OBLIGATION.RULE_NOT_RECOGNISED.id);
  assert.equal(s.obligations[0].dischargeableBy, DISCHARGEABLE_BY.NEVER);
});

test('no rule produces an empty obligation set', () => {
  for (const rule of Object.values(INFERENCE_RULE)) {
    const obligations = generateObligations({
      inferenceRule: rule, conclusion: 'Eq(x, x)', branches: [], citedHypotheses: [], premises: [],
    });
    assert.ok(obligations.length > 0, `${rule} generated nothing`);
  }
});

/* ---------------- Q — the cases that need no engine ---------------- */

import { HYPOTHESIS_COMPLETENESS } from './proof-step.mjs';
import { guardExpression, GUARD, PERMITTED_RELATION_HEADS, KNOWN_CONNECTIVES } from './expression-guard.mjs';

const cite = (over = {}) => proofStep({
  stepId: 'c1', ofStatement: 'PCS-TEST-BODY-GAMMA', ordinal: 2,
  inferenceRule: INFERENCE_RULE.CITE_THEOREM,
  citedStatementId: 'PCS-TEST-BODY-DELTA#thm-1',
  premises: ['Eq(x, x)'],
  ...over,
});

test('Q03 CITE_THEOREM with no recorded hypotheses does not auto-discharge', () => {
  const step = cite({ citedHypotheses: [] });
  /* The completeness obligation is generated even with nothing to check. */
  const completeness = step.obligations.find((o) => o.kind === OBLIGATION.HYPOTHESIS_COMPLETENESS.id);
  assert.ok(completeness, 'an empty hypothesis list must still generate the completeness obligation');
  assert.equal(completeness.dischargeableBy, DISCHARGEABLE_BY.REVIEWER);

  const result = dischargeCitedHypotheses(step, { reviews: [] });
  assert.equal(result.allDischarged, false);
  assert.ok(result.completenessReasons.includes('NO_HYPOTHESES_RECORDED'));
  assert.match(result.completenessMeans, /absence of a record, not a finding/);
});

test('Q03b recording hypotheses without establishing completeness does not discharge', () => {
  const step = cite({
    citedHypotheses: ['h1'],
    hypothesisCompleteness: HYPOTHESIS_COMPLETENESS.HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED,
  });
  const result = dischargeCitedHypotheses(step, {
    reviews: [{ hypothesisId: 'h1', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
      checked: 'Read the cited statement and confirmed this hypothesis holds in our setting.' }],
  });
  assert.equal(result.perHypothesis[0].discharge, DISCHARGE.DISCHARGED_BY_REVIEWER);
  assert.equal(result.allDischarged, false, 'one hypothesis reviewed is not the whole list established');
  assert.ok(result.completenessReasons.some((r) => r.startsWith('COMPLETENESS_')));
});

test('Q03c a tool cannot sign for the completeness of a hypothesis list', () => {
  const step = cite({
    citedHypotheses: ['h1'],
    hypothesisCompleteness: HYPOTHESIS_COMPLETENESS.HYPOTHESES_REVIEWED_NONE_FURTHER,
  });
  const result = dischargeCitedHypotheses(step, {
    reviews: [{ hypothesisId: 'h1', reviewer: 'parser', reviewedOn: '2026-12-22', checked: 'x'.repeat(40),
      establishesCompleteness: true }],
  });
  assert.equal(result.allDischarged, false);
  assert.ok(result.completenessReasons.includes('NO_NAMED_READER_FOR_COMPLETENESS'));
});

test('Q04 positive control: HYPOTHESES_REVIEWED_NONE_FURTHER does discharge', () => {
  const step = cite({
    citedHypotheses: ['h1', 'h2'],
    hypothesisCompleteness: HYPOTHESIS_COMPLETENESS.HYPOTHESES_REVIEWED_NONE_FURTHER,
  });
  const result = dischargeCitedHypotheses(step, {
    reviews: [
      { hypothesisId: 'h1', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
        checked: 'Read the cited statement; the continuity hypothesis holds on our domain.' },
      { hypothesisId: 'h2', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
        checked: 'Read the cited statement; the boundedness hypothesis holds on our domain.',
        establishesCompleteness: true },
    ],
  });
  assert.equal(result.allDischarged, true);
  assert.equal(result.completenessDischarge, DISCHARGE.DISCHARGED_BY_REVIEWER);
  assert.deepEqual([...result.outstanding], []);
  /* And it still says what it does not establish. */
  assert.match(result.doesNotEstablish, /does not hold the paper/);
});

test('Q05 a missing or unknown scope does not discharge: NOT_ESTABLISHED is not COVERED', () => {
  const unreviewed = { kind: SCOPE_KIND.UNIVERSAL };
  const reviewed = reviewedScope(SCOPE_KIND.UNIVERSAL);

  /* missing on either side */
  assert.equal(scopeCoverage({ evidenceScope: null, assertedScope: reviewed }).coverage, COVERAGE.NOT_ESTABLISHED);
  assert.equal(scopeCoverage({ evidenceScope: reviewed, assertedScope: null }).coverage, COVERAGE.NOT_ESTABLISHED);
  /* recorded but never reviewed */
  assert.equal(scopeCoverage({ evidenceScope: unreviewed, assertedScope: reviewed }).coverage, COVERAGE.NOT_ESTABLISHED);
  /* and it is not a near miss */
  const r = scopeCoverage({ evidenceScope: null, assertedScope: reviewed });
  assert.match(r.means, /NOT a near miss of COVERED/);
  /* positive control: reviewed on both sides, and covering */
  assert.equal(scopeCoverage({ evidenceScope: reviewed, assertedScope: reviewed }).coverage, COVERAGE.COVERED);
});

test('Q06 an empty case split, and an unrecognised rule, do not auto-pass', () => {
  const empty = proofStep({
    stepId: 'cs', ofStatement: 'L1', ordinal: 1,
    inferenceRule: INFERENCE_RULE.CASE_SPLIT, branches: [], premises: ['Eq(x, x)'],
  });
  const branchCheck = empty.obligations.find((o) => o.kind === OBLIGATION.BRANCH_SET_NON_EMPTY.id);
  assert.ok(branchCheck, 'an empty case split must still be asked whether it has branches');
  assert.ok(empty.obligations.length >= 2);

  const unknown = proofStep({
    stepId: 'u', ofStatement: 'L1', ordinal: 1, inferenceRule: 'ASSERTED_WITHOUT_PROOF',
  });
  assert.equal(unknown.obligations.length, 1);
  assert.equal(unknown.obligations[0].dischargeableBy, DISCHARGEABLE_BY.NEVER);
});

test('Q08 a connective nested below a permitted head is refused; the scan is whole-tree', () => {
  const nested = guardExpression('Eq(x, And(y, z))', { freeVariables: ['x', 'y', 'z'] });
  assert.equal(nested.guard, GUARD.REFUSED_CONNECTIVE);
  assert.ok(nested.reasons.includes('CONNECTIVE_And'));
  /* The outermost head IS permitted - that is the whole point of the case. */
  assert.ok(PERMITTED_RELATION_HEADS.includes('Eq'));

  /* Deeper still, and via operators. */
  for (const expr of ['Eq(x, Not(Or(y, z)))', 'Le(x, ITE(y, 1, 2))', 'Eq(x,1) & Eq(y,2)', '(x > 1) >> (x > 2)']) {
    assert.equal(guardExpression(expr, { freeVariables: ['x', 'y', 'z'] }).guard, GUARD.REFUSED_CONNECTIVE, expr);
  }
  /* Every named connective is refused as the outermost node too. */
  for (const c of KNOWN_CONNECTIVES) {
    const r = guardExpression(`${c}(x, y)`, { freeVariables: ['x', 'y'] });
    assert.equal(r.guard, GUARD.REFUSED_CONNECTIVE, c);
  }
});

test('Q07/Q08 controls: permitted relations are admitted, bare terms are not', () => {
  const V = { freeVariables: ['x', 'y'] };
  for (const expr of ['Eq((x+1)**2, x**2+2*x+1)', 'x**2 >= x', 'Eq(sqrt(x**2), x)', 'Eq(sin(x)**2 + cos(x)**2, 1)']) {
    assert.equal(guardExpression(expr, V).guard, GUARD.ADMITTED, expr);
  }
  assert.equal(guardExpression('Eq(f(x), x)', { ...V, declaredFunctions: { f: 1 } }).guard, GUARD.ADMITTED);
  assert.equal(guardExpression('Eq(f(x), x)', V).guard, GUARD.REFUSED_UNRECOGNISED);
  assert.equal(guardExpression('x + 1', V).guard, GUARD.REFUSED_HEAD_NOT_PERMITTED);
  assert.equal(guardExpression('Piecewise((1, x>0), (0, True))', V).guard, GUARD.REFUSED_HEAD_NOT_PERMITTED);
  /* Fails closed on anything it cannot read. */
  assert.equal(guardExpression('Eq(x, (y', V).guard, GUARD.REFUSED_UNPARSEABLE);
  assert.equal(guardExpression('', V).guard, GUARD.REFUSED_UNPARSEABLE);
  /* And admission is never a confirmation. */
  assert.match(guardExpression('x**2 >= x', V).admissionIsNotAConfirmation, /nothing more/);
});

/* ---------------- §2.4 the scope source check ----------------
 * Added because a mutation survived: removing the review-date requirement
 * left the suite green, which meant nothing was testing what makes a scope
 * mark usable at all. GPT's required condition 3 is this check.
 */

import { scopeSourceCheck } from './proof-dependency.mjs';

test('Q05b a scope mark is unusable when any binding field is missing', () => {
  const complete = reviewedScope(SCOPE_KIND.UNIVERSAL);
  assert.equal(scopeSourceCheck(complete).usable, true, 'the positive control must be usable');

  const required = {
    semanticsHash: 'NO_SEMANTIC_SNAPSHOT',
    sourceId: 'NO_SOURCE',
    sourceVersion: 'NO_SOURCE_VERSION',
    reviewer: 'NO_NAMED_REVIEWER',
    reviewedOn: 'NO_REVIEW_DATE',
  };
  for (const [field, reason] of Object.entries(required)) {
    const mark = { ...complete };
    delete mark[field];
    const r = scopeSourceCheck(mark);
    assert.equal(r.usable, false, `a mark with no ${field} must not be usable`);
    assert.ok(r.reasons.includes(reason), `expected ${reason}, got ${r.reasons.join(', ')}`);

    /* And an unusable mark makes the comparison NOT_ESTABLISHED, never COVERED. */
    const coverage = scopeCoverage({ evidenceScope: mark, assertedScope: complete });
    assert.equal(coverage.coverage, COVERAGE.NOT_ESTABLISHED, `missing ${field} must not yield a comparison`);
  }
});

test('Q05c a tool cannot be the reviewer of a scope mark, and open conditions block it', () => {
  const complete = reviewedScope(SCOPE_KIND.UNIVERSAL);
  for (const who of ['tool', 'parser', 'pcs', 'claude', 'system']) {
    const r = scopeSourceCheck({ ...complete, reviewer: who });
    assert.equal(r.usable, false, `${who} must not be accepted as a scope reviewer`);
    assert.ok(r.reasons.includes('NO_NAMED_REVIEWER'));
  }
  const withOpen = scopeSourceCheck({ ...complete, missingConditions: ['the second quantifier was not read'] });
  assert.equal(withOpen.usable, false);
  assert.ok(withOpen.reasons.some((x) => x.startsWith('CONDITIONS_MISSING')));
  /* A mark that is absent entirely is not a usable one either. */
  assert.equal(scopeSourceCheck(null).usable, false);
  assert.ok(scopeSourceCheck(null).reasons.includes('SCOPE_NOT_RECORDED'));
});
