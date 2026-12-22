/* U5 phase 2. The proof step, and the obligations its rule generates.
 *
 * K07: nothing in this repository represented one inference step. Eleven
 * node types, all statement-scale. There was no object for "line 4 of the
 * proof of Lemma 3.2", no ordering among such objects, and therefore
 * nowhere to record what justifies one. Every other U5 gap is downstream.
 *
 * TWO RULES SHAPE THIS FILE.
 *
 * 1. Obligations are GENERATED from the declared rule, never written by the
 *    caller. A caller-written obligation list is D-U4-01 again: a step would
 *    be able to declare itself free of obligations and pass.
 *
 * 2. No empty obligation set passes. A check that is satisfied by the
 *    absence of its own input is not a check - the shape of D-U4-05, where
 *    a partial review scope read as a whole-statement review. An unknown
 *    rule generates one obligation that can never be discharged, rather
 *    than generating none and sailing through.
 *
 * Nothing here calls an engine. Computing an obligation is phase 4's work,
 * in `obligation-check.mjs`, and it goes through the guard first.
 */
import { guardExpression, GUARD } from './expression-guard.mjs';
import { SCOPE_KIND } from './proof-dependency.mjs';

export const PROOF_STEP_VERSION = 'pcs-mvl-proof-step-0.1.0';

export class StepError extends Error {
  constructor(code, message) { super(message); this.name = 'StepError'; this.code = code; }
}
const fail = (code, message) => { throw new StepError(code, message); };

/* ------------------------------------------------------------------ *
 * How an obligation may be discharged. Set by the obligation's own kind,
 * never by whoever is trying to discharge it.
 * ------------------------------------------------------------------ */

export const DISCHARGEABLE_BY = Object.freeze({
  COMPUTATION: 'COMPUTATION',
  REVIEWER: 'REVIEWER',
  NEVER: 'NEVER',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
});

/* ------------------------------------------------------------------ *
 * The obligation catalogue.
 *
 * `measured` names the probe case where the frozen engine was OBSERVED
 * doing this. An obligation with no measured capability is not marked
 * computable - GPT's required condition 4. Three things are deliberately
 * absent from the computable column because they were measured absent:
 * set inclusion (L13), general logical implication (L09/L10/L15, and
 * G-U5-08), arbitrary function equivalence (L14).
 * ------------------------------------------------------------------ */

