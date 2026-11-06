import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

import {
  SEMANTIC_CLASS, FIELD_ADMISSION, REFUSAL_REASON, TIME_MODE,
  classifyScientificProduct, objectStateProduct, trajectoryProduct, admit4DField,
} from "./pcs-4d-semantic-field-adapter.js";
import {
  coordinate, pointState4D, SEMANTIC_ROLE, STATE_STATUS,
} from "./pcs-primitive-4d-point-state.js";
import { FIELD_4D_STATUS, VALUE_TYPE, ASSIGNMENT_KIND } from "./pcs-primitive-4d-field.js";

const ROOT = new URL(".", import.meta.url);
const load = (name) => fs.readFileSync(new URL(name, ROOT), "utf8");

function temporalRuntime() {
  const window = {};
  const context = vm.createContext({ window, console, Date, Math, RangeError, Object, Array, Set, String, Number, Boolean, Infinity });
  for (const file of [
    "deep-space-registry.js", "solar-system-core.js",
    "data/solar-system/normalized/major-bodies-horizons-de441.js",
    "data/solar-system/normalized/small-bodies-sbdb.js",
    "data/solar-system/normalized/interstellar-objects-horizons.js",
    "deep-space-ephemeris-cache.js", "deep-space-ephemeris.js",
    "deep-space-temporal-state.js", "small-body-catalog.js",
    "interstellar-objects.js", "deep-space-temporal-evolution.js",
  ]) {
    vm.runInContext(load(file), context, { filename: file });
  }
  return window.PCSDeepSpaceTemporalEvolution;
}

const refusal = (product, reason) => {
  const result = admit4DField(product);
  assert.equal(result.admission, FIELD_ADMISSION.FIELD_REFUSED);
  assert.equal(result.refusal_reason, reason);
  return result;
};

test("classification uses explicit semantics, never dimensionality or array shape", () => {
  assert.equal(classifyScientificProduct({ x: 1, y: 2, z: 3, vx: 4, vy: 5, vz: 6, t: 7 }), SEMANTIC_CLASS.UNKNOWN);
  assert.equal(classifyScientificProduct({ semantic_type: SEMANTIC_CLASS.DISCRETE_VECTOR_SAMPLES, samples: [[1,2,3,4,5,6,7]] }), SEMANTIC_CLASS.DISCRETE_VECTOR_SAMPLES);
});

test("Solar System Earth stateAt(T) is an OBJECT_STATE and is refused as a field", () => {
  const state = temporalRuntime().stateAt({ objectId: "earth", epoch: "2026-06-01T00:00:00Z" });
  assert.equal(state.available, true);
  const product = objectStateProduct(state, { units: { position: "au", velocity: "au/day" } });
  assert.equal(product.semantic_type, SEMANTIC_CLASS.OBJECT_STATE);
  const result = refusal(product, REFUSAL_REASON.OBJECT_STATE_NOT_FIELD);
  assert.equal(result.time_mode, TIME_MODE.EVOLVED);
  assert.strictEqual(result.scientific_values, state);
});

test("Solar System Earth trajectory(T0,T1) is a TRAJECTORY and is refused as a field", () => {
  const trajectory = temporalRuntime().trajectory({ objectId: "earth", startEpoch: "2026-06-01", endEpoch: "2026-06-03", samples: 4 });
  assert.equal(trajectory.available, true);
  const product = trajectoryProduct(trajectory, { units: { position: "au", velocity: "au/day" } });
  assert.equal(product.semantic_type, SEMANTIC_CLASS.TRAJECTORY);
  refusal(product, REFUSAL_REASON.TRAJECTORY_NOT_FIELD);
});

test("Local Cosmic Web 512 values remain discrete vector samples and fail 4D admission", () => {
  const bundle = JSON.parse(load("assets/deep-space/local-cosmic-web/local-cosmic-web.json"));
  const contract = JSON.parse(load("assets/deep-space/local-cosmic-web/source-contract.json"));
  assert.equal(bundle.render.velocity.length, 512);
  const result = refusal({
    product_id: "local-cosmic-web:cf4-velocity-render-sample",
    semantic_type: SEMANTIC_CLASS.DISCRETE_VECTOR_SAMPLES,
    frame: contract.sourceFrame,
    units: { position: "Mpc/h", velocity: "km/s" },
    spatial_domain: { sampling_geometry: "deterministic source-grid sample" },
    provenance: { adapter: contract.adapter, source_hash: contract.sourceChecksums["CF4gp_new_64-z008_velocity.fits"] },
    scientific_values: bundle.render.velocity,
  }, REFUSAL_REASON.DISCRETE_VECTOR_SAMPLES_NOT_4D_FIELD);
  assert.strictEqual(result.scientific_values, bundle.render.velocity);
});

