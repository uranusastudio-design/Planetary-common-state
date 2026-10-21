/**
 * Entry 21 — nD Coordinates / Basis.
 *
 * Built from primitive-nd-coordinates-text-spec.md and nothing else. No
 * schematic existed when this was written, deliberately: the picture comes
 * afterwards so the two readings can disagree on their own evidence.
 *
 * Entries 17 to 20 asked what an object is. This one asks what is being used
 * to represent it, and its characteristic failure is treating representation
 * metadata as identity:
 *
 *     OBJECT ≠ COORDINATE REPRESENTATION ≠ BASIS ≠ FRAME ≠ CHART
 *
 * Two things here appear for the first time in the dictionary. A source's
 * claim and PCS's verification of that claim are separate records, and a
 * check PCS cannot run is never the source's failing. And the primary view is
 * representation structure rather than projected geometry — mapping nD into
 * 3D is entry 22's work, and this entry refuses to start it:
 *
 *     NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
 *
 * FROZEN v1.0, accepted by Alvin 2026-10-06 after the six-item walk recorded
 * in ENTRY_21_WALK_2026-10-06.md.
 */

import {
  PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL,
} from "./pcs-primitive-4d-vector.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import { SEMANTIC_ROLE } from "./pcs-primitive-4d-point-state.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export { PROVENANCE, ADMISSION_GATE, REFUSAL_LEVEL, SEMANTIC_ROLE };

export const ND_SPEC = Object.freeze({
  id: "ND_COORDINATES",
  ordinal: 21,
  stage: "ND_REPRESENTATION",
  version: "1.0-FROZEN",
  frozen_on: "2026-10-06",
  identity: "N_DIMENSIONAL_REPRESENTATION_STRUCTURE",
  definition: "the coordinates, basis, frame and chart a source used — kept apart from the object they represent",
  invariant: "representation metadata is not identity · a change of basis is not a change of object",
  supports: Object.freeze([
    "source_established_or_derived_dimension", "coordinates_without_a_basis",
    "source_stated_basis_separate_from_pcs_verification",
    "index_variance_without_raising_or_lowering",
    "named_coordinate_systems_without_assuming_convention",
    "chart_domain_and_singular_set", "one_object_many_representations",
    "basis_transformation_with_recorded_provenance",
  ]),
  does_not_imply: Object.freeze([
    "coordinates", "basis", "frame", "chart", "metric", "orthogonality",
    "orthonormality", "normalisation", "euclidean_structure", "physical_space",
    "time", "differentiable_manifold", "global_validity", "orientation",
    "handedness", "physical_directions", "cartesian_structure",
    "complete_convention", "units", "axis_order", "angle_range",
    "object_identity_from_equal_numbers",
  ]),
  is_not: Object.freeze([
    "4D Point / State", "4D Vector", "4D Field", "nD → 3D Projection",
    "an nD geometry viewer",
  ]),
});

export const ND_STATUS = Object.freeze({
  ND_VALID: "ND_VALID",
  ND_REFUSED: "ND_REFUSED",
});

