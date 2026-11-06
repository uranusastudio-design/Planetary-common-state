/**
 * PA-04 · Claim extraction.
 *
 * Two sentences from the spec do most of the work here, and each gets a
 * witness that fires and one that does not:
 *
 *     不能把「作者介紹一個理論」當成「作者證明該理論」
 *     AI 補充推導 ⇏ 作者主張
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_CLAIMS_SPEC, CLAIM_TYPE, ORIGIN, POLARITY, MODALITY, NOT_AN_ASSERTION, QUALIFIER_KIND, PA_STATUS,
  qualifier, candidate, claimRecord, promote, asSourceClaim, createSourceClaim, relabelAsSourceClaim,
  claimCompleteness, extractClaims,
} from "./pcs-paper-claims.js";

const span = (n) => `doc@v1#p${n}:TEXT_LAYER_RANGE:{"from":0,"to":10}`;

// ---------------------------------------------------------------------------
// 1 · Describing a theory is not asserting it
// ---------------------------------------------------------------------------

test("a theory the paper describes is not a theory the paper asserts", () => {
  const cited = claimRecord({
    documentId: "d", text: "Kolmogorov proposed that the spectrum scales as k^(-5/3).",
    spanIds: [span(2)], type: CLAIM_TYPE.CITED_VIEW, attributedTo: "Kolmogorov (1941)",
    qualifiers: [qualifier({ kind: QUALIFIER_KIND.SCOPE, text: "in the inertial range", spanId: span(2) })],
  });
  assert.equal(cited.isAuthorsAssertion, false);
  assert.equal(cited.describedNotAsserted, true);
  assert.equal(cited.proved, false);

  // The same shape for the three other kinds that are not assertions.
  for (const t of [CLAIM_TYPE.HYPOTHESIS, CLAIM_TYPE.OPEN_QUESTION, CLAIM_TYPE.UNDETERMINED]) {
    const c = claimRecord({ documentId: "d", text: "x", spanIds: [span(3)], type: t });
    assert.equal(c.isAuthorsAssertion, false, `${t} is not an assertion`);
    assert.equal(c.describedNotAsserted, true);
    assert.ok(NOT_AN_ASSERTION.includes(t));
  }

  // Does not fire: the authors asserting something is recorded as that, and
  // still is not proved by being asserted.
  const theirs = claimRecord({
    documentId: "d", text: "We show that the spectrum scales as k^(-5/3).",
    spanIds: [span(5)], type: CLAIM_TYPE.AUTHORS_ASSERTION,
  });
  assert.equal(theirs.isAuthorsAssertion, true);
  assert.equal(theirs.describedNotAsserted, false);
  assert.equal(theirs.proved, false, "asserted is not proved");
  assert.equal(theirs.verified, false);
});

test("a kind nobody established is undetermined, not an assertion by elimination", () => {
  const c = claimRecord({ documentId: "d", text: "The field is smooth.", spanIds: [span(4)] });
  assert.equal(c.claimType, CLAIM_TYPE.UNDETERMINED);
  assert.equal(c.isAuthorsAssertion, false);
  assert.equal(c.describedNotAsserted, true);
});

// ---------------------------------------------------------------------------
// 2 · No evidence, no claim
// ---------------------------------------------------------------------------

test("a sentence with no span is refused, not recorded weakly", () => {
  const refused = claimRecord({ documentId: "d", text: "The flow is laminar.", spanIds: [], type: CLAIM_TYPE.AUTHORS_ASSERTION });
  assert.equal(refused.kind, "CLAIM_REFUSED");
  assert.equal(refused.reason, "NO_SOURCE_EVIDENCE");
  assert.equal(refused.paStatus, PA_STATUS.PA_CLAIM_UNRESOLVED);
  assert.match(refused.line, /NO SOURCE EVIDENCE ⇒ NO SOURCE CLAIM/);

  // Does not fire: one span is enough to be a claim about the paper.
  const ok = claimRecord({ documentId: "d", text: "The flow is laminar.", spanIds: [span(6)], type: CLAIM_TYPE.AUTHORS_ASSERTION });
  assert.equal(ok.kind, "CLAIM_RECORD");

  // And a candidate knows whether it could ever be promoted.
  const bare = candidate({ text: "The flow is laminar." });
  assert.equal(bare.promotable, false);
  assert.equal(bare.isClaim, false);
  assert.equal(promote(bare, { documentId: "d" }).kind, "CLAIM_REFUSED");

  const anchored = candidate({ text: "The flow is laminar.", spanIds: [span(6)] });
  assert.equal(anchored.promotable, true);
  assert.equal(promote(anchored, { documentId: "d", type: CLAIM_TYPE.AUTHORS_ASSERTION }).kind, "CLAIM_RECORD");
});

// ---------------------------------------------------------------------------
// 3 · A claim without its conditions is a different claim
// ---------------------------------------------------------------------------

test("the conditions travel with the claim, and an unstated one is marked", () => {
  const withCond = claimRecord({
    documentId: "d", text: "The flow is laminar.", spanIds: [span(7)],
    type: CLAIM_TYPE.AUTHORS_ASSERTION,
    qualifiers: [qualifier({ kind: QUALIFIER_KIND.REGIME, text: "for Re < 2000", spanId: span(7) })],
  });
  assert.equal(withCond.qualifiersStated, true);
  assert.equal(withCond.qualifiers[0].qualifierKind, QUALIFIER_KIND.REGIME);
  assert.deepEqual([...withCond.unsupportedQualifiers], []);

  // Fires: a condition PCS supplied, with nothing to point at, is marked as
  // not stated rather than quietly joining the claim.
  const supplied = claimRecord({
    documentId: "d", text: "The flow is laminar.", spanIds: [span(7)],
    type: CLAIM_TYPE.AUTHORS_ASSERTION,
    qualifiers: [qualifier({ kind: QUALIFIER_KIND.ASSUMPTION, text: "assuming incompressibility" })],
  });
  assert.equal(supplied.qualifiersStated, false);
  assert.deepEqual([...supplied.unsupportedQualifiers], ["assuming incompressibility"]);
});

test("no condition recorded is not the authors saying it holds unconditionally", () => {
  const bare = claimRecord({ documentId: "d", text: "The flow is laminar.", spanIds: [span(8)], type: CLAIM_TYPE.AUTHORS_ASSERTION });
  const c = claimCompleteness(bare);
  assert.equal(c.hasEvidence, true);
  assert.equal(c.qualifierCount, 0);
  assert.equal(c.unconditionalStated, false);
  assert.equal(c.complete, false);
  assert.match(c.line, /not the same as the authors saying it holds unconditionally/);

  // Does not fire: a claim the paper states without conditions, marked as
  // such, is complete.
  const stated = claimRecord({
    documentId: "d", text: "Mass is conserved.", spanIds: [span(9)],
    type: CLAIM_TYPE.AUTHORS_ASSERTION, note: "NO_CONDITIONS_STATED",
  });
  assert.equal(claimCompleteness(stated).complete, true);
  assert.equal(claimCompleteness(null).complete, false);
});

// ---------------------------------------------------------------------------
// 4 · D09 · a model's derivation is never the authors' sentence
// ---------------------------------------------------------------------------

test("a model inference keeps its own identity and cannot be restated as the source's", () => {
  const inferred = claimRecord({
    documentId: "d", text: "It follows that the spectrum must steepen.",
    spanIds: [], origin: ORIGIN.MODEL_INFERENCE, by: "pcs-analysis",
    type: CLAIM_TYPE.MODEL_PREDICTION,
  });
  // It is allowed to exist with no span — it is not claiming to be in the
  // paper. That is the whole point of the separate identity.
  assert.equal(inferred.kind, "CLAIM_RECORD");
  assert.equal(inferred.origin, ORIGIN.MODEL_INFERENCE);
  assert.equal(inferred.isAuthorsAssertion, false);
  assert.equal(inferred.by, "pcs-analysis");

  assert.throws(() => asSourceClaim(inferred), /cannot be relabelled as a source claim/);
  assert.throws(() => asSourceClaim(inferred), /not a sentence the authors wrote/);

  // Does not fire: a source claim does not need converting, and the three
  // origins are identities rather than a scale.
  assert.equal(Object.keys(ORIGIN).length, 3);
  assert.throws(() => asSourceClaim({ origin: ORIGIN.SOURCE_EVIDENCE }), /cannot be relabelled/);
});

// ---------------------------------------------------------------------------
// 5 · The stage as a whole
// ---------------------------------------------------------------------------

test("the stage closes on every source claim having a span, and counts what it separated", () => {
  const r = extractClaims({
    documentId: "d",
    claims: [
      claimRecord({ documentId: "d", text: "We show A.", spanIds: [span(1)], type: CLAIM_TYPE.AUTHORS_ASSERTION }),
      claimRecord({ documentId: "d", text: "Smith proposed B.", spanIds: [span(2)], type: CLAIM_TYPE.CITED_VIEW, attributedTo: "Smith [12]" }),
      claimRecord({ documentId: "d", text: "We hypothesise C.", spanIds: [span(3)], type: CLAIM_TYPE.HYPOTHESIS }),
      claimRecord({ documentId: "d", text: "D follows.", spanIds: [], origin: ORIGIN.MODEL_INFERENCE, type: CLAIM_TYPE.MODEL_PREDICTION }),
      claimRecord({ documentId: "d", text: "E.", spanIds: [], type: CLAIM_TYPE.AUTHORS_ASSERTION }),
    ],
    candidates: [candidate({ text: "F?", spanIds: [] })],
  });
  assert.equal(r.counts.claims, 4, "the one with no span and no other origin was refused");
  assert.equal(r.counts.refused, 1);
  assert.equal(r.counts.assertions, 1);
  assert.equal(r.counts.describedNotAsserted, 2);
  assert.equal(r.counts.modelInference, 1);
  assert.equal(r.counts.pending, 1);
  assert.equal(r.closureMet, true);
  assert.match(r.line, /whether any of it is true is not decided here/);
});

test("the spec is PROPOSED, and a claim is never drawable from here", () => {
  assert.equal(PAPER_CLAIMS_SPEC.frozen_on, null);
  assert.ok(PAPER_CLAIMS_SPEC.does_not_imply.includes("describing a theory is asserting it"));
  const c = claimRecord({ documentId: "d", text: "x", spanIds: [span(1)], type: CLAIM_TYPE.OBSERVATION });
  assert.equal(c.admitted, false);
  assert.equal(c.drawable, false);
  assert.equal(c.verified, false);
});

// ---------------------------------------------------------------------------
// CR-02 · two operations, two names
// ---------------------------------------------------------------------------

test("reading a claim off the page is allowed; relabelling one into it is not", () => {
  // Does not fire: this is the legitimate direction. The origin was never
  // anything else, and the spans are real.
  const read = createSourceClaim({
    documentId: "d", text: "the flow is incompressible", spanIds: ["s:p2:4"],
    type: CLAIM_TYPE.AUTHORS_ASSERTION,
    qualifiers: [{ text: "for Re < 2000", stated: true, spanId: "s:p2:4" }],
  });
  assert.equal(read.kind, "CLAIM_RECORD");
  assert.equal(read.origin, ORIGIN.SOURCE_EVIDENCE);
  assert.equal(read.isAuthorsAssertion, true);
  assert.equal(read.by, null);
  // Still none of the four things a claim record is not.
  assert.equal(read.proved, false);
  assert.equal(read.admitted, false);

  // Fires: the same origin cannot be reached by renaming something PCS made.
  const mine = claimRecord({
    documentId: "d", text: "therefore the pressure is constant", spanIds: ["s:p2:4"],
    origin: ORIGIN.MODEL_INFERENCE, by: "PCS",
  });
  assert.throws(() => relabelAsSourceClaim(mine), /cannot be relabelled as a source claim/);
  assert.throws(() => relabelAsSourceClaim(mine), /createSourceClaim/);
  // The old name still refuses, so nothing gained a quiet way through.
  assert.throws(() => asSourceClaim(mine), /cannot be relabelled/);

  // And the allowed path keeps its own gate: no span, no source claim.
  const unanchored = createSourceClaim({ documentId: "d", text: "the flow is incompressible", spanIds: [] });
  assert.equal(unanchored.kind, "CLAIM_REFUSED");
  assert.equal(unanchored.reason, "NO_SOURCE_EVIDENCE");
});

// ---------------------------------------------------------------------------
// W04 · negation, modality, condition and whose sentence it is
// ---------------------------------------------------------------------------

test("a sentence that says 'do not' cannot be filed as an affirmation", () => {
  // Fires: the one word that reverses the paper. An extractor that keeps the
  // content words and drops the function words produces exactly this.
  const flipped = claimRecord({
    documentId: "d", text: "We do not establish continuity of the solution.",
    spanIds: [span(7)], type: CLAIM_TYPE.AUTHORS_ASSERTION, polarity: POLARITY.AFFIRMED,
  });
  assert.equal(flipped.kind, "CLAIM_REFUSED");
  assert.equal(flipped.reason, "POLARITY_CONTRADICTS_TEXT");
  assert.equal(flipped.negationFound, "do not");
  assert.match(flipped.line, /the opposite claim, not a claim with a wrong field/);

  // Does not fire: the same sentence recorded as what it is.
  const honest = claimRecord({
    documentId: "d", text: "We do not establish continuity of the solution.",
    spanIds: [span(7)], type: CLAIM_TYPE.AUTHORS_ASSERTION,
    polarity: POLARITY.NEGATED, modality: MODALITY.ASSERTED,
  });
  assert.equal(honest.kind, "CLAIM_RECORD");
  assert.equal(honest.polarity, POLARITY.NEGATED);
  assert.equal(honest.polarityStated, true);

  // Does not fire: an affirmation with no negation in it.
  const plain = claimRecord({
    documentId: "d", text: "The solution is continuous on Ω.",
    spanIds: [span(7)], type: CLAIM_TYPE.AUTHORS_ASSERTION, polarity: POLARITY.AFFIRMED,
  });
  assert.equal(plain.kind, "CLAIM_RECORD");
  assert.equal(plain.polarity, POLARITY.AFFIRMED);
});

test("a hedge is carried, and an unrecorded one is not silently read as asserted", () => {
  const hedged = claimRecord({
    documentId: "d", text: "This may indicate a second transition.",
    spanIds: [span(8)], type: CLAIM_TYPE.OBSERVATION,
    polarity: POLARITY.AFFIRMED, modality: MODALITY.HEDGED,
  });
  assert.equal(hedged.modality, MODALITY.HEDGED);
  assert.equal(hedged.modalityStated, true);

  // Fires: nothing was recorded, so the record says UNDETERMINED rather than
  // defaulting to ASSERTED — which is the reading that costs the hedge.
  const unread = claimRecord({
    documentId: "d", text: "This may indicate a second transition.",
    spanIds: [span(8)], type: CLAIM_TYPE.OBSERVATION,
  });
  assert.equal(unread.modality, MODALITY.UNDETERMINED);
  assert.equal(unread.modalityStated, false);
  assert.notEqual(unread.modality, MODALITY.ASSERTED);
});

test("a cited view with nobody cited is refused", () => {
  // Fires: the view has no owner, and an unowned view reads as the authors'.
  const orphan = claimRecord({
    documentId: "d", text: "Turbulence is universal at small scales.",
    spanIds: [span(9)], type: CLAIM_TYPE.CITED_VIEW,
  });
  assert.equal(orphan.kind, "CLAIM_REFUSED");
  assert.equal(orphan.reason, "CITED_VIEW_WITHOUT_ATTRIBUTION");

  // Does not fire: the owner is named.
  const owned = claimRecord({
    documentId: "d", text: "Turbulence is universal at small scales.",
    spanIds: [span(9)], type: CLAIM_TYPE.CITED_VIEW, attributedTo: "Kolmogorov [3]",
  });
  assert.equal(owned.kind, "CLAIM_RECORD");
  assert.equal(owned.attributedTo, "Kolmogorov [3]");
  assert.equal(owned.isAuthorsAssertion, false);
  assert.equal(owned.describedNotAsserted, true);
});
