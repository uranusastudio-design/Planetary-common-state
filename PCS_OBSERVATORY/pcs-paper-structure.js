/**
 * PA-02 · Structure extraction.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * The stage has one closure condition — sections, formulae, figures, tables,
 * references **and the unparsed regions** are all recorded — and the last item
 * is the one that makes it hard. A parser that reports only what it managed to
 * read produces a document that looks complete and is not:
 *
 *     未抽取不等於來源沒有寫
 *
 * So nothing here returns a list of blocks. Everything returns a list of
 * blocks *and* a `CoverageManifest` saying which pages were read whole, which
 * in part, and which not at all. A page nobody reached is a page nobody
 * reached; it is not a page with nothing on it.
 *
 * The second rule that shapes this file:
 *
 *     PARSER CONFIDENCE ≠ SOURCE TRUTH
 *
 * When a parse is uncertain the candidates are all kept, with their
 * uncertainty, and none is promoted. The spec's words are 不能偷偷挑一個版本
 * 當確定結果 — quietly picking one version as the settled answer — and a
 * structure layer that resolves its own ambiguity is a layer that has decided
 * what the paper says.
 *
 * And the distinctions it must not collapse. Each pair below looks alike in a
 * stream of text and means something different, so the block carries which one
 * it is or says it does not know:
 *
 *     BODY TEXT        ≠ QUOTED FROM ANOTHER WORK
 *     AUTHORS' CLAIM   ≠ BACKGROUND
 *     FORMULA          ≠ FORMULA NUMBER
 *     WHAT A CAPTION SAYS ≠ WHAT THE IMAGE SHOWS
 *     MAIN TEXT        ≠ SUPPLEMENTARY MATERIAL
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PA_STATUS };

export const PAPER_STRUCTURE_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-02",
  name: "STRUCTURE_EXTRACTION",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "sections, formulae, figures, tables, references and the unparsed regions all have an explicit record",
  does_not_imply: Object.freeze([
    "the block was understood", "the author claimed it",
    "the formula is correct", "the caption describes what the image shows",
    "an unparsed page is an empty page",
  ]),
});

/** What a block of the document is, structurally. */
export const BLOCK_KIND = Object.freeze({
  SECTION_HEADING: "SECTION_HEADING",
  BODY: "BODY",
  FORMULA: "FORMULA",
  FORMULA_NUMBER: "FORMULA_NUMBER",
  FIGURE_IMAGE: "FIGURE_IMAGE",
  FIGURE_CAPTION: "FIGURE_CAPTION",
  TABLE: "TABLE",
  TABLE_FOOTNOTE: "TABLE_FOOTNOTE",
  REFERENCE_ENTRY: "REFERENCE_ENTRY",
  UNCLASSIFIED: "UNCLASSIFIED",
});

/**
 * Whose words they are.
 *
 * "論文正文與引用他人的文字" is the first distinction the spec lists, and it
 * is the one a later stage will get wrong most expensively: a sentence quoted
 * from another paper, read as this paper's claim, invents an authorship.
 */
export const VOICE = Object.freeze({
  AUTHORS: "AUTHORS",
  QUOTED: "QUOTED",
  UNDETERMINED: "UNDETERMINED",
});

/**
 * What the passage is doing.
 *
 * Never guessed. A block whose role nobody established is UNDETERMINED, and
 * PA-04 is where a claim is identified — not here.
 */
export const DISCOURSE_ROLE = Object.freeze({
  BACKGROUND: "BACKGROUND",
  DEFINITION: "DEFINITION",
  ASSUMPTION: "ASSUMPTION",
  DERIVATION: "DERIVATION",
  RESULT: "RESULT",
  CONCLUSION: "CONCLUSION",
  UNDETERMINED: "UNDETERMINED",
});

/** Which document the block belongs to. */
export const PROVENANCE_PART = Object.freeze({
  MAIN_TEXT: "MAIN_TEXT",
  SUPPLEMENTARY: "SUPPLEMENTARY",
  UNDETERMINED: "UNDETERMINED",
});

/** How completely a page came out. */
export const PAGE_COVERAGE = Object.freeze({
  PARSED: "PARSED",
  PARTIAL: "PARTIAL",
  UNPARSED: "UNPARSED",
});

