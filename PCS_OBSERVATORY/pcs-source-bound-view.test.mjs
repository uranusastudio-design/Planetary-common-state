/**
 * PA-09E Phase B · the paper's values in a viewer, and the dials.
 *
 * PV-03 through PV-16 of the integration contract. The hardest of them is
 * PV-09: dragging a parameter back to where it started answers one question
 * and must not answer the other.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  SOURCE_BOUND_SPEC, VIEW_MODE, VALUE_IDENTITY, SESSION_HISTORY, BOUND_REFUSAL,
  sourceBaseline, parameterVariant, resetToSource,
  sourceBoundGate, refusalScreen, exportProvenance,
} from "./pcs-source-bound-view.js";
import { ATTRIBUTION } from "./pcs-primitive-source-binding.js";
import { PA_STATUS } from "./pcs-paper-ingestion.js";

const base = (over = {}) => sourceBaseline({
  documentId: "d", documentVersion: "v1", sourceSpanIds: ["s:p4:2"],
  referentId: "r:u", dictionaryEntryId: "3D.PRIMITIVE.TRAJECTORY",
  viewerVersion: "trajectory-1.0",
  sourceParameterValues: { samples: 129, tEnd: 6.283, radius: 1 },
  units: { tEnd: "second", radius: "metre" },
  parameterMapping: { tEnd: "TIME_DOMAIN_END", radius: "RADIUS" },
  transformVersion: "t-1", ...over,
});

// ---------------------------------------------------------------------------
// PV-07 · the baseline is not a thing a slider can reach
// ---------------------------------------------------------------------------

test("PV-07 · moving a parameter never writes the baseline", () => {
  const b = base();
  assert.equal(b.sufficient, true);
  assert.equal(b.immutable, true);
  const before = JSON.stringify(b.sourceParameterValues);

  const v = parameterVariant(b, { changes: [{ parameter: "radius", to: 5 }] });
  // Fires: the variant moved and the baseline did not.
  assert.equal(v.currentParameterValues.radius, 5);
  assert.equal(b.sourceParameterValues.radius, 1);
  assert.equal(JSON.stringify(b.sourceParameterValues), before);
  assert.equal(v.parentBaselineId, b.baselineId);

  // And the record is frozen, so a caller cannot reach in either.
  assert.throws(() => { "use strict"; b.sourceParameterValues.radius = 9; }, TypeError);
});

test("a baseline missing what it needs is not a baseline, and nothing departs from it", () => {
  const thin = sourceBaseline({ documentId: "d", documentVersion: "v1" });
  assert.equal(thin.sufficient, false);
  assert.equal(thin.baselineId, null);
  assert.match(thin.line, /not a baseline · missing/);
  assert.throws(() => parameterVariant(thin, { changes: [] }), /not usable/);
  // Using the paper's numbers is not what makes a picture observational.
  assert.equal(base().observationDerived, false);
  assert.equal(base().paperVerified, false);
});

// ---------------------------------------------------------------------------
// PV-08, PV-09 · two questions, two answers
// ---------------------------------------------------------------------------

test("PV-08 · a moved parameter is a variant and is not labelled SOURCE VALUES", () => {
  const v = parameterVariant(base(), { changes: [{ parameter: "radius", to: 5 }] });
  assert.equal(v.valueIdentity, VALUE_IDENTITY.MOVED_FROM_SOURCE);
  assert.equal(v.sessionHistory, SESSION_HISTORY.MODIFIED_SESSION);
  assert.equal(v.evidenceIdentity, "USER-MODIFIED PARAMETER VARIANT");
  assert.notEqual(v.evidenceIdentity, "SOURCE VALUES");
  // The four things a slider movement is not.
  assert.equal(v.sourceExtracted, false);
  assert.equal(v.sourceObserved, false);
  assert.equal(v.sourceVerified, false);
  assert.equal(v.isADerivation, false);
});

test("PV-09 · dragging back to the source answers where the dials are, not whether they moved", () => {
  const b = base();
  const v = parameterVariant(b, {
    changes: [{ parameter: "radius", to: 5 }, { parameter: "radius", to: 1 }],
  });

  // Fires: the values are the source's again.
  assert.equal(v.valueIdentity, VALUE_IDENTITY.AT_SOURCE_VALUES);
  assert.deepEqual([...v.changedParameters], []);
  // And does not fire: the visit happened, and the record says so.
  assert.equal(v.sessionHistory, SESSION_HISTORY.MODIFIED_SESSION);
  assert.equal(v.returnedToSource, true);
  assert.notEqual(v.sessionHistory, SESSION_HISTORY.UNMODIFIED_SESSION);
  assert.equal(v.changeSequence.length, 2);

  // The reader's own four lines.
  assert.match(v.line, /CURRENT VALUES: AT SOURCE VALUES/);
  assert.match(v.line, /SESSION HISTORY: MODIFIED · RETURNED TO SOURCE/);
  assert.match(v.line, /radius: 1 → 5 → 1/);

  // Does not fire: an untouched viewer is unmodified on both axes.
  const untouched = parameterVariant(b, { changes: [] });
  assert.equal(untouched.valueIdentity, VALUE_IDENTITY.AT_SOURCE_VALUES);
  assert.equal(untouched.sessionHistory, SESSION_HISTORY.UNMODIFIED_SESSION);
  assert.equal(untouched.evidenceIdentity, "SOURCE VALUES");
});

// ---------------------------------------------------------------------------
// PV-10 · RESET is a way back, not a way to un-happen
// ---------------------------------------------------------------------------

test("PV-10 · reset restores the values and keeps the history", () => {
  const b = base();
  const moved = parameterVariant(b, { changes: [{ parameter: "radius", to: 5 }, { parameter: "samples", to: 12 }] });
  assert.equal(moved.changedParameters.length, 2);

  const r = resetToSource(moved);
  assert.equal(r.valueIdentity, VALUE_IDENTITY.AT_SOURCE_VALUES);
  assert.deepEqual([...r.changedParameters], []);
  // Fires: the history survives the reset. A reset that cleared it would be
  // the one operation here capable of laundering evidence.
  assert.equal(r.sessionHistory, SESSION_HISTORY.MODIFIED_SESSION);
  assert.equal(r.historyPreserved, true);
  assert.equal(r.changeSequence.length, 2);
  assert.equal(r.baselineRewritten, false);
  assert.equal(r.parentBaselineId, b.baselineId);
  assert.match(r.line, /RESET: Source baseline restored/);
  assert.match(r.evidenceIdentity, /RETURNED TO SOURCE/);

  assert.throws(() => resetToSource(null), /no variant to reset/);
});

// ---------------------------------------------------------------------------
// PV-03, PV-05, PV-06, PV-12 · the gate, and the specimen that stays open
// ---------------------------------------------------------------------------

test("PV-03 · missing a required parameter refuses the source-bound view", () => {
  const b = base({ sourceParameterValues: { samples: 129 } });
  const gate = sourceBoundGate({ baseline: b, admitted: true, requiredParameters: ["samples", "tEnd"] });
  assert.equal(gate.allowed, false);
  assert.ok(gate.refusals.includes(BOUND_REFUSAL.PARAMETERS_INCOMPLETE));
  assert.equal(gate.mode, VIEW_MODE.DICTIONARY_SPECIMEN);

  const screen = refusalScreen(gate);
  assert.match(screen.reasons[0].text, /PCS 不會替論文填入數值/);
  assert.equal(screen.blamesSource, false);
  // PV-12: the specimen is still there, and is still the dictionary's object.
  assert.equal(gate.specimenStillAvailable, true);
  assert.equal(screen.fallbackLabel, "View dictionary specimen");
  assert.match(screen.fallbackNote, /其中的數值不是論文數值/);

  // Does not fire: everything present and admitted.
  const ok = sourceBoundGate({ baseline: base(), admitted: true, requiredParameters: ["samples", "tEnd"] });
  assert.equal(ok.allowed, true);
  assert.equal(ok.mode, VIEW_MODE.SOURCE_BOUND);
  assert.equal(refusalScreen(ok), null);
});

test("PV-05, PV-06 · each refusal says whose limit it is, and never 'the source is wrong'", () => {
  const cases = [
    [{ attribution: ATTRIBUTION.DICTIONARY_LIMIT }, BOUND_REFUSAL.DICTIONARY_LIMIT, /工具能力限制,不代表論文錯誤/],
    [{ attribution: ATTRIBUTION.UNATTRIBUTED }, BOUND_REFUSAL.IDENTITY_NOT_SETTLED, /不能把標本視為論文結果/],
    [{ attribution: ATTRIBUTION.SOURCE_SILENT }, BOUND_REFUSAL.SOURCE_GAVE_NO_VALUES, /這不是缺陷,PCS 也不會補/],
    [{ paStatuses: [PA_STATUS.PA_EXTRACTION_FAILED] }, BOUND_REFUSAL.PCS_DID_NOT_READ_IT, /不代表論文沒有寫/],
    [{ integrity: "FAIL" }, BOUND_REFUSAL.REPRESENTATION_UNSOUND, /PCS 已知自己這個表示不忠實/],
    [{ parameterSenseConfirmed: false }, BOUND_REFUSAL.PARAMETER_SENSE_MISMATCH, /名稱相同而意義未確認/],
  ];
  for (const [extra, code, text] of cases) {
    const gate = sourceBoundGate({ baseline: base(), admitted: true, ...extra });
    assert.equal(gate.allowed, false, `${code} did not refuse`);
    assert.ok(gate.refusals.includes(code));
    const screen = refusalScreen(gate);
    assert.match(screen.reasons.find((r) => r.code === code).text, text);
    assert.equal(screen.blamesSource, false);
    assert.equal(gate.specimenStillAvailable, true);
  }
});

// ---------------------------------------------------------------------------
// PV-11, PV-16 · what leaves with the picture
// ---------------------------------------------------------------------------

test("PV-11 · a modified export is stamped in the image, not only in metadata", () => {
  const b = base();
  const v = parameterVariant(b, { changes: [{ parameter: "radius", to: 5 }] });
  const p = exportProvenance({ mode: VIEW_MODE.SOURCE_BOUND, baseline: b, variant: v });

  assert.equal(p.visibleStamp, "USER-MODIFIED VARIANT · NOT SOURCE VALUES");
  assert.equal(p.stampMustBeVisible, true);
  assert.equal(p.metadataAloneIsNotEnough, true);
  assert.deepEqual([...p.differencesFromSource], ["radius: 1 → 5"]);
  // The boundary is admitted rather than a protection implied.
  assert.equal(p.guaranteesExternalScreenshots, false);
  assert.match(p.externalScreenshotNote, /PCS 無法保證它仍存在/);

  // Does not fire: unmodified source values, and a specimen, each get their
  // own stamp — and neither says "verified".
  const clean = exportProvenance({ mode: VIEW_MODE.SOURCE_BOUND, baseline: b, variant: parameterVariant(b, {}) });
  assert.match(clean.visibleStamp, /NOT A VERIFICATION/);
  const spec = exportProvenance({ mode: VIEW_MODE.DICTIONARY_SPECIMEN, baseline: b });
  assert.equal(spec.visibleStamp, "DICTIONARY SPECIMEN · NOT THIS PAPER'S VALUES");
});

test("PV-16 · an export that cannot be traced back says so instead of claiming it can", () => {
  const p = exportProvenance({ mode: VIEW_MODE.SOURCE_BOUND });
  assert.equal(p.complete, false);
  assert.deepEqual([...p.missingFields], ["baselineId"]);
  assert.match(p.line, /incomplete provenance/);

  const full = exportProvenance({
    mode: VIEW_MODE.SOURCE_BOUND, baseline: base(),
    variant: parameterVariant(base(), {}), checksCompleted: ["dimensional consistency of eq (2.1)"],
  });
  assert.equal(full.complete, true);
  assert.ok(full.baselineId && full.documentVersion && full.viewerVersion && full.dictionaryEntryId);
  assert.deepEqual([...full.checksCompleted], ["dimensional consistency of eq (2.1)"]);
});

test("the stage claims nothing about the paper", () => {
  assert.equal(SOURCE_BOUND_SPEC.spec_status, "PROPOSED");
  assert.equal(SOURCE_BOUND_SPEC.frozen_on, null);
  assert.ok(SOURCE_BOUND_SPEC.does_not_imply.includes("returning to the source values un-did the visit"));
});