export const OBLIGATION = Object.freeze({
  EQUIVALENCE_ON_DOMAIN: {
    id: 'EQUIVALENCE_ON_DOMAIN',
    asks: 'Do the premise and the conclusion stand in the asserted relation across the stated domain?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L02',
  },
  OPERATIONS_DEFINED_ON_DOMAIN: {
    id: 'OPERATIONS_DEFINED_ON_DOMAIN',
    asks: 'Is every operation in the step defined at every point of the stated domain?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L01',
  },
  DOMAIN_IS_THE_REVIEWED_ONE: {
    id: 'DOMAIN_IS_THE_REVIEWED_ONE',
    asks: 'Is the domain used the one the reviewed semantics recorded?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'U4 snapshot hash',
  },
  EQUIVALENCE_DIRECTION_RETAINED: {
    id: 'EQUIVALENCE_DIRECTION_RETAINED',
    asks: 'Are the original operating conditions and the direction of the equivalence retained?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
  },
  SUBDOMAIN_INCLUSION: {
    id: 'SUBDOMAIN_INCLUSION',
    asks: 'Is the restricted domain contained in the original one?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
    notComputable:
      'Measured absent, L13: the six domains are an enumeration and there is no set-inclusion question to ask the engine. Asking returns SEMANTICS_NOT_ESTABLISHED.',
  },
  POINT_IN_DOMAIN: {
    id: 'POINT_IN_DOMAIN',
    asks: 'Does the point lie in the stated domain?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L05',
  },
  SIDES_DEFINED_AT_POINT: {
    id: 'SIDES_DEFINED_AT_POINT',
    asks: 'Are both sides defined at the point?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L04',
  },
  POINT_SATISFIES_PREMISES: {
    id: 'POINT_SATISFIES_PREMISES',
    asks: 'Does the point satisfy every premise of the step?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L12',
    whyItExists:
      'Without it, a counterexample to the conclusion alone would be promoted to a counterexample to the inference. L11 is that mistake: both halves FALSE_AT_WITNESS, and the premise does not hold there.',
  },
  CASES_COVER_DOMAIN: {
    id: 'CASES_COVER_DOMAIN',
    asks: 'Do the branches cover the stated domain?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
  },
  BRANCH_SET_NON_EMPTY: {
    id: 'BRANCH_SET_NON_EMPTY',
    asks: 'Does the case split have branches at all?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'structural',
  },
  CITED_HYPOTHESIS: {
    id: 'CITED_HYPOTHESIS',
    asks: 'Is this recorded hypothesis of the cited theorem satisfied here?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
    whyReviewerOnly: 'PCS does not hold the cited paper and may not redistribute it.',
  },
  HYPOTHESIS_COMPLETENESS: {
    id: 'HYPOTHESIS_COMPLETENESS',
    asks: 'Has someone established that the recorded hypothesis list is the whole list?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
    whyItExists:
      'An empty hypothesis list is not a discharged one. Without this obligation, citing a theorem and recording none of its hypotheses would be the cheapest way to pass.',
  },
  CITED_STATEMENT_MATCHES_USE: {
    id: 'CITED_STATEMENT_MATCHES_USE',
    asks: 'Does the recorded statement of the cited theorem match the use made of it here?',
    dischargeableBy: DISCHARGEABLE_BY.REVIEWER,
    measured: null,
  },
  WITNESS_LEGITIMATE: {
    id: 'WITNESS_LEGITIMATE',
    asks: 'Is the witness a legal, complete assignment with the original operation defined there?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L04',
  },
  WITNESS_SATISFIES_APPLICABILITY: {
    id: 'WITNESS_SATISFIES_APPLICABILITY',
    asks: 'Does the witness satisfy every applicability condition of the original claim?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L05, L12',
  },
  SCOPE_COVERS_ASSERTION: {
    id: 'SCOPE_COVERS_ASSERTION',
    asks: 'Does the recorded scope of the evidence cover the scope the step asserts?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'L08',
  },
  SAMPLING_DOES_NOT_REACH_A_UNIVERSAL: {
    id: 'SAMPLING_DOES_NOT_REACH_A_UNIVERSAL',
    asks: 'Can a finite sample discharge a universal assertion?',
    dischargeableBy: DISCHARGEABLE_BY.NEVER,
    measured: 'L08',
    whyNever:
      'It cannot, and the obligation exists so that the impossibility is recorded against the step rather than passed over. G-U5-01: derivationBreaks() counted NUMERICAL_PASS as an established premise while the status\'s own text said it establishes nothing as a theorem.',
  },
  THE_IMPLICATION_ITSELF: {
    id: 'THE_IMPLICATION_ITSELF',
    asks: 'Does the conclusion follow from the premises?',
    dischargeableBy: DISCHARGEABLE_BY.OUT_OF_SCOPE,
    measured: null,
    whyOutOfScope:
      'An inference written in mathematical prose is not decidable here. It is counted and reported, never passed.',
  },
  RULE_NOT_RECOGNISED: {
    id: 'RULE_NOT_RECOGNISED',
    asks: 'What does this rule oblige?',
    dischargeableBy: DISCHARGEABLE_BY.NEVER,
    measured: null,
    whyNever:
      'An unrecognised rule must not generate an empty obligation set and thereby pass. GPT required condition 2.',
  },
  EXPRESSION_ADMISSIBLE: {
    id: 'EXPRESSION_ADMISSIBLE',
    asks: 'May this expression be sent to the frozen engine at all?',
    dischargeableBy: DISCHARGEABLE_BY.COMPUTATION,
    measured: 'G-U5-08 guard',
  },
});

/* ------------------------------------------------------------------ *
 * The eight rules.
 * ------------------------------------------------------------------ */

