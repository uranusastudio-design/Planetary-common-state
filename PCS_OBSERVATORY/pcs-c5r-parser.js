/**
 * PCS C5R PHASE 1 — MINIMUM DETERMINISTIC EXPRESSION READER
 *
 * PROVENANCE NOTICE
 * -----------------
 * This file is a NEW implementation. It is NOT a restoration.
 * The previous C5 parser (pcs-expression-parser.js, pcs-script-reconstruction.js)
 * was lost with commits db15f9f / 750c10d / 9a1b18c and is not recoverable.
 * No code, no table, and no threshold in this file was copied from it, and
 * nothing here should be read as evidence of what the lost implementation did.
 * Behaviour below is derived only from the surviving written safety requirements.
 *
 * WHAT THIS READER DOES
 *   - Splits an expression into typed tokens.
 *   - Records, for every token, BOTH the glyph as written (`raw`) and the
 *     canonical class it belongs to (`value`). Literal comparison uses `raw`;
 *     notation-normalized comparison uses `value`.
 *   - Attaches superscripts and subscripts to the token they modify, keeping the
 *     marker, the text, and the encoding as written.
 *
 * WHAT THIS READER REFUSES TO DO
 *   - It does not evaluate, expand, factor, reorder, or simplify anything.
 *   - It does not decide that a symbolic superscript is an exponent. A raised
 *     symbol may be a power, a label, a frame index, or a component index, and
 *     the syntax alone does not settle it. Those get SCRIPT_ROLE.UNKNOWN.
 *   - It refuses any glyph it does not have an explicit entry for, rather than
 *     guessing. Unknown notation fails closed as UNSUPPORTED_SYNTAX.
 */

export const PARSE = Object.freeze({
  OK: "OK",
  UNSUPPORTED_SYNTAX: "UNSUPPORTED_SYNTAX",
});

export const TOKEN = Object.freeze({
  SYMBOL: "SYMBOL",
  NUMBER: "NUMBER",
  OPERATOR: "OPERATOR",
  OPEN: "OPEN",
  CLOSE: "CLOSE",
  RELATION: "RELATION",
  SEPARATOR: "SEPARATOR",
});

/**
 * POWER / INDEX are assigned only when the syntax alone is decisive.
 * LABEL is never inferred here: distinguishing a label from an index needs
 * evidence this reader does not have (document geometry, or the paper's own
 * notation table). It exists so that evidence-carrying callers can state it.
 */
export const SCRIPT_ROLE = Object.freeze({
  POWER: "POWER",
  INDEX: "INDEX",
  LABEL: "LABEL",
  UNKNOWN: "UNKNOWN",
  NONE: "NONE",
});

const OPERATOR_GLYPHS = new Map([
  ["+", "PLUS"],
  ["-", "MINUS"],
  ["−", "MINUS"],
  ["–", "MINUS"],
  ["—", "MINUS"],
  ["/", "DIVIDE"],
  ["∕", "DIVIDE"],
  ["⁄", "DIVIDE"],
  ["×", "CROSS"],
  ["\\times", "CROSS"],
  ["·", "DOT"],
  ["⋅", "DOT"],
  ["\\cdot", "DOT"],
  ["⊗", "TENSOR"],
  ["\\otimes", "TENSOR"],
  ["⊕", "DIRECT_SUM"],
  ["\\oplus", "DIRECT_SUM"],
  ["÷", "DIVIDE"],
  ["\\div", "DIVIDE"],
  ["±", "PLUS_MINUS"],
  ["\\pm", "PLUS_MINUS"],

  // Analysis and geometry notation. A glyph here is classified, never
  // interpreted: the class says which mark was written, not what it means in
  // this formula. An asterisk is an asterisk whether the author meant a
  // product or a Hodge star, and a bar is a bar whether it means absolute
  // value, a norm, or divisibility. Deciding between those needs the paper's
  // own words, which this reader does not have.
  ["∂", "PARTIAL"],
  ["\\partial", "PARTIAL"],
  ["∇", "NABLA"],
  ["\\nabla", "NABLA"],
  ["∫", "INTEGRAL"],
  ["\\int", "INTEGRAL"],
  ["∮", "CONTOUR_INTEGRAL"],
  ["\\oint", "CONTOUR_INTEGRAL"],
  ["Σ", "SUM"],
  ["∑", "SUM"],
  ["\\sum", "SUM"],
  ["Π", "PRODUCT"],
  ["∏", "PRODUCT"],
  ["\\prod", "PRODUCT"],
  ["∧", "WEDGE"],
  ["\\wedge", "WEDGE"],
  ["∨", "VEE"],
  ["\\vee", "VEE"],
  ["∩", "INTERSECTION"],
  ["\\cap", "INTERSECTION"],
  ["∪", "UNION"],
  ["\\cup", "UNION"],
  ["√", "RADICAL"],
  ["\\sqrt", "RADICAL"],
  ["|", "BAR"],
  ["‖", "DOUBLE_BAR"],
  ["∥", "DOUBLE_BAR"],
  ["*", "ASTERISK"],
  ["∗", "ASTERISK"],
]);

