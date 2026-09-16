/**
 * PCS C5R PHASE 1 — LITERAL AND NOTATION-NORMALIZED ALIGNMENT
 *
 * PROVENANCE NOTICE
 * -----------------
 * This file is a NEW implementation. It is NOT a restoration of the lost C5
 * alignment engine (pcs-canonical-alignment.js, lost with commits db15f9f /
 * 750c10d / 9a1b18c). No behaviour here was inferred from that engine's old
 * PASS reports, and this file makes no claim of continuity with it.
 *
 * WHAT THIS ENGINE MAY CONCLUDE
 *   LITERAL_MATCH             the two expressions are the same string of tokens
 *   NOTATION_NORMALIZED_MATCH they differ only by transforms on the explicit
 *                             rule list below, each of which is individually
 *                             named in the result
 *   NO_ALIGNMENT              anything else, with a specific refusal reason
 *   UNSUPPORTED_SYNTAX        at least one side could not be read
 *
 * WHAT THIS ENGINE MUST NEVER CONCLUDE
 *   No algebraic equivalence. No conditioned equivalence. No variable renaming.
 *   No semantic symbol mapping. No index removal. No tensor or index
 *   interpretation. No condition inference. No similarity score, no fuzzy
 *   match, no candidate ranking. There is no threshold in this file to tune.
 *
 * FAIL-CLOSED RULE
 *   A pair whose normalized keys agree but whose difference is not explained by
 *   a listed rule is REFUSED (UNRECOGNIZED_NORMALIZATION), not accepted. Adding
 *   a new notation transform requires adding it to NORMALIZATION_RULES and to
 *   RULE_DETECTORS, with its own test.
 */

import {
  PARSE,
  TOKEN,
  SUPERSCRIPT_CHARS,
  SUBSCRIPT_CHARS,
  parseExpression,
  tokenKey,
} from "./pcs-c5r-parser.js";

export const C5R_ALIGNMENT = Object.freeze({
  LITERAL_MATCH: "LITERAL_MATCH",
  NOTATION_NORMALIZED_MATCH: "NOTATION_NORMALIZED_MATCH",
  NO_ALIGNMENT: "NO_ALIGNMENT",
  UNSUPPORTED_SYNTAX: "UNSUPPORTED_SYNTAX",
  /**
   * The expression matches a form the record DECLARES as an alternative, and
   * that form is not the one the cited source prints. This is a traceability
   * result, not a licence: it says which record a figure's wording belongs to
   * and how that wording departs from the source. It never authorizes, so the
   * set of authorizing conclusions is still exactly two.
   */
  VARIANT_FORM_MATCH: "VARIANT_FORM_MATCH",
});

export const REFUSAL = Object.freeze({
  SYMBOL_IDENTITY_DIFFERS: "SYMBOL_IDENTITY_DIFFERS",
  SCRIPT_DIFFERS: "SCRIPT_DIFFERS",
  OPERATOR_DIFFERS: "OPERATOR_DIFFERS",
  RELATION_DIFFERS: "RELATION_DIFFERS",
  NUMBER_DIFFERS: "NUMBER_DIFFERS",
  OPERAND_ORDER_DIFFERS: "OPERAND_ORDER_DIFFERS",
  STRUCTURE_DIFFERS: "STRUCTURE_DIFFERS",
  UNSUPPORTED_SYNTAX: "UNSUPPORTED_SYNTAX",
  WOULD_REQUIRE_ALGEBRA: "WOULD_REQUIRE_ALGEBRA",
  WOULD_REQUIRE_SEMANTIC_MAPPING: "WOULD_REQUIRE_SEMANTIC_MAPPING",
  UNRECOGNIZED_NORMALIZATION: "UNRECOGNIZED_NORMALIZATION",
  PROSE_CONTAMINATION: "PROSE_CONTAMINATION",
  MATCHES_ONLY_AUTHOR_RENDERING: "MATCHES_ONLY_AUTHOR_RENDERING",
});

/**
 * The complete, closed list of notation transforms this phase treats as
 * not-a-difference. Each entry states what it collapses and what it must never
 * collapse. Nothing outside this list is normalizable.
 */
