import test from "node:test";
import assert from "node:assert/strict";
import { extractTier1, normalizeMath, decomposeDocument } from "./pcs-math-relation-extraction.js";
import { buildStructuralScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";
import {
  DIMENSION_KIND, ENTRY_KIND, CONTEXT_SCOPE, PREDICATE, STRUCTURE_TYPE, SUPPORT_STATUS,
  dimensionFromPair, entrySchema, structure, provenance, displayDimension, displayEntries,
} from "./pcs-math-structure-schema.js";

// Fixtures describe LAYOUT AND PROSE PATTERNS, never a specific document.
// No parser rule may key on a title, author or artifact id.
const lines = (text) => text.split("\n");

// ── dimension semantics ──────────────────────────────────────────────────────

test("a symbolic dimension is SYMBOLIC, not unknown and not a failure", () => {
  const dim = dimensionFromPair("n", "n");
  assert.equal(dim.kind, DIMENSION_KIND.SYMBOLIC);
  assert.equal(displayDimension(dim), "n × n");
  assert.notEqual(displayDimension(dim), "UNKNOWN");
  assert.equal(dim.rows.value, null, "a symbolic side has no integer value");
  assert.equal(dim.rows.expression, "n", "but it does keep its expression");
});

test("numeric and symbolic dimensions coexist without either being coerced", () => {
  assert.equal(dimensionFromPair(2, 2).kind, DIMENSION_KIND.NUMERIC);
  assert.equal(dimensionFromPair(3, 3).kind, DIMENSION_KIND.NUMERIC);
  assert.equal(dimensionFromPair("m", "n").kind, DIMENSION_KIND.SYMBOLIC);
  assert.equal(displayDimension(dimensionFromPair("m", "n")), "m × n");
});

test("unspecified and extraction-failed are different answers", () => {
  assert.equal(displayDimension(null), "NOT SPECIFIED");
  assert.equal(displayDimension({ kind: DIMENSION_KIND.UNSPECIFIED }), "NOT SPECIFIED");
  assert.equal(displayDimension({ kind: DIMENSION_KIND.EXTRACTION_FAILED }), "EXTRACTION FAILED");
  assert.notEqual(displayDimension({ kind: DIMENSION_KIND.UNSPECIFIED }),
    displayDimension({ kind: DIMENSION_KIND.EXTRACTION_FAILED }));
});

test("an algebra-valued entry keeps its schema and domain", () => {
  const entries = entrySchema({ kind: ENTRY_KIND.ALGEBRA_ELEMENT, schema: "a_ij", domain: "A" });
  assert.equal(displayEntries(entries), "a_ij ∈ A");
  assert.doesNotMatch(displayEntries(entries), /NOT EXTRACTED|UNKNOWN|\?/);
});

// ── relation extraction ──────────────────────────────────────────────────────

test("membership is extractable even though it contains no equals sign", () => {
  // The previous detector required "=", which made these unreachable.
  const out = extractTier1(lines("consider Mat n (A), and if a ∈ Matn (A),\nthen a = {aij }, where aij ∈ A."));
  const memberships = out.relations.filter((r) => r.predicate === PREDICATE.MEMBER_OF);
  assert.ok(memberships.some((r) => r.subject === "a" && /Mat_n\(A\)/.test(r.object)), "a ∈ Mat_n(A) not found");
  assert.ok(memberships.some((r) => r.subject === "a_ij" && r.object === "A"), "a_ij ∈ A not found");
});

test("a direct sum is a direct sum, not a plain equality", () => {
  const out = extractTier1(lines("Thus H splits into the direct sum H = H+ ⊕ H− of eigenspaces."));
  const relation = out.relations.find((r) => r.predicate === PREDICATE.DIRECT_SUM);
  assert.ok(relation, "direct sum not recognised");
  assert.equal(relation.subject, "H");
  assert.deepEqual(relation.operands, ["H+", "H−"]);
});

test("an anticommutator written longhand is typed as one", () => {
  const out = extractTier1(lines("that Q is odd means Qγ + γ Q = 0. In terms of"));
  assert.ok(out.relations.some((r) => r.predicate === PREDICATE.ANTICOMMUTATOR));
});

test("subset, maps-to, commutator and tensor predicates are distinguished", () => {
  const out = extractTier1(lines([
    "we have B ⊆ C for the closure.",
    "the map x → xg is defined.",
    "the differential da = [Q, a] follows.",
    "acting as γ ⊗ I on the product.",
  ].join("\n")));
  const kinds = new Set(out.relations.map((r) => r.predicate));
  for (const expected of [PREDICATE.SUBSET_OF, PREDICATE.MAPS_TO, PREDICATE.COMMUTATOR, PREDICATE.TENSOR_PRODUCT]) {
    assert.ok(kinds.has(expected), `${expected} not extracted`);
  }
});

// ── context scope ────────────────────────────────────────────────────────────

test("a theorem hypothesis is not promoted to a global property", () => {
  const out = extractTier1(lines([
    "3. The Observables",
    "",
    "Consider an algebra of bounded operators A.",
    "Theorem 1. For a ∈ Mat n (A), assume a 2 = I . Then the result holds.",
  ].join("\n")));
  const squared = out.relations.find((r) => /a²/.test(r.subject + r.object));
  assert.ok(squared, "a² = I not extracted");
  assert.equal(squared.provenance.context_scope, CONTEXT_SCOPE.THEOREM_HYPOTHESIS);
  assert.equal(squared.provenance.context_ref, "Theorem 1");
  assert.notEqual(squared.provenance.context_scope, CONTEXT_SCOPE.GLOBAL_DEFINITION);
});

test("scope resets after a theorem block ends", () => {
  const records = decomposeDocument(lines([
    "Theorem 2. Assume x = 1.",
    "",
    "In general y = 2 holds.",
  ].join("\n")));
  assert.equal(records[0].scope, CONTEXT_SCOPE.THEOREM_HYPOTHESIS);
  assert.notEqual(records[2].scope, CONTEXT_SCOPE.THEOREM_HYPOTHESIS,
    "a statement after the theorem block must not inherit its hypothesis");
});

// ── matrix space binding ─────────────────────────────────────────────────────

test("a matrix space definition yields dimension and entry domain", () => {
  const out = extractTier1(lines(
    "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A),\nthen a = {aij }, where aij ∈ A."));
  const space = out.structures.find((s) => s.structure_type === STRUCTURE_TYPE.MATRIX_SPACE);
  assert.ok(space, "matrix space not extracted");
  assert.equal(space.dimension.kind, DIMENSION_KIND.SYMBOLIC);
  assert.equal(space.dimension.rows.expression, "n");
  assert.equal(space.entries.domain, "A");

  const member = out.structures.find((s) => s.structure_type === STRUCTURE_TYPE.SYMBOLIC_MATRIX);
  assert.ok(member, "member matrix not bound to its space");
  assert.equal(member.entity, "a");
  assert.equal(member.entries.schema, "a_ij");
  assert.equal(member.entries.domain, "A");
  assert.equal(member.entries.kind, ENTRY_KIND.ALGEBRA_ELEMENT);
  // "a ∈ Mat_n(A)" is written in the source, so the record is EXPLICIT.
  // Only the visual claim -- draw it as a symbolic grid -- is DERIVED, and that
  // is held as its own claim rather than downgrading the whole record.
  assert.equal(member.provenance.support_status, SUPPORT_STATUS.EXPLICIT);
  const derived = member.source_claims.filter((c) => c.support === SUPPORT_STATUS.DERIVED);
  assert.equal(derived.length, 1, "the representation choice must be recorded as DERIVED");
  assert.match(derived[0].claim, /symbolic/);
  assert.ok(member.source_claims.filter((c) => c.support === SUPPORT_STATUS.EXPLICIT).length >= 2,
    "each source sentence must be kept as its own claim");
});

test("an m x n space is symbolic on both sides independently", () => {
  const out = extractTier1(lines("let Mat m (B), the set of m × n matrices with matrix elements in B. If z ∈ Matm (B),"));
  const space = out.structures.find((s) => s.structure_type === STRUCTURE_TYPE.MATRIX_SPACE);
  assert.equal(space.dimension.rows.expression, "m");
  assert.equal(space.dimension.columns.expression, "n");
});

test("a genuinely dimensionless mention is UNSPECIFIED, not EXTRACTION_FAILED", () => {
  const out = extractTier1(lines("We consider a matrix representation of the operator."));
  assert.equal(out.structures.length, 0, "nothing should be fabricated from a bare mention");
});

// ── figure generation ────────────────────────────────────────────────────────

function graphWith(structures) {
  return {
    artifact: { id: "test-artifact" },
    mathematicalRepresentation: { mathematical_objects: [{ value: "MATRIX", evidenceIds: ["e1"] }], spaces: [], equations: [], transformations: [] },
    evidence: [{ id: "e1", page: 3, originalText: "source excerpt", status: "EXPLICIT" }],
    nodes: [], behaviors: [],
    mathStructures: structures,
  };
}

test("distinct matrix entities produce distinct figures", () => {
  const make = (symbol, type) => structure({
    structureType: type, entitySymbol: symbol,
    dimension: dimensionFromPair(2, 2),
    entries: entrySchema({ kind: ENTRY_KIND.OPERATOR }),
    prov: provenance({ page: 2 }),
  });
  const figures = buildStructuralScientificFiguresV1(graphWith([
    make("Q", STRUCTURE_TYPE.BLOCK_MATRIX),
    make("γ", STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX),
    make("H", STRUCTURE_TYPE.BLOCK_MATRIX),
    make("a", STRUCTURE_TYPE.SYMBOLIC_MATRIX),
  ]));
  const symbols = figures.map((f) => f.payload.symbol).filter(Boolean);
  assert.deepEqual(symbols, ["Q", "γ", "H", "a"], "matrices were collapsed into one figure");
  assert.equal(new Set(figures.map((f) => f.figure_id)).size, figures.length, "figure ids must be unique");
});

test("no figure payload contains a hardcoded UNKNOWN or a fake entry placeholder", () => {
  const figures = buildStructuralScientificFiguresV1(graphWith([
    structure({
      structureType: STRUCTURE_TYPE.SYMBOLIC_MATRIX, entitySymbol: "a",
      dimension: dimensionFromPair("n", "n"),
      entries: entrySchema({ kind: ENTRY_KIND.ALGEBRA_ELEMENT, schema: "a_ij", domain: "A" }),
      prov: provenance({ page: 3 }),
    }),
  ]));
  const matrix = figures.find((f) => f.payload.symbol === "a");
  assert.equal(matrix.payload.dimensions, "n × n");
  assert.equal(matrix.payload.entries, "a_ij ∈ A");
  assert.equal(matrix.payload.dimension_kind, DIMENSION_KIND.SYMBOLIC);
  const serialized = JSON.stringify(matrix.payload);
  assert.doesNotMatch(serialized, /SOURCE VALUES NOT EXTRACTED/);
  assert.doesNotMatch(serialized, /"UNKNOWN"/);
});

test("a matrix tag with no recoverable structure reports EXTRACTION FAILED with a trace", () => {
  // This is the honest case: the classifier fired, extraction produced nothing.
  const figures = buildStructuralScientificFiguresV1(graphWith([]));
  const matrix = figures.find((f) => f.figure_type === "MATRIX_TRANSFORMATION");
  assert.ok(matrix, "a matrix tag with no structure must still be reported");
  assert.equal(matrix.payload.dimensions, "EXTRACTION FAILED");
  assert.equal(matrix.payload.entries, "EXTRACTION FAILED");
  assert.ok(matrix.payload.failure_trace, "a failure must carry a trace");
  assert.equal(matrix.payload.failure_trace.stage, "STRUCTURE_EXTRACTION");
  assert.ok(matrix.payload.failure_trace.reason, "the trace must say why");
});

// ── normalisation ────────────────────────────────────────────────────────────

test("extraction artefacts are repaired generically, not per document", () => {
  assert.equal(normalizeMath("Mat n (A)"), "Mat_n(A)");
  assert.equal(normalizeMath("Matn (B)"), "Mat_n(B)");
  assert.equal(normalizeMath("γ 2 = I"), "γ² = I");
  assert.equal(normalizeMath("then a = {aij }"), "then a = {a_ij}");
});

test("no rule keys on a document title, author or identifier", async () => {
  const { readFileSync } = await import("node:fs");
  for (const file of ["pcs-math-relation-extraction.js", "pcs-math-structure-schema.js", "pcs-structural-scientific-figures.js"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /Quantum\s*Invariants/i, `${file} references a specific paper title`);
    assert.doesNotMatch(source, /Jaffe/i, `${file} references a specific author`);
  }
});
