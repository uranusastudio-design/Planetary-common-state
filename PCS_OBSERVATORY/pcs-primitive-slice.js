/**
 * Entry 23 — Slice.
 *
 * Built from primitive-slice-text-spec.md and nothing else. No schematic
 * existed when this was written; the picture is asked for afterwards so the
 * two readings can disagree on their own evidence.
 *
 * Entry 22 presses n dimensions into three. This entry does the other thing a
 * person does with something too big to see — takes a layer out of it — and
 * the first thing to say is that it is not a weaker projection:
 *
 *     SLICE = RESTRICTION TO AN ADMITTED SUBSET
 *
 *     D_C = D ∩ C          f|_{D_C} : D_C → V
 *
 * A projection keeps every record and may merge the distinctions between
 * them. A slice keeps every distinction and excludes records outright, so the
 * two losses have opposite shapes and cannot share a record:
 *
 *     PROJECTION LOSS = DISTINCTIONS ERASED BY MAP
 *     SLICE LOSS      = SOURCE EXTENT EXCLUDED BY RESTRICTION
 *
 * And the loss a projection makes is *in* the picture — a collision is the
 * loss becoming visible. A slice's loss is outside the picture entirely. It
 * is an absence, and an absence is invisible, which is why this entry's
 * hardest rule is about the frame rather than the geometry:
 *
 *     SLICE GEOMETRY MAY BE VISUALLY IDENTICAL TO STANDALONE GEOMETRY
 *     SLICE CONTEXT IS A FIRST-CLASS DISPLAY STATE
 *
 * FROZEN v1.0, accepted by Alvin 2026-10-07 after the three-item walk
 * recorded in ENTRY_23_WALK_2026-10-07.md.
 */

import {
  PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  INTEGRITY, INTEGRITY_REASON, INTEGRITY_REASONS,
} from "./pcs-primitive-nd-projection.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL, INTEGRITY, INTEGRITY_REASON };

export const SLICE_SPEC = Object.freeze({
  id: "SLICE",
  ordinal: 23,
  stage: "ND_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-07",
  identity: "RESTRICTION_TO_AN_ADMITTED_SUBSET",
  definition: "the layer a source declared or PCS chose to take out of an object — kept apart from the object it was taken from",
  invariant: "a slice excludes rather than compresses · its loss is outside the picture · identity is not evaluability",
  supports: Object.freeze([
    "exact_zero_thickness_restriction",
    "thick_restriction_without_aggregation",
    "aggregated_slab_with_a_declared_method",
    "coordinate_free_slice_conditions",
    "compound_and_categorical_conditions",
    "four_distinct_kinds_of_empty",
    "coverage_as_a_record_rather_than_a_number",
    "ordered_operation_chains",
    "slice_context_as_persistent_display_state",
  ]),
  does_not_imply: Object.freeze([
    "projection", "interpolation", "reconstruction", "aggregation",
    "averaging", "nearest_neighbour_selection", "continuity",
    "differentiability", "metric", "codimension_one", "hyperplane_geometry",
    "time_role", "spatial_role", "global_property", "whole_object",
    "evaluability_from_available_samples",
  ]),
  is_not: Object.freeze([
    "nD → 3D Projection", "Time / Parameter Animation",
    "a filter", "an aggregation", "a reconstruction",
  ]),
});

export const SLICE_STATUS = Object.freeze({
  SLICE_VALID: "SLICE_VALID",
  SLICE_REFUSED: "SLICE_REFUSED",
});

/** Whose slice it is. Inherited from 22 unchanged, and the middle is permanent. */
export const SLICE_PROVENANCE = Object.freeze({
  SOURCE_DECLARED: "SOURCE_DECLARED",
  PCS_SELECTED: "PCS_SELECTED",
  PCS_DERIVED: "PCS_DERIVED",
});

/**
 * What the condition is, so that a slice is never hard-coded as a hyperplane.
 *
 *     SLICE ≠ CODIMENSION 1
 *
 * A categorical equality is a legal restriction where the domain's semantics
 * allow one, and a compound condition is legal too.
 */
export const CONDITION_KIND = Object.freeze({
  COORDINATE_EQUALITY: "COORDINATE_EQUALITY",
  COORDINATE_RANGE: "COORDINATE_RANGE",
  COORDINATE_FREE: "COORDINATE_FREE",
  CATEGORICAL: "CATEGORICAL",
  COMPOUND: "COMPOUND",
});

/**
 * The three things that may end up drawn alike and may never be merged.
 *
 *     EXACT SLICE ≠ THICK RESTRICTION ≠ AGGREGATED SLAB
 */
export const RESTRICTION_KIND = Object.freeze({
  EXACT_SLICE: "EXACT_SLICE",
  THICK_RESTRICTION: "THICK_RESTRICTION",
  AGGREGATED_SLAB: "AGGREGATED_SLAB",
});

export const AGGREGATION_METHOD = Object.freeze({
  MEAN: "MEAN", MAX: "MAX", MIN: "MIN",
  NEAREST: "NEAREST", SUM: "SUM", MEDIAN: "MEDIAN",
});

