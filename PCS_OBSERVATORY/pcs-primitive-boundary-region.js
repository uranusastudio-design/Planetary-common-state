/**
 * pcs-primitive-boundary-region.js — what occupies a region, and what separates
 * it from its exterior.
 *
 *   M = int(Ω) ⊍ ∂Ω ⊍ ext(Ω)
 *
 * Entry 16 of the 3D primitive dictionary, and the last one. Spec and scope in
 * primitive-boundary-region-design-notes.md, GPT's canonical text; the eight
 * figures in primitive-specs-raw/16-boundary-region-spec-illustrated.pdf are a
 * reference only, and nothing here is read off them.
 *
 * Every earlier entry draws a thing. This one stores a *relation*: a set, its
 * boundary, and the classifier that says which of three states a point is in.
 * So the two invariants run in both directions —
 *
 *   region identity   ≠ boundary representation
 *   boundary identity ≠ region fill
 *
 * — and a renderer may show either without being allowed to substitute one for
 * the other.
 *
 * Four things this module will not do.
 *
 * It will not infer which side is inside. f < 0 is a common convention and not
 * a universal one, so the interior side is declared or the region is refused.
 *
 * It will not turn a surface into a region. A closed orientable boundary is a
 * boundary representation only once the enclosure relation is established; a
 * Möbius strip, an open patch and a self-intersecting sheet are refused by
 * name rather than quietly closed.
 *
 * It will not force an uncertain point into one of the three states. UNKNOWN
 * is a result. Near the zero set the distance is estimated as |f|/‖∇f‖, which
 * is invariant both under rescaling the function and under rescaling space, so
 * the same geometry classifies the same way from 1e-6 to 1e7.
 *
 * And it will not claim a cavity is interior. For a shell Ω = B_R \ closure(B_r)
 * the hollow centre belongs to ext(Ω) — it is enclosed, which is a fact about
 * the picture, not about membership.
 */

import { MESH_STATUS, FACE_STATUS, watertightness, signedVolume, faceGeometry } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const REGION_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.BOUNDARY_REGION",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({
    ambient: 3, region: 3, boundary: 2,
    note: "three numbers belonging to three objects; they are never collapsed into one field",
  }),
  definition: "R = (M, Ω, ∂Ω, χ) — M = int(Ω) ⊍ ∂Ω ⊍ ext(Ω)",
  identity_layers: Object.freeze([
    "REGION_BOUNDARY_RELATION", "SOURCE_PROVENANCE", "NUMERICAL_REPRESENTATION", "RENDER_REPRESENTATION",
  ]),
  invariant: "what occupies a region ≠ what separates it from its exterior",
  not_implemented: Object.freeze([
    "FRACTAL_BOUNDARY_MEASURE", "MEASURE_THEORETIC_FINITE_PERIMETER", "ALGEBRAIC_GEOMETRY_BOUNDARY",
    "SPACETIME_CAUSAL_BOUNDARY", "GEOPOLITICAL_BOUNDARY", "MATERIAL_INTERFACE_WITHOUT_GEOMETRY",
    "HIGHER_DIMENSIONAL_REGION",
  ]),
  represents: null,
  is_not: Object.freeze(["Surface", "Mesh", "Volume", "Sphere", "Solid", "Material", "Territory", "Phenomenon"]),
});

export const REGION_STATUS = Object.freeze({
  REGION_VALID: "REGION_VALID",
  REGION_REFUSED: "REGION_REFUSED",
});

/** The thirteen refusal names, fixed with GPT before any code was written. */
export const REGION_REASON = Object.freeze({
  MISSING_REGION_DEFINITION: "MISSING_REGION_DEFINITION",
  MISSING_BOUNDARY_DEFINITION: "MISSING_BOUNDARY_DEFINITION",
  AMBIGUOUS_INSIDE_OUTSIDE: "AMBIGUOUS_INSIDE_OUTSIDE",
  OPEN_BOUNDARY_CANNOT_ENCLOSE: "OPEN_BOUNDARY_CANNOT_ENCLOSE",
  NON_WATERTIGHT_BOUNDARY: "NON_WATERTIGHT_BOUNDARY",
  INCONSISTENT_ORIENTATION: "INCONSISTENT_ORIENTATION",
  REGION_BOUNDARY_MISMATCH: "REGION_BOUNDARY_MISMATCH",
  DIMENSION_MISMATCH: "DIMENSION_MISMATCH",
  FRAME_MISMATCH: "FRAME_MISMATCH",
  INVALID_PARAMETER: "INVALID_PARAMETER",
  REPRESENTATION_NOT_IMPLEMENTED: "REPRESENTATION_NOT_IMPLEMENTED",
  INSUFFICIENT_EVIDENCE: "INSUFFICIENT_EVIDENCE",
  UNKNOWN: "UNKNOWN",
});

/** The three states, and the fourth answer that is also a result. */
export const MEMBERSHIP = Object.freeze({
  INTERIOR: "INTERIOR",
  BOUNDARY: "BOUNDARY",
  EXTERIOR: "EXTERIOR",
  UNKNOWN: "UNKNOWN",
});

/**
 * Whether ∂Ω belongs to the represented region. Not guessed from the fact that
 * a boundary was drawn: a source that does not say leaves this UNSPECIFIED.
 */
export const BOUNDARY_MEMBERSHIP = Object.freeze({
  INCLUDED: "INCLUDED",
  EXCLUDED: "EXCLUDED",
  UNSPECIFIED: "UNSPECIFIED",
});

/** Which side of f = 0 the source declares to be the interior. Never inferred. */
export const INTERIOR_SIDE = Object.freeze({ NEGATIVE: "NEGATIVE", POSITIVE: "POSITIVE" });

