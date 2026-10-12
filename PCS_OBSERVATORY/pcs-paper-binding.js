/**
 * pcs-paper-binding.js — PA-08 · Semantic binding.
 *
 * The stage between having read a paper and being allowed to draw from it.
 * Its job is narrow and it is stated twice in the spec, because both halves
 * are easy to lose:
 *
 *   do not put an object with no evidence into the dictionary, and
 *   do not throw away a legitimate source identity because PCS cannot draw it.
 *
 * The second is the one that gets dropped. An interpolation that is refused
 * says nothing about the vector field that was going to be interpolated, and
 * deleting the field along with the refusal is how a paper's own object
 * quietly stops existing.
 *
 * Five invariants, and each is a step somebody will want to skip:
 *
 *     TERM_MATCH          ≠ SEMANTIC_IDENTITY
 *     SEMANTIC_IDENTITY   ≠ GEOMETRIC_PRIMITIVE
 *     DICTIONARY_MATCH    ≠ BUILDABILITY
 *     BINDING_CANDIDATE   ≠ ADMISSION
 *     ADMISSION           ≠ SCIENTIFIC_VALIDATION
 *
 * This module proposes candidates. PA-09 admits them. Nothing here produces
 * geometry, and nothing here is allowed to say a candidate is admitted — the
 * field exists, and its value before PA-09 has run is NOT_EVALUATED.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js";
import { SOURCE_ATTRIBUTION, NOT_SETTLED, INTEGRITY } from "./pcs-paper-evidence.js";

export { PA_STATUS, NOT_SETTLED };

const freeze = Object.freeze;

export const PAPER_BINDING_SPEC = freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-08",
  name: "SEMANTIC_BINDING",
  version: "0.3-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "every candidate that entered has a traceable outcome, including the ones that failed",
  does_not_imply: freeze([
    "the source claim is true",
    "the derivation was verified",
    "the experiment was reproduced",
    "a dictionary match means the object can be drawn",
    "a missing structure may be supplied",
    "every derived operation is authorised",
    "the source and the PCS representation are the same object",
    "production acceptance has happened",
  ]),
});

/**
 * PA-08's own outcomes. These describe what PCS managed to do, which is why
 * they live in the PA namespace and not among the five source attributions.
 */
export const BIND_STATUS = freeze({
  PA_BIND_CANDIDATE: "PA_BIND_CANDIDATE",
  PA_BIND_MATCHED: "PA_BIND_MATCHED",
  PA_BIND_AMBIGUOUS: "PA_BIND_AMBIGUOUS",
  PA_BIND_NO_MATCH: "PA_BIND_NO_MATCH",
  PA_BIND_INSUFFICIENT_EVIDENCE: "PA_BIND_INSUFFICIENT_EVIDENCE",
  PA_BIND_UPSTREAM_BLOCKED: "PA_BIND_UPSTREAM_BLOCKED",
  PA_BIND_STALE_DEPENDENCY: "PA_BIND_STALE_DEPENDENCY",
  PA_BIND_TARGET_UNAVAILABLE: "PA_BIND_TARGET_UNAVAILABLE",
});

/** The seven gate failures, each naming the precondition it belongs to. */
export const GATE = freeze({
  G01: freeze({ id: "G01", requires: "a document identity with a version", status: "PA_BIND_DOCUMENT_UNRESOLVED" }),
  G02: freeze({ id: "G02", requires: "a source span that still locates, at the anchor quality this operation needs", status: "PA_BIND_ANCHOR_UNRESOLVED" }),
  G03: freeze({ id: "G03", requires: "a claim with a source identity and an evidence chain", status: "PA_BIND_CLAIM_INELIGIBLE" }),
  G04: freeze({ id: "G04", requires: "a referent whose identity is settled, or whose unsettledness is stated", status: "PA_BIND_REFERENT_UNRESOLVED" }),
  G05: freeze({ id: "G05", requires: "upstream versions that agree, with no stale check doing load-bearing work", status: "PA_BIND_STALE_DEPENDENCY" }),
  G06: freeze({ id: "G06", requires: "the structural region parsed, and its coverage decidable", status: "PA_BIND_COVERAGE_INSUFFICIENT" }),
  G07: freeze({ id: "G07", requires: "no PA status that blocks this particular mapping", status: "PA_BIND_UPSTREAM_BLOCKED" }),
});

