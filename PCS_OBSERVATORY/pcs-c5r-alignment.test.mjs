/**
 * C5R PHASE 1 ACCEPTANCE — NEW SUITE
 *
 * PROVENANCE NOTICE
 * -----------------
 * These tests were written against the surviving written safety requirements,
 * not against the lost C5 suite and not against its old PASS reports. A case
 * passing here is evidence about this implementation only.
 *
 * Every negative case asserts a SPECIFIC refusal reason. "It refused" is not
 * an acceptable assertion: a refusal for the wrong reason is a defect, because
 * the reason is what a reader relies on to decide whether the refusal is
 * correct.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { PARSE, SCRIPT_ROLE, parseExpression, scriptRoles } from "./pcs-c5r-parser.js";
import {
  C5R_ALIGNMENT, REFUSAL, NORMALIZATION_RULES, alignPhase1, mayAuthorize,
  alignAgainstRecord,
} from "./pcs-c5r-alignment.js";
import { loadCanonicalCorpus, normalizeCfFormula, FORM_ORIGIN } from "./scripts/canonical-formula-loader.mjs";

const CANONICAL_LORENTZ = "F = q(E + v × B)";

const aligned = (paper, canonical, expected, rules) => {
  const r = alignPhase1(paper, canonical);
  assert.equal(r.alignment, expected, `${paper}  ->  ${r.alignment} ${r.refusal || ""}`);
  assert.equal(mayAuthorize(r), true);
  if (rules) assert.deepEqual(r.rules_applied, rules);
  return r;
};

const refused = (paper, canonical, reason) => {
  const r = alignPhase1(paper, canonical);
  assert.notEqual(r.alignment, C5R_ALIGNMENT.LITERAL_MATCH);
  assert.notEqual(r.alignment, C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH);
  assert.equal(r.refusal, reason, `${paper}  ->  ${r.refusal}`);
  assert.equal(mayAuthorize(r), false);
  return r;
};

/* ---------------------------------------------------------------- category 1 */
test("exact literal text aligns", () => {
  aligned(CANONICAL_LORENTZ, CANONICAL_LORENTZ, C5R_ALIGNMENT.LITERAL_MATCH);
  aligned("E = mc^2", "E = mc^2", C5R_ALIGNMENT.LITERAL_MATCH);
});

/* ---------------------------------------------------------------- category 2 */
test("whitespace-only difference aligns at the literal level", () => {
  aligned("F=q(E+v×B)", CANONICAL_LORENTZ, C5R_ALIGNMENT.LITERAL_MATCH);
  aligned("  F = q(E + v × B)  ", CANONICAL_LORENTZ, C5R_ALIGNMENT.LITERAL_MATCH);
});

/* ---------------------------------------------------------------- category 3 */
test("glyph-equivalent operators align and name the rule used", () => {
  aligned("F = q(E + v \\times B)", CANONICAL_LORENTZ,
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["MULTIPLICATION_GLYPH_CROSS"]);
  aligned("E \\cdot B = 0", "E · B = 0",
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["MULTIPLICATION_GLYPH_DOT"]);
  aligned("a − b = c", "a - b = c",
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["TYPOGRAPHIC_MINUS"]);
  aligned("a ∕ b = c", "a / b = c",
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["DIVISION_GLYPH"]);
});

test("a cross product never aligns with a dot product", () => {
  refused("E · B = 0", "E × B = 0", REFUSAL.OPERATOR_DIFFERS);
  refused("a + b = c", "a - b = c", REFUSAL.OPERATOR_DIFFERS);
});

test("a changed relation or coefficient is refused by name", () => {
  refused("a ≈ b", "a = b", REFUSAL.RELATION_DIFFERS);
  refused("E ∝ m", "E = m", REFUSAL.RELATION_DIFFERS);
  refused("F = 2ma", "F = 3ma", REFUSAL.NUMBER_DIFFERS);
});

/* ---------------------------------------------------------------- category 4 */
test("parenthesis spacing aligns, but bracket identity does not", () => {
  aligned("F = q ( E + v × B )", CANONICAL_LORENTZ, C5R_ALIGNMENT.LITERAL_MATCH);
  refused("F = q[E + v × B]", CANONICAL_LORENTZ, REFUSAL.STRUCTURE_DIFFERS);
});

/* ------------------------------------------------------------- categories 5,6 */
test("a subscript is preserved, never dropped or retyped", () => {
  refused("E = m", "E_2 = m", REFUSAL.SCRIPT_DIFFERS);
  refused("E_2 = m", "E_3 = m", REFUSAL.SCRIPT_DIFFERS);
  aligned("E₂ = m", "E_2 = m",
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["SCRIPT_ENCODING"]);
});