export const ND_REASON = Object.freeze({
  DIMENSION_NOT_ESTABLISHED: "DIMENSION_NOT_ESTABLISHED",
  DIMENSION_FROM_COUNT_ONLY: "DIMENSION_FROM_COUNT_ONLY",
  COORDINATE_SEMANTICS_NOT_ESTABLISHED: "COORDINATE_SEMANTICS_NOT_ESTABLISHED",
  COORDINATE_COUNT_SHORT: "COORDINATE_COUNT_SHORT",
  UNVERIFIED_COORDINATE_SHORTFALL: "UNVERIFIED_COORDINATE_SHORTFALL",
  COORDINATE_COUNT_EXCEEDS_DIMENSION: "COORDINATE_COUNT_EXCEEDS_DIMENSION",
  BASIS_NOT_STATED: "BASIS_NOT_STATED",
  BASIS_VECTOR_MISSING: "BASIS_VECTOR_MISSING",
  BASIS_LINEARLY_DEPENDENT: "BASIS_LINEARLY_DEPENDENT",
  BASIS_CONTAINS_ZERO_VECTOR: "BASIS_CONTAINS_ZERO_VECTOR",
  BASIS_DUPLICATE_VECTORS: "BASIS_DUPLICATE_VECTORS",
  VERIFICATION_DATA_UNAVAILABLE: "VERIFICATION_DATA_UNAVAILABLE",
  TRANSFORMATION_SINGULAR: "TRANSFORMATION_SINGULAR",
  TRANSFORMATION_NOT_STATED: "TRANSFORMATION_NOT_STATED",
  TRANSFORMATION_INCONSISTENT: "TRANSFORMATION_INCONSISTENT",
  CONVENTION_NOT_STATED: "CONVENTION_NOT_STATED",
  CHART_DOMAIN_NOT_STATED: "CHART_DOMAIN_NOT_STATED",
  CHART_SINGULAR_HERE: "CHART_SINGULAR_HERE",
  CHART_CLAIMED_VALID_WHERE_SINGULAR: "CHART_CLAIMED_VALID_WHERE_SINGULAR",
  METRIC_NOT_STATED: "METRIC_NOT_STATED",
  PROJECTION_NOT_THIS_ENTRY: "PROJECTION_NOT_THIS_ENTRY",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/**
 * How the dimension came to be known.
 *
 * COUNTED is not in this list on purpose. A parser counting record fields is
 * not a derivation, and the one rule this entry would most easily break is
 * reading n off the length of a tuple.
 */
export const DIMENSION_SOURCE = Object.freeze({
  STATED: "STATED",
  DERIVED_FROM_BASIS: "DERIVED_FROM_BASIS",
  DERIVED_FROM_ISOMORPHISM: "DERIVED_FROM_ISOMORPHISM",
});

/** The four things that are not each other. */
export const STRUCTURE_KIND = Object.freeze({
  COORDINATES: "COORDINATES",
  BASIS: "BASIS",
  FRAME: "FRAME",
  CHART: "CHART",
});

/**
 * A claim and a check are two records.
 *
 * NOT_CHECKED means nobody asked. INSUFFICIENT_DATA means PCS asked and the
 * source had not supplied what the check needs — which is not a defect in the
 * source, because being unable to verify is PCS's limitation.
 */
export const VERIFICATION = Object.freeze({
  VERIFIED: "VERIFIED",
  CONTRADICTED: "CONTRADICTED",
  NOT_CHECKED: "NOT_CHECKED",
  INSUFFICIENT_DATA: "INSUFFICIENT_DATA",
});

export const INDEX_POSITION = Object.freeze({
  UPPER: "UPPER",
  LOWER: "LOWER",
  MIXED: "MIXED",
  UNSPECIFIED: "UNSPECIFIED",
});

export const OBJECT_TYPE = Object.freeze({
  VECTOR: "VECTOR",
  COVECTOR: "COVECTOR",
  TENSOR: "TENSOR",
  UNKNOWN: "UNKNOWN",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "ND_STRUCTURE", status: ND_STATUS.ND_REFUSED, reason, detail, ...extra,
});
const ok = (fields) => Object.freeze({
  kind: "ND_STRUCTURE", status: ND_STATUS.ND_VALID, reason: null, detail: null, ...fields,
});

// ---------------------------------------------------------------------------
// Dimension
// ---------------------------------------------------------------------------

/**
 * The dimension, and how it was established.
 *
 *     VALUE COUNT ≠ DIMENSION
 *     DIMENSION MUST BE SOURCE-ESTABLISHED OR VALIDLY DERIVED
 *
 * My own first rule was that n had to be written down, which would refuse a
 * source that established V = span{e₁ … e₇} and never typed the numeral. The
 * correction is that a derivation counts and a count does not.
 */
export function dimension({ n = null, from = null, evidence = null, basisSize = null } = {}) {
  if (from === DIMENSION_SOURCE.DERIVED_FROM_BASIS) {
    if (!Number.isInteger(basisSize) || basisSize < 1) {
      return refuse(ND_REASON.DIMENSION_NOT_ESTABLISHED,
        "a dimension derived from a basis needs an established basis to derive it from",
        { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
    }
    return ok({
      kind: "ND_DIMENSION", n: basisSize, from, evidence,
      derived: true,
      note: "derived from a source-established basis, not counted off a tuple",
    });
  }
  if (!from || !Object.hasOwn(DIMENSION_SOURCE, from) || !Number.isInteger(n) || n < 0) {
    return refuse(ND_REASON.DIMENSION_NOT_ESTABLISHED,
      "values are present and the source establishes no dimension for them; a count of record fields is not a derivation",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, countingIsNotDeriving: true });
  }
  return ok({ kind: "ND_DIMENSION", n, from, evidence, derived: from !== DIMENSION_SOURCE.STATED });
}

// ---------------------------------------------------------------------------
// Coordinates
// ---------------------------------------------------------------------------

/**
 * The numbers an object has in some representation.
 *
 * A bare tuple is not coordinates: the source has to establish that these
 * numbers are the coordinates *of* something *in* some system. Coordinates
 * existing while the basis is unknown is a perfectly ordinary state and is
 * not a defect — most sources never name a basis at all.
 */
export function coordinateRecord({
  values,
  dimension: dim = null,
  symbols = null,
  roles = null,
  units = null,
  coordinatehood = null,
  indexPosition = INDEX_POSITION.UNSPECIFIED,
  objectType = OBJECT_TYPE.UNKNOWN,
  systemName = null,
  conventionStated = false,
  completenessClaimed = false,
  shortfallVerified = false,
} = {}) {
  if (!coordinatehood || coordinatehood.stated !== true) {
    return refuse(ND_REASON.COORDINATE_SEMANTICS_NOT_ESTABLISHED,
      "numbers are written and the source does not establish them as the coordinates of an object in a system",
      {
        gate: ADMISSION_GATE.IDENTITY,
        level: REFUSAL_LEVEL.IDENTITY,
        valueCount: Array.isArray(values) ? values.length : 0,
      });
  }
  if (!Array.isArray(values) || values.some((v) => typeof v !== "number" || !Number.isFinite(v))) {
    return refuse(ND_REASON.INSUFFICIENT_EVIDENCE, "coordinates are finite numbers");
  }
  // The empty tuple is not dimension zero. It may be a record nobody filled.
  if (!values.length && (!dim || dim.n !== 0)) {
    return refuse(ND_REASON.DIMENSION_NOT_ESTABLISHED,
      "an empty coordinate tuple does not establish a zero-dimensional structure",
      { gate: ADMISSION_GATE.DATA_PRESENCE, level: REFUSAL_LEVEL.IDENTITY, emptyTupleIsNotZeroDim: true });
  }
  if (dim && dim.status === ND_STATUS.ND_VALID) {
    if (values.length < dim.n) {
      return refuse(
        completenessClaimed && shortfallVerified
          ? ND_REASON.COORDINATE_COUNT_SHORT
          : ND_REASON.UNVERIFIED_COORDINATE_SHORTFALL,
        `the dimension is ${dim.n} and ${values.length} coordinate${values.length === 1 ? " is" : "s are"} supplied`,
        {
          gate: ADMISSION_GATE.COMPLETENESS,
          level: REFUSAL_LEVEL.IDENTITY,
          // Entry 17 blamed a source for what a reader had not finished
          // reading. Who lost the coordinates is decided by evidence, not by
          // the fact that fewer arrived.
          declared: dim.n,
          present: values.length,
        });
    }
    if (values.length > dim.n) {
      return refuse(ND_REASON.COORDINATE_COUNT_EXCEEDS_DIMENSION,
        `the dimension is ${dim.n} and ${values.length} coordinates are written; a count alone does not settle this, since coordinates may be redundant or embedded`,
        { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.IDENTITY, resolveSemanticsFirst: true });
    }
  }
  const n = values.length;
  return ok({
    structureKind: STRUCTURE_KIND.COORDINATES,
    values: Object.freeze([...values]),
    count: n,
    dimension: dim && dim.status === ND_STATUS.ND_VALID ? dim : null,
    symbols: Object.freeze(symbols ? [...symbols] : values.map((_, i) => `q${i + 1}`)),
    // A name is a claim, as 17 settled. Nothing here is TIME because its
    // index looks like the last one.
    roles: Object.freeze(roles ? [...roles] : values.map(() => SEMANTIC_ROLE.UNKNOWN)),
    units: Object.freeze(units ? [...units] : values.map(() => null)),
    indexPosition,
    objectType,
    systemName,
    // Naming spherical coordinates establishes the system and not θ's range,
    // φ's role or the handedness.
    conventionStated: !!conventionStated,
    basisKnown: false,
    provenance: PROVENANCE.SOURCE_STATED,
  });
}

// ---------------------------------------------------------------------------
// Basis — the claim, and separately the check
// ---------------------------------------------------------------------------

/**
 * A basis the source declared, with PCS's verification kept beside it rather
 * than in place of it.
 *
 *     SOURCE-STATED BASIS ≠ PCS-VERIFIED BASIS
 *
 * A source saying "let {e₁ … eₙ} be a basis of V" is evidence. PCS does not
 * require every author's declared basis to be re-proved before binding it,
 * and when PCS can check and the check fails, the claim is not deleted from
 * the record — both are kept and the status is the contradiction between
 * them.
 */
export function basis({
  vectors = null,
  basishood = null,
  dimension: dim = null,
  label = null,
  declaredSize = null,
} = {}) {
  if (!basishood || basishood.stated !== true) {
    return refuse(ND_REASON.BASIS_NOT_STATED,
      "vectors are given and the source does not call them a basis; n vectors are n vectors",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, vectorCount: Array.isArray(vectors) ? vectors.length : 0 });
  }
  if (Number.isInteger(declaredSize) && Array.isArray(vectors) && vectors.length < declaredSize) {
    return refuse(ND_REASON.BASIS_VECTOR_MISSING,
      `the source declares a basis of ${declaredSize} and writes ${vectors.length}`,
      { gate: ADMISSION_GATE.COMPLETENESS, level: REFUSAL_LEVEL.IDENTITY });
  }

  // No components to check with. The claim stands and the check is simply
  // unavailable — PCS being unable to verify is not the source's failing.
  if (!Array.isArray(vectors) || !vectors.length || vectors.some((v) => !Array.isArray(v))) {
    return ok({
      structureKind: STRUCTURE_KIND.BASIS,
      basisId: label || "SOURCE_BASIS",
      vectors: null,
      size: declaredSize ?? null,
      claim: "SOURCE_STATED",
      verification: VERIFICATION.INSUFFICIENT_DATA,
      verificationNote: "the source states a basis and supplies no components to check it with",
      dimension: dim && dim.status === ND_STATUS.ND_VALID ? dim : null,
      provenance: PROVENANCE.SOURCE_STATED,
    });
  }

  const size = vectors.length;
  const width = vectors[0].length;
  let verification = VERIFICATION.VERIFIED;
  let note = "checked by PCS against the components the source supplied";
  let contradiction = null;

  const isZero = (v) => v.every((x) => Math.abs(x) <= 1e-12);
  const same = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) <= 1e-12);

  if (vectors.some((v) => v.length !== width)) {
    verification = VERIFICATION.INSUFFICIENT_DATA;
    note = "the components have different lengths; independence cannot be checked";
  } else if (vectors.some(isZero)) {
    verification = VERIFICATION.CONTRADICTED;
    contradiction = ND_REASON.BASIS_CONTAINS_ZERO_VECTOR;
    note = "a zero vector cannot belong to a linearly independent set";
  } else if (vectors.some((v, i) => vectors.some((w, j) => j > i && same(v, w)))) {
    verification = VERIFICATION.CONTRADICTED;
    contradiction = ND_REASON.BASIS_DUPLICATE_VECTORS;
    note = "two of the stated basis vectors are equal";
  } else if (size === width) {
    const d = determinant(vectors);
    if (d === null) {
      verification = VERIFICATION.INSUFFICIENT_DATA;
      note = "the determinant could not be formed from what was supplied";
    } else if (Math.abs(d) <= 1e-12) {
      verification = VERIFICATION.CONTRADICTED;
      contradiction = ND_REASON.BASIS_LINEARLY_DEPENDENT;
      note = `the stated basis has determinant ${d}; it is linearly dependent`;
    }
  } else {
    verification = VERIFICATION.INSUFFICIENT_DATA;
    note = `${size} vectors of ${width} components: independence is not decided by this alone`;
  }

  return ok({
    structureKind: STRUCTURE_KIND.BASIS,
    basisId: label || `SOURCE_BASIS_${size}`,
    vectors: Object.freeze(vectors.map((v) => Object.freeze([...v]))),
    size,
    // The claim survives its own refutation. Deleting it would lose the fact
    // that the source made it.
    claim: "SOURCE_STATED",
    verification,
    verificationNote: note,
    contradiction,
    dimension: dim && dim.status === ND_STATUS.ND_VALID ? dim : null,
    // A basis is not an orthonormal basis, and nothing here says it is.
    orthonormal: null,
    provenance: PROVENANCE.SOURCE_STATED,
  });
}

