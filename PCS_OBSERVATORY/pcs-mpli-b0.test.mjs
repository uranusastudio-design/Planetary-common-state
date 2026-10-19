import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PAULI, gaussian, matrix2, mMul, mEq, mScale, C0, C1, CM1, CI, CMI, cText,
  op, scalar, product, evaluate, verifyRelation, verifyB0, b0Scope,
  RELATION_RESULT, MPLI_ALGEBRA_SPEC, phaseBetween,
} from "./pcs-mpli-algebra.js";
import {
  provenance, node, edge, diagram, operatorWord, equivalenceFromAppearance,
  ORIGIN, NODE_KIND, TYPE_ERROR, MPLI_DIAGRAM_SPEC, derivedFrom,
} from "./pcs-mpli-diagram.js";
import {
  RULE_REGISTRY, RULE_STATUS, RELATION_TYPE, applyRule, applyRuleToDiagram,
  registryScope, ruleById, promoteToProven, admitRule,
  startHistory, step, historySummary,
  OPERATION_STATUS, REJECTION_REASON, TRANSFORMATION_VERDICT, MPLI_RULES_SPEC,
} from "./pcs-mpli-rules.js";

const prov = () => provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
const opNode = (id, operator) => node({
  id, nodeKind: NODE_KIND.OPERATOR, operator, prov: prov(),
  ports: [{ id: "in", direction: "IN" }, { id: "out", direction: "OUT" }],
});

/* ---------------- algebra: exactness ---------------- */

test("B0 arithmetic refuses a non-integer entry rather than rounding it", () => {
  assert.throws(() => gaussian(0.5), /exact over the Gaussian integers/);
  assert.throws(() => gaussian(1, 0.25), /not one of them/);
  assert.equal(MPLI_ALGEBRA_SPEC.usesFloatingPoint, false);
});

test("the four operators are the standard matrices", () => {
  assert.deepEqual(PAULI.X, matrix2(C0, C1, C1, C0));
  assert.deepEqual(PAULI.Z, matrix2(C1, C0, C0, CM1));
  assert.deepEqual(PAULI.Y, matrix2(C0, CMI, CI, C0));
  assert.ok(mEq(PAULI.I, matrix2(C1, C0, C0, C1)));
});

test("multiplication is noncommutative and the test says which way round", () => {
  const ZX = mMul(PAULI.Z, PAULI.X);
  const XZ = mMul(PAULI.X, PAULI.Z);
  assert.ok(!mEq(ZX, XZ), "ZX and XZ must not be equal");
  assert.ok(mEq(ZX, mScale(CM1, XZ)), "ZX must equal -XZ");
});

/* ---------------- algebra: the five B0 relations ---------------- */

test("all five B0 relations hold, by exact multiplication", () => {
  const checks = verifyB0();
  assert.equal(checks.length, 5);
  for (const c of checks) {
    assert.equal(c.result, RELATION_RESULT.STRICT_EQUAL, `${c.id}: ${c.lines.join(" | ")}`);
    assert.equal(c.holds, true, c.id);
    assert.equal(c.exact, true);
    assert.equal(c.usedFloatingPoint, false);
  }
  assert.deepEqual(checks.map((c) => c.id), ["X2", "Z2", "ZX_ANTI", "Y_DEF", "XY"]);
});

test("each relation's own arithmetic is reproduced here independently of the module's list", () => {
  assert.ok(mEq(mMul(PAULI.X, PAULI.X), PAULI.I));
  assert.ok(mEq(mMul(PAULI.Z, PAULI.Z), PAULI.I));
  assert.ok(mEq(mMul(PAULI.Z, PAULI.X), mScale(CM1, mMul(PAULI.X, PAULI.Z))));
  assert.ok(mEq(PAULI.Y, mScale(CI, mMul(PAULI.X, PAULI.Z))));
  assert.ok(mEq(mMul(PAULI.X, PAULI.Y), mScale(CI, PAULI.Z)));
});

/* ---------------- algebra: negative witnesses ---------------- */