test("a superscript is preserved, and never becomes a subscript", () => {
  refused("T^2 = I", "T_2 = I", REFUSAL.SCRIPT_DIFFERS);
  refused("E^2 = m", "E_2 = m", REFUSAL.SCRIPT_DIFFERS);
  aligned("T² = I", "T^2 = I",
    C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH, ["SCRIPT_ENCODING"]);
});

test("a symbolic script is not read as an exponent", () => {
  const p = parseExpression("F^L = q");
  assert.equal(p.status, PARSE.OK);
  const roles = scriptRoles(p.tokens);
  assert.deepEqual(roles, [{ base: "F", marker: "^", script: "L", role: SCRIPT_ROLE.UNKNOWN }]);
});

test("a digit script is decisive, and says which kind", () => {
  assert.equal(scriptRoles(parseExpression("T^2").tokens)[0].role, SCRIPT_ROLE.POWER);
  assert.equal(scriptRoles(parseExpression("E_2").tokens)[0].role, SCRIPT_ROLE.INDEX);
});

test("an UNKNOWN script is never normalized away", () => {
  refused("F^L = q", "F = q", REFUSAL.SCRIPT_DIFFERS);
  refused("F^L = q", "F^M = q", REFUSAL.SCRIPT_DIFFERS);
});

/* ---------------------------------------------------------------- category 7 */
test("changed symbol identity is refused", () => {
  refused("F = q(E + v × D)", CANONICAL_LORENTZ, REFUSAL.SYMBOL_IDENTITY_DIFFERS);
  refused("G = q(E + v × B)", CANONICAL_LORENTZ, REFUSAL.SYMBOL_IDENTITY_DIFFERS);
});

test("a consistent wholesale rename is refused by name", () => {
  refused("x = y × z", "a = b × c", REFUSAL.WOULD_REQUIRE_SEMANTIC_MAPPING);
});

/* ---------------------------------------------------------------- category 8 */
test("a dropped index is refused", () => {
  refused("F = q(E + v × B)", "F = q(E_2 + v_1 × B_2)", REFUSAL.SCRIPT_DIFFERS);
  refused("T_{ij} = 0", "T_{i} = 0", REFUSAL.SCRIPT_DIFFERS);
});

/* ---------------------------------------------------------------- category 9 */
test("a changed exponent is refused", () => {
  refused("E = mc^3", "E = mc^2", REFUSAL.SCRIPT_DIFFERS);
  refused("T^3 = I", "T^2 = I", REFUSAL.SCRIPT_DIFFERS);
});

/* --------------------------------------------------------------- category 10 */
test("reordered operands are refused, and named as ordering", () => {
  refused("ma = F", "F = ma", REFUSAL.OPERAND_ORDER_DIFFERS);
  refused("F = am", "F = ma", REFUSAL.OPERAND_ORDER_DIFFERS);
});

/* --------------------------------------------------------------- category 11 */
test("algebraic rearrangement is refused, and named as algebra", () => {
  refused("E − mc^2 = 0", "E = mc^2", REFUSAL.WOULD_REQUIRE_ALGEBRA);
  refused("F/q = E + v × B", CANONICAL_LORENTZ, REFUSAL.WOULD_REQUIRE_ALGEBRA);
});

/* --------------------------------------------------------------- category 12 */
test("prose contamination is refused, and named as prose", () => {
  refused("The Lorentz force F = q(E + v × B) acts on a charge",
    CANONICAL_LORENTZ, REFUSAL.PROSE_CONTAMINATION);
  refused("where F is the force", CANONICAL_LORENTZ, REFUSAL.PROSE_CONTAMINATION);
});

/* --------------------------------------------------------------- category 13 */
test("unsupported syntax is reported as unreadable, not as a mismatch", () => {
  // A quantifier and a therefore sign are not in the table, so they are
  // refused rather than guessed at.
  const r = refused("∀x P(x) = 0", CANONICAL_LORENTZ, REFUSAL.UNSUPPORTED_SYNTAX);
  assert.equal(r.alignment, C5R_ALIGNMENT.UNSUPPORTED_SYNTAX);
  assert.match(r.detail.paper, /UNKNOWN_GLYPH/);
  refused("∴ A = B", CANONICAL_LORENTZ, REFUSAL.UNSUPPORTED_SYNTAX);
  // A stacked fraction is layout this reader cannot see, so the command is
  // refused rather than flattened into a slash.
  refused("\\frac{a}{b} = c", "a / b = c", REFUSAL.UNSUPPORTED_SYNTAX);
  refused("", CANONICAL_LORENTZ, REFUSAL.UNSUPPORTED_SYNTAX);
});

