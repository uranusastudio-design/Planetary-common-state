/**
 * Entry 20 — 4D Field.
 *
 * Rule 8 governs the file. The entry's own boundary — that nothing may be
 * drawn between samples the source never spoke about — is only a rule if
 * something is also shown to be admitted, so every refusal here has a
 * neighbour that passes.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { coordinate, pointState4D, SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js";
import { declaredMetric, SIGNATURE, PROVENANCE } from "./pcs-primitive-4d-vector.js";
import {
  FIELD_4D_SPEC, FIELD_4D_STATUS, FIELD_4D_REASON, DOMAIN_KIND, VALUE_TYPE,
  ASSIGNMENT_KIND, SUPPORT_PROVENANCE, FIELD_DEGENERATION, UNDEFINED, MISSING,
  ADMISSION_GATE, REFUSAL_LEVEL,
  fieldSample, field4D, reconstructionAdmission, displaySupport,
  gradient, divergence, curl, flux, streamlineAdmission,
  projectField, degenerationOf, attributionOf, admissionTrace, ATTRIBUTION_CLASSES,
} from "./pcs-primitive-4d-field.js";

const at = (v) => pointState4D({
  stateId: `P${v.join("_")}`,
  coordinates: v.map((n, i) => coordinate({ index: i + 1, value: n })),
});
const sample = (pos, value) => fieldSample({ at: at(pos), value });
const DISCRETE = Object.freeze({ kind: DOMAIN_KIND.DISCRETE, size: 3 });
const CONTINUOUS = Object.freeze({ kind: DOMAIN_KIND.CONTINUOUS });

const scalarField = (extra = {}) => field4D({
  samples: [sample([0, 0, 0, 0], 1), sample([1, 0, 0, 0], 2), sample([2, 0, 0, 0], 5)],
  fieldhood: { stated: true, evidence: "Let F be a scalar field on D" },
  domain: DISCRETE,
  valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR, evidence: "scalar field" },
  ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Identity, and the half of my position that was wrong
// ---------------------------------------------------------------------------

test("a complete mapping on a declared finite domain is a field, with no analytic rule", () => {
  const f = scalarField();
  assert.equal(f.status, FIELD_4D_STATUS.FIELD_VALID);
  assert.equal(f.domain.kind, DOMAIN_KIND.DISCRETE);
  assert.equal(f.assignmentKind, ASSIGNMENT_KIND.SAMPLED);
  // The position I argued and lost: demanding a formula would refuse a source
  // that had given everything there was to give.
  assert.equal(f.count, 3);
});

test("values at points are not a field until the source says they are an assignment", () => {
  const loose = field4D({
    samples: [sample([0, 0, 0, 0], 7), sample([1, 0, 0, 0], 9)],
    domain: DISCRETE,
  });
  assert.equal(loose.reason, FIELD_4D_REASON.FIELD_SEMANTICS_NOT_ESTABLISHED);
  assert.equal(attributionOf(loose.reason), "SOURCE_SILENT", "not the author's fault");
  assert.equal(loose.valuedPoints, 2, "the points survive the refusal of the field");

  const named = scalarField();
  assert.equal(named.status, FIELD_4D_STATUS.FIELD_VALID);
});

test("a field named with no domain is the source's own claim coming up short", () => {
  const noDomain = field4D({
    samples: [sample([0, 0, 0, 0], 1)],
    fieldhood: { stated: true },
  });
  assert.equal(noDomain.reason, FIELD_4D_REASON.MISSING_DOMAIN);
  assert.equal(attributionOf(noDomain.reason), "SOURCE_INCOMPLETE");
});

test("the three pre-geometry refusals stop at three different gates", () => {
  const noIdentity = field4D({ samples: [sample([0, 0, 0, 0], 1)], domain: DISCRETE });
  const noValues = field4D({ samples: [], fieldhood: { stated: true }, domain: DISCRETE });
  const short = field4D({
    samples: [sample([0, 0, 0, 0], 1), sample([1, 0, 0, 0], 2)],
    fieldhood: { stated: true }, domain: DISCRETE,
    declaredSupportSize: 3, supportShortfallVerified: true,
  });
  assert.equal(admissionTrace(noIdentity).passedCount, 0);
  assert.equal(admissionTrace(noValues).passedCount, 1);
  assert.equal(admissionTrace(short).passedCount, 2);
  assert.equal(noValues.assignmentRecord, "ABSENT");
  assert.equal(short.assignmentRecord, "INCOMPLETE");
  assert.notEqual(noValues.gate, short.gate);
});

test("an empty domain is a field, and is not a missing one", () => {
  const empty = field4D({
    samples: [], fieldhood: { stated: true },
    domain: { kind: DOMAIN_KIND.DISCRETE, empty: true, size: 0 },
  });
  assert.equal(empty.status, FIELD_4D_STATUS.FIELD_VALID, "the unique empty function is a field");
  assert.equal(empty.assignmentRecord, "EMPTY_DOMAIN");
  assert.ok(degenerationOf(empty).degenerations.includes(FIELD_DEGENERATION.EMPTY_DOMAIN));

  // Doesn't fire: a non-empty domain with no values is a different statement.
  const missing = field4D({ samples: [], fieldhood: { stated: true }, domain: DISCRETE });
  assert.equal(missing.status, FIELD_4D_STATUS.FIELD_REFUSED);
  assert.equal(missing.assignmentRecord, "ABSENT");
});

// ---------------------------------------------------------------------------
// 2 · The entry's own rule
// ---------------------------------------------------------------------------

test("samples admit nothing between them, and the three things that change that", () => {
  const sampled = scalarField();
  const none = reconstructionAdmission(sampled);
  assert.equal(none.admitted, false);
  assert.equal(none.reason, FIELD_4D_REASON.CONTINUITY_NOT_ESTABLISHED);
  assert.equal(none.sampleSupportAdmitted, true, "what the source wrote still stands");

  // Continuous identity is not reconstruction authority. This is the pair the
  // spec singles out: binding the identity must not unlock the filling.
  const continuous = scalarField({ domain: CONTINUOUS, continuityStated: true });
  const c = reconstructionAdmission(continuous);
  assert.equal(c.admitted, false);
  assert.equal(c.continuousIdentity, true);
  assert.equal(c.reason, FIELD_4D_REASON.RECONSTRUCTION_NOT_ADMITTED);

  // An assignment over the whole domain is the source's own.
  const analytic = scalarField({ assignmentKind: ASSIGNMENT_KIND.ANALYTIC });
  assert.equal(reconstructionAdmission(analytic).layer, "TRUTH");

  // PCS may reconstruct for reading, labelled.
  const pcs = reconstructionAdmission(sampled, { pcsReconstruction: { method: "LINEAR" } });
  assert.equal(pcs.admitted, true);
  assert.equal(pcs.layer, "REPRESENTATION");
  assert.equal(pcs.provenance, PROVENANCE.PCS_REPRESENTATION);
});

test("refusing a reconstruction does not retract the samples", () => {
  const sampled = scalarField();
  const r = reconstructionAdmission(sampled, { pcsReconstruction: {} });
  assert.equal(r.admitted, false);
  assert.equal(r.reason, FIELD_4D_REASON.MISSING_RECONSTRUCTION_METHOD);
  // Entry 19 made this mistake twice: told to stop drawing a path, it stopped
  // drawing. Only the reconstruction goes.
  assert.equal(r.sampleSupportAdmitted, true);
  assert.match(r.note, /the stated samples stand/);
});

test("where PCS sampled for display is a separate declaration from how it encoded", () => {
  const f = scalarField();
  const own = displaySupport(f);
  assert.equal(own.provenance, SUPPORT_PROVENANCE.SOURCE_SAMPLES);
  assert.equal(own.matchesSourceSupport, true);

  const grid = displaySupport(f, { grid: { positions: 1728, description: "regular grid, 12×12×12" } });
  assert.equal(grid.provenance, SUPPORT_PROVENANCE.PCS_DISPLAY_GRID);
  assert.equal(grid.matchesSourceSupport, false, "a display grid is not a measurement campaign");
});

// ---------------------------------------------------------------------------
// 3 · The value's type is a claim
// ---------------------------------------------------------------------------

test("four numbers per point are four numbers until the source says otherwise", () => {
  const untyped = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4]), sample([1, 0, 0, 0], [2, 2, 2, 2])],
    fieldhood: { stated: true }, domain: DISCRETE,
  });
  assert.equal(untyped.status, FIELD_4D_STATUS.FIELD_VALID, "the field is admitted either way");
  assert.equal(untyped.valueType, VALUE_TYPE.UNTYPED);
  assert.equal(untyped.arity, 4, "the arity is known; the type is not");

  const vector = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4]), sample([1, 0, 0, 0], [2, 2, 2, 2])],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.VECTOR, evidence: "a vector field V on D" },
  });
  assert.equal(vector.valueType, VALUE_TYPE.VECTOR);
});

test("an array's shape is not tensorhood", () => {
  const bare = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16])],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.TENSOR },
  });
  assert.equal(bare.reason, FIELD_4D_REASON.TENSORHOOD_UNDECIDABLE);
  assert.equal(attributionOf(bare.reason), "UNATTRIBUTED", "the binder does not guess");

  const declared = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4])],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.TENSOR, transformationStructure: "stated by the source" },
  });
  assert.equal(declared.valueType, VALUE_TYPE.TENSOR);
});

test("a source that calls a field scalar and writes four components contradicts itself", () => {
  const clash = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4])],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  assert.equal(attributionOf(clash.reason), "SOURCE_CONTRADICTION");
});

// ---------------------------------------------------------------------------
// 4 · Derived operations
// ---------------------------------------------------------------------------

test("df is available without a metric and ∇f is not", () => {
  const f = scalarField({ differentiabilityStated: true });
  const refused = gradient(f, { asVector: true });
  assert.equal(refused.reason, FIELD_4D_REASON.MISSING_METRIC);
  assert.equal(refused.differentialAvailable, true, "the differential survives");
  assert.equal(refused.fieldStands, true);
  assert.equal(admissionTrace(refused).geometryAdmitted, true);

  assert.equal(gradient(f, { asVector: false }).kind, "FIELD_DIFFERENTIAL");

  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  assert.equal(gradient(scalarField({ differentiabilityStated: true, metric: g })).kind, "FIELD_GRADIENT_VECTOR");
});

test("no differentiability, no derivative — and the field stands", () => {
  const f = scalarField();
  const r = gradient(f, { asVector: false });
  assert.equal(r.reason, FIELD_4D_REASON.MISSING_DIFFERENTIABILITY);
  assert.equal(attributionOf(r.reason), "SOURCE_SILENT");
  assert.equal(r.fieldStands, true);
});

test("a generic 4D curl vector is refused rather than invented", () => {
  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const v = field4D({
    samples: [sample([0, 0, 0, 0], [1, 0, 0, 0]), sample([1, 0, 0, 0], [0, 1, 0, 0])],
    fieldhood: { stated: true }, domain: DISCRETE, metric: g, differentiabilityStated: true,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.VECTOR },
  });
  const c = curl(v);
  assert.equal(c.reason, FIELD_4D_REASON.OPERATION_NOT_ADMITTED_IN_4D);
  // The refusal is PCS's limit, not the source being told it left something out.
  assert.equal(attributionOf(c.reason), "DICTIONARY_LIMIT");
  assert.equal(c.fieldStands, true);
  assert.match(c.detail, /2-form/);

  // The neighbour that does fire: divergence is available under the same
  // declared structure, so the curl refusal is about four dimensions and not
  // about this field being poor.
  assert.equal(divergence(v).status, FIELD_4D_STATUS.FIELD_VALID);
});

test("a vector field does not already contain streamlines", () => {
  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const sampled = field4D({
    samples: [sample([0, 0, 0, 0], [1, 0, 0, 0]), sample([1, 0, 0, 0], [0, 1, 0, 0])],
    fieldhood: { stated: true }, domain: DISCRETE, metric: g,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.VECTOR },
  });
  const s = streamlineAdmission(sampled);
  assert.equal(s.admitted, false);
  assert.match(s.note, /derived construction/);

  // Fires once an assignment over the whole domain exists.
  const analytic = field4D({
    samples: [sample([0, 0, 0, 0], [1, 0, 0, 0])],
    fieldhood: { stated: true }, domain: CONTINUOUS, metric: g,
    assignmentKind: ASSIGNMENT_KIND.ANALYTIC,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.VECTOR },
  });
  assert.equal(streamlineAdmission(analytic).admitted, true);
  assert.equal(streamlineAdmission(analytic).provenance, PROVENANCE.PCS_DERIVED);
});

test("flux needs a surface and a measure the field alone has not got", () => {
  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const f = scalarField({ metric: g });
  assert.equal(flux(f).reason, FIELD_4D_REASON.MISSING_INTEGRATION_SURFACE);
  assert.equal(flux(f, { surface: { oriented: true } }).status, FIELD_4D_STATUS.FIELD_VALID);
});

// ---------------------------------------------------------------------------
// 5 · Projection and the eight degeneracies
// ---------------------------------------------------------------------------

test("several domain positions landing on one display position are not merged", () => {
  const f = field4D({
    samples: [sample([1, 1, 1, 0], 5), sample([1, 1, 1, 9], 7), sample([2, 2, 2, 0], 3)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  const p = projectField(f, [1, 2, 3]);
  assert.equal(p.collisions.length, 1);
  assert.deepEqual([...p.collisions[0].hiddenValues], [0, 9]);
  assert.equal(p.collisions[0].merged, false);
  assert.equal(p.collisions[0].values.length, 2, "one place on screen, two values");

  // Doesn't fire: under P124 the hidden coordinate is q3 and they separate.
  assert.equal(projectField(f, [1, 2, 4]).collisions.length, 0);
});

test("zero, undefined, missing and a zero projection are four different things", () => {
  const base = (value) => field4D({
    samples: [sample([0, 0, 0, 0], value), sample([1, 0, 0, 0], [3, 4, 0, 0])],
    fieldhood: { stated: true }, domain: DISCRETE,
  });

  const pointZero = degenerationOf(base([0, 0, 0, 0]));
  assert.ok(pointZero.degenerations.includes(FIELD_DEGENERATION.POINTWISE_ZERO));
  assert.ok(!pointZero.degenerations.includes(FIELD_DEGENERATION.GLOBAL_ZERO));
  assert.equal(pointZero.pointwiseZeroImpliesGlobalZero, false);

  const undef = degenerationOf(base(UNDEFINED));
  assert.ok(undef.degenerations.includes(FIELD_DEGENERATION.UNDEFINED_AT_POINT));
  assert.ok(!undef.degenerations.includes(FIELD_DEGENERATION.POINTWISE_ZERO), "undefined is not zero");
  assert.equal(undef.undefinedIsZero, false);

  // A declared position with no value is a hole in the record, and is caught
  // at COMPLETENESS rather than becoming a mathematical statement.
  const missing = base(MISSING);
  assert.equal(missing.reason, FIELD_4D_REASON.INCOMPLETE_ASSIGNMENT);
  assert.equal(attributionOf(missing.reason), "SOURCE_INCOMPLETE");

  // A value that survives but projects to zero.
  const projected = degenerationOf(base([0, 0, 1, 0]), { valueProjection: (v) => [v[0], v[1], 0] });
  assert.ok(projected.degenerations.includes(FIELD_DEGENERATION.PROJECTED_VALUE_ZERO));
  assert.equal(projected.projectedZeroImpliesValueZero, false);
});

test("a global zero field and a constant field are not an absent field", () => {
  const zero = field4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 0], 0)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  assert.equal(zero.status, FIELD_4D_STATUS.FIELD_VALID);
  assert.ok(degenerationOf(zero).degenerations.includes(FIELD_DEGENERATION.GLOBAL_ZERO));

  const constant = field4D({
    samples: [sample([0, 0, 0, 0], 7), sample([1, 0, 0, 0], 7)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  const d = degenerationOf(constant);
  assert.ok(d.degenerations.includes(FIELD_DEGENERATION.CONSTANT_FIELD));
  assert.ok(!d.degenerations.includes(FIELD_DEGENERATION.GLOBAL_ZERO),
    "a picture showing no variation is not a picture of no field");
});

// ---------------------------------------------------------------------------
// 6 · Domain roles and attribution
// ---------------------------------------------------------------------------

test("an unstated fourth role stays unstated, and TIME is never supplied", () => {
  const f = field4D({
    samples: [
      fieldSample({ at: pointState4D({ stateId: "A", coordinates: [0, 0, 0, 0].map((n, i) => coordinate({ index: i + 1, value: n })) }), value: 1 }),
      fieldSample({ at: pointState4D({ stateId: "B", coordinates: [0, 0, 0, 5].map((n, i) => coordinate({ index: i + 1, value: n })) }), value: 2 }),
    ],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  // A monotonic-looking fourth coordinate is not a TIME role.
  for (const s of f.samples) {
    assert.equal(s.at.coordinates[3].semanticRole, SEMANTIC_ROLE.UNKNOWN);
  }

  const timed = fieldSample({
    at: pointState4D({
      stateId: "T",
      coordinates: [0, 0, 0, 5].map((n, i) => coordinate({
        index: i + 1, value: n,
        semanticRole: i === 3 ? SEMANTIC_ROLE.TIME : SEMANTIC_ROLE.UNKNOWN,
      })),
    }),
    value: 1,
  });
  assert.equal(timed.at.coordinates[3].semanticRole, SEMANTIC_ROLE.TIME, "stated by the source, not inferred");
});

test("every reason is classified, and an unclassified one throws", () => {
  for (const reason of Object.values(FIELD_4D_REASON)) {
    assert.ok(ATTRIBUTION_CLASSES.includes(attributionOf(reason)), `${reason}`);
  }
  assert.throws(() => attributionOf("SOMETHING_NOBODY_CLASSIFIED"),
    /classify it rather than letting it fall to the source/);
});

test("the seven silences that are not defects", () => {
  for (const reason of [
    FIELD_4D_REASON.FIELD_SEMANTICS_NOT_ESTABLISHED,
    FIELD_4D_REASON.CONTINUITY_NOT_ESTABLISHED,
    FIELD_4D_REASON.RECONSTRUCTION_NOT_ADMITTED,
    FIELD_4D_REASON.MISSING_DIFFERENTIABILITY,
    FIELD_4D_REASON.MISSING_METRIC,
    FIELD_4D_REASON.MISSING_INTEGRATION_SURFACE,
    FIELD_4D_REASON.VALUE_TYPE_NOT_ESTABLISHED,
  ]) {
    assert.equal(attributionOf(reason), "SOURCE_SILENT");
  }
});

test("the entry says what it is not, and records who froze it", () => {
  assert.equal(FIELD_4D_SPEC.ordinal, 20);
  assert.match(FIELD_4D_SPEC.version, /FROZEN/, "only Alvin freezes an entry");
  assert.equal(FIELD_4D_SPEC.frozen_on, "2026-10-05");
  for (const claim of ["dynamics", "time", "metric", "continuity", "interpolation",
                       "curl", "streamline", "physical_field"]) {
    assert.ok(FIELD_4D_SPEC.does_not_imply.includes(claim), `${claim} must be disclaimed`);
  }
  assert.ok(FIELD_4D_SPEC.is_not.includes("a time-evolution law"));
  assert.ok(FIELD_4D_SPEC.is_not.includes("4D Trajectory / Worldline"));
});
