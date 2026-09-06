/**
 * pcs-formula-alignment.js — matching what a paper says against the corpus.
 *
 * This is the step where a document stops being a bag of relations and starts
 * being something a figure can be chosen from. It is also the easiest place in
 * the system to invent agreement, so two rules hold throughout.
 *
 * A relation that cannot be read is discarded, not guessed at. The extractor
 * produces genuine structure alongside real misreadings: "γ² = I" is a fact
 * about a grading operator, while "2 = I" and "(Q1 + Q2)² = 1" are the same
 * rule tripping over a line break. Nothing downstream can tell them apart, so
 * they are separated here, by shape rather than by symbol name.
 *
 * And an alignment never upgrades what the paper said. If the paper states a
 * relation under a theorem hypothesis, the alignment inherits that scope; the
 * corpus cannot promote it to a global fact.
 */
import { validSignature } from "./pcs-formula-corpus.js";

export const ALIGNMENT = Object.freeze({
  MATCHED: "MATCHED",
  NO_CORPUS_MATCH: "NO_CORPUS_MATCH",
  UNREADABLE_RELATION: "UNREADABLE_RELATION",
});

export const REJECTED_RELATION = Object.freeze({
  EMPTY_TERM: "EMPTY_TERM",
  NUMERIC_SUBJECT: "NUMERIC_SUBJECT",
  PUNCTUATION_FRAGMENT: "PUNCTUATION_FRAGMENT",
  TRUNCATED_EXPRESSION: "TRUNCATED_EXPRESSION",
  PROSE_FRAGMENT: "PROSE_FRAGMENT",
});

// A term worth aligning is short, contains a letter, and is not a stray
// bracket or a bare number. Greek and script letters count; digits alone do
// not. None of this names a symbol, so no paper gets special treatment.
// A term worth aligning contains an actual letter and has balanced brackets.
// Unicode property escapes are used rather than a hand-written range: an
// earlier hand-written one accidentally spanned from "0" upward and admitted
// bare numbers as letters, which is exactly the misreading this layer exists
// to reject.
const LETTER = /\p{L}/u;
const BRACKETS = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = new Set(Object.values(BRACKETS));

/** Balanced enough to be an expression rather than half of one. */
function balanced(text) {
  const stack = [];
  for (const character of text) {
    if (BRACKETS[character]) stack.push(BRACKETS[character]);
    else if (CLOSERS.has(character)) {
      if (stack.pop() !== character) return false;
    }
  }
  return stack.length === 0;
}

/**
 * Why a term cannot be aligned, or null when it can.
 *
 * The bracket test separates a symbol from the tail of one: "Q(λ)" is a term,
 * while "g)" is the second half of "(a, g)" that a line break cut loose.
 */
export function termRejection(term) {
  const value = String(term ?? "").trim();
  if (!value) return REJECTED_RELATION.EMPTY_TERM;
  if (!balanced(value)) return REJECTED_RELATION.PUNCTUATION_FRAGMENT;
  if (!LETTER.test(value)) return REJECTED_RELATION.NUMERIC_SUBJECT;
  // Anything long enough to be a sentence is a sentence.
  if (value.split(/\s+/).length > 4) return REJECTED_RELATION.PROSE_FRAGMENT;
  return null;
}

/**
 * Whether the normalized expression looks like a whole statement.
 *
 * The extractor sometimes captures a clause that runs into surrounding prose,
 * and those produce the confident nonsense this layer must not pass on.
 */
export function expressionRejection(expression) {
  const value = String(expression ?? "").trim();
  if (!value) return REJECTED_RELATION.EMPTY_TERM;
  if (!balanced(value)) return REJECTED_RELATION.TRUNCATED_EXPRESSION;
  // Prose verbs and connectives mean the capture ran past the formula.
  if (/\b(assume|since|however|thus|then|where|denote|yielding|let|such that|apply|consequence|splits into|may not be)\b/i.test(value)) {
    return REJECTED_RELATION.PROSE_FRAGMENT;
  }
  return null;
}

const IDENTITY_TOKENS = new Set(["I", "Id", "𝟙", "1I"]);
const ZERO_TOKENS = new Set(["0", "O"]);

/**
 * One side of a relation, as the signature language sees it.
 *
 * Numbers are allowed on the right and refused on the left. "T² = 1" is a real
 * statement whose right side happens to be a numeral, while a relation whose
 * *subject* is a bare number is the extractor having lost its place: "0 2 = I"
 * is a line break, not a claim about the number two. A number is kept as a
 * number and never as the identity, so it can be carried without becoming an
 * operator equation nobody wrote.
 */
function readSide(term, { allowNumber = false } = {}) {
  const value = String(term ?? "").trim();
  if (IDENTITY_TOKENS.has(value)) return { atom: "IDENTITY" };
  if (ZERO_TOKENS.has(value)) return { atom: "ZERO" };
  const square = value.match(/^(.+?)(?:²|\^2|\^\{2\})$/u);
  if (square) {
    const base = square[1].trim();
    return termRejection(base) ? null : { op: "SQUARE", base };
  }
  const directSum = value.split(/\s*⊕\s*/);
  if (directSum.length >= 2) {
    const parts = directSum.map((p) => p.trim());
    return parts.every((p) => !termRejection(p)) ? { op: "DIRECT_SUM", parts } : null;
  }
  const rejection = termRejection(value);
  if (!rejection) return { symbol: value };
  if (allowNumber && rejection === REJECTED_RELATION.NUMERIC_SUBJECT && /^-?\d+(?:\.\d+)?$/.test(value)) {
    return { number: Number(value) };
  }
  return null;
}

