/**
 * Entry 22 — nD → 3D Projection.
 *
 * Built from primitive-nd-projection-text-spec.md and nothing else. No
 * schematic existed when this was written; the picture is asked for
 * afterwards so the two readings can disagree on their own evidence.
 *
 * Entry 21 wrote NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY. This is
 * where the admission lives, and the first thing it has to say is what the
 * open door does not grant:
 *
 *     PROJECTION ADMISSION ≠ PROJECTION TRUTH
 *     22: PROJECTION ADMITTED → 3D REPRESENTATION MAY EXIST
 *
 * *May.* Not rank 3, not the absence of collisions, not preserved distance,
 * not preserved clusters, not an inverse — and never three drawn dimensions
 * standing in for the source's geometry.
 *
 * This is the first entry where PCS is allowed to throw information away on
 * purpose. So the discarded part is not a footnote: what was discarded, who
 * decided to discard it, by what method, and what the remaining picture can
 * still say are all part of the representation.
 *
 * And it is the first entry with two axes instead of one:
 *
 *     SOURCE ATTRIBUTION ⊥ PCS REPRESENTATION INTEGRITY
 *
 * The five attribution classes answer *why could this source's object not be
 * built or represented*. They cannot answer *PCS made a representation — did
 * it describe itself honestly*. That second question gets its own axis rather
 * than a sixth class, and the five classes do not move.
 *
 * Draft v0.1 — nothing here is frozen until Alvin says so in his own words.
 */

import {
  PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL };

export const PROJECTION_SPEC = Object.freeze({
  id: "ND_PROJECTION",
  ordinal: 22,
  stage: "ND_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-06",
  identity: "N_TO_THREE_DIMENSIONAL_PROJECTION_RELATION",
  definition: "the relation a source declared or PCS chose for showing n dimensions in three — kept apart from the geometry it produces",
  invariant: "admission is not truth · the discarded part is part of the representation · attribution and integrity are orthogonal",
  supports: Object.freeze([
    "source_declared_projection_as_a_relation",
    "pcs_selected_display_projection_labelled_as_pcs",
    "data_derived_projection_as_transform_plus_representation",
    "loss_as_a_first_class_record_rather_than_a_list",
    "high_warning_methods_with_their_unwarranted_claims_named",
    "preimage_multiplicity_under_interaction",
    "selection_space_without_enumeration",
    "representation_integrity_as_a_second_axis",
  ]),
  does_not_imply: Object.freeze([
    "injectivity", "invertibility", "losslessness", "source_metric",
    "distance_preservation", "angle_preservation", "topology_preservation",
    "neighbourhood_preservation", "density_preservation",
    "cluster_preservation", "orientation_preservation",
    "volume_preservation", "causality_preservation",
    "axis_semantics", "axis_physicality", "canonical_choice",
    "unique_inverse", "source_geometry", "source_clustering",
    "source_dimension_three", "irrelevance_of_hidden_dimensions",
  ]),
  is_not: Object.freeze([
    "nD Coordinates / Basis", "Slice", "a lossless reduction", "an embedding",
    "a machine for drawing any high-dimensional data beautifully",
  ]),
});

export const PROJECTION_STATUS = Object.freeze({
  PROJECTION_VALID: "PROJECTION_VALID",
  PROJECTION_REFUSED: "PROJECTION_REFUSED",
});

/**
 * Who the projection belongs to. Never merged, and the middle one is
 * permanent: a display choice does not become the source's by being used.
 */
export const PROJECTION_PROVENANCE = Object.freeze({
  SOURCE_DECLARED: "SOURCE_DECLARED",
  PCS_SELECTED: "PCS_SELECTED",
  PCS_DERIVED: "PCS_DERIVED",
});

export const PROJECTION_METHOD = Object.freeze({
  COORDINATE_SUBSET: "COORDINATE_SUBSET",
  LINEAR_MAP: "LINEAR_MAP",
  PCA: "PCA",
  MDS: "MDS",
  TSNE: "TSNE",
  UMAP: "UMAP",
  AUTOENCODER: "AUTOENCODER",
});

/**
 * What may be said about a geometric quantity read off the picture.
 *
 * There is no WARRANTED by default. A projection discards directions, so
 * screen distance is display geometry until an explicit distortion guarantee
 * says otherwise — and then only within that guarantee's bound.
 */
export const WARRANT = Object.freeze({
  BOUNDED: "BOUNDED",
  NOT_WARRANTED: "NOT_WARRANTED",
});

const METHOD_TRAITS = Object.freeze({
  COORDINATE_SUBSET: { linear: true, dataDerived: false, stochastic: false, requires: Object.freeze(["selection"]) },
  LINEAR_MAP: { linear: true, dataDerived: false, stochastic: false, requires: Object.freeze(["matrix"]) },
  PCA: { linear: true, dataDerived: true, stochastic: false, requires: Object.freeze(["preprocessing", "components", "loadings"]) },
  MDS: { linear: false, dataDerived: true, stochastic: true, requires: Object.freeze(["dissimilarity", "variant", "stress"]) },
  TSNE: { linear: false, dataDerived: true, stochastic: true, requires: Object.freeze(["preprocessing", "hyperparameters", "seed"]) },
  UMAP: { linear: false, dataDerived: true, stochastic: true, requires: Object.freeze(["preprocessing", "hyperparameters", "seed"]) },
  AUTOENCODER: { linear: false, dataDerived: true, stochastic: true, requires: Object.freeze(["modelIdentity", "trainingProvenance", "architecture", "objective", "preprocessing", "latentDimension", "checkpoint"]) },
});

export function methodTraits(method) {
  const t = METHOD_TRAITS[method];
  return t ? Object.freeze({ method, ...t }) : null;
}

/**
 * The quantities people read off a scatter plot whether or not they were
 * invited to. Naming them is the point: an unnamed claim cannot be refused.
 */
