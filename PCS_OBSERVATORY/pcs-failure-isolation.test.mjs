/**
 * Phase L failure isolation: a fault in one layer must not corrupt the layers
 * that succeeded. Each test breaks exactly one thing and asserts what must
 * survive it.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { extractStructures } from "./pcs-math-structure-bridge.js";
import { reconstructMatrices, tokensFromLayoutText } from "./pcs-matrix-layout-reconstruction.js";
import { buildStructuralScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";
import { validateFigureEvidence, SUPPORT } from "./pcs-figure-evidence-validator.js";
import { CONFIDENCE } from "./pcs-math-structure-schema.js";

const PAPER = [
  "2. The Supercharge", "",
  "self-adjoint operator γ on H for which γ 2 = I .",
  "that Q is odd means Qγ + γ Q = 0. In terms of the direct sum decomposition,",
  "                                  0 Q∗+             I 0",
  "                         Q=               and γ =           .                  (2.1)",
  "                                 Q+ 0                0 −I", "",
  "We therefore have H = Q 2 as an operator identity.", "",
  "3. The Observables", "",
  "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A),",
  "then a = {aij }, where aij ∈ A.",
];
const PAGES = [{ page: 2, text: PAPER.slice(0, 10).join("\n") }, { page: 3, text: PAPER.slice(10).join("\n") }];

function run(lines = PAPER, pages = PAGES) {
  const artifact = { title: "fixture", text: lines.join("\n"), pages, layoutTokens: tokensFromLayoutText(lines, { page: 2 }) };
  const extracted = extractStructures(artifact);
  const graph = {
    artifact: { id: "fixture" },
    mathematicalRepresentation: { mathematical_objects: [{ value: "MATRIX", evidenceIds: [] }], spaces: [], equations: [], transformations: [] },
    evidence: [], nodes: [], behaviors: [], mathStructures: extracted.structures,
  };
  return { extracted, figures: buildStructuralScientificFiguresV1(graph).filter((f) => f.payload.symbol) };
}

// ── §12 a rejected structure candidate must not delete the entity or relation ──

test("rejecting H as a structure candidate does not delete its relation", () => {
  const { extracted, figures } = run();
  assert.ok(!figures.some((f) => f.payload.symbol === "H" && /BLOCK/.test(f.figure_type)),
    "H was promoted to a structure figure despite having no matrix evidence");
  const relation = extracted.relations.find((r) => r.subject === "H" && /Q²/.test(r.object));
  assert.ok(relation, "the explicit H relation was deleted along with the rejected candidate");
  assert.equal(relation.provenance.support_status, SUPPORT.EXPLICIT);
});

test("a rejected candidate leaves the successfully reconstructed matrices untouched", () => {
  const { figures } = run();
  for (const symbol of ["Q", "γ"]) {
    assert.ok(figures.some((f) => f.payload.symbol === symbol), `${symbol} lost when another candidate was rejected`);
  }
});

// ── §13 failure isolation between layers ───────────────────────────────────

test("a layout reconstruction failure does not remove the text-derived structures", () => {
  // Geometry withheld entirely: Tier 2 cannot run at all.
  const { extracted } = run(PAPER, PAGES);
  const withoutGeometry = extractStructures({ title: "f", text: PAPER.join("\n"), pages: PAGES });
  assert.ok(withoutGeometry.structures.some((s) => s.entity === "a"),
    "losing geometry deleted a structure that came from the text");
  assert.ok(extracted.structures.some((s) => s.entity === "a"));
});

test("a figure-generation failure does not alter the extraction result", () => {
  const { extracted } = run();
  const before = JSON.stringify(extracted.structures);
  // A malformed graph makes figure generation return nothing.
  assert.deepEqual(buildStructuralScientificFiguresV1({ artifact: null }), []);
  assert.equal(JSON.stringify(extracted.structures), before, "extraction was mutated by figure generation");
});

test("an incomplete provenance is never reported as complete evidence", () => {
  const { figures } = run();
  const payload = { ...figures[0].payload, page: null };
  assert.equal(validateFigureEvidence(payload).evidence_complete, false);
});

// ── §10 five-axis confidence independence ──────────────────────────────────

test("a partial entry confidence does not drag down structure, dimension or provenance", () => {
  const lines = [
    "        (   0 B*   )",
    "   A =                    ",
    "        (   B  0   )",
  ];
  const out = reconstructMatrices(tokensFromLayoutText(lines, { page: 1 }), {});
  const record = out.structures.find((s) => s.entries?.cells);
  assert.ok(record, "fixture did not reconstruct");
  // Whatever the entry axis ends up as, the others must stay HIGH.
  assert.equal(record.confidence.structure, CONFIDENCE.HIGH);
  assert.equal(record.confidence.dimension, CONFIDENCE.HIGH);
  assert.equal(record.confidence.provenance, CONFIDENCE.HIGH);
});

test("the five confidence axes are independently addressable", () => {
  const { figures } = run();
  for (const figure of figures) {
    const c = figure.payload.confidence;
    assert.ok(c, `${figure.payload.symbol} has no confidence record`);
    for (const axis of ["structure", "dimension", "entry", "relation", "provenance"]) {
      assert.ok(Object.values(CONFIDENCE).includes(c[axis]), `${axis} is not a valid confidence value`);
    }
  }
});

// ── §11 NONE is not-applicable, not failure ────────────────────────────────

test("an inapplicable axis is NONE, never a failure state", () => {
  const { figures } = run();
  const operation = figures.find((f) => f.figure_type === "MATRIX_OPERATION");
  if (operation) {
    // A matrix product has no dimension of its own; that is not an extraction
    // failure and must not be shown as one.
    assert.equal(operation.payload.confidence.dimension, CONFIDENCE.NONE);
    assert.equal(operation.payload.failure_trace, null,
      "an inapplicable axis produced a failure trace");
  }
});

// ── §22 page and section integrity ─────────────────────────────────────────

test("every structure carries a page, and no section is invented", () => {
  const { extracted } = run();
  for (const record of extracted.structures) {
    assert.ok(record.provenance.page !== null && record.provenance.page !== undefined,
      `${record.entity} has no page`);
    if (record.provenance.section !== null) {
      assert.match(record.provenance.section, /^\d+\.\s/, `${record.entity} has a fabricated section label`);
    }
  }
});

test("a page boundary does not leak the last line of one page into the next", () => {
  const { extracted } = run();
  // Everything before the section-3 heading belongs to page 2.
  const supercharge = extracted.structures.filter((s) => /Supercharge/.test(s.provenance.section || ""));
  for (const record of supercharge) assert.equal(record.provenance.page, 2, `${record.entity} leaked across the page boundary`);
  const observables = extracted.structures.filter((s) => /Observables/.test(s.provenance.section || ""));
  for (const record of observables) assert.equal(record.provenance.page, 3, `${record.entity} leaked across the page boundary`);
});

// ── §14 no paper-specific logic in production code ─────────────────────────

test("no production module keys on a specific entity, page, equation or paper", async () => {
  const { readFileSync } = await import("node:fs");
  const production = [
    "pcs-math-structure-schema.js", "pcs-math-relation-extraction.js",
    "pcs-matrix-layout-reconstruction.js", "pcs-math-structure-bridge.js",
    "pcs-structural-scientific-figures.js", "pcs-structural-scientific-figures-view.js",
    "pcs-figure-evidence-validator.js",
  ];
  for (const file of production) {
    const source = readFileSync(new URL(file, import.meta.url), "utf8");
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(code, /Quantum\s*Invariants/i, `${file} names the paper`);
    assert.doesNotMatch(code, /Jaffe/i, `${file} names the author`);
    for (const pattern of [/===\s*["']Q["']/, /===\s*["']γ["']/, /===\s*["']Mat_n/, /page\s*===\s*\d/]) {
      assert.doesNotMatch(code, pattern, `${file} branches on a fixture-specific value`);
    }
  }
});
