/**
 * PA-03 · Source anchoring.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * Every later stage rests on this one. A claim is only a claim about a paper
 * if it can be taken back to the place in the paper it came from, and the
 * spec's closure condition is that a sample re-check must not point at the
 * wrong place —— 抽樣回查不得指錯.
 *
 * The rule that decides the shape of this file:
 *
 *     定位不能只依賴字串搜尋
 *
 * because a PDF rearranges, its text layer comes out of order, and its font
 * encoding lies. A span that knows only its own words can be re-found in the
 * wrong place, or in two places, and will never say so. So an anchor carries a
 * *position* as well as its text, and verification means going back to that
 * position and finding the same words there — not finding the words somewhere.
 *
 *     THE WORDS ARE SOMEWHERE ≠ THE WORDS ARE HERE
 *
 * An anchor that has only its words is kept, because a weak anchor is better
 * than none, but it is marked weak and it may not call itself verified.
 *
 * What this module does not do: it does not read PDFs. It takes whatever the
 * parser produced and whatever can re-read the original, and it decides
 * whether the two agree. The real test of that is PA-11, against a paper
 * nobody here wrote.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js";

export { PA_STATUS };

export const PAPER_ANCHOR_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-03",
  name: "SOURCE_ANCHORING",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every extracted fragment returns to its correct page and position, and a sampled re-check does not point at the wrong one",
  does_not_imply: Object.freeze([
    "the fragment was understood",
    "the fragment is the author's claim",
    "finding the words somewhere is finding them here",
  ]),
});

/**
 * How a span knows where it is.
 *
 * The order is the order of trust, and `STRING_SEARCH` is last on purpose.
 */
export const ANCHOR_KIND = Object.freeze({
  // A span of the page's own extracted character stream. Survives reflow of
  // the rendered page because it does not describe the rendering.
  TEXT_LAYER_RANGE: "TEXT_LAYER_RANGE",
  // A rectangle on the page. Survives a text layer that comes out scrambled.
  BBOX: "BBOX",
  // A path through the document's own structure — section, paragraph, child.
  STRUCTURAL_PATH: "STRUCTURAL_PATH",
  // The words, and nothing else. Kept, marked weak, never called verified.
  STRING_SEARCH: "STRING_SEARCH",
});

export const STRONG_ANCHORS = Object.freeze([
  ANCHOR_KIND.TEXT_LAYER_RANGE, ANCHOR_KIND.BBOX, ANCHOR_KIND.STRUCTURAL_PATH,
]);

export const ANCHOR_STATE = Object.freeze({
  // Re-read at the stated position, and the same text was there.
  VERIFIED: "VERIFIED",
  // Re-read at the stated position, and something else was there.
  MISMATCHED: "MISMATCHED",
  // Nothing could re-read it. Not the same as being wrong.
  UNCHECKED: "UNCHECKED",
  // The anchor cannot name a position at all.
  WEAK: "WEAK",
  // The words occur in more than one place and nothing distinguishes them.
  AMBIGUOUS: "AMBIGUOUS",
});

const freeze = (o) => Object.freeze(o);
const norm = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

/**
 * A fragment of a document, with where it came from.
 *
 * The spec's minimum is document version, page, in-page position or an
 * equivalent structural locator, the original text, and the extraction method.
 * All five are fields here and a missing one is visible rather than defaulted.
 */
export function sourceSpan({
  documentId = null, documentVersion = null, page = null,
  anchorKind = ANCHOR_KIND.STRING_SEARCH, position = null,
  text = null, method = null, note = null,
} = {}) {
  const located = Number.isInteger(page) && page >= 1;
  const strong = STRONG_ANCHORS.includes(anchorKind) && position !== null && position !== undefined;
  const missing = [];
  if (!documentId) missing.push("documentId");
  if (!documentVersion) missing.push("documentVersion");
  if (!located) missing.push("page");
  if (!strong) missing.push("position");
  if (typeof text !== "string" || text === "") missing.push("text");
  if (!method) missing.push("method");

  return freeze({
    kind: "SOURCE_SPAN",
    id: `${documentId ?? "doc"}@${documentVersion ?? "?"}#p${located ? page : "?"}:${anchorKind}:${strong ? JSON.stringify(position) : norm(text).slice(0, 24)}`,
    documentId, documentVersion,
    page: located ? page : null,
    anchorKind,
    position: strong ? freeze(typeof position === "object" ? { ...position } : position) : null,
    text: typeof text === "string" ? text : null,
    method,
    // A span that has only its words is kept and is not pretended about.
    strong,
    state: strong ? ANCHOR_STATE.UNCHECKED : ANCHOR_STATE.WEAK,
    missingFields: freeze(missing),
    // The three things an anchor is not.
    understood: false,
    isClaim: false,
    verified: false,
    note,
  });
}

