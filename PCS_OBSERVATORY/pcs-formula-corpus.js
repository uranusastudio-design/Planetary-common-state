/**
 * pcs-formula-corpus.js — the contract for the canonical formula database.
 *
 * PCS does not author this corpus. It is collected externally and loaded here,
 * which is the only arrangement that keeps the rest of the system honest: a
 * formula written from a model's memory has no page to cite, and a figure
 * resting on it could never be traced back to anything. So the production
 * corpus starts empty and stays empty until it is fed.
 *
 * An entry earns the right to license a figure by carrying a locatable source.
 * An entry marked MODEL_ASSERTED may be stored and searched, but it licenses
 * nothing, and that is enforced here rather than left to the caller.
 */

export const FORMULA_DOMAIN = Object.freeze({
  CALCULUS: "CALCULUS",
  LINEAR_ALGEBRA: "LINEAR_ALGEBRA",
  VECTOR_CALCULUS: "VECTOR_CALCULUS",
  DIFFERENTIAL_EQUATIONS: "DIFFERENTIAL_EQUATIONS",
  CLASSICAL_MECHANICS: "CLASSICAL_MECHANICS",
  WAVES: "WAVES",
  ELECTROMAGNETISM: "ELECTROMAGNETISM",
  THERMODYNAMICS: "THERMODYNAMICS",
});

/** Where an entry came from, and therefore what it may be used for. */
export const CORPUS_PROVENANCE = Object.freeze({
  // A specific edition, page and equation number. The only kind that licenses.
  REFERENCE_TEXT: "REFERENCE_TEXT",
  PAPER_EVIDENCE: "PAPER_EVIDENCE",
  // Stored and searchable, licenses nothing. Present so that an unsourced
  // entry can be kept visibly unsourced instead of being quietly upgraded.
  MODEL_ASSERTED: "MODEL_ASSERTED",
});

const LICENSING_PROVENANCE = new Set([CORPUS_PROVENANCE.REFERENCE_TEXT, CORPUS_PROVENANCE.PAPER_EVIDENCE]);

export const REJECTION = Object.freeze({
  NO_ID: "NO_ID",
  NO_SIGNATURE: "NO_SIGNATURE",
  NO_PROVENANCE: "NO_PROVENANCE",
  NO_LOCATOR: "NO_LOCATOR",
  UNKNOWN_DOMAIN: "UNKNOWN_DOMAIN",
  DUPLICATE_ID: "DUPLICATE_ID",
  NO_CONDITIONS: "NO_CONDITIONS",
});

/**
 * A structural signature, in the small language the alignment layer matches
 * against. Deliberately tiny: an entry that cannot be expressed in it is
 * rejected rather than approximated, because a signature that matches loosely
 * is how a corpus starts claiming papers it has nothing to do with.
 *
 *   { predicate, lhs, rhs }
 *   lhs / rhs: { symbol: "$X" } | { atom: "IDENTITY" } | { op: "SQUARE", base: "$X" }
 *              | { op: "DIRECT_SUM", parts: ["$A", "$B"] }
 */
const SIGNATURE_OPS = new Set(["SQUARE", "DIRECT_SUM", "COMMUTATOR", "ANTICOMMUTATOR"]);
const SIGNATURE_ATOMS = new Set(["IDENTITY", "ZERO"]);

function validSide(side) {
  if (!side || typeof side !== "object") return false;
  if (typeof side.symbol === "string") return true;
  if (typeof side.atom === "string") return SIGNATURE_ATOMS.has(side.atom);
  if (typeof side.op === "string") {
    if (!SIGNATURE_OPS.has(side.op)) return false;
    if (side.op === "SQUARE") return typeof side.base === "string";
    return Array.isArray(side.parts) && side.parts.length >= 2;
  }
  return false;
}

export function validSignature(signature) {
  return Boolean(signature && typeof signature.predicate === "string"
    && validSide(signature.lhs) && validSide(signature.rhs));
}

/**
 * One corpus entry.
 *
 * `conditions` and `figure_affordances` are required, not optional. The
 * mapping itself is the cheap part; what a formula requires before it applies,
 * and what it therefore entitles you to draw, is the whole content.
 */
export function formulaEntry({
  formulaId, name, domain, statement = null, signature,
  variables = [], conditions = [], figureAffordances = [],
  provenanceType, source = null, locator = null, note = null,
} = {}) {
  return Object.freeze({
    formula_id: formulaId,
    name: name || formulaId,
    domain,
    statement,
    signature: signature ? Object.freeze({ ...signature }) : null,
    variables: Object.freeze([...variables]),
    conditions: Object.freeze([...conditions]),
    figure_affordances: Object.freeze(figureAffordances.map((a) => Object.freeze({ ...a }))),
    provenance_type: provenanceType,
    source, locator, note,
    // Computed once, so no caller has to remember the rule.
    licenses_figures: LICENSING_PROVENANCE.has(provenanceType) && Boolean(locator),
  });
}

/** Why an entry cannot be admitted. Returns an empty array when it can. */
export function rejectionsFor(entry, seenIds = new Set()) {
  const reasons = [];
  if (!entry?.formula_id) reasons.push(REJECTION.NO_ID);
  else if (seenIds.has(entry.formula_id)) reasons.push(REJECTION.DUPLICATE_ID);
  if (!validSignature(entry?.signature)) reasons.push(REJECTION.NO_SIGNATURE);
  if (!entry?.provenance_type || !Object.values(CORPUS_PROVENANCE).includes(entry.provenance_type)) reasons.push(REJECTION.NO_PROVENANCE);
  if (LICENSING_PROVENANCE.has(entry?.provenance_type) && !entry?.locator) reasons.push(REJECTION.NO_LOCATOR);
  if (!entry?.domain || !Object.values(FORMULA_DOMAIN).includes(entry.domain)) reasons.push(REJECTION.UNKNOWN_DOMAIN);
  // A formula that claims to apply always is a formula nobody checked.
  if (entry?.figure_affordances?.length && !entry?.conditions?.length) reasons.push(REJECTION.NO_CONDITIONS);
  return reasons;
}

/**
 * Builds a corpus, keeping what was refused rather than dropping it. A loader
 * that silently discards malformed rows makes a shrinking database look like a
 * clean one.
 */
export function createCorpus(entries = []) {
  const admitted = [];
  const rejected = [];
  const seen = new Set();

  for (const entry of entries) {
    const reasons = rejectionsFor(entry, seen);
    if (reasons.length) { rejected.push({ formula_id: entry?.formula_id ?? null, reasons }); continue; }
    seen.add(entry.formula_id);
    admitted.push(entry);
  }

  return Object.freeze({
    entries: Object.freeze(admitted),
    rejected: Object.freeze(rejected),
    size: admitted.length,
    // Only these can put a figure on screen.
    licensing: Object.freeze(admitted.filter((e) => e.licenses_figures)),
    byDomain(domain) { return admitted.filter((e) => e.domain === domain); },
    get(formulaId) { return admitted.find((e) => e.formula_id === formulaId) || null; },
    isEmpty: admitted.length === 0,
  });
}

/**
 * The production corpus. Empty by construction: it is populated from the
 * externally collected formula database, never from this file.
 */
export const FORMULA_CORPUS = createCorpus([]);