export const INFERENCE_RULE = Object.freeze({
  ALGEBRAIC_REWRITE: 'ALGEBRAIC_REWRITE',
  DOMAIN_RESTRICTION: 'DOMAIN_RESTRICTION',
  SPECIALISE: 'SPECIALISE',
  CASE_SPLIT: 'CASE_SPLIT',
  CITE_THEOREM: 'CITE_THEOREM',
  COUNTEREXAMPLE: 'COUNTEREXAMPLE',
  NUMERICAL_EVIDENCE: 'NUMERICAL_EVIDENCE',
  PROSE_INFERENCE: 'PROSE_INFERENCE',
});

/* Hypothesis-completeness states. An empty list is not a discharged list:
 * three different situations hide behind one, and only the first can
 * contribute to a discharge. GPT required condition 2. */
export const HYPOTHESIS_COMPLETENESS = Object.freeze({
  HYPOTHESES_REVIEWED_NONE_FURTHER: 'HYPOTHESES_REVIEWED_NONE_FURTHER',
  HYPOTHESES_NOT_RECORDED: 'HYPOTHESES_NOT_RECORDED',
  HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED: 'HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED',
});

const obligation = (kind, extra = {}) => Object.freeze({
  obligationId: `${kind.id}${extra.suffix ? `#${extra.suffix}` : ''}`,
  kind: kind.id,
  asks: kind.asks,
  dischargeableBy: kind.dischargeableBy,
  measured: kind.measured,
  notComputable: kind.notComputable ?? null,
  whyNever: kind.whyNever ?? null,
  whyOutOfScope: kind.whyOutOfScope ?? null,
  target: extra.target ?? null,
  note: extra.note ?? null,
  generatedBy: PROOF_STEP_VERSION,
});

/**
 * Generate this step's obligations from its declared rule.
 *
 * Never returns an empty list. If it could, a step would pass by having
 * nothing asked of it.
 */