test("a relation that drops the sign is refused, and the refusal names the missing factor", () => {
  const r = verifyRelation({
    left: product(op("Z"), op("X")),
    right: product(op("X"), op("Z")),
    claim: "ZX = XZ (false)",
    phaseSensitive: true,
  });
  assert.equal(r.result, RELATION_RESULT.EQUAL_UP_TO_PHASE);
  assert.equal(r.holds, false);
  assert.equal(cText(r.phase), "-1");
  assert.match(r.lines.join("\n"), /omits a factor of -1/);
});

test("a relation that drops the i is refused", () => {
  const r = verifyRelation({
    left: op("Y"),
    right: product(op("X"), op("Z")),
    claim: "Y = XZ (false)",
    phaseSensitive: true,
  });
  assert.equal(r.holds, false);
  // Y = iXZ, so XZ = -iY: the factor the claim left out is -i.
  assert.equal(cText(r.phase), "-i");
});

test("the same claim read phase-insensitively holds, and says so separately", () => {
  const r = verifyRelation({
    left: op("Y"), right: product(op("X"), op("Z")), phaseSensitive: false,
  });
  assert.equal(r.holds, true);
  assert.equal(r.result, RELATION_RESULT.EQUAL_UP_TO_PHASE);
  assert.notEqual(r.result, RELATION_RESULT.STRICT_EQUAL);
});

test("a relation must declare whether a phase matters", () => {
  assert.throws(
    () => verifyRelation({ left: op("X"), right: op("X") }),
    /must declare whether it is phase-sensitive/,
  );
});

test("a genuinely unrelated pair comes back NOT_EQUAL, not equal-up-to-phase", () => {
  const r = verifyRelation({ left: op("X"), right: op("I"), phaseSensitive: false });
  assert.equal(r.result, RELATION_RESULT.NOT_EQUAL);
  assert.equal(r.holds, false);
});

test("a zero matrix is not reported as equal up to phase to everything", () => {
  const zero = matrix2(C0, C0, C0, C0);
  const p = phaseBetween(zero, PAULI.X);
  assert.equal(p.found, false);
  assert.equal(p.reason, "A_ZERO_MATRIX_HAS_NO_PHASE");
});

test("no algebra check crosses into Axis B, citations or production", () => {
  for (const c of verifyB0()) {
    assert.equal(c.isPictureRule, false, c.id);
    assert.equal(c.verifiesCitation, false, c.id);
    assert.equal(c.isProductionEvidence, false, c.id);
    assert.equal(c.provesGeneralTheorem, false, c.id);
  }
});

test("B0's scope sentence refuses the larger claim in the same breath as the number", () => {
  const s = b0Scope();
  assert.equal(s.held, 5);
  assert.match(s.line, /5\/5/);
  assert.match(s.line, /not the Jaffe–Liu charged-string picture language/);
  assert.match(s.line, /proves nothing beyond these cases/);
});

/* ---------------- diagram AST ---------------- */

test("a B0 diagram is a generic operator diagram and says it is not a charged string", () => {
  const d = diagram({ id: "d", nodes: [opNode("x", "X")], edges: [], prov: prov() });
  assert.equal(d.languageClaim, "GENERIC_OPERATOR_DIAGRAM");
  assert.equal(d.isJaffeLiuChargedString, false);
  assert.equal(MPLI_DIAGRAM_SPEC.isJaffeLiuChargedString, false);
});

test("a well-typed diagram wires OUT to IN and keeps the operator order", () => {
  const d = diagram({
    id: "xz", prov: prov(),
    nodes: [opNode("x", "X"), opNode("z", "Z")],
    edges: [edge({ id: "e", from: { node: "x", port: "out" }, to: { node: "z", port: "in" } })],
  });
  assert.equal(d.wellTyped, true, JSON.stringify(d.errors));
  assert.deepEqual([...operatorWord(d)], ["X", "Z"]);
});

test("wiring an IN port to an IN port is a direction mismatch, and the diagram keeps its errors", () => {
  const d = diagram({
    id: "bad", prov: prov(),
    nodes: [opNode("x", "X"), opNode("z", "Z")],
    edges: [edge({ id: "e", from: { node: "x", port: "in" }, to: { node: "z", port: "in" } })],
  });
  assert.equal(d.wellTyped, false);
  assert.equal(d.errors[0].code, TYPE_ERROR.DIRECTION_MISMATCH);
});