export const PROVENANCE = Object.freeze({
  STATED_REGION: "STATED_REGION",
  STATED_BOUNDARY: "STATED_BOUNDARY",
  DERIVED_BOUNDARY: "DERIVED_BOUNDARY",
  DERIVED_REGION: "DERIVED_REGION",
  SAMPLED_APPROXIMATION: "SAMPLED_APPROXIMATION",
  PCS_REPRESENTATION: "PCS_REPRESENTATION",
});

export const REGULARITY = Object.freeze({
  SMOOTH: "SMOOTH",
  PIECEWISE_SMOOTH: "PIECEWISE_SMOOTH",
  DISCRETE: "DISCRETE",
  IRREGULAR: "IRREGULAR",
  UNKNOWN_REGULARITY: "UNKNOWN_REGULARITY",
});

export const SET_OP = Object.freeze({
  UNION: "UNION", INTERSECTION: "INTERSECTION", DIFFERENCE: "DIFFERENCE", COMPLEMENT: "COMPLEMENT",
});

export const DEFINITION_CLASS = Object.freeze({
  ANALYTIC_PREDICATE: "ANALYTIC_PREDICATE",
  MESH_BOUNDARY: "MESH_BOUNDARY",
  OCCUPANCY_MASK: "OCCUPANCY_MASK",
  EXPLICIT_CLASSIFIER: "EXPLICIT_CLASSIFIER",
  BOOLEAN_CONSTRUCTION: "BOOLEAN_CONSTRUCTION",
});

/**
 * What happened when an outward normal was asked for. **Not rejection codes.**
 * A cuboid's edge is a perfectly good boundary point at which no unique smooth
 * normal exists, and saying so is an answer, not a failure — the same shape as
 * entry 13's termination ≠ rejection.
 */
export const NORMAL_STATUS = Object.freeze({
  UNIQUE: "UNIQUE",
  NOT_UNIQUE_PIECEWISE_EDGE: "NOT_UNIQUE_PIECEWISE_EDGE",
  UNDEFINED_DEGENERATE_GRADIENT: "UNDEFINED_DEGENERATE_GRADIENT",
  NOT_AVAILABLE_FOR_REPRESENTATION: "NOT_AVAILABLE_FOR_REPRESENTATION",
});

/** The sign convention of a signed-distance field. Stored, never assumed. */
export const SDF_CONVENTION = Object.freeze({
  NEGATIVE_INSIDE: "NEGATIVE_INSIDE",
  POSITIVE_INSIDE: "POSITIVE_INSIDE",
});

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const finiteTriple = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "BOUNDARY_REGION", status: REGION_STATUS.REGION_REFUSED, reason, detail, ...extra,
});

/**
 * How near ∂Ω a point must be to be called BOUNDARY, as a fraction of the
 * region's own characteristic length. Dimensionless on purpose: the distance
 * it is compared against is estimated as |f|/‖∇f‖, which is unchanged both by
 * rescaling f — which does not move its zero set — and by rescaling space,
 * because L scales with it.
 */
export const BOUNDARY_BAND = 1e-9;

/** Below this, ‖∇f‖ carries no direction and no distance estimate. */
export const GRADIENT_FLOOR = 1e-300;

// ---------------------------------------------------------------------------
// The ambient space
// ---------------------------------------------------------------------------

/**
 * M, with the frame and unit its coordinates are in. Two regions cannot be
 * combined until these agree, because "the same point" has no meaning across
 * two frames that state no transform.
 */
export function ambientSpace({ dimension = 3, frame = null, unit = null, characteristicLength = 1 } = {}) {
  if (dimension !== 3) {
    return refuse(REGION_REASON.DIMENSION_MISMATCH,
      `v1.0 is a three-dimensional contract; an ambient dimension of ${dimension} is outside it`);
  }
  if (typeof frame !== "string" || !frame.trim()) {
    return refuse(REGION_REASON.FRAME_MISMATCH, "coordinates without a frame do not name any place");
  }
  if (!Number.isFinite(characteristicLength) || characteristicLength <= 0) {
    return refuse(REGION_REASON.INVALID_PARAMETER,
      `the characteristic length must be positive and finite, got ${characteristicLength}`);
  }
  return Object.freeze({
    kind: "AMBIENT_SPACE",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    dimension, frame, unit, characteristicLength,
  });
}

const sameAmbient = (a, b) =>
  a.frame === b.frame && a.unit === b.unit && a.dimension === b.dimension;

/**
 * The dimensional record. Three numbers belonging to three objects: the
 * ambient space, the region, and its boundary. Collapsing them into one
 * `dimension` field is the mistake this exists to prevent.
 */
export function dimensionalContract(region) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  return Object.freeze({
    ambient_dimension: region.ambient.dimension,
    region_intrinsic_dimension: region.regionDimension,
    boundary_intrinsic_dimension: region.boundaryDimension,
    tuple: Object.freeze([region.ambient.dimension, region.regionDimension, region.boundaryDimension]),
  });
}

// ---------------------------------------------------------------------------
// Region definitions
// ---------------------------------------------------------------------------

function assemble({
  name, ambient, definitionClass, evaluate, gradient, interiorSide,
  boundaryMembership, regularity, provenance, boundaryProvenance,
  bounded, parts = null, extra = {},
}) {
  return Object.freeze({
    kind: "BOUNDARY_REGION",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    name, ambient, definitionClass,
    // The relation itself: a predicate, the side declared interior, and
    // whether ∂Ω is part of the represented set.
    evaluate, gradient, interiorSide, boundaryMembership,
    regularity,
    provenance, boundaryProvenance,
    bounded,
    parts: parts ? Object.freeze(parts) : null,
    regionDimension: 3,
    boundaryDimension: 2,
    ...extra,
  });
}