const freeze = (o) => Object.freeze(o);

/**
 * One structural block.
 *
 * `blockId` is content-and-position addressed so that re-running the parser on
 * the same bytes gives the same ids, and so that two blocks with the same text
 * on different pages stay two blocks.
 */
export function block({
  kind = BLOCK_KIND.UNCLASSIFIED, page = null, order = null, text = null,
  voice = VOICE.UNDETERMINED, role = DISCOURSE_ROLE.UNDETERMINED,
  part = PROVENANCE_PART.UNDETERMINED,
  method = null, confidence = null, documentId = null,
} = {}) {
  const located = Number.isInteger(page);
  return freeze({
    kind: "STRUCTURE_BLOCK",
    blockKind: kind,
    id: `${documentId ?? "doc"}#p${located ? page : "?"}:${order ?? "?"}:${kind}`,
    page: located ? page : null,
    order,
    text: typeof text === "string" ? text : null,
    voice,
    role,
    part,
    // How it was read, and how sure the reader was — recorded beside the
    // block and never used as a reason to believe it.
    method,
    confidence: Number.isFinite(confidence) ? confidence : null,
    confidenceIsNotTruth: true,
    // The three things a structural block is not.
    understood: false,
    isAuthorsClaim: voice === VOICE.AUTHORS ? null : false,
    verified: false,
  });
}

/**
 * A formula and its number, kept apart.
 *
 * "(3.1)" beside an equation is not part of the equation, and a parser that
 * swallows it into the expression has changed the mathematics. They are two
 * blocks that point at each other.
 */
export function formulaWithNumber({ expression, number = null, page = null, order = null, documentId = null, method = null } = {}) {
  const f = block({ kind: BLOCK_KIND.FORMULA, page, order, text: expression, documentId, method });
  if (number === null || number === undefined || number === "") {
    return freeze({ formula: f, number: null, numberStated: false });
  }
  const n = block({ kind: BLOCK_KIND.FORMULA_NUMBER, page, order: order === null ? null : order + 0.5, text: String(number), documentId, method });
  return freeze({
    formula: freeze({ ...f, numberedBy: n.id }),
    number: freeze({ ...n, numbers: f.id }),
    numberStated: true,
  });
}

/**
 * A figure: what the caption says, and what the image was found to show.
 *
 * The spec asks for "圖說所描述的內容與圖片實際可辨識的內容" as two things.
 * They are two fields here and the second defaults to nothing, because an
 * image PCS has not analysed shows nothing PCS can speak for.
 */
export function figureRecord({ captionText = null, imageAssetId = null, page = null, order = null, documentId = null, recognised = null, method = null } = {}) {
  return freeze({
    kind: "FIGURE_RECORD",
    id: `${documentId ?? "doc"}#fig:p${Number.isInteger(page) ? page : "?"}:${order ?? "?"}`,
    caption: captionText === null ? null : block({ kind: BLOCK_KIND.FIGURE_CAPTION, page, order, text: captionText, documentId, method }),
    imageAssetId,
    // What the image was found to contain, by whatever means — null when
    // nothing looked.
    recognisedContent: recognised === null ? null : freeze({ ...recognised }),
    captionDescribesImage: null,
    line: recognised === null
      ? "the caption is recorded · nothing has looked at the image, so what it shows is unknown"
      : "the caption and the recognised content are recorded separately · whether they agree is not decided here",
  });
}

/**
 * A table, with its missing cells kept as missing.
 *
 * `UNKNOWN ≠ 0` is D08, and a table is where that is easiest to lose: an empty
 * cell read as a zero is a measurement nobody made.
 */
