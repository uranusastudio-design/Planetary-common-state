/**
 * PA-04 · Claim extraction.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * The stage's closure condition is that every source claim has source
 * evidence and its qualifying conditions. Both halves do work. A sentence
 * nobody can take back to the paper is not a claim about the paper, and a
 * claim stripped of the conditions it was made under is a different claim:
 * "the flow is laminar" and "the flow is laminar for Re < 2000" are not the
 * same statement, and the first one is not in the paper.
 *
 * The sentence the spec singles out:
 *
 *     不能把「作者介紹一個理論」當成「作者證明該理論」
 *
 * A paper describing someone else's model, stating a hypothesis it will test,
 * or naming an open question, is doing none of them the service of asserting
 * them. Eight kinds are kept apart here and the default is UNDETERMINED,
 * because a kind nobody established is not an assertion by elimination.
 *
 * And the one that keeps PCS out of the paper:
 *
 *     AI 補充推導 ⇏ 作者主張   (D09)
 *
 * A record's `origin` is SOURCE_EVIDENCE, MODEL_INFERENCE or
 * PCS_REPRESENTATION. These are identities, not confidence levels, so there is
 * no path that upgrades one into another — `asSourceClaim` throws rather than
 * converting.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PA_STATUS };

export const PAPER_CLAIMS_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-04",
  name: "CLAIM_EXTRACTION",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every source claim has source evidence and its qualifying conditions",
  does_not_imply: Object.freeze([
    "the claim is true",
    "the claim was proved",
    "describing a theory is asserting it",
    "a claim without its conditions is the same claim",
  ]),
});

/**
 * Whose statement, and of what kind.
 *
 * Eight, as the spec lists them, plus the undetermined that every one of them
 * starts as.
 */
export const CLAIM_TYPE = Object.freeze({
  AUTHORS_ASSERTION: "AUTHORS_ASSERTION",
  CITED_VIEW: "CITED_VIEW",
  HYPOTHESIS: "HYPOTHESIS",
  DEFINITION: "DEFINITION",
  OBSERVATION: "OBSERVATION",
  MODEL_PREDICTION: "MODEL_PREDICTION",
  CONDITIONAL: "CONDITIONAL",
  OPEN_QUESTION: "OPEN_QUESTION",
  UNDETERMINED: "UNDETERMINED",
});

/** The three identities from A3. Not three confidence levels. */
export const ORIGIN = Object.freeze({
  SOURCE_EVIDENCE: "SOURCE_EVIDENCE",
  MODEL_INFERENCE: "MODEL_INFERENCE",
  PCS_REPRESENTATION: "PCS_REPRESENTATION",
});

/**
 * The kinds that are *not* the authors asserting something.
 *
 * Named as a set so that a reader of the code can see the distinction the
 * spec is protecting, rather than inferring it from eight scattered branches.
 */
export const NOT_AN_ASSERTION = Object.freeze([
  CLAIM_TYPE.CITED_VIEW, CLAIM_TYPE.HYPOTHESIS, CLAIM_TYPE.OPEN_QUESTION,
  CLAIM_TYPE.UNDETERMINED,
]);

/** What limits a statement. A claim without them is a different claim. */
export const QUALIFIER_KIND = Object.freeze({
  REGIME: "REGIME",
  ASSUMPTION: "ASSUMPTION",
  APPROXIMATION: "APPROXIMATION",
  SCOPE: "SCOPE",
  UNCERTAINTY: "UNCERTAINTY",
});

const freeze = (o) => Object.freeze(o);

export function qualifier({ kind = QUALIFIER_KIND.SCOPE, text = null, spanId = null } = {}) {
  return freeze({
    kind: "CLAIM_QUALIFIER",
    qualifierKind: kind,
    text: typeof text === "string" ? text : null,
    // A condition PCS cannot point at is a condition PCS is supplying.
    spanId,
    stated: Boolean(spanId) && typeof text === "string" && text !== "",
  });
}

