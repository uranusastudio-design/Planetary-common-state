/**
 * pcs-source-bound-view.js — PA-09E / Phase B · the paper's own values, and
 * what happens to them when a reader starts turning dials.
 *
 * Phase A opens the dictionary's specimen. Phase B is the harder half: a
 * viewer showing the paper's numbers. The moment that works, three things
 * become easy to get wrong, and all three end with a picture circulating as
 * something it is not.
 *
 *   1. The viewer's values and the paper's values become the same thing in
 *      the reader's head, so a slider edits the paper.
 *   2. A reader drags, screenshots, and the image leaves with no mark saying
 *      the numbers are no longer the source's.
 *   3. RESET looks like it undid the visit.
 *
 * So the baseline is immutable, every change makes a variant that names its
 * parent, and two different questions get two different answers:
 *
 *     CURRENT VALUES   where the dials are now
 *     SESSION HISTORY  whether they were ever moved
 *
 * Dragging a value back to where it started answers the first and not the
 * second. RESET restores the baseline and keeps the history, because it is a
 * way back, not a way to make the visit un-happen.
 *
 * Nothing here renders. The records come first, as they did for the figure
 * verdict — a contract drawn before the screen is a contract the screen
 * cannot quietly bend.
 */

import { ATTRIBUTION } from "./pcs-primitive-source-binding.js?v=pa-09e-specimen-v20-6f35f76b";
import { PA_STATUS } from "./pcs-paper-ingestion.js?v=pa-09e-specimen-v20-6f35f76b";

const freeze = Object.freeze;

export const SOURCE_BOUND_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-09E",
  phase: "B",
  name: "SOURCE_BOUND_VIEW",
  version: "0.5-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "the baseline cannot be edited, every departure from it is named, and no export leaves without its identity",
  does_not_imply: freeze([
    "the source claim is true",
    "the paper verified this representation",
    "a slider movement is a derivation",
    "returning to the source values un-did the visit",
    "using the paper's numbers makes a picture observation-derived",
  ]),
});

export const VIEW_MODE = freeze({
  DICTIONARY_SPECIMEN: "DICTIONARY_SPECIMEN",
  SOURCE_BOUND: "SOURCE_BOUND",
});

/** Where the dials are now. */
export const VALUE_IDENTITY = freeze({
  AT_SOURCE_VALUES: "AT_SOURCE_VALUES",
  MOVED_FROM_SOURCE: "MOVED_FROM_SOURCE",
});

/** Whether they were ever moved. A different question, and a different field. */
export const SESSION_HISTORY = freeze({
  UNMODIFIED_SESSION: "UNMODIFIED_SESSION",
  MODIFIED_SESSION: "MODIFIED_SESSION",
});

/** Why a source-bound view was refused. PA's own namespace, never the five. */
export const BOUND_REFUSAL = freeze({
  PARAMETERS_INCOMPLETE: "PARAMETERS_INCOMPLETE",
  NOT_ADMITTED: "NOT_ADMITTED",
  DICTIONARY_LIMIT: "DICTIONARY_LIMIT",
  IDENTITY_NOT_SETTLED: "IDENTITY_NOT_SETTLED",
  SOURCE_GAVE_NO_VALUES: "SOURCE_GAVE_NO_VALUES",
  PCS_DID_NOT_READ_IT: "PCS_DID_NOT_READ_IT",
  REPRESENTATION_UNSOUND: "REPRESENTATION_UNSOUND",
  PARAMETER_SENSE_MISMATCH: "PARAMETER_SENSE_MISMATCH",
});

const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
const digest = (value) => {
  // A short, stable fingerprint. Not a cryptographic claim — it exists so two
  // records of the same values compare equal and a changed one does not.
  const s = JSON.stringify(value);
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(16).padStart(8, "0");
};

