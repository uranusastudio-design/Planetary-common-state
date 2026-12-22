/* U5 phase 1. One dependency contract, and what each kind of edge establishes.
 *
 * Measured, not assumed. Two modules in this repository disagreed about what a
 * dependency edge means and neither said so:
 *
 *   G-U5-05  `dependency-graph` accepts a declared edge as ACCEPTED.
 *            `dependency-layers` marks the same shape NOT_A_READER.
 *   G-U5-02  a premise with ANALYTICAL_PASS and `evidence: []` passed.
 *   G-U5-06  `hasOwnPremises` exempted a node from its own premise check.
 *
 * The three kinds below are the whole fix: an edge says which of them it is,
 * and nothing can turn one into another. There is deliberately no promote().
 */
import { createHash } from 'node:crypto';

export const PROOF_DEPENDENCY_VERSION = 'pcs-mvl-proof-dependency-0.1.0';

export class DependencyError extends Error {
  constructor(code, message) { super(message); this.name = 'DependencyError'; this.code = code; }
}
const fail = (code, message) => { throw new DependencyError(code, message); };

/* ------------------------------------------------------------------ *
 * The three kinds of edge.
 * ------------------------------------------------------------------ */

export const EDGE_KIND = Object.freeze({
  REFERENCE: {
    id: 'REFERENCE',
    means: 'Someone wrote that this statement is related to that one.',
    establishes: 'that a pointer exists',
    doesNotEstablish: 'that the target was read, that it supports the claim, or that anything was checked',
    machineWritable: true,
  },
  CANDIDATE_DEPENDENCY: {
    id: 'CANDIDATE_DEPENDENCY',
    means: 'A proposal that this statement depends on that one, awaiting a named reader.',
    establishes: 'that the dependency has been proposed',
    doesNotEstablish: 'the dependency itself. A proposal is not a finding.',
    machineWritable: true,
  },
  CONFIRMED_DEPENDENCY: {
    id: 'CONFIRMED_DEPENDENCY',
    means: 'A named person read both statements and recorded why one depends on the other.',
    establishes: 'that a named reader asserts the dependency, with reasoning on the record',
    doesNotEstablish: 'that the dependency is mathematically correct, nor anything about the proof',
    machineWritable: false,
  },
});

/* A tool is not a reader. D-U4-03's shape: a review attributed to no one is
 * no review, and "the parser" is no one. */
export const NOT_A_READER =
  /^(?:tool|parser|auto|automatic|script|system|pcs|pcs_mvl|mvl|ai|bot|claude|gpt)$/i;
export const MIN_REASONING = 30;

/* ------------------------------------------------------------------ *
 * Scope. The G-U5-01 fix.
 * ------------------------------------------------------------------ */

export const SCOPE_KIND = Object.freeze({
  UNIVERSAL: 'UNIVERSAL',
  FINITE_SAMPLE: 'FINITE_SAMPLE',
  SINGLE_POINT: 'SINGLE_POINT',
  BOUNDED_REGION: 'BOUNDED_REGION',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
});

export const COVERAGE = Object.freeze({
  COVERED: 'COVERED',
  NOT_COVERED: 'NOT_COVERED',
  NOT_ESTABLISHED: 'NOT_ESTABLISHED',
});

export const COVERAGE_MEANING = Object.freeze({
  COVERED: 'The recorded scope of the evidence is at least the scope the step asserts.',
  NOT_COVERED: 'The evidence is narrower than the assertion. The gap is recorded, not closed.',
  NOT_ESTABLISHED:
    'One of the two scopes was not recorded, so no comparison was made. This is NOT a near miss of COVERED and must never be read as one.',
});

/* What a scope of evidence can cover. A finite sample covers samples and
 * points, and never a universal: L08 measured the engine refuting over REAL
 * a statement it confirms over INTEGER, with witness x = 1/2. */