/** Determinant of a square matrix of rows, or null when it is not square. */
export function determinant(rows) {
  const n = rows.length;
  if (!n || rows.some((r) => r.length !== n)) return null;
  const m = rows.map((r) => [...r]);
  let det = 1;
  for (let i = 0; i < n; i += 1) {
    let pivot = i;
    for (let r = i + 1; r < n; r += 1) if (Math.abs(m[r][i]) > Math.abs(m[pivot][i])) pivot = r;
    if (Math.abs(m[pivot][i]) <= 1e-15) return 0;
    if (pivot !== i) { [m[i], m[pivot]] = [m[pivot], m[i]]; det = -det; }
    det *= m[i][i];
    for (let r = i + 1; r < n; r += 1) {
      const f = m[r][i] / m[i][i];
      for (let c = i; c < n; c += 1) m[r][c] -= f * m[i][c];
    }
  }
  return det;
}

// ---------------------------------------------------------------------------
// One object, several representations
// ---------------------------------------------------------------------------

/**
 * The entry's core, as a data structure rather than a sentence.
 *
 *     CHANGE OF BASIS        ≠ CHANGE OF OBJECT
 *     COMPONENT DIFFERENCE   ⇏ OBJECT DIFFERENCE
 *     SAME COMPONENT NUMBERS ⇏ SAME OBJECT
 *
 * One object id carries several representations, each naming its basis and
 * its components, with the transformation's provenance recorded. Two
 * component lists are never two objects, and two objects are never merged for
 * sharing numbers.
 */
