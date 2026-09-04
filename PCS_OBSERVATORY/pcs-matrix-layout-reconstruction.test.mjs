import test from "node:test";
import assert from "node:assert/strict";
import { reconstructMatrices, tokensFromLayoutText, classifyCell, groupBaselines, findAnchors } from "./pcs-matrix-layout-reconstruction.js";
import { ENTRY_KIND, DIMENSION_KIND, STRUCTURE_TYPE, SUPPORT_STATUS } from "./pcs-math-structure-schema.js";

// Fixtures are LAYOUT PATTERNS. None names a document, author or artifact.
const run = (lines, options = {}) => reconstructMatrices(tokensFromLayoutText(lines, { page: 1 }), options);
const cellText = (structure) => structure.entries.cells.map((row) => row.map((cell) => cell.expression));

test("two matrices printed side by side stay separate", () => {
  // The hardest real layout: cells of both matrices share every baseline, and
  // only horizontal position distinguishes them.
  const out = run([
    "                          0 B*             I 0",
    "                 A=               and G =           .        (2.1)",
    "                         B 0                0 −I",
  ]);
  assert.equal(out.reconstructed, 2);
  assert.equal(out.failed, 0);
  const [first, second] = out.structures;
  assert.equal(first.entity, "A");
  assert.equal(second.entity, "G");
  assert.deepEqual(cellText(first), [["0", "B*"], ["B", "0"]], "A borrowed cells from its neighbour");
  assert.deepEqual(cellText(second), [["I", "0"], ["0", "−I"]], "G borrowed cells from its neighbour");
});

test("a diagonal matrix is classified as diagonal, not as a general block", () => {
  const out = run([
    "            I 0",
    "   G =              .",
    "            0 −I",
  ]);
  assert.equal(out.structures[0].structure_type, STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX);
});

test("an off-diagonal matrix is a general block matrix", () => {
  const out = run([
    "            0 B",
    "   A =              .",
    "            C 0",
  ]);
  assert.equal(out.structures[0].structure_type, STRUCTURE_TYPE.BLOCK_MATRIX);
});

test("rows above and below the anchor are both collected", () => {
  const out = run([
    "            1 2",
    "   M =            ",
    "            3 4",
  ]);
  assert.deepEqual(cellText(out.structures[0]), [["1", "2"], ["3", "4"]]);
  assert.equal(out.structures[0].dimension.kind, DIMENSION_KIND.NUMERIC);
});

test("cell kinds distinguish zero, identity, operator, adjoint and number", () => {
  assert.equal(classifyCell("0").kind, ENTRY_KIND.ZERO);
  assert.equal(classifyCell("I").kind, ENTRY_KIND.IDENTITY);
  assert.equal(classifyCell("−I").kind, ENTRY_KIND.IDENTITY);
  assert.equal(classifyCell("Q+").kind, ENTRY_KIND.OPERATOR);
  assert.equal(classifyCell("Q∗+").kind, ENTRY_KIND.ADJOINT_OPERATOR);
  assert.equal(classifyCell("7").kind, ENTRY_KIND.NUMERIC);
  // An operator entry is a value. It is never "missing numerical data".
  assert.notEqual(classifyCell("Q+").kind, ENTRY_KIND.UNSPECIFIED);
  assert.notEqual(classifyCell("Q+").kind, ENTRY_KIND.EXTRACTION_FAILED);
});

test("equation labels and sentence punctuation are not treated as cells", () => {
  const out = run([
    "            1 2",
    "   M =              .        (3.14)",
    "            3 4",
  ]);
  assert.deepEqual(cellText(out.structures[0]), [["1", "2"], ["3", "4"]]);
  assert.equal(out.structures[0].dimension.columns.value, 2, "the equation label was counted as a column");
});

