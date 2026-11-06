/**
 * pcs-math-profile.test.js — MathematicalRepresentationProfile V1 tests
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  OBJECT_TYPE,
  SPACE_TYPE,
  DIM_STATUS,
  RENDERER_CAPABILITY,
  ENCODING,
  D4_TYPE,
  makeDimension,
  makeMathObject,
  makeProfile,
  DimensionMapping,
  KAKEYA_RAIN_FIELD_PROFILE,
  KAKEYA_5D_RESIDUAL_PROFILE,
  BUILT_IN_PROFILES,
  canRender3D,
  canRender4D,
  canRender5D,
  insufficientDataSummary,
} from "./pcs-math-profile.js";

// ── Vocabulary constants ─────────────────────────────────────────────────────

test("OBJECT_TYPE contains required entries", () => {
  for (const key of ["SPHERE", "COORDINATE_SPACE_3D", "STATE_SPACE_3D",
                     "TRAJECTORY_3D", "VECTOR_FIELD_3D", "MANIFOLD"]) {
    assert.ok(OBJECT_TYPE[key], `missing OBJECT_TYPE.${key}`);
  }
});

test("DIM_STATUS values include SOURCE_DEFINED, CANONICAL, UNKNOWN, NOT_RENDERABLE", () => {
  assert.equal(DIM_STATUS.SOURCE_DEFINED, "SOURCE_DEFINED");
  assert.equal(DIM_STATUS.CANONICAL, "CANONICAL");
  assert.equal(DIM_STATUS.UNKNOWN, "UNKNOWN");
  assert.equal(DIM_STATUS.NOT_RENDERABLE, "NOT_RENDERABLE");
});

test("RENDERER_CAPABILITY includes AVAILABLE and NOT_RENDERABLE_FROM_SOURCE", () => {
  assert.equal(RENDERER_CAPABILITY.AVAILABLE, "AVAILABLE");
  assert.equal(RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE, "NOT_RENDERABLE_FROM_SOURCE");
  assert.equal(RENDERER_CAPABILITY.NOT_IMPLEMENTED, "NOT_IMPLEMENTED");
});

test("D4_TYPE distinguishes TIME, PARAMETER, STATE_VARIABLE", () => {
  assert.equal(D4_TYPE.TIME, "TIME");
  assert.equal(D4_TYPE.PARAMETER, "PARAMETER");
  assert.equal(D4_TYPE.STATE_VARIABLE, "STATE_VARIABLE");
});

// ── Dimension descriptor ──────────────────────────────────────────────────────

test("makeDimension returns frozen object with all required fields", () => {
  const dim = makeDimension({
    id: "test-x", index: 0, symbol: "x", label: "Spatial x",
    meaning: "Test meaning", unit: "m", domain: "ℝ",
    evidenceRef: "Sec.1", sourceStatus: DIM_STATUS.SOURCE_DEFINED,
  });
  assert.equal(dim.id, "test-x");
  assert.equal(dim.symbol, "x");
  assert.equal(dim.sourceStatus, DIM_STATUS.SOURCE_DEFINED);
  assert.throws(() => { dim.id = "changed"; }, "must be frozen");
});

test("makeDimension defaults unknown sourceStatus to UNKNOWN", () => {
  const dim = makeDimension({
    id: "x", index: 0, symbol: "x", label: "x", meaning: "?",
    unit: "?", domain: "?", evidenceRef: "?", sourceStatus: "INVALID",
  });
  assert.equal(dim.sourceStatus, DIM_STATUS.UNKNOWN);
});

// ── Profile factory ───────────────────────────────────────────────────────────

test("makeProfile returns frozen profile with correct geometry", () => {
  const p = makeProfile({
    id: "test", label: "Test",
    geometry: { dimensionality: 3, spaces: [{ type: "EUCLIDEAN" }], topology: "OPEN" },
    dimensions: [],
    objects: [],
  });
  assert.equal(p.id, "test");
  assert.equal(p.geometry.dimensionality, 3);
  assert.equal(p.geometry.topology, "OPEN");
  assert.ok(Array.isArray(p.dimensions));
  assert.throws(() => { p.id = "x"; }, "must be frozen");
});

test("makeProfile with insufficientDataMessage stores it", () => {
  const p = makeProfile({
    id: "t", label: "T",
    geometry: { dimensionality: 5, spaces: [], topology: "?" },
    dimensions: [],
    insufficientDataMessage: "NO DATA",
  });
  assert.equal(p.insufficientDataMessage, "NO DATA");
});

// ── Kakeya Rain Field profile ─────────────────────────────────────────────────

test("Kakeya profile has id kakeya-rain-field-v1", () => {
  assert.equal(KAKEYA_RAIN_FIELD_PROFILE.id, "kakeya-rain-field-v1");
});

test("Kakeya rain-field profile reports the four dimensions it defines", () => {
  // It said 5, for a profile whose axes are x, y, z and t and whose spaces are
  // 3-, 2- and 4-dimensional. The five-component residual state is a separate
  // space with its own profile. The 5 put "DIMENSIONALITY 5D" beside
  // "D5: not defined" in the viewer and suppressed its source-space header.
  assert.equal(KAKEYA_RAIN_FIELD_PROFILE.geometry.dimensionality, 4);
});

test("every built-in profile's declared dimensionality is what it defines", () => {
  const profiles = [KAKEYA_RAIN_FIELD_PROFILE, KAKEYA_5D_RESIDUAL_PROFILE];
  for (const p of profiles) {
    const declared = p.geometry.dimensionality;
    assert.equal(declared, p.dimensions.length,
      `${p.id} declares ${declared}D and defines ${p.dimensions.length} axes`);
    assert.ok(p.geometry.spaces.some((s) => s.dim === declared),
      `${p.id} declares ${declared}D and lists no ${declared}-dimensional space`);
  }
});

test("Kakeya profile defines at least 4 source dimensions (x, y, z, t)", () => {
  const dims = KAKEYA_RAIN_FIELD_PROFILE.dimensions;
  assert.ok(dims.length >= 4, `expected ≥4 dimensions, got ${dims.length}`);
  const symbols = dims.map((d) => d.symbol);
  assert.ok(symbols.includes("x"), "missing x");
  assert.ok(symbols.includes("y"), "missing y");
  assert.ok(symbols.includes("z"), "missing z");
  assert.ok(symbols.includes("t"), "missing t");
});

test("Kakeya D4 is time with explicit evidence reference", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  assert.equal(d4.symbol, "t");
  assert.equal(d4.d4Type, D4_TYPE.TIME);
  assert.ok(d4.evidenceRef.length > 0, "D4 must have evidence ref");
});

test("Kakeya D4 identity is retained: time, not parameter", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  assert.equal(d4.d4Type, D4_TYPE.TIME, "D4 must be TIME, not PARAMETER");
  assert.notEqual(d4.d4Type, D4_TYPE.PARAMETER);
});

test("Kakeya profile contains SPHERE object for direction space S²", () => {
  const objs = KAKEYA_RAIN_FIELD_PROFILE.objects;
  const sphere = objs.find((o) => o.type === OBJECT_TYPE.SPHERE);
  assert.ok(sphere, "must have a SPHERE object for S²");
  assert.ok(sphere.evidenceRef.length > 0, "sphere must cite evidence");
});

test("Kakeya SPHERE is labeled CANONICAL, not source coordinate data", () => {
  const sphere = KAKEYA_RAIN_FIELD_PROFILE.objects.find((o) => o.type === OBJECT_TYPE.SPHERE);
  assert.match(sphere.representationType, /CANONICAL/i,
    "sphere must be labeled CANONICAL MATHEMATICAL REPRESENTATION");
});

test("Kakeya SPHERE renderer capability is AVAILABLE", () => {
  assert.equal(
    KAKEYA_RAIN_FIELD_PROFILE.rendererCapability[OBJECT_TYPE.SPHERE],
    RENDERER_CAPABILITY.AVAILABLE,
  );
});

test("Kakeya VECTOR_FIELD_3D is NOT_RENDERABLE_FROM_SOURCE (no field data in paper)", () => {
  assert.equal(
    KAKEYA_RAIN_FIELD_PROFILE.rendererCapability[OBJECT_TYPE.VECTOR_FIELD_3D],
    RENDERER_CAPABILITY.NOT_RENDERABLE_FROM_SOURCE,
  );
});

test("Kakeya TRAJECTORY is AVAILABLE with hypothetical source example labeled", () => {
  assert.equal(
    KAKEYA_RAIN_FIELD_PROFILE.rendererCapability[OBJECT_TYPE.TRAJECTORY_3D],
    RENDERER_CAPABILITY.AVAILABLE,
  );
  const traj = KAKEYA_RAIN_FIELD_PROFILE.objects.find((o) => o.type === OBJECT_TYPE.TRAJECTORY_3D);
  assert.ok(traj, "trajectory object must exist");
  assert.match(traj.representationType, /HYPOTHETICAL/i,
    "trajectory must be labeled HYPOTHETICAL (source example, not empirical)");
});

test("Kakeya profile has evidence refs array with multiple entries", () => {
  assert.ok(KAKEYA_RAIN_FIELD_PROFILE.evidenceRefs.length >= 3,
    "must cite at least 3 evidence references");
});

test("Kakeya profile has no insufficientDataMessage — sufficient data exists", () => {
  assert.equal(KAKEYA_RAIN_FIELD_PROFILE.insufficientDataMessage, null);
});

// ── Kakeya 5D Residual profile ───────────────────────────────────────────────

test("Kakeya 5D residual profile has exactly 5 source-defined dimensions", () => {
  const p = KAKEYA_5D_RESIDUAL_PROFILE;
  assert.equal(p.dimensions.length, 5);
  for (const dim of p.dimensions) {
    assert.equal(dim.sourceStatus, DIM_STATUS.SOURCE_DEFINED,
      `${dim.symbol} must be SOURCE_DEFINED`);
  }
});

test("Kakeya 5D dimensions are the 5 residual classes from the abstract", () => {
  const syms = KAKEYA_5D_RESIDUAL_PROFILE.dimensions.map((d) => d.symbol);
  assert.ok(syms.includes("L_dir"), "missing L_dir");
  assert.ok(syms.includes("L_flow"), "missing L_flow");
  assert.ok(syms.includes("L_coll"), "missing L_coll");
  assert.ok(syms.includes("L_struct"), "missing L_struct");
  assert.ok(syms.includes("L_info"), "missing L_info");
});

test("Kakeya 5D has no time evolution — residual space is static", () => {
  assert.equal(KAKEYA_5D_RESIDUAL_PROFILE.dynamics.hasTimeEvolution, false);
});

// ── canRender3D / 4D / 5D ────────────────────────────────────────────────────

test("canRender3D returns true for Kakeya profile", () => {
  assert.equal(canRender3D(KAKEYA_RAIN_FIELD_PROFILE), true);
});

test("canRender4D returns true for Kakeya profile (explicit t dimension)", () => {
  assert.equal(canRender4D(KAKEYA_RAIN_FIELD_PROFILE), true);
});

test("canRender5D returns true for Kakeya 5D residual profile", () => {
  assert.equal(canRender5D(KAKEYA_5D_RESIDUAL_PROFILE), true);
});

test("canRender3D returns false for profile with no dimensions", () => {
  const p = makeProfile({
    id: "empty", label: "Empty",
    geometry: { dimensionality: 5, spaces: [], topology: "?" },
    dimensions: [],
  });
  assert.equal(canRender3D(p), false);
});

test("canRender4D returns false for 3-dimension-only profile", () => {
  const p = makeProfile({
    id: "only3", label: "Only3",
    geometry: { dimensionality: 3, spaces: [], topology: "?" },
    dimensions: [
      makeDimension({ id:"x",index:0,symbol:"x",label:"x",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED }),
      makeDimension({ id:"y",index:1,symbol:"y",label:"y",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED }),
      makeDimension({ id:"z",index:2,symbol:"z",label:"z",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED }),
    ],
  });
  assert.equal(canRender4D(p), false);
});

test("canRender5D returns false for profile with only 4 dimensions", () => {
  assert.equal(canRender5D(KAKEYA_RAIN_FIELD_PROFILE), false,
    "main Kakeya profile has only 4 dimensions in dimensions[] — 5D residual is a separate profile");
});

// ── Insufficient data fallback ────────────────────────────────────────────────

test("insufficientDataSummary returns null for complete Kakeya profile", () => {
  assert.equal(insufficientDataSummary(KAKEYA_RAIN_FIELD_PROFILE), null);
});

test("insufficientDataSummary returns message for zero-dimension profile", () => {
  const p = makeProfile({
    id: "empty", label: "Empty",
    geometry: { dimensionality: 5, spaces: [], topology: "?" },
    dimensions: [],
  });
  const msg = insufficientDataSummary(p);
  assert.ok(msg, "must return a message when no dimensions exist");
  assert.match(msg, /5D MATHEMATICAL STRUCTURE DETECTED/);
  assert.match(msg, /INSUFFICIENT DATA/);
});

test("insufficientDataSummary returns explicit message if set on profile", () => {
  const p = makeProfile({
    id: "t", label: "T",
    geometry: { dimensionality: 3, spaces: [], topology: "?" },
    dimensions: [],
    insufficientDataMessage: "CUSTOM INSUFFICIENCY MESSAGE",
  });
  assert.equal(insufficientDataSummary(p), "CUSTOM INSUFFICIENCY MESSAGE");
});

// ── DimensionMapping ──────────────────────────────────────────────────────────

test("DimensionMapping correctly maps first 3 dimensions to X/Y/Z axes", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  assert.deepEqual(mapping.visibleAxes, [0, 1, 2]);
});

test("DimensionMapping puts D4 and D5 in encodedDimensions", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  assert.ok(mapping.encodedDimensions.length >= 2, "must encode D4 and D5");
  const indices = mapping.encodedDimensions.map((e) => e.dimIndex);
  assert.ok(indices.includes(3), "D4 (index 3) must be encoded");
  assert.ok(indices.includes(4), "D5 (index 4) must be encoded");
});

test("DimensionMapping.canRender3D, 4D, 5D reflect dimension count", () => {
  const m4 = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  assert.equal(m4.canRender3D(), true);
  assert.equal(m4.canRender4D(), true);
  assert.equal(m4.canRender5D(), false);

  const m5 = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  assert.equal(m5.canRender5D(), true);
});

test("DimensionMapping.d4 returns D4 dimension with encoding for Kakeya profile", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  const d4 = mapping.d4;
  assert.ok(d4, "d4 must not be null");
  assert.equal(d4.dimension.symbol, "t", "D4 symbol must be t");
});

test("DimensionMapping.d5 returns D5 for 5D profile", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  const d5 = mapping.d5;
  assert.ok(d5, "d5 must not be null for 5D profile");
  assert.equal(d5.dimension.symbol, "L_info");
});

test("DimensionMapping.setAxisDimension reassigns axis", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  mapping.setAxisDimension(0, 2);
  assert.equal(mapping.visibleAxes[0], 2);
});

test("DimensionMapping.setAxisDimension throws on bad axis", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  assert.throws(() => mapping.setAxisDimension(5, 0), RangeError);
});

test("DimensionMapping.setEncoding changes encoded dimension encoding", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  const enc = mapping.encodedDimensions[0];
  mapping.setEncoding(enc.dimIndex, ENCODING.COLOR);
  const updated = mapping.encodedDimensions.find((e) => e.dimIndex === enc.dimIndex);
  assert.equal(updated.encoding, ENCODING.COLOR);
});

test("DimensionMapping.toJSON exposes human-readable mapping", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  const json = mapping.toJSON();
  assert.ok(Array.isArray(json.dimensions), "toJSON.dimensions must be array");
  assert.ok(Array.isArray(json.visibleAxes), "toJSON.visibleAxes must be array");
  assert.ok(Array.isArray(json.encodedDimensions));
  assert.equal(json.visibleAxes.length, 3);
});

// ── Built-in profile registry ─────────────────────────────────────────────────

test("BUILT_IN_PROFILES contains both Kakeya profiles", () => {
  assert.ok(BUILT_IN_PROFILES["kakeya-rain-field-v1"], "missing main Kakeya profile");
  assert.ok(BUILT_IN_PROFILES["kakeya-5d-residual"], "missing 5D residual profile");
});

test("BUILT_IN_PROFILES is frozen (artifact isolation)", () => {
  assert.throws(() => {
    BUILT_IN_PROFILES["fake-profile"] = {};
  }, "BUILT_IN_PROFILES must be frozen");
});

// ── Scientific integrity guards ───────────────────────────────────────────────

test("No profile claims to prove the Kakeya conjecture", () => {
  for (const profile of Object.values(BUILT_IN_PROFILES)) {
    for (const obj of profile.objects) {
      assert.doesNotMatch(obj.label + " " + obj.representationType,
        /proves? kakeya/i, "no profile may claim to prove Kakeya");
    }
  }
});

test("No dimension has an invented coordinate value in its meaning", () => {
  for (const profile of Object.values(BUILT_IN_PROFILES)) {
    for (const dim of profile.dimensions) {
      assert.doesNotMatch(dim.meaning, /invented|fabricated|made.up/i,
        `${dim.id} must not mention invented values`);
    }
  }
});

test("Canonical objects are not labeled as empirical measurements", () => {
  for (const profile of Object.values(BUILT_IN_PROFILES)) {
    for (const obj of profile.objects) {
      if (obj.sourceStatus === DIM_STATUS.CANONICAL) {
        assert.doesNotMatch(obj.representationType, /EMPIRICAL MEASUREMENT/i,
          "canonical geometry must not be labeled as empirical measurement");
      }
    }
  }
});
