/**
 * Entry 22 — nD → 3D Projection.
 *
 * Two things are new here and both are tested hardest: loss is an object
 * rather than a list, and there are two orthogonal axes instead of one. The
 * last section exists only to prove the axes are independent — a case where
 * the source is blameless and PCS has failed, and a case the other way round.
 *
 * Rule 8: every rule gets a witness that fires and one that does not.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL } from "./pcs-primitive-4d-vector.js";
import {
  PROJECTION_SPEC, PROJECTION_STATUS, PROJECTION_REASON,
  PROJECTION_PROVENANCE, PROJECTION_METHOD, PROJECTION_DEGENERATION,
  WARRANT, GEOMETRIC_CLAIM, INTEGRITY, INTEGRITY_REASON, INTEGRITY_REASONS,
  ATTRIBUTION_CLASSES, ROADMAP_BOUNDARY_REASONS,
  projectionAdmission, projection, projectionLossRecord, selectionSpace,
  subsetMatrix, matrixRank, methodTraits, methodDisclosure, claimWarrant,
  clusterClaim, projectRecords, injectivityClaim, preimagesAt,
  proximityReading, compareProjections, representationIntegrity,
  representationRecord, attributionOf, isRoadmapBoundary, isIntegrityReason,
  degenerationOf, admissionTrace,
} from "./pcs-primitive-nd-projection.js";

const linear = (matrix, n, extra = {}) => projection({
  sourceDimension: n,
  provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
  method: PROJECTION_METHOD.LINEAR_MAP,
  matrix,
  ...extra,
});

const subset = (n, selection, extra = {}) => projection({
  sourceDimension: n,
  provenance: PROJECTION_PROVENANCE.PCS_SELECTED,
  method: PROJECTION_METHOD.COORDINATE_SUBSET,
  selection,
  ...extra,
});

const P123 = (n) => subset(n, [0, 1, 2]);

// PCA's matrix is its loadings. Three components over n coordinates, chosen
// so the rows are plainly not a coordinate subset.
const loadings = (n) => [
  Array.from({ length: n }, (_, j) => 1 / Math.sqrt(n)),
  Array.from({ length: n }, (_, j) => (j % 2 === 0 ? 1 : -1) / Math.sqrt(n)),
  Array.from({ length: n }, (_, j) => (j === 0 ? 0.8 : j === 1 ? -0.6 : 0)),
];

const pca = (n, extra = {}) => projection({
  sourceDimension: n,
  provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
  method: PROJECTION_METHOD.PCA,
  preprocessing: "centred, unit variance",
  parameters: {
    components: [1, 2, 3], explainedVariance: [0.4, 0.2, 0.1],
    loadings: loadings(n), hiddenStructure: "variance beyond PC3",
  },
  ...extra,
});

// ---------------------------------------------------------------------------
// 1 · Admission is not truth
// ---------------------------------------------------------------------------

test("admission grants one thing and withholds a list", () => {
  const a = projectionAdmission({ sourceDeclares: true });
  assert.equal(a.admitted, true);
  assert.deepEqual([...a.grants], ["A_3D_REPRESENTATION_MAY_EXIST"]);
  assert.equal(a.admissionIsNotTruth, true);
  for (const withheld of ["RANK_THREE", "ABSENCE_OF_COLLISIONS", "DISTANCE_PRESERVATION",
    "CLUSTER_PRESERVATION", "AN_INVERSE", "SOURCE_GEOMETRY"]) {
    assert.ok(a.doesNotGrant.includes(withheld), withheld);
  }
});

test("nobody claiming a projection is a silence, not a defect", () => {
  const a = projectionAdmission({});
  assert.equal(a.admitted, false);
  assert.equal(a.grants.length, 0);

  const p = projection({ sourceDimension: 7 });
  assert.equal(p.reason, PROJECTION_REASON.PROJECTION_NOT_CLAIMED);
  assert.equal(attributionOf(p.reason), "SOURCE_SILENT");
});

test("entry 21 refused this and 22 admits it — the same door, two sides", () => {
  // 21: NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
  assert.ok(PROJECTION_SPEC.is_not.includes("nD Coordinates / Basis"));
  // 22: PROJECTION ADMITTED → 3D REPRESENTATION MAY EXIST
  assert.equal(projectionAdmission({ pcsSelects: true }).admitted, true);
  // ...and the geometry it produces is still not the source's.
  assert.equal(P123(7).projectedIsNotSource, true);
});

// ---------------------------------------------------------------------------
// 2 · Whose projection — three provenances, never merged
// ---------------------------------------------------------------------------

test("a source-declared projection is the source's relation, not its geometry", () => {
  const p = linear([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], 4, { declaredBy: "the paper's §3" });
  assert.equal(p.provenance, PROJECTION_PROVENANCE.SOURCE_DECLARED);
  assert.equal(p.layerProvenance, PROVENANCE.SOURCE_STATED);
  // P(X) ≠ X regardless of who declared P.
  assert.equal(p.projectedIsNotSource, true);
});

test("a PCS display choice stays PCS's permanently", () => {
  const p = P123(7);
  assert.equal(p.provenance, PROJECTION_PROVENANCE.PCS_SELECTED);
  assert.equal(p.layerProvenance, PROVENANCE.PCS_REPRESENTATION);
  assert.notEqual(p.layerProvenance, PROVENANCE.SOURCE_STATED);
});

test("a data-derived projection is a transform plus a representation", () => {
  const p = pca(9);
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_VALID);
  assert.equal(p.isTransformPlusRepresentation, true);
  assert.equal(p.layerProvenance, PROVENANCE.PCS_DERIVED);
  // Fitting PCA is a derived operation and needs its own admission.
  assert.equal(p.requiresDerivedOperationAdmission, true);

  // The one that is not: a coordinate subset is a display choice only.
  assert.equal(P123(7).requiresDerivedOperationAdmission, false);
  assert.equal(P123(7).isTransformPlusRepresentation, false);
});

test("the first three coordinates are still a choice, and a rule is still not canonical", () => {
  const s = selectionSpace({
    sourceDimension: 9, selection: [0, 1, 2],
    provenance: PROJECTION_PROVENANCE.PCS_SELECTED, rule: "always the first three",
  });
  assert.equal(s.neutralLooking, true);
  assert.equal(s.neutralLookingChoiceIsStillAChoice, true);
  // DETERMINISTIC ≠ CANONICAL
  assert.equal(s.deterministicIsNotCanonical, true);
  assert.equal(s.preferredSelection, null);
  assert.equal(s.currentIsNotPreferred, true);

  // And the witness that does not fire: a selection nobody would mistake
  // for neutral is flagged as a choice just the same, by provenance.
  const t = selectionSpace({
    sourceDimension: 9, selection: [2, 5, 7],
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
  });
  assert.equal(t.neutralLooking, false);
  assert.equal(t.neutralLookingChoiceIsStillAChoice, null);
  assert.equal(t.selectionProvenance, PROJECTION_PROVENANCE.SOURCE_DECLARED);
});

// ---------------------------------------------------------------------------
// 3 · The selection space, not the list
// ---------------------------------------------------------------------------

test("C(n,3) is recorded and never walked", () => {
  const s = selectionSpace({ sourceDimension: 9, selection: [0, 3, 8] });
  assert.equal(s.combinationCount, 84);
  assert.equal(s.enumerated, false);
  assert.equal(s.eligibleCoordinates.length, 9);
  assert.deepEqual([...s.currentNames], ["q1", "q4", "q9"]);
  assert.equal(s.displaySlots, 3);
});

test("a selection naming a coordinate the dimension does not have is a contradiction", () => {
  const s = selectionSpace({ sourceDimension: 4, selection: [0, 1, 9] });
  assert.equal(s.reason, PROJECTION_REASON.SELECTION_OUTSIDE_DIMENSION);
  assert.equal(attributionOf(s.reason), "SOURCE_CONTRADICTION");
  assert.equal(s.level, REFUSAL_LEVEL.OPERATION, "the object survives a bad display request");
});

// ---------------------------------------------------------------------------
// 4 · Loss as an object — the n−3 coordinates I could not list
// ---------------------------------------------------------------------------

test("loss answers with rank and kernel instead of a list of hidden values", () => {
  const p = P123(9);
  const loss = p.loss;
  assert.equal(loss.sourceDimension, 9);
  assert.equal(loss.rank, 3);
  // dim ker P = n − r: six independent directions completely invisible here.
  assert.equal(loss.kernelDimension, 6);
  assert.equal(loss.exact, true);
  assert.equal(loss.lossCharacterisation, "RANK_AND_KERNEL");
  // And nowhere is there a list of q4 … q9.
  assert.equal(loss.hiddenValues, undefined);
});

test("target dimension is not image dimension", () => {
  // Three rows, rank 2: the target is R³ and the image is a plane.
  const p = linear([[1, 0, 0, 0], [0, 1, 0, 0], [1, 1, 0, 0]], 4);
  assert.equal(p.loss.rank, 2);
  assert.equal(p.loss.imageDimension, 2);
  assert.equal(p.loss.displaySlots, 3);
  assert.notEqual(p.loss.imageDimension, p.loss.displaySlots);
  assert.equal(p.loss.rankDeficient, true);
  assert.ok(degenerationOf(p).includes(PROJECTION_DEGENERATION.RANK_DEFICIENT));

  // The witness that does not fire.
  const full = P123(4);
  assert.equal(full.loss.imageDimension, 3);
  assert.equal(full.loss.rankDeficient, false);
  assert.ok(!degenerationOf(full).includes(PROJECTION_DEGENERATION.RANK_DEFICIENT));
});

test("the zero projection is a legal map and a total collapse", () => {
  const p = linear([[0, 0, 0], [0, 0, 0], [0, 0, 0]], 3);
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_VALID, "legal");
  assert.equal(p.loss.rank, 0);
  assert.equal(p.loss.kernelDimension, 3);
  assert.equal(p.loss.totalCollapse, true);
  assert.ok(degenerationOf(p).includes(PROJECTION_DEGENERATION.ZERO_PROJECTION));
});

test("a nonlinear method has no kernel to count and says so rather than reporting a number", () => {
  const p = projection({
    sourceDimension: 50,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.UMAP,
    preprocessing: "log1p",
    seed: 42,
    parameters: { hyperparameters: { nNeighbors: 15, minDist: 0.1 }, hiddenStructure: "neighbourhood graph only; no global metric" },
  });
  assert.equal(p.loss.exact, false);
  assert.equal(p.loss.kernelDimension, null);
  assert.equal(p.loss.lossCharacterisation, "NOT_EXPRESSIBLE_AS_RANK");
  // Not expressible as a rank is not the same as not disclosed.
  assert.equal(p.loss.disclosed, true);

  const silent = projection({
    sourceDimension: 50,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.UMAP,
    preprocessing: "log1p", seed: 42,
    parameters: { hyperparameters: {} },
  });
  assert.equal(silent.loss.disclosed, false);
});

test("loss cannot be stated without an established dimension — entry 21 holds that record", () => {
  const l = projectionLossRecord({ sourceDimension: null });
  assert.equal(l.reason, PROJECTION_REASON.SOURCE_DIMENSION_NOT_ESTABLISHED);
  assert.equal(l.gate, ADMISSION_GATE.IDENTITY);
  assert.equal(attributionOf(l.reason), "SOURCE_SILENT");
});

// ---------------------------------------------------------------------------
// 5 · t-SNE and UMAP — where my blanket refusal was too strict
// ---------------------------------------------------------------------------

test("a t-SNE plot is admitted and its unwarranted claims are named", () => {
  const p = projection({
    sourceDimension: 128,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE,
    preprocessing: "PCA to 50, then t-SNE",
    seed: 7,
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local neighbourhoods only" },
  });
  // The representation exists: refusing it would cost PCS the ability to
  // show that the analysis was performed.
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_VALID);

  const d = methodDisclosure(p);
  assert.equal(d.representationAdmitted, true);
  assert.equal(d.highWarning, true);
  assert.deepEqual([...d.layers], [PROVENANCE.PCS_DERIVED, PROVENANCE.PCS_REPRESENTATION]);
  for (const row of d.unwarranted) assert.equal(row.warrant, WARRANT.NOT_WARRANTED);
  assert.equal(d.seed, 7, "the seed is provenance");
  assert.equal(d.visibleStructureIsNotSourceStructure, true);
  assert.equal(d.preprocessingIsPartOfIdentity, true);
  assert.equal(p.axisLabelling, "DATA_DERIVED_AXES");
});

test("a coordinate subset is not a high-warning method, and its axes are source coordinates", () => {
  const d = methodDisclosure(P123(7));
  assert.equal(d.highWarning, false);
  assert.deepEqual([...d.layers], [PROVENANCE.PCS_REPRESENTATION]);
  assert.equal(P123(7).axisLabelling, "SELECTED_SOURCE_COORDINATES");
  // But distance is still not warranted: the projection still discards six
  // directions, so "not high-warning" is not "safe to read".
  assert.equal(claimWarrant(P123(7), GEOMETRIC_CLAIM.GLOBAL_DISTANCE).warrant, WARRANT.NOT_WARRANTED);
});

test("the methods differ in what they must record to be reproducible", () => {
  assert.equal(methodTraits(PROJECTION_METHOD.PCA).stochastic, false);
  assert.equal(methodTraits(PROJECTION_METHOD.TSNE).stochastic, true);
  assert.ok(methodTraits(PROJECTION_METHOD.AUTOENCODER).requires.includes("checkpoint"));
  assert.ok(methodTraits(PROJECTION_METHOD.MDS).requires.includes("stress"));
  assert.equal(methodTraits(PROJECTION_METHOD.COORDINATE_SUBSET).dataDerived, false);
});

// ---------------------------------------------------------------------------
// 6 · Distance and clusters
// ---------------------------------------------------------------------------

test("screen distance is display geometry unless a distortion bound exists", () => {
  const plain = P123(9);
  assert.equal(claimWarrant(plain, GEOMETRIC_CLAIM.GLOBAL_DISTANCE).warrant, WARRANT.NOT_WARRANTED);
  assert.equal(claimWarrant(plain, GEOMETRIC_CLAIM.GLOBAL_DISTANCE).asSourceClaim, false);

  const bounded = subset(9, [0, 1, 2], { distortionBound: { epsilon: 0.1 } });
  const w = claimWarrant(bounded, GEOMETRIC_CLAIM.GLOBAL_DISTANCE);
  assert.equal(w.warrant, WARRANT.BOUNDED);
  assert.equal(w.epsilon, 0.1);
  // Within that bound and no further: topology is still not warranted.
  assert.equal(claimWarrant(bounded, GEOMETRIC_CLAIM.TOPOLOGY).warrant, WARRANT.NOT_WARRANTED);
});

test("a visible grouping nobody claimed produces no cluster claim at all", () => {
  const visible = clusterClaim({ origin: null });
  assert.equal(visible.status, PROJECTION_STATUS.PROJECTION_REFUSED);
  assert.equal(visible.reason, PROJECTION_REASON.CLUSTERING_NOT_CLAIMED_BY_ANYONE);
  assert.equal(visible.claimMade, false);
  assert.equal(attributionOf(visible.reason), "SOURCE_SILENT");

  const stated = clusterClaim({ origin: "SOURCE_STATED", labels: ["A", "B"] });
  assert.equal(stated.claimMade, true);
  assert.equal(stated.asSourceClaim, true);
  assert.equal(stated.provenance, PROVENANCE.SOURCE_STATED);

  const computed = clusterClaim({ origin: "PCS_COMPUTED", labels: [0, 1], method: "k-means, k=2" });
  assert.equal(computed.provenance, PROVENANCE.PCS_DERIVED);
  assert.equal(computed.asSourceClaim, false, "PCS's clustering is not the source's");
});

// ---------------------------------------------------------------------------
// 7 · Projecting, collisions, and the inverse
// ---------------------------------------------------------------------------

const twoThatCollide = [
  { id: "r1", coordinates: [1, 2, 3, 10] },
  { id: "r2", coordinates: [1, 2, 3, 99] },
  { id: "r3", coordinates: [4, 5, 6, 0] },
];

test("two records differing only in a hidden component share one projected point", () => {
  const set = projectRecords(P123(4), twoThatCollide);
  assert.equal(set.count, 3);
  assert.equal(set.distinctPositions, 2);
  assert.equal(set.collisions.length, 1);
  assert.deepEqual([...set.collisions[0].ids], ["r1", "r2"]);
  assert.equal(set.collisions[0].sourcesDistinct, true, "P(xi)=P(xj) does not make xi=xj");
  assert.equal(set.deduplicated, false);
  assert.equal(set.everyIdentityKept, true);
  assert.ok(degenerationOf(P123(4), set).includes(PROJECTION_DEGENERATION.DUPLICATE_PROJECTED_POINTS));
});

test("a click at a shared position returns the set, never one of them", () => {
  const set = projectRecords(P123(4), twoThatCollide);
  const pre = preimagesAt(set, [1, 2, 3]);
  assert.equal(pre.multiplicity, 2);
  assert.equal(pre.ambiguous, true);
  assert.equal(pre.picksOne, false);
  assert.equal(pre.selectedOne, null);
  assert.deepEqual(pre.preimages.map((p) => p.id), ["r1", "r2"]);
  // The drill-down may show the full source record; that is not the main view.
  assert.deepEqual([...pre.preimages[1].source], [1, 2, 3, 99]);

  const single = preimagesAt(set, [4, 5, 6]);
  assert.equal(single.multiplicity, 1);
  assert.equal(single.ambiguous, false);
});

test("a tolerance buys close in this projection and nothing about source space", () => {
  const set = projectRecords(P123(4), twoThatCollide);
  const near = preimagesAt(set, [1.2, 2, 3], { tolerance: 0.5 });
  assert.equal(near.multiplicity, 2);
  assert.equal(near.proximityIsDisplayOnly, true);
  assert.equal(near.proximityNote, "CLOSE IN THIS PROJECTION");

  const exact = preimagesAt(set, [1, 2, 3]);
  assert.equal(exact.proximityIsDisplayOnly, false);
  assert.equal(exact.proximityNote, null);
});

test("sample injectivity is not global injectivity", () => {
  const distinct = [
    { id: "a", coordinates: [0, 0, 0, 7] },
    { id: "b", coordinates: [1, 0, 0, 7] },
  ];
  const set = projectRecords(P123(4), distinct);
  const claim = injectivityClaim(set);
  assert.equal(claim.sampleInjective, true);
  assert.equal(claim.claim, "INJECTIVE_ON_THE_OBSERVED_SAMPLE_SET");
  assert.equal(claim.globalInjective, null);
  assert.equal(claim.globallyInjectiveClaimed, false);
  assert.equal(claim.warrantsInvertibility, false);
  // And here the kernel is known, so it is not merely unclaimed.
  assert.equal(claim.globallyInjectiveImpossible, true);
  assert.ok(degenerationOf(P123(4), set).includes(PROJECTION_DEGENERATION.ACCIDENTAL_SAMPLE_INJECTIVITY));

  const colliding = projectRecords(P123(4), twoThatCollide);
  assert.equal(injectivityClaim(colliding).claim, "COLLISIONS_PRESENT");
});

test("every record landing on one point does not make the records equal", () => {
  const set = projectRecords(linear([[0, 0, 0], [0, 0, 0], [0, 0, 0]], 3), [
    { id: "x", coordinates: [1, 1, 1] },
    { id: "y", coordinates: [9, 9, 9] },
  ]);
  assert.equal(set.totalCollapse, true);
  assert.equal(set.distinctPositions, 1);
  assert.equal(set.collisions[0].sourcesDistinct, true);
});

test("near-collision raises no alarm, so the reading is constrained instead", () => {
  const p = P123(4);
  const set = projectRecords(p, [
    { id: "near1", coordinates: [0, 0, 0, 0] },
    { id: "near2", coordinates: [0.001, 0, 0, 1000] },
  ]);
  const r = proximityReading(set, "near1", "near2");
  assert.ok(r.screenDistance < 0.01);
  assert.equal(r.permitted, "CLOSE_IN_THIS_PROJECTION");
  assert.equal(r.forbidden, "CLOSE_IN_SOURCE_SPACE");
  assert.equal(r.sourceProximityClaimed, false);
  assert.equal(r.projectedProximityImpliesSourceProximity, false);
  assert.equal(r.projectedSeparationImpliesSourceSeparation, false);
  assert.ok(degenerationOf(p, set, { nearCollisionTolerance: 0.01 })
    .includes(PROJECTION_DEGENERATION.NEAR_COLLISION));

  // The witness that does not fire: genuinely far apart in both.
  const far = projectRecords(p, [
    { id: "f1", coordinates: [0, 0, 0, 0] },
    { id: "f2", coordinates: [50, 0, 0, 0] },
  ]);
  assert.ok(!degenerationOf(p, far, { nearCollisionTolerance: 0.01 })
    .includes(PROJECTION_DEGENERATION.NEAR_COLLISION));
});

test("PCS may not impute a missing value and then project", () => {
  const set = projectRecords(P123(4), [{ id: "gap", coordinates: [1, 2, 3] }]);
  assert.equal(set.status, PROJECTION_STATUS.PROJECTION_REFUSED);
  assert.equal(set.imputationWouldBePcsDerived, true);
  assert.equal(set.gate, ADMISSION_GATE.DATA_PRESENCE);
});

test("two projections that disagree are not a contest over which is true", () => {
  const records = [
    { id: "p", coordinates: [0, 0, 1, 0] },
    { id: "q", coordinates: [0, 0, 2, 0] },
  ];
  const keepsThemApart = projectRecords(P123(4), records);
  const mergesThem = projectRecords(subset(4, [0, 1, 3]), records);
  const cmp = compareProjections(keepsThemApart, mergesThem);
  assert.equal(cmp.whichIsTrue, null);
  assert.equal(cmp.bothMayBeLegitimate, true);
  assert.equal(cmp.question, "WHICH_SOURCE_RELATIONS_SURVIVE_WHICH_PROJECTION");
  assert.equal(cmp.survivingDistinctness.left, true);
  assert.equal(cmp.survivingDistinctness.right, false);
  assert.deepEqual([...cmp.identitiesMergedInOneOnly].sort(), ["p", "q"]);
});

// ---------------------------------------------------------------------------
// 8 · Two definitions, and a method the renderer cannot compute
// ---------------------------------------------------------------------------

test("incompatible projection definitions are the source's contradiction", () => {
  const p = projection({
    sourceDimension: 5,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
    conflictingDefinitions: ["P = (q1,q2,q3)", "P = (q3,q4,q5)"],
  });
  assert.equal(p.reason, PROJECTION_REASON.PROJECTION_DEFINITIONS_INCOMPATIBLE);
  assert.equal(attributionOf(p.reason), "SOURCE_CONTRADICTION");
  assert.equal(p.level, REFUSAL_LEVEL.OPERATION, "the object survives; the projection does not");
});

test("a valid projection PCS cannot compute is a dictionary limit, and the record stands", () => {
  const p = projection({
    sourceDimension: 20,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.AUTOENCODER,
    preprocessing: "none",
    parameters: {
      modelIdentity: "ae-v3", trainingProvenance: "run 11", architecture: "20-8-3",
      objective: "MSE", latentDimension: 3, checkpoint: "sha256:abc",
    },
  });
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_VALID);
  const set = projectRecords(p, [{ id: "z", coordinates: Array(20).fill(1) }]);
  assert.equal(set.reason, PROJECTION_REASON.METHOD_NOT_IMPLEMENTED);
  assert.equal(attributionOf(set.reason), "DICTIONARY_LIMIT");
  const trace = admissionTrace(set);
  // PROJECTION REFUSED; SOURCE OBJECT STANDS — as in 18, 19 and 20.
  assert.equal(trace.sourceObjectStands, true);
  assert.equal(trace.recordAdmitted, true);
});

test("a method stated by nobody accuses the source only when the source claimed the projection", () => {
  const sourceClaimed = projection({
    sourceDimension: 6, provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED, method: null,
  });
  assert.equal(sourceClaimed.reason, PROJECTION_REASON.PROJECTION_METHOD_NOT_STATED);
  assert.equal(sourceClaimed.accusesSource, true);
  assert.equal(attributionOf(sourceClaimed.reason), "SOURCE_INCOMPLETE");

  const pcsChose = projection({
    sourceDimension: 6, provenance: PROJECTION_PROVENANCE.PCS_SELECTED, method: null,
  });
  assert.equal(pcsChose.accusesSource, false, "PCS's own silence is not the source's gap");
});

// ---------------------------------------------------------------------------
// 9 · The second axis — and the witness that proves it is independent
// ---------------------------------------------------------------------------

const fullyDisclosed = {
  provenanceShown: true, lossShown: true, claimsMade: [],
};

test("a labelled PCS choice passes integrity while the source stays silent", () => {
  const p = P123(9);
  // Axis 1: the source never mentioned a projection. SOURCE_SILENT, no fault.
  assert.equal(attributionOf(PROJECTION_REASON.PROJECTION_NOT_CLAIMED), "SOURCE_SILENT");
  // Axis 2: PCS chose and said so.
  const i = representationIntegrity(p, fullyDisclosed);
  assert.equal(i.verdict, INTEGRITY.PASS);
  assert.equal(i.reasons.length, 0);
  // SOURCE_SILENT + PCS_REPRESENTATION is legal.
  assert.equal(p.layerProvenance, PROVENANCE.PCS_REPRESENTATION);
});

test("THE witness: the source is blameless and PCS has failed", () => {
  const p = P123(9);
  const i = representationIntegrity(p, { provenanceShown: false, lossShown: true });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.PROVENANCE_MISSING));
  assert.equal(i.sourceAtFault, false);
  assert.equal(i.independentOfSourceAttribution, true);

  // And the two axes in one record, not collapsed into each other.
  const rec = representationRecord(p, { provenanceShown: false, lossShown: true });
  assert.equal(rec.attribution, null, "no source refusal happened at all");
  assert.equal(rec.integrity, INTEGRITY.FAIL);
  assert.equal(rec.axesAreOrthogonal, true);
});

test("the mirror witness: the source has failed and PCS has nothing to be honest about yet", () => {
  const p = projection({
    sourceDimension: 5,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
    matrix: [[1, 0, 0, 0, 0], [0, 1, 0]],
  });
  assert.equal(p.reason, PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE);
  const rec = representationRecord(p);
  assert.equal(rec.attribution, "SOURCE_INCOMPLETE");
  assert.equal(rec.integrity, INTEGRITY.NOT_APPLICABLE);
  assert.equal(rec.integrityReasons.length, 0);
});

test("there is no sixth attribution class, and asking for one throws", () => {
  assert.equal(ATTRIBUTION_CLASSES.length, 5);
  assert.deepEqual([...ATTRIBUTION_CLASSES], [
    "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
    "DICTIONARY_LIMIT", "UNATTRIBUTED",
  ]);
  for (const r of INTEGRITY_REASONS) {
    assert.equal(isIntegrityReason(r), true);
    assert.throws(() => attributionOf(r), /orthogonal to source attribution/);
  }
});

test("presenting a PCS projection as the source's is a misrepresentation", () => {
  const p = P123(9);
  const i = representationIntegrity(p, {
    ...fullyDisclosed, presentedAs: PROJECTION_PROVENANCE.SOURCE_DECLARED,
  });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.SOURCE_GEOMETRY_MISREPRESENTED));

  const honest = linear([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]], 4);
  const j = representationIntegrity(honest, {
    ...fullyDisclosed, presentedAs: PROJECTION_PROVENANCE.SOURCE_DECLARED,
  });
  assert.equal(j.verdict, INTEGRITY.PASS, "it really is the source's");
});

test("a picture that does not say what it discarded fails on the second axis", () => {
  const i = representationIntegrity(P123(9), { provenanceShown: true, lossShown: false });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.LOSS_NOT_DISCLOSED));
});

test("an unreproducible method fails on parameters, however honest its provenance", () => {
  const p = projection({
    sourceDimension: 64,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE,
    preprocessing: "none",
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local only" },
    // and no seed
  });
  const i = representationIntegrity(p, fullyDisclosed);
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.PARAMETERS_MISSING));
  assert.ok(i.details.some((d) => /seed/.test(d.detail)));

  const seeded = projection({
    sourceDimension: 64,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE,
    preprocessing: "none", seed: 1,
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local only" },
  });
  assert.equal(representationIntegrity(seeded, fullyDisclosed).verdict, INTEGRITY.PASS);
});

test("a cluster gap read as source distance fails as an unsupported geometric claim", () => {
  const p = projection({
    sourceDimension: 64,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE,
    preprocessing: "none", seed: 1,
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local only" },
  });
  const bad = representationIntegrity(p, {
    ...fullyDisclosed, claimsMade: [GEOMETRIC_CLAIM.INTER_CLUSTER_SPACING],
  });
  assert.equal(bad.verdict, INTEGRITY.FAIL);
  assert.ok(bad.reasons.includes(INTEGRITY_REASON.UNSUPPORTED_GEOMETRIC_CLAIM));

  // The same claim under an explicit distortion bound is bounded, not refused.
  const bounded = subset(9, [0, 1, 2], { distortionBound: { epsilon: 0.05 } });
  const okay = representationIntegrity(bounded, {
    ...fullyDisclosed, claimsMade: [GEOMETRIC_CLAIM.INTER_CLUSTER_SPACING],
  });
  assert.equal(okay.verdict, INTEGRITY.PASS);
});

test("a UI resolving a shared position to one record fails on the inverse", () => {
  const i = representationIntegrity(P123(4), { ...fullyDisclosed, interactionResolvesToOne: true });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.AMBIGUOUS_INVERSE));

  const j = representationIntegrity(P123(4), { ...fullyDisclosed, interactionResolvesToOne: false });
  assert.equal(j.verdict, INTEGRITY.PASS);
});

test("data-derived axes labelled as source coordinates is a misrepresentation", () => {
  const bad = representationIntegrity(pca(9), { ...fullyDisclosed, axesLabelledAsSourceCoordinates: true });
  assert.ok(bad.reasons.includes(INTEGRITY_REASON.SOURCE_GEOMETRY_MISREPRESENTED));

  // A coordinate-subset projection's axes *are* source coordinates, so the
  // same labelling is honest there. This is the witness that does not fire.
  const subsetOk = representationIntegrity(P123(9), {
    ...fullyDisclosed, axesLabelledAsSourceCoordinates: true,
  });
  assert.equal(subsetOk.verdict, INTEGRITY.PASS);
});

test("fitted on one dataset and applied to another is a different provenance", () => {
  const p = pca(12, { fitData: "cohort-A", transformData: "cohort-B" });
  assert.equal(p.fitTransformMismatch, true);
  const i = representationIntegrity(p, fullyDisclosed);
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.PROVENANCE_MISSING));
  assert.ok(degenerationOf(p).includes(PROJECTION_DEGENERATION.FIT_TRANSFORM_MISMATCH));

  const same = pca(12, { fitData: "cohort-A", transformData: "cohort-A" });
  assert.equal(same.fitTransformMismatch, false);
  assert.equal(representationIntegrity(same, fullyDisclosed).verdict, INTEGRITY.PASS);
});

test("an undisclosed imputation is PCS's failure and not the source's gap", () => {
  const i = representationIntegrity(P123(9), {
    ...fullyDisclosed, imputationPerformed: true, imputationDisclosed: false,
  });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.equal(i.sourceAtFault, false);

  const j = representationIntegrity(P123(9), {
    ...fullyDisclosed, imputationPerformed: true, imputationDisclosed: true,
  });
  assert.equal(j.verdict, INTEGRITY.PASS);
});

test("integrity does not apply before anything has been represented", () => {
  const refused = projection({ sourceDimension: 4 });
  const i = representationIntegrity(refused, fullyDisclosed);
  assert.equal(i.verdict, INTEGRITY.NOT_APPLICABLE);
});

// ---------------------------------------------------------------------------
// 10 · Stochastic and scale degenerations
// ---------------------------------------------------------------------------

test("a stochastic method is unstable by nature and a subset projection is not", () => {
  const umap = projection({
    sourceDimension: 30, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.UMAP, preprocessing: "z-score", seed: 3,
    parameters: { hyperparameters: {}, hiddenStructure: "local" },
  });
  assert.ok(degenerationOf(umap).includes(PROJECTION_DEGENERATION.STOCHASTIC_INSTABILITY));
  assert.ok(!degenerationOf(P123(9)).includes(PROJECTION_DEGENERATION.STOCHASTIC_INSTABILITY));
});

test("preprocessing is not cosmetic when the method is steered by coordinate scale", () => {
  const unscaled = pca(9, { preprocessing: null });
  assert.ok(degenerationOf(unscaled).includes(PROJECTION_DEGENERATION.SCALE_DOMINATED));

  const scaled = pca(9);
  assert.ok(!degenerationOf(scaled).includes(PROJECTION_DEGENERATION.SCALE_DOMINATED));
});

test("a recorded condition number can raise instability, and its absence cannot", () => {
  const p = P123(9);
  assert.ok(degenerationOf(p, null, { conditionNumber: 1e9 })
    .includes(PROJECTION_DEGENERATION.NUMERICAL_INSTABILITY));
  assert.ok(!degenerationOf(p, null, { conditionNumber: null })
    .includes(PROJECTION_DEGENERATION.NUMERICAL_INSTABILITY));
});

// ---------------------------------------------------------------------------
// 11 · Roadmap boundaries and the gates
// ---------------------------------------------------------------------------

test("slice and animation are the roadmap's division of labour, not a defect", () => {
  for (const r of ROADMAP_BOUNDARY_REASONS) {
    assert.equal(isRoadmapBoundary(r), true);
    assert.throws(() => attributionOf(r), /roadmap boundary/);
  }
  assert.equal(isRoadmapBoundary(PROJECTION_REASON.METHOD_NOT_IMPLEMENTED), false);
  assert.equal(attributionOf(PROJECTION_REASON.METHOD_NOT_IMPLEMENTED), "DICTIONARY_LIMIT");
});

test("the five gates are unchanged and an identity refusal takes the geometry", () => {
  const noDimension = projection({ sourceDimension: null, provenance: PROJECTION_PROVENANCE.PCS_SELECTED });
  const t = admissionTrace(noDimension);
  assert.equal(t.stoppedAt, ADMISSION_GATE.IDENTITY);
  assert.equal(t.level, REFUSAL_LEVEL.IDENTITY);
  assert.equal(t.recordAdmitted, false);
  assert.equal(t.passedCount, 0);
  assert.equal(t.steps.length, 5);
  assert.equal(t.steps.filter((s) => s.stoppedHere).length, 1);
});

test("a data-derived projection passes the derived-operation gate and a display choice does not need it", () => {
  const t = admissionTrace(pca(9));
  assert.equal(t.stoppedAt, null);
  assert.equal(t.steps.at(-1).passed, true);

  const u = admissionTrace(P123(9));
  assert.equal(u.stoppedAt, null);
  assert.equal(u.steps.at(-1).passed, false, "no derived operation was needed");
});

test("every reason is either classified, a roadmap boundary, or on the other axis", () => {
  for (const r of Object.values(PROJECTION_REASON)) {
    if (isRoadmapBoundary(r)) {
      assert.throws(() => attributionOf(r));
      continue;
    }
    const a = attributionOf(r);
    assert.ok(ATTRIBUTION_CLASSES.includes(a), `${r} → ${a}`);
  }
});

// ---------------------------------------------------------------------------
// 12 · The small pieces the rest stands on
// ---------------------------------------------------------------------------

test("rank is computed, not assumed", () => {
  assert.equal(matrixRank([[1, 0], [0, 1]]), 2);
  assert.equal(matrixRank([[1, 2], [2, 4]]), 1);
  assert.equal(matrixRank([[0, 0], [0, 0]]), 0);
  assert.equal(matrixRank([[1, 0, 0], [0, 1, 0], [1, 1, 0]]), 2);
  assert.equal(matrixRank([[1, 0], [0]]), null, "ragged is not a matrix");
});

test("a coordinate subset becomes a matrix so it is not a special case downstream", () => {
  assert.deepEqual(subsetMatrix(4, [0, 2]), [[1, 0, 0, 0], [0, 0, 1, 0]]);
  assert.equal(subsetMatrix(4, [0, 9]), null);
  assert.equal(subsetMatrix(0, [0]), null);
});

test("the spec declares what it is not, including the thing it must not become", () => {
  assert.ok(PROJECTION_SPEC.is_not.includes("a machine for drawing any high-dimensional data beautifully"));
  assert.ok(PROJECTION_SPEC.is_not.includes("an embedding"));
  assert.ok(PROJECTION_SPEC.is_not.includes("a lossless reduction"));
  for (const d of ["injectivity", "invertibility", "losslessness", "cluster_preservation",
    "canonical_choice", "source_geometry", "irrelevance_of_hidden_dimensions"]) {
    assert.ok(PROJECTION_SPEC.does_not_imply.includes(d), d);
  }
  assert.equal(PROJECTION_SPEC.version, "1.0-FROZEN");
  assert.equal(PROJECTION_SPEC.frozen_on, "2026-10-06", "frozen_on points at the walk that earned it");
});

// ---------------------------------------------------------------------------
// 13 · Whose fault a missing matrix is — the pair the tests forced out
// ---------------------------------------------------------------------------

test("a declared linear map without its matrix is incompletely defined", () => {
  // The source (or PCS) says *this is the projection* and does not give it.
  // The definition is short, so the projection is refused on the source axis.
  const p = projection({
    sourceDimension: 5,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
  });
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_REFUSED);
  assert.equal(p.reason, PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE);
  assert.equal(attributionOf(p.reason), "SOURCE_INCOMPLETE");
});

test("a computed linear map without its matrix stands, and fails on the second axis", () => {
  // PCA has a kernel whether or not PCS wrote the loadings down. Nothing is
  // missing from the claim — PCS simply did not record what it computed, so
  // the projection is not refused and the integrity axis carries it.
  const p = projection({
    sourceDimension: 9,
    provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.PCA,
    preprocessing: "centred, unit variance",
    parameters: { components: [1, 2, 3], hiddenStructure: "variance beyond PC3" },
  });
  assert.equal(p.status, PROJECTION_STATUS.PROJECTION_VALID);
  assert.equal(p.matrixRecorded, false);
  // Not rounded up to "nonlinear" and not rounded down to a comfortable
  // number: the rank exists and is not recorded.
  assert.equal(p.loss.lossCharacterisation, "RANK_NOT_RECORDED");
  assert.equal(p.loss.kernelDimension, null);
  assert.equal(p.loss.disclosed, false);

  const i = representationIntegrity(p, { provenanceShown: true, lossShown: true });
  assert.equal(i.verdict, INTEGRITY.FAIL);
  assert.ok(i.reasons.includes(INTEGRITY_REASON.PARAMETERS_MISSING));
  assert.ok(i.reasons.includes(INTEGRITY_REASON.LOSS_NOT_DISCLOSED));
  assert.equal(i.sourceAtFault, false);

  // And with the loadings recorded, the kernel is a number again.
  const recorded = pca(9);
  assert.equal(recorded.matrixRecorded, true);
  assert.equal(recorded.loss.lossCharacterisation, "RANK_AND_KERNEL");
  assert.equal(recorded.loss.kernelDimension, 9 - recorded.loss.rank);
  assert.equal(representationIntegrity(recorded, { provenanceShown: true, lossShown: true }).verdict, INTEGRITY.PASS);
});
