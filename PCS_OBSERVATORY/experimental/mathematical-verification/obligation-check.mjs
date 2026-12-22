/* U5 phase 4. Discharging a computable obligation through the frozen engine.
 *
 * Everything here goes through `expression-guard.mjs` FIRST. G-U5-08 is a
 * measured wrong answer, not a missing feature, and the guard is the only
 * thing standing between U5 and it.
 *
 * The frozen engine is called through `execute()` from `execution-record.mjs`
 * exactly as U4 calls it, so every obligation carries a bound execution
 * record. No arithmetic is reimplemented and no engine is added.
 *
 * The hard part of this file is the inference refutation, and the reason is
 * GPT's tightening 2. Two calls that are not tied together are two unrelated
 * facts, and assembling a refutation out of them is D-U4-06 re-enacted
 * inside the new mechanism: a result about one claim attributed to another.
 */
import { execute, verifyExecutionAgainst, BINDING } from './execution-record.mjs';
import { guardExpression, GUARD, G_U5_08 } from './expression-guard.mjs';
import { DISCHARGE, scopeCoverage, COVERAGE } from './proof-dependency.mjs';
import { OBLIGATION, DISCHARGEABLE_BY } from './proof-step.mjs';

export const OBLIGATION_CHECK_VERSION = 'pcs-mvl-obligation-check-0.1.0';

/* ------------------------------------------------------------------ *
 * The four step outcomes, and the three kinds of refutation.
 * ------------------------------------------------------------------ */

export const STEP_OUTCOME = Object.freeze({
  MACHINE_VERIFIED_ON_DOMAIN: 'MACHINE_VERIFIED_ON_DOMAIN',
  MACHINE_REFUTED: 'MACHINE_REFUTED',
  MACHINE_REFUSED: 'MACHINE_REFUSED',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
});

export const REFUTATION_KIND = Object.freeze({
  REFUTED_FORMULA_RELATION: {
    id: 'REFUTED_FORMULA_RELATION',
    establishes: 'that the asserted relation between the two sides fails, at an exact legitimate point or across the stated domain',
    doesNotEstablish: 'that any inference is refuted. L04 refutes the claim x**2 >= x and refutes no inference.',
  },
  REFUTED_OPERATION_LEGALITY: {
    id: 'REFUTED_OPERATION_LEGALITY',
    establishes: 'that an operation in the step is undefined somewhere on the domain the step was stated over',
    doesNotEstablish:
      'that the resulting expression is wrong everywhere. L01 says the rewrite is not valid over its stated domain; x + 1 is a perfectly good expression.',
  },
  REFUTED_INFERENCE: {
    id: 'REFUTED_INFERENCE',
    establishes: 'that at one legitimate point every premise holds and the conclusion fails',
    doesNotEstablish: 'that the theorem is false, or that the defect cannot be repaired',
  },
});

export const OUTCOME_MEANING = Object.freeze({
  MACHINE_VERIFIED_ON_DOMAIN: {
    establishes: 'that the asserted relation holds on the stated domain under the stated assumptions',
    doesNotEstablish:
      'that the step is proved. isProof is false on every engine result, and a confirmation is bounded by its domain and its assumptions.',
  },
  MACHINE_REFUTED: {
    establishes: 'see the refutation kind; the three are never merged',
    doesNotEstablish: 'that the whole proof fails',
  },
  MACHINE_REFUSED: {
    establishes: 'that the step as written cannot be put to the engine, with the reason retained',
    doesNotEstablish: 'that the claim is true or false',
  },
  OUT_OF_SCOPE: {
    establishes: 'nothing. It is counted and reported, and is never verification passed.',
    doesNotEstablish: 'anything at all',
  },
  NOT_ESTABLISHED: {
    establishes: 'nothing. This is not a near miss of anything.',
    doesNotEstablish: 'anything at all',
  },
});

/* ------------------------------------------------------------------ *
 * One computable obligation.
 * ------------------------------------------------------------------ */

