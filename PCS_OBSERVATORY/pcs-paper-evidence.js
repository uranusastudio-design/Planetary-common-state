/**
 * PA-07 · Evidence and contradiction analysis.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * This is where the two namespaces meet, and the spec's C3 table is the whole
 * of the stage. Three axes, never collapsed:
 *
 *     PA PIPELINE STATUS   what PCS managed to do
 *     SOURCE ATTRIBUTION   what the paper did
 *     PCS INTEGRITY        whether PCS said what it did
 *
 * The one rule that does the most work, and the easiest to break:
 *
 *     PA 的失敗不能被翻譯成來源的失敗
 *
 * A formula that would not come out of a scanned page is PA_EXTRACTION_FAILED.
 * Until somebody has looked at that page, nobody has the standing to say the
 * paper lacks a formula. So the source axis is **not reachable** while the PA
 * axis is unfinished: `sourceVerdict` refuses rather than returning a cautious
 * guess, because a cautious guess at this junction is how SOURCE_SILENT gets
 * written for a page PCS could not read.
 *
 * And the other half, which keeps the axes from being read as a ladder:
 *
 *     若某一軸沒有足夠證據判定,保持未判定,不得自動填 PASS
 *
 * NOT_SETTLED is a value here. It is not absence, and it is not PASS.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PA_STATUS };

export const PAPER_EVIDENCE_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-07",
  name: "EVIDENCE_ANALYSIS",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "source contradiction, gap and silence are told apart from the system's own limits",
  does_not_imply: Object.freeze([
    "a page PCS could not read is a page with nothing on it",
    "an unjudged axis passed",
    "PCS failing is the paper failing",
  ]),
});

/** The five, unchanged and not extended. This module reads them; it does not own them. */
export const SOURCE_ATTRIBUTION = Object.freeze({
  SOURCE_CONTRADICTION: "SOURCE_CONTRADICTION",
  SOURCE_INCOMPLETE: "SOURCE_INCOMPLETE",
  SOURCE_SILENT: "SOURCE_SILENT",
  DICTIONARY_LIMIT: "DICTIONARY_LIMIT",
  UNATTRIBUTED: "UNATTRIBUTED",
});

/** A value, not an absence. */
export const NOT_SETTLED = "NOT_SETTLED";

export const INTEGRITY = Object.freeze({
  PASS: "PASS",
  FAIL: "FAIL",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  NOT_SETTLED,
});

/** Did the pipeline get far enough for anyone to speak about the source? */
export const PA_COMPLETION = Object.freeze({
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  NOT_ATTEMPTED: "NOT_ATTEMPTED",
});

const freeze = (o) => Object.freeze(o);

/**
 * The gate the whole stage turns on.
 *
 * Reading the source axis is only permitted once the pipeline has actually
 * read the thing being judged.
 */
export function mayJudgeSource(paCompletion) {
  return paCompletion === PA_COMPLETION.COMPLETED;
}

/**
 * Attribute something to the source, or refuse to.
 *
 * Refusing is the common case and the important one. The returned record
 * always says which axis it is on, so that no caller can lift a PA status out
 * of it and read it as the paper's doing.
 */
