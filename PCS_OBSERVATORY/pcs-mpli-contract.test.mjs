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
  DERIVATION_STATUS, derivation,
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
  h = step(h, "JAFFE_LIU.BRAID");
  return h;
}
const sampleDoc = (prov = userProv()) => {
  const h = sampleHistory(prov);
  return exportDocument({ expression: "ZX", prov, history: h, summary: historySummary(h) });
};

/* ---------------- schema identity ---------------- */

test("schema and version are separate fields, and the version is SemVer", () => {
  assert.equal(SCHEMA, "pcs.mpli.exchange");
  assert.equal(SCHEMA_VERSION, "0.1.0");
  assert.deepEqual(parseSemver("0.1.0"), { major: 0, minor: 1, patch: 0 });
  assert.equal(parseSemver("0.1"), null);
  assert.equal(parseSemver("mpli-exchange/1.0"), null);
  assert.equal(MPLI_CONTRACT_SPEC.schema, SCHEMA);
});

test("before 1.0.0 a minor bump is treated as breaking and refused", () => {
  assert.equal(versionIsReadable("0.1.0"), true);
  assert.equal(versionIsReadable("0.1.7"), true, "a patch is readable");
  assert.equal(versionIsReadable("0.2.0"), false, "a pre-1.0 minor bump may break");
  assert.equal(versionIsReadable("1.0.0"), false);
  assert.equal(versionIsReadable("garbage"), false);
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
  const back = importDocument({ ...sampleDoc(), schemaVersion: "0.2.0" });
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

/* ---------------- derivation: keeping the origin is not source support ---------------- */

test("a PCS-derived result from a paper says the source does not support it", () => {
  const d = derivation({
    sourceExpression: "ZX", resultExpression: "XZ",
    status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE, derivedBy: ["PAULI.ZX_TO_XZ"],
  });
  assert.equal(d.sourceSupportsResult, false);
  assert.notEqual(d.sourceExpression, d.resultExpression);
});

test("only AS_STATED_IN_SOURCE says the source supports the result", () => {
  const d = derivation({ sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.AS_STATED_IN_SOURCE });
  assert.equal(d.sourceSupportsResult, true);
});

test("a derived result identical to its source is not a derivation", () => {
  assert.throws(
    () => derivation({ sourceExpression: "ZX", resultExpression: "ZX", status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE }),
    /the status is AS_STATED_IN_SOURCE/,
  );
});

test("a derivation must name its status and its result", () => {
  assert.throws(() => derivation({ resultExpression: "XZ" }), /must name its status/);
  assert.throws(
    () => derivation({ status: DERIVATION_STATUS.PCS_DERIVED_FROM_USER_INPUT }),
    /must say what the result expression is/,
  );
  assert.throws(
    () => derivation({ resultExpression: "XZ", status: DERIVATION_STATUS.PCS_DERIVED_FROM_SOURCE }),
    /must say which source expression it came from/,
  );
});

test("a multi-source derivation is marked for extension, not squeezed into one documentId", () => {
  assert.ok(Object.hasOwn(DERIVATION_STATUS, "MULTI_SOURCE_NEEDS_EXTENSION"));
  const d = derivation({
    sourceExpression: "A and B", resultExpression: "C",
    status: DERIVATION_STATUS.MULTI_SOURCE_NEEDS_EXTENSION,
  });
  assert.equal(d.sourceSupportsResult, false);
});

test("a derivation survives the round trip", () => {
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
  assert.equal(back.document.derivation.sourceSupportsResult, false);
  assert.notEqual(back.document.derivation.sourceExpression, back.document.derivation.resultExpression);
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
  const h = step(startHistory({ word: ["X", "Z"], prov: userProv() }), "JAFFE_LIU.BRAID", { at: 0 });
  const doc = exportDocument({ expression: "XZ", prov: userProv(), history: h, summary: historySummary(h) });
  assert.equal(doc.transformations[0].operationStatus, OPERATION_STATUS.REJECTED);
  assert.equal(doc.transformations[0].at, 0);
  assert.equal(doc.transformations[0].reasonCode, "RULE_BLOCKED");
  assert.equal(doc.transformations[0].ruleProvenance, null);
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
