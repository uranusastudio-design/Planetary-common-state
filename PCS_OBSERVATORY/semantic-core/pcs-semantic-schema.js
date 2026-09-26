/**
 * pcs-semantic-schema.js — the vocabulary of the semantic admission contract.
 *
 * Owned by the semantic-core lane (see OWNERSHIP.md), not by the figures lane:
 * these records are meant to sit between every producer and every renderer,
 * so no one pipeline gets to define them.
 *
 * Phase 3A: SHADOW. Nothing in this directory controls what is drawn.
 *
 * The separations this file exists to keep:
 *
 *   TERM (the word occurs)            ≠ TYPE (the object is of a kind)
 *   STATED (the source says it)       ≠ DERIVED (a named PCS rule applied to what the source says)
 *                                     ≠ MODEL_INFERENCE (a guess; never authorizes DIRECT_BIND)
 *                                     ≠ PCS_ASSUMPTION (a convention of ours, e.g. the +z axis)
 *   ASSERTED ≠ SUPPOSITION;  AFFIRMED ≠ NEGATED
 *   IDENTITY decision ≠ REPRESENTATION decision — two records, two status fields
 */

export const SEMANTIC_SCHEMA_VERSION = "pcs-semantic-schema-v2"; // 3A.2: negation target, parameter validation

/** What a claim is about. A claim supports only claims of its own kind. */
export const CLAIM_KIND = Object.freeze({
  TERM: "TERM",
  DEFINITION: "DEFINITION",
  TYPE: "TYPE",
  PARAMETER: "PARAMETER",
  POSITION: "POSITION",
  EQUATION: "EQUATION",
  RELATION: "RELATION",
  REPRESENTATION_DIRECTIVE: "REPRESENTATION_DIRECTIVE",
});

/** Who asserts it. */
export const ORIGIN = Object.freeze({
  STATED: "STATED",                   // a source span says exactly this
  DERIVED: "DERIVED",                 // a named deterministic rule over STATED inputs (method + inputs required)
  MODEL_INFERENCE: "MODEL_INFERENCE", // any non-deterministic or statistical guess; not produced in Phase 3A
  PCS_ASSUMPTION: "PCS_ASSUMPTION",   // a PCS convention; never evidence about the source
});

/** Whether the source puts the claim forward as holding. */
export const SCOPE = Object.freeze({
  ASSERTED: "ASSERTED",
  SUPPOSITION: "SUPPOSITION",
});

export const POLARITY = Object.freeze({
  AFFIRMED: "AFFIRMED",
  NEGATED: "NEGATED",
});

export const SEMANTIC_STATUS = Object.freeze({
  KNOWN: "KNOWN",
  AMBIGUOUS: "AMBIGUOUS",
  UNKNOWN: "UNKNOWN",
});

/** Which evidence decided the sense. */
export const SENSE_BASIS = Object.freeze({
  SOURCE_DEFINITION: "SOURCE_DEFINITION", // "Let C be …", "K is a …"
  PHRASE: "PHRASE",                       // the full noun phrase, looked up in the registry
  NOTATION: "NOTATION",                   // S^k, k-sphere
  NONE: "NONE",
});

export const IDENTITY_STATUS = Object.freeze({
  DIRECT_BIND: "DIRECT_BIND",
  NOT_BOUND: "NOT_BOUND",
});

export const REPRESENTATION_STATUS = Object.freeze({
  REPRESENTATION_BIND: "REPRESENTATION_BIND",
  NOT_BOUND: "NOT_BOUND",
  NOT_EVALUATED: "NOT_EVALUATED",         // identity already bound; no representation is needed
});

/** Why a binding was not made. Every applicable reason is listed, not the first. */
export const BIND_REASON = Object.freeze({
  UNKNOWN: "UNKNOWN",
  AMBIGUOUS: "AMBIGUOUS",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  SEMANTIC_TYPE_MISMATCH: "SEMANTIC_TYPE_MISMATCH",
  DIMENSION_MISMATCH: "DIMENSION_MISMATCH",
  SCOPE_NOT_ASSERTED: "SCOPE_NOT_ASSERTED",
  REPRESENTATION_CONTRADICTS_SOURCE: "REPRESENTATION_CONTRADICTS_SOURCE",
  NO_REGISTERED_RULE: "NO_REGISTERED_RULE",
  NOT_IMPLEMENTED: "NOT_IMPLEMENTED",
});

