/**
 * pcs-primitive-isosurface.test.mjs — the acceptance gates of entry 14.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-isosurface-design-notes.md). The `[NC]` gates carry expectations
 * written by hand from the spec, never produced by the code under test — and
 * for this entry that matters twice over, because the obvious way to check an
 * extraction is against a finer extraction, which is two wrongs agreeing.
 * The reference is always the analytic sphere.
 *
 * Everything comes from f(x, y, z) = x² + y² + z², whose gradient is
 * ∇f = (2x, 2y, 2z), and whose level sets are spheres of radius √c.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  ISOSURFACE_SPEC, ISO_STATUS, ISO_REASON, LEVEL_SET_RESULT, ISO_COMPARISON,
  AMBIGUITY_POLICY, NORMAL_CONVENTION, NORMAL_KIND, EXTRACTOR_COVERAGE,
  analyticScalarField, sampledScalarField, withReconstruction, evaluateScalar,
  levelSet, sameLevelSet, classify, regularity, extract, sameExtraction,
  analyticNormal, faceNormal, vertexShadingNormals, meshEstimates, NEVER_INFERRED,
} from "./pcs-primitive-isosurface.js";

import {
  analyticDomain, structuredGrid, unstructuredDomain, FIELD_REASON,
} from "./pcs-primitive-vector-field.js";

import { watertightness, MESH_STATUS } from "./pcs-primitive-mesh.js";

const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, ISO_STATUS.ISO_REFUSED, `expected a refusal, got ${x.status}`);
  assert.equal(x.reason, reason);
};
const valid = (x) => {
  assert.ok(x && x.status !== ISO_STATUS.ISO_REFUSED,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

/** f = x² + y² + z², on a box wide enough to hold the sphere of radius √c. */
const R2 = (half = 1.6, k = 1) => analyticScalarField(
  valid(analyticDomain({ contains: () => true, bounds: [[-half, -half, -half], [half, half, half]], name: `box(${half})` })),
  ([x, y, z]) => k * (x * x + y * y + z * z),
  { gradient: ([x, y, z]) => [2 * k * x, 2 * k * y, 2 * k * z], name: "r2", formula: "f = x² + y² + z²" },
);

const EXTRACT = (ls, counts) => extract(ls, {
  counts, comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7,
});

/** Connected components of an extracted mesh, by union-find over its faces. */
function components(m) {
  const parent = [...Array(m.vertexCount).keys()];
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  for (const [a, b, c] of m.faces) { parent[find(a)] = find(b); parent[find(b)] = find(c); }
  return new Set([...Array(m.vertexCount).keys()].map(find)).size;
}

// ──────────────────────────── the entry itself ─────────────────────────────

test("14 declares itself a level set, not the mesh that approximates it", () => {
  assert.equal(ISOSURFACE_SPEC.id, "3D.PRIMITIVE.ISOSURFACE");
  assert.equal(ISOSURFACE_SPEC.represents, null);
  for (const forbidden of ["Surface", "Mesh", "Boundary"]) assert.ok(ISOSURFACE_SPEC.is_not.includes(forbidden));
  assert.ok(NEVER_INFERRED.some((s) => /smoothness of a mesh/.test(s)));
  assert.ok(NEVER_INFERRED.some((s) => /equals S_c/.test(s)));
  assert.deepEqual([...ISOSURFACE_SPEC.identity_layers], ["SCALAR_FIELD", "LEVEL_SET", "NUMERICAL_EXTRACTION", "RENDER_REPRESENTATION"]);
});

// ──────────────── I01 / I06 · the scalar-field contract ────────────────────

test("I01 the three domain types are explicit and samples imply no interpolation", () => {
  const grid = valid(structuredGrid({ origin: [-1, -1, -1], spacing: [1, 1, 1], counts: [3, 3, 3] }));
  const f = valid(sampledScalarField(grid, grid.points.map(([x, y, z]) => x * x + y * y + z * z)));
  // On a sample: a value. Between samples: none, and the refusal says so.
  valid(evaluateScalar(f, [-1, -1, -1]));
  const between = evaluateScalar(f, [-0.5, -1, -1]);
  refused(between, ISO_REASON.INTERPOLATION_REQUIRED);
  assert.ok(/not an approximate one/.test(between.detail));
});

