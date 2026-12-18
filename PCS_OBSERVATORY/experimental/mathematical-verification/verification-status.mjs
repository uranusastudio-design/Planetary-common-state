/** PCS-MVL · Verification status vocabulary.
 *
 * The single rule this module exists to enforce:
 *   an engineering status says a computation finished;
 *   a mathematical status says what, if anything, was established.
 * They are two fields. Nothing here converts one into the other, and nothing
 * here produces a single combined score.
 */
export const STATUS_VERSION = 'pcs-mvl-verification-status-0.1.0';

/** What the machine did. */
export const EXECUTION_STATUS = Object.freeze({
  COMPLETE: 'COMPLETE',
  PARTIAL: 'PARTIAL',
  FAILED: 'FAILED',
  NOT_RUN: 'NOT_RUN',
});

/** What was established mathematically. */
export const VERIFICATION_STATUS = Object.freeze({
  SOURCE_VERIFIED: 'SOURCE_VERIFIED',
  EXTRACTION_VERIFIED: 'EXTRACTION_VERIFIED',
  NUMERICAL_PASS: 'NUMERICAL_PASS',
  GEOMETRIC_PASS: 'GEOMETRIC_PASS',
  ANALYTICAL_PASS: 'ANALYTICAL_PASS',
  FORMAL_PASS: 'FORMAL_PASS',
  CANDIDATE_COUNTEREXAMPLE: 'CANDIDATE_COUNTEREXAMPLE',
  CONFIRMED_COUNTEREXAMPLE: 'CONFIRMED_COUNTEREXAMPLE',
  FAIL: 'FAIL',
  HOLD: 'HOLD',
  UNSUPPORTED: 'UNSUPPORTED',
  NOT_RUN: 'NOT_RUN',
});

/** What each mathematical status does NOT mean. Read out in every report. */
export const STATUS_MEANING = Object.freeze({
  SOURCE_VERIFIED: { establishes: 'The document was retrieved from the declared source and its hash recorded.', doesNotEstablish: 'Nothing about whether the mathematics in it is correct.' },
  EXTRACTION_VERIFIED: { establishes: 'The extracted statement matches the original text at the recorded location.', doesNotEstablish: 'That the statement is true, or that its proof is valid.' },
  NUMERICAL_PASS: { establishes: 'At the sampled points, at the stated precision, no contradiction was found.', doesNotEstablish: 'That the claim holds at unsampled points, or anywhere at all as a theorem.' },
  GEOMETRIC_PASS: { establishes: 'The geometric representation is consistent with the computed values.', doesNotEstablish: 'That the underlying claim is true. A picture is not an argument.' },
  ANALYTICAL_PASS: { establishes: 'A supported symbolic or analytic check succeeded under the stated assumptions.', doesNotEstablish: 'That the assumptions hold, or that unsupported parts of the claim are correct.' },
  FORMAL_PASS: { establishes: 'A formal statement compiled under the recorded axioms and dependencies.', doesNotEstablish: 'That the formal statement faithfully renders the natural-language claim.' },
  CANDIDATE_COUNTEREXAMPLE: { establishes: 'A point was found where the claim appears to fail.', doesNotEstablish: 'That it does fail; it has not yet survived higher precision and an independent algorithm.' },
  CONFIRMED_COUNTEREXAMPLE: { establishes: 'The failure survived higher precision and an independent algorithm.', doesNotEstablish: 'That the rest of the paper is wrong, or that the error is where it appears to be.' },
  FAIL: { establishes: 'The check ran and the claim did not hold.', doesNotEstablish: 'Which step is responsible.' },
  HOLD: { establishes: 'Nothing. The item is waiting on an input, a decision or a missing source.', doesNotEstablish: 'Anything at all.' },
  UNSUPPORTED: { establishes: 'Nothing. This laboratory cannot check this kind of claim.', doesNotEstablish: 'That the claim is false, or that it is true.' },
  NOT_RUN: { establishes: 'Nothing. It has not been attempted.', doesNotEstablish: 'Anything at all.' },
});

const PASSES = Object.freeze(['NUMERICAL_PASS', 'GEOMETRIC_PASS', 'ANALYTICAL_PASS', 'FORMAL_PASS']);

export class StatusError extends Error {
  constructor(code, message) { super(message); this.name = 'StatusError'; this.code = code; }
}
const fail = (code, message) => { throw new StatusError(code, message); };

/** One check result. Both statuses are required; neither defaults to the other. */
export function checkResult({ id, kind, execution, verification, evidence = [], notes = [], precision = null, method = null }) {
  if (typeof id !== 'string' || !id.trim()) fail('INVALID_RESULT', 'Every check result needs an id.');
  if (typeof kind !== 'string' || !kind.trim()) fail('INVALID_RESULT', 'Every check result needs a kind.');
  if (!Object.hasOwn(EXECUTION_STATUS, execution)) fail('INVALID_STATUS', `Unknown execution status: ${execution}`);
  if (!Object.hasOwn(VERIFICATION_STATUS, verification)) fail('INVALID_STATUS', `Unknown verification status: ${verification}`);
  if (execution !== 'COMPLETE' && PASSES.includes(verification)) {
    fail('STATUS_CONFLICT', `A ${verification} cannot be recorded when the computation is ${execution}. An unfinished run establishes nothing.`);
  }
  if (!Array.isArray(evidence)) fail('INVALID_RESULT', 'Evidence must be a list.');
  return Object.freeze({
    id, kind, execution, verification,
    establishes: STATUS_MEANING[verification].establishes,
    doesNotEstablish: STATUS_MEANING[verification].doesNotEstablish,
    precision, method,
    evidence: Object.freeze([...evidence]), notes: Object.freeze([...notes]),
  });
}

/**
 * Summarise a set of results WITHOUT reducing them to one number.
 * The task contract forbids a single combined score, so none is produced:
 * what comes back is a census plus the explicit sentence about what a
 * completed workflow does and does not mean.
 */
export function summarise(results) {
  if (!Array.isArray(results)) fail('INVALID_RESULT', 'summarise takes a list of check results.');
  const byVerification = {}, byExecution = {};
  for (const r of results) {
    byVerification[r.verification] = (byVerification[r.verification] || 0) + 1;
    byExecution[r.execution] = (byExecution[r.execution] || 0) + 1;
  }
  const outstanding = results.filter((r) => ['HOLD', 'UNSUPPORTED', 'NOT_RUN', 'FAIL', 'CANDIDATE_COUNTEREXAMPLE', 'CONFIRMED_COUNTEREXAMPLE'].includes(r.verification));
  const allRan = results.length > 0 && results.every((r) => r.execution === 'COMPLETE');
  return Object.freeze({
    total: results.length,
    byVerification: Object.freeze(byVerification),
    byExecution: Object.freeze(byExecution),
    workflowComplete: allRan,
    outstanding: Object.freeze(outstanding.map((r) => Object.freeze({ id: r.id, verification: r.verification }))),
    score: null,
    scoreNote: 'No combined score is produced. A paper is not more or less true in proportion to how many of its checkable parts passed.',
    workflowNote: allRan
      ? 'Every check ran to completion. That is an engineering statement. It does not mean the paper is proved; see the per-item verification statuses.'
      : 'Not every check ran to completion.',
  });
}

/** Does this set of results support the claim "the paper is verified"? Never. */
export function paperIsProved() {
  return Object.freeze({
    answer: false,
    reason: 'This laboratory cannot establish that a mathematical paper is proved. It can record where a claim survived a check, where it did not, and where no check exists.',
  });
}