export function tableRecord({ columns = [], rows = [], units = {}, footnotes = [], page = null, order = null, documentId = null, method = null } = {}) {
  const cols = Array.isArray(columns) ? columns.map(String) : [];
  const body = (Array.isArray(rows) ? rows : []).map((r) => freeze(cols.map((c) => {
    const v = r ? r[c] : undefined;
    return v === undefined || v === null || v === "" ? null : v;
  })));
  const missing = body.reduce((a, r) => a + r.filter((v) => v === null).length, 0);
  return freeze({
    kind: "TABLE_RECORD",
    id: `${documentId ?? "doc"}#tbl:p${Number.isInteger(page) ? page : "?"}:${order ?? "?"}`,
    columns: freeze(cols),
    units: freeze({ ...units }),
    unitsStatedFor: freeze(cols.filter((c) => units && units[c])),
    unitsMissingFor: freeze(cols.filter((c) => !units || !units[c])),
    rows: freeze(body),
    missingCells: missing,
    // Said plainly, because it is the easiest thing in the document to get
    // wrong on the way out.
    missingIsNotZero: true,
    footnotes: freeze((Array.isArray(footnotes) ? footnotes : []).map((t, i) =>
      block({ kind: BLOCK_KIND.TABLE_FOOTNOTE, page, order: (order ?? 0) + 0.01 * (i + 1), text: t, documentId, method }))),
    method,
  });
}

/**
 * Two readings of the same region, neither promoted.
 *
 * "解析不確定時,應保存候選結果及不確定性,不能偷偷挑一個版本當確定結果."
 */
export function candidateBlocks({ page = null, region = null, candidates = [], documentId = null } = {}) {
  const list = (Array.isArray(candidates) ? candidates : []).map((c, i) =>
    freeze({ ...c, candidateIndex: i }));
  return freeze({
    kind: "AMBIGUOUS_REGION",
    id: `${documentId ?? "doc"}#amb:p${Number.isInteger(page) ? page : "?"}:${region ?? "?"}`,
    page: Number.isInteger(page) ? page : null,
    region,
    candidates: freeze(list),
    resolved: false,
    chosen: null,
    paStatus: PA_STATUS.PA_CHECK_INCONCLUSIVE,
    line: list.length === 0
      ? "a region nobody could read at all"
      : `${list.length} readings of this region · none is promoted, and the parser's own confidence is not a reason to pick one`,
  });
}

/**
 * The manifest that stops a partial parse looking complete.
 */
export function coverageManifest({
  pages = 0, parsed = [], partial = [], documentId = null, note = null,
  declaredPages = null, pageCountSource = null,
} = {}) {
  // W02 · the manifest needs a page universe it did not invent.
  //
  // The parser returns eleven pages. The document says twelve. Taking the
  // parser's eleven as the whole is how the twelfth page stops existing — it
  // is not unparsed, it is not anything, and every coverage figure below is
  // computed over a set that is already missing it.
  //
  //     PARSER OUTPUT ≠ THE SET OF PAGES THAT EXIST
  //
  // So where a declared count disagrees with the one in hand, the larger is
  // the universe and the disagreement is recorded.
  const given = Number.isInteger(pages) && pages >= 0 ? pages : 0;
  const declared = Number.isInteger(declaredPages) && declaredPages >= 0 ? declaredPages : null;
  const total = declared !== null ? Math.max(declared, given) : given;
  const countDisputed = declared !== null && declared !== given;
  const whole = [...new Set((parsed || []).filter((p) => Number.isInteger(p) && p >= 1 && p <= total))];
  const part = [...new Set((partial || []).filter((p) => Number.isInteger(p) && p >= 1 && p <= total))]
    .filter((p) => !whole.includes(p));
  const seen = new Set([...whole, ...part]);
  const none = [];
  for (let p = 1; p <= total; p += 1) if (!seen.has(p)) none.push(p);
  const coverageOf = (p) => (whole.includes(p) ? PAGE_COVERAGE.PARSED
    : part.includes(p) ? PAGE_COVERAGE.PARTIAL : PAGE_COVERAGE.UNPARSED);
  return freeze({
    kind: "COVERAGE_MANIFEST",
    documentId,
    pages: total,
    // W02: where the page universe came from, and whether anything disagreed.
    pageCountSource: pageCountSource ?? (declared !== null ? "DECLARED" : "PARSER"),
    declaredPages: declared,
    observedPages: given,
    pageCountDisputed: countDisputed,
    // A page the parser never returned is unparsed, not absent. Naming it
    // here is the whole reason the larger count wins.
    pagesNeverReturned: freeze(declared !== null && declared > given
      ? Array.from({ length: declared - given }, (_, i) => given + i + 1)
      : []),
    parsed: freeze(whole.sort((a, b) => a - b)),
    partial: freeze(part.sort((a, b) => a - b)),
    unparsed: freeze(none),
    coverageOf,

    // CR-01 of the cross-review. I had one word, `complete`, and it was doing
    // two jobs that come apart exactly where it matters:
    //
    //   MANIFEST_COMPLETE    every page has a coverage state recorded
    //   EXTRACTION_COMPLETE  every page was actually read whole
    //
    // A document whose every page failed to parse has a complete manifest and
    // an empty extraction. One `complete` would have to call that false, and
    // then the manifest — which did its job perfectly — reads as broken; or
    // true, and then nothing was read and the record says it was fine.
    // A disputed page count means the universe itself is not settled, and a
    // manifest over an unsettled universe is not complete.
    manifestComplete: total > 0 && !countDisputed,
    extractionComplete: total > 0 && none.length === 0 && part.length === 0,
    // Kept because callers use it, and named so nobody reads it as the other.
    complete: total > 0 && none.length === 0 && part.length === 0,
    completeMeans: "EXTRACTION_COMPLETE",

    // X-01. A page-level boolean cannot say which page, so the states travel
    // per page and a caller never has to infer one from an aggregate.
    pageStates: freeze(Object.fromEntries(
      Array.from({ length: total }, (_, i) => [i + 1, coverageOf(i + 1)]),
    )),

    // The sentence the manifest exists for.
    unparsedIsNotEmpty: true,
    paStatus: none.length > 0 || part.length > 0 ? PA_STATUS.PA_EXTRACTION_FAILED : null,
    line: total === 0
      ? "no page count was established · coverage cannot be stated"
      : countDisputed
        ? `the document declares ${declared} pages and ${given} were returned · coverage is stated over ${total} and the count itself is unsettled`
        : none.length === 0 && part.length === 0
          ? `all ${total} pages were read`
        : `${whole.length} of ${total} pages read whole, ${part.length} in part, ${none.length} not at all · what is not here was not read, which is not the same as not written`,
    note,
  });
}

