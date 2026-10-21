/**
 * MPLI · Integration Contract and Import/Export Adapter
 *
 * A versioned document for exchanging expressions, diagrams,
 * transformations and evidence between MPLI and the rest of PCS.
 *
 * The contract exists because MPLI is a standalone tool: it has to be able
 * to hand a result to Paper Analysis, the Formula Explorer or Gap Mapping
 * without any of them reaching inside it, and to read one back without
 * trusting the sender.
 *
 * Three properties the round trip has to keep, each because losing it turns
 * a true document into a false one:
 *
 *   IDENTITY        a user's expression stays the user's, a specimen stays a
 *                   specimen, and a documentId is never invented
 *   CONVENTIONS     Y = iXZ is part of the claim, not decoration · an export
 *                   without its conventions is ambiguous
 *   PHASE           an accumulated phase is exact and survives as integers;
 *                   a document that drops it states a relation that is false
 *
 * And one that keeps the version honest:
 *
 *   AN UNKNOWN SCHEMA VERSION IS REFUSED, NOT GUESSED
 */

import { gaussian, cText, C1 } from "./pcs-mpli-algebra.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { provenance, ORIGIN } from "./pcs-mpli-diagram.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { OPERATION_STATUS, TRANSFORMATION_VERDICT, ruleById } from "./pcs-mpli-rules.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

/**
 * Schema identity · GPT's ruling of 2026-10-19.
 *
 * Two fields, not one string: the contract identifier and a Semantic
 * Version. The MPLI tool's own version is managed separately and is
 * deliberately not mixed in here.
 */
export const SCHEMA = "pcs.mpli.exchange";
export const SCHEMA_VERSION = "0.2.0";

/**
 * Versions this build will not read, and why.
 *
 * 0.1.x carried `sourceSupportsResult`, a three-valued field in which null
 * meant both "not checked" and "no source to check". 0.2.0 replaces it with
 * `sourceSupportStatus`, and there is no rule for deciding which of the two
 * meanings an old null had — so an old document is refused rather than
 * guessed at. That is the migration rule: there isn't one, and it says so.
 */
export const MIGRATION_NOTES = freeze({
  "0.1.x": "sourceSupportsResult used null for both UNVERIFIED and NOT_APPLICABLE · "
    + "no rule can recover which was meant · refused rather than guessed",
});

/** A field removed in 0.2.0. A document still carrying it is refused, not silently ignored. */
export const REMOVED_FIELDS = freeze(["sourceSupportsResult"]);

/**
 * Version isolation.
 *
 * Before 1.0.0 a minor bump is a breaking change, so compatibility is
 * decided on (major, minor) while major is 0, and on major alone after
 * that. An unsupported version is refused rather than read: its fields may
 * mean something else, and guessing is how data gets silently rewritten.
 */
export function parseSemver(v) {
  const m = typeof v === "string" && /^(\d+)\.(\d+)\.(\d+)$/.exec(v);
  if (!m) return null;
  return freeze({ major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) });
}

export function versionIsReadable(v) {
  const got = parseSemver(v);
  const mine = parseSemver(SCHEMA_VERSION);
  if (!got) return false;
  if (got.major !== mine.major) return false;
  // pre-1.0: a minor bump may break, so it is not read.
  if (mine.major === 0 && got.minor !== mine.minor) return false;
  return true;
}

export const READABLE_SCHEMA_VERSIONS = freeze([SCHEMA_VERSION]);

export const MPLI_CONTRACT_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "INTEGRATION_CONTRACT",
  version: "0.1-PROPOSED",
  schema: SCHEMA,
  schemaVersion: SCHEMA_VERSION,
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition:
    "a document round-trips without losing identity, conventions, phase or rejection reasons, "
    + "and an unknown schema version is refused rather than read optimistically",
  does_not_imply: freeze([
    "an exported document is a verified result",
    "a document that imports cleanly is mathematically true",
    "an importer may fill in a missing convention",
  ]),
});

export const IMPORT_ERROR = freeze({
  UNKNOWN_SCHEMA: "UNKNOWN_SCHEMA",
  REMOVED_FIELD_PRESENT: "REMOVED_FIELD_PRESENT",
  CONFIRMED_WITHOUT_EVIDENCE: "CONFIRMED_WITHOUT_EVIDENCE",
  CONTRADICTED_WITHOUT_EVIDENCE: "CONTRADICTED_WITHOUT_EVIDENCE",
  BAD_SUPPORT_STATUS: "BAD_SUPPORT_STATUS",
  UNSUPPORTED_SCHEMA_VERSION: "UNSUPPORTED_SCHEMA_VERSION",
  WRONG_TYPE: "WRONG_TYPE",
  BAD_DERIVATION_STATUS: "BAD_DERIVATION_STATUS",
  MISSING_REQUIRED_FIELD: "MISSING_REQUIRED_FIELD",
  BAD_ORIGIN: "BAD_ORIGIN",
  FABRICATED_IDENTITY: "FABRICATED_IDENTITY",
  MISSING_CONVENTIONS: "MISSING_CONVENTIONS",
  BAD_PHASE: "BAD_PHASE",
  UNKNOWN_RULE_REFERENCE: "UNKNOWN_RULE_REFERENCE",
});