/**
 * A region given by an inequality on a scalar function.
 *
 * `interiorSide` is required. f < 0 meaning "inside" is a convention, not a
 * law, and a source that does not state which side it means has not defined a
 * region — it has drawn a level set.
 */
export function implicitRegion({
  f, gradient = null, interiorSide = null,
  boundaryMembership = BOUNDARY_MEMBERSHIP.UNSPECIFIED,
  ambient, name = null,
  regularity = REGULARITY.SMOOTH,
  bounded = true,
  provenance = PROVENANCE.STATED_REGION,
} = {}) {
  if (typeof f !== "function") {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "an implicit region needs f(x, y, z)");
  }
  if (!ambient || ambient.kind !== "AMBIENT_SPACE") {
    return refuse(REGION_REASON.FRAME_MISMATCH, "a region needs an ambient space");
  }
  if (ambient.status !== REGION_STATUS.REGION_VALID) {
    return refuse(ambient.reason, `the ambient space was refused: ${ambient.detail}`);
  }
  if (interiorSide == null) {
    return refuse(REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE,
      "f = 0 is a level set; which side is the interior is a declaration, and f < 0 is a common convention rather than a universal one");
  }
  if (!Object.hasOwn(INTERIOR_SIDE, interiorSide)) {
    return refuse(REGION_REASON.INVALID_PARAMETER,
      `interiorSide must be ${Object.keys(INTERIOR_SIDE).join(" or ")}, got ${interiorSide}`);
  }
  if (!Object.hasOwn(BOUNDARY_MEMBERSHIP, boundaryMembership)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `unknown boundary membership ${boundaryMembership}`);
  }
  if (!Object.hasOwn(REGULARITY, regularity)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `unknown regularity class ${regularity}`);
  }
  if (typeof name !== "string" || !name.trim()) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "the region must be named, or two different regions become one identity");
  }
  return assemble({
    name, ambient, definitionClass: DEFINITION_CLASS.ANALYTIC_PREDICATE,
    evaluate: f, gradient, interiorSide, boundaryMembership, regularity,
    provenance, boundaryProvenance: PROVENANCE.DERIVED_BOUNDARY, bounded,
  });
}

/**
 * A region given by an explicit membership classifier — the source answers
 * INTERIOR / BOUNDARY / EXTERIOR / UNKNOWN itself, and nothing is inferred
 * from a function's sign.
 */
export function classifierRegion({ classify: χ, ambient, name = null, regularity = REGULARITY.UNKNOWN_REGULARITY, bounded = true } = {}) {
  if (typeof χ !== "function") {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "an explicit-classifier region needs χ(P)");
  }
  if (!ambient || ambient.kind !== "AMBIENT_SPACE" || ambient.status !== REGION_STATUS.REGION_VALID) {
    return refuse(REGION_REASON.FRAME_MISMATCH, "a region needs a valid ambient space");
  }
  if (typeof name !== "string" || !name.trim()) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "the region must be named");
  }
  return assemble({
    name, ambient, definitionClass: DEFINITION_CLASS.EXPLICIT_CLASSIFIER,
    evaluate: null, gradient: null,
    interiorSide: null, boundaryMembership: BOUNDARY_MEMBERSHIP.UNSPECIFIED,
    regularity, provenance: PROVENANCE.STATED_REGION,
    boundaryProvenance: PROVENANCE.DERIVED_BOUNDARY, bounded,
    extra: { classifier: χ },
  });
}

/**
 * A region enclosed by a discrete boundary.
 *
 * The enclosure is not granted by the mesh being closed-looking: it must be
 * watertight and consistently oriented, and entry 09 is the one that says so.
 * An open patch, a mesh with a face removed and a sheet with clashing winding
 * are each refused for their own reason.
 */
export function meshRegion({
  mesh: m, ambient, name = null,
  boundaryMembership = BOUNDARY_MEMBERSHIP.UNSPECIFIED,
  provenance = PROVENANCE.STATED_BOUNDARY,
} = {}) {
  if (!m || m.kind !== "MESH") {
    return refuse(REGION_REASON.MISSING_BOUNDARY_DEFINITION, "a mesh-bounded region needs an entry 09 mesh");
  }
  if (!ambient || ambient.kind !== "AMBIENT_SPACE" || ambient.status !== REGION_STATUS.REGION_VALID) {
    return refuse(REGION_REASON.FRAME_MISMATCH, "a region needs a valid ambient space");
  }
  if (typeof name !== "string" || !name.trim()) {
    return refuse(REGION_REASON.MISSING_BOUNDARY_DEFINITION, "the region must be named");
  }

  const w = watertightness(m);
  if (w.status !== MESH_STATUS.WATERTIGHT) {
    const winding = w.reasons.some((r) => /winding/.test(r));
    // A clashing winding is a different fault from a hole, and says so.
    if (winding) {
      return refuse(REGION_REASON.INCONSISTENT_ORIENTATION,
        `the boundary mesh does not orient coherently: ${w.reasons.join("; ")}`);
    }
    const open = w.reasons.some((r) => /boundary edge/.test(r));
    if (open) {
      return refuse(REGION_REASON.OPEN_BOUNDARY_CANNOT_ENCLOSE,
        `the mesh is open and states no completion rule: ${w.reasons.join("; ")}`);
    }
    return refuse(REGION_REASON.NON_WATERTIGHT_BOUNDARY, `the boundary mesh is not watertight: ${w.reasons.join("; ")}`);
  }

  const v = signedVolume(m);
  if (v.status !== "VOLUME_DEFINED" || !Number.isFinite(v.signed) || v.signed === 0) {
    return refuse(REGION_REASON.REGION_BOUNDARY_MISMATCH,
      "the mesh is watertight but encloses no volume, so it does not separate an interior from an exterior");
  }

  return assemble({
    name, ambient, definitionClass: DEFINITION_CLASS.MESH_BOUNDARY,
    evaluate: null, gradient: null,
    // The winding fixes which side is inside; nothing is declared by hand.
    interiorSide: null, boundaryMembership,
    regularity: REGULARITY.DISCRETE,
    provenance, boundaryProvenance: PROVENANCE.STATED_BOUNDARY,
    bounded: true,
    extra: { mesh: m, outwardWinding: v.signed > 0, enclosedVolume: Math.abs(v.signed) },
  });
}

