/**
 * The Schema V2 adapter, and the eight integration cases.
 *
 * The corpus is the source of truth; this checks the adapter carries it
 * faithfully and refuses to improve it. Fixtures below exercise the mechanism
 * and are never a source of knowledge: no fixture formula reaches the built
 * artifact, which is generated from the real corpus alone.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import {
  loadCanonicalCorpus, normalizeFormula, deriveSignature, usableLocator,
  authorizationBlocks, BLOCKED_REASON, AUTHORIZING_VERIFICATION, FORMULA_TYPE, VERIFICATION_STATUS,
} from "./scripts/canonical-formula-loader.mjs";
import { createCorpus, formulaEntry, CORPUS_PROVENANCE, FORMULA_DOMAIN } from "./pcs-formula-corpus.js";
import { alignRelations } from "./pcs-formula-alignment.js";
import { decideFigures, REFUSAL } from "./pcs-figure-decision.js";
import { SUPPORT } from "./pcs-figure-evidence-validator.js";

const CORPUS_ROOT = process.env.PCS_CORPUS_ROOT || "/Users/alvin/公式/physics-mathematics-corpus";
const haveCorpus = existsSync(`${CORPUS_ROOT}/canonical_v2/formulas/formulas.jsonl`);

/** A Schema V2 shaped record, complete enough to authorize unless broken. */
const v2 = (overrides = {}) => ({
  schema_version: "2.0",
  formula_id: "PHY-F-90001",
  canonical_name: "Involution",
  equation: "T² = I",
  formula_type: "IDENTITY",
  canonical_status: "CANONICAL_FOUNDATION",
  verification_status: "CANONICAL_VERIFIED",
  field: "Mathematics", subfield: "Linear algebra",
  assumptions: ["characteristic not 2"],
  validity_conditions: { status: "PRESENT", value: ["T is a linear operator"] },
  domain_of_validity: null,
  mathematical_structures: { status: "MISSING", value: null },
  symbols: [{ symbol: "T", meaning: "linear operator", scope: "FORMULA_LOCAL" }, { symbol: "I", meaning: "identity operator", scope: "DOMAIN_STANDARD" }],
  source_refs: [{ source_id: "SRC-90001", locator: { page: "123", section: "4.2", equation_number: "Eq. 4.17", status: "PRESENT" } }],
  legacy_ids: [], notes: {},
  ...overrides,
});

const sourceIndex = new Map([["SRC-90001", { source_id: "SRC-90001", source_quality: "SOURCE_A", title: "A Book", edition: "2nd" }]]);
const normalize = (record) => normalizeFormula(record, sourceIndex, new Map());

// ── the adapter carries, it does not improve ───────────────────────────────

test("a complete Schema V2 record authorizes", () => {
  const record = normalize(v2());
  assert.equal(record.authorize_figure, true, `blocked by ${record.blocked_reasons.join(", ")}`);
  assert.equal(record.verification_status, "CANONICAL_VERIFIED");
  assert.equal(record.sources[0].locator.page, "123");
});

test("verification status is carried through and never raised", () => {
  for (const status of VERIFICATION_STATUS) {
    const record = normalize(v2({ verification_status: status }));
    assert.equal(record.verification_status, status);
    assert.equal(record.authorize_figure, AUTHORIZING_VERIFICATION.has(status), status);
  }
});

test("only CANONICAL_VERIFIED authorizes; the rest stay searchable", () => {
  for (const status of ["SINGLE_SOURCE", "NEEDS_VERIFICATION", "SOURCE_CONFLICT", "RESEARCH_ONLY"]) {
    const record = normalize(v2({ verification_status: status }));
    assert.equal(record.authorize_figure, false, status);
    assert.ok(record.blocked_reasons.includes(BLOCKED_REASON.VERIFICATION_NOT_ELIGIBLE), status);
    assert.ok(record.expression && record.canonical_name, `${status}: the record should still be loadable and displayable`);
  }
});