/**
 * The mathematical conventions a document rests on.
 *
 * Required, with no default. B0's own relations change if Y is defined the
 * other way round, so a document that does not carry its conventions cannot
 * be checked by whoever receives it.
 */
export function conventions({ space = null, basis = null, operators = null, yConvention = null, assumptions = [] } = {}) {
  for (const [field, value] of [["space", space], ["basis", basis], ["operators", operators], ["yConvention", yConvention]]) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(
        `a document's conventions must state ${field} · an export without its conventions is ambiguous, `
        + "and an importer is not allowed to fill one in",
      );
    }
  }
  return freeze({ kind: "CONVENTIONS", space, basis, operators, yConvention, assumptions: freeze([...assumptions]) });
}

/** The conventions B0 actually used, stated rather than assumed. */
export const B0_CONVENTIONS = conventions({
  space: "H = C^2",
  basis: "|0>, |1>",
  operators: "X = [[0,1],[1,0]] · Z = [[1,0],[0,-1]] · I = [[1,0],[0,1]]",
  yConvention: "Y = iXZ (standard Pauli convention)",
  assumptions: freeze([
    "entries are Gaussian integers; no floating point is used",
    "operator order is significant",
  ]),
});

const phaseToJson = (p) => ({ re: p.re, im: p.im });

function phaseFromJson(j, errors, where) {
  if (!j || !Number.isInteger(j.re) || !Number.isInteger(j.im)) {
    errors.push(freeze({ code: IMPORT_ERROR.BAD_PHASE, at: where, detail: JSON.stringify(j) }));
    return null;
  }
  return gaussian(j.re, j.im);
}

/**
 * How a result relates to what it came from · GPT's revision of 2026-10-19.
 *
 * Six statuses, two per origin: the thing as it arrived, and a result PCS
 * derived from it. They answer "how was this produced?" and nothing else.
 *
 * Source multiplicity is a separate field, because "can the contract express
 * this source relationship at all?" is a different question from "how was
 * this produced?", and putting them in one enum conflated the two.
 */
export const DERIVATION_STATUS = freeze({
  AS_STATED_IN_SOURCE: "AS_STATED_IN_SOURCE",
  PCS_DERIVED_FROM_SOURCE: "PCS_DERIVED_FROM_SOURCE",
  AS_USER_PROVIDED: "AS_USER_PROVIDED",
  PCS_DERIVED_FROM_USER_INPUT: "PCS_DERIVED_FROM_USER_INPUT",
  AS_DICTIONARY_SPECIMEN: "AS_DICTIONARY_SPECIMEN",
  PCS_DERIVED_FROM_SPECIMEN: "PCS_DERIVED_FROM_SPECIMEN",
});

/**
 * Whether the contract can express this result's source relationship.
 *
 * A multi-source derivation is refused for formal exchange rather than
 * flattened into one documentId: an incomplete document that looks valid is
 * worse than no document.
 */
export const SOURCE_MULTIPLICITY = freeze({
  SINGLE_SOURCE: "SINGLE_SOURCE",
  MULTI_SOURCE_UNSUPPORTED: "MULTI_SOURCE_UNSUPPORTED",
});

/** Which statuses each origin may carry. Nothing crosses. */
export const STATUS_FOR_ORIGIN = freeze({
  [ORIGIN.SOURCE_BOUND_EXPRESSION]: freeze([
    DERIVATION_STATUS.AS_STATED_IN_SOURCE, DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE]),
  [ORIGIN.USER_PROVIDED_EXPRESSION]: freeze([
    DERIVATION_STATUS.AS_USER_PROVIDED, DERIVATION_STATUS.PCS_DERIVED_FROM_USER_INPUT]),
  [ORIGIN.DICTIONARY_SPECIMEN]: freeze([
    DERIVATION_STATUS.AS_DICTIONARY_SPECIMEN, DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN]),
});

const DERIVED_STATUSES = freeze([
  DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE,
  DERIVATION_STATUS.PCS_DERIVED_FROM_USER_INPUT,
  DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN,
]);