/** The eight checks, in the order in which none of them substitutes for the next. */
export const MAPPING_CHECK = freeze({
  M01_TERM: "M01_TERM",
  M02_SEMANTIC_SENSE: "M02_SEMANTIC_SENSE",
  M03_REFERENT_IDENTITY: "M03_REFERENT_IDENTITY",
  M04_STRUCTURAL_REQUIREMENTS: "M04_STRUCTURAL_REQUIREMENTS",
  M05_DATA_PRESENCE: "M05_DATA_PRESENCE",
  M06_COMPLETENESS: "M06_COMPLETENESS",
  M07_REPRESENTATION_REQUIREMENTS: "M07_REPRESENTATION_REQUIREMENTS",
  M08_DERIVED_OPERATION: "M08_DERIVED_OPERATION",
});

/**
 * The order matters and the order is the rule: a check that passed does not
 * carry the one after it. M01 is the one that looks most like an answer and
 * is worth the least.
 */
export const MAPPING_ORDER = freeze([
  MAPPING_CHECK.M01_TERM,
  MAPPING_CHECK.M02_SEMANTIC_SENSE,
  MAPPING_CHECK.M03_REFERENT_IDENTITY,
  MAPPING_CHECK.M04_STRUCTURAL_REQUIREMENTS,
  MAPPING_CHECK.M05_DATA_PRESENCE,
  MAPPING_CHECK.M06_COMPLETENESS,
  MAPPING_CHECK.M07_REPRESENTATION_REQUIREMENTS,
  MAPPING_CHECK.M08_DERIVED_OPERATION,
]);

/** The dictionary's own five gates. PA-08 gathers evidence for them and decides none of them. */
export const ADMISSION_GATE = freeze([
  "IDENTITY", "DATA_PRESENCE", "COMPLETENESS", "REPRESENTATION", "DERIVED_OPERATION",
]);

export const NOT_EVALUATED = "NOT_EVALUATED";

/** The PA statuses that block, and what each of them blocks. */
const BLOCKING = freeze({
  [PA_STATUS.PA_UNSUPPORTED_INPUT]: "ALWAYS",
  [PA_STATUS.PA_EXTRACTION_FAILED]: "ALWAYS",
  [PA_STATUS.PA_ANCHOR_UNRESOLVED]: "ALWAYS",
  [PA_STATUS.PA_CLAIM_UNRESOLVED]: "ALWAYS",
  // Identity is blocked, the candidate is not. Both mentions stay on record.
  [PA_STATUS.PA_REFERENT_AMBIGUOUS]: "IDENTITY_ONLY",
  // Blocks only what needed that conclusion. A formula whose derivation is
  // open does not stop its own symbols being bound.
  [PA_STATUS.PA_CHECK_INCONCLUSIVE]: "DEPENDENT_OPERATIONS_ONLY",
  [PA_STATUS.PA_EVIDENCE_UNAVAILABLE]: "DEPENDENT_OPERATIONS_ONLY",
});

const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);

/**
 * Evidence about PCS, not about the paper.
 *
 * DICTIONARY_LIMIT is the one verdict in the five that is about PCS's own
 * reach, and the evidence for it points the other way from every other
 * attribution: not "the source failed to say", but "this dictionary version
 * does not have this capability". A matcher that came back empty has not
 * established that. It has established that the matcher came back empty.
 *
 *     MATCHER FOUND NOTHING ⇒ PA_BIND_NO_MATCH
 *     MATCHER FOUND NOTHING ⇏ DICTIONARY_LIMIT
 */
export function targetCapabilityEvidence({
  dictionaryVersion = null, targetEntryId = null, capabilityId = null,
  requiredCapability = null, supportedCapability = null,
  limitationReason = null, targetEvidenceRef = null, assessmentVersion = null,
} = {}) {
  const missing = [];
  if (!dictionaryVersion) missing.push("dictionaryVersion");
  if (!targetEntryId && !capabilityId) missing.push("targetEntryId or capabilityId");
  if (!requiredCapability) missing.push("requiredCapability");
  if (supportedCapability === null || supportedCapability === undefined) missing.push("supportedCapability");
  if (!limitationReason) missing.push("limitationReason");
  if (!targetEvidenceRef) missing.push("targetEvidenceRef");
  const sufficient = missing.length === 0;
  return freeze({
    kind: "TARGET_CAPABILITY_EVIDENCE",
    dictionaryVersion, targetEntryId, capabilityId,
    requiredCapability, supportedCapability,
    limitationReason, targetEvidenceRef, assessmentVersion,
    sufficient,
    missingFields: freeze(missing),
    // Said in the record, because this is the direction that gets reversed.
    aboutTheTarget: true,
    aboutTheSource: false,
    line: sufficient
      ? `${dictionaryVersion} supports ${JSON.stringify(supportedCapability)} and the source requires ${requiredCapability} · ${limitationReason}`
      : `not capability evidence · missing ${missing.join(", ")} · a matcher that found nothing has not established what the dictionary cannot do`,
  });
}

