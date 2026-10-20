import { test } from "node:test";
import assert from "node:assert/strict";

import {
  REFERENCE_CORPUS, REFERENCE_CORPUS_SPEC, RC_INVARIANTS, TIER, IDENTIFY,
  identify, identificationLines, corpusScope, normaliseForComparison,
  admitEntry, makeCitation, ADMISSION, LOCATOR_PRECISION,
  SOURCE_INDEPENDENCE, STATEMENT_MATCH, HUMAN_REVIEW, SOURCE_ORIGIN,
  independenceFromSourceIds, promoteToReviewed,
} from "./pcs-reference-corpus.js";
import { STRUCTURE } from "./pcs-formula-input.js";

const typed = (raw) => ({ kind: "USER_EXPRESSION", raw });

test("the corpus is a proposal, not a decision", () => {
  assert.equal(REFERENCE_CORPUS_SPEC.spec_status, "PROPOSED");
  assert.equal(REFERENCE_CORPUS_SPEC.frozen_on, null);
  assert.equal(REFERENCE_CORPUS_SPEC.proposed_by, "Claude");
  assert.equal(REFERENCE_CORPUS_SPEC.accepted_by, null);
});

test("every entry carries a citation a reader can walk to", () => {
  for (const e of REFERENCE_CORPUS) {
    assert.equal(e.citation.kind, "CITATION", e.id);
    for (const field of ["author", "year", "title", "where"]) {
      assert.ok(e.citation[field] && e.citation[field].trim() !== "", `${e.id} missing ${field}`);
    }
  }
});

test("a citation cannot be a bare link", () => {
  assert.throws(
    () => makeCitation({ author: "", year: "2026", title: "t", where: "w", url: "https://example.org" }),
    /A CITATION IS NOT A LINK/,
  );
  assert.throws(
    () => makeCitation({ author: "a", year: "2026", title: "t", where: "" }),
    /needs where/,
  );
});

test("an entry with no citation cannot enter the corpus", () => {
  assert.throws(() => admitEntry({
    id: "NO_CITE", canonicalName: "x", canonicalForms: ["a = b"],
    whatItDoesNotSay: "nothing",
  }), /no citation · PCS MUST CITE MEANING/);
});

test("an entry that does not say what it does not say cannot enter", () => {
  assert.throws(() => admitEntry({
    id: "NO_LIMIT", canonicalName: "x", canonicalForms: ["a = b"],
    citation: makeCitation({ author: "a", year: "1", title: "t", where: "w" }),
  }), /NAMED ≠ EXPLAINED/);
});

test("nothing in the corpus is marked as checked by a person", () => {
  assert.deepEqual([...new Set(REFERENCE_CORPUS.map((e) => e.verifiedByHuman))], [false]);
  assert.equal(corpusScope().verifiedByHuman, 0);
  assert.equal(corpusScope().isComplete, false);
});

test("only one tier is admissible in this version", () => {
  assert.deepEqual(Object.values(TIER), [TIER.TEXTBOOK_STANDARD]);
  assert.deepEqual([...new Set(REFERENCE_CORPUS.map((e) => e.tier))], [TIER.TEXTBOOK_STANDARD]);
});

test("the formula Alvin asked about matches the EM field tensor and says what it does not say", () => {
  const found = identify(typed("F_{\\mu\\nu} = \\partial_\\mu A_\\nu - \\partial_\\nu A_\\mu"));
  assert.equal(found.result, IDENTIFY.CANONICAL_FORM_MATCH);
  assert.equal(found.entries.length, 1);
  assert.equal(found.entries[0].id, "EM_FIELD_TENSOR");
  assert.match(found.line, /abelian limit of a non-abelian field strength/);
  assert.match(found.line, /CANONICAL FORM MATCH ≠ THE USER MEANT THAT ENTRY/);
});

