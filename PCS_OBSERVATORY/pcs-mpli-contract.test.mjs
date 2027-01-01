import { test } from "node:test";
import assert from "node:assert/strict";

import { cText, evaluate, mEq, mScale, PAULI, mMul, product, op } from "./pcs-mpli-algebra.js";
import { provenance, node, edge, diagram, ORIGIN, NODE_KIND } from "./pcs-mpli-diagram.js";
import {
  startHistory, step, historySummary, OPERATION_STATUS, TRANSFORMATION_VERDICT,
} from "./pcs-mpli-rules.js";
import {
  SCHEMA, SCHEMA_VERSION, READABLE_SCHEMA_VERSIONS, MPLI_CONTRACT_SPEC, IMPORT_ERROR,
  parseSemver, versionIsReadable, conventions, B0_CONVENTIONS,
  DERIVATION_STATUS, SOURCE_MULTIPLICITY, STATUS_FOR_ORIGIN, derivation, sourceLocator,
  SOURCE_SUPPORT_STATUS, DEFAULT_SUPPORT_STATUS, VERIFIED_BY, sourceVerification,
  contradictionEvidence, MIGRATION_NOTES, REMOVED_FIELDS,
  EVIDENCE_TRUST, asImportedAttestation,
  exportDocument, importDocument, toJsonText, fromJsonText,
  canonicalText, roundTripIsConsistent, documentScope,
} from "./pcs-mpli-contract.js";

const userProv = () => provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
const opNode = (id, operator) => node({
  id, nodeKind: NODE_KIND.OPERATOR, operator, prov: userProv(),
  ports: [{ id: "in", direction: "IN" }, { id: "out", direction: "OUT" }],
});

function sampleHistory(prov = userProv()) {
  let h = startHistory({ word: ["Z", "X"], prov });
  h = step(h, "PAULI.ZX_TO_XZ");
  h = step(h, "JAFFE_LIU.BRAID_1STRING");
  return h;
}
const sampleDoc = (prov = userProv()) => {
  const h = sampleHistory(prov);
  return exportDocument({ expression: "ZX", prov, history: h, summary: historySummary(h) });
};

/* ---------------- schema identity ---------------- */

test("schema and version are separate fields, and the version is SemVer", () => {
  assert.equal(SCHEMA, "pcs.mpli.exchange");
  assert.equal(SCHEMA_VERSION, "0.2.0");
  assert.deepEqual(parseSemver("0.1.0"), { major: 0, minor: 1, patch: 0 });
  assert.equal(parseSemver("0.1"), null);
  assert.equal(parseSemver("mpli-exchange/1.0"), null);
  assert.equal(MPLI_CONTRACT_SPEC.schema, SCHEMA);
});

test("before 1.0.0 a minor bump is treated as breaking and refused", () => {
  assert.equal(versionIsReadable("0.2.0"), true);
  assert.equal(versionIsReadable("0.2.9"), true, "a patch is readable");
  assert.equal(versionIsReadable("0.1.0"), false, "the version this replaced is refused");
  assert.equal(versionIsReadable("0.3.0"), false, "a pre-1.0 minor bump may break");
  assert.equal(versionIsReadable("1.0.0"), false);
  assert.equal(versionIsReadable("garbage"), false);
});

test("0.1.x is refused and the migration note says why there is no migration", () => {
  const back = importDocument({ ...sampleDoc(), schemaVersion: "0.1.0" });
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION);
  assert.match(MIGRATION_NOTES["0.1.x"], /no rule can recover which was meant/);
});

test("a document still carrying the removed field is refused, not silently ignored", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "XZ",
      status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ"],
    }),
  });
  const old = {
    ...doc,
    provenance: { ...doc.provenance, derivation: { ...doc.provenance.derivation, sourceSupportsResult: null } },
  };
  const back = importDocument(old);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.REMOVED_FIELD_PRESENT));
  assert.deepEqual([...REMOVED_FIELDS], ["sourceSupportsResult"]);
});