test("a port cannot be wired twice", () => {
  const d = diagram({
    id: "twice", prov: prov(),
    nodes: [opNode("x", "X"), opNode("z", "Z"), opNode("y", "Y")],
    edges: [
      edge({ id: "e1", from: { node: "x", port: "out" }, to: { node: "z", port: "in" } }),
      edge({ id: "e2", from: { node: "x", port: "out" }, to: { node: "y", port: "in" } }),
    ],
  });
  assert.equal(d.wellTyped, false);
  assert.ok(d.errors.some((e) => e.code === TYPE_ERROR.PORT_ALREADY_WIRED));
});

test("an edge to a node that is not there is named, not ignored", () => {
  const d = diagram({
    id: "ghost", prov: prov(), nodes: [opNode("x", "X")],
    edges: [edge({ id: "e", from: { node: "x", port: "out" }, to: { node: "nope", port: "in" } })],
  });
  assert.equal(d.wellTyped, false);
  assert.equal(d.errors[0].code, TYPE_ERROR.UNKNOWN_NODE);
});

test("a node without provenance cannot be built", () => {
  assert.throws(() => node({ id: "x", nodeKind: NODE_KIND.OPERATOR, operator: "X" }), /no provenance/);
});

test("only SOURCE_BOUND_EXPRESSION may carry a documentId, and it must have one", () => {
  assert.throws(
    () => provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION, documentId: "paper-1" }),
    /would be a fabricated source/,
  );
  assert.throws(
    () => provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION }),
    /a source nobody can find/,
  );
  const ok = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  assert.equal(ok.documentId, "doc-7");
  assert.equal(ok.entryId, null);
});

test("a dictionary specimen cannot be promoted into a source-bound result", () => {
  assert.throws(
    () => provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE", documentId: "paper-1" }),
    /must not be promoted into one/,
  );
});

test("only DICTIONARY_SPECIMEN may carry an entryId, and it must say which specimen", () => {
  assert.throws(
    () => provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION, entryId: "3D.PRIMITIVE.SPHERE" }),
    /does not come from a dictionary entry/,
  );
  assert.throws(
    () => provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN }),
    /does not say which specimen it is/,
  );
  const ok = provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" });
  assert.equal(ok.entryId, "3D.PRIMITIVE.SPHERE");
  assert.equal(ok.documentId, null);
});

test("the three origins are exactly the integration contract's three", () => {
  assert.deepEqual(Object.keys(ORIGIN).sort(),
    ["DICTIONARY_SPECIMEN", "SOURCE_BOUND_EXPRESSION", "USER_PROVIDED_EXPRESSION"]);
  assert.equal(Object.hasOwn(ORIGIN, "PCS_CONSTRUCTED"), false,
    "what produced a node is derivedBy, not an origin");
});

test("a rewrite keeps the origin and the identity, and only appends to the chain", () => {
  const user = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  const once = derivedFrom(user, "PAULI.ZX_TO_XZ");
  const twice = derivedFrom(once, "PAULI.XX_TO_I");
  assert.equal(twice.origin, ORIGIN.USER_PROVIDED_EXPRESSION);
  assert.deepEqual([...twice.derivedBy], ["PAULI.ZX_TO_XZ", "PAULI.XX_TO_I"]);
  assert.equal(user.derivedBy, null, "the original must not be mutated");

  const bound = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const boundOnce = derivedFrom(bound, "PAULI.XX_TO_I");
  assert.equal(boundOnce.origin, ORIGIN.SOURCE_BOUND_EXPRESSION);
  assert.equal(boundOnce.documentId, "doc-7");

  const spec = provenance({ origin: ORIGIN.DICTIONARY_SPECIMEN, entryId: "3D.PRIMITIVE.SPHERE" });
  const specOnce = derivedFrom(spec, "PAULI.XX_TO_I");
  assert.equal(specOnce.origin, ORIGIN.DICTIONARY_SPECIMEN, "a rewrite must not promote a specimen");
  assert.equal(specOnce.documentId, null);
});