/**
 * A locator inside the original document, for AS_STATED_IN_SOURCE.
 *
 * Without one, "the paper states this" has not been checked, and
 * `sourceSupportsResult` stays null rather than being set true by the status
 * name alone.
 */
export function sourceLocator({ page = null, equation = null, figure = null, quotedAs = null } = {}) {
  if (!page && !equation && !figure) {
    throw new TypeError(
      "a source locator needs a page, an equation or a figure · "
      + "without one, nobody can check that the source states this",
    );
  }
  return freeze({ kind: "SOURCE_LOCATOR", page, equation, figure, quotedAs });
}

/**
 * Does the source support this result? · GPT's ruling of 2026-10-19.
 *
 * Five states, because "not checked" and "nothing to check" are different
 * research facts and sharing one null hid the difference from whoever reads
 * the document downstream.
 *
 * The distinction that matters most here: a paper not stating PCS's derived
 * result is NOT_CLAIMED. It is not CONTRADICTED. Contradiction is a finding
 * about the source, and it needs its own evidence.
 */
export const SOURCE_SUPPORT_STATUS = freeze({
  CONFIRMED: "CONFIRMED",
  UNVERIFIED: "UNVERIFIED",
  NOT_CLAIMED: "NOT_CLAIMED",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  CONTRADICTED: "CONTRADICTED",
});

/** The default each derivation status starts at. None of them starts CONFIRMED. */
export const DEFAULT_SUPPORT_STATUS = freeze({
  AS_STATED_IN_SOURCE: SOURCE_SUPPORT_STATUS.UNVERIFIED,
  PCS_DERIVED_FROM_SOURCE: SOURCE_SUPPORT_STATUS.NOT_CLAIMED,
  AS_USER_PROVIDED: SOURCE_SUPPORT_STATUS.NOT_APPLICABLE,
  PCS_DERIVED_FROM_USER_INPUT: SOURCE_SUPPORT_STATUS.NOT_APPLICABLE,
  AS_DICTIONARY_SPECIMEN: SOURCE_SUPPORT_STATUS.NOT_APPLICABLE,
  PCS_DERIVED_FROM_SPECIMEN: SOURCE_SUPPORT_STATUS.NOT_APPLICABLE,
});

/** Who did the checking. An automated check is not a person reading the paper. */
export const VERIFIED_BY = freeze({
  HUMAN: "HUMAN",
  AUTOMATED: "AUTOMATED",
});

/**
 * How far this build trusts a verification record.
 *
 * A document arriving with all seven CONFIRMED fields filled in is a claim
 * that somebody checked the source. It is not this build having checked it.
 * So the record keeps its original content and gains a trust status.
 *
 * This is deliberately NOT a sixth sourceSupportStatus: "does the source
 * support the result?" and "did we check the evidence ourselves?" are
 * different questions, and the last revision was about exactly that mistake.
 */
export const EVIDENCE_TRUST = freeze({
  IMPORTED_ATTESTATION: "IMPORTED_ATTESTATION",
  LOCALLY_REVERIFIED: "LOCALLY_REVERIFIED",
});

/**
 * The evidence CONFIRMED requires.
 *
 * Seven fields, and all seven are required, because CONFIRMED is the one
 * state that asserts somebody opened the paper. Without them the status is
 * a word.
 *
 * `verifiedByHuman` is derived, never passed: an automated check cannot set
 * it, whatever the caller would like.
 */
export function sourceVerification({
  documentId = null, locator = null, verificationMethod = null,
  verifiedExpression = null, verificationEvidence = null,
  verifiedBy = null, verifiedAt = null,
} = {}) {
  const missing = [];
  if (!documentId) missing.push("documentId");
  if (!locator || locator.kind !== "SOURCE_LOCATOR") missing.push("locator");
  if (typeof verificationMethod !== "string" || !verificationMethod.trim()) missing.push("verificationMethod");
  if (typeof verifiedExpression !== "string" || !verifiedExpression.trim()) missing.push("verifiedExpression");
  if (typeof verificationEvidence !== "string" || !verificationEvidence.trim()) missing.push("verificationEvidence");
  if (!Object.hasOwn(VERIFIED_BY, verifiedBy ?? "")) missing.push("verifiedBy");
  if (typeof verifiedAt !== "string" || !verifiedAt.trim()) missing.push("verifiedAt");
  if (missing.length > 0) {
    throw new TypeError(
      `CONFIRMED needs its evidence · missing ${missing.join(", ")} · `
      + "without it CONFIRMED is a word, not a check somebody can repeat",
    );
  }
  return freeze({
    kind: "SOURCE_VERIFICATION",
    documentId, locator, verificationMethod, verifiedExpression, verificationEvidence,
    verifiedBy, verifiedAt,
    // Derived. An automated check never makes this true.
    verifiedByHuman: verifiedBy === VERIFIED_BY.HUMAN,
    // Produced here, so this build did the checking it describes.
    evidenceTrust: EVIDENCE_TRUST.LOCALLY_REVERIFIED,
    // Whoever checked the source, Alvin has accepted nothing.
    localHumanAcceptance: "PENDING",
    // CONFIRMED says the source states this result. It says nothing about
    // whether the paper's mathematics has been proved by PCS.
    provesSourceMathematics: false,
  });
}