test("the document declares both fields", () => {
  const doc = sampleDoc();
  assert.equal(doc.schema, SCHEMA);
  assert.equal(doc.schemaVersion, SCHEMA_VERSION);
  assert.deepEqual(doc.origin, { kind: ORIGIN.USER_PROVIDED_EXPRESSION });
  assert.equal(doc.expression.written, "ZX");
});

/* ---------------- version isolation · fail closed ---------------- */

test("an unknown schema is refused, not read", () => {
  const back = importDocument({ ...sampleDoc(), schema: "something.else" });
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.UNKNOWN_SCHEMA);
  assert.equal(back.document, null);
});

test("an unsupported version is refused with the reason, not guessed", () => {
  const back = importDocument({ ...sampleDoc(), schemaVersion: "0.3.0" });
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION);
  assert.match(back.errors[0].detail, /refused rather than guessed/);
});

test("a non-object payload is refused on type, not coerced", () => {
  for (const bad of [null, "a string", 7, []]) {
    const back = importDocument(bad);
    assert.equal(back.ok, false);
    assert.equal(back.document, null);
  }
});

/* ---------------- no silent coercion ---------------- */

test("a numeric field arriving as a string is an error, not parsed", () => {
  const doc = sampleDoc();
  const back = importDocument({ ...doc, history: { ...doc.history, rejectedCount: "1" } });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.WRONG_TYPE && e.at === "history.rejectedCount"));
});

test("an unknown origin is not turned into a user expression", () => {
  const back = importDocument({ ...sampleDoc(), origin: { kind: "SOMETHING_ELSE" } });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_ORIGIN));
  assert.equal(back.document, null);
});

test("a non-integer phase is refused rather than rounded", () => {
  const doc = sampleDoc();
  const back = importDocument({ ...doc, history: { ...doc.history, accumulatedPhase: { re: 0.5, im: 0 } } });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_PHASE));
});

/* ---------------- atomic rejection ---------------- */

test("a failed import leaves nothing behind at all", () => {
  const doc = sampleDoc();
  const back = importDocument({
    ...doc,
    origin: { kind: "SOMETHING_ELSE" },
    history: { ...doc.history, rejectedCount: "1" },
  });
  assert.equal(back.ok, false);
  assert.equal(back.document, null);
  assert.ok(back.errors.length >= 2, "every error is reported, not just the first");
});

/* ---------------- identity preservation ---------------- */

test("the round trip keeps each origin and its identity exactly", () => {
  const cases = [
    userProv(),
    provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" }),
    provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" }),
  ];
  for (const p of cases) {
    const back = fromJsonText(toJsonText(sampleDoc(p)));
    assert.equal(back.ok, true, JSON.stringify(back.errors));
    assert.equal(back.document.prov.origin, p.origin);
    assert.equal(back.document.prov.documentId, p.documentId);
    assert.equal(back.document.prov.entryId, p.entryId);
  }
});

test("a document claiming a documentId for a user expression is refused on import", () => {
  const doc = sampleDoc();
  const back = importDocument({
    ...doc, provenance: { ...doc.provenance, identity: { documentId: "paper-1", entryId: null } },
  });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.FABRICATED_IDENTITY));
});

test("a document promoting a specimen into a source is refused on import", () => {
  const doc = sampleDoc();
  const back = importDocument({
    ...doc,
    origin: { kind: ORIGIN.DICTIONARY_SPECIMEN },
    provenance: { ...doc.provenance, identity: { documentId: "paper-1", entryId: "3D.PRIMITIVE.SPHERE" } },
  });
  assert.equal(back.ok, false);
  assert.match(back.errors.find((e) => e.code === IMPORT_ERROR.FABRICATED_IDENTITY).detail,
    /must not be promoted into one/);
});

/* ---------------- derivation ---------------- */

test("six statuses, two per origin, and nothing crosses", () => {
  assert.equal(Object.keys(DERIVATION_STATUS).length, 6);
  for (const [origin, allowed] of Object.entries(STATUS_FOR_ORIGIN)) {
    assert.equal(allowed.length, 2, origin);
  }
  assert.deepEqual([...STATUS_FOR_ORIGIN[ORIGIN.DICTIONARY_SPECIMEN]],
    [DERIVATION_STATUS.AS_DICTIONARY_SPECIMEN, DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN]);
});