export function representedObject({
  objectId = null,
  representations = null,
  sameObjectStated = false,
} = {}) {
  if (!objectId || !Array.isArray(representations) || representations.length === 0) {
    return refuse(ND_REASON.INSUFFICIENT_EVIDENCE, "an object with no representation is not a representation record");
  }
  if (representations.length > 1 && !sameObjectStated) {
    return refuse(ND_REASON.COORDINATE_SEMANTICS_NOT_ESTABLISHED,
      "two component sets are given and the source does not say they represent one object; they are not merged",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, merged: false });
  }
  return ok({
    structureKind: "REPRESENTED_OBJECT",
    objectId,
    representations: Object.freeze(representations.map((r) => Object.freeze({
      basisId: r.basisId ?? null,
      components: Object.freeze([...(r.components ?? [])]),
      indexPosition: r.indexPosition ?? INDEX_POSITION.UNSPECIFIED,
    }))),
    count: representations.length,
    // Said in the data so that a reader of the record cannot miss it.
    componentDifferenceImpliesObjectDifference: false,
    sameNumbersImplySameObject: false,
  });
}

/**
 * Whether a stated change of basis is one.
 *
 * A change-of-basis map is invertible. A source that calls a singular matrix
 * one has contradicted itself; a source that simply did not supply the matrix
 * has said nothing wrong.
 */
