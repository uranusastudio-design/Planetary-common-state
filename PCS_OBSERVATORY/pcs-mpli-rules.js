/**
 * MPLI · B0 — Rewrite Rule Registry
 *
 * Every rule carries its own source. A rule whose source support is not
 * sufficient is admitted as BLOCKED and cannot be applied — it is visible,
 * and it is not usable, which is the honest state for a rule we have not
 * read the paper for yet.
 *
 * Two things are kept apart here, because GPT's R3 says so and because
 * collapsing them is how a failure becomes a limitation:
 *
 *   the five Axis B VERDICTS     — what relation a transformation bears
 *   the operation RESULT         — whether this attempt was accepted or REJECTED
 *
 * A rejected attempt produces no accepted rewrite node and does not touch
 * the original expression.
 *
 * And the boundary GPT added on 2026-10-19:
 *
 *   REFERENCE CITATION ≠ RULE PROOF
 *
 * A paper mentioning a picture language does not mean it supports the
 * particular rewrite rule PCS implemented.
 */

import {
  PAULI, product, op, scalar, evaluate, mEq, mScale, mText, phaseBetween, cText, cMul, C1, CI, CM1,
} from "./pcs-mpli-algebra.js?v=human-words-v30-6fcf8c85";
import { operatorWord, derivedFrom } from "./pcs-mpli-diagram.js?v=human-words-v30-6fcf8c85";

const freeze = Object.freeze;

export const MPLI_RULES_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "REWRITE_RULE_REGISTRY",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition:
    "every rule names a source and a verification method, a rule without sufficient source "
    + "support is BLOCKED rather than applied, and a rejected attempt changes nothing",
  does_not_imply: freeze([
    "a rule in this registry is supported by the paper it cites",
    "an applied rule is a proof",
    "a blocked rule is a rule that does not exist",
  ]),
});

/** Axis B. The five verdicts GPT fixed, and nothing else. */
export const TRANSFORMATION_VERDICT = freeze({
  PROVEN_EQUIVALENCE: "PROVEN_EQUIVALENCE",
  RULE_VERIFIED_TRANSFORMATION: "RULE_VERIFIED_TRANSFORMATION",
  STRUCTURAL_ANALOGY: "STRUCTURAL_ANALOGY",
  UNVERIFIED_CANDIDATE: "UNVERIFIED_CANDIDATE",
  UNSUPPORTED_REPRESENTATION: "UNSUPPORTED_REPRESENTATION",
});

/** The operation result, deliberately a different axis from the verdict. */
export const OPERATION_STATUS = freeze({
  ACCEPTED: "ACCEPTED",
  REJECTED: "REJECTED",
});

export const REJECTION_REASON = freeze({
  RULE_BLOCKED: "RULE_BLOCKED",
  PATTERN_DOES_NOT_MATCH: "PATTERN_DOES_NOT_MATCH",
  PRECONDITION_FAILED: "PRECONDITION_FAILED",
  ALGEBRA_DISAGREES: "ALGEBRA_DISAGREES",
  PHASE_OMITTED: "PHASE_OMITTED",
  UNKNOWN_RULE: "UNKNOWN_RULE",
});

/** Whether a rule may be applied at all. */
export const RULE_STATUS = freeze({
  // Verified against independently computed algebra, with a citation for the
  // convention it uses. Applicable.
  ALGEBRA_VERIFIED: "ALGEBRA_VERIFIED",
  // The rule is named but its source has not been read. Not applicable.
  BLOCKED: "BLOCKED",
});

/** Does a relation preserve the operator exactly, or up to a phase? */
export const RELATION_TYPE = freeze({
  EXACT: "EXACT",
  UP_TO_PHASE: "UP_TO_PHASE",
});