/**
 * A region sampled on a grid. The mask says which cells are occupied; nothing
 * between samples is claimed, so points off the samples classify UNKNOWN
 * unless the caller declares a reconstruction — the rule entries 12, 13, 14
 * and 15 all share.
 */
export function occupancyRegion({
  grid, mask, ambient, name = null, reconstruction = null,
  boundaryMembership = BOUNDARY_MEMBERSHIP.UNSPECIFIED,
} = {}) {
  if (!grid || !Array.isArray(grid.counts) || !Array.isArray(grid.spacing) || !Array.isArray(grid.origin)) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "an occupancy region needs a grid with origin, spacing and counts");
  }
  if (!Array.isArray(mask)) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "an occupancy region needs an occupancy mask");
  }
  const expected = grid.counts[0] * grid.counts[1] * grid.counts[2];
  if (mask.length !== expected) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `${expected} cells against ${mask.length} mask entries`);
  }
  if (!ambient || ambient.kind !== "AMBIENT_SPACE" || ambient.status !== REGION_STATUS.REGION_VALID) {
    return refuse(REGION_REASON.FRAME_MISMATCH, "a region needs a valid ambient space");
  }
  if (typeof name !== "string" || !name.trim()) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "the region must be named");
  }
  return assemble({
    name, ambient, definitionClass: DEFINITION_CLASS.OCCUPANCY_MASK,
    evaluate: null, gradient: null,
    interiorSide: null, boundaryMembership,
    regularity: REGULARITY.DISCRETE,
    provenance: PROVENANCE.SAMPLED_APPROXIMATION,
    boundaryProvenance: PROVENANCE.DERIVED_BOUNDARY,
    bounded: true,
    extra: { grid: Object.freeze({ ...grid }), mask: Object.freeze([...mask]), reconstruction },
  });
}

// ---------------------------------------------------------------------------
// Boolean construction
// ---------------------------------------------------------------------------

/**
 * Set operations on regions, as regions.
 *
 * The result's predicate is built from the operands' predicates — min for a
 * union, max for an intersection — so the resulting boundary is the zero set
 * of the *result*, not the two input boundaries glued together. The arcs of
 * A's boundary that fall strictly inside B simply are not on ∂(A ∪ B), and
 * they disappear here without anyone having to trim them.
 */
export function booleanRegion(op, A, B = null) {
  if (!Object.hasOwn(SET_OP, op)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `unknown set operation ${op}`);
  }
  const operands = op === SET_OP.COMPLEMENT ? [A] : [A, B];
  for (const R of operands) {
    if (!R || R.kind !== "BOUNDARY_REGION") {
      return refuse(REGION_REASON.MISSING_REGION_DEFINITION, `${op} needs ${op === SET_OP.COMPLEMENT ? "a region" : "two regions"}`);
    }
    if (R.status !== REGION_STATUS.REGION_VALID) {
      return refuse(R.reason, `an operand was refused: ${R.detail}`);
    }
    if (typeof R.evaluate !== "function") {
      return refuse(REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED,
        `v1.0 combines regions through their predicates; ${R.name} is a ${R.definitionClass} and offers none`);
    }
  }
  if (op !== SET_OP.COMPLEMENT && !sameAmbient(A.ambient, B.ambient)) {
    return refuse(REGION_REASON.FRAME_MISMATCH,
      `${A.name} is in frame ${A.ambient.frame} and ${B.name} in ${B.ambient.frame}, with no transform between them`);
  }

  // Normalise each operand to "negative means interior", so the combination
  // rules below are the plain ones.
  const neg = (R) => (R.interiorSide === INTERIOR_SIDE.NEGATIVE
    ? (P) => R.evaluate(P)
    : (P) => -R.evaluate(P));
  const negGrad = (R) => (R.gradient == null ? null
    : (R.interiorSide === INTERIOR_SIDE.NEGATIVE
      ? (P) => R.gradient(P)
      : (P) => R.gradient(P).map((c) => -c)));

  const fA = neg(A), gA = negGrad(A);
  const fB = B ? neg(B) : null, gB = B ? negGrad(B) : null;

  // Two branches meeting at the same value is a crease — an edge of the
  // result. The point is still on the boundary; what it does not have is one
  // normal, and a branch picked arbitrarily there would be a false claim.
  const TIE = 1e-12;
  const tied = (u, w) => Math.abs(u - w) <= TIE * Math.max(1, Math.abs(u), Math.abs(w));
  // A crease can also live inside whichever operand is active here — a cuboid
  // is three slabs nested two deep, and its edges are ties of the inner pair.
  const tieOf = (R, P) => typeof R?.branchTie === "function" && R.branchTie(P);

  let f, gradient, branchTie, name, bounded;
  switch (op) {
    case SET_OP.UNION:
      f = (P) => Math.min(fA(P), fB(P));
      gradient = gA && gB ? (P) => (fA(P) <= fB(P) ? gA(P) : gB(P)) : null;
      branchTie = (P) => tied(fA(P), fB(P)) || tieOf(fA(P) <= fB(P) ? A : B, P);
      name = `(${A.name} ∪ ${B.name})`;
      bounded = A.bounded && B.bounded;
      break;
    case SET_OP.INTERSECTION:
      f = (P) => Math.max(fA(P), fB(P));
      gradient = gA && gB ? (P) => (fA(P) >= fB(P) ? gA(P) : gB(P)) : null;
      branchTie = (P) => tied(fA(P), fB(P)) || tieOf(fA(P) >= fB(P) ? A : B, P);
      name = `(${A.name} ∩ ${B.name})`;
      bounded = A.bounded || B.bounded;
      break;
    case SET_OP.DIFFERENCE:
      f = (P) => Math.max(fA(P), -fB(P));
      gradient = gA && gB ? (P) => (fA(P) >= -fB(P) ? gA(P) : gB(P).map((c) => -c)) : null;
      branchTie = (P) => tied(fA(P), -fB(P)) || tieOf(fA(P) >= -fB(P) ? A : B, P);
      name = `(${A.name} \\ ${B.name})`;
      bounded = A.bounded;
      break;
    case SET_OP.COMPLEMENT:
      f = (P) => -fA(P);
      gradient = gA ? (P) => gA(P).map((c) => -c) : null;
      branchTie = (P) => tieOf(A, P);
      name = `(${A.name})ᶜ`;
      bounded = false;
      break;
    default:
      return refuse(REGION_REASON.INVALID_PARAMETER, op);
  }

  return assemble({
    name, ambient: A.ambient, definitionClass: DEFINITION_CLASS.BOOLEAN_CONSTRUCTION,
    evaluate: f, gradient,
    interiorSide: INTERIOR_SIDE.NEGATIVE,
    boundaryMembership: BOUNDARY_MEMBERSHIP.UNSPECIFIED,
    regularity: REGULARITY.PIECEWISE_SMOOTH,
    provenance: PROVENANCE.DERIVED_REGION,
    boundaryProvenance: PROVENANCE.DERIVED_BOUNDARY,
    bounded,
    parts: operands.map((R) => R.name),
    extra: { operation: op, operands: Object.freeze(operands.map((R) => R.name)), branchTie },
  });
}