export function basisTransformation({ matrix = null, stated = false, provenance = PROVENANCE.SOURCE_STATED } = {}) {
  if (!stated || !Array.isArray(matrix) || !matrix.length) {
    return refuse(ND_REASON.TRANSFORMATION_NOT_STATED,
      "no transformation between the bases was stated",
      { gate: ADMISSION_GATE.DERIVED_OPERATION, level: REFUSAL_LEVEL.OPERATION, identityStands: true });
  }
  const d = determinant(matrix);
  if (d === null) {
    return refuse(ND_REASON.INSUFFICIENT_EVIDENCE, "a change of basis is a square matrix");
  }
  if (Math.abs(d) <= 1e-12) {
    return refuse(ND_REASON.TRANSFORMATION_SINGULAR,
      `the source calls this a change of basis and its determinant is ${d}; such a map must be invertible`,
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY, determinant: d });
  }
  return ok({ structureKind: "BASIS_TRANSFORMATION", matrix: Object.freeze(matrix.map((r) => Object.freeze([...r]))), determinant: d, provenance });
}

// ---------------------------------------------------------------------------
// Charts
// ---------------------------------------------------------------------------

/**
 * A chart, whose domain is evidence rather than disposable metadata.
 *
 * A chart need not be global, and where it degenerates the object does not:
 *
 *     COORDINATE SINGULARITY ≠ OBJECT SINGULARITY
 *
 * `singularAt` is the source's own statement about where its representation
 * fails. PCS does not compute it and does not assume a chart is global for
 * not mentioning its edge.
 */