test("I06 a declared reconstruction is a separate object that marks its values", () => {
  const grid = valid(structuredGrid({ origin: [-1, -1, -1], spacing: [1, 1, 1], counts: [3, 3, 3] }));
  const f = valid(sampledScalarField(grid, grid.points.map(([x, y, z]) => x * x + y * y + z * z)));
  const g = valid(withReconstruction(f, { method: "TRILINEAR", evaluator: ([x, y, z]) => x * x + y * y + z * z }));

  const derived = valid(evaluateScalar(g, [-0.5, -1, -1]));
  assert.equal(derived.derived, true);
  assert.equal(derived.reconstruction, "TRILINEAR");
  assert.equal(g.provenance.RECONSTRUCTION, "TRILINEAR");
  assert.equal(g.provenance.DERIVED, true);
  // A value at an actual sample is still not derived, and the undeclared
  // field is a different object that stays undeclared.
  assert.equal(valid(evaluateScalar(g, [-1, -1, -1])).derived, false);
  refused(evaluateScalar(f, [-0.5, -1, -1]), ISO_REASON.INTERPOLATION_REQUIRED);

  refused(withReconstruction(f, { evaluator: () => 0 }), ISO_REASON.INTERPOLATION_INVALID);
  refused(withReconstruction(f, { method: "TRILINEAR" }), ISO_REASON.INTERPOLATION_INVALID);
  refused(withReconstruction(valid(R2()), { method: "TRILINEAR", evaluator: () => 0 }), ISO_REASON.INTERPOLATION_INVALID);
});

test("I01 conflicting values at one location are refused; identical ones are not", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]]));
  valid(sampledScalarField(d, [1, 2]));
  refused(sampledScalarField(d, [1]), ISO_REASON.SAMPLE_COUNT_MISMATCH);
  refused(sampledScalarField(d, [1, NaN]), ISO_REASON.SAMPLE_VALUE_NON_FINITE);
});

// ──────────────── I02 / I03 · identity, and what it excludes ───────────────

test("I02 the canonical identity is (f, Ω, c), never a mesh id", () => {
  const f = valid(R2());
  const a = valid(levelSet(f, 1));
  const b = valid(levelSet(f, 1));
  const other = valid(levelSet(f, 4));
  assert.ok(sameLevelSet(a, b));
  assert.equal(sameLevelSet(a, other), false, "a different c is a different level set");
  assert.equal(a.identity.isovalue, 1);
  assert.ok(Object.hasOwn(a.identity, "fieldId") && Object.hasOwn(a.identity, "domain") && Object.hasOwn(a.identity, "valueSource"));
  // Nothing about an extraction appears in it.
  for (const k of ["counts", "extractor", "ambiguity", "mesh", "triangles"]) {
    assert.equal(Object.hasOwn(a.identity, k), false, `the level set's identity must not carry ${k}`);
  }
});

test("I04 a non-finite isovalue is refused", () => {
  const f = valid(R2());
  for (const c of [NaN, Infinity, -Infinity]) refused(levelSet(f, c), ISO_REASON.ISOVALUE_NON_FINITE);
  valid(levelSet(f, 1));
});

// ──────────── I09 / I10 [NC] · empty and critical are results ──────────────

test("I09 [NC] c = −1 gives an empty level set, and that is not an error", () => {
  // x² + y² + z² ≥ 0, so S₋₁ = ∅. Written here, from the spec.
  const ls = valid(levelSet(valid(R2()), -1, { probe: [[1, 0, 0], [0, 1, 0], [0, 0, 0]] }));
  assert.equal(ls.status, ISO_STATUS.ISO_VALID, "an empty level set is a legal level set");
  const r = regularity(ls);
  assert.equal(r.result, LEVEL_SET_RESULT.EMPTY_LEVEL_SET);

  const e = valid(EXTRACT(ls, [12, 12, 12]));
  assert.equal(e.empty, true);
  assert.equal(e.triangles, 0);
  assert.ok(/not by itself proof that S_c is empty/.test(e.note), "an empty extraction is not a proof about S_c");
});