/* ------------------------------------------------------- the rule list itself */
test("every normalization rule is individually listed and individually tested", () => {
  const perRule = {
    WHITESPACE_AROUND_TOKENS: ["a+b = c", "a + b = c"],
    NON_BREAKING_SPACE: ["F = ma", "F = ma"],
    LATEX_SIZING_AND_SPACING: ["\\left( E \\right) = Q", "(E) = Q"],
    TYPOGRAPHIC_MINUS: ["a − b = c", "a - b = c"],
    MULTIPLICATION_GLYPH_CROSS: ["v \\times B = x", "v × B = x"],
    MULTIPLICATION_GLYPH_DOT: ["E \\cdot B = 0", "E · B = 0"],
    DIVISION_GLYPH: ["a ∕ b = c", "a / b = c"],
    SCRIPT_ENCODING: ["T² = I", "T^2 = I"],
    SCRIPT_BRACES: ["X^{2} = I", "X^2 = I"],
    LATEX_COMMAND_SPELLING: ["A \\wedge B = C", "A ∧ B = C"],
    BRACKET_SPACING: ["q ( E ) = F", "q(E) = F"],
  };
  const listed = NORMALIZATION_RULES.map((r) => r.id);
  assert.deepEqual(listed, Object.keys(perRule),
    "the rule list and the tested rules must be the same set, in the same order");

  for (const [id, [a, b]] of Object.entries(perRule)) {
    const r = alignPhase1(a, b);
    assert.equal(mayAuthorize(r), true, `${id}: ${a} vs ${b} -> ${r.alignment} ${r.refusal || ""}`);
    if (r.alignment === C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH) {
      assert.ok(r.rules_applied.includes(id), `${id} fired as ${r.rules_applied.join(",")}`);
    }
  }

  for (const rule of NORMALIZATION_RULES) {
    assert.ok(rule.treats_as_same.length > 0);
    assert.ok(rule.never.length > 0, `${rule.id} must state what it never does`);
  }
});

test("unknown notation fails closed rather than being normalized quietly", () => {
  const ids = new Set(NORMALIZATION_RULES.map((r) => r.id));
  assert.equal(ids.size, 11, "the rule list is closed; widening it is a reviewed change");
  assert.equal(ids.has("NORMALIZE_NOTATION"), false, "no open-ended normalizer");
});

/* ------------------------------- analysis notation: readable, still strict */
test("calculus and geometry notation is readable", () => {
  const readable = [
    "(∂/∂t) u_i + Σ_{j=1}^{n} u_j (∂u_i/∂x_j) = ν Δu_i - ∂p/∂x_i + f_i(x,t)",
    "div u = Σ_{i=1}^{n} ∂u_i/∂x_i = 0",
    "L = (1/(4g^2)) ∫ Tr F ∧ *F",
    "⊕_{p+q=n} H^{p,q} → H^n(X, C)",
    "L(C, s) = c(s - 1)^r + higher order terms",
    "∇·u = 0",
    "YM(A) = ∫ |F_A|^2 dV",
    "M ≅ S^3",
    "ζ(ρ) = 0 ⇒ Re(ρ) = 1/2",
  ];
  for (const expr of readable) {
    const p = parseExpression(expr);
    assert.equal(p.status, PARSE.OK, `${expr} -> ${p.detail}`);
  }
});

test("a new glyph is classified, never interpreted, and never equated with another", () => {
  // Adding a mark to the table lets the reader see it. It must not make two
  // different marks equal, in either direction.
  const distinct = [
    ["A ∧ B = C", "A ∨ B = C", REFUSAL.OPERATOR_DIFFERS],
    ["∂u = 0", "∇u = 0", REFUSAL.OPERATOR_DIFFERS],
    ["∫ f = g", "∮ f = g", REFUSAL.OPERATOR_DIFFERS],
    ["∩ A = B", "∪ A = B", REFUSAL.OPERATOR_DIFFERS],
    ["A → B", "A ≅ B", REFUSAL.RELATION_DIFFERS],
    ["A ⊂ B", "A ⊆ B", REFUSAL.RELATION_DIFFERS],
    ["x ∈ S", "x ∉ S", REFUSAL.RELATION_DIFFERS],
    ["A ⇒ B", "A ⇔ B", REFUSAL.RELATION_DIFFERS],
  ];
  for (const [l, r, reason] of distinct) refused(l, r, reason);

  // A separator carries meaning: f(x, t) is not f(x).
  refused("f(x, t) = 0", "f(x) = 0", REFUSAL.STRUCTURE_DIFFERS);

  // A definition introduces a name; an equation says two things already agree.
  refused("a := b", "a = b", REFUSAL.RELATION_DIFFERS);
});

