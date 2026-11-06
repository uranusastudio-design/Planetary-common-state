/**
 * pcs-primitive-vector.js — a vector, and the three numbers that are not one.
 *
 *   v ∈ V,   [v]_B = (v₁, v₂, v₃)  with  v = v₁e₁ + v₂e₂ + v₃e₃
 *
 * Entry 11 of the 3D primitive dictionary, and the place where the dictionary
 * stops describing what geometry occupies and starts describing which way and
 * how much. Spec and scope in primitive-vector-design-notes.md.
 *
 * The line this entry holds is that a vector is **not** an ordered triple. A
 * triple is a representation in a declared basis; change the basis and the
 * numbers change while the vector does not. So bare components never become a
 * vector here — a basis is required, and the same geometric vector written in
 * two bases must come back as one arrow in the world frame.
 *
 * Two kinds, kept apart in the data and not only in the picture:
 *   FREE_VECTOR   (V, v)     translation-invariant; a drawn tail is a display
 *                            anchor, no part of the object
 *   BOUND_VECTOR  (P, v)     tied to P, tip at Q = P + v, and (P,v) ≠ (P′,v)
 *
 * Points and vectors are different types: P + v and Q − P are defined, P + Q
 * is refused. The zero vector is perfectly valid — what does not exist is its
 * direction, so normalising it is refused rather than returned as something.
 *
 * Every threshold here is dimensionless. A basis is degenerate by the ratio of
 * its determinant to the product of its edge lengths, never by a fixed number,
 * so scaling a specimen by 1e-6 or 1e7 does not change any classification.
 * Exact zero and numerically-near-zero stay two separate questions: an exact
 * (0,0,0) is answered exactly, and tolerance is consulted only where floating
 * point produced a residual.
 */

export const VECTOR_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.VECTOR",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 1, ambient: 3, note: "an element of a 3-dimensional vector space; the arrow is one representation of it" }),
  definition: "v ∈ V; [v]_B = (v₁, v₂, v₃) are its components in a declared basis B",
  kinds: Object.freeze(["FREE_VECTOR", "BOUND_VECTOR"]),
  metric: "EUCLIDEAN_3D — the norm and dot product belong to this metric layer, not to a general vector space",
  operations: Object.freeze(["add", "subtract", "scale", "norm", "unit", "dot", "cross (oriented frames only)"]),
  invariant: "components are not geometry: the same vector in two bases must coincide in the world frame",
  represents: null,
  is_not: Object.freeze(["Point", "Coordinates", "Arrow", "Force", "Velocity", "Field", "Phenomenon"]),
});

export const VECTOR_STATUS = Object.freeze({
  VECTOR_VALID: "VECTOR_VALID",
  VECTOR_REFUSED: "VECTOR_REFUSED",
});

/** Refusal names, fixed with GPT before any code was written. */
export const VECTOR_REASON = Object.freeze({
  COMPONENT_NON_FINITE: "VECTOR_COMPONENT_NON_FINITE",
  COMPONENT_DIMENSION_MISMATCH: "VECTOR_COMPONENT_DIMENSION_MISMATCH",
  COMPONENTS_WITHOUT_BASIS: "VECTOR_COMPONENTS_WITHOUT_BASIS",
  BASIS_DIMENSION_MISMATCH: "VECTOR_BASIS_DIMENSION_MISMATCH",
  BASIS_DEGENERATE: "VECTOR_BASIS_DEGENERATE",
  NORMALIZE_ZERO: "VECTOR_NORMALIZE_ZERO",
  ZERO_DIRECTION_UNDEFINED: "VECTOR_ZERO_DIRECTION_UNDEFINED",
  TYPE_MISMATCH: "VECTOR_TYPE_MISMATCH",
  BOUND_POINT_INVALID: "VECTOR_BOUND_POINT_INVALID",
  UNIT_DIMENSION_MISMATCH: "VECTOR_UNIT_DIMENSION_MISMATCH",
  OPERATION_SPACE_MISMATCH: "VECTOR_OPERATION_SPACE_MISMATCH",
  FRAME_TRANSFORM_INVALID: "VECTOR_FRAME_TRANSFORM_INVALID",
  // Mine, not GPT's: a cross product computed from components alone flips sign
  // between a right- and a left-handed basis, so it needs a frame that says.
  CROSS_REQUIRES_ORIENTED_FRAME: "VECTOR_CROSS_REQUIRES_ORIENTED_FRAME",
});

