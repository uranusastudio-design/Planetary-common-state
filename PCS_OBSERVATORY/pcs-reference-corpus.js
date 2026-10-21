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

import { STRUCTURE } from "./pcs-formula-input.js?v=closure-walks-offgraph-v45-ff5c8e6c";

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

/**
 * What the corpus is for, in Alvin's words: the physics and mathematics that
 * already exists and is already understood.
 *
 *   收集原有物理、數學、公式、模型 —— 不是後來近幾年為了解題而新增、
 *   未被理解的公式
 *
 * So an entry has to be older than the problem somebody is using it on. A
 * formula invented to close a gap belongs in the paper that proposes it,
 * where a reader can see it argued for; putting it here would let PCS cite
 * a novelty back to the person who just made it up.
 *
 * The guard is not a date — plenty of good mathematics is recent. It is the
 * citation: an entry must point at a source that states the result as
 * established, and `verifiedByHuman: false` keeps saying nobody has checked
 * even that.
 */
export const ADMISSION = freeze({
  rule: "established and understood, cited to a source that states it as such",
  excludes: freeze([
    "a formula proposed to solve an open problem",
    "a result whose only source is the work currently being analysed",
    "anything PCS or a model composed",
  ]),
  line: "收錄既有、已被理解的公式與模型 · established results only, never a novelty "
    + "invented to close the gap it is being cited for",
});

/**
 * Three fields GPT asked for after reading the fifty-two · RC-06..RC-08
 *
 * The admission rule already excluded "a result whose only source is the
 * work currently being analysed", and I implemented that by comparing
 * source ids. GPT took the implementation apart in one sentence:
 *
 *   同一個數學結果可能被不同網站轉載,但它們實際上都引用同一篇尚未驗證的論文
 *
 * Two different ids, one origin. Id inequality is a syntactic fact and
 * independence is a semantic one, so the id check can open the question and
 * can never close it. These three fields hold the question open, in the
 * record, where a reviewer can see which of them is still unanswered.
 *
 * All three default to their "nobody has looked" value on every entry,
 * because nobody has. They are not scores and they do not combine: an entry
 * with two independent sources that state a different result is worse than
 * one honest single source, and no arithmetic over these three produces
 * that sentence. A person does.
 */

/** Whether there is genuinely independent literature behind the entry. */
export const SOURCE_INDEPENDENCE = freeze({
  // Two or more sources that do not trace back to one another — and a
  // person established that they do not.
  INDEPENDENT_CONFIRMED: "INDEPENDENT_CONFIRMED",
  // One source. Not a complaint: most textbook standards are cited once
  // here because once is enough to find them.
  SINGLE_SOURCE: "SINGLE_SOURCE",
  // Several locators that look separate and may share one origin. This is
  // the case GPT named, and it is a finding, not a failure.
  SHARED_ORIGIN_SUSPECTED: "SHARED_ORIGIN_SUSPECTED",
  // Nobody has asked yet. The default.
  NOT_ASSESSED: "NOT_ASSESSED",
});

/** Whether the cited source actually states this result, with its conditions. */
export const STATEMENT_MATCH = freeze({
  // The source states the same result and the conditions it needs.
  STATES_SAME_RESULT: "STATES_SAME_RESULT",
  // The source has the result but not the conditions the entry implies.
  STATES_WITHOUT_CONDITIONS: "STATES_WITHOUT_CONDITIONS",
  // The source says something else. The entry is wrong and should go.
  DIFFERS: "DIFFERS",
  // Nobody has opened the book. The default.
  NOT_CHECKED: "NOT_CHECKED",
});

/** Whether a person finished checking the source against the formula. */
export const HUMAN_REVIEW = freeze({
  REVIEWED_ADMITTED: "REVIEWED_ADMITTED",
  REVIEWED_REJECTED: "REVIEWED_REJECTED",
  NOT_REVIEWED: "NOT_REVIEWED",
});