/**
 * A candidate sentence. Not yet a claim.
 *
 * "沒有證據的候選句不能升格為來源主張" — so a candidate is a separate thing
 * with its own kind, and the only way out of it is `claimRecord`, which
 * refuses without evidence.
 */
export function candidate({ text = null, spanIds = [], suggestedType = CLAIM_TYPE.UNDETERMINED, by = null } = {}) {
  const spans = Array.isArray(spanIds) ? spanIds.filter(Boolean) : [];
  return freeze({
    kind: "CLAIM_CANDIDATE",
    text: typeof text === "string" ? text : null,
    spanIds: freeze(spans),
    suggestedType,
    // Who proposed it. A model's suggestion is a model's suggestion however
    // good it reads.
    by,
    isClaim: false,
    promotable: spans.length > 0,
  });
}

/**
 * A claim, with its evidence and its conditions.
 *
 * Refuses rather than returns a degraded record, because a claim record that
 * exists without evidence is the thing the whole stage is built to prevent.
 */
/**
 * W04 · what a claim must not lose on the way out of the page.
 *
 * "We do not establish continuity" and "continuity is established" differ by
 * one word, and an extractor that keeps the content words and drops the
 * function words turns the first into the second. The same goes for "may",
 * "appears to", "under the assumption that", and for whose sentence it is.
 *
 *     THE POLARITY, THE MODALITY AND THE CONDITION ARE PART OF THE CLAIM
 *
 * These are not derived from the text. They are read from it and recorded,
 * and where the recorded polarity contradicts what is plainly in the text,
 * the claim is refused rather than filed.
 */
export const POLARITY = Object.freeze({
  AFFIRMED: "AFFIRMED",
  NEGATED: "NEGATED",
  UNDETERMINED: "UNDETERMINED",
});

export const MODALITY = Object.freeze({
  // "we show", "it follows that"
  ASSERTED: "ASSERTED",
  // "may", "might", "is likely to", "suggests"
  HEDGED: "HEDGED",
  // "if … then", "under the assumption that"
  CONDITIONAL: "CONDITIONAL",
  // "we conjecture", "we expect"
  CONJECTURED: "CONJECTURED",
  UNDETERMINED: "UNDETERMINED",
});

