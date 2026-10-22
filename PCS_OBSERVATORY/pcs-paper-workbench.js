/**
 * PCS · Paper Analysis workbench
 *
 * The eight paper modules have existed, tested, for a long time, and until
 * now not one of them was loaded by any page. Everything they can do, a
 * user could not reach. This module is the orchestration that makes them
 * reachable, and it is kept pure so the page is only rendering.
 *
 * What it does NOT do, stated here rather than discovered later:
 *
 *   it does not extract anything from a PDF
 *
 * There is no extractor in the browser, so a passage arrives because a
 * reader pasted it. That makes its span USER_ASSERTED, not extracted — a
 * different thing, and the difference is carried rather than smoothed over.
 * Calling a pasted line an extracted span would be the same error as
 * fabricating a documentId.
 *
 * The two axes stay apart throughout:
 *   SOURCE ATTRIBUTION   what the paper does or does not say
 *   PCS PIPELINE STATUS  what PCS managed to do
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  BLOCK_KIND, VOICE, block, formulaWithNumber,
} from "./pcs-paper-structure.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  formulaInspection, mathCheck, openQuestion, CHECK_SUBJECT, CHECK_RESULT, EXTRACTION_STATUS,
} from "./pcs-paper-mathematics.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  claimRecord, CLAIM_TYPE, ORIGIN, POLARITY, MODALITY,
} from "./pcs-paper-claims.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  evidenceVerdict, PA_COMPLETION, INTEGRITY, SOURCE_ATTRIBUTION,
} from "./pcs-paper-evidence.js?v=closure-walks-offgraph-v45-ff5c8e6c";

const freeze = Object.freeze;

export const PAPER_WORKBENCH_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PW-01",
  name: "PAPER_ANALYSIS_WORKBENCH",
  version: "0.1-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  extractsPdf: false,
  closure_condition:
    "a reader can reach the paper modules from a page, every span says whether it was "
    + "extracted or asserted, and the two axes are never merged into one verdict",
  does_not_imply: freeze([
    "a pasted passage has been located in the paper",
    "PCS read the PDF",
    "an analysis of a passage is an analysis of the paper",
  ]),
});

/** Where a span came from. The distinction this workbench turns on. */
export const SPAN_ORIGIN = freeze({
  // An extractor found it at a place in the document.
  EXTRACTED: "EXTRACTED",
  // A reader pasted it and said where it is. PCS has not looked.
  USER_ASSERTED: "USER_ASSERTED",
});

/** What the workbench can and cannot reach today. Shown, not hidden. */
export const CAPABILITIES = freeze([
  freeze({ id: "PASTE", label: "貼一段文字和一條公式 / Paste a passage and a formula", state: "AVAILABLE",
    detail: "文字由你提供,位置也由你說 / you supply the text and say where it is" }),
  freeze({ id: "STRUCTURE", label: "判斷這是什麼、誰在說 / Classify the block and the voice", state: "AVAILABLE",
    detail: "作者自己的話還是引用,以及這是哪一種段落 / the authors' own words versus quoted, and what kind of block it is" }),
  freeze({ id: "FORMULA", label: "檢查公式 / Inspect the formula", state: "AVAILABLE",
    detail: "PCS 讀得出什麼,以及每一個它做不到的檢查 / what PCS can read, and every check it could not make" }),
  freeze({ id: "CLAIM", label: "記下肯定否定與口氣 / Record polarity and modality", state: "AVAILABLE",
    detail: "肯定還是否定、直說還是保留 —— 文本沒說的就不填 / affirmed or negated, asserted or hedged; left blank where the text does not say" }),
  freeze({ id: "EVIDENCE", label: "這篇論文有沒有講 / Source attribution verdict", state: "AVAILABLE",
    detail: "包括它拒絕回答的時候 —— 要說「論文沒提」得先有搜過的範圍 / including its refusals: saying the paper is silent needs a searched scope first" }),
  freeze({ id: "PDF_EXTRACTION", label: "讀這份 PDF 本身 / Read the PDF itself", state: "UNSUPPORTED",
    detail: "這裡沒有抽取器 · 貼進來的一行永遠算你貼的,不算從論文讀出來的 / "
      + "no extractor runs here; a pasted line is always yours, never read out of the paper" }),
  freeze({ id: "BINDING", label: "把公式綁到字典條目 / Bind a formula to a dictionary entry", state: "PENDING",
    detail: "綁定器寫好了、關卡也測過了,接上去要等手動輸入身分那條裁定 / "
      + "the binder exists and its gates are tested; wiring it waits on the manual-input identity ruling" }),
]);

