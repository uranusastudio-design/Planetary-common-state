/**
 * pcs-semantic-admission.js — the one representation-admission envelope that every path must
 * converge on before rendering (Phase 3A.2 §9–§14).
 *
 * PHASE 3A.2: SHADOW. No renderer reads an envelope. The envelopes exist so the future boundary can
 * see every path with its provenance intact; nothing here admits anything for real.
 *
 *   PATH A  SOURCE_TEXT    paper / document → claims → referents → sense → binding → candidate
 *   PATH B  DECLARED_DATA  dataset / schema / contract / application data → declared type → provenance → candidate
 *   PATH C  PCS_INTERNAL   a representation PCS itself chooses to draw (UI emblems, authored demos) → purpose → candidate
 *
 * The paths establish authority differently and are never converted into one another:
 *   - only PATH A carries a semantic identity claim, and only from the semantic gate;
 *   - PATH B carries a declaration; a declaration is never turned into a semantic sense;
 *   - PATH C carries a purpose; it never claims to be about a source.
 * Missing information stays missing: a field the source did not declare is null and is listed in
 * `missing`; it is never inferred to complete the record.
 *
 * Three source classes are enough. A fourth was considered for remote live feeds (Earth layers from the
 * backend) and rejected: a live feed is declared data whose epoch is the retrieval time.
 */

import { IDENTITY_STATUS, REPRESENTATION_STATUS, BUILDABILITY, deepFreeze } from "./pcs-semantic-schema.js";

export const ADMISSION_VERSION = "pcs-admission-envelope-v1";

export const SOURCE_CLASS = Object.freeze({
  SOURCE_TEXT: "SOURCE_TEXT",
  DECLARED_DATA: "DECLARED_DATA",
  PCS_INTERNAL: "PCS_INTERNAL",
});

export const ADMISSION_PATH = Object.freeze({
  A: "PATH_A_SOURCE_TEXT",
  B: "PATH_B_DECLARED_DATA",
  C: "PATH_C_PCS_INTERNAL",
});

export const ADMISSION_STATUS = Object.freeze({
  SHADOW_CANDIDATE: "SHADOW_CANDIDATE",       // would be offered to the future boundary; not admitted
  SHADOW_NOT_ADMITTED: "SHADOW_NOT_ADMITTED", // the path itself refuses it
});

export const AUTHORITY_BASIS = Object.freeze({
  SEMANTIC_IDENTITY: "SEMANTIC_IDENTITY",             // PATH A, identity binding
  SEMANTIC_REPRESENTATION: "SEMANTIC_REPRESENTATION", // PATH A, registered representation rule
  DECLARATION: "DECLARATION",                         // PATH B
  PCS_REPRESENTATION: "PCS_REPRESENTATION",           // PATH C
});

/** The declared-data record fields (§10). None is required except the source; missing ones stay null. */
export const DECLARED_FIELDS = Object.freeze(["schema", "quantity", "frame", "epoch", "provenance", "purpose"]);

/** Keys that would smuggle a semantic identity into a declaration. */
const IDENTITY_KEYS = ["semantic_sense", "sense", "identity", "identity_claim", "semantic"];

const present = (v) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0) && v !== "";

function envelope(fields) {
  return deepFreeze({
    envelope_version: ADMISSION_VERSION,
    mode: "SHADOW",
    canonical: false,
    authority: "NONE (shadow): the envelope records how a path would establish authority; nothing is admitted",
    ...fields,
  });
}

/**
 * A PATH B record: exactly what the declaration says, nothing more. Throws if the record tries to carry
 * a semantic identity — a declaration is not a source-text claim.
 */
export function declaredDataRecord(input) {
  const r = input || {};
  if ((r.source_class ?? SOURCE_CLASS.DECLARED_DATA) !== SOURCE_CLASS.DECLARED_DATA) throw new TypeError(`a declared-data record cannot have source class ${r.source_class}`);
  const smuggled = IDENTITY_KEYS.filter((k) => k in r);
  if (smuggled.length) throw new TypeError(`a declaration cannot carry a semantic identity (${smuggled.join(", ")})`);
  if (!present(r.source_id)) throw new TypeError("a declared-data record needs its source_id");
  const record = {
    source_class: SOURCE_CLASS.DECLARED_DATA,
    source_id: r.source_id,
    declared_by: r.declared_by ?? null,
    schema: r.schema ?? null,
    declared_representation: r.declared_representation ?? null,
    quantity: r.quantity ?? null,
    frame: r.frame ?? null,
    epoch: r.epoch ?? null,
    provenance: r.provenance ?? null,
    purpose: r.purpose ?? null,
    observation_depth: r.observation_depth ?? "RECORD",
    notes: r.notes ?? null,
  };
  return deepFreeze({ ...record, missing: DECLARED_FIELDS.filter((k) => !present(record[k])) });
}