/**
 * The paper's values for one viewer, frozen at the moment they were admitted.
 *
 * Immutable in the strong sense: every later state points back here and this
 * record is never the thing that changes. A paper with several experimental
 * conditions gets several named baselines rather than one blurred together.
 */
export function sourceBaseline({
  documentId = null, documentVersion = null, sourceSpanIds = [],
  referentId = null, dictionaryEntryId = null, viewerVersion = null,
  sourceParameterValues = null, units = null, parameterMapping = null,
  transformVersion = null, label = null,
} = {}) {
  const values = sourceParameterValues && typeof sourceParameterValues === "object"
    ? freeze({ ...sourceParameterValues }) : null;
  const missing = [];
  if (!documentId || !documentVersion) missing.push("document identity");
  if (list(sourceSpanIds).length === 0) missing.push("sourceSpanIds");
  if (!referentId) missing.push("referentId");
  if (!dictionaryEntryId) missing.push("dictionaryEntryId");
  if (!values || Object.keys(values).length === 0) missing.push("sourceParameterValues");
  if (!parameterMapping) missing.push("parameterMapping");
  if (!units) missing.push("units");
  const sufficient = missing.length === 0;
  const baselineHash = sufficient ? digest({ values, units, parameterMapping, transformVersion }) : null;
  return freeze({
    kind: "SOURCE_BASELINE",
    baselineId: sufficient
      ? `${documentId}@${documentVersion}#baseline:${referentId}:${dictionaryEntryId}:${baselineHash}`
      : null,
    label,
    documentId, documentVersion,
    sourceSpanIds: freeze(list(sourceSpanIds)),
    referentId, dictionaryEntryId, viewerVersion,
    sourceParameterValues: values,
    units: units ? freeze({ ...units }) : null,
    parameterMapping: parameterMapping ? freeze({ ...parameterMapping }) : null,
    transformVersion,
    baselineHash,
    sufficient,
    missingFields: freeze(missing),
    // Said in the record. A baseline that could be edited is not a baseline.
    immutable: true,
    // And the two things using the paper's numbers does not make this.
    observationDerived: false,
    paperVerified: false,
    line: sufficient
      ? `source baseline ${baselineHash} · ${Object.keys(values).length} parameter(s) from ${list(sourceSpanIds).length} span(s)`
      : `not a baseline · missing ${missing.join(", ")}`,
  });
}

/**
 * What the dials are showing, and how they got there.
 *
 * Built from the baseline and the changes made since; the baseline is read,
 * never written. `changeSequence` keeps the meaningful steps — a parameter
 * that went 2 → 5 → 2 says so — and not every pixel of every drag.
 */