/** Not a refusal: the arrow degenerates on screen while the vector does not. */
export const PROJECTION_STATUS = Object.freeze({
  PROJECTED: "PROJECTED",
  PROJECTION_DEGENERATE_POINT: "PROJECTION_DEGENERATE_POINT",
});

export const HANDEDNESS = Object.freeze({
  RIGHT_HANDED: "RIGHT_HANDED",
  LEFT_HANDED: "LEFT_HANDED",
});

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const finiteTriple = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "VECTOR", status: VECTOR_STATUS.VECTOR_REFUSED, reason, detail, ...extra,
});

/**
 * How near-degenerate a basis may be before it is not a basis. This is a ratio
 * of |det B| to ‖b₁‖‖b₂‖‖b₃‖ — a pure number between 0 and 1, unchanged when
 * every basis vector is scaled — so it holds at 1e-6 and at 1e7 alike.
 */
export const BASIS_DEGENERACY_RATIO = 1e-12;

/**
 * A basis: three vectors written in the world frame. Without one, components
 * are just numbers, which is why every vector here carries the basis it was
 * written in.
 */
export function basis(vectors, { name = null } = {}) {
  if (!Array.isArray(vectors) || vectors.length !== 3) {
    return refuse(VECTOR_REASON.BASIS_DIMENSION_MISMATCH, `a 3-dimensional basis needs 3 vectors, got ${Array.isArray(vectors) ? vectors.length : typeof vectors}`);
  }
  for (let i = 0; i < 3; i += 1) {
    if (!Array.isArray(vectors[i]) || vectors[i].length !== 3) {
      return refuse(VECTOR_REASON.BASIS_DIMENSION_MISMATCH, `basis vector ${i} has ${Array.isArray(vectors[i]) ? vectors[i].length : "no"} components, expected 3`);
    }
    if (!vectors[i].every(Number.isFinite)) {
      return refuse(VECTOR_REASON.COMPONENT_NON_FINITE, `basis vector ${i} has a non-finite component`);
    }
  }
  const [b1, b2, b3] = vectors;
  const det = dot3(b1, cross3(b2, b3));
  const scale = len3(b1) * len3(b2) * len3(b3);
  // Dimensionless: |det| against the box the edges would span if orthogonal.
  const ratio = scale > 0 ? Math.abs(det) / scale : 0;
  if (ratio < BASIS_DEGENERACY_RATIO) {
    return refuse(VECTOR_REASON.BASIS_DEGENERATE, `|det| / (‖b₁‖‖b₂‖‖b₃‖) = ${ratio} — the three vectors are linearly dependent and span no volume`, { ratio });
  }
  return Object.freeze({
    kind: "BASIS", status: VECTOR_STATUS.VECTOR_VALID, reason: null,
    name, vectors: Object.freeze(vectors.map((v) => Object.freeze([...v]))),
    determinant: det, degeneracyRatio: ratio,
    handedness: det > 0 ? HANDEDNESS.RIGHT_HANDED : HANDEDNESS.LEFT_HANDED,
    orthonormal: vectors.every((v) => Math.abs(len3(v) - 1) < 1e-12)
      && Math.abs(dot3(b1, b2)) < 1e-12 && Math.abs(dot3(b1, b3)) < 1e-12 && Math.abs(dot3(b2, b3)) < 1e-12,
  });
}

/** The world frame's own basis, right-handed and orthonormal. */
export const STANDARD_BASIS = basis([[1, 0, 0], [0, 1, 0], [0, 0, 1]], { name: "STANDARD" });