test("E — a source with no locator cannot authorize, and nothing is invented", () => {
  const record = normalize(v2({ source_refs: [{ source_id: "SRC-90001", locator: { page: null, section: null, equation_number: null, status: "LOCATOR_MISSING" } }] }));
  assert.equal(record.authorize_figure, false);
  assert.ok(record.blocked_reasons.includes(BLOCKED_REASON.SOURCE_LOCATOR_MISSING));
  assert.equal(record.sources[0].locator, null, "a locator was filled in");
  assert.equal(record.sources[0].title, "A Book", "the source itself should still be reported");
});

test("any single locator field is enough to locate a passage", () => {
  for (const field of ["page", "section", "equation_number", "chapter", "theorem_number", "definition_number"]) {
    assert.ok(usableLocator({ [field]: "7" }), field);
  }
  assert.equal(usableLocator({ page: null, section: null }), null);
  assert.equal(usableLocator({}), null);
});

test("D — a formula with no condition of any kind cannot authorize", () => {
  const record = normalize(v2({ assumptions: [], validity_conditions: { status: "MISSING", value: null }, domain_of_validity: null }));
  assert.equal(record.authorize_figure, false);
  assert.ok(record.blocked_reasons.includes(BLOCKED_REASON.CONDITIONS_MISSING));
  assert.equal(record.conditions.length, 0, "a condition was written in");
});

test("conditions keep the wording and the origin the corpus gave them", () => {
  const record = normalize(v2());
  const statements = record.conditions.map((c) => c.statement);
  assert.ok(statements.includes("T is a linear operator"));
  assert.ok(statements.includes("characteristic not 2"));
  assert.ok(record.conditions.every((c) => c.origin && c.status === "SOURCE_SUPPORTED"));
});

test("classification comes from the registry vocabulary, never invented", () => {
  assert.equal(normalize(v2({ formula_type: "IDENTITY" })).classification, "IDENTITY");
  const invented = normalize(v2({ formula_type: "MY_NEW_KIND" }));
  assert.equal(invented.classification, null);
  assert.ok(invented.blocked_reasons.includes(BLOCKED_REASON.CLASSIFICATION_MISSING));
  assert.ok(FORMULA_TYPE.includes("PHENOMENOLOGICAL_MODEL") && FORMULA_TYPE.length === 15);
});

test("an unfilled mathematical_structures field stays MISSING", () => {
  assert.equal(normalize(v2()).mathematical_structures, "MISSING");
  assert.deepEqual(normalize(v2({ mathematical_structures: { status: "PRESENT", value: [{ type: "INVOLUTION", role: "structural_relation" }] } })).mathematical_structures,
    [{ type: "INVOLUTION", role: "structural_relation" }]);
});

test("symbol semantics must be sufficient to match on", () => {
  const record = normalize(v2({ symbols: [{ symbol: "T", scope: "FORMULA_LOCAL" }] }));
  assert.ok(record.blocked_reasons.includes(BLOCKED_REASON.SYMBOL_SEMANTICS_INSUFFICIENT));
});

// ── signatures are read, not composed ──────────────────────────────────────

test("C — a trailing exponent belongs to its token, not the whole expression", () => {
  // "-G m1 m2 r_hat / r^2" once read as the square of everything before "^2".
  const signature = deriveSignature("F = -G m1 m2 r_hat / r^2");
  assert.notEqual(signature.rhs.op, "SQUARE", "a compound expression was read as a square");
  assert.equal(signature.rhs.compound, true);
  assert.deepEqual(deriveSignature("T² = I"), { predicate: "EQUALS", lhs: { op: "SQUARE", base: "T" }, rhs: { atom: "IDENTITY" } });
});

test("an equation the reader cannot express yields no signature at all", () => {
  for (const equation of ["", "no equals sign here", "= 5", "3 = 4"]) {
    assert.equal(deriveSignature(equation), null, JSON.stringify(equation));
  }
  const record = normalize(v2({ equation: "no equals sign here" }));
  assert.ok(record.blocked_reasons.includes(BLOCKED_REASON.SIGNATURE_NOT_DERIVABLE));
});

// ── the eight integration cases, through the whole chain ───────────────────

const paperRelation = (subject, object, expression, provenance = {}) => ({
  subject, predicate: "EQUALS", object, operands: null,
  provenance: {
    source_document: "paper.pdf", page: 2, section: "2. A Section",
    normalized_expression: expression, source_text: expression,
    support_status: SUPPORT.EXPLICIT, context_scope: "GLOBAL_DEFINITION", ...provenance,
  },
});

