import test from "node:test";
import assert from "node:assert/strict";
import {
  validateFigureEvidence, evidenceCoverage, auditClaims,
  separateClaimFromRepresentation, EVIDENCE_STATE, SUPPORT,
} from "./pcs-figure-evidence-validator.js";

/** A figure whose evidence is genuinely complete. */
const goodFigure = (overrides = {}) => ({
  figure_id: "fig-a", symbol: "a", page: 3, section: "3. The Observables",
  source_text: "consider Mat n (A), the set of n × n matrices",
  detection_method: "MEMBERSHIP_BINDING", reconstruction_method: "TEXT_RULE",
  support_status: SUPPORT.EXPLICIT,
  source_claims: [
    { claim: "a ∈ Mat_n(A)", support: SUPPORT.EXPLICIT, page: 3, source_text: "If a ∈ Matn (A)" },
    { claim: "drawn as a symbolic n × n grid", support: SUPPORT.DERIVED, page: 3, source_text: "dimension inherited" },
  ],
  ...overrides,
});

const geometryFigure = (overrides = {}) => goodFigure({
  figure_id: "fig-q", symbol: "Q", page: 2, section: "2. The Supercharge",
  reconstruction_method: "LAYOUT_RECONSTRUCTION", detection_method: "LAYOUT_RECONSTRUCTION",
  token_region: { page: 2, x_min: 240, x_max: 300, y_min: -290, y_max: -280, token_count: 4 },
  source_claims: [{ claim: "Q = [0 Q+ ; Q+ 0]", support: SUPPORT.EXPLICIT, page: 2, source_text: "layout region" }],
  ...overrides,
});

test("a fully evidenced figure validates as COMPLETE", () => {
  const result = validateFigureEvidence(goodFigure());
  assert.equal(result.evidence_state, EVIDENCE_STATE.COMPLETE);
  assert.equal(result.evidence_complete, true);
  assert.deepEqual(result.failures, []);
});

// ── §17 negative fixtures: each omission must break completeness ────────────

test("a missing page is not complete", () => {
  const r = validateFigureEvidence(goodFigure({ page: null }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "SOURCE_PAGE"));
});

test("a missing source claim is not complete", () => {
  const r = validateFigureEvidence(goodFigure({ source_claims: [] }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "SOURCE_CLAIM"));
});

test("a claim without a support status is not complete", () => {
  const r = validateFigureEvidence(goodFigure({
    source_claims: [{ claim: "a ∈ Mat_n(A)", page: 3, source_text: "x" }],
  }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "CLAIM_SUPPORT_STATUS"));
});

test("a reconstruction with no method is not complete", () => {
  const r = validateFigureEvidence(goodFigure({ reconstruction_method: null }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "RECONSTRUCTION_METHOD"));
});

test("provenance that cannot be located in the document is not complete", () => {
  const r = validateFigureEvidence(goodFigure({
    source_text: null, section: null, equation: null,
    source_claims: [{ claim: "a ∈ Mat_n(A)", support: SUPPORT.EXPLICIT, page: 3 }],
  }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "LOCATABLE_PROVENANCE"));
});

test("a geometry reconstruction without its token region is not complete", () => {
  const r = validateFigureEvidence(geometryFigure({ token_region: null }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "GEOMETRY_EVIDENCE"));
});

test("a token region covering no tokens is not accepted as geometry evidence", () => {
  const r = validateFigureEvidence(geometryFigure({
    token_region: { page: 2, x_min: 0, x_max: 0, y_min: 0, y_max: 0, token_count: 0 },
  }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "GEOMETRY_EVIDENCE"));
});

test("a figure resting on an unsupported claim with no source is not complete", () => {
  const r = validateFigureEvidence(goodFigure({
    source_claims: [{ claim: "invented", support: SUPPORT.UNSUPPORTED, page: 3 }],
  }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "NO_PHANTOM_CLAIM"));
});

test("a figure with no support_status is not complete", () => {
  const r = validateFigureEvidence(goodFigure({ support_status: null }));
  assert.equal(r.evidence_complete, false);
  assert.ok(r.failures.some((f) => f.id === "RELATION_LABELLED"));
});

test("a payload with nothing traceable is MISSING, not PARTIAL", () => {
  const r = validateFigureEvidence({});
  assert.equal(r.evidence_state, EVIDENCE_STATE.MISSING);
});

// ── §16 the coverage metric must be able to fall ────────────────────────────

test("removing evidence from one figure lowers coverage — the metric is not fixed at 100", () => {
  const healthy = [goodFigure(), geometryFigure()];
  assert.equal(evidenceCoverage(healthy).coverage_percent, 100);

  for (const damage of [{ page: null }, { source_claims: [] }, { reconstruction_method: null }]) {
    const damaged = [goodFigure(damage), geometryFigure()];
    const coverage = evidenceCoverage(damaged);
    assert.ok(coverage.coverage_percent < 100,
      `removing ${Object.keys(damage)[0]} left coverage at 100% — the metric has a bug`);
    assert.equal(coverage.complete, 1);
    assert.equal(coverage.partial, 1);
  }
});

// ── §15 claim accounting must reconcile ────────────────────────────────────

test("accepted claims equal explicit + derived + inferred, and the totals reconcile", () => {
  const audit = auditClaims([
    goodFigure(),
    geometryFigure(),
    goodFigure({ source_claims: [{ claim: "guess", support: SUPPORT.INFERRED, page: 1, source_text: "s" }] }),
  ]);
  assert.equal(audit.accepted, audit.explicit + audit.derived + audit.inferred);
  assert.equal(audit.reconciles, true);
  assert.equal(audit.inferred, 1);
});

// ── §6 representation must not contaminate the scientific claim ─────────────

test("a DERIVED drawing decision does not pull the EXPLICIT source claim down", () => {
  const split = separateClaimFromRepresentation(goodFigure());
  assert.equal(split.scientific_support, SUPPORT.EXPLICIT);
  assert.equal(split.representation_support, SUPPORT.DERIVED);
  assert.equal(split.scientific_claims.length, 1);
  assert.equal(split.representation_claims.length, 1);
});

test("the validator names which requirement failed, not just that something did", () => {
  const r = validateFigureEvidence(goodFigure({ page: null, reconstruction_method: null }));
  assert.equal(r.failures.length, 2);
  for (const failure of r.failures) assert.ok(failure.reason && failure.reason.length > 3);
});