/**
 * A frame that is declared but not realised in the world: a vector may have an
 * identity upstream without being forced to carry Cartesian XYZ. Such a vector
 * is perfectly valid and can be combined with others in the same frame, but it
 * cannot be drawn, projected, or crossed — drawing needs a transform into the
 * scene frame, and the cross product needs a known orientation. Both refuse by
 * name rather than assuming the standard frame.
 */
export function abstractFrame(name, { dimension = 3, handedness = null } = {}) {
  if (typeof name !== "string" || !name.trim()) {
    return refuse(VECTOR_REASON.COMPONENTS_WITHOUT_BASIS, "an abstract frame must be named, so two vectors can be known to share one");
  }
  return Object.freeze({
    kind: "BASIS", status: VECTOR_STATUS.VECTOR_VALID, reason: null,
    name: name.trim(), abstract: true, vectors: null, dimension,
    determinant: null, degeneracyRatio: null,
    handedness,                      // null = orientation unknown
    orthonormal: null,
  });
}

/** Components in a basis, as a vector in the world frame: Σ vᵢ bᵢ. */
export function toWorld(v) {
  if (v.status !== VECTOR_STATUS.VECTOR_VALID) return null;
  if (v.basis.abstract) return null;               // no world realisation exists
  const [b1, b2, b3] = v.basis.vectors;
  const [c1, c2, c3] = v.components;
  return Object.freeze(add3(add3(mul3(b1, c1), mul3(b2, c2)), mul3(b3, c3)));
}

/** A vector that cannot be placed in the world frame cannot be drawn. */
const needsWorld = (v, what) => (v.world == null
  ? refuse(VECTOR_REASON.FRAME_TRANSFORM_INVALID, `${what} needs a frame that can be transformed into the scene frame; this vector is valid but its frame "${v.basis.name}" has no world realisation`)
  : null);

/**
 * The shared checks behind both kinds. `dimension` is what the caller declared
 * the space to be; components are never padded to reach it and never cut down
 * to it.
 */
function checkComponents(components, declaredBasis, { dimension = 3, physicalDimension = null, unit = null } = {}) {
  if (!Array.isArray(components)) {
    return refuse(VECTOR_REASON.COMPONENT_DIMENSION_MISMATCH, `components must be a list, got ${typeof components}`);
  }
  if (components.length !== dimension) {
    return refuse(VECTOR_REASON.COMPONENT_DIMENSION_MISMATCH, `${components.length} components against a declared dimension of ${dimension} — not padded, not truncated`);
  }
  const bad = components.findIndex((x) => !Number.isFinite(x));
  if (bad >= 0) {
    return refuse(VECTOR_REASON.COMPONENT_NON_FINITE, `component ${bad} is ${components[bad]}`);
  }
  if (declaredBasis == null) {
    return refuse(VECTOR_REASON.COMPONENTS_WITHOUT_BASIS, "three numbers are components in a basis, not a vector — declare the basis they are written in");
  }
  // Order matters: a basis that was refused carries its own reason, and saying
  // "you declared no basis" instead would send the caller to the wrong fault.
  if (declaredBasis.status === VECTOR_STATUS.VECTOR_REFUSED) {
    return refuse(declaredBasis.reason, `the basis was refused: ${declaredBasis.detail}`);
  }
  if (declaredBasis.kind !== "BASIS" || declaredBasis.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_REASON.COMPONENTS_WITHOUT_BASIS, "the basis given is not a basis object");
  }
  const basisDimension = declaredBasis.abstract ? declaredBasis.dimension : declaredBasis.vectors.length;
  if (basisDimension !== dimension) {
    return refuse(VECTOR_REASON.BASIS_DIMENSION_MISMATCH, `basis of dimension ${basisDimension} against a vector of dimension ${dimension}`);
  }
  // One vector, one physical dimension. (2 m, 3 s, 4 m) is not a vector.
  if (Array.isArray(physicalDimension)) {
    const distinct = new Set(physicalDimension.map(String));
    if (physicalDimension.length !== dimension) {
      return refuse(VECTOR_REASON.UNIT_DIMENSION_MISMATCH, `${physicalDimension.length} physical dimensions against ${dimension} components`);
    }
    if (distinct.size > 1) {
      return refuse(VECTOR_REASON.UNIT_DIMENSION_MISMATCH, `components carry ${distinct.size} different physical dimensions (${[...distinct].join(", ")}) — a vector's components share one`);
    }
  }
  return Object.freeze({ ok: true, physical: Array.isArray(physicalDimension) ? physicalDimension[0] : physicalDimension, unit });
}

