/**
 * PA-06 · Mathematical inspection.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * Four levels, and the distance between the third and anything grander is the
 * whole of this stage:
 *
 *     EXTRACTED    the formula came out of the page
 *     WELL_FORMED  it parses
 *     CHECKED      a named method checked a named part of it
 *     UNRESOLVED   nobody could say
 *
 * `CHECKED` is the dangerous one, because it is the only level that sounds
 * like a verdict. The spec requires it to carry its method, inputs,
 * assumptions, scope and result, so a check without all five is not a check —
 * and a check of one step is a check of one step:
 *
 *     不能從局部公式檢查推導出整篇論文 VALIDATED
 *
 * There is no function here that returns a paper-level verdict. The aggregate
 * returns coverage: which steps were checked, by what, and what is left.
 *
 * And D04, which this stage is where it would be broken:
 *
 *     不准只憑公式外形推定物理意義
 *
 * `F = ma` in shape is not a paper about Newtonian mechanics; four symbols in
 * a row are not a 4-vector. A symbol means what the paper says it means, and
 * a symbol the paper never defined has no meaning here — not a guessed one.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js";

export { PA_STATUS };

export const PAPER_MATHEMATICS_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-06",
  name: "MATHEMATICAL_INSPECTION",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "the scope of what was checked — symbols, assumptions, conditions, derivation and dimensions — is traceable",
  does_not_imply: Object.freeze([
    "the formula is correct",
    "the paper is validated",
    "a formula's shape gives its meaning",
    "a symbol nobody defined has a known meaning",
  ]),
});

/** The four levels, in the order the spec gives them. */
export const INSPECTION_LEVEL = Object.freeze({
  EXTRACTED: "EXTRACTED",
  WELL_FORMED: "WELL_FORMED",
  CHECKED: "CHECKED",
  UNRESOLVED: "UNRESOLVED",
});

/** What a check can be about. The closure condition lists these. */
export const CHECK_SUBJECT = Object.freeze({
  SYMBOL_DEFINED: "SYMBOL_DEFINED",
  ASSUMPTION_STATED: "ASSUMPTION_STATED",
  CONDITION_STATED: "CONDITION_STATED",
  DERIVATION_STEP: "DERIVATION_STEP",
  DIMENSIONS: "DIMENSIONS",
});

export const CHECK_RESULT = Object.freeze({
  HOLDS: "HOLDS",
  FAILS: "FAILS",
  INCONCLUSIVE: "INCONCLUSIVE",
});

const freeze = (o) => Object.freeze(o);

/**
 * A symbol, meaning what the paper said it means.
 *
 * `meaning` has no default. A symbol the paper never defined comes back with
 * `defined: false` and nothing in the field, because the alternative — a
 * meaning taken from its shape or its customary use — is D04.
 */
export function symbolRecord({ documentId = null, symbol = null, meaning = null, spanId = null, dimension = null } = {}) {
  const defined = Boolean(spanId) && typeof meaning === "string" && meaning !== "";
  return freeze({
    kind: "SYMBOL_RECORD",
    id: `${documentId ?? "doc"}#sym:${symbol ?? "?"}`,
    symbol,
    meaning: defined ? meaning : null,
    spanId: defined ? spanId : null,
    defined,
    // Stated only when the paper states it. "m" is not metres because it
    // looks like metres.
    dimension: typeof dimension === "string" && dimension !== "" ? dimension : null,
    dimensionStated: typeof dimension === "string" && dimension !== "",
    inferredFromShape: false,
    paStatus: defined ? null : PA_STATUS.PA_CHECK_INCONCLUSIVE,
    line: defined
      ? `the paper defines ${symbol} at ${spanId}`
      : `${symbol ?? "this symbol"} is used and not defined where PCS looked · its meaning is unknown, not guessed`,
  });
}