test("a derivation must name the rule that produced it", () => {
  const user = provenance({ origin: ORIGIN.USER_PROVIDED_EXPRESSION });
  assert.throws(() => derivedFrom(user, null), /must name the rule/);
});

test("equivalence cannot be obtained from two diagrams looking alike", () => {
  const a = diagram({ id: "a", nodes: [opNode("x", "X")], edges: [], prov: prov() });
  const b = diagram({ id: "b", nodes: [opNode("x", "X")], edges: [], prov: prov() });
  assert.throws(() => equivalenceFromAppearance(a, b), /NO EQUIVALENCE FROM VISUAL GEOMETRY/);
});

/* ---------------- rule registry ---------------- */

test("every rule carries all six documented fields plus a status", () => {
  for (const r of RULE_REGISTRY) {
    for (const f of ["id", "version", "pattern", "replacement", "preconditions",
      "relationType", "source", "verificationMethod", "knownLimitations", "status"]) {
      assert.ok(r[f] !== undefined && r[f] !== null, `${r.id} missing ${f}`);
    }
  }
});

test("the Jaffe–Liu rules are listed and BLOCKED, with a reason", () => {
  const blocked = RULE_REGISTRY.filter((r) => r.status === RULE_STATUS.BLOCKED);
  assert.equal(blocked.length, 2);
  assert.deepEqual(blocked.map((r) => r.id).sort(), ["JAFFE_LIU.BRAID", "JAFFE_LIU.PARAISOTOPY"]);
  for (const r of blocked) assert.ok(r.blockedBecause && r.blockedBecause.length > 10, r.id);
  assert.match(registryScope().line, /REFERENCE CITATION ≠ RULE PROOF/);
});

test("the applicable rules cite a textbook convention, not Jaffe–Liu", () => {
  for (const r of RULE_REGISTRY.filter((x) => x.status === RULE_STATUS.ALGEBRA_VERIFIED)) {
    assert.ok(!/Jaffe|Liu/.test(r.source), `${r.id} must not claim Jaffe–Liu support`);
    assert.match(r.source, /Nielsen and I\. L\. Chuang/);
  }
});

test("a blocked rule is rejected on application and produces nothing", () => {
  const a = applyRule(["X", "Z"], "JAFFE_LIU.BRAID");
  assert.equal(a.operationStatus, OPERATION_STATUS.REJECTED);
  assert.equal(a.reasonCode, REJECTION_REASON.RULE_BLOCKED);
  assert.equal(a.producedNode, false);
  assert.equal(a.changedOriginal, false);
  // R3: a rejection carries no verdict at all.
  assert.equal(a.verdict, null);
  assert.notEqual(a.verdict, TRANSFORMATION_VERDICT.UNSUPPORTED_REPRESENTATION);
});

test("an exact rewrite is accepted with no phase", () => {
  const a = applyRule(["X", "X"], "PAULI.XX_TO_I");
  assert.equal(a.operationStatus, OPERATION_STATUS.ACCEPTED);
  assert.equal(a.verdict, TRANSFORMATION_VERDICT.RULE_VERIFIED_TRANSFORMATION);
  assert.equal(a.relationType, RELATION_TYPE.EXACT);
  assert.equal(a.phaseFactor, null);
  assert.deepEqual([...a.after], ["I"]);
});

test("swapping Z and X is accepted and carries the sign rather than losing it", () => {
  const a = applyRule(["Z", "X"], "PAULI.ZX_TO_XZ");
  assert.equal(a.operationStatus, OPERATION_STATUS.ACCEPTED);
  assert.equal(a.relationType, RELATION_TYPE.UP_TO_PHASE);
  assert.equal(cText(a.phaseFactor), "-1");
  assert.deepEqual([...a.after], ["X", "Z"]);
  assert.match(a.verificationEvidence.join("\n"), /multiplying the rewritten word by -1/);
});