/**
 * A free vector: components in a basis, with no point of application. Moving
 * the arrow's tail changes nothing about it.
 *
 * Units are supported and never required. Pure geometry is legal; a declared
 * physical dimension is legal; the binding rules that would infer one from a
 * paper are a separate, unratified layer and no part of this gate.
 */
export function freeVector(components, declaredBasis = null, { dimension = 3, physicalDimension = null, unit = null, label = null } = {}) {
  const checked = checkComponents(components, declaredBasis, { dimension, physicalDimension, unit });
  if (checked.status === VECTOR_STATUS.VECTOR_REFUSED) return checked;
  const v = Object.freeze({
    kind: "VECTOR", vectorKind: "FREE_VECTOR",
    status: VECTOR_STATUS.VECTOR_VALID, reason: null, detail: null,
    components: Object.freeze([...components]), basis: declaredBasis, dimension,
    physicalDimension: checked.physical, unit: checked.unit, label,
    point: null,
  });
  return Object.freeze({ ...v, world: toWorld(v) });
}

/**
 * A bound vector: the same components, tied to a point of application. Its
 * identity includes P, so translating it gives a different object — which is
 * exactly what 12 Vector Field will need when it binds one vector per point.
 */
export function boundVector(point, components, declaredBasis = null, options = {}) {
  const checked = checkComponents(components, declaredBasis, { dimension: options.dimension ?? 3, physicalDimension: options.physicalDimension ?? null, unit: options.unit ?? null });
  if (checked.status === VECTOR_STATUS.VECTOR_REFUSED) return checked;
  const dimension = options.dimension ?? 3;
  if (!Array.isArray(point) || point.length !== dimension || !point.every(Number.isFinite)) {
    return refuse(VECTOR_REASON.BOUND_POINT_INVALID, `a bound vector's point of application must be ${dimension} finite coordinates, got ${JSON.stringify(point)}`);
  }
  const v = Object.freeze({
    kind: "VECTOR", vectorKind: "BOUND_VECTOR",
    status: VECTOR_STATUS.VECTOR_VALID, reason: null, detail: null,
    components: Object.freeze([...components]), basis: declaredBasis, dimension,
    physicalDimension: checked.physical, unit: checked.unit, label: options.label ?? null,
    point: Object.freeze([...point]),
  });
  return Object.freeze({ ...v, world: toWorld(v) });
}

/** Two vectors are the same object when their kind, geometry and point agree. */
export function sameVector(a, b, { tolerance = 1e-12 } = {}) {
  if (!a || !b || a.status !== VECTOR_STATUS.VECTOR_VALID || b.status !== VECTOR_STATUS.VECTOR_VALID) return false;
  if (a.vectorKind !== b.vectorKind) return false;
  const near = (p, q) => p.every((x, i) => Math.abs(x - q[i]) <= tolerance * Math.max(1, Math.abs(x), Math.abs(q[i])));
  if (a.world == null || b.world == null) {
    // No world realisation: they are the same only within one named frame.
    if (a.basis.name !== b.basis.name || !a.basis.abstract || !b.basis.abstract) return false;
    if (!near(a.components, b.components)) return false;
  } else if (!near(a.world, b.world)) return false;
  if (a.vectorKind === "BOUND_VECTOR") return near(a.point, b.point);
  return true;                     // a free vector has no anchor to compare
}