/** Bridges an adapter record into the corpus the aligner consumes. */
const asCorpusEntry = (record) => formulaEntry({
  formulaId: record.id, name: record.canonical_name, domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  statement: record.expression, signature: record.signature,
  variables: record.symbols.map((s) => ({ name: s.symbol, role: s.meaning })),
  conditions: record.conditions.map((c) => c.statement),
  figureAffordances: record.authorize_figure ? [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }] : [],
  provenanceType: record.authorize_figure ? CORPUS_PROVENANCE.REFERENCE_TEXT : CORPUS_PROVENANCE.MODEL_ASSERTED,
  source: record.sources[0]?.title ?? null,
  locator: record.sources[0]?.locator ? JSON.stringify(record.sources[0].locator) : null,
});

const withSignature = (sig) => normalize(v2({ equation: sig }));

test("A — an exact valid match aligns and is authorized", () => {
  const record = withSignature("$T² = I");
  // The corpus entry carries a variable pattern; the paper supplies the symbol.
  const entry = formulaEntry({
    ...asCorpusEntry(record),
    formulaId: "PHY-F-90001",
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
    conditions: ["T is a linear operator"],
    figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, locator: "p.123 §4.2 Eq. 4.17", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
    domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  });
  const corpus = createCorpus([entry]);
  const result = decideFigures(alignRelations([paperRelation("γ²", "I", "γ² = I")], corpus), corpus);
  assert.equal(result.licensed.length, 1);
  assert.equal(result.licensed[0].entity, "γ");
});

test("B — algebraically similar but semantically different does not match", () => {
  const entry = formulaEntry({
    formulaId: "PHY-F-90002", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
    conditions: ["stated"], figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, locator: "p.1", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
  });
  const corpus = createCorpus([entry]);
  // Same shape, different predicate: a commutator is not an equality.
  const commutator = { ...paperRelation("γ²", "I", "[γ², I]"), predicate: "COMMUTATOR" };
  assert.equal(alignRelations([commutator], corpus).matched.length, 0);
  // Same predicate, different right-hand side.
  assert.equal(alignRelations([paperRelation("γ²", "A", "γ² = A")], corpus).matched.length, 0);
});

test("C — a scalar equation does not match an operator identity", () => {
  const corpus = createCorpus([formulaEntry({
    formulaId: "PHY-F-90003", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
    conditions: ["stated"], figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, locator: "p.1", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
  })]);
  assert.equal(alignRelations([paperRelation("x²", "1", "x² = 1")], corpus).matched.length, 0,
    "a scalar equation matched an operator identity");
});

test("F — a record that cannot authorize is searchable but licenses nothing", () => {
  const record = normalize(v2({ verification_status: "MODEL_ASSERTED" }));
  const corpus = createCorpus([asCorpusEntry(record)]);
  assert.equal(corpus.size, 1, "the record should still be loadable and searchable");
  assert.equal(corpus.licensing.length, 0);
  const result = decideFigures(alignRelations([paperRelation("γ²", "I", "γ² = I")], corpus), corpus);
  assert.equal(result.licensed.length, 0);
  assert.equal(result.corpus_empty, false, "a searchable record was reported as an empty corpus");
  assert.equal(result.refused[0].blocked_by, "BLOCKED_BY_CORPUS_EVIDENCE");
});

test("G — a corpus match cannot upgrade a paper's theorem assumption", () => {
  const corpus = createCorpus([formulaEntry({
    formulaId: "PHY-F-90004", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
    conditions: ["stated"], figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, locator: "p.1", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
  })]);
  const aligned = alignRelations([paperRelation("a²", "I", "a² = I", { context_scope: "THEOREM_HYPOTHESIS" })], corpus);
  assert.equal(aligned.matched[0].paper_context_scope, "THEOREM_HYPOTHESIS", "the paper's scope was overwritten");
  const result = decideFigures(aligned, corpus);
  assert.equal(result.licensed.length, 0);
  assert.ok(result.refused[0].missing.some((m) => m.reason === REFUSAL.SCOPE_NOT_GLOBAL));
});