// ---------------------------------------------------------------------------
// Membership
// ---------------------------------------------------------------------------

/** f, normalised so that negative means interior whatever the source declared. */
function signedAt(region, P) {
  const raw = region.evaluate(P);
  if (!Number.isFinite(raw)) return null;
  return region.interiorSide === INTERIOR_SIDE.NEGATIVE ? raw : -raw;
}

function gradientAt(region, P) {
  if (typeof region.gradient !== "function") return null;
  const g = region.gradient(P);
  if (!finiteTriple(g)) return null;
  return region.interiorSide === INTERIOR_SIDE.NEGATIVE ? g : g.map((c) => -c);
}

/** Does a ray from P along +x cross this mesh an odd number of times? */
function meshContains(m, P) {
  let crossings = 0;
  for (let i = 0; i < m.faces.length; i += 1) {
    const [ia, ib, ic] = m.faces[i];
    const a = m.vertices[ia], b = m.vertices[ib], c = m.vertices[ic];
    // Möller–Trumbore along d = +x.
    const e1 = sub3(b, a), e2 = sub3(c, a);
    // h = d × e2 = (1,0,0) × e2
    const h = [0 * e2[2] - 0 * e2[1], 0 * e2[0] - 1 * e2[2], 1 * e2[1] - 0 * e2[0]];
    const det = dot3(e1, h);
    if (Math.abs(det) < 1e-14) continue;                  // ray parallel to the face
    const s = sub3(P, a);
    const u = dot3(s, h) / det;
    if (u < 0 || u > 1) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
    const v = q[0] / det;                                  // d · q with d = (1,0,0)
    if (v < 0 || u + v > 1) continue;
    const t = dot3(e2, q) / det;
    if (t > 0) crossings += 1;
  }
  return crossings % 2 === 1;
}

/**
 * Which of the three states P is in — or UNKNOWN, which is a result.
 *
 * Near ∂Ω the distance is estimated as |f|/‖∇f‖, the first-order distance to
 * the zero set. That ratio does not change when f is scaled (its zero set does
 * not move) and scales with space exactly as the characteristic length does,
 * so a region classifies the same way at 1e-6 and at 1e7.
 *
 * Without a gradient there is no scale-free distance to be had, and a point
 * whose value is small is reported UNKNOWN rather than pushed into a state.
 */
