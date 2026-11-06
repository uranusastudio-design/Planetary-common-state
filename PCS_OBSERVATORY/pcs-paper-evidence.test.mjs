/**
 * PA-07 · Evidence analysis.
 *
 * The spec's C3 table, as witnesses. Each row of it is a case where a system
 * that collapsed the three axes would say something false, so each row gets a
 * test naming what the false thing would have been.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_EVIDENCE_SPEC, SOURCE_ATTRIBUTION, NOT_SETTLED, INTEGRITY,
  PA_COMPLETION, PA_STATUS,
  mayJudgeSource, sourceVerdict, evidenceVerdict, asSourceAttribution, silenceScopeRecord,
  sourceContradiction, analyseEvidence,
} from "./pcs-paper-evidence.js";

// A silence that knows where it looked. CR-04 requires one of these before any
// SOURCE_SILENT is allowed to stand.
const scope = (over = {}) => silenceScopeRecord({
  question: "is the initial condition stated anywhere?",
  searched: ["s:p3:2", "s:p4:1", "appendix A"],
  method: "full text, figure captions and appendices",
  notCovered: ["the supplementary data file, which PCS does not hold"],
  coverageKnown: true, ...over,
});

// ---------------------------------------------------------------------------
// 1 · C3 row by row
// ---------------------------------------------------------------------------

test("a scanned formula PCS could not parse says nothing about the source", () => {
  // The row: PA_EXTRACTION_FAILED / 不判定 / 不執行.
  // The false thing a collapsed system would say: "the paper has no formula".
  const v = evidenceVerdict({
    subject: "eq on p7",
    paCompletion: PA_COMPLETION.FAILED,
    paStatus: PA_STATUS.PA_EXTRACTION_FAILED,
    // Even if a caller offers an attribution here, it is not taken.
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT,
    integrity: INTEGRITY.NOT_APPLICABLE,
  });
  assert.equal(v.source.attribution, NOT_SETTLED);
  assert.equal(v.source.refusedBecause, "PA_INCOMPLETE");
  assert.equal(v.source.sourceBlamed, false);
  assert.match(v.source.line, /says nothing about the source/);
  assert.equal(v.representation.verdict, INTEGRITY.NOT_APPLICABLE);
  assert.equal(mayJudgeSource(PA_COMPLETION.FAILED), false);
});

test("a paper that really does not define a parameter is SOURCE_SILENT, with the place that was looked at", () => {
  // The row: PA 解析完成 / SOURCE_SILENT / 依 PCS 行為另判.
  const v = evidenceVerdict({
    subject: "initial condition",
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT,
    evidenceSpanIds: ["s:p3:2", "s:p4:1"],
    silenceScope: scope(),
    integrity: INTEGRITY.NOT_SETTLED,
  });
  assert.equal(v.source.attribution, SOURCE_ATTRIBUTION.SOURCE_SILENT);
  assert.equal(v.source.sourceBlamed, true);
  assert.equal(v.source.evidenceSpanIds.length, 2);
  // CR-04: it never reads as bare silence, and it names what it did not reach.
  assert.match(v.source.line, /scoped silence, not silence/);
  assert.match(v.source.silenceScope.scopeLine, /not searched: the supplementary data file/);
  // The integrity axis stays unsettled rather than passing along with it.
  assert.equal(v.representation.verdict, INTEGRITY.NOT_SETTLED);
  assert.equal(v.representation.assumedPass, false);

  // Fires: the same attribution with nothing to point at is refused. Saying a
  // paper did not say something means having looked where it would have.
  const unlooked = sourceVerdict({
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT, evidenceSpanIds: [], silenceScope: scope(),
  });
  assert.equal(unlooked.attribution, NOT_SETTLED);
  assert.equal(unlooked.refusedBecause, "NO_EVIDENCE_FOR_ATTRIBUTION");
  assert.match(unlooked.line, /an assertion about a paper nobody checked/);
});

test("a legal object the dictionary cannot draw is PCS's limit, not the paper's fault", () => {
  // The row: PA 解析完成 / DICTIONARY_LIMIT / 不得假裝已表示.
  const v = evidenceVerdict({
    subject: "a 7-manifold",
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.DICTIONARY_LIMIT,
    integrity: INTEGRITY.NOT_APPLICABLE,
  });
  assert.equal(v.source.attribution, SOURCE_ATTRIBUTION.DICTIONARY_LIMIT);
  assert.equal(v.source.sourceBlamed, false, "a roadmap boundary is not an accusation");
  // And it needs no span, because it is a statement about the dictionary.
  assert.equal(v.source.refusedBecause, null);
});

test("PCS drawing the wrong identity fails on PCS's axis and on no one else's", () => {
  // The row: PA 成功 / 無來源拒絕 / FAIL.
  const v = evidenceVerdict({
    subject: "figure 2",
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: null,
    integrity: INTEGRITY.FAIL,
    integrityReasons: ["two source records drawn as one point"],
  });
  assert.equal(v.source.attribution, NOT_SETTLED);
  assert.match(v.source.line, /nothing was refused · there is no attribution to make/);
  assert.equal(v.source.sourceBlamed, false);
  assert.equal(v.representation.verdict, INTEGRITY.FAIL);
  assert.equal(v.representation.reasons.length, 1);
});

test("an unresolved referent leaves the source axis alone and forbids the merge", () => {
  // The row: PA_REFERENT_AMBIGUOUS / 暫不判定 / 不准合併.
  const v = evidenceVerdict({
    subject: "T in §2 and T in §5",
    paCompletion: PA_COMPLETION.FAILED,
    paStatus: PA_STATUS.PA_REFERENT_AMBIGUOUS,
    integrity: INTEGRITY.NOT_SETTLED,
  });
  assert.equal(v.source.attribution, NOT_SETTLED);
  assert.equal(v.pipeline.status, PA_STATUS.PA_REFERENT_AMBIGUOUS);
  assert.equal(v.representation.verdict, INTEGRITY.NOT_SETTLED);
  assert.ok(PAPER_EVIDENCE_SPEC.does_not_imply.includes("PCS failing is the paper failing"));
});

// ---------------------------------------------------------------------------
// 2 · The axes are three answers, not one ladder
// ---------------------------------------------------------------------------

test("an axis with no evidence stays unsettled and is never filled in with PASS", () => {
  const v = evidenceVerdict({ subject: "x", paCompletion: PA_COMPLETION.COMPLETED });
  assert.equal(v.source.attribution, NOT_SETTLED);
  assert.equal(v.representation.verdict, INTEGRITY.NOT_SETTLED);
  assert.equal(v.representation.assumedPass, false);
  assert.equal(v.axesIndependent, true);
  // NOT_SETTLED is a value, not an absence.
  assert.equal(typeof NOT_SETTLED, "string");
  assert.equal(INTEGRITY.NOT_SETTLED, NOT_SETTLED);
});

test("no PA status can be restated as a source attribution, and no sixth may be added", () => {
  assert.throws(() => asSourceAttribution(PA_STATUS.PA_EXTRACTION_FAILED), /is a PCS pipeline status/);
  assert.throws(() => asSourceAttribution(PA_STATUS.PA_EXTRACTION_FAILED), /finish reading, then attribute/);

  assert.throws(
    () => sourceVerdict({ paCompletion: PA_COMPLETION.COMPLETED, attribution: "PA_EXTRACTION_FAILED", evidenceSpanIds: ["s:1"] }),
    /not one of the five source attributions/,
  );
  assert.throws(
    () => sourceVerdict({ paCompletion: PA_COMPLETION.COMPLETED, attribution: "SOURCE_EVIDENCE", evidenceSpanIds: ["s:1"] }),
    /a PA pipeline status is not a sixth/,
  );
  assert.equal(Object.keys(SOURCE_ATTRIBUTION).length, 5);
});

// ---------------------------------------------------------------------------
// 3 · A contradiction needs two sides and a reason
// ---------------------------------------------------------------------------

test("two different statements are not a contradiction until something says why", () => {
  const left = { spanId: "s:p2:1", text: "Re = 1800" };
  const right = { spanId: "s:p9:3", text: "Re = 4500" };

  const bare = sourceContradiction({ documentId: "d", left, right });
  assert.equal(bare.kind, "CONTRADICTION_REFUSED");
  assert.match(bare.line, /two different statements are not a contradiction/);

  const oneSided = sourceContradiction({ documentId: "d", left, incompatibility: "different values" });
  assert.equal(oneSided.kind, "CONTRADICTION_REFUSED");
  assert.match(oneSided.line, /one of them is missing/);

  // Does not fire: both sides, anchored, with the incompatibility stated.
  const real = sourceContradiction({
    documentId: "d", left, right,
    incompatibility: "the same experiment is given two Reynolds numbers",
  });
  assert.equal(real.kind, "SOURCE_CONTRADICTION_RECORD");
  assert.equal(real.attribution, SOURCE_ATTRIBUTION.SOURCE_CONTRADICTION);
  assert.equal(real.bothStatementsStand, true, "the paper contradicting itself is not a reason to discard either half");
});

// ---------------------------------------------------------------------------
// 4 · The stage, and the two ways it can be wrong
// ---------------------------------------------------------------------------

test("the stage fails when the source is blamed for something PCS never read", () => {
  const honest = analyseEvidence({
    documentId: "d",
    verdicts: [
      evidenceVerdict({ subject: "a", paCompletion: PA_COMPLETION.FAILED, paStatus: PA_STATUS.PA_EXTRACTION_FAILED }),
      evidenceVerdict({ subject: "b", paCompletion: PA_COMPLETION.COMPLETED, attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT, evidenceSpanIds: ["s:1"], silenceScope: scope() }),
    ],
  });
  assert.equal(honest.counts.pipelineIncomplete, 1);
  assert.equal(honest.counts.sourceBlamed, 1);
  assert.equal(honest.closureMet, true);
  assert.match(honest.closureReason, /nothing is attributed to the source that PCS did not read/);

  // Fires: a verdict hand-built to blame the source on an unfinished read.
  const forged = Object.freeze({
    kind: "EVIDENCE_VERDICT", stage: "PA-07", subject: "c",
    pipeline: Object.freeze({ axis: "PA_PIPELINE", completion: PA_COMPLETION.FAILED, status: PA_STATUS.PA_EXTRACTION_FAILED }),
    source: Object.freeze({ kind: "SOURCE_VERDICT", axis: "SOURCE_ATTRIBUTION", attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT, sourceBlamed: true }),
    representation: Object.freeze({ axis: "PCS_INTEGRITY", verdict: INTEGRITY.NOT_SETTLED, reasons: Object.freeze([]), assumedPass: false }),
    axesIndependent: true, line: "",
  });
  const bad = analyseEvidence({ documentId: "d", verdicts: [forged] });
  assert.equal(bad.closureMet, false);
  assert.match(bad.closureReason, /blame the source on something PCS never finished reading/);
});

test("the spec is PROPOSED, and the three axes stay three", () => {
  assert.equal(PAPER_EVIDENCE_SPEC.frozen_on, null);
  assert.ok(PAPER_EVIDENCE_SPEC.does_not_imply.includes("an unjudged axis passed"));
  const v = evidenceVerdict({ subject: "x", paCompletion: PA_COMPLETION.NOT_ATTEMPTED });
  assert.equal(v.pipeline.axis, "PA_PIPELINE");
  assert.equal(v.source.axis, "SOURCE_ATTRIBUTION");
  assert.equal(v.representation.axis, "PCS_INTEGRITY");
  assert.match(v.line, /pipeline NOT_ATTEMPTED · source NOT_SETTLED · representation NOT_SETTLED/);
});

// ---------------------------------------------------------------------------
// CR-04 · silence is scoped, or it is not silence
// ---------------------------------------------------------------------------

test("silence without a searched scope is refused, however many spans it has", () => {
  const args = {
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT,
    evidenceSpanIds: ["s:p3:2", "s:p4:1", "s:p9:3"],
  };

  // Fires: three spans, no scope. Three places looked at is still not a
  // statement about everywhere it would have been said.
  const bare = sourceVerdict(args);
  assert.equal(bare.attribution, NOT_SETTLED);
  assert.equal(bare.refusedBecause, "NO_SILENCE_SCOPE");
  assert.match(bare.line, /not that the paper is silent/);
  assert.equal(bare.sourceBlamed, false);

  // Fires: a scope that does not know its own coverage cannot support it.
  const unknown = sourceVerdict({ ...args, silenceScope: scope({ coverageKnown: false }) });
  assert.equal(unknown.attribution, NOT_SETTLED);
  assert.equal(unknown.refusedBecause, "NO_SILENCE_SCOPE");
  assert.match(unknown.line, /missing coverageKnown/);

  // Does not fire: with a sufficient scope the attribution stands.
  const ok = sourceVerdict({ ...args, silenceScope: scope() });
  assert.equal(ok.attribution, SOURCE_ATTRIBUTION.SOURCE_SILENT);
  assert.equal(ok.sourceBlamed, true);

  // And the other four never gained a scope requirement — only an absence
  // claim needs one.
  const contra = sourceVerdict({
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_CONTRADICTION, evidenceSpanIds: ["s:1", "s:2"],
  });
  assert.equal(contra.attribution, SOURCE_ATTRIBUTION.SOURCE_CONTRADICTION);
  assert.equal(contra.silenceScope, null);
});

test("a scope record says what it is missing rather than passing quietly", () => {
  const thin = silenceScopeRecord({ question: "is τ defined?", searched: ["s:1"] });
  assert.equal(thin.sufficient, false);
  assert.deepEqual([...thin.missingFields].sort(), ["coverageKnown", "method"]);
  assert.match(thin.scopeLine, /scope insufficient/);

  // A search that names no unsearched region says so, rather than implying
  // that it covered everything.
  const whole = scope({ notCovered: [] });
  assert.equal(whole.sufficient, true);
  assert.match(whole.scopeLine, /no unsearched region was named/);
});

// ---------------------------------------------------------------------------
// W07 · a page PCS could not read is not a page the paper left blank
// ---------------------------------------------------------------------------

test("one failed page inside the search space blocks the silence verdict", () => {
  // Fires: pages 2 through 9 read, page 7 failed OCR, and the definition was
  // not found. The honest statement is that PCS did not read page 7 — not
  // that the paper never defines it.
  const partial = silenceScopeRecord({
    question: "is the boundary condition stated anywhere?",
    searched: ["p2", "p3", "p4", "p5", "p6", "p8", "p9"],
    method: "full text and figure captions",
    coverageKnown: true,
    unreadRegions: ["p7 · OCR failed"],
  });
  assert.equal(partial.sufficient, false);
  assert.deepEqual([...partial.unreadRegions], ["p7 · OCR failed"]);
  assert.match(partial.scopeLine, /that is PCS's gap and not the paper's silence/);

  const refused = sourceVerdict({
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT,
    evidenceSpanIds: ["p2", "p3", "p4"],
    silenceScope: partial,
  });
  assert.equal(refused.attribution, NOT_SETTLED);
  assert.equal(refused.refusedBecause, "NO_SILENCE_SCOPE");
  assert.equal(refused.sourceBlamed, false);

  // Does not fire: page 7 read on a second pass, nothing unread remains, and
  // the silence now stands — scoped, as always.
  const complete = silenceScopeRecord({
    question: "is the boundary condition stated anywhere?",
    searched: ["p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9"],
    method: "full text and figure captions",
    coverageKnown: true,
    unreadRegions: [],
  });
  assert.equal(complete.sufficient, true);
  const stands = sourceVerdict({
    paCompletion: PA_COMPLETION.COMPLETED,
    attribution: SOURCE_ATTRIBUTION.SOURCE_SILENT,
    evidenceSpanIds: ["p2"],
    silenceScope: complete,
  });
  assert.equal(stands.attribution, SOURCE_ATTRIBUTION.SOURCE_SILENT);

  // And an out-of-scope region is not the same thing: a supplement PCS never
  // held is a named gap, not a failed read, and it does not block the verdict.
  const outOfScope = silenceScopeRecord({
    question: "is the boundary condition stated anywhere?",
    searched: ["p2", "p3"], method: "full text", coverageKnown: true,
    notCovered: ["the supplementary file, which PCS does not hold"],
  });
  assert.equal(outOfScope.sufficient, true);
  assert.equal(outOfScope.unreadRegions.length, 0);
});
