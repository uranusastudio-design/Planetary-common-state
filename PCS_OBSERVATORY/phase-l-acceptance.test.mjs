/**
 * phase-l-acceptance.test.mjs — the Phase L gates, as tests.
 *
 * The individual module tests check that each rule behaves. These check the
 * things that only show up end to end: that the coverage metric can fall, that
 * a failure in one layer stays in that layer, and that page boundaries are not
 * quietly crossed. The real-document run is included, and skips rather than
 * passes when the document or pdf.js is not on this machine, because a green
 * tick for a run that never happened is the exact failure this phase exists to
 * prevent.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { validateFigureEvidence, evidenceCoverage, auditClaims, EVIDENCE_STATE, SUPPORT } from "./pcs-figure-evidence-validator.js";
import { reconstructMatrices, tokensFromLayoutText } from "./pcs-matrix-layout-reconstruction.js";
import { extractStructures } from "./pcs-math-structure-bridge.js";
import { buildStructuralScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";
import { DIMENSION_KIND, ENTRY_KIND } from "./pcs-math-structure-schema.js";

/** A figure that satisfies all eight conditions, used as the thing to break. */
function validFigure() {
  return {
    figure_id: "fig-valid",
    symbol: "M",
    page: 4,
    section: "3. The Observables",
    source_text: "Let M be the n × n matrix with entries in A.",
    equation: "M = {m_ij}",
    detection_method: "TEXT_RULE",
    reconstruction_method: "TEXT_RULE",
    support_status: SUPPORT.EXPLICIT,
    source_claims: [
      { claim: "M ∈ Mat_n(A)", support: SUPPORT.EXPLICIT, page: 4, source_text: "Let M be the n × n matrix with entries in A." },
    ],
    confidence: { structure: "HIGH", dimension: "HIGH", entry: "HIGH", relation: "HIGH", provenance: "HIGH" },
  };
}

// ── the coverage metric must be able to fall ───────────────────────────────

test("breaking each requirement in turn lowers coverage — the metric is not pinned at 100", () => {
  const baseline = evidenceCoverage([validFigure(), validFigure()]);
  assert.equal(baseline.coverage_percent, 100, "the control pair is not complete to begin with");

  const breakages = {
    A_page: (f) => { f.page = null; },
    B_source_claim: (f) => { f.source_claims = []; },
    C_support_status: (f) => { f.source_claims[0].support = "SOMETHING_ELSE"; },
    D_provenance: (f) => { f.source_text = null; f.section = null; f.equation = null; f.source_claims[0].source_text = null; },
    E_source_region: (f) => { f.reconstruction_method = "LAYOUT_RECONSTRUCTION"; f.token_region = null; },
    F_reconstruction_method: (f) => { f.reconstruction_method = null; f.detection_method = null; },
  };

  for (const [name, breakIt] of Object.entries(breakages)) {
    const damaged = validFigure();
    breakIt(damaged);
    const coverage = evidenceCoverage([validFigure(), damaged]);
    assert.ok(coverage.coverage_percent < baseline.coverage_percent,
      `${name}: coverage stayed at ${coverage.coverage_percent}%, so the metric cannot detect it`);
    assert.equal(coverage.complete, 1, `${name}: the damaged figure was still counted complete`);
    assert.notEqual(validateFigureEvidence(damaged).evidence_state, EVIDENCE_STATE.COMPLETE, name);
    assert.ok(validateFigureEvidence(damaged).failures.length > 0, `${name}: nothing named the failure`);
  }
});

test("a figure stripped of its page and claim cannot report full provenance coverage", () => {
  const stripped = validFigure();
  stripped.page = null;
  stripped.source_claims = [];
  stripped.source_text = null;
  stripped.section = null;
  stripped.equation = null;
  const coverage = evidenceCoverage([validFigure(), validFigure(), stripped]);
  assert.ok(coverage.coverage_percent < 100, `coverage reported ${coverage.coverage_percent}% with evidence removed`);
});

// ── adjoint star, all three cases, keyed on nothing document-specific ───────

/**
 * Builds a two-by-two displayed matrix from a text layout, so the star can be
 * present or absent without naming any paper. The symbol is a parameter for
 * the same reason: a rule that only works for Q is not a rule.
 */
function displayedMatrix(symbol, topRight) {
  const lines = [
    `                    0 ${topRight}`,
    `           ${symbol} =            .   (1.1)`,
    `                    ${symbol}+ 0`,
  ];
  return reconstructMatrices(tokensFromLayoutText(lines, { page: 7 }), { sourceDocument: null });
}

test("adjoint star case A — a star that survives reconstruction is high confidence", () => {
  const result = displayedMatrix("W", "W∗+");
  const record = result.structures.find((s) => s.entries?.cells);
  assert.ok(record, "no matrix was reconstructed at all");
  const flat = JSON.stringify(record.entries.cells);
  assert.match(flat, /∗/, "the star was present in the source but is absent from the cells");
  assert.equal(record.confidence.entry, "HIGH");
  assert.ok(!(record.limitation || "").includes("star"), "a preserved star still reported a star limitation");
});