const RELATION_GLYPHS = new Map([
  ["=", "EQUALS"],
  ["≠", "NOT_EQUALS"],
  ["\\neq", "NOT_EQUALS"],
  ["≡", "IDENTICAL"],
  ["\\equiv", "IDENTICAL"],
  ["≈", "APPROX"],
  ["\\approx", "APPROX"],
  ["∝", "PROPORTIONAL"],
  ["\\propto", "PROPORTIONAL"],
  ["<", "LESS"],
  [">", "GREATER"],
  ["≤", "LESS_EQUAL"],
  ["\\leq", "LESS_EQUAL"],
  ["≥", "GREATER_EQUAL"],
  ["\\geq", "GREATER_EQUAL"],
  ["→", "MAPS_TO"],
  ["\\to", "MAPS_TO"],
  ["\\rightarrow", "MAPS_TO"],
  ["↦", "SENDS_TO"],
  ["\\mapsto", "SENDS_TO"],
  ["⇒", "IMPLIES"],
  ["\\Rightarrow", "IMPLIES"],
  ["⇔", "IFF"],
  ["\\Leftrightarrow", "IFF"],
  ["\\iff", "IFF"],
  ["∈", "ELEMENT_OF"],
  ["\\in", "ELEMENT_OF"],
  ["∉", "NOT_ELEMENT_OF"],
  ["\\notin", "NOT_ELEMENT_OF"],
  ["⊂", "SUBSET"],
  ["\\subset", "SUBSET"],
  ["⊆", "SUBSET_EQ"],
  ["\\subseteq", "SUBSET_EQ"],
  ["⊃", "SUPERSET"],
  ["\\supset", "SUPERSET"],
  ["⊇", "SUPERSET_EQ"],
  ["\\supseteq", "SUPERSET_EQ"],
  ["≅", "CONGRUENT"],
  ["\\cong", "CONGRUENT"],
  ["≃", "SIMILAR_EQ"],
  ["\\simeq", "SIMILAR_EQ"],
  ["∼", "SIMILAR"],
  ["\\sim", "SIMILAR"],
  // ":=" is one mark, and it is not "=". A definition introduces a name; an
  // equation asserts that two things already agree.
  [":=", "DEFINED_AS"],
  ["≔", "DEFINED_AS"],
]);

/** A comma or semicolon separates arguments; it asserts nothing. */
const SEPARATOR_GLYPHS = new Map([[",", "COMMA"], [";", "SEMICOLON"], [":", "COLON"]]);

const OPEN_GLYPHS = new Map([["(", "PAREN"], ["[", "BRACKET"], ["{", "BRACE"]]);
const CLOSE_GLYPHS = new Map([[")", "PAREN"], ["]", "BRACKET"], ["}", "BRACE"]]);

