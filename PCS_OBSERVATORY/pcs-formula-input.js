/**
 * pcs-formula-input.js — a formula typed straight in, with no paper behind it.
 *
 * Alvin's reason for wanting this is the whole design:
 *
 *   「使用者不一定要丟論文。也許我輸入了牛頓的公式、愛因斯坦的公式,
 *     我直接把公式丟進去,找對應的東西就好。
 *     因為那些公式是本來就存在的東西。」
 *
 * That last clause is what makes this legal. PA-06 has a function called
 * meaningFromShape() that throws, and its message names this feature's own
 * third example out loud — "F = ma in shape is not a paper about Newtonian
 * mechanics". D04 says the same. Neither is contradicted here, because the
 * point was never the shape:
 *
 *     PCS MAY READ SYNTAX
 *     PCS MUST CITE MEANING
 *
 * Reading that ∂_μ A_ν − ∂_ν A_μ holds two antisymmetric derivative terms is
 * syntax, and this module does that. Saying it is the electromagnetic field
 * strength tensor is a correspondence, it needs a citable reference, and
 * this module does not do it — that is ruling 4, still open. So a structural
 * match is reported as a structural match and never as a physical identity,
 * and nothing in here calls meaningFromShape(), which keeps throwing.
 *
 * The expression itself is kept exactly as typed. It is neither the source's
 * claim nor the user's measurement: it is a reference to mathematics that
 * already exists, and it gets its own identity rather than borrowing one.
 */

const freeze = Object.freeze;

export const FORMULA_INPUT_SPEC = freeze({
  id: "FORMULA_EXPLORER",
  stage: "FE-01",
  name: "USER_EXPRESSION_INPUT",
  version: "0.7-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "the expression survives unchanged, its syntax is read, and no meaning is claimed from its shape",
  does_not_imply: freeze([
    "the expression is a source claim",
    "the expression was verified by anyone",
    "a structural match is a mathematical equivalence",
    "a visualization of it is a proof",
    "narrowing a gap is solving it",
  ]),
});

/** Where an expression came from. The third entrance, and its own identity. */
export const EXPRESSION_ORIGIN = freeze({
  USER_PROVIDED_EXPRESSION: "USER_PROVIDED_EXPRESSION",
});

export const NOTATION = freeze({
  LATEX: "LATEX",
  PLAIN: "PLAIN",
  NATURAL_LANGUAGE: "NATURAL_LANGUAGE",
});

/**
 * Structures this module can recognise **as shapes**.
 *
 * Every name here describes an arrangement of symbols and none of them names
 * a physical object. COMMUTATOR is the presence of [a, b]; it is not
 * "non-abelian gauge theory". The distance between those two sentences is
 * ruling 4.
 */
export const STRUCTURE = freeze({
  EQUALITY: "EQUALITY",
  PRODUCT: "PRODUCT",
  SUM: "SUM",
  DIFFERENCE: "DIFFERENCE",
  QUOTIENT: "QUOTIENT",
  PARTIAL_DERIVATIVE: "PARTIAL_DERIVATIVE",
  ANTISYMMETRIC_DERIVATIVE_PAIR: "ANTISYMMETRIC_DERIVATIVE_PAIR",
  COMMUTATOR: "COMMUTATOR",
  INDEXED_SYMBOL: "INDEXED_SYMBOL",
  TWO_INDEX_OBJECT: "TWO_INDEX_OBJECT",
  CONSTANT_FACTOR: "CONSTANT_FACTOR",
  CONDITIONAL_QUESTION: "CONDITIONAL_QUESTION",
});

/** Why an input could not be parsed. Never "your input is wrong". */
export const MALFORMED = freeze({
  EMPTY: "EMPTY",
  NO_RELATION: "NO_RELATION",
  UNBALANCED_DELIMITERS: "UNBALANCED_DELIMITERS",
  MULTIPLE_RELATIONS: "MULTIPLE_RELATIONS",
});

const INDEX_CHARS = "μνρσαβγδijkl";

/**
 * The expression, kept.
 *
 * `raw` is never rewritten, normalised or prettified anywhere downstream;
 * a reader must always be able to see exactly what they typed.
 */