test("source multiplicity is its own field, not a derivation status", () => {
  assert.deepEqual(Object.keys(SOURCE_MULTIPLICITY).sort(), ["MULTI_SOURCE_UNSUPPORTED", "SINGLE_SOURCE"]);
  assert.equal(Object.hasOwn(DERIVATION_STATUS, "MULTI_SOURCE_NEEDS_EXTENSION"), false);
  assert.equal(Object.hasOwn(DERIVATION_STATUS, "MULTI_SOURCE_UNSUPPORTED"), false);
});

test("a multi-source derivation is refused for exchange, not flattened", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const deriv = derivation({
    sourceExpression: "A", resultExpression: "C",
    status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.XX_TO_I"],
    multiplicity: SOURCE_MULTIPLICITY.MULTI_SOURCE_UNSUPPORTED,
  });
  assert.throws(
    () => exportDocument({ expression: "A", prov, deriv }),
    /worse than no document/,
  );
});

test("a derived status with no transformation history is refused as a label", () => {
  assert.throws(
    () => derivation({ sourceExpression: "A", resultExpression: "B", status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE }),
    /is a label, not a derivation/,
  );
});

test("a legal derivation whose result equals its input is allowed when the history is there", () => {
  // Two cancelling swaps: the expression comes back, and that is a real
  // derivation, not a false one.
  const d = derivation({
    sourceExpression: "ZXZX", resultExpression: "ZXZX",
    status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE,
    derivedBy: ["PAULI.ZX_TO_XZ", "PAULI.ZX_TO_XZ"],
  });
  assert.equal(d.sourceExpression, d.resultExpression);
  assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.NOT_CLAIMED);
});

test("an arrival status cannot carry a transformation history", () => {
  assert.throws(
    () => derivation({ resultExpression: "ZX", status: DERIVATION_STATUS.AS_USER_PROVIDED, derivedBy: ["PAULI.XX_TO_I"] }),
    /cannot carry a transformation history/,
  );
});

test("five support states, because not-checked and nothing-to-check are different facts", () => {
  assert.deepEqual(Object.keys(SOURCE_SUPPORT_STATUS).sort(),
    ["CONFIRMED", "CONTRADICTED", "NOT_APPLICABLE", "NOT_CLAIMED", "UNVERIFIED"]);
});

test("each derivation status starts at its default, and none starts CONFIRMED", () => {
  assert.equal(Object.keys(DEFAULT_SUPPORT_STATUS).length, 6);
  for (const [status, dflt] of Object.entries(DEFAULT_SUPPORT_STATUS)) {
    assert.notEqual(dflt, SOURCE_SUPPORT_STATUS.CONFIRMED, status);
  }
  assert.equal(DEFAULT_SUPPORT_STATUS.AS_STATED_IN_SOURCE, SOURCE_SUPPORT_STATUS.UNVERIFIED);
  assert.equal(DEFAULT_SUPPORT_STATUS.PCS_DERIVED_FROM_SOURCE, SOURCE_SUPPORT_STATUS.NOT_CLAIMED);
  for (const s of ["AS_USER_PROVIDED", "PCS_DERIVED_FROM_USER_INPUT",
    "AS_DICTIONARY_SPECIMEN", "PCS_DERIVED_FROM_SPECIMEN"]) {
    assert.equal(DEFAULT_SUPPORT_STATUS[s], SOURCE_SUPPORT_STATUS.NOT_APPLICABLE, s);
  }
});

test("a locator is a place to look, not a record that somebody looked", () => {
  const withLocator = derivation({
    sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
    locator: sourceLocator({ equation: "(3.1)", page: "12" }),
  });
  assert.equal(withLocator.sourceSupportStatus, SOURCE_SUPPORT_STATUS.UNVERIFIED);
  assert.notEqual(withLocator.sourceSupportStatus, SOURCE_SUPPORT_STATUS.CONFIRMED);
  assert.equal(withLocator.locatorMissing, false);
});

test("a source candidate with no locator stays UNVERIFIED and is marked as missing one", () => {
  const d = derivation({ sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE });
  assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.UNVERIFIED);
  assert.equal(d.locatorMissing, true);
});