export const COVERS = Object.freeze({
  UNIVERSAL: new Set(['UNIVERSAL', 'FINITE_SAMPLE', 'SINGLE_POINT', 'BOUNDED_REGION']),
  BOUNDED_REGION: new Set(['BOUNDED_REGION', 'FINITE_SAMPLE', 'SINGLE_POINT']),
  FINITE_SAMPLE: new Set(['FINITE_SAMPLE', 'SINGLE_POINT']),
  SINGLE_POINT: new Set(['SINGLE_POINT']),
  NOT_ESTABLISHED: new Set(),
});

/**
 * Is a scope mark fit to be used at all? A scope that no one reviewed is
 * NOT_ESTABLISHED, whatever it says of itself. §2.4.
 */
export function scopeSourceCheck(mark) {
  const reasons = [];
  if (!mark || typeof mark !== 'object') {
    return Object.freeze({ usable: false, reasons: Object.freeze(['SCOPE_NOT_RECORDED']) });
  }
  if (!mark.semanticsHash) reasons.push('NO_SEMANTIC_SNAPSHOT');
  if (!mark.sourceId) reasons.push('NO_SOURCE');
  if (!mark.sourceVersion) reasons.push('NO_SOURCE_VERSION');
  if (!mark.reviewer || typeof mark.reviewer !== 'string' || NOT_A_READER.test(mark.reviewer.trim())) {
    reasons.push('NO_NAMED_REVIEWER');
  }
  if (!mark.reviewedOn) reasons.push('NO_REVIEW_DATE');
  if (Array.isArray(mark.missingConditions) && mark.missingConditions.length > 0) {
    reasons.push(`CONDITIONS_MISSING_${mark.missingConditions.length}`);
  }
  return Object.freeze({ usable: reasons.length === 0, reasons: Object.freeze(reasons) });
}

/** Compare the scope of the evidence with the scope the step asserts. */
export function scopeCoverage({ evidenceScope, assertedScope }) {
  const eSource = scopeSourceCheck(evidenceScope);
  const aSource = scopeSourceCheck(assertedScope);
  const reasons = [];
  if (!eSource.usable) reasons.push(...eSource.reasons.map((r) => `EVIDENCE_${r}`));
  if (!aSource.usable) reasons.push(...aSource.reasons.map((r) => `ASSERTION_${r}`));

  const e = evidenceScope?.kind ?? SCOPE_KIND.NOT_ESTABLISHED;
  const a = assertedScope?.kind ?? SCOPE_KIND.NOT_ESTABLISHED;

  if (!eSource.usable || !aSource.usable
    || e === SCOPE_KIND.NOT_ESTABLISHED || a === SCOPE_KIND.NOT_ESTABLISHED) {
    return Object.freeze({
      coverage: COVERAGE.NOT_ESTABLISHED,
      means: COVERAGE_MEANING.NOT_ESTABLISHED,
      evidenceScope: e, assertedScope: a,
      reasons: Object.freeze(reasons.length ? reasons : ['SCOPE_KIND_NOT_ESTABLISHED']),
    });
  }
  const covered = (COVERS[e] ?? new Set()).has(a);
  return Object.freeze({
    coverage: covered ? COVERAGE.COVERED : COVERAGE.NOT_COVERED,
    means: covered ? COVERAGE_MEANING.COVERED : COVERAGE_MEANING.NOT_COVERED,
    evidenceScope: e, assertedScope: a,
    reasons: Object.freeze(covered ? [] : [`${e}_DOES_NOT_COVER_${a}`]),
  });
}

/* ------------------------------------------------------------------ *
 * The dependency set.
 * ------------------------------------------------------------------ */

const edgeId = (from, to, kind) =>
  createHash('sha256').update(`pcs-dependency-1|${kind}|${from}|${to}`).digest('hex').slice(0, 24);

/**
 * A set of dependency edges with no path between the kinds.
 *
 * There is no promote(). An edge is created as what it is. Anything else
 * would let a machine-written proposal become a human finding by being
 * passed through a function, which is D-U4-01 with extra steps.
 */