export const GEOMETRIC_CLAIM = Object.freeze({
  GLOBAL_DISTANCE: "GLOBAL_DISTANCE",
  LOCAL_DISTANCE: "LOCAL_DISTANCE",
  CLUSTER_SIZE: "CLUSTER_SIZE",
  INTER_CLUSTER_SPACING: "INTER_CLUSTER_SPACING",
  CLUSTER_MEMBERSHIP: "CLUSTER_MEMBERSHIP",
  DENSITY: "DENSITY",
  ANGLE: "ANGLE",
  ORIENTATION: "ORIENTATION",
  VOLUME: "VOLUME",
  TOPOLOGY: "TOPOLOGY",
  SOURCE_IDENTITY: "SOURCE_IDENTITY",
  INVERTIBILITY: "INVERTIBILITY",
});

export const PROJECTION_REASON = Object.freeze({
  PROJECTION_NOT_CLAIMED: "PROJECTION_NOT_CLAIMED",
  PROJECTION_METHOD_NOT_STATED: "PROJECTION_METHOD_NOT_STATED",
  PROJECTION_MATRIX_INCOMPLETE: "PROJECTION_MATRIX_INCOMPLETE",
  PROJECTION_DEFINITIONS_INCOMPATIBLE: "PROJECTION_DEFINITIONS_INCOMPATIBLE",
  SELECTION_OUTSIDE_DIMENSION: "SELECTION_OUTSIDE_DIMENSION",
  SOURCE_DIMENSION_NOT_ESTABLISHED: "SOURCE_DIMENSION_NOT_ESTABLISHED",
  DISTORTION_BOUND_NOT_STATED: "DISTORTION_BOUND_NOT_STATED",
  CLUSTERING_NOT_CLAIMED_BY_ANYONE: "CLUSTERING_NOT_CLAIMED_BY_ANYONE",
  METHOD_NOT_IMPLEMENTED: "METHOD_NOT_IMPLEMENTED",
  SLICE_NOT_THIS_ENTRY: "SLICE_NOT_THIS_ENTRY",
  ANIMATION_NOT_THIS_ENTRY: "ANIMATION_NOT_THIS_ENTRY",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "ND_PROJECTION", status: PROJECTION_STATUS.PROJECTION_REFUSED, reason, detail, ...extra,
});
const ok = (fields) => Object.freeze({
  kind: "ND_PROJECTION", status: PROJECTION_STATUS.PROJECTION_VALID, reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// Admission — the door, and the list of things it is not
// ---------------------------------------------------------------------------

/**
 * Whether a 3D representation may exist at all, and nothing more than that.
 *
 *     21: NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
 *     22: PROJECTION ADMITTED     → 3D REPRESENTATION MAY EXIST
 *
 * A source declaring its projection says *this is the projection we used*. It
 * does not say *this projection loses nothing*, so admission grants exactly
 * one thing and withholds a long list.
 */
export function projectionAdmission({ sourceDeclares = false, pcsSelects = false, pcsDerives = false } = {}) {
  const admitted = Boolean(sourceDeclares || pcsSelects || pcsDerives);
  const provenance = sourceDeclares ? PROJECTION_PROVENANCE.SOURCE_DECLARED
    : pcsDerives ? PROJECTION_PROVENANCE.PCS_DERIVED
      : pcsSelects ? PROJECTION_PROVENANCE.PCS_SELECTED : null;
  return Object.freeze({
    kind: "PROJECTION_ADMISSION",
    admitted,
    provenance,
    // The one thing admission grants.
    grants: Object.freeze(admitted ? ["A_3D_REPRESENTATION_MAY_EXIST"] : []),
    // Everything a reader might assume it granted.
    doesNotGrant: Object.freeze([
      "RANK_THREE", "ABSENCE_OF_COLLISIONS", "DISTANCE_PRESERVATION",
      "CLUSTER_PRESERVATION", "AN_INVERSE", "SOURCE_GEOMETRY",
    ]),
    admissionIsNotTruth: true,
  });
}

// ---------------------------------------------------------------------------
// Linear algebra, only as much as the loss record needs
// ---------------------------------------------------------------------------

function isRectangular(m) {
  return Array.isArray(m) && m.length > 0 && m.every(
    (row) => Array.isArray(row) && row.length === m[0].length
      && row.every((v) => Number.isFinite(v)),
  );
}

/** Rank by elimination. The loss record stands on this number, so it is exact. */
export function matrixRank(matrix, tolerance = 1e-10) {
  if (!isRectangular(matrix)) return null;
  const a = matrix.map((row) => row.slice());
  const rows = a.length;
  const cols = a[0].length;
  let rank = 0;
  for (let col = 0; col < cols && rank < rows; col += 1) {
    let pivot = rank;
    for (let r = rank + 1; r < rows; r += 1) {
      if (Math.abs(a[r][col]) > Math.abs(a[pivot][col])) pivot = r;
    }
    if (Math.abs(a[pivot][col]) <= tolerance) continue;
    [a[rank], a[pivot]] = [a[pivot], a[rank]];
    for (let r = rank + 1; r < rows; r += 1) {
      const f = a[r][col] / a[rank][col];
      for (let c = col; c < cols; c += 1) a[r][c] -= f * a[rank][c];
    }
    rank += 1;
  }
  return rank;
}

/**
 * The matrix of a coordinate-subset projection, built so that
 * COORDINATE_SUBSET is not a special case everywhere downstream.
 */
export function subsetMatrix(n, selection) {
  if (!Number.isInteger(n) || n < 1) return null;
  if (!Array.isArray(selection) || selection.length === 0) return null;
  if (!selection.every((i) => Number.isInteger(i) && i >= 0 && i < n)) return null;
  return selection.map((i) => Array.from({ length: n }, (_, j) => (j === i ? 1 : 0)));
}

// ---------------------------------------------------------------------------
// The loss record — the answer to the n−3 coordinates I could not list
// ---------------------------------------------------------------------------

/**
 * Entry 17 wrote the one hidden coordinate into the readout. That does not
 * scale: n−3 values cannot be listed, and would not be read if they were.
 *
 * So loss stops being a footnote and becomes an object. For a linear P it
 * answers the only question a reader actually needs, in one line:
 *
 *     rank P = r ≤ 3        dim ker P = n − r
 *
 * dim ker P is the number of independent directions that are *completely
 * invisible in this picture*. A list of q₄ … qₙ never says that.
 *
 * For a nonlinear method the kernel is not defined, and the record says so
 * rather than reporting a reassuring number. Undisclosed loss is an integrity
 * failure either way — see representationIntegrity.
 */
export function projectionLossRecord({
  sourceDimension = null, displaySlots = 3, matrix = null, linear = true,
  hiddenStructure = null, matrixRecorded = true,
} = {}) {
  if (!Number.isInteger(sourceDimension) || sourceDimension < 1) {
    return refuse(PROJECTION_REASON.SOURCE_DIMENSION_NOT_ESTABLISHED,
      "loss cannot be stated without an established source dimension; entry 21 holds that record",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  // A rank that exists and was never written down is not a rank that cannot
  // exist. PCA has a kernel; a PCA whose loadings PCS did not record simply
  // cannot say how big it is, and the record must not round that up to
  // "nonlinear" or down to a comfortable number.
  if (linear && !matrixRecorded) {
    return ok({
      kind: "PROJECTION_LOSS_RECORD",
      sourceDimension, displaySlots,
      rank: null, imageDimension: null, kernelDimension: null,
      exact: false,
      lossCharacterisation: "RANK_NOT_RECORDED",
      hiddenStructure,
      disclosed: false,
      note: "this projection has a kernel and PCS did not record the matrix that would give its dimension",
    });
  }
  if (!linear) {
    return ok({
      kind: "PROJECTION_LOSS_RECORD",
      sourceDimension, displaySlots,
      rank: null, imageDimension: null, kernelDimension: null,
      exact: false,
      lossCharacterisation: "NOT_EXPRESSIBLE_AS_RANK",
      hiddenStructure,
      // Not expressible as a rank is not the same as not disclosed.
      disclosed: Boolean(hiddenStructure),
      note: "a nonlinear map has no kernel to count; the loss is disclosed in words or it is not disclosed",
    });
  }
  const rank = matrix ? matrixRank(matrix) : null;
  if (rank === null) {
    return refuse(PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE,
      "a linear loss record is computed from the matrix, and this matrix is absent or ragged",
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
  }
  return ok({
    kind: "PROJECTION_LOSS_RECORD",
    sourceDimension, displaySlots,
    rank,
    // TARGET DIMENSION ≠ IMAGE DIMENSION. Three slots, and the image may be
    // a plane, a line or a point.
    imageDimension: rank,
    kernelDimension: sourceDimension - rank,
    hiddenDirections: sourceDimension - rank,
    exact: true,
    lossCharacterisation: "RANK_AND_KERNEL",
    hiddenStructure,
    disclosed: true,
    rankDeficient: rank < Math.min(displaySlots, sourceDimension),
    totalCollapse: rank === 0,
    note: `${sourceDimension - rank} independent direction(s) are completely invisible in this picture`,
  });
}

// ---------------------------------------------------------------------------
// The selection space — C(n,3) without a list
// ---------------------------------------------------------------------------

function choose3(n) {
  if (!Number.isInteger(n) || n < 3) return 0;
  return (n * (n - 1) * (n - 2)) / 6;
}

/**
 * Do not enumerate the choices. A long list is unread, and the entry that is
 * selected starts to look recommended. Record the space instead.
 *
 *     CURRENT SELECTION ≠ PREFERRED SELECTION
 */
export function selectionSpace({
  sourceDimension = null, selection = null, displaySlots = 3,
  provenance = null, rule = null, coordinateNames = null,
} = {}) {
  if (!Number.isInteger(sourceDimension) || sourceDimension < 1) {
    return refuse(PROJECTION_REASON.SOURCE_DIMENSION_NOT_ESTABLISHED,
      "the eligible coordinates are not known without an established dimension",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (selection && !selection.every((i) => Number.isInteger(i) && i >= 0 && i < sourceDimension)) {
    return refuse(PROJECTION_REASON.SELECTION_OUTSIDE_DIMENSION,
      "the selection names a coordinate the established dimension does not have",
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
  }
  const names = coordinateNames
    || Array.from({ length: sourceDimension }, (_, i) => `q${i + 1}`);
  const neutralLooking = Boolean(selection)
    && selection.length === displaySlots
    && selection.every((v, i) => v === i);
  return ok({
    kind: "PROJECTION_SELECTION_SPACE",
    family: "coordinate-subset projection",
    eligibleCoordinates: Object.freeze(names),
    displaySlots,
    currentSelection: selection ? Object.freeze([...selection]) : null,
    currentNames: selection ? Object.freeze(selection.map((i) => names[i])) : null,
    selectionProvenance: provenance,
    selectionRule: rule,
    // The space is recorded, not walked.
    combinationCount: choose3(sourceDimension),
    enumerated: false,
    preferredSelection: null,
    currentIsNotPreferred: true,
    // "The first three" has no mathematical priority unless a source gives it
    // one, and a rule that always picks the same way is still not canonical.
    neutralLooking,
    neutralLookingChoiceIsStillAChoice: neutralLooking || null,
    deterministicIsNotCanonical: Boolean(rule) || null,
  });
}

// ---------------------------------------------------------------------------
// The projection itself
// ---------------------------------------------------------------------------

/**
 * A projection relation, with its provenance, method and parameters — which
 * are part of its identity and not metadata hung off the side.
 *
 * What the Truth layer may hold is the source's projection *relation*. It
 * never holds the projected geometry promoted to source geometry:
 *
 *     P(X) ≠ X   regardless of who declared P
 */
export function projection({
  sourceDimension = null, displaySlots = 3,
  provenance = null, method = null,
  matrix = null, selection = null,
  parameters = null, distortionBound = null,
  fitData = null, transformData = null, preprocessing = null, seed = null,
  declaredBy = null, conflictingDefinitions = null,
} = {}) {
  if (!Number.isInteger(sourceDimension) || sourceDimension < 1) {
    return refuse(PROJECTION_REASON.SOURCE_DIMENSION_NOT_ESTABLISHED,
      "a projection out of n dimensions needs an established n; entry 21 holds that record",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (!provenance || !Object.hasOwn(PROJECTION_PROVENANCE, provenance)) {
    return refuse(PROJECTION_REASON.PROJECTION_NOT_CLAIMED,
      "nobody has claimed a projection: the source declares none and PCS has selected none",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (Array.isArray(conflictingDefinitions) && conflictingDefinitions.length > 1) {
    return refuse(PROJECTION_REASON.PROJECTION_DEFINITIONS_INCOMPATIBLE,
      "the source gives two projection definitions that cannot both hold",
      {
        gate: ADMISSION_GATE.COMPLETENESS,
        level: REFUSAL_LEVEL.OPERATION,
        definitions: Object.freeze([...conflictingDefinitions]),
      });
  }
  if (!method || !Object.hasOwn(PROJECTION_METHOD, method)) {
    // On the source axis this only accuses the source when the source is the
    // one who claimed a projection. A PCS projection with no method stated is
    // not the source's failing — it is an integrity failure, and the other
    // axis says so.
    return refuse(PROJECTION_REASON.PROJECTION_METHOD_NOT_STATED,
      "a projection is claimed and the method that defines it is absent",
      {
        gate: ADMISSION_GATE.COMPLETENESS,
        level: REFUSAL_LEVEL.OPERATION,
        provenance,
        accusesSource: provenance === PROJECTION_PROVENANCE.SOURCE_DECLARED,
      });
  }
  const traits = METHOD_TRAITS[method];
  let P = matrix;
  if (method === PROJECTION_METHOD.COORDINATE_SUBSET) {
    if (!selection || selection.length < 1) {
      return refuse(PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE,
        "a coordinate-subset projection without a selection has no definition",
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
    }
    if (!selection.every((i) => Number.isInteger(i) && i >= 0 && i < sourceDimension)) {
      return refuse(PROJECTION_REASON.SELECTION_OUTSIDE_DIMENSION,
        "the selection names a coordinate the established dimension does not have",
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
    }
    P = subsetMatrix(sourceDimension, selection);
  }
  // A data-derived linear method computes its own matrix, and PCA's matrix
  // is its loadings.
  if (traits.linear && !P && parameters && parameters.loadings) P = parameters.loadings;
  let matrixRecorded = true;
  if (traits.linear) {
    if (!isRectangular(P) || P[0].length !== sourceDimension) {
      // Whose fault the absence is depends on who was supposed to supply it,
      // and that is the orthogonality this entry exists for. A map the source
      // or PCS *declared* is incompletely defined without its matrix, so the
      // projection is refused on the source axis. A map PCS *computed* is
      // fully claimed; PCS merely failed to write down what it computed, so
      // the projection stands and the second axis carries the failure.
      if (!traits.dataDerived) {
        return refuse(PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE,
          "a linear projection out of n dimensions needs a matrix with n columns",
          { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.OPERATION });
      }
      P = null;
      matrixRecorded = false;
    }
  }
  const loss = projectionLossRecord({
    sourceDimension, displaySlots, matrix: traits.linear ? P : null,
    linear: traits.linear, matrixRecorded,
    hiddenStructure: parameters && parameters.hiddenStructure ? parameters.hiddenStructure : null,
  });
  // A data-derived projection is not a display choice; it is a derived
  // transform plus a representation, and the transform needs its own
  // admission. That the transform is derived does not put the source
  // object's identity at risk: PROJECTION REFUSED; SOURCE OBJECT STANDS.
  return ok({
    kind: "ND_PROJECTION",
    sourceDimension, displaySlots,
    provenance, method, traits: Object.freeze({ ...traits }),
    matrix: traits.linear && P ? Object.freeze(P.map((r) => Object.freeze([...r]))) : null,
    matrixRecorded,
    selection: selection ? Object.freeze([...selection]) : null,
    parameters: parameters ? Object.freeze({ ...parameters }) : null,
    distortionBound: distortionBound ? Object.freeze({ ...distortionBound }) : null,
    preprocessing, seed, declaredBy,
    // FIT DATA and TRANSFORM DATA are separate records. Fitted on A and
    // applied to B is not the same provenance as fitted and applied on A.
    fitData, transformData,
    fitTransformMismatch: Boolean(traits.dataDerived && fitData && transformData && fitData !== transformData),
    loss,
    layerProvenance: provenance === PROJECTION_PROVENANCE.SOURCE_DECLARED
      ? PROVENANCE.SOURCE_STATED
      : provenance === PROJECTION_PROVENANCE.PCS_DERIVED
        ? PROVENANCE.PCS_DERIVED
        : PROVENANCE.PCS_REPRESENTATION,
    // PCS_DERIVED carries both: a derived transform and a representation.
    isTransformPlusRepresentation: provenance === PROJECTION_PROVENANCE.PCS_DERIVED,
    requiresDerivedOperationAdmission: traits.dataDerived,
    projectedIsNotSource: true,
    // Display axes are display axes. For a data-derived method they are not
    // even named after coordinates.
    axisLabelling: traits.dataDerived ? "DATA_DERIVED_AXES" : "SELECTED_SOURCE_COORDINATES",
    displayAxisIsNotSourceCoordinate: true,
  });
}

// ---------------------------------------------------------------------------
// What may be said about the picture
// ---------------------------------------------------------------------------

/**
 * Whether a geometric quantity read off the screen may be spoken of as the
 * source's, and the answer is almost always no.
 *
 *     SCREEN DISTANCE IS DISPLAY GEOMETRY
 *
 * An embedding with a known bound (1−ε)d_X ≤ d_Y ≤ (1+ε)d_X lets PCS speak
 * about distance *within that bound* and no further. Nothing else does.
 */
export function claimWarrant(proj, claim) {
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const bounded = Boolean(proj.distortionBound && Number.isFinite(proj.distortionBound.epsilon));
  const distanceClaim = claim === GEOMETRIC_CLAIM.GLOBAL_DISTANCE
    || claim === GEOMETRIC_CLAIM.LOCAL_DISTANCE
    || claim === GEOMETRIC_CLAIM.INTER_CLUSTER_SPACING
    || claim === GEOMETRIC_CLAIM.CLUSTER_SIZE;
  const warrant = bounded && distanceClaim ? WARRANT.BOUNDED : WARRANT.NOT_WARRANTED;
  return Object.freeze({
    kind: "GEOMETRIC_CLAIM_WARRANT",
    claim, warrant,
    epsilon: warrant === WARRANT.BOUNDED ? proj.distortionBound.epsilon : null,
    asSourceClaim: false,
    note: warrant === WARRANT.BOUNDED
      ? "readable as a source quantity only within the stated distortion bound"
      : "display geometry; not a statement about the source",
  });
}

/**
 * The readout a high-warning method has to carry.
 *
 * I proposed refusing t-SNE and UMAP outright. That was too strict and the
 * correction is better than my rule: refusing the representation would cost
 * PCS the ability to show that such an analysis was performed. What must be
 * refused is the inference, not the picture.
 */
export function methodDisclosure(proj) {
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const highWarning = proj.method === PROJECTION_METHOD.TSNE
    || proj.method === PROJECTION_METHOD.UMAP;
  const named = [
    GEOMETRIC_CLAIM.GLOBAL_DISTANCE, GEOMETRIC_CLAIM.CLUSTER_SIZE,
    GEOMETRIC_CLAIM.INTER_CLUSTER_SPACING,
  ];
  return Object.freeze({
    kind: "PROJECTION_METHOD_DISCLOSURE",
    method: proj.method,
    provenance: proj.provenance,
    layers: Object.freeze(proj.traits.dataDerived
      ? [PROVENANCE.PCS_DERIVED, PROVENANCE.PCS_REPRESENTATION]
      : [proj.layerProvenance]),
    highWarning,
    // The analysis is shown. The inference is not drawn.
    representationAdmitted: true,
    unwarranted: Object.freeze(named.map((c) => Object.freeze({
      claim: c, warrant: claimWarrant(proj, c).warrant,
    }))),
    seed: proj.seed,
    preprocessing: proj.preprocessing,
    parameters: proj.parameters,
    // Preprocessing is not cosmetic metadata when the method is steered by
    // coordinate scale.
    preprocessingIsPartOfIdentity: proj.traits.dataDerived,
    visibleStructureIsNotSourceStructure: true,
  });
}

/**
 * Clusters are the dangerous case, because a reader takes them off the plot
 * without being asked to.
 *
 *     VISIBLE CLUSTER ⇏ SOURCE CLUSTER
 *
 * Source-stated labels are the source's. Clustering PCS computed is PCS's.
 * Clustering that is merely how it looks produces no cluster claim at all.
 */
export function clusterClaim({ origin = null, labels = null, method = null } = {}) {
  if (origin === "SOURCE_STATED") {
    return ok({
      kind: "CLUSTER_CLAIM", origin, labels, provenance: PROVENANCE.SOURCE_STATED,
      claimMade: true, asSourceClaim: true,
    });
  }
  if (origin === "PCS_COMPUTED") {
    return ok({
      kind: "CLUSTER_CLAIM", origin, labels, method, provenance: PROVENANCE.PCS_DERIVED,
      claimMade: true, asSourceClaim: false,
    });
  }
  return refuse(PROJECTION_REASON.CLUSTERING_NOT_CLAIMED_BY_ANYONE,
    "the grouping is how the projection looks; neither the source nor PCS has claimed a clustering, so no cluster claim exists",
    {
      gate: ADMISSION_GATE.REPRESENTATION, level: REFUSAL_LEVEL.OPERATION,
      visibleOnly: true, claimMade: false,
    });
}

// ---------------------------------------------------------------------------
// Projecting, and keeping every identity
// ---------------------------------------------------------------------------

function applyMatrix(P, x) {
  return P.map((row) => row.reduce((s, v, j) => s + v * x[j], 0));
}

const keyOf = (pos, dp) => pos.map((v) => v.toFixed(dp)).join("|");

/**
 * Project records and keep every source identity.
 *
 * Duplicate projected points are not deduplicated — inherited from 17 — and
 * the collisions are reported rather than smoothed, because a collision is
 * the loss becoming visible.
 */
export function projectRecords(proj, records, { decimals = 9 } = {}) {
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) {
    return refuse(PROJECTION_REASON.PROJECTION_NOT_CLAIMED,
      "there is no admitted projection to project with",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  if (!proj.matrix) {
    return refuse(PROJECTION_REASON.METHOD_NOT_IMPLEMENTED,
      `${proj.method} is a valid projection this renderer cannot compute; the record stands and the picture does not`,
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION });
  }
  const list = Array.isArray(records) ? records : [];
  const bad = list.find((r) => !Array.isArray(r.coordinates)
    || r.coordinates.length !== proj.sourceDimension
    || !r.coordinates.every((v) => Number.isFinite(v)));
  if (bad) {
    return refuse(PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE,
      `record ${bad.id ?? "(unnamed)"} does not carry ${proj.sourceDimension} finite coordinates; PCS may not impute and then project`,
      {
        gate: ADMISSION_GATE.DATA_PRESENCE, level: REFUSAL_LEVEL.OPERATION,
        imputationWouldBePcsDerived: true,
      });
  }
  const points = list.map((r) => Object.freeze({
    id: r.id,
    source: Object.freeze([...r.coordinates]),
    position: Object.freeze(applyMatrix(proj.matrix, r.coordinates)),
  }));
  const buckets = new Map();
  for (const p of points) {
    const k = keyOf(p.position, decimals);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(p);
  }
  const collisions = [...buckets.values()].filter((g) => g.length > 1)
    .map((g) => Object.freeze({
      position: g[0].position,
      ids: Object.freeze(g.map((p) => p.id)),
      multiplicity: g.length,
      // P(xᵢ) = P(xⱼ) does not make xᵢ and xⱼ equal.
      sourcesDistinct: !g.every((p) => p.source.every((v, i) => v === g[0].source[i])),
    }));
  const allOnOnePoint = points.length > 1 && buckets.size === 1;
  return ok({
    kind: "PROJECTED_SET",
    projection: proj,
    points: Object.freeze(points),
    count: points.length,
    distinctPositions: buckets.size,
    collisions: Object.freeze(collisions),
    deduplicated: false,
    everyIdentityKept: true,
    totalCollapse: allOnOnePoint,
    // No collisions among finitely many samples is not losslessness.
    sampleInjective: collisions.length === 0,
  });
}

/**
 * The claim the absence of collisions does and does not license.
 *
 *     SAMPLE INJECTIVITY ≠ GLOBAL INJECTIVITY
 */
export function injectivityClaim(projected) {
  if (!projected || projected.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const sample = projected.sampleInjective;
  const kernel = projected.projection.loss.kernelDimension;
  return Object.freeze({
    kind: "INJECTIVITY_CLAIM",
    sampleInjective: sample,
    observedCount: projected.count,
    claim: sample ? "INJECTIVE_ON_THE_OBSERVED_SAMPLE_SET" : "COLLISIONS_PRESENT",
    globalInjective: null,
    globallyInjectiveClaimed: false,
    warrantsInvertibility: false,
    // When the kernel is known and nontrivial, global injectivity is not
    // merely unclaimed — it is impossible, and the record can say so.
    globallyInjectiveImpossible: Number.isInteger(kernel) ? kernel > 0 : null,
    note: "no collisions among the observed samples; nothing follows about unobserved ones",
  });
}

/**
 * Clicking a projected location is an epistemic claim, so 22 governs it.
 *
 *     P(x) = y ⇏ P⁻¹(y) = {x}
 *     PROJECTED POINT ≠ UNIQUE SOURCE IDENTITY
 *
 * This returns the preimages represented there. It never picks one, and a
 * tolerance buys *close in this projection* and nothing about source space.
 */
export function preimagesAt(projected, position, { tolerance = 0, decimals = 9 } = {}) {
  if (!projected || projected.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const pos = Array.isArray(position) ? position : [];
  const exact = projected.points.filter((p) => keyOf(p.position, decimals) === keyOf(pos, decimals));
  const within = tolerance > 0
    ? projected.points.filter((p) => Math.hypot(...p.position.map((v, i) => v - (pos[i] ?? 0))) <= tolerance)
    : exact;
  const hits = within;
  return Object.freeze({
    kind: "PREIMAGE_SET",
    position: Object.freeze([...pos]),
    tolerance,
    preimages: Object.freeze(hits.map((p) => Object.freeze({ id: p.id, source: p.source }))),
    multiplicity: hits.length,
    ambiguous: hits.length > 1,
    // The thing a UI must not do.
    selectedOne: null,
    picksOne: false,
    proximityIsDisplayOnly: tolerance > 0,
    proximityNote: tolerance > 0 ? "CLOSE IN THIS PROJECTION" : null,
    note: hits.length > 1
      ? "several source records share this position; the answer is the set, not one of them"
      : null,
  });
}

/**
 * Near-collision: the case that needs the most discipline because it raises
 * no alarm. Two records arbitrarily close on screen and far apart in source
 * space produce one permitted sentence and one forbidden one.
 */
export function proximityReading(projected, idA, idB) {
  if (!projected || projected.status !== PROJECTION_STATUS.PROJECTION_VALID) return null;
  const a = projected.points.find((p) => p.id === idA);
  const b = projected.points.find((p) => p.id === idB);
  if (!a || !b) return null;
  const screen = Math.hypot(...a.position.map((v, i) => v - b.position[i]));
  const proj = projected.projection;
  const warrant = claimWarrant(proj, GEOMETRIC_CLAIM.LOCAL_DISTANCE);
  return Object.freeze({
    kind: "PROXIMITY_READING",
    ids: Object.freeze([idA, idB]),
    screenDistance: screen,
    permitted: "CLOSE_IN_THIS_PROJECTION",
    forbidden: "CLOSE_IN_SOURCE_SPACE",
    warrant: warrant.warrant,
    epsilon: warrant.epsilon,
    sourceProximityClaimed: false,
    // Both directions. Separation on screen says as little as proximity does.
    projectedProximityImpliesSourceProximity: false,
    projectedSeparationImpliesSourceSeparation: false,
  });
}

/**
 * Two projections of the same data that disagree. The question is not which
 * one is true — both may be legitimate lossy representations. It is which
 * source relations survive which projection.
 */
export function compareProjections(leftProjected, rightProjected) {
  const valid = (p) => p && p.status === PROJECTION_STATUS.PROJECTION_VALID;
  if (!valid(leftProjected) || !valid(rightProjected)) return null;
  const pairs = (set) => {
    const m = new Map();
    for (const c of set.collisions) for (const id of c.ids) m.set(id, c.position);
    return m;
  };
  const l = pairs(leftProjected);
  const r = pairs(rightProjected);
  const mergedInOneOnly = [...new Set([...l.keys(), ...r.keys()])]
    .filter((id) => l.has(id) !== r.has(id));
  return Object.freeze({
    kind: "PROJECTION_COMPARISON",
    whichIsTrue: null,
    bothMayBeLegitimate: true,
    question: "WHICH_SOURCE_RELATIONS_SURVIVE_WHICH_PROJECTION",
    distinctPositions: Object.freeze([leftProjected.distinctPositions, rightProjected.distinctPositions]),
    survivingDistinctness: Object.freeze({
      left: leftProjected.sampleInjective,
      right: rightProjected.sampleInjective,
    }),
    identitiesMergedInOneOnly: Object.freeze(mergedInOneOnly),
    kernelDimensions: Object.freeze([
      leftProjected.projection.loss.kernelDimension,
      rightProjected.projection.loss.kernelDimension,
    ]),
  });
}

// ---------------------------------------------------------------------------
// The second axis
// ---------------------------------------------------------------------------

export const INTEGRITY = Object.freeze({
  PASS: "PASS",
  FAIL: "FAIL",
  NOT_APPLICABLE: "NOT_APPLICABLE",
});

/**
 * Why PCS's own representation is dishonest. These are not attribution
 * classes and they are not a sixth class: they answer a different question,
 * and asking attributionOf for one of them throws.
 */
export const INTEGRITY_REASON = Object.freeze({
  PROVENANCE_MISSING: "PROVENANCE_MISSING",
  METHOD_MISSING: "METHOD_MISSING",
  PARAMETERS_MISSING: "PARAMETERS_MISSING",
  LOSS_NOT_DISCLOSED: "LOSS_NOT_DISCLOSED",
  UNSUPPORTED_GEOMETRIC_CLAIM: "UNSUPPORTED_GEOMETRIC_CLAIM",
  SOURCE_GEOMETRY_MISREPRESENTED: "SOURCE_GEOMETRY_MISREPRESENTED",
  AMBIGUOUS_INVERSE: "AMBIGUOUS_INVERSE",
});

export const INTEGRITY_REASONS = Object.freeze(Object.values(INTEGRITY_REASON));

/**
 * Did PCS describe its own representation honestly?
 *
 *     SOURCE ATTRIBUTION ⊥ PCS REPRESENTATION INTEGRITY
 *
 * A source that never mentioned a projection is SOURCE_SILENT and that is not
 * a fault. PCS choosing one is legitimate. PCS not saying it chose is the
 * fault, and the two statements coexist without contradiction:
 *
 *     SOURCE_SILENT + PCS_REPRESENTATION   is legal
 *     UNDISCLOSED PCS REPRESENTATION       is an integrity failure
 */
export function representationIntegrity(proj, {
  provenanceShown = null, presentedAs = null, lossShown = null,
  claimsMade = null, axesLabelledAsSourceCoordinates = false,
  interactionResolvesToOne = false, imputationPerformed = false,
  imputationDisclosed = false,
} = {}) {
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) {
    return Object.freeze({
      kind: "REPRESENTATION_INTEGRITY",
      verdict: INTEGRITY.NOT_APPLICABLE,
      reasons: Object.freeze([]),
      note: "nothing has been represented yet, so there is nothing to have described honestly",
    });
  }
  const reasons = [];
  const details = [];
  const add = (reason, detail) => { reasons.push(reason); details.push(Object.freeze({ reason, detail })); };

  if (provenanceShown !== true) {
    add(INTEGRITY_REASON.PROVENANCE_MISSING,
      "the representation does not say whose projection it is");
  }
  if (proj.fitTransformMismatch) {
    add(INTEGRITY_REASON.PROVENANCE_MISSING,
      "fitted on one dataset and applied to another, which is not the same provenance");
  }
  if (imputationPerformed && !imputationDisclosed) {
    add(INTEGRITY_REASON.PROVENANCE_MISSING,
      "PCS imputed missing values and then projected without saying so");
  }
  if (!proj.method) {
    add(INTEGRITY_REASON.METHOD_MISSING, "no method is disclosed");
  }
  const missingParams = (proj.traits.requires || []).filter((k) => {
    if (k === "selection") return !proj.selection;
    if (k === "matrix" || k === "loadings") return !proj.matrix;
    if (k === "preprocessing") return proj.preprocessing == null;
    if (k === "seed") return proj.seed == null;
    return !(proj.parameters && proj.parameters[k] != null);
  });
  if (missingParams.length > 0) {
    add(INTEGRITY_REASON.PARAMETERS_MISSING,
      `the method cannot be reproduced without ${missingParams.join(", ")}`);
  }
  if (lossShown !== true || proj.loss.disclosed !== true) {
    add(INTEGRITY_REASON.LOSS_NOT_DISCLOSED,
      "the picture does not say what it discarded");
  }
  for (const c of claimsMade || []) {
    const w = claimWarrant(proj, c);
    if (!w || w.warrant === WARRANT.NOT_WARRANTED) {
      add(INTEGRITY_REASON.UNSUPPORTED_GEOMETRIC_CLAIM,
        `${c} is read as a source quantity and this projection does not warrant it`);
    }
  }
  if (presentedAs === PROJECTION_PROVENANCE.SOURCE_DECLARED
    && proj.provenance !== PROJECTION_PROVENANCE.SOURCE_DECLARED) {
    add(INTEGRITY_REASON.SOURCE_GEOMETRY_MISREPRESENTED,
      "a PCS projection is presented as the source's");
  }
  if (axesLabelledAsSourceCoordinates && proj.traits.dataDerived) {
    add(INTEGRITY_REASON.SOURCE_GEOMETRY_MISREPRESENTED,
      "data-derived axes are labelled as source coordinates");
  }
  if (interactionResolvesToOne) {
    add(INTEGRITY_REASON.AMBIGUOUS_INVERSE,
      "a click at a shared position returns one record as though the inverse were unique");
  }
  const unique = [...new Set(reasons)];
  return Object.freeze({
    kind: "REPRESENTATION_INTEGRITY",
    verdict: unique.length === 0 ? INTEGRITY.PASS : INTEGRITY.FAIL,
    reasons: Object.freeze(unique),
    details: Object.freeze(details),
    // The axis's whole point.
    independentOfSourceAttribution: true,
    sourceAtFault: false,
  });
}

// ---------------------------------------------------------------------------
// Attribution — unchanged, and that is the result
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  [PROJECTION_REASON.PROJECTION_NOT_CLAIMED]: "SOURCE_SILENT",
  [PROJECTION_REASON.DISTORTION_BOUND_NOT_STATED]: "SOURCE_SILENT",
  [PROJECTION_REASON.CLUSTERING_NOT_CLAIMED_BY_ANYONE]: "SOURCE_SILENT",
  [PROJECTION_REASON.SOURCE_DIMENSION_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [PROJECTION_REASON.PROJECTION_METHOD_NOT_STATED]: "SOURCE_INCOMPLETE",
  [PROJECTION_REASON.PROJECTION_MATRIX_INCOMPLETE]: "SOURCE_INCOMPLETE",
  [PROJECTION_REASON.PROJECTION_DEFINITIONS_INCOMPATIBLE]: "SOURCE_CONTRADICTION",
  [PROJECTION_REASON.SELECTION_OUTSIDE_DIMENSION]: "SOURCE_CONTRADICTION",
  [PROJECTION_REASON.METHOD_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
});

export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/** Refusals that are the roadmap's division of labour and nobody's defect. */
export const ROADMAP_BOUNDARY_REASONS = Object.freeze([
  PROJECTION_REASON.SLICE_NOT_THIS_ENTRY,
  PROJECTION_REASON.ANIMATION_NOT_THIS_ENTRY,
]);

export function isRoadmapBoundary(reason) {
  return ROADMAP_BOUNDARY_REASONS.includes(reason);
}

export function isIntegrityReason(reason) {
  return INTEGRITY_REASONS.includes(reason);
}

export function attributionOf(reason) {
  if (isRoadmapBoundary(reason)) {
    throw new TypeError(`${reason} is a roadmap boundary, not a statement about any source; check isRoadmapBoundary first rather than counting it against the dictionary`);
  }
  if (isIntegrityReason(reason)) {
    throw new TypeError(`${reason} belongs to PCS REPRESENTATION INTEGRITY, which is orthogonal to source attribution; read representationIntegrity rather than looking for a sixth class`);
  }
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; classify it rather than letting it fall to the source`);
  }
  return a;
}

/**
 * The two axes in one record, because they are read together and must never
 * be collapsed into each other.
 */
export function representationRecord(proj, integrityInput = {}) {
  const integrity = representationIntegrity(proj, integrityInput);
  const refused = proj && proj.status === PROJECTION_STATUS.PROJECTION_REFUSED;
  return Object.freeze({
    kind: "ND_PROJECTION_RECORD",
    attribution: refused
      ? (isRoadmapBoundary(proj.reason) ? null : attributionOf(proj.reason))
      : null,
    attributionReason: refused ? proj.reason : null,
    integrity: integrity.verdict,
    integrityReasons: integrity.reasons,
    axesAreOrthogonal: true,
  });
}

// ---------------------------------------------------------------------------
// Degenerations A–L
// ---------------------------------------------------------------------------

export const PROJECTION_DEGENERATION = Object.freeze({
  RANK_DEFICIENT: "RANK_DEFICIENT",
  TOTAL_COLLAPSE: "TOTAL_COLLAPSE",
  ACCIDENTAL_SAMPLE_INJECTIVITY: "ACCIDENTAL_SAMPLE_INJECTIVITY",
  DISAGREEING_PROJECTIONS: "DISAGREEING_PROJECTIONS",
  ZERO_PROJECTION: "ZERO_PROJECTION",
  DUPLICATE_PROJECTED_POINTS: "DUPLICATE_PROJECTED_POINTS",
  NEAR_COLLISION: "NEAR_COLLISION",
  NUMERICAL_INSTABILITY: "NUMERICAL_INSTABILITY",
  STOCHASTIC_INSTABILITY: "STOCHASTIC_INSTABILITY",
  FIT_TRANSFORM_MISMATCH: "FIT_TRANSFORM_MISMATCH",
  SILENT_IMPUTATION: "SILENT_IMPUTATION",
  SCALE_DOMINATED: "SCALE_DOMINATED",
});

export function degenerationOf(proj, projected = null, {
  nearCollisionTolerance = 0, imputationPerformed = false, conditionNumber = null,
} = {}) {
  const out = [];
  if (!proj || proj.status !== PROJECTION_STATUS.PROJECTION_VALID) return Object.freeze(out);
  const loss = proj.loss;
  if (loss.status === PROJECTION_STATUS.PROJECTION_VALID && loss.exact) {
    if (loss.rank === 0) out.push(PROJECTION_DEGENERATION.ZERO_PROJECTION);
    else if (loss.rankDeficient) out.push(PROJECTION_DEGENERATION.RANK_DEFICIENT);
  }
  if (proj.traits.stochastic) out.push(PROJECTION_DEGENERATION.STOCHASTIC_INSTABILITY);
  if (proj.traits.dataDerived && proj.preprocessing == null) {
    out.push(PROJECTION_DEGENERATION.SCALE_DOMINATED);
  }
  if (proj.fitTransformMismatch) out.push(PROJECTION_DEGENERATION.FIT_TRANSFORM_MISMATCH);
  if (imputationPerformed) out.push(PROJECTION_DEGENERATION.SILENT_IMPUTATION);
  if (Number.isFinite(conditionNumber) && conditionNumber > 1e6) {
    out.push(PROJECTION_DEGENERATION.NUMERICAL_INSTABILITY);
  }
  if (projected && projected.status === PROJECTION_STATUS.PROJECTION_VALID) {
    if (projected.totalCollapse) out.push(PROJECTION_DEGENERATION.TOTAL_COLLAPSE);
    if (projected.collisions.length > 0) out.push(PROJECTION_DEGENERATION.DUPLICATE_PROJECTED_POINTS);
    if (projected.sampleInjective && Number.isInteger(loss.kernelDimension) && loss.kernelDimension > 0) {
      out.push(PROJECTION_DEGENERATION.ACCIDENTAL_SAMPLE_INJECTIVITY);
    }
    if (nearCollisionTolerance > 0) {
      const pts = projected.points;
      for (let i = 0; i < pts.length && !out.includes(PROJECTION_DEGENERATION.NEAR_COLLISION); i += 1) {
        for (let j = i + 1; j < pts.length; j += 1) {
          const d = Math.hypot(...pts[i].position.map((v, k) => v - pts[j].position[k]));
          const sourceD = Math.hypot(...pts[i].source.map((v, k) => v - pts[j].source[k]));
          if (d > 0 && d <= nearCollisionTolerance && sourceD > nearCollisionTolerance) {
            out.push(PROJECTION_DEGENERATION.NEAR_COLLISION);
            break;
          }
        }
      }
    }
  }
  return Object.freeze([...new Set(out)]);
}

// ---------------------------------------------------------------------------
// The five gates, unchanged
// ---------------------------------------------------------------------------

export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  if (!result || result.status === PROJECTION_STATUS.PROJECTION_VALID) {
    const derived = Boolean(result && result.requiresDerivedOperationAdmission);
    return Object.freeze({
      kind: "ADMISSION_TRACE_ND_PROJECTION",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      steps: Object.freeze(order.map((g) => Object.freeze({
        gate: g,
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
    kind: "ADMISSION_TRACE_ND_PROJECTION",
    stoppedAt: gate,
    passed: Object.freeze(order.slice(0, Math.max(idx, 0))),
    passedCount: Math.max(idx, 0),
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, passed: i < idx, stoppedHere: g === gate,
    }))),
    // PROJECTION REFUSED; SOURCE OBJECT STANDS — as in 18, 19 and 20.
    recordAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    sourceObjectStands: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    roadmapBoundary: isRoadmapBoundary(result.reason),
    attribution: isRoadmapBoundary(result.reason) ? null : attributionOf(result.reason),
  });
}
