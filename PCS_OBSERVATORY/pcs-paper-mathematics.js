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

import { PA_STATUS } from "./pcs-paper-ingestion.js?v=closure-walks-offgraph-v45-ff5c8e6c";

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

/**
 * The four results, which are not four rungs. CR-03 of the cross-review.
 *
 * I built these as a single `level` and GPT caught it: UNRESOLVED is not
 * higher or lower than CHECKED, it is a question nobody has answered. A
 * formula can be extracted, parse cleanly, pass a dimensional check and have
 * its derivation unresolved — all four at once — and a single field makes the
 * system pick one of those truths to show.
 *
 *     DIMENSION_CHECKED and DERIVATION_UNRESOLVED are both true, together
 *
 * So they are kept as what they are: an extraction status, a syntax status,
 * a list of checks each with its own subject and result, and a list of
 * questions still open. `level` survives as a summary and says so.
 */
export const INSPECTION_LEVEL = Object.freeze({
  EXTRACTED: "EXTRACTED",
  WELL_FORMED: "WELL_FORMED",
  CHECKED: "CHECKED",
  UNRESOLVED: "UNRESOLVED",
});

export const EXTRACTION_STATUS = Object.freeze({
  EXTRACTED: "EXTRACTED",
  NOT_EXTRACTED: "NOT_EXTRACTED",
});

export const SYNTAX_STATUS = Object.freeze({
  WELL_FORMED: "WELL_FORMED",
  MALFORMED: "MALFORMED",
  NOT_PARSED: "NOT_PARSED",
});

/** A question that is open. Not a failure, and not a check that passed. */
export function openQuestion({ subject = null, why = null, spanId = null } = {}) {
  return Object.freeze({
    kind: "OPEN_QUESTION",
    subject,
    why: typeof why === "string" ? why : null,
    spanId,
    // Said out loud, because an unanswered question sitting beside a passed
    // check is exactly where a reader rounds up.
    answered: false,
    paStatus: PA_STATUS.PA_CHECK_INCONCLUSIVE,
    line: `${subject ?? "something"} is unresolved${why ? ` · ${why}` : ""} · a check elsewhere on this formula does not settle it`,
  });
}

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
  parsed = false, parseMethod = null, checks = [], open = [],
  inputVersion = null,
} = {}) {
  const cs = (Array.isArray(checks) ? checks : []).filter((c) => c && c.kind === "MATH_CHECK" && c.valid);
  const qs = (Array.isArray(open) ? open : []).filter((q) => q && q.kind === "OPEN_QUESTION");
  const hasExpression = typeof expression === "string" && expression !== "";
  const subjects = [...new Set(cs.map((c) => c.subject))];

  // W06: a check is bound to the input it was made against. Change the
  // formula or an assumption and the old CHECKED does not carry over.
  const stale = inputVersion
    ? cs.filter((c) => c.inputVersion && c.inputVersion !== inputVersion)
    : [];
  const live = cs.filter((c) => !stale.includes(c));
  const liveSubjects = [...new Set(live.map((c) => c.subject))];

  const summary = !hasExpression ? INSPECTION_LEVEL.UNRESOLVED
    : live.length > 0 ? INSPECTION_LEVEL.CHECKED
      : parsed ? INSPECTION_LEVEL.WELL_FORMED
        : INSPECTION_LEVEL.EXTRACTED;

  return freeze({
    kind: "FORMULA_INSPECTION",
    id: `${documentId ?? "doc"}#math:${spanId ?? "?"}`,
    spanId,
    expression: hasExpression ? expression : null,
    inputVersion,

    // The four, as four. None of them covers another.
    extractionStatus: hasExpression ? EXTRACTION_STATUS.EXTRACTED : EXTRACTION_STATUS.NOT_EXTRACTED,
    syntaxStatus: !hasExpression ? SYNTAX_STATUS.NOT_PARSED
      : parsed ? SYNTAX_STATUS.WELL_FORMED : SYNTAX_STATUS.NOT_PARSED,
    checks: freeze(live),
    openQuestions: freeze(qs),

    // A summary, named as one. It is the shortest true thing to say, not the
    // whole state, and a reader who needs the state reads the four fields.
    level: summary,
    levelIsASummary: true,
    hasUnresolved: qs.length > 0,

    parseMethod: parsed ? parseMethod : null,
    checkedSubjects: freeze(liveSubjects),
    uncheckedSubjects: freeze(Object.values(CHECK_SUBJECT).filter((s) => !liveSubjects.includes(s))),
    // W06 again, visible: checks made against an input this formula no longer
    // has are kept and not counted.
    staleChecks: freeze(stale.map((c) => freeze({ subject: c.subject, madeAgainst: c.inputVersion }))),

    correct: null,
    validated: false,
    line: [
      hasExpression ? "extracted" : "not extracted",
      parsed ? "parses" : "not parsed",
      live.length ? `${live.length} check(s) on ${liveSubjects.join(", ")}` : "no live check",
      qs.length ? `${qs.length} question(s) still open` : null,
      stale.length ? `${stale.length} check(s) stale against an older input` : null,
    ].filter(Boolean).join(" · "),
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
  inputVersion = null,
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
    // W06: what this check was made against. A check whose input has since
    // changed is not a check of the thing in front of you.
    inputVersion,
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
    // Kept beside the checks rather than under them: a formula with a passing
    // dimensional check and an unresolved derivation is both of those, and
    // the aggregate must not round it to the first.
    openQuestions: freeze(fs.flatMap((f) => f.openQuestions.map((q) => freeze({ formula: f.id, subject: q.subject, why: q.why })))),
    staleChecks: freeze(fs.flatMap((f) => f.staleChecks.map((c) => freeze({ formula: f.id, ...c })))),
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