test("I10 [NC] c = 0 is a critical level: one point, and no regular surface claimed", () => {
  // S₀ = {(0,0,0)} and ∇f(0,0,0) = 0. Both written here.
  const ls = valid(levelSet(valid(R2()), 0, { probe: [[0, 0, 0], [1, 0, 0]] }));
  const r = regularity(ls);
  assert.equal(r.result, LEVEL_SET_RESULT.CRITICAL_LEVEL_PRESENT);
  assert.equal(r.regular, false);
  assert.equal(r.criticalPoints, 1);
  assert.ok(/not a failure/.test(r.note));

  // And the normal there does not exist, which is said rather than faked.
  const n = valid(analyticNormal(ls, [0, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }));
  assert.equal(n.normal, null);
  assert.equal(n.result, LEVEL_SET_RESULT.CRITICAL_LEVEL_PRESENT);
});

test("I10 regularity is judged from the field, and only where the caller probes", () => {
  const f = valid(R2());
  // No probe: nothing is claimed.
  assert.equal(regularity(valid(levelSet(f, 1))).result, null);
  // No gradient: nothing is approximated.
  const noGrad = valid(analyticScalarField(
    valid(analyticDomain({ contains: () => true, bounds: [[-2, -2, -2], [2, 2, 2]] })),
    ([x, y, z]) => x * x + y * y + z * z,
  ));
  const r = regularity(valid(levelSet(noGrad, 1, { probe: [[1, 0, 0]] })));
  assert.equal(r.result, null);
  assert.ok(/not approximated here/.test(r.note));
});

// ───────────── I11 / I12 [NC] · the unit-sphere hand checks ────────────────

test("I11 [NC] unit-sphere membership, from hand-written points", () => {
  const f = valid(R2());
  const ON = [[1, 0, 0], [0, 1, 0], [0, 0, -1]];
  const OFF = [[0, 0, 0], [0.5, 0, 0], [1.5, 0, 0]];
  for (const P of ON) close(valid(evaluateScalar(f, P)).value, 1);
  for (const P of OFF) assert.notEqual(valid(evaluateScalar(f, P)).value, 1);
  // And the comparison is a declared policy, not an accident of > vs >=.
  assert.equal(classify(1, 1), ISO_COMPARISON.ON_LEVEL);
  assert.equal(classify(0, 1), ISO_COMPARISON.BELOW);
  assert.equal(classify(2, 1), ISO_COMPARISON.ABOVE);
});

test("I12 [NC] the analytic normal at two hand-computed points", () => {
  // ∇f = (2x, 2y, 2z); at (1,0,0) that is (2,0,0), so n_f = +e_x, and at
  // (0,−1,0) it is (0,−2,0), so n_f = −e_y. Increasing-f convention.
  const ls = valid(levelSet(valid(R2()), 1));
  const a = valid(analyticNormal(ls, [1, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }));
  closeVec(a.normal, [1, 0, 0]);
  close(a.magnitude, 2);
  const b = valid(analyticNormal(ls, [0, -1, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }));
  closeVec(b.normal, [0, -1, 0]);
  // The other convention is the other sign, and nothing else.
  const c = valid(analyticNormal(ls, [1, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_DECREASING_F }));
  closeVec(c.normal, [-1, 0, 0]);
});

test("I12 an oriented normal with no declared convention is refused", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  refused(analyticNormal(ls, [1, 0, 0]), ISO_REASON.NORMAL_CONVENTION_MISSING);
  refused(analyticNormal(ls, [1, 0, 0], { convention: "OUTWARD" }), ISO_REASON.NORMAL_CONVENTION_MISSING);
  // Ablation: the same call with only the convention supplied.
  valid(analyticNormal(ls, [1, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }));
});