test("an ambiguous layout inside delimiters reports EXTRACTION_INCOMPLETE with a trace", () => {
  // Delimiters evidence a real matrix; the rows then disagree on width (2 vs 3).
  // Only with that evidence may a failure be claimed.
  const out = run([
    "        (   1 2   )",
    "   M =              ",
    "        (   3 4 5 )",
  ]);
  assert.equal(out.reconstructed, 0);
  const record = out.structures[0];
  assert.equal(record.dimension.kind, DIMENSION_KIND.EXTRACTION_INCOMPLETE);
  assert.equal(record.entries.kind, ENTRY_KIND.EXTRACTION_FAILED);
  assert.equal(record.provenance.support_status, SUPPORT_STATUS.INFERRED,
    "an unverified reconstruction must never be labelled EXPLICIT");
  assert.ok(record.failure_trace, "a failure must carry a trace");
  assert.equal(record.failure_trace.reason, "COLUMN_COUNT_INCONSISTENT");
  assert.equal(record.failure_trace.stage, "MATRIX_LAYOUT_RECONSTRUCTION");
  assert.ok(record.failure_trace.detail, "the trace must explain why");
});

test("a single row under an anchor yields no structure at all", () => {
  // One row is an ordinary equation, not a broken matrix. Reporting it as a
  // failed matrix extraction invented entities for every symbol in the paper,
  // so these are discarded rather than surfaced.
  const out = run(["   M =   1 2 3"]);
  assert.equal(out.reconstructed, 0);
  assert.equal(out.structures.length, 0, "a non-matrix must not be reported as a failed matrix");
  assert.equal(out.discarded, 1);
});

test("prose containing an equals sign does not become a matrix", () => {
  const out = run([
    "we assume that x = y throughout the section",
    "and further that the operator is bounded",
  ]);
  assert.equal(out.reconstructed, 0, "prose was reconstructed as a matrix");
});

test("a successful reconstruction is EXPLICIT and carries its equation and page", () => {
  const out = run([
    "            1 2",
    "   M =            ",
    "            3 4",
  ], { equation: "(4.2)", section: "4. Results", sourceDocument: "paper.pdf" });
  const record = out.structures[0];
  assert.equal(record.provenance.support_status, SUPPORT_STATUS.EXPLICIT);
  assert.equal(record.provenance.equation, "(4.2)");
  assert.equal(record.provenance.page, 1);
  assert.equal(record.provenance.extraction_method, "LAYOUT_RECONSTRUCTION");
  assert.match(record.provenance.normalized_expression, /M = \[1 2 ; 3 4\]/);
});

test("baseline grouping and anchor detection handle attached and detached equals", () => {
  assert.equal(findAnchors(groupBaselines(tokensFromLayoutText(["  A=  1 2"]))).length, 1, "attached 'A=' not found");
  assert.equal(findAnchors(groupBaselines(tokensFromLayoutText(["  A = 1 2"]))).length, 1, "detached 'A =' not found");
});

test("no fixture or rule keys on a document title or author", async () => {
  const { readFileSync } = await import("node:fs");
  const source = readFileSync(new URL("pcs-matrix-layout-reconstruction.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /Quantum\s*Invariants/i);
  assert.doesNotMatch(source, /Jaffe/i);
});

test("without delimiter evidence a failed reconstruction emits nothing at all", () => {
  // The Phase J rule: EXTRACTION_FAILED asserts the source holds a matrix we
  // could not read. Stacked equations near an equals sign are not a matrix, so
  // claiming a failed matrix there is a false positive, not an honest failure.
  const out = run([
    "            1 2",
    "   M =              ",
    "            3 4 5",
  ]);
  assert.equal(out.reconstructed, 0);
  assert.equal(out.structures.length, 0, "a non-matrix must not be reported as a failed matrix");
  assert.equal(out.discarded, 1);
});

test("a coherent grid stands as its own evidence even without delimiters", () => {
  // Several baselines agreeing on column count, all mathematical tokens: the
  // agreement is the proof, so the cells we read may be presented.
  const out = run([
    "            1 2",
    "   M =            ",
    "            3 4",
  ]);
  assert.equal(out.reconstructed, 1);
  assert.deepEqual(cellText(out.structures[0]), [["1", "2"], ["3", "4"]]);
});

test("delimiters alone never invent cells", () => {
  const out = run([
    "        (        )",
    "   M =              ",
    "        (        )",
  ]);
  assert.equal(out.reconstructed, 0);
  for (const record of out.structures) assert.equal(record.entries?.cells ?? null, null);
});