export function sourceVerdict({
  paCompletion = PA_COMPLETION.NOT_ATTEMPTED, paStatus = null,
  attribution = null, evidenceSpanIds = [], detail = null,
  silenceScope = null,
} = {}) {
  if (!mayJudgeSource(paCompletion)) {
    return freeze({
      kind: "SOURCE_VERDICT",
      axis: "SOURCE_ATTRIBUTION",
      attribution: NOT_SETTLED,
      paCompletion,
      paStatus,
      refusedBecause: "PA_INCOMPLETE",
      // The sentence this module exists for.
      line: `PCS did not finish reading this${paStatus ? ` (${paStatus})` : ""} · that is PCS's state and says nothing about the source · `
        + "check the original before attributing anything to the paper",
      sourceBlamed: false,
    });
  }
  if (attribution === null || attribution === undefined) {
    return freeze({
      kind: "SOURCE_VERDICT", axis: "SOURCE_ATTRIBUTION",
      attribution: NOT_SETTLED, paCompletion, paStatus: null,
      refusedBecause: null,
      line: "the pipeline finished and nothing was refused · there is no attribution to make",
      sourceBlamed: false,
    });
  }
  if (!Object.values(SOURCE_ATTRIBUTION).includes(attribution)) {
    throw new TypeError(
      `${attribution} is not one of the five source attributions · `
      + "a PA pipeline status is not a sixth, and nothing here may add one",
    );
  }
  const anchored = (Array.isArray(evidenceSpanIds) ? evidenceSpanIds : []).filter(Boolean);
  // SOURCE_SILENT is the one that most needs its evidence: saying a paper did
  // not say something means having looked where it would have said it.
  const needsEvidence = attribution === SOURCE_ATTRIBUTION.SOURCE_SILENT
    || attribution === SOURCE_ATTRIBUTION.SOURCE_CONTRADICTION
    || attribution === SOURCE_ATTRIBUTION.SOURCE_INCOMPLETE;
  if (needsEvidence && anchored.length === 0) {
    return freeze({
      kind: "SOURCE_VERDICT", axis: "SOURCE_ATTRIBUTION",
      attribution: NOT_SETTLED, paCompletion, paStatus: null,
      refusedBecause: "NO_EVIDENCE_FOR_ATTRIBUTION",
      line: `${attribution} needs the place that was looked at · an attribution with no span is an assertion about a paper nobody checked`,
      sourceBlamed: false,
    });
  }
  // CR-04. Silence needs a searched scope, and the scope needs to know what it
  // did not cover. Nothing else in the five takes this argument, because
  // nothing else is a claim about an absence.
  if (attribution === SOURCE_ATTRIBUTION.SOURCE_SILENT) {
    const scope = silenceScope && silenceScope.kind === "SILENCE_SCOPE" ? silenceScope : null;
    if (!scope || !scope.sufficient) {
      return freeze({
        kind: "SOURCE_VERDICT", axis: "SOURCE_ATTRIBUTION",
        attribution: NOT_SETTLED, paCompletion, paStatus: null,
        refusedBecause: "NO_SILENCE_SCOPE",
        line: "SOURCE_SILENT needs the scope that was searched · "
          + (scope ? scope.scopeLine : "no scope record was given")
          + " · one span proves PCS looked there, not that the paper is silent",
        sourceBlamed: false,
      });
    }
  }
  return freeze({
    kind: "SOURCE_VERDICT", axis: "SOURCE_ATTRIBUTION",
    attribution, paCompletion, paStatus: null,
    evidenceSpanIds: freeze(anchored),
    silenceScope: attribution === SOURCE_ATTRIBUTION.SOURCE_SILENT ? silenceScope : null,
    refusedBecause: null,
    detail,
    // DICTIONARY_LIMIT is PCS's own boundary and is not the paper's fault,
    // which the record says rather than leaving to a reader.
    sourceBlamed: attribution !== SOURCE_ATTRIBUTION.DICTIONARY_LIMIT
      && attribution !== SOURCE_ATTRIBUTION.UNATTRIBUTED,
    line: attribution === SOURCE_ATTRIBUTION.SOURCE_SILENT
      ? `SOURCE_SILENT · ${silenceScope.scopeLine} · scoped silence, not silence`
      : `${attribution} · established over ${anchored.length} span(s)`,
  });
}

/**
 * Where the looking happened. CR-04 of the cross-review.
 *
 * I let SOURCE_SILENT through on a single span, and GPT's objection is the
 * whole of it: a span proves *I looked here*, not *I looked everywhere this
 * would have been said*. Unqualified silence is a claim about a whole paper
 * made from one paragraph.
 *
 *     SOURCE_SILENT WITHIN A SEARCHED SCOPE ≠ SOURCE_SILENT
 *
 * So silence carries its scope, and the scope carries what it did not cover.
 * A record whose coverage is unknown cannot support the attribution at all —
 * `sufficient` is false and `sourceVerdict` refuses.
 */