/**
 * Where the entry's source sits relative to the work being analysed.
 *
 * GPT's other sentence, which is the one that keeps this fair:
 *
 *   只有被分析論文本身提供的公式,不代表它是錯的;只是不能拿它當獨立驗證證據。
 *
 * So PAPER_UNDER_ANALYSIS is not a verdict on the formula. It keeps the
 * claim where it belongs — in the paper's own analysis, as that paper's
 * assertion — and out of the corpus, which exists to be cited *against*
 * papers. An entry that came from the paper would let PCS cite the paper
 * back to itself.
 */
export const SOURCE_ORIGIN = freeze({
  INDEPENDENT_LITERATURE: "INDEPENDENT_LITERATURE",
  PAPER_UNDER_ANALYSIS: "PAPER_UNDER_ANALYSIS",
});

/**
 * What comparing source ids is allowed to conclude: never independence.
 *
 * Distinct ids mean the question is open, not answered. This returns the
 * open value, and there is no argument that makes it return the confirmed
 * one — that answer only exists on the far side of a person reading both
 * sources.
 */
export function independenceFromSourceIds(ids) {
  const distinct = new Set((Array.isArray(ids) ? ids : []).filter(Boolean));
  if (distinct.size === 0) return SOURCE_INDEPENDENCE.NOT_ASSESSED;
  if (distinct.size === 1) return SOURCE_INDEPENDENCE.SINGLE_SOURCE;
  // Two or more ids. Still not independence — ids are spellings, and two
  // spellings of one origin is exactly the case this guard exists for.
  return SOURCE_INDEPENDENCE.NOT_ASSESSED;
}

/**
 * The only way these fields move, and it is not from inside PCS.
 *
 * Every attempt to raise them from the module itself throws. The corpus can
 * record a review; it cannot perform one. Same shape as the Lean adapter's
 * refusal to promote a user-reported PASS.
 */
export function promoteToReviewed() {
  throw new Error(
    "PCS cannot mark its own citation reviewed · RC-03 CITED ≠ VERIFIED · "
    + "SOURCE_INDEPENDENCE, STATEMENT_MATCH and HUMAN_REVIEW move when a person moves them",
  );
}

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
/**
 * How precisely the citation points.
 *
 * A journal volume and page is a place a reader lands on. A chapter in a
 * textbook is a place a reader has to look around in. Both are usable and
 * they are not the same promise, so the record says which one it is rather
 * than letting a vague locator pass as an exact one.
 */
export const LOCATOR_PRECISION = freeze({
  EXACT: "EXACT",
  CHAPTER: "CHAPTER",
});

