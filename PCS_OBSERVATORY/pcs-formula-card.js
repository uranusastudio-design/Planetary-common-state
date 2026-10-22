/**
 * pcs-formula-card.js — what a reader sees after typing a formula in.
 *
 * The card answers the question Alvin asked — 「對應了什麼?」 — as far as it
 * honestly can today, and says plainly where it stops.
 *
 * It can say: this expression contains an antisymmetric derivative pair and a
 * commutator, and the dictionary has an entry whose required structure is
 * compatible with that.
 *
 * It cannot say: therefore this is Yang–Mills. That sentence needs a named,
 * citable reference, and the reference corpus is ruling 4 — still open. So
 * every correspondence here is reported as STRUCTURE_COMPATIBLE, never as an
 * identity, and the card carries the three boundaries as fields:
 *
 *     STRUCTURAL MATCH ≠ MATHEMATICAL EQUIVALENCE
 *     VISUALIZATION ≠ PROOF
 *     NARROWING ≠ SOLVING
 *
 * The eight columns use the paper research card's own names. A second
 * vocabulary for the same eight questions would be the two-visual-languages
 * mistake with extra steps.
 */

import { EXPRESSION_ORIGIN, STRUCTURE, MALFORMED } from "./pcs-formula-input.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { specimenLink } from "./pcs-specimen-link.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { identify, corpusScope, IDENTIFY, normaliseForComparison } from "./pcs-reference-corpus.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { bilingual, hasWords } from "./pcs-human-words.js?v=closure-walks-offgraph-v45-ff5c8e6c";

/*
 * This line is assembled here, not in the view, so converting the view's
 * rows left it untouched — a joined string is the easiest place for an
 * identifier to survive a rewrite of the screen.
 */
const inWords = (codes) => codes.map((c) => (hasWords(c) ? bilingual(c).zh : c)).join("、");

const freeze = Object.freeze;

export const FORMULA_CARD_SPEC = freeze({
  id: "FORMULA_EXPLORER",
  stage: "FE-02",
  name: "FORMULA_RESEARCH_CARD",
  version: "0.7-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every candidate is a structural compatibility with a reason, and nothing is named as an identity",
  does_not_imply: freeze([
    "a compatible structure is the same object",
    "the dictionary entry is what this formula is about",
    "an empty candidate list means the expression is wrong",
    "opening a specimen shows this formula drawn",
  ]),
});

/** How strong a correspondence is. Only the first is reachable in this phase. */
export const MATCH_STRENGTH = freeze({
  // The entry's required structure is present in the expression. A shape fact.
  STRUCTURE_COMPATIBLE: "STRUCTURE_COMPATIBLE",
  // The expression is a named, cited object and the entry represents it.
  // Needs the reference corpus. Ruling 4.
  ESTABLISHED_REFERENCE: "ESTABLISHED_REFERENCE",
  // PCS's own guess, clearly labelled. Nothing produces this yet either.
  MODEL_INFERENCE: "MODEL_INFERENCE",
});

/**
 * Which dictionary entries need which shapes.
 *
 * Deliberately thin, and deliberately about structure. "A vector field is
 * drawn from a quantity carrying one index over a domain" is a statement
 * about what the entry needs, not a claim that every one-index object is a
 * vector field.
 */
const ENTRY_REQUIREMENTS = freeze([
  freeze({
    primitive: "VECTOR_FIELD",
    needs: freeze([STRUCTURE.INDEXED_SYMBOL]),
    because: "this entry draws a quantity that carries an index over a domain",
  }),
  freeze({
    primitive: "VECTOR",
    needs: freeze([STRUCTURE.INDEXED_SYMBOL]),
    because: "this entry draws a single indexed quantity",
  }),
  freeze({
    primitive: "SURFACE",
    needs: freeze([STRUCTURE.TWO_INDEX_OBJECT]),
    because: "this entry draws an object indexed in two directions",
  }),
  freeze({
    primitive: "TRAJECTORY",
    needs: freeze([STRUCTURE.PARTIAL_DERIVATIVE]),
    because: "this entry draws a quantity that changes with respect to a parameter",
  }),
]);

