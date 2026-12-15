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
} from "./pcs-mpli-algebra.js?v=knowledge-panel-v50-c4db0690";
import { operatorWord, derivedFrom } from "./pcs-mpli-diagram.js?v=knowledge-panel-v50-c4db0690";
import { BRAID_RULE, applyBraidRule, braidMatchPositions, isBraidToken } from "./pcs-mpli-braid.js?v=knowledge-panel-v50-c4db0690";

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
  // A rewrite that would leave no operators at all. An empty expression is
  // not the identity — it is nothing to read.
  WOULD_EMPTY_THE_WORD: "WOULD_EMPTY_THE_WORD",
  /*
   * The running word and the accumulated phase stopped agreeing with the
   * original. An invariant failure rather than anything the reader did, and
   * the one refusal that means PCS's own bookkeeping is wrong.
   */
  EFFECTIVE_MATRIX_DISAGREES: "EFFECTIVE_MATRIX_DISAGREES",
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
    id: "PAULI.I_ELIM", version: "1.0",
    pattern: ["I"], replacement: [],
    preconditions: ["at least one other operator remains in the word"],
    /*
     * Alvin approved adding this. It is a new rule in the registry, not a
     * change to an existing one: ZZ → I writes an explicit I into the word,
     * and without a way to drop it the chain stops at XIX even though XIX
     * and XX are the same matrix. The obstacle was the written word, not the
     * mathematics, and this is the rule that says so.
     */
    relationType: RELATION_TYPE.EXACT,
    source: "M. A. Nielsen and I. L. Chuang (2010), Quantum Computation and Quantum Information, "
      + "10th anniversary ed., §2.1.3 — I is the identity of the operator product",
    verificationMethod: "exact 2x2 Gaussian-integer matrix multiplication in pcs-mpli-algebra.js",
    knownLimitations: [
      "removes a written I; it does not simplify anything else",
      "refused when it would leave the word empty",
    ],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "JAFFE_LIU.PARAISOTOPY", version: "1.0",
    pattern: ["CHARGED_STRING"], replacement: ["CHARGED_STRING"],
    preconditions: ["homogeneous boxes with charges g, h in Z_N", "phase chi(g,h)=q^(gh) carried by the caller"],
    relationType: RELATION_TYPE.UP_TO_PHASE,
    source: "A. Jaffe and Z. Liu, Planar Para Algebras, Reflection Positivity, arXiv:1602.02662 §2.1-2.2 (charged strings, para isotopy); Jaffe, Liu & Wozniakowski, Holographic Software for Quantum Networks, Sci. China Math. 61 (2018) 593-626, §3.2-3.3 (charge k in Z_d, para isotopy)",
    verificationMethod: "Definition 2.3(iv)-(v) read 2026-12-13; phases exact as q-exponents in pcs-mpli-charged.js; N=2 reduces to ZX=-XZ; accepted by Alvin 2026-12-13",
    knownLimitations: ["algebraic phase relation only; diagram drawing of charged strings not yet in B0 language", "braid figures FIGURE_VERIFIED 2026-12-16; 2-string braid token rules RII/RIII applicable in the token layer; 1-string cup/cap BLOCKED"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "JAFFE_LIU.BRAID_RII", version: "1.0",
    pattern: ["BRAID_TOKEN(b_m)", "BRAID_TOKEN(b_-m)"], replacement: [],
    preconditions: ["braid-token word (pcs-mpli-braid.js)", "same strand pair", "indices sum to 0 mod d"],
    relationType: RELATION_TYPE.EXACT,
    source: "Jaffe, Liu & Wozniakowski, Holographic Software, Sci. China Math. 61 (2018), §3.7-3.8 (Reidemeister II, Eq. 3.57; b_m|k,l>=q^(mkl)|l,k>); figures 3.48/3.49 FIGURE_VERIFIED 2026-12-16",
    verificationMethod: "exact monomial-operator equality over all basis states, re-checked on every application in applyBraidRule",
    knownLimitations: ["2-string token layer only; 1-string cup/cap forms remain BLOCKED", "empty result means identity on the same strands, stated explicitly"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "JAFFE_LIU.BRAID_RIII", version: "1.0",
    pattern: ["BRAID_TOKEN(b_i)", "BRAID_TOKEN(b_i+1)", "BRAID_TOKEN(b_i)"],
    replacement: ["BRAID_TOKEN(b_i+1)", "BRAID_TOKEN(b_i)", "BRAID_TOKEN(b_i+1)"],
    preconditions: ["braid-token word with n>=3 strands", "one index m for all three tokens", "adjacent strand pairs"],
    relationType: RELATION_TYPE.EXACT,
    source: "Jaffe, Liu & Wozniakowski, Holographic Software, Sci. China Math. 61 (2018), §3.7-3.8 (Reidemeister III / Yang-Baxter, Eq. 3.58)",
    verificationMethod: "exact monomial-operator equality over all basis states, re-checked on every application; Yang-Baxter alone is necessary not sufficient, the §3.8 phase law is what is implemented",
    knownLimitations: ["swap-type monomial braids only; not the full Jaffe-Liu picture language"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  }),
  requireRuleFields({
    id: "JAFFE_LIU.BRAID_1STRING", version: "0.0",
    pattern: ["BRAID_1STRING_CUP_CAP"], replacement: ["BRAID_1STRING_CUP_CAP"],
    preconditions: ["cup/cap token design", "VIII.4 vs 3.48 coefficient adjudication"],
    relationType: RELATION_TYPE.UP_TO_PHASE,
    source: "A. Jaffe and Z. Liu, Planar Para Algebras, arXiv:1602.02662 §8 (VIII.1-VIII.4); Holographic Eqs. 3.48-3.51, 3.55-3.56",
    verificationMethod: "figures FIGURE_VERIFIED 2026-12-16 (crossings, labels, Reidemeister I omega sign, both papers); coefficient discrepancy VIII.4 omega^{+1/2} vs 3.48 omega^{-1/2} recorded, not adjudicated",
    knownLimitations: ["no cup/cap token in the token layer yet", "coefficient discrepancy unresolved"],
    status: RULE_STATUS.BLOCKED,
    blockedBecause: "圖已逐圖核驗,但 1-string cup/cap 形式尚無 token,且 VIII.4 與 3.48 係數差一個 omega 未裁定,此規則維持 BLOCKED · cup/cap token not implemented and coefficient discrepancy not adjudicated",
  }),
]);

