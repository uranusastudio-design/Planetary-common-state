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

import { gaussian, cText, C1 } from "./pcs-mpli-algebra.js";
import { provenance, ORIGIN } from "./pcs-mpli-diagram.js";
import { OPERATION_STATUS, TRANSFORMATION_VERDICT, ruleById } from "./pcs-mpli-rules.js";

const freeze = Object.freeze;

/** The one version this build writes, and the set it can read. */
export const SCHEMA_VERSION = "mpli-exchange/1.0";
export const READABLE_SCHEMA_VERSIONS = freeze([SCHEMA_VERSION]);

export const MPLI_CONTRACT_SPEC = freeze({
  id: "MPLI",
  stage: "B0",
  name: "INTEGRATION_CONTRACT",
  version: "0.1-PROPOSED",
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
  UNSUPPORTED_SCHEMA_VERSION: "UNSUPPORTED_SCHEMA_VERSION",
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
 * Export a document.
 *
 * JSON-safe throughout: a reader with no PCS code must be able to parse it,
 * and the phase travels as two integers rather than as a string like "-1",
 * which a careless reader could lose the sign from.
 */
export function exportDocument({
  expression = null, prov = null, diagram: diag = null, history = null,
  summary = null, conv = B0_CONVENTIONS, extensions = null,
} = {}) {
  if (typeof expression !== "string" || expression.trim() === "") {
    throw new TypeError("a document needs the expression as it was written");
  }
  if (!prov || prov.kind !== "PROVENANCE") throw new TypeError("a document needs the expression's provenance");
  if (!conv || conv.kind !== "CONVENTIONS") throw new TypeError("a document needs its mathematical conventions");

  const steps = history ? history.steps.map((s) => freeze({
    index: s.index,
    ruleId: s.ruleId,
    operationStatus: s.attempt.operationStatus,
    verdict: s.attempt.verdict,
    // Present on a rejection, null otherwise. Never merged into verdict.
    reasonCode: s.attempt.reasonCode ?? null,
    failedPrecondition: s.attempt.failedPrecondition ?? null,
    evidence: s.attempt.evidence ?? null,
    before: s.attempt.before ? [...s.attempt.before] : null,
    after: s.attempt.after ? [...s.attempt.after] : null,
    phaseFactor: s.attempt.phaseFactor ? phaseToJson(s.attempt.phaseFactor) : null,
    ruleProvenance: s.attempt.operationStatus === OPERATION_STATUS.ACCEPTED
      ? freeze({
        ruleId: s.ruleId,
        version: s.attempt.ruleVersion,
        source: ruleById(s.ruleId)?.source ?? null,
        verificationMethod: ruleById(s.ruleId)?.verificationMethod ?? null,
        knownLimitations: ruleById(s.ruleId)?.knownLimitations ?? null,
      })
      : null,
    derivedBy: s.prov ? [...(s.prov.derivedBy || [])] : null,
  })) : [];

  return freeze({
    schemaVersion: SCHEMA_VERSION,
    expression,
    origin: prov.origin,
    identity: freeze({ documentId: prov.documentId, entryId: prov.entryId }),
    derivedBy: freeze([...(prov.derivedBy || [])]),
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
        id: n.id, nodeKind: n.nodeKind, operator: n.operator, scalar: n.scalar ? phaseToJson(n.scalar) : null,
        ports: freeze(n.ports.map((p) => freeze({ id: p.id, direction: p.direction, type: p.type }))),
      }))),
      edges: freeze(diag.edges.map((e) => freeze({ id: e.id, from: freeze({ ...e.from }), to: freeze({ ...e.to }) }))),
    }) : null,
    history: history ? freeze({
      original: freeze([...history.original]),
      current: freeze([...history.current]),
      accumulatedPhase: phaseToJson(history.accumulatedPhase),
      rejectedCount: history.rejectedCount,
      steps: freeze(steps),
    }) : null,
    verificationResult: summary ? freeze({
      relation: summary.relation,
      accepted: summary.accepted,
      rejected: summary.rejected,
      verifiedAgainstAlgebra: summary.verifiedAgainstAlgebra,
      // Said on every document, because this is the line the whole tool turns on.
      isProvenEquivalence: false,
      isJaffeLiuVerified: false,
    }) : null,
    // Anything a future version adds travels here untouched, so a round trip
    // through this build does not silently delete a field it did not know.
    extensions: extensions ? freeze({ ...extensions }) : null,
  });
}

/**
 * Import a document.
 *
 * Returns `{ ok, document, errors }`. Nothing is repaired: a missing
 * convention, a fabricated identity or an unknown version is an error, not
 * something to work around, because an importer that fills in a gap is
 * inventing part of someone else's claim.
 */