/**
 * PA-02's output.
 */
export function extractStructure({
  documentId = null, pages = 0, blocks = [], figures = [], tables = [],
  references = [], ambiguous = [], parsedPages = [], partialPages = [],
} = {}) {
  const coverage = coverageManifest({ pages, parsed: parsedPages, partial: partialPages, documentId });
  const bl = Array.isArray(blocks) ? blocks : [];
  return freeze({
    kind: "STRUCTURE_RECORD",
    stage: "PA-02",
    documentId,
    blocks: freeze(bl),
    figures: freeze(Array.isArray(figures) ? figures : []),
    tables: freeze(Array.isArray(tables) ? tables : []),
    references: freeze(Array.isArray(references) ? references : []),
    ambiguousRegions: freeze(Array.isArray(ambiguous) ? ambiguous : []),
    coverage,
    counts: freeze({
      blocks: bl.length,
      formulae: bl.filter((b) => b.blockKind === BLOCK_KIND.FORMULA).length,
      authorsVoice: bl.filter((b) => b.voice === VOICE.AUTHORS).length,
      quoted: bl.filter((b) => b.voice === VOICE.QUOTED).length,
      undeterminedVoice: bl.filter((b) => b.voice === VOICE.UNDETERMINED).length,
      supplementary: bl.filter((b) => b.part === PROVENANCE_PART.SUPPLEMENTARY).length,
    }),
    // PA-02 closes on records existing, including records of what was not
    // read. CR-01: that is the manifest being complete, and it is not the
    // extraction being complete — which this stage never requires.
    closureMet: coverage.manifestComplete,
    closureBasis: "MANIFEST_COMPLETE",
    extractionComplete: coverage.extractionComplete,
    closureReason: coverage.manifestComplete
      ? "every page has a coverage state, and the unread ones are named"
        + (coverage.extractionComplete ? "" : " · the extraction itself is incomplete, which is recorded and is not a closure failure")
      : "no page count was established, so no coverage can be claimed",
    claimsExtracted: false,
    line: "the document has a structure · what any of it asserts is not decided here",
  });
}