test("H — malformed extractor output is rejected before it reaches the corpus", () => {
  const corpus = createCorpus([formulaEntry({
    formulaId: "PHY-F-90005", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
    signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
    conditions: ["stated"], figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
    provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, locator: "p.1", verificationStatus: "CANONICAL_VERIFIED", sourceQuality: "SOURCE_A",
  })]);
  const malformed = [
    paperRelation("2", "I", "0 2 = I"),
    paperRelation("g)", "1", "Z (a, g) = 1"),
    paperRelation("a²", "I", "Mat_n(A) , assume a² = I"),
  ];
  const aligned = alignRelations(malformed, corpus);
  assert.equal(aligned.matched.length, 0, "a misread relation reached the corpus");
  assert.equal(aligned.unreadable.length, 3);
});

// ── the real corpus ────────────────────────────────────────────────────────

test("the real Schema V2 corpus loads, and nothing about it is improved", { skip: haveCorpus ? false : "corpus not on this machine" }, () => {
  const loaded = loadCanonicalCorpus(CORPUS_ROOT);
  assert.equal(loaded.schema_version, "2.0");
  assert.ok(loaded.formulas.length > 0);

  for (const record of loaded.formulas) {
    assert.ok(record.id?.startsWith("PHY-F-"), record.id);
    // Every blocked record must say why, and every authorized one must have
    // the four things that make a figure traceable.
    if (record.authorize_figure) {
      assert.ok(record.sources.some((s) => s.locator));
      assert.ok(record.conditions.length);
      assert.equal(record.verification_status, "CANONICAL_VERIFIED");
      assert.ok(record.signature);
    } else {
      assert.ok(record.blocked_reasons.length, `${record.id} is blocked with no reason`);
    }
    // Nothing invented.
    for (const source of record.sources) {
      if (source.locator_status === "LOCATOR_MISSING") assert.equal(source.locator, null, `${record.id}: a locator appeared`);
    }
  }
});

test("F = ma and F = dp/dt stay two records joined by an edge", { skip: haveCorpus ? false : "corpus not on this machine" }, () => {
  const loaded = loadCanonicalCorpus(CORPUS_ROOT);
  const general = loaded.formulas.find((f) => f.expression === "F = dp/dt");
  const special = loaded.formulas.find((f) => f.expression === "F = m a");
  assert.ok(general && special, "the two Newton records are not both present");
  assert.notEqual(general.id, special.id, "the loader merged them");
  assert.equal(special.classification, "SPECIAL_CASE");
  assert.ok(special.conditions.some((c) => /constant mass|mass is constant/i.test(c.statement)),
    `the constant-mass condition was lost: ${special.conditions.map((c) => c.statement).join("; ")}`);

  const edge = loaded.relations.find((r) => r.source === special.id && r.target === general.id);
  assert.ok(edge, "no edge joins the special case to the general form");
  assert.equal(edge.relation, "SPECIAL_CASE_OF");
});

test("every relation endpoint resolves to a record", { skip: haveCorpus ? false : "corpus not on this machine" }, () => {
  const loaded = loadCanonicalCorpus(CORPUS_ROOT);
  const ids = new Set(loaded.formulas.map((f) => f.id));
  for (const relation of loaded.relations) {
    assert.ok(ids.has(relation.source), `dangling source ${relation.source}`);
    if (relation.target_resolved) assert.ok(ids.has(relation.target), `dangling target ${relation.target}`);
  }
  // An unmapped legacy predicate is kept as RELATED_TO rather than guessed.
  for (const relation of loaded.relations) {
    if (!relation.predicate_mapped) assert.equal(relation.relation, "RELATED_TO", relation.original_predicate);
  }
});

test("no fixture formula reaches the built artifact", { skip: haveCorpus ? false : "corpus not on this machine" }, () => {
  const loaded = loadCanonicalCorpus(CORPUS_ROOT);
  const text = JSON.stringify(loaded.formulas);
  for (const leak of ["PHY-F-90001", "PHY-F-90002", "γ² = I", "η² = I", "J² = I", "FIXTURE"]) {
    assert.ok(!text.includes(leak), `fixture content leaked into the corpus load: ${leak}`);
  }
});