/**
 * Empty is four different things, and they may not be collapsed into one.
 *
 *     EMPTY DOMAIN INTERSECTION ≠ NO SAMPLE MATCH
 *                               ≠ VALUE UNAVAILABLE
 *                               ≠ VALUE UNDEFINED
 */
export const CONTENT_STATE = Object.freeze({
  POPULATED: "POPULATED",
  PROVEN_DISJOINT: "PROVEN_DISJOINT",
  NO_SAMPLE_MATCH: "NO_SAMPLE_MATCH",
  VALUE_UNAVAILABLE: "VALUE_UNAVAILABLE",
  VALUE_UNDEFINED: "VALUE_UNDEFINED",
});

/** What a coverage number is a fraction *of*. There is no third option. */
export const COVERAGE_BASIS = Object.freeze({
  SAMPLE: "SAMPLE",
  DOMAIN_MEASURE: "DOMAIN_MEASURE",
  NONE: "NONE",
});

export const OPERATION = Object.freeze({
  RESTRICT: "RESTRICT",
  PROJECT: "PROJECT",
  AGGREGATE: "AGGREGATE",
});

export const SLICE_REASON = Object.freeze({
  SLICE_NOT_CLAIMED: "SLICE_NOT_CLAIMED",
  CONDITION_NOT_STATED: "CONDITION_NOT_STATED",
  CONDITION_SEMANTICS_NOT_ESTABLISHED: "CONDITION_SEMANTICS_NOT_ESTABLISHED",
  CONDITION_UNDERDETERMINED: "CONDITION_UNDERDETERMINED",
  CONDITION_COORDINATE_NOT_ADMITTED: "CONDITION_COORDINATE_NOT_ADMITTED",
  CONDITION_VALUE_INCOMPLETE: "CONDITION_VALUE_INCOMPLETE",
  CONDITION_DEFINITIONS_INCOMPATIBLE: "CONDITION_DEFINITIONS_INCOMPATIBLE",
  SOURCE_CLAIMED_NONEMPTY_BUT_DISJOINT: "SOURCE_CLAIMED_NONEMPTY_BUT_DISJOINT",
  NO_RECONSTRUCTION_AUTHORITY: "NO_RECONSTRUCTION_AUTHORITY",
  AGGREGATION_METHOD_NOT_STATED: "AGGREGATION_METHOD_NOT_STATED",
  NO_MEASURE_FOR_DOMAIN_FRACTION: "NO_MEASURE_FOR_DOMAIN_FRACTION",
  GLOBALIZATION_RULE_ABSENT: "GLOBALIZATION_RULE_ABSENT",
  RESTRICTION_NOT_IMPLEMENTED: "RESTRICTION_NOT_IMPLEMENTED",
  ANIMATION_NOT_THIS_ENTRY: "ANIMATION_NOT_THIS_ENTRY",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "SLICE", status: SLICE_STATUS.SLICE_REFUSED, reason, detail, ...extra,
});
const ok = (fields) => Object.freeze({
  kind: "SLICE", status: SLICE_STATUS.SLICE_VALID, reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// The condition
// ---------------------------------------------------------------------------

/**
 * A restriction condition, and what it takes to be one.
 *
 * The minimum for admission is
 *
 *     SOURCE OBJECT + RESTRICTION CONDITION + CONDITION SEMANTICS
 *
 * For q₄ = 0 that means knowing which admitted coordinate q₄ names, that the
 * equality's value, unit and convention are sufficient, and whose object it
 * restricts. A metric is *not* required, and neither is continuity,
 * differentiability, projection, interpolation, a TIME role or a spatial one.
 */
export function sliceCondition({
  kind = null, coordinate = null, coordinateAdmitted = false,
  value = null, unit = null, convention = null,
  thickness = 0, expression = null, clauses = null,
  candidateCoordinates = null, semanticsStated = false,
} = {}) {
  if (!kind || !Object.hasOwn(CONDITION_KIND, kind)) {
    return refuse(SLICE_REASON.CONDITION_NOT_STATED,
      "a slice is spoken of and no restriction condition is given",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (Array.isArray(candidateCoordinates) && candidateCoordinates.length > 1) {
    return refuse(SLICE_REASON.CONDITION_UNDERDETERMINED,
      `"a slice at ${value}" names a value and leaves ${candidateCoordinates.length} coordinates it could belong to`,
      {
        gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION,
        candidates: Object.freeze([...candidateCoordinates]),
      });
  }
  if (kind === CONDITION_KIND.COMPOUND) {
    if (!Array.isArray(clauses) || clauses.length < 2) {
      return refuse(SLICE_REASON.CONDITION_NOT_STATED,
        "a compound restriction needs its clauses",
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
    }
    return ok({
      kind: "SLICE_CONDITION",
      conditionKind: kind,
      clauses: Object.freeze(clauses.map((c) => Object.freeze({ ...c }))),
      thickness: 0,
      semanticsStated,
      // q₄ = 0, q₇ > 2 is one legal restriction, and a slice is not
      // automatically a hyperplane.
      codimensionOne: false,
      isHyperplane: false,
    });
  }
  if (kind === CONDITION_KIND.COORDINATE_FREE) {
    if (!expression) {
      return refuse(SLICE_REASON.CONDITION_NOT_STATED,
        "a coordinate-free condition needs the relation that defines it",
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
    }
    return ok({
      kind: "SLICE_CONDITION",
      conditionKind: kind,
      expression, thickness: 0, semanticsStated,
      coordinate: null,
      // The point of this kind: the slice exists without reference to any
      // one chart, so a chart breaking where it falls cannot kill it.
      coordinateFree: true,
      isHyperplane: false,
    });
  }
  if (!coordinate) {
    return refuse(SLICE_REASON.CONDITION_NOT_STATED,
      "a coordinate condition needs the coordinate it restricts",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (!coordinateAdmitted) {
    return refuse(SLICE_REASON.CONDITION_COORDINATE_NOT_ADMITTED,
      `${coordinate} is named by the condition and is not an admitted coordinate of the source`,
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  const needsValue = kind !== CONDITION_KIND.COORDINATE_RANGE;
  if (needsValue && (value === null || value === undefined)) {
    return refuse(SLICE_REASON.CONDITION_VALUE_INCOMPLETE,
      `the condition restricts ${coordinate} and does not say to what`,
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
  }
  if (!semanticsStated) {
    return refuse(SLICE_REASON.CONDITION_SEMANTICS_NOT_ESTABLISHED,
      `the condition reads ${coordinate} = ${value} and the value's unit and convention are not established`,
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
  }
  const t = Number.isFinite(thickness) ? Math.abs(thickness) : 0;
  return ok({
    kind: "SLICE_CONDITION",
    conditionKind: kind,
    coordinate, value, unit, convention,
    thickness: t,
    semanticsStated: true,
    coordinateFree: false,
    // A categorical equality is a restriction like any other, and drawing it
    // as a plane would be a geometry nobody stated.
    isHyperplane: kind === CONDITION_KIND.COORDINATE_EQUALITY && t === 0 && typeof value === "number",
    codimensionOne: kind === CONDITION_KIND.COORDINATE_EQUALITY,
  });
}

// ---------------------------------------------------------------------------
// Admission
// ---------------------------------------------------------------------------

/**
 * Whether a restriction may exist at all, and what that does not grant.
 *
 * It grants the right to speak of D ∩ C. It does not grant the ability to
 * find out what is in there, which is a separate question entirely:
 *
 *     SLICE IDENTITY ≠ SLICE EVALUABILITY
 */
export function sliceAdmission({
  sourceObject = null, condition = null, provenance = null,
} = {}) {
  const admitted = Boolean(
    sourceObject
    && condition && condition.status === SLICE_STATUS.SLICE_VALID
    && provenance && Object.hasOwn(SLICE_PROVENANCE, provenance),
  );
  return Object.freeze({
    kind: "SLICE_ADMISSION",
    admitted,
    provenance: admitted ? provenance : null,
    requires: Object.freeze(["SOURCE_OBJECT", "RESTRICTION_CONDITION", "CONDITION_SEMANTICS"]),
    // Named so that nobody adds one later out of habit.
    doesNotRequire: Object.freeze([
      "METRIC", "CONTINUITY", "DIFFERENTIABILITY", "PROJECTION",
      "INTERPOLATION", "TIME_ROLE", "SPATIAL_ROLE",
    ]),
    grants: Object.freeze(admitted ? ["A_RESTRICTION_MAY_BE_SPOKEN_OF"] : []),
    doesNotGrant: Object.freeze([
      "EVALUABILITY", "RECONSTRUCTION", "AGGREGATION", "GLOBAL_PROPERTY",
      "THE_WHOLE_OBJECT",
    ]),
    identityIsNotEvaluability: true,
  });
}

// ---------------------------------------------------------------------------
// The slice
// ---------------------------------------------------------------------------

/**
 * A restriction, with its provenance and the kind of restriction it is.
 *
 * The three kinds are kept apart from the start, because they may end up
 * drawn alike and their provenance may never be merged:
 *
 *     EXACT SLICE ≠ THICK RESTRICTION ≠ AGGREGATED SLAB
 *
 * And the one that has to be held firmly, or a renderer that sees a thickness
 * starts averaging quietly:
 *
 *     NONZERO THICKNESS ⇏ AGGREGATION
 */
export function slice({
  sourceObject = null, condition = null, provenance = null,
  aggregation = null, selectionRule = null, declaredBy = null,
  conflictingConditions = null, sourceClaimsNonEmpty = false,
} = {}) {
  if (!sourceObject) {
    return refuse(SLICE_REASON.SLICE_NOT_CLAIMED,
      "there is no source object for a restriction to restrict",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (!provenance || !Object.hasOwn(SLICE_PROVENANCE, provenance)) {
    return refuse(SLICE_REASON.SLICE_NOT_CLAIMED,
      "nobody has claimed a slice: the source declares none and PCS has selected none",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (Array.isArray(conflictingConditions) && conflictingConditions.length > 1) {
    return refuse(SLICE_REASON.CONDITION_DEFINITIONS_INCOMPATIBLE,
      "the source gives two slice conditions that cannot both hold",
      {
        gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION,
        conditions: Object.freeze([...conflictingConditions]),
      });
  }
  if (!condition || condition.status !== SLICE_STATUS.SLICE_VALID) {
    return condition && condition.status === SLICE_STATUS.SLICE_REFUSED
      ? condition
      : refuse(SLICE_REASON.CONDITION_NOT_STATED,
        "a slice is claimed and no usable condition accompanies it",
        { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }

  const thick = condition.thickness > 0;
  const aggregating = Boolean(aggregation);
  if (aggregating && !Object.hasOwn(AGGREGATION_METHOD, aggregation.method || "")) {
    return refuse(SLICE_REASON.AGGREGATION_METHOD_NOT_STATED,
      "a slab is collapsed to one value and the method that collapses it is not named",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  const restrictionKind = aggregating
    ? RESTRICTION_KIND.AGGREGATED_SLAB
    : thick ? RESTRICTION_KIND.THICK_RESTRICTION : RESTRICTION_KIND.EXACT_SLICE;

  return ok({
    kind: "SLICE",
    sourceObject, condition, provenance, declaredBy, selectionRule,
    restrictionKind,
    thickness: condition.thickness,
    // The line the whole entry turns on. A thickness is not a licence.
    aggregates: aggregating,
    thicknessIsNotAnAggregationRule: true,
    aggregation: aggregating ? Object.freeze({ ...aggregation }) : null,
    // Only the collapsing kind is a derived operation.
    requiresDerivedOperationAdmission: aggregating,
    layerProvenance: provenance === SLICE_PROVENANCE.SOURCE_DECLARED
      ? PROVENANCE.SOURCE_STATED
      : provenance === SLICE_PROVENANCE.PCS_DERIVED
        ? PROVENANCE.PCS_DERIVED
        : PROVENANCE.PCS_REPRESENTATION,
    // "The middle one" of a range looks like no choice at all.
    neutralLookingChoiceIsStillAChoice: provenance !== SLICE_PROVENANCE.SOURCE_DECLARED,
    sourceClaimsNonEmpty,
    // Restriction by itself does not touch what it keeps — and says only
    // that, because 23 cannot vouch for what comes after it.
    exactRestrictionDoesNotAlterRetainedValues: !aggregating,
    sliceViewIsNotTheWholeObject: true,
  });
}

// ---------------------------------------------------------------------------
// Coverage — a record, not a number
// ---------------------------------------------------------------------------

/**
 * What the restriction excluded.
 *
 * Entry 22's kernel has no analogue here and none should be invented. What
 * this carries is (D, C, D_C, coverage status), and any ratio it computes is
 * a ratio of *records*:
 *
 *     SAMPLE COVERAGE ≠ DOMAIN COVERAGE
 *
 * because entry 20 already caught that a sample support is not a declared
 * domain. A fraction of the domain needs the source to have established a
 * measure, and without one there is no such claim to make:
 *
 *     NO MEASURE → NO DOMAIN-FRACTION CLAIM
 */
export function sliceCoverageRecord({
  domainDescription = null, conditionDescription = null,
  sourceCount = null, includedCount = null,
  domainMeasure = null, restrictedMeasure = null,
  contentState = CONTENT_STATE.POPULATED,
} = {}) {
  const counted = Number.isInteger(sourceCount) && Number.isInteger(includedCount)
    && sourceCount > 0 && includedCount >= 0 && includedCount <= sourceCount;
  const measured = Number.isFinite(domainMeasure) && domainMeasure > 0
    && Number.isFinite(restrictedMeasure);
  return Object.freeze({
    kind: "SLICE_COVERAGE_RECORD",
    domain: domainDescription,
    condition: conditionDescription,
    restrictedDomain: domainDescription && conditionDescription
      ? `${domainDescription} ∩ ${conditionDescription}` : null,
    contentState,
    sourceCount: counted ? sourceCount : null,
    includedCount: counted ? includedCount : null,
    excludedCount: counted ? sourceCount - includedCount : null,
    // Named, not just computed. The name is the rule.
    sampleCoverage: counted ? includedCount / sourceCount : null,
    coverageBasis: counted ? COVERAGE_BASIS.SAMPLE
      : measured ? COVERAGE_BASIS.DOMAIN_MEASURE : COVERAGE_BASIS.NONE,
    coverageSpeaksOf: counted ? "RECORDS" : measured ? "DOMAIN_MEASURE" : null,
    domainFraction: measured ? restrictedMeasure / domainMeasure : null,
    domainFractionClaimable: measured,
    domainFractionNote: measured
      ? "the source established a measure, so a fraction of the domain may be stated"
      : "NO MEASURE → NO DOMAIN-FRACTION CLAIM · a count of records is not a fraction of a domain",
    // The thing this record exists instead of.
    isASingleNumber: false,
  });
}

// ---------------------------------------------------------------------------
// Restricting actual records
// ---------------------------------------------------------------------------

function satisfies(condition, record) {
  const c = condition;
  if (c.conditionKind === CONDITION_KIND.COMPOUND) {
    return c.clauses.every((clause) => satisfies(
      { ...clause, conditionKind: clause.conditionKind || CONDITION_KIND.COORDINATE_EQUALITY, thickness: clause.thickness || 0 },
      record,
    ));
  }
  if (c.conditionKind === CONDITION_KIND.COORDINATE_FREE) return null;
  const v = record.coordinates ? record.coordinates[c.coordinate] : undefined;
  if (v === undefined) return null;
  if (c.conditionKind === CONDITION_KIND.CATEGORICAL) return v === c.value;
  if (c.conditionKind === CONDITION_KIND.COORDINATE_RANGE) {
    const [lo, hi] = Array.isArray(c.value) ? c.value : [null, null];
    return (lo === null || v >= lo) && (hi === null || v <= hi);
  }
  return Math.abs(v - c.value) <= (c.thickness || 0);
}

/**
 * Apply the restriction to records the source actually gave.
 *
 * Every excluded identity is kept as an exclusion rather than dropped: the
 * loss of a slice is an absence, and an absence nobody counted is invisible.
 */
export function restrict(s, records) {
  if (!s || s.status !== SLICE_STATUS.SLICE_VALID) {
    return refuse(SLICE_REASON.SLICE_NOT_CLAIMED,
      "there is no admitted restriction to apply",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (s.condition.conditionKind === CONDITION_KIND.COORDINATE_FREE) {
    return refuse(SLICE_REASON.RESTRICTION_NOT_IMPLEMENTED,
      `${s.condition.expression} is a legal condition this renderer cannot evaluate; the slice stands and its contents do not`,
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  const list = Array.isArray(records) ? records : [];
  const included = [];
  const excluded = [];
  for (const r of list) {
    const inside = satisfies(s.condition, r);
    if (inside === null) {
      return refuse(SLICE_REASON.CONDITION_COORDINATE_NOT_ADMITTED,
        `record ${r.id ?? "(unnamed)"} does not carry the coordinate the condition restricts`,
        { gate: ADMISSION_GATE.DATA_PRESENCE, level: REFUSAL_LEVEL.OPERATION });
    }
    (inside ? included : excluded).push(r);
  }
  const empty = included.length === 0;
  return ok({
    kind: "RESTRICTED_SET",
    slice: s,
    included: Object.freeze(included.map((r) => Object.freeze({ ...r }))),
    excludedIds: Object.freeze(excluded.map((r) => r.id)),
    includedCount: included.length,
    excludedCount: excluded.length,
    // No sample matched is a statement about samples only.
    contentState: empty ? CONTENT_STATE.NO_SAMPLE_MATCH : CONTENT_STATE.POPULATED,
    emptyBecauseNoSampleMatched: empty,
    provesDomainDisjoint: false,
    retainedValuesUntouched: !s.aggregates,
  });
}

// ---------------------------------------------------------------------------
// Emptiness — four states, never one
// ---------------------------------------------------------------------------

/**
 * Which kind of nothing this is.
 *
 * Collapsing these into a single EMPTY is the spatial form of the mistake
 * entry 17's second gate exists to prevent.
 */
export function emptyState({
  domainExtentKnown = false, intersectionProvenEmpty = false,
  sampleMatched = false, evaluationAuthority = false,
  sourceUndefinedHere = false,
} = {}) {
  const state = sourceUndefinedHere ? CONTENT_STATE.VALUE_UNDEFINED
    : domainExtentKnown && intersectionProvenEmpty ? CONTENT_STATE.PROVEN_DISJOINT
      : sampleMatched ? CONTENT_STATE.POPULATED
        : evaluationAuthority ? CONTENT_STATE.VALUE_UNAVAILABLE
          : CONTENT_STATE.NO_SAMPLE_MATCH;
  const line = {
    [CONTENT_STATE.PROVEN_DISJOINT]: "EMPTY — PROVEN OUTSIDE / DISJOINT",
    [CONTENT_STATE.NO_SAMPLE_MATCH]: "NO MATCHING SOURCE SAMPLES · nothing follows about the domain",
    [CONTENT_STATE.VALUE_UNAVAILABLE]: "SLICE LOCATION ADMITTED · VALUE UNAVAILABLE",
    [CONTENT_STATE.VALUE_UNDEFINED]: "THE SOURCE OBJECT IS UNDEFINED HERE · this is not a sample absence",
    [CONTENT_STATE.POPULATED]: "records lie on this restriction",
  }[state];
  return Object.freeze({
    kind: "SLICE_CONTENT_STATE",
    state, line,
    // The inference this entry most needs to refuse.
    provesDomainDisjoint: state === CONTENT_STATE.PROVEN_DISJOINT,
    isASampleStatementOnly: state === CONTENT_STATE.NO_SAMPLE_MATCH,
    distinctFrom: Object.freeze(Object.values(CONTENT_STATE).filter((v) => v !== state)),
  });
}

// ---------------------------------------------------------------------------
// Evaluability — identity is not the ability to find out
// ---------------------------------------------------------------------------

/**
 * Three cases that may not be mixed, for a slice that falls between samples.
 *
 *     SLICE ADMISSION ≠ VALUE RECONSTRUCTION ADMISSION
 *     CONTINUITY CLAIM ≠ RECONSTRUCTION RULE
 *
 * A source saying *f is continuous* is not a rule for finding f between its
 * samples, and entry 23 has no authority to invent one.
 */
export function evaluability({
  sampledSupportAtCondition = false,
  continuousIdentityEstablished = false,
  reconstructionAdmitted = false,
  continuityClaimed = false,
} = {}) {
  if (sampledSupportAtCondition) {
    return Object.freeze({
      kind: "SLICE_EVALUABILITY",
      evaluable: true, authority: "SOURCE_SAMPLES",
      line: "the source's own samples lie on this restriction",
      reconstructs: false,
    });
  }
  if (reconstructionAdmitted) {
    return Object.freeze({
      kind: "SLICE_EVALUABILITY",
      evaluable: true, authority: "ENTRY_20_RECONSTRUCTION",
      line: "evaluated under the reconstruction entry 20 already admitted, not under a rule 23 invented",
      reconstructs: true,
      borrowedAuthority: true,
    });
  }
  return Object.freeze({
    kind: "SLICE_EVALUABILITY",
    evaluable: false,
    authority: null,
    // Identity may still hold. That is the whole point of the pair.
    identityMayStillHold: continuousIdentityEstablished,
    line: continuousIdentityEstablished
      ? "the restriction exists and its values are unavailable"
      : "no sample lies on this restriction",
    continuityClaimed,
    continuityIsNotAReconstructionRule: continuityClaimed || null,
    reason: SLICE_REASON.NO_RECONSTRUCTION_AUTHORITY,
  });
}

// ---------------------------------------------------------------------------
// Order, and what a slice may say about the whole
// ---------------------------------------------------------------------------

/**
 * The chain, in order.
 *
 *     P ∘ R_C ≠ R_C' ∘ P        OPERATION ORDER IS REPRESENTATION PROVENANCE
 *     { R_C, P } ≠ ( R_C → P )
 *
 * And the sharper half: after a projection the condition may have no
 * expression at all, because the coordinate it names may not survive.
 */
export function operationChain(steps) {
  const list = Array.isArray(steps) ? steps : [];
  const bad = list.find((s) => !Object.hasOwn(OPERATION, s.operation || ""));
  if (bad) {
    return refuse(SLICE_REASON.RESTRICTION_NOT_IMPLEMENTED,
      `${bad.operation} is not an operation this chain can record`,
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  const order = list.map((s) => s.operation);
  const restrictIndex = order.indexOf(OPERATION.RESTRICT);
  const projectIndex = order.indexOf(OPERATION.PROJECT);
  const both = restrictIndex >= 0 && projectIndex >= 0;
  return ok({
    kind: "OPERATION_CHAIN",
    steps: Object.freeze(list.map((s) => Object.freeze({ ...s }))),
    order: Object.freeze(order),
    ordered: true,
    isASet: false,
    slicedBeforeProjecting: both ? restrictIndex < projectIndex : null,
    // The condition may not be expressible on the far side of a projection,
    // so the two orders are not two spellings of one thing.
    conditionExpressibleAfterProjection: both && restrictIndex > projectIndex
      ? (list[restrictIndex].conditionSurvivesProjection === true)
      : null,
    commutes: false,
    note: "the order is part of the provenance, not a detail of how it was run",
  });
}

/**
 * Whether something true on the slice may be said about the source.
 *
 *     PROPERTY ON SLICE ⇏ PROPERTY GLOBALLY
 *     GLOBALIZATION REQUIRES INDEPENDENT EVIDENCE
 *
 * A declared symmetry is not enough by itself. A source-established
 * derivative condition along the restricted coordinate is.
 */
export function globalClaim({
  propertyOnSlice = null, globalizationRule = null, ruleProvenance = null,
} = {}) {
  if (!globalizationRule) {
    return refuse(SLICE_REASON.GLOBALIZATION_RULE_ABSENT,
      `${propertyOnSlice ?? "a property"} holds on this restriction, and nothing establishes that it holds off it`,
      {
        gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION,
        propertyOnSlice,
        sliceEvidenceAlone: true,
      });
  }
  return ok({
    kind: "GLOBAL_CLAIM",
    propertyOnSlice, globalizationRule, ruleProvenance,
    // Both terms, or it stops.
    madeOf: Object.freeze(["SLICE_EVIDENCE", "GLOBALIZATION_RULE"]),
    claimable: true,
  });
}

/**
 * A slice beside a filter.
 *
 *     SLICE RESULT = FILTER RESULT          (sometimes)
 *     SAME RESULT SET ≠ SAME OPERATION IDENTITY
 *     FILTERING SAMPLES ≠ SLICING CONTINUOUS SOURCE
 */
export function filterComparison({
  domainIsDiscrete = false, sliceIds = null, filterIds = null,
} = {}) {
  const a = Object.freeze([...(sliceIds || [])].sort());
  const b = Object.freeze([...(filterIds || [])].sort());
  const sameSet = a.length === b.length && a.every((v, i) => v === b[i]);
  return Object.freeze({
    kind: "SLICE_FILTER_COMPARISON",
    sameResultSet: sameSet,
    sameOperation: false,
    // On a purely discrete domain the two legitimately coincide.
    coincidenceLegitimate: domainIsDiscrete && sameSet,
    comparableAtAll: domainIsDiscrete,
    line: domainIsDiscrete
      ? "a discrete domain lets filter and restriction return the same records · the operations are still not the same"
      : "filtering existing samples and slicing a continuous object are not comparable operations",
    // S ∩ C = ∅ says nothing about D ∩ C.
    emptyFilterProvesEmptyDomain: false,
  });
}

/**
 * A chart breaking where the cut falls.
 *
 *     CHART FAILURE ≠ SLICE OBJECT FAILURE
 *     SLICE IDENTITY ≠ ONE PARTICULAR COORDINATE EXPRESSION OF THE SLICE
 *
 * Entry 21's `object ≠ coordinates`, arriving as a direct consequence.
 */
export function chartInteraction({ condition = null, chartSingularHere = false } = {}) {
  const free = Boolean(condition && condition.coordinateFree);
  return Object.freeze({
    kind: "SLICE_CHART_INTERACTION",
    chartSingularHere,
    conditionIsCoordinateFree: free,
    sliceSurvives: free || !chartSingularHere,
    expressionUnavailable: chartSingularHere && !free,
    line: !chartSingularHere
      ? "the chart holds where the cut falls"
      : free
        ? "the chart fails here and the restriction does not: it was never defined through that chart"
        : "the chart fails here, so this coordinate expression of the restriction is unavailable · the restriction itself is not refuted",
    chartFailureIsNotObjectFailure: true,
  });
}

// ---------------------------------------------------------------------------
// Attribution — the five, unchanged, with 22's second axis inherited
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  [SLICE_REASON.SLICE_NOT_CLAIMED]: "SOURCE_SILENT",
  [SLICE_REASON.CONDITION_NOT_STATED]: "SOURCE_SILENT",
  [SLICE_REASON.NO_MEASURE_FOR_DOMAIN_FRACTION]: "SOURCE_SILENT",
  [SLICE_REASON.GLOBALIZATION_RULE_ABSENT]: "SOURCE_SILENT",
  [SLICE_REASON.NO_RECONSTRUCTION_AUTHORITY]: "SOURCE_SILENT",
  [SLICE_REASON.CONDITION_SEMANTICS_NOT_ESTABLISHED]: "SOURCE_INCOMPLETE",
  [SLICE_REASON.CONDITION_VALUE_INCOMPLETE]: "SOURCE_INCOMPLETE",
  [SLICE_REASON.CONDITION_UNDERDETERMINED]: "SOURCE_INCOMPLETE",
  [SLICE_REASON.AGGREGATION_METHOD_NOT_STATED]: "SOURCE_INCOMPLETE",
  [SLICE_REASON.CONDITION_COORDINATE_NOT_ADMITTED]: "SOURCE_CONTRADICTION",
  [SLICE_REASON.CONDITION_DEFINITIONS_INCOMPATIBLE]: "SOURCE_CONTRADICTION",
  [SLICE_REASON.SOURCE_CLAIMED_NONEMPTY_BUT_DISJOINT]: "SOURCE_CONTRADICTION",
  [SLICE_REASON.RESTRICTION_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
});

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/** Sliding the cut is entry 24's work, not an incapacity of this one. */
export const ROADMAP_BOUNDARY_REASONS = Object.freeze([SLICE_REASON.ANIMATION_NOT_THIS_ENTRY]);

export function isRoadmapBoundary(reason) {
  return ROADMAP_BOUNDARY_REASONS.includes(reason);
}

export function isIntegrityReason(reason) {
  return INTEGRITY_REASONS.includes(reason);
}

export function attributionOf(reason) {
  if (isRoadmapBoundary(reason)) {
    throw new TypeError(`${reason} is a roadmap boundary, not a statement about any source; entry 24 holds the other half`);
  }
  if (isIntegrityReason(reason)) {
    throw new TypeError(`${reason} belongs to PCS REPRESENTATION INTEGRITY, which is orthogonal to source attribution; entry 22 established that axis`);
  }
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; classify it rather than letting it fall to the source`);
  }
  return a;
}

/**
 * Sliding the cut.
 *
 *     MULTIPLE STATIC SLICES ≠ SLICE ANIMATION
 *     SLICE PARAMETER ≠ PLAYBACK PARAMETER
 *     23 DEFINES THE FRAME STATE;  24 DEFINES HOW FRAME STATES CHANGE
 */
export function animationRequest({ positions = null, playback = false } = {}) {
  if (playback) {
    return refuse(SLICE_REASON.ANIMATION_NOT_THIS_ENTRY,
      "sweeping the cut is parameterized display evolution · entry 24 holds it",
      {
        gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION,
        roadmapBoundary: true,
      });
  }
  const list = Array.isArray(positions) ? positions : [];
  return ok({
    kind: "STATIC_SLICE_SET",
    positions: Object.freeze([...list]),
    count: list.length,
    // Several fixed cuts side by side are still this entry's work.
    isAnimation: false,
    sliceParameterIsNotAPlaybackParameter: true,
    entry23DefinesWhatAFrameContains: true,
  });
}

// ---------------------------------------------------------------------------
// Degenerations
// ---------------------------------------------------------------------------

export const SLICE_DEGENERATION = Object.freeze({
  PROVEN_DISJOINT: "PROVEN_DISJOINT",
  NO_SAMPLE_MATCH: "NO_SAMPLE_MATCH",
  TRIVIAL_RESTRICTION: "TRIVIAL_RESTRICTION",
  IDENTITY_SLICE: "IDENTITY_SLICE",
  BETWEEN_SAMPLES: "BETWEEN_SAMPLES",
  CHART_SINGULAR_AT_CUT: "CHART_SINGULAR_AT_CUT",
  PARALLEL_TO_A_DIRECTION_WITHOUT_EXTENT: "PARALLEL_TO_A_DIRECTION_WITHOUT_EXTENT",
  CONDITION_UNDERDETERMINED: "CONDITION_UNDERDETERMINED",
  COMPOUND_CONDITION: "COMPOUND_CONDITION",
  AGGREGATED_SLAB: "AGGREGATED_SLAB",
  SLICE_OF_SLICE: "SLICE_OF_SLICE",
});

export function degenerationOf(s, restricted = null, {
  chartSingularHere = false, parallelToDirectionWithoutExtent = false,
  priorRestriction = false, betweenSamples = false,
} = {}) {
  const out = [];
  if (!s || s.status !== SLICE_STATUS.SLICE_VALID) return Object.freeze(out);
  if (s.restrictionKind === RESTRICTION_KIND.AGGREGATED_SLAB) out.push(SLICE_DEGENERATION.AGGREGATED_SLAB);
  if (s.condition.conditionKind === CONDITION_KIND.COMPOUND) out.push(SLICE_DEGENERATION.COMPOUND_CONDITION);
  if (chartSingularHere) out.push(SLICE_DEGENERATION.CHART_SINGULAR_AT_CUT);
  if (parallelToDirectionWithoutExtent) out.push(SLICE_DEGENERATION.PARALLEL_TO_A_DIRECTION_WITHOUT_EXTENT);
  if (priorRestriction) out.push(SLICE_DEGENERATION.SLICE_OF_SLICE);
  if (betweenSamples) out.push(SLICE_DEGENERATION.BETWEEN_SAMPLES);
  if (restricted && restricted.status === SLICE_STATUS.SLICE_VALID) {
    if (restricted.excludedCount === 0 && restricted.includedCount > 0) {
      // Everything satisfied the condition. Still a restriction, merely a
      // trivial one — my claim that it stops being a slice was too strong.
      out.push(restricted.slice.thickness > 0
        ? SLICE_DEGENERATION.TRIVIAL_RESTRICTION
        : SLICE_DEGENERATION.IDENTITY_SLICE);
    }
    if (restricted.includedCount === 0) out.push(SLICE_DEGENERATION.NO_SAMPLE_MATCH);
  }
  return Object.freeze([...new Set(out)]);
}

// ---------------------------------------------------------------------------
// The five gates, and the five questions 23 asks through them
// ---------------------------------------------------------------------------

export const SLICE_QUESTION = Object.freeze({
  SLICE_IDENTITY: "SLICE_IDENTITY",
  SLICE_CONDITION_DATA: "SLICE_CONDITION_DATA",
  EVALUABILITY: "EVALUABILITY",
  REPRESENTATION: "REPRESENTATION",
  DERIVED_OPERATIONS: "DERIVED_OPERATIONS",
});

export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  const asks = Object.freeze([
    SLICE_QUESTION.SLICE_IDENTITY, SLICE_QUESTION.SLICE_CONDITION_DATA,
    SLICE_QUESTION.SLICE_CONDITION_DATA, SLICE_QUESTION.REPRESENTATION,
    SLICE_QUESTION.DERIVED_OPERATIONS,
  ]);
  if (!result || result.status === SLICE_STATUS.SLICE_VALID) {
    const derived = Boolean(result && result.requiresDerivedOperationAdmission);
    return Object.freeze({
      kind: "ADMISSION_TRACE_SLICE",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      steps: Object.freeze(order.map((g, i) => Object.freeze({
        gate: g, asks: asks[i],
        passed: g !== ADMISSION_GATE.DERIVED_OPERATION || derived,
        stoppedHere: false,
      }))),
      recordAdmitted: true,
      level: null, attribution: null,
    });
  }
  const gate = result.gate || ADMISSION_GATE.IDENTITY;
  const idx = order.indexOf(gate);
  return Object.freeze({
    kind: "ADMISSION_TRACE_SLICE",
    stoppedAt: gate,
    passed: Object.freeze(order.slice(0, Math.max(idx, 0))),
    passedCount: Math.max(idx, 0),
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, asks: asks[i], passed: i < idx, stoppedHere: g === gate,
    }))),
    // The rule 18, 19, 20 and 22 all carry: a refused operation leaves the
    // object standing.
    recordAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    sourceObjectStands: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    roadmapBoundary: isRoadmapBoundary(result.reason),
    attribution: isRoadmapBoundary(result.reason) ? null : attributionOf(result.reason),
  });
}