export function silenceScopeRecord({
  question = null,
  searched = [],            // the spans, sections or pages actually examined
  method = null,            // how they were searched: full text, figure captions, …
  notCovered = [],          // what this search did not reach, named
  coverageKnown = false,    // whether the search space itself is enumerable
  unreadRegions = [],       // W07 · parts of the search space PCS failed to read
} = {}) {
  const spans = (Array.isArray(searched) ? searched : []).filter(Boolean);
  const gaps = (Array.isArray(notCovered) ? notCovered : []).filter(Boolean);
  const missing = [];
  const unread = (Array.isArray(unreadRegions) ? unreadRegions : []).filter(Boolean);
  if (!question) missing.push("question");
  if (spans.length === 0) missing.push("searched");
  if (!method) missing.push("method");
  if (coverageKnown !== true) missing.push("coverageKnown");
  // W07 · a page PCS could not read is not a page the paper left blank.
  //
  // One page fails OCR, the rest come through, and the sentence is not found.
  // Reporting that as silence attributes to the authors a gap that lives in
  // PCS's reading. The unread region is PCS's state, it sits on the pipeline
  // axis, and while any of it overlaps the search space, silence cannot be
  // concluded at all.
  //
  //     UNREAD REGION INSIDE THE SEARCH SPACE ⇒ NO SILENCE VERDICT
  if (unread.length > 0) missing.push("unreadRegionsInsideScope");
  const sufficient = missing.length === 0;
  return freeze({
    kind: "SILENCE_SCOPE",
    question,
    searched: freeze(spans),
    method: sufficient ? method : null,
    notCovered: freeze(gaps),
    // Named apart from notCovered, because they are different axes. A region
    // deliberately out of scope is a decision; a region PCS could not read is
    // a pipeline failure wearing the same clothes.
    unreadRegions: freeze(unread),
    coverageKnown: coverageKnown === true,
    sufficient,
    missingFields: freeze(missing),
    // The sentence that must travel with every SOURCE_SILENT, so no reader
    // ever meets the bare word.
    scopeLine: sufficient
      ? `silent across ${spans.length} searched place(s) by ${method}`
        + (gaps.length ? ` · not searched: ${gaps.join(", ")}` : " · no unsearched region was named")
      : unread.length > 0
        ? `scope insufficient · PCS could not read ${unread.join(", ")} inside the searched space · `
          + "that is PCS's gap and not the paper's silence"
        : `scope insufficient · missing ${missing.join(", ")}`,
  });
}

/**
 * The three axes together, each able to say it has not been settled.
 *
 * This is the C3 table as a record. Reading any one axis off another is what
 * the stage is built to prevent, so they are separate fields with separate
 * states and there is no combined verdict.
 */
export function evidenceVerdict({
  subject = null,
  paCompletion = PA_COMPLETION.NOT_ATTEMPTED, paStatus = null,
  attribution = null, evidenceSpanIds = [], silenceScope = null,
  integrity = INTEGRITY.NOT_SETTLED, integrityReasons = [], detail = null,
} = {}) {
  const source = sourceVerdict({ paCompletion, paStatus, attribution, evidenceSpanIds, detail, silenceScope });
  // Integrity is about what PCS drew. If PCS has not drawn anything there is
  // nothing to judge, and that is NOT_APPLICABLE rather than PASS.
  const integrityState = Object.values(INTEGRITY).includes(integrity) ? integrity : INTEGRITY.NOT_SETTLED;
  return freeze({
    kind: "EVIDENCE_VERDICT",
    stage: "PA-07",
    subject,
    pipeline: freeze({ axis: "PA_PIPELINE", completion: paCompletion, status: paStatus }),
    source,
    representation: freeze({
      axis: "PCS_INTEGRITY",
      verdict: integrityState,
      reasons: freeze((Array.isArray(integrityReasons) ? integrityReasons : []).filter(Boolean)),
      // Never filled in for want of evidence.
      assumedPass: false,
    }),
    axesIndependent: true,
    line: [
      `pipeline ${paCompletion}${paStatus ? ` (${paStatus})` : ""}`,
      `source ${source.attribution}`,
      `representation ${integrityState}`,
    ].join(" · "),
  });
}