export function userExpression({ raw = null, notation = null, enteredAt = null } = {}) {
  const text = typeof raw === "string" ? raw : null;
  const guessed = notation ?? (
    text === null ? null
      : /\\[a-zA-Z]+|\^\{|_\{/.test(text) ? NOTATION.LATEX
        : /[?？]|under what conditions|what is|does .* follow/i.test(text) ? NOTATION.NATURAL_LANGUAGE
          : NOTATION.PLAIN
  );
  return freeze({
    kind: "USER_EXPRESSION",
    raw: text,
    notation: guessed,
    enteredAt,
    origin: EXPRESSION_ORIGIN.USER_PROVIDED_EXPRESSION,

    // The four things an expression typed into a box is not. Fields rather
    // than prose, so a test holds them and a later screen cannot drift.
    isSourceEvidence: false,
    isVerifiedObservation: false,
    // It becomes an established reference only when something cites it, and
    // nothing in this phase can cite. Ruling 4.
    isEstablishedReference: false,
    isProof: false,

    line: text === null
      ? "nothing was entered"
      : `${guessed} · kept as typed · USER_PROVIDED_EXPRESSION`,
  });
}

/**
 * The syntax, and only the syntax.
 *
 * Returns what arrangement of symbols is present. It does not return what
 * any of it is about, and `meaningDerived` is false on every path — the one
 * field in this module that a reviewer should check first.
 */
export function parseSyntax(expression) {
  const expr = expression && expression.kind === "USER_EXPRESSION" ? expression : userExpression({ raw: expression });
  const raw = expr.raw;

  const fail = (why, detail) => freeze({
    kind: "EXPRESSION_SYNTAX",
    expressionRaw: raw,
    notation: expr.notation,
    symbols: freeze([]), operators: freeze([]), structures: freeze([]),
    statedConditions: freeze([]),
    parsed: false,
    malformed: why,
    malformedDetail: detail,
    meaningDerived: false,
    // A parse failure is PCS's reading, not a verdict on the input.
    inputIsWrong: false,
    line: `not parsed · ${detail} · that is what PCS could read, not a judgement on what you typed`,
  });

  if (raw === null || raw.trim() === "") return fail(MALFORMED.EMPTY, "nothing was entered");

  const text = raw.trim();
  const naturalLanguage = expr.notation === NOTATION.NATURAL_LANGUAGE;

  for (const [open, close] of [["(", ")"], ["[", "]"], ["{", "}"]]) {
    const a = text.split(open).length - 1, b = text.split(close).length - 1;
    if (a !== b) return fail(MALFORMED.UNBALANCED_DELIMITERS, `${a} "${open}" and ${b} "${close}"`);
  }

  const relations = (text.match(/=/g) || []).length;
  if (!naturalLanguage && relations === 0) {
    return fail(MALFORMED.NO_RELATION, "no relation symbol, so there is nothing related to anything");
  }
  if (relations > 1) return fail(MALFORMED.MULTIPLE_RELATIONS, `${relations} equals signs in one expression`);

  const structures = [];
  const operators = [];
  const add = (s) => { if (!structures.includes(s)) structures.push(s); };
  const op = (o) => { if (!operators.includes(o)) operators.push(o); };

  if (naturalLanguage) {
    add(STRUCTURE.CONDITIONAL_QUESTION);
  } else {
    add(STRUCTURE.EQUALITY);
    op("=");
  }

  // Partial derivatives, and the antisymmetric pair that two of them make.
  const partials = [...text.matchAll(/∂[_]?\{?([A-Za-zμνρσαβγδ])\}?\s*([A-Za-z])[_]?\{?([A-Za-zμνρσαβγδ])\}?/g)];
  if (/∂|\\partial/.test(text)) { add(STRUCTURE.PARTIAL_DERIVATIVE); op("∂"); }
  if (partials.length >= 2) {
    const [a, b] = partials;
    // ∂_μ A_ν − ∂_ν A_μ: same field, indices exchanged, joined by a minus.
    if (a[2] === b[2] && a[1] === b[3] && a[3] === b[1] && /−|-/.test(text.slice(a.index, b.index))) {
      add(STRUCTURE.ANTISYMMETRIC_DERIVATIVE_PAIR);
    }
  }

  if (/\[[^\]]+,[^\]]*\]/.test(text)) { add(STRUCTURE.COMMUTATOR); op("[,]"); }
  if (/[−-]/.test(text)) { add(STRUCTURE.DIFFERENCE); op("−"); }
  if (/\+/.test(text)) { add(STRUCTURE.SUM); op("+"); }
  if (/\//.test(text)) { add(STRUCTURE.QUOTIENT); op("/"); }

  // Indexed symbols, and the two-index objects among them.
  const indexed = [...text.matchAll(/([A-Za-zΛΓ])[_]?\{([^}]+)\}|([A-Za-zΛΓ])[_]([A-Za-zμνρσαβγδ])/g)];
  if (indexed.length > 0) add(STRUCTURE.INDEXED_SYMBOL);
  for (const m of indexed) {
    const idx = m[2] ?? m[4] ?? "";
    if ([...idx].filter((c) => INDEX_CHARS.includes(c)).length >= 2) { add(STRUCTURE.TWO_INDEX_OBJECT); break; }
  }

  // A juxtaposition of two bare letters, which is a product in notation and
  // nothing more. F = ma is this and only this, here.
  if (!naturalLanguage && /(^|[=\s])[a-zA-Z][a-zA-Z]($|[\s+−\-])/.test(text)) { add(STRUCTURE.PRODUCT); op("·"); }
  if (/\d/.test(text) && !naturalLanguage) add(STRUCTURE.CONSTANT_FACTOR);

  const symbols = [...new Set((text.match(/[A-Za-zΛΓμνρσαβγδπ]/g) || []))];

  // Conditions the input itself states. Not conditions PCS thinks it needs —
  // those live in the card's missingOrUnresolved, and PCS never fills them.
  const statedConditions = [];
  for (const m of text.matchAll(/\b(?:given|with|where|assuming|for)\s+([^,.;?]+)/gi)) {
    statedConditions.push(m[1].trim());
  }

  return freeze({
    kind: "EXPRESSION_SYNTAX",
    expressionRaw: raw,
    notation: expr.notation,
    symbols: freeze(symbols),
    operators: freeze(operators),
    structures: freeze(structures),
    statedConditions: freeze(statedConditions),
    parsed: true,
    malformed: null,
    malformedDetail: null,

    // The line a reviewer checks first. Nothing on any path sets it true,
    // and meaningFromShape is never called from this file.
    meaningDerived: false,
    inputIsWrong: false,

    line: `${structures.length} structure(s): ${structures.join(", ")} · what these mean is not read from their shape`,
  });
}
