/**
 * Corpus admission and paper-to-corpus alignment.
 *
 * The corpus fixtures below are fixtures. The production corpus is empty and
 * is filled from the externally collected formula database, so nothing here
 * doubles as content.
 */
import test from "node:test";
import assert from "node:assert/strict";
import {
  FORMULA_CORPUS, CORPUS_PROVENANCE, FORMULA_DOMAIN, REJECTION,
  createCorpus, formulaEntry, validSignature,
} from "./pcs-formula-corpus.js";
import {
  alignRelations, relationSignature, termRejection, expressionRejection, unify,
  ALIGNMENT, REJECTED_RELATION,
} from "./pcs-formula-alignment.js";

const involution = (overrides = {}) => formulaEntry({
  formulaId: "LA-INVOLUTION",
  name: "Involution",
  domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  statement: "T² = I",
  signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
  variables: [{ name: "$T", role: "OPERATOR" }],
  conditions: ["T acts on a vector space over a field of characteristic not 2"],
  figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
  provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT,
  source: "FIXTURE",
  locator: "fixture §1 eq. 1",
  ...overrides,
});

const relation = (subject, predicate, object, expression, extra = {}) => ({
  subject, predicate, object, operands: null,
  provenance: {
    source_document: "fixture.pdf", page: 2, section: "2. A Section",
    normalized_expression: expression, source_text: expression,
    extraction_method: "TYPED_RELATION_RULE", confidence: 0.9,
    support_status: "EXPLICIT", context_scope: "GLOBAL_DEFINITION", ...extra,
  },
});

// ── the corpus is not authored here ────────────────────────────────────────

test("the production corpus ships empty and is filled from outside", () => {
  assert.equal(FORMULA_CORPUS.size, 0);
  assert.equal(FORMULA_CORPUS.isEmpty, true);
  assert.deepEqual(FORMULA_CORPUS.entries, []);
});

test("an entry with no locatable source licenses nothing", () => {
  const asserted = involution({ formulaId: "X", provenanceType: CORPUS_PROVENANCE.MODEL_ASSERTED, locator: null });
  assert.equal(asserted.licenses_figures, false);
  const corpus = createCorpus([asserted]);
  assert.equal(corpus.size, 1, "an unsourced entry should still be stored and visible");
  assert.equal(corpus.licensing.length, 0, "an unsourced entry was allowed to license a figure");
});

test("a reference entry without a locator is refused, not silently downgraded", () => {
  const corpus = createCorpus([involution({ locator: null })]);
  assert.equal(corpus.size, 0);
  assert.deepEqual(corpus.rejected[0].reasons, [REJECTION.NO_LOCATOR]);
});

test("a formula that offers a figure but states no condition is refused", () => {
  const corpus = createCorpus([involution({ conditions: [] })]);
  assert.deepEqual(corpus.rejected[0].reasons, [REJECTION.NO_CONDITIONS]);
});

test("refused entries are reported, never quietly dropped", () => {
  const corpus = createCorpus([involution(), involution(), { formula_id: "junk" }]);
  assert.equal(corpus.size, 1, "the duplicate was admitted twice");
  assert.equal(corpus.rejected.length, 2);
  assert.ok(corpus.rejected.some((r) => r.reasons.includes(REJECTION.DUPLICATE_ID)));
  assert.ok(corpus.rejected.some((r) => r.reasons.includes(REJECTION.NO_SIGNATURE)));
});

test("a signature outside the small language is not admitted", () => {
  assert.equal(validSignature({ predicate: "EQUALS", lhs: { op: "FOURIER_TRANSFORM", base: "$f" }, rhs: { symbol: "$g" } }), false);
  assert.equal(validSignature({ predicate: "EQUALS", lhs: { symbol: "$T" }, rhs: { atom: "IDENTITY" } }), true);
});

// ── a misread relation must not reach the corpus ───────────────────────────

test("a bare number is never a symbol", () => {
  // The earlier hand-written letter range spanned from "0" upward and admitted
  // digits, which let "0 2 = I" align as an involution.
  for (const value of ["2", "0", "123", "1"]) {
    assert.equal(termRejection(value), REJECTED_RELATION.NUMERIC_SUBJECT, value);
  }
  for (const value of ["γ", "η", "J", "Q(λ)", "a_ij"]) {
    assert.equal(termRejection(value), null, value);
  }
});

test("half a bracketed term is rejected", () => {
  assert.equal(termRejection("g)"), REJECTED_RELATION.PUNCTUATION_FRAGMENT);
  assert.equal(termRejection(")²"), REJECTED_RELATION.PUNCTUATION_FRAGMENT);
  assert.equal(termRejection("Q(λ)"), null, "a balanced term was rejected");
});