/**
 * D04, enforced.
 *
 * A caller that wants a physical reading out of an expression's shape gets a
 * throw. Recognising a form is allowed; concluding what it is about is not.
 */
export function meaningFromShape(expression) {
  throw new TypeError(
    `the shape of "${expression}" does not give its meaning · `
    + "F = ma in shape is not a paper about Newtonian mechanics, and four symbols in a row are not a 4-vector · "
    + "read what the paper defines",
  );
}

/**
 * A formula at whatever level it has reached.
 *
 * The level is never argued up. `WELL_FORMED` needs a parse; `CHECKED` needs
 * a check record; everything else is `EXTRACTED` or `UNRESOLVED`.
 */
export function formulaInspection({
  documentId = null, spanId = null, expression = null,
  parsed = false, parseMethod = null, checks = [],
} = {}) {
  const cs = (Array.isArray(checks) ? checks : []).filter((c) => c && c.kind === "MATH_CHECK" && c.valid);
  const hasExpression = typeof expression === "string" && expression !== "";
  const level = !hasExpression ? INSPECTION_LEVEL.UNRESOLVED
    : cs.length > 0 ? INSPECTION_LEVEL.CHECKED
      : parsed ? INSPECTION_LEVEL.WELL_FORMED
        : INSPECTION_LEVEL.EXTRACTED;
  const subjects = [...new Set(cs.map((c) => c.subject))];
  return freeze({
    kind: "FORMULA_INSPECTION",
    id: `${documentId ?? "doc"}#math:${spanId ?? "?"}`,
    spanId,
    expression: hasExpression ? expression : null,
    level,
    parseMethod: parsed ? parseMethod : null,
    checks: freeze(cs),
    // The scope of what was checked, which is the stage's closure condition.
    checkedSubjects: freeze(subjects),
    uncheckedSubjects: freeze(Object.values(CHECK_SUBJECT).filter((s) => !subjects.includes(s))),
    // Said at every level, because CHECKED is the one that sounds like more
    // than it is.
    correct: null,
    validated: false,
    line: level === INSPECTION_LEVEL.CHECKED
      ? `${cs.length} check(s) on ${subjects.join(", ")} · everything else about this formula is unchecked`
      : level === INSPECTION_LEVEL.WELL_FORMED
        ? "it parses · parsing is not checking"
        : level === INSPECTION_LEVEL.EXTRACTED
          ? "it came out of the page · nothing has been read of it"
          : "nothing could be established about this formula",
  });
}

/**
 * A check, which is only a check when it says what it did.
 *
 * Method, inputs, assumptions, scope, result. Missing any one and the record
 * comes back invalid, so a formula cannot reach CHECKED on it.
 */
export function mathCheck({
  subject = null, method = null, inputs = null, assumptions = null,
  scope = null, result = null, spanId = null, detail = null,
} = {}) {
  const missing = [];
  if (!Object.values(CHECK_SUBJECT).includes(subject)) missing.push("subject");
  if (!method) missing.push("method");
  if (inputs === null || inputs === undefined) missing.push("inputs");
  if (!Array.isArray(assumptions)) missing.push("assumptions");
  if (!scope) missing.push("scope");
  if (!Object.values(CHECK_RESULT).includes(result)) missing.push("result");
  const valid = missing.length === 0;
  return freeze({
    kind: "MATH_CHECK",
    valid,
    subject: valid ? subject : null,
    method: valid ? method : null,
    inputs: valid ? freeze(Array.isArray(inputs) ? [...inputs] : inputs) : null,
    // An empty list is a statement: nothing was assumed. A missing list is not.
    assumptions: valid ? freeze([...assumptions]) : null,
    scope: valid ? scope : null,
    result: valid ? result : null,
    spanId, detail,
    missingFields: freeze(missing),
    paStatus: valid ? (result === CHECK_RESULT.INCONCLUSIVE ? PA_STATUS.PA_CHECK_INCONCLUSIVE : null) : PA_STATUS.PA_CHECK_INCONCLUSIVE,
    line: valid
      ? `${subject} checked by ${method} over ${scope} · ${result}`
      : `not a check · missing ${missing.join(", ")}`,
  });
}

