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

import { EXPRESSION_ORIGIN, STRUCTURE } from "./pcs-formula-input.js?v=pa-09e-sweep-v21-d2fb9f22";
import { specimenLink } from "./pcs-specimen-link.js?v=pa-09e-sweep-v21-d2fb9f22";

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
 * The card. Eight columns, the paper card's own names.
 */
export function formulaResearchCard({ expression = null, syntax = null, candidates = null } = {}) {
  if (!expression || expression.kind !== "USER_EXPRESSION") {
    throw new TypeError("a formula card needs the expression as it was typed");
  }
  const s = syntax && syntax.kind === "EXPRESSION_SYNTAX" ? syntax : null;
  const cands = candidates ?? structuralCandidates(s);

  // What PCS could not establish. These are observations about PCS's reading,
  // never instructions to the user and never values PCS will supply.
  const unresolved = [];
  if (!s || !s.parsed) unresolved.push(`PCS 讀不出這個輸入的結構 · ${s?.malformedDetail ?? "沒有輸入"}`);
  else {
    if (s.structures.includes(STRUCTURE.CONDITIONAL_QUESTION)) {
      unresolved.push("這是一個自然語言的條件問題,沒有可解析的符號結構");
    }
    if (cands.length === 0) {
      unresolved.push("字典裡沒有結構相容的條目 · 這是 PCS 目前的對應能力,不是這個式子有問題");
    }
    if (s.statedConditions.length === 0 && s.parsed) {
      unresolved.push("輸入沒有寫出適用條件 · PCS 不會替它補");
    }
  }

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