/**
 * The seven preconditions, checked for one mapping — not for the paper.
 *
 * A failed appendix does not block a vector defined in the body. What it does
 * block is any claim that the vector was cross-checked against the whole
 * document, and that is a different sentence.
 */
export function eligibility({
  documentId = null, documentVersion = null,
  claim = null, referent = null, spans = [],
  upstreamStatuses = [], coverageDecidable = null,
  dependencyVersions = {}, observedVersions = {},
  requiredAnchorQuality = "STRONG", operation = null,
} = {}) {
  const failures = [];
  const note = (gate, detail) => failures.push(freeze({ ...GATE[gate], detail }));

  if (!documentId || !documentVersion) note("G01", "the document has no version identity to hang anything on");

  const ss = list(spans);
  if (ss.length === 0) note("G02", "no source span");
  else if (requiredAnchorQuality === "STRONG" && ss.some((s) => s.strong === false)) {
    note("G02", "a weak anchor was offered where this operation needs a located one");
  }

  if (!claim || claim.kind !== "CLAIM_RECORD") note("G03", "no claim record");
  else if (claim.origin !== "SOURCE_EVIDENCE") note("G03", `origin is ${claim.origin} · a model inference is not a source claim, whatever it says`);
  else if (list(claim.spanIds).length === 0) note("G03", "a source claim with no span");

  const referentSettled = referent && referent.kind === "REFERENT_RECORD";
  const referentStatedUnsettled = referent && referent.kind === "REFERENT_REFUSED";
  if (!referentSettled && !referentStatedUnsettled) note("G04", "no referent, settled or otherwise");

  for (const [k, want] of Object.entries(dependencyVersions ?? {})) {
    const got = (observedVersions ?? {})[k];
    if (got !== undefined && got !== want) {
      note("G05", `${k} was ${want} when this was established and is ${got} now`);
    }
  }

  if (coverageDecidable === false) note("G06", "the region's coverage cannot be decided, so nothing can be said about what is in it");

  const statuses = list(upstreamStatuses);
  const blockers = statuses.filter((s) => {
    const how = BLOCKING[s];
    if (how === "ALWAYS") return true;
    if (how === "IDENTITY_ONLY") return true;
    // Blocks only an operation that needed that conclusion.
    if (how === "DEPENDENT_OPERATIONS_ONLY") return Boolean(operation);
    return false;
  });
  for (const b of blockers) note("G07", `${b} blocks this mapping`);

  // Ambiguity blocks identity and does not discard the candidate. The spec is
  // explicit: block the merge or the unique binding, keep the candidate.
  const ambiguous = statuses.includes(PA_STATUS.PA_REFERENT_AMBIGUOUS);

  return freeze({
    kind: "BIND_ELIGIBILITY",
    eligible: failures.length === 0,
    failures: freeze(failures),
    status: failures.length === 0 ? null
      : failures.some((f) => f.id === "G05") ? BIND_STATUS.PA_BIND_STALE_DEPENDENCY
        : BIND_STATUS.PA_BIND_UPSTREAM_BLOCKED,
    // Kept apart from `eligible`, because an unresolved identity is a reason
    // not to bind uniquely and not a reason to forget the object.
    candidateSurvives: ambiguous || failures.length === 0,
    identityBlocked: ambiguous,
    checkedOperation: operation,
    // What passing this gate does not mean.
    documentFullyAnalysed: false,
    line: failures.length === 0
      ? "eligible for this mapping · which is not a statement about the rest of the document"
      : failures.map((f) => `${f.id}: ${f.detail}`).join(" · "),
  });
}

/** One of the eight checks, with its own result and its own reason. */
export function mappingEvidence({ check = null, passed = null, basis = null, spanId = null, detail = null } = {}) {
  const known = MAPPING_ORDER.includes(check);
  return freeze({
    kind: "MAPPING_EVIDENCE",
    check: known ? check : null,
    // null is a real value here: not checked is not failed.
    passed: passed === true ? true : passed === false ? false : null,
    basis, spanId, detail,
    valid: known && Boolean(basis),
    line: !known ? "not one of the eight checks"
      : !basis ? `${check} with no basis · an assertion, not evidence`
        : `${check} ${passed === true ? "holds" : passed === false ? "fails" : "unresolved"} on ${basis}`,
  });
}