/**
 * Candidates, as structural compatibilities with their reasons.
 *
 * An empty list is a legitimate answer and says so. It is PCS reporting what
 * it could line up, never a verdict that the expression is unsupported by
 * mathematics or wrong.
 */
export function structuralCandidates(syntax) {
  if (!syntax || syntax.kind !== "EXPRESSION_SYNTAX" || !syntax.parsed) return freeze([]);
  const present = new Set(syntax.structures);
  return freeze(ENTRY_REQUIREMENTS
    .filter((r) => r.needs.every((n) => present.has(n)))
    .map((r) => freeze({
      kind: "STRUCTURAL_CANDIDATE",
      primitive: r.primitive,
      strength: MATCH_STRENGTH.STRUCTURE_COMPATIBLE,
      matchedOn: freeze([...r.needs]),
      because: r.because,
      // Said on every candidate, because this is the sentence the whole
      // feature turns on.
      isMathematicalEquivalence: false,
      isPhysicalIdentity: false,
      citation: null,
      line: `${r.primitive} · structure compatible on ${r.needs.join(", ")} · ${r.because} · compatible is not the same as equal`,
    })));
}

/**
 * The named diagnostic states · A6.
 *
 * Until now the card printed everything it could not establish as plain
 * sentences in one list, and the Explorer put a single NOT ESTABLISHED
 * heading over the lot. Five different facts shared one row, so an empty
 * box and a formula outside the dictionary looked like the same answer — and
 * one of them looked like a failure of PCS's data rather than a reader who
 * had not typed anything yet.
 *
 * Each state now has a name, and the view prints the name.
 *
 * `aboutPcs` says whose limit it is. `inputIsWrong` is false on every one of
 * them, because none of these is a complaint about what the reader typed.
 */
export const DIAGNOSIS = freeze({
  // Nothing was typed. Not an error, and not a signal about any backend.
  EMPTY_INPUT: "EMPTY_INPUT",
  // Something was typed and PCS could not read its structure.
  PARSE_FAILED: "PARSE_FAILED",
  // The structure was read. A positive state, so the row is not only failures.
  STRUCTURE_READ: "STRUCTURE_READ",
  // No dictionary entry is structurally compatible. PCS's mapping ability.
  NO_DICTIONARY_MATCH: "NO_DICTIONARY_MATCH",
  // The reference corpus is not wired to this path, so "is it a known
  // formula?" cannot be answered either way. Distinct from NO_CORPUS_MATCH,
  // which is an answer.
  CORPUS_NOT_CONNECTED: "CORPUS_NOT_CONNECTED",
  // The corpus was consulted and had no entry. Reachable only once the
  // corpus is connected; see the ablation in the tests.
  NO_CORPUS_MATCH: "NO_CORPUS_MATCH",
  // The corpus was consulted and this is one of its entries: a name and a
  // citation, never a verdict that the reader meant that entry.
  CORPUS_MATCH: "CORPUS_MATCH",
  // One written form belongs to more than one entry. PCS does not choose.
  CORPUS_AMBIGUOUS: "CORPUS_AMBIGUOUS",
  // A natural-language conditional question. No symbolic structure to read.
  UNSUPPORTED_RELATION: "UNSUPPORTED_RELATION",
  // The input did not state its conditions, and PCS will not supply them.
  CONDITIONS_NOT_STATED: "CONDITIONS_NOT_STATED",
  // Nothing was sent to the formal verifier. Not a failure of it.
  NOT_FORMALIZED: "NOT_FORMALIZED",
});

