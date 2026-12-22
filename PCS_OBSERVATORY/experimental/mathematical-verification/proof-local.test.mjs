/* U5 acceptance, N and Q: local mathematics against the FROZEN engine.
 *
 * Needs the engine:  MVL_PYTHON=<venv python> node --test proof-local.test.mjs
 * Without it the engine cases are skipped rather than silently passing - a
 * check satisfied by the absence of its own input is not a check.
 *
 * Every test string here is self-authored (PCS-TEST-BODY-*). No paper text.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSympyRunner } from './sympy-runner.mjs';

import { proofStep, INFERENCE_RULE, OBLIGATION } from './proof-step.mjs';
import { checkObligation, checkStep, refuteInference, STEP_OUTCOME, REFUTATION_KIND, PAIR_BINDING } from './obligation-check.mjs';
import { guardExpression, GUARD, G_U5_08 } from './expression-guard.mjs';
import { SCOPE_KIND, scopeCoverage, COVERAGE } from './proof-dependency.mjs';
import * as SC from './source-contract.mjs';

/* A transcription is bound by U4 to one exact expression text, so each
 * expression in a step needs its own. Built here from the frozen contract,
 * not faked: a hand-written hash would test my arithmetic, not the binding.
 * Every string is self-authored. */
const transcribe = (expression) => SC.transcriptionRecord({
  id: `tr-${expression}`,
  originalRepresentation: `self-authored test statement: ${expression}`,
  machineReadableRepresentation: expression,
  conversionMethod: 'written directly in machine-readable form by the author',
  equivalence: SC.EQUIVALENCE_STATUS.ESTABLISHED_WITHIN_SCOPE,
  equivalenceBasis: SC.EQUIVALENCE_BASIS.HUMAN_REVIEW,
  reviewer: 'Alvin Lin',
  reviewScope: 'the whole statement, both sides, written by the reviewer',
  evidence: ['self-authored PCS test body, no external source'],
});

/* Both halves of an inference, each bound to its own transcription. */
const transcriptionsFor = (expressions) =>
  Object.fromEntries(expressions.map((e) => [e, transcribe(e)]));

const PY = process.env.MVL_PYTHON;
const engine = { skip: PY ? false : 'MVL_PYTHON not set; the frozen engine is not reachable' };
/* G-U7-01 repair. These SymPy stages cost 0.6-2.9 s on a quiet machine, and
 * the shipped DEFAULT_BUDGET allows 20 s. At load average 32.78 the same two
 * stages took 48.6 s and 100.7 s, blew that budget, and the engine correctly
 * returned BUDGET_EXHAUSTED - while these tests assert the completed verdict,
 * because what they are testing is the mathematics (INTEGER against REAL; Gt
 * against Ge), not the resource contract.
 *
 * The repair follows the pattern of PCS-MVL-REGRESSION-TEST-TIMING-DEPENDENCY-02:
 * size the budget the assertion is written against, and state the margin.
 * 180 s against a quiet cost of 0.7 s and 2.9 s is a margin of about 257x and
 * 63x, where the shipped default gave 28x and 7x. The observed failure needed
 * a 70x slowdown.
 *
 * NO ASSERTION IS RELAXED. The expected verdicts are unchanged, the budget
 * shipped in sympy-runner.mjs is unchanged, and the resource contract keeps its
 * own dedicated tests at the default.
 *
 * LIMIT, stated rather than left to be rediscovered: this raises the threshold,
 * it does not remove the dependency. A machine loaded far enough still fails
 * here, and the margin is an argument about the direction of an inequality, not
 * a proof. The sibling tests in this file still run at DEFAULT_BUDGET and are
 * equally load-sensitive; G-U7-01 names these two and only these two were
 * repaired. The class is recorded as open. See
 * PCS-MVL-V2-G-U7-01-CLOSURE-01.md: the defect did NOT reproduce under
 * synthetic CPU load, so this mitigation is UNVERIFIED against its real
 * trigger. */
const G_U7_01_BUDGET = Object.freeze({ wallClockSeconds: 180 });

const runner = PY ? createSympyRunner(PY) : null;
const run = () => ({ runner, python: PY });
const slowRunner = PY ? createSympyRunner(PY, G_U7_01_BUDGET) : null;
const runSlow = () => ({ runner: slowRunner, python: PY });

const mk = (over = {}) => proofStep({
  stepId: 'n', ofStatement: 'PCS-TEST-BODY-ALPHA', ordinal: 1,
  inferenceRule: INFERENCE_RULE.ALGEBRAIC_REWRITE,
  domain: 'REAL',
  semantics: { freeVariables: ['x'], domain: 'REAL', assumptions: [] },
  ...over,
});

