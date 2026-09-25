/**
 * pcs-primitive-vector.test.mjs — the 19 acceptance gates of entry 11.
 *
 * Gate list from GPT's 11 Vector spec (primitive-vector-design-notes.md),
 * V19 added after I raised the handedness of the basis witness.
 *
 * Two rules from 07–10 are followed throughout:
 *
 *   - every refusal gets a **single-fault specimen**: everything valid except
 *     exactly the one broken invariant. The ablation is done by repairing only
 *     that fault and asserting the same specimen then passes — which proves no
 *     other condition was quietly doing the rejecting. Never one (NaN, 1)
 *     specimen for two gates.
 *   - every threshold is dimensionless, and the classifications are checked
 *     across 1e-6 … 1e7.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  VECTOR_SPEC, VECTOR_STATUS, VECTOR_REASON, PROJECTION_STATUS, HANDEDNESS,
  basis, abstractFrame, STANDARD_BASIS, toWorld,
  freeVector, boundVector, sameVector, tip,
  translatePoint, displacement, addPoints, asPoint,
  addVectors, subtractVectors, scaleVector, norm, isZero, unitVector, direction,
  dotProduct, crossProduct, inBasis, projectAlong, glyph, NEVER_INFERRED,
} from "./pcs-primitive-vector.js";

const B = STANDARD_BASIS;
const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];
const refused = (x, reason) => {
  assert.equal(x.status, VECTOR_STATUS.VECTOR_REFUSED, `expected a refusal, got ${x.status}`);
  assert.equal(x.reason, reason);
};
const valid = (x) => { assert.equal(x.status, VECTOR_STATUS.VECTOR_VALID, x.detail ?? ""); return x; };
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

// ───────────────────────────── the entry itself ─────────────────────────────

test("11 declares itself a vector, not a thing it could stand for", () => {
  assert.equal(VECTOR_SPEC.id, "3D.PRIMITIVE.VECTOR");
  assert.equal(VECTOR_SPEC.represents, null);
  for (const forbidden of ["Point", "Coordinates", "Arrow", "Force", "Velocity"]) {
    assert.ok(VECTOR_SPEC.is_not.includes(forbidden));
  }
  assert.ok(NEVER_INFERRED.some((s) => s.includes("basis")));
});

// ─────────────────────────────── V01 · finite ───────────────────────────────

test("V01 a non-finite component is refused, and repairing only it passes", () => {
  for (const bad of [NaN, Infinity, -Infinity]) {
    refused(freeVector([1, bad, 3], B), VECTOR_REASON.COMPONENT_NON_FINITE);
  }
  // Ablation: the same specimen with only that component repaired.
  valid(freeVector([1, 2, 3], B));
});

// ──────────────────────────── V02 · exact dimension ─────────────────────────

test("V02 components are neither padded nor truncated to the declared dimension", () => {
  const short = freeVector([1, 2], B);
  refused(short, VECTOR_REASON.COMPONENT_DIMENSION_MISMATCH);
  assert.ok(/not padded, not truncated/.test(short.detail));
  refused(freeVector([1, 2, 3, 4], B), VECTOR_REASON.COMPONENT_DIMENSION_MISMATCH);
  // Ablation: the count is the only fault.
  valid(freeVector([1, 2, 0], B));
});

test("V02 a short specimen is a different fault from a non-finite one", () => {
  // The rule from 09/10: never test two gates with one specimen.
  assert.notEqual(freeVector([1, 2], B).reason, freeVector([1, NaN, 3], B).reason);
});

// ─────────────────────────── V03 · basis required ───────────────────────────

test("V03 three numbers do not become a vector without a basis", () => {
  const bare = freeVector([1, 2, 3]);
  refused(bare, VECTOR_REASON.COMPONENTS_WITHOUT_BASIS);
  assert.ok(/components in a basis, not a vector/.test(bare.detail));
  refused(freeVector([1, 2, 3], { kind: "NOT_A_BASIS" }), VECTOR_REASON.COMPONENTS_WITHOUT_BASIS);
  // Ablation: declaring the basis is the only change.
  valid(freeVector([1, 2, 3], B));
});

// ──────────────────────────── V04 · a valid basis ───────────────────────────

test("V04 a degenerate basis is refused, by a dimensionless ratio", () => {
  const dependent = basis([[1, 0, 0], [2, 0, 0], [0, 0, 1]]);   // b₂ ∥ b₁
  refused(dependent, VECTOR_REASON.BASIS_DEGENERATE);
  // Ablation: only b₂ changed; everything else identical.
  valid(basis([[1, 0, 0], [0, 1, 0], [0, 0, 1]]));
});

test("V04 basis dimension faults are separate specimens", () => {
  refused(basis([[1, 0, 0], [0, 1, 0]]), VECTOR_REASON.BASIS_DIMENSION_MISMATCH);
  refused(basis([[1, 0], [0, 1], [0, 0]]), VECTOR_REASON.BASIS_DIMENSION_MISMATCH);
  refused(basis([[1, 0, 0], [0, NaN, 0], [0, 0, 1]]), VECTOR_REASON.COMPONENT_NON_FINITE);
});

test("V04 a vector in a refused basis is refused with that basis's reason", () => {
  refused(freeVector([1, 1, 1], basis([[1, 0, 0], [2, 0, 0], [0, 0, 1]])), VECTOR_REASON.BASIS_DEGENERATE);
});

test("V04 basis degeneracy classifies the same across 1e-6 … 1e7", () => {
  for (const s of SCALES) {
    valid(basis([[s, 0, 0], [0, s, 0], [0, 0, s]]));
    refused(basis([[s, 0, 0], [2 * s, 0, 0], [0, 0, s]]), VECTOR_REASON.BASIS_DEGENERATE);
  }
});

test("V04 handedness is read from the determinant's sign", () => {
  assert.equal(B.handedness, HANDEDNESS.RIGHT_HANDED);
  const swapped = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]], { name: "B'" }));
  assert.equal(swapped.handedness, HANDEDNESS.LEFT_HANDED);
  close(swapped.determinant, -B.determinant);
});

// ───────────────────────── V05 · free vs bound identity ─────────────────────

test("V05 a free vector keeps its identity under a change of anchor", () => {
  const u = valid(freeVector([3, 4, 0], B));
  const w = valid(freeVector([3, 4, 0], B));
  assert.ok(sameVector(u, w));
  assert.equal(u.point, null);
  // The tail a renderer draws is a display anchor, not part of the object.
  assert.equal(glyph(u).anchorIsDisplayOnly, true);
});

test("V05 a bound vector's identity includes its point", () => {
  const at1 = valid(boundVector([1, 2, 3], [3, 4, 0], B));
  const at2 = valid(boundVector([9, 9, 9], [3, 4, 0], B));
  assert.ok(!sameVector(at1, at2), "(P,v) and (P′,v) must not be the same object");
  assert.ok(sameVector(at1, valid(boundVector([1, 2, 3], [3, 4, 0], B))));
  assert.ok(!sameVector(at1, valid(freeVector([3, 4, 0], B))), "a bound vector is not its free counterpart");
});

test("V05 a bound vector's point is checked as a point", () => {
  refused(boundVector([1, 2], [3, 4, 0], B), VECTOR_REASON.BOUND_POINT_INVALID);
  refused(boundVector([1, NaN, 3], [3, 4, 0], B), VECTOR_REASON.BOUND_POINT_INVALID);
  // Ablation: only the point is repaired.
  valid(boundVector([1, 2, 3], [3, 4, 0], B));
});

// ───────────────────────────── V06 · affine typing ──────────────────────────

test("V06 P + v and Q − P are defined; P + Q is refused", () => {
  const v = valid(freeVector([3, 4, 0], B));
  const q = translatePoint([1, 2, 3], v);
  assert.equal(q.kind, "POINT");
  closeVec(q.coordinates, [4, 6, 3]);

  const d = valid(displacement([1, 2, 3], [4, 6, 3]));
  closeVec(d.world, [3, 4, 0]);

  refused(addPoints([1, 2, 3], [4, 5, 6]), VECTOR_REASON.TYPE_MISMATCH);
  refused(asPoint(v), VECTOR_REASON.TYPE_MISMATCH);
  assert.ok(/not a point/.test(asPoint(v).detail));
});

test("V06 a free vector has no tip until it is bound", () => {
  refused(tip(valid(freeVector([3, 4, 0], B))), VECTOR_REASON.TYPE_MISMATCH);
});

// ───────────────────── V07 / V08 · the zero vector's two sides ──────────────

test("V07 the zero vector is valid and its norm is 0", () => {
  const z = valid(freeVector([0, 0, 0], B));
  assert.equal(isZero(z), true);
  const n = norm(z);
  assert.equal(n.quantity, "EUCLIDEAN_NORM");
  assert.equal(n.value, 0);
});

test("V08 the zero vector's direction and normalisation are refused, under their own names", () => {
  const z = valid(freeVector([0, 0, 0], B));
  refused(unitVector(z), VECTOR_REASON.NORMALIZE_ZERO);
  refused(direction(z), VECTOR_REASON.ZERO_DIRECTION_UNDEFINED);
  assert.ok(/which is valid/.test(direction(z).detail), "the refusal must not read as though the vector were invalid");
  // Ablation: the only change is that it is no longer zero.
  valid(unitVector(valid(freeVector([0, 0, 1e-300], B))));
});

test("V08 exact zero and numerically-near-zero are two different questions", () => {
  // Exact: answered exactly, no tolerance consulted, at any scale.
  assert.equal(isZero(valid(freeVector([0, 0, 0], B))), true);
  for (const s of SCALES) {
    const tiny = valid(freeVector([0, 0, 1e-200 * s], B));
    assert.equal(isZero(tiny), false, "a small vector is not the zero vector");
    valid(unitVector(tiny));
  }
});

// ─────────────────────── V09 / V10 / V11 / V12 · witnesses ──────────────────

test("V09 norm witness: ‖(3,4,0)‖ = 5", () => {
  close(norm(valid(freeVector([3, 4, 0], B))).value, 5);
});

test("V10 normalisation witness: (3,4,0) → (3/5, 4/5, 0)", () => {
  closeVec(valid(unitVector(valid(freeVector([3, 4, 0], B)))).world, [0.6, 0.8, 0]);
});

test("V10 a unit vector is dimensionless — the physical dimension divides out", () => {
  const v = valid(freeVector([3, 4, 0], B, { physicalDimension: "LENGTH", unit: "m" }));
  const u = valid(unitVector(v));
  assert.equal(u.physicalDimension, null);
  assert.equal(u.unit, null);
});

test("V11 arithmetic witnesses are hand-checked", () => {
  const u = valid(freeVector([1, 0, 0], B));
  const v = valid(freeVector([3, 4, 0], B));
  closeVec(valid(addVectors(u, v)).world, [4, 4, 0]);
  closeVec(valid(subtractVectors(v, u)).world, [2, 4, 0]);
  closeVec(valid(scaleVector(v, 2)).world, [6, 8, 0]);
  closeVec(valid(scaleVector(v, -1)).world, [-3, -4, 0]);
  refused(scaleVector(v, NaN), VECTOR_REASON.COMPONENT_NON_FINITE);
});

test("V11 dot-product witness: u·v = 3, and it agrees with ‖u‖‖v‖cos θ", () => {
  const u = valid(freeVector([1, 0, 0], B));
  const v = valid(freeVector([3, 4, 0], B));
  const d = dotProduct(u, v);
  assert.equal(d.quantity, "EUCLIDEAN_DOT");
  close(d.value, 3);
  // GPT's cross-check: the same number read through the magnitude–angle relation.
  close(d.value / (norm(u).value * norm(v).value), 3 / 5);
});

test("V12 bound endpoint witness: P=(1,2,3), v=(3,4,0) → Q=(4,6,3)", () => {
  closeVec(tip(valid(boundVector([1, 2, 3], [3, 4, 0], B))), [4, 6, 3]);
});

// ───────────────────────── V13 · components are not geometry ────────────────

test("V13 the same geometric vector in two bases coincides in the world frame", () => {
  const Bp = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]], { name: "B'" }));
  const inB = valid(freeVector([3, 4, 0], B));
  const inBp = valid(freeVector([4, 3, 0], Bp));        // the witness from the spec
  assert.notDeepEqual([...inB.components], [...inBp.components], "the components must differ");
  closeVec(inB.world, inBp.world);
  assert.ok(sameVector(inB, inBp), "one geometric vector, one arrow");
});

test("V13 a change of basis round-trips", () => {
  const skew = valid(basis([[2, 0, 0], [1, 3, 0], [0, 0, 5]], { name: "skew" }));
  const v = valid(freeVector([3, 4, 0], B));
  const inSkew = valid(inBasis(v, skew));
  closeVec(inSkew.world, [3, 4, 0], 1e-10);
  closeVec(valid(inBasis(inSkew, B)).components, [3, 4, 0], 1e-10);
});

test("V13 a bound vector keeps its point through a change of basis", () => {
  const skew = valid(basis([[2, 0, 0], [1, 3, 0], [0, 0, 5]]));
  const b = valid(boundVector([1, 2, 3], [3, 4, 0], B));
  const moved = valid(inBasis(b, skew));
  assert.equal(moved.vectorKind, "BOUND_VECTOR");
  closeVec(moved.point, [1, 2, 3]);
  closeVec(tip(moved), [4, 6, 3], 1e-10);
});

test("V13 vectors in different bases add through the world frame", () => {
  const Bp = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]]));
  const a = valid(freeVector([3, 4, 0], B));            // world (3,4,0)
  const b = valid(freeVector([4, 3, 0], Bp));           // world (3,4,0) as well
  closeVec(valid(addVectors(a, b)).world, [6, 8, 0]);
});

// ──────────────────────────── V14 · units, never required ───────────────────

test("V14 pure geometry is legal and a declared dimension is legal", () => {
  const plain = valid(freeVector([2, 1, 3], B));
  assert.equal(plain.physicalDimension, null);
  const physical = valid(freeVector([2, 1, 3], B, { physicalDimension: "VELOCITY", unit: "m/s" }));
  assert.equal(physical.physicalDimension, "VELOCITY");
  assert.equal(physical.unit, "m/s");
});

test("V14 components with different physical dimensions are refused", () => {
  refused(freeVector([2, 3, 4], B, { physicalDimension: ["LENGTH", "TIME", "LENGTH"] }), VECTOR_REASON.UNIT_DIMENSION_MISMATCH);
  // Ablation: only the middle dimension is repaired.
  valid(freeVector([2, 3, 4], B, { physicalDimension: ["LENGTH", "LENGTH", "LENGTH"] }));
});

test("V14 vectors of different physical dimensions do not add", () => {
  const a = valid(freeVector([1, 0, 0], B, { physicalDimension: "LENGTH" }));
  const b = valid(freeVector([0, 1, 0], B, { physicalDimension: "VELOCITY" }));
  refused(addVectors(a, b), VECTOR_REASON.UNIT_DIMENSION_MISMATCH);
  // Ablation: same specimens, one dimension repaired.
  valid(addVectors(a, valid(freeVector([0, 1, 0], B, { physicalDimension: "LENGTH" }))));
});

test("V14 the unratified unit-binding rule does not block a pure-geometry vector", () => {
  // 11's gate is geometry. Nothing here consults a paper's unit conventions.
  valid(freeVector([1, 2, 3], B));
});

// ─────────────────────── V15 / V16 · projection and its edge ────────────────

test("V15 projection agrees with an independent (I − d̂d̂ᵀ) computation", () => {
  const v = valid(freeVector([3, 4, 5], B));
  const view = [1, 2, 2];                                 // not a unit vector
  const p = projectAlong(v, view);
  assert.equal(p.status, PROJECTION_STATUS.PROJECTED);
  // Independent: build (I − d̂d̂ᵀ) and multiply, without reusing the module.
  const n = Math.hypot(...view), d = view.map((x) => x / n);
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - d[i] * d[j]));
  const expect = M.map((row) => row.reduce((s, m, j) => s + m * [3, 4, 5][j], 0));
  closeVec(p.projected, expect, 1e-12);
});

test("V16 a vector parallel to the view draws as a point and is not refused", () => {
  const v = valid(freeVector([0, 0, 7], B));
  const p = projectAlong(v, [0, 0, 1]);
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT);
  close(p.projectedLength, 0);
  close(p.magnitude, 7, 1e-12);            // the vector's own, never rewritten
  assert.equal(v.status, VECTOR_STATUS.VECTOR_VALID);
  assert.ok(/unchanged and valid/.test(p.note));
});

test("V16 foreshortening never rewrites the magnitude, at any scale", () => {
  for (const s of SCALES) {
    const v = valid(freeVector([3 * s, 4 * s, 0], B));
    const p = projectAlong(v, [0, 1, 0]);                 // drops the y part
    assert.equal(p.status, PROJECTION_STATUS.PROJECTED);
    close(p.projectedLength, 3 * s);
    close(p.magnitude, 5 * s);                            // still the real one
    close(norm(v).value, 5 * s);
  }
});

test("V16 degeneracy is classified by a dimensionless ratio across 1e-6 … 1e7", () => {
  for (const s of SCALES) {
    assert.equal(projectAlong(valid(freeVector([0, 0, 7 * s], B)), [0, 0, 1]).status, PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT);
    assert.equal(projectAlong(valid(freeVector([3 * s, 4 * s, 0], B)), [0, 0, 1]).status, PROJECTION_STATUS.PROJECTED);
  }
});

test("V16 a viewing direction of zero has no direction, and says so", () => {
  refused(projectAlong(valid(freeVector([1, 2, 3], B)), [0, 0, 0]), VECTOR_REASON.ZERO_DIRECTION_UNDEFINED);
});

// ─────────────────────────── V17 · rendering never leaks ────────────────────

test("V17 arrowScale changes the glyph and nothing else", () => {
  const v = valid(freeVector([3, 4, 0], B));
  const before = { world: [...v.world], components: [...v.components], norm: norm(v).value };
  for (const arrowScale of [0.5, 1, 10, 1e6]) {
    const g = glyph(v, { arrowScale });
    close(g.geometryMagnitude, 5);                        // the data
    close(g.glyphLength, 5 * arrowScale);                 // what is drawn
    assert.equal(g.visualOnly, true);
  }
  closeVec(v.world, before.world);
  closeVec(v.components, before.components);
  close(norm(v).value, before.norm);
});

test("V17 the two lengths are separate fields, so a field cannot normalise the data", () => {
  const g = glyph(valid(freeVector([3, 4, 0], B)), { arrowScale: 0.2 });
  assert.ok(Object.hasOwn(g, "geometryMagnitude") && Object.hasOwn(g, "glyphLength"));
  assert.notEqual(g.geometryMagnitude, g.glyphLength);
});

test("V17 an impossible arrow scale is refused rather than silently clamped", () => {
  const v = valid(freeVector([3, 4, 0], B));
  refused(glyph(v, { arrowScale: 0 }), VECTOR_REASON.COMPONENT_NON_FINITE);
  refused(glyph(v, { arrowScale: -1 }), VECTOR_REASON.COMPONENT_NON_FINITE);
  refused(glyph(v, { arrowScale: NaN }), VECTOR_REASON.COMPONENT_NON_FINITE);
});

// ─────────────── V18 · every guard has a single-fault specimen ──────────────

test("V18 each refusal has its own specimen, and repairing only that fault passes", () => {
  const cases = [
    { fault: "a non-finite component", make: () => freeVector([1, NaN, 3], B), reason: VECTOR_REASON.COMPONENT_NON_FINITE, repair: () => freeVector([1, 2, 3], B) },
    { fault: "too few components", make: () => freeVector([1, 2], B), reason: VECTOR_REASON.COMPONENT_DIMENSION_MISMATCH, repair: () => freeVector([1, 2, 3], B) },
    { fault: "no basis", make: () => freeVector([1, 2, 3]), reason: VECTOR_REASON.COMPONENTS_WITHOUT_BASIS, repair: () => freeVector([1, 2, 3], B) },
    { fault: "a dependent basis", make: () => basis([[1, 0, 0], [2, 0, 0], [0, 0, 1]]), reason: VECTOR_REASON.BASIS_DEGENERATE, repair: () => basis([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) },
    { fault: "a 2-vector basis", make: () => basis([[1, 0, 0], [0, 1, 0]]), reason: VECTOR_REASON.BASIS_DIMENSION_MISMATCH, repair: () => basis([[1, 0, 0], [0, 1, 0], [0, 0, 1]]) },
    { fault: "normalising zero", make: () => unitVector(freeVector([0, 0, 0], B)), reason: VECTOR_REASON.NORMALIZE_ZERO, repair: () => unitVector(freeVector([0, 0, 1], B)) },
    { fault: "the zero vector's direction", make: () => direction(freeVector([0, 0, 0], B)), reason: VECTOR_REASON.ZERO_DIRECTION_UNDEFINED, repair: () => direction(freeVector([0, 0, 1], B)) },
    { fault: "adding two points", make: () => addPoints([1, 2, 3], [4, 5, 6]), reason: VECTOR_REASON.TYPE_MISMATCH, repair: () => displacement([1, 2, 3], [4, 5, 6]) },
    { fault: "a bound vector without a point", make: () => boundVector([1, 2], [1, 0, 0], B), reason: VECTOR_REASON.BOUND_POINT_INVALID, repair: () => boundVector([1, 2, 3], [1, 0, 0], B) },
    { fault: "mixed physical dimensions", make: () => freeVector([2, 3, 4], B, { physicalDimension: ["LENGTH", "TIME", "LENGTH"] }), reason: VECTOR_REASON.UNIT_DIMENSION_MISMATCH, repair: () => freeVector([2, 3, 4], B, { physicalDimension: ["LENGTH", "LENGTH", "LENGTH"] }) },
    { fault: "two unrelated abstract frames", make: () => addVectors(freeVector([1, 0, 0], abstractFrame("A")), freeVector([0, 1, 0], abstractFrame("C"))), reason: VECTOR_REASON.OPERATION_SPACE_MISMATCH, repair: () => addVectors(freeVector([1, 0, 0], abstractFrame("A")), freeVector([0, 1, 0], abstractFrame("A"))) },
    { fault: "drawing an unrealised frame", make: () => glyph(freeVector([1, 0, 0], abstractFrame("A"))), reason: VECTOR_REASON.FRAME_TRANSFORM_INVALID, repair: () => glyph(freeVector([1, 0, 0], B)) },
    { fault: "a frame with no orientation", make: () => crossProduct(freeVector([1, 0, 0], abstractFrame("A")), freeVector([0, 1, 0], abstractFrame("A"))), reason: VECTOR_REASON.CROSS_REQUIRES_ORIENTED_FRAME, repair: () => crossProduct(freeVector([1, 0, 0], B), freeVector([0, 1, 0], B)) },
  ];
  for (const c of cases) {
    refused(c.make(), c.reason);
    const repaired = c.repair();
    assert.notEqual(repaired.status, VECTOR_STATUS.VECTOR_REFUSED, `ablation failed for ${c.fault}: repairing only that fault still refuses with ${repaired.reason}`);
  }
  // Every named reason is reachable by at least one specimen, or is exercised
  // elsewhere in this file — no reason exists that nothing can produce.
  const covered = new Set(cases.map((c) => c.reason));
  for (const extra of [VECTOR_REASON.TYPE_MISMATCH, VECTOR_REASON.FRAME_TRANSFORM_INVALID]) covered.add(extra);
  for (const reason of Object.values(VECTOR_REASON)) {
    assert.ok(covered.has(reason), `${reason} has no single-fault specimen`);
  }
});

test("V18 every classification survives 1e-6 … 1e7", () => {
  for (const s of SCALES) {
    const v = valid(freeVector([3 * s, 4 * s, 0], B));
    close(norm(v).value, 5 * s);
    closeVec(valid(unitVector(v)).world, [0.6, 0.8, 0], 1e-12);
    assert.equal(isZero(v), false);
    closeVec(tip(valid(boundVector([s, 2 * s, 3 * s], [3 * s, 4 * s, 0], B))), [4 * s, 6 * s, 3 * s]);
  }
});

// ──────────────────── V19 · the oriented cross-product guard ────────────────

test("V19 cross-product witness in the right-handed standard frame: u × v = 4e_z", () => {
  // GPT wrote this witness as e_z; with u=(1,0,0), v=(3,4,0) the magnitude is
  // ‖u‖‖v‖sin θ = 1·5·(4/5) = 4, so the product is (0,0,4). Corrected here.
  const u = valid(freeVector([1, 0, 0], B));
  const v = valid(freeVector([3, 4, 0], B));
  closeVec(valid(crossProduct(u, v)).world, [0, 0, 4]);
  closeVec(valid(crossProduct(v, u)).world, [0, 0, -4]);
});

test("V19 a declared left-handed frame is legal, and gives the same geometric result", () => {
  const Bp = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]], { name: "B'" }));
  assert.equal(Bp.handedness, HANDEDNESS.LEFT_HANDED);
  // The same two geometric vectors, written in the left-handed frame.
  const u = valid(freeVector([0, 1, 0], Bp));            // world (1,0,0)
  const v = valid(freeVector([4, 3, 0], Bp));            // world (3,4,0)
  closeVec(u.world, [1, 0, 0]);
  closeVec(v.world, [3, 4, 0]);
  // Compared as a geometric result in the common frame, not as components.
  closeVec(valid(crossProduct(u, v)).world, [0, 0, 4]);
  // The bug this catches: applying the right-handed component formula to the
  // left-handed components would give (0,0,-4) — here it does not.
  const naive = [u.components[1] * v.components[2] - u.components[2] * v.components[1],
                 u.components[2] * v.components[0] - u.components[0] * v.components[2],
                 u.components[0] * v.components[1] - u.components[1] * v.components[0]];
  closeVec(naive, [0, 0, -4], 1e-12);
  assert.notDeepEqual(naive, [...valid(crossProduct(u, v)).world]);
});

test("V19 an unknown orientation is refused; being left-handed is not", () => {
  const unknown = abstractFrame("upstream");
  assert.equal(unknown.handedness, null);
  refused(crossProduct(valid(freeVector([1, 0, 0], unknown)), valid(freeVector([0, 1, 0], unknown))), VECTOR_REASON.CROSS_REQUIRES_ORIENTED_FRAME);
  // Ablation: the only change is that the frame now states its orientation.
  valid(crossProduct(valid(freeVector([1, 0, 0], B)), valid(freeVector([0, 1, 0], B))));
});

// ───────────────── the abstract frame: valid, but not drawable ──────────────

test("a vector in an unrealised frame is valid, and refuses to be drawn", () => {
  const F = abstractFrame("upstream");
  const v = valid(freeVector([1, 2, 3], F));
  assert.equal(v.world, null);
  assert.equal(toWorld(v), null);
  refused(glyph(v), VECTOR_REASON.FRAME_TRANSFORM_INVALID);
  refused(projectAlong(v, [0, 0, 1]), VECTOR_REASON.FRAME_TRANSFORM_INVALID);
  refused(inBasis(v, B), VECTOR_REASON.FRAME_TRANSFORM_INVALID);
  // The Euclidean norm belongs to the metric layer, and this frame declares none.
  assert.equal(norm(v).quantity, "NOT_DEFINED");
  assert.equal(norm(v).reason, VECTOR_REASON.FRAME_TRANSFORM_INVALID);
});

test("two vectors in one named abstract frame still combine, componentwise", () => {
  const F = abstractFrame("upstream");
  const sum = valid(addVectors(valid(freeVector([1, 2, 3], F)), valid(freeVector([4, 5, 6], F))));
  closeVec(sum.components, [5, 7, 9]);
  assert.equal(sum.basis.name, "upstream");
  assert.equal(sum.world, null, "the sum is no more realised in the world than its parts");
});

test("an abstract frame must be named, so sharing one can be known", () => {
  refused(abstractFrame(""), VECTOR_REASON.COMPONENTS_WITHOUT_BASIS);
});

// ───────────────── the renderer: never reaches back into geometry ───────────

test("the reported view direction is the one that actually draws as a point", async () => {
  const { viewDirectionOf, projectVector } = await import("./pcs-primitive-vector-render.js");
  const { makeCamera, project } = await import("./pcs-math-renderer-3d.js");
  // Not guessed from the camera's eye position: checked against the projection.
  for (const cam of [makeCamera({ theta: 0.6, phi: 0.45, radius: 4 }),
                     makeCamera({ theta: -1.2, phi: 0.9, radius: 2 }),
                     makeCamera({ theta: 2.4, phi: -0.3, radius: 9 })]) {
    const d = viewDirectionOf(cam);
    close(Math.hypot(...d), 1);
    // A point one unit along d must land on the screen origin, as the tail does.
    const o = project([0, 0, 0], cam, 0, 0, 100);
    const p = project(d, cam, 0, 0, 100);
    close(p.x / (p.depth || 1) - o.x / (o.depth || 1), 0, 1e-9);
    // And a vector along it is reported degenerate, at any scale.
    for (const s of SCALES) {
      const v = valid(freeVector([d[0] * s, d[1] * s, d[2] * s], B));
      assert.equal(projectVector(v, cam, { cx: 0, cy: 0, scale: 100, viewDirection: d }).degenerate, true);
    }
  }
});

test("the renderer keeps the vector's magnitude and the arrow's length apart", async () => {
  const { projectVector, vectorReadout } = await import("./pcs-primitive-vector-render.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const cam = makeCamera({ theta: 0.6, phi: 0.45, radius: 4 });
  const v = valid(freeVector([3, 4, 0], B));
  for (const arrowScale of [0.25, 1, 8]) {
    const p = projectVector(v, cam, { cx: 0, cy: 0, scale: 100, arrowScale });
    close(p.geometryMagnitude, 5);
    close(p.glyphLength, 5 * arrowScale);
    close(vectorReadout(v, p).magnitude, 5);          // the readout says the data's
  }
  closeVec(v.world, [3, 4, 0]);                       // and the vector is untouched
});

test("a vector in an unrealised frame is reported undrawable, not invalid", async () => {
  const { projectVector } = await import("./pcs-primitive-vector-render.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const v = valid(freeVector([1, 2, 3], abstractFrame("upstream")));
  const p = projectVector(v, makeCamera({}), { cx: 0, cy: 0, scale: 100 });
  assert.equal(p.refused, true);
  assert.equal(p.undrawable, true);
  assert.equal(p.reason, VECTOR_REASON.FRAME_TRANSFORM_INVALID);
  assert.equal(v.status, VECTOR_STATUS.VECTOR_VALID, "the vector itself stays valid");
});

test("a left-handed basis is drawn and marked, not refused", async () => {
  const { projectBasis } = await import("./pcs-primitive-vector-render.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const Bp = valid(basis([[0, 1, 0], [1, 0, 0], [0, 0, 1]], { name: "B'" }));
  const p = projectBasis(Bp, makeCamera({}), { cx: 0, cy: 0, scale: 100, components: [4, 3, 0] });
  assert.equal(p.drawn, true);
  assert.equal(p.leftHanded, true);
  assert.equal(p.box.length, 3, "the component staircase v₁b₁ → +v₂b₂ → +v₃b₃");
});

test("an abstract frame is not drawn, and says why", async () => {
  const { projectBasis } = await import("./pcs-primitive-vector-render.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const p = projectBasis(abstractFrame("upstream"), makeCamera({}), { cx: 0, cy: 0, scale: 100 });
  assert.equal(p.drawn, false);
  assert.equal(p.reason, "ABSTRACT_FRAME_HAS_NO_WORLD_REALISATION");
});

test("a point on screen has two different causes, and the readout says which", () => {
  const parallel = projectAlong(valid(freeVector([0, 0, 7], B)), [0, 0, 1]);
  assert.equal(parallel.status, PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT);
  assert.equal(parallel.cause, "PARALLEL_TO_VIEW");
  close(parallel.foreshortening, 0);

  const zero = projectAlong(valid(freeVector([0, 0, 0], B)), [0, 0, 1]);
  assert.equal(zero.status, PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT);
  assert.equal(zero.cause, "ZERO_VECTOR_HAS_NO_EXTENT");
  assert.equal(zero.foreshortening, null, "0/0 is not a foreshortening ratio");
  assert.ok(/not parallel to the view/.test(zero.note), "the zero vector is parallel to nothing, and the note must say so");
  assert.ok(/no extent/.test(zero.note) && /valid vector/.test(zero.note));
  assert.notEqual(zero.note, parallel.note, "two causes, two readings");
});