test("required 4D evidence fails closed one condition at a time", () => {
  const base = {
    semantic_type: SEMANTIC_CLASS.SPATIOTEMPORAL_FIELD,
    spatial_domain: { kind: "CONTINUOUS", coordinates: ["x","y","z"] },
    temporal_domain: { kind: "CONTINUOUS", coordinate: "t" },
    assignment_semantics: { stated: true, kind: ASSIGNMENT_KIND.ANALYTIC },
    frame: "SOURCE_FRAME", units: { domain: ["m","m","m","s"], value: "K" },
    time_standard: "TAI", time_mode: TIME_MODE.EVOLVED, time_semantics: "model state at scientific epoch",
    provenance: { source: "synthetic adapter logic fixture" },
    validated_domain: { spatial: "fixture bounds", temporal: "fixture interval" },
    evaluation_within_validated_domain: true,
  };
  refusal({ ...base, spatial_domain: null }, REFUSAL_REASON.MISSING_SPATIAL_DOMAIN);
  refusal({ ...base, temporal_domain: null }, REFUSAL_REASON.MISSING_TEMPORAL_DOMAIN);
  refusal({ ...base, assignment_semantics: null }, REFUSAL_REASON.MISSING_ASSIGNMENT);
  refusal({ ...base, frame: null }, REFUSAL_REASON.MISSING_FRAME);
  refusal({ ...base, units: null }, REFUSAL_REASON.MISSING_UNITS);
  refusal({ ...base, time_standard: null }, REFUSAL_REASON.MISSING_TIME_SEMANTICS);
  refusal({ ...base, provenance: null }, REFUSAL_REASON.MISSING_PROVENANCE);
  refusal({ ...base, evaluation_within_validated_domain: false }, REFUSAL_REASON.OUTSIDE_VALIDATED_DOMAIN);
  refusal({ ...base, semantic_type: "NOT_A_CLASS" }, REFUSAL_REASON.UNKNOWN_FIELDHOOD);
});

test("static reconstruction and past-light-cone products never become evolved fields", () => {
  refusal({ semantic_type: SEMANTIC_CLASS.STATIC_RECONSTRUCTION, reconstruction_status: "STATIC_REFERENCE", time_mode: TIME_MODE.EVOLVED }, REFUSAL_REASON.STATIC_RECONSTRUCTION_NOT_FIELD_EVOLUTION);
  refusal({ semantic_type: SEMANTIC_CLASS.PAST_LIGHT_CONE_PRODUCT, reconstruction_status: "PAST_LIGHT_CONE_ONLY", time_mode: TIME_MODE.EVOLVED }, REFUSAL_REASON.PAST_LIGHT_CONE_NOT_FIELD_EVOLUTION);
});

test("OBSERVED, SYNCHRONIZED, and EVOLVED remain distinct values", () => {
  for (const mode of Object.values(TIME_MODE)) {
    const result = admit4DField({
      semantic_type: SEMANTIC_CLASS.SPATIOTEMPORAL_FIELD,
      spatial_domain: { kind: "CONTINUOUS" }, temporal_domain: { kind: "CONTINUOUS" },
      assignment_semantics: { stated: true }, frame: "F", units: "declared",
      time_standard: "TDB", time_mode: mode, time_semantics: `${mode} semantics`,
      provenance: { source: "fixture" }, validated_domain: { id: "D" },
      evaluation_within_validated_domain: true,
    });
    assert.equal(result.admission, FIELD_ADMISSION.FIELD_ADMISSIBLE);
    assert.equal(result.time_mode, mode);
  }
});

test("admitted synthetic fixture is compatible with fieldSample and field4D", () => {
  const at = pointState4D({
    stateId: "fixture-event", frame: "SOURCE_FRAME",
    coordinates: [
      coordinate({ index: 1, value: 0, unit: "m", semanticRole: SEMANTIC_ROLE.SPACE }),
      coordinate({ index: 2, value: 0, unit: "m", semanticRole: SEMANTIC_ROLE.SPACE }),
      coordinate({ index: 3, value: 0, unit: "m", semanticRole: SEMANTIC_ROLE.SPACE }),
      coordinate({ index: 4, value: 0, unit: "s", semanticRole: SEMANTIC_ROLE.TIME }),
    ],
  });
  assert.equal(at.status, STATE_STATUS.STATE_VALID);
  const result = admit4DField({
    product_id: "synthetic-adapter-test-only",
    semantic_type: SEMANTIC_CLASS.SPATIOTEMPORAL_FIELD,
    spatial_domain: { kind: "DISCRETE", support: "one fixture point" },
    temporal_domain: { kind: "DISCRETE", support: "one fixture epoch" },
    assignment_semantics: {
      stated: true, kind: ASSIGNMENT_KIND.TABULATED, declared_support_size: 1,
      value_type: { stated: true, type: VALUE_TYPE.SCALAR, evidence: "fixture declaration" },
    },
    frame: "SOURCE_FRAME", units: { domain: ["m","m","m","s"], value: "K" },
    time_standard: "TAI", time_mode: TIME_MODE.EVOLVED, time_semantics: "fixture epoch",
    provenance: { source: "synthetic unit-test fixture; never production data" },
    validated_domain: { id: "fixture-domain" }, evaluation_within_validated_domain: true,
    primitive_samples: [{ at, value: 273.15, evidence: "fixture value" }],
  });
  assert.equal(result.admission, FIELD_ADMISSION.FIELD_ADMISSIBLE);
  assert.equal(result.field4d.status, FIELD_4D_STATUS.FIELD_VALID);
  assert.equal(result.field4d.count, 1);
});