/**
 * Go back to the position and see whether the same words are there.
 *
 * `readAt(page, anchorKind, position)` is whatever can re-read the original —
 * the point of passing it in is that this module never reads a PDF itself and
 * so cannot quietly re-derive the answer it is checking.
 *
 * The comparison normalises whitespace and nothing else. Font encoding that
 * turns a glyph into a different character is exactly the failure this stage
 * exists to catch, so it is not normalised away.
 */
export function verifySpan(span, readAt, { allowWeak = false } = {}) {
  if (!span || span.kind !== "SOURCE_SPAN") {
    return freeze({ kind: "ANCHOR_CHECK", ok: false, state: ANCHOR_STATE.WEAK, paStatus: PA_STATUS.PA_ANCHOR_UNRESOLVED, line: "there is no span to check" });
  }
  if (!span.strong) {
    // A weak anchor can be *looked for*, but finding the words somewhere is
    // not finding them here, and the result says which it is.
    return freeze({
      kind: "ANCHOR_CHECK", ok: false, state: ANCHOR_STATE.WEAK,
      paStatus: PA_STATUS.PA_ANCHOR_UNRESOLVED,
      line: allowWeak
        ? "anchored by its words alone · it may be re-found, and that is not the same as being re-found here"
        : `cannot be verified · missing ${span.missingFields.join(", ")}`,
      missingFields: span.missingFields,
    });
  }
  let found;
  try { found = readAt(span.page, span.anchorKind, span.position); }
  catch { found = undefined; }
  if (found === undefined || found === null) {
    return freeze({
      kind: "ANCHOR_CHECK", ok: false, state: ANCHOR_STATE.UNCHECKED,
      paStatus: PA_STATUS.PA_EVIDENCE_UNAVAILABLE,
      line: "the original could not be re-read at that position · not checked, which is not the same as wrong",
    });
  }
  // W03 · the position being right is not the text being right.
  //
  // The anchor found the place. Whether what PCS extracted from that place is
  // what stands there is a second question, and it is the one that catches an
  // Ω read as an O: the offsets agree perfectly and the character is wrong.
  //
  //     POSITION MATCHED ⇏ TEXT MATCHED
  //
  // So they are two fields, and `ok` is the conjunction — never the first
  // one alone. Characters that differ are named, since a diff of two strings
  // that look alike is not something a reader can do by eye.
  const positionMatched = true;      // readAt returned something at that position
  const textMatched = norm(found) === norm(span.text);
  const a = norm(found), b = norm(span.text);
  const divergent = [];
  for (let i = 0; i < Math.max(a.length, b.length) && divergent.length < 8; i += 1) {
    if (a[i] !== b[i]) {
      divergent.push(freeze({
        at: i,
        inSource: a[i] ?? null,
        extracted: b[i] ?? null,
        // The two forms a reader cannot tell apart on screen.
        sourceCodePoint: a[i] ? `U+${a.codePointAt(i).toString(16).toUpperCase().padStart(4, "0")}` : null,
        extractedCodePoint: b[i] ? `U+${b.codePointAt(i).toString(16).toUpperCase().padStart(4, "0")}` : null,
      }));
    }
  }
  const same = positionMatched && textMatched;
  return freeze({
    kind: "ANCHOR_CHECK",
    ok: same,
    positionMatched,
    textMatched,
    state: same ? ANCHOR_STATE.VERIFIED : ANCHOR_STATE.MISMATCHED,
    paStatus: same ? null : PA_STATUS.PA_ANCHOR_UNRESOLVED,
    expected: span.text,
    found,
    glyphDivergence: freeze(divergent),
    sameLength: a.length === b.length,
    line: same
      ? "the same words are at the stated position"
      : divergent.length > 0 && a.length === b.length
        ? `the position is right and the text is not · ${divergent.map((d) => `${d.inSource} (${d.sourceCodePoint}) was extracted as ${d.extracted} (${d.extractedCodePoint})`).join("; ")}`
        : "something else is at the stated position · the anchor points at the wrong place",
  });
}

