/* DEPENDENCIES, part two: the per-statement review mechanism (逐條審查機制).
 *
 * dependency-layers.mjs holds the graph. This holds the act of reading: what
 * a reviewer must record about one statement, and what the ledger may say
 * about progress.
 *
 * The rule that shapes all of it: a review records a READING, not a verdict
 * on the mathematics. "No defect found" is a report about a reader at a
 * sitting. It is not "correct", and the vocabulary here gives no way to write
 * "correct".
 */

export const REVIEW_OUTCOME = Object.freeze({
  NOT_READ: {
    id: 'NOT_READ',
    means: 'Nobody has read it.',
    establishes: 'nothing',
  },
  STATEMENT_READ_ONLY: {
    id: 'STATEMENT_READ_ONLY',
    means: 'The statement was read, usually because another proof consumes it. Its own proof was not read.',
    establishes: 'that the hypothesis-to-conclusion shape is as quoted',
    doesNotEstablish: 'anything about its proof',
  },
  READ_NO_DEFECT_FOUND: {
    id: 'READ_NO_DEFECT_FOUND',
    means: 'The argument was read line by line and no defect was found.',
    establishes: 'that one named reader, on one named date, found no defect',
    doesNotEstablish:
      'that the argument is correct. A reader who misses something reports exactly this. It is the weakest possible positive result and must never be rendered as "verified" or "correct".',
  },
  READ_QUESTION_RAISED: {
    id: 'READ_QUESTION_RAISED',
    means: 'A step needs information the proof does not carry, or is unclear. Not an assertion that it is wrong.',
    establishes: 'that a reader could not complete the verification from the text alone',
    doesNotEstablish: 'that the step is wrong',
  },
  READ_DEFECT_FOUND: {
    id: 'READ_DEFECT_FOUND',
    means: 'A specific, stated error, with the failing step identified.',
    establishes: 'that the step as written does not follow, in the reader’s judgement',
    doesNotEstablish: 'that the theorem is false, or that the defect cannot be repaired',
  },
});

/* There is deliberately no PROVED, VERIFIED, CORRECT or CONFIRMED outcome. */
export const FORBIDDEN_OUTCOMES = Object.freeze(['PROVED', 'VERIFIED', 'CORRECT', 'CONFIRMED', 'VALID']);

export class ReviewError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ReviewError';
    this.code = code;
  }
}

const POSITIVE = new Set(['READ_NO_DEFECT_FOUND', 'READ_QUESTION_RAISED', 'READ_DEFECT_FOUND']);

export function recordReview({ label, outcome, reviewer, date, checked = [], questions = [], defects = [] }) {
  if (!label) throw new ReviewError('NO_LABEL', 'A review is about a named statement.');
  if (FORBIDDEN_OUTCOMES.includes(outcome)) {
    throw new ReviewError(
      'OUTCOME_OVERSTATES',
      `"${outcome}" is not an outcome this mechanism offers. Reading an argument and finding no defect is READ_NO_DEFECT_FOUND; there is no way to record that a proof is correct, because reading cannot establish that.`,
    );
  }
  const meaning = REVIEW_OUTCOME[outcome];
  if (!meaning) throw new ReviewError('UNKNOWN_OUTCOME', `Unknown outcome: ${outcome}`);
  if (POSITIVE.has(outcome) || outcome === 'STATEMENT_READ_ONLY') {
    if (!reviewer) throw new ReviewError('NO_REVIEWER', 'A reading must name who read it.');
    if (!date) throw new ReviewError('NO_DATE', 'A reading must carry its date: it is a report about a sitting.');
  }
  if (outcome === 'READ_NO_DEFECT_FOUND' && checked.length === 0) {
    throw new ReviewError(
      'NOTHING_RECORDED_AS_CHECKED',
      'Claiming no defect was found requires saying what was checked. An unexplained "no defect" is indistinguishable from not having read it.',
    );
  }
  if (outcome === 'READ_DEFECT_FOUND' && defects.length === 0) {
    throw new ReviewError('NO_DEFECT_STATED', 'A defect must be stated, with the step that fails.');
  }
  if (outcome === 'READ_QUESTION_RAISED' && questions.length === 0) {
    throw new ReviewError('NO_QUESTION_STATED', 'A raised question must say what is missing.');
  }
  return Object.freeze({
    label,
    outcome,
    outcomeMeans: meaning.means,
    doesNotEstablish: meaning.doesNotEstablish ?? null,
    reviewer: reviewer ?? null,
    date: date ?? null,
    checked: Object.freeze([...checked]),
    questions: Object.freeze([...questions]),
    defects: Object.freeze([...defects]),
    proofValidity: 'NOT_ASSESSED',
    proofValidityMeans:
      'Unchanged by any review here. Reading an argument without finding a defect is not an assessment of validity.',
  });
}

/** The ledger. Reports progress as counts over a named denominator, never as
 *  a fraction of "the paper" and never as a percentage. */
export function buildLedger({ reviews, scope, scopeMeans }) {
  const byOutcome = {};
  for (const id of Object.keys(REVIEW_OUTCOME)) byOutcome[id] = 0;
  const seen = new Set();
  for (const review of reviews) {
    if (seen.has(review.label)) throw new ReviewError('DUPLICATE_REVIEW', `Two reviews for ${review.label}`);
    seen.add(review.label);
    byOutcome[review.outcome] += 1;
  }
  const notRead = scope.filter((label) => !seen.has(label));
  byOutcome.NOT_READ += notRead.length;
  return Object.freeze({
    scopeSize: scope.length,
    scopeMeans,
    read: seen.size,
    notRead: notRead.length,
    notReadLabels: Object.freeze([...notRead].sort()),
    byOutcome: Object.freeze(byOutcome),
    questionsOpen: reviews.flatMap((r) => r.questions).length,
    defectsFound: reviews.flatMap((r) => r.defects).length,
    percentage: null,
    percentageMeans:
      'Not offered. "15% reviewed" invites the reading "15% verified", and the denominator is a set of statements the reference graph happened to reach, not a measure of the mathematics. Report the two counts.',
    proofValidity: 'NOT_ASSESSED',
  });
}
