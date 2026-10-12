/**
 * PA-06 · Mathematical inspection.
 *
 * CHECKED is the only level that sounds like a verdict, so most of these
 * witnesses are about keeping it the size it actually is.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_MATHEMATICS_SPEC, INSPECTION_LEVEL, CHECK_SUBJECT, CHECK_RESULT, PA_STATUS,
  symbolRecord, meaningFromShape, formulaInspection, mathCheck,
  dimensionalCheck, paperVerdict, inspectionCoverage,
} from "./pcs-paper-mathematics.js";

const goodCheck = (over = {}) => mathCheck({
  subject: CHECK_SUBJECT.DERIVATION_STEP, method: "symbolic-differentiation",
  inputs: ["eq 3.1"], assumptions: ["u is differentiable on Ω"],
  scope: "the step from (3.1) to (3.2)", result: CHECK_RESULT.HOLDS, ...over,
});

// ---------------------------------------------------------------------------
// 1 · The four levels, and what each one is worth
// ---------------------------------------------------------------------------

test("a formula climbs the levels only on what it actually has", () => {
  const extracted = formulaInspection({ documentId: "d", spanId: "s:1", expression: "∇·u = 0" });
  assert.equal(extracted.level, INSPECTION_LEVEL.EXTRACTED);
  assert.match(extracted.line, /nothing has been read of it/);

  const parsed = formulaInspection({ documentId: "d", spanId: "s:1", expression: "∇·u = 0", parsed: true, parseMethod: "latex" });
  assert.equal(parsed.level, INSPECTION_LEVEL.WELL_FORMED);
  assert.match(parsed.line, /parsing is not checking/);

  const checked = formulaInspection({ documentId: "d", spanId: "s:1", expression: "∇·u = 0", parsed: true, checks: [goodCheck()] });
  assert.equal(checked.level, INSPECTION_LEVEL.CHECKED);
  assert.match(checked.line, /everything else about this formula is unchecked/);

  const nothing = formulaInspection({ documentId: "d", spanId: "s:1" });
  assert.equal(nothing.level, INSPECTION_LEVEL.UNRESOLVED);

  // At every level, including CHECKED, the formula does not claim to be right.
  for (const f of [extracted, parsed, checked, nothing]) {
    assert.equal(f.correct, null);
    assert.equal(f.validated, false);
  }
});

test("a check without its five parts is not a check, and cannot lift a formula", () => {
  const partial = mathCheck({ subject: CHECK_SUBJECT.DERIVATION_STEP, method: "by hand", result: CHECK_RESULT.HOLDS });
  assert.equal(partial.valid, false);
  assert.deepEqual([...partial.missingFields].sort(), ["assumptions", "inputs", "scope"]);
  assert.match(partial.line, /not a check · missing/);

  // Fires: a formula given only invalid checks stays WELL_FORMED.
  const f = formulaInspection({ documentId: "d", spanId: "s:2", expression: "a = b", parsed: true, checks: [partial] });
  assert.equal(f.level, INSPECTION_LEVEL.WELL_FORMED);
  assert.equal(f.checks.length, 0);

  // Does not fire: all five present.
  assert.equal(goodCheck().valid, true);
  assert.equal(goodCheck().scope, "the step from (3.1) to (3.2)");

  // An empty assumption list is a statement; a missing one is not.
  assert.equal(mathCheck({ ...{ subject: CHECK_SUBJECT.DIMENSIONS, method: "m", inputs: [], scope: "s", result: CHECK_RESULT.HOLDS }, assumptions: [] }).valid, true);
  assert.equal(mathCheck({ subject: CHECK_SUBJECT.DIMENSIONS, method: "m", inputs: [], scope: "s", result: CHECK_RESULT.HOLDS }).valid, false);
});

// ---------------------------------------------------------------------------
// 2 · A local check is a local check
// ---------------------------------------------------------------------------

test("there is no paper-level verdict to ask for", () => {
  assert.throws(() => paperVerdict(), /no paper-level verdict/);
  assert.throws(() => paperVerdict(), /a paper is not validated by the parts of it somebody looked at/);
});

test("the aggregate reports coverage, and says what was never checked at all", () => {
  const cov = inspectionCoverage({
    documentId: "d",
    formulae: [
      formulaInspection({ documentId: "d", spanId: "s:1", expression: "a", parsed: true, checks: [goodCheck()] }),
      formulaInspection({ documentId: "d", spanId: "s:2", expression: "b", parsed: true }),
      formulaInspection({ documentId: "d", spanId: "s:3", expression: "c" }),
    ],
  });
  assert.equal(cov.formulae, 3);
  assert.equal(cov.byLevel.CHECKED, 1);
  assert.equal(cov.byLevel.WELL_FORMED, 1);
  assert.equal(cov.byLevel.EXTRACTED, 1);
  assert.deepEqual([...cov.checkedSubjects], [CHECK_SUBJECT.DERIVATION_STEP]);
  // The four subjects nobody looked at are named, not left to be assumed fine.
  assert.deepEqual([...cov.neverChecked].sort(), [
    CHECK_SUBJECT.ASSUMPTION_STATED, CHECK_SUBJECT.CONDITION_STATED,
    CHECK_SUBJECT.DIMENSIONS, CHECK_SUBJECT.SYMBOL_DEFINED,
  ].sort());
  assert.equal(cov.paperValidated, false);
  assert.match(cov.line, /about those steps and about nothing else/);
});

test("a failed check is a finding, and does not fail the stage", () => {
  const bad = formulaInspection({
    documentId: "d", spanId: "s:4", expression: "E = mc", parsed: true,
    checks: [goodCheck({ subject: CHECK_SUBJECT.DIMENSIONS, result: CHECK_RESULT.FAILS, detail: "energy vs momentum" })],
  });
  const cov = inspectionCoverage({ documentId: "d", formulae: [bad] });
  assert.equal(cov.findings.length, 1);
  assert.equal(cov.findings[0].failed[0].subject, CHECK_SUBJECT.DIMENSIONS);
  assert.ok(cov.findings[0].failed[0].scope, "a finding carries the scope it was found in");
  // The stage closes on the scope being traceable, not on the mathematics
  // being right. A paper whose check fails is a finding, not our error.
  assert.equal(cov.closureMet, true);
});

// ---------------------------------------------------------------------------
// 3 · D04 · shape is not meaning
// ---------------------------------------------------------------------------

test("a symbol means what the paper says, and an undefined one means nothing here", () => {
  const defined = symbolRecord({ documentId: "d", symbol: "T", meaning: "temperature", spanId: "s:1", dimension: "K" });
  assert.equal(defined.defined, true);
  assert.equal(defined.meaning, "temperature");
  assert.equal(defined.dimensionStated, true);
  assert.equal(defined.inferredFromShape, false);

  const bare = symbolRecord({ documentId: "d", symbol: "m" });
  assert.equal(bare.defined, false);
  assert.equal(bare.meaning, null, "not 'mass', not 'metres'");
  assert.equal(bare.dimension, null);
  assert.equal(bare.paStatus, PA_STATUS.PA_CHECK_INCONCLUSIVE);
  assert.match(bare.line, /unknown, not guessed/);

  // A meaning with nothing to point at is not a definition.
  assert.equal(symbolRecord({ documentId: "d", symbol: "T", meaning: "temperature" }).defined, false);
});

test("nothing will turn an expression's shape into its meaning", () => {
  assert.throws(() => meaningFromShape("F = ma"), /does not give its meaning/);
  assert.throws(() => meaningFromShape("F = ma"), /not a paper about Newtonian mechanics/);
  assert.throws(() => meaningFromShape("(a, b, c, d)"), /four symbols in a row are not a 4-vector/);
});

// ---------------------------------------------------------------------------
// 4 · Dimensions: agreeing, disagreeing, and nobody having said
// ---------------------------------------------------------------------------

test("dimensions agree, disagree, or were never stated — and the third is not the first", () => {
  const m = symbolRecord({ documentId: "d", symbol: "m", meaning: "mass", spanId: "s:1", dimension: "M" });
  const m2 = symbolRecord({ documentId: "d", symbol: "m₀", meaning: "rest mass", spanId: "s:2", dimension: "M" });
  const t = symbolRecord({ documentId: "d", symbol: "t", meaning: "time", spanId: "s:3", dimension: "T" });
  const undefinedDim = symbolRecord({ documentId: "d", symbol: "k", meaning: "a constant", spanId: "s:4" });

  const agree = dimensionalCheck({ terms: [m, m2], scope: "eq 2.1" });
  assert.equal(agree.result, CHECK_RESULT.HOLDS);
  assert.equal(agree.valid, true);

  const differ = dimensionalCheck({ terms: [m, t], scope: "eq 2.2" });
  assert.equal(differ.result, CHECK_RESULT.FAILS);
  assert.match(differ.detail, /M vs T/);

  // The important one: a term with no stated dimension makes the check
  // inconclusive, never "they agree".
  const unknown = dimensionalCheck({ terms: [m, undefinedDim], scope: "eq 2.3" });
  assert.equal(unknown.result, CHECK_RESULT.INCONCLUSIVE);
  assert.equal(unknown.paStatus, PA_STATUS.PA_CHECK_INCONCLUSIVE);
  assert.match(unknown.detail, /nothing follows about whether they agree/);

  assert.equal(dimensionalCheck({ terms: [] }).result, CHECK_RESULT.INCONCLUSIVE);
});

test("the spec is PROPOSED, and nothing here claims a paper is validated", () => {
  assert.equal(PAPER_MATHEMATICS_SPEC.frozen_on, null);
  assert.ok(PAPER_MATHEMATICS_SPEC.does_not_imply.includes("the paper is validated"));
  assert.ok(PAPER_MATHEMATICS_SPEC.does_not_imply.includes("a formula's shape gives its meaning"));
});