function requireRuleFields(r) {
  for (const field of ["id", "version", "pattern", "replacement", "preconditions",
    "relationType", "source", "verificationMethod", "knownLimitations", "status"]) {
    if (r[field] === undefined || r[field] === null) {
      throw new TypeError(`rule ${r.id ?? "(unnamed)"} is missing ${field} · GPT's Step 3 requires all six documented fields plus a status`);
    }
  }
  if (!Object.hasOwn(RULE_STATUS, r.status)) throw new TypeError(`rule ${r.id} has unknown status ${r.status}`);
  if (!Object.hasOwn(RELATION_TYPE, r.relationType)) throw new TypeError(`rule ${r.id} has unknown relationType ${r.relationType}`);
  if (r.status === RULE_STATUS.BLOCKED && !r.blockedBecause) {
    throw new TypeError(`rule ${r.id} is BLOCKED without saying why`);
  }
  return r;
}

/**
 * Rules.
 *
 * The three applicable ones are the Pauli relations B0 verifies by exact
 * multiplication. Their citation is a textbook convention, NOT Jaffe–Liu —
 * saying otherwise would be exactly the conflation that
 * REFERENCE CITATION ≠ RULE PROOF forbids.
 *
 * The charged-string rules are listed and BLOCKED. They are what B1 is for.
 */
