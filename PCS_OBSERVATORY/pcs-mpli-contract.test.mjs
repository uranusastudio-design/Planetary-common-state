import { test } from "node:test";
import assert from "node:assert/strict";

import { cText, gaussian } from "./pcs-mpli-algebra.js";
import { provenance, node, edge, diagram, ORIGIN, NODE_KIND } from "./pcs-mpli-diagram.js";
import { startHistory, step, historySummary, OPERATION_STATUS, TRANSFORMATION_VERDICT } from "./pcs-mpli-rules.js";
import {
  SCHEMA_VERSION, READABLE_SCHEMA_VERSIONS, MPLI_CONTRACT_SPEC, IMPORT_ERROR,
  conventions, B0_CONVENTIONS, exportDocument, importDocument,
  toJsonText, fromJsonText, documentScope,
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

test("the contract is PROPOSED and names its schema version", () => {
  assert.equal(MPLI_CONTRACT_SPEC.spec_status, "PROPOSED");
  assert.equal(MPLI_CONTRACT_SPEC.frozen_on, null);
  assert.equal(MPLI_CONTRACT_SPEC.schemaVersion, SCHEMA_VERSION);
  assert.equal(SCHEMA_VERSION, "mpli-exchange/1.0");
});

test("a document carries all nine required properties", () => {
  const doc = sampleDoc();
  for (const field of ["schemaVersion", "expression", "origin", "identity", "conventions",
    "diagram", "history", "verificationResult"]) {
    assert.ok(Object.hasOwn(doc, field), `missing ${field}`);
  }
  // rejection reasons live on the steps, not merged into the verdict
  assert.equal(doc.history.steps[1].reasonCode, "RULE_BLOCKED");
  assert.equal(doc.history.steps[1].verdict, null);
});

/* ---------------- round trip ---------------- */

test("a document round-trips through JSON text", () => {
  const doc = sampleDoc();
  const back = fromJsonText(toJsonText(doc));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(back.document.expression, "ZX");
  assert.equal(back.document.schemaVersion, SCHEMA_VERSION);
});

test("the round trip keeps an exact phase as integers, not as text", () => {
  const doc = sampleDoc();
  assert.deepEqual(doc.history.accumulatedPhase, { re: -1, im: 0 });
  const back = fromJsonText(toJsonText(doc));
  assert.equal(cText(back.document.history.accumulatedPhase), "-1");
  assert.equal(typeof doc.history.accumulatedPhase.re, "number");
});

test("the round trip keeps a source-bound identity exactly", () => {
  const bound = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const back = fromJsonText(toJsonText(sampleDoc(bound)));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(back.document.prov.origin, ORIGIN.SOURCE_BOUND_EXPRESSION);
  assert.equal(back.document.prov.documentId, "doc-7");
  assert.equal(back.document.prov.entryId, null);
});

test("the round trip keeps a dictionary specimen a specimen", () => {
  const spec = provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" });
  const back = fromJsonText(toJsonText(sampleDoc(spec)));
  assert.equal(back.ok, true, JSON.stringify(back.errors));
  assert.equal(back.document.prov.origin, ORIGIN.DICTIONARY_SPECIMEN);
  assert.equal(back.document.prov.entryId, "3D.PRIMITIVE.SPHERE");
  assert.equal(back.document.prov.documentId, null);
});

test("the round trip keeps the derivation chain", () => {
  const doc = sampleDoc();
  assert.deepEqual([...doc.history.steps[0].derivedBy], ["PAULI.ZX_TO_XZ"]);
  const back = fromJsonText(toJsonText(doc));
  assert.deepEqual([...back.document.history.steps[0].derivedBy], ["PAULI.ZX_TO_XZ"]);
});

test("the round trip keeps the rejected step and its reason", () => {
  const back = fromJsonText(toJsonText(sampleDoc()));
  const rejected = back.document.history.steps.filter((s) => s.operationStatus === OPERATION_STATUS.REJECTED);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].ruleId, "JAFFE_LIU.BRAID");
  assert.equal(rejected[0].reasonCode, "RULE_BLOCKED");
  assert.equal(back.document.history.rejectedCount, 1);
});

test("a field this build does not know survives the round trip instead of being deleted", () => {
  const doc = exportDocument({
    expression: "X", prov: userProv(), extensions: { futureThing: { a: 1 } },
  });
  const back = fromJsonText(toJsonText(doc));
  assert.deepEqual(back.document.extensions, { futureThing: { a: 1 } });
});

test("a diagram survives the round trip with its language claim", () => {
  const d = diagram({
    id: "zx", prov: userProv(),
    nodes: [opNode("z", "Z"), opNode("x", "X")],
    edges: [edge({ id: "e", from: { node: "z", port: "out" }, to: { node: "x", port: "in" } })],
  });
  const back = fromJsonText(toJsonText(exportDocument({ expression: "ZX", prov: userProv(), diagram: d })));
  assert.equal(back.document.diagram.languageClaim, "GENERIC_OPERATOR_DIAGRAM");
  assert.equal(back.document.diagram.isJaffeLiuChargedString, false);
  assert.equal(back.document.diagram.wellTyped, true);
  assert.equal(back.document.diagram.nodes.length, 2);
});

