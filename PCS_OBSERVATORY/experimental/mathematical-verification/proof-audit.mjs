/* U5 phases 5, 6 and 7. The structural audit, hypothesis discharge, and the
 * step-level report.
 *
 * The report COMPOSES `verification-report.mjs`. It does not extend it.
 * That file is U4-frozen at 2d9e81d5, and revision 2 of the architecture
 * said "extended" - in the same document that records 不修改 U1-U4 凍結實作.
 * It has since been reopened once, on Alvin's authorization, for CROSS-01 and
 * CROSS-02 (2026-12-23), so the report below no longer calls it unmodified.
 *
 * Two fields are never merged (§3.4):
 *
 *   structuralAudit   NO_GAP_FOUND_IN_RECORDED_CHAIN | GAPS_FOUND
 *   localMathematics  per step, from §1.1
 *
 * There is no PROOF_VALID, no score and no percentage. `proofValidity` stays
 * NOT_ASSESSED, here as everywhere.
 */
import { buildReport, toMarkdown } from './verification-report.mjs';
import {
  DISCHARGE, dischargedByReviewer, scopeCoverage, COVERAGE, EDGE_KIND, NOT_A_READER,
} from './proof-dependency.mjs';
import { HYPOTHESIS_COMPLETENESS, INFERENCE_RULE } from './proof-step.mjs';

export const PROOF_AUDIT_VERSION = 'pcs-mvl-proof-audit-0.1.0';

export class AuditError extends Error {
  constructor(code, message) { super(message); this.name = 'AuditError'; this.code = code; }
}
const fail = (code, message) => { throw new AuditError(code, message); };

/* ------------------------------------------------------------------ *
 * Phase 6. Hypothesis discharge for CITE_THEOREM.
 * ------------------------------------------------------------------ */

export const HYPOTHESIS_COMPLETENESS_MEANING = Object.freeze({
  HYPOTHESES_REVIEWED_NONE_FURTHER:
    'A named reader went through the cited statement and recorded that the listed hypotheses are all of them.',
  HYPOTHESES_NOT_RECORDED:
    'No hypotheses were written down. This is the absence of a record, not a finding that there are none.',
  HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED:
    'Hypotheses were recorded and nobody established that the list is complete. The default, and it never discharges.',
});

/**
 * Discharge the hypotheses of a cited theorem, as far as a record allows.
 *
 * PCS does not hold the cited paper and may not redistribute it, so nothing
 * here is computed: every hypothesis is owed to a named reviewer. What this
 * function does is refuse the three ways the question gets dodged -
 * recording no hypotheses, recording them and never establishing the list is
 * whole, and letting a tool sign for a person.
 */
export function dischargeCitedHypotheses(step, { reviews = [] } = {}) {
  if (step.inferenceRule !== INFERENCE_RULE.CITE_THEOREM) {
    fail('NOT_A_CITATION', `Step ${step.stepId} does not cite a theorem.`);
  }
  const recorded = Array.isArray(step.citedHypotheses) ? step.citedHypotheses : [];
  const completeness = step.hypothesisCompleteness
    ?? HYPOTHESIS_COMPLETENESS.HYPOTHESIS_COMPLETENESS_NOT_ESTABLISHED;

  const byId = new Map();
  for (const r of reviews) {
    if (!r || typeof r.reviewer !== 'string' || NOT_A_READER.test(r.reviewer.trim())) continue;
    byId.set(r.hypothesisId ?? r.id ?? null, r);
  }

  const perHypothesis = recorded.map((h, i) => {
    const id = typeof h === 'string' ? h : (h?.id ?? `${i + 1}`);
    const review = byId.get(id) ?? null;
    if (!review) {
      return Object.freeze({
        hypothesisId: id, discharge: DISCHARGE.OUTSTANDING,
        reasons: Object.freeze(['NO_REVIEWER_FOR_THIS_HYPOTHESIS']),
      });
    }
    try {
      const verdict = dischargedByReviewer({
        reviewer: review.reviewer, reviewedOn: review.reviewedOn, checked: review.checked,
      });
      return Object.freeze({ hypothesisId: id, discharge: verdict.discharge, verdict, reasons: Object.freeze([]) });
    } catch (e) {
      return Object.freeze({
        hypothesisId: id, discharge: DISCHARGE.OUTSTANDING,
        reasons: Object.freeze([e.code ?? 'REVIEWER_DISCHARGE_REFUSED']),
      });
    }
  });

  /* Completeness. Only the first state can contribute, and recording no
   * hypotheses at all cannot: an empty list is not a discharged list. */
  const completenessReview = reviews.find((r) => r?.establishesCompleteness) ?? null;
  const completenessReasons = [];
  if (completeness !== HYPOTHESIS_COMPLETENESS.HYPOTHESES_REVIEWED_NONE_FURTHER) {
    completenessReasons.push(`COMPLETENESS_${completeness}`);
  }
  if (recorded.length === 0) {
    completenessReasons.push('NO_HYPOTHESES_RECORDED');
  }
  if (!completenessReview
    || typeof completenessReview.reviewer !== 'string'
    || NOT_A_READER.test(completenessReview.reviewer.trim())) {
    completenessReasons.push('NO_NAMED_READER_FOR_COMPLETENESS');
  }

  const completenessDischarge = completenessReasons.length === 0
    ? DISCHARGE.DISCHARGED_BY_REVIEWER : DISCHARGE.OUTSTANDING;

  const outstanding = perHypothesis.filter((h) => h.discharge === DISCHARGE.OUTSTANDING);

  return Object.freeze({
    stepId: step.stepId,
    citedStatementId: step.citedStatementId ?? null,
    recordedCount: recorded.length,
    perHypothesis: Object.freeze(perHypothesis),
    outstanding: Object.freeze(outstanding.map((h) => h.hypothesisId)),
    completeness,
    completenessMeans: HYPOTHESIS_COMPLETENESS_MEANING[completeness],
    completenessDischarge,
    completenessReasons: Object.freeze(completenessReasons),
    allDischarged: outstanding.length === 0
      && completenessDischarge === DISCHARGE.DISCHARGED_BY_REVIEWER
      && recorded.length > 0,
    establishes:
      'that named readers assert these recorded hypotheses hold here, and that one of them asserts the list is whole',
    doesNotEstablish:
      'that the recorded list matches the cited paper. PCS does not hold the paper and does not claim to read its quantifiers.',
    auditedBy: PROOF_AUDIT_VERSION,
  });
}