const RULES = freeze([
  requireRuleFields({
    id: "PAULI.XX_TO_I", version: "1.0",
    pattern: ["X", "X"], replacement: ["I"],
    preconditions: ["adjacent on the same qubit wire", "no intervening operator"],
    relationType: RELATION_TYPE.EXACT,
    source: "M. A. Nielsen and I. L. Chuang (2010), Quantum Computation and Quantum Information, 10th anniversary ed., §2.1.3",
    verificationMethod: "exact 2x2 Gaussian-integer matrix multiplication in pcs-mpli-algebra.js",
    knownLimitations: ["single qubit only", "says nothing about multi-wire diagrams"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "PAULI.ZZ_TO_I", version: "1.0",
    pattern: ["Z", "Z"], replacement: ["I"],
    preconditions: ["adjacent on the same qubit wire", "no intervening operator"],
    relationType: RELATION_TYPE.EXACT,
    source: "M. A. Nielsen and I. L. Chuang (2010), Quantum Computation and Quantum Information, 10th anniversary ed., §2.1.3",
    verificationMethod: "exact 2x2 Gaussian-integer matrix multiplication in pcs-mpli-algebra.js",
    knownLimitations: ["single qubit only"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "PAULI.ZX_TO_XZ", version: "1.0",
    pattern: ["Z", "X"], replacement: ["X", "Z"],
    preconditions: ["adjacent on the same qubit wire"],
    // The point of the rule: swapping them is legal and costs a sign.
    relationType: RELATION_TYPE.UP_TO_PHASE,
    expectedPhase: CM1,
    source: "M. A. Nielsen and I. L. Chuang (2010), Quantum Computation and Quantum Information, 10th anniversary ed., §2.1.3",
    verificationMethod: "exact multiplication, with the phase reported rather than discarded",
    knownLimitations: ["the sign must be carried by the caller; dropping it makes the rewrite false"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "JAFFE_LIU.PARAISOTOPY", version: "0.0",
    pattern: ["CHARGED_STRING"], replacement: ["CHARGED_STRING"],
    preconditions: ["unread"],
    relationType: RELATION_TYPE.UP_TO_PHASE,
    source: "A. Jaffe and Z. Liu, Planar Para Algebras, Reflection Positivity — definitions not yet read",
    verificationMethod: "none yet",
    knownLimitations: ["the charge convention and orientation are not recorded"],
    status: RULE_STATUS.BLOCKED,
    blockedBecause: "原文的定義和圖還沒讀過 —— 有引用不等於那條規則被該文獻支持 · the paper's definitions and figures have not been read · REFERENCE CITATION ≠ RULE PROOF",
  }),
  requireRuleFields({
    id: "JAFFE_LIU.BRAID", version: "0.0",
    pattern: ["BRAID"], replacement: ["BRAID"],
    preconditions: ["unread"],
    relationType: RELATION_TYPE.UP_TO_PHASE,
    source: "A. Jaffe and Z. Liu, Planar Para Algebras, Reflection Positivity — definitions not yet read",
    verificationMethod: "none yet",
    knownLimitations: ["the braid relation and its phase factors are not recorded"],
    status: RULE_STATUS.BLOCKED,
    blockedBecause: "原文沒讀之前,發明一條編織規則是明文禁止的 · inventing a braid rule is explicitly forbidden until the source is read",
  }),
]);

export const RULE_REGISTRY = freeze(RULES.map((r) => freeze({ kind: "REWRITE_RULE", ...r })));

/** Exposed so a test can build a planted rule through the same required-field guard. */
export function admitRule(r) { return freeze({ kind: "REWRITE_RULE", ...requireRuleFields(r) }); }

export const ruleById = (id) => RULE_REGISTRY.find((r) => r.id === id) || null;

export function registryScope() {
  const applicable = RULE_REGISTRY.filter((r) => r.status === RULE_STATUS.ALGEBRA_VERIFIED);
  const blocked = RULE_REGISTRY.filter((r) => r.status === RULE_STATUS.BLOCKED);
  return freeze({
    kind: "RULE_REGISTRY_SCOPE",
    total: RULE_REGISTRY.length,
    applicable: applicable.length,
    blocked: blocked.length,
    blockedIds: freeze(blocked.map((r) => r.id)),
    line: `${applicable.length} applicable rules, ${blocked.length} blocked · `
      + "the blocked ones name a paper nobody has read yet, and cannot be applied · "
      + "REFERENCE CITATION ≠ RULE PROOF",
  });
}

const wordToTerm = (word) => product(...word.map((w) => (w === "I" ? op("I") : op(w))));

function rejected({ ruleId, reasonCode, failedPrecondition = null, evidence = null, at = null }) {
  return freeze({
    kind: "TRANSFORMATION_ATTEMPT",
    operationStatus: OPERATION_STATUS.REJECTED,
    // Where it was tried. A rewrite is a claim about a position, so the
    // position is recorded whether or not it was accepted.
    at,
    reasonCode,
    attemptedRuleId: ruleId,
    failedPrecondition,
    evidence,
    // A rejected attempt carries no verdict at all. It is not
    // UNSUPPORTED_REPRESENTATION, which is a statement about the language.
    verdict: null,
    producedNode: false,
    changedOriginal: false,
  });
}

/**
 * Apply a rule to an operator word.
 *
 * `registry` is injectable only so that a branch which today's rules cannot
 * reach can be proved on a planted rule instead of by planting bad data in
 * the real registry. Production always passes the real one.
 *
 * Returns an attempt record either way. The algebra is re-checked on every
 * application rather than trusted from the registry, so a rule whose
 * replacement stops matching its own arithmetic is caught here and not in
 * production.
 */
export function applyRule(word, ruleId, { at = 0, registry = RULE_REGISTRY } = {}) {
  const rule = registry === RULE_REGISTRY ? ruleById(ruleId) : (registry.find((r) => r.id === ruleId) || null);
  if (!rule) return rejected({ ruleId, reasonCode: REJECTION_REASON.UNKNOWN_RULE, at });
  if (rule.status === RULE_STATUS.BLOCKED) {
    return rejected({ ruleId, reasonCode: REJECTION_REASON.RULE_BLOCKED, evidence: rule.blockedBecause, at });
  }

  const slice = word.slice(at, at + rule.pattern.length);
  if (slice.length !== rule.pattern.length || slice.some((s, i) => s !== rule.pattern[i])) {
    return rejected({
      ruleId, at, reasonCode: REJECTION_REASON.PATTERN_DOES_NOT_MATCH,
      evidence: `at ${at} the word reads ${slice.join("") || "(nothing)"} and the pattern is ${rule.pattern.join("")}`,
    });
  }

  const before = [...word];
  const after = [...word.slice(0, at), ...rule.replacement, ...word.slice(at + rule.pattern.length)];

  // Independent check: multiply both words out.
  const L = evaluate(wordToTerm(before));
  const R = evaluate(wordToTerm(after));
  const strict = mEq(L, R);
  const ph = strict ? { found: true, phase: null } : phaseBetween(R, L);

  if (!strict && !ph.found) {
    return rejected({
      ruleId, at, reasonCode: REJECTION_REASON.ALGEBRA_DISAGREES,
      evidence: `${before.join("")} = ${mText(L)} and ${after.join("")} = ${mText(R)}`,
    });
  }

  if (rule.relationType === RELATION_TYPE.EXACT && !strict) {
    return rejected({
      ruleId, at, reasonCode: REJECTION_REASON.PHASE_OMITTED,
      evidence: `the rule claims an exact rewrite but the words differ by ${cText(ph.phase)}`,
    });
  }

  const phase = strict ? null : ph.phase;
  if (rule.relationType === RELATION_TYPE.UP_TO_PHASE && rule.expectedPhase && phase
      && cText(phase) !== cText(rule.expectedPhase)) {
    return rejected({
      ruleId, at, reasonCode: REJECTION_REASON.ALGEBRA_DISAGREES,
      evidence: `the rule declares a phase of ${cText(rule.expectedPhase)} and the algebra gives ${cText(phase)}`,
    });
  }

  return freeze({
    kind: "TRANSFORMATION_ATTEMPT",
    operationStatus: OPERATION_STATUS.ACCEPTED,
    at,
    // RULE_VERIFIED_TRANSFORMATION, never PROVEN_EQUIVALENCE: this rewrite
    // was checked against the arithmetic for these words, which is not a
    // proof of the general relation.
    verdict: TRANSFORMATION_VERDICT.RULE_VERIFIED_TRANSFORMATION,
    ruleId: rule.id,
    ruleVersion: rule.version,
    before: freeze(before),
    after: freeze(after),
    relationType: rule.relationType,
    // Carried, never dropped. An accepted rewrite that silently loses the
    // sign is a false rewrite.
    phaseFactor: phase,
    conditions: rule.preconditions,
    verificationEvidence: freeze([
      `${before.join("")} = ${mText(L)}`,
      `${after.join("")} = ${mText(R)}`,
      strict ? "strictly equal" : `equal after multiplying the rewritten word by ${cText(phase)}`,
      `method: ${rule.verificationMethod}`,
      `source of the convention: ${rule.source}`,
    ]),
    isProvenEquivalence: false,
    isJaffeLiuVerified: false,
    producedNode: true,
    changedOriginal: false,
  });
}

/** Apply a rule to a diagram's operator word, keeping the diagram untouched. */
export function applyRuleToDiagram(d, ruleId, options = {}) {
  const attempt = applyRule([...operatorWord(d)], ruleId, options);
  return freeze({ ...attempt, diagramId: d.id, diagramUnchanged: true });
}

/**
 * Asked to call a rule-verified rewrite a proof.
 *
 * Refuses. R2: PROVEN_EQUIVALENCE needs an independent proof reference and
 * cannot be reached by passing one more test.
 */
export function promoteToProven(attempt) {
  throw new TypeError(
    `a rule-verified rewrite of ${attempt?.before?.join("") ?? "?"} is not a proof · `
    + "PROVEN_EQUIVALENCE needs a proof reference that applies to the whole language and condition, "
    + "and a single passing case is not one · R2 PROOF IS NOT REACHED BY APPEARANCE OR BY ONE TEST",
  );
}

/* ------------------------------------------------------------------ *
 * Transformation history
 * ------------------------------------------------------------------ */

/**
 * A chain of attempts over one expression.
 *
 * Three properties it has to keep, and each of them is a thing that goes
 * wrong if the history is just an array of successes:
 *
 *   the original word is never overwritten
 *   a rejected attempt is recorded and advances nothing
 *   phases accumulate — two rewrites that each cost -1 cost +1 together,
 *     and a history that drops them reports a relation that is false
 */
export function startHistory({ word, prov } = {}) {
  if (!Array.isArray(word) || word.length === 0) throw new TypeError("a history needs a starting word");
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError("a history needs the expression's provenance");
  return freeze({
    kind: "TRANSFORMATION_HISTORY",
    original: freeze([...word]),
    current: freeze([...word]),
    prov,
    steps: freeze([]),
    // Product of every accepted step's phase. 1 until something costs one.
    accumulatedPhase: C1,
    rejectedCount: 0,
  });
}

/**
 * Apply a rule to the history's current word.
 *
 * Returns a new history. A rejection is appended as a step and leaves
 * `current`, `accumulatedPhase` and `original` exactly as they were — which
 * is the "rejected rewrites must preserve the original mathematical state"
 * requirement, held by construction rather than by remembering to.
 */
export function step(history, ruleId, options = {}) {
  if (!history || history.kind !== "TRANSFORMATION_HISTORY") throw new TypeError("step needs a history");
  const attempt = applyRule([...history.current], ruleId, options);
  const rejected = attempt.operationStatus === OPERATION_STATUS.REJECTED;

  const record = freeze({
    index: history.steps.length,
    ruleId,
    attempt,
    // Provenance of the node this step produced. A rejection produces none,
    // so the chain does not grow a link for something that did not happen.
    prov: rejected ? null : derivedFrom(history.prov, ruleId),
  });

  return freeze({
    ...history,
    current: rejected ? history.current : freeze([...attempt.after]),
    accumulatedPhase: rejected || !attempt.phaseFactor
      ? history.accumulatedPhase
      : cMul(history.accumulatedPhase, attempt.phaseFactor),
    steps: freeze([...history.steps, record]),
    rejectedCount: history.rejectedCount + (rejected ? 1 : 0),
  });
}

/**
 * What the history amounts to, said in full.
 *
 * `relation` is the honest statement: the current word equals the original
 * one multiplied by the accumulated phase. Printing the words without the
 * phase would be a false claim, so they are produced together.
 */
export function historySummary(history) {
  if (!history || history.kind !== "TRANSFORMATION_HISTORY") throw new TypeError("historySummary needs a history");
  const phase = history.accumulatedPhase;
  const exact = phase.re === 1 && phase.im === 0;
  const L = evaluate(wordToTerm([...history.original]));
  const R = evaluate(wordToTerm([...history.current]));
  // Re-checked here, not trusted from the steps.
  const consistent = mEq(mScale(phase, R), L);
  return freeze({
    kind: "TRANSFORMATION_HISTORY_SUMMARY",
    original: history.original,
    current: history.current,
    accepted: history.steps.length - history.rejectedCount,
    rejected: history.rejectedCount,
    accumulatedPhase: phase,
    relation: exact
      ? `${history.original.join("")} = ${history.current.join("")}`
      : `${history.original.join("")} = ${cText(phase)} · ${history.current.join("")}`,
    // The arithmetic agrees that the chain says what it says.
    verifiedAgainstAlgebra: consistent,
    originalPreserved: true,
    isProvenEquivalence: false,
    lines: freeze([
      `original ${history.original.join("")} = ${mText(L)}`,
      `current  ${history.current.join("")} = ${mText(R)}`,
      exact ? "no phase accumulated" : `accumulated phase ${cText(phase)} · dropping it would make the relation false`,
      `${history.steps.length - history.rejectedCount} accepted, ${history.rejectedCount} rejected`,
      ...history.steps.filter((s) => s.attempt.operationStatus === OPERATION_STATUS.REJECTED)
        .map((s) => `step ${s.index} REJECTED ${s.ruleId} · ${s.attempt.reasonCode}`),
    ]),
  });
}