/**
 * The record PA-09 receives. Everything it does not settle is a field with a
 * value, not an absence — NOT_EVALUATED where PA-09 has yet to run, null
 * where nothing was selected, and the unresolved list kept rather than
 * emptied once a status is assigned.
 */
/** A stable id. Never the display order, and never an array index. */
function bindingId({ documentId, documentVersion, referentIds, selectedEntryId, candidates }) {
  const who = list(referentIds).slice().sort().join(",") || "?";
  const what = selectedEntryId || candidates.join("|") || "none";
  return `${documentId || "doc"}@${documentVersion || "?"}#bind:${who}:${what}`;
}

export function bindingRecord({
  documentId = null, documentVersion = null,
  claimIds = [], referentIds = [], sourceSpanIds = [],
  sourceOrigin = null, perClaimOrigin = [],
  semanticSense = null,
  candidateEntryIds = [], selectedEntryId = null, dictionaryVersion = null,
  evidence = [], requiredStructures = [], availableStructures = [],
  missingOrUnresolved = [], requestedOperations = [],
  upstreamDependencies = [], targetCapability = [],
  createdBy = null, processorVersion = null,
  eligibilityResult = null, legacyProposed = false,
} = {}) {
  const ev = list(evidence).filter((e) => e.kind === "MAPPING_EVIDENCE" && e.valid);
  const candidates = [...new Set(list(candidateEntryIds))];
  const required = list(requiredStructures);
  const available = list(availableStructures);
  const absent = required.filter((r) => !available.includes(r));
  const unresolved = [...new Set([...list(missingOrUnresolved), ...absent])];
  const caps = list(targetCapability).filter((c) => c.kind === "TARGET_CAPABILITY_EVIDENCE");

  const passed = new Set(ev.filter((e) => e.passed === true).map((e) => e.check));
  const failed = ev.filter((e) => e.passed === false).map((e) => e.check);

  // The four checks that make a semantic match. The last four are about what
  // could then be done with it, and PA-09 decides those.
  const SENSE = MAPPING_ORDER.slice(0, 4);
  const senseEstablished = SENSE.every((c) => passed.has(c));

  // A term match on its own. Named, because it is the thing that most looks
  // like a result and is worth the least.
  const termOnly = passed.has(MAPPING_CHECK.M01_TERM) && !passed.has(MAPPING_CHECK.M02_SEMANTIC_SENSE);

  const eligible = !eligibilityResult || eligibilityResult.eligible;
  let status;
  if (eligibilityResult && !eligibilityResult.eligible) status = eligibilityResult.status;
  else if (dictionaryVersion === null) status = BIND_STATUS.PA_BIND_TARGET_UNAVAILABLE;
  else if (candidates.length === 0) status = BIND_STATUS.PA_BIND_NO_MATCH;
  else if (ev.length === 0) status = BIND_STATUS.PA_BIND_INSUFFICIENT_EVIDENCE;
  else if (candidates.length > 1 && !selectedEntryId) status = BIND_STATUS.PA_BIND_AMBIGUOUS;
  else if (termOnly || !senseEstablished) status = BIND_STATUS.PA_BIND_INSUFFICIENT_EVIDENCE;
  else if (selectedEntryId) status = BIND_STATUS.PA_BIND_MATCHED;
  else status = BIND_STATUS.PA_BIND_CANDIDATE;

  // The legacy adapter may propose and may not conclude. A trigger word that
  // reached MATCHED would make the whole gate ornamental.
  const legacyOverreach = legacyProposed && status === BIND_STATUS.PA_BIND_MATCHED;
  if (legacyOverreach) status = BIND_STATUS.PA_BIND_CANDIDATE;

  return freeze({
    kind: "BINDING_RECORD",
    stage: "PA-08",
    bindingId: bindingId({ documentId, documentVersion, referentIds, selectedEntryId, candidates }),
    documentId, documentVersion,
    claimIds: freeze(list(claimIds)),
    referentIds: freeze(list(referentIds)),
    sourceSpanIds: freeze(list(sourceSpanIds)),
    // One value cannot carry two origins. Where source evidence and model
    // inference both took part, each claim keeps its own.
    sourceOrigin,
    perClaimOrigin: freeze(list(perClaimOrigin)),
    originsDiffer: new Set(list(perClaimOrigin).map((o) => o.origin)).size > 1,
    semanticSense: senseEstablished ? semanticSense : null,
    semanticSenseProposed: semanticSense,
    candidateEntryIds: freeze(candidates),
    // Only ever set when the sense was established, so no term match can
    // write itself into the selected entry.
    selectedEntryId: senseEstablished && !legacyOverreach ? selectedEntryId ?? null : null,
    dictionaryVersion,
    mappingEvidence: freeze(ev),
    failedChecks: freeze(failed),
    checksNotMade: freeze(MAPPING_ORDER.filter((c) => !ev.some((e) => e.check === c))),
    requiredStructures: freeze(required),
    availableStructures: freeze(available),
    // Kept whatever the status is. A refusal does not tidy the record.
    missingOrUnresolved: freeze(unresolved),
    requestedOperations: freeze(list(requestedOperations)),
    bindingStatus: status,
    upstreamDependencies: freeze(list(upstreamDependencies)),
    targetCapabilityEvidence: freeze(caps),
    createdBy, processorVersion,
    legacyProposed,
    legacyOverreachPrevented: legacyOverreach,

    // PA-09's fields, present and unfilled. An absent field is one a later
    // reader can mistake for an answer.
    admissionStatus: NOT_EVALUATED,
    representationIntegrity: NOT_EVALUATED,

    // The eight things a binding record is not.
    claimTrue: false,
    derivationVerified: false,
    experimentReproduced: false,
    drawable: false,
    structuresMayBeSupplied: false,
    operationsAuthorised: false,
    sameIdentityAsSource: false,
    productionAccepted: false,

    eligibility: eligibilityResult,
    line: `${status} · ${candidates.length} candidate(s) · ${ev.length} check(s) made, ${MAPPING_ORDER.length - ev.length} not made`
      + (unresolved.length ? ` · unresolved: ${unresolved.join(", ")}` : "")
      + " · a semantic match is not a drawing",
  });
}

