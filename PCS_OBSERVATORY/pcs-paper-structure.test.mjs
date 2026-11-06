/**
 * PA-02 · Structure extraction.
 *
 * The stage's hard half is the part that is not there: a parser reporting only
 * what it read produces a document that looks whole and is not. So the first
 * witness is the manifest, and the rest are the distinctions the spec says a
 * structure layer must not collapse.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_STRUCTURE_SPEC, BLOCK_KIND, VOICE, DISCOURSE_ROLE, PROVENANCE_PART,
  PAGE_COVERAGE, PA_STATUS,
  block, formulaWithNumber, figureRecord, tableRecord, candidateBlocks,
  coverageManifest, extractStructure,
} from "./pcs-paper-structure.js";

// ---------------------------------------------------------------------------
// 1 · A page nobody read is not a page with nothing on it
// ---------------------------------------------------------------------------

test("the manifest names every page that was not read", () => {
  const m = coverageManifest({ pages: 12, parsed: [1, 2, 3, 4, 7], partial: [5], documentId: "d" });
  assert.deepEqual([...m.unparsed], [6, 8, 9, 10, 11, 12]);
  assert.deepEqual([...m.partial], [5]);
  assert.equal(m.complete, false);
  assert.equal(m.coverageOf(3), PAGE_COVERAGE.PARSED);
  assert.equal(m.coverageOf(5), PAGE_COVERAGE.PARTIAL);
  assert.equal(m.coverageOf(9), PAGE_COVERAGE.UNPARSED);
  assert.equal(m.unparsedIsNotEmpty, true);
  assert.match(m.line, /which is not the same as not written/);
  // The failure is PCS's, by name.
  assert.equal(m.paStatus, PA_STATUS.PA_EXTRACTION_FAILED);

  // Does not fire: a document read whole says so and claims no failure.
  const whole = coverageManifest({ pages: 3, parsed: [1, 2, 3] });
  assert.equal(whole.complete, true);
  assert.deepEqual([...whole.unparsed], []);
  assert.equal(whole.paStatus, null);
  assert.match(whole.line, /all 3 pages were read/);

  // A page count nobody established cannot support a coverage claim at all.
  const unknown = coverageManifest({ pages: 0, parsed: [] });
  assert.equal(unknown.complete, false);
  assert.match(unknown.line, /coverage cannot be stated/);
});

test("a page claimed as parsed and partial at once is counted as partial", () => {
  // The honest reading of a contradiction in the parser's own report: the
  // weaker claim wins, because the stronger one is the one being doubted.
  const m = coverageManifest({ pages: 4, parsed: [1, 2], partial: [2, 3] });
  assert.deepEqual([...m.parsed], [1, 2]);
  assert.deepEqual([...m.partial], [3], "a page in both lists is not promoted to whole");
  assert.deepEqual([...m.unparsed], [4]);
});

// ---------------------------------------------------------------------------
// 2 · The distinctions a structure layer must not collapse
// ---------------------------------------------------------------------------

test("a formula and its number are two blocks that point at each other", () => {
  // "(3.1)" is not part of the equation, and a parser that swallows it has
  // changed the mathematics.
  const withNumber = formulaWithNumber({ expression: "∇·u = 0", number: "3.1", page: 4, order: 2, documentId: "d" });
  assert.equal(withNumber.numberStated, true);
  assert.equal(withNumber.formula.text, "∇·u = 0");
  assert.equal(withNumber.number.text, "3.1");
  assert.equal(withNumber.formula.blockKind, BLOCK_KIND.FORMULA);
  assert.equal(withNumber.number.blockKind, BLOCK_KIND.FORMULA_NUMBER);
  assert.equal(withNumber.formula.numberedBy, withNumber.number.id);
  assert.equal(withNumber.number.numbers, withNumber.formula.id);
  assert.ok(!withNumber.formula.text.includes("3.1"), "the number is not inside the expression");

  // Does not fire: an unnumbered equation has no number record invented for it.
  const bare = formulaWithNumber({ expression: "E = mc²", page: 1, order: 0 });
  assert.equal(bare.numberStated, false);
  assert.equal(bare.number, null);
});

test("what a caption says and what an image shows are two fields", () => {
  const unlooked = figureRecord({ captionText: "Velocity field at t = 2", page: 6, order: 1, imageAssetId: "sha256:ab", documentId: "d" });
  assert.equal(unlooked.caption.text, "Velocity field at t = 2");
  assert.equal(unlooked.recognisedContent, null, "nothing looked at the image");
  assert.equal(unlooked.captionDescribesImage, null, "and so nobody can say whether they agree");
  assert.match(unlooked.line, /nothing has looked at the image/);

  // Fires the other way: when something has looked, both are held and the
  // agreement between them is still not decided here.
  const looked = figureRecord({ captionText: "Velocity field", recognised: { marks: 24, method: "vision" }, page: 6, order: 2 });
  assert.notEqual(looked.recognisedContent, null);
  assert.equal(looked.captionDescribesImage, null);
  assert.match(looked.line, /whether they agree is not decided here/);
});

test("an empty table cell is missing, and missing is not zero", () => {
  const t = tableRecord({
    columns: ["t", "u", "σ"],
    rows: [{ t: 0, u: 1.2, σ: 0.1 }, { t: 1, u: null }, { t: 2, u: 0.9, σ: "" }],
    units: { t: "s", u: "m/s" },
    footnotes: ["σ not measured for every run"],
    page: 8, order: 1, documentId: "d",
  });
  assert.equal(t.missingCells, 3, "u on row 2, σ on rows 2 and 3");
  assert.deepEqual([...t.rows[1]], [1, null, null]);
  assert.notEqual(t.rows[1][1], 0);
  assert.equal(t.missingIsNotZero, true);
  // Units are recorded where stated and named where not.
  assert.deepEqual([...t.unitsStatedFor], ["t", "u"]);
  assert.deepEqual([...t.unitsMissingFor], ["σ"]);
  assert.equal(t.footnotes.length, 1);
  assert.equal(t.footnotes[0].blockKind, BLOCK_KIND.TABLE_FOOTNOTE);
});

test("whose words they are is recorded, and undetermined when nobody established it", () => {
  const quoted = block({ kind: BLOCK_KIND.BODY, text: "as shown by Smith (2019)", voice: VOICE.QUOTED, page: 2, order: 1 });
  assert.equal(quoted.voice, VOICE.QUOTED);
  assert.equal(quoted.isAuthorsClaim, false);

  const mine = block({ kind: BLOCK_KIND.BODY, text: "we show that", voice: VOICE.AUTHORS, page: 2, order: 2 });
  // Even the authors' voice does not make it a claim — that is PA-04's.
  assert.equal(mine.isAuthorsClaim, null);

  const unknown = block({ kind: BLOCK_KIND.BODY, text: "the field is smooth", page: 2, order: 3 });
  assert.equal(unknown.voice, VOICE.UNDETERMINED);
  assert.equal(unknown.role, DISCOURSE_ROLE.UNDETERMINED);
  assert.equal(unknown.part, PROVENANCE_PART.UNDETERMINED);
  assert.equal(unknown.understood, false);
});

// ---------------------------------------------------------------------------
// 3 · Parser confidence is not source truth
// ---------------------------------------------------------------------------

test("two readings of one region are both kept, and neither is promoted", () => {
  const amb = candidateBlocks({
    page: 5, region: "col2-eq",
    candidates: [
      { text: "x₁ = 3", method: "text-layer", confidence: 0.82 },
      { text: "x1 = 3", method: "ocr", confidence: 0.61 },
    ],
    documentId: "d",
  });
  assert.equal(amb.candidates.length, 2);
  assert.equal(amb.resolved, false);
  assert.equal(amb.chosen, null, "the higher confidence did not win");
  assert.equal(amb.paStatus, PA_STATUS.PA_CHECK_INCONCLUSIVE);
  assert.match(amb.line, /the parser's own confidence is not a reason to pick one/);

  // Does not fire the same way: a region nobody could read at all still gets
  // a record rather than silence.
  const none = candidateBlocks({ page: 5, region: "scan" });
  assert.equal(none.candidates.length, 0);
  assert.match(none.line, /nobody could read at all/);
});

test("a block carries how it was read and how sure the reader was, and believes neither", () => {
  const b = block({ kind: BLOCK_KIND.BODY, text: "t", method: "pdf-text-layer", confidence: 0.99, page: 1, order: 0 });
  assert.equal(b.method, "pdf-text-layer");
  assert.equal(b.confidence, 0.99);
  assert.equal(b.confidenceIsNotTruth, true);
  assert.equal(b.understood, false);
  assert.equal(b.verified, false);
});

// ---------------------------------------------------------------------------
// 4 · The stage as a whole
// ---------------------------------------------------------------------------

test("the structure record closes on the unread pages being named, not on them being few", () => {
  const s = extractStructure({
    documentId: "d", pages: 10, parsedPages: [1, 2], partialPages: [3],
    blocks: [
      block({ kind: BLOCK_KIND.SECTION_HEADING, text: "2 Method", page: 2, order: 0, voice: VOICE.AUTHORS, part: PROVENANCE_PART.MAIN_TEXT }),
      block({ kind: BLOCK_KIND.BODY, text: "quoted", page: 2, order: 1, voice: VOICE.QUOTED }),
      formulaWithNumber({ expression: "a = b", number: "1", page: 2, order: 2 }).formula,
      block({ kind: BLOCK_KIND.BODY, text: "supp", page: 3, order: 0, part: PROVENANCE_PART.SUPPLEMENTARY }),
    ],
  });
  assert.equal(s.closureMet, true, "seven unread pages do not stop the stage closing — hiding them would");
  assert.match(s.closureReason, /the unread ones are named/);
  assert.deepEqual([...s.coverage.unparsed], [4, 5, 6, 7, 8, 9, 10]);
  assert.equal(s.counts.formulae, 1);
  assert.equal(s.counts.quoted, 1);
  assert.equal(s.counts.authorsVoice, 1);
  assert.equal(s.counts.undeterminedVoice, 2);
  assert.equal(s.counts.supplementary, 1);
  assert.equal(s.claimsExtracted, false);
  assert.match(s.line, /what any of it asserts is not decided here/);

  // Fires: no page count, no closure.
  const noPages = extractStructure({ documentId: "d", pages: 0 });
  assert.equal(noPages.closureMet, false);
  assert.match(noPages.closureReason, /no coverage can be claimed/);
});

test("the spec is PROPOSED and the module says so", () => {
  assert.equal(PAPER_STRUCTURE_SPEC.frozen_on, null);
  assert.equal(PAPER_STRUCTURE_SPEC.spec_status, "PROPOSED");
  assert.ok(PAPER_STRUCTURE_SPEC.does_not_imply.includes("an unparsed page is an empty page"));
});

// ---------------------------------------------------------------------------
// CR-01 · the manifest being complete is not the extraction being complete
// ---------------------------------------------------------------------------

test("a document where nothing parsed still has a complete manifest", () => {
  // Fires: every page failed, so the extraction is empty — and the manifest,
  // which recorded all twelve failures, did its job.
  const nothing = coverageManifest({ documentId: "d", pages: 12, parsed: [], partial: [] });
  assert.equal(nothing.manifestComplete, true);
  assert.equal(nothing.extractionComplete, false);
  assert.equal(nothing.unparsed.length, 12);
  assert.equal(nothing.paStatus, PA_STATUS.PA_EXTRACTION_FAILED);

  // And the stage closes on the manifest, not on the reading.
  const r = extractStructure({ documentId: "d", pages: 12, blocks: [], parsedPages: [] });
  assert.equal(r.closureMet, true);
  assert.equal(r.closureBasis, "MANIFEST_COMPLETE");
  assert.equal(r.extractionComplete, false);
  assert.match(r.closureReason, /the extraction itself is incomplete/);

  // Does not fire: no page count, so there is no manifest to be complete.
  const unknown = coverageManifest({ documentId: "d", pages: 0 });
  assert.equal(unknown.manifestComplete, false);
  assert.equal(unknown.extractionComplete, false);
  assert.equal(extractStructure({ documentId: "d", pages: 0 }).closureMet, false);

  // Does not fire: everything read, and both are true at once.
  const all = coverageManifest({ documentId: "d", pages: 3, parsed: [1, 2, 3] });
  assert.equal(all.manifestComplete, true);
  assert.equal(all.extractionComplete, true);
});

test("X-01 · every page carries its own state, so none is inferred from the total", () => {
  const m = coverageManifest({ documentId: "d", pages: 4, parsed: [1, 3], partial: [2] });
  assert.deepEqual(m.pageStates, {
    1: PAGE_COVERAGE.PARSED,
    2: PAGE_COVERAGE.PARTIAL,
    3: PAGE_COVERAGE.PARSED,
    4: PAGE_COVERAGE.UNPARSED,
  });
  // The aggregate is false, and page 1 is still PARSED. That is the point.
  assert.equal(m.extractionComplete, false);
  assert.equal(m.pageStates[1], PAGE_COVERAGE.PARSED);
});

// ---------------------------------------------------------------------------
// W02 · the parser's output is not the set of pages that exist
// ---------------------------------------------------------------------------

test("a twelfth page the parser never returned is unparsed, not absent", () => {
  // Fires: the document declares twelve, the parser handed back eleven, and
  // all eleven parsed cleanly. Taken at the parser's word this reads as a
  // fully read document.
  const m = coverageManifest({
    documentId: "d", declaredPages: 12, pages: 11,
    parsed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  });
  assert.equal(m.pages, 12);
  assert.equal(m.observedPages, 11);
  assert.equal(m.pageCountDisputed, true);
  assert.deepEqual([...m.pagesNeverReturned], [12]);
  assert.deepEqual([...m.unparsed], [12]);
  assert.equal(m.pageStates[12], PAGE_COVERAGE.UNPARSED);
  assert.equal(m.extractionComplete, false);
  // And the universe being unsettled means the manifest is not complete
  // either — a manifest over a set nobody has agreed on is not a manifest.
  assert.equal(m.manifestComplete, false);
  assert.match(m.line, /the count itself is unsettled/);

  // Does not fire: declared and observed agree, and the manifest stands.
  const agreed = coverageManifest({
    documentId: "d", declaredPages: 11, pages: 11,
    parsed: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  });
  assert.equal(agreed.pageCountDisputed, false);
  assert.equal(agreed.manifestComplete, true);
  assert.equal(agreed.extractionComplete, true);
  assert.equal(agreed.pagesNeverReturned.length, 0);

  // Does not fire: no declared count at all. The source of the universe is
  // named as the parser, so a reader knows what it rests on.
  const unverified = coverageManifest({ documentId: "d", pages: 11, parsed: [1, 2, 3] });
  assert.equal(unverified.pageCountSource, "PARSER");
  assert.equal(unverified.pageCountDisputed, false);
  assert.equal(unverified.declaredPages, null);
});