/* ------------------------------------------------------------------ *
 * Phase 7. The five structural checks, over CONFIRMED dependencies only.
 * ------------------------------------------------------------------ */

export const STRUCTURAL_AUDIT = Object.freeze({
  NO_GAP_FOUND_IN_RECORDED_CHAIN: 'NO_GAP_FOUND_IN_RECORDED_CHAIN',
  GAPS_FOUND: 'GAPS_FOUND',
});

export const STRUCTURAL_AUDIT_MEANING = Object.freeze({
  NO_GAP_FOUND_IN_RECORDED_CHAIN:
    'No gap was found in what was recorded. An unrecorded step cannot be audited and its absence is not a gap found; the count of recorded steps is part of the finding.',
  GAPS_FOUND: 'At least one of the five checks failed. Each is reported with its own reason.',
});

export const STRUCTURAL_CHECK = Object.freeze({
  ORDER: 'ORDER',
  CIRCULARITY: 'CIRCULARITY',
  SCOPE_ESCALATION: 'SCOPE_ESCALATION',
  HYPOTHESIS_DISCHARGE: 'HYPOTHESIS_DISCHARGE',
  UNSUPPORTED_STEP: 'UNSUPPORTED_STEP',
});

/**
 * The five checks of §3.3, over confirmed dependencies only.
 *
 * A reference or a candidate carries no weight here. That is the whole point
 * of G-U5-05: `dependency-graph` counted a declared edge as ACCEPTED while
 * `dependency-layers` marked the same shape NOT_A_READER, and nothing said
 * which was right.
 */
