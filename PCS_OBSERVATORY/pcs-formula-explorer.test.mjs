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
  DIAGNOSIS, DIAGNOSIS_LABEL,
} from "./pcs-formula-card.js";
import { bilingual, hasWords, WORDS } from "./pcs-human-words.js";

const codesOf = (el) => {
  const out = [];
  const walk = (n) => {
    if (!n) return;
    const c = n.attributes?.["data-diagnosis"];
    if (c) out.push(c);
    (n.children || []).forEach(walk);
  };
  walk(el);
  return out;
};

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

  /*
   * The original invariant here was "nothing names a physical object", and
   * the reason given was that a citation would have nowhere to come from.
   * The reference corpus is now wired, so the invariant splits rather than
   * relaxes:
   *
   *   the shape axis still names nothing and still carries citation: null
   *   the corpus axis may name, but only with a citation, only as one of its
   *   own entries, and never as a statement about what the reader meant
   */
  for (const raw of [ABELIAN, YANG_MILLS]) {
    const c = card(raw);
    assert.equal(c.structuralMatchIsNotEquivalence, true);
    for (const cand of c.candidates) {
      assert.equal(cand.strength, MATCH_STRENGTH.STRUCTURE_COMPATIBLE);
      assert.equal(cand.isMathematicalEquivalence, false);
      assert.equal(cand.isPhysicalIdentity, false);
      assert.equal(cand.citation, null, "the shape axis still cites nothing");
    }
    // the corpus axis never says the reader meant it
    assert.equal(c.corpus.statesWhatTheUserMeant, false);
    assert.equal(c.corpus.isMathematicalEquivalence, false);
    assert.equal(c.corpus.meaningDerived, false);
    for (const e of c.corpus.entries) {
      assert.ok(e.citation && e.citation.length > 20, `${e.id} was named without a citation`);
      assert.equal(e.verifiedByHuman, false, `${e.id} claims somebody checked it`);
      assert.ok(e.whatItDoesNotSay && e.whatItDoesNotSay.length > 10, `${e.id} does not say what it does not say`);
    }
  }
});