test("an expression that ran into the prose around it is rejected", () => {
  assert.equal(expressionRejection("Mat_n(A) , assume a² = I"), REJECTED_RELATION.PROSE_FRAGMENT);
  assert.equal(expressionRejection("Q 1 (λ) and Q² = Q² (λ) on H such that"), REJECTED_RELATION.PROSE_FRAGMENT);
  assert.equal(expressionRejection("γ² = I"), null);
});

test("a genuine involution reads as one, a misparse does not", () => {
  const good = relationSignature(relation("γ²", "EQUALS", "I", "γ² = I"));
  assert.deepEqual(good.signature, { predicate: "EQUALS", lhs: { op: "SQUARE", base: "γ" }, rhs: { atom: "IDENTITY" } });

  const bad = relationSignature(relation("2", "EQUALS", "I", "0 2 = I"));
  assert.equal(bad.signature, null);
  assert.equal(bad.rejected, REJECTED_RELATION.NUMERIC_SUBJECT);
});

test("a number on the right is kept as a number, never as the identity", () => {
  // "= 1" means the identity only in a context this layer cannot see, so the
  // relation is kept and simply matches nothing.
  const result = relationSignature(relation("T²", "EQUALS", "1", "T² = 1"));
  assert.equal(result.rejected, null, "a legitimate statement was thrown away");
  assert.deepEqual(result.signature.rhs, { number: 1 });
  assert.equal(unify(involution().signature, result.signature), null,
    "a scalar equation matched an operator involution");
});

test("a number as the subject is still a misparse", () => {
  const result = relationSignature(relation("2", "EQUALS", "I", "0 2 = I"));
  assert.equal(result.signature, null);
  assert.equal(result.rejected, REJECTED_RELATION.NUMERIC_SUBJECT);
});

// ── alignment ──────────────────────────────────────────────────────────────

test("an empty corpus matches nothing and says so", () => {
  const result = alignRelations([relation("γ²", "EQUALS", "I", "γ² = I")], FORMULA_CORPUS);
  assert.equal(result.corpus_empty, true);
  assert.equal(result.matched.length, 0);
  assert.equal(result.unmatched.length, 1);
  assert.equal(result.unmatched[0].status, ALIGNMENT.NO_CORPUS_MATCH);
});

test("a match binds the paper's symbol and keeps its page", () => {
  const corpus = createCorpus([involution()]);
  const result = alignRelations([relation("γ²", "EQUALS", "I", "γ² = I")], corpus);
  assert.equal(result.matched.length, 1);
  const hit = result.matched[0];
  assert.equal(hit.formula_id, "LA-INVOLUTION");
  assert.deepEqual(hit.bindings, { $T: "γ" });
  assert.equal(hit.page, 2);
  assert.equal(hit.section, "2. A Section");
  assert.equal(hit.corpus_locator, "fixture §1 eq. 1");
  assert.ok(hit.limitation, "a match was recorded with no statement of what it does not establish");
});

test("a match never upgrades what the paper claimed", () => {
  const corpus = createCorpus([involution()]);
  const hypothesis = relation("a²", "EQUALS", "I", "a² = I", { support_status: "EXPLICIT", context_scope: "THEOREM_HYPOTHESIS" });
  const [hit] = alignRelations([hypothesis], corpus).matched;
  assert.equal(hit.paper_context_scope, "THEOREM_HYPOTHESIS",
    "a theorem hypothesis was promoted to a global fact by matching the corpus");
  assert.equal(hit.paper_support_status, "EXPLICIT");
});

test("only licensing entries are aligned against by default", () => {
  const corpus = createCorpus([involution({ formulaId: "ASSERTED", provenanceType: CORPUS_PROVENANCE.MODEL_ASSERTED, locator: null })]);
  const rel = [relation("γ²", "EQUALS", "I", "γ² = I")];
  assert.equal(alignRelations(rel, corpus).matched.length, 0, "an unsourced entry matched a paper");
  assert.equal(alignRelations(rel, corpus, { licensingOnly: false }).matched.length, 1, "the entry is unreachable even when asked for");
});

test("every relation is accounted for — matched, unmatched or unreadable", () => {
  const corpus = createCorpus([involution()]);
  const relations = [
    relation("γ²", "EQUALS", "I", "γ² = I"),
    relation("a", "MEMBER_OF", "A", "a ∈ A"),
    relation("2", "EQUALS", "I", "0 2 = I"),
    relation("g)", "EQUALS", "1", "Z (a, g) = 1"),
  ];
  const result = alignRelations(relations, corpus);
  assert.equal(result.matched.length + result.unmatched.length + result.unreadable.length, relations.length);
  assert.equal(result.unreadable.length, 2);
  for (const row of result.unreadable) assert.ok(row.reason, "a relation was discarded with no reason");
});