/**
 * A refusal of a derived operation, which leaves its parent standing.
 *
 * The spec's own example: the vector field's identity holds, the samples are
 * known, interpolation is not authorised. The right outcome keeps the vector
 * field and refuses the interpolation. Deleting the field because one of its
 * operations was refused is how a paper's object disappears.
 */
export function refuseOperation(record, { operation = null, because = null } = {}) {
  if (!record || record.kind !== "BINDING_RECORD") {
    throw new TypeError("there is no binding record to refuse an operation on");
  }
  return freeze({
    kind: "OPERATION_REFUSAL",
    bindingId: record.bindingId,
    operation,
    because,
    // The parent survives, by identity, and this is checkable with ===.
    parent: record,
    parentSurvives: true,
    parentStatus: record.bindingStatus,
    parentReferentIds: record.referentIds,
    line: `${operation} refused · ${because} · the object it would have acted on is still on record`,
  });
}

/** The mistranslation this stage exists to refuse. */
export function asSourceAttribution(bindStatus) {
  throw new TypeError(
    `${bindStatus} is one of PA-08's own outcomes and is not a source attribution · `
    + "PCS not finding a dictionary entry is PCS's state · "
    + `to say ${SOURCE_ATTRIBUTION.DICTIONARY_LIMIT}, show which dictionary version lacks which capability`,
  );
}

/**
 * The stage's accounting. It closes on every candidate having an outcome, not
 * on the outcomes being good — and a run that counted only its successes has
 * not closed, whatever the successes say.
 */
export function bindingCoverage({ documentId = null, records = [], submitted = null, notEntered = [] } = {}) {
  const rs = list(records).filter((r) => r.kind === "BINDING_RECORD");
  const byStatus = Object.fromEntries(Object.values(BIND_STATUS).map((s) => [s, rs.filter((r) => r.bindingStatus === s).length]));
  const outside = list(notEntered);
  const count = Number.isInteger(submitted) ? submitted : rs.length;
  const accounted = rs.length + outside.length >= count && count > 0;
  return freeze({
    kind: "BINDING_COVERAGE",
    stage: "PA-08",
    documentId,
    submitted: count,
    recorded: rs.length,
    byStatus: freeze(byStatus),
    // Named rather than counted, because "how many did not enter" is the
    // number a run reports when it does not want to say which.
    notEntered: freeze(outside),
    matched: byStatus.PA_BIND_MATCHED,
    bindingAccounted: accounted,
    closureMet: accounted,
    closureBasis: "BINDING_ACCOUNTED",
    closureReason: accounted
      ? "every candidate that entered has an outcome, and what did not enter is named"
      : `${count} submitted and ${rs.length + outside.length} accounted for · a stage that lost candidates has not closed`,
    // PA-09's, and never declared here.
    admissionComplete: NOT_EVALUATED,
    geometryProduced: false,
    line: `${byStatus.PA_BIND_MATCHED} of ${count} reached a semantic match`
      + ` · ${outside.length} never entered the candidate set`
      + " · none of them has been admitted and none of them has been drawn",
  });
}