const only = (step, kind) => step.obligations.find((o) => o.kind === kind);

/* ---------------- N — local mathematics ---------------- */

test('N01 a sound rewrite is MACHINE_VERIFIED_ON_DOMAIN (L02)', engine, async () => {
  const step = mk({ conclusion: 'Eq((x+1)**2, x**2+2*x+1)' });
  const r = await checkObligation(only(step, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), step, run());
  assert.equal(r.engineStatus, 'TRUE_ON_STATED_DOMAIN');
  assert.equal(r.outcome, STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN);
  assert.equal(r.discharge, 'DISCHARGED_BY_COMPUTATION');
  assert.ok(r.executionId, 'the discharge must carry a bound execution record');
  assert.match(r.doesNotEstablish, /not establish|bounded by its domain/i);
});

test('N02 a rewrite undefined on its own domain is REFUTED_OPERATION_LEGALITY, not "wrong everywhere" (L01)', engine, async () => {
  const step = mk({ conclusion: 'Eq((x**2-1)/(x-1), x+1)' });
  const r = await checkObligation(only(step, OBLIGATION.OPERATIONS_DEFINED_ON_DOMAIN.id), step, run());
  assert.equal(r.engineStatus, 'UNDEFINED_IN_STATED_DOMAIN');
  assert.equal(r.refutationKind, REFUTATION_KIND.REFUTED_OPERATION_LEGALITY.id);
  assert.notEqual(r.refutationKind, REFUTATION_KIND.REFUTED_FORMULA_RELATION.id);
  /* The excluded point is on the record. */
  const excluded = JSON.stringify(r.execution.rawEngineResult);
  assert.match(excluded, /1/);
  /* And the refutation says what it does NOT establish. */
  assert.match(r.refutationMeans.doesNotEstablish, /perfectly good expression|not wrong everywhere/i);
});

test('N03 the same step over two domains gives two answers; the wider is not reported true (L03)', engine, async () => {
  const wide = mk({ conclusion: 'Eq(sqrt(x**2), x)', domain: 'REAL', semantics: { freeVariables: ['x'], domain: 'REAL' } });
  const narrow = mk({ conclusion: 'Eq(sqrt(x**2), x)', domain: 'POSITIVE_REAL', semantics: { freeVariables: ['x'], domain: 'POSITIVE_REAL' } });
  const rw = await checkObligation(only(wide, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), wide, run());
  const rn = await checkObligation(only(narrow, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), narrow, run());
  assert.equal(rw.engineStatus, 'FALSE_WITH_WITNESS');
  assert.equal(rn.engineStatus, 'TRUE_ON_STATED_DOMAIN');
  assert.notEqual(rw.outcome, rn.outcome);
});

test('N04 a formula relation is refuted by an exact legitimate witness (L04)', engine, async () => {
  const step = mk({
    inferenceRule: INFERENCE_RULE.COUNTEREXAMPLE,
    conclusion: 'x**2 >= x', witness: { x: '1/2' },
  });
  const r = await checkObligation(only(step, OBLIGATION.WITNESS_LEGITIMATE.id), step, run());
  assert.equal(r.witnessLegitimacy?.assignmentIsComplete, true);
  assert.equal(r.discharge, 'DISCHARGED_BY_COMPUTATION');
});

test('N05 an out-of-domain instantiation yields no verdict (L05)', engine, async () => {
  const step = mk({
    inferenceRule: INFERENCE_RULE.SPECIALISE,
    conclusion: 'x**2 >= x', witness: { x: '-2' },
    domain: 'POSITIVE_REAL', semantics: { freeVariables: ['x'], domain: 'POSITIVE_REAL' },
  });
  const r = await checkObligation(only(step, OBLIGATION.POINT_IN_DOMAIN.id), step, run());
  assert.equal(r.discharge, 'OUTSTANDING');
  assert.ok(r.reasons.includes('WITNESS_OUTSIDE_DOMAIN'));
});

test('N06 an unreadable step is refused, not affirmed (L06)', engine, async () => {
  /* An undeclared function never reaches the engine: the guard stops it,
   * and if it did reach it the answer is SEMANTICS_NOT_ESTABLISHED. */
  const guard = guardExpression('Eq(f(x), f(x))', { freeVariables: ['x'] });
  assert.equal(guard.guard, GUARD.REFUSED_UNRECOGNISED);

  const step = mk({ conclusion: 'Eq(f(x), f(x))', semantics: { freeVariables: ['x'], domain: 'REAL', declaredFunctions: { f: 1 } } });
  const r = await checkObligation(only(step, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), step, run());
  assert.notEqual(r.outcome, STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN);
  assert.equal(r.engineStatus, 'SEMANTICS_NOT_ESTABLISHED');
  assert.equal(r.outcome, STEP_OUTCOME.MACHINE_REFUSED);
});