export function chart({
  name = null,
  dimension: dim = null,
  domainStated = false,
  domainDescription = null,
  singularAt = null,
  conventionStated = false,
} = {}) {
  // A source usually says "it degenerates at the origin", not
  // "(0, 0, 0)". Both are the source stating where its chart fails, and they
  // are not the same evidence: one can be tested against a position and the
  // other cannot. Keeping them in one list let the record claim a
  // singularity that chartValidityAt could never match.
  const stated = singularAt ? [...singularAt] : [];
  const located = stated.filter((x) => Array.isArray(x));
  const described = stated.filter((x) => typeof x === "string");
  return ok({
    structureKind: STRUCTURE_KIND.CHART,
    name,
    dimension: dim && dim.status === ND_STATUS.ND_VALID ? dim : null,
    domainStated: !!domainStated,
    domainDescription: domainStated ? domainDescription : null,
    singularSet: Object.freeze(located),
    singularDescriptions: Object.freeze(described),
    singularStated: stated.length > 0,
    conventionStated: !!conventionStated,
    // A name establishes the system and not θ's range, φ's role or handedness.
    conventionNote: conventionStated ? null : "the system is named and its convention was not stated",
    globalAssumed: false,
  });
}

/**
 * Whether a chart's own stated singular set contains this position, and what
 * that does and does not mean.
 */