export function createDependencySet() {
  const edges = new Map();

  const put = (edge) => {
    if (edges.has(edge.edgeId)) fail('EDGE_EXISTS', `Edge ${edge.edgeId} already recorded.`);
    edges.set(edge.edgeId, edge);
    return edge;
  };
  const ends = (from, to) => {
    if (typeof from !== 'string' || !from.trim()) fail('INVALID_EDGE', 'An edge needs a from.');
    if (typeof to !== 'string' || !to.trim()) fail('INVALID_EDGE', 'An edge needs a to.');
    if (from === to) fail('SELF_EDGE', `A statement may not depend on itself: ${from}.`);
  };

  return Object.freeze({
    addReference({ from, to, note = null }) {
      ends(from, to);
      return put(Object.freeze({
        edgeId: edgeId(from, to, EDGE_KIND.REFERENCE.id),
        from, to, kind: EDGE_KIND.REFERENCE.id, ...EDGE_KIND.REFERENCE,
        note, reviewer: null, reasoning: null,
      }));
    },

    proposeDependency({ from, to, proposedBy = null, basis = null }) {
      ends(from, to);
      return put(Object.freeze({
        edgeId: edgeId(from, to, EDGE_KIND.CANDIDATE_DEPENDENCY.id),
        from, to, kind: EDGE_KIND.CANDIDATE_DEPENDENCY.id, ...EDGE_KIND.CANDIDATE_DEPENDENCY,
        proposedBy, basis, reviewer: null, reasoning: null,
        awaiting: 'A named reader who has read both statements.',
      }));
    },

    confirmDependency({ from, to, reviewer, reviewedOn, reasoning }) {
      ends(from, to);
      if (typeof reviewer !== 'string' || !reviewer.trim() || NOT_A_READER.test(reviewer.trim())) {
        fail('NO_NAMED_READER',
          `A confirmed dependency needs a named person. "${String(reviewer)}" is not one: a tool cannot read two statements and find that one depends on the other.`);
      }
      if (!reviewedOn) fail('NO_REVIEW_DATE', 'A confirmed dependency needs the date it was read.');
      if (typeof reasoning !== 'string' || reasoning.trim().length < MIN_REASONING) {
        fail('NO_REASONING',
          `A confirmed dependency needs recorded reasoning of at least ${MIN_REASONING} characters. An unexplained confirmation is indistinguishable from a declaration.`);
      }
      return put(Object.freeze({
        edgeId: edgeId(from, to, EDGE_KIND.CONFIRMED_DEPENDENCY.id),
        from, to, kind: EDGE_KIND.CONFIRMED_DEPENDENCY.id, ...EDGE_KIND.CONFIRMED_DEPENDENCY,
        reviewer: reviewer.trim(), reviewedOn, reasoning: reasoning.trim(),
      }));
    },

    get(id) { return edges.get(id) ?? null; },
    all() { return Object.freeze([...edges.values()]); },

    census() {
      const counts = { REFERENCE: 0, CANDIDATE_DEPENDENCY: 0, CONFIRMED_DEPENDENCY: 0 };
      for (const e of edges.values()) counts[e.kind] += 1;
      return Object.freeze({
        ...counts,
        total: edges.size,
        establishedDependencies: counts.CONFIRMED_DEPENDENCY,
        note: 'References and candidates are counted and never summed with confirmations. A pointer is not a dependency.',
      });
    },
  });
}

/* ------------------------------------------------------------------ *
 * Discharge.
 * ------------------------------------------------------------------ */

export const DISCHARGE = Object.freeze({
  DISCHARGED_BY_COMPUTATION: 'DISCHARGED_BY_COMPUTATION',
  DISCHARGED_BY_REVIEWER: 'DISCHARGED_BY_REVIEWER',
  OUTSTANDING: 'OUTSTANDING',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
});

const COMPUTED_HERE = new WeakSet();
export const wasComputedHere = (verdict) => COMPUTED_HERE.has(verdict);

export const TRUST_BOUNDARY = Object.freeze({
  computedHere: 'The discharge verdict below, recomputed in this process from the evidence.',
  notComputedHere:
    'Anything a caller supplied. A verdict handed in is refused, not checked: U4 D-U4-01 was exactly this, a producer declaring its own result.',
});

