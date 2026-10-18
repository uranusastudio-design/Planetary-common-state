/**
 * Formula & Model Explorer · the minimal path.
 *
 * The four required examples, the natural-language gap, and the negative
 * witnesses for a malformed input, an unsupported structure and a missing
 * condition. The pair that matters most is the two field strengths: they
 * must differ, and neither may say what it is.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  FORMULA_INPUT_SPEC, EXPRESSION_ORIGIN, NOTATION, STRUCTURE, MALFORMED,
  userExpression, parseSyntax,
} from "./pcs-formula-input.js";
import {
  MATCH_STRENGTH, structuralCandidates, formulaResearchCard, compareExpressions,
} from "./pcs-formula-card.js";

const read = (t) => { const e = userExpression({ raw: t }); return { e, s: parseSyntax(e) }; };
const card = (t) => { const { e, s } = read(t); return formulaResearchCard({ expression: e, syntax: s }); };

const NEWTON = "F = ma";
const EINSTEIN = "G_{μν} + Λg_{μν} = (8πG/c⁴)T_{μν}";
const ABELIAN = "F_{μν} = ∂_μ A_ν − ∂_ν A_μ";
const YANG_MILLS = "F_{μν} = ∂_μ A_ν − ∂_ν A_μ + [A_μ, A_ν]";
const GAP = "Given A and B, under what conditions does C follow?";

// ---------------------------------------------------------------------------
// The expression survives, and is nobody's claim
// ---------------------------------------------------------------------------

test("what was typed is kept exactly, and it is not evidence of anything", () => {
  for (const raw of [NEWTON, EINSTEIN, ABELIAN, YANG_MILLS, GAP]) {
    const e = userExpression({ raw });
    assert.equal(e.raw, raw, "the expression was rewritten");
    assert.equal(e.origin, EXPRESSION_ORIGIN.USER_PROVIDED_EXPRESSION);
    // The four identities it does not take.
    assert.equal(e.isSourceEvidence, false);
    assert.equal(e.isVerifiedObservation, false);
    assert.equal(e.isEstablishedReference, false, "nothing in this phase can cite");
    assert.equal(e.isProof, false);
  }
  assert.equal(userExpression({ raw: GAP }).notation, NOTATION.NATURAL_LANGUAGE);
  // _{μν} is LaTeX subscript syntax, so this is detected as LaTeX and that
  // is right. The plain-text path is for an expression without it.
  assert.equal(userExpression({ raw: ABELIAN }).notation, NOTATION.LATEX);
  assert.equal(userExpression({ raw: NEWTON }).notation, NOTATION.PLAIN);
});

// ---------------------------------------------------------------------------
// The four required examples
// ---------------------------------------------------------------------------

test("all four example equations parse into structures", () => {
  for (const raw of [NEWTON, EINSTEIN, ABELIAN, YANG_MILLS]) {
    const { s } = read(raw);
    assert.equal(s.parsed, true, `${raw} did not parse`);
    assert.ok(s.structures.length > 0);
    assert.ok(s.symbols.length > 0);
    // The line a reviewer checks first, on every path.
    assert.equal(s.meaningDerived, false);
  }

  // F = ma is a product in notation and nothing more. meaningFromShape's own
  // error message names this case: its shape is not a paper about Newtonian
  // mechanics, and nothing here says it is.
  const newton = read(NEWTON).s;
  assert.deepEqual([...newton.structures], [STRUCTURE.EQUALITY, STRUCTURE.PRODUCT]);

  const einstein = read(EINSTEIN).s;
  assert.ok(einstein.structures.includes(STRUCTURE.TWO_INDEX_OBJECT));
  assert.ok(einstein.structures.includes(STRUCTURE.QUOTIENT));
});

test("the two field strengths differ by exactly the commutator, and neither is named", () => {
  const a = read(ABELIAN).s;
  const b = read(YANG_MILLS).s;

  // Both carry the antisymmetric pair — the structure really is there.
  for (const s of [a, b]) {
    assert.ok(s.structures.includes(STRUCTURE.ANTISYMMETRIC_DERIVATIVE_PAIR));
    assert.ok(s.structures.includes(STRUCTURE.TWO_INDEX_OBJECT));
  }
  // Fires: only the second has the commutator.
  assert.equal(a.structures.includes(STRUCTURE.COMMUTATOR), false);
  assert.equal(b.structures.includes(STRUCTURE.COMMUTATOR), true);

  const diff = compareExpressions(a, b);
  assert.equal(diff.identical, false);
  assert.ok(diff.onlyInSecond.includes(STRUCTURE.COMMUTATOR));
  assert.ok(diff.shared.includes(STRUCTURE.ANTISYMMETRIC_DERIVATIVE_PAIR));
  assert.equal(diff.isStructuralDifference, true);
  // And the sentence the whole feature turns on.
  assert.equal(diff.explainsWhatTheDifferenceMeans, false);

  // Does not fire: no card for either names a physical object.
  for (const raw of [ABELIAN, YANG_MILLS]) {
    const c = card(raw);
    const text = JSON.stringify(c);
    for (const word of ["Maxwell", "Yang", "Mills", "abelian", "electromagnetic", "gauge"]) {
      assert.equal(text.includes(word), false, `the card named ${word} from a shape`);
    }
    assert.equal(c.structuralMatchIsNotEquivalence, true);
    for (const cand of c.candidates) {
      assert.equal(cand.strength, MATCH_STRENGTH.STRUCTURE_COMPATIBLE);
      assert.equal(cand.isMathematicalEquivalence, false);
      assert.equal(cand.isPhysicalIdentity, false);
      assert.equal(cand.citation, null, "a citation appeared and the reference corpus does not exist");
    }
  }
});

// ---------------------------------------------------------------------------
// The natural-language gap
// ---------------------------------------------------------------------------

test("a question with no symbols is read as a question, not forced into a parse", () => {
  const { s } = read(GAP);
  assert.equal(s.parsed, true);
  assert.deepEqual([...s.structures], [STRUCTURE.CONDITIONAL_QUESTION]);
  assert.deepEqual([...s.statedConditions], ["A and B"]);

  const c = card(GAP);
  assert.equal(c.question, GAP);
  assert.ok(c.missingOrUnresolved.some((u) => /沒有可解析的符號結構/.test(u)));
  // It is not routed to Gap Mapping, which is ruling 5 and not built.
  assert.equal(c.solvesAnything, false);
  assert.equal(c.narrowingIsNotSolving, true);
});

// ---------------------------------------------------------------------------
// Negative witnesses
// ---------------------------------------------------------------------------

test("a malformed expression says what PCS could not read, and does not guess", () => {
  const unbalanced = parseSyntax(userExpression({ raw: "F_{μν} = ∂_μ A_ν − ∂_ν A_μ + [A_μ, A_ν" }));
  assert.equal(unbalanced.parsed, false);
  assert.equal(unbalanced.malformed, MALFORMED.UNBALANCED_DELIMITERS);
  assert.deepEqual([...unbalanced.structures], [], "structures were guessed from an unparsed input");
  // Fires: the failure is PCS's reading, never a verdict on the input.
  assert.equal(unbalanced.inputIsWrong, false);
  assert.match(unbalanced.line, /not a judgement on what you typed/);

  const noRelation = parseSyntax(userExpression({ raw: "just some words" }));
  assert.equal(noRelation.malformed, MALFORMED.NO_RELATION);
  const empty = parseSyntax(userExpression({ raw: "   " }));
  assert.equal(empty.malformed, MALFORMED.EMPTY);

  // And the card carries it without blaming anybody.
  const c = formulaResearchCard({ expression: userExpression({ raw: "   " }), syntax: empty });
  assert.ok(c.missingOrUnresolved.some((u) => /PCS 讀不出/.test(u)));
  assert.deepEqual([...c.candidateEntryIds], []);
});

test("an unsupported structure is PCS's reach, not the expression's fault", () => {
  // Parses cleanly, and no dictionary entry requires what it has.
  const { s } = read("x = y");
  assert.equal(s.parsed, true);
  const c = formulaResearchCard({ expression: userExpression({ raw: "x = y" }), syntax: s });
  assert.deepEqual([...c.candidateEntryIds], []);
  assert.ok(c.missingOrUnresolved.some((u) => /PCS 目前的對應能力,不是這個式子有問題/.test(u)));
  assert.equal(c.specimenLinks.length, 0);
});

test("a missing condition is named and never supplied", () => {
  const c = card(ABELIAN);
  assert.deepEqual([...c.statedConditions], []);
  assert.ok(c.missingOrUnresolved.some((u) => /PCS 不會替它補/.test(u)));

  // Does not fire: an input that states its conditions keeps them and is not
  // told something is missing on that count.
  const withCond = card("Given x > 0, F = ma");
  assert.ok(withCond.statedConditions.length > 0);
  assert.equal(withCond.missingOrUnresolved.some((u) => /沒有寫出適用條件/.test(u)), false);
});

// ---------------------------------------------------------------------------
// The boundaries, held as fields and in the source
// ---------------------------------------------------------------------------

test("nothing in the explorer derives meaning from shape", async () => {
  // The guard that matters: not one path calls the function PA-06 made throw.
  //
  // Comments are stripped first. The first version of this witness fired on
  // these modules' own headers, which name meaningFromShape to explain why
  // they do not call it — a guard that cannot tell a mention from a call
  // would have to be silenced, and a silenced guard is not one.
  const stripComments = (src) => src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const f of ["pcs-formula-input.js", "pcs-formula-card.js"]) {
    const code = stripComments(readFileSync(new URL(f, import.meta.url), "utf8"));
    assert.equal(/meaningFromShape\s*\(/.test(code), false, `${f} calls meaningFromShape`);
    // And it is not reached by importing the module that owns it either.
    assert.equal(/paper-mathematics/.test(code), false, `${f} imports the module that owns it`);
  }

  // The witness can still see a real call: planted in a copy, it fires.
  const planted = "const x = meaningFromShape('F = ma');";
  assert.equal(/meaningFromShape\s*\(/.test(stripComments(planted)), true);
  // And it still throws, so the prohibition is live rather than historical.
  const math = await import("./pcs-paper-mathematics.js");
  assert.throws(() => math.meaningFromShape("F = ma"), /does not give its meaning/);
});

test("the card is never source evidence and the specimen link carries no values", () => {
  const c = card(YANG_MILLS);
  assert.equal(c.evidenceClassification, EXPRESSION_ORIGIN.USER_PROVIDED_EXPRESSION);
  assert.notEqual(c.evidenceClassification, "SOURCE_EVIDENCE");
  assert.equal(c.isSourceEvidence, false);
  assert.equal(c.isProof, false);
  assert.equal(c.visualizationIsNotProof, true);
  // There is no paper, and the card says so rather than leaving a blank.
  assert.equal(c.sourceReference, null);
  assert.match(c.sourceReferenceNote, /這條路沒有來源文件/);

  // Phase A's line, reused exactly: a page name and nothing else.
  assert.ok(c.specimenLinks.length > 0);
  for (const l of c.specimenLinks) {
    assert.match(l.href, /^primitive-[a-z0-9-]+\.html$/);
    assert.equal(l.label, "Open dictionary specimen");
    assert.match(l.note, /標本數值不取自這篇論文/);
  }
  assert.equal(FORMULA_INPUT_SPEC.spec_status, "PROPOSED");
  assert.equal(FORMULA_INPUT_SPEC.frozen_on, null);
});