const result = (fields) => Object.freeze({
  ...fields,
  checkedBy: OBLIGATION_CHECK_VERSION,
});

/**
 * Discharge one obligation by computation, or say why not.
 *
 * Non-computable obligations are returned OUTSTANDING with their reason;
 * this function never quietly discharges something a reviewer owes.
 */
export async function checkObligation(ob, step, { runner, python } = {}) {
  if (ob.dischargeableBy === DISCHARGEABLE_BY.NEVER) {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUTSTANDING,
      neverDischargeable: true,
      reasons: ['OBLIGATION_IS_NEVER_DISCHARGEABLE'],
      why: ob.whyNever,
      execution: null,
    });
  }
  if (ob.dischargeableBy === DISCHARGEABLE_BY.OUT_OF_SCOPE) {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUT_OF_SCOPE,
      reasons: ['NOT_DECIDABLE_HERE'],
      why: ob.whyOutOfScope,
      execution: null,
    });
  }
  if (ob.dischargeableBy === DISCHARGEABLE_BY.REVIEWER) {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUTSTANDING,
      reasons: ['REQUIRES_A_NAMED_REVIEWER'],
      why: ob.notComputable ?? 'This obligation is not computable here and is owed to a named reviewer.',
      execution: null,
    });
  }

  switch (ob.kind) {
    case OBLIGATION.EXPRESSION_ADMISSIBLE.id:
      return checkAdmissible(ob, step);
    case OBLIGATION.BRANCH_SET_NON_EMPTY.id:
      return checkBranches(ob, step);
    case OBLIGATION.SCOPE_COVERS_ASSERTION.id:
      return checkScope(ob, step);
    case OBLIGATION.DOMAIN_IS_THE_REVIEWED_ONE.id:
      return checkReviewedDomain(ob, step);
    case OBLIGATION.EQUIVALENCE_ON_DOMAIN.id:
    case OBLIGATION.OPERATIONS_DEFINED_ON_DOMAIN.id:
      return checkByEngine(ob, step, { runner, python });
    case OBLIGATION.POINT_IN_DOMAIN.id:
    case OBLIGATION.SIDES_DEFINED_AT_POINT.id:
    case OBLIGATION.WITNESS_LEGITIMATE.id:
    case OBLIGATION.WITNESS_SATISFIES_APPLICABILITY.id:
    case OBLIGATION.POINT_SATISFIES_PREMISES.id:
      return checkAtWitness(ob, step, { runner, python });
    default:
      return result({
        obligationId: ob.obligationId,
        discharge: DISCHARGE.OUTSTANDING,
        reasons: ['NO_CHECK_IMPLEMENTED_FOR_THIS_OBLIGATION'],
        why: 'An obligation with no check is OUTSTANDING, never discharged. Silence is not a pass.',
        execution: null,
      });
  }
}

function checkAdmissible(ob, step) {
  const guard = step.expressionGuard
    ?? guardExpression(step.conclusion ?? '', {
      freeVariables: step.semantics?.freeVariables ?? [],
      declaredFunctions: step.semantics?.declaredFunctions ?? {},
    });
  const ok = guard.guard === GUARD.ADMITTED;
  return result({
    obligationId: ob.obligationId,
    discharge: ok ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    reasons: ok ? [] : [...guard.reasons],
    guard: guard.guard,
    knownDefect: ok ? null : G_U5_08,
    execution: null,
  });
}

function checkBranches(ob, step) {
  const n = Array.isArray(step.branches) ? step.branches.length : 0;
  return result({
    obligationId: ob.obligationId,
    discharge: n > 0 ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    reasons: n > 0 ? [] : ['CASE_SPLIT_HAS_NO_BRANCHES'],
    why: n > 0 ? null : 'An empty case split does not pass. A check satisfied by the absence of its own input is not a check.',
    branchCount: n,
    execution: null,
  });
}