test('N07 positive control: a true step is confirmed (L07)', engine, async () => {
  const step = mk({ conclusion: 'Eq(sin(x)**2 + cos(x)**2, 1)' });
  const r = await checkObligation(only(step, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), step, run());
  assert.equal(r.engineStatus, 'TRUE_ON_STATED_DOMAIN');
  assert.equal(r.outcome, STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN);
});

test('N08 a step verified over INTEGER does not discharge the same step over REAL (L08)', engine, async () => {
  const int = mk({ conclusion: 'x**2 >= x', domain: 'INTEGER', semantics: { freeVariables: ['x'], domain: 'INTEGER' } });
  const real = mk({ conclusion: 'x**2 >= x', domain: 'REAL', semantics: { freeVariables: ['x'], domain: 'REAL' } });
  const ri = await checkObligation(only(int, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), int, runSlow());
  const rr = await checkObligation(only(real, OBLIGATION.EQUIVALENCE_ON_DOMAIN.id), real, runSlow());
  assert.equal(ri.engineStatus, 'TRUE_ON_STATED_DOMAIN');
  assert.equal(rr.engineStatus, 'FALSE_WITH_WITNESS');

  /* And the scope table refuses to let the narrower evidence cover the wider
   * assertion, independently of the engine. */
  const mark = (kind) => ({
    kind, semanticsHash: 'c'.repeat(64), sourceId: 'PCS-TEST-BODY-BETA',
    sourceVersion: 'v1', reviewer: 'Alvin Lin', reviewedOn: '2026-12-22',
  });
  assert.equal(
    scopeCoverage({ evidenceScope: mark(SCOPE_KIND.FINITE_SAMPLE), assertedScope: mark(SCOPE_KIND.UNIVERSAL) }).coverage,
    COVERAGE.NOT_COVERED,
  );
});

/* ---------------- Q — GPT's required additions ---------------- */

test('Q01 a counterexample to the conclusion that does not satisfy the premise does not refute the inference (L11)', engine, async () => {
  const step = mk({
    premises: ['x > 3'], conclusion: 'x > 2',
    transcriptions: transcriptionsFor(['x > 3', 'x > 2']),
    inferenceRule: INFERENCE_RULE.SPECIALISE,
    semantics: { freeVariables: ['x'], domain: 'REAL', assumptions: [] },
  });
  const r = await refuteInference({ step, witness: { x: '0' }, ...run() });
  assert.equal(r.outcome, STEP_OUTCOME.NOT_ESTABLISHED);
  assert.equal(r.refutationKind, null);
  assert.ok(r.reasons.some((x) => x.startsWith('PREMISE_DOES_NOT_HOLD_AT_WITNESS')));
  assert.match(r.notPromoted, /NOT promoted/);
});

test('Q02 positive control: premise holds and conclusion fails at one legitimate point (L12)', engine, async () => {
  const step = mk({
    premises: ['x > 1'], conclusion: 'x > 2',
    transcriptions: transcriptionsFor(['x > 1', 'x > 2']),
    inferenceRule: INFERENCE_RULE.SPECIALISE,
    semantics: { freeVariables: ['x'], domain: 'REAL', assumptions: [] },
  });
  const r = await refuteInference({ step, witness: { x: '3/2' }, ...run() });
  assert.deepEqual([...r.premiseStatuses], ['HOLDS_AT_WITNESS']);
  assert.equal(r.conclusionStatus, 'FALSE_AT_WITNESS');
  assert.equal(r.pairBinding, PAIR_BINDING.BOUND);
  assert.equal(r.outcome, STEP_OUTCOME.MACHINE_REFUTED);
  assert.equal(r.refutationKind, REFUTATION_KIND.REFUTED_INFERENCE.id);
  assert.equal(r.executionIds.length, 2);
  assert.match(r.refutationMeans.doesNotEstablish, /theorem is false|cannot be repaired/i);
});