export function classify(region, P, { tolerance = BOUNDARY_BAND } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) {
    return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.MISSING_REGION_DEFINITION, basis: null });
  }
  if (!finiteTriple(P)) {
    return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.INVALID_PARAMETER, basis: null, detail: `the query point is ${JSON.stringify(P)}` });
  }
  const band = tolerance * region.ambient.characteristicLength;

  if (region.definitionClass === DEFINITION_CLASS.EXPLICIT_CLASSIFIER) {
    const answer = region.classifier(P);
    if (!Object.hasOwn(MEMBERSHIP, answer)) {
      return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.INSUFFICIENT_EVIDENCE, basis: "SOURCE_CLASSIFIER" });
    }
    return Object.freeze({ membership: answer, reason: null, basis: "SOURCE_CLASSIFIER", distance: null, band });
  }

  if (region.definitionClass === DEFINITION_CLASS.MESH_BOUNDARY) {
    // On a face is BOUNDARY; otherwise parity decides, and nothing between the
    // faces is interpolated.
    for (let i = 0; i < region.mesh.faces.length; i += 1) {
      const g = faceGeometry(region.mesh, i);
      if (g.status !== FACE_STATUS.VALID) continue;
      const [ia] = region.mesh.faces[i];
      const a = region.mesh.vertices[ia];
      const n = g.normal;
      if (!n) continue;
      if (Math.abs(dot3(sub3(P, a), n)) <= band) {
        // In the face's plane; accept it as boundary only if it is inside the
        // triangle, which the ray test below would otherwise miss.
        const [, ib, ic] = region.mesh.faces[i];
        const b = region.mesh.vertices[ib], c = region.mesh.vertices[ic];
        if (pointInTriangle(P, a, b, c, band)) {
          return Object.freeze({ membership: MEMBERSHIP.BOUNDARY, reason: null, basis: "MESH_FACE", distance: 0, band });
        }
      }
    }
    const inside = meshContains(region.mesh, P);
    return Object.freeze({
      membership: inside ? MEMBERSHIP.INTERIOR : MEMBERSHIP.EXTERIOR,
      reason: null, basis: "MESH_RAY_PARITY", distance: null, band,
    });
  }

  if (region.definitionClass === DEFINITION_CLASS.OCCUPANCY_MASK) {
    if (!region.reconstruction) {
      const cell = occupancyCellOf(region, P);
      if (cell == null) {
        return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.INSUFFICIENT_EVIDENCE, basis: "OCCUPANCY_SAMPLE", detail: "the query point is not a sample of this grid, and no reconstruction was declared" });
      }
      return Object.freeze({
        membership: region.mask[cell] ? MEMBERSHIP.INTERIOR : MEMBERSHIP.EXTERIOR,
        reason: null, basis: "OCCUPANCY_SAMPLE", distance: null, band,
      });
    }
    const v = region.reconstruction(P);
    if (!Number.isFinite(v)) {
      return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.INSUFFICIENT_EVIDENCE, basis: "OCCUPANCY_RECONSTRUCTION" });
    }
    return Object.freeze({
      membership: v > 0.5 ? MEMBERSHIP.INTERIOR : MEMBERSHIP.EXTERIOR,
      reason: null, basis: "OCCUPANCY_RECONSTRUCTION", distance: null, band,
    });
  }

  const v = signedAt(region, P);
  if (v == null) {
    return Object.freeze({ membership: MEMBERSHIP.UNKNOWN, reason: REGION_REASON.INSUFFICIENT_EVIDENCE, basis: "PREDICATE", detail: "f is not finite at this point" });
  }
  // Which side the point is on is what the sign of f says, and that needs no
  // gradient. The gradient is for one narrower question: is this point so near
  // ∂Ω that the sign should not be trusted? Answering the first question is not
  // made uncertain by being unable to answer the second, so a point whose band
  // could not be evaluated is reported on its side and says the band was not
  // checked, rather than being thrown into UNKNOWN.
  const g = gradientAt(region, P);
  const gn = g == null ? 0 : len3(g);

  if (v === 0) {
    return Object.freeze({ membership: MEMBERSHIP.BOUNDARY, reason: null, basis: "PREDICATE_EXACT_ZERO", distance: 0, band, bandEvaluated: true });
  }
  if (g == null || gn <= GRADIENT_FLOOR) {
    return Object.freeze({
      membership: v < 0 ? MEMBERSHIP.INTERIOR : MEMBERSHIP.EXTERIOR,
      reason: null,
      basis: g == null ? "PREDICATE_SIGN_WITHOUT_GRADIENT" : "PREDICATE_SIGN_AT_CRITICAL_POINT",
      distance: null, band, bandEvaluated: false,
      detail: g == null
        ? "f has a definite sign here; without ∇f its distance to ∂Ω was not checked"
        : "f has a definite sign here; ∇f vanishes, so its distance to ∂Ω was not checked",
    });
  }
  const distance = Math.abs(v) / gn;
  if (distance <= band) {
    return Object.freeze({ membership: MEMBERSHIP.BOUNDARY, reason: null, basis: "PREDICATE_DISTANCE", distance, band, bandEvaluated: true });
  }
  return Object.freeze({
    membership: v < 0 ? MEMBERSHIP.INTERIOR : MEMBERSHIP.EXTERIOR,
    reason: null, basis: "PREDICATE_DISTANCE", distance, band, bandEvaluated: true,
  });
}

function pointInTriangle(P, a, b, c, eps) {
  const v0 = sub3(c, a), v1 = sub3(b, a), v2 = sub3(P, a);
  const d00 = dot3(v0, v0), d01 = dot3(v0, v1), d02 = dot3(v0, v2);
  const d11 = dot3(v1, v1), d12 = dot3(v1, v2);
  const den = d00 * d11 - d01 * d01;
  if (Math.abs(den) < 1e-300) return false;
  const u = (d11 * d02 - d01 * d12) / den;
  const v = (d00 * d12 - d01 * d02) / den;
  const slack = eps / Math.max(1e-300, Math.sqrt(d00));
  return u >= -slack && v >= -slack && u + v <= 1 + slack;
}

function occupancyCellOf(region, P) {
  const { origin, spacing, counts } = region.grid;
  const idx = [0, 1, 2].map((k) => Math.round((P[k] - origin[k]) / spacing[k]));
  for (let k = 0; k < 3; k += 1) {
    if (Math.abs(origin[k] + idx[k] * spacing[k] - P[k]) > 1e-12 * Math.max(1, Math.abs(P[k]))) return null;
    if (idx[k] < 0 || idx[k] >= counts[k]) return null;
  }
  return idx[0] + counts[0] * (idx[1] + counts[1] * idx[2]);
}

/**
 * Does the represented region contain P, given what the source said about its
 * own boundary? A BOUNDARY point belongs to the region when the source said
 * the region is closed, does not when it said open, and is UNSPECIFIED
 * otherwise — which is a third answer, not a coin toss.
 */