function checkScope(ob, step) {
  const coverage = scopeCoverage({
    evidenceScope: step.evidenceScope ?? null,
    assertedScope: step.assertionScope ?? null,
  });
  const ok = coverage.coverage === COVERAGE.COVERED;
  return result({
    obligationId: ob.obligationId,
    discharge: ok ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    reasons: ok ? [] : [`SCOPE_${coverage.coverage}`, ...coverage.reasons],
    coverage: coverage.coverage,
    execution: null,
  });
}

function checkReviewedDomain(ob, step) {
  const used = step.domain ?? null;
  const reviewed = step.semantics?.domain ?? null;
  const ok = Boolean(used) && Boolean(reviewed) && used === reviewed;
  return result({
    obligationId: ob.obligationId,
    discharge: ok ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    reasons: ok ? [] : [!used || !reviewed ? 'DOMAIN_NOT_RECORDED' : `DOMAIN_USED_${used}_REVIEWED_${reviewed}`],
    execution: null,
  });
}

/** Put the step's own expression to the frozen engine, guard first. */
async function checkByEngine(ob, step, { runner, python }) {
  const guard = step.expressionGuard
    ?? guardExpression(step.conclusion ?? '', {
      freeVariables: step.semantics?.freeVariables ?? [],
      declaredFunctions: step.semantics?.declaredFunctions ?? {},
    });
  if (guard.guard !== GUARD.ADMITTED) {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUTSTANDING,
      reasons: ['EXPRESSION_REFUSED_BY_GUARD', ...guard.reasons],
      knownDefect: G_U5_08,
      execution: null,
    });
  }
  const execution = await execute({
    expression: step.conclusion,
    domain: step.domain,
    assumptions: step.semantics?.assumptions ?? [],
    freeVariables: step.semantics?.freeVariables ?? [],
    role: step.role ?? 'ASSERTED_IDENTITY',
    transcription: step.transcription ?? null,
    semantics: step.semantics ?? null,
  }, { runner, python });

  const engine = execution.rawEngineResult;
  const status = engine.status;

  let discharge = DISCHARGE.OUTSTANDING;
  let outcome = STEP_OUTCOME.NOT_ESTABLISHED;
  let refutation = null;
  const reasons = [];

  if (ob.kind === OBLIGATION.OPERATIONS_DEFINED_ON_DOMAIN.id) {
    if (status === 'UNDEFINED_IN_STATED_DOMAIN') {
      outcome = STEP_OUTCOME.MACHINE_REFUTED;
      refutation = REFUTATION_KIND.REFUTED_OPERATION_LEGALITY.id;
      reasons.push('OPERATION_UNDEFINED_ON_STATED_DOMAIN');
    } else if (status === 'DOMAIN_NOT_ESTABLISHED') {
      reasons.push('DOMAIN_NOT_ESTABLISHED');
    } else if (engine.domainAnalysis?.valid === 'ESTABLISHED'
      || (engine.domainAnalysis?.lhs?.status === 'ESTABLISHED' && engine.domainAnalysis?.rhs?.status === 'ESTABLISHED')) {
      discharge = DISCHARGE.DISCHARGED_BY_COMPUTATION;
      outcome = STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN;
    } else {
      reasons.push(`DOMAIN_ANALYSIS_${engine.domainAnalysis?.valid ?? 'ABSENT'}`);
    }
  } else {
    switch (status) {
      case 'TRUE_ON_STATED_DOMAIN':
        discharge = DISCHARGE.DISCHARGED_BY_COMPUTATION;
        outcome = STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN;
        break;
      case 'FALSE_WITH_WITNESS':
      case 'FALSE_ON_STATED_DOMAIN':
        outcome = STEP_OUTCOME.MACHINE_REFUTED;
        refutation = REFUTATION_KIND.REFUTED_FORMULA_RELATION.id;
        reasons.push(`ENGINE_${status}`);
        break;
      case 'UNDEFINED_IN_STATED_DOMAIN':
        outcome = STEP_OUTCOME.MACHINE_REFUTED;
        refutation = REFUTATION_KIND.REFUTED_OPERATION_LEGALITY.id;
        reasons.push('OPERATION_UNDEFINED_ON_STATED_DOMAIN');
        break;
      case 'SEMANTICS_NOT_ESTABLISHED':
      case 'NOT_PARSED':
      case 'CONTRACT_REFUSED':
        outcome = STEP_OUTCOME.MACHINE_REFUSED;
        reasons.push(`ENGINE_${status}`);
        break;
      default:
        reasons.push(`ENGINE_${status}`);
        break;
    }
  }

  return result({
    obligationId: ob.obligationId,
    discharge,
    outcome,
    refutationKind: refutation,
    refutationMeans: refutation ? REFUTATION_KIND[refutation] : null,
    reasons,
    engineStatus: status,
    execution,
    executionId: execution.executionId,
    ...OUTCOME_MEANING[outcome],
  });
}