/* ------------------------------------------------------------------ *
 * reading the passage
 * ------------------------------------------------------------------ */

const NEGATION = /\b(not|no|never|cannot|can't|does not|do not|is not|are not|without|fails to)\b|不|沒有|未|無法/i;
const HEDGE = /\b(may|might|could|suggests?|appears?|seems?|likely|possibly|we believe|expect)\b|可能|似乎|或許|推測/i;
const CONDITIONAL = /\b(if|when|provided that|assuming|under the condition|whenever)\b|若|假設|在.*條件下/i;
const CONJECTURE = /\b(conjecture|we conjecture|it is conjectured|open problem|remains open)\b|猜想|仍未解決/i;
const QUOTED = /^\s*["“'「『]|\bas .* (writes|notes|argues|observes)\b|根據|引用/i;

/**
 * Read polarity and modality off the text.
 *
 * Deliberately shallow, and reported as shallow: these are regular
 * expressions over a sentence, not an understanding of it. Where the text
 * does not say, the answer is UNDETERMINED rather than a guess, because an
 * undetermined modality is a fact about the sentence and a guessed one is a
 * fact PCS invented.
 */
export function readVoiceAndModality(text) {
  const t = typeof text === "string" ? text : "";
  const negated = NEGATION.test(t);
  const modality = CONJECTURE.test(t) ? MODALITY.CONJECTURED
    : CONDITIONAL.test(t) ? MODALITY.CONDITIONAL
      : HEDGE.test(t) ? MODALITY.HEDGED
        : t.trim() ? MODALITY.ASSERTED : MODALITY.UNDETERMINED;
  return freeze({
    kind: "SHALLOW_READING",
    polarity: t.trim() === "" ? POLARITY.UNDETERMINED : (negated ? POLARITY.NEGATED : POLARITY.AFFIRMED),
    modality,
    voice: QUOTED.test(t) ? VOICE.QUOTED : (t.trim() ? VOICE.AUTHORS : VOICE.UNDETERMINED),
    // Said on every reading. A regular expression is not comprehension.
    method: "surface patterns over one sentence",
    isUnderstanding: false,
  });
}

/**
 * Analyse one pasted passage.
 *
 * Returns the pieces separately — structure, formula, claim, evidence — and
 * never one combined verdict, because the two axes answer different
 * questions and a single badge would merge them.
 */
export function analysePassage({
  documentId = null, passage = "", formula = "", formulaNumber = null,
  page = null, spanOrigin = SPAN_ORIGIN.USER_ASSERTED,
} = {}) {
  const hasDoc = typeof documentId === "string" && documentId.trim() !== "";
  const hasPassage = typeof passage === "string" && passage.trim() !== "";
  const hasFormula = typeof formula === "string" && formula.trim() !== "";

  if (!hasDoc) {
    return freeze({
      kind: "PAPER_ANALYSIS",
      ready: false,
      reason: "NO_DOCUMENT_ID",
      line: "這條路是來源綁定的,需要一個論文識別 · PCS 不會替它捏一個",
      capabilities: CAPABILITIES,
    });
  }
  if (!hasPassage && !hasFormula) {
    return freeze({
      kind: "PAPER_ANALYSIS",
      ready: false,
      reason: "NOTHING_PASTED",
      line: "還沒有貼入任何段落或公式",
      capabilities: CAPABILITIES,
    });
  }

  // A span the reader asserted. The id records that, so nothing downstream
  // can read it as something an extractor found.
  const spanId = `${spanOrigin.toLowerCase()}:${documentId}:${page ?? "page?"}:1`;
  const reading = readVoiceAndModality(passage);

  const structure = hasPassage
    ? block({
      documentId, kind: BLOCK_KIND.BODY, text: passage, page,
      voice: reading.voice, spanId, method: "user-pasted",
    })
    : null;

  const numbered = hasFormula
    ? formulaWithNumber({
      expression: formula, number: formulaNumber, page, documentId, method: "user-pasted",
    })
    : null;

  /*
   * Every check PCS did not make is listed as an open question rather than
   * left out. An inspection with no open questions would read as an
   * inspection that found nothing missing.
   */
  const open = hasFormula
    ? [
      openQuestion({ subject: CHECK_SUBJECT.SYMBOL_DEFINED, spanId,
        why: "沒有從論文抽取符號定義 · 這裡沒有抽取器" }),
      openQuestion({ subject: CHECK_SUBJECT.ASSUMPTION_STATED, spanId,
        why: "論文的假設沒有被讀入" }),
      openQuestion({ subject: CHECK_SUBJECT.DIMENSIONS, spanId,
        why: "沒有單位資訊,量綱檢查做不了" }),
    ]
    : [];

  const inspection = hasFormula
    ? formulaInspection({
      documentId, spanId, expression: formula,
      parsed: false, parseMethod: "none · 這裡沒有解析器", checks: [], open,
    })
    : null;

  const claim = hasPassage
    ? claimRecord({
      documentId, text: passage, spanIds: [spanId],
      type: CLAIM_TYPE.UNDETERMINED, origin: ORIGIN.SOURCE_EVIDENCE,
      polarity: reading.polarity, modality: reading.modality,
    })
    : null;

  /*
   * No extraction was attempted, so the source question cannot be judged.
   * NOT_ATTEMPTED is the honest completion state, and the verdict module
   * refuses an attribution on it — which is the behaviour, not a limitation
   * to apologise for.
   */
  const evidence = evidenceVerdict({
    subject: documentId,
    paCompletion: PA_COMPLETION.NOT_ATTEMPTED,
    paStatus: null,
    attribution: null,
    evidenceSpanIds: [spanId],
    integrity: INTEGRITY.NOT_APPLICABLE,
    detail: "沒有抽取,所以沒有可判定的來源歸因",
  });

  return freeze({
    kind: "PAPER_ANALYSIS",
    ready: true,
    documentId,
    spanId,
    spanOrigin,
    // The sentence the whole page turns on.
    spanIsExtracted: spanOrigin === SPAN_ORIGIN.EXTRACTED,
    reading,
    structure,
    formula: numbered,
    inspection,
    claim,
    evidence,
    capabilities: CAPABILITIES,
    /*
     * Two axes, read off the verdict's own fields rather than off names I
     * assumed. evidenceVerdict already separates `source` from
     * `representation` and states `axesIndependent`; this reuses that
     * instead of asserting the same thing a second way.
     */
    axes: freeze({
      sourceAttribution: evidence.source?.attribution ?? null,
      sourceAttributionSettled: Boolean(evidence.source?.attribution)
        && evidence.source.attribution !== "NOT_SETTLED",
      sourceRefusedBecause: evidence.source?.refusedBecause ?? null,
      pcsIntegrity: evidence.representation?.verdict ?? null,
      /*
       * NOT the inspection's own extractionStatus.
       *
       * That field answers "is there an expression here to inspect", and it
       * reads EXTRACTED whenever one was supplied — including when a human
       * supplied it. Forwarding it as the pipeline axis put EXTRACTED on
       * screen next to a span marked USER_ASSERTED, which is the page
       * contradicting itself about the one thing it exists to say.
       *
       * PCS extracted nothing here, so the axis says so.
       */
      pcsPipeline: spanOrigin === SPAN_ORIGIN.EXTRACTED
        ? (inspection?.extractionStatus ?? EXTRACTION_STATUS.NOT_EXTRACTED)
        : EXTRACTION_STATUS.NOT_EXTRACTED,
      pcsExtractedNothing: spanOrigin !== SPAN_ORIGIN.EXTRACTED,
      merged: evidence.axesIndependent === false,
    }),
    /*
     * The summary line used to print the span's identifier. It was the last
     * place one survived, and it survived because it is assembled text
     * rather than a labelled row — the places identifiers hide are the ones
     * nobody thinks to check.
     */
    line: `${documentId} · 貼進來的一段不是從論文抽出來的一段 · `
      + "這一頁分析的是這段文字,不是這篇論文 / "
      + "a pasted passage is not a passage read out of the paper; this page analyses the text, not the paper",
  });
}