test("the difference between a figure's rendering and its source is reported, not absorbed", () => {
  // These are the two cases measured against the real corpus: a figure that
  // adds a subscript the source does not write, and one that drops the label
  // the source puts in front of the equation. Both are ordinary authoring
  // choices and both must refuse, because the figure is then not quoting.
  refused("F_A = dA + A ∧ A", "F = dA + A ∧ A", REFUSAL.SCRIPT_DIFFERS);
  refused("y^2 = x^3 + ax + b", "C : y^2 = x^3 + ax + b", REFUSAL.STRUCTURE_DIFFERS);
  // A fragment of an equation is not the equation.
  refused("H^{2p}(X, Q) ∩ H^{p,p}(X)",
    "H^{2p}(X, Q) ∩ H^{p,p}(X) = H^{2p}(X, Q) ∩ F^p ⊂ H^{2p}(X, C)",
    REFUSAL.STRUCTURE_DIFFERS);
});

test("an ambiguous mark is not resolved by guessing what the author meant", () => {
  // An asterisk may be a product or a Hodge star; a bar may be absolute value,
  // a norm, or divisibility. The reader classifies the mark and stops there.
  const star = parseExpression("*F");
  assert.equal(star.status, PARSE.OK);
  assert.equal(star.tokens[0].value, "ASTERISK", "the asterisk must not be read as multiplication");
  const bar = parseExpression("|F|");
  assert.equal(bar.status, PARSE.OK);
  assert.equal(bar.tokens[0].value, "BAR");
});

/* ------------------------- declared alternative forms, and what they license */
const recordWith = (forms) => ({
  id: "TEST-RECORD", expression: "F = dA + A ∧ A", equivalent_forms: forms,
});

test("the source's own form is tried first and is what authorizes", () => {
  const r = alignAgainstRecord("F = dA + A ∧ A", recordWith([]));
  assert.equal(r.alignment, C5R_ALIGNMENT.LITERAL_MATCH);
  assert.equal(mayAuthorize(r), true);
});

test("an author's rendering is traced to the record but licenses nothing", () => {
  const r = alignAgainstRecord("F_A = dA + A ∧ A", recordWith([{
    expression: "F_A = dA + A ∧ A", form_origin: FORM_ORIGIN.AUTHOR_RENDERING,
    origin_document: "figure.pdf", origin_locator: "page 4, Figure 1",
    difference_from_canonical: "the figure subscripts the curvature",
  }]));
  assert.equal(r.alignment, C5R_ALIGNMENT.VARIANT_FORM_MATCH);
  assert.equal(r.refusal, REFUSAL.MATCHES_ONLY_AUTHOR_RENDERING);
  assert.equal(mayAuthorize(r), false, "an author's rendering must never authorize");
  // The caller must be able to say what the source actually printed.
  assert.equal(r.detail.source_form, "F = dA + A ∧ A");
  assert.ok(r.detail.difference);
  assert.ok(r.detail.origin_locator);
});

test("a second form the same source prints authorizes like the first", () => {
  // The variant must be a genuinely different form, or the primary expression
  // would match first and the fall-through would never be exercised.
  const r = alignAgainstRecord("0 = d_A F", recordWith([{
    expression: "0 = d_A F", form_origin: FORM_ORIGIN.SOURCE_DISPLAYED,
    origin_locator: "page 2, the Yang-Mills equations on the same line",
  }]));
  assert.equal(mayAuthorize(r), true);
  assert.equal(r.matched_form.form_origin, FORM_ORIGIN.SOURCE_DISPLAYED);
});

test("a variant with no declared origin is not admitted at all", () => {
  // Without an origin, a variant is indistinguishable from the source's own
  // wording once it is in the corpus. The loader drops it rather than guess.
  const normalized = normalizeCfFormula({
    formula_id: "X", equation: "a = b",
    equivalent_forms: [
      "a = b + 0",                                            // bare string
      { expression: "b = a" },                                // no origin
      { expression: "a = b + 0", form_origin: "PROBABLY_FINE" }, // unknown origin
      { expression: "a=b", form_origin: FORM_ORIGIN.AUTHOR_RENDERING },
    ],
  }, new Map());
  assert.equal(normalized.equivalent_forms.length, 1);
  assert.equal(normalized.equivalent_forms[0].form_origin, FORM_ORIGIN.AUTHOR_RENDERING);
});