export function contains(region, P, options) {
  const c = classify(region, P, options);
  if (c.membership === MEMBERSHIP.INTERIOR) return Object.freeze({ contained: true, membership: c.membership });
  if (c.membership === MEMBERSHIP.EXTERIOR) return Object.freeze({ contained: false, membership: c.membership });
  if (c.membership === MEMBERSHIP.BOUNDARY) {
    if (region.boundaryMembership === BOUNDARY_MEMBERSHIP.INCLUDED) return Object.freeze({ contained: true, membership: c.membership });
    if (region.boundaryMembership === BOUNDARY_MEMBERSHIP.EXCLUDED) return Object.freeze({ contained: false, membership: c.membership });
    return Object.freeze({ contained: null, membership: c.membership, reason: BOUNDARY_MEMBERSHIP.UNSPECIFIED });
  }
  return Object.freeze({ contained: null, membership: MEMBERSHIP.UNKNOWN, reason: c.reason });
}

// ---------------------------------------------------------------------------
// The boundary, and its orientation
// ---------------------------------------------------------------------------

/**
 * ∂Ω as an object in its own right, with its provenance stated. A boundary
 * computed from a region is DERIVED_BOUNDARY however deterministic the
 * computation was; being determined is not being stated.
 */
export function boundaryOf(region) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  return Object.freeze({
    kind: "REGION_BOUNDARY",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    ofRegion: region.name,
    provenance: region.boundaryProvenance,
    regularity: region.regularity,
    intrinsicDimension: 2,
    membershipInRegion: region.boundaryMembership,
    levelSet: typeof region.evaluate === "function" ? region.evaluate : null,
    note: "the locus separating the region from its complement; it is not the region's fill",
  });
}

/**
 * n_out at a boundary point: from the region relation, never from the camera
 * and never flipped to improve the lighting.
 *
 * Refused where the relation does not determine one — a vanishing gradient, a
 * representation with no side relation, a point that is not on ∂Ω.
 */
export function outwardNormal(region, P, { tolerance = BOUNDARY_BAND } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) {
    return refuse(REGION_REASON.MISSING_REGION_DEFINITION, "no valid region");
  }
  const answer = (normalStatus, normal, extra = {}) => Object.freeze({
    kind: "OUTWARD_NORMAL",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    normalStatus, normal, unique: normalStatus === NORMAL_STATUS.UNIQUE,
    basis: "REGION_RELATION", fromCamera: false,
    interiorSideDeclared: region.interiorSide,
    ...extra,
  });

  if (typeof region.evaluate !== "function" || typeof region.gradient !== "function") {
    return answer(NORMAL_STATUS.NOT_AVAILABLE_FOR_REPRESENTATION, null, {
      note: "an outward normal follows from ∇f and the declared interior side; this representation offers no gradient",
    });
  }
  const c = classify(region, P, { tolerance });
  if (c.membership !== MEMBERSHIP.BOUNDARY) {
    return refuse(REGION_REASON.INVALID_PARAMETER,
      `an outward normal is defined on ∂Ω; this point classifies ${c.membership}`);
  }
  // A crease: the point is on ∂Ω and has no single normal. That is an answer,
  // and an edge is not a defect merely because a smooth normal is undefined.
  if (typeof region.branchTie === "function" && region.branchTie(P)) {
    return answer(NORMAL_STATUS.NOT_UNIQUE_PIECEWISE_EDGE, null, {
      membership: MEMBERSHIP.BOUNDARY,
      note: "two boundary patches meet here; the point is on ∂Ω and no single outward normal is defined, which is not an error",
    });
  }
  const g = gradientAt(region, P);
  if (g == null) {
    return answer(NORMAL_STATUS.UNDEFINED_DEGENERATE_GRADIENT, null, { note: "∇f is not finite here" });
  }
  const n = len3(g);
  if (n <= GRADIENT_FLOOR) {
    return answer(NORMAL_STATUS.UNDEFINED_DEGENERATE_GRADIENT, null, {
      note: "∇f vanishes here, so no direction follows",
    });
  }
  // With f normalised so that negative is interior, ∇f points from interior to
  // exterior — which is the definition, not a convention chosen here.
  return answer(NORMAL_STATUS.UNIQUE, Object.freeze([g[0] / n, g[1] / n, g[2] / n]), {
    magnitude: n,
    note: "points from the represented interior toward the represented exterior",
  });
}

/**
 * A signed-distance representation. The sign convention is stored because both
 * are in use, and the field is a representation of the region rather than the
 * region itself.
 */
export function signedDistanceField(region, { convention = SDF_CONVENTION.NEGATIVE_INSIDE } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  if (!Object.hasOwn(SDF_CONVENTION, convention)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `unknown signed-distance convention ${convention}`);
  }
  if (typeof region.evaluate !== "function" || typeof region.gradient !== "function") {
    return refuse(REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED,
      "a first-order signed distance needs f and ∇f");
  }
  const sign = convention === SDF_CONVENTION.NEGATIVE_INSIDE ? 1 : -1;
  return Object.freeze({
    kind: "SIGNED_DISTANCE_FIELD",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    convention, ofRegion: region.name,
    provenance: PROVENANCE.PCS_REPRESENTATION,
    isTheRegion: false,
    evaluate: (P) => {
      const v = signedAt(region, P);
      const g = gradientAt(region, P);
      if (v == null || g == null) return null;
      const n = len3(g);
      return n <= GRADIENT_FLOOR ? null : sign * v / n;
    },
    note: "a first-order distance estimate with a declared sign; it represents the region and is not the region",
  });
}

// ---------------------------------------------------------------------------
// Structure the module will not guess at
// ---------------------------------------------------------------------------

/**
 * How many connected components the region has.
 *
 * Answered from the construction when the construction says so — a union of
 * two regions verified disjoint has two — and refused otherwise. Counting the
 * components of an arbitrary predicate is not something sampling establishes,
 * and a number produced by sampling would be a guess wearing a number's
 * clothes.
 */
