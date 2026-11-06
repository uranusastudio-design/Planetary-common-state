/**
 * Entry 23 — Slice.
 *
 * The two hardest rules get the most witnesses: a thickness is not a licence
 * to average, and "empty" is four different things. Both are places where a
 * renderer would quietly do the wrong thing and nothing would complain.
 *
 * Rule 8: every rule gets a witness that fires and one that does not.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL } from "./pcs-primitive-4d-vector.js";
import { INTEGRITY_REASON } from "./pcs-primitive-nd-projection.js";
import {
  SLICE_SPEC, SLICE_STATUS, SLICE_REASON, SLICE_PROVENANCE,
  CONDITION_KIND, RESTRICTION_KIND, AGGREGATION_METHOD, CONTENT_STATE,
  COVERAGE_BASIS, OPERATION, SLICE_DEGENERATION, SLICE_QUESTION,
  ATTRIBUTION_CLASSES, ROADMAP_BOUNDARY_REASONS,
  sliceCondition, sliceAdmission, slice, sliceCoverageRecord, restrict,
  emptyState, evaluability, operationChain, globalClaim, filterComparison,
  chartInteraction, animationRequest, degenerationOf, attributionOf,
  isRoadmapBoundary, isIntegrityReason, admissionTrace,
} from "./pcs-primitive-slice.js";

const eq = (extra = {}) => sliceCondition({
  kind: CONDITION_KIND.COORDINATE_EQUALITY,
  coordinate: "q4", coordinateAdmitted: true, value: 0,
  unit: "dimensionless", convention: "the source's", semanticsStated: true,
  ...extra,
});
const cut = (condition = eq(), extra = {}) => slice({
  sourceObject: { id: "X" }, condition,
  provenance: SLICE_PROVENANCE.SOURCE_DECLARED, ...extra,
});
const records = [
  { id: "a", coordinates: { q1: 1, q4: 0 } },
  { id: "b", coordinates: { q1: 2, q4: 0 } },
  { id: "c", coordinates: { q1: 3, q4: 5 } },
  { id: "d", coordinates: { q1: 4, q4: -7 } },
];

// ---------------------------------------------------------------------------
// 1 · A slice is a restriction, and not the other four things
// ---------------------------------------------------------------------------

test("a slice excludes rather than compresses, and says so", () => {
  const s = cut();
  assert.equal(s.status, SLICE_STATUS.SLICE_VALID);
  assert.equal(s.restrictionKind, RESTRICTION_KIND.EXACT_SLICE);
  assert.equal(s.sliceViewIsNotTheWholeObject, true);
  for (const not of ["projection", "reconstruction", "aggregation", "interpolation"]) {
    assert.ok(SLICE_SPEC.does_not_imply.includes(not), not);
  }
  assert.ok(SLICE_SPEC.is_not.includes("a filter"));
});

test("every excluded identity is counted, because an absence nobody counted is invisible", () => {
  const r = restrict(cut(), records);
  assert.equal(r.includedCount, 2);
  assert.equal(r.excludedCount, 2);
  assert.deepEqual([...r.excludedIds], ["c", "d"]);
  assert.deepEqual(r.included.map((x) => x.id), ["a", "b"]);
  // Restriction by itself does not touch what it keeps.
  assert.equal(r.retainedValuesUntouched, true);
});

test("restriction alone does not vouch for what comes after it", () => {
  // The narrowing of my own claim: "the retained part is completely faithful"
  // holds only while nothing follows.
  assert.equal(cut().exactRestrictionDoesNotAlterRetainedValues, true);
  const slab = cut(eq({ thickness: 1 }), { aggregation: { method: AGGREGATION_METHOD.MEAN } });
  assert.equal(slab.exactRestrictionDoesNotAlterRetainedValues, false);
});

// ---------------------------------------------------------------------------
// 2 · Thickness is not aggregation — the rule I had wrong
// ---------------------------------------------------------------------------

test("a thick restriction keeps every record and is not an aggregation", () => {
  // I claimed a slice with thickness is already aggregating. It is not:
  // keeping every record inside a slab is still restriction.
  const thick = cut(eq({ thickness: 6 }));
  assert.equal(thick.thickness, 6);
  assert.equal(thick.restrictionKind, RESTRICTION_KIND.THICK_RESTRICTION);
  assert.equal(thick.aggregates, false);
  assert.equal(thick.requiresDerivedOperationAdmission, false);
  assert.equal(thick.thicknessIsNotAnAggregationRule, true);

  const r = restrict(thick, records);
  assert.equal(r.includedCount, 3, "q4 = 5 is inside a slab of half-width 6");
  assert.equal(r.retainedValuesUntouched, true);
});

test("collapsing the slab is the aggregation, and it must name its method", () => {
  const collapsed = cut(eq({ thickness: 6 }), { aggregation: { method: AGGREGATION_METHOD.MEAN } });
  assert.equal(collapsed.restrictionKind, RESTRICTION_KIND.AGGREGATED_SLAB);
  assert.equal(collapsed.aggregates, true);
  assert.equal(collapsed.requiresDerivedOperationAdmission, true);
  assert.ok(degenerationOf(collapsed).includes(SLICE_DEGENERATION.AGGREGATED_SLAB));

  const unnamed = cut(eq({ thickness: 6 }), { aggregation: { method: null } });
  assert.equal(unnamed.reason, SLICE_REASON.AGGREGATION_METHOD_NOT_STATED);
  assert.equal(attributionOf(unnamed.reason), "SOURCE_INCOMPLETE");
  assert.equal(unnamed.gate, ADMISSION_GATE.DERIVED_OPERATION);
});

test("the three kinds are three kinds, however alike they end up drawn", () => {
  const exact = cut();
  const thick = cut(eq({ thickness: 2 }));
  const slab = cut(eq({ thickness: 2 }), { aggregation: { method: AGGREGATION_METHOD.MAX } });
  const kinds = [exact, thick, slab].map((s) => s.restrictionKind);
  assert.equal(new Set(kinds).size, 3);
  assert.deepEqual(kinds, [
    RESTRICTION_KIND.EXACT_SLICE,
    RESTRICTION_KIND.THICK_RESTRICTION,
    RESTRICTION_KIND.AGGREGATED_SLAB,
  ]);
});

test("a zero-thickness slice is legal, and legality is not evaluability", () => {
  // My second claim, that every real slice has thickness, was also too strong.
  const exact = cut();
  assert.equal(exact.thickness, 0);
  assert.equal(exact.status, SLICE_STATUS.SLICE_VALID);

  // And it can be legal while nothing on hand can evaluate it.
  const e = evaluability({ sampledSupportAtCondition: false, continuousIdentityEstablished: true });
  assert.equal(e.evaluable, false);
  assert.equal(e.identityMayStillHold, true);
  assert.match(e.line, /exists and its values are unavailable/);
});

// ---------------------------------------------------------------------------
// 3 · Coverage is a record, and its ratio is a ratio of records
// ---------------------------------------------------------------------------

test("a coverage ratio counts records and is named so", () => {
  const c = sliceCoverageRecord({
    domainDescription: "D", conditionDescription: "q4 = 0",
    sourceCount: 100, includedCount: 17,
  });
  assert.equal(c.sampleCoverage, 0.17);
  assert.equal(c.excludedCount, 83);
  assert.equal(c.coverageBasis, COVERAGE_BASIS.SAMPLE);
  assert.equal(c.coverageSpeaksOf, "RECORDS");
  // The rule entry 20 paid for: a sample support is not a declared domain.
  assert.equal(c.domainFractionClaimable, false);
  assert.equal(c.domainFraction, null);
  assert.match(c.domainFractionNote, /NO MEASURE → NO DOMAIN-FRACTION CLAIM/);
  assert.equal(c.isASingleNumber, false);
});

test("a fraction of the domain needs a measure the source established", () => {
  const measured = sliceCoverageRecord({
    domainDescription: "D", conditionDescription: "q4 ∈ [0, 1]",
    domainMeasure: 4, restrictedMeasure: 1,
  });
  assert.equal(measured.domainFraction, 0.25);
  assert.equal(measured.domainFractionClaimable, true);
  assert.equal(measured.coverageBasis, COVERAGE_BASIS.DOMAIN_MEASURE);

  const neither = sliceCoverageRecord({ domainDescription: "D", conditionDescription: "q4 = 0" });
  assert.equal(neither.coverageBasis, COVERAGE_BASIS.NONE);
  assert.equal(neither.sampleCoverage, null);
});

// ---------------------------------------------------------------------------
// 4 · Empty is four things
// ---------------------------------------------------------------------------

test("no sample matched says nothing about the domain", () => {
  const far = cut(eq({ value: 99 }));
  const r = restrict(far, records);
  assert.equal(r.includedCount, 0);
  assert.equal(r.contentState, CONTENT_STATE.NO_SAMPLE_MATCH);
  assert.equal(r.provesDomainDisjoint, false);

  const st = emptyState({ sampleMatched: false });
  assert.equal(st.state, CONTENT_STATE.NO_SAMPLE_MATCH);
  assert.equal(st.isASampleStatementOnly, true);
  assert.match(st.line, /nothing follows about the domain/);
});

test("the four kinds of nothing are four, and each knows the others exist", () => {
  const seen = new Map();
  seen.set(CONTENT_STATE.PROVEN_DISJOINT,
    emptyState({ domainExtentKnown: true, intersectionProvenEmpty: true }));
  seen.set(CONTENT_STATE.NO_SAMPLE_MATCH, emptyState({}));
  seen.set(CONTENT_STATE.VALUE_UNAVAILABLE, emptyState({ evaluationAuthority: true }));
  seen.set(CONTENT_STATE.VALUE_UNDEFINED, emptyState({ sourceUndefinedHere: true }));

  for (const [expected, st] of seen) {
    assert.equal(st.state, expected);
    assert.ok(!st.distinctFrom.includes(expected));
    assert.equal(st.distinctFrom.length, Object.keys(CONTENT_STATE).length - 1);
  }
  // Only one of the four proves the domain is disjoint.
  const proving = [...seen.values()].filter((s) => s.provesDomainDisjoint);
  assert.equal(proving.length, 1);
  assert.equal(proving[0].state, CONTENT_STATE.PROVEN_DISJOINT);

  // And each says something different on the page.
  const lines = new Set([...seen.values()].map((s) => s.line));
  assert.equal(lines.size, 4);
});

test("a populated restriction is not an empty one", () => {
  assert.equal(emptyState({ sampleMatched: true }).state, CONTENT_STATE.POPULATED);
});

// ---------------------------------------------------------------------------
// 5 · Slicing between samples is reconstruction, borrowed not invented
// ---------------------------------------------------------------------------

test("a slice between samples has no values until entry 20 admitted a rule", () => {
  const none = evaluability({ sampledSupportAtCondition: false });
  assert.equal(none.evaluable, false);
  assert.equal(none.reason, SLICE_REASON.NO_RECONSTRUCTION_AUTHORITY);
  assert.equal(attributionOf(none.reason), "SOURCE_SILENT");

  const borrowed = evaluability({ sampledSupportAtCondition: false, reconstructionAdmitted: true });
  assert.equal(borrowed.evaluable, true);
  assert.equal(borrowed.borrowedAuthority, true);
  assert.match(borrowed.line, /not under a rule 23 invented/);
});

test("a continuity claim is not a reconstruction rule", () => {
  // Entry 20's lesson, restated here because 23 is where it would be
  // forgotten: "f is continuous" does not say what f is between its samples.
  const claimed = evaluability({
    sampledSupportAtCondition: false, continuityClaimed: true,
    continuousIdentityEstablished: true,
  });
  assert.equal(claimed.evaluable, false);
  assert.equal(claimed.continuityIsNotAReconstructionRule, true);

  // The witness that does not fire: samples actually on the cut.
  const onIt = evaluability({ sampledSupportAtCondition: true });
  assert.equal(onIt.evaluable, true);
  assert.equal(onIt.reconstructs, false);
  assert.equal(onIt.authority, "SOURCE_SAMPLES");
});

// ---------------------------------------------------------------------------
// 6 · Order is provenance
// ---------------------------------------------------------------------------

test("a chain is ordered, and is not a set of operations", () => {
  const chain = operationChain([
    { operation: OPERATION.RESTRICT, condition: "q4 = 0" },
    { operation: OPERATION.PROJECT, onto: "(q1, q2, q3)" },
  ]);
  assert.deepEqual([...chain.order], [OPERATION.RESTRICT, OPERATION.PROJECT]);
  assert.equal(chain.ordered, true);
  assert.equal(chain.isASet, false);
  assert.equal(chain.commutes, false);
  assert.equal(chain.slicedBeforeProjecting, true);
});

test("after a projection the condition may have no expression at all", () => {
  const after = operationChain([
    { operation: OPERATION.PROJECT, onto: "(q1, q2, q3)" },
    { operation: OPERATION.RESTRICT, condition: "q4 = 0", conditionSurvivesProjection: false },
  ]);
  assert.equal(after.slicedBeforeProjecting, false);
  assert.equal(after.conditionExpressibleAfterProjection, false);

  const survives = operationChain([
    { operation: OPERATION.PROJECT, onto: "(q1, q2, q4)" },
    { operation: OPERATION.RESTRICT, condition: "q4 = 0", conditionSurvivesProjection: true },
  ]);
  assert.equal(survives.conditionExpressibleAfterProjection, true);
});

// ---------------------------------------------------------------------------
// 7 · What a slice may say about the whole
// ---------------------------------------------------------------------------

test("a property on the slice is not a property of the source", () => {
  const refused = globalClaim({ propertyOnSlice: "f = 0" });
  assert.equal(refused.status, SLICE_STATUS.SLICE_REFUSED);
  assert.equal(refused.reason, SLICE_REASON.GLOBALIZATION_RULE_ABSENT);
  assert.equal(refused.sliceEvidenceAlone, true);
  assert.equal(attributionOf(refused.reason), "SOURCE_SILENT");
  assert.equal(refused.level, REFUSAL_LEVEL.OPERATION, "the slice stands; the global claim does not");
});

test("globalization needs independent evidence, and then both terms are named", () => {
  const made = globalClaim({
    propertyOnSlice: "f = 0",
    globalizationRule: "∂_{q4} f = 0 on D",
    ruleProvenance: "source-established",
  });
  assert.equal(made.claimable, true);
  assert.deepEqual([...made.madeOf], ["SLICE_EVIDENCE", "GLOBALIZATION_RULE"]);
});

// ---------------------------------------------------------------------------
// 8 · Slice beside filter
// ---------------------------------------------------------------------------

test("the same records do not make the same operation", () => {
  const same = filterComparison({
    domainIsDiscrete: true, sliceIds: ["a", "b"], filterIds: ["b", "a"],
  });
  assert.equal(same.sameResultSet, true);
  assert.equal(same.coincidenceLegitimate, true);
  // The point of the pair.
  assert.equal(same.sameOperation, false);
  assert.match(same.line, /the operations are still not the same/);
});

test("filtering samples and slicing a continuous object are not comparable", () => {
  const c = filterComparison({ domainIsDiscrete: false, sliceIds: [], filterIds: [] });
  assert.equal(c.comparableAtAll, false);
  assert.match(c.line, /not comparable operations/);
  // S ∩ C = ∅ says nothing about D ∩ C = ∅.
  assert.equal(c.emptyFilterProvesEmptyDomain, false);
});

// ---------------------------------------------------------------------------
// 9 · A chart breaking where the cut falls
// ---------------------------------------------------------------------------

test("a coordinate-free condition survives a chart that fails there", () => {
  const free = sliceCondition({
    kind: CONDITION_KIND.COORDINATE_FREE, expression: "F⁻¹(c)", semanticsStated: true,
  });
  const i = chartInteraction({ condition: free, chartSingularHere: true });
  assert.equal(i.sliceSurvives, true);
  assert.equal(i.expressionUnavailable, false);
  assert.match(i.line, /the restriction does not: it was never defined through that chart/);
  assert.equal(i.chartFailureIsNotObjectFailure, true);
});

test("a coordinate condition loses its expression there, and is still not refuted", () => {
  const i = chartInteraction({ condition: eq(), chartSingularHere: true });
  assert.equal(i.expressionUnavailable, true);
  assert.equal(i.sliceSurvives, false, "this coordinate expression is unavailable");
  assert.match(i.line, /the restriction itself is not refuted/);
  assert.equal(i.chartFailureIsNotObjectFailure, true);

  // The witness that does not fire.
  const fine = chartInteraction({ condition: eq(), chartSingularHere: false });
  assert.equal(fine.sliceSurvives, true);
  assert.equal(fine.expressionUnavailable, false);
});

// ---------------------------------------------------------------------------
// 10 · A slice is not a hyperplane, and not codimension one
// ---------------------------------------------------------------------------

test("a compound condition is one legal restriction, and not codimension one", () => {
  const compound = sliceCondition({
    kind: CONDITION_KIND.COMPOUND, semanticsStated: true,
    clauses: [
      { coordinate: "q4", value: 0, conditionKind: CONDITION_KIND.COORDINATE_EQUALITY },
      { coordinate: "q7", value: [2, null], conditionKind: CONDITION_KIND.COORDINATE_RANGE },
    ],
  });
  assert.equal(compound.status, SLICE_STATUS.SLICE_VALID);
  assert.equal(compound.codimensionOne, false);
  assert.equal(compound.isHyperplane, false);
  assert.ok(degenerationOf(cut(compound)).includes(SLICE_DEGENERATION.COMPOUND_CONDITION));
});

test("a categorical restriction is legal and is not drawn as a plane", () => {
  const cat = sliceCondition({
    kind: CONDITION_KIND.CATEGORICAL, coordinate: "instrument",
    coordinateAdmitted: true, value: "spectrometer", semanticsStated: true,
  });
  assert.equal(cat.status, SLICE_STATUS.SLICE_VALID);
  assert.equal(cat.isHyperplane, false);

  // The witness that does fire: a numeric equality with no thickness.
  assert.equal(eq().isHyperplane, true);
});

// ---------------------------------------------------------------------------
// 11 · Degenerations
// ---------------------------------------------------------------------------

test("a restriction that excludes nothing is still a restriction", () => {
  // My claim that it stops being a slice was too strong.
  const all = cut(eq({ thickness: 100 }));
  const r = restrict(all, records);
  assert.equal(r.excludedCount, 0);
  assert.equal(all.status, SLICE_STATUS.SLICE_VALID);
  assert.ok(degenerationOf(all, r).includes(SLICE_DEGENERATION.TRIVIAL_RESTRICTION));

  // And with no thickness, where every record already satisfied it.
  const flat = [{ id: "p", coordinates: { q4: 0 } }, { id: "q", coordinates: { q4: 0 } }];
  const s = cut();
  assert.ok(degenerationOf(s, restrict(s, flat)).includes(SLICE_DEGENERATION.IDENTITY_SLICE));
});

test("parallel to a direction without extent is not decided by the word parallel", () => {
  const s = cut();
  const d = degenerationOf(s, null, { parallelToDirectionWithoutExtent: true });
  assert.ok(d.includes(SLICE_DEGENERATION.PARALLEL_TO_A_DIRECTION_WITHOUT_EXTENT));
  // It is flagged, not resolved: the outcome still depends on the condition.
  assert.ok(!d.includes(SLICE_DEGENERATION.NO_SAMPLE_MATCH));
  assert.ok(!d.includes(SLICE_DEGENERATION.TRIVIAL_RESTRICTION));
});

test("a slice of a slice is recorded as one", () => {
  assert.ok(degenerationOf(cut(), null, { priorRestriction: true })
    .includes(SLICE_DEGENERATION.SLICE_OF_SLICE));
  assert.ok(!degenerationOf(cut()).includes(SLICE_DEGENERATION.SLICE_OF_SLICE));
});

// ---------------------------------------------------------------------------
// 12 · Conditions that cannot be used
// ---------------------------------------------------------------------------

test("a slice at a value with several candidate coordinates is underdetermined", () => {
  const c = sliceCondition({
    kind: CONDITION_KIND.COORDINATE_EQUALITY, value: 0, semanticsStated: true,
    candidateCoordinates: ["q2", "q4", "q6"],
  });
  assert.equal(c.reason, SLICE_REASON.CONDITION_UNDERDETERMINED);
  assert.equal(attributionOf(c.reason), "SOURCE_INCOMPLETE");
  assert.equal(c.candidates.length, 3);
});

test("a condition naming a coordinate the source does not have is a contradiction", () => {
  const c = sliceCondition({
    kind: CONDITION_KIND.COORDINATE_EQUALITY, coordinate: "q9",
    coordinateAdmitted: false, value: 0, semanticsStated: true,
  });
  assert.equal(c.reason, SLICE_REASON.CONDITION_COORDINATE_NOT_ADMITTED);
  assert.equal(attributionOf(c.reason), "SOURCE_CONTRADICTION");
  assert.equal(c.level, REFUSAL_LEVEL.IDENTITY);
});

test("a value without its unit and convention is incomplete, not silent", () => {
  const c = sliceCondition({
    kind: CONDITION_KIND.COORDINATE_EQUALITY, coordinate: "q4",
    coordinateAdmitted: true, value: 0, semanticsStated: false,
  });
  assert.equal(c.reason, SLICE_REASON.CONDITION_SEMANTICS_NOT_ESTABLISHED);
  assert.equal(attributionOf(c.reason), "SOURCE_INCOMPLETE");
});

test("a source that never mentions a slice is silent, and nothing is invented", () => {
  const s = slice({ sourceObject: { id: "X" } });
  assert.equal(s.reason, SLICE_REASON.SLICE_NOT_CLAIMED);
  assert.equal(attributionOf(s.reason), "SOURCE_SILENT");
});

test("two incompatible conditions are the source contradicting itself", () => {
  const s = cut(eq(), { conflictingConditions: ["q4 = 0", "q4 = 3"] });
  assert.equal(s.reason, SLICE_REASON.CONDITION_DEFINITIONS_INCOMPATIBLE);
  assert.equal(attributionOf(s.reason), "SOURCE_CONTRADICTION");
  assert.equal(s.level, REFUSAL_LEVEL.OPERATION, "the object survives a bad condition");
});

// ---------------------------------------------------------------------------
// 13 · Admission, the boundary, and the gates
// ---------------------------------------------------------------------------

test("admission needs three things and not a metric", () => {
  const a = sliceAdmission({
    sourceObject: { id: "X" }, condition: eq(),
    provenance: SLICE_PROVENANCE.SOURCE_DECLARED,
  });
  assert.equal(a.admitted, true);
  assert.deepEqual([...a.requires], ["SOURCE_OBJECT", "RESTRICTION_CONDITION", "CONDITION_SEMANTICS"]);
  for (const n of ["METRIC", "CONTINUITY", "DIFFERENTIABILITY", "PROJECTION", "INTERPOLATION", "TIME_ROLE", "SPATIAL_ROLE"]) {
    assert.ok(a.doesNotRequire.includes(n), n);
  }
  // Admission grants one thing and withholds the rest.
  assert.deepEqual([...a.grants], ["A_RESTRICTION_MAY_BE_SPOKEN_OF"]);
  assert.ok(a.doesNotGrant.includes("EVALUABILITY"));
  assert.equal(a.identityIsNotEvaluability, true);

  const without = sliceAdmission({ sourceObject: { id: "X" }, condition: eq() });
  assert.equal(without.admitted, false);
  assert.equal(without.grants.length, 0);
});

test("several fixed cuts are this entry; sweeping them is entry 24", () => {
  const several = animationRequest({ positions: [-1, 0, 1] });
  assert.equal(several.status, SLICE_STATUS.SLICE_VALID);
  assert.equal(several.count, 3);
  assert.equal(several.isAnimation, false);
  assert.equal(several.entry23DefinesWhatAFrameContains, true);

  const swept = animationRequest({ playback: true });
  assert.equal(swept.reason, SLICE_REASON.ANIMATION_NOT_THIS_ENTRY);
  assert.equal(isRoadmapBoundary(swept.reason), true);
  assert.throws(() => attributionOf(swept.reason), /roadmap boundary/);
});

test("there is no sixth attribution class, and the second axis is entry 22's", () => {
  assert.equal(ATTRIBUTION_CLASSES.length, 5);
  for (const r of Object.values(INTEGRITY_REASON)) {
    assert.equal(isIntegrityReason(r), true);
    assert.throws(() => attributionOf(r), /orthogonal to source attribution/);
  }
});

test("the five gates are unchanged, and 23 names what each one asks", () => {
  const t = admissionTrace(cut());
  assert.equal(t.stoppedAt, null);
  assert.equal(t.steps.length, 5);
  assert.equal(t.steps[0].gate, ADMISSION_GATE.IDENTITY);
  assert.equal(t.steps[0].asks, SLICE_QUESTION.SLICE_IDENTITY);
  assert.equal(t.steps.at(-1).asks, SLICE_QUESTION.DERIVED_OPERATIONS);
  // An exact slice needs no derived operation.
  assert.equal(t.steps.at(-1).passed, false);

  const slab = cut(eq({ thickness: 2 }), { aggregation: { method: AGGREGATION_METHOD.MEDIAN } });
  assert.equal(admissionTrace(slab).steps.at(-1).passed, true);
});

test("a refused operation leaves the source object standing", () => {
  const s = cut(eq(), { conflictingConditions: ["q4 = 0", "q4 = 3"] });
  const t = admissionTrace(s);
  assert.equal(t.sourceObjectStands, true);
  assert.equal(t.recordAdmitted, true);
  assert.equal(t.attribution, "SOURCE_CONTRADICTION");

  const identity = slice({ sourceObject: null });
  assert.equal(admissionTrace(identity).sourceObjectStands, false);
});

test("every reason is classified, a roadmap boundary, or on the other axis", () => {
  for (const r of Object.values(SLICE_REASON)) {
    if (isRoadmapBoundary(r)) { assert.throws(() => attributionOf(r)); continue; }
    assert.ok(ATTRIBUTION_CLASSES.includes(attributionOf(r)), `${r}`);
  }
  assert.equal(ROADMAP_BOUNDARY_REASONS.length, 1);
});

test("a PCS-chosen cut stays PCS's, and the middle of a range is still a choice", () => {
  const pcs = slice({
    sourceObject: { id: "X" }, condition: eq(),
    provenance: SLICE_PROVENANCE.PCS_SELECTED, selectionRule: "the middle of the range",
  });
  assert.equal(pcs.layerProvenance, PROVENANCE.PCS_REPRESENTATION);
  assert.equal(pcs.neutralLookingChoiceIsStillAChoice, true);

  const declared = cut();
  assert.equal(declared.layerProvenance, PROVENANCE.SOURCE_STATED);
  assert.equal(declared.neutralLookingChoiceIsStillAChoice, false);
});

test("a condition this renderer cannot evaluate is a dictionary limit, and the slice stands", () => {
  const free = sliceCondition({
    kind: CONDITION_KIND.COORDINATE_FREE, expression: "F⁻¹(c)", semanticsStated: true,
  });
  const r = restrict(cut(free), records);
  assert.equal(r.reason, SLICE_REASON.RESTRICTION_NOT_IMPLEMENTED);
  assert.equal(attributionOf(r.reason), "DICTIONARY_LIMIT");
  assert.equal(admissionTrace(r).sourceObjectStands, true);
});

test("the spec declares what it is not, and nothing is frozen yet", () => {
  assert.ok(SLICE_SPEC.is_not.includes("Time / Parameter Animation"));
  assert.ok(SLICE_SPEC.does_not_imply.includes("codimension_one"));
  assert.ok(SLICE_SPEC.does_not_imply.includes("evaluability_from_available_samples"));
  assert.equal(SLICE_SPEC.version, "1.0-FROZEN");
  assert.equal(SLICE_SPEC.frozen_on, "2026-10-07", "frozen_on points at the walk that earned it");
});