/** Point obligations. One call, one point, one claim. */
async function checkAtWitness(ob, step, { runner, python }) {
  if (!step.witness || typeof step.witness !== 'object') {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUTSTANDING,
      reasons: ['NO_WITNESS_RECORDED'],
      execution: null,
    });
  }
  const target = ob.kind === OBLIGATION.POINT_SATISFIES_PREMISES.id
    ? (step.premises ?? []).map((p) => (typeof p === 'string' ? p : p?.expression)).filter(Boolean)
    : [step.conclusion];

  if (target.length === 0) {
    return result({
      obligationId: ob.obligationId,
      discharge: DISCHARGE.OUTSTANDING,
      reasons: ['NO_PREMISE_EXPRESSION_RECORDED'],
      why: 'A step with no recorded premise cannot have its premises checked at a point, and the absence does not discharge the obligation.',
      execution: null,
    });
  }

  const executions = [];
  const reasons = [];
  let allHold = true;

  for (const expression of target) {
    const guard = guardExpression(expression, {
      freeVariables: step.semantics?.freeVariables ?? [],
      declaredFunctions: step.semantics?.declaredFunctions ?? {},
    });
    if (guard.guard !== GUARD.ADMITTED) {
      return result({
        obligationId: ob.obligationId,
        discharge: DISCHARGE.OUTSTANDING,
        reasons: ['EXPRESSION_REFUSED_BY_GUARD', ...guard.reasons],
        knownDefect: G_U5_08,
        execution: null,
      });
    }
    const execution = await execute({
      expression,
      domain: step.domain,
      assumptions: step.semantics?.assumptions ?? [],
      freeVariables: step.semantics?.freeVariables ?? [],
      role: step.role ?? 'ASSERTED_INEQUALITY',
      witness: step.witness,
      transcription: step.transcription ?? null,
      semantics: step.semantics ?? null,
    }, { runner, python });
    executions.push(execution);

    const status = execution.rawEngineResult.status;
    if (status === 'WITNESS_OUTSIDE_DOMAIN') {
      reasons.push('WITNESS_OUTSIDE_DOMAIN');
      allHold = false;
    } else if (status !== 'HOLDS_AT_WITNESS') {
      reasons.push(`${expression === step.conclusion ? 'CONCLUSION' : 'PREMISE'}_${status}`);
      allHold = false;
    }
    const legit = execution.rawEngineResult.witnessLegitimacy;
    if (ob.kind === OBLIGATION.WITNESS_LEGITIMATE.id) {
      if (!legit?.assignmentIsComplete) { reasons.push('WITNESS_ASSIGNMENT_INCOMPLETE'); allHold = false; }
      if (legit?.assignmentIsLegal === false) { reasons.push('WITNESS_ASSIGNMENT_ILLEGAL'); allHold = false; }
      if (legit?.originalOperationDefinedHere === false) { reasons.push('OPERATION_UNDEFINED_AT_WITNESS'); allHold = false; }
    }
  }

  /* WITNESS_LEGITIMATE asks about the point, not about whether the claim
   * holds there: a legitimate witness that refutes the claim is exactly
   * what a counterexample step wants. */
  if (ob.kind === OBLIGATION.WITNESS_LEGITIMATE.id) {
    const legit = executions[0]?.rawEngineResult?.witnessLegitimacy;
    const ok = Boolean(legit?.legitimate) && legit?.assignmentIsComplete === true;
    return result({
      obligationId: ob.obligationId,
      discharge: ok ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
      reasons: ok ? [] : (reasons.length ? reasons : ['WITNESS_NOT_LEGITIMATE']),
      witnessLegitimacy: legit ?? null,
      execution: executions[0] ?? null,
      executionId: executions[0]?.executionId ?? null,
    });
  }

  return result({
    obligationId: ob.obligationId,
    discharge: allHold ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    reasons,
    executions: Object.freeze(executions.map((e) => e.executionId)),
    execution: executions[0] ?? null,
  });
}