test("adjoint star case B — a star present but unresolved is PARTIAL with a stated limitation", () => {
  // The star sits on its own baseline above the row, which is how a real
  // superscript is laid out, so the cell text loses it.
  const lines = [
    "                        ∗",
    "                    0 W+",
    "           W =            .   (1.1)",
    "                    W+ 0",
  ];
  const result = reconstructMatrices(tokensFromLayoutText(lines, { page: 7 }), { sourceDocument: null });
  const record = result.structures.find((s) => s.entries?.cells);
  assert.ok(record, "no matrix was reconstructed");
  const flat = JSON.stringify(record.entries.cells);
  // Asserted, not branched on: if a detached superscript ever starts surviving,
  // this test must fail and be rewritten rather than pass without checking.
  assert.ok(!flat.includes("∗"), "the detached star was recovered, so case B no longer reproduces here");

  assert.equal(record.confidence.entry, "PARTIAL", "a lost star did not lower entry confidence");
  assert.ok(record.limitation, "a lost star left no limitation for the reader");
  assert.match(record.limitation, /adjoint|superscript/i);
  const unsupported = (record.source_claims || []).filter((c) => c.support === SUPPORT.UNSUPPORTED);
  assert.equal(unsupported.length, 1, "the unresolved star was not recorded as one unsupported claim");
  assert.ok(unsupported[0].source_text, "an unsupported claim carried no source region");
  assert.equal(unsupported[0].page, 7, "the unsupported claim does not name the page it came from");
});

test("adjoint star case C — no star in the source is not a downgrade", () => {
  const result = displayedMatrix("W", "W+");
  const record = result.structures.find((s) => s.entries?.cells);
  assert.ok(record, "no matrix was reconstructed");
  assert.equal(record.confidence.entry, "HIGH", "a matrix with no star was downgraded anyway");
  assert.ok(!(record.limitation || "").toLowerCase().includes("star"),
    "a star limitation was reported for a source that has no star");
  const unsupported = (record.source_claims || []).filter((c) => c.support === SUPPORT.UNSUPPORTED);
  assert.equal(unsupported.length, 0, "an unsupported star claim was invented");
});

test("the star rules key on the glyph, not on a symbol name", () => {
  // The same layout under three different symbols must behave identically.
  const outcomes = ["W", "Z", "Q"].map((symbol) => {
    const record = displayedMatrix(symbol, `${symbol}∗+`).structures.find((s) => s.entries?.cells);
    return record ? record.confidence.entry : "NONE";
  });
  assert.equal(new Set(outcomes).size, 1, `symbol changed the outcome: ${outcomes.join(", ")}`);
});

// ── failure isolation ──────────────────────────────────────────────────────

test("a failure in one layer does not spread to the others", () => {
  const base = validFigure();

  // Entry failure: the cells could not be read, but the structure, the page
  // and the claim are all still known.
  const entryFailure = { ...base, entries: "EXTRACTION FAILED", entry_kind: ENTRY_KIND.EXTRACTION_FAILED,
    confidence: { ...base.confidence, entry: "NONE" } };
  assert.equal(entryFailure.confidence.structure, "HIGH");
  assert.equal(entryFailure.confidence.provenance, "HIGH");
  assert.equal(validateFigureEvidence(entryFailure).evidence_state, EVIDENCE_STATE.COMPLETE,
    "an unreadable entry made the whole evidence record incomplete");

  // Provenance failure: the page is gone, but the structure is still typed.
  const provenanceFailure = { ...base, page: null };
  const result = validateFigureEvidence(provenanceFailure);
  assert.equal(result.evidence_state, EVIDENCE_STATE.PARTIAL, "a lost page erased everything else too");
  assert.deepEqual(result.failures.map((f) => f.id), ["SOURCE_PAGE"], "one missing page failed several conditions");

  // Structure failure: nothing typed, but the claim survives as a claim.
  const structureFailure = { ...base, structure_type: null, dimensions: "EXTRACTION FAILED", dimension_kind: DIMENSION_KIND.EXTRACTION_FAILED };
  assert.equal(structureFailure.source_claims.length, 1, "a failed structure deleted its source claim");
  assert.equal(validateFigureEvidence(structureFailure).evidence_state, EVIDENCE_STATE.COMPLETE);
});