test("CONFIRMED without a verification record is refused", () => {
  assert.throws(
    () => derivation({
      sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
      locator: sourceLocator({ page: "12" }), supportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED,
    }),
    /a locator is a place to look, not a record that somebody looked/,
  );
});

test("CONFIRMED needs all seven evidence fields", () => {
  const full = {
    documentId: "doc-7", locator: sourceLocator({ equation: "(3.1)" }),
    verificationMethod: "read the paper", verifiedExpression: "ZX",
    verificationEvidence: "equation (3.1) states ZX", verifiedBy: VERIFIED_BY.HUMAN,
    verifiedAt: "2026-10-19",
  };
  assert.ok(sourceVerification(full));
  for (const drop of Object.keys(full)) {
    const partial = { ...full };
    delete partial[drop];
    assert.throws(() => sourceVerification(partial), new RegExp(`missing[^·]*${drop}`), `dropping ${drop}`);
  }
});

test("an automated check does not make verifiedByHuman true", () => {
  const base = {
    documentId: "doc-7", locator: sourceLocator({ equation: "(3.1)" }),
    verificationMethod: "string match", verifiedExpression: "ZX",
    verificationEvidence: "matched (3.1)", verifiedAt: "2026-10-19",
  };
  assert.equal(sourceVerification({ ...base, verifiedBy: VERIFIED_BY.AUTOMATED }).verifiedByHuman, false);
  assert.equal(sourceVerification({ ...base, verifiedBy: VERIFIED_BY.HUMAN }).verifiedByHuman, true);
});

test("CONFIRMED says the source states it, never that PCS proved the mathematics", () => {
  const v = sourceVerification({
    documentId: "doc-7", locator: sourceLocator({ equation: "(3.1)" }),
    verificationMethod: "read the paper", verifiedExpression: "ZX",
    verificationEvidence: "equation (3.1) states ZX", verifiedBy: VERIFIED_BY.HUMAN, verifiedAt: "2026-10-19",
  });
  assert.equal(v.provesSourceMathematics, false);
  const d = derivation({
    sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
    locator: sourceLocator({ equation: "(3.1)" }),
    supportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED, verification: v,
  });
  assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.CONFIRMED);
  assert.equal(d.provesSourceMathematics, false);
});

test("a PCS derivation cannot be CONFIRMED however well it checks out", () => {
  assert.throws(
    () => derivation({
      sourceExpression: "ZX", resultExpression: "XZ", status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE,
      derivedBy: ["PAULI.ZX_TO_XZ"], supportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED,
    }),
    /is NOT_CLAIMED however well it checks out/,
  );
});

test("a formula failing to match is NOT_CLAIMED, not CONTRADICTED", () => {
  assert.throws(
    () => derivation({
      sourceExpression: "ZX", resultExpression: "XZ", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
      supportStatus: SOURCE_SUPPORT_STATUS.CONTRADICTED,
    }),
    /a formula failing to match is NOT_CLAIMED, not a contradiction/,
  );
  assert.throws(
    () => contradictionEvidence({ documentId: "doc-7" }),
    /needs concrete evidence/,
  );
});

test("CONTRADICTED with concrete evidence is allowed and says both sides", () => {
  const ev = contradictionEvidence({
    documentId: "doc-7", locator: sourceLocator({ equation: "(3.1)" }),
    sourceStates: "ZX = XZ", claimStates: "ZX = -XZ",
  });
  const d = derivation({
    sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
    locator: sourceLocator({ equation: "(3.1)" }),
    supportStatus: SOURCE_SUPPORT_STATUS.CONTRADICTED, contradiction: ev,
  });
  assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.CONTRADICTED);
  assert.equal(d.contradiction.sourceStates, "ZX = XZ");
  assert.equal(d.contradiction.claimStates, "ZX = -XZ");
});

