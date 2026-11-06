/**
 * End-to-end: artifact -> bridge -> structure records -> figure payload -> view model.
 * Exercises the same seams the browser upload path uses, not the modules alone.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { extractStructures } from "./pcs-math-structure-bridge.js";
import { buildStructuralScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";
import { tokensFromLayoutText } from "./pcs-matrix-layout-reconstruction.js";

// A layout pattern, not a document: prose stating a matrix space, plus a
// displayed pair of matrices printed side by side.
const PAPER = [
  "2. The Supercharge",
  "",
  "self-adjoint operator γ on H for which γ 2 = I .",
  "Thus H splits into the direct sum H = H+ ⊕ H− of eigenspaces of γ . The statement",
  "that Q is odd means Qγ + γ Q = 0. In terms of the direct sum decomposition,",
  "                                  0 Q∗+             I 0",
  "                         Q=               and γ =           .                  (2.1)",
  "                                 Q+ 0                0 −I",
  "",
  "3. The Observables",
  "",
  "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A),",
  "then a = {aij }, where aij ∈ A. Use the shorthand ab ∈ Matn (A) to denote the matrix",
  "with entries (ab)ij = k=1 aik bkj ∈ A. Define the differential of a element a ∈ A by",
  "",
  "Theorem 1. For a ∈ Mat n (A), assume a 2 = I . Then the result is independent of λ.",
];

function ingest(lines) {
  // Mirrors what readPaperFile/normalizePdfPages hand to buildResearchGraph.
  const artifact = { title: "fixture", text: lines.join("\n"), layoutTokens: tokensFromLayoutText(lines, { page: 2 }) };
  const extracted = extractStructures(artifact);
  const graph = {
    artifact: { id: "fixture-artifact" },
    mathematicalRepresentation: { mathematical_objects: [{ value: "MATRIX", evidenceIds: ["e1"] }], spaces: [], equations: [], transformations: [] },
    evidence: [{ id: "e1", page: 2, originalText: "excerpt" }],
    nodes: [], behaviors: [],
    mathStructures: extracted.structures,
  };
  return { extracted, figures: buildStructuralScientificFiguresV1(graph) };
}

test("a symbolic n x n survives the whole chain to the figure payload", () => {
  const { figures } = ingest(PAPER);
  const a = figures.find((figure) => figure.payload.symbol === "a");
  assert.ok(a, "the member matrix never reached figure generation");
  assert.equal(a.payload.dimensions, "n × n");
  assert.equal(a.payload.dimension_kind, "SYMBOLIC");
  assert.equal(a.payload.entry_schema, "a_ij");
  assert.equal(a.payload.entry_domain, "A");
  assert.equal(a.payload.entries, "a_ij ∈ A", "the entry domain was lost between layers");
});

test("exact reconstructed cells reach the renderer payload unchanged", () => {
  const { figures } = ingest(PAPER);
  const cellsOf = (symbol) => figures.find((f) => f.payload.symbol === symbol)?.payload.cells?.map((row) => row.map((cell) => cell.expression));
  assert.deepEqual(cellsOf("Q"), [["0", "Q∗+"], ["Q+", "0"]]);
  assert.deepEqual(cellsOf("γ"), [["I", "0"], ["0", "−I"]]);
});

test("distinct matrices do not collapse into a single figure", () => {
  const { figures } = ingest(PAPER);
  const symbols = figures.map((figure) => figure.payload.symbol).filter(Boolean);
  for (const expected of ["a", "Q", "γ"]) assert.ok(symbols.includes(expected), `${expected} missing`);
  assert.equal(new Set(figures.map((f) => f.figure_id)).size, figures.length, "figure ids collided");
});

test("γ is typed as a grading matrix and Q as a general block matrix", () => {
  const { figures } = ingest(PAPER);
  assert.equal(figures.find((f) => f.payload.symbol === "γ").figure_type, "GRADING_MATRIX");
  assert.equal(figures.find((f) => f.payload.symbol === "Q").figure_type, "BLOCK_OPERATOR_MATRIX");
});

test("a theorem hypothesis stays scoped after passing through the bridge", () => {
  const { extracted } = ingest(PAPER);
  const squared = extracted.relations.find((r) => /a²/.test(r.subject + r.object));
  assert.ok(squared);
  assert.equal(squared.provenance.context_scope, "THEOREM_HYPOTHESIS");
  assert.equal(squared.provenance.context_ref, "Theorem 1");
});

test("no source-supported figure payload contains UNKNOWN or a fake entry placeholder", () => {
  const { figures } = ingest(PAPER);
  const serialized = JSON.stringify(figures.map((figure) => figure.payload));
  assert.doesNotMatch(serialized, /"UNKNOWN"/);
  assert.doesNotMatch(serialized, /SOURCE VALUES NOT EXTRACTED/);
});

test("an explicit relation is kept even when its layout cannot be rebuilt", () => {
  // The displayed matrix is mangled beyond reconstruction, but the relation
  // itself is stated in prose and must survive.
  const { extracted } = ingest([
    "The operator Q is the supercharge and its square",
    "                    ∗",
    "                      W+ W+     0",
    "        H =Q = 2",
    "                         0    W+ W∗+",
    "We therefore have H = Q 2 as an operator identity.",
  ]);
  const relation = extracted.relations.find((r) => r.subject === "H" && /Q²/.test(r.object));
  assert.ok(relation, "the explicit relation was dropped because its layout failed");
  assert.equal(relation.provenance.support_status, "EXPLICIT");
});

test("coverage reports what was reconstructed and what was gated", () => {
  const { extracted } = ingest(PAPER);
  assert.ok(extracted.coverage.layout_tokens > 0, "layout geometry never reached the bridge");
  assert.equal(extracted.coverage.matrices_reconstructed, 2);
  assert.ok(Number.isFinite(extracted.coverage.matrices_gated));
  assert.ok(extracted.coverage.sections >= 2, "document decomposition found no sections");
});

test("text-only artifacts still get Tier 1 and simply skip Tier 2", () => {
  const artifact = { title: "text-only", text: PAPER.join("\n") };
  const extracted = extractStructures(artifact);
  assert.equal(extracted.coverage.layout_tokens, 0);
  assert.equal(extracted.coverage.matrices_reconstructed, 0);
  assert.ok(extracted.structures.some((s) => s.entity === "a"), "Tier 1 must still run without geometry");
});

test("the renderer is presentation only and infers nothing", () => {
  const source = readFileSync(new URL("pcs-structural-scientific-figures-view.js", import.meta.url), "utf8");
  const matrixFn = source.slice(source.indexOf("function renderMatrix"), source.indexOf("function renderPlane"));
  // The old fixed 4x4 "?" grid claimed a shape the source never stated.
  assert.doesNotMatch(matrixFn, /\?\s*:\s*`\$\{p\.symbol\}/, "the guessing ternary is still present");
  assert.doesNotMatch(matrixFn, /row_variable|column_variable/, "the renderer still invents index variables");
});

test("no live-pipeline file references a specific paper", () => {
  for (const file of ["pcs-math-structure-bridge.js", "pcs-structural-scientific-figures-view.js", "research-workspace.js", "research-workspace-runtime.js"]) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    assert.doesNotMatch(source, /Quantum\s*Invariants/i, `${file} names a specific paper`);
    assert.doesNotMatch(source, /Jaffe/i, `${file} names a specific author`);
  }
});

// ── Phase K: provenance and representation finalisation ─────────────────────

const PAGES = [{ page: 2, text: PAPER.slice(0, 9).join("\n") }, { page: 3, text: PAPER.slice(9).join("\n") }];
function ingestWithPages() {
  const artifact = { title: "fixture", text: PAPER.join("\n"), pages: PAGES, layoutTokens: tokensFromLayoutText(PAPER, { page: 2 }) };
  const extracted = extractStructures(artifact);
  const graph = {
    artifact: { id: "fixture" },
    mathematicalRepresentation: { mathematical_objects: [{ value: "MATRIX", evidenceIds: [] }], spaces: [], equations: [], transformations: [] },
    evidence: [], nodes: [], behaviors: [], mathStructures: extracted.structures,
  };
  return { extracted, figures: buildStructuralScientificFiguresV1(graph).filter((f) => f.payload.symbol) };
}

test("every figure carries an evidence record — none is unavailable", () => {
  const { figures } = ingestWithPages();
  for (const figure of figures) {
    const p = figure.payload;
    assert.ok([p.section, p.page, p.source_text, p.normalized_expression, p.detection_method]
      .some((v) => v !== null && v !== undefined && v !== ""), `${p.symbol} has no evidence record`);
    assert.ok(p.detection_method, `${p.symbol} does not say how it was extracted`);
  }
});

test("an explicit membership stays EXPLICIT and the derived representation does not overwrite it", () => {
  const { figures } = ingestWithPages();
  const a = figures.find((f) => f.payload.symbol === "a");
  assert.equal(a.payload.support_status, "EXPLICIT");
  const claims = a.payload.source_claims || [];
  assert.ok(claims.some((c) => c.support === "EXPLICIT" && /∈/.test(c.claim)));
  assert.ok(claims.some((c) => c.support === "DERIVED" && /symbolic/.test(c.claim)));
});

test("each source sentence is kept as its own claim, not merged into a summary", () => {
  const { figures } = ingestWithPages();
  assert.ok((figures.find((f) => f.payload.symbol === "a").payload.source_claims || []).length >= 3);
});

test("Q keeps a token region and reports partial entries rather than claiming exactness", () => {
  const { figures } = ingestWithPages();
  const q = figures.find((f) => f.payload.symbol === "Q");
  assert.ok(q.payload.token_region, "no token region for a layout reconstruction");
  assert.equal(q.payload.token_region.page, 2);
  assert.equal(q.payload.confidence.structure, "HIGH");
  assert.equal(q.payload.confidence.dimension, "HIGH");
  if (q.payload.confidence.entry !== "HIGH") {
    assert.equal(q.payload.confidence.entry, "PARTIAL");
    assert.ok(q.payload.limitation, "partial entries must state their limitation");
  }
});

test("γ keeps a full reconstruction at high confidence with no limitation", () => {
  const { figures } = ingestWithPages();
  const g = figures.find((f) => f.payload.symbol === "γ");
  assert.equal(g.payload.confidence.structure, "HIGH");
  assert.equal(g.payload.confidence.entry, "HIGH");
  assert.equal(g.payload.limitation, null);
});

test("provenance survives runtime → structure → figure payload", () => {
  const { extracted, figures } = ingestWithPages();
  const s = extracted.structures.find((x) => x.entity === "Q");
  const f = figures.find((x) => x.payload.symbol === "Q");
  assert.equal(f.payload.page, s.provenance.page);
  assert.equal(f.payload.detection_method, s.provenance.extraction_method);
});

test("no provenance field is fabricated when the source did not supply it", () => {
  const { figures } = ingestWithPages();
  for (const figure of figures) {
    const p = figure.payload;
    if (!p.token_region) assert.equal(p.reconstruction_method, "TEXT_RULE");
    if (p.equation) assert.match(String(p.equation), /\S/);
  }
});