/**
 * The same record, marked as somebody else's attestation.
 *
 * The content is kept verbatim — including that a human did the original
 * check — but `verifiedByHuman` is no longer allowed to read as "a person
 * here accepted this". `attestedByHumanElsewhere` says whose claim it is,
 * and local human acceptance stays PENDING, because Alvin has not seen it.
 */
export function asImportedAttestation(v) {
  if (!v || v.kind !== "SOURCE_VERIFICATION") throw new TypeError("asImportedAttestation needs a verification record");
  return freeze({
    ...v,
    evidenceTrust: EVIDENCE_TRUST.IMPORTED_ATTESTATION,
    // The original record said a human checked it. That human was not here.
    attestedByHumanElsewhere: v.verifiedByHuman,
    verifiedByHuman: false,
    verifiedByThisBuild: false,
    importedVerification: true,
    localHumanAcceptance: "PENDING",
  });
}

/** Evidence that the source conflicts with what is claimed. Never produced by a mismatch. */
export function contradictionEvidence({ documentId = null, locator = null, sourceStates = null, claimStates = null, note = null } = {}) {
  const missing = [];
  if (!documentId) missing.push("documentId");
  if (!locator || locator.kind !== "SOURCE_LOCATOR") missing.push("locator");
  if (typeof sourceStates !== "string" || !sourceStates.trim()) missing.push("sourceStates");
  if (typeof claimStates !== "string" || !claimStates.trim()) missing.push("claimStates");
  if (missing.length > 0) {
    throw new TypeError(
      `CONTRADICTED needs concrete evidence · missing ${missing.join(", ")} · `
      + "a formula failing to match is NOT_CLAIMED, not a contradiction",
    );
  }
  return freeze({ kind: "CONTRADICTION_EVIDENCE", documentId, locator, sourceStates, claimStates, note });
}

/**
 * The derivation record.
 *
 * The identity guard is about evidence, not about whether the result looks
 * different. A legal rewrite may leave the expression unchanged — an
 * identity rewrite, a normalisation that returns the original, two steps
 * that cancel — so what is refused is a derivation with no history behind
 * it, not a derivation whose result happens to equal its input.
 *
 * And a result equal to its source never becomes AS_STATED_IN_SOURCE by
 * itself. That status needs a locator someone can open.
 */
