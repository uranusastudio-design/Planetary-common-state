/**
 * The figure decision gate.
 *
 * The engine's most common correct answer is that the paper has not earned a
 * figure, so most of these check that it refuses for the right reason and says
 * what is missing.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { createCorpus, formulaEntry, FORMULA_CORPUS, CORPUS_PROVENANCE, FORMULA_DOMAIN } from "./pcs-formula-corpus.js";
import { alignRelations } from "./pcs-formula-alignment.js";
import { decideFigures, explainDecision, DECISION, REFUSAL, CONDITION_STATE } from "./pcs-figure-decision.js";
import { SUPPORT } from "./pcs-figure-evidence-validator.js";

const entry = (overrides = {}) => formulaEntry({
  formulaId: "LA-INVOLUTION", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  statement: "T² = I",
  signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
  variables: [{ name: "$T", role: "OPERATOR" }],
  conditions: ["T acts on a vector space over a field of characteristic not 2"],
  figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
  provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, source: "FIXTURE", locator: "fixture §1",
  verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
  ...overrides,
});

const relation = (subject, object, expression, provenance = {}) => ({
  subject, predicate: "EQUALS", object, operands: null,
  provenance: {
    source_document: "fixture.pdf", page: 2, section: "2. A Section",
    normalized_expression: expression, source_text: expression,
    support_status: SUPPORT.EXPLICIT, context_scope: "GLOBAL_DEFINITION", ...provenance,
  },
});

const decide = (relations, corpus, options) => decideFigures(alignRelations(relations, corpus), corpus, options);

test("with no corpus loaded the engine refuses and says which kind of nothing it has", () => {
  const result = decide([relation("γ²", "I", "γ² = I")], FORMULA_CORPUS);
  assert.equal(result.licensed.length, 0);
  assert.equal(result.refused[0].reason, REFUSAL.EMPTY_CORPUS);
  assert.match(explainDecision(result.refused[0]), /No formula is loaded at all/);
  assert.equal(result.corpus_empty, true);
});

test("a loaded corpus that matches nothing refuses differently, and reports the counts", () => {
  const corpus = createCorpus([entry()]);
  const result = decide([relation("x", "y", "x = y")], corpus);
  assert.equal(result.refused[0].reason, REFUSAL.NO_ALIGNMENT);
  assert.equal(result.refused[0].readable, 1);
  assert.notEqual(result.refused[0].reason, REFUSAL.EMPTY_CORPUS,
    "an empty corpus and a corpus with nothing to say were reported the same way");
});

test("a match with everything in place is licensed and carries its trace", () => {
  const corpus = createCorpus([entry()]);
  const result = decide([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(result.licensed.length, 1);
  const decision = result.licensed[0];
  assert.equal(decision.decision, DECISION.LICENSED);
  assert.equal(decision.figure_kind, "EIGENSPACE_DECOMPOSITION");
  assert.equal(decision.entity, "γ");
  assert.equal(decision.page, 2);
  assert.equal(decision.section, "2. A Section");
  assert.equal(decision.corpus_locator, "fixture §1");
  assert.equal(decision.paper_claim, "γ² = I");
  assert.ok(decision.limitation, "a licensed figure states nothing about what it does not establish");
});

test("a supposition inside a theorem cannot license a figure", () => {
  const corpus = createCorpus([entry()]);
  for (const scope of ["THEOREM_HYPOTHESIS", "PROPOSITION_HYPOTHESIS", "PROOF_LOCAL"]) {
    const result = decide([relation("a²", "I", "a² = I", { context_scope: scope })], corpus);
    assert.equal(result.licensed.length, 0, `${scope} licensed a figure`);
    assert.ok(result.refused[0].missing.some((m) => m.reason === REFUSAL.SCOPE_NOT_GLOBAL), scope);
  }
});

test("a section-scoped statement is licensed, and the figure says it is section-scoped", () => {
  const corpus = createCorpus([entry()]);
  const result = decide([relation("γ²", "I", "γ² = I", { context_scope: "SECTION_ASSUMPTION" })], corpus);
  assert.equal(result.licensed.length, 1);
  assert.match(result.licensed[0].scope_note, /scoped to that section/);
});

test("weak support is refused, and the refusal names the level it needed", () => {
  const corpus = createCorpus([entry()]);
  for (const support of [SUPPORT.INFERRED, SUPPORT.UNSUPPORTED]) {
    const result = decide([relation("γ²", "I", "γ² = I", { support_status: support })], corpus);
    assert.equal(result.licensed.length, 0, support);
    const missing = result.refused[0].missing.find((m) => m.reason === REFUSAL.SUPPORT_TOO_WEAK);
    assert.ok(missing, support);
    assert.match(missing.detail, /EXPLICIT required/);
  }
});

test("a formula PCS cannot source licenses nothing, however well it matches", () => {
  const corpus = createCorpus([entry({ provenanceType: CORPUS_PROVENANCE.MODEL_ASSERTED, locator: null })]);
  const result = decide([relation("γ²", "I", "γ² = I")], corpus, {});
  assert.equal(result.licensed.length, 0);
  assert.equal(result.corpus_empty, false, "a loaded record was reported as an empty corpus");
  assert.equal(result.refused[0].blocked_by, "BLOCKED_BY_CORPUS_EVIDENCE");
  assert.equal(result.refused[0].records_loaded, 1);
});

test("a matched formula offering no figure is refused, not ignored", () => {
  const corpus = createCorpus([entry({ figureAffordances: [], conditions: ["stated"] })]);
  const result = decide([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(result.licensed.length, 0);
  assert.equal(result.refused[0].reason, REFUSAL.NO_AFFORDANCE);
});

test("a refusal names every unmet requirement, not the first", () => {
  const corpus = createCorpus([entry()]);
  const result = decide([relation("a²", "I", "a² = I", { support_status: SUPPORT.INFERRED, context_scope: "PROOF_LOCAL" })], corpus);
  const reasons = result.refused[0].missing.map((m) => m.reason);
  assert.ok(reasons.includes(REFUSAL.SUPPORT_TOO_WEAK));
  assert.ok(reasons.includes(REFUSAL.SCOPE_NOT_GLOBAL));
  assert.ok(reasons.length >= 2, "only one reason was reported when two applied");
});

test("conditions are carried as unverifiable, never as satisfied", () => {
  const corpus = createCorpus([entry()]);
  const decision = decide([relation("γ²", "I", "γ² = I")], corpus).licensed[0];
  assert.equal(decision.unverified_conditions.length, 1);
  assert.equal(decision.unverified_conditions[0].state, CONDITION_STATE.NOT_VERIFIABLE_BY_PCS);
  assert.match(decision.limitation, /not verified the formula's conditions/);
});

test("a figure is never licensed for a variable the paper did not bind", () => {
  const corpus = createCorpus([entry({
    figureAffordances: [{ figure_kind: "TWO_OPERATOR_DIAGRAM", requires: ["$T", "$S"] }],
  })]);
  const result = decide([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(result.licensed.length, 0);
  const missing = result.refused[0].missing.find((m) => m.reason === REFUSAL.UNBOUND_VARIABLE);
  assert.ok(missing);
  assert.match(missing.detail, /\$S/);
});

test("every match ends in exactly one decision", () => {
  const corpus = createCorpus([entry()]);
  const relations = [
    relation("γ²", "I", "γ² = I"),
    relation("a²", "I", "a² = I", { context_scope: "THEOREM_HYPOTHESIS" }),
    relation("J²", "I", "J² = I"),
  ];
  const aligned = alignRelations(relations, corpus);
  const result = decideFigures(aligned, corpus);
  assert.equal(result.licensed.length + result.refused.length, aligned.matched.length);
  assert.equal(result.licensed.length, 2);
  assert.equal(result.refused.length, 1);
});