export function generateObligations(step) {
  if (!step || typeof step !== 'object') fail('INVALID_STEP', 'An obligation set is generated from a step.');
  const rule = step.inferenceRule;
  const out = [];

  /* Every step whose content will be computed must first pass the guard.
   * Phase 3 before phase 4, in the object as well as in the schedule.
   *
   * An UNRECOGNISED rule is not computed at all, so it gets no guard
   * obligation: it gets exactly one, which can never be discharged. Adding
   * a second, dischargeable one would let such a step show partial progress
   * towards passing, and there is no partial progress to show. */
  const recognised = Object.hasOwn(INFERENCE_RULE, rule ?? '');
  const willBeComputed = recognised && rule !== INFERENCE_RULE.PROSE_INFERENCE;
  if (willBeComputed && typeof step.conclusion === 'string') {
    out.push(obligation(OBLIGATION.EXPRESSION_ADMISSIBLE, { target: step.conclusion }));
  }

  switch (rule) {
    case INFERENCE_RULE.ALGEBRAIC_REWRITE:
      out.push(
        obligation(OBLIGATION.EQUIVALENCE_ON_DOMAIN, { target: step.conclusion ?? null }),
        obligation(OBLIGATION.OPERATIONS_DEFINED_ON_DOMAIN, { target: step.conclusion ?? null }),
        obligation(OBLIGATION.DOMAIN_IS_THE_REVIEWED_ONE),
        obligation(OBLIGATION.EQUIVALENCE_DIRECTION_RETAINED),
      );
      break;

    case INFERENCE_RULE.DOMAIN_RESTRICTION:
      out.push(
        obligation(OBLIGATION.SUBDOMAIN_INCLUSION, {
          note: `${step.fromDomain ?? 'UNRECORDED'} -> ${step.domain ?? 'UNRECORDED'}`,
        }),
        obligation(OBLIGATION.OPERATIONS_DEFINED_ON_DOMAIN, { target: step.conclusion ?? null }),
      );
      break;

    case INFERENCE_RULE.SPECIALISE:
      out.push(
        obligation(OBLIGATION.POINT_IN_DOMAIN),
        obligation(OBLIGATION.SIDES_DEFINED_AT_POINT),
        obligation(OBLIGATION.POINT_SATISFIES_PREMISES),
      );
      break;

    case INFERENCE_RULE.CASE_SPLIT: {
      const branches = Array.isArray(step.branches) ? step.branches : [];
      out.push(obligation(OBLIGATION.BRANCH_SET_NON_EMPTY, { note: `${branches.length} branches recorded` }));
      out.push(obligation(OBLIGATION.CASES_COVER_DOMAIN));
      branches.forEach((branch, i) => {
        out.push(obligation(OBLIGATION.EQUIVALENCE_ON_DOMAIN, {
          suffix: `branch-${i + 1}`, target: branch?.conclusion ?? null,
        }));
      });
      break;
    }

    case INFERENCE_RULE.CITE_THEOREM: {
      const hypotheses = Array.isArray(step.citedHypotheses) ? step.citedHypotheses : [];
      hypotheses.forEach((h, i) => {
        out.push(obligation(OBLIGATION.CITED_HYPOTHESIS, { suffix: `${i + 1}`, target: typeof h === 'string' ? h : (h?.id ?? null) }));
      });
      /* The completeness obligation is generated WHETHER OR NOT hypotheses
       * were recorded. An empty list is not a discharged list. */
      out.push(obligation(OBLIGATION.HYPOTHESIS_COMPLETENESS, {
        note: `recorded: ${hypotheses.length}; completeness state: ${
          Object.hasOwn(HYPOTHESIS_COMPLETENESS, step.hypothesisCompleteness ?? '')
            ? step.hypothesisCompleteness
            : HYPOTHESIS_COMPLETENESS.HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED}`,
      }));
      out.push(obligation(OBLIGATION.CITED_STATEMENT_MATCHES_USE, { target: step.citedStatementId ?? null }));
      break;
    }

    case INFERENCE_RULE.COUNTEREXAMPLE:
      out.push(
        obligation(OBLIGATION.WITNESS_LEGITIMATE),
        obligation(OBLIGATION.WITNESS_SATISFIES_APPLICABILITY),
      );
      break;

    case INFERENCE_RULE.NUMERICAL_EVIDENCE:
      out.push(obligation(OBLIGATION.SCOPE_COVERS_ASSERTION));
      if (step.assertionScope?.kind === SCOPE_KIND.UNIVERSAL) {
        out.push(obligation(OBLIGATION.SAMPLING_DOES_NOT_REACH_A_UNIVERSAL, {
          note: 'The assertion is universal and the evidence is a finite sample. This obligation exists to be reported, not discharged.',
        }));
      }
      break;

    case INFERENCE_RULE.PROSE_INFERENCE:
      out.push(obligation(OBLIGATION.THE_IMPLICATION_ITSELF));
      break;

    default:
      out.push(obligation(OBLIGATION.RULE_NOT_RECOGNISED, { note: `rule as given: ${String(rule)}` }));
      break;
  }

  /* The guarantee, asserted rather than assumed. */
  if (out.length === 0) {
    fail('EMPTY_OBLIGATION_SET',
      'An obligation set may never be empty: a check satisfied by the absence of its own input is not a check.');
  }
  return Object.freeze(out);
}

/* ------------------------------------------------------------------ *
 * The step itself.
 * ------------------------------------------------------------------ */

/**
 * Build a proof step. Obligations are generated here and a caller that
 * supplies its own is refused.
 */