test("an accepted rewrite is never PROVEN_EQUIVALENCE and never claims Jaffe–Liu", () => {
  for (const [w, id] of [[["X", "X"], "PAULI.XX_TO_I"], [["Z", "X"], "PAULI.ZX_TO_XZ"]]) {
    const a = applyRule(w, id);
    assert.notEqual(a.verdict, TRANSFORMATION_VERDICT.PROVEN_EQUIVALENCE);
    assert.equal(a.isProvenEquivalence, false);
    assert.equal(a.isJaffeLiuVerified, false);
  }
});

test("a rule-verified rewrite cannot be promoted to a proof", () => {
  const a = applyRule(["X", "X"], "PAULI.XX_TO_I");
  assert.throws(() => promoteToProven(a), /PROVEN_EQUIVALENCE needs a proof reference/);
});

test("a pattern that is not there is rejected and the rejection quotes what it read", () => {
  const a = applyRule(["X", "Z"], "PAULI.XX_TO_I");
  assert.equal(a.reasonCode, REJECTION_REASON.PATTERN_DOES_NOT_MATCH);
  assert.match(a.evidence, /the word reads XZ and the pattern is XX/);
});

test("an unknown rule id is rejected rather than silently doing nothing", () => {
  const a = applyRule(["X"], "NOPE");
  assert.equal(a.reasonCode, REJECTION_REASON.UNKNOWN_RULE);
});

test("a rule declaring EXACT whose words differ by a phase is rejected as PHASE_OMITTED", () => {
  // Ablation. No rule in the real registry declares EXACT for a rewrite that
  // costs a phase, so the branch is proved on a planted rule built through
  // the same required-field guard — not by planting bad data in the registry.
  const planted = [admitRule({
    id: "PLANTED.ZX_AS_EXACT", version: "0.0",
    pattern: ["Z", "X"], replacement: ["X", "Z"],
    preconditions: ["none"],
    relationType: RELATION_TYPE.EXACT,
    source: "planted for this test only",
    verificationMethod: "none",
    knownLimitations: ["exists only inside this test"],
    status: RULE_STATUS.ALGEBRA_VERIFIED,
  })];
  const a = applyRule(["Z", "X"], "PLANTED.ZX_AS_EXACT", { registry: planted });
  assert.equal(a.operationStatus, OPERATION_STATUS.REJECTED);
  assert.equal(a.reasonCode, REJECTION_REASON.PHASE_OMITTED);
  assert.match(a.evidence, /claims an exact rewrite but the words differ by -1/);
  assert.equal(a.producedNode, false);
  // and the real registry still has no such rule
  assert.equal(RULE_REGISTRY.some((r) => r.id === "PLANTED.ZX_AS_EXACT"), false);
});

test("applying a rule to a diagram leaves the diagram untouched", () => {
  const d = diagram({
    id: "zx", prov: prov(),
    nodes: [opNode("z", "Z"), opNode("x", "X")],
    edges: [edge({ id: "e", from: { node: "z", port: "out" }, to: { node: "x", port: "in" } })],
  });
  const before = [...operatorWord(d)];
  const a = applyRuleToDiagram(d, "PAULI.ZX_TO_XZ");
  assert.equal(a.operationStatus, OPERATION_STATUS.ACCEPTED);
  assert.equal(a.diagramUnchanged, true);
  assert.deepEqual([...operatorWord(d)], before);
});

/* ---------------- scope discipline ---------------- */

test("all three B0 modules are PROPOSED and not frozen", () => {
  for (const s of [MPLI_ALGEBRA_SPEC, MPLI_DIAGRAM_SPEC, MPLI_RULES_SPEC]) {
    assert.equal(s.spec_status, "PROPOSED", s.name);
    assert.equal(s.frozen_on, null, s.name);
    assert.equal(s.stage, "B0", s.name);
  }
});

test("B0 does not reuse the five source attributions or the PA_ statuses", () => {
  const text = JSON.stringify([MPLI_ALGEBRA_SPEC, MPLI_DIAGRAM_SPEC, MPLI_RULES_SPEC, RULE_REGISTRY]);
  for (const banned of ["SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
    "DICTIONARY_LIMIT", "UNATTRIBUTED", "PA_"]) {
    assert.ok(!text.includes(banned), `B0 leaked ${banned}`);
  }
});