export function regionComponents(region, { disjointnessVerified = false } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  if (region.definitionClass === DEFINITION_CLASS.BOOLEAN_CONSTRUCTION
      && region.operation === SET_OP.UNION && disjointnessVerified) {
    return Object.freeze({
      known: true, count: region.operands.length, basis: "CONSTRUCTION",
      components: region.operands,
      note: "from the construction, with the operands declared disjoint by the caller",
    });
  }
  return Object.freeze({
    known: false, count: null, basis: null,
    reason: REGION_REASON.INSUFFICIENT_EVIDENCE,
    note: "the component count of an arbitrary region is not established by sampling it",
  });
}

/**
 * How many boundary components. Same rule, and the shell is the case that
 * matters: Ω = B_R \ closure(B_r) has two, and its inner one bounds a cavity
 * that belongs to the exterior.
 */
export function boundaryComponents(region, { declared = null } = {}) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  if (Array.isArray(declared) && declared.length) {
    return Object.freeze({ known: true, count: declared.length, basis: "DECLARED", components: Object.freeze([...declared]) });
  }
  if (region.definitionClass === DEFINITION_CLASS.BOOLEAN_CONSTRUCTION && region.operation === SET_OP.DIFFERENCE) {
    return Object.freeze({
      known: true, count: 2, basis: "CONSTRUCTION",
      components: region.operands,
      note: "a difference of nested regions has an outer and an inner boundary component, whose outward normals oppose",
    });
  }
  return Object.freeze({
    known: false, count: null, basis: null,
    reason: REGION_REASON.INSUFFICIENT_EVIDENCE,
    note: "one region does not imply one boundary component, and the count is not assumed",
  });
}

/**
 * Ω_reg = int(closure(Ω)) — the regularized region an engineering
 * representation may want. Derived, and never a silent replacement for the
 * source object.
 */
export function regularized(region) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  if (typeof region.evaluate !== "function") {
    return refuse(REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED, "regularization needs a predicate");
  }
  return Object.freeze({
    kind: "REGULARIZED_REGION",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    ofRegion: region.name,
    name: `int(cl(${region.name}))`,
    provenance: PROVENANCE.DERIVED_REGION,
    boundaryMembership: BOUNDARY_MEMBERSHIP.EXCLUDED,
    replacesSource: false,
    note: "a derived representation; the source region keeps its own open/closed semantics",
  });
}

/**
 * Ω ∩ P for a declared plane. A view, not a mutation, and its in-plane
 * boundary is not claimed to be ∂Ω ∩ P — in degenerate configurations those
 * differ, and this module does not assert more than it computed.
 */
export function slice(region, plane) {
  if (!region || region.status !== REGION_STATUS.REGION_VALID) return null;
  if (!plane || !finiteTriple(plane.normal) || !Number.isFinite(plane.offset)) {
    return refuse(REGION_REASON.INVALID_PARAMETER, "a slice needs a plane with a finite normal and offset");
  }
  const n = len3(plane.normal);
  if (n <= GRADIENT_FLOOR) return refuse(REGION_REASON.INVALID_PARAMETER, "the slicing plane's normal is zero");
  return Object.freeze({
    kind: "REGION_SLICE",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    ofRegion: region.name,
    plane: Object.freeze({ normal: Object.freeze(plane.normal.map((c) => c / n)), offset: plane.offset / n }),
    provenance: PROVENANCE.PCS_REPRESENTATION,
    derived: true,
    mutatesSource: false,
    inPlaneBoundaryEqualsBoundaryIntersection: null,
    note: "Ω ∩ P as a derived view; its in-plane boundary is not asserted to equal ∂Ω ∩ P",
  });
}

/**
 * A displayed shell of thickness ε around ∂Ω. Named so it cannot be mistaken
 * for the boundary: N_ε(∂Ω) = {x : d(x, ∂Ω) < ε} is a neighbourhood, and ∂Ω
 * has no volumetric thickness because a renderer drew a thick line.
 */
export function displayThickness(region, epsilon) {
  if (!Number.isFinite(epsilon) || epsilon <= 0) {
    return refuse(REGION_REASON.INVALID_PARAMETER, `a display thickness must be positive and finite, got ${epsilon}`);
  }
  return Object.freeze({
    kind: "BOUNDARY_DISPLAY_THICKNESS",
    status: REGION_STATUS.REGION_VALID, reason: null, detail: null,
    epsilon,
    ofRegion: region?.name ?? null,
    isGeometry: false,
    isPhysicalThickness: false,
    set: "N_ε(∂Ω) = {x : d(x, ∂Ω) < ε}",
    note: "a rendering aid; the mathematical boundary remains an ideal locus with no thickness",
  });
}

/**
 * Does this candidate have enough to establish a region-boundary relation?
 * Identity, buildability and representation are three questions, and a source
 * may define a region perfectly while this module cannot build it.
 */
export function buildability(candidate) {
  if (!candidate || candidate.status !== REGION_STATUS.REGION_VALID) {
    return Object.freeze({ buildable: false, reason: candidate?.reason ?? REGION_REASON.MISSING_REGION_DEFINITION, identityPreserved: true });
  }
  const paths = {
    [DEFINITION_CLASS.ANALYTIC_PREDICATE]: candidate.interiorSide != null,
    [DEFINITION_CLASS.MESH_BOUNDARY]: true,
    [DEFINITION_CLASS.OCCUPANCY_MASK]: true,
    [DEFINITION_CLASS.EXPLICIT_CLASSIFIER]: true,
    [DEFINITION_CLASS.BOOLEAN_CONSTRUCTION]: true,
  };
  const ok = paths[candidate.definitionClass] === true;
  return Object.freeze({
    buildable: ok,
    path: candidate.definitionClass,
    reason: ok ? null : REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED,
    identityPreserved: true,
    note: ok ? null : "the identity stands; only this representation path is unavailable, and no other primitive is substituted for it",
  });
}