/** LaTeX commands that carry no mathematical content: size, spacing, upright. */
const LAYOUT_COMMANDS = new Set([
  "\\left", "\\right", "\\displaystyle", "\\textstyle", "\\scriptstyle",
  "\\quad", "\\qquad", "\\thinspace", "\\medspace", "\\thickspace",
  "\\mathrm", "\\mathit", "\\mathbf", "\\text", "\\bm", "\\boldsymbol",
]);

/** Single-character LaTeX spacing escapes: \, \; \: \! \  */
const LAYOUT_ESCAPES = new Set([",", ";", ":", "!", " "]);

/** Greek and other named symbol commands accepted as ordinary symbols. */
const SYMBOL_COMMANDS = new Set([
  "\\alpha", "\\beta", "\\gamma", "\\delta", "\\epsilon", "\\varepsilon",
  "\\zeta", "\\eta", "\\theta", "\\vartheta", "\\iota", "\\kappa", "\\lambda",
  "\\mu", "\\nu", "\\xi", "\\pi", "\\rho", "\\sigma", "\\tau", "\\upsilon",
  "\\phi", "\\varphi", "\\chi", "\\psi", "\\omega",
  "\\Gamma", "\\Delta", "\\Theta", "\\Lambda", "\\Xi", "\\Pi", "\\Sigma",
  "\\Upsilon", "\\Phi", "\\Psi", "\\Omega",
  "\\hbar", "\\ell", "\\infty", "\\emptyset",
]);

/** Constants written as a single non-letter glyph. */
const CONSTANT_GLYPHS = new Map([["∞", "infty"], ["∅", "emptyset"], ["ℵ", "aleph"]]);

export const SUPERSCRIPT_CHARS = new Map(Object.entries({
  "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
  "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
  "⁺": "+", "⁻": "-", "⁼": "=", "⁽": "(", "⁾": ")",
  "ⁿ": "n", "ⁱ": "i",
  "ᵃ": "a", "ᵇ": "b", "ᶜ": "c", "ᵈ": "d", "ᵉ": "e",
  "ᶠ": "f", "ᵍ": "g", "ʰ": "h", "ʲ": "j", "ᵏ": "k",
  "ˡ": "l", "ᵐ": "m", "ᵒ": "o", "ᵖ": "p", "ʳ": "r",
  "ˢ": "s", "ᵗ": "t", "ᵘ": "u", "ᵛ": "v", "ʷ": "w",
  "ˣ": "x", "ʸ": "y", "ᶻ": "z",
  "ᴬ": "A", "ᴮ": "B", "ᴰ": "D", "ᴱ": "E", "ᴳ": "G",
  "ᴴ": "H", "ᴵ": "I", "ᴶ": "J", "ᴷ": "K", "ᴸ": "L",
  "ᴹ": "M", "ᴺ": "N", "ᴼ": "O", "ᴾ": "P", "ᴿ": "R",
  "ᵀ": "T", "ᵁ": "U", "ⱽ": "V", "ᵂ": "W",
}));

export const SUBSCRIPT_CHARS = new Map(Object.entries({
  "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
  "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
  "₊": "+", "₋": "-", "₌": "=", "₍": "(", "₎": ")",
  "ₐ": "a", "ₑ": "e", "ₕ": "h", "ᵢ": "i", "ⱼ": "j",
  "ₖ": "k", "ₗ": "l", "ₘ": "m", "ₙ": "n", "ₒ": "o",
  "ₚ": "p", "ᵣ": "r", "ₛ": "s", "ₜ": "t", "ᵤ": "u",
  "ᵥ": "v", "ₓ": "x",
}));

const WHITESPACE = /[\s  -​  　]/u;
const LETTER = /\p{L}/u;
const DIGIT = /[0-9]/u;

const isLetter = (ch) => LETTER.test(ch);
const isDigit = (ch) => DIGIT.test(ch);
const isSpace = (ch) => WHITESPACE.test(ch);