/** What the Explorer prints as each state's own label. */
export const DIAGNOSIS_LABEL = freeze({
  [DIAGNOSIS.EMPTY_INPUT]: "NO INPUT",
  [DIAGNOSIS.PARSE_FAILED]: "NOT PARSED",
  [DIAGNOSIS.STRUCTURE_READ]: "STRUCTURE READ",
  [DIAGNOSIS.NO_DICTIONARY_MATCH]: "NO DICTIONARY MATCH",
  [DIAGNOSIS.CORPUS_NOT_CONNECTED]: "CORPUS NOT CONNECTED",
  [DIAGNOSIS.NO_CORPUS_MATCH]: "NO CORPUS MATCH",
  [DIAGNOSIS.CORPUS_MATCH]: "CORPUS MATCH",
  [DIAGNOSIS.CORPUS_AMBIGUOUS]: "CORPUS AMBIGUOUS",
  [DIAGNOSIS.UNSUPPORTED_RELATION]: "UNSUPPORTED RELATION",
  [DIAGNOSIS.CONDITIONS_NOT_STATED]: "CONDITIONS NOT STATED",
  [DIAGNOSIS.NOT_FORMALIZED]: "NOT FORMALIZED",
});

const diagnosis = (code, line, { aboutPcs = true } = {}) => freeze({
  kind: "FORMULA_DIAGNOSIS",
  code,
  label: DIAGNOSIS_LABEL[code],
  line,
  aboutPcs,
  // None of these states is a complaint about the reader's input.
  inputIsWrong: false,
});

/**
 * The card. Eight columns, the paper card's own names.
 */