export function derivation({
  sourceExpression = null, resultExpression = null, status = null,
  derivedBy = [], locator = null, multiplicity = SOURCE_MULTIPLICITY.SINGLE_SOURCE,
  supportStatus = null, verification = null, contradiction = null,
} = {}) {
  if (!Object.hasOwn(DERIVATION_STATUS, status)) {
    throw new TypeError(`a derivation must name its status · ${status} is not one of them`);
  }
  if (!Object.hasOwn(SOURCE_MULTIPLICITY, multiplicity)) {
    throw new TypeError(`unknown source multiplicity ${multiplicity}`);
  }
  if (typeof resultExpression !== "string" || resultExpression.trim() === "") {
    throw new TypeError("a derivation must say what the result expression is");
  }

  const derived = DERIVED_STATUSES.includes(status);

  if (derived && (!Array.isArray(derivedBy) || derivedBy.length === 0)) {
    throw new TypeError(
      `${status} with no transformation history is a label, not a derivation · `
      + "a result may equal its input, but a derivation must name the steps that produced it",
    );
  }
  if (!derived && Array.isArray(derivedBy) && derivedBy.length > 0) {
    throw new TypeError(`${status} is how the expression arrived, so it cannot carry a transformation history`);
  }
  if (status === DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE
      && (typeof sourceExpression !== "string" || sourceExpression.trim() === "")) {
    throw new TypeError(`${status} must say which source expression it came from`);
  }
  if (locator !== null && locator.kind !== "SOURCE_LOCATOR") {
    throw new TypeError("locator must be a source locator");
  }

  /*
   * The support status starts at this derivation status's default and is
   * only moved by evidence.
   *
   * A locator does NOT move it. A page or equation number is a place
   * somebody could look, not a record that somebody looked — so
   * AS_STATED_IN_SOURCE with a locator is still UNVERIFIED.
   */
  const dflt = DEFAULT_SUPPORT_STATUS[status];
  const support = supportStatus === null ? dflt : supportStatus;
  if (!Object.hasOwn(SOURCE_SUPPORT_STATUS, support)) {
    throw new TypeError(`unknown source support status ${support}`);
  }

  if (support === SOURCE_SUPPORT_STATUS.CONFIRMED) {
    if (status !== DERIVATION_STATUS.AS_STATED_IN_SOURCE) {
      throw new TypeError(
        `${status} cannot be CONFIRMED · only a result the source itself states can be, `
        + "and a PCS derivation is NOT_CLAIMED however well it checks out",
      );
    }
    if (!verification || verification.kind !== "SOURCE_VERIFICATION") {
      throw new TypeError(
        "CONFIRMED without a verification record is refused · "
        + "a locator is a place to look, not a record that somebody looked",
      );
    }
  }
  if (support === SOURCE_SUPPORT_STATUS.CONTRADICTED
      && (!contradiction || contradiction.kind !== "CONTRADICTION_EVIDENCE")) {
    throw new TypeError(
      "CONTRADICTED without concrete evidence is refused · "
      + "a formula failing to match is NOT_CLAIMED, not a contradiction",
    );
  }

  return freeze({
    kind: "DERIVATION", sourceExpression, resultExpression, status,
    derivedBy: freeze([...derivedBy]),
    locator,
    multiplicity,
    sourceSupportStatus: support,
    // Said plainly so a reader knows why it is not CONFIRMED.
    locatorMissing: status === DERIVATION_STATUS.AS_STATED_IN_SOURCE && locator === null,
    verification,
    contradiction,
    // CONFIRMED means the source states this. It does not mean PCS proved it.
    provesSourceMathematics: false,
    // A specimen gaining a derivation does not gain a paper.
    qualifiesAsSourceBound: false,
  });
}

/**
 * Export a document.
 *
 * The envelope is the shape GPT specified: `schema` and `schemaVersion` as
 * separate fields, `origin` as an object, and transformations, verification
 * and provenance as their own sections.
 *
 * JSON-safe throughout. A Gaussian integer travels as two integers, never
 * through a float and never as a string whose sign a reader could drop.
 */