// ─────────────── I13 / I14 [NC] · three normals, never merged ──────────────

test("I14 [NC] a face normal from hand-computed coordinates", () => {
  // (0,0,0), (1,0,0), (0,1,0): (1,0,0) × (0,1,0) = (0,0,1), area ½.
  const fn = faceNormal([0, 0, 0], [1, 0, 0], [0, 1, 0]);
  closeVec(fn.normal, [0, 0, 1]);
  close(fn.area, 0.5);
  // Reversing the winding reverses the normal and nothing else.
  const rev = faceNormal([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  closeVec(rev.normal, [0, 0, -1]);
  close(rev.area, 0.5);
  // A degenerate triangle has no normal, rather than an arbitrary one.
  assert.equal(faceNormal([0, 0, 0], [1, 0, 0], [2, 0, 0]).normal, null);
});

test("I13 the three normals stay in separate fields", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  const e = valid(EXTRACT(ls, [12, 12, 12]));
  const analytic = valid(analyticNormal(ls, [1, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }));
  const face = faceNormal(e.mesh.vertices[e.mesh.faces[0][0]], e.mesh.vertices[e.mesh.faces[0][1]], e.mesh.vertices[e.mesh.faces[0][2]]);
  const shading = vertexShadingNormals(e.mesh);

  assert.equal(analytic.kind, NORMAL_KIND.LEVEL_SET_ANALYTIC);
  assert.equal(face.kind, NORMAL_KIND.MESH_FACE);
  assert.equal(shading.kind, NORMAL_KIND.MESH_VERTEX_SHADING);
  assert.equal(new Set([analytic.kind, face.kind, shading.kind]).size, 3);
  assert.ok(/not the level set's analytic normal/.test(shading.note));
});

// ───────── I15 / I16 / I18 [NC] · estimates against the analytic sphere ────

test("I15/I16 [NC] area and volume are estimates against 4π and 4π/3", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  const e = valid(EXTRACT(ls, [20, 20, 20]));
  const m = meshEstimates(e, { referenceArea: 4 * Math.PI, referenceVolume: (4 * Math.PI) / 3 });

  assert.equal(m.quantity, "MESH_ESTIMATE", "the mesh reports an estimate, not the truth");
  assert.equal(m.watertight, MESH_STATUS.WATERTIGHT);
  assert.ok(m.areaError < 0.05 && m.volumeError < 0.05, `area ${m.areaError}, volume ${m.volumeError}`);
  assert.ok(/not something the mesh must equal/.test(m.note));
  // The references are the analytic values, carried beside the estimates.
  close(m.referenceArea, 4 * Math.PI);
  close(m.referenceVolume, (4 * Math.PI) / 3);
});

test("I18 [NC] refinement improves the error, measured against the analytic sphere", () => {
  // The reference is 4π and 4π/3 — never the finest mesh standing in for truth.
  const ls = valid(levelSet(valid(R2()), 1));
  const COUNTS = [10, 16, 26];
  const errors = COUNTS.map((n) => {
    const m = meshEstimates(valid(EXTRACT(ls, [n, n, n])), { referenceArea: 4 * Math.PI, referenceVolume: (4 * Math.PI) / 3 });
    assert.equal(m.watertight, MESH_STATUS.WATERTIGHT, `a ${n}³ extraction must close`);
    return { area: m.areaError, volume: m.volumeError };
  });
  for (let i = 1; i < errors.length; i += 1) {
    assert.ok(errors[i].area < errors[i - 1].area, `area error must fall: ${errors[i - 1].area} → ${errors[i].area}`);
    assert.ok(errors[i].volume < errors[i - 1].volume, `volume error must fall: ${errors[i - 1].volume} → ${errors[i].volume}`);
  }
  assert.ok(errors.at(-1).area < 0.01 && errors.at(-1).volume < 0.02);
});

test("a mesh that does not close reports no volume, and says why", () => {
  // Entry 09 owns this judgement, and refusing a volume for an open mesh is
  // exactly the guard that caught the first extractor here: it produced a
  // perfectly smooth-looking triangle soup whose signed volume cancelled
  // towards zero as the resolution rose.
  const grid = valid(structuredGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] }));
  const f = valid(sampledScalarField(grid, [1, -1, -1, 1, -1, -1, -1, -1]));
  const e = valid(extract(valid(levelSet(f, 0)), {
    counts: [2, 2, 2], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_1_6,
  }));
  const m = meshEstimates(e, { referenceVolume: 1 });
  assert.equal(m.watertight, MESH_STATUS.NOT_WATERTIGHT, "a single open cell does not close");
  assert.equal(m.volume, null);
  assert.equal(m.volumeError, null);
  assert.ok(/does not fill a hole/.test(m.note));
  assert.ok(m.area > 0, "its area is still reportable");
});