test("the unicode spelling of the same formula reaches the same entry", () => {
  const latex = identify(typed("F_{\\mu\\nu} = \\partial_\\mu A_\\nu - \\partial_\\nu A_\\mu"));
  const unicode = identify(typed("F_μν = ∂_μ A_ν − ∂_ν A_μ"));
  assert.equal(unicode.result, IDENTIFY.CANONICAL_FORM_MATCH);
  assert.equal(unicode.entries[0].id, latex.entries[0].id);
});

test("adding the commutator reaches Yang–Mills instead, and cites the 1954 paper", () => {
  const found = identify(typed("F_μν = ∂_μ A_ν - ∂_ν A_μ + [A_μ, A_ν]"));
  assert.equal(found.result, IDENTIFY.CANONICAL_FORM_MATCH);
  assert.equal(found.entries[0].id, "YANG_MILLS_FIELD_STRENGTH");
  assert.match(found.entries[0].citation.line, /Yang and R\. L\. Mills \(1954\)/);
  assert.match(found.entries[0].citation.line, /Physical Review 96, 191/);
});

test("no lookup derives meaning, asserts equivalence, or states what the user meant", () => {
  for (const raw of ["F = ma", "E = mc²", "iℏ ∂ψ/∂t = Hψ", "[x, p] = iℏ", "q = 7 + nonsense"]) {
    const found = identify(typed(raw));
    assert.equal(found.meaningDerived, false, raw);
    if (found.result !== IDENTIFY.CORPUS_LIMIT) {
      assert.equal(found.isMathematicalEquivalence, false, raw);
      assert.equal(found.statesWhatTheUserMeant, false, raw);
      assert.equal(found.verifiedByPcs, false, raw);
    }
  }
});