test("the support status and its evidence survive the round trip", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const v = sourceVerification({
    documentId: "doc-7", locator: sourceLocator({ equation: "(3.1)", page: "12" }),
    verificationMethod: "read the paper", verifiedExpression: "ZX",
    verificationEvidence: "equation (3.1) states ZX", verifiedBy: VERIFIED_BY.HUMAN, verifiedAt: "2026-10-19",
  });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
      locator: sourceLocator({ equation: "(3.1)", page: "12" }),
      supportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED, verification: v,
    }),
  });
  const back = fromJsonText(toJsonText(doc));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(back.document.derivation.sourceSupportStatus, SOURCE_SUPPORT_STATUS.CONFIRMED);
  // The record keeps its content, but the human who checked it was not here.
  assert.equal(back.document.derivation.verification.verifiedByHuman, false);
  assert.equal(back.document.derivation.verification.attestedByHumanElsewhere, true);
  assert.equal(back.document.derivation.verification.verificationEvidence, "equation (3.1) states ZX");
});

test("an imported CONFIRMED record is an attestation, not this build's own check", () => {
  const loc = sourceLocator({ equation: "(3.1)", page: "12" });
  const v = sourceVerification({
    documentId: "doc-7", locator: loc, verificationMethod: "read the paper",
    verifiedExpression: "ZX", verificationEvidence: "equation (3.1) states ZX",
    verifiedBy: VERIFIED_BY.HUMAN, verifiedAt: "2026-10-19",
  });
  assert.equal(v.evidenceTrust, EVIDENCE_TRUST.LOCALLY_REVERIFIED);
  assert.equal(v.verifiedByHuman, true);
  assert.equal(v.localHumanAcceptance, "PENDING");

  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
      locator: loc, supportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED, verification: v,
    }),
  });
  const back = fromJsonText(toJsonText(doc));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  const bv = back.document.derivation.verification;
  assert.equal(bv.evidenceTrust, EVIDENCE_TRUST.IMPORTED_ATTESTATION);
  // the original record said a human checked it; that human was not here
  assert.equal(bv.attestedByHumanElsewhere, true);
  assert.equal(bv.verifiedByHuman, false);
  assert.equal(bv.verifiedByThisBuild, false);
  assert.equal(bv.importedVerification, true);
  assert.equal(bv.localHumanAcceptance, "PENDING");
  // and the evidence itself is kept verbatim
  assert.equal(bv.verificationEvidence, "equation (3.1) states ZX");
  // the support status is still CONFIRMED: the source question is unchanged
  assert.equal(back.document.derivation.sourceSupportStatus, SOURCE_SUPPORT_STATUS.CONFIRMED);
});

test("evidence trust is not a sixth support status", () => {
  assert.deepEqual(Object.keys(EVIDENCE_TRUST).sort(), ["IMPORTED_ATTESTATION", "LOCALLY_REVERIFIED"]);
  for (const k of Object.keys(EVIDENCE_TRUST)) {
    assert.equal(Object.hasOwn(SOURCE_SUPPORT_STATUS, k), false, k);
  }
  assert.equal(Object.keys(SOURCE_SUPPORT_STATUS).length, 5);
});

test("asImportedAttestation needs a verification record", () => {
  assert.throws(() => asImportedAttestation({ kind: "SOMETHING" }), /needs a verification record/);
});

test("a CONFIRMED missing its evidence is classified as an evidence failure, not an identity one", () => {
  const loc = sourceLocator({ equation: "(3.1)" });
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "ZX",
      status: DERIVATION_STATUS.AS_STATED_IN_SOURCE, locator: loc,
    }),
  });
  const tampered = {
    ...doc,
    provenance: {
      ...doc.provenance,
      derivation: { ...doc.provenance.derivation, sourceSupportStatus: SOURCE_SUPPORT_STATUS.CONFIRMED },
    },
  };
  const back = importDocument(tampered);
  assert.equal(back.ok, false);
  const err = back.errors.find((e) => e.code === IMPORT_ERROR.CONFIRMED_WITHOUT_EVIDENCE);
  assert.ok(err, JSON.stringify(back.errors));
  assert.equal(err.at, "provenance.derivation.sourceSupportStatus");
  assert.equal(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_DERIVATION_STATUS), false,
    "the derivation identity is fine; it is the source-support evidence that is missing");
});