/** The tip of a bound vector: Q = P + v, in world coordinates. */
export function tip(v) {
  if (v.status !== VECTOR_STATUS.VECTOR_VALID) return null;
  if (v.vectorKind !== "BOUND_VECTOR") {
    return refuse(VECTOR_REASON.TYPE_MISMATCH, "a free vector has no point of application, so it has no tip — anchor it first");
  }
  const blocked = needsWorld(v, "a tip in world coordinates");
  if (blocked) return blocked;
  return Object.freeze(add3(v.point, v.world));
}

/** P + v = Q. A point translated by a vector is a point. */
export function translatePoint(point, v) {
  if (!finiteTriple(point)) return refuse(VECTOR_REASON.BOUND_POINT_INVALID, `not a point: ${JSON.stringify(point)}`);
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "P + v needs a valid vector");
  const blocked = needsWorld(v, "translating a world point");
  if (blocked) return blocked;
  return Object.freeze({ kind: "POINT", coordinates: Object.freeze(add3(point, v.world)) });
}

/** Q − P = v. The difference of two points is a vector, in the world basis. */
export function displacement(from, to) {
  if (!finiteTriple(from) || !finiteTriple(to)) {
    return refuse(VECTOR_REASON.BOUND_POINT_INVALID, "Q − P needs two finite points");
  }
  return freeVector(sub3(to, from), STANDARD_BASIS, { label: "displacement" });
}

/**
 * P + Q, refused. Adding two points is not an affine operation, and the fact
 * that both are triples of numbers is exactly the confusion 11 exists to stop.
 */
export function addPoints() {
  return refuse(VECTOR_REASON.TYPE_MISMATCH, "P + Q is not defined: points form an affine space, and their sum is not a point or a vector");
}

/** A vector treated as a point, refused for the same reason from the other side. */
export function asPoint(v) {
  if (v && v.kind === "VECTOR") {
    return refuse(VECTOR_REASON.TYPE_MISMATCH, "a vector is not a point: it has no location until it is bound to one");
  }
  return refuse(VECTOR_REASON.TYPE_MISMATCH, "not a vector");
}

/** Do two vectors live in the same space, in a way that lets them be combined? */
function sameSpace(a, b) {
  if (a.dimension !== b.dimension) return VECTOR_REASON.OPERATION_SPACE_MISMATCH;
  if ((a.physicalDimension ?? null) !== (b.physicalDimension ?? null)) return VECTOR_REASON.UNIT_DIMENSION_MISMATCH;
  return null;
}

/**
 * Two vectors combine in the world frame, so vectors written in different bases
 * combine correctly — components alone would not. Two vectors in the *same*
 * abstract frame have no world realisation and combine componentwise, which is
 * legitimate because they are components in one declared frame; two different
 * abstract frames have no stated relation, so they are refused rather than
 * assumed to be the same.
 */
function combine(a, b, op, what) {
  if (a.basis.abstract || b.basis.abstract) {
    if (!a.basis.abstract || !b.basis.abstract || a.basis.name !== b.basis.name) {
      return refuse(VECTOR_REASON.OPERATION_SPACE_MISMATCH, `cannot ${what} across frames "${a.basis.name}" and "${b.basis.name}" with no stated transform between them`);
    }
    return freeVector(op(a.components, b.components), a.basis, { physicalDimension: a.physicalDimension, unit: a.unit });
  }
  return freeVector(op(a.world, b.world), STANDARD_BASIS, { physicalDimension: a.physicalDimension, unit: a.unit });
}

/**
 * u + v. Computed in the world frame, so two vectors written in different
 * bases add correctly — components alone would not.
 */
export function addVectors(a, b) {
  if (!a || !b || a.status !== VECTOR_STATUS.VECTOR_VALID || b.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_REASON.TYPE_MISMATCH, "addition needs two valid vectors");
  }
  const clash = sameSpace(a, b);
  if (clash) return refuse(clash, `cannot add: ${clash === VECTOR_REASON.UNIT_DIMENSION_MISMATCH ? `${a.physicalDimension} and ${b.physicalDimension}` : `dimensions ${a.dimension} and ${b.dimension}`}`);
  return combine(a, b, add3, "add");
}