export function structuralAudit({ steps, dependencySet, hypothesisResults = [] }) {
  if (!Array.isArray(steps)) fail('INVALID_AUDIT', 'structuralAudit takes a list of steps.');
  const findings = [];
  const byId = new Map(steps.map((s) => [s.stepId, s]));

  const confirmed = (dependencySet?.all?.() ?? [])
    .filter((e) => e.kind === EDGE_KIND.CONFIRMED_DEPENDENCY.id);

  /* 1. Order. A step justified by a later one. */
  for (const e of confirmed) {
    const from = byId.get(e.from);
    const to = byId.get(e.to);
    if (!from || !to) continue;
    if (to.ordinal >= from.ordinal) {
      findings.push(Object.freeze({
        check: STRUCTURAL_CHECK.ORDER, stepId: e.from,
        reason: `STEP_${e.from}_AT_${from.ordinal}_DEPENDS_ON_${e.to}_AT_${to.ordinal}`,
      }));
    }
  }

  /* 2. Circularity, over confirmed edges only. */
  const adjacency = new Map();
  for (const e of confirmed) {
    if (!adjacency.has(e.from)) adjacency.set(e.from, []);
    adjacency.get(e.from).push(e.to);
  }
  const WHITE = 0, GREY = 1, BLACK = 2;
  const colour = new Map();
  const walk = (node, trail) => {
    colour.set(node, GREY);
    for (const next of adjacency.get(node) ?? []) {
      const c = colour.get(next) ?? WHITE;
      if (c === GREY) {
        findings.push(Object.freeze({
          check: STRUCTURAL_CHECK.CIRCULARITY, stepId: node,
          reason: `CYCLE_${[...trail, node, next].join('->')}`,
        }));
      } else if (c === WHITE) {
        walk(next, [...trail, node]);
      }
    }
    colour.set(node, BLACK);
  };
  for (const node of adjacency.keys()) {
    if ((colour.get(node) ?? WHITE) === WHITE) walk(node, []);
  }

  /* 3. Scope escalation. A step asserting more than its evidence recorded. */
  for (const step of steps) {
    if (!step.assertionScope && !step.evidenceScope) continue;
    const coverage = scopeCoverage({
      evidenceScope: step.evidenceScope ?? null,
      assertedScope: step.assertionScope ?? null,
    });
    if (coverage.coverage !== COVERAGE.COVERED) {
      findings.push(Object.freeze({
        check: STRUCTURAL_CHECK.SCOPE_ESCALATION, stepId: step.stepId,
        reason: `SCOPE_${coverage.coverage}`, detail: Object.freeze([...coverage.reasons]),
      }));
    }
  }

  /* 4. Hypothesis discharge. */
  for (const r of hypothesisResults) {
    if (!r?.allDischarged) {
      findings.push(Object.freeze({
        check: STRUCTURAL_CHECK.HYPOTHESIS_DISCHARGE, stepId: r?.stepId ?? null,
        reason: r?.outstanding?.length
          ? `HYPOTHESES_OUTSTANDING_${r.outstanding.join('_')}`
          : (r?.completenessReasons?.[0] ?? 'HYPOTHESIS_DISCHARGE_NOT_ESTABLISHED'),
      }));
    }
  }

  /* 5. Unsupported step. Every step past the first needs either a confirmed
   * dependency or its own premises; a step that has neither rests on
   * nothing that was written down. */
  const hasConfirmedSupport = new Set(confirmed.map((e) => e.from));
  for (const step of steps) {
    if (step.ordinal === 1) continue;
    const ownPremises = Array.isArray(step.premises) && step.premises.length > 0;
    if (!hasConfirmedSupport.has(step.stepId) && !ownPremises) {
      findings.push(Object.freeze({
        check: STRUCTURAL_CHECK.UNSUPPORTED_STEP, stepId: step.stepId,
        reason: 'NO_CONFIRMED_DEPENDENCY_AND_NO_RECORDED_PREMISE',
      }));
    }
  }

  const audit = findings.length === 0
    ? STRUCTURAL_AUDIT.NO_GAP_FOUND_IN_RECORDED_CHAIN
    : STRUCTURAL_AUDIT.GAPS_FOUND;

  return Object.freeze({
    structuralAudit: audit,
    means: STRUCTURAL_AUDIT_MEANING[audit],
    recordedSteps: steps.length,
    confirmedDependencies: confirmed.length,
    edgeCensus: dependencySet?.census?.() ?? null,
    findings: Object.freeze(findings),
    checksRun: Object.freeze(Object.values(STRUCTURAL_CHECK)),
    overConfirmedOnly:
      'References and candidate dependencies carry no weight in any of the five checks.',
    auditedBy: PROOF_AUDIT_VERSION,
  });
}

/* ------------------------------------------------------------------ *
 * The step-level report. Composes the frozen reporter.
 * ------------------------------------------------------------------ */

/* U5's step outcomes are its own vocabulary. The frozen reporter has its
 * own, and this is the translation between them - written here, in the new
 * module, because `verification-status.mjs` is frozen too.
 *
 * MACHINE_VERIFIED_ON_DOMAIN maps to ANALYTICAL_PASS and NOT to FORMAL_PASS:
 * FORMAL_PASS would claim a formal proof, Lean is not installed, and
 * CAP-04 is NOT_ESTABLISHED. A refutation maps to CANDIDATE_COUNTEREXAMPLE,
 * never CONFIRMED_COUNTEREXAMPLE, which the frozen reporter rightly refuses
 * without certification evidence.
 */
export const U5_TO_REPORT_STATUS = Object.freeze({
  MACHINE_VERIFIED_ON_DOMAIN: 'ANALYTICAL_PASS',
  MACHINE_REFUTED: 'CANDIDATE_COUNTEREXAMPLE',
  MACHINE_REFUSED: 'UNSUPPORTED',
  OUT_OF_SCOPE: 'UNSUPPORTED',
  NOT_ESTABLISHED: 'HOLD',
});

