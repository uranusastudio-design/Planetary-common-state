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
import { AUTHORIZATION, corpusAuthorizationBlocks, validSignature } from "./pcs-formula-corpus.js";

export const ALIGNMENT = Object.freeze({
  STRUCTURAL_MATCH: "STRUCTURAL_MATCH",
  NO_CORPUS_MATCH: "NO_CORPUS_MATCH",
  UNREADABLE_RELATION: "UNREADABLE_RELATION",
});

/**
 * Whether the paper satisfies the conditions the corpus attaches to a formula.
 *
 * PCS reads structure, not arguments. It cannot tell from a paper whether an
 * operator acts on a space of the right characteristic, so the default is
 * UNVERIFIED and never MATCHED. Defaulting the other way would hand every
 * figure a guarantee nobody gave it.
 */
export const CONDITION_MATCH = Object.freeze({
  MATCHED: "MATCHED",
  UNVERIFIED: "UNVERIFIED",
  FAILED: "FAILED",
  NOT_APPLICABLE: "NOT_APPLICABLE",
});

/**
 * How a paper states something, in the corpus's own vocabulary. A supposition
 * made for the length of an argument is not a statement about the paper's
 * objects, and the distinction survives matching.
 */
export const PAPER_SCOPE = Object.freeze({
  GLOBAL_DEFINITION: "GLOBAL_STATEMENT",
  SECTION_ASSUMPTION: "SECTION_STATEMENT",
  DERIVED_RESULT: "DERIVED_RESULT",
  THEOREM_HYPOTHESIS: "THEOREM_ASSUMPTION",
  PROPOSITION_HYPOTHESIS: "PROPOSITION_ASSUMPTION",
  PROOF_LOCAL: "PROOF_ASSUMPTION",
});

const ASSUMPTION_SCOPES = new Set(["THEOREM_ASSUMPTION", "PROPOSITION_ASSUMPTION", "PROOF_ASSUMPTION"]);

/** A stable id for a paper relation, derived from its content. */
export function paperRelationId(relation) {
  const parts = [
    relation?.provenance?.page ?? "?",
    relation?.predicate ?? "?",
    relation?.subject ?? "?",
    relation?.object ?? "?",
  ].join("|");
  let hash = 2166136261;
  for (const character of parts) {
    hash ^= character.codePointAt(0);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return `REL-PAPER-${hash.toString(16).padStart(8, "0")}`;
}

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
      unreadable.push({
        status: ALIGNMENT.UNREADABLE_RELATION,
        paper_relation_id: paperRelationId(relation),
        reason: rejected,
        paper_expression: provenance.normalized_expression ?? null,
        expression: provenance.normalized_expression ?? null,
        page: provenance.page ?? null,
      });
      continue;
    }

    const hits = pool
      .map((entry) => ({ entry, bindings: unify(entry.signature, signature) }))
      .filter((hit) => hit.bindings !== null);

    if (!hits.length) {
      unmatched.push({
        status: ALIGNMENT.NO_CORPUS_MATCH,
        paper_relation_id: paperRelationId(relation),
        authorization: AUTHORIZATION.REJECTED_NO_ALIGNMENT,
        signature,
        paper_expression: provenance.normalized_expression ?? null,
        expression: provenance.normalized_expression ?? null,
        page: provenance.page ?? null,
      });
      continue;
    }

    for (const { entry, bindings } of hits) {
      const rawScope = provenance.context_scope ?? null;
      const paperScope = rawScope ? (PAPER_SCOPE[rawScope] ?? rawScope) : null;
      const conditionMatch = entry.conditions?.length ? CONDITION_MATCH.UNVERIFIED : CONDITION_MATCH.NOT_APPLICABLE;
      const corpusBlocks = corpusAuthorizationBlocks(entry);

      const limitations = [];
      if (conditionMatch === CONDITION_MATCH.UNVERIFIED) {
        limitations.push("PCS has not independently verified canonical conditions against the paper.");
      }
      if (paperScope && paperScope !== "GLOBAL_STATEMENT") {
        limitations.push(`The paper states this as a ${paperScope.toLowerCase().replace(/_/g, " ")}, and the figure inherits that scope.`);
      }
      limitations.push("A structural match with a catalogued formula. It does not verify the paper's derivation and adds no evidence of its own.");

      // Provisional: the corpus side and the paper's own scope and support.
      // The decision layer adds what only it can see, such as whether the
      // figure's variables were bound.
      let authorization;
      if (corpusBlocks.length) authorization = corpusBlocks[0];
      else if (ASSUMPTION_SCOPES.has(paperScope)) authorization = AUTHORIZATION.REJECTED_SCOPE;
      else if (provenance.support_status !== "EXPLICIT") authorization = AUTHORIZATION.REJECTED_UNSUPPORTED_CLAIM;
      else authorization = conditionMatch === CONDITION_MATCH.UNVERIFIED
        ? AUTHORIZATION.AUTHORIZED_WITH_LIMITATION
        : AUTHORIZATION.AUTHORIZED;

      matched.push(Object.freeze({
        status: ALIGNMENT.STRUCTURAL_MATCH,
        paper_relation_id: paperRelationId(relation),
        corpus_formula_id: entry.formula_id,

        paper_expression: provenance.normalized_expression ?? null,
        canonical_expression: entry.statement ?? null,

        alignment: ALIGNMENT.STRUCTURAL_MATCH,

        // Two provenance chains, neither overwriting the other.
        paper_scope: paperScope,
        canonical_scope: entry.canonical_scope ?? "CANONICAL",

        paper_support_status: provenance.support_status ?? null,
        corpus_verification_status: entry.verification_status ?? null,

        condition_match: conditionMatch,
        authorization,
        corpus_authorization_blocks: Object.freeze([...corpusBlocks]),
        limitations: Object.freeze(limitations),

        // Retained for callers that already read these.
        formula_id: entry.formula_id,
        formula_name: entry.name,
        domain: entry.domain,
        bindings: Object.freeze({ ...bindings }),
        signature: Object.freeze(signature),
        paper_context_scope: rawScope,
        page: provenance.page ?? null,
        section: provenance.section ?? null,
        source_text: provenance.source_text ?? null,
        expression: provenance.normalized_expression ?? null,
        corpus_provenance: entry.provenance_type,
        corpus_locator: entry.locator,
        corpus_source_quality: entry.source_quality ?? null,
        conditions: entry.conditions,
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