/**
 * Dimensions, and the difference between agreeing and nobody having said.
 */
export function dimensionalCheck({ terms = [], scope = null, method = "dimensional-analysis" } = {}) {
  const ts = (Array.isArray(terms) ? terms : []).filter((t) => t && t.kind === "SYMBOL_RECORD");
  const stated = ts.filter((t) => t.dimensionStated);
  if (stated.length < ts.length || ts.length === 0) {
    return mathCheck({
      subject: CHECK_SUBJECT.DIMENSIONS, method,
      inputs: ts.map((t) => t.symbol), assumptions: [],
      scope: scope ?? "the terms given",
      result: CHECK_RESULT.INCONCLUSIVE,
      detail: ts.length === 0
        ? "no terms were given"
        : `${ts.length - stated.length} of ${ts.length} terms have no stated dimension · nothing follows about whether they agree`,
    });
  }
  const dims = [...new Set(stated.map((t) => t.dimension))];
  return mathCheck({
    subject: CHECK_SUBJECT.DIMENSIONS, method,
    inputs: ts.map((t) => t.symbol), assumptions: [],
    scope: scope ?? "the terms given",
    result: dims.length === 1 ? CHECK_RESULT.HOLDS : CHECK_RESULT.FAILS,
    detail: dims.length === 1 ? `all terms are ${dims[0]}` : `terms differ: ${dims.join(" vs ")}`,
  });
}

/**
 * The thing this module will not do.
 *
 * There is no `validate(paper)`. A caller that asks for one is told why.
 */
export function paperVerdict() {
  throw new TypeError(
    "there is no paper-level verdict here · "
    + "checking some steps is checking some steps, and a paper is not validated by the parts of it somebody looked at · "
    + "ask inspectionCoverage() what was checked and what was not",
  );
}

/**
 * What was checked, and what was not. The honest aggregate.
 */
export function inspectionCoverage({ documentId = null, formulae = [] } = {}) {
  const fs = (Array.isArray(formulae) ? formulae : []).filter((f) => f && f.kind === "FORMULA_INSPECTION");
  const byLevel = Object.fromEntries(Object.values(INSPECTION_LEVEL).map((l) => [l, fs.filter((f) => f.level === l).length]));
  const checked = fs.filter((f) => f.level === INSPECTION_LEVEL.CHECKED);
  const failing = checked.filter((f) => f.checks.some((c) => c.result === CHECK_RESULT.FAILS));
  const subjects = [...new Set(checked.flatMap((f) => f.checkedSubjects))];
  return freeze({
    kind: "INSPECTION_COVERAGE",
    stage: "PA-06",
    documentId,
    formulae: fs.length,
    byLevel: freeze(byLevel),
    checkedSubjects: freeze(subjects),
    neverChecked: freeze(Object.values(CHECK_SUBJECT).filter((s) => !subjects.includes(s))),
    findings: freeze(failing.map((f) => freeze({
      formula: f.id,
      failed: f.checks.filter((c) => c.result === CHECK_RESULT.FAILS).map((c) => freeze({ subject: c.subject, method: c.method, scope: c.scope, detail: c.detail })),
    }))),
    // The stage closes on the scope being traceable, not on the checks
    // passing. A paper whose mathematics fails a check is a paper whose
    // mathematics failed a check, and that is a finding and not an error here.
    closureMet: fs.every((f) => f.level !== INSPECTION_LEVEL.CHECKED || f.checks.every((c) => c.scope)),
    closureReason: "every check that was made says its method, inputs, assumptions and scope",
    paperValidated: false,
    line: `${byLevel.CHECKED} of ${fs.length} formulae had something checked · that is a statement about those steps and about nothing else`,
  });
}