export function exportDocument({
  expression = null, prov = null, diagram: diag = null, history = null,
  summary = null, conv = B0_CONVENTIONS, deriv = null, extensions = null,
} = {}) {
  if (typeof expression !== "string" || expression.trim() === "") {
    throw new TypeError("a document needs the expression as it was written");
  }
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError("a document needs the expression's provenance");
  if (!conv || conv.kind !== "CONVENTIONS") throw new TypeError("a document needs its mathematical conventions");
  if (deriv !== null && deriv.kind !== "DERIVATION") throw new TypeError("deriv must be a derivation record");
  if (deriv) {
    const allowed = STATUS_FOR_ORIGIN[prov.origin] || [];
    if (!allowed.includes(deriv.status)) {
      throw new TypeError(
        `${deriv.status} is not a status ${prov.origin} may carry · allowed: ${allowed.join(", ")}`,
      );
    }
    if (deriv.multiplicity === SOURCE_MULTIPLICITY.MULTI_SOURCE_UNSUPPORTED) {
      throw new TypeError(
        "MULTI_SOURCE_UNSUPPORTED is refused for formal exchange · "
        + "an incomplete document that looks valid is worse than no document · "
        + "the contract must be extended before a multi-source derivation can be exported",
      );
    }
  }

  const transformations = history ? history.steps.map((st) => freeze({
    index: st.index,
    ruleId: st.ruleId,
    operationStatus: st.attempt.operationStatus,
    verdict: st.attempt.verdict,
    reasonCode: st.attempt.reasonCode ?? null,
    failedPrecondition: st.attempt.failedPrecondition ?? null,
    evidence: st.attempt.evidence ?? null,
    before: st.attempt.before ? [...st.attempt.before] : null,
    after: st.attempt.after ? [...st.attempt.after] : null,
    // Position and preconditions, not only the phase: a rewrite is a claim
    // about where it applied and under what conditions.
    at: st.attempt.at ?? null,
    conditions: st.attempt.conditions ? [...st.attempt.conditions] : null,
    phaseFactor: st.attempt.phaseFactor ? phaseToJson(st.attempt.phaseFactor) : null,
    ruleProvenance: st.attempt.operationStatus === OPERATION_STATUS.ACCEPTED
      ? freeze({
        ruleId: st.ruleId,
        version: st.attempt.ruleVersion,
        source: ruleById(st.ruleId)?.source ?? null,
        verificationMethod: ruleById(st.ruleId)?.verificationMethod ?? null,
        knownLimitations: ruleById(st.ruleId)?.knownLimitations ?? null,
      })
      : null,
    derivedBy: st.prov ? [...(st.prov.derivedBy || [])] : null,
  })) : [];

  return freeze({
    schema: SCHEMA,
    schemaVersion: SCHEMA_VERSION,
    origin: freeze({ kind: prov.origin }),
    expression: freeze({ written: expression }),
    conventions: freeze({
      space: conv.space, basis: conv.basis, operators: conv.operators,
      yConvention: conv.yConvention, assumptions: freeze([...conv.assumptions]),
    }),
    diagram: diag ? freeze({
      id: diag.id,
      wellTyped: diag.wellTyped,
      errors: freeze(diag.errors.map((e) => freeze({ ...e }))),
      languageClaim: diag.languageClaim,
      isJaffeLiuChargedString: diag.isJaffeLiuChargedString,
      nodes: freeze(diag.nodes.map((n) => freeze({
        id: n.id, nodeKind: n.nodeKind, operator: n.operator,
        scalar: n.scalar ? phaseToJson(n.scalar) : null,
        ports: freeze(n.ports.map((pt) => freeze({ id: pt.id, direction: pt.direction, type: pt.type }))),
      }))),
      edges: freeze(diag.edges.map((e) => freeze({ id: e.id, from: freeze({ ...e.from }), to: freeze({ ...e.to }) }))),
    }) : null,
    transformations: freeze(transformations),
    history: history ? freeze({
      original: freeze([...history.original]),
      current: freeze([...history.current]),
      accumulatedPhase: phaseToJson(history.accumulatedPhase),
      rejectedCount: history.rejectedCount,
    }) : null,
    verification: summary ? freeze({
      relation: summary.relation,
      accepted: summary.accepted,
      rejected: summary.rejected,
      verifiedAgainstAlgebra: summary.verifiedAgainstAlgebra,
      // Whoever produced this document verified it. A reader has not.
      verifiedByThisBuild: true,
      isProvenEquivalence: false,
      isJaffeLiuVerified: false,
    }) : null,
    provenance: freeze({
      identity: freeze({ documentId: prov.documentId, entryId: prov.entryId }),
      derivedBy: freeze([...(prov.derivedBy || [])]),
      derivation: deriv ? freeze({
        sourceExpression: deriv.sourceExpression,
        resultExpression: deriv.resultExpression,
        status: deriv.status,
        derivedBy: freeze([...deriv.derivedBy]),
        locator: deriv.locator ? freeze({ ...deriv.locator }) : null,
        multiplicity: deriv.multiplicity,
        sourceSupportStatus: deriv.sourceSupportStatus,
        locatorMissing: deriv.locatorMissing,
        verification: deriv.verification ? freeze({ ...deriv.verification }) : null,
        contradiction: deriv.contradiction ? freeze({ ...deriv.contradiction }) : null,
      }) : null,
    }),
    extensions: extensions ? freeze({ ...extensions }) : null,
  });
}

/**
 * Import a document.
 *
 * Fail closed and atomic: on any error nothing is returned but the errors,
 * so a failed import cannot leave a partial node, a partial history or an
 * accepted transformation behind.
 *
 * Nothing is coerced. A string where a number belongs is an error, not
 * something to parse; an unknown origin is an error, not "probably the
 * user"; and a verification result from elsewhere is never promoted to
 * locally verified.
 */