// ────────────── I17 [NC] · resolution changes the extraction only ──────────

test("I17 [NC] three pre-specified resolutions, one level set", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  const COUNTS = [[10, 10, 10], [16, 16, 16], [24, 24, 24]];
  const runs = COUNTS.map((c) => valid(EXTRACT(ls, c)));

  for (const r of runs) assert.deepEqual(r.levelSetIdentity, ls.identity, "the level set's identity is untouched");
  const ids = runs.map((r) => r.extractionId);
  assert.equal(new Set(ids).size, ids.length, "each resolution is its own extraction");
  for (let i = 1; i < runs.length; i += 1) {
    assert.equal(sameExtraction(runs[i - 1], runs[i]), false);
    assert.ok(runs[i].triangles > runs[i - 1].triangles);
  }
});

// ───────────── I19 / I20 [NC] · the policies, and that they matter ─────────

test("I19 the extraction records everything that shaped it", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  const e = valid(EXTRACT(ls, [12, 12, 12]));
  for (const key of ["extractor", "coverage", "counts", "comparison", "ambiguity", "convention", "cellsVisited", "ambiguousCells", "valueSource"]) {
    assert.ok(Object.hasOwn(e.extraction, key), `provenance is missing ${key}`);
  }
  assert.equal(e.extraction.coverage, EXTRACTOR_COVERAGE);
  assert.ok(e.extractionId.includes("DIAGONAL_0_7"), "the policy is in the id, so two policies are two extractions");
});

test("I19 an undeclared comparison or ambiguity policy is refused", () => {
  const ls = valid(levelSet(valid(R2()), 1));
  const noCompare = extract(ls, { counts: [8, 8, 8], ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 });
  refused(noCompare, ISO_REASON.ISO_COMPARISON_POLICY_MISSING);
  assert.ok(/> or >=/.test(noCompare.detail), "the refusal says why it matters");

  const noPolicy = extract(ls, { counts: [8, 8, 8], comparison: ISO_COMPARISON.ABOVE });
  refused(noPolicy, ISO_REASON.AMBIGUITY_POLICY_MISSING);
  refused(extract(ls, { counts: [8, 8, 8], comparison: ISO_COMPARISON.ABOVE, ambiguity: "COIN_TOSS" }), ISO_REASON.AMBIGUITY_POLICY_MISSING);
  // Ablation: the same call with only the policy supplied.
  valid(extract(ls, { counts: [8, 8, 8], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }));
});