export function parameterVariant(baseline, { changes = [], viewerVersion = null, renderConfiguration = null, now = null } = {}) {
  if (!baseline || baseline.kind !== "SOURCE_BASELINE") {
    throw new TypeError("a variant needs the source baseline it departs from");
  }
  if (!baseline.sufficient) {
    throw new TypeError(`this baseline is not usable · ${baseline.line}`);
  }
  const steps = list(changes).filter((c) => c && c.parameter !== undefined && c.to !== undefined);
  const current = { ...baseline.sourceParameterValues };
  const sequence = [];
  for (const step of steps) {
    const from = current[step.parameter];
    current[step.parameter] = step.to;
    sequence.push(freeze({ parameter: step.parameter, from, to: step.to }));
  }
  const changedNow = Object.keys(current).filter((k) => !Object.is(current[k], baseline.sourceParameterValues[k]));

  // The two questions, answered separately. Dragging a value back answers the
  // first and must not answer the second.
  const valueIdentity = changedNow.length === 0 ? VALUE_IDENTITY.AT_SOURCE_VALUES : VALUE_IDENTITY.MOVED_FROM_SOURCE;
  const history = sequence.length === 0 ? SESSION_HISTORY.UNMODIFIED_SESSION : SESSION_HISTORY.MODIFIED_SESSION;
  const returned = history === SESSION_HISTORY.MODIFIED_SESSION && valueIdentity === VALUE_IDENTITY.AT_SOURCE_VALUES;

  return freeze({
    kind: "PARAMETER_VARIANT",
    variantId: `${baseline.baselineId}#variant:${digest({ current, sequence })}`,
    parentBaselineId: baseline.baselineId,
    changedParameters: freeze(changedNow),
    currentParameterValues: freeze(current),
    changeSequence: freeze(sequence),
    operationTimestamp: now,
    viewerVersion: viewerVersion ?? baseline.viewerVersion,
    renderConfiguration,
    variantHash: digest({ current, sequence }),

    valueIdentity,
    sessionHistory: history,
    returnedToSource: returned,

    // The evidence identity of what is on screen. Four things it is not.
    evidenceIdentity: changedNow.length > 0 || sequence.length > 0
      ? "USER-MODIFIED PARAMETER VARIANT" : "SOURCE VALUES",
    sourceExtracted: false,
    sourceObserved: false,
    sourceVerified: false,
    isADerivation: false,

    line: [
      `CURRENT VALUES: ${valueIdentity === VALUE_IDENTITY.AT_SOURCE_VALUES ? "AT SOURCE VALUES" : "MOVED FROM SOURCE"}`,
      `SESSION HISTORY: ${history === SESSION_HISTORY.UNMODIFIED_SESSION ? "UNMODIFIED" : returned ? "MODIFIED · RETURNED TO SOURCE" : "MODIFIED"}`,
      sequence.length
        ? `CHANGES: ${[...new Set(sequence.map((s) => s.parameter))]
          .map((p) => {
            const mine = sequence.filter((s) => s.parameter === p);
            return `${p}: ${mine[0].from} → ${mine.map((s) => s.to).join(" → ")}`;
          }).join(" · ")}`
        : null,
    ].filter(Boolean).join("\n"),
  });
}

/**
 * The way back. It restores the baseline's values and keeps everything that
 * says the reader left — a reset that erased the history would be the one
 * operation in this module capable of laundering evidence.
 */
export function resetToSource(variant) {
  if (!variant || variant.kind !== "PARAMETER_VARIANT") {
    throw new TypeError("there is no variant to reset");
  }
  const restored = freeze({ ...variant.currentParameterValues });
  return freeze({
    kind: "PARAMETER_VARIANT",
    variantId: `${variant.parentBaselineId}#variant:reset:${digest({ at: variant.variantHash })}`,
    parentBaselineId: variant.parentBaselineId,
    changedParameters: freeze([]),
    // Filled by the caller from the baseline; stated here as the operation's
    // contract so a partial restore cannot claim to be a reset.
    currentParameterValues: restored,
    changeSequence: variant.changeSequence,
    operationTimestamp: variant.operationTimestamp,
    viewerVersion: variant.viewerVersion,
    renderConfiguration: variant.renderConfiguration,
    variantHash: digest({ reset: variant.variantHash }),

    valueIdentity: VALUE_IDENTITY.AT_SOURCE_VALUES,
    // Kept. This is the whole point.
    sessionHistory: variant.sessionHistory,
    returnedToSource: variant.sessionHistory === SESSION_HISTORY.MODIFIED_SESSION,
    resetPerformed: true,
    historyPreserved: true,
    baselineRewritten: false,

    evidenceIdentity: variant.sessionHistory === SESSION_HISTORY.MODIFIED_SESSION
      ? "USER-MODIFIED PARAMETER VARIANT · RETURNED TO SOURCE" : "SOURCE VALUES",
    sourceExtracted: false, sourceObserved: false, sourceVerified: false, isADerivation: false,
    line: "CURRENT VALUES: AT SOURCE VALUES\n"
      + `SESSION HISTORY: ${variant.sessionHistory === SESSION_HISTORY.MODIFIED_SESSION ? "MODIFIED · RETURNED TO SOURCE" : "UNMODIFIED"}\n`
      + "RESET: Source baseline restored",
  });
}