test("a name only ever arrives with a citation attached", () => {
  // The whole licence the corpus has: a name plus a place a reader can go.
  const c = card(ABELIAN);
  assert.equal(c.corpus.result, "CANONICAL_FORM_MATCH");
  assert.deepEqual([...c.corpus.matchedEntryIds], ["EM_FIELD_TENSOR"]);
  assert.match(c.corpus.entries[0].citation, /Jackson \(1998\)/);
  assert.match(c.corpus.entries[0].whatItDoesNotSay, /abelian limit/);
  // and the method that found it is stated, not implied
  assert.match(c.corpus.normalizationMethod, /case folded/);
  assert.equal(c.corpus.canonicalCollision, false);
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

// ---------------------------------------------------------------------------
// On the page · the input box, the card, and the link out
// ---------------------------------------------------------------------------

import { renderFormulaCard, analyseInput, mountFormulaExplorer } from "./pcs-formula-explorer-view.js";

function stubDom() {
  const make = (tag) => {
    const n = {
      tagName: String(tag).toUpperCase(), children: [], attributes: {}, dataset: {},
      _text: "", value: "", id: "", className: "",
      append(...k) { k.forEach((x) => n.children.push(x)); },
      replaceChildren(...k) { n.children = []; n.append(...k); },
      setAttribute(k, v) { n.attributes[k] = v; },
      getAttribute(k) { return n.attributes[k] ?? null; },
      addEventListener(type, fn) { (n._on ??= {})[type] = fn; },
      set textContent(v) { n._text = String(v); }, get textContent() { return n._text; },
    };
    return n;
  };
  const byId = {};
  const doc = {
    createElement: make,
    head: make("head"),
    getElementById: (id) => byId[id] ?? null,
    _register(id) { const el = make("div"); el.id = id; byId[id] = el; return el; },
  };
  return { doc, make, byId };
}

const textOf = (n) => (n?._text ? `${n._text}\n` : "") + (n?.children || []).map(textOf).join("");
const linksOf = (n, acc = []) => {
  if (n?.tagName === "A") acc.push(n);
  (n?.children || []).forEach((c) => linksOf(c, acc));
  return acc;
};

test("the card on the page shows the expression as typed and never names what it is", () => {
  const { doc } = stubDom();
  const { element, card } = analyseInput(doc, YANG_MILLS);
  const text = textOf(element);

  // Fires: the expression is on screen character for character.
  assert.ok(text.includes(YANG_MILLS), "the expression was rewritten on the way to the screen");
  // Where it came from, and what PCS read in it, are now sentences. Both
  // rows used to print their enum value; a reader had to know the enum.
  assert.ok(text.includes("你自己輸入的式子"));
  assert.ok(text.includes("An expression you typed"));
  assert.ok(!text.includes("USER_PROVIDED_EXPRESSION"));
  assert.ok(text.includes("這條路沒有來源文件"));
  assert.ok(text.includes("有對易子"));
  assert.ok(!text.includes("COMMUTATOR"));

  // The label says COMPATIBLE, where a skimming reader will see it.
  assert.ok(text.includes("STRUCTURE COMPATIBLE"));
  // And the three boundaries are printed, not implied.
  assert.ok(text.includes("結構相容 ≠ 數學等價"));
  assert.ok(text.includes("畫得出來 ≠ 證明"));
  assert.ok(text.includes("縮小範圍 ≠ 解決問題"));

  /*
   * The screen may now name what the corpus holds, because the corpus
   * brings a citation with it. What it may not do is name something the
   * corpus does not have — Yang–Mills is not in the corpus under this form,
   * so it must not appear.
   */
  assert.equal(card.corpus.result, "CANONICAL_FORM_MATCH");
  assert.equal(card.corpus.entries[0].id, "YANG_MILLS_FIELD_STRENGTH");
  assert.ok(text.includes("Yang"), "the corpus entry is named on screen");
  assert.ok(text.includes("1954"), "and its citation is right there with it");
  assert.equal(card.isProof, false);
});

test("every candidate carries its reason, so the list cannot be skimmed as a verdict", () => {
  const { doc } = stubDom();
  const { element, card } = analyseInput(doc, ABELIAN);
  const text = textOf(element);
  assert.ok(card.candidates.length > 0);
  for (const c of card.candidates) {
    // The drawing is named in words; the code stays in data-primitive,
    // where an export can read it and a reader never has to.
    assert.ok(text.includes(bilingual(c.primitive).zh));
    assert.ok(!text.includes(c.primitive));
    // The reason is on screen beside the name, not only in the record.
    assert.ok(text.includes(c.because), `${c.primitive} is listed without its reason`);
    // The reason names the shapes in words, not by their enum values.
    for (const x of c.matchedOn) {
      assert.ok(text.includes(bilingual(x).zh), `${x} reached the screen as a code`);
      assert.ok(!text.includes(x), `${x} is still printed as a code`);
    }
  }
});

test("the link out is Phase A's, unchanged and carrying nothing", () => {
  const { doc } = stubDom();
  const { element } = analyseInput(doc, ABELIAN);
  const links = linksOf(element);
  assert.ok(links.length > 0, "no specimen link reached the card");
  for (const a of links) {
    assert.match(a.getAttribute("href"), /^primitive-[a-z0-9-]+\.html$/);
    assert.equal(a.getAttribute("href").includes("?"), false);
    assert.equal(a.textContent, "Open dictionary specimen");
  }
  assert.ok(textOf(element).includes("標本數值不取自這篇論文"));
});

test("a malformed input renders a card that blames nobody, under its own state name", () => {
  const { doc } = stubDom();
  const { element, syntax } = analyseInput(doc, "F_{μν} = ∂_μ A_ν + [A_μ, A_ν");
  assert.equal(syntax.parsed, false);
  const text = textOf(element);
  /*
   * A6 replaced the single NOT ESTABLISHED heading with one row per named
   * state, because five different facts used to share it. This input is
   * genuinely unreadable, so it is NOT PARSED — and the row says whose
   * limit that is.
   */
  // The screen says it in sentences; the code lives in data-diagnosis.
  assert.ok(text.includes("這段 PCS 讀不懂"), text);
  assert.ok(text.includes("PCS could not read this"), "and in English for readers who need it");
  /*
   * A6 removed the shared heading, not the phrase: the corpus's own line
   * legitimately reads "ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED". So the
   * assertion is about the row labels, which is what a heading is.
   */
  const labels = [];
  const walkLabels = (n) => {
    if (n?.tagName === "DT") labels.push(n._text ?? "");
    (n?.children || []).forEach(walkLabels);
  };
  walkLabels(element);
  assert.ok(!labels.some((l) => l.includes("NOT ESTABLISHED")),
    `the shared heading is back: ${labels.join(" | ")}`);
  assert.ok(!text.includes("PARSE_FAILED"), "the enum must not be the label");
  assert.equal(codesOf(element).includes("PARSE_FAILED"), true, "but it must still be in the data");
  assert.ok(text.includes("那是 PCS 的能力") || text.includes("不是你打錯"));
  // Fires: no candidate is offered from an input PCS could not read.
  assert.equal(linksOf(element).length, 0);
  assert.equal(element.dataset.parsed, "false");
});

test("the six states the brief asks to distinguish are distinguishable on the page", () => {
  const seen = {};
  for (const [raw, code] of [
    ["", "EMPTY_INPUT"],
    ["f(x = (3", "PARSE_FAILED"],
    ["F_{μν} = ∂_μ A_ν", "STRUCTURE_READ"],
    ["F = ma", "NO_DICTIONARY_MATCH"],
    ["Given A and B, under what conditions does C follow?", "UNSUPPORTED_RELATION"],
  ]) {
    const { doc } = stubDom();
    const { element } = analyseInput(doc, raw);
    const text = textOf(element);
    // the machine reads the code
    assert.ok(codesOf(element).includes(code), `${JSON.stringify(raw)} should carry ${code}`);
    // the person reads both sentences
    const w = bilingual(code);
    assert.ok(text.includes(w.zh), `${code}: missing the Chinese sentence · got:\n${text}`);
    assert.ok(text.includes(w.en), `${code}: missing the English sentence`);
    // and never the identifier
    assert.ok(!text.includes(code), `${code} leaked onto the screen as its own label`);
    seen[code] = true;
  }
  const { doc } = stubDom();
  const text = textOf(analyseInput(doc, "F = ma").element);
  assert.ok(text.includes(bilingual("CORPUS_MATCH").zh), "F = ma is in the corpus and says so");
  assert.ok(text.includes(bilingual("NOT_FORMALIZED").zh));
  assert.equal(Object.keys(seen).length, 5);
});

test("no state reaches a screen without a sentence in both languages", () => {
  /*
   * The guard Alvin's correction earned. A tool that adds a state and
   * forgets to say it in words fails here instead of showing somebody an
   * identifier.
   */
  for (const raw of ["", "f(x = (3", "F = ma", "a = b = c", "F_{μν} = ∂_μ A_ν",
    "Given A and B, under what conditions does C follow?"]) {
    const { doc } = stubDom();
    const { element } = analyseInput(doc, raw);
    for (const code of codesOf(element)) {
      assert.ok(hasWords(code), `${code} has no entry in pcs-human-words.js`);
      const w = bilingual(code);
      assert.ok(w.zh && w.zh.length > 2, `${code} has no Chinese sentence`);
      assert.ok(w.en && w.en.length > 4, `${code} has no English sentence`);
      assert.notEqual(w.zh, code);
      assert.notEqual(w.en, code);
    }
  }
});

test("an empty box is not reported as a failure of anything", () => {
  const { doc } = stubDom();
  const { element } = analyseInput(doc, "   ");
  const text = textOf(element);
  assert.ok(text.includes("還沒有輸入"));
  assert.ok(text.includes("Nothing entered yet"));
  assert.deepEqual(codesOf(element).filter((c) => c !== "CORPUS_NOT_CONNECTED" && c !== "NOT_FORMALIZED"),
    ["EMPTY_INPUT"], "an empty box has nothing to parse and nothing was looked up");
});

test("F = ma is found, and an unknown expression is reported as checked and absent", () => {
  /*
   * This is the report Alvin filed: F = ma came back as something PCS could
   * not check, because the corpus existed and nothing imported it.
   */
  const { doc } = stubDom();
  const found = analyseInput(doc, "F = ma");
  assert.ok(codesOf(found.element).includes("CORPUS_MATCH"));
  assert.match(textOf(found.element), /Newton/);
  assert.match(textOf(found.element), /1687/);

  const absent = analyseInput(stubDom().doc, "q = 7 + nonsense");
  assert.ok(codesOf(absent.element).includes("NO_CORPUS_MATCH"));
  // "checked and absent" is not "not established"
  assert.match(textOf(absent.element), /ABSENT FROM THE CORPUS ⇏ NOT ESTABLISHED/);
});

test("the lower-case spelling a reader actually types still finds the entry", () => {
  // Alvin typed f=MA, not F = ma.
  const { doc } = stubDom();
  const { element } = analyseInput(doc, "f=MA");
  assert.ok(codesOf(element).includes("CORPUS_MATCH"));
  assert.match(textOf(element), /Newton/);
});

test("the explorer mounts on the page's own elements and keeps the input", () => {
  const { doc } = stubDom();
  const input = doc._register("formula-explorer-input");
  const button = doc._register("formula-explorer-analyse");
  const out = doc._register("formula-explorer-result");

  const mounted = mountFormulaExplorer(doc);
  assert.ok(mounted, "the explorer did not find its elements");

  input.value = NEWTON;
  button._on.click();
  assert.equal(out.children.length, 1);
  assert.ok(textOf(out).includes(NEWTON));

  // The seventh acceptance item: the input is still there to keep narrowing.
  assert.equal(input.value, NEWTON);

  // Running again replaces the card rather than stacking them.
  input.value = YANG_MILLS;
  button._on.click();
  assert.equal(out.children.length, 1);
  assert.ok(textOf(out).includes("有對易子"));

  // Does not fire: no elements, no mount, no error.
  assert.equal(mountFormulaExplorer({ getElementById: () => null }), null);
});

test("index.html carries the explorer input and loads it under the deploy token", () => {
  const html = readFileSync(new URL("./index.html", import.meta.url), "utf8");
  for (const id of ["formula-explorer-input", "formula-explorer-analyse", "formula-explorer-result"]) {
    assert.ok(html.includes(`id="${id}"`), `index.html has no #${id}`);
  }
  assert.match(html, /pcs-formula-explorer-view\.js\?v=/, "the view is loaded without a deploy token");
  // Alongside Paper Analysis, as the brief asks — the papers block is still there.
  assert.ok(html.includes('id="pcs-paper-selector"'));
});

test("an empty box looks nothing up, and says nothing about the corpus", () => {
  const { doc } = stubDom();
  const codes = codesOf(analyseInput(doc, "   ").element);
  assert.ok(codes.includes("EMPTY_INPUT"));
  assert.ok(!codes.includes("NO_CORPUS_MATCH"), "nothing was typed, so nothing was looked up");
  assert.ok(!codes.includes("CORPUS_MATCH"));
});

test("REMOVED · NO_CORPUS_MATCH is now reachable, which is the point", () => {
  /*
   * Ablation. The state exists because it is the honest answer once a lookup
   * happens, and it is not produced today because no lookup happens: the
   * reference corpus is a proposal Alvin has not finished deleting from.
   * Asserting that here means the day it becomes reachable, this test is the
   * one that has to change.
   */
  /*
   * This test used to assert the opposite: that NO_CORPUS_MATCH could not be
   * produced because nothing consulted the corpus. Wiring it is what Alvin
   * asked for, so the assertion is inverted rather than deleted — the record
   * of what changed is the point.
   */
  const e = userExpression({ raw: "q = 7 + nonsense", notation: NOTATION.PLAIN, enteredAt: "2026-10-20" });
  const c = formulaResearchCard({ expression: e, syntax: parseSyntax(e) });
  const codes = c.diagnostics.map((d) => d.code);
  assert.ok(codes.includes(DIAGNOSIS.NO_CORPUS_MATCH), "the corpus is consulted now");
  assert.ok(!codes.includes(DIAGNOSIS.CORPUS_NOT_CONNECTED));
  assert.equal(c.corpus.matchedEntryIds.length, 0);
});

test("no diagnostic state ever says the input is wrong", () => {
  for (const raw of ["", "F = ma", "f(x = (3", "a = b = c", "♦♦♦",
    "Given A and B, under what conditions does C follow?"]) {
    const e = userExpression({ raw, notation: NOTATION.PLAIN, enteredAt: "2026-10-20" });
    const card = formulaResearchCard({ expression: e, syntax: parseSyntax(e) });
    for (const d of card.diagnostics) {
      assert.equal(d.inputIsWrong, false, `${d.code} on ${JSON.stringify(raw)}`);
      assert.ok(d.label && d.label.length > 2, d.code);
      assert.ok(d.line && d.line.length > 5, d.code);
    }
  }
});

/*
 * The browser found USER_PROVIDED_EXPRESSION and CONSTANT_FACTOR on this
 * card after every diagnosis row had been converted — the two oldest rows
 * sat above the ones I walked, and the structures were joined into a
 * summary line the card module assembles. Paper Analysis had both of these
 * guards; the Explorer had neither, so the scan had to be a browser.
 */
test("nothing the explorer card renders names an identifier", () => {
  for (const input of [
    YANG_MILLS,
    ABELIAN,
    "F = ma",
    "PV = nRT",
    "F = ma + 7",
    "\\frac{",
    "",
  ]) {
    const { doc } = stubDom();
    const { element } = analyseInput(doc, input);
    const rendered = textOf(element);
    const leaks = [...new Set(rendered.match(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g) || [])];
    assert.deepEqual(leaks, [],
      `identifiers rendered for ${JSON.stringify(input)}: ${leaks.join(", ")}`);
  }
});

test("the explorer's own markup names no identifier either", () => {
  /*
   * Scoped to the explorer's own section: the rest of index.html is other
   * panels' copy, and a leak there is theirs to fix, not this card's. The
   * line this guard was written for was hand-typed in the markup, which is
   * why converting the view did not reach it.
   */
  const html = readFileSync("index.html", "utf8");
  const from = html.indexOf('aria-labelledby="formula-explorer-title"');
  assert.ok(from > 0, "the explorer section is no longer in index.html");
  const section = html.slice(from, html.indexOf("</section>", from));
  const visible = section.replace(/<script[\s\S]*?<\/script>/g, "")
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<[^>]+>/g, " ");
  const leaks = [...new Set(visible.match(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g) || [])];
  assert.deepEqual(leaks, [], `identifiers in the explorer markup: ${leaks.join(", ")}`);
});

/*
 * GPT, after reading the fifty-two: 認得 ≠ 畫得出來 ≠ 已證明. The card
 * answered all three in one column, in production order, so a reader
 * scanning downwards read "found in the literature" and "no drawing" as two
 * halves of one verdict.
 */
const regionsOf = (el, acc = {}) => {
  if (el?.className?.includes?.("fx-region--literature")) acc.lit = el;
  if (el?.className?.includes?.("fx-region--geometry")) acc.geo = el;
  (el?.children || []).forEach((c) => regionsOf(c, acc));
  return acc;
};

test("finding it in the literature and being able to draw it are two regions", () => {
  const { doc } = stubDom();
  // F = ma: in the corpus, and the dictionary has no compatible drawing.
  const { element, card } = analyseInput(doc, "F = ma");
  const { lit, geo } = regionsOf(element);
  assert.ok(lit, "no literature region on the card");
  assert.ok(geo, "no geometry region on the card");

  const litText = textOf(lit);
  const geoText = textOf(geo);
  assert.ok(litText.includes("Newton"), "the corpus hit is not in the literature region");
  assert.ok(!geoText.includes("Newton"), "the corpus hit leaked into the geometry region");
  assert.ok(geoText.includes("字典"), "the dictionary answer is not in the geometry region");
  assert.ok(!litText.includes("字典"), "the dictionary answer leaked into the literature region");

  // Said out loud, exactly where the two were being added together.
  assert.ok(geoText.includes("不影響文獻辨識結果"));
  assert.equal(card.corpus.result, "CANONICAL_FORM_MATCH");
});

test("a chapter-level locator says so, next to the citation", () => {
  const { doc } = stubDom();
  // Reif is cited to a chapter; Newton to Lex II.
  const chapter = analyseInput(doc, "PV = nRT");
  const exact = analyseInput(stubDom().doc, "F = ma");

  assert.equal(chapter.card.corpus.entries[0].locatorPrecision, "CHAPTER");
  assert.equal(exact.card.corpus.entries[0].locatorPrecision, "EXACT");

  const ct = textOf(regionsOf(chapter.element).lit);
  assert.ok(ct.includes("章節級定位"));
  assert.ok(ct.includes("尚待逐頁核對"));
  // The citation is printed once, in the corpus answer; the precision row
  // adds how far the locator reaches and does not repeat it.
  assert.ok(ct.includes("Chapter 5"), "the citation is missing from the literature region");
  assert.equal(ct.split("Chapter 5").length - 1, 1, "the citation is printed twice");

  const et = textOf(regionsOf(exact.element).lit);
  assert.ok(et.includes("精確定位"));
  // Precision is not review, and the card may not imply it is.
  assert.ok(et.includes("定位精準不等於有人核對過"));
  assert.ok(!/已驗證|已核對|verified by/i.test(et));
});

test("the precision travels as data too, and no identifier reaches the screen", () => {
  const { doc } = stubDom();
  const { element } = analyseInput(doc, "PV = nRT");
  const found = [];
  const walk = (n) => {
    const v = n?.attrs?.["data-locator-precision"] ?? n?.getAttribute?.("data-locator-precision");
    if (v) found.push(v);
    (n?.children || []).forEach(walk);
  };
  walk(element);
  assert.deepEqual(found, ["CHAPTER"]);
  const leaks = [...new Set(textOf(element).match(/\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b/g) || [])];
  assert.deepEqual(leaks, []);
});