export function importDocument(json) {
  const errors = [];
  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return freeze({ ok: false, document: null, errors: freeze([freeze({ code: IMPORT_ERROR.WRONG_TYPE, at: "(root)" })]) });
  }

  if (json.schema !== SCHEMA) {
    return freeze({
      ok: false, document: null,
      errors: freeze([freeze({ code: IMPORT_ERROR.UNKNOWN_SCHEMA, at: "schema",
        detail: `${String(json.schema)} · this build reads ${SCHEMA}` })]),
    });
  }
  if (!versionIsReadable(json.schemaVersion)) {
    return freeze({
      ok: false, document: null,
      errors: freeze([freeze({
        code: IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION, at: "schemaVersion",
        detail: `${String(json.schemaVersion)} · this build reads ${SCHEMA_VERSION} `
          + "· before 1.0.0 a minor bump may break, so it is refused rather than guessed",
      })]),
    });
  }

  const originKind = json.origin?.kind;
  if (typeof json.expression?.written !== "string" || json.expression.written.trim() === "") {
    errors.push(freeze({ code: IMPORT_ERROR.MISSING_REQUIRED_FIELD, at: "expression.written" }));
  }
  if (originKind === undefined || originKind === null) {
    errors.push(freeze({ code: IMPORT_ERROR.MISSING_REQUIRED_FIELD, at: "origin.kind" }));
  } else if (!Object.hasOwn(ORIGIN, originKind)) {
    errors.push(freeze({ code: IMPORT_ERROR.BAD_ORIGIN, at: "origin.kind", detail: String(originKind) }));
  }
  if (!json.conventions) {
    errors.push(freeze({ code: IMPORT_ERROR.MISSING_REQUIRED_FIELD, at: "conventions" }));
  }

  let conv = null;
  if (json.conventions) {
    try { conv = conventions(json.conventions); }
    catch (e) { errors.push(freeze({ code: IMPORT_ERROR.MISSING_CONVENTIONS, at: "conventions", detail: e.message })); }
  }

  let prov = null;
  if (originKind && Object.hasOwn(ORIGIN, originKind)) {
    try {
      prov = provenance({
        origin: originKind,
        documentId: json.provenance?.identity?.documentId ?? null,
        entryId: json.provenance?.identity?.entryId ?? null,
        derivedBy: json.provenance?.derivedBy ?? null,
      });
    } catch (e) {
      errors.push(freeze({ code: IMPORT_ERROR.FABRICATED_IDENTITY, at: "provenance.identity", detail: e.message }));
    }
  }

  for (const gone of REMOVED_FIELDS) {
    if (json.provenance?.derivation && Object.hasOwn(json.provenance.derivation, gone)) {
      errors.push(freeze({
        code: IMPORT_ERROR.REMOVED_FIELD_PRESENT, at: `provenance.derivation.${gone}`,
        detail: `${gone} was removed in 0.2.0 · ${MIGRATION_NOTES["0.1.x"]}`,
      }));
    }
  }

  let deriv = null;
  if (json.provenance?.derivation) {
    try {
      const dj = json.provenance.derivation;
      deriv = derivation({
        sourceExpression: dj.sourceExpression, resultExpression: dj.resultExpression,
        status: dj.status, derivedBy: dj.derivedBy || [],
        locator: dj.locator ? sourceLocator(dj.locator) : null,
        multiplicity: dj.multiplicity ?? SOURCE_MULTIPLICITY.SINGLE_SOURCE,
        supportStatus: dj.sourceSupportStatus ?? null,
        verification: dj.verification
          ? asImportedAttestation(sourceVerification({
            ...dj.verification,
            locator: dj.verification.locator ? sourceLocator(dj.verification.locator) : null,
          }))
          : null,
        contradiction: dj.contradiction
          ? contradictionEvidence({ ...dj.contradiction, locator: dj.contradiction.locator ? sourceLocator(dj.contradiction.locator) : null })
          : null,
      });
      const allowed = STATUS_FOR_ORIGIN[originKind] || [];
      if (!allowed.includes(deriv.status)) {
        errors.push(freeze({
          code: IMPORT_ERROR.BAD_DERIVATION_STATUS, at: "provenance.derivation.status",
          detail: `${deriv.status} is not a status ${originKind} may carry`,
        }));
      }
    }
    catch (e) {
      /*
       * Classify by what actually failed. A CONFIRMED whose evidence is
       * missing is a failure of the source-support evidence, not of the
       * derivation identity, and naming it BAD_DERIVATION_STATUS points a
       * reader at the wrong field.
       */
      const code = /CONFIRMED/.test(e.message)
        ? IMPORT_ERROR.CONFIRMED_WITHOUT_EVIDENCE
        : /CONTRADICTED/.test(e.message)
          ? IMPORT_ERROR.CONTRADICTED_WITHOUT_EVIDENCE
          : IMPORT_ERROR.BAD_DERIVATION_STATUS;
      const at = code === IMPORT_ERROR.BAD_DERIVATION_STATUS
        ? "provenance.derivation"
        : "provenance.derivation.sourceSupportStatus";
      errors.push(freeze({ code, at, detail: e.message }));
    }
  }

  let history = null;
  if (json.history) {
    const phase = phaseFromJson(json.history.accumulatedPhase, errors, "history.accumulatedPhase");
    if (!Number.isInteger(json.history.rejectedCount)) {
      errors.push(freeze({ code: IMPORT_ERROR.WRONG_TYPE, at: "history.rejectedCount", detail: typeof json.history.rejectedCount }));
    }
    history = freeze({
      original: freeze([...(json.history.original || [])]),
      current: freeze([...(json.history.current || [])]),
      accumulatedPhase: phase,
      rejectedCount: json.history.rejectedCount,
    });
  }

  for (const st of json.transformations || []) {
    if (st.operationStatus === OPERATION_STATUS.ACCEPTED && !ruleById(st.ruleId)) {
      errors.push(freeze({ code: IMPORT_ERROR.UNKNOWN_RULE_REFERENCE, at: `transformations[${st.index}]`, detail: st.ruleId }));
    }
    if (st.phaseFactor) phaseFromJson(st.phaseFactor, errors, `transformations[${st.index}].phaseFactor`);
  }

  // Atomic: any error at all and nothing comes back but the errors.
  if (errors.length > 0) return freeze({ ok: false, document: null, errors: freeze(errors) });

  return freeze({
    ok: true,
    errors: freeze([]),
    document: freeze({
      schema: json.schema,
      schemaVersion: json.schemaVersion,
      expression: json.expression.written,
      prov,
      conventions: conv,
      derivation: deriv,
      diagram: json.diagram ? freeze({ ...json.diagram }) : null,
      transformations: freeze((json.transformations || []).map((st) => freeze({ ...st }))),
      history,
      verification: json.verification ? freeze({
        ...json.verification,
        // No evidence promotion: whoever produced this verified it; this
        // build has not re-run anything.
        verifiedByThisBuild: false,
        importedVerification: true,
      }) : null,
      extensions: json.extensions ? freeze({ ...json.extensions }) : null,
    }),
  });
}

