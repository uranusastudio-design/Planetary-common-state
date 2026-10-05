/**
 * Entry 21 — nD Coordinates / Basis.
 *
 * Two things are new to the dictionary here and both are tested hardest: a
 * source's claim and PCS's check are separate records, and a change of basis
 * is not a change of object.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js";
import { ADMISSION_GATE, REFUSAL_LEVEL } from "./pcs-primitive-4d-vector.js";
import {
  ND_SPEC, ND_STATUS, ND_REASON, DIMENSION_SOURCE, STRUCTURE_KIND,
  VERIFICATION, INDEX_POSITION, OBJECT_TYPE, ATTRIBUTION_CLASSES,
  dimension, coordinateRecord, basis, determinant, representedObject,
  basisTransformation, chart, chartValidityAt, projectionRequest,
  attributionOf, isRoadmapBoundary, admissionTrace,
} from "./pcs-primitive-nd-coordinates.js";

const dim = (n, from = DIMENSION_SOURCE.STATED) => dimension({ n, from });
const coords = (values, extra = {}) => coordinateRecord({
  values, coordinatehood: { stated: true, evidence: "the source calls these its coordinates" }, ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Dimension, and the rule I had too tight
// ---------------------------------------------------------------------------

test("a count of numbers is not a dimension", () => {
  const counted = dimension({ n: 7, from: null });
  assert.equal(counted.reason, ND_REASON.DIMENSION_NOT_ESTABLISHED);
  assert.equal(counted.countingIsNotDeriving, true);
  assert.equal(attributionOf(counted.reason), "SOURCE_SILENT", "not a defect");

  assert.equal(dimension({ n: 7, from: DIMENSION_SOURCE.STATED }).n, 7);
});

test("a dimension derived from a stated basis needs no numeral", () => {
  // The half of my own rule that was wrong: a source establishing
  // V = span{e₁ … e₇} has established the dimension without writing it.
  const derived = dimension({ from: DIMENSION_SOURCE.DERIVED_FROM_BASIS, basisSize: 7 });
  assert.equal(derived.status, ND_STATUS.ND_VALID);
  assert.equal(derived.n, 7);
  assert.equal(derived.derived, true);
  assert.match(derived.note, /not counted off a tuple/);

  // Doesn't fire: a derivation with nothing to derive from.
  assert.equal(dimension({ from: DIMENSION_SOURCE.DERIVED_FROM_BASIS }).reason,
    ND_REASON.DIMENSION_NOT_ESTABLISHED);
});

// ---------------------------------------------------------------------------
// 2 · Coordinates
// ---------------------------------------------------------------------------

test("numbers become coordinates only when the source says they are", () => {
  const bare = coordinateRecord({ values: [1, 2, 3] });
  assert.equal(bare.reason, ND_REASON.COORDINATE_SEMANTICS_NOT_ESTABLISHED);
  assert.equal(bare.valueCount, 3, "the numbers survive the refusal");
  assert.equal(attributionOf(bare.reason), "SOURCE_SILENT");

  assert.equal(coords([1, 2, 3]).status, ND_STATUS.ND_VALID);
});

test("coordinates with no basis are an ordinary legal state", () => {
  const c = coords([1, 2, 3]);
  assert.equal(c.basisKnown, false);
  assert.equal(c.structureKind, STRUCTURE_KIND.COORDINATES);
  // Most sources never name a basis. Refusing them would refuse most papers.
  assert.equal(attributionOf(ND_REASON.BASIS_NOT_STATED), "SOURCE_SILENT");
});

test("an empty tuple is not dimension zero", () => {
  const empty = coords([]);
  assert.equal(empty.reason, ND_REASON.DIMENSION_NOT_ESTABLISHED);
  assert.equal(empty.emptyTupleIsNotZeroDim, true);

  // Doesn't fire: a source that established zero dimensions gets them.
  assert.equal(coords([], { dimension: dim(0) }).status, ND_STATUS.ND_VALID);
});

test("too few coordinates is the author's fault only when the evidence says so", () => {
  const unverified = coords([1, 2], { dimension: dim(3) });
  assert.equal(attributionOf(unverified.reason), "UNATTRIBUTED", "entry 17's mistake is not repeated");

  const verified = coords([1, 2], { dimension: dim(3), completenessClaimed: true, shortfallVerified: true });
  assert.equal(attributionOf(verified.reason), "SOURCE_INCOMPLETE");
});

test("coordinate roles default to UNKNOWN and a name is still a claim", () => {
  const c = coords([1, 2, 3, 4], { symbols: ["r", "θ", "φ", "t"] });
  for (const r of c.roles) assert.equal(r, SEMANTIC_ROLE.UNKNOWN);
  assert.equal(c.symbols[3], "t");
  // A coordinate written t is not TIME, which 17 settled and 21 inherits.
});

test("naming a coordinate system does not supply its convention", () => {
  const c = coords([1, 2, 3], { systemName: "spherical" });
  assert.equal(c.systemName, "spherical");
  assert.equal(c.conventionStated, false);
  assert.equal(attributionOf(ND_REASON.CONVENTION_NOT_STATED), "SOURCE_SILENT");
});

// ---------------------------------------------------------------------------
// 3 · The claim and the check are two records
// ---------------------------------------------------------------------------

test("n vectors are not a basis, and a source saying so is evidence", () => {
  const unnamed = basis({ vectors: [[1, 0], [0, 1]] });
  assert.equal(unnamed.reason, ND_REASON.BASIS_NOT_STATED);
  assert.equal(unnamed.vectorCount, 2);

  const stated = basis({ vectors: [[1, 0], [0, 1]], basishood: { stated: true } });
  assert.equal(stated.status, ND_STATUS.ND_VALID);
  assert.equal(stated.claim, "SOURCE_STATED");
  assert.equal(stated.verification, VERIFICATION.VERIFIED);
});

test("a refuted basis keeps the claim that was refuted", () => {
  const dependent = basis({
    vectors: [[1, 0], [2, 0]], basishood: { stated: true },
  });
  assert.equal(dependent.status, ND_STATUS.ND_VALID, "the record exists");
  assert.equal(dependent.claim, "SOURCE_STATED", "the source said it, and that is kept");
  assert.equal(dependent.verification, VERIFICATION.CONTRADICTED);
  assert.equal(dependent.contradiction, ND_REASON.BASIS_LINEARLY_DEPENDENT);
  assert.equal(attributionOf(dependent.contradiction), "SOURCE_CONTRADICTION");
});

test("a check PCS cannot run is not the source's failing", () => {
  const noComponents = basis({ basishood: { stated: true }, declaredSize: 3 });
  assert.equal(noComponents.status, ND_STATUS.ND_VALID);
  assert.equal(noComponents.verification, VERIFICATION.INSUFFICIENT_DATA);
  assert.match(noComponents.verificationNote, /supplies no components/);
  // The distinction the entry turns on.
  assert.notEqual(noComponents.verification, VERIFICATION.CONTRADICTED);
});

test("a zero vector and a duplicate each contradict a basis in their own way", () => {
  const zero = basis({ vectors: [[0, 0], [1, 0]], basishood: { stated: true } });
  assert.equal(zero.contradiction, ND_REASON.BASIS_CONTAINS_ZERO_VECTOR);

  const dup = basis({ vectors: [[1, 1], [1, 1]], basishood: { stated: true } });
  assert.equal(dup.contradiction, ND_REASON.BASIS_DUPLICATE_VECTORS);

  // Doesn't fire.
  assert.equal(basis({ vectors: [[1, 1], [1, -1]], basishood: { stated: true } }).verification,
    VERIFICATION.VERIFIED);
});

test("a basis is not an orthonormal basis", () => {
  const b = basis({ vectors: [[1, 1], [0, 1]], basishood: { stated: true } });
  assert.equal(b.verification, VERIFICATION.VERIFIED);
  assert.equal(b.orthonormal, null, "orthonormality was never asked about or claimed");
});

test("the determinant helper refuses a non-square matrix rather than guessing", () => {
  assert.equal(determinant([[1, 0, 0], [0, 1, 0]]), null);
  assert.equal(determinant([[2, 0], [0, 3]]), 6);
});

// ---------------------------------------------------------------------------
// 4 · One object, several representations
// ---------------------------------------------------------------------------

test("different components do not make different objects", () => {
  const v = representedObject({
    objectId: "v",
    sameObjectStated: true,
    representations: [
      { basisId: "B", components: [1, 1] },
      { basisId: "B'", components: [2, 0] },
    ],
  });
  assert.equal(v.status, ND_STATUS.ND_VALID);
  assert.equal(v.count, 2);
  assert.equal(v.componentDifferenceImpliesObjectDifference, false);
});

test("two component sets are not merged unless the source says they are one object", () => {
  const unmerged = representedObject({
    objectId: "pair",
    representations: [
      { basisId: "B", components: [1, 1] },
      { basisId: "B'", components: [1, 1] },
    ],
  });
  // Identical numbers, and still not one object.
  assert.equal(unmerged.reason, ND_REASON.COORDINATE_SEMANTICS_NOT_ESTABLISHED);
  assert.equal(unmerged.merged, false);
});

test("a change of basis must be invertible, and not stating one says nothing wrong", () => {
  const singular = basisTransformation({ matrix: [[1, 2], [2, 4]], stated: true });
  assert.equal(singular.reason, ND_REASON.TRANSFORMATION_SINGULAR);
  assert.equal(attributionOf(singular.reason), "SOURCE_CONTRADICTION");

  const absent = basisTransformation({});
  assert.equal(absent.reason, ND_REASON.TRANSFORMATION_NOT_STATED);
  assert.equal(absent.identityStands, true);
  assert.equal(attributionOf(absent.reason), "SOURCE_SILENT");

  assert.equal(basisTransformation({ matrix: [[0, 1], [1, 0]], stated: true }).determinant, -1);
});

// ---------------------------------------------------------------------------
// 5 · Charts
// ---------------------------------------------------------------------------

test("a chart that breaks does not break the object", () => {
  const spherical = chart({
    name: "spherical", domainStated: true, domainDescription: "r > 0, θ ∈ (0, π)",
    singularAt: [[0, 0, 0]],
  });
  const at = chartValidityAt(spherical, [0, 0, 0]);
  assert.equal(at.reason, ND_REASON.CHART_SINGULAR_HERE);
  assert.equal(at.objectSingular, false, "the coordinates failed, not the object");
  assert.equal(at.objectStands, true);
  assert.equal(admissionTrace(at).recordAdmitted, true);
  assert.equal(attributionOf(at.reason), "SOURCE_SILENT");

  // Doesn't fire away from the singular set.
  assert.equal(chartValidityAt(spherical, [1, 1, 1]).singular, false);
});

test("a source calling its chart valid where its own formula is singular contradicts itself", () => {
  const ch = chart({ name: "spherical", singularAt: [[0, 0, 0]] });
  const clash = chartValidityAt(ch, [0, 0, 0], { claimedValid: true });
  assert.equal(clash.reason, ND_REASON.CHART_CLAIMED_VALID_WHERE_SINGULAR);
  assert.equal(attributionOf(clash.reason), "SOURCE_CONTRADICTION");
});

test("a singularity stated in words is kept, and is not testable against a position", () => {
  // Found by adding a witness to the paper: sources write "it degenerates at
  // the origin", not "(0, 0, 0)". Both state where the chart fails; only one
  // can be checked against a position. Keeping them in one list let a record
  // claim a singularity that chartValidityAt could never match.
  const ch = chart({ name: "spherical", singularAt: ["origin"] });
  assert.equal(ch.singularSet.length, 0, "a phrase is not a position");
  assert.deepEqual([...ch.singularDescriptions], ["origin"]);
  assert.equal(ch.singularStated, true, "the source did state one");

  // And a located one still works as before.
  const located = chart({ name: "spherical", singularAt: [[0, 0, 0]] });
  assert.equal(located.singularSet.length, 1);
  assert.equal(located.singularDescriptions.length, 0);
  assert.equal(chartValidityAt(located, [0, 0, 0]).objectSingular, false);
});

test("a chart is never assumed global", () => {
  const ch = chart({ name: "stereographic" });
  assert.equal(ch.globalAssumed, false);
  assert.equal(ch.domainStated, false);
  assert.match(ch.conventionNote, /convention was not stated/);
});

// ---------------------------------------------------------------------------
// 6 · The boundary with entry 22, kept out of the five classes
// ---------------------------------------------------------------------------

test("declining to project nD into 3D is a roadmap boundary, not a dictionary limit", () => {
  const r = projectionRequest();
  assert.equal(r.reason, ND_REASON.PROJECTION_NOT_THIS_ENTRY);
  assert.equal(r.roadmapBoundary, true);
  assert.equal(r.dictionaryLimit, false);
  assert.equal(isRoadmapBoundary(r.reason), true);
  // It is not given one of the five classes, and asking for one throws rather
  // than letting a respected plan be counted as an incapacity.
  assert.equal(admissionTrace(r).attribution, null);
  assert.throws(() => attributionOf(r.reason), /roadmap boundary, not a statement about any source/);
  assert.equal(ATTRIBUTION_CLASSES.length, 5, "no sixth class was invented");
});

// ---------------------------------------------------------------------------
// 7 · Index variance, attribution, and what the entry is not
// ---------------------------------------------------------------------------

test("index position is stored and nothing is raised or lowered", () => {
  const upper = coords([1, 2], { indexPosition: INDEX_POSITION.UPPER, objectType: OBJECT_TYPE.VECTOR });
  const lower = coords([1, 2], { indexPosition: INDEX_POSITION.LOWER, objectType: OBJECT_TYPE.COVECTOR });
  assert.notEqual(upper.indexPosition, lower.indexPosition);
  assert.notEqual(upper.objectType, lower.objectType);
  // Nothing in this module converts between them: that needs a metric, which
  // is entry 20's boundary and inherits 18's df ≠ ∇f.
  assert.equal(attributionOf(ND_REASON.METRIC_NOT_STATED), "SOURCE_SILENT");
});

test("every reason is classified, except the one that is deliberately not", () => {
  for (const reason of Object.values(ND_REASON)) {
    if (isRoadmapBoundary(reason)) continue;
    assert.ok(ATTRIBUTION_CLASSES.includes(attributionOf(reason)), `${reason}`);
  }
  assert.throws(() => attributionOf("SOMETHING_NOBODY_CLASSIFIED"),
    /classify it rather than letting it fall to the source/);
});

test("the entry says what it is not, and records who froze it", () => {
  assert.equal(ND_SPEC.ordinal, 21);
  assert.match(ND_SPEC.version, /FROZEN/, "only Alvin freezes an entry");
  assert.equal(ND_SPEC.frozen_on, "2026-10-06");
  for (const claim of ["metric", "orthonormality", "physical_space", "time",
                       "global_validity", "complete_convention", "handedness"]) {
    assert.ok(ND_SPEC.does_not_imply.includes(claim), `${claim} must be disclaimed`);
  }
  assert.ok(ND_SPEC.is_not.includes("nD → 3D Projection"));
  assert.ok(ND_SPEC.is_not.includes("an nD geometry viewer"));
});