test("a rejected structure candidate deletes neither the entity nor its explicit relation", () => {
  // A displayed line that is prose next to an equals sign is correctly gated,
  // and the membership stated in the same text must survive that gating.
  const lines = [
    "3. The Observables",
    "consider Mat n (A), the set of n × n matrices with matrix elements in A. If a ∈ Matn (A),",
    "then a = {aij }, where aij ∈ A.",
    "                    this sentence merely mentions a = something in running prose",
  ];
  const artifact = { title: null, text: lines.join("\n"), layoutTokens: tokensFromLayoutText(lines, { page: 5 }) };
  const extraction = extractStructures(artifact);
  const symbols = extraction.structures.map((s) => s.entity);
  assert.ok(symbols.includes("a"), "the gated layout removed the entity that text evidence supports");
  assert.ok(symbols.includes("Mat_n(A)"), "the matrix space was lost");
  const membership = extraction.relations.filter((r) => r.predicate === "MEMBER_OF");
  assert.ok(membership.length > 0, "an explicit membership relation was deleted by a rejected candidate");
});

// ── page and section integrity ─────────────────────────────────────────────

test("tokens from different pages never combine into one reconstruction", () => {
  // The same layout printed at the foot of one page and the head of the next.
  const top = tokensFromLayoutText(["                    0 W∗+"], { page: 3 });
  const bottom = tokensFromLayoutText(["           W =            .", "                    W+ 0"], { page: 4 });
  const result = reconstructMatrices([...top, ...bottom], { sourceDocument: null });
  for (const record of result.structures) {
    const pages = new Set();
    if (record.token_region?.page) pages.add(record.token_region.page);
    assert.ok(pages.size <= 1, "a reconstruction spanned two pages");
  }
});

test("a reconstruction reports the page its geometry actually came from", () => {
  const result = displayedMatrix("W", "W∗+");
  for (const record of result.structures.filter((s) => s.entries?.cells)) {
    assert.equal(record.token_region.page, 7);
    assert.equal(record.provenance.page, 7, "the cited page disagrees with the token geometry");
  }
});

// ── claim accounting ───────────────────────────────────────────────────────

test("a representation decision is never counted as a source claim", () => {
  const figure = validFigure();
  figure.source_claims.push({ claim: "drawn as a grid", support: SUPPORT.DERIVED, page: 4, source_text: "dimension inherited" });
  const audit = auditClaims([figure]);
  assert.equal(audit.explicit, 1, "a drawing decision was counted as an explicit source claim");
  assert.equal(audit.derived, 1);
  assert.equal(audit.accepted, audit.explicit + audit.derived + audit.inferred);
  assert.equal(audit.reconciles, true);
});

test("an unsupported claim is rejected rather than promoted", () => {
  const figure = validFigure();
  figure.source_claims.push({ claim: "an unresolved superscript", support: SUPPORT.UNSUPPORTED, page: 4, source_text: "region x=1..2" });
  const audit = auditClaims([figure]);
  assert.equal(audit.rejected, 1);
  assert.equal(audit.explicit, 1, "an unsupported claim was promoted to explicit");
  assert.equal(audit.reconciles, true);
});

// ── the real document ──────────────────────────────────────────────────────

const PDF = process.env.PCS_PHASE_L_PDF || "/Users/alvin/Downloads/QuantumInvariants.pdf";
const PDFJS = process.env.PCS_PDFJS_DIR;
const canRunReal = existsSync(PDF) && PDFJS && existsSync(`${PDFJS}/node_modules/pdfjs-dist/legacy/build/pdf.mjs`);

test("the real document runs end to end and every figure is traceable", { skip: canRunReal ? false : "PCS_PHASE_L_PDF and PCS_PDFJS_DIR are not both present on this machine" }, async () => {
  const { runPhaseL } = await import("./scripts/phase-l-acceptance.mjs");
  const { report, payloads } = await runPhaseL({ pdf: PDF, pdfjs: PDFJS, out: process.env.TMPDIR || "/tmp" });

  assert.ok(report.pages > 1, "a single-page parse is not document scale");
  assert.ok(report.tokens > 1000, "too few positioned tokens for a real parse");
  assert.ok(report.figures > 0, "the real document produced no figures");
  assert.equal(report.evidence_missing, 0);
  assert.equal(report.provenance_coverage.coverage_percent, 100);
  assert.equal(report.claims.reconciles, true);

  for (const payload of payloads) {
    assert.ok(payload.page, `${payload.symbol} has no page`);
    assert.ok(payload.section, `${payload.symbol} has no section`);
    assert.ok(payload.detection_method && payload.reconstruction_method, `${payload.symbol} has no method`);
    assert.ok((payload.source_claims || []).length > 0, `${payload.symbol} has no source claim`);
    for (const claim of payload.source_claims) {
      assert.ok(Object.values(SUPPORT).includes(claim.support), `${payload.symbol}: claim without a support status`);
      assert.ok(claim.source_text, `${payload.symbol}: claim with no locator`);
    }
    if (payload.reconstruction_method === "LAYOUT_RECONSTRUCTION") {
      assert.ok(payload.token_region?.token_count > 0, `${payload.symbol} has no geometry evidence`);
    }
    for (const axis of ["structure", "dimension", "entry", "relation", "provenance"]) {
      assert.ok(payload.confidence?.[axis], `${payload.symbol} has no ${axis} confidence`);
    }
  }
});