export const NORMALIZATION_RULES = Object.freeze([
  Object.freeze({
    id: "WHITESPACE_AROUND_TOKENS",
    treats_as_same: "presence or absence of ordinary spaces between tokens",
    example: "F=q(E+v×B)  ~  F = q(E + v × B)",
    never: "does not remove a space that separates two distinct symbols",
  }),
  Object.freeze({
    id: "NON_BREAKING_SPACE",
    treats_as_same: "non-breaking, thin, and hair spaces versus an ordinary space",
    example: "F = ma  ~  F = ma",
    never: "does not remove the space, only equates its encoding",
  }),
  Object.freeze({
    id: "LATEX_SIZING_AND_SPACING",
    treats_as_same: "\\left \\right \\quad \\, \; \\! \\displaystyle \\mathrm and kin",
    example: "\\left( E \\right)  ~  (E)",
    never: "does not drop a command that carries mathematical content",
  }),
  Object.freeze({
    id: "TYPOGRAPHIC_MINUS",
    treats_as_same: "U+2212 minus, en dash, em dash, and ASCII hyphen-minus",
    example: "a − b  ~  a - b",
    never: "does not equate minus with any other operator",
  }),
  Object.freeze({
    id: "MULTIPLICATION_GLYPH_CROSS",
    treats_as_same: "the cross product written as × or as \\times",
    example: "v \\times B  ~  v × B",
    never: "does not equate cross product with dot product or juxtaposition",
  }),
  Object.freeze({
    id: "MULTIPLICATION_GLYPH_DOT",
    treats_as_same: "the dot product written as ·, ⋅, or \\cdot",
    example: "E \\cdot B  ~  E · B",
    never: "does not equate dot product with cross product or juxtaposition",
  }),
  Object.freeze({
    id: "DIVISION_GLYPH",
    treats_as_same: "solidus /, division slash ∕, fraction slash ⁄, and \\div",
    example: "a ∕ b  ~  a / b",
    never: "does not convert a slash into a stacked fraction or vice versa",
  }),
  Object.freeze({
    id: "SCRIPT_ENCODING",
    treats_as_same: "a Unicode script character versus its ^ or _ spelling",
    example: "T²  ~  T^2 ;  E₂  ~  E_2",
    never: "does not change the marker: a superscript never becomes a subscript",
  }),
  Object.freeze({
    id: "SCRIPT_BRACES",
    treats_as_same: "braces around a single-token script body",
    example: "X^{2}  ~  X^2",
    never: "does not remove a script, and does not merge two scripts into one",
  }),
  Object.freeze({
    id: "LATEX_COMMAND_SPELLING",
    treats_as_same: "a named LaTeX command and the Unicode glyph for the same mark, for the pairs the reader's own table lists",
    example: "A \\wedge B  ~  A ∧ B ;  \\int f  ~  ∫ f ;  x \\in S  ~  x ∈ S",
    never: "does not equate two different marks: a wedge is not a vee, an integral is not a contour integral, a subset is not a subset-or-equal. The multiplication and division glyphs keep their own rules above and are not reported under this one.",
  }),
  Object.freeze({
    id: "BRACKET_SPACING",
    treats_as_same: "spaces immediately inside or outside a bracket",
    example: "q ( E )  ~  q(E)",
    never: "does not add, remove, or retype a bracket",
  }),
]);

const NORMALIZATION_RULE_IDS = Object.freeze(NORMALIZATION_RULES.map((r) => r.id));