/* Publication whitelist: what a public report may carry. Expressions and
 * source text are NOT on it. The repository is public and
 * PCS_OBSERVATORY/docs is served. */
export const PUBLISHABLE_STEP_FIELDS = Object.freeze([
  'stepId', 'ordinal', 'inferenceRule', 'outcome', 'refutationKind',
  'obligationCount', 'outstandingCount', 'outOfScopeCount', 'outstanding',
]);

const publishableStep = (s) => {
  const out = {};
  for (const k of PUBLISHABLE_STEP_FIELDS) if (k in s) out[k] = s[k];
  return Object.freeze(out);
};

/**
 * The step-level report.
 *
 * `structuralAudit` and `localMathematics` are separate fields and are never
 * merged into one verdict. The combined sentence names N explicitly, because
 * "almost all steps verified" is the kind of claim this layer exists to
 * refuse.
 */
export function buildStepReport({
  subject, source, steps, stepResults, audit, engine, author = null, notes = [],
  contract = null, includeExpressions = false,
}) {
  if (!Array.isArray(stepResults)) fail('INVALID_REPORT', 'buildStepReport takes the per-step results.');

  const counts = { MACHINE_VERIFIED_ON_DOMAIN: 0, MACHINE_REFUTED: 0, MACHINE_REFUSED: 0, OUT_OF_SCOPE: 0, NOT_ESTABLISHED: 0 };
  for (const r of stepResults) if (r.outcome in counts) counts[r.outcome] += 1;

  const obligations = stepResults.reduce((n, r) => n + (r.obligationCount ?? 0), 0);
  const outstanding = stepResults.reduce((n, r) => n + (r.outstandingCount ?? 0), 0);
  const outOfScope = stepResults.reduce((n, r) => n + (r.outOfScopeCount ?? 0), 0);

  /* The strongest statement U5 may make, with every N stated. */
  const strongest = (audit?.structuralAudit === STRUCTURAL_AUDIT.NO_GAP_FOUND_IN_RECORDED_CHAIN
    && outstanding === 0)
    ? `Every obligation of all ${stepResults.length} recorded steps is discharged by a bound execution record or by a named reviewer; no cycle, no order violation and no scope escalation were found in the recorded chain; ${outOfScope} obligations are OUT_OF_SCOPE.`
    : `${outstanding} obligations across ${stepResults.length} recorded steps are OUTSTANDING and ${outOfScope} are OUT_OF_SCOPE; the structural audit reports ${audit?.findings?.length ?? 0} findings.`;

  const base = buildReport({
    subject, source, engine, author, contract,
    items: stepResults.map((r) => ({
      check: `step ${r.ordinal} (${r.stepId})`,
      status: U5_TO_REPORT_STATUS[r.outcome] ?? 'HOLD',
      detail: r.refutationKind ?? (r.outstandingCount ? `${r.outstandingCount} obligations outstanding` : null),
    })),
    notes: [
      ...notes,
      'proofValidity is NOT_ASSESSED. U5 audits recorded steps and discharges obligations; it does not establish that a proof is correct.',
      'structuralAudit and localMathematics are separate findings and are never merged.',
      'No score and no percentage is produced. A fraction of steps verified is not a measure of a proof.',
    ],
  });

  return Object.freeze({
    ...base,
    u5: Object.freeze({
      version: PROOF_AUDIT_VERSION,
      structuralAudit: audit?.structuralAudit ?? null,
      structuralAuditMeans: audit?.means ?? null,
      structuralFindings: Object.freeze([...(audit?.findings ?? [])]),
      localMathematics: Object.freeze(stepResults.map(publishableStep)),
      outcomeCounts: Object.freeze(counts),
      obligationTotals: Object.freeze({ generated: obligations, outstanding, outOfScope }),
      recordedSteps: steps?.length ?? stepResults.length,
      strongestStatement: strongest,
      proofValidity: 'NOT_ASSESSED',
      expressionsIncluded: includeExpressions === true,
      publicationNote: includeExpressions === true
        ? 'Expressions were explicitly requested. This report is NOT publishable to the public repository without a licence check: PCS_OBSERVATORY/docs is served.'
        : 'Expressions and source text are withheld. Only the whitelisted fields appear.',
      composes: 'verification-report.mjs, U4-frozen at 2d9e81d5, reopened on 2026-12-23 for CROSS-01 and CROSS-02.',
    }),
  });
}

export { toMarkdown };