export function formulaResearchCard({ expression = null, syntax = null, candidates = null } = {}) {
  if (!expression || expression.kind !== "USER_EXPRESSION") {
    throw new TypeError("a formula card needs the expression as it was typed");
  }
  const s = syntax && syntax.kind === "EXPRESSION_SYNTAX" ? syntax : null;
  const cands = candidates ?? structuralCandidates(s);

  /*
   * What PCS could and could not establish, each under its own name.
   *
   * The sentences are unchanged — they were already careful about whose
   * limit each one is. What changed is that they no longer share a heading,
   * so a reader can tell an empty box from a formula the dictionary does not
   * cover.
   */
  const diagnostics = [];
  /*
   * Which state an unparsed input lands in comes from the parser's own
   * reason, not from guessing at the prose. A sentence with no relation in
   * it is not a malformed formula — it is a kind of question B0 does not
   * support, and saying "NOT PARSED" would blame the reader's typing for
   * PCS's own limit.
   */
  const UNPARSED_STATE = freeze({
    [MALFORMED.EMPTY]: DIAGNOSIS.EMPTY_INPUT,
    [MALFORMED.NO_RELATION]: DIAGNOSIS.UNSUPPORTED_RELATION,
    [MALFORMED.UNBALANCED_DELIMITERS]: DIAGNOSIS.PARSE_FAILED,
    [MALFORMED.MULTIPLE_RELATIONS]: DIAGNOSIS.PARSE_FAILED,
  });

  const emptyInput = !expression.raw || expression.raw.trim() === "";
  if (!s || !s.parsed) {
    const code = emptyInput
      ? DIAGNOSIS.EMPTY_INPUT
      : (UNPARSED_STATE[s?.malformed] ?? DIAGNOSIS.PARSE_FAILED);
    diagnostics.push(diagnosis(
      code,
      `PCS 讀不出這個輸入的結構 · ${s?.malformedDetail ?? "沒有輸入"}`,
    ));
  } else {
    diagnostics.push(diagnosis(DIAGNOSIS.STRUCTURE_READ,
      `PCS 讀出了 ${s.structures.length} 個結構 · ${inWords(s.structures)}`));
    if (s.structures.includes(STRUCTURE.CONDITIONAL_QUESTION)) {
      diagnostics.push(diagnosis(DIAGNOSIS.UNSUPPORTED_RELATION,
        "這是一個自然語言的條件問題,沒有可解析的符號結構"));
    }
    if (cands.length === 0) {
      diagnostics.push(diagnosis(DIAGNOSIS.NO_DICTIONARY_MATCH,
        "字典裡沒有結構相容的條目 · 這是 PCS 目前的對應能力,不是這個式子有問題"));
    }
    if (s.statedConditions.length === 0 && s.parsed) {
      diagnostics.push(diagnosis(DIAGNOSIS.CONDITIONS_NOT_STATED,
        "輸入沒有寫出適用條件 · PCS 不會替它補"));
    }
  }

  /*
   * The corpus lookup, which used to be absent.
   *
   * Alvin found F = ma reported as unknown and asked whether the formula
   * database was connected. It was not — the thirteen entries existed and
   * nothing imported them, so a reader got "PCS cannot yet check" for one of
   * the most basic formulas there is. Waiting for his deletion pass before
   * wiring it was my own misjudgement: deleting an entry removes a row, it
   * was never a precondition for looking anything up.
   *
   * Per GPT's Axis A ruling this result is NOT a match strength and never
   * enters `candidates`. A canonical-form match is the method and the
   * evidence — a name and a citation — and whether the reader meant that
   * entry stays open.
   */
  /*
   * Nothing is looked up when nothing was typed. An empty box reporting
   * "the corpus has no entry" would answer a question nobody asked, and the
   * EMPTY_INPUT row above already says what happened.
   */
  const found = emptyInput
    ? freeze({ result: "NOT_LOOKED_UP", entries: freeze([]) })
    : identify(expression);
  if (found.result === IDENTIFY.CANONICAL_FORM_MATCH) {
    const hit = found.entries[0];
    diagnostics.push(diagnosis(DIAGNOSIS.CORPUS_MATCH,
      `${hit.canonicalName} · ${hit.citation.line}`, { aboutPcs: false }));
  } else if (found.result === IDENTIFY.AMBIGUOUS_CANONICAL_FORM) {
    diagnostics.push(diagnosis(DIAGNOSIS.CORPUS_AMBIGUOUS,
      found.entries.map((e) => e.canonicalName).join(" · ")));
  } else if (found.result === IDENTIFY.CORPUS_LIMIT) {
    diagnostics.push(diagnosis(DIAGNOSIS.NO_CORPUS_MATCH, corpusScope().line));
  }
  diagnostics.push(diagnosis(DIAGNOSIS.NOT_FORMALIZED,
    "沒有送去形式驗證 · Lean 的驗證器存在,但這條路還沒有接上去"));

  // The original list, derived, so everything that read it still works.
  const unresolved = diagnostics
    .filter((d) => d.code !== DIAGNOSIS.STRUCTURE_READ)
    .filter((d) => d.code !== DIAGNOSIS.CORPUS_NOT_CONNECTED && d.code !== DIAGNOSIS.NOT_FORMALIZED)
    .map((d) => d.line);

  const specimens = cands
    .map((c) => ({ primitive: c.primitive, link: specimenLink({ primitive: c.primitive }) }))
    .filter((x) => x.link.available);

  return freeze({
    kind: "FORMULA_RESEARCH_CARD",
    stage: "FE-02",

    // The eight columns.
    question: s?.structures.includes(STRUCTURE.CONDITIONAL_QUESTION) ? expression.raw : null,
    // There is no paper. null, and a reader is told why rather than shown a blank.
    sourceReference: null,
    sourceReferenceNote: "這條路沒有來源文件 —— 公式是使用者自己輸入的",
    expression: expression.raw,
    statedConditions: freeze(s ? [...s.statedConditions] : []),
    candidateEntryIds: freeze(cands.map((c) => c.primitive)),
    visualizationParameters: freeze([]),
    missingOrUnresolved: freeze(unresolved),
    // A6 · the same facts, each under its own name.
    diagnostics: freeze(diagnostics),

    /*
     * The corpus result in its own field: Axis A's evidence columns, not a
     * verdict. The method that found it, what it matched, and the sentences
     * that keep it from reading as more than it is.
     */
    corpus: freeze({
      result: found.result,
      matchedEntryIds: freeze(found.entries.map((e) => e.id)),
      canonicalCollision: found.result === IDENTIFY.AMBIGUOUS_CANONICAL_FORM,
      normalizationMethod: "case folded, LaTeX spellings unified, whitespace removed",
      normalisedForm: typeof expression.raw === "string" ? normaliseForComparison(expression.raw) : null,
      corpusCoverage: corpusScope().line,
      entries: freeze(found.entries.map((e) => freeze({
        id: e.id,
        canonicalName: e.canonicalName,
        citation: e.citation.line,
        /*
         * The citation was flattened to its one-line form here, which is
         * why the screen could not tell an exact locator from a chapter:
         * the distinction existed in the corpus and died at this boundary.
         * A projection that drops a field silently is the same class of bug
         * as a joined string that keeps an identifier.
         */
        locatorPrecision: e.citation.precision,
        verifiedByHuman: e.verifiedByHuman,
        // The three questions, carried so the card can say which are open
        // rather than implying they are closed.
        sourceIndependence: e.sourceIndependence,
        statementMatch: e.statementMatch,
        humanReview: e.humanReview,
        whatItDoesNotSay: e.whatItDoesNotSay,
      }))),
      meaningDerived: false,
      isMathematicalEquivalence: false,
      statesWhatTheUserMeant: false,
    }),
    evidenceClassification: EXPRESSION_ORIGIN.USER_PROVIDED_EXPRESSION,

    // Everything the candidates are, with their reasons, for a reader who
    // wants to check rather than take the list on trust.
    candidates: freeze(cands),
    structures: freeze(s ? [...s.structures] : []),

    // Phase A's line, reused exactly. No new logic, no values carried.
    specimenLinks: freeze(specimens.map((x) => freeze({
      primitive: x.primitive, href: x.link.href, label: x.link.label, note: x.link.note,
    }))),

    // The three boundaries, as fields.
    structuralMatchIsNotEquivalence: true,
    visualizationIsNotProof: true,
    narrowingIsNotSolving: true,

    // And the identities this card never takes.
    isSourceEvidence: false,
    isVerifiedObservation: false,
    isProof: false,
    solvesAnything: false,

    line: `${cands.length} structurally compatible entry(ies) · ${unresolved.length} thing(s) unresolved`
      + " · 相容不等於相同,圖不等於證明",
  });
}

