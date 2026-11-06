/**
 * PA-03 · Source anchoring.
 *
 * The stage closes on a sampled re-check not pointing at the wrong place, so
 * the witnesses are built around the three ways it can go wrong: the words are
 * somewhere else, the words are in two places, and the words cannot be looked
 * for at all. A single pass/fail would merge the last two with success.
 *
 * These are synthetic documents whose truth I control. That makes them a test
 * of the rule and not of a paper — PA-11 is where a real one speaks.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_ANCHOR_SPEC, ANCHOR_KIND, ANCHOR_STATE, STRONG_ANCHORS, PA_STATUS,
  sourceSpan, verifySpan, occurrences, anchorAudit,
} from "./pcs-paper-anchor.js";

// A document that can be re-read, and that behaves like a PDF: the text layer
// is addressable by range, and the same sentence appears on two pages.
const PAGES = {
  3: "We define u(x, t) as the velocity field. The field is smooth on Ω.",
  7: "The field is smooth on Ω. This follows from the preceding lemma.",
};
const readAt = (page, kind, pos) => {
  const t = PAGES[page];
  if (t === undefined) return null;
  if (kind === ANCHOR_KIND.TEXT_LAYER_RANGE) return t.slice(pos.from, pos.to);
  if (kind === ANCHOR_KIND.STRUCTURAL_PATH) return pos === "p1" ? t.split(". ")[0] : null;
  return null;
};
const spanAt = (page, from, to, extra = {}) => sourceSpan({
  documentId: "doc:sha256:abc", documentVersion: "v1", page,
  anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { from, to },
  text: PAGES[page].slice(from, to), method: "pdf-text-layer", ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Finding the words somewhere is not finding them here
// ---------------------------------------------------------------------------

test("an anchor with only its words is kept, marked weak, and cannot be verified", () => {
  const weak = sourceSpan({
    documentId: "doc:sha256:abc", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.STRING_SEARCH, text: "The field is smooth on Ω.",
    method: "regex",
  });
  assert.equal(weak.strong, false);
  assert.equal(weak.state, ANCHOR_STATE.WEAK);
  assert.deepEqual([...weak.missingFields], ["position"]);
  assert.equal(weak.text, "The field is smooth on Ω.", "it is kept, not discarded");

  const check = verifySpan(weak, readAt);
  assert.equal(check.ok, false);
  assert.equal(check.state, ANCHOR_STATE.WEAK);
  assert.equal(check.paStatus, PA_STATUS.PA_ANCHOR_UNRESOLVED);

  // Even when told it may be looked for, the answer says what it is.
  const looked = verifySpan(weak, readAt, { allowWeak: true });
  assert.equal(looked.ok, false);
  assert.match(looked.line, /not the same as being re-found here/);

  // Does not fire: a positioned anchor verifies.
  const strong = spanAt(3, 0, 42);
  assert.equal(strong.strong, true);
  assert.deepEqual([...strong.missingFields], []);
  const ok = verifySpan(strong, readAt);
  assert.equal(ok.ok, true);
  assert.equal(ok.state, ANCHOR_STATE.VERIFIED);
  assert.equal(ok.paStatus, null);
});

test("a sentence that appears on two pages is ambiguous for a weak anchor and not for a strong one", () => {
  const repeated = "The field is smooth on Ω.";
  const weak = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.STRING_SEARCH, text: repeated, method: "regex",
  });
  // Both pages contain it, so a page's text alone cannot tell them apart.
  const both = `${PAGES[3]} ${PAGES[7]}`;
  const amb = occurrences(weak, both);
  assert.equal(amb.count, 2);
  assert.equal(amb.ambiguous, true);
  assert.equal(amb.paStatus, PA_STATUS.PA_ANCHOR_UNRESOLVED);
  assert.match(amb.line, /it cannot say which/);

  // Does not fire: the same words with a position are not ambiguous.
  const strong = spanAt(7, 0, repeated.length);
  const fine = occurrences(strong, both);
  assert.equal(fine.count, 2);
  assert.equal(fine.ambiguous, false);
  assert.equal(fine.disambiguatedByPosition, true);

  // And words that are not there are not there.
  assert.equal(occurrences(strong, "nothing like it").count, 0);
});

// ---------------------------------------------------------------------------
// 2 · Pointing at the wrong place, and not being able to look
// ---------------------------------------------------------------------------

test("an anchor whose position holds different words is a mismatch, by name", () => {
  // The failure the stage exists to catch: the page was reflowed, or the text
  // layer came out in a different order, and the offsets now land elsewhere.
  const drifted = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { from: 20, to: 42 },
    text: "We define u(x, t) as t", method: "pdf-text-layer",
  });
  const check = verifySpan(drifted, readAt);
  assert.equal(check.ok, false);
  assert.equal(check.state, ANCHOR_STATE.MISMATCHED);
  assert.equal(check.paStatus, PA_STATUS.PA_ANCHOR_UNRESOLVED);
  assert.match(check.line, /points at the wrong place/);
  assert.notEqual(check.found, check.expected);
});

test("not being able to re-read is not the same as being wrong", () => {
  const missingPage = spanAt(3, 0, 10);
  const gone = verifySpan({ ...missingPage, page: 99 }, readAt);
  assert.equal(gone.state, ANCHOR_STATE.UNCHECKED);
  assert.equal(gone.paStatus, PA_STATUS.PA_EVIDENCE_UNAVAILABLE);
  assert.match(gone.line, /not checked, which is not the same as wrong/);

  // A reader that throws is also not evidence of a wrong anchor.
  const threw = verifySpan(missingPage, () => { throw new Error("no reader"); });
  assert.equal(threw.state, ANCHOR_STATE.UNCHECKED);
});

test("a glyph that decoded differently is a mismatch, not normalised away", () => {
  // Font encoding turning Ω into something else is exactly what this stage is
  // for, so only whitespace is normalised.
  const span = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { from: 41, to: 66 },
    text: "The field is smooth on O.", method: "pdf-text-layer",
  });
  assert.equal(verifySpan(span, readAt).state, ANCHOR_STATE.MISMATCHED);

  // Whitespace differences are not the defect, and do not fire.
  const spaced = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { from: 0, to: 17 },
    text: "  We  define   u(x,  t)  ", method: "pdf-text-layer",
  });
  assert.equal(verifySpan(spaced, readAt).state, ANCHOR_STATE.VERIFIED);
});

// ---------------------------------------------------------------------------
// 3 · The audit, and what closure actually requires
// ---------------------------------------------------------------------------

test("the audit separates verified, mismatched and uncheckable", () => {
  const spans = [
    spanAt(3, 0, 42),
    spanAt(7, 0, 25),
    { ...spanAt(3, 0, 10), page: 99 },
    sourceSpan({ documentId: "d", documentVersion: "v1", page: 3, anchorKind: ANCHOR_KIND.STRING_SEARCH, text: "smooth", method: "regex" }),
  ];
  const a = anchorAudit(spans, readAt);
  assert.equal(a.verified, 2);
  assert.equal(a.mismatched, 0);
  assert.equal(a.unchecked, 1);
  assert.equal(a.weak, 1);
  assert.equal(a.closureMet, true);
  assert.equal(a.realPaperAcceptance, false);
  assert.match(a.line, /PA-11 is where a paper nobody here wrote says so/);
});

test("one anchor pointing at the wrong place fails the stage, and nothing verified also fails it", () => {
  const wrong = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 3,
    anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { from: 0, to: 5 },
    text: "XXXXX", method: "pdf-text-layer",
  });
  const failed = anchorAudit([spanAt(3, 0, 42), wrong], readAt);
  assert.equal(failed.closureMet, false);
  assert.equal(failed.mismatched, 1);
  assert.match(failed.closureReason, /point at the wrong place/);
  assert.equal(failed.mismatches[0].expected, "XXXXX");

  // And a run where nothing could be checked does not pass by being quiet.
  const quiet = anchorAudit([{ ...spanAt(3, 0, 10), page: 99 }], readAt);
  assert.equal(quiet.closureMet, false);
  assert.equal(quiet.mismatched, 0);
  assert.match(quiet.closureReason, /nothing here says the anchors are right/);
});

test("a sample is spread through the document, not taken from the top", () => {
  // A parser that degrades down a long paper must not pass by being right on
  // page one.
  const many = Array.from({ length: 20 }, (_, i) => spanAt(i % 2 ? 7 : 3, 0, 10));
  const a = anchorAudit(many, readAt, { sample: 4 });
  assert.equal(a.sampled, 4);
  assert.equal(a.total, 20);
  assert.ok(a.verified > 0);
});

test("the spec is PROPOSED, and an anchor claims nothing beyond its position", () => {
  assert.equal(PAPER_ANCHOR_SPEC.frozen_on, null);
  assert.ok(PAPER_ANCHOR_SPEC.does_not_imply.includes("finding the words somewhere is finding them here"));
  const s = spanAt(3, 0, 42);
  assert.equal(s.understood, false);
  assert.equal(s.isClaim, false);
  assert.equal(s.verified, false, "the span itself never claims to be verified · a check says that");
  assert.ok(STRONG_ANCHORS.includes(ANCHOR_KIND.BBOX));
  assert.ok(!STRONG_ANCHORS.includes(ANCHOR_KIND.STRING_SEARCH));
});

// ---------------------------------------------------------------------------
// W03 · the position being right is not the text being right
// ---------------------------------------------------------------------------

test("an Ω extracted as an O sits at exactly the right position and is still wrong", () => {
  const span = sourceSpan({
    documentId: "d", documentVersion: "v1", page: 4,
    anchorKind: ANCHOR_KIND.TEXT_LAYER_RANGE, position: { start: 120, end: 137 },
    text: "u is bounded on O", method: "pdf-text-layer",
  });

  // Fires: the offsets are right — readAt returns what stands there — and the
  // capital omega came out as a Latin O. A check that stopped at the position
  // would pass this.
  const c = verifySpan(span, () => "u is bounded on Ω");
  assert.equal(c.positionMatched, true);
  assert.equal(c.textMatched, false);
  assert.equal(c.ok, false);
  assert.equal(c.state, ANCHOR_STATE.MISMATCHED);
  assert.equal(c.sameLength, true);
  assert.equal(c.glyphDivergence.length, 1);
  assert.equal(c.glyphDivergence[0].inSource, "Ω");
  assert.equal(c.glyphDivergence[0].extracted, "O");
  assert.equal(c.glyphDivergence[0].sourceCodePoint, "U+03A9");
  assert.match(c.line, /the position is right and the text is not/);

  // Does not fire: the same characters, and both halves agree.
  const good = verifySpan(span, () => "u is bounded on O");
  assert.equal(good.ok, true);
  assert.equal(good.positionMatched, true);
  assert.equal(good.textMatched, true);
  assert.equal(good.glyphDivergence.length, 0);
  assert.equal(good.state, ANCHOR_STATE.VERIFIED);

  // Does not fire as a glyph case: wholly different text is the old
  // wrong-place reading, and still fails.
  const elsewhere = verifySpan(span, () => "and therefore the series converges");
  assert.equal(elsewhere.ok, false);
  assert.equal(elsewhere.sameLength, false);
  assert.match(elsewhere.line, /the anchor points at the wrong place/);
});
