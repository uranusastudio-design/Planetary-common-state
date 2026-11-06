/**
 * The last step: an authorized decision becomes geometry, and nothing else does.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { buildLicensedFigure, buildLicensedFigures, BUILD, NOT_FIXED, IMPLEMENTED_FIGURE_KINDS } from "./pcs-licensed-figure.js";
import { createCorpus, formulaEntry, FORMULA_CORPUS, CORPUS_PROVENANCE, FORMULA_DOMAIN, AUTHORIZATION, VERIFICATION_STATUS } from "./pcs-formula-corpus.js";
import { alignRelations } from "./pcs-formula-alignment.js";
import { decideFigures } from "./pcs-figure-decision.js";
import { SUPPORT } from "./pcs-figure-evidence-validator.js";

const entry = (overrides = {}) => formulaEntry({
  formulaId: "FORMULA-0001", name: "Involution", domain: FORMULA_DOMAIN.LINEAR_ALGEBRA,
  statement: "T² = I",
  signature: { predicate: "EQUALS", lhs: { op: "SQUARE", base: "$T" }, rhs: { atom: "IDENTITY" } },
  conditions: ["T is a linear operator over a field of characteristic not 2"],
  figureAffordances: [{ figure_kind: "EIGENSPACE_DECOMPOSITION", requires: ["$T"] }],
  provenanceType: CORPUS_PROVENANCE.REFERENCE_TEXT, source: "A Book", locator: "p.123 §4.2",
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

const decideFrom = (relations, corpus) => decideFigures(alignRelations(relations, corpus), corpus);
const oneFigure = (corpus = createCorpus([entry()])) =>
  buildLicensedFigure(decideFrom([relation("γ²", "I", "γ² = I")], corpus).licensed[0]);

test("an authorized decision produces geometry, deterministically", () => {
  const figure = oneFigure();
  assert.equal(figure.status, BUILD.BUILT);
  assert.equal(figure.entity, "γ");
  assert.ok(figure.geometry.length > 0);
  assert.deepEqual(JSON.stringify(oneFigure().geometry), JSON.stringify(figure.geometry));
});

test("nothing is drawn from a refusal", () => {
  const refused = decideFrom([relation("γ²", "I", "γ² = I")], FORMULA_CORPUS).refused[0];
  const figure = buildLicensedFigure(refused);
  assert.equal(figure.status, BUILD.NOT_AUTHORIZED);
  assert.deepEqual(figure.geometry, []);
  assert.equal(buildLicensedFigure(null).status, BUILD.NOT_AUTHORIZED);
  assert.equal(buildLicensedFigure(undefined).geometry.length, 0);
});

test("a theorem assumption draws nothing, however good the match", () => {
  const corpus = createCorpus([entry()]);
  const decided = decideFrom([relation("a²", "I", "a² = I", { context_scope: "THEOREM_HYPOTHESIS" })], corpus);
  const result = buildLicensedFigures(decided);
  assert.equal(result.built.length, 0);
  assert.equal(result.authorized, 0);
});

test("a figure kind with no renderer is reported, never skipped", () => {
  const corpus = createCorpus([entry({ figureAffordances: [{ figure_kind: "PHASE_PORTRAIT", requires: ["$T"] }] })]);
  const decision = decideFrom([relation("γ²", "I", "γ² = I")], corpus).licensed[0];
  const figure = buildLicensedFigure(decision);
  assert.equal(figure.status, BUILD.RENDERER_NOT_IMPLEMENTED);
  assert.deepEqual(figure.geometry, []);
  assert.ok(figure.implemented.includes("EIGENSPACE_DECOMPOSITION"));

  const result = buildLicensedFigures({ licensed: [decision], refused: [] });
  assert.equal(result.built.length, 0);
  assert.equal(result.unrendered, 1, "an authorized figure that drew nothing went unreported");
});

test("a decision that bound no symbol draws nothing", () => {
  const corpus = createCorpus([entry()]);
  const decision = decideFrom([relation("γ²", "I", "γ² = I")], corpus).licensed[0];
  const figure = buildLicensedFigure({ ...decision, entity: null });
  assert.equal(figure.status, BUILD.BINDING_MISSING);
  assert.deepEqual(figure.geometry, []);
});

// ── what the picture may and may not say ───────────────────────────────────

test("no drawn quantity claims a size the sources did not fix", () => {
  const figure = oneFigure();
  for (const object of figure.geometry) {
    if ("dimension" in object) assert.equal(object.dimension, NOT_FIXED, `${object.role} claimed a dimension`);
  }
  assert.ok(figure.limitations.some((l) => /same size because no dimension is fixed/i.test(l)),
    "two equal boxes were drawn with no statement that equality is not meant");
});

test("the figure says an eigenspace may be empty", () => {
  const figure = oneFigure();
  const eigenspaces = figure.geometry.filter((o) => o.role === "eigenspace");
  assert.equal(eigenspaces.length, 2);
  for (const space of eigenspaces) assert.equal(space.may_be_empty, true);
  assert.ok(figure.limitations.some((l) => /may be empty/i.test(l)));
});

test("no orthogonality and no basis are implied", () => {
  const figure = oneFigure();
  const serialised = JSON.stringify(figure.geometry);
  assert.doesNotMatch(serialised, /orthogonal|basis|inner_product/i);
  assert.ok(figure.limitations.some((l) => /orthogonality/i.test(l)));
  assert.ok(figure.limitations.some((l) => /basis/i.test(l)));
});

test("what the corpus affords is kept apart from what the paper stated", () => {
  const figure = oneFigure();
  assert.deepEqual(figure.asserts, ["the space splits into a +1 part and a -1 part"]);
  assert.equal(figure.paper_provenance.expression, "γ² = I");
  assert.equal(figure.corpus_provenance.canonical_expression, "T² = I");
  assert.notEqual(figure.paper_provenance.expression, figure.corpus_provenance.canonical_expression);
});

test("both provenance chains reach the picture intact", () => {
  const figure = oneFigure();
  for (const field of ["relation_id", "expression", "page", "section", "scope", "support_status"]) {
    assert.ok(figure.paper_provenance[field] !== undefined && figure.paper_provenance[field] !== null, `paper ${field}`);
  }
  for (const field of ["formula_id", "canonical_expression", "locator", "verification_status", "source_quality", "scope"]) {
    assert.ok(figure.corpus_provenance[field] !== undefined && figure.corpus_provenance[field] !== null, `corpus ${field}`);
  }
  assert.equal(figure.corpus_provenance.verification_status, "CANONICAL_VERIFIED");
  assert.equal(figure.authorization, AUTHORIZATION.AUTHORIZED_WITH_LIMITATION);
});

test("the unverified condition travels onto the figure", () => {
  const figure = oneFigure();
  assert.equal(figure.condition_match, "UNVERIFIED");
  assert.ok(figure.limitations.some((l) => /not independently verified canonical conditions/i.test(l)));
  assert.ok(figure.unverified_conditions.length > 0);
});

test("every implemented renderer states what it does not establish", () => {
  assert.ok(IMPLEMENTED_FIGURE_KINDS.length > 0);
  const corpus = createCorpus([entry()]);
  for (const kind of IMPLEMENTED_FIGURE_KINDS) {
    const decision = { ...decideFrom([relation("γ²", "I", "γ² = I")], corpus).licensed[0], figure_kind: kind };
    const figure = buildLicensedFigure(decision);
    assert.equal(figure.status, BUILD.BUILT, kind);
    assert.ok(figure.limitations.length >= 3, `${kind} states too little about its own limits`);
    assert.ok(figure.asserts.length >= 1, `${kind} claims nothing at all`);
  }
});

test("the production corpus draws nothing", () => {
  const result = buildLicensedFigures(decideFrom([relation("γ²", "I", "γ² = I")], FORMULA_CORPUS));
  assert.equal(result.built.length, 0);
  assert.equal(result.authorized, 0);
  assert.equal(result.unrendered, 0, "nothing was authorized, so nothing should be unrendered either");
});