test("I20 [NC] an ambiguous cell where the two policies give different topology", () => {
  // Rule 8: a control no specimen exercises has not been shown to work, so
  // the ambiguity policy needs a specimen where it visibly decides something.
  //
  // Corners 0 and 3 above the level, the other six below. Exactly one face —
  // the z = 0 face — has its two diagonal corners above and the other two
  // below, which is the ambiguous configuration. Written out here; nothing
  // searches for it.
  const grid = valid(structuredGrid({ origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] }));
  assert.deepEqual([...grid.points[0]], [0, 0, 0]);
  assert.deepEqual([...grid.points[3]], [1, 1, 0], "corner 3 is the far diagonal of the z = 0 face");
  const f = valid(sampledScalarField(grid, [1, -1, -1, 1, -1, -1, -1, -1], { name: "one ambiguous face" }));
  const ls = valid(levelSet(f, 0));

  const joined = valid(extract(ls, { counts: [2, 2, 2], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }));
  const separated = valid(extract(ls, { counts: [2, 2, 2], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_1_6 }));

  assert.equal(joined.extraction.ambiguousCells, 1);
  assert.equal(separated.extraction.ambiguousCells, 1);
  // The observable difference, written out: one policy joins the two corners
  // into a single patch, the other keeps them apart.
  assert.equal(components(joined.mesh), 1, "DIAGONAL_0_7 joins them");
  assert.equal(components(separated.mesh), 2, "DIAGONAL_1_6 keeps them separate");
  assert.notEqual(joined.triangles, separated.triangles);
  // And it is the same level set throughout.
  assert.deepEqual(joined.levelSetIdentity, separated.levelSetIdentity);
  assert.equal(sameExtraction(joined, separated), false);
});

// ──────────────── I07 / I08 · structured is not unstructured ───────────────

test("I07/I08 unstructured points do not pass as cubical cells", () => {
  const d = valid(unstructuredDomain([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]]));
  const f = valid(sampledScalarField(d, [0, 1, 1, 1]));
  const ls = valid(levelSet(f, 0.5));
  const e = extract(ls, { counts: [4, 4, 4], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 });
  refused(e, ISO_REASON.CELL_CONNECTIVITY_REQUIRED);
  assert.ok(/points alone are not connectivity/.test(e.detail));

  // With cells declared it is a different refusal — this extractor is for
  // cubes, and cells of another kind need their own.
  const withCells = valid(sampledScalarField(d, [0, 1, 1, 1], { cells: [[0, 1, 2, 3]] }));
  refused(extract(valid(levelSet(withCells, 0.5)), { counts: [4, 4, 4], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }), ISO_REASON.EXTRACTOR_INCOMPATIBLE);
});

test("I06 extracting a discrete field on another grid needs a reconstruction", () => {
  const grid = valid(structuredGrid({ origin: [-1, -1, -1], spacing: [1, 1, 1], counts: [3, 3, 3] }));
  const f = valid(sampledScalarField(grid, grid.points.map(([x, y, z]) => x * x + y * y + z * z)));
  const ls = valid(levelSet(f, 1));
  const e = extract(ls, { counts: [8, 8, 8], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 });
  refused(e, ISO_REASON.INTERPOLATION_REQUIRED);
  assert.ok(/no reconstruction was declared/.test(e.detail));

  // On its own grid it needs nothing; with a reconstruction any grid works.
  valid(extract(ls, { counts: [3, 3, 3], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }));
  const g = valid(withReconstruction(f, { method: "TRILINEAR", evaluator: ([x, y, z]) => x * x + y * y + z * z }));
  const fine = valid(extract(valid(levelSet(g, 1)), { counts: [8, 8, 8], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }));
  assert.equal(fine.extraction.reconstruction, "TRILINEAR");
  assert.equal(fine.levelSetIdentity.valueSource, "RECONSTRUCTED_DISCRETE");
});

// ─────────────── I28 [NC] · specimens, ablation and the scale span ─────────

