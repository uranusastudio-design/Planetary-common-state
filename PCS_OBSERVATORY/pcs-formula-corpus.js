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
  // Added when the corpus gained the Clay problem statements. A domain here
  // only lets a record be named; it loosens no matcher and licenses nothing.
  NUMBER_THEORY: "NUMBER_THEORY",
  ALGEBRAIC_GEOMETRY: "ALGEBRAIC_GEOMETRY",
  ARITHMETIC_GEOMETRY: "ARITHMETIC_GEOMETRY",
  QUANTUM_FIELD_THEORY: "QUANTUM_FIELD_THEORY",
  // Added when the corpus gained the formulas model companies actually
  // compute — attention, Adam, the diffusion process, scaling laws. Like the
  // Clay additions above, naming a domain only lets a record be named: it
  // loosens no matcher and licenses nothing. These entries are SINGLE_SOURCE
  // and the gate blocks every one of them from authorizing a figure.
  MACHINE_LEARNING: "MACHINE_LEARNING",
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

/** Schema V2's verification ladder, carried through and never raised. */
export const VERIFICATION_STATUS = Object.freeze({
  CANONICAL_VERIFIED: "CANONICAL_VERIFIED",
  SINGLE_SOURCE: "SINGLE_SOURCE",
  NEEDS_VERIFICATION: "NEEDS_VERIFICATION",
  SOURCE_CONFLICT: "SOURCE_CONFLICT",
  RESEARCH_ONLY: "RESEARCH_ONLY",
  MODEL_ASSERTED: "MODEL_ASSERTED",
});

/**
 * The conservative gate. Only a status the corpus itself calls verified may
 * authorize a figure. Widening this to raise the hit rate is the one change
 * that would make every figure below it untrustworthy.
 */
export const AUTHORIZING_VERIFICATION = new Set([VERIFICATION_STATUS.CANONICAL_VERIFIED]);

/** Source quality, best first. A blog is never a canonical authority. */
export const SOURCE_QUALITY = Object.freeze({ SOURCE_A: "SOURCE_A", SOURCE_B: "SOURCE_B", SOURCE_C: "SOURCE_C", SOURCE_D: "SOURCE_D" });
const AUTHORIZING_QUALITY = new Set([SOURCE_QUALITY.SOURCE_A, SOURCE_QUALITY.SOURCE_B, SOURCE_QUALITY.SOURCE_C]);

/**
 * The shared authorization vocabulary.
 *
 * Every refusal names which requirement failed. Collapsing them all into "no
 * figure" would leave nobody able to tell a corpus that is empty from one
 * whose sources have no page numbers, and those need entirely different work
 * to fix.
 */
export const AUTHORIZATION = Object.freeze({
  AUTHORIZED: "AUTHORIZED",
  AUTHORIZED_WITH_LIMITATION: "AUTHORIZED_WITH_LIMITATION",
  REJECTED_EMPTY_CORPUS: "REJECTED_EMPTY_CORPUS",
  REJECTED_NO_ALIGNMENT: "REJECTED_NO_ALIGNMENT",
  REJECTED_SOURCE_QUALITY: "REJECTED_SOURCE_QUALITY",
  REJECTED_SOURCE_LOCATOR: "REJECTED_SOURCE_LOCATOR",
  REJECTED_CONDITION: "REJECTED_CONDITION",
  REJECTED_SCOPE: "REJECTED_SCOPE",
  REJECTED_UNSUPPORTED_CLAIM: "REJECTED_UNSUPPORTED_CLAIM",
  REJECTED_VERIFICATION_STATUS: "REJECTED_VERIFICATION_STATUS",
  REJECTED_NO_AFFORDANCE: "REJECTED_NO_AFFORDANCE",
  REJECTED_UNBOUND_VARIABLE: "REJECTED_UNBOUND_VARIABLE",
});

/**
 * Why this entry cannot authorize a figure, in the shared vocabulary. Order is
 * stable so a report reads the same way twice, and every reason is returned
 * rather than the first.
 */
export function corpusAuthorizationBlocks(entry) {
  const blocked = [];
  if (!entry) return [AUTHORIZATION.REJECTED_EMPTY_CORPUS];
  if (!AUTHORIZING_VERIFICATION.has(entry.verification_status)) blocked.push(AUTHORIZATION.REJECTED_VERIFICATION_STATUS);
  if (entry.source_quality && !AUTHORIZING_QUALITY.has(entry.source_quality)) blocked.push(AUTHORIZATION.REJECTED_SOURCE_QUALITY);
  if (!entry.locator) blocked.push(AUTHORIZATION.REJECTED_SOURCE_LOCATOR);
  if (!entry.conditions?.length) blocked.push(AUTHORIZATION.REJECTED_CONDITION);
  return blocked;
}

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
  verificationStatus = null, sourceQuality = null, canonicalScope = "CANONICAL",
} = {}) {
  const entry = {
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
    // Carried from Schema V2 untouched. Never raised by PCS.
    verification_status: verificationStatus,
    source_quality: sourceQuality,
    canonical_scope: canonicalScope,
  };
  const blocked = corpusAuthorizationBlocks(entry);
  return Object.freeze({
    ...entry,
    authorization_blocks: Object.freeze(blocked),
    // Computed once, so no caller has to remember the rule. Provenance type
    // decides whether the entry may license at all; the ladder above decides
    // whether this particular record has earned it.
    licenses_figures: LICENSING_PROVENANCE.has(provenanceType) && Boolean(locator) && blocked.length === 0,
  });
}

/** Why an entry cannot be admitted. Returns an empty array when it can. */
export function rejectionsFor(entry, seenIds = new Set()) {
  // Only what makes a record unindexable is refused here. A missing locator or
  // a missing condition does not: such a record is loadable, searchable and
  // displayable, and is simply unable to authorize a figure. Refusing it at
  // the door would hide most of the corpus from search in order to enforce a
  // rule that the authorization gate already enforces.
  const reasons = [];
  if (!entry?.formula_id) reasons.push(REJECTION.NO_ID);
  else if (seenIds.has(entry.formula_id)) reasons.push(REJECTION.DUPLICATE_ID);
  if (!validSignature(entry?.signature)) reasons.push(REJECTION.NO_SIGNATURE);
  if (!entry?.provenance_type || !Object.values(CORPUS_PROVENANCE).includes(entry.provenance_type)) reasons.push(REJECTION.NO_PROVENANCE);
  if (!entry?.domain || !Object.values(FORMULA_DOMAIN).includes(entry.domain)) reasons.push(REJECTION.UNKNOWN_DOMAIN);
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