/**
 * A relation reduced to the signature language, or the reason it could not be.
 * Numbers are never read as the identity: "= 1" is the identity only in a
 * context this layer cannot see, and guessing there is what turns an equation
 * about scalars into a claim about operators.
 */
export function relationSignature(relation) {
  const expression = relation?.provenance?.normalized_expression;
  const expressionProblem = expressionRejection(expression);
  if (expressionProblem) return { signature: null, rejected: expressionProblem };

  const subjectProblem = termRejection(relation?.subject);
  if (subjectProblem) return { signature: null, rejected: subjectProblem };

  const lhs = readSide(relation.subject);
  const rhs = readSide(relation.object, { allowNumber: true });
  if (!lhs || !rhs) return { signature: null, rejected: REJECTED_RELATION.PUNCTUATION_FRAGMENT };

  return { signature: { predicate: relation.predicate, lhs, rhs }, rejected: null };
}

/** Structural unification. `$X` in a corpus signature binds to any symbol. */
function unifySide(pattern, actual, bindings) {
  if (!pattern || !actual) return false;
  // A number unifies only with an identical number, never with a bound
  // variable and never with the identity.
  if (typeof actual.number === "number") return actual.number === pattern.number;
  if (typeof pattern.number === "number") return false;
  if (typeof pattern.symbol === "string") {
    if (!pattern.symbol.startsWith("$")) return actual.symbol === pattern.symbol;
    if (!actual.symbol) return false;
    if (bindings.has(pattern.symbol)) return bindings.get(pattern.symbol) === actual.symbol;
    bindings.set(pattern.symbol, actual.symbol);
    return true;
  }
  if (typeof pattern.atom === "string") return actual.atom === pattern.atom;
  if (pattern.op !== actual.op) return false;
  if (pattern.op === "SQUARE") {
    const base = { symbol: actual.base };
    return unifySide({ symbol: pattern.base }, base, bindings);
  }
  if (!Array.isArray(actual.parts) || actual.parts.length !== pattern.parts.length) return false;
  return pattern.parts.every((part, index) => unifySide({ symbol: part }, { symbol: actual.parts[index] }, bindings));
}

export function unify(pattern, actual) {
  if (!validSignature(pattern) || !actual) return null;
  if (pattern.predicate !== actual.predicate) return null;
  const bindings = new Map();
  if (!unifySide(pattern.lhs, actual.lhs, bindings)) return null;
  if (!unifySide(pattern.rhs, actual.rhs, bindings)) return null;
  return Object.fromEntries(bindings);
}

/**
 * Aligns a paper's relations against the corpus.
 *
 * Every relation ends up in exactly one of three places: matched, readable but
 * matching nothing, or unreadable with the reason recorded. Nothing is dropped
 * without an account, because a quiet discard is indistinguishable from a
 * corpus that has nothing to say.
 */
export function alignRelations(relations = [], corpus, { licensingOnly = true } = {}) {
  const pool = licensingOnly ? (corpus?.licensing || []) : (corpus?.entries || []);
  const matched = [];
  const unmatched = [];
  const unreadable = [];

  for (const relation of relations) {
    const { signature, rejected } = relationSignature(relation);
    const provenance = relation?.provenance || {};
    if (rejected) {
      unreadable.push({ status: ALIGNMENT.UNREADABLE_RELATION, reason: rejected, expression: provenance.normalized_expression ?? null, page: provenance.page ?? null });
      continue;
    }

    const hits = pool
      .map((entry) => ({ entry, bindings: unify(entry.signature, signature) }))
      .filter((hit) => hit.bindings !== null);

    if (!hits.length) {
      unmatched.push({ status: ALIGNMENT.NO_CORPUS_MATCH, signature, expression: provenance.normalized_expression ?? null, page: provenance.page ?? null });
      continue;
    }

    for (const { entry, bindings } of hits) {
      matched.push(Object.freeze({
        status: ALIGNMENT.MATCHED,
        formula_id: entry.formula_id,
        formula_name: entry.name,
        domain: entry.domain,
        bindings: Object.freeze({ ...bindings }),
        signature: Object.freeze(signature),
        // Inherited from the paper, never from the corpus. A relation stated
        // as a theorem hypothesis stays a hypothesis after matching.
        paper_support_status: provenance.support_status ?? null,
        paper_context_scope: provenance.context_scope ?? null,
        page: provenance.page ?? null,
        section: provenance.section ?? null,
        source_text: provenance.source_text ?? null,
        expression: provenance.normalized_expression ?? null,
        corpus_provenance: entry.provenance_type,
        corpus_locator: entry.locator,
        conditions: entry.conditions,
        // What matching does NOT establish, stated on every row.
        limitation: "A structural match with a catalogued formula. It does not verify the paper's derivation and adds no evidence of its own.",
      }));
    }
  }

  return Object.freeze({
    matched: Object.freeze(matched),
    unmatched: Object.freeze(unmatched),
    unreadable: Object.freeze(unreadable),
    considered: relations.length,
    readable: relations.length - unreadable.length,
    corpus_size: pool.length,
    corpus_empty: pool.length === 0,
  });
}