export const RULE_REGISTRY = freeze(RULES.map((r) => freeze({ kind: "REWRITE_RULE", ...r })));

/** Exposed so a test can build a planted rule through the same required-field guard. */
export function admitRule(r) { return freeze({ kind: "REWRITE_RULE", ...requireRuleFields(r) }); }

export const ruleById = (id) => RULE_REGISTRY.find((r) => r.id === id) || null;

/**
 * Every index where a rule's pattern actually occurs.
 *
 * Discovery only: it reads the word and reports, and applies nothing. The
 * engine has always taken an `at` offset; the workspace never passed one, so
 * every attempt went to index 0 and a rule whose pattern sat at index 1 came
 * back refused. This is what the page was missing, not a new ability.
 *
 * A blocked rule reports no positions at all. Its pattern may well occur,
 * but offering a position would invite a reader to apply a rule whose
 * figures have not yet been verified phase by phase.
 */
export function matchPositions(word, ruleId, { registry = RULE_REGISTRY } = {}) {
  const rule = registry === RULE_REGISTRY ? ruleById(ruleId) : (registry.find((r) => r.id === ruleId) || null);
  if (!rule || rule.status !== RULE_STATUS.ALGEBRA_VERIFIED) {
    return freeze({
      kind: "MATCH_POSITIONS", ruleId, positions: freeze([]),
      applicable: false,
      reason: !rule ? REJECTION_REASON.UNKNOWN_RULE : REJECTION_REASON.RULE_BLOCKED,
    });
  }
  const w = Array.isArray(word) ? word : [];
  if (Object.values(BRAID_RULE).includes(ruleId)) {
    const positions = w.length && w.every(isBraidToken) ? braidMatchPositions(w, ruleId) : freeze([]);
    return freeze({
      kind: "MATCH_POSITIONS", ruleId, positions,
      applicable: positions.length > 0,
      reason: positions.length > 0 ? null : REJECTION_REASON.PATTERN_DOES_NOT_MATCH,
      pattern: freeze([...rule.pattern]),
    });
  }
  const positions = [];
  for (let i = 0; i + rule.pattern.length <= w.length; i += 1) {
    if (rule.pattern.every((p, k) => w[i + k] === p)) positions.push(i);
  }
  return freeze({
    kind: "MATCH_POSITIONS", ruleId,
    positions: freeze(positions),
    applicable: positions.length > 0,
    reason: positions.length > 0 ? null : REJECTION_REASON.PATTERN_DOES_NOT_MATCH,
    pattern: freeze([...rule.pattern]),
  });
}