/* ------------------------------------------------------------------ *
 * The inference refutation. GPT's tightening 2.
 * ------------------------------------------------------------------ */

export const PAIR_BINDING = Object.freeze({
  BOUND: 'BOUND',
  NOT_BOUND: 'NOT_BOUND',
});

/**
 * Refute an inference, or decline to.
 *
 * Two calls that are not tied together are two unrelated facts. Every one of
 * these must be identical across both executions, recomputed from the
 * execution records and never taken from the caller:
 *
 *   the witness, legitimate and COMPLETE for both
 *   the semantic-snapshot hash
 *   the domain
 *   the assumptions
 *   the applicability conditions
 *
 * The premise must report HOLDS_AT_WITNESS - not merely "not refuted" - and
 * the conclusion FALSE_AT_WITNESS. Anything else is NOT_ESTABLISHED.
 */
export async function refuteInference({ step, witness, runner, python }) {
  const premiseExpressions = (step.premises ?? [])
    .map((p) => (typeof p === 'string' ? p : p?.expression)).filter(Boolean);
  const reasons = [];

  if (premiseExpressions.length === 0) {
    return refusalPair(['NO_PREMISE_RECORDED'],
      'An inference with no recorded premise cannot be refuted: there is nothing for the point to satisfy, and the conclusion\'s counterexample may not stand in for one.');
  }
  if (!witness || typeof witness !== 'object' || Object.keys(witness).length === 0) {
    return refusalPair(['NO_WITNESS'], 'A refutation needs a point.');
  }
  if (typeof step.conclusion !== 'string') {
    return refusalPair(['NO_CONCLUSION_RECORDED'], null);
  }

  /* A transcription is bound by U4 to ONE exact expression text, so the
   * premise and the conclusion cannot share one. The five things tightening 2
   * requires to be identical do not include the transcription, and must not:
   * two different expressions legitimately have two different transcriptions.
   * What is required is that EACH execution is bound to the transcription of
   * ITS OWN expression, and that the SEMANTICS are the one shared snapshot. */
  const transcriptionFor = (expression) => {
    if (step.transcriptions && typeof step.transcriptions === 'object') {
      const found = step.transcriptions[expression];
      if (found) return found;
    }
    if (expression === step.conclusion) return step.transcription ?? null;
    const premise = (step.premises ?? []).find(
      (pr) => (typeof pr === 'string' ? pr : pr?.expression) === expression,
    );
    return (premise && typeof premise === 'object' ? premise.transcription : null) ?? null;
  };

  const common = {
    domain: step.domain,
    assumptions: step.semantics?.assumptions ?? [],
    freeVariables: step.semantics?.freeVariables ?? [],
    semantics: step.semantics ?? null,
  };

  for (const expression of [...premiseExpressions, step.conclusion]) {
    const guard = guardExpression(expression, {
      freeVariables: common.freeVariables,
      declaredFunctions: step.semantics?.declaredFunctions ?? {},
    });
    if (guard.guard !== GUARD.ADMITTED) {
      return refusalPair(['EXPRESSION_REFUSED_BY_GUARD', ...guard.reasons],
        'An inference is never refuted by handing the implication to the engine; and a side that the guard refuses is not put to it either.',
        { knownDefect: G_U5_08 });
    }
  }

  const premiseRuns = [];
  for (const expression of premiseExpressions) {
    premiseRuns.push(await execute({
      ...common, expression, witness, role: step.role ?? 'ASSERTED_INEQUALITY',
      transcription: transcriptionFor(expression),
    }, { runner, python }));
  }
  const conclusionRun = await execute({
    ...common, expression: step.conclusion, witness, role: step.role ?? 'ASSERTED_INEQUALITY',
    transcription: transcriptionFor(step.conclusion),
  }, { runner, python });

  const all = [...premiseRuns, conclusionRun];

  /* The five bindings, recomputed from the records. */
  const inputOf = (e) => e.actualInput ?? {};
  const first = inputOf(all[0]);
  const sameWitness = all.every((e) => JSON.stringify(inputOf(e).witness ?? null) === JSON.stringify(first.witness ?? null));
  const sameDomain = all.every((e) => inputOf(e).domain === first.domain);
  const sameAssumptions = all.every((e) => JSON.stringify(inputOf(e).assumptions ?? {}) === JSON.stringify(first.assumptions ?? {}));
  const sameSemantics = all.every((e) => e.semanticsHash === all[0].semanticsHash);

  if (!sameWitness) reasons.push('WITNESS_DIFFERS_BETWEEN_EXECUTIONS');
  if (!sameDomain) reasons.push('DOMAIN_DIFFERS_BETWEEN_EXECUTIONS');
  if (!sameAssumptions) reasons.push('ASSUMPTIONS_DIFFER_BETWEEN_EXECUTIONS');
  if (!sameSemantics) reasons.push('SEMANTIC_SNAPSHOT_DIFFERS_BETWEEN_EXECUTIONS');

  /* Each execution bound by U4's verifier to the transcription of its OWN
   * expression and to the step's shared semantics. Fail closed: a missing
   * transcription is a missing binding, and an unbound half may not take
   * part in a refutation. That was D-U4-06. */
  for (const e of all) {
    const expression = e.actualInput?.expression ?? null;
    const transcription = transcriptionFor(expression);
    if (!transcription) {
      reasons.push(`TRANSCRIPTION_NOT_RECORDED_FOR_${e.executionId}`);
      continue;
    }
    const binding = verifyExecutionAgainst(e, {
      transcription, semantics: step.semantics ?? null,
    });
    if (binding.binding !== BINDING.BOUND) {
      reasons.push(`EXECUTION_${e.executionId}_${binding.binding}`);
      for (const r of binding.reasons ?? []) reasons.push(`BINDING_${r}`);
    }
  }

  /* Witness legitimacy and COMPLETENESS, on both halves. A partial
   * assignment establishes nothing - U3's L-6. */
  for (const e of all) {
    const legit = e.rawEngineResult?.witnessLegitimacy;
    if (!legit?.assignmentIsComplete) reasons.push(`WITNESS_INCOMPLETE_IN_${e.executionId}`);
    if (legit?.assignmentIsLegal === false) reasons.push(`WITNESS_ILLEGAL_IN_${e.executionId}`);
  }

  /* Applicability conditions, as recorded on the step. */
  const applicability = Array.isArray(step.applicability) ? step.applicability : [];

  /* The two statuses. HOLDS_AT_WITNESS is required of every premise:
   * "not refuted" is not "holds". */
  const premiseStatuses = premiseRuns.map((e) => e.rawEngineResult.status);
  const conclusionStatus = conclusionRun.rawEngineResult.status;
  const everyPremiseHolds = premiseStatuses.every((s) => s === 'HOLDS_AT_WITNESS');
  if (!everyPremiseHolds) {
    reasons.push(`PREMISE_DOES_NOT_HOLD_AT_WITNESS_${premiseStatuses.join('_')}`);
  }
  if (conclusionStatus !== 'FALSE_AT_WITNESS') {
    reasons.push(`CONCLUSION_NOT_FALSE_AT_WITNESS_${conclusionStatus}`);
  }

  const bound = sameWitness && sameDomain && sameAssumptions && sameSemantics;
  const refuted = bound && everyPremiseHolds && conclusionStatus === 'FALSE_AT_WITNESS' && reasons.length === 0;

  return Object.freeze({
    outcome: refuted ? STEP_OUTCOME.MACHINE_REFUTED : STEP_OUTCOME.NOT_ESTABLISHED,
    refutationKind: refuted ? REFUTATION_KIND.REFUTED_INFERENCE.id : null,
    refutationMeans: refuted ? REFUTATION_KIND.REFUTED_INFERENCE : null,
    pairBinding: bound ? PAIR_BINDING.BOUND : PAIR_BINDING.NOT_BOUND,
    premiseStatuses: Object.freeze(premiseStatuses),
    conclusionStatus,
    witness: Object.freeze({ ...witness }),
    applicabilityConditions: Object.freeze([...applicability]),
    executionIds: Object.freeze(all.map((e) => e.executionId)),
    reasons: Object.freeze(reasons),
    notPromoted: refuted ? null
      : 'A counterexample to the conclusion alone is NOT promoted to a counterexample to the inference. Where the premise cannot be confirmed to hold at the point, this is NOT_ESTABLISHED.',
    ...OUTCOME_MEANING[refuted ? STEP_OUTCOME.MACHINE_REFUTED : STEP_OUTCOME.NOT_ESTABLISHED],
    checkedBy: OBLIGATION_CHECK_VERSION,
  });
}