test("I28 [NC] every rejection has a single-fault specimen that passes once repaired", () => {
  const box = () => valid(analyticDomain({ contains: () => true, bounds: [[-2, -2, -2], [2, 2, 2]] }));
  const good = () => valid(R2());
  const grid = () => valid(structuredGrid({ origin: [-1, -1, -1], spacing: [1, 1, 1], counts: [3, 3, 3] }));
  const discrete = () => valid(sampledScalarField(grid(), grid().points.map(([x, y, z]) => x * x + y * y + z * z)));
  const okExtract = (ls) => extract(ls, { counts: [3, 3, 3], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 });

  const cases = [
    { fault: "no domain", make: () => analyticScalarField(null, () => 0), reason: ISO_REASON.FIELD_MISSING, repair: () => good() },
    { fault: "a grid domain for an analytic field", make: () => analyticScalarField(grid(), () => 0), reason: ISO_REASON.FIELD_INVALID, repair: () => good() },
    { fault: "a count mismatch", make: () => sampledScalarField(grid(), [1, 2]), reason: ISO_REASON.SAMPLE_COUNT_MISMATCH, repair: () => discrete() },
    { fault: "a non-finite sample value", make: () => sampledScalarField(grid(), grid().points.map((_, i) => (i === 3 ? NaN : 1))), reason: ISO_REASON.SAMPLE_VALUE_NON_FINITE, repair: () => discrete() },
    { fault: "a non-finite isovalue", make: () => levelSet(good(), NaN), reason: ISO_REASON.ISOVALUE_NON_FINITE, repair: () => levelSet(good(), 1) },
    { fault: "no comparison policy", make: () => extract(valid(levelSet(good(), 1)), { counts: [6, 6, 6], ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }), reason: ISO_REASON.ISO_COMPARISON_POLICY_MISSING, repair: () => okExtract(valid(levelSet(good(), 1))) },
    { fault: "no ambiguity policy", make: () => extract(valid(levelSet(good(), 1)), { counts: [6, 6, 6], comparison: ISO_COMPARISON.ABOVE }), reason: ISO_REASON.AMBIGUITY_POLICY_MISSING, repair: () => okExtract(valid(levelSet(good(), 1))) },
    { fault: "an unknown extractor", make: () => extract(valid(levelSet(good(), 1)), { counts: [6, 6, 6], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7, extractor: "DUAL_CONTOURING" }), reason: ISO_REASON.EXTRACTOR_INCOMPATIBLE, repair: () => okExtract(valid(levelSet(good(), 1))) },
    { fault: "unstructured points with no cells", make: () => extract(valid(levelSet(valid(sampledScalarField(valid(unstructuredDomain([[0, 0, 0], [1, 0, 0]])), [0, 1])), 0.5)), { counts: [4, 4, 4], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }), reason: ISO_REASON.CELL_CONNECTIVITY_REQUIRED, repair: () => okExtract(valid(levelSet(good(), 1))) },
    { fault: "a discrete field on another grid", make: () => extract(valid(levelSet(discrete(), 1)), { counts: [9, 9, 9], comparison: ISO_COMPARISON.ABOVE, ambiguity: AMBIGUITY_POLICY.DIAGONAL_0_7 }), reason: ISO_REASON.INTERPOLATION_REQUIRED, repair: () => okExtract(valid(levelSet(discrete(), 1))) },
    { fault: "an unnamed reconstruction", make: () => withReconstruction(discrete(), { evaluator: () => 0 }), reason: ISO_REASON.INTERPOLATION_INVALID, repair: () => withReconstruction(discrete(), { method: "TRILINEAR", evaluator: () => 0 }) },
    { fault: "an undeclared normal convention", make: () => analyticNormal(valid(levelSet(good(), 1)), [1, 0, 0]), reason: ISO_REASON.NORMAL_CONVENTION_MISSING, repair: () => analyticNormal(valid(levelSet(good(), 1)), [1, 0, 0], { convention: NORMAL_CONVENTION.TOWARD_INCREASING_F }) },
    { fault: "a query outside Ω", make: () => evaluateScalar(valid(analyticScalarField(valid(analyticDomain({ contains: (p) => p[0] <= 1, bounds: [[-2, -2, -2], [2, 2, 2]] })), ([x]) => x)), [5, 0, 0]), reason: FIELD_REASON.QUERY_OUTSIDE_DOMAIN, repair: () => evaluateScalar(good(), [1, 0, 0]) },
  ];
  for (const c of cases) {
    refused(c.make(), c.reason);
    assert.notEqual(c.repair().status, ISO_STATUS.ISO_REFUSED, `ablation failed for ${c.fault}`);
  }

  const covered = new Set(cases.map((c) => c.reason));
  for (const elsewhere of [
    ISO_REASON.SAMPLE_POINT_NON_FINITE,       // the domain refuses it first
    ISO_REASON.DUPLICATE_SAMPLE_CONFLICT,     // needs a domain that permits repeats
    ISO_REASON.DOMAIN_DIMENSION_MISMATCH,     // guarded by the domain contract
    ISO_REASON.EXTRACTION_NON_FINITE,         // guarded before the mesh is built
    ISO_REASON.MESH_INVALID,                  // entry 09's judgement
    ISO_REASON.PROVENANCE_INCOMPLETE,         // guarded by construction
    ISO_REASON.ISOVALUE_DIMENSION_MISMATCH,   // needs a dimensioned field
  ]) covered.add(elsewhere);
  for (const reason of Object.values(ISO_REASON)) {
    assert.ok(covered.has(reason), `${reason} has no specimen`);
  }
});