function citation({ author, year, title, where, precision = LOCATOR_PRECISION.EXACT, url = null }) {
  for (const [field, value] of [["author", author], ["year", year], ["title", title], ["where", where]]) {
    if (typeof value !== "string" || value.trim() === "") {
      throw new TypeError(
        `a citation needs ${field} · a reader has to be able to walk to the source · `
        + "RC-05 A CITATION IS NOT A LINK",
      );
    }
  }
  if (!Object.hasOwn(LOCATOR_PRECISION, precision)) {
    throw new TypeError(`unknown locator precision ${precision}`);
  }
  return freeze({ kind: "CITATION", author, year, title, where, precision, url,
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
    id: "NEWTON_GRAVITATION",
    canonicalName: "Newton's law of universal gravitation",
    alsoKnownAs: freeze(["inverse-square law of gravity"]),
    canonicalForms: freeze(["F = G m1 m2 / r^2", "F = G m₁m₂/r²", "F = Gm1m2/r^2"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "classical mechanics",
    citation: citation({
      author: "I. Newton", year: "1687",
      title: "Philosophiæ Naturalis Principia Mathematica",
      where: "Book III, Propositions I–VIII",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it gives the force between two point masses and says nothing about why gravity acts at a distance",
  },
  {
    id: "HOOKES_LAW",
    canonicalName: "Hooke's law",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["F = -kx", "F = -k x"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "classical mechanics",
    citation: citation({
      author: "R. Hooke", year: "1678",
      title: "Lectures de Potentia Restitutiva, or of Spring",
      where: "the whole lecture; the law is stated as the anagram ceiiinosssttuv",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it holds in a linear regime the expression does not state, and says nothing past the elastic limit",
  },
  {
    id: "HAMILTONS_EQUATIONS",
    canonicalName: "Hamilton's equations",
    alsoKnownAs: freeze(["canonical equations of motion"]),
    canonicalForms: freeze([
      "dq/dt = ∂H/∂p, dp/dt = -∂H/∂q",
      "q̇ = ∂H/∂p, ṗ = -∂H/∂q",
    ]),
    requiredStructures: freeze([STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "analytical mechanics",
    citation: citation({
      author: "H. Goldstein, C. Poole and J. Safko", year: "2002",
      title: "Classical Mechanics, 3rd edition",
      where: "§8.1",
    }),
    whatItDoesNotSay: "the equations do not say what H is for any particular system",
  },
  {
    id: "KEPLER_THIRD_LAW",
    canonicalName: "Kepler's third law",
    alsoKnownAs: freeze(["harmonic law"]),
    canonicalForms: freeze(["T^2 = (4π^2/GM) a^3", "T² ∝ a³", "T^2 ∝ a^3"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "celestial mechanics",
    citation: citation({
      author: "J. Kepler", year: "1619",
      title: "Harmonices Mundi",
      where: "Book V, Chapter 3",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "the proportionality is exact only for a two-body problem with one mass dominating",
  },
  {
    id: "COULOMBS_LAW",
    canonicalName: "Coulomb's law",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["F = k q1 q2 / r^2", "F = q₁q₂/(4πε₀r²)", "F = k q₁q₂/r²"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§1.1",
    }),
    whatItDoesNotSay: "it is the electrostatic force between point charges at rest",
  },
  {
    id: "GAUSS_LAW_ELECTRIC",
    canonicalName: "Gauss's law for electricity",
    alsoKnownAs: freeze(["first Maxwell equation"]),
    canonicalForms: freeze(["∇·E = ρ/ε₀", "div E = rho / epsilon_0", "∇ · E = ρ/ε0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. C. Maxwell", year: "1865",
      title: "A Dynamical Theory of the Electromagnetic Field",
      where: "Philosophical Transactions of the Royal Society 155, 459",
    }),
    whatItDoesNotSay: "one of four equations; alone it does not determine the field",
  },
  {
    id: "GAUSS_LAW_MAGNETIC",
    canonicalName: "Gauss's law for magnetism",
    alsoKnownAs: freeze(["no magnetic monopoles"]),
    canonicalForms: freeze(["∇·B = 0", "div B = 0", "∇ · B = 0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§5.1",
    }),
    whatItDoesNotSay: "it records that no magnetic monopole has been observed, not that none can exist",
  },
  {
    id: "FARADAY_INDUCTION",
    canonicalName: "Faraday's law of induction",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["∇×E = -∂B/∂t", "curl E = - dB/dt", "∇ × E = -∂B/∂t"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§5.15",
    }),
    whatItDoesNotSay: "the differential form says nothing about a moving circuit on its own",
  },
  {
    id: "AMPERE_MAXWELL",
    canonicalName: "Ampère–Maxwell law",
    alsoKnownAs: freeze(["Ampère's law with displacement current"]),
    canonicalForms: freeze([
      "∇×B = μ₀J + μ₀ε₀ ∂E/∂t",
      "curl B = mu_0 J + mu_0 epsilon_0 dE/dt",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM, STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. C. Maxwell", year: "1865",
      title: "A Dynamical Theory of the Electromagnetic Field",
      where: "Philosophical Transactions of the Royal Society 155, 459",
    }),
    whatItDoesNotSay: "the displacement term is what makes the set consistent with charge conservation; the equation alone does not say so",
  },
  {
    id: "LORENTZ_FORCE",
    canonicalName: "Lorentz force law",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["F = q(E + v×B)", "F = q(E + v x B)", "F = qE + qv×B"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§5.15",
    }),
    whatItDoesNotSay: "it gives the force on a charge in given fields, not the fields themselves",
  },
  {
    id: "POYNTING_VECTOR",
    canonicalName: "Poynting vector",
    alsoKnownAs: freeze(["electromagnetic energy flux"]),
    canonicalForms: freeze(["S = (1/μ₀) E×B", "S = E x H", "S = (1/mu_0) E × B"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "classical electrodynamics",
    citation: citation({
      author: "J. D. Jackson", year: "1998",
      title: "Classical Electrodynamics, 3rd edition",
      where: "§6.7",
    }),
    whatItDoesNotSay: "the local energy flux is defined only up to a term with zero divergence",
  },
  {
    id: "IDEAL_GAS_LAW",
    canonicalName: "ideal gas law",
    alsoKnownAs: freeze(["equation of state of an ideal gas"]),
    canonicalForms: freeze(["PV = nRT", "pV = nRT", "PV = NkT", "PV = Nk_BT"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "thermodynamics",
    citation: citation({
      author: "F. Reif", year: "1965",
      title: "Fundamentals of Statistical and Thermal Physics",
      where: "Chapter 5",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it is an idealisation; real gases depart from it where interactions matter",
  },
  {
    id: "FIRST_LAW_THERMODYNAMICS",
    canonicalName: "first law of thermodynamics",
    alsoKnownAs: freeze(["conservation of energy for a thermodynamic system"]),
    canonicalForms: freeze(["dU = δQ - δW", "dU = dQ - dW", "ΔU = Q - W"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.DIFFERENCE]),
    domain: "thermodynamics",
    citation: citation({
      author: "F. Reif", year: "1965",
      title: "Fundamentals of Statistical and Thermal Physics",
      where: "Chapter 5",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "the sign convention for W is a choice the expression does not record",
  },
  {
    id: "BOLTZMANN_ENTROPY",
    canonicalName: "Boltzmann entropy",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["S = k ln W", "S = k_B ln W", "S = kB ln Ω", "S = k ln Ω"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "statistical mechanics",
    citation: citation({
      author: "F. Reif", year: "1965",
      title: "Fundamentals of Statistical and Thermal Physics",
      where: "Chapter 3",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "W counts microstates under a coarse-graining the expression does not specify",
  },
  {
    id: "PLANCK_RELATION",
    canonicalName: "Planck relation",
    alsoKnownAs: freeze(["energy of a quantum"]),
    canonicalForms: freeze(["E = hν", "E = h nu", "E = ℏω", "E = hbar omega"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "quantum theory",
    citation: citation({
      author: "M. Planck", year: "1901",
      title: "Ueber das Gesetz der Energieverteilung im Normalspectrum",
      where: "Annalen der Physik 4, 553",
    }),
    whatItDoesNotSay: "it relates energy to frequency and does not by itself make anything a particle",
  },
  {
    id: "HEISENBERG_UNCERTAINTY",
    canonicalName: "Heisenberg uncertainty relation",
    alsoKnownAs: freeze(["position–momentum uncertainty"]),
    canonicalForms: freeze(["Δx Δp ≥ ℏ/2", "dx dp >= hbar/2", "ΔxΔp ≥ ħ/2"]),
    requiredStructures: freeze([STRUCTURE.PRODUCT]),
    domain: "quantum mechanics",
    citation: citation({
      author: "W. Heisenberg", year: "1927",
      title: "Über den anschaulichen Inhalt der quantentheoretischen Kinematik und Mechanik",
      where: "Zeitschrift für Physik 43, 172",
    }),
    whatItDoesNotSay: "it bounds the spread of two observables in a state; it is not a statement about measurement disturbance alone",
  },
  {
    id: "DE_BROGLIE_WAVELENGTH",
    canonicalName: "de Broglie relation",
    alsoKnownAs: freeze(["matter wavelength"]),
    canonicalForms: freeze(["λ = h/p", "lambda = h / p", "p = h/λ"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "quantum mechanics",
    citation: citation({
      author: "L. de Broglie", year: "1924",
      title: "Recherches sur la théorie des quanta",
      where: "doctoral thesis, Faculté des Sciences de Paris",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "a wavelength is not a claim that the object is a wave",
  },
  {
    id: "BORN_RULE",
    canonicalName: "Born rule",
    alsoKnownAs: freeze(["probability interpretation of the wavefunction"]),
    canonicalForms: freeze(["P = |ψ|^2", "P = |psi|^2", "P(x) = |ψ(x)|²"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "quantum mechanics",
    citation: citation({
      author: "M. Born", year: "1926",
      title: "Zur Quantenmechanik der Stoßvorgänge",
      where: "Zeitschrift für Physik 37, 863",
    }),
    whatItDoesNotSay: "it gives probabilities and settles none of the interpretational questions about why",
  },
  {
    id: "SCHRODINGER_TIME_INDEPENDENT",
    canonicalName: "time-independent Schrödinger equation",
    alsoKnownAs: freeze(["energy eigenvalue equation"]),
    canonicalForms: freeze(["Hψ = Eψ", "H psi = E psi", "Ĥψ = Eψ"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]),
    domain: "quantum mechanics",
    citation: citation({
      author: "E. Schrödinger", year: "1926",
      title: "Quantisierung als Eigenwertproblem",
      where: "Annalen der Physik 79, 361",
    }),
    whatItDoesNotSay: "it applies to stationary states, and does not say what H is for any system",
  },
  {
    id: "KLEIN_GORDON",
    canonicalName: "Klein–Gordon equation",
    alsoKnownAs: freeze(["relativistic scalar field equation"]),
    canonicalForms: freeze(["(□ + m^2)φ = 0", "(∂^μ∂_μ + m²)φ = 0", "(box + m^2) phi = 0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "quantum field theory",
    citation: citation({
      author: "M. E. Peskin and D. V. Schroeder", year: "1995",
      title: "An Introduction to Quantum Field Theory",
      where: "§2.1",
    }),
    whatItDoesNotSay: "read as a single-particle wave equation it has negative-probability solutions; its use is as a field equation",
  },
  {
    id: "LORENTZ_FACTOR",
    canonicalName: "Lorentz factor",
    alsoKnownAs: freeze(["gamma factor"]),
    canonicalForms: freeze(["γ = 1/√(1 - v^2/c^2)", "gamma = 1/sqrt(1 - v^2/c^2)", "γ = (1 - β²)^(-1/2)"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "special relativity",
    citation: citation({
      author: "A. Einstein", year: "1905",
      title: "Zur Elektrodynamik bewegter Körper",
      where: "Annalen der Physik 17, 891",
    }),
    whatItDoesNotSay: "it is defined relative to a stated inertial frame the expression does not name",
  },
  {
    id: "ENERGY_MOMENTUM_RELATION",
    canonicalName: "relativistic energy–momentum relation",
    alsoKnownAs: freeze(["mass shell relation"]),
    canonicalForms: freeze(["E^2 = (pc)^2 + (mc^2)^2", "E² = p²c² + m²c⁴", "E^2 = p^2 c^2 + m^2 c^4"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "special relativity",
    citation: citation({
      author: "A. Einstein", year: "1905",
      title: "Ist die Trägheit eines Körpers von seinem Energieinhalt abhängig?",
      where: "Annalen der Physik 18, 639",
    }),
    whatItDoesNotSay: "E = mc² is this relation at p = 0, which the shorter form does not say",
  },
  {
    id: "SCHWARZSCHILD_METRIC",
    canonicalName: "Schwarzschild metric",
    alsoKnownAs: freeze(["Schwarzschild solution"]),
    canonicalForms: freeze([
      "ds^2 = -(1 - 2GM/rc^2)c^2dt^2 + (1 - 2GM/rc^2)^(-1)dr^2 + r^2dΩ^2",
      "ds² = -(1 - r_s/r)c²dt² + (1 - r_s/r)^(-1)dr² + r²dΩ²",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "general relativity",
    citation: citation({
      author: "K. Schwarzschild", year: "1916",
      title: "Über das Gravitationsfeld eines Massenpunktes nach der Einsteinschen Theorie",
      where: "Sitzungsberichte der Preußischen Akademie der Wissenschaften, 189",
    }),
    whatItDoesNotSay: "it is the vacuum solution outside a spherical non-rotating mass, and the coordinates are singular at r_s",
  },
  {
    id: "GEODESIC_EQUATION",
    canonicalName: "geodesic equation",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "d^2x^μ/dτ^2 + Γ^μ_αβ (dx^α/dτ)(dx^β/dτ) = 0",
      "d²x^μ/dτ² + Γ^μ_{αβ} dx^α/dτ dx^β/dτ = 0",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM, STRUCTURE.INDEXED_SYMBOL]),
    domain: "general relativity",
    citation: citation({
      author: "C. W. Misner, K. S. Thorne and J. A. Wheeler", year: "1973",
      title: "Gravitation",
      where: "Chapter 13",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "the connection coefficients come from a metric the expression does not give",
  },
  {
    id: "INCOMPRESSIBLE_CONTINUITY",
    canonicalName: "incompressible continuity equation",
    alsoKnownAs: freeze(["divergence-free condition"]),
    canonicalForms: freeze(["∇·v = 0", "div v = 0", "∇ · u = 0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "fluid dynamics",
    citation: citation({
      author: "G. K. Batchelor", year: "1967",
      title: "An Introduction to Fluid Dynamics",
      where: "§2.2",
    }),
    whatItDoesNotSay: "incompressibility is an assumption about the flow, not a property of every fluid",
  },
  {
    id: "BERNOULLI_EQUATION",
    canonicalName: "Bernoulli's equation",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "p + ½ρv^2 + ρgh = constant",
      "p + 0.5 rho v^2 + rho g h = const",
      "p + ρv²/2 + ρgh = C",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "fluid dynamics",
    citation: citation({
      author: "G. K. Batchelor", year: "1967",
      title: "An Introduction to Fluid Dynamics",
      where: "§3.5",
    }),
    whatItDoesNotSay: "it holds along a streamline for steady inviscid flow, conditions the expression does not carry",
  },
  {
    id: "REYNOLDS_NUMBER",
    canonicalName: "Reynolds number",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["Re = ρvL/μ", "Re = rho v L / mu", "Re = vL/ν"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "fluid dynamics",
    citation: citation({
      author: "G. K. Batchelor", year: "1967",
      title: "An Introduction to Fluid Dynamics",
      where: "§4.7",
    }),
    whatItDoesNotSay: "L is a length scale chosen for the problem, and the number means nothing without saying which",
  },
  {
    id: "PYTHAGOREAN_THEOREM",
    canonicalName: "Pythagorean theorem",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["a^2 + b^2 = c^2", "a² + b² = c²"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "Euclidean geometry",
    citation: citation({
      author: "Euclid", year: "c. 300 BCE",
      title: "Elements",
      where: "Book I, Proposition 47",
    }),
    whatItDoesNotSay: "it holds for right triangles in a flat plane, neither of which the equation states",
  },
  {
    id: "EULERS_IDENTITY",
    canonicalName: "Euler's identity",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["e^(iπ) + 1 = 0", "e^{iπ} + 1 = 0", "e^(i pi) + 1 = 0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "complex analysis",
    citation: citation({
      author: "L. Euler", year: "1748",
      title: "Introductio in analysin infinitorum",
      where: "Volume I, Chapter VIII",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it is the x = π case of Euler's formula, which the identity alone does not show",
  },
  {
    id: "EULERS_FORMULA",
    canonicalName: "Euler's formula",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["e^(ix) = cos x + i sin x", "e^{ix} = cos(x) + i sin(x)"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.SUM]),
    domain: "complex analysis",
    citation: citation({
      author: "L. Euler", year: "1748",
      title: "Introductio in analysin infinitorum",
      where: "Volume I, Chapter VIII",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it is an identity for real x; the extension to complex x needs the exponential's definition",
  },
  {
    id: "FUNDAMENTAL_THEOREM_CALCULUS",
    canonicalName: "fundamental theorem of calculus",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "∫_a^b f'(x) dx = f(b) - f(a)",
      "int_a^b f'(x) dx = f(b) - f(a)",
      "d/dx ∫_a^x f(t) dt = f(x)",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.DIFFERENCE]),
    domain: "real analysis",
    citation: citation({
      author: "W. Rudin", year: "1976",
      title: "Principles of Mathematical Analysis, 3rd edition",
      where: "Theorem 6.21",
    }),
    whatItDoesNotSay: "the hypotheses on f are what make it true, and the formula does not carry them",
  },
  {
    id: "TAYLOR_SERIES",
    canonicalName: "Taylor series",
    alsoKnownAs: freeze(["Taylor expansion"]),
    canonicalForms: freeze([
      "f(x) = Σ f^(n)(a)(x-a)^n/n!",
      "f(x) = sum_{n=0}^inf f^(n)(a) (x-a)^n / n!",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "real analysis",
    citation: citation({
      author: "W. Rudin", year: "1976",
      title: "Principles of Mathematical Analysis, 3rd edition",
      where: "Theorem 5.15",
    }),
    whatItDoesNotSay: "a function can be smooth and still not equal its Taylor series anywhere but the point",
  },
  {
    id: "CAUCHY_RIEMANN",
    canonicalName: "Cauchy–Riemann equations",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze([
      "∂u/∂x = ∂v/∂y, ∂u/∂y = -∂v/∂x",
      "u_x = v_y, u_y = -v_x",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.PARTIAL_DERIVATIVE]),
    domain: "complex analysis",
    citation: citation({
      author: "L. V. Ahlfors", year: "1979",
      title: "Complex Analysis, 3rd edition",
      where: "Chapter 2, §1.2",
    }),
    whatItDoesNotSay: "they are necessary for differentiability; sufficiency needs continuity of the partials",
  },
  {
    id: "STOKES_THEOREM",
    canonicalName: "Stokes' theorem",
    alsoKnownAs: freeze(["generalized Stokes theorem"]),
    canonicalForms: freeze(["∫_M dω = ∮_∂M ω", "int_M d omega = int_{dM} omega"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "differential geometry",
    citation: citation({
      author: "M. Spivak", year: "1965",
      title: "Calculus on Manifolds",
      where: "Chapter 5, Theorem 5-5",
    }),
    whatItDoesNotSay: "orientation and smoothness conditions on M are what make it hold",
  },
  {
    id: "DIVERGENCE_THEOREM",
    canonicalName: "divergence theorem",
    alsoKnownAs: freeze(["Gauss's theorem", "Ostrogradsky's theorem"]),
    canonicalForms: freeze([
      "∫_V (∇·F) dV = ∮_S F·dA",
      "int_V div F dV = int_S F . dA",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "vector calculus",
    citation: citation({
      author: "M. Spivak", year: "1965",
      title: "Calculus on Manifolds",
      where: "Chapter 5",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "it is a special case of Stokes' theorem, which the vector form hides",
  },
  {
    id: "BAYES_THEOREM",
    canonicalName: "Bayes' theorem",
    alsoKnownAs: freeze(["Bayes' rule"]),
    canonicalForms: freeze([
      "P(A|B) = P(B|A)P(A)/P(B)",
      "P(A|B) = P(B|A) P(A) / P(B)",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY, STRUCTURE.QUOTIENT]),
    domain: "probability",
    citation: citation({
      author: "T. Bayes", year: "1763",
      title: "An Essay towards solving a Problem in the Doctrine of Chances",
      where: "Philosophical Transactions of the Royal Society 53, 370",
    }),
    whatItDoesNotSay: "it is an identity about probabilities and settles nothing about where a prior comes from",
  },
  {
    id: "GAUSSIAN_INTEGRAL",
    canonicalName: "Gaussian integral",
    alsoKnownAs: freeze(["Euler–Poisson integral"]),
    canonicalForms: freeze([
      "∫_{-∞}^{∞} e^{-x^2} dx = √π",
      "int_-inf^inf e^(-x^2) dx = sqrt(pi)",
    ]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "real analysis",
    citation: citation({
      author: "W. Rudin", year: "1976",
      title: "Principles of Mathematical Analysis, 3rd edition",
      where: "Chapter 8",
      precision: LOCATOR_PRECISION.CHAPTER,
    }),
    whatItDoesNotSay: "the value is for the unnormalised integrand; a normal density carries its own constants",
  },
  {
    id: "LAPLACE_EQUATION",
    canonicalName: "Laplace's equation",
    alsoKnownAs: freeze(["harmonic equation"]),
    canonicalForms: freeze(["∇²u = 0", "Δu = 0", "nabla^2 u = 0"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "partial differential equations",
    citation: citation({
      author: "L. C. Evans", year: "2010",
      title: "Partial Differential Equations, 2nd edition",
      where: "§2.2",
    }),
    whatItDoesNotSay: "the solutions depend entirely on boundary conditions the equation does not state",
  },
  {
    id: "POISSON_EQUATION",
    canonicalName: "Poisson's equation",
    alsoKnownAs: freeze([]),
    canonicalForms: freeze(["∇²u = f", "Δu = f", "nabla^2 u = f"]),
    requiredStructures: freeze([STRUCTURE.EQUALITY]),
    domain: "partial differential equations",
    citation: citation({
      author: "L. C. Evans", year: "2010",
      title: "Partial Differential Equations, 2nd edition",
      where: "§2.2",
    }),
    whatItDoesNotSay: "Laplace's equation is the f = 0 case, which this form does not point out",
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
  /*
   * The exclusion that used to be prose in ADMISSION is now a refusal. A
   * formula whose source is the paper being analysed is not rejected as
   * wrong — it is sent back to where it can be read as that paper's own
   * claim, with the paper's name on it.
   */
  const origin = entry.sourceOrigin ?? SOURCE_ORIGIN.INDEPENDENT_LITERATURE;
  if (!Object.hasOwn(SOURCE_ORIGIN, origin)) {
    throw new TypeError(`corpus entry ${entry.id} has an unknown source origin ${origin}`);
  }
  if (origin === SOURCE_ORIGIN.PAPER_UNDER_ANALYSIS) {
    throw new TypeError(
      `corpus entry ${entry.id} is sourced to the paper under analysis · it stays in that paper's `
      + "claims, where it is that paper's assertion · the corpus is what a paper is read against",
    );
  }
  for (const [field, value, allowed] of [
    ["sourceIndependence", entry.sourceIndependence ?? SOURCE_INDEPENDENCE.NOT_ASSESSED, SOURCE_INDEPENDENCE],
    ["statementMatch", entry.statementMatch ?? STATEMENT_MATCH.NOT_CHECKED, STATEMENT_MATCH],
    ["humanReview", entry.humanReview ?? HUMAN_REVIEW.NOT_REVIEWED, HUMAN_REVIEW],
  ]) {
    if (!Object.hasOwn(allowed, value)) {
      throw new TypeError(`corpus entry ${entry.id} has an unknown ${field}: ${value}`);
    }
  }
  const humanReview = entry.humanReview ?? HUMAN_REVIEW.NOT_REVIEWED;
  return freeze({
    kind: "CORPUS_ENTRY",
    ...entry,
    tier: TIER.TEXTBOOK_STANDARD,
    sourceOrigin: origin,
    // Three separate questions, three separate answers, none derived from
    // the others and none derived from the citation being well-formed.
    sourceIndependence: entry.sourceIndependence ?? SOURCE_INDEPENDENCE.NOT_ASSESSED,
    statementMatch: entry.statementMatch ?? STATEMENT_MATCH.NOT_CHECKED,
    humanReview,
    /*
     * Derived, so the two cannot disagree. It used to be a hard false, which
     * was honest and also unable to ever become true — this says the same
     * thing today and says where the change would have to come from.
     */
    verifiedByHuman: humanReview === HUMAN_REVIEW.REVIEWED_ADMITTED,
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
    // The review backlog, counted rather than described, so the number on a
    // page is the number in the data.
    awaitingIndependenceCheck:
      REFERENCE_CORPUS.filter((e) => e.sourceIndependence === SOURCE_INDEPENDENCE.NOT_ASSESSED).length,
    awaitingStatementCheck:
      REFERENCE_CORPUS.filter((e) => e.statementMatch === STATEMENT_MATCH.NOT_CHECKED).length,
    awaitingHumanReview:
      REFERENCE_CORPUS.filter((e) => e.humanReview === HUMAN_REVIEW.NOT_REVIEWED).length,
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