/** u − v, in the world frame. */
export function subtractVectors(a, b) {
  if (!a || !b || a.status !== VECTOR_STATUS.VECTOR_VALID || b.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_REASON.TYPE_MISMATCH, "subtraction needs two valid vectors");
  }
  const clash = sameSpace(a, b);
  if (clash) return refuse(clash, "cannot subtract vectors that do not share a space");
  return combine(a, b, sub3, "subtract");
}

/** λv. A scalar multiple keeps the physical dimension; λ must be finite. */
export function scaleVector(v, lambda) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "scaling needs a valid vector");
  if (!Number.isFinite(lambda)) return refuse(VECTOR_REASON.COMPONENT_NON_FINITE, `the scalar is ${lambda}`);
  return v.basis.abstract
    ? freeVector(mul3(v.components, lambda), v.basis, { physicalDimension: v.physicalDimension, unit: v.unit })
    : freeVector(mul3(v.world, lambda), STANDARD_BASIS, { physicalDimension: v.physicalDimension, unit: v.unit });
}

/**
 * ‖v‖ in the Euclidean metric. Reported as a quantity of this metric layer,
 * not as something every vector space owns.
 */
export function norm(v) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) {
    return Object.freeze({ quantity: "NOT_DEFINED", value: null, reason: v?.reason ?? VECTOR_REASON.TYPE_MISMATCH });
  }
  if (v.world == null) {
    // The Euclidean norm belongs to this metric layer, not to every vector
    // space. A frame with no world realisation has declared no metric.
    return Object.freeze({ quantity: "NOT_DEFINED", value: null, reason: VECTOR_REASON.FRAME_TRANSFORM_INVALID, detail: `frame "${v.basis.name}" declares no Euclidean realisation, so it declares no norm` });
  }
  return Object.freeze({ quantity: "EUCLIDEAN_NORM", value: len3(v.world), metric: "EUCLIDEAN_3D", unit: v.unit });
}

/** Is this exactly the zero vector? Exact, with no tolerance consulted. */
export function isZero(v) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return false;
  return (v.world ?? v.components).every((x) => x === 0);
}

/**
 * v̂ = v / ‖v‖. The zero vector is valid and has norm 0; what it does not have
 * is a direction, so this refuses rather than returning anything.
 */
export function unitVector(v) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "normalisation needs a valid vector");
  if (isZero(v)) return refuse(VECTOR_REASON.NORMALIZE_ZERO, "the zero vector is valid and its norm is 0, but it has no direction to normalise to");
  const blocked = needsWorld(v, "normalisation in the Euclidean metric");
  if (blocked) return blocked;
  const n = len3(v.world);
  // A unit vector is dimensionless: the physical dimension divides out.
  return freeVector(mul3(v.world, 1 / n), STANDARD_BASIS, { physicalDimension: null, unit: null, label: "unit" });
}

/** The direction of v, refused for the zero vector under its own name. */
export function direction(v) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "direction needs a valid vector");
  if (isZero(v)) return refuse(VECTOR_REASON.ZERO_DIRECTION_UNDEFINED, "the zero vector has no direction — this is not a defect in the vector, which is valid");
  return unitVector(v);   // which reports a frame with no metric in its own words
}

/** u · v, in the Euclidean metric that 11 declares. */
export function dotProduct(a, b) {
  if (!a || !b || a.status !== VECTOR_STATUS.VECTOR_VALID || b.status !== VECTOR_STATUS.VECTOR_VALID) {
    return Object.freeze({ quantity: "NOT_DEFINED", value: null, reason: VECTOR_REASON.TYPE_MISMATCH });
  }
  if (a.dimension !== b.dimension) {
    return Object.freeze({ quantity: "NOT_DEFINED", value: null, reason: VECTOR_REASON.OPERATION_SPACE_MISMATCH });
  }
  if (a.world == null || b.world == null) {
    return Object.freeze({ quantity: "NOT_DEFINED", value: null, reason: VECTOR_REASON.FRAME_TRANSFORM_INVALID, detail: "the dot product is the Euclidean metric's, and one of these frames has no Euclidean realisation" });
  }
  return Object.freeze({ quantity: "EUCLIDEAN_DOT", value: dot3(a.world, b.world), metric: "EUCLIDEAN_3D" });
}