/**
 * The mistranslation, refused by name.
 */
export function asSourceAttribution(paStatus) {
  throw new TypeError(
    `${paStatus} is a PCS pipeline status · `
    + "not having read something is not the source having been silent about it · "
    + "finish reading, then attribute",
  );
}

/**
 * A contradiction found inside the source — which needs both sides.
 *
 * One span is a statement; a contradiction is two statements that cannot both
 * hold, so a record with one side is not one.
 */
export function sourceContradiction({ documentId = null, left = null, right = null, incompatibility = null } = {}) {
  const both = Boolean(left && right && left.spanId && right.spanId);
  if (!both || !incompatibility) {
    return freeze({
      kind: "CONTRADICTION_REFUSED",
      paStatus: PA_STATUS.PA_CHECK_INCONCLUSIVE,
      line: !both
        ? "a contradiction needs two anchored statements · one of them is missing"
        : "nothing says why these two cannot both hold · two different statements are not a contradiction",
    });
  }
  return freeze({
    kind: "SOURCE_CONTRADICTION_RECORD",
    id: `${documentId ?? "doc"}#contra:${left.spanId}|${right.spanId}`,
    left: freeze({ ...left }),
    right: freeze({ ...right }),
    incompatibility,
    attribution: SOURCE_ATTRIBUTION.SOURCE_CONTRADICTION,
    // The paper contradicting itself is a fact about the paper and not a
    // reason to discard either statement.
    bothStatementsStand: true,
    line: `two statements the paper makes that cannot both hold · ${incompatibility}`,
  });
}

/** PA-07's output. */
export function analyseEvidence({ documentId = null, verdicts = [] } = {}) {
  const vs = (Array.isArray(verdicts) ? verdicts : []).filter((v) => v && v.kind === "EVIDENCE_VERDICT");
  const blamedWithoutReading = vs.filter((v) =>
    v.pipeline.completion !== PA_COMPLETION.COMPLETED && v.source.sourceBlamed);
  const assumedPass = vs.filter((v) => v.representation.assumedPass);
  return freeze({
    kind: "EVIDENCE_RECORD",
    stage: "PA-07",
    documentId,
    verdicts: freeze(vs),
    counts: freeze({
      total: vs.length,
      pipelineIncomplete: vs.filter((v) => v.pipeline.completion !== PA_COMPLETION.COMPLETED).length,
      sourceNotSettled: vs.filter((v) => v.source.attribution === NOT_SETTLED).length,
      sourceBlamed: vs.filter((v) => v.source.sourceBlamed).length,
      integrityNotSettled: vs.filter((v) => v.representation.verdict === INTEGRITY.NOT_SETTLED).length,
    }),
    // The two ways this stage can be wrong, checked rather than trusted.
    closureMet: blamedWithoutReading.length === 0 && assumedPass.length === 0,
    closureReason: blamedWithoutReading.length > 0
      ? `${blamedWithoutReading.length} verdict(s) blame the source on something PCS never finished reading`
      : assumedPass.length > 0
        ? `${assumedPass.length} integrity verdict(s) were filled in for want of evidence`
        : "nothing is attributed to the source that PCS did not read, and no axis was passed by default",
    line: "what the paper did, what PCS failed to do, and what PCS drew are three answers · none of them is the other two",
  });
}