// Plain negation in the text. Deliberately shallow: it exists to catch a
// recorded AFFIRMED sitting on a sentence that visibly says otherwise, not to
// decide polarity on its own — which is why a hit refuses rather than flips.
const NEGATION = /\b(not|never|neither|nor|cannot|can't|doesn't|does not|do not|don't|fails? to|failed to|without|no longer|unable to)\b/i;

export function claimRecord({
  documentId = null, text = null, spanIds = [], type = CLAIM_TYPE.UNDETERMINED,
  qualifiers = [], origin = ORIGIN.SOURCE_EVIDENCE, by = null, note = null,
  polarity = POLARITY.UNDETERMINED, modality = MODALITY.UNDETERMINED,
  attributedTo = null,
} = {}) {
  const spans = Array.isArray(spanIds) ? spanIds.filter(Boolean) : [];
  if (origin === ORIGIN.SOURCE_EVIDENCE && spans.length === 0) {
    return freeze({
      kind: "CLAIM_REFUSED",
      paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED,
      reason: "NO_SOURCE_EVIDENCE",
      line: "a sentence with no span is not a claim about this paper · NO SOURCE EVIDENCE ⇒ NO SOURCE CLAIM",
    });
  }
  if (typeof text !== "string" || text === "") {
    return freeze({
      kind: "CLAIM_REFUSED",
      paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED,
      reason: "NO_TEXT",
      line: "a claim with no text is nothing to check",
    });
  }
  // W04. The text plainly negates and the record says it is affirmed. That is
  // not a claim with a wrong field, it is the opposite claim, so it does not
  // get filed with a note attached.
  if (polarity === POLARITY.AFFIRMED && NEGATION.test(text)) {
    return freeze({
      kind: "CLAIM_REFUSED",
      paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED,
      reason: "POLARITY_CONTRADICTS_TEXT",
      negationFound: text.match(NEGATION)[0],
      line: `the text says "${text.match(NEGATION)[0]}" and the record says AFFIRMED · `
        + "a negated sentence recorded as an affirmation is the opposite claim, not a claim with a wrong field",
    });
  }
  // A cited view whose source is not named is a sentence with no owner, and
  // the commonest way one becomes the authors' own.
  if (type === CLAIM_TYPE.CITED_VIEW && !attributedTo) {
    return freeze({
      kind: "CLAIM_REFUSED",
      paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED,
      reason: "CITED_VIEW_WITHOUT_ATTRIBUTION",
      line: "a cited view with nobody cited becomes the authors' own on the next read · name whose view it is",
    });
  }
  const quals = (Array.isArray(qualifiers) ? qualifiers : [])
    .map((q) => (q && q.kind === "CLAIM_QUALIFIER" ? q : qualifier(q)));
  const unstated = quals.filter((q) => !q.stated);
  return freeze({
    kind: "CLAIM_RECORD",
    id: `${documentId ?? "doc"}#claim:${spans.join(",")}:${type}`,
    documentId,
    text,
    spanIds: freeze(spans),
    claimType: type,
    // W04: carried, never inferred downstream from the text again.
    polarity,
    modality,
    attributedTo: type === CLAIM_TYPE.CITED_VIEW ? attributedTo : (attributedTo ?? null),
    polarityStated: polarity !== POLARITY.UNDETERMINED,
    modalityStated: modality !== MODALITY.UNDETERMINED,
    qualifiers: freeze(quals),
    // Stated plainly, because an unqualified reading is the most common way a
    // true sentence becomes a false one.
    qualifiersStated: quals.length > 0 && unstated.length === 0,
    unsupportedQualifiers: freeze(unstated.map((q) => q.text)),
    origin,
    by,
    // The distinction the spec singles out.
    isAuthorsAssertion: type === CLAIM_TYPE.AUTHORS_ASSERTION,
    describedNotAsserted: NOT_AN_ASSERTION.includes(type),
    // The four things a claim record is not.
    proved: false,
    verified: false,
    admitted: false,
    drawable: false,
    note,
  });
}

/**
 * Promote a candidate, or say why not.
 */
export function promote(cand, { documentId = null, type = null, qualifiers = [], origin = ORIGIN.SOURCE_EVIDENCE } = {}) {
  if (!cand || cand.kind !== "CLAIM_CANDIDATE") {
    return freeze({ kind: "CLAIM_REFUSED", paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED, reason: "NOT_A_CANDIDATE", line: "there is nothing to promote" });
  }
  return claimRecord({
    documentId, text: cand.text, spanIds: cand.spanIds,
    type: type ?? cand.suggestedType, qualifiers, origin, by: cand.by,
  });
}

/**
 * D09, enforced rather than described.
 *
 * A model's inference is a model's inference. There is no argument, no
 * threshold and no flag that turns it into something the authors said.
 */
/**
 * CR-02 of the cross-review. There are two operations here and they were
 * sharing one name, which made the prohibition read as a ban on something PCS
 * does all day:
 *
 *   createSourceClaim      allowed    — build a SOURCE_EVIDENCE claim from
 *                                       spans in the document
 *   relabelAsSourceClaim   forbidden  — take a record PCS produced and call
 *                                       it something the authors wrote
 *
 * The first reads the paper. The second changes an origin, which is the one
 * thing no amount of confidence licenses. Same words, opposite directions.
 */
export function createSourceClaim({
  documentId = null, text = null, spanIds = [], type = CLAIM_TYPE.UNDETERMINED,
  qualifiers = [], note = null,
} = {}) {
  // The allowed path, and it is allowed only because the origin is not being
  // changed: it is SOURCE_EVIDENCE from the start, and claimRecord still
  // refuses it without spans.
  return claimRecord({
    documentId, text, spanIds, type, qualifiers, note,
    origin: ORIGIN.SOURCE_EVIDENCE, by: null,
  });
}

/**
 * The forbidden path, refused by name.
 */
export function relabelAsSourceClaim(record) {
  const origin = record && record.origin;
  throw new TypeError(
    `${origin ?? "this record"} cannot be relabelled as a source claim · `
    + "a derivation PCS supplied is not a sentence the authors wrote · "
    + "keep it as MODEL_INFERENCE and say whose it is · "
    + "to record something the paper does say, read it from the page with createSourceClaim",
  );
}

/** The original name, kept pointing at the forbidden one. */
export const asSourceClaim = relabelAsSourceClaim;

/**
 * Does a claim say what it would take to check it?
 *
 * The spec's closure condition is evidence *and* conditions, so a claim with
 * neither qualifier nor a statement that it has none is incomplete — and the
 * difference between "no conditions were stated" and "the authors said it
 * holds unconditionally" is kept, because they are different papers.
 */
export function claimCompleteness(record) {
  if (!record || record.kind !== "CLAIM_RECORD") {
    return freeze({ kind: "CLAIM_COMPLETENESS", complete: false, paStatus: PA_STATUS.PA_CLAIM_UNRESOLVED, line: "there is no claim here" });
  }
  const hasEvidence = record.spanIds.length > 0 || record.origin !== ORIGIN.SOURCE_EVIDENCE;
  const q = record.qualifiers.length;
  return freeze({
    kind: "CLAIM_COMPLETENESS",
    hasEvidence,
    qualifierCount: q,
    unconditionalStated: false,
    complete: hasEvidence && (q > 0 || record.note === "NO_CONDITIONS_STATED"),
    paStatus: hasEvidence ? null : PA_STATUS.PA_CLAIM_UNRESOLVED,
    line: !hasEvidence
      ? "no evidence · this is not a claim about the source"
      : q > 0
        ? `${q} qualifying condition(s) recorded with the claim`
        : "no qualifying condition was recorded · that is not the same as the authors saying it holds unconditionally",
  });
}

/** PA-04's output. */
export function extractClaims({ documentId = null, claims = [], candidates = [] } = {}) {
  const kept = (Array.isArray(claims) ? claims : []).filter((c) => c && c.kind === "CLAIM_RECORD");
  const refused = (Array.isArray(claims) ? claims : []).filter((c) => c && c.kind === "CLAIM_REFUSED");
  const pending = (Array.isArray(candidates) ? candidates : []).filter((c) => c && c.kind === "CLAIM_CANDIDATE");
  const withoutEvidence = kept.filter((c) => c.origin === ORIGIN.SOURCE_EVIDENCE && c.spanIds.length === 0);
  return freeze({
    kind: "CLAIMS_RECORD",
    stage: "PA-04",
    documentId,
    claims: freeze(kept),
    refused: freeze(refused),
    candidates: freeze(pending),
    counts: freeze({
      claims: kept.length,
      assertions: kept.filter((c) => c.isAuthorsAssertion).length,
      describedNotAsserted: kept.filter((c) => c.describedNotAsserted).length,
      modelInference: kept.filter((c) => c.origin === ORIGIN.MODEL_INFERENCE).length,
      withoutQualifiers: kept.filter((c) => c.qualifiers.length === 0).length,
      refused: refused.length,
      pending: pending.length,
    }),
    closureMet: withoutEvidence.length === 0,
    closureReason: withoutEvidence.length === 0
      ? "every source claim carries at least one span"
      : `${withoutEvidence.length} claim(s) are attributed to the source with no span`,
    line: "what the paper says has been separated from what it describes · whether any of it is true is not decided here",
  });
}