test("a CONTRADICTED missing its evidence is classified the same way", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "ZX",
      status: DERIVATION_STATUS.AS_STATED_IN_SOURCE, locator: sourceLocator({ equation: "(3.1)" }),
    }),
  });
  const back = importDocument({
    ...doc,
    provenance: {
      ...doc.provenance,
      derivation: { ...doc.provenance.derivation, sourceSupportStatus: SOURCE_SUPPORT_STATUS.CONTRADICTED },
    },
  });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.CONTRADICTED_WITHOUT_EVIDENCE));
});

test("a status that does not belong to the origin is still BAD_DERIVATION_STATUS", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE,
      locator: sourceLocator({ equation: "(3.1)" }),
    }),
  });
  const back = importDocument({
    ...doc,
    origin: { kind: ORIGIN.USER_PROVIDED_EXPRESSION },
    provenance: { ...doc.provenance, identity: { documentId: null, entryId: null } },
  });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_DERIVATION_STATUS));
});

test("a locator must name a place, not just exist", () => {
  assert.throws(() => sourceLocator({ quotedAs: "somewhere" }), /needs a page, an equation or a figure/);
});

test("a result equal to its source does not become AS_STATED_IN_SOURCE by itself", () => {
  const d = derivation({
    sourceExpression: "ZXZX", resultExpression: "ZXZX",
    status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ", "PAULI.ZX_TO_XZ"],
  });
  assert.notEqual(d.status, DERIVATION_STATUS.AS_STATED_IN_SOURCE);
  assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.NOT_CLAIMED);
});

test("a user's own expression and a specimen are NOT_APPLICABLE, not merely unverified", () => {
  for (const status of [DERIVATION_STATUS.AS_USER_PROVIDED, DERIVATION_STATUS.AS_DICTIONARY_SPECIMEN]) {
    const d = derivation({ resultExpression: "ZX", status });
    assert.equal(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.NOT_APPLICABLE, status);
    assert.notEqual(d.sourceSupportStatus, SOURCE_SUPPORT_STATUS.UNVERIFIED, status);
  }
});

test("a specimen gaining a derivation does not gain a paper", () => {
  const d = derivation({
    sourceExpression: "ZX", resultExpression: "XZ",
    status: DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN, derivedBy: ["PAULI.ZX_TO_XZ"],
  });
  assert.equal(d.qualifiesAsSourceBound, false);
  const prov = provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" });
  const doc = exportDocument({ expression: "ZX", prov, deriv: d });
  assert.equal(doc.provenance.identity.documentId, null);
  assert.equal(doc.provenance.derivation.status, DERIVATION_STATUS.PCS_DERIVED_FROM_SPECIMEN);
});

test("a status that does not belong to the origin is refused on export", () => {
  assert.throws(
    () => exportDocument({
      expression: "ZX", prov: userProv(),
      deriv: derivation({
        sourceExpression: "ZX", resultExpression: "XZ",
        status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ"],
      }),
    }),
    /is not a status USER_PROVIDED_EXPRESSION may carry/,
  );
});

test("a status that does not belong to the origin is refused on import too", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const doc = exportDocument({
    expression: "ZX", prov,
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "XZ",
      status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ"],
    }),
  });
  const tampered = { ...doc, origin: { kind: ORIGIN.USER_PROVIDED_EXPRESSION },
    provenance: { ...doc.provenance, identity: { documentId: null, entryId: null } } };
  const back = importDocument(tampered);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_DERIVATION_STATUS));
});

test("a derivation survives the round trip with its locator and support value", () => {
  const prov = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const h = sampleHistory(prov);
  const doc = exportDocument({
    expression: "ZX", prov, history: h, summary: historySummary(h),
    deriv: derivation({
      sourceExpression: "ZX", resultExpression: "XZ",
      status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ"],
    }),
  });
  const back = fromJsonText(toJsonText(doc));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(back.document.derivation.status, DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE);
  assert.equal(back.document.derivation.sourceSupportStatus, SOURCE_SUPPORT_STATUS.NOT_CLAIMED);
  assert.equal(back.document.prov.documentId, "doc-7");
  assert.equal(cText(back.document.history.accumulatedPhase), "-1");
  assert.deepEqual([...back.document.derivation.derivedBy], ["PAULI.ZX_TO_XZ"]);
});