/**
 * Is this premise discharged by this evidence? Computed here, from the
 * evidence, and never taken from the caller.
 *
 * Four conditions, all required (§2.3):
 *   the evidence exists
 *   it is bound to this step's transcription and semantics
 *   its recorded scope covers the scope asserted
 *   its domain is the step's domain
 */
export function dischargedBy({ premise, step, evidence, verifyExecution }) {
  if (premise && typeof premise === 'object'
    && ('discharge' in premise || 'discharged' in premise || 'verdict' in premise)) {
    fail('DISCHARGE_VERDICT_NOT_ACCEPTED',
      'A discharge verdict was supplied with the premise and is refused. The verdict is computed here from the evidence; a producer that declares its own result is D-U4-01.');
  }

  const reasons = [];

  if (!evidence) {
    reasons.push('NO_EVIDENCE');
  } else {
    /* Fail closed. Without a verifier there is no way to tell whether the
     * evidence belongs to this step, and "no check ran" is not a pass. */
    if (typeof verifyExecution !== 'function') {
      reasons.push('NO_EXECUTION_VERIFIER_AVAILABLE');
    } else {
      const binding = verifyExecution(evidence, {
        transcription: step?.transcription ?? null,
        semantics: step?.semantics ?? null,
      });
      if (binding?.binding !== 'BOUND') {
        reasons.push(`EVIDENCE_${binding?.binding ?? 'BINDING_NOT_ESTABLISHED'}`);
        for (const r of binding?.reasons ?? []) reasons.push(`BINDING_${r}`);
      }
    }
    const usedDomain = evidence.actualInput?.domain ?? null;
    if (!usedDomain || !step?.domain) reasons.push('DOMAIN_NOT_RECORDED');
    else if (usedDomain !== step.domain) reasons.push(`DOMAIN_MISMATCH_${usedDomain}_VS_${step.domain}`);
  }

  const coverage = scopeCoverage({
    evidenceScope: evidence?.evidenceScope ?? premise?.evidenceScope ?? null,
    assertedScope: premise?.assertedScope ?? step?.assertionScope ?? null,
  });
  if (coverage.coverage !== COVERAGE.COVERED) {
    reasons.push(`SCOPE_${coverage.coverage}`, ...coverage.reasons);
  }

  const verdict = {
    discharge: reasons.length === 0 ? DISCHARGE.DISCHARGED_BY_COMPUTATION : DISCHARGE.OUTSTANDING,
    premiseId: premise?.premiseId ?? premise?.id ?? null,
    stepId: step?.stepId ?? null,
    evidenceId: evidence?.executionId ?? null,
    scopeCoverage: coverage.coverage,
    reasons: Object.freeze(reasons),
    contractVerdict: reasons.length === 0,
    computedBy: PROOF_DEPENDENCY_VERSION,
    trustBoundary: TRUST_BOUNDARY.computedHere,
  };
  Object.freeze(verdict);
  COMPUTED_HERE.add(verdict);
  return verdict;
}

/** A reviewer discharging what no computation can reach. */
export function dischargedByReviewer({ reviewer, reviewedOn, checked }) {
  if (typeof reviewer !== 'string' || !reviewer.trim() || NOT_A_READER.test(reviewer.trim())) {
    fail('NO_NAMED_READER', `"${String(reviewer)}" is not a named reviewer.`);
  }
  if (!reviewedOn) fail('NO_REVIEW_DATE', 'A reviewer discharge needs its date.');
  if (typeof checked !== 'string' || checked.trim().length < MIN_REASONING) {
    fail('NO_REASONING',
      `A reviewer discharge needs at least ${MIN_REASONING} characters saying what was checked.`);
  }
  const verdict = Object.freeze({
    discharge: DISCHARGE.DISCHARGED_BY_REVIEWER,
    reviewer: reviewer.trim(), reviewedOn, checked: checked.trim(),
    establishes: 'that a named person asserts this obligation is met, with what they checked on the record',
    doesNotEstablish: 'that it is in fact met, and nothing at all about the proof',
    computedBy: PROOF_DEPENDENCY_VERSION,
  });
  COMPUTED_HERE.add(verdict);
  return verdict;
}