export function importDocument(json) {
  const errors = [];
  if (!json || typeof json !== "object") {
    return freeze({ ok: false, document: null, errors: freeze([freeze({ code: IMPORT_ERROR.MISSING_REQUIRED_FIELD, at: "(root)" })]) });
  }

  if (!READABLE_SCHEMA_VERSIONS.includes(json.schemaVersion)) {
    // Refused outright. A later version may mean the same field differently,
    // and reading it anyway is a guess wearing a verdict's clothes.
    return freeze({
      ok: false, document: null,
      errors: freeze([freeze({
        code: IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION,
        at: "schemaVersion",
        detail: `${json.schemaVersion} · this build reads ${READABLE_SCHEMA_VERSIONS.join(", ")}`,
      })]),
    });
  }

  for (const field of ["expression", "origin", "conventions"]) {
    if (json[field] === undefined || json[field] === null) {
      errors.push(freeze({ code: IMPORT_ERROR.MISSING_REQUIRED_FIELD, at: field }));
    }
  }
  if (json.origin !== undefined && json.origin !== null && !Object.hasOwn(ORIGIN, json.origin)) {
    errors.push(freeze({ code: IMPORT_ERROR.BAD_ORIGIN, at: "origin", detail: String(json.origin) }));
  }

  let conv = null;
  if (json.conventions) {
    try { conv = conventions(json.conventions); }
    catch (e) { errors.push(freeze({ code: IMPORT_ERROR.MISSING_CONVENTIONS, at: "conventions", detail: e.message })); }
  }

  // Identity goes back through the same guard that built it, so a document
  // claiming a documentId for a user expression is refused on the way in as
  // well as on the way out.
  let prov = null;
  if (json.origin && Object.hasOwn(ORIGIN, json.origin)) {
    try {
      prov = provenance({
        origin: json.origin,
        documentId: json.identity?.documentId ?? null,
        entryId: json.identity?.entryId ?? null,
        derivedBy: json.derivedBy ?? null,
      });
    } catch (e) {
      errors.push(freeze({ code: IMPORT_ERROR.FABRICATED_IDENTITY, at: "identity", detail: e.message }));
    }
  }

  let history = null;
  if (json.history) {
    const phase = phaseFromJson(json.history.accumulatedPhase, errors, "history.accumulatedPhase");
    for (const s of json.history.steps || []) {
      if (s.operationStatus === OPERATION_STATUS.ACCEPTED && !ruleById(s.ruleId)) {
        errors.push(freeze({ code: IMPORT_ERROR.UNKNOWN_RULE_REFERENCE, at: `history.steps[${s.index}]`, detail: s.ruleId }));
      }
      if (s.phaseFactor) phaseFromJson(s.phaseFactor, errors, `history.steps[${s.index}].phaseFactor`);
    }
    history = freeze({
      original: freeze([...(json.history.original || [])]),
      current: freeze([...(json.history.current || [])]),
      accumulatedPhase: phase,
      rejectedCount: json.history.rejectedCount ?? 0,
      steps: freeze((json.history.steps || []).map((s) => freeze({ ...s }))),
    });
  }

  if (errors.length > 0) return freeze({ ok: false, document: null, errors: freeze(errors) });

  return freeze({
    ok: true,
    errors: freeze([]),
    document: freeze({
      schemaVersion: json.schemaVersion,
      expression: json.expression,
      prov,
      conventions: conv,
      diagram: json.diagram ? freeze({ ...json.diagram }) : null,
      history,
      verificationResult: json.verificationResult ? freeze({ ...json.verificationResult }) : null,
      extensions: json.extensions ? freeze({ ...json.extensions }) : null,
    }),
  });
}

/** JSON text, for a file or a clipboard. */
export const toJsonText = (doc) => JSON.stringify(doc, null, 2);
export const fromJsonText = (text) => importDocument(JSON.parse(text));

/** What a document is allowed to be called, printed with its own numbers. */
export function documentScope(doc) {
  const phase = doc?.history?.accumulatedPhase ?? C1;
  return freeze({
    kind: "MPLI_DOCUMENT_SCOPE",
    schemaVersion: doc?.schemaVersion ?? null,
    origin: doc?.origin ?? doc?.prov?.origin ?? null,
    accumulatedPhase: cText(phase),
    line: `${doc?.origin ?? doc?.prov?.origin ?? "?"} · phase ${cText(phase)} · `
      + "a document that imports cleanly is a document, not a verified mathematical result",
  });
}