/* ---------------- no evidence promotion ---------------- */

test("an imported verification is not treated as locally verified", () => {
  const doc = sampleDoc();
  assert.equal(doc.verification.verifiedByThisBuild, true);
  const back = fromJsonText(toJsonText(doc));
  assert.equal(back.document.verification.verifiedByThisBuild, false);
  assert.equal(back.document.verification.importedVerification, true);
});

test("no document ever claims a proven equivalence or Jaffe–Liu verification", () => {
  const doc = sampleDoc();
  assert.equal(doc.verification.isProvenEquivalence, false);
  assert.equal(doc.verification.isJaffeLiuVerified, false);
  for (const t of doc.transformations) assert.notEqual(t.verdict, TRANSFORMATION_VERDICT.PROVEN_EQUIVALENCE);
});

/* ---------------- exact arithmetic ---------------- */

test("a phase travels as two integers, not through a float or a string", () => {
  const doc = sampleDoc();
  assert.deepEqual(doc.history.accumulatedPhase, { re: -1, im: 0 });
  assert.equal(typeof doc.history.accumulatedPhase.re, "number");
  assert.equal(Number.isInteger(doc.history.accumulatedPhase.re), true);
  assert.equal(cText(fromJsonText(toJsonText(doc)).document.history.accumulatedPhase), "-1");
});

/* ---------------- position, order, preconditions ---------------- */

test("every transformation records where it applied and under what conditions", () => {
  let h = startHistory({ word: ["Z", "X", "Z", "X"], prov: userProv() });
  h = step(h, "PAULI.ZX_TO_XZ");
  h = step(h, "PAULI.ZX_TO_XZ", { at: 2 });
  const doc = exportDocument({ expression: "ZXZX", prov: userProv(), history: h, summary: historySummary(h) });
  assert.equal(doc.transformations[0].at, 0);
  assert.equal(doc.transformations[1].at, 2);
  assert.ok(doc.transformations[0].conditions.length >= 1);
  assert.deepEqual(doc.transformations[0].before, ["Z", "X", "Z", "X"]);
  assert.deepEqual(doc.transformations[1].after, ["X", "Z", "X", "Z"]);
});

test("a rejected transformation also records where it was tried", () => {
  const h = step(startHistory({ word: ["X", "Z"], prov: userProv() }), "JAFFE_LIU.BRAID_1STRING", { at: 0 });
  const doc = exportDocument({ expression: "XZ", prov: userProv(), history: h, summary: historySummary(h) });
  assert.equal(doc.transformations[0].operationStatus, OPERATION_STATUS.REJECTED);
  assert.equal(doc.transformations[0].at, 0);
  assert.equal(doc.transformations[0].reasonCode, "RULE_BLOCKED");
  assert.equal(doc.transformations[0].ruleProvenance, null);
});

test("retired braid rule ID is rejected as unknown, not silently mapped", () => {
  const h = step(startHistory({ word: ["X", "Z"], prov: userProv() }), "JAFFE_LIU.BRAID", { at: 0 });
  const doc = exportDocument({ expression: "XZ", prov: userProv(), history: h, summary: historySummary(h) });
  assert.equal(doc.transformations[0].operationStatus, OPERATION_STATUS.REJECTED);
  assert.equal(doc.transformations[0].at, 0);
  assert.equal(doc.transformations[0].reasonCode, "UNKNOWN_RULE");
  assert.equal(doc.transformations[0].ruleProvenance, null);
  assert.deepEqual(historySummary(h).current, ["X", "Z"]);
});

/* ---------------- different legal paths, consistent algebra ---------------- */