/**
 * Two expressions side by side.
 *
 * The brief asks for the difference to be explained rather than the keywords
 * matched, and the two field-strength examples are the exam: one commutator
 * apart. This says which structures differ. It does not say what the
 * difference means — that is the same citation this phase cannot make.
 */
export function compareExpressions(a, b) {
  const A = new Set(a?.structures ?? []);
  const B = new Set(b?.structures ?? []);
  const onlyA = [...A].filter((x) => !B.has(x));
  const onlyB = [...B].filter((x) => !A.has(x));
  return freeze({
    kind: "EXPRESSION_COMPARISON",
    shared: freeze([...A].filter((x) => B.has(x))),
    onlyInFirst: freeze(onlyA),
    onlyInSecond: freeze(onlyB),
    identical: onlyA.length === 0 && onlyB.length === 0,
    // The two sentences this comparison is and is not.
    isStructuralDifference: true,
    explainsWhatTheDifferenceMeans: false,
    line: onlyA.length === 0 && onlyB.length === 0
      ? "the same structures are present in both · that is not a proof that they are the same object"
      : `差在 ${[...onlyA.map((x) => `只有前者:${x}`), ...onlyB.map((x) => `只有後者:${x}`)].join(" · ")}`
        + " · 這是結構差異,這一層不說它代表什麼",
  });
}
