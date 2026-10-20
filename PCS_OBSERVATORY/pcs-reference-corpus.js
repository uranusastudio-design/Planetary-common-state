/**
 * PCS REFERENCE CORPUS · FE-03
 *
 * Ruling 4's proposal, built so it can be deleted from.
 *
 * Alvin's sentence is the whole reason this file exists:
 *
 *   「也許我輸入了牛頓的公式、愛因斯坦的公式,我直接把公式丟進去,
 *     找對應的東西就好。因為那些公式是本來就存在的東西。」
 *
 * Those formulae do already exist, and so do the papers that define them.
 * So the corpus holds a name and a citation and nothing else — it is a
 * finding aid, not an authority. Every claim of meaning leaves this module
 * pointing at a human-readable source.
 *
 * Boundaries, in force:
 *   PCS MAY READ SYNTAX · PCS MUST CITE MEANING
 *   STRUCTURAL MATCH ≠ MATHEMATICAL EQUIVALENCE
 *
 * And the five that this stage adds:
 *   RC-01 CANONICAL FORM MATCH ≠ THE USER MEANT THAT ENTRY
 *   RC-02 NAMED ≠ EXPLAINED
 *   RC-03 CITED ≠ VERIFIED
 *   RC-04 ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED
 *   RC-05 A CITATION IS NOT A LINK
 */

import { STRUCTURE } from "./pcs-formula-input.js?v=match-positions-v36-948d6393";

const freeze = Object.freeze;

export const REFERENCE_CORPUS_SPEC = freeze({
  id: "FORMULA_EXPLORER",
  stage: "FE-03",
  name: "REFERENCE_CORPUS",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  ruling: "Ruling 4 — reference corpus and citation format",
  // This is a proposal Alvin deletes from, not a decision Claude made.
  proposed_by: "Claude",
  accepted_by: null,
  closure_condition:
    "every entry carries a citation a human can follow, no entry asserts what the reader meant, "
    + "and an expression matching two entries names both",
  does_not_imply: freeze([
    "a canonical form match is a statement about what the user meant",
    "a name and a citation are an explanation",
    "PCS checked the citation",
    "an expression absent from the corpus is not established mathematics",
    "the corpus is complete, or is trying to be",
  ]),
});

/** The five sentences this stage turns on, kept as text so a page can print them. */
export const RC_INVARIANTS = freeze({
  RC_01: "CANONICAL FORM MATCH ≠ THE USER MEANT THAT ENTRY",
  RC_02: "NAMED ≠ EXPLAINED",
  RC_03: "CITED ≠ VERIFIED",
  RC_04: "ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED",
  RC_05: "A CITATION IS NOT A LINK",
});

/**
 * Admission tier.
 *
 * Only one tier is admissible in this version, on purpose. Everything that
 * is not a textbook-standard correspondence stays outside, where the card
 * already has MODEL_INFERENCE for it.
 */
export const TIER = freeze({
  // A correspondence a graduate textbook states as a matter of course, and
  // which can be cited to a specific place a human can open.
  TEXTBOOK_STANDARD: "TEXTBOOK_STANDARD",
});

/** What came back from a lookup. */
export const IDENTIFY = freeze({
  // One corpus entry's canonical form matched.
  CANONICAL_FORM_MATCH: "CANONICAL_FORM_MATCH",
  // More than one did. PCS does not choose. This is the common case for the
  // expression Alvin first asked about.
  AMBIGUOUS_CANONICAL_FORM: "AMBIGUOUS_CANONICAL_FORM",
  // Nothing matched. PCS's own limit, said as PCS's own limit.
  CORPUS_LIMIT: "CORPUS_LIMIT",
  // There was nothing to look up.
  NOT_PARSED: "NOT_PARSED",
});

/**
 * A citation, in the format Ruling 4 has to settle.
 *
 * Four required fields, because a reader standing in a library needs all
 * four. `where` is the section, page or article number — the thing that
 * turns a book into a place. A bare DOI or URL is not enough and is not
 * accepted in place of them (RC-05); `url` is a convenience, never the
 * citation itself.
 */
function citation({ author, year, title, where, url = null }) {
  for (const [field, value] of [["author", author], ["year", year], ["title", title], ["where", where]]) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(
        `a citation needs ${field} · a reader has to be able to walk to the source · `
        + "RC-05 A CITATION IS NOT A LINK",
      );
    }
  }
  return freeze({ kind: "CITATION", author, year, title, where, url,
    line: `${author} (${year}), ${title}, ${where}` });
}