test("two different legal rewrite paths over ZXZX reach the same matrix relation", () => {
  // Path A: swap the left pair first, then the right.
  let a = startHistory({ word: ["Z", "X", "Z", "X"], prov: userProv() });
  a = step(a, "PAULI.ZX_TO_XZ", { at: 0 });
  a = step(a, "PAULI.ZX_TO_XZ", { at: 2 });
  // Path B: the right pair first, then the left.
  let b = startHistory({ word: ["Z", "X", "Z", "X"], prov: userProv() });
  b = step(b, "PAULI.ZX_TO_XZ", { at: 2 });
  b = step(b, "PAULI.ZX_TO_XZ", { at: 0 });

  const sa = historySummary(a);
  const sb = historySummary(b);
  assert.deepEqual([...sa.current], [...sb.current], "the words agree");
  assert.equal(cText(sa.accumulatedPhase), cText(sb.accumulatedPhase), "the phases agree");
  assert.equal(sa.verifiedAgainstAlgebra, true);
  assert.equal(sb.verifiedAgainstAlgebra, true);

  // And the claimed relation holds against independently computed matrices,
  // whichever path produced it.
  const L = evaluate(product(op("Z"), op("X"), op("Z"), op("X")));
  const R = evaluate(product(...[...sa.current].map(op)));
  assert.ok(mEq(mScale(sa.accumulatedPhase, R), L));
  // the step positions genuinely differed
  assert.notDeepEqual(a.steps.map((s) => s.attempt.at), b.steps.map((s) => s.attempt.at));
});

/* ---------------- canonical representation ---------------- */

test("canonical text does not depend on JSON key order", () => {
  const doc = sampleDoc();
  const shuffled = Object.fromEntries(Object.keys(doc).reverse().map((k) => [k, doc[k]]));
  assert.equal(canonicalText(doc), canonicalText(shuffled));
  assert.notEqual(JSON.stringify(doc), JSON.stringify(shuffled), "the raw text does differ");
});

test("canonical text does depend on operator order, because the algebra does", () => {
  const zx = canonicalText({ word: ["Z", "X"] });
  const xz = canonicalText({ word: ["X", "Z"] });
  assert.notEqual(zx, xz);
});

test("export then import then export comes back to the same canonical text", () => {
  for (const p of [userProv(), provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" })]) {
    const r = roundTripIsConsistent(sampleDoc(p));
    assert.equal(r.consistent, true, `${r.reason} · ${JSON.stringify(r.errors ?? "")}`);
  }
});

/* ---------------- conventions ---------------- */

test("conventions are required and an importer may not fill one in", () => {
  assert.throws(() => conventions({ space: "H = C^2" }), /must state basis/);
  const doc = sampleDoc();
  const { conventions: _drop, ...rest } = doc;
  const back = importDocument(rest);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.at === "conventions"));
});

test("B0's conventions state the Y convention the relations depend on", () => {
  assert.match(B0_CONVENTIONS.yConvention, /Y = iXZ/);
  assert.ok(B0_CONVENTIONS.assumptions.some((a) => /no floating point/.test(a)));
});

/* ---------------- misc ---------------- */

test("a field this build does not know survives instead of being deleted", () => {
  const doc = exportDocument({ expression: "X", prov: userProv(), extensions: { futureThing: { a: 1 } } });
  assert.deepEqual(fromJsonText(toJsonText(doc)).document.extensions, { futureThing: { a: 1 } });
});

test("a diagram survives with its language claim", () => {
  const d = diagram({
    id: "zx", prov: userProv(),
    nodes: [opNode("z", "Z"), opNode("x", "X")],
    edges: [edge({ id: "e", from: { node: "z", port: "out" }, to: { node: "x", port: "in" } })],
  });
  const back = fromJsonText(toJsonText(exportDocument({ expression: "ZX", prov: userProv(), diagram: d })));
  assert.equal(back.document.diagram.languageClaim, "GENERIC_OPERATOR_DIAGRAM");
  assert.equal(back.document.diagram.isJaffeLiuChargedString, false);
});

test("an accepted step carries the rule's own source, method and limitations", () => {
  const rp = sampleDoc().transformations[0].ruleProvenance;
  assert.match(rp.source, /Nielsen and I\. L\. Chuang/);
  assert.ok(!/Jaffe|Liu/.test(rp.source));
});

test("the scope sentence names the schema, the version and the claim it refuses", () => {
  const s = documentScope(sampleDoc());
  assert.equal(s.schema, SCHEMA);
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.match(s.line, /a document, not a verified mathematical result/);
});

test("this build reads exactly one declared version", () => {
  assert.deepEqual([...READABLE_SCHEMA_VERSIONS], [SCHEMA_VERSION]);
});
