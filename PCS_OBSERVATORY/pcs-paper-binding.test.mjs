/**
 * PA-08 · Semantic binding.
 *
 * The spec gives sixteen witnesses as a contract, each with a positive and a
 * negative side. They are written here in that order, because the pairing is
 * the point: a rule nobody can see refusing anything is not a rule.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_BINDING_SPEC, BIND_STATUS, GATE, MAPPING_CHECK, MAPPING_ORDER,
  ADMISSION_GATE, NOT_EVALUATED, NOT_SETTLED, PA_STATUS,
  targetCapabilityEvidence, eligibility, mappingEvidence, bindingRecord,
  refuseOperation, asSourceAttribution, bindingCoverage,
} from "./pcs-paper-binding.js";

const span = (n, strong = true) => ({ kind: "SOURCE_SPAN", id: `s:${n}`, strong });

const claim = (over = {}) => ({
  kind: "CLAIM_RECORD", id: "c:1", origin: "SOURCE_EVIDENCE",
  spanIds: ["s:1"], text: "Let u be a velocity field on D.", ...over,
});

const referent = (over = {}) => ({
  kind: "REFERENT_RECORD", id: "r:u", surfaces: ["u"], ...over,
});

const ok = (check, basis) => mappingEvidence({ check, passed: true, basis });

const sense = (over = []) => [
  ok(MAPPING_CHECK.M01_TERM, "the words 'velocity field'"),
  ok(MAPPING_CHECK.M02_SEMANTIC_SENSE, "defined as a map D → R³ in eq (2.1)"),
  ok(MAPPING_CHECK.M03_REFERENT_IDENTITY, "u is defined once, in §2"),
  ok(MAPPING_CHECK.M04_STRUCTURAL_REQUIREMENTS, "domain and codomain both stated"),
  ...over,
];

const base = (over = {}) => bindingRecord({
  documentId: "d", documentVersion: "v1",
  claimIds: ["c:1"], referentIds: ["r:u"], sourceSpanIds: ["s:1"],
  sourceOrigin: "SOURCE_EVIDENCE", semanticSense: "VECTOR_FIELD",
  candidateEntryIds: ["VECTOR_FIELD"], selectedEntryId: "VECTOR_FIELD",
  dictionaryVersion: "pcs-dictionary@01-24",
  evidence: sense(),
  createdBy: "PA-08", processorVersion: "0.3",
  eligibilityResult: eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
  }),
  ...over,
});

// ---------------------------------------------------------------------------
// T01 · an anchor, or no candidate
// ---------------------------------------------------------------------------

test("T01 · a claim with a version and a live anchor enters; one without an anchor is blocked", () => {
  const good = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
  });
  assert.equal(good.eligible, true);
  assert.equal(good.documentFullyAnalysed, false);

  // Fires: a source claim with no span. The sentence may be in the paper; PCS
  // cannot point at where.
  const unanchored = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim({ spanIds: [] }), referent: referent(), spans: [],
  });
  assert.equal(unanchored.eligible, false);
  assert.deepEqual([...new Set(unanchored.failures.map((f) => f.id))].sort(), ["G02", "G03"]);

  // Fires: a weak anchor where the operation needs a located one.
  const weak = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1, false)],
  });
  assert.equal(weak.eligible, false);
  assert.equal(weak.failures[0].id, "G02");

  // Fires: no document version to hang anything on.
  const unversioned = eligibility({ documentId: "d", claim: claim(), referent: referent(), spans: [span(1)] });
  assert.equal(unversioned.failures.some((f) => f.id === "G01"), true);
});

// ---------------------------------------------------------------------------
// T02 · identity, and the scope it was established in
// ---------------------------------------------------------------------------

test("T02 · an unresolved referent blocks the unique binding and keeps the candidate", () => {
  const e = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
    upstreamStatuses: [PA_STATUS.PA_REFERENT_AMBIGUOUS],
  });
  // Fires: ambiguity blocks. And the candidate survives it — the object does
  // not stop existing because PCS cannot tell which one it is.
  assert.equal(e.eligible, false);
  assert.equal(e.identityBlocked, true);
  assert.equal(e.candidateSurvives, true);

  // Does not fire: no ambiguity reported.
  const clean = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
  });
  assert.equal(clean.identityBlocked, false);
  assert.equal(clean.eligible, true);
});

// ---------------------------------------------------------------------------
// T03 · the word is not the meaning
// ---------------------------------------------------------------------------

test("T03 · the word 'field' alone does not match, and the sense does", () => {
  // Fires: M01 passed and nothing else. This is the check that most looks
  // like a result.
  const wordOnly = base({
    evidence: [ok(MAPPING_CHECK.M01_TERM, "the word 'field' appears in the sentence")],
  });
  assert.equal(wordOnly.bindingStatus, BIND_STATUS.PA_BIND_INSUFFICIENT_EVIDENCE);
  assert.equal(wordOnly.selectedEntryId, null);
  assert.equal(wordOnly.semanticSense, null);
  // The proposal is kept, so a reader can see what was being argued for.
  assert.equal(wordOnly.semanticSenseProposed, "VECTOR_FIELD");
  assert.deepEqual([...wordOnly.checksNotMade], MAPPING_ORDER.slice(1));

  // Does not fire: the four sense checks all hold.
  const full = base();
  assert.equal(full.bindingStatus, BIND_STATUS.PA_BIND_MATCHED);
  assert.equal(full.selectedEntryId, "VECTOR_FIELD");
  assert.equal(full.semanticSense, "VECTOR_FIELD");
  // And matched is still not drawable.
  assert.equal(full.drawable, false);
  assert.equal(full.admissionStatus, NOT_EVALUATED);
});

// ---------------------------------------------------------------------------
// T04, T05, T06, T07, T08 · what a match does not come with
// ---------------------------------------------------------------------------

test("T04..T08 · a matched object carries no structure nobody supplied", () => {
  const r = base({
    requiredStructures: ["metric", "basis", "domain samples"],
    availableStructures: ["domain samples"],
    requestedOperations: ["norm", "streamline", "projection"],
  });
  // Fires: the metric and the basis are missing, and they stay missing. The
  // record names them rather than letting the match imply them.
  assert.deepEqual([...r.missingOrUnresolved].sort(), ["basis", "metric"]);
  assert.equal(r.structuresMayBeSupplied, false);
  assert.equal(r.operationsAuthorised, false);
  // Even at MATCHED, every derived operation is still only requested.
  assert.equal(r.bindingStatus, BIND_STATUS.PA_BIND_MATCHED);
  assert.deepEqual([...r.requestedOperations], ["norm", "streamline", "projection"]);
  assert.equal(r.drawable, false);

  // Does not fire: everything required is present, and the list is empty —
  // without any operation thereby becoming authorised.
  const supplied = base({
    requiredStructures: ["domain samples"], availableStructures: ["domain samples"],
    requestedOperations: ["streamline"],
  });
  assert.equal(supplied.missingOrUnresolved.length, 0);
  assert.equal(supplied.operationsAuthorised, false);
  assert.equal(supplied.drawable, false);
});

// ---------------------------------------------------------------------------
// T09 · a refused operation does not take its parent with it
// ---------------------------------------------------------------------------

test("T09 · interpolation is refused and the vector field is still there", () => {
  const field = base({ requestedOperations: ["interpolation"] });
  const refusal = refuseOperation(field, {
    operation: "interpolation",
    because: "the source gives samples and never says the field is continuous between them",
  });

  // Fires: the operation is refused. And the parent is the same object, by
  // identity, not a copy with a flag on it.
  assert.equal(refusal.kind, "OPERATION_REFUSAL");
  assert.equal(refusal.parentSurvives, true);
  assert.equal(refusal.parent === field, true);
  assert.equal(refusal.parentStatus, BIND_STATUS.PA_BIND_MATCHED);
  assert.deepEqual([...refusal.parentReferentIds], ["r:u"]);
  assert.match(refusal.line, /still on record/);

  // Does not fire: there is nothing to refuse an operation on.
  assert.throws(() => refuseOperation(null, { operation: "interpolation" }), /no binding record/);
});

// ---------------------------------------------------------------------------
// T10 · scoped silence stays in its scope
// ---------------------------------------------------------------------------

test("T10 · a silence about one question does not block the document's other objects", () => {
  // Fires: the operation that depended on the unavailable evidence is blocked.
  const dependent = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
    upstreamStatuses: [PA_STATUS.PA_EVIDENCE_UNAVAILABLE], operation: "norm",
  });
  assert.equal(dependent.eligible, false);
  assert.equal(dependent.failures[0].id, "G07");

  // Does not fire: the same upstream state, and a mapping that does not need
  // that evidence. The silence was about one question.
  const independent = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
    upstreamStatuses: [PA_STATUS.PA_EVIDENCE_UNAVAILABLE], operation: null,
  });
  assert.equal(independent.eligible, true);
});

// ---------------------------------------------------------------------------
// T11 · DICTIONARY_LIMIT points at the dictionary
// ---------------------------------------------------------------------------

test("T11 · a matcher that found nothing has not established what the dictionary cannot do", () => {
  // Fires: no candidate found. The honest outcome is PCS's own, and the
  // conversion to a source attribution is refused by name.
  const empty = base({ candidateEntryIds: [], selectedEntryId: null });
  assert.equal(empty.bindingStatus, BIND_STATUS.PA_BIND_NO_MATCH);
  assert.throws(() => asSourceAttribution(empty.bindingStatus), /is not a source attribution/);
  assert.throws(() => asSourceAttribution(empty.bindingStatus), /which dictionary version lacks which capability/);

  // Fires: capability evidence that does not name a version or a target is
  // not capability evidence.
  const thin = targetCapabilityEvidence({ requiredCapability: "rank-2 tensor field" });
  assert.equal(thin.sufficient, false);
  assert.match(thin.line, /a matcher that found nothing has not established/);

  // Does not fire: a real mismatch, named on the target side.
  const real = targetCapabilityEvidence({
    dictionaryVersion: "pcs-dictionary@01-24",
    targetEntryId: "VECTOR_FIELD",
    requiredCapability: "rank-2 tensor field over a 4-manifold",
    supportedCapability: ["rank-1 field over R³", "rank-1 field over R⁴"],
    limitationReason: "entries 01 to 24 define no rank-2 field primitive",
    targetEvidenceRef: "pcs-primitive-vector-field.js@entry-24",
    assessmentVersion: "0.3",
  });
  assert.equal(real.sufficient, true);
  assert.equal(real.aboutTheTarget, true);
  assert.equal(real.aboutTheSource, false);
  assert.match(real.line, /entries 01 to 24 define no rank-2 field primitive/);
});

// ---------------------------------------------------------------------------
// T12 · unsettled stays unsettled
// ---------------------------------------------------------------------------

test("T12 · an unsettled candidate is kept and is not promoted", () => {
  // Fires: two candidates and nothing choosing between them.
  const two = base({ candidateEntryIds: ["VECTOR_FIELD", "STREAMLINE"], selectedEntryId: null });
  assert.equal(two.bindingStatus, BIND_STATUS.PA_BIND_AMBIGUOUS);
  assert.equal(two.selectedEntryId, null);
  assert.equal(two.admissionStatus, NOT_EVALUATED);
  assert.notEqual(two.admissionStatus, "PASS");
  // Both candidates stay on record. Ambiguity is not a reason to lose one.
  assert.deepEqual([...two.candidateEntryIds], ["VECTOR_FIELD", "STREAMLINE"]);

  // Does not fire: one candidate, selected, on established sense.
  assert.equal(base().bindingStatus, BIND_STATUS.PA_BIND_MATCHED);
});

// ---------------------------------------------------------------------------
// T13 · a stale check authorises nothing
// ---------------------------------------------------------------------------

test("T13 · a check made against an older version does not carry the binding", () => {
  // Fires: the formula was v1 when the check was made and is v2 now.
  const stale = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
    dependencyVersions: { "eq-2.1": "v1" }, observedVersions: { "eq-2.1": "v2" },
  });
  assert.equal(stale.eligible, false);
  assert.equal(stale.status, BIND_STATUS.PA_BIND_STALE_DEPENDENCY);
  assert.match(stale.line, /was v1 when this was established and is v2 now/);

  const blocked = base({ eligibilityResult: stale });
  assert.equal(blocked.bindingStatus, BIND_STATUS.PA_BIND_STALE_DEPENDENCY);
  assert.equal(blocked.selectedEntryId, "VECTOR_FIELD");

  // Does not fire: the versions agree.
  const fresh = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim(), referent: referent(), spans: [span(1)],
    dependencyVersions: { "eq-2.1": "v1" }, observedVersions: { "eq-2.1": "v1" },
  });
  assert.equal(fresh.eligible, true);
});

// ---------------------------------------------------------------------------
// T14 · provenance, per claim
// ---------------------------------------------------------------------------

test("T14 · where source and model inference both took part, one origin field does not cover both", () => {
  const mixed = base({
    claimIds: ["c:1", "c:2"],
    perClaimOrigin: [
      { claimId: "c:1", origin: "SOURCE_EVIDENCE" },
      { claimId: "c:2", origin: "MODEL_INFERENCE", by: "PCS" },
    ],
  });
  // Fires: the origins differ, and the record says so rather than letting the
  // single sourceOrigin flatten them.
  assert.equal(mixed.originsDiffer, true);
  assert.equal(mixed.perClaimOrigin.length, 2);
  assert.equal(mixed.sameIdentityAsSource, false);

  // Fires: a claim that is a model inference cannot pass the gate as a source
  // claim, whatever the text says.
  const inferred = eligibility({
    documentId: "d", documentVersion: "v1",
    claim: claim({ origin: "MODEL_INFERENCE" }), referent: referent(), spans: [span(1)],
  });
  assert.equal(inferred.eligible, false);
  assert.match(inferred.line, /a model inference is not a source claim/);

  // Does not fire: every claim from the same origin.
  assert.equal(base({ perClaimOrigin: [{ claimId: "c:1", origin: "SOURCE_EVIDENCE" }] }).originsDiffer, false);
});

// ---------------------------------------------------------------------------
// T15 · a run that counted only its successes has not closed
// ---------------------------------------------------------------------------

test("T15 · closure needs every candidate accounted for, not every candidate matched", () => {
  const matched = base();
  const noMatch = base({ candidateEntryIds: [], selectedEntryId: null });

  // Does not fire: nine submitted, two recorded, seven named as never having
  // entered. Nothing was lost, so the stage closes — on accounting, not on
  // success.
  const honest = bindingCoverage({
    documentId: "d", submitted: 9, records: [matched, noMatch],
    notEntered: [
      "§4 table 2 · PA_EXTRACTION_FAILED",
      "§4 table 3 · PA_EXTRACTION_FAILED",
      "§6 eq 6.1 · PA_ANCHOR_UNRESOLVED",
      "§6 eq 6.2 · PA_ANCHOR_UNRESOLVED",
      "§7 fig 3 · PA_EVIDENCE_UNAVAILABLE",
      "appendix A · PA_EXTRACTION_FAILED",
      "appendix B · PA_EXTRACTION_FAILED",
    ],
  });
  assert.equal(honest.bindingAccounted, true);
  assert.equal(honest.closureMet, true);
  assert.equal(honest.matched, 1);
  assert.equal(honest.notEntered.length, 7);
  assert.equal(honest.admissionComplete, NOT_EVALUATED);
  assert.equal(honest.geometryProduced, false);

  // Fires: the same nine, and only the one that matched was written down.
  // Every number in this report is true and the report is false.
  const flattering = bindingCoverage({ documentId: "d", submitted: 9, records: [matched] });
  assert.equal(flattering.bindingAccounted, false);
  assert.equal(flattering.closureMet, false);
  assert.match(flattering.closureReason, /a stage that lost candidates has not closed/);
});

// ---------------------------------------------------------------------------
// T16 · the legacy adapter proposes and does not conclude
// ---------------------------------------------------------------------------

test("T16 · a trigger word cannot write the selected entry", () => {
  // Fires: the legacy adapter supplied this, with every sense check nominally
  // passing. It is demoted to a candidate — if a trigger word could reach
  // MATCHED the whole gate would be ornamental.
  const legacy = base({ legacyProposed: true });
  assert.equal(legacy.legacyOverreachPrevented, true);
  assert.equal(legacy.bindingStatus, BIND_STATUS.PA_BIND_CANDIDATE);
  assert.equal(legacy.selectedEntryId, null);

  // Does not fire: the same evidence, not from the legacy adapter.
  const proper = base({ legacyProposed: false });
  assert.equal(proper.legacyOverreachPrevented, false);
  assert.equal(proper.bindingStatus, BIND_STATUS.PA_BIND_MATCHED);
  assert.equal(proper.selectedEntryId, "VECTOR_FIELD");
});

// ---------------------------------------------------------------------------
// The stage's own boundaries
// ---------------------------------------------------------------------------

test("no binding record claims anything PA-09 has yet to decide", () => {
  for (const r of [base(), base({ candidateEntryIds: [] }), base({ legacyProposed: true })]) {
    assert.equal(r.admissionStatus, NOT_EVALUATED);
    assert.equal(r.representationIntegrity, NOT_EVALUATED);
    assert.equal(r.claimTrue, false);
    assert.equal(r.derivationVerified, false);
    assert.equal(r.experimentReproduced, false);
    assert.equal(r.drawable, false);
    assert.equal(r.productionAccepted, false);
  }
  assert.equal(PAPER_BINDING_SPEC.spec_status, "PROPOSED");
  assert.equal(PAPER_BINDING_SPEC.frozen_on, null);
  assert.deepEqual([...ADMISSION_GATE], ["IDENTITY", "DATA_PRESENCE", "COMPLETENESS", "REPRESENTATION", "DERIVED_OPERATION"]);
});

test("the dictionary's target is unavailable, which is not the dictionary refusing", () => {
  const noVersion = base({ dictionaryVersion: null });
  assert.equal(noVersion.bindingStatus, BIND_STATUS.PA_BIND_TARGET_UNAVAILABLE);
  assert.throws(() => asSourceAttribution(noVersion.bindingStatus), /PCS's state/);
});