/**
 * Normalise an expression for comparison only.
 *
 * The user's raw text is never rewritten — `userExpression.raw` keeps it
 * verbatim and this function's output is thrown away after the comparison.
 * It unifies the spellings of the same mark: spaces, LaTeX braces around a
 * single token, \partial vs ∂, and the several dashes people type.
 */
export function normaliseForComparison(text) {
  if (typeof text !== "string") return "";
  return text
    .replace(/\\partial/g, "∂")
    .replace(/\\nabla/g, "∇")
    .replace(/\\hbar/g, "ℏ")
    .replace(/\\rho/g, "ρ").replace(/\\mu/g, "μ").replace(/\\nu/g, "ν")
    .replace(/\\psi/g, "ψ").replace(/\\gamma/g, "γ").replace(/\\Lambda/g, "Λ")
    .replace(/\\alpha/g, "α").replace(/\\epsilon/g, "ε").replace(/\\kappa/g, "κ")
    .replace(/[‐-―−]/g, "-")
    .replace(/[_^]\{([^{}]+)\}/g, (_m, inner) => `_${inner}`)
    .replace(/[_^]/g, "_")
    .replace(/[{}\\]/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();
}

/**
 * The candidate corpus · first version.
 *
 * Thirteen entries. Every one is a correspondence a textbook states plainly,
 * and every one carries a place a human can open. `verifiedByHuman` is false
 * on all of them, because nobody has checked these citations yet — that is
 * Alvin's pass, and the field is here so the page cannot pretend otherwise.
 *
 * `whatItDoesNotSay` is per-entry and not decorative: it is the sentence the
 * card prints next to the name.
 */
const CANDIDATE_ENTRIES = freeze([
  {
    id: "NEWTON_SECOND_LAW",
    canonicalName: "Newton's second law",
    alsoKnownAs: freeze(["equation of motion (Newtonian)"]),
    canonicalForms: freeze(["F = ma", "F = m a", "F = dp/dt"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "classical mechanics",
    citation: citation({
      author: "I. Newton", year: "1687",
      title: "Philosophiæ Naturalis Principia Mathematica",
      where: "Axiomata sive Leges Motus, Lex II",
    }),
    whatItDoesNotSay: "three letters in this arrangement are not by themselves a claim about any particular force",
  },
  {
    id: "MASS_ENERGY_EQUIVALENCE",
    canonicalName: "mass–energy equivalence",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["E = mc^2", "E = mc²", "E = m c^2"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "special relativity",
    citation: citation({
      author: "A. Einstein", year: "1905",
      title: "Ist die Trägheit eines Körpers von seinem Energieinhalt abhängig?",
      where: "Annalen der Physik 18, 639",
    }),
    whatItDoesNotSay: "the rest-energy relation is not the full energy–momentum relation",
  },
  {
    id: "EM_FIELD_TENSOR",
    canonicalName: "electromagnetic field tensor",
    alsoKnownAs: freeze(["Faraday tensor", "field strength tensor (abelian)"]),
    canonicalForms: freeze([
      "F_{\\mu\\nu} = \\partial_\\mu A_\\nu - \\partial_\\nu A_\\mu",
      "F_μν = ∂_μ A_ν - ∂_ν A_μ",
    ]),
    requiredStructures: freeze([STRUCTURE.ANTISYMMETRIC_DERIVATIVE_PAIR]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§11.9",
    }),
    whatItDoesNotSay: "this form is also the abelian limit of a non-abelian field strength; the shape alone does not say which one is meant",
  },
  {
    id: "YANG_MILLS_FIELD_STRENGTH",
    canonicalName: "Yang–Mills field strength",
    alsoKnownAs: freeze(["non-abelian field strength"]),
    canonicalForms: freeze([
      "F_{\\mu\\nu} = \\partial_\\mu A_\\nu - \\partial_\\nu A_\\mu + [A_\\mu, A_\\nu]",
      "F_μν = ∂_μ A_ν - ∂_ν A_μ + [A_μ, A_ν]",
      "F_μν = ∂_μ A_ν - ∂_ν A_μ + ig [A_μ, A_ν]",
    ]),
    requiredStructures: freeze([STRUCTURE.ANTISYMMETRIC_DERIVATIVE_PAIR, STRUCTURE.COMMUTATOR]),
    domain: "gauge theory",
    citation: citation({
      author: "C. N. Yang and R. L. Mills", year: "1954",
      title: "Conservation of Isotopic Spin and Isotopic Gauge Invariance",
      where: "Physical Review 96, 191",
    }),
    whatItDoesNotSay: "the commutator term being present does not fix the gauge group or the coupling convention",
  },
  {
    id: "EINSTEIN_FIELD_EQUATIONS",
    canonicalName: "Einstein field equations",
    alsoKnownAs: freeze(["EFE"]),
    canonicalForms: freeze([
      "G_{\\mu\\nu} + \\Lambda g_{\\mu\\nu} = \\kappa T_{\\mu\\nu}",
      "G_μν + Λ g_μν = κ T_μν",
      "G_μν = 8πG/c^4 T_μν",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.TWO_INDEX_OBJECT]),
    domain: "general relativity",
    citation: citation({
      author: "A. Einstein", year: "1915",
      title: "Die Feldgleichungen der Gravitation",
      where: "Sitzungsberichte der Preußischen Akademie der Wissenschaften, 844",
    }),
    whatItDoesNotSay: "the equations do not by themselves pick a metric, a coordinate system or a matter model",
  },
  {
    id: "SCHRODINGER_EQUATION",
    canonicalName: "Schrödinger equation",
    alsoKnownAs: freeze(["time-dependent Schrödinger equation"]),
    canonicalForms: freeze([
      "i\\hbar \\partial \\psi / \\partial t = H \\psi",
      "iℏ ∂ψ/∂t = Hψ",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "quantum mechanics",
    citation: citation({
      author: "E. Schrödinger", year: "1926",
      title: "Quantisierung als Eigenwertproblem",
      where: "Annalen der Physik 79, 361",
    }),
    whatItDoesNotSay: "the equation does not say what H is for any particular system",
  },
  {
    id: "DIRAC_EQUATION",
    canonicalName: "Dirac equation",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "(i\\gamma^\\mu \\partial_\\mu - m)\\psi = 0",
      "(iγ^μ ∂_μ - m)ψ = 0",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE, STRUCTURE.INDEXED_SYMBOL]),
    domain: "relativistic quantum mechanics",
    citation: citation({
      author: "P. A. M. Dirac", year: "1928",
      title: "The Quantum Theory of the Electron",
      where: "Proceedings of the Royal Society A 117, 610",
    }),
    whatItDoesNotSay: "the gamma matrices are a representation choice the expression does not record",
  },
  {
    id: "CANONICAL_COMMUTATION",
    canonicalName: "canonical commutation relation",
    alsoKnownAs: freeze(["position–momentum commutator"]),
    canonicalForms: freeze(["[x, p] = i\\hbar", "[x, p] = iℏ", "[x_i, p_j] = iℏ δ_ij"]),
    requiredStructures: freeze([STRUCTURE.COMMUTATOR]),
    domain: "quantum mechanics",
    citation: citation({
      author: "P. A. M. Dirac", year: "1958",
      title: "The Principles of Quantum Mechanics, 4th edition",
      where: "§21",
    }),
    whatItDoesNotSay: "a commutator appearing in an expression is not this relation",
  },
  {
    id: "NAVIER_STOKES_MOMENTUM",
    canonicalName: "Navier–Stokes momentum equation (incompressible)",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "\\rho(\\partial v/\\partial t + v \\cdot \\nabla v) = -\\nabla p + \\mu \\nabla^2 v + f",
      "ρ(∂v/∂t + v·∇v) = -∇p + μ∇²v + f",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE, STRUCTURE.SUM]),
    domain: "fluid dynamics",
    citation: citation({
      author: "G. K. Batchelor", year: "1967",
      title: "An Introduction to Fluid Dynamics",
      where: "§3.3",
    }),
    whatItDoesNotSay: "writing the equation is not solving it, and the existence-and-smoothness question is a separate problem",
  },
  {
    id: "EULER_LAGRANGE",
    canonicalName: "Euler–Lagrange equation",
    alsoKnownAs: freeze(["Lagrange's equations of motion"]),
    canonicalForms: freeze([
      "d/dt(\\partial L/\\partial \\dot{q}) - \\partial L/\\partial q = 0",
      "d/dt(∂L/∂q̇) - ∂L/∂q = 0",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE, STRUCTURE.DIFFERENCE]),
    domain: "analytical mechanics",
    citation: citation({
      author: "H. Goldstein, C. Poole and J. Safko", year: "2002",
      title: "Classical Mechanics, 3rd edition",
      where: "§2.3",
    }),
    whatItDoesNotSay: "the equation does not say what L is",
  },
  {
    id: "CONTINUITY_CURRENT",
    canonicalName: "conserved current (continuity equation)",
    alsoKnownAs: freeze(["current conservation"]),
    canonicalForms: freeze(["\\partial_\\mu j^\\mu = 0", "∂_μ j^μ = 0"]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE, STRUCTURE.INDEXED_SYMBOL]),
    domain: "field theory",
    citation: citation({
      author: "E. Noether", year: "1918",
      title: "Invariante Variationsprobleme",
      where: "Nachrichten von der Gesellschaft der Wissenschaften zu Göttingen, 235",
    }),
    whatItDoesNotSay: "which symmetry this current comes from is not in the expression",
  },
  {
    id: "HEAT_EQUATION",
    canonicalName: "heat equation",
    alsoKnownAs: freeze(["diffusion equation"]),
    canonicalForms: freeze([
      "\\partial u/\\partial t = \\alpha \\nabla^2 u",
      "∂u/∂t = α∇²u",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "partial differential equations",
    citation: citation({
      author: "L. C. Evans", year: "2010",
      title: "Partial Differential Equations, 2nd edition",
      where: "§2.3",
    }),
    whatItDoesNotSay: "the same equation describes diffusion of several different things; the expression does not say which",
  },
  {
    id: "WAVE_EQUATION",
    canonicalName: "wave equation",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "\\partial^2 u/\\partial t^2 = c^2 \\nabla^2 u",
      "∂²u/∂t² = c²∇²u",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "partial differential equations",
    citation: citation({
      author: "L. C. Evans", year: "2010",
      title: "Partial Differential Equations, 2nd edition",
      where: "§2.4",
    }),
    whatItDoesNotSay: "c is a speed the expression does not identify",
  },
]);

/**
 * Admission guard.
 *
 * Runs at load. An entry without a citation, a tier, or a sentence saying
 * what it does not say cannot be in the corpus — the module refuses to load
 * rather than serve a name with nothing behind it.
 */
function admit(entry) {
  if (!entry.citation || entry.citation.kind !== "CITATION") {
    throw new TypeError(`corpus entry ${entry.id} has no citation · PCS MUST CITE MEANING`);
  }
  if (typeof entry.whatItDoesNotSay !== "string" || entry.whatItDoesNotSay.trim() === "") {
    throw new TypeError(`corpus entry ${entry.id} does not say what it does not say · RC-02 NAMED ≠ EXPLAINED`);
  }
  if (!Array.isArray(entry.canonicalForms) || entry.canonicalForms.length === 0) {
    throw new TypeError(`corpus entry ${entry.id} has no canonical form to match against`);
  }
  return freeze({
    kind: "CORPUS_ENTRY",
    ...entry,
    tier: TIER.TEXTBOOK_STANDARD,
    // Nobody has checked these citations yet. The field exists so no page
    // can imply otherwise. RC-03.
    verifiedByHuman: false,
    // Deduped: several spellings of one entry collapse to one comparison
    // key, and a duplicate key would make a within-entry collision look
    // like two entries sharing a form.
    normalisedForms: freeze([...new Set(entry.canonicalForms.map(normaliseForComparison))]),
  });
}

export const REFERENCE_CORPUS = freeze(CANDIDATE_ENTRIES.map(admit));

/** Exposed so a test can build a planted entry through the same guard. */
export function admitEntry(entry) { return admit(entry); }

/** Exposed so a test can build a citation through the same required fields. */
export function makeCitation(fields) { return citation(fields); }

/** How many entries, and the honest sentence about that number. */
export function corpusScope() {
  return freeze({
    kind: "CORPUS_SCOPE",
    entries: REFERENCE_CORPUS.length,
    tiers: freeze([TIER.TEXTBOOK_STANDARD]),
    verifiedByHuman: REFERENCE_CORPUS.filter((e) => e.verifiedByHuman).length,
    isComplete: false,
    line: `${REFERENCE_CORPUS.length} entries, textbook-standard only, 0 checked by a person · `
      + "ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED",
  });
}

/**
 * Look an expression up.
 *
 * Matching is on the canonical form, not on structure alone — structure
 * alone is already what `structuralCandidates` does, and conflating the two
 * is how a commutator becomes "Yang–Mills".
 *
 * When two entries share a normalised form, both come back and PCS does not
 * choose. No pair in the thirteen entries collides today, and a test asserts
 * that — so AMBIGUOUS_CANONICAL_FORM is reachable by construction and proved
 * on a planted pair, not by a line of data pretending to be ambiguous. If an
 * entry added later does collide, the behaviour is already defined.
 *
 * F_μν = ∂_μA_ν − ∂_νA_μ is deliberately *not* that case. It matches the
 * electromagnetic field tensor alone, because the abelian form is not
 * Yang–Mills' canonical form — it is its limit, which is a derived fact and
 * not a spelling. The warning lives on the entry's own
 * `whatItDoesNotSay` instead, where a reader sees it.
 */
export function identify(expression, corpus = REFERENCE_CORPUS) {
  if (!expression || expression.kind !== "USER_EXPRESSION" || typeof expression.raw !== "string") {
    return freeze({
      kind: "IDENTIFY_RESULT",
      result: IDENTIFY.NOT_PARSED,
      entries: freeze([]),
      meaningDerived: false,
      line: "there was nothing to look up",
    });
  }
  const needle = normaliseForComparison(expression.raw);
  const hits = corpus.filter((e) => e.normalisedForms.includes(needle));

  if (hits.length === 0) {
    return freeze({
      kind: "IDENTIFY_RESULT",
      result: IDENTIFY.CORPUS_LIMIT,
      entries: freeze([]),
      meaningDerived: false,
      // Said as PCS's own limit, in the same grammar as DICTIONARY_LIMIT.
      aboutTheSource: false,
      aboutPcs: true,
      line: "not in PCS's reference corpus · that is PCS's limit, not a verdict on the expression · "
        + RC_INVARIANTS.RC_04,
    });
  }

  const common = {
    kind: "IDENTIFY_RESULT",
    entries: freeze(hits),
    // Nothing in this module derives meaning. The citation is where meaning
    // lives, and a reader goes there.
    meaningDerived: false,
    isMathematicalEquivalence: false,
    statesWhatTheUserMeant: false,
    verifiedByPcs: false,
  };

  if (hits.length > 1) {
    return freeze({
      ...common,
      result: IDENTIFY.AMBIGUOUS_CANONICAL_FORM,
      line: `this form is the canonical form of ${hits.length} different entries: `
        + `${hits.map((e) => e.canonicalName).join(" · ")} · PCS does not choose between them · `
        + RC_INVARIANTS.RC_01,
    });
  }

  const [only] = hits;
  return freeze({
    ...common,
    result: IDENTIFY.CANONICAL_FORM_MATCH,
    line: `matches the canonical form of ${only.canonicalName} · ${only.citation.line} · `
      + `${only.whatItDoesNotSay} · ${RC_INVARIANTS.RC_01}`,
  });
}

/**
 * The lines a card prints for a lookup.
 *
 * Separate from `identify` so the text can be read in a test without a DOM,
 * and so the ordering is a fact of the module rather than of a stylesheet.
 */
export function identificationLines(found) {
  if (!found || found.kind !== "IDENTIFY_RESULT") {
    throw new TypeError("identification lines need a lookup result");
  }
  if (found.result === IDENTIFY.NOT_PARSED) return freeze([found.line]);
  if (found.result === IDENTIFY.CORPUS_LIMIT) {
    return freeze([found.line, corpusScope().line]);
  }
  const lines = [];
  for (const entry of found.entries) {
    lines.push(`${entry.canonicalName} · ${entry.domain} · ${entry.tier}`);
    lines.push(`cited: ${entry.citation.line}`);
    lines.push(`not checked by a person · ${RC_INVARIANTS.RC_03}`);
    lines.push(`does not say: ${entry.whatItDoesNotSay}`);
  }
  if (found.result === IDENTIFY.AMBIGUOUS_CANONICAL_FORM) {
    lines.push(`two entries share this form · PCS does not choose · ${RC_INVARIANTS.RC_01}`);
  }
  lines.push(RC_INVARIANTS.RC_02);
  return freeze(lines);
}