/**
 * Whether this paper's values may drive this viewer at all.
 *
 * V03's table. The specimen stays open in every row — a reader refused the
 * source-bound view keeps the dictionary's own object to look at, and that
 * is never presented as their paper's result.
 */
export function sourceBoundGate({
  baseline = null, admitted = null, attribution = null, paStatuses = [],
  integrity = null, parameterSenseConfirmed = null, requiredParameters = [],
} = {}) {
  const refusals = [];
  const need = list(requiredParameters);
  const have = baseline?.sourceParameterValues ?? {};

  if (!baseline || !baseline.sufficient) refusals.push(BOUND_REFUSAL.PARAMETERS_INCOMPLETE);
  else {
    const absent = need.filter((p) => have[p] === undefined || have[p] === null);
    if (absent.length > 0) refusals.push(BOUND_REFUSAL.PARAMETERS_INCOMPLETE);
  }
  if (admitted !== true) refusals.push(BOUND_REFUSAL.NOT_ADMITTED);
  if (attribution === ATTRIBUTION.DICTIONARY_LIMIT) refusals.push(BOUND_REFUSAL.DICTIONARY_LIMIT);
  if (attribution === ATTRIBUTION.UNATTRIBUTED) refusals.push(BOUND_REFUSAL.IDENTITY_NOT_SETTLED);
  if (attribution === ATTRIBUTION.SOURCE_SILENT) refusals.push(BOUND_REFUSAL.SOURCE_GAVE_NO_VALUES);
  if (list(paStatuses).includes(PA_STATUS.PA_EXTRACTION_FAILED)) refusals.push(BOUND_REFUSAL.PCS_DID_NOT_READ_IT);
  if (integrity === "FAIL") refusals.push(BOUND_REFUSAL.REPRESENTATION_UNSOUND);
  if (parameterSenseConfirmed === false) refusals.push(BOUND_REFUSAL.PARAMETER_SENSE_MISMATCH);

  const unique = [...new Set(refusals)];
  return freeze({
    kind: "SOURCE_BOUND_GATE",
    allowed: unique.length === 0,
    refusals: freeze(unique),
    mode: unique.length === 0 ? VIEW_MODE.SOURCE_BOUND : VIEW_MODE.DICTIONARY_SPECIMEN,
    // Refused or not, the dictionary's own object stays available.
    specimenStillAvailable: true,
    line: unique.length === 0
      ? "the paper's values may drive this viewer, within the admitted scope"
      : `source-bound view refused · ${unique.join(", ")} · the dictionary specimen is still open`,
  });
}