/**
 * Script role from syntax alone.
 * A raised or lowered run of DIGITS is decisive: `^2` is an exponent, `_2` is
 * an index. Anything symbolic is not decisive and stays UNKNOWN, because the
 * same glyph position is used in the literature for powers, labels, frame
 * indices, and tensor components.
 */
const roleOf = (marker, text) => {
  const pureDigits = text.length > 0 && [...text].every(isDigit);
  if (!pureDigits) return SCRIPT_ROLE.UNKNOWN;
  return marker === "^" ? SCRIPT_ROLE.POWER : SCRIPT_ROLE.INDEX;
};

const unsupported = (detail) => Object.freeze({
  status: PARSE.UNSUPPORTED_SYNTAX,
  tokens: [],
  detail,
});

/** Reads a backslash command starting at i. Returns {command, next}. */
function readCommand(input, i) {
  let j = i + 1;
  if (j < input.length && LAYOUT_ESCAPES.has(input[j])) {
    return { command: "\\" + input[j], next: j + 1, escape: true };
  }
  while (j < input.length && isLetter(input[j])) j += 1;
  return { command: input.slice(i, j), next: j, escape: false };
}

/** Reads a script body at i (which points just past ^ or _). */
function readScriptBody(input, i) {
  if (i >= input.length) return null;
  if (input[i] === "{") {
    let j = i + 1;
    let body = "";
    while (j < input.length && input[j] !== "}") {
      if (input[j] === "{") return null; // nested grouping: fail closed
      body += input[j];
      j += 1;
    }
    if (j >= input.length) return null; // unterminated
    return { text: body, raw: input.slice(i, j + 1), next: j + 1, braced: true };
  }
  const ch = input[i];
  if (isLetter(ch) || isDigit(ch)) {
    return { text: ch, raw: ch, next: i + 1, braced: false };
  }
  return null;
}