/* ---------------- refusals ---------------- */

test("an unknown schema version is refused, not read optimistically", () => {
  const doc = { ...sampleDoc(), schemaVersion: "mpli-exchange/2.0" };
  const back = importDocument(doc);
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION);
  assert.match(back.errors[0].detail, /this build reads mpli-exchange\/1\.0/);
  assert.equal(back.document, null);
});

test("a missing schema version is refused too", () => {
  const { schemaVersion, ...rest } = sampleDoc();
  assert.equal(importDocument(rest).errors[0].code, IMPORT_ERROR.UNSUPPORTED_SCHEMA_VERSION);
});

test("a document claiming a documentId for a user expression is refused on import", () => {
  const doc = { ...sampleDoc(), identity: { documentId: "paper-1", entryId: null } };
  const back = importDocument(doc);
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.FABRICATED_IDENTITY);
  assert.match(back.errors[0].detail, /fabricated source/);
});

test("a document promoting a specimen to a source is refused on import", () => {
  const doc = {
    ...sampleDoc(), origin: ORIGIN.DICTIONARY_SPECIMEN,
    identity: { documentId: "paper-1", entryId: "3D.PRIMITIVE.SPHERE" },
  };
  const back = importDocument(doc);
  assert.equal(back.ok, false);
  assert.equal(back.errors[0].code, IMPORT_ERROR.FABRICATED_IDENTITY);
  assert.match(back.errors[0].detail, /must not be promoted into one/);
});

test("conventions are required and an importer may not fill one in", () => {
  assert.throws(() => conventions({ space: "H = C^2" }), /must state basis/);
  assert.throws(
    () => conventions({ space: "H = C^2", basis: "|0>, |1>", operators: "X, Z" }),
    /must state yConvention/,
  );
  const doc = { ...sampleDoc() };
  delete doc.conventions;
  const back = importDocument(doc);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.MISSING_REQUIRED_FIELD && e.at === "conventions"));
});

test("B0's conventions state the Y convention the relations depend on", () => {
  assert.match(B0_CONVENTIONS.yConvention, /Y = iXZ/);
  assert.match(B0_CONVENTIONS.operators, /X = \[\[0,1\],\[1,0\]\]/);
  assert.ok(B0_CONVENTIONS.assumptions.some((a) => /no floating point/.test(a)));
});

test("an unknown origin is refused", () => {
  const back = importDocument({ ...sampleDoc(), origin: "SOMETHING_ELSE" });
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_ORIGIN));
});

test("a non-integer phase is refused rather than rounded", () => {
  const doc = sampleDoc();
  const bad = { ...doc, history: { ...doc.history, accumulatedPhase: { re: 0.5, im: 0 } } };
  const back = importDocument(bad);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.BAD_PHASE));
});

test("an accepted step naming a rule this build does not have is refused", () => {
  const doc = sampleDoc();
  const bad = {
    ...doc,
    history: {
      ...doc.history,
      steps: doc.history.steps.map((s, i) => (i === 0 ? { ...s, ruleId: "NOPE.RULE" } : s)),
    },
  };
  const back = importDocument(bad);
  assert.equal(back.ok, false);
  assert.ok(back.errors.some((e) => e.code === IMPORT_ERROR.UNKNOWN_RULE_REFERENCE));
});

test("an export needs an expression, a provenance and conventions", () => {
  assert.throws(() => exportDocument({ prov: userProv() }), /as it was written/);
  assert.throws(() => exportDocument({ expression: "X" }), /needs the expression's provenance/);
  assert.throws(
    () => exportDocument({ expression: "X", prov: userProv(), conv: null }),
    /needs its mathematical conventions/,
  );
});

/* ---------------- claims ---------------- */

test("no document ever claims a proven equivalence or Jaffe–Liu verification", () => {
  const doc = sampleDoc();
  assert.equal(doc.verificationResult.isProvenEquivalence, false);
  assert.equal(doc.verificationResult.isJaffeLiuVerified, false);
  for (const s of doc.history.steps) {
    assert.notEqual(s.verdict, TRANSFORMATION_VERDICT.PROVEN_EQUIVALENCE);
  }
});

test("an accepted step carries the rule's own source, method and limitations", () => {
  const rp = sampleDoc().history.steps[0].ruleProvenance;
  assert.match(rp.source, /Nielsen and I\. L\. Chuang/);
  assert.ok(!/Jaffe|Liu/.test(rp.source));
  assert.ok(rp.verificationMethod.length > 10);
  assert.ok(rp.knownLimitations.length >= 1);
});

test("a rejected step carries no rule provenance, because nothing was applied", () => {
  assert.equal(sampleDoc().history.steps[1].ruleProvenance, null);
});

test("the scope sentence refuses the larger claim next to the numbers", () => {
  const s = documentScope(sampleDoc());
  assert.equal(s.schemaVersion, SCHEMA_VERSION);
  assert.equal(s.accumulatedPhase, "-1");
  assert.match(s.line, /a document, not a verified mathematical result/);
});

test("this build reads exactly one schema version", () => {
  assert.deepEqual([...READABLE_SCHEMA_VERSIONS], [SCHEMA_VERSION]);
});