/** A PATH C record: a representation PCS draws for its own purpose. It never names a source identity. */
export function internalRecord(input) {
  const r = input || {};
  if ((r.source_class ?? SOURCE_CLASS.PCS_INTERNAL) !== SOURCE_CLASS.PCS_INTERNAL) throw new TypeError(`a PCS-internal record cannot have source class ${r.source_class}`);
  const smuggled = IDENTITY_KEYS.filter((k) => k in r);
  if (smuggled.length) throw new TypeError(`a PCS-internal representation cannot carry a semantic identity (${smuggled.join(", ")})`);
  if (!present(r.source_id)) throw new TypeError("a PCS-internal record needs its source_id");
  return deepFreeze({
    source_class: SOURCE_CLASS.PCS_INTERNAL,
    source_id: r.source_id,
    representation: r.representation ?? null,
    purpose: r.purpose ?? null,
    driven_by: r.driven_by ?? null,
    provenance: r.provenance ?? null,
    missing: ["representation", "purpose", "provenance"].filter((k) => !present(r[k])),
  });
}

/** PATH A: one semantic-gate decision. The envelope's identity claim is the gate's, verbatim. */
export function envelopeFromDecision(decision, { source_id = null } = {}) {
  const d = decision;
  const identity = d.identity.status === IDENTITY_STATUS.DIRECT_BIND;
  const represented = d.representation.status === REPRESENTATION_STATUS.REPRESENTATION_BIND;
  const buildable = d.buildability.status === BUILDABILITY.BUILDABLE;
  const reasons = [...d.identity.reasons, ...(d.representation.reasons || []), ...d.buildability.reasons];
  const provenance = d.mentions.map((m) => ({ term: m.term, start: m.start, end: m.end, via: m.via }));
  return envelope({
    path: ADMISSION_PATH.A,
    source_class: SOURCE_CLASS.SOURCE_TEXT,
    source_id: source_id ?? d.referent_id,
    representation: {
      type: identity ? "PRIMITIVE_IDENTITY" : represented ? "PRIMITIVE_REPRESENTATION" : null,
      primitive: d.primitive_authorization?.primitive ?? null,
    },
    authority_basis: identity ? AUTHORITY_BASIS.SEMANTIC_IDENTITY : represented ? AUTHORITY_BASIS.SEMANTIC_REPRESENTATION : null,
    identity_claim: { referent_id: d.referent_id, semantic_status: d.semantic.status, sense: d.semantic.sense, identity: d.identity.status },
    declaration: null,
    purpose: null,
    provenance,
    admission_status: (identity || represented) && buildable ? ADMISSION_STATUS.SHADOW_CANDIDATE : ADMISSION_STATUS.SHADOW_NOT_ADMITTED,
    reasons: [...new Set(reasons)],
    missing: [],
  });
}

/** PATH B: a declared-data record. No identity claim; the semantic status is NOT_APPLICABLE. */
export function envelopeFromDeclared(input) {
  const r = input && input.source_class && "missing" in input ? input : declaredDataRecord(input);
  const reasons = [];
  if (!present(r.provenance)) reasons.push("MISSING_PROVENANCE");
  if (!present(r.declared_representation)) reasons.push("MISSING_DECLARED_REPRESENTATION");
  return envelope({
    path: ADMISSION_PATH.B,
    source_class: SOURCE_CLASS.DECLARED_DATA,
    source_id: r.source_id,
    representation: { type: r.declared_representation, primitive: null },
    authority_basis: AUTHORITY_BASIS.DECLARATION,
    identity_claim: null,
    semantic_status: "NOT_APPLICABLE",
    declaration: { declared_by: r.declared_by, schema: r.schema, quantity: r.quantity, frame: r.frame, epoch: r.epoch, observation_depth: r.observation_depth },
    purpose: r.purpose,
    provenance: r.provenance ?? [],
    admission_status: reasons.length ? ADMISSION_STATUS.SHADOW_NOT_ADMITTED : ADMISSION_STATUS.SHADOW_CANDIDATE,
    reasons,
    missing: r.missing,
  });
}

/** PATH C: a PCS-internal representation. No identity claim, no source claim; authority is PCS's own purpose. */
export function envelopeFromInternal(input) {
  const r = input && "missing" in input && input.source_class === SOURCE_CLASS.PCS_INTERNAL ? input : internalRecord(input);
  const reasons = [];
  if (!present(r.purpose)) reasons.push("MISSING_PURPOSE");
  if (!present(r.provenance)) reasons.push("MISSING_PROVENANCE");
  return envelope({
    path: ADMISSION_PATH.C,
    source_class: SOURCE_CLASS.PCS_INTERNAL,
    source_id: r.source_id,
    representation: { type: r.representation, primitive: null },
    authority_basis: AUTHORITY_BASIS.PCS_REPRESENTATION,
    identity_claim: null,
    semantic_status: "NOT_APPLICABLE",
    declaration: null,
    purpose: r.purpose,
    driven_by: r.driven_by,
    provenance: r.provenance ?? [],
    admission_status: reasons.length ? ADMISSION_STATUS.SHADOW_NOT_ADMITTED : ADMISSION_STATUS.SHADOW_CANDIDATE,
    reasons,
    missing: r.missing,
  });
}

/** The keys every envelope has, whichever path made it: the convergence contract. */
export const ENVELOPE_KEYS = Object.freeze(["envelope_version", "mode", "canonical", "authority", "path", "source_class", "source_id",
  "representation", "authority_basis", "identity_claim", "declaration", "purpose", "provenance", "admission_status", "reasons", "missing"]);