/**
 * Does this text occur more than once on its page?
 *
 * A string-searched anchor whose words appear twice cannot say which one it
 * is, and the spec's closure condition is precisely that a re-check must not
 * point at the wrong one. Reported, never resolved by taking the first.
 */
export function occurrences(span, pageText) {
  const hay = norm(pageText);
  const needle = norm(span && span.text);
  if (!needle) return freeze({ kind: "ANCHOR_OCCURRENCES", count: 0, ambiguous: false, line: "nothing to look for" });
  let count = 0;
  let from = 0;
  for (;;) {
    const at = hay.indexOf(needle, from);
    if (at === -1) break;
    count += 1;
    from = at + 1;
  }
  const ambiguous = count > 1 && !span.strong;
  return freeze({
    kind: "ANCHOR_OCCURRENCES",
    count,
    ambiguous,
    // A strong anchor is allowed to repeat: its position tells the two apart.
    disambiguatedByPosition: count > 1 && span.strong,
    paStatus: ambiguous ? PA_STATUS.PA_ANCHOR_UNRESOLVED : null,
    line: count === 0 ? "these words are not on that page"
      : count === 1 ? "these words occur once on that page"
        : ambiguous ? `these words occur ${count} times and the anchor has only the words · it cannot say which`
          : `these words occur ${count} times and the anchor has a position, which says which`,
  });
}

/**
 * Check a sample and report what it found.
 *
 * The stage closes on a sampled re-check not pointing at the wrong place, so
 * the report separates three outcomes that a single pass/fail would merge:
 * verified, mismatched, and not checkable. Only the middle one is this layer
 * being wrong.
 */
export function anchorAudit(spans, readAt, { sample = null } = {}) {
  const list = (Array.isArray(spans) ? spans : []).filter((s) => s && s.kind === "SOURCE_SPAN");
  const picked = Number.isInteger(sample) && sample > 0 && sample < list.length
    // Evenly spaced rather than the first n, so a parser that degrades down
    // the document cannot pass by being right at the top.
    ? list.filter((_, i) => i % Math.ceil(list.length / sample) === 0).slice(0, sample)
    : list;
  const checks = picked.map((s) => freeze({ span: s.id, ...verifySpan(s, readAt) }));
  const verified = checks.filter((c) => c.state === ANCHOR_STATE.VERIFIED);
  const mismatched = checks.filter((c) => c.state === ANCHOR_STATE.MISMATCHED);
  const weak = checks.filter((c) => c.state === ANCHOR_STATE.WEAK);
  const unchecked = checks.filter((c) => c.state === ANCHOR_STATE.UNCHECKED);
  return freeze({
    kind: "ANCHOR_AUDIT",
    stage: "PA-03",
    sampled: picked.length,
    total: list.length,
    verified: verified.length,
    mismatched: mismatched.length,
    weak: weak.length,
    unchecked: unchecked.length,
    mismatches: freeze(mismatched.map((c) => freeze({ span: c.span, expected: c.expected, found: c.found }))),
    // The closure condition, read literally: nothing that was checked pointed
    // somewhere else. Being unable to check is a different thing and does not
    // pass as success.
    closureMet: mismatched.length === 0 && verified.length > 0,
    closureReason: mismatched.length > 0
      ? `${mismatched.length} anchor(s) point at the wrong place`
      : verified.length === 0
        ? "nothing could be verified, so nothing here says the anchors are right"
        : `${verified.length} of ${picked.length} sampled anchors returned the same words at the stated position`,
    // Said out loud: this is a synthetic check until a real paper runs it.
    realPaperAcceptance: false,
    line: "this audit says the anchors agree with whatever re-read them · PA-11 is where a paper nobody here wrote says so",
  });
}