/** Asked only after a binding is admitted. */
export const BUILDABILITY = Object.freeze({
  BUILDABLE: "BUILDABLE",
  NOT_BUILDABLE: "NOT_BUILDABLE",
  NOT_EVALUATED: "NOT_EVALUATED",
});

export const BUILD_REASON = Object.freeze({
  MISSING_PARAMETER: "MISSING_PARAMETER",
  CONFLICTING_PARAMETERS: "CONFLICTING_PARAMETERS",
  INVALID_PARAMETERS: "INVALID_PARAMETERS",
  UNIT_INCONSISTENT: "UNIT_INCONSISTENT",
  VALIDITY_DENIED_BY_SOURCE: "VALIDITY_DENIED_BY_SOURCE", // 3A.2: the source says the stated object is not a valid one
});

/**
 * Phase 3A.2: what a negation denies. A negation has a target; it is never attached to
 * every claim of its sentence.
 *   TYPE       "C is not a cylinder"              → identity
 *   VALIDITY   "… is not a valid solid"           → buildability, never identity
 *   PARAMETER  "radius 2 and diameter 5 cannot both be true" → the parameters are not asserted
 *   OTHER      "… is not a good example"          → recorded, no effect
 */
export const NEGATION_TARGET = Object.freeze({
  TYPE: "TYPE",
  VALIDITY: "VALIDITY",
  PARAMETER: "PARAMETER",
  OTHER: "OTHER",
});

/** Phase 3A.2: whether stated values satisfy the frozen primitive's own constructor. */
export const PARAMETER_VALIDATION = Object.freeze({
  VALID: "VALID",
  INVALID: "INVALID",
  NOT_EVALUATED: "NOT_EVALUATED",
});

/** Asked only after buildability. Canonical primitive orientation is not source evidence (D8). */
export const PLACEMENT = Object.freeze({
  PLACED: "PLACED",
  LOCAL_FRAME: "LOCAL_FRAME",
  ROTATION_REQUIRED: "ROTATION_REQUIRED",
  REFERENCE_AMBIGUOUS: "REFERENCE_AMBIGUOUS",
  NOT_EVALUATED: "NOT_EVALUATED",
});

export function deepFreeze(o) {
  if (o && typeof o === "object" && !Object.isFrozen(o)) {
    Object.freeze(o);
    for (const v of Object.values(o)) deepFreeze(v);
  }
  return o;
}

/**
 * A claim. `origin` other than STATED must name its `method`; DERIVED must
 * name its `inputs`. The constructor refuses a record that breaks this, so a
 * derivation can never be stored looking like a statement.
 */
export function makeClaim({
  id, kind, origin, subject = null, payload = {}, scope = SCOPE.ASSERTED, polarity = POLARITY.AFFIRMED,
  span = null, method = null, inputs = [],
}) {
  if (!Object.values(CLAIM_KIND).includes(kind)) throw new TypeError(`unknown claim kind ${kind}`);
  if (!Object.values(ORIGIN).includes(origin)) throw new TypeError(`unknown origin ${origin}`);
  if (!Object.values(SCOPE).includes(scope)) throw new TypeError(`unknown scope ${scope}`);
  if (!Object.values(POLARITY).includes(polarity)) throw new TypeError(`unknown polarity ${polarity}`);
  if (origin === ORIGIN.STATED && !span) throw new TypeError("a STATED claim needs the source span that states it");
  if (origin !== ORIGIN.STATED && !method) throw new TypeError(`a ${origin} claim needs a method`);
  if (origin === ORIGIN.DERIVED && !inputs.length) throw new TypeError("a DERIVED claim needs its inputs");
  return deepFreeze({ id, kind, origin, subject, payload, scope, polarity, span, method, inputs: [...inputs] });
}

/** Origins that may satisfy a parameter an identity binding requires. */
export const IDENTITY_PARAMETER_ORIGINS = Object.freeze([ORIGIN.STATED, ORIGIN.DERIVED]);