/* ------------------------------------------------------------------ *
 * Canonical representation
 * ------------------------------------------------------------------ */

/**
 * A deterministic text for a document.
 *
 * Object key order in JSON is not meaningful, and must never be the basis of
 * a mathematical comparison. So comparison goes through this: keys sorted,
 * arrays left in their own order because operator order IS meaningful, and
 * absent values written as null rather than omitted.
 */
export function canonicalText(doc) {
  const walk = (v) => {
    if (v === null || v === undefined) return null;
    if (Array.isArray(v)) return v.map(walk);
    if (typeof v === "object") {
      const out = {};
      for (const k of Object.keys(v).sort()) out[k] = walk(v[k]);
      return out;
    }
    return v;
  };
  return JSON.stringify(walk(doc));
}

/**
 * export → import → export must come back to the same canonical text.
 *
 * Returns the comparison rather than a boolean, so a failure can say where.
 */
export function roundTripIsConsistent(doc) {
  const back = importDocument(JSON.parse(JSON.stringify(doc)));
  if (!back.ok) return freeze({ consistent: false, reason: "IMPORT_FAILED", errors: back.errors });
  const again = exportDocument({
    expression: back.document.expression,
    prov: back.document.prov,
    conv: back.document.conventions,
    deriv: back.document.derivation,
    history: back.document.history
      ? { steps: [], original: back.document.history.original, current: back.document.history.current,
        accumulatedPhase: back.document.history.accumulatedPhase, rejectedCount: back.document.history.rejectedCount }
      : null,
    extensions: back.document.extensions,
  });
  const a = canonicalText({ ...doc, transformations: null, verification: null, diagram: null });
  const b = canonicalText({ ...again, transformations: null, verification: null, diagram: null });
  return freeze({ consistent: a === b, reason: a === b ? null : "CANONICAL_TEXT_DIFFERS", a, b });
}

/** JSON text, for a file or a clipboard. */
export const toJsonText = (doc) => JSON.stringify(doc, null, 2);
export const fromJsonText = (text) => importDocument(JSON.parse(text));

/** What a document is allowed to be called, printed with its own numbers. */
export function documentScope(doc) {
  const phaseJson = doc?.history?.accumulatedPhase ?? null;
  const phase = phaseJson && typeof phaseJson === "object" && "re" in phaseJson
    ? gaussian(phaseJson.re, phaseJson.im) : (phaseJson || C1);
  const origin = doc?.origin?.kind ?? doc?.prov?.origin ?? "?";
  const status = doc?.provenance?.derivation?.status ?? doc?.derivation?.status ?? null;
  return freeze({
    kind: "MPLI_DOCUMENT_SCOPE",
    schema: doc?.schema ?? null,
    schemaVersion: doc?.schemaVersion ?? null,
    origin,
    derivationStatus: status,
    accumulatedPhase: cText(phase),
    line: `${doc?.schema ?? "?"}/${doc?.schemaVersion ?? "?"} · ${origin}`
      + `${status ? ` · ${status}` : ""} · phase ${cText(phase)} · `
      + "a document that imports cleanly is a document, not a verified mathematical result",
  });
}
