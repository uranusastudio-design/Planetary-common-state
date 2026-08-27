/**
 * pcs-math-renderer-nd.test.js — nD dimension mapping and projection tests
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  DimensionMapping,
  createD4Controller,
  createD5Controller,
  dimensionValueToColor,
  dimensionValueToOpacity,
  renderModeLabel,
  d4Label,
  d5Label,
} from "./pcs-math-renderer-nd.js";

import {
  KAKEYA_RAIN_FIELD_PROFILE,
  KAKEYA_5D_RESIDUAL_PROFILE,
  DIM_STATUS,
  D4_TYPE,
  ENCODING,
  makeDimension,
  makeProfile,
  canRender4D,
  canRender5D,
} from "./pcs-math-profile.js";

const src = await readFile(new URL("./pcs-math-renderer-nd.js", import.meta.url), "utf8");

// ── Module integrity ──────────────────────────────────────────────────────────

test("pcs-math-renderer-nd.js does not fabricate dimension coordinates", () => {
  assert.doesNotMatch(src, /fake_dim|fakeDim|invented_coord/i);
});

test("pcs-math-renderer-nd.js does not hard-code to exactly 5 dimensions", () => {
  // Architecture must be nD-ready; check that 6 is treated the same way as 5
  // by verifying there's no literal hard-code "=== 5" for dimension count limit
  assert.doesNotMatch(src, /\.length\s*===\s*5/);
});

// ── D4 controller ─────────────────────────────────────────────────────────────

test("createD4Controller requires explicit dimension with d4Type", () => {
  const d4Dim = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3]; // t (TIME)
  const ctrl = createD4Controller(d4Dim);
  assert.ok(ctrl, "controller must be created");
  assert.equal(ctrl.dimension.symbol, "t");
});

test("D4 TIME controller reports isTime=true and isParameter=false", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3]; // t
  const ctrl = createD4Controller(d4);
  assert.equal(ctrl.isTime, true);
  assert.equal(ctrl.isParameter, false);
});

test("D4 PARAMETER controller reports isTime=false", () => {
  const paramDim = makeDimension({
    id: "lambda", index: 3, symbol: "λ", label: "Lambda",
    meaning: "Parameter", unit: "?", domain: "[0,1]",
    evidenceRef: "synthetic test", sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    d4Type: D4_TYPE.PARAMETER,
  });
  const ctrl = createD4Controller(paramDim);
  assert.equal(ctrl.isTime, false);
  assert.equal(ctrl.isParameter, true);
});

test("D4 controller normalizedValue starts at 0", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4);
  assert.equal(ctrl.normalizedValue, 0);
});

test("D4 controller seek() sets normalizedValue", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4);
  ctrl.seek(0.5);
  assert.ok(Math.abs(ctrl.normalizedValue - 0.5) < 0.02,
    "seek(0.5) should set value near 0.5");
});

test("D4 controller step() increments without going out of range", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4, { steps: 10 });
  ctrl.seek(1.0);
  ctrl.step(1);
  assert.ok(ctrl.normalizedValue <= 1.0);
});

test("D4 controller reset() returns to 0", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4);
  ctrl.seek(0.75);
  ctrl.reset();
  assert.equal(ctrl.normalizedValue, 0);
});

test("D4 controller destroy() stops playback without throwing", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4);
  assert.doesNotThrow(() => ctrl.destroy());
});

test("D4 onStep callback fires on seek", () => {
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3];
  const ctrl = createD4Controller(d4, { steps: 100 });
  const values = [];
  ctrl.onStep = (v) => values.push(v);
  ctrl.seek(0.3);
  assert.ok(values.length > 0, "onStep must fire on seek");
});

test("D4 controller plays only for TIME dimension, not arbitrary dimension", () => {
  // play() must be available but onStep fires only when playing
  const d4 = KAKEYA_RAIN_FIELD_PROFILE.dimensions[3]; // time
  const ctrl = createD4Controller(d4, { steps: 10, fps: 100 });
  assert.equal(ctrl.playing, false);
  assert.doesNotThrow(() => ctrl.play());
  assert.equal(ctrl.playing, true);
  ctrl.pause();
  assert.equal(ctrl.playing, false);
  ctrl.destroy();
});

// ── D5 controller ─────────────────────────────────────────────────────────────

test("createD5Controller created for D5 dimension of 5D profile", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4]; // L_info
  const ctrl = createD5Controller(d5Dim);
  assert.ok(ctrl, "D5 controller must be created");
  assert.equal(ctrl.dimension.symbol, "L_info");
});

test("D5 controller normalizedValue starts at 0", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4];
  const ctrl = createD5Controller(d5Dim);
  assert.equal(ctrl.normalizedValue, 0);
});

test("D5 controller seek() updates normalizedValue", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4];
  const ctrl = createD5Controller(d5Dim);
  ctrl.seek(0.8);
  assert.ok(ctrl.normalizedValue >= 0.79 && ctrl.normalizedValue <= 0.81);
});

test("D5 controller onChange callback fires on seek", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4];
  const ctrl = createD5Controller(d5Dim);
  let fired = false;
  ctrl.onChange = () => { fired = true; };
  ctrl.seek(0.5);
  assert.ok(fired, "onChange must fire on seek");
});

test("D5 controller destroy() cleans up without error", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4];
  const ctrl = createD5Controller(d5Dim);
  assert.doesNotThrow(() => ctrl.destroy());
});

// ── D5 is never displayed as TIME ─────────────────────────────────────────────

test("D5 controller does not expose play/pause methods (time is D4, not D5)", () => {
  const d5Dim = KAKEYA_5D_RESIDUAL_PROFILE.dimensions[4];
  const ctrl = createD5Controller(d5Dim);
  assert.equal(ctrl.play, undefined, "D5 must not have play()");
  assert.equal(ctrl.pause, undefined, "D5 must not have pause()");
});

// ── Color / opacity encoding helpers ─────────────────────────────────────────

test("dimensionValueToColor returns a CSS rgb() string", () => {
  const c = dimensionValueToColor(0.5);
  assert.match(c, /^rgb\(\d+,\d+,\d+\)$/);
});

test("dimensionValueToColor returns different colors for 0 and 1", () => {
  const c0 = dimensionValueToColor(0);
  const c1 = dimensionValueToColor(1);
  assert.notEqual(c0, c1, "color encoding must vary with dimension value");
});

test("dimensionValueToColor clamps values outside [0,1]", () => {
  assert.doesNotThrow(() => dimensionValueToColor(-1));
  assert.doesNotThrow(() => dimensionValueToColor(2));
});

test("dimensionValueToOpacity maps [0,1] to [0.1, 0.9]", () => {
  assert.ok(dimensionValueToOpacity(0) >= 0.09 && dimensionValueToOpacity(0) <= 0.11);
  assert.ok(dimensionValueToOpacity(1) >= 0.89 && dimensionValueToOpacity(1) <= 0.91);
  assert.ok(dimensionValueToOpacity(0.5) >= 0.4 && dimensionValueToOpacity(0.5) <= 0.6);
});

// ── Render mode labels ────────────────────────────────────────────────────────

test("renderModeLabel says '3D MATHEMATICAL SPACE' for 3D profile", () => {
  const p = makeProfile({
    id: "t3d", label: "T",
    geometry: { dimensionality: 3, spaces: [], topology: "?" },
    dimensions: [
      makeDimension({id:"x",index:0,symbol:"x",label:"x",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
      makeDimension({id:"y",index:1,symbol:"y",label:"y",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
      makeDimension({id:"z",index:2,symbol:"z",label:"z",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
    ],
  });
  assert.match(renderModeLabel(p), /3D MATHEMATICAL SPACE/);
});

test("renderModeLabel says '4D SOURCE SPACE — 3D PROJECTION' for Kakeya main profile", () => {
  const label = renderModeLabel(KAKEYA_RAIN_FIELD_PROFILE);
  assert.match(label, /4D SOURCE SPACE/);
  assert.match(label, /3D PROJECTION/);
});

test("renderModeLabel says '5D SOURCE SPACE — 3D PROJECTION' for 5D profile", () => {
  const label = renderModeLabel(KAKEYA_5D_RESIDUAL_PROFILE);
  assert.match(label, /5D SOURCE SPACE/);
  assert.match(label, /3D PROJECTION/);
});

// ── D4 label ─────────────────────────────────────────────────────────────────

test("d4Label includes 'TIME' for time dimension", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  const label = d4Label(mapping);
  assert.ok(label, "d4Label must return a string");
  assert.match(label, /TIME/i, "D4=time must say TIME, not parameter");
});

test("d4Label includes the dimension symbol", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  const label = d4Label(mapping);
  assert.match(label, /t/, "D4 label must include the symbol 't'");
});

test("d4Label returns null for profile with fewer than 4 dimensions", () => {
  const p = makeProfile({
    id: "t3", label: "T",
    geometry: { dimensionality: 3, spaces: [], topology: "?" },
    dimensions: [
      makeDimension({id:"x",index:0,symbol:"x",label:"x",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
      makeDimension({id:"y",index:1,symbol:"y",label:"y",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
      makeDimension({id:"z",index:2,symbol:"z",label:"z",meaning:"",unit:"",domain:"",evidenceRef:"",sourceStatus:DIM_STATUS.SOURCE_DEFINED}),
    ],
  });
  const m = new DimensionMapping(p);
  assert.equal(d4Label(m), null);
});

// ── D5 label ──────────────────────────────────────────────────────────────────

test("d5Label returns string for 5D profile", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  const label = d5Label(mapping);
  assert.ok(label, "d5Label must return a string for 5D profile");
  assert.match(label, /L_info/, "D5 label must include dimension symbol");
});

test("d5Label returns null for 4D profile", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  assert.equal(d5Label(mapping), null);
});

// ── nD architecture: beyond 5D ────────────────────────────────────────────────

test("DimensionMapping handles 6 dimensions without error (nD-ready)", () => {
  const dims6 = Array.from({ length: 6 }, (_, i) =>
    makeDimension({
      id: `d${i}`, index: i, symbol: `x${i+1}`, label: `Dim ${i+1}`,
      meaning: `Test dim ${i+1}`, unit: "?", domain: "ℝ",
      evidenceRef: "synthetic", sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    })
  );
  const profile6 = makeProfile({
    id: "test6d", label: "6D test",
    geometry: { dimensionality: 6, spaces: [], topology: "?" },
    dimensions: dims6,
  });
  let mapping;
  assert.doesNotThrow(() => { mapping = new DimensionMapping(profile6); });
  assert.equal(mapping.encodedDimensions.length, 3,
    "D4, D5, D6 should all be in encodedDimensions");
  assert.ok(mapping.canRender5D(), "6D profile can render 5D");
});

test("DimensionMapping.encodedDimensions contains indices for all dims beyond Z", () => {
  const dims6 = Array.from({ length: 6 }, (_, i) =>
    makeDimension({
      id: `d${i}`, index: i, symbol: `x${i+1}`, label: `Dim ${i+1}`,
      meaning: "", unit: "?", domain: "?", evidenceRef: "test",
      sourceStatus: DIM_STATUS.SOURCE_DEFINED,
    })
  );
  const profile6 = makeProfile({
    id: "t6", label: "T", geometry: { dimensionality: 6, spaces: [], topology: "?" },
    dimensions: dims6,
  });
  const mapping = new DimensionMapping(profile6);
  const encIndices = mapping.encodedDimensions.map((e) => e.dimIndex);
  assert.ok(encIndices.includes(3), "D4 index 3 must be encoded");
  assert.ok(encIndices.includes(4), "D5 index 4 must be encoded");
  assert.ok(encIndices.includes(5), "D6 index 5 must be encoded");
});

// ── Mathematical vs Phenomenon separation ─────────────────────────────────────

test("pcs-math-renderer-nd.js does not import from pcs-analysis-core.js", () => {
  assert.doesNotMatch(src, /from\s+["']\.\/pcs-analysis-core\.js["']/);
});

test("pcs-math-renderer-nd.js does not create a Cesium viewer", () => {
  assert.doesNotMatch(src, /new Cesium\.Viewer\(/);
});

// ── Fake dimension guards ─────────────────────────────────────────────────────

test("d4Label never says raw '4D' without identity", () => {
  const mapping = new DimensionMapping(KAKEYA_RAIN_FIELD_PROFILE);
  const label = d4Label(mapping);
  if (label) {
    assert.doesNotMatch(label, /^4D$/, "D4 label must not be bare '4D'");
  }
});

test("d5Label never says raw '5D' without identity", () => {
  const mapping = new DimensionMapping(KAKEYA_5D_RESIDUAL_PROFILE);
  const label = d5Label(mapping);
  if (label) {
    assert.doesNotMatch(label, /^5D$/, "D5 label must not be bare '5D'");
  }
});