test('Q07 an expression containing a logical connective never reaches the engine', engine, async () => {
  /* The measured defect itself: over REAL the frozen engine calls this
   * FALSE_ON_STATED_DOMAIN, and it is true at x = 3. */
  const step = mk({
    premises: ['x > 1'], conclusion: 'Implies(x > 1, x > 2)',
    inferenceRule: INFERENCE_RULE.SPECIALISE,
  });
  const r = await refuteInference({ step, witness: { x: '3' }, ...run() });
  assert.equal(r.outcome, STEP_OUTCOME.NOT_ESTABLISHED);
  assert.ok(r.reasons.includes('EXPRESSION_REFUSED_BY_GUARD'));
  assert.equal(r.knownDefect?.id, 'G-U5-08');
  assert.match(G_U5_08.guardDoesNotRepair, /does not correct the engine/);
});

test('Q09 a mismatched pair yields NOT_ESTABLISHED, not a refutation', engine, async () => {
  /* The two halves are put over DIFFERENT domains. Even though x = 3/2
   * refutes the conclusion and satisfies the premise over REAL, the pair is
   * not bound and nothing is established. */
  const step = mk({
    premises: [{ expression: 'x > 1' }], conclusion: 'x > 2',
    transcriptions: transcriptionsFor(['x > 1', 'x > 2']),
    inferenceRule: INFERENCE_RULE.SPECIALISE,
  });
  const good = await refuteInference({ step, witness: { x: '3/2' }, ...run() });
  assert.equal(good.outcome, STEP_OUTCOME.MACHINE_REFUTED);

  const mismatched = await refuteInference({
    step: mk({
      premises: [{ expression: 'x > 1' }], conclusion: 'x > 2',
      transcriptions: transcriptionsFor(['x > 1', 'x > 2']),
      inferenceRule: INFERENCE_RULE.SPECIALISE,
      /* a semantic snapshot that is not the one the step records */
      semantics: { freeVariables: ['x'], domain: 'INTEGER', assumptions: [] },
      domain: 'REAL',
    }),
    witness: { x: '3/2' }, ...run(),
  });
  assert.notEqual(mismatched.outcome, STEP_OUTCOME.MACHINE_REFUTED);
});

test('Q10 a premise that is merely not refuted does not stand in for HOLDS_AT_WITNESS', engine, async () => {
  const step = mk({
    premises: ['x > 1'], conclusion: 'x > 2',
    transcriptions: transcriptionsFor(['x > 1', 'x > 2']),
    inferenceRule: INFERENCE_RULE.SPECIALISE,
    domain: 'POSITIVE_REAL', semantics: { freeVariables: ['x'], domain: 'POSITIVE_REAL', assumptions: [] },
  });
  /* The point is outside the stated domain: the premise is not refuted
   * there, and it does not hold there either. */
  const r = await refuteInference({ step, witness: { x: '-2' }, ...run() });
  assert.equal(r.outcome, STEP_OUTCOME.NOT_ESTABLISHED);
  assert.ok(r.reasons.some((x) => x.includes('WITNESS_OUTSIDE_DOMAIN') || x.startsWith('PREMISE_DOES_NOT_HOLD')));
});

test('Q11 a partial witness assignment refutes nothing, on either half', engine, async () => {
  const step = mk({
    premises: ['x > 1'], conclusion: 'x + y > 2',
    transcriptions: transcriptionsFor(['x > 1', 'x + y > 2']),
    inferenceRule: INFERENCE_RULE.SPECIALISE,
    semantics: { freeVariables: ['x', 'y'], domain: 'REAL', assumptions: [] },
  });
  const r = await refuteInference({ step, witness: { x: '3/2' }, ...run() });
  assert.notEqual(r.outcome, STEP_OUTCOME.MACHINE_REFUTED);
  assert.ok(
    r.reasons.some((x) => x.includes('WITNESS_INCOMPLETE') || x.startsWith('CONCLUSION_NOT_FALSE_AT_WITNESS')),
    `expected an incompleteness or non-refutation reason, got ${r.reasons.join(', ')}`,
  );
});

/* ---------------- the whole step ---------------- */

test('a whole step reports its outstanding obligations and asserts nothing about the proof', engine, async () => {
  const step = mk({ conclusion: 'Eq((x+1)**2, x**2+2*x+1)' });
  const r = await checkStep(step, run());
  assert.equal(r.proofValidity, 'NOT_ASSESSED');
  assert.ok(r.obligationCount >= 4);
  /* EQUIVALENCE_DIRECTION_RETAINED is owed to a reviewer and cannot be
   * computed, so a correct rewrite still does not pass on its own. */
  assert.ok(r.outstanding.includes('EQUIVALENCE_DIRECTION_RETAINED'));
  assert.notEqual(r.outcome, STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN);
});