test("absence from the corpus is reported as PCS's own limit", () => {
  const found = identify(typed("Ξ_{abc} = ♦ ⊗ ♦"));
  assert.equal(found.result, IDENTIFY.CORPUS_LIMIT);
  assert.equal(found.aboutPcs, true);
  assert.equal(found.aboutTheSource, false);
  assert.match(found.line, /PCS's limit, not a verdict/);
  assert.match(found.line, /ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED/);
  assert.equal(found.entries.length, 0);
});

test("a structural look-alike of a corpus entry is not identified as it", () => {
  // Same shape as Newton's second law, different content. A shape is not a name.
  const found = identify(typed("P = qr"));
  assert.equal(found.result, IDENTIFY.CORPUS_LIMIT);
});

test("a commutator on its own is not the canonical commutation relation", () => {
  const found = identify(typed("[A, B] = C"));
  assert.equal(found.result, IDENTIFY.CORPUS_LIMIT);
});

test("no two entries in the corpus share a normalised form today", () => {
  const seen = new Map();
  for (const e of REFERENCE_CORPUS) {
    for (const form of e.normalisedForms) {
      const prior = seen.get(form);
      assert.equal(prior, undefined, `${e.id} and ${prior} share the form ${form}`);
      seen.set(form, e.id);
    }
  }
});

test("AMBIGUOUS_CANONICAL_FORM fires on a planted collision and names both", () => {
  // Ablation: the state is unreachable from today's data, so it is proved on
  // a pair built through the same admission guard. Two real literatures that
  // write the same equation under different names.
  const shared = "∂u/∂t = α∇²u";
  const planted = [
    admitEntry({
      id: "HEAT_A", canonicalName: "heat equation", canonicalForms: [shared],
      requiredStructures: [STRUCTURE.PARTIAL_DERIVATIVE], domain: "pde",
      citation: makeCitation({ author: "L. C. Evans", year: "2010", title: "PDE", where: "§2.3" }),
      whatItDoesNotSay: "not what is diffusing",
    }),
    admitEntry({
      id: "DIFFUSION_B", canonicalName: "diffusion equation", canonicalForms: [shared],
      requiredStructures: [STRUCTURE.PARTIAL_DERIVATIVE], domain: "transport",
      citation: makeCitation({ author: "J. Crank", year: "1975", title: "The Mathematics of Diffusion", where: "§1.2" }),
      whatItDoesNotSay: "not what is diffusing",
    }),
  ];
  const found = identify({ kind: "USER_EXPRESSION", raw: shared }, planted);
  assert.equal(found.result, IDENTIFY.AMBIGUOUS_CANONICAL_FORM);
  assert.equal(found.entries.length, 2);
  assert.match(found.line, /heat equation/);
  assert.match(found.line, /diffusion equation/);
  assert.match(found.line, /PCS does not choose/);
});

test("the printed lines carry the citation, the unverified notice and the limit", () => {
  const lines = identificationLines(identify(typed("E = mc²")));
  const text = lines.join("\n");
  assert.match(text, /mass–energy equivalence/);
  assert.match(text, /Annalen der Physik 18, 639/);
  assert.match(text, /not checked by a person · CITED ≠ VERIFIED/);
  assert.match(text, /does not say:/);
  assert.equal(lines[lines.length - 1], RC_INVARIANTS.RC_02);
});

test("a corpus miss still prints the scope sentence", () => {
  const lines = identificationLines(identify(typed("♦ = ♦")));
  assert.match(lines.join("\n"), /ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED/);
  assert.match(lines.join("\n"), /0 checked by a person/);
});

test("nothing to look up is said plainly, not as a miss", () => {
  const found = identify(null);
  assert.equal(found.result, IDENTIFY.NOT_PARSED);
  assert.notEqual(found.result, IDENTIFY.CORPUS_LIMIT);
  assert.deepEqual(identificationLines(found), [found.line]);
});

test("normalisation never rewrites the expression the reader typed", () => {
  const e = typed("  F_{\\mu\\nu}   =  \\partial_\\mu A_\\nu - \\partial_\\nu A_\\mu  ");
  const before = e.raw;
  identify(e);
  assert.equal(e.raw, before);
  assert.notEqual(normaliseForComparison(before), before);
});

test("the corpus does not reuse the five source attributions or the PA_ statuses", () => {
  const text = JSON.stringify(REFERENCE_CORPUS) + JSON.stringify(Object.values(IDENTIFY));
  for (const banned of [
    "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
    "DICTIONARY_LIMIT", "UNATTRIBUTED", "PA_",
  ]) {
    assert.ok(!text.includes(banned), `corpus leaked ${banned} into its own vocabulary`);
  }
});

test("the five RC sentences are all present as text a page can print", () => {
  assert.equal(Object.keys(RC_INVARIANTS).length, 5);
  for (const line of Object.values(RC_INVARIANTS)) {
    assert.ok(/≠|⇏|NOT/.test(line), line);
  }
});

/* ---------------- the expanded corpus ---------------- */

test("the corpus only admits established results, and says so where it is enforced", () => {
  /*
   * Alvin's boundary: 收集原有物理、數學、公式、模型 — not a formula invented
   * recently to close the gap it is being cited for.
   */
  assert.match(ADMISSION.line, /established results only/);
  assert.ok(ADMISSION.excludes.includes("a formula proposed to solve an open problem"));
  assert.ok(ADMISSION.excludes.includes("a result whose only source is the work currently being analysed"));
  assert.ok(ADMISSION.excludes.includes("anything PCS or a model composed"));
});

test("a citation says how precisely it can point, and never pretends", () => {
  /*
   * A journal volume and page is a place a reader lands on. A textbook
   * chapter is a place they have to look around in. Writing a § number I was
   * not sure of would have been the exact sin this corpus exists to prevent.
   */
  for (const e of REFERENCE_CORPUS) {
    assert.ok(Object.hasOwn(LOCATOR_PRECISION, e.citation.precision), e.id);
  }
  const chapter = REFERENCE_CORPUS.filter((e) => e.citation.precision === LOCATOR_PRECISION.CHAPTER);
  assert.ok(chapter.length > 0, "some locators really are chapter-level and say so");
  assert.throws(() => makeCitation({ author: "a", year: "1", title: "t", where: "w", precision: "VIBES" }),
    /unknown locator precision/);
});

test("the corpus covers the formulas a reader is most likely to type", () => {
  const find = (raw) => identify({ kind: "USER_EXPRESSION", raw });
  for (const [raw, expected] of [
    ["f=MA", "NEWTON_SECOND_LAW"],
    ["E=mc^2", "MASS_ENERGY_EQUIVALENCE"],
    ["PV=nRT", "IDEAL_GAS_LAW"],
    ["F = -kx", "HOOKES_LAW"],
    ["λ = h/p", "DE_BROGLIE_WAVELENGTH"],
    ["E = hν", "PLANCK_RELATION"],
    ["∇·B = 0", "GAUSS_LAW_MAGNETIC"],
    ["a^2 + b^2 = c^2", "PYTHAGOREAN_THEOREM"],
    ["e^(iπ) + 1 = 0", "EULERS_IDENTITY"],
    ["P(A|B) = P(B|A)P(A)/P(B)", "BAYES_THEOREM"],
    ["Hψ = Eψ", "SCHRODINGER_TIME_INDEPENDENT"],
    ["γ = 1/√(1 - v^2/c^2)", "LORENTZ_FACTOR"],
  ]) {
    const r = find(raw);
    assert.equal(r.result, IDENTIFY.CANONICAL_FORM_MATCH, `${raw} was not found`);
    assert.equal(r.entries[0].id, expected, `${raw} found ${r.entries[0].id}`);
  }
});

test("something that merely looks like a known formula is not that formula", () => {
  // F = ma + 7 is not Newton's second law, and a near miss is a miss.
  assert.equal(identify({ kind: "USER_EXPRESSION", raw: "F = ma + 7" }).result, IDENTIFY.CORPUS_LIMIT);
  assert.equal(identify({ kind: "USER_EXPRESSION", raw: "E = mc^3" }).result, IDENTIFY.CORPUS_LIMIT);
  assert.equal(identify({ kind: "USER_EXPRESSION", raw: "PV = nRT + 1" }).result, IDENTIFY.CORPUS_LIMIT);
});

test("no two entries in the expanded corpus share a written form", () => {
  // Re-stated for the larger set: a collision would make two names one answer.
  const seen = new Map();
  for (const e of REFERENCE_CORPUS) {
    for (const form of e.normalisedForms) {
      assert.equal(seen.get(form), undefined, `${e.id} and ${seen.get(form)} share ${form}`);
      seen.set(form, e.id);
    }
  }
});

test("every entry in the expanded corpus still carries the whole discipline", () => {
  assert.ok(REFERENCE_CORPUS.length >= 50, `only ${REFERENCE_CORPUS.length} entries`);
  for (const e of REFERENCE_CORPUS) {
    assert.equal(e.tier, TIER.TEXTBOOK_STANDARD, e.id);
    assert.equal(e.verifiedByHuman, false, e.id);
    assert.ok(e.whatItDoesNotSay.length > 15, `${e.id} says too little about what it does not say`);
    assert.ok(e.domain && e.domain.length > 2, e.id);
    assert.ok(e.canonicalForms.length >= 1, e.id);
    for (const f of ["author", "year", "title", "where"]) {
      assert.ok(e.citation[f] && String(e.citation[f]).trim() !== "", `${e.id} missing citation.${f}`);
    }
  }
  assert.equal(corpusScope().verifiedByHuman, 0, "nobody has checked any of them");
});


/*
 * GPT read the fifty-two and took the id check apart in one sentence: the
 * same result can be reprinted in several places that all trace back to one
 * unverified paper. Different ids, one origin. So the record stops implying
 * an answer it does not have.
 */
const planted = (over = {}) => admitEntry({
  id: "PLANTED", canonicalName: "planted", alsoKnownAs: [],
  canonicalForms: ["q = q"], requiredStructures: [STRUCTURE.EQUALITY],
  domain: "test",
  citation: makeCitation({ author: "A", year: "1900", title: "T", where: "p. 1" }),
  whatItDoesNotSay: "nothing",
  ...over,
});

test("every entry carries the three questions, all three unanswered", () => {
  for (const e of REFERENCE_CORPUS) {
    assert.equal(e.sourceIndependence, SOURCE_INDEPENDENCE.NOT_ASSESSED, e.id);
    assert.equal(e.statementMatch, STATEMENT_MATCH.NOT_CHECKED, e.id);
    assert.equal(e.humanReview, HUMAN_REVIEW.NOT_REVIEWED, e.id);
    assert.equal(e.sourceOrigin, SOURCE_ORIGIN.INDEPENDENT_LITERATURE, e.id);
  }
  const scope = corpusScope();
  assert.equal(scope.awaitingIndependenceCheck, 52);
  assert.equal(scope.awaitingStatementCheck, 52);
  assert.equal(scope.awaitingHumanReview, 52);
});

test("the three are independent: none of them answers another", () => {
  // A source that is independent and still states something else. If any
  // arithmetic over these three produced a verdict, this entry would break it.
  const e = planted({
    sourceIndependence: SOURCE_INDEPENDENCE.INDEPENDENT_CONFIRMED,
    statementMatch: STATEMENT_MATCH.DIFFERS,
  });
  assert.equal(e.sourceIndependence, SOURCE_INDEPENDENCE.INDEPENDENT_CONFIRMED);
  assert.equal(e.statementMatch, STATEMENT_MATCH.DIFFERS);
  assert.equal(e.humanReview, HUMAN_REVIEW.NOT_REVIEWED);
  assert.equal(e.verifiedByHuman, false);
});

test("verifiedByHuman follows the review and nothing else", () => {
  assert.equal(planted({ humanReview: HUMAN_REVIEW.REVIEWED_ADMITTED }).verifiedByHuman, true);
  assert.equal(planted({ humanReview: HUMAN_REVIEW.REVIEWED_REJECTED }).verifiedByHuman, false);
  // Not from a perfect citation, not from independence, not from a match.
  assert.equal(planted({
    sourceIndependence: SOURCE_INDEPENDENCE.INDEPENDENT_CONFIRMED,
    statementMatch: STATEMENT_MATCH.STATES_SAME_RESULT,
  }).verifiedByHuman, false);
});

test("comparing source ids can open the question and never close it", () => {
  assert.equal(independenceFromSourceIds([]), SOURCE_INDEPENDENCE.NOT_ASSESSED);
  assert.equal(independenceFromSourceIds(["a"]), SOURCE_INDEPENDENCE.SINGLE_SOURCE);
  // Two ids, three ids, ten ids — still not independence, because ids are
  // spellings and the thing being asked about is origin.
  for (const ids of [["a", "b"], ["a", "b", "c"], Array.from({ length: 10 }, (_, i) => `s${i}`)]) {
    assert.equal(independenceFromSourceIds(ids), SOURCE_INDEPENDENCE.NOT_ASSESSED);
  }
  const reachable = new Set(Object.values(SOURCE_INDEPENDENCE));
  assert.ok(reachable.has(SOURCE_INDEPENDENCE.INDEPENDENT_CONFIRMED));
  // and no argument reaches it through this function
  for (const bad of [null, undefined, "x", 1, {}]) {
    assert.notEqual(independenceFromSourceIds(bad), SOURCE_INDEPENDENCE.INDEPENDENT_CONFIRMED);
  }
});

test("a formula sourced to the paper being analysed is turned away, not failed", () => {
  assert.throws(
    () => planted({ sourceOrigin: SOURCE_ORIGIN.PAPER_UNDER_ANALYSIS }),
    (err) => {
      // The refusal must not read as a verdict on the mathematics.
      assert.ok(/stays in that paper's claims/.test(err.message));
      assert.ok(!/wrong|invalid|false/i.test(err.message));
      return true;
    },
  );
});

test("PCS cannot mark its own citation reviewed", () => {
  assert.throws(() => promoteToReviewed(), /PCS cannot mark its own citation reviewed/);
  assert.throws(() => planted({ humanReview: "REVIEWED" }), /unknown humanReview/);
  assert.throws(() => planted({ sourceIndependence: "PROBABLY" }), /unknown sourceIndependence/);
  assert.throws(() => planted({ statementMatch: "CLOSE_ENOUGH" }), /unknown statementMatch/);
});