/**
 * u × v — a supported operation, not part of a vector's identity. It depends
 * on an oriented 3D Euclidean structure, which means it needs to know the
 * handedness of the frame the components were written in: the same geometric
 * pair in a left-handed basis would give the opposite sign if computed from
 * components alone. Computing it in the world frame is correct; computing it
 * from components without knowing the basis's orientation is refused.
 */
export function crossProduct(a, b) {
  if (!a || !b || a.status !== VECTOR_STATUS.VECTOR_VALID || b.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_REASON.TYPE_MISMATCH, "the cross product needs two valid vectors");
  }
  if (a.dimension !== 3 || b.dimension !== 3) {
    return refuse(VECTOR_REASON.OPERATION_SPACE_MISMATCH, "the cross product is defined for oriented 3-dimensional Euclidean space");
  }
  // A left-handed frame is perfectly legal and is not refused. What is refused
  // is an unknown orientation, because the same geometric pair would give the
  // opposite sign from components alone and the code must not quietly assume
  // right-handed. (GPT's narrowing, 2026-09-25.)
  for (const v of [a, b]) {
    if (!v.basis || v.basis.handedness == null) {
      return refuse(VECTOR_REASON.CROSS_REQUIRES_ORIENTED_FRAME, `frame "${v.basis?.name ?? "?"}" states no orientation; the cross product changes sign with handedness and is not assumed`);
    }
  }
  if (a.world == null || b.world == null) {
    return refuse(VECTOR_REASON.CROSS_REQUIRES_ORIENTED_FRAME, "an oriented frame with no Euclidean realisation states an orientation but no metric to take a cross product in");
  }
  // Taken in the world frame, which is oriented: the geometric result is the
  // same whichever handedness the components were written in.
  return freeVector(cross3(a.world, b.world), STANDARD_BASIS, { label: "cross" });
}

/**
 * Write the same geometric vector in another basis. The components change and
 * the arrow does not: this is the operation that V13 checks, and the reason
 * components are never stored as if they were the geometry.
 */
export function inBasis(v, target) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "needs a valid vector");
  if (!target || target.kind !== "BASIS" || target.status !== VECTOR_STATUS.VECTOR_VALID) {
    return refuse(VECTOR_REASON.FRAME_TRANSFORM_INVALID, "the target basis is missing or was refused");
  }
  if (target.abstract || v.world == null) {
    return refuse(VECTOR_REASON.FRAME_TRANSFORM_INVALID, "a change of basis needs both frames realised in the world; an abstract frame states no transform");
  }
  // Solve B c = w for c by Cramer's rule; the basis is known non-degenerate.
  const [b1, b2, b3] = target.vectors;
  const w = v.world, det = target.determinant;
  const c = [
    dot3(w, cross3(b2, b3)) / det,
    dot3(b1, cross3(w, b3)) / det,
    dot3(b1, cross3(b2, w)) / det,
  ];
  if (!c.every(Number.isFinite)) return refuse(VECTOR_REASON.FRAME_TRANSFORM_INVALID, "the transform produced a non-finite component");
  const made = v.vectorKind === "BOUND_VECTOR"
    ? boundVector(v.point, c, target, { physicalDimension: v.physicalDimension, unit: v.unit, label: v.label })
    : freeVector(c, target, { physicalDimension: v.physicalDimension, unit: v.unit, label: v.label });
  return made;
}

/**
 * Orthographic projection along a unit viewing direction d̂:
 *
 *     v_proj = v − (v·d̂) d̂
 *
 * When v is parallel to d̂ the projection has length 0 and the arrow is a point
 * on screen. That is a fact about the view, so it comes back as
 * PROJECTION_DEGENERATE_POINT with the vector unchanged beside it — the same
 * species of thing as 05 Cone's silhouette generators, and never a rejection.
 *
 * Degeneracy is judged by the dimensionless ratio ‖v_proj‖ / ‖v‖, so it
 * classifies the same way whether the vector is 1e-6 or 1e7 long.
 */