export function proofStep(input) {
  if (!input || typeof input !== 'object') fail('INVALID_STEP', 'A step is an object.');
  if ('obligations' in input) {
    fail('OBLIGATIONS_NOT_ACCEPTED',
      'An obligation list was supplied by the caller and is refused. Obligations are generated from the declared rule; a step that writes its own can declare itself free of them, which is D-U4-01 one layer up.');
  }
  for (const forbidden of ['discharge', 'discharged', 'verified', 'proofValidity', 'localMathematics']) {
    if (forbidden in input) {
      fail('VERDICT_NOT_ACCEPTED',
        `A step may not carry its own "${forbidden}". Verdicts are computed by the consumer, never declared by the producer.`);
    }
  }
  const {
    stepId, ofStatement, ordinal,
    premises = [], conclusion = null,
    inferenceRule, applicability = [],
    assertionScope = null, domain = null, fromDomain = null,
    witness = null, branches = null,
    citedStatementId = null, citedHypotheses = null,
    hypothesisCompleteness = null,
    transcription = null, transcriptions = null, semantics = null,
  } = input;

  if (typeof stepId !== 'string' || !stepId.trim()) fail('INVALID_STEP', 'Every step needs a stepId.');
  if (typeof ofStatement !== 'string' || !ofStatement.trim()) fail('INVALID_STEP', `Step ${stepId} must say which statement's proof it belongs to.`);
  if (!Number.isInteger(ordinal) || ordinal < 1) fail('INVALID_STEP', `Step ${stepId} needs an integer ordinal from 1; order is a checkable property and cannot be checked without it.`);
  if (!Array.isArray(premises)) fail('INVALID_STEP', `Step ${stepId}: premises must be a list.`);
  if (!Array.isArray(applicability)) fail('INVALID_STEP', `Step ${stepId}: applicability must be a list.`);
  /* U4's semantic record takes assumptions as a LIST of names. Refused here,
   * at construction, rather than crashing inside the frozen verifier later:
   * a wrong shape that reaches `verifyExecutionAgainst` throws out of a
   * frozen module, and a thrown error is not a recorded failure. */
  if (semantics && 'assumptions' in semantics && !Array.isArray(semantics.assumptions)) {
    fail('INVALID_SEMANTICS',
      `Step ${stepId}: semantics.assumptions must be a list of assumption names, as U4's semantic record defines it. Got ${typeof semantics.assumptions}.`);
  }

  const skeleton = {
    stepId, ofStatement, ordinal,
    premises: Object.freeze([...premises]),
    conclusion,
    inferenceRule,
    ruleIsRecognised: Object.hasOwn(INFERENCE_RULE, inferenceRule ?? ''),
    applicability: Object.freeze([...applicability]),
    assertionScope,
    domain, fromDomain, witness,
    branches: branches ? Object.freeze([...branches]) : null,
    citedStatementId,
    citedHypotheses: citedHypotheses ? Object.freeze([...citedHypotheses]) : null,
    /* Three situations, three names. With nothing recorded the state says
     * nothing was recorded, rather than claiming a recorded list whose
     * completeness is open - which would describe the wrong absence. Neither
     * discharges; they are distinguished so the report can say which it is. */
    hypothesisCompleteness:
      Object.hasOwn(HYPOTHESIS_COMPLETENESS, hypothesisCompleteness ?? '')
        ? hypothesisCompleteness
        : ((Array.isArray(citedHypotheses) && citedHypotheses.length > 0)
          ? HYPOTHESIS_COMPLETENESS.HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED
          : HYPOTHESIS_COMPLETENESS.HYPOTHESES_NOT_RECORDED),
    transcription,
    /* One transcription per expression: U4 binds a transcription to one exact
     * expression text, so a step with a premise and a conclusion needs two. */
    transcriptions: transcriptions ? Object.freeze({ ...transcriptions }) : null,
    semantics,
  };

  const obligations = generateObligations(skeleton);

  /* A step whose expression the guard refuses is marked here, so that no
   * later phase has to remember to ask. */
  const guard = (typeof conclusion === 'string' && skeleton.ruleIsRecognised
    && inferenceRule !== INFERENCE_RULE.PROSE_INFERENCE)
    ? guardExpression(conclusion, {
        freeVariables: semantics?.freeVariables ?? [],
        declaredFunctions: semantics?.declaredFunctions ?? {},
      })
    : null;

  return Object.freeze({
    ...skeleton,
    obligations,
    obligationCount: obligations.length,
    expressionGuard: guard,
    mayReachTheEngine: guard ? guard.guard === GUARD.ADMITTED : false,
    proofValidity: 'NOT_ASSESSED',
    proofValidityMeans:
      'Unchanged by anything in this module. Generating obligations is not discharging them, and discharging them is not establishing that the step follows.',
    version: PROOF_STEP_VERSION,
  });
}