export function parseExpression(input) {
  if (typeof input !== "string") return unsupported("NOT_A_STRING");
  const text = input.trim();
  if (text.length === 0) return unsupported("EMPTY");

  const tokens = [];
  const push = (type, value, raw) => {
    tokens.push({ type, value, raw, scripts: [] });
  };
  const attachScript = (marker, body, rawPrefix) => {
    const last = tokens[tokens.length - 1];
    if (!last) return false;
    last.scripts.push({
      marker,
      text: body.text,
      role: roleOf(marker, body.text),
      raw: rawPrefix + body.raw,
    });
    return true;
  };

  let i = 0;
  while (i < text.length) {
    const ch = text[i];

    if (isSpace(ch)) { i += 1; continue; }

    if (ch === "\\") {
      const { command, next, escape } = readCommand(text, i);
      if (escape || LAYOUT_COMMANDS.has(command)) { i = next; continue; }
      if (OPERATOR_GLYPHS.has(command)) {
        push(TOKEN.OPERATOR, OPERATOR_GLYPHS.get(command), command);
        i = next; continue;
      }
      if (RELATION_GLYPHS.has(command)) {
        push(TOKEN.RELATION, RELATION_GLYPHS.get(command), command);
        i = next; continue;
      }
      if (SYMBOL_COMMANDS.has(command)) {
        push(TOKEN.SYMBOL, command.slice(1), command);
        i = next; continue;
      }
      return unsupported("UNKNOWN_COMMAND:" + command);
    }

    if (ch === "^" || ch === "_") {
      const body = readScriptBody(text, i + 1);
      if (!body) return unsupported("MALFORMED_SCRIPT_AT:" + i);
      if (!attachScript(ch, body, ch)) return unsupported("SCRIPT_WITHOUT_BASE");
      i = body.next; continue;
    }

    if (SUPERSCRIPT_CHARS.has(ch) || SUBSCRIPT_CHARS.has(ch)) {
      const table = SUPERSCRIPT_CHARS.has(ch) ? SUPERSCRIPT_CHARS : SUBSCRIPT_CHARS;
      const marker = table === SUPERSCRIPT_CHARS ? "^" : "_";
      let j = i;
      let body = "";
      let raw = "";
      while (j < text.length && table.has(text[j])) {
        body += table.get(text[j]);
        raw += text[j];
        j += 1;
      }
      if (!attachScript(marker, { text: body, raw }, "")) {
        return unsupported("SCRIPT_WITHOUT_BASE");
      }
      i = j; continue;
    }

    if (isDigit(ch)) {
      let j = i;
      while (j < text.length && (isDigit(text[j]) || text[j] === ".")) j += 1;
      const raw = text.slice(i, j);
      push(TOKEN.NUMBER, raw, raw);
      i = j; continue;
    }

    if (isLetter(ch)) {
      push(TOKEN.SYMBOL, ch, ch);
      i += 1; continue;
    }

    const pair = text.slice(i, i + 2);
    if (RELATION_GLYPHS.has(pair)) {
      push(TOKEN.RELATION, RELATION_GLYPHS.get(pair), pair);
      i += 2; continue;
    }

    if (OPERATOR_GLYPHS.has(ch)) {
      push(TOKEN.OPERATOR, OPERATOR_GLYPHS.get(ch), ch);
      i += 1; continue;
    }
    if (RELATION_GLYPHS.has(ch)) {
      push(TOKEN.RELATION, RELATION_GLYPHS.get(ch), ch);
      i += 1; continue;
    }
    if (OPEN_GLYPHS.has(ch)) {
      push(TOKEN.OPEN, OPEN_GLYPHS.get(ch), ch);
      i += 1; continue;
    }
    if (CLOSE_GLYPHS.has(ch)) {
      push(TOKEN.CLOSE, CLOSE_GLYPHS.get(ch), ch);
      i += 1; continue;
    }

    if (CONSTANT_GLYPHS.has(ch)) {
      push(TOKEN.SYMBOL, CONSTANT_GLYPHS.get(ch), ch);
      i += 1; continue;
    }
    if (SEPARATOR_GLYPHS.has(ch)) {
      push(TOKEN.SEPARATOR, SEPARATOR_GLYPHS.get(ch), ch);
      i += 1; continue;
    }

    return unsupported("UNKNOWN_GLYPH:U+" + ch.codePointAt(0).toString(16).toUpperCase());
  }

  if (tokens.length === 0) return unsupported("NO_TOKENS");

  let depth = 0;
  for (const t of tokens) {
    if (t.type === TOKEN.OPEN) depth += 1;
    if (t.type === TOKEN.CLOSE) depth -= 1;
    if (depth < 0) return unsupported("UNBALANCED_BRACKETS");
  }
  if (depth !== 0) return unsupported("UNBALANCED_BRACKETS");

  return Object.freeze({ status: PARSE.OK, tokens, detail: null });
}

/**
 * Serializes tokens to a comparison key.
 *   normalizeGlyphs:false — literal level. Uses the glyph as written, so
 *                           `\times` and `×` are different, and `^{2}` and
 *                           `^2` are different.
 *   normalizeGlyphs:true  — notation level. Uses the canonical class, so those
 *                           pairs collapse. Symbol identity and script text are
 *                           never collapsed at either level.
 */
export function tokenKey(tokens, { normalizeGlyphs = true } = {}) {
  return tokens
    .map((t) => {
      const head = normalizeGlyphs ? `${t.type}:${t.value}` : `${t.type}:${t.raw}`;
      const scripts = t.scripts
        .map((s) => (normalizeGlyphs ? `${s.marker}${s.text}` : s.raw))
        .join("");
      return head + (scripts ? "{" + scripts + "}" : "");
    })
    .join(" ");
}

/** Per-token script report: what modifies what, and whether the role is settled. */
export function scriptRoles(tokens) {
  const out = [];
  for (const t of tokens) {
    for (const s of t.scripts) {
      out.push({ base: t.value, marker: s.marker, script: s.text, role: s.role });
    }
  }
  return out;
}