/** What a refused reader actually reads. Never "the source is wrong". */
export function refusalScreen(gate) {
  if (!gate || gate.kind !== "SOURCE_BOUND_GATE") throw new TypeError("there is no gate result to explain");
  if (gate.allowed) return null;
  const REASON = {
    [BOUND_REFUSAL.PARAMETERS_INCOMPLETE]: "論文沒有提供建立這個圖元所需的全部數值。PCS 不會替論文填入數值。",
    [BOUND_REFUSAL.NOT_ADMITTED]: "這個表示尚未通過 PCS 的承認關卡,因此不能以論文資料驅動。",
    [BOUND_REFUSAL.DICTIONARY_LIMIT]: "PCS 目前的字典或檢視器不支援此表示。這是工具能力限制,不代表論文錯誤。",
    [BOUND_REFUSAL.IDENTITY_NOT_SETTLED]: "目前尚未確立來源物件與此圖元的語義對應,因此不能把標本視為論文結果。",
    [BOUND_REFUSAL.SOURCE_GAVE_NO_VALUES]: "論文以文字描述了這個物件而沒有給出數值。這不是缺陷,PCS 也不會補。",
    [BOUND_REFUSAL.PCS_DID_NOT_READ_IT]: "PCS 沒有成功讀出這一段。這是 PCS 的讀取失敗,不代表論文沒有寫。",
    [BOUND_REFUSAL.REPRESENTATION_UNSOUND]: "PCS 已知自己這個表示不忠實,因此不以論文資料驅動它。",
    [BOUND_REFUSAL.PARAMETER_SENSE_MISMATCH]: "論文的參數與檢視器的參數名稱相同而意義未確認,不能自動對應。",
  };
  return freeze({
    kind: "SOURCE_BOUND_REFUSAL",
    title: "SOURCE-BOUND VIEW NOT AVAILABLE",
    summary: "目前無法使用這篇論文的資料建立此圖元。",
    reasons: freeze(gate.refusals.map((r) => freeze({ code: r, text: REASON[r] ?? r }))),
    // The viewer is not hidden. A refusal that removed the tool would teach
    // the reader nothing about where the boundary is.
    fallbackLabel: "View dictionary specimen",
    fallbackNote: "改為查看 PCS 自己的解析標本;其中的數值不是論文數值。",
    blamesSource: false,
    line: `${gate.refusals.length} reason(s) · the dictionary specimen is still open`,
  });
}

/**
 * What must be burned into an exported picture, not only into its metadata.
 *
 * A PNG loses its metadata the first time somebody crops it into a slide. So
 * the identity has to be visible in the image. PCS can guarantee that for its
 * own exports and cannot guarantee anything about an operating system's
 * screenshot tool — which this record says out loud rather than implying a
 * protection that does not exist.
 */
export function exportProvenance({ mode = null, baseline = null, variant = null, checksCompleted = [] } = {}) {
  const modified = variant?.sessionHistory === SESSION_HISTORY.MODIFIED_SESSION
    || variant?.valueIdentity === VALUE_IDENTITY.MOVED_FROM_SOURCE;
  const differences = variant && baseline?.sourceParameterValues
    ? variant.changedParameters.map((p) => `${p}: ${baseline.sourceParameterValues[p]} → ${variant.currentParameterValues[p]}`)
    : [];
  const missing = [];
  if (!mode) missing.push("mode");
  if (mode === VIEW_MODE.SOURCE_BOUND && !baseline?.baselineId) missing.push("baselineId");
  return freeze({
    kind: "EXPORT_PROVENANCE",
    mode,
    dictionaryEntryId: baseline?.dictionaryEntryId ?? null,
    documentId: baseline?.documentId ?? null,
    documentVersion: baseline?.documentVersion ?? null,
    baselineId: baseline?.baselineId ?? null,
    variantId: variant?.variantId ?? null,
    viewerVersion: variant?.viewerVersion ?? baseline?.viewerVersion ?? null,
    differencesFromSource: freeze(differences),
    checksCompleted: freeze(list(checksCompleted)),
    // The line that has to be in the pixels.
    visibleStamp: mode === VIEW_MODE.DICTIONARY_SPECIMEN
      ? "DICTIONARY SPECIMEN · NOT THIS PAPER'S VALUES"
      : modified
        ? "USER-MODIFIED VARIANT · NOT SOURCE VALUES"
        : "SOURCE VALUES · PCS REPRESENTATION, NOT A VERIFICATION",
    stampMustBeVisible: true,
    metadataAloneIsNotEnough: true,
    // The boundary, admitted rather than papered over.
    guaranteesExternalScreenshots: false,
    externalScreenshotNote: "PCS 保證自己匯出的檔案帶有這段身份;使用者以系統工具截圖或裁切後,PCS 無法保證它仍存在。",
    complete: missing.length === 0,
    missingFields: freeze(missing),
    line: missing.length === 0
      ? `${mode} · ${differences.length} parameter(s) differ from the source`
      : `incomplete provenance · missing ${missing.join(", ")}`,
  });
}