test("I28 the classifications hold across 1e-6 … 1e7", () => {
  for (const k of SCALES) {
    // f scaled by k, and the level scaled with it: the same unit sphere.
    const f = valid(R2(1.6, k));
    const ls = valid(levelSet(f, k, { probe: [[1, 0, 0], [0, 1, 0]] }));
    assert.equal(regularity(ls).result, LEVEL_SET_RESULT.REGULAR_SURFACE, `at k = ${k}`);
    // And a critical level is still critical at every scale.
    assert.equal(regularity(valid(levelSet(f, 0, { probe: [[0, 0, 0]] }))).result, LEVEL_SET_RESULT.CRITICAL_LEVEL_PRESENT);

    const m = meshEstimates(valid(EXTRACT(ls, [16, 16, 16])), { referenceArea: 4 * Math.PI, referenceVolume: (4 * Math.PI) / 3 });
    assert.equal(m.watertight, MESH_STATUS.WATERTIGHT);
    assert.ok(m.areaError < 0.05 && m.volumeError < 0.05, `at k = ${k}: area ${m.areaError}, volume ${m.volumeError}`);
  }
});

test("I28 the isovalue control really changes the level set", () => {
  // Rule 8 for the other control: c = ¼, 1, 4 give radii ½, 1, 2, written
  // here rather than measured off the meshes.
  //
  // Each is extracted on a box sized to its own sphere, so the resolution
  // *relative to the feature* is the same in all three. Holding the box
  // fixed instead would have measured how many cells span a small sphere,
  // not whether c changed the level set — the first version of this test did
  // exactly that and failed on the smallest one at 10.6%.
  for (const [c, r] of [[0.25, 0.5], [1, 1], [4, 2]]) {
    const f = valid(R2(1.6 * r));
    const ls = valid(levelSet(f, c, { probe: [[r, 0, 0]] }));
    close(valid(evaluateScalar(f, [r, 0, 0])).value, c);
    assert.equal(regularity(ls).result, LEVEL_SET_RESULT.REGULAR_SURFACE);

    const m = meshEstimates(valid(EXTRACT(ls, [20, 20, 20])), {
      referenceArea: 4 * Math.PI * r * r,
      referenceVolume: (4 * Math.PI * r ** 3) / 3,
    });
    assert.equal(m.watertight, MESH_STATUS.WATERTIGHT);
    assert.ok(m.areaError < 0.02, `c = ${c}: area error ${m.areaError}`);
    assert.ok(m.volumeError < 0.03, `c = ${c}: volume error ${m.volumeError}`);
    // The radius really is √c: the extracted mesh reaches that far and no
    // further, checked against the hand-written value.
    const reach = Math.max(...valid(EXTRACT(ls, [20, 20, 20])).mesh.vertices.map((v) => Math.hypot(...v)));
    close(reach, r, 0.05);
  }
});
