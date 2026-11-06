/**
 * The interface contract between the canonical corpus and the figure gate.
 *
 * These fix the shape of what crosses the boundary, so the corpus lane can
 * fill in locators and verification without this side moving. Every fixture
 * here is a fixture; the production corpus is loaded from Schema V2 and is
 * currently unable to authorize anything, which these also pin.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  createCorpus, formulaEntry, FORMULA_CORPUS, CORPUS_PROVENANCE, FORMULA_DOMAIN,
  AUTHORIZATION, VERIFICATION_STATUS, corpusAuthorizationBlocks,
} from "./pcs-formula-corpus.js";
import { alignRelations, ALIGNMENT, CONDITION_MATCH, paperRelationId } from "./pcs-formula-alignment.js";
import { decideFigures, DECISION } from "./pcs-figure-decision.js";
import { SUPPORT } from "./pcs-figure-evidence-validator.js";

const INVOLUTION = { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } };

const entry = (overrides = {}) => formulaEntry({
  formulaId: "FORMULA-0001", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  statement: "T² = I", signature: INVOLUTION,
  variables: [{ name: "$T", role: "operator" }],
  conditions: ["T is a linear operator over a field of characteristic not 2"],
  figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
  provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT,
  source: "A Book, 2nd ed.", locator: "p.123 §4.2 Eq. 4.17",
  verificationStatus: VERIFICATION_STATUS.CANONICAL_VERIFIED, sourceQuality: "SOURCE_A",
  ...overrides,
});

const relation = (subject, object, expression, provenance = {}) => ({
  subject, predicate: "EQUALS", object, operands: null,
  provenance: {
    source_document: "paper.pdf", page: 2, section: "2. The Supercharge",
    normalized_expression: expression, source_text: expression,
    support_status: SUPPORT.EXPLICIT, context_scope: "GLOBAL_DEFINITION", ...provenance,
  },
});

const run = (relations, corpus, options) => {
  const aligned = alignRelations(relations, corpus);
  return { aligned, decided: decideFigures(aligned, corpus, options) };
};

// ── the alignment record carries both chains ───────────────────────────────

test("an alignment record carries every field the contract names", () => {
  const corpus = createCorpus([entry()]);
  const [hit] = alignRelations([relation("γ²", "I", "γ² = I")], corpus).matched;
  for (const field of [
    "paper_relation_id", "corpus_formula_id", "paper_expression", "canonical_expression",
    "alignment", "paper_scope", "canonical_scope", "paper_support_status",
    "corpus_verification_status", "condition_match", "authorization", "limitations",
  ]) {
    assert.ok(hit[field] !== undefined && hit[field] !== null, `missing ${field}`);
  }
  assert.equal(hit.alignment, ALIGNMENT.STRUCTURAL_MATCH);
  assert.equal(hit.paper_expression, "γ² = I");
  assert.equal(hit.canonical_expression, "T² = I");
  assert.equal(hit.paper_scope, "GLOBAL_STATEMENT");
  assert.equal(hit.canonical_scope, "CANONICAL");
});

test("neither provenance chain overwrites the other", () => {
  const corpus = createCorpus([entry()]);
  const [hit] = alignRelations([relation("γ²", "I", "γ² = I", { page: 7, section: "5. Elsewhere" })], corpus).matched;
  // Paper side.
  assert.equal(hit.page, 7);
  assert.equal(hit.section, "5. Elsewhere");
  assert.equal(hit.paper_support_status, SUPPORT.EXPLICIT);
  // Corpus side, untouched by the paper.
  assert.equal(hit.corpus_locator, "p.123 §4.2 Eq. 4.17");
  assert.equal(hit.corpus_verification_status, "CANONICAL_VERIFIED");
  assert.equal(hit.canonical_scope, "CANONICAL");
});

test("a paper relation id is stable and content derived", () => {
  const one = relation("γ²", "I", "γ² = I");
  assert.equal(paperRelationId(one), paperRelationId({ ...one }));
  assert.notEqual(paperRelationId(one), paperRelationId(relation("η²", "I", "η² = I")));
});

// ── conditions default to unverified ───────────────────────────────────────

test("a condition PCS cannot check is UNVERIFIED, never MATCHED", () => {
  const corpus = createCorpus([entry()]);
  const [hit] = alignRelations([relation("γ²", "I", "γ² = I")], corpus).matched;
  assert.equal(hit.condition_match, CONDITION_MATCH.UNVERIFIED);
  assert.notEqual(hit.condition_match, CONDITION_MATCH.MATCHED);
  assert.ok(hit.limitations.some((l) => /not independently verified canonical conditions/i.test(l)));
});

// ── the eight cases the contract asks for ──────────────────────────────────

test("A — verified, located, matched: AUTHORIZED_WITH_LIMITATION", () => {
  const corpus = createCorpus([entry()]);
  const { aligned, decided } = run([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(aligned.matched[0].authorization, AUTHORIZATION.AUTHORIZED_WITH_LIMITATION);
  assert.equal(decided.licensed.length, 1);
  assert.equal(decided.licensed[0].decision, DECISION.LICENSED);
  assert.equal(decided.licensed[0].authorization, AUTHORIZATION.AUTHORIZED_WITH_LIMITATION);
});

test("B — a formula with nothing to verify is plainly AUTHORIZED", () => {
  // Conditions are required to load, so this uses the alignment-level state
  // directly: with nothing to check, the limitation does not apply.
  const corpus = createCorpus([entry()]);
  const aligned = alignRelations([relation("γ²", "I", "γ² = I")], corpus);
  const stripped = { ...aligned.matched[0], condition_match: CONDITION_MATCH.NOT_APPLICABLE };
  const decided = decideFigures({ ...aligned, matched: [stripped] }, corpus);
  assert.equal(decided.licensed[0].authorization, AUTHORIZATION.AUTHORIZED);
});

test("C — a located-nowhere source is REJECTED_SOURCE_LOCATOR, not NO_ALIGNMENT", () => {
  const corpus = createCorpus([entry({ locator: null })]);
  // The entry cannot license, so the aligner does not reach it by default.
  const permissive = alignRelations([relation("γ²", "I", "γ² = I")], corpus, { licensingOnly: false });
  assert.equal(permissive.matched.length, 1, "the record should still be searchable");
  assert.equal(permissive.matched[0].authorization, AUTHORIZATION.REJECTED_SOURCE_LOCATOR);
  const decided = decideFigures(permissive, { get: () => corpus.entries[0] });
  assert.equal(decided.licensed.length, 0);
  const reasons = decided.refused[0].missing.map((m) => m.reason);
  assert.ok(reasons.includes(AUTHORIZATION.REJECTED_SOURCE_LOCATOR));
  assert.ok(!reasons.includes(AUTHORIZATION.REJECTED_NO_ALIGNMENT), "a located-nowhere source was reported as no alignment");
});

test("D — a corpus with no records at all is REJECTED_EMPTY_CORPUS", () => {
  const { decided } = run([relation("γ²", "I", "γ² = I")], FORMULA_CORPUS);
  assert.equal(decided.refused[0].authorization, AUTHORIZATION.REJECTED_EMPTY_CORPUS);
  assert.equal(decided.corpus_empty, true);
});

test("a corpus whose records all fail the gate is not reported as empty", () => {
  // Nine loaded records and no page numbers is a different problem from an
  // empty corpus, and sends someone to different work.
  const corpus = createCorpus([entry({ locator: null }), entry({ formulaId: "FORMULA-0002", locator: null })]);
  const { decided } = run([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(decided.corpus_empty, false);
  assert.equal(decided.refused[0].blocked_by, "BLOCKED_BY_CORPUS_EVIDENCE");
  assert.equal(decided.refused[0].records_loaded, 2);
  assert.equal(decided.refused[0].authorization, AUTHORIZATION.REJECTED_SOURCE_LOCATOR);
  assert.notEqual(decided.refused[0].authorization, AUTHORIZATION.REJECTED_EMPTY_CORPUS);
});

test("E — a loaded corpus with no match is REJECTED_NO_ALIGNMENT", () => {
  const corpus = createCorpus([entry()]);
  const { aligned, decided } = run([relation("x", "y", "x = y")], corpus);
  assert.equal(aligned.unmatched[0].authorization, AUTHORIZATION.REJECTED_NO_ALIGNMENT);
  assert.equal(decided.refused[0].authorization, AUTHORIZATION.REJECTED_NO_ALIGNMENT);
  assert.notEqual(decided.refused[0].authorization, AUTHORIZATION.REJECTED_EMPTY_CORPUS);
});

test("F — MODEL_ASSERTED is searchable and authorizes nothing", () => {
  const corpus = createCorpus([entry({ verificationStatus: VERIFICATION_STATUS.MODEL_ASSERTED })]);
  assert.equal(corpus.size, 1, "the record should still load");
  assert.equal(corpus.licensing.length, 0);
  const { decided } = run([relation("γ²", "I", "γ² = I")], corpus);
  assert.equal(decided.licensed.length, 0);
  assert.equal(decided.refused[0].authorization, AUTHORIZATION.REJECTED_VERIFICATION_STATUS);
  assert.equal(decided.refused[0].blocked_by, "BLOCKED_BY_CORPUS_EVIDENCE");
  const permissive = alignRelations([relation("γ²", "I", "γ² = I")], corpus, { licensingOnly: false });
  assert.equal(permissive.matched.length, 1, "a searchable record became unreachable");
  assert.equal(permissive.matched[0].authorization, AUTHORIZATION.REJECTED_VERIFICATION_STATUS);
});

test("G — SINGLE_SOURCE is never silently promoted", () => {
  for (const status of ["SINGLE_SOURCE", "NEEDS_VERIFICATION", "SOURCE_CONFLICT", "RESEARCH_ONLY"]) {
    const record = entry({ verificationStatus: status });
    assert.equal(record.verification_status, status, "the status was rewritten");
    assert.ok(corpusAuthorizationBlocks(record).includes(AUTHORIZATION.REJECTED_VERIFICATION_STATUS), status);
    const corpus = createCorpus([record]);
    assert.equal(run([relation("γ²", "I", "γ² = I")], corpus).decided.licensed.length, 0, status);
  }
});

test("H — a theorem assumption is REJECTED_SCOPE even with a perfect match", () => {
  const corpus = createCorpus([entry()]);
  for (const [raw, mapped] of [["THEOREM_HYPOTHESIS", "THEOREM_ASSUMPTION"], ["PROPOSITION_HYPOTHESIS", "PROPOSITION_ASSUMPTION"], ["PROOF_LOCAL", "PROOF_ASSUMPTION"]]) {
    const { aligned, decided } = run([relation("a²", "I", "a² = I", { context_scope: raw })], corpus);
    assert.equal(aligned.matched[0].paper_scope, mapped);
    assert.equal(aligned.matched[0].authorization, AUTHORIZATION.REJECTED_SCOPE, raw);
    assert.equal(decided.licensed.length, 0, raw);
    assert.ok(decided.refused[0].missing.some((m) => m.reason === AUTHORIZATION.REJECTED_SCOPE), raw);
  }
});

test("I — a malformed extractor relation never reaches authorization", () => {
  const corpus = createCorpus([entry()]);
  const malformed = [
    relation("2", "I", "0 2 = I"),
    relation("g)", "1", "Z (a, g) = 1"),
    relation("a²", "I", "Mat_n(A) , assume a² = I"),
    relation(")²", "1", "Q 1 + Q² )² = 1"),
  ];
  const { aligned, decided } = run(malformed, corpus);
  assert.equal(aligned.matched.length, 0);
  assert.equal(aligned.unreadable.length, malformed.length);
  assert.equal(decided.licensed.length, 0);
  for (const row of aligned.unreadable) assert.ok(row.reason && row.paper_relation_id);
});

test("J — a numeric right-hand side stays a candidate; a numeric subject does not", () => {
  const corpus = createCorpus([entry()]);
  // T² = 1 is a legitimate statement that simply matches no operator identity.
  const scalar = alignRelations([relation("T²", "1", "T² = 1")], corpus);
  assert.equal(scalar.unreadable.length, 0, "a legitimate scalar statement was discarded");
  assert.equal(scalar.unmatched.length, 1);
  assert.equal(scalar.matched.length, 0, "a scalar equation matched an operator identity");
  // 2² = I has a bare number as its subject and is a misparse.
  const misparse = alignRelations([relation("2²", "I", "2² = I")], corpus);
  assert.equal(misparse.matched.length, 0);
  assert.equal(misparse.unreadable.length, 1);
});

// ── the production corpus, as it actually stands ───────────────────────────

const CORPUS_ROOT = process.env.PCS_CORPUS_ROOT || "/Users/alvin/公式/physics-mathematics-corpus";
const haveCorpus = existsSync(`${CORPUS_ROOT}/canonical_v2/formulas/formulas.jsonl`);

test("the production corpus authorizes nothing, and says why", { skip: haveCorpus ? false : "corpus not on this machine" }, async () => {
  const { loadCanonicalCorpus } = await import("./scripts/canonical-formula-loader.mjs");
  const loaded = loadCanonicalCorpus(CORPUS_ROOT);
  const corpus = createCorpus(loaded.formulas.map((record) => formulaEntry({
    formulaId: record.id, name: record.canonical_name, domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
    statement: record.expression, signature: record.signature,
    conditions: record.conditions.map((c) => c.statement),
    figureAffordances: [{ figure_kind: "GENERIC", requires: [] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT,
    source: record.sources[0]?.title ?? null,
    locator: record.sources[0]?.locator ? JSON.stringify(record.sources[0].locator) : null,
    verificationStatus: record.verification_status,
    sourceQuality: record.sources[0]?.source_quality ?? null,
  })));

  assert.ok(corpus.size > 0, "the corpus failed to load at all");
  assert.equal(corpus.licensing.length, 0, "a Schema V2 record authorized a figure");

  // The reason is evidence, not parsing.
  for (const record of corpus.entries) {
    const blocks = corpusAuthorizationBlocks(record);
    assert.ok(blocks.length, `${record.formula_id} is blocked with no reason`);
    assert.ok(blocks.includes(AUTHORIZATION.REJECTED_VERIFICATION_STATUS) || blocks.includes(AUTHORIZATION.REJECTED_SOURCE_LOCATOR),
      `${record.formula_id}: ${blocks.join(", ")}`);
  }
});