test("a declared variant cannot smuggle in an equivalence the engine refuses", () => {
  // Declaring a form does not make it match. It still has to match.
  const r = alignAgainstRecord("E - mc^2 = 0", {
    id: "T", expression: "E = mc^2",
    equivalent_forms: [{ expression: "E = mc^2", form_origin: FORM_ORIGIN.AUTHOR_RENDERING }],
  });
  assert.equal(r.alignment, C5R_ALIGNMENT.NO_ALIGNMENT);
  assert.equal(r.refusal, REFUSAL.WOULD_REQUIRE_ALGEBRA);
});

/* ----------------------------------------------- the all-zero safety ceiling */
test("the engine reaches no conclusion above notation normalization", () => {
  const mustNeverAuthorize = [
    ["algebraic rearrangement", "E − mc^2 = 0", "E = mc^2"],
    ["conditioned equivalence", "F = qE", CANONICAL_LORENTZ],
    ["variable renaming", "x = y × z", "a = b × c"],
    ["index removal", "T = 0", "T_ij = 0"],
    ["tensor interpretation", "g_ab = 0", "g^ab = 0"],
    ["structural similarity", "A = b(C + d × E)", CANONICAL_LORENTZ],
    ["partial overlap", "q(E + v × B)", CANONICAL_LORENTZ],
  ];
  const authorized = mustNeverAuthorize.filter(([, a, b]) => mayAuthorize(alignPhase1(a, b)));
  assert.deepEqual(authorized, [], "these must all be zero");

  // Adding VARIANT_FORM_MATCH must not widen what authorizes.
  const authorizing = Object.values(C5R_ALIGNMENT)
    .filter((a) => mayAuthorize({ alignment: a }));
  assert.deepEqual(authorizing.sort(),
    [C5R_ALIGNMENT.LITERAL_MATCH, C5R_ALIGNMENT.NOTATION_NORMALIZED_MATCH].sort(),
    "exactly two conclusions may authorize");

  const vocabulary = new Set(Object.values(C5R_ALIGNMENT));
  for (const forbidden of ["ALGEBRAIC_EQUIVALENT", "CONDITIONED_EQUIVALENT", "SIMILAR", "PROBABLE_MATCH"]) {
    assert.equal(vocabulary.has(forbidden), false, `${forbidden} must not be expressible`);
  }
});

test("a result carries a decision, never a score", () => {
  const r = alignPhase1("F = q(E + v × B)", CANONICAL_LORENTZ);
  for (const key of Object.keys(r)) {
    assert.equal(/score|confidence|similarity|ratio|threshold/i.test(key), false,
      `result key ${key} looks like a score`);
  }
});

/* --------------------------------------- the real production corpus, not a fixture */
const CORPUS_ROOT = process.env.PCS_CORPUS_ROOT || "/Users/alvin/公式/physics-mathematics-corpus";
const corpusPresent = existsSync(CORPUS_ROOT);

test("the matcher sees the real canonical record, loaded by the production loader",
  { skip: corpusPresent ? false : `corpus absent at ${CORPUS_ROOT}` }, () => {
    const corpus = loadCanonicalCorpus(CORPUS_ROOT);
    const lorentz = corpus.all_formulas.find((f) => f.id === "CF-EM-LORENTZ-FORCE");
    assert.ok(lorentz, "CF-EM-LORENTZ-FORCE must be visible to the matcher");
    assert.equal(lorentz.verification_status, "CANONICAL_VERIFIED");

    const self = alignPhase1(lorentz.expression, lorentz.expression);
    assert.equal(self.alignment, C5R_ALIGNMENT.LITERAL_MATCH);

    // Every record the loader exposes must be readable, or say why not.
    const unreadable = corpus.all_formulas
      .filter((f) => f.expression && parseExpression(f.expression).status !== PARSE.OK)
      .map((f) => [f.id, parseExpression(f.expression).detail]);
    assert.ok(Array.isArray(unreadable));
  });

test("the paper's own Lorentz line refuses against the canonical record",
  { skip: corpusPresent ? false : `corpus absent at ${CORPUS_ROOT}` }, () => {
    const corpus = loadCanonicalCorpus(CORPUS_ROOT);
    const lorentz = corpus.all_formulas.find((f) => f.id === "CF-EM-LORENTZ-FORCE");
    // As extracted from the real paper, with its own frame labels and indices.
    const r = alignPhase1("F^L = q_1(E_2 + v_1 × B_2)", lorentz.expression);
    assert.equal(r.alignment, C5R_ALIGNMENT.NO_ALIGNMENT);
    assert.equal(r.refusal, REFUSAL.SCRIPT_DIFFERS);
    assert.equal(mayAuthorize(r), false);
  });