const EXOTIC_SPACE = /[  -​  　]/;
const LATEX_LAYOUT = /\\(left|right|quad|qquad|displaystyle|textstyle|scriptstyle|mathrm|mathit|mathbf|text|bm|boldsymbol|thinspace|medspace|thickspace)\b|\\[,;:! ]/;
const LATEX_LAYOUT_G = new RegExp(LATEX_LAYOUT.source, "g");
const TYPOGRAPHIC_MINUS = /[−–—]/;
const CROSS_ANY = /×|\\times/;
const DOT_ANY = /[·⋅]|\\cdot/;
const DIVISION_ANY = /[/∕⁄÷]|\\div/;
const DIVISION_EXOTIC = /[∕⁄÷]|\\div/;
const BRACED_SCRIPT = /[\^_]\{/;

const SCRIPT_CHAR_CLASS = new RegExp(
  "[" + [...SUPERSCRIPT_CHARS.keys(), ...SUBSCRIPT_CHARS.keys()].join("") + "]",
);
const SCRIPT_CHAR_CLASS_G = new RegExp(SCRIPT_CHAR_CLASS.source, "g");

const stripWhitespace = (s) => s.replace(/\s/gu, "");
const stripBracketSpaces = (s) => s.replace(/\s*([()\[\]])\s*/g, "$1");

/**
 * Rewrites a written form using only the GLYPH-level rules on the list, leaving
 * whitespace alone. Two forms whose glyph canonicalizations differ only by
 * whitespace are exactly the pairs the whitespace rules explain. This is a
 * reporting aid: it never decides alignment, which is settled by token keys.
 */
function glyphCanon(text) {
  let out = String(text);
  out = out.replace(LATEX_LAYOUT_G, "");
  out = out.replace(/\\times/g, "×");
  out = out.replace(/\\cdot/g, "·").replace(/⋅/g, "·");
  out = out.replace(/\\div/g, "/").replace(/[∕⁄÷]/g, "/");
  out = out.replace(/[−–—]/g, "-");
  out = out.replace(/([\^_])\{([^{}]*)\}/g, "$1$2");
  out = out.replace(SCRIPT_CHAR_CLASS_G, (ch) =>
    (SUPERSCRIPT_CHARS.has(ch) ? "^" : "_") +
    (SUPERSCRIPT_CHARS.get(ch) ?? SUBSCRIPT_CHARS.get(ch)));
  out = out.replace(EXOTIC_SPACE, " ").replace(new RegExp(EXOTIC_SPACE.source, "g"), " ");
  return out;
}

/**
 * Each detector answers one question: did this specific listed rule have to be
 * invoked to explain the difference between these two written forms? A rule is
 * reported only when it actually fired.
 */
const RULE_DETECTORS = Object.freeze([
  ["WHITESPACE_AROUND_TOKENS", (a, b) => {
    const ga = glyphCanon(a);
    const gb = glyphCanon(b);
    if (ga === gb) return false;
    if (stripWhitespace(ga) !== stripWhitespace(gb)) return false;
    return stripBracketSpaces(ga) !== stripBracketSpaces(gb);
  }],
  ["NON_BREAKING_SPACE", (a, b) => EXOTIC_SPACE.test(a) !== EXOTIC_SPACE.test(b)],
  ["LATEX_SIZING_AND_SPACING", (a, b) => LATEX_LAYOUT.test(a) !== LATEX_LAYOUT.test(b)],
  ["TYPOGRAPHIC_MINUS", (a, b) => TYPOGRAPHIC_MINUS.test(a) !== TYPOGRAPHIC_MINUS.test(b)],
  ["MULTIPLICATION_GLYPH_CROSS", (a, b) =>
    CROSS_ANY.test(a) && CROSS_ANY.test(b) && (/\\times/.test(a) !== /\\times/.test(b))],
  ["MULTIPLICATION_GLYPH_DOT", (a, b) =>
    DOT_ANY.test(a) && DOT_ANY.test(b) &&
    (a.replace(/\\cdot/g, "·").replace(/⋅/g, "·") !== a ||
     b.replace(/\\cdot/g, "·").replace(/⋅/g, "·") !== b) &&
    (/\\cdot/.test(a) !== /\\cdot/.test(b) || /⋅/.test(a) !== /⋅/.test(b))],
  ["DIVISION_GLYPH", (a, b) =>
    DIVISION_ANY.test(a) && DIVISION_ANY.test(b) &&
    (DIVISION_EXOTIC.test(a) !== DIVISION_EXOTIC.test(b))],
  ["SCRIPT_ENCODING", (a, b) => SCRIPT_CHAR_CLASS.test(a) !== SCRIPT_CHAR_CLASS.test(b)],
  ["SCRIPT_BRACES", (a, b) => BRACED_SCRIPT.test(a) !== BRACED_SCRIPT.test(b)],
  ["LATEX_COMMAND_SPELLING", (a, b) => {
    // The three multiplication and division families are reported under their
    // own rules, so they are excluded here rather than counted twice.
    const owned = /^\\(times|cdot|div)$/;
    const commands = (t) => new Set((String(t).match(/\\[a-zA-Z]+/g) || []).filter((c) => !owned.test(c)));
    const ca = commands(a);
    const cb = commands(b);
    if (ca.size === cb.size && [...ca].every((c) => cb.has(c))) return false;
    return true;
  }],
  ["BRACKET_SPACING", (a, b) => {
    const ga = glyphCanon(a);
    const gb = glyphCanon(b);
    if (ga === gb) return false;
    return stripBracketSpaces(ga) === stripBracketSpaces(gb);
  }],
]);

function rulesApplied(a, b) {
  const fired = new Set(
    RULE_DETECTORS.filter(([, differs]) => differs(a, b)).map(([id]) => id),
  );
  return NORMALIZATION_RULE_IDS.filter((id) => fired.has(id));
}

const normalizedTokenKey = (t) => {
  const scripts = t.scripts.map((s) => `${s.marker}${s.text}`).join("");
  return `${t.type}:${t.value}` + (scripts ? "{" + scripts + "}" : "");
};

const multiset = (items) => {
  const m = new Map();
  for (const it of items) m.set(it, (m.get(it) || 0) + 1);
  return m;
};

const sameMultiset = (a, b) => {
  const ma = multiset(a);
  const mb = multiset(b);
  if (ma.size !== mb.size) return false;
  for (const [k, v] of ma) if (mb.get(k) !== v) return false;
  return true;
};

const symbolIdentities = (tokens) =>
  tokens.filter((t) => t.type === TOKEN.SYMBOL).map((t) => t.value);

const shapeOf = (tokens) =>
  tokens
    .map((t) => (t.type === TOKEN.SYMBOL
      ? "SYMBOL" + t.scripts.map((s) => `${s.marker}${s.text}`).join("")
      : normalizedTokenKey(t)))
    .join(" ");

/**
 * A run of four or more adjacent bare symbols with nothing between them is
 * running text that leaked into the expression, not a product of four
 * variables. This test can only ADD a refusal, never grant one, so it cannot
 * be used to inflate an alignment count; a legitimate four-factor juxtaposition
 * is refused rather than risk aligning against a sentence.
 */
const PROSE_RUN_LENGTH = 4;

function proseRun(tokens) {
  let run = 0;
  for (const t of tokens) {
    if (t.type === TOKEN.SYMBOL && t.scripts.length === 0) {
      run += 1;
      if (run >= PROSE_RUN_LENGTH) return true;
    } else {
      run = 0;
    }
  }
  return false;
}

/** Refusal reason for two token streams that do not normalize to the same key. */
function diagnose(left, right) {
  const lk = left.map(normalizedTokenKey);
  const rk = right.map(normalizedTokenKey);

  if (proseRun(left) || proseRun(right)) {
    return {
      reason: REFUSAL.PROSE_CONTAMINATION,
      at: null,
      left: lk.join(" "),
      right: rk.join(" "),
    };
  }

  // Same tokens, different sequence. Say that, rather than reporting whichever
  // symbol happens to sit at the first position where the two streams diverge.
  if (sameMultiset(lk, rk) && lk.join(" ") !== rk.join(" ")) {
    return { reason: REFUSAL.OPERAND_ORDER_DIFFERS, at: null, left: lk.join(" "), right: rk.join(" ") };
  }

  // Identical shape, but the two sides share no symbol at all: a wholesale
  // rename. Naming it is more useful than pointing at the first letter, and it
  // states plainly the operation this phase refuses to perform.
  const ls = symbolIdentities(left);
  const rs = symbolIdentities(right);
  const sameShape = left.length === right.length &&
    left.every((t, i) => t.type === right[i].type &&
      t.scripts.map((x) => x.marker + x.text).join("") ===
      right[i].scripts.map((x) => x.marker + x.text).join(""));
  if (sameShape && ls.length > 0 && !ls.some((x) => rs.includes(x))) {
    return { reason: REFUSAL.WOULD_REQUIRE_SEMANTIC_MAPPING, at: null, left: ls.join(","), right: rs.join(",") };
  }

  if (lk.length === rk.length) {
    for (let i = 0; i < lk.length; i += 1) {
      if (lk[i] === rk[i]) continue;
      const a = left[i];
      const b = right[i];
      if (a.type === TOKEN.SYMBOL && b.type === TOKEN.SYMBOL) {
        if (a.value === b.value) {
          return {
            reason: REFUSAL.SCRIPT_DIFFERS,
            at: i,
            left: a.raw + a.scripts.map((x) => x.raw).join(""),
            right: b.raw + b.scripts.map((x) => x.raw).join(""),
          };
        }
        return { reason: REFUSAL.SYMBOL_IDENTITY_DIFFERS, at: i, left: a.value, right: b.value };
      }
      if (a.type === TOKEN.OPERATOR && b.type === TOKEN.OPERATOR) {
        return { reason: REFUSAL.OPERATOR_DIFFERS, at: i, left: a.value, right: b.value };
      }
      // A relation is a scientific claim: = and ≈ and ∝ say different things.
      if (a.type === TOKEN.RELATION && b.type === TOKEN.RELATION) {
        return { reason: REFUSAL.RELATION_DIFFERS, at: i, left: a.value, right: b.value };
      }
      if (a.type === TOKEN.NUMBER && b.type === TOKEN.NUMBER) {
        return { reason: REFUSAL.NUMBER_DIFFERS, at: i, left: a.value, right: b.value };
      }
      // Same kind of token, different bracket: a structural difference, not
      // something a rearrangement would explain.
      if (a.type === b.type) {
        return { reason: REFUSAL.STRUCTURE_DIFFERS, at: i, left: a.raw, right: b.raw };
      }
      // Different kinds of token at this position. Do not decide here: the
      // rearrangement checks below give a more informative answer.
      break;
    }
  }

  // Same symbols and same numbers, differently arranged: closing that gap is
  // algebra, which this phase does not do.
  if (sameMultiset(ls, rs)) {
    return { reason: REFUSAL.WOULD_REQUIRE_ALGEBRA, at: null, left: lk.join(" "), right: rk.join(" ") };
  }

  const scriptsOnly = left.length === right.length &&
    left.every((t, i) => t.type === right[i].type && t.value === right[i].value);
  if (scriptsOnly) {
    return { reason: REFUSAL.SCRIPT_DIFFERS, at: null, left: lk.join(" "), right: rk.join(" ") };
  }

  return { reason: REFUSAL.STRUCTURE_DIFFERS, at: null, left: lk.join(" "), right: rk.join(" ") };
}

const result = (alignment, extra) => Object.freeze({
  alignment,
  refusal: null,
  rules_applied: [],
  detail: null,
  ...extra,
});

/**
 * Compares one paper expression against one canonical expression.
 * Returns a decision, never a score.
 */
export function alignPhase1(paperExpression, canonicalExpression) {
  const lp = parseExpression(paperExpression);
  const rp = parseExpression(canonicalExpression);

  if (lp.status !== PARSE.OK || rp.status !== PARSE.OK) {
    return result(C5R_ALIGNMENT.UNSUPPORTED_SYNTAX, {
      refusal: REFUSAL.UNSUPPORTED_SYNTAX,
      detail: {
        paper: lp.status === PARSE.OK ? null : lp.detail,
        canonical: rp.status === PARSE.OK ? null : rp.detail,
      },
    });
  }

  const literalL = tokenKey(lp.tokens, { normalizeGlyphs: false });
  const literalR = tokenKey(rp.tokens, { normalizeGlyphs: false });
  if (literalL === literalR) {
    return result(C5R_ALIGNMENT.LITERAL_MATCH, {});
  }

  const normL = tokenKey(lp.tokens, { normalizeGlyphs: true });
  const normR = tokenKey(rp.tokens, { normalizeGlyphs: true });
  if (normL === normR) {
    const rules = rulesApplied(String(paperExpression), String(canonicalExpression));
    if (rules.length === 0) {
      return result(C5R_ALIGNMENT.NO_ALIGNMENT, {
        refusal: REFUSAL.UNRECOGNIZED_NORMALIZATION,
        detail: { paper: literalL, canonical: literalR },
      });
    }
    return result(C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, { rules_applied: rules });
  }

  const d = diagnose(lp.tokens, rp.tokens);
  return result(C5R_ALIGNMENT.NO_ALIGNMENT, {
    refusal: d.reason,
    detail: { at: d.at, paper: d.left, canonical: d.right },
  });
}

/** The only two outcomes that may lead to an authorization downstream. */
export function mayAuthorize(res) {
  return res?.alignment === C5R_ALIGNMENT.LITERAL_MATCH ||
    res?.alignment === C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH;
}

/**
 * Compares one expression against a whole corpus record: first the form its
 * cited source prints, then any alternative form the record declares.
 *
 * The record's own expression is tried first and is the only one that can
 * authorize. A match against a declared AUTHOR_RENDERING is reported as
 * VARIANT_FORM_MATCH, carrying where that rendering came from and how it
 * differs, so a caller can say "this wording belongs to that record, and it is
 * not what the source printed" instead of having to choose between claiming a
 * match and reporting nothing.
 *
 * A declared SOURCE_DISPLAYED form is a second form the same source prints, so
 * matching it authorizes exactly as the primary expression does.
 */
export function alignAgainstRecord(expression, record) {
  const primary = alignPhase1(expression, record?.expression);
  if (primary.alignment !== C5R_ALIGNMENT.NO_ALIGNMENT) return primary;

  for (const form of record?.equivalent_forms || []) {
    const variant = alignPhase1(expression, form.expression);
    if (!mayAuthorize(variant)) continue;

    if (form.form_origin === "SOURCE_DISPLAYED") {
      return Object.freeze({ ...variant, matched_form: form });
    }
    return Object.freeze({
      alignment: C5R_ALIGNMENT.VARIANT_FORM_MATCH,
      refusal: REFUSAL.MATCHES_ONLY_AUTHOR_RENDERING,
      rules_applied: variant.rules_applied,
      matched_form: form,
      detail: {
        matched: form.expression,
        source_form: record?.expression ?? null,
        difference: form.difference_from_canonical ?? null,
        origin_document: form.origin_document ?? null,
        origin_locator: form.origin_locator ?? null,
      },
    });
  }

  return primary;
}