export function chartValidityAt(ch, position, { claimedValid = false, tolerance = 1e-12 } = {}) {
  if (!ch || ch.structureKind !== STRUCTURE_KIND.CHART) {
    return refuse(ND_REASON.INSUFFICIENT_EVIDENCE, "no chart");
  }
  const hit = ch.singularSet.find((s) => Array.isArray(s)
    ? s.every((v, i) => Math.abs(v - position[i]) <= tolerance)
    : false);
  if (!hit) {
    return ok({ structureKind: "CHART_VALIDITY", singular: false, objectSingular: false });
  }
  if (claimedValid) {
    return refuse(ND_REASON.CHART_CLAIMED_VALID_WHERE_SINGULAR,
      "the source calls its chart valid at a position where its own stated formula is singular",
      { gate: ADMISSION_GATE.IDENTITY, level: REFUSAL_LEVEL.IDENTITY });
  }
  return refuse(ND_REASON.CHART_SINGULAR_HERE,
    "the chart degenerates here; the object does not",
    {
      gate: ADMISSION_GATE.REPRESENTATION,
      level: REFUSAL_LEVEL.OPERATION,
      // The distinction the whole function exists for.
      objectSingular: false,
      objectStands: true,
    });
}

// ---------------------------------------------------------------------------
// The boundary with entry 22
// ---------------------------------------------------------------------------

/**
 * Entry 21 does not project nD into 3D.
 *
 *     NO PROJECTION ADMISSION → NO nD-AS-3D GEOMETRY
 *
 * And the refusal is attributed to the roadmap rather than to the dictionary:
 * *21 drew no nD geometry* must never be counted as something PCS cannot do.
 */
export function projectionRequest() {
  return refuse(ND_REASON.PROJECTION_NOT_THIS_ENTRY,
    "mapping an n-dimensional structure into three dimensions is entry 22; entry 21 records the representation and does not draw the object",
    {
      gate: ADMISSION_GATE.REPRESENTATION,
      level: REFUSAL_LEVEL.OPERATION,
      roadmapBoundary: true,
      // Said in the refusal itself, so a caller that never consults
      // isRoadmapBoundary still has it in hand.
      dictionaryLimit: false,
    });
}

// ---------------------------------------------------------------------------
// Attribution
// ---------------------------------------------------------------------------

const ATTRIBUTION = Object.freeze({
  [ND_REASON.DIMENSION_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ND_REASON.DIMENSION_FROM_COUNT_ONLY]: "SOURCE_SILENT",
  [ND_REASON.COORDINATE_SEMANTICS_NOT_ESTABLISHED]: "SOURCE_SILENT",
  [ND_REASON.BASIS_NOT_STATED]: "SOURCE_SILENT",
  [ND_REASON.METRIC_NOT_STATED]: "SOURCE_SILENT",
  [ND_REASON.CONVENTION_NOT_STATED]: "SOURCE_SILENT",
  [ND_REASON.CHART_DOMAIN_NOT_STATED]: "SOURCE_SILENT",
  [ND_REASON.CHART_SINGULAR_HERE]: "SOURCE_SILENT",
  [ND_REASON.TRANSFORMATION_NOT_STATED]: "SOURCE_SILENT",
  // PCS could not run a check. That is PCS's limit and not a fault of the
  // source, and it is emphatically not SOURCE_INCOMPLETE.
  [ND_REASON.VERIFICATION_DATA_UNAVAILABLE]: "SOURCE_SILENT",
  [ND_REASON.COORDINATE_COUNT_SHORT]: "SOURCE_INCOMPLETE",
  [ND_REASON.BASIS_VECTOR_MISSING]: "SOURCE_INCOMPLETE",
  [ND_REASON.BASIS_LINEARLY_DEPENDENT]: "SOURCE_CONTRADICTION",
  [ND_REASON.BASIS_CONTAINS_ZERO_VECTOR]: "SOURCE_CONTRADICTION",
  [ND_REASON.BASIS_DUPLICATE_VECTORS]: "SOURCE_CONTRADICTION",
  [ND_REASON.TRANSFORMATION_SINGULAR]: "SOURCE_CONTRADICTION",
  [ND_REASON.TRANSFORMATION_INCONSISTENT]: "SOURCE_CONTRADICTION",
  [ND_REASON.CHART_CLAIMED_VALID_WHERE_SINGULAR]: "SOURCE_CONTRADICTION",
  [ND_REASON.COORDINATE_COUNT_EXCEEDS_DIMENSION]: "SOURCE_CONTRADICTION",
  [ND_REASON.REPRESENTATION_NOT_IMPLEMENTED]: "DICTIONARY_LIMIT",
  [ND_REASON.UNVERIFIED_COORDINATE_SHORTFALL]: "UNATTRIBUTED",
  [ND_REASON.INSUFFICIENT_EVIDENCE]: "UNATTRIBUTED",
  [ND_REASON.UNKNOWN]: "UNATTRIBUTED",
});