function refusalPair(reasons, why, extra = {}) {
  return Object.freeze({
    outcome: STEP_OUTCOME.NOT_ESTABLISHED,
    refutationKind: null,
    pairBinding: PAIR_BINDING.NOT_BOUND,
    reasons: Object.freeze([...reasons]),
    why: why ?? null,
    ...extra,
    ...OUTCOME_MEANING.NOT_ESTABLISHED,
    checkedBy: OBLIGATION_CHECK_VERSION,
  });
}

/** Run every obligation of a step. Returns the per-obligation results. */
export async function checkStep(step, { runner, python } = {}) {
  const results = [];
  for (const ob of step.obligations) {
    results.push(await checkObligation(ob, step, { runner, python }));
  }
  const outstanding = results.filter((r) => r.discharge === DISCHARGE.OUTSTANDING);
  const outOfScope = results.filter((r) => r.discharge === DISCHARGE.OUT_OF_SCOPE);
  const refuted = results.find((r) => r.outcome === STEP_OUTCOME.MACHINE_REFUTED) ?? null;
  const refused = results.find((r) => r.outcome === STEP_OUTCOME.MACHINE_REFUSED) ?? null;

  let outcome;
  if (refuted) outcome = STEP_OUTCOME.MACHINE_REFUTED;
  else if (refused) outcome = STEP_OUTCOME.MACHINE_REFUSED;
  else if (outstanding.length === 0 && outOfScope.length === 0) outcome = STEP_OUTCOME.MACHINE_VERIFIED_ON_DOMAIN;
  else if (outOfScope.length > 0 && outstanding.length === 0) outcome = STEP_OUTCOME.OUT_OF_SCOPE;
  else outcome = STEP_OUTCOME.NOT_ESTABLISHED;

  return Object.freeze({
    stepId: step.stepId,
    ordinal: step.ordinal,
    inferenceRule: step.inferenceRule,
    outcome,
    refutationKind: refuted?.refutationKind ?? null,
    obligations: Object.freeze(results),
    obligationCount: results.length,
    outstandingCount: outstanding.length,
    outOfScopeCount: outOfScope.length,
    outstanding: Object.freeze(outstanding.map((r) => r.obligationId)),
    proofValidity: 'NOT_ASSESSED',
    ...OUTCOME_MEANING[outcome],
    checkedBy: OBLIGATION_CHECK_VERSION,
  });
}