/* ---------------- transformation history ---------------- */

test("a history keeps the original word whatever happens to the current one", () => {
  const h0 = startHistory({ word: ["Z", "X"], prov: prov() });
  const h1 = step(h0, "PAULI.ZX_TO_XZ");
  assert.deepEqual([...h1.original], ["Z", "X"]);
  assert.deepEqual([...h1.current], ["X", "Z"]);
  assert.deepEqual([...h0.current], ["Z", "X"], "the earlier history must not be mutated");
});

test("a rejected step is recorded and advances nothing", () => {
  const h0 = startHistory({ word: ["X", "Z"], prov: prov() });
  const h1 = step(h0, "JAFFE_LIU.BRAID");
  assert.equal(h1.rejectedCount, 1);
  assert.equal(h1.steps.length, 1);
  assert.deepEqual([...h1.current], ["X", "Z"]);
  assert.deepEqual(h1.accumulatedPhase, h0.accumulatedPhase);
  // and it grows no provenance link, because nothing was produced
  assert.equal(h1.steps[0].prov, null);
});

test("one sign-costing rewrite shows the sign in the relation", () => {
  const h = step(startHistory({ word: ["Z", "X"], prov: prov() }), "PAULI.ZX_TO_XZ");
  const s = historySummary(h);
  assert.equal(cText(s.accumulatedPhase), "-1");
  assert.equal(s.relation, "ZX = -1 · XZ");
  assert.equal(s.verifiedAgainstAlgebra, true);
  assert.match(s.lines.join("\n"), /dropping it would make the relation false/);
});

test("two sign-costing rewrites accumulate to no sign, and the algebra agrees", () => {
  let h = startHistory({ word: ["Z", "X", "Z", "X"], prov: prov() });
  h = step(h, "PAULI.ZX_TO_XZ");
  h = step(h, "PAULI.ZX_TO_XZ", { at: 2 });
  const s = historySummary(h);
  assert.equal(cText(s.accumulatedPhase), "1");
  assert.equal(s.relation, "ZXZX = XZXZ");
  assert.equal(s.verifiedAgainstAlgebra, true);
  assert.equal(s.accepted, 2);
  assert.equal(s.rejected, 0);
});

test("the summary re-checks the chain against the arithmetic rather than trusting the steps", () => {
  let h = startHistory({ word: ["Z", "X", "Z", "X"], prov: prov() });
  h = step(h, "PAULI.ZX_TO_XZ");
  h = step(h, "JAFFE_LIU.PARAISOTOPY");
  h = step(h, "PAULI.ZX_TO_XZ", { at: 2 });
  const s = historySummary(h);
  assert.equal(s.verifiedAgainstAlgebra, true);
  assert.equal(s.rejected, 1);
  assert.match(s.lines.join("\n"), /REJECTED JAFFE_LIU\.PARAISOTOPY · RULE_BLOCKED/);
});

test("a history never claims a proven equivalence", () => {
  const s = historySummary(step(startHistory({ word: ["X", "X"], prov: prov() }), "PAULI.XX_TO_I"));
  assert.equal(s.isProvenEquivalence, false);
  assert.equal(s.originalPreserved, true);
});

test("a history needs the expression's provenance, not just a word", () => {
  assert.throws(() => startHistory({ word: ["X"] }), /needs the expression's provenance/);
  assert.throws(() => startHistory({ prov: prov() }), /needs a starting word/);
});

test("a rewrite of a source-bound expression keeps its documentId down the chain", () => {
  const bound = provenance({ origin: ORIGIN.SOURCE_BOUND_EXPRESSION, documentId: "doc-7" });
  const h = step(startHistory({ word: ["Z", "X"], prov: bound }), "PAULI.ZX_TO_XZ");
  assert.equal(h.steps[0].prov.origin, ORIGIN.SOURCE_BOUND_EXPRESSION);
  assert.equal(h.steps[0].prov.documentId, "doc-7");
  assert.deepEqual([...h.steps[0].prov.derivedBy], ["PAULI.ZX_TO_XZ"]);
});