// The five classes are frozen vocabulary and a sixth was not invented here.
export const ATTRIBUTION_CLASSES = Object.freeze([
  "SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE", "SOURCE_SILENT",
  "DICTIONARY_LIMIT", "UNATTRIBUTED",
]);

/**
 * Refusals that say nothing about any source.
 *
 * The five classes answer *why could this source's figure not be drawn*.
 * Entry 21 declining to project nD into 3D is not an answer to that question:
 * no source was deficient, and PCS is not missing a capability it claims to
 * have. It is the roadmap's own division of labour, and entry 22 holds the
 * other half.
 *
 * So it is not given a class and is not quietly dropped either. Asking for its
 * attribution throws, because a boundary silently counted as a dictionary
 * limit would make PCS look less capable every time it respected its own plan.
 */
export const ROADMAP_BOUNDARY_REASONS = Object.freeze([ND_REASON.PROJECTION_NOT_THIS_ENTRY]);

export function isRoadmapBoundary(reason) {
  return ROADMAP_BOUNDARY_REASONS.includes(reason);
}

export function attributionOf(reason) {
  if (isRoadmapBoundary(reason)) {
    throw new TypeError(`${reason} is a roadmap boundary, not a statement about any source; check isRoadmapBoundary first rather than counting it against the dictionary`);
  }
  const a = ATTRIBUTION[reason];
  if (!a) {
    throw new TypeError(`${reason} has no attribution; classify it rather than letting it fall to the source`);
  }
  return a;
}

/** The same five gates, and the same step shape the other entries publish. */
export function admissionTrace(result) {
  const order = [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ];
  if (!result || result.status === ND_STATUS.ND_VALID) {
    return Object.freeze({
      kind: "ADMISSION_TRACE_ND",
      stoppedAt: null, passed: Object.freeze([...order]), passedCount: order.length,
      steps: Object.freeze(order.map((g) => Object.freeze({
        gate: g, passed: g !== ADMISSION_GATE.DERIVED_OPERATION, stoppedHere: false,
      }))),
      // 21's primary view is a record, so a structure that passes
      // REPRESENTATION has something to show even with no geometry anywhere.
      recordAdmitted: true,
      level: null, attribution: null,
    });
  }
  const gate = result.gate || ADMISSION_GATE.IDENTITY;
  const idx = order.indexOf(gate);
  return Object.freeze({
    kind: "ADMISSION_TRACE_ND",
    stoppedAt: gate,
    passed: Object.freeze(order.slice(0, Math.max(idx, 0))),
    passedCount: Math.max(idx, 0),
    steps: Object.freeze(order.map((g, i) => Object.freeze({
      gate: g, passed: i < idx, stoppedHere: g === gate,
    }))),
    recordAdmitted: result.level === REFUSAL_LEVEL.OPERATION,
    level: result.level || REFUSAL_LEVEL.IDENTITY,
    roadmapBoundary: isRoadmapBoundary(result.reason),
    attribution: isRoadmapBoundary(result.reason) ? null : attributionOf(result.reason),
  });
}