export const PROJECTION_DEGENERACY_RATIO = 1e-12;

export function projectAlong(v, viewDirection, { degeneracyRatio = PROJECTION_DEGENERACY_RATIO } = {}) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "projection needs a valid vector");
  const unplaceable = needsWorld(v, "projection onto a view plane");
  if (unplaceable) return unplaceable;
  if (!finiteTriple(viewDirection)) return refuse(VECTOR_REASON.COMPONENT_NON_FINITE, "the viewing direction must be three finite numbers");
  const dLen = len3(viewDirection);
  if (dLen === 0) return refuse(VECTOR_REASON.ZERO_DIRECTION_UNDEFINED, "the viewing direction is the zero vector, which has no direction");
  const d = mul3(viewDirection, 1 / dLen);
  const w = v.world;
  const proj = sub3(w, mul3(d, dot3(w, d)));
  const full = len3(w), projected = len3(proj);
  const ratio = full > 0 ? projected / full : 0;
  const degenerate = ratio < degeneracyRatio;
  // Both draw as a point, and for different reasons. Saying "parallel to the
  // view" of the zero vector would be false: it is not parallel to anything,
  // it has no direction at all. The status is the same because the visibility
  // outcome is the same; the note has to say which case this is.
  const zero = full === 0;
  return Object.freeze({
    status: degenerate ? PROJECTION_STATUS.PROJECTION_DEGENERATE_POINT : PROJECTION_STATUS.PROJECTED,
    projected: Object.freeze(proj),
    projectedLength: projected,
    magnitude: full,                 // the vector's own, never rewritten
    foreshortening: zero ? null : ratio,   // a ratio of 0/0 is not a ratio
    cause: degenerate ? (zero ? "ZERO_VECTOR_HAS_NO_EXTENT" : "PARALLEL_TO_VIEW") : null,
    note: !degenerate ? null
      : zero
        ? "the zero vector has no extent, so it draws as a point; it is not parallel to the view, and it is a valid vector"
        : "the vector is parallel to the view and draws as a point; the vector itself is unchanged and valid",
  });
}

/**
 * What a renderer is told, with the two lengths kept apart on purpose.
 * `geometryMagnitude` is the vector's; `glyphLength` is the arrow's. A field
 * that scales glyphs so arrows stop overlapping must never reach the first.
 */
export function glyph(v, { arrowScale = 1 } = {}) {
  if (!v || v.status !== VECTOR_STATUS.VECTOR_VALID) return refuse(VECTOR_REASON.TYPE_MISMATCH, "a glyph needs a valid vector");
  if (!Number.isFinite(arrowScale) || arrowScale <= 0) return refuse(VECTOR_REASON.COMPONENT_NON_FINITE, `arrowScale must be a positive finite number, got ${arrowScale}`);
  const unplaceable = needsWorld(v, "drawing an arrow");
  if (unplaceable) return unplaceable;
  const magnitude = len3(v.world);
  return Object.freeze({
    geometryMagnitude: magnitude,                 // the data
    glyphLength: magnitude * arrowScale,          // what is drawn
    arrowScale,
    visualOnly: true,
    anchor: v.vectorKind === "BOUND_VECTOR" ? Object.freeze([...v.point]) : Object.freeze([0, 0, 0]),
    anchorIsDisplayOnly: v.vectorKind === "FREE_VECTOR",
  });
}

/** What 11 refuses to say about a vector no matter how it was drawn. */
export const NEVER_INFERRED = Object.freeze([
  "what the vector represents — force, velocity, displacement or anything else",
  "a physical dimension or unit that was not declared",
  "a basis, when only components were given",
  "a point of application for a free vector",
  "a magnitude read back from the drawn arrow",
]);