/** Which rules can be applied to this word at all, and where. */
export function applicableRules(word) {
  return freeze(RULE_REGISTRY.map((r) => {
    const m = matchPositions(word, r.id);
    return freeze({ ruleId: r.id, selectable: r.status === RULE_STATUS.ALGEBRA_VERIFIED,
      positions: m.positions, applicable: m.applicable, reason: m.reason });
  }));
}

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
      + "the blocked one (1-string cup/cap) has verified figures but no token and an unadjudicated coefficient discrepancy, so it cannot be applied · "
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
  if (Object.values(BRAID_RULE).includes(ruleId)) {
    if (!Array.isArray(word) || !word.length || !word.every(isBraidToken)) {
      return rejected({ ruleId, at, reasonCode: REJECTION_REASON.PATTERN_DOES_NOT_MATCH,
        evidence: "braid rules apply to a braid-token word, not the Pauli operator word" });
    }
    const attempt = applyBraidRule(word, ruleId, { at });
    if (attempt.operationStatus === "REJECTED") {
      return rejected({ ruleId, at, reasonCode: attempt.reasonCode, evidence: attempt.evidence });
    }
    return freeze({
      kind: "TRANSFORMATION_ATTEMPT", operationStatus: OPERATION_STATUS.ACCEPTED,
      at, verdict: TRANSFORMATION_VERDICT.RULE_VERIFIED_TRANSFORMATION,
      ruleId: rule.id, ruleVersion: rule.version,
      before: attempt.beforeLabels, after: attempt.afterLabels,
      relationType: rule.relationType, phaseFactor: null,
      conditions: rule.preconditions,
      verificationEvidence: attempt.verificationEvidence,
      isProvenEquivalence: false, isJaffeLiuVerified: false,
      producedNode: true, changedOriginal: false,
    });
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

  if (after.length === 0) {
    return rejected({
      ruleId, at, reasonCode: REJECTION_REASON.WOULD_EMPTY_THE_WORD,
      evidence: `removing ${rule.pattern.join("")} from ${before.join("")} would leave nothing to read`,
    });
  }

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
  let rejected = attempt.operationStatus === OPERATION_STATUS.REJECTED;

  /*
   * Before accepting, check the whole chain and not just this one step.
   *
   * applyRule already compares the word before and after. What it cannot see
   * is whether the accumulated phase still relates the running word to the
   * original — and that is the claim the page prints. So the effective
   * matrices are compared here, phase included, and a step that would break
   * the relation is refused rather than recorded.
   */
  let effective = null;
  if (!rejected) {
    const nextPhase = attempt.phaseFactor
      ? cMul(history.accumulatedPhase, attempt.phaseFactor)
      : history.accumulatedPhase;
    const L = evaluate(wordToTerm([...history.original]));
    const R = evaluate(wordToTerm([...attempt.after]));
    const agrees = mEq(mScale(nextPhase, R), L);
    effective = freeze({
      kind: "EFFECTIVE_CHECK",
      original: mText(L),
      after: mText(R),
      accumulatedPhase: cText(nextPhase),
      agrees,
      line: `${history.original.join("")} = ${cText(nextPhase)} · ${attempt.after.join("")}`,
    });
    if (!agrees) rejected = true;
  }

  const brokenInvariant = effective !== null && !effective.agrees;

  const record = freeze({
    index: history.steps.length,
    ruleId,
    at: options.at ?? 0,
    attempt: brokenInvariant
      ? freeze({ ...attempt, operationStatus: OPERATION_STATUS.REJECTED,
        reasonCode: REJECTION_REASON.EFFECTIVE_MATRIX_DISAGREES, verdict: null,
        producedNode: false, evidence: effective.line })
      : attempt,
    effective,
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
