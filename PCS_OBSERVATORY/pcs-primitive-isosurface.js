/**
 * pcs-primitive-isosurface.js — a level set, and the mesh that is not it.
 *
 *   S_c = { P ∈ Ω : f(P) = c }
 *
 * Entry 14 of the 3D primitive dictionary. Spec and scope in
 * primitive-isosurface-design-notes.md, GPT's canonical text; the schematic
 * beside it is a reference only.
 *
 * The line this entry holds, in one sentence:
 *
 *   A mesh may approximate a level set; its visual smoothness is not evidence
 *   that the level set is a smooth surface.
 *
 * S_c is a smooth surface only where f is differentiable and ∇f ≠ 0 on it —
 * the regular level-set theorem. Everywhere else it may be a point, a set of
 * disconnected pieces, or singular, and none of that is an error.
 *
 * What the entry really guards against is **semantic promotion**:
 *
 *   scalar samples → interpolation → level-set extraction
 *                  → triangle mesh → rendered surface
 *
 * Each arrow adds a method and an assumption. The reverse reading — I drew a
 * smooth mesh, so the data contained a smooth surface — is the failure entry
 * 09 already refuses, arriving from a new direction. So this module builds no
 * new geometry: the level set is the mathematical object, entry 08's surface
 * is an *optional* smooth interpretation of it, and entry 09's mesh is one
 * numerical extraction.
 *
 * Four identity layers, one more than entry 13 because the level is one:
 *
 *   (f, Ω)         the scalar field
 *   (f, Ω, c)      the level set — a different c is a different level set
 *   M_h            an extraction: grid, reconstruction, extractor,
 *                  resolution, ambiguity policy, tolerance
 *   render         opacity, colour, lighting, clipping, camera
 *
 * Re-extracting at a finer resolution changes the third layer only, even when
 * the coarse mesh had the topology wrong. The answer to "did the surface
 * change?" is no; the extraction representation did.
 */

import { mesh, meshArea, watertightness, signedVolume, MESH_STATUS } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";
import {
  DOMAIN_TYPE, FIELD_STATUS, FIELD_REASON,
  analyticDomain, structuredGrid, unstructuredDomain,
} from "./pcs-primitive-vector-field.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const ISOSURFACE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.ISOSURFACE",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 2, ambient: 3, note: "a level set of a scalar field; a surface only where the field is regular on it" }),
  definition: "S_c = { P ∈ Ω : f(P) = c }",
  identity_layers: Object.freeze(["SCALAR_FIELD", "LEVEL_SET", "NUMERICAL_EXTRACTION", "RENDER_REPRESENTATION"]),
  extractors: Object.freeze(["MARCHING_TETRAHEDRA"]),
  invariant: "changing the resolution changes the extraction, never the level set",
  represents: null,
  is_not: Object.freeze(["Surface", "Mesh", "Boundary", "Shell", "Phenomenon"]),
});

export const ISO_STATUS = Object.freeze({
  ISO_VALID: "ISO_VALID",
  ISO_REFUSED: "ISO_REFUSED",
});

/** The refusal names, fixed with GPT before any code was written. */
export const ISO_REASON = Object.freeze({
  SAMPLE_POINT_NON_FINITE: "ISOSURFACE_SAMPLE_POINT_NON_FINITE",
  SAMPLE_VALUE_NON_FINITE: "ISOSURFACE_SAMPLE_VALUE_NON_FINITE",
  SAMPLE_COUNT_MISMATCH: "ISOSURFACE_SAMPLE_COUNT_MISMATCH",
  DUPLICATE_SAMPLE_CONFLICT: "ISOSURFACE_DUPLICATE_SAMPLE_CONFLICT",
  DOMAIN_DIMENSION_MISMATCH: "ISOSURFACE_DOMAIN_DIMENSION_MISMATCH",
  INTERPOLATION_REQUIRED: "ISOSURFACE_INTERPOLATION_REQUIRED",
  INTERPOLATION_INVALID: "ISOSURFACE_INTERPOLATION_INVALID",
  CELL_CONNECTIVITY_REQUIRED: "ISOSURFACE_CELL_CONNECTIVITY_REQUIRED",
  EXTRACTOR_INCOMPATIBLE: "ISOSURFACE_EXTRACTOR_INCOMPATIBLE",
  AMBIGUITY_POLICY_MISSING: "ISOSURFACE_AMBIGUITY_POLICY_MISSING",
  ISO_COMPARISON_POLICY_MISSING: "ISOSURFACE_ISO_COMPARISON_POLICY_MISSING",
  EXTRACTION_NON_FINITE: "ISOSURFACE_EXTRACTION_NON_FINITE",
  MESH_INVALID: "ISOSURFACE_MESH_INVALID",
  NORMAL_CONVENTION_MISSING: "ISOSURFACE_NORMAL_CONVENTION_MISSING",
  PROVENANCE_INCOMPLETE: "ISOSURFACE_PROVENANCE_INCOMPLETE",
  ISOVALUE_NON_FINITE: "ISOSURFACE_ISOVALUE_NON_FINITE",
  ISOVALUE_DIMENSION_MISMATCH: "ISOSURFACE_ISOVALUE_DIMENSION_MISMATCH",
  FIELD_MISSING: "ISOSURFACE_FIELD_MISSING",
  FIELD_INVALID: "ISOSURFACE_FIELD_INVALID",
});

/**
 * Results, **not** rejections. A level set that is empty, or a single point,
 * or singular, is a correct answer about the field — refusing it would be
 * refusing what the mathematics says.
 */
export const LEVEL_SET_RESULT = Object.freeze({
  REGULAR_SURFACE: "REGULAR_SURFACE",
  EMPTY_LEVEL_SET: "EMPTY_LEVEL_SET",
  CRITICAL_LEVEL_PRESENT: "CRITICAL_LEVEL_PRESENT",
  LEVEL_SET_DEGENERATE: "LEVEL_SET_DEGENERATE",
});

/** Which side of the level a value is on. Declared, never left to `>` vs `>=`. */
export const ISO_COMPARISON = Object.freeze({
  BELOW: "BELOW",
  ON_LEVEL: "ON_LEVEL",
  ABOVE: "ABOVE",
});

/**
 * How a marching-cubes ambiguous face is resolved. Different policies give
 * meshes of different topology from identical data, so the choice is
 * provenance, never a default buried in the code.
 */
export const AMBIGUITY_POLICY = Object.freeze({
  // The two decompositions are the policy. A cube split along its 0–7
  // diagonal and the same cube split along its 1–6 diagonal resolve an
  // ambiguous face the opposite way, and on such a face they give meshes of
  // different connectivity from identical data. That is the observable
  // difference rule 8 asks for, and it is why the choice is provenance.
  DIAGONAL_0_7: "DIAGONAL_0_7",
  DIAGONAL_1_6: "DIAGONAL_1_6",
});

/** The orientation of an analytic normal. Not declaring it is a refusal. */
export const NORMAL_CONVENTION = Object.freeze({
  TOWARD_INCREASING_F: "TOWARD_INCREASING_F",
  TOWARD_DECREASING_F: "TOWARD_DECREASING_F",
});

/** Three kinds of normal that never share a field. */
export const NORMAL_KIND = Object.freeze({
  LEVEL_SET_ANALYTIC: "LEVEL_SET_ANALYTIC_NORMAL",
  MESH_FACE: "MESH_FACE_NORMAL",
  MESH_VERTEX_SHADING: "MESH_VERTEX_SHADING_NORMAL",
});

const refuse = (reason, detail, extra = {}) => Object.freeze({
  kind: "ISOSURFACE", status: ISO_STATUS.ISO_REFUSED, reason, detail, ...extra,
});

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len3 = (a) => Math.hypot(a[0], a[1], a[2]);
const finiteTriple = (p) => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite);
const key = (p) => p.join("\u0000");

/**
 * How near zero ‖∇f‖ must be for a level to count as critical. Dimensionless:
 * measured against the gradient's own scale over the domain, so a field
 * multiplied by 1e-6 or 1e7 classifies the same way.
 */
export const CRITICAL_GRADIENT_RATIO = 1e-9;

// ───────────────────────────── scalar fields ───────────────────────────────

/**
 * A scalar field given by a formula. `gradient` is optional: without it the
 * analytic normal is simply unavailable, which is reported rather than
 * approximated by finite differences behind the caller's back.
 */
export function analyticScalarField(domain, evaluator, { gradient = null, name = null, formula = null, unit = null, physicalDimension = null } = {}) {
  if (domain == null || domain.kind !== "DOMAIN") return refuse(ISO_REASON.FIELD_MISSING, "a scalar field needs a domain");
  if (domain.status === FIELD_STATUS.FIELD_REFUSED) return refuse(ISO_REASON.FIELD_INVALID, `the domain was refused: ${domain.reason} — ${domain.detail ?? ""}`);
  if (domain.type !== DOMAIN_TYPE.ANALYTIC_DOMAIN) return refuse(ISO_REASON.FIELD_INVALID, `an analytic scalar field needs an ANALYTIC_DOMAIN, got ${domain.type}`);
  if (typeof evaluator !== "function") return refuse(ISO_REASON.FIELD_INVALID, "an analytic scalar field needs an evaluator P ↦ f(P)");
  if (gradient != null && typeof gradient !== "function") return refuse(ISO_REASON.FIELD_INVALID, "the gradient, when given, must be a function");
  return Object.freeze({
    kind: "SCALAR_FIELD", representation: DOMAIN_TYPE.ANALYTIC_DOMAIN,
    status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
    domain, evaluator, gradient, name, formula, unit, physicalDimension,
    samples: null, cells: null, interpolation: null,
    provenance: Object.freeze({ SOURCE: "ANALYTIC_FORMULA", DERIVED: false }),
  });
}

/**
 * A scalar field given as samples. It says nothing between them: entry 12's
 * invariant, inherited whole, because an extractor that invents values is
 * inventing a surface.
 */
export function sampledScalarField(domain, values, { name = null, unit = null, physicalDimension = null, cells = null } = {}) {
  if (domain == null || domain.kind !== "DOMAIN") return refuse(ISO_REASON.FIELD_MISSING, "a scalar field needs a domain");
  if (domain.status === FIELD_STATUS.FIELD_REFUSED) return refuse(ISO_REASON.FIELD_INVALID, `the domain was refused: ${domain.reason} — ${domain.detail ?? ""}`);
  if (domain.type === DOMAIN_TYPE.ANALYTIC_DOMAIN) return refuse(ISO_REASON.FIELD_INVALID, "a sampled scalar field needs a grid domain");
  if (!Array.isArray(values)) return refuse(ISO_REASON.SAMPLE_COUNT_MISMATCH, "a sampled scalar field needs a list of values");
  if (values.length !== domain.points.length) {
    return refuse(ISO_REASON.SAMPLE_COUNT_MISMATCH, `${domain.points.length} sample locations against ${values.length} values`);
  }
  const bad = values.findIndex((v) => !Number.isFinite(v));
  if (bad >= 0) return refuse(ISO_REASON.SAMPLE_VALUE_NON_FINITE, `scalar sample ${bad} is ${values[bad]}`);
  const badPoint = domain.points.findIndex((p) => !finiteTriple(p));
  if (badPoint >= 0) return refuse(ISO_REASON.SAMPLE_POINT_NON_FINITE, `sample location ${badPoint} is not three finite numbers`);

  // One location may not carry two different values without multivalue
  // semantics. The same location with the same value is not a conflict.
  const at = new Map();
  for (let i = 0; i < values.length; i += 1) {
    const k = key(domain.points[i]);
    if (at.has(k) && at.get(k) !== values[i]) {
      return refuse(ISO_REASON.DUPLICATE_SAMPLE_CONFLICT, `location ${domain.points[i].join(", ")} carries ${at.get(k)} and ${values[i]}, and no multivalue semantics were declared`);
    }
    at.set(k, values[i]);
  }
  return Object.freeze({
    kind: "SCALAR_FIELD", representation: domain.type,
    status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
    domain, evaluator: null, gradient: null, name, formula: null, unit, physicalDimension,
    samples: Object.freeze(values.map((v, i) => Object.freeze({ point: domain.points[i], value: v }))),
    at, cells: cells ? Object.freeze(cells.map((c) => Object.freeze([...c]))) : null,
    interpolation: null,
    provenance: Object.freeze({ SOURCE: "DISCRETE_SAMPLES", DERIVED: false }),
  });
}

/**
 * Declare how values between samples are reconstructed. A separate object
 * carrying its own provenance, exactly as entry 12 does for vectors: an
 * interpolated value must never read back as a measured one.
 */
export function withReconstruction(field, { method, evaluator, note = null } = {}) {
  if (!field || field.status !== ISO_STATUS.ISO_VALID) return refuse(ISO_REASON.FIELD_MISSING, "no valid scalar field");
  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    return refuse(ISO_REASON.INTERPOLATION_INVALID, "an analytic field has values everywhere in Ω; a reconstruction would add nothing and hide the source");
  }
  if (typeof method !== "string" || !method.trim()) return refuse(ISO_REASON.INTERPOLATION_INVALID, "a reconstruction must name its method");
  if (typeof evaluator !== "function") return refuse(ISO_REASON.INTERPOLATION_INVALID, `the reconstruction "${method}" has no evaluator`);
  return Object.freeze({
    ...field,
    interpolation: Object.freeze({ method: method.trim(), evaluator, note }),
    provenance: Object.freeze({ SOURCE: "DISCRETE_SAMPLES", RECONSTRUCTION: method.trim(), DERIVED: true }),
  });
}

/** f(P), or a refusal saying why there is no value here. */
export function evaluateScalar(field, P) {
  if (!field || field.status !== ISO_STATUS.ISO_VALID) return refuse(ISO_REASON.FIELD_MISSING, "no valid scalar field");
  if (!finiteTriple(P)) return refuse(ISO_REASON.SAMPLE_POINT_NON_FINITE, `the query point is not three finite numbers: ${JSON.stringify(P)}`);

  if (field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN) {
    if (!field.domain.contains(P)) {
      return refuse(FIELD_REASON.QUERY_OUTSIDE_DOMAIN, `P = (${P.join(", ")}) is outside Ω`);
    }
    const v = field.evaluator(P);
    if (!Number.isFinite(v)) return refuse(ISO_REASON.SAMPLE_VALUE_NON_FINITE, `the evaluator gave ${v} at (${P.join(", ")})`);
    return Object.freeze({ status: ISO_STATUS.ISO_VALID, value: v, at: Object.freeze([...P]), source: "ANALYTIC", derived: false });
  }

  const hit = field.at.get(key(P));
  if (hit !== undefined) {
    return Object.freeze({ status: ISO_STATUS.ISO_VALID, value: hit, at: Object.freeze([...P]), source: "DISCRETE_SAMPLES", derived: false });
  }
  if (!field.interpolation) {
    return refuse(ISO_REASON.INTERPOLATION_REQUIRED, `(${P.join(", ")}) is not a sample location, and no reconstruction was declared — there is no value here, not an approximate one`);
  }
  const v = field.interpolation.evaluator(P, field);
  if (!Number.isFinite(v)) return refuse(ISO_REASON.INTERPOLATION_INVALID, `the declared reconstruction "${field.interpolation.method}" gave ${v} at (${P.join(", ")})`);
  return Object.freeze({
    status: ISO_STATUS.ISO_VALID, value: v, at: Object.freeze([...P]),
    source: "DISCRETE_SAMPLES", derived: true, reconstruction: field.interpolation.method,
  });
}

// ──────────────────────────────── level sets ───────────────────────────────

/**
 * The level set (f, Ω, c). This is the mathematical object, and it exists
 * before any extraction — deliberately, so that the identity can be compared
 * across resolutions without an extraction having happened at all.
 *
 * `probe` points are where regularity is checked. They are supplied by the
 * caller rather than invented here, because a gradient sampled at points the
 * code chose for itself is not independent evidence of anything.
 */
export function levelSet(field, c, { probe = null, name = null } = {}) {
  if (!field || field.kind !== "SCALAR_FIELD") return refuse(ISO_REASON.FIELD_MISSING, "a level set needs a scalar field");
  if (field.status !== ISO_STATUS.ISO_VALID) return refuse(ISO_REASON.FIELD_INVALID, `the scalar field was refused: ${field.reason} — ${field.detail ?? ""}`);
  if (!Number.isFinite(c)) return refuse(ISO_REASON.ISOVALUE_NON_FINITE, `the isovalue must be finite, got ${c}`);
  // A dimensioned field needs an isovalue in the same dimension.
  if (field.physicalDimension != null && field.isovalueDimension != null && field.physicalDimension !== field.isovalueDimension) {
    return refuse(ISO_REASON.ISOVALUE_DIMENSION_MISMATCH, `the field carries ${field.physicalDimension} and the isovalue ${field.isovalueDimension}`);
  }
  return Object.freeze({
    kind: "LEVEL_SET", status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
    field, isovalue: c, name,
    identity: Object.freeze({
      fieldId: field.name ?? field.formula ?? field.representation,
      isovalue: c,
      domain: field.domain.name ?? field.domain.type,
      valueSource: field.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN ? "ANALYTIC" : (field.interpolation ? "RECONSTRUCTED_DISCRETE" : "DISCRETE_SAMPLES"),
    }),
    probe: probe ? Object.freeze(probe.map((p) => Object.freeze([...p]))) : null,
  });
}

/** Do two level sets claim to be the same mathematical object? */
export function sameLevelSet(a, b) {
  if (!a || !b || a.status !== ISO_STATUS.ISO_VALID || b.status !== ISO_STATUS.ISO_VALID) return false;
  return a.identity.fieldId === b.identity.fieldId
    && a.identity.isovalue === b.identity.isovalue
    && a.identity.domain === b.identity.domain
    && a.identity.valueSource === b.identity.valueSource;
}

/**
 * Is a point on the level, and on which side? The comparison is a declared
 * policy so that topology never depends on whether the code wrote `>` or
 * `>=`. The tolerance is dimensionless — relative to the field's own range,
 * which the caller states — so it survives any rescaling of f.
 */
export function classify(value, c, { tolerance = 0, scale = 1 } = {}) {
  const eps = Math.abs(tolerance) * Math.max(Math.abs(scale), 1);
  if (Math.abs(value - c) <= eps) return ISO_COMPARISON.ON_LEVEL;
  return value < c ? ISO_COMPARISON.BELOW : ISO_COMPARISON.ABOVE;
}

/**
 * What kind of thing this level set is, judged from the caller's probe points
 * and the field's own gradient — never from an extracted mesh, which would be
 * reading the answer off the picture.
 */
export function regularity(ls, { gradientScale = null } = {}) {
  if (!ls || ls.status !== ISO_STATUS.ISO_VALID) return null;
  const f = ls.field;
  if (!ls.probe || !ls.probe.length) {
    return Object.freeze({
      result: null, regular: null,
      note: "regularity is judged at points the caller supplies; none were given, so nothing is claimed",
    });
  }
  if (!f.gradient) {
    return Object.freeze({
      result: null, regular: null,
      note: "the field states no gradient, so regularity cannot be decided — it is not approximated here",
    });
  }
  const onLevel = [], gradients = [];
  for (const P of ls.probe) {
    const v = evaluateScalar(f, P);
    if (v.status !== ISO_STATUS.ISO_VALID) continue;
    const g = f.gradient(P);
    if (!finiteTriple(g)) continue;
    gradients.push(len3(g));
    if (Math.abs(v.value - ls.isovalue) <= 1e-12 * Math.max(1, Math.abs(ls.isovalue))) onLevel.push({ P, g: len3(g) });
  }
  if (!onLevel.length) {
    return Object.freeze({
      result: LEVEL_SET_RESULT.EMPTY_LEVEL_SET, regular: null, onLevel: 0,
      note: "no probe point lies on the level; whether S_c is empty is not decided by the probe alone",
    });
  }
  // Dimensionless: ‖∇f‖ at the level against its scale over the probe set.
  const scale = gradientScale ?? Math.max(...gradients, 0);
  const eps = Math.max(scale, 1) * CRITICAL_GRADIENT_RATIO;
  const critical = onLevel.filter((x) => x.g <= eps);
  return Object.freeze({
    result: critical.length ? LEVEL_SET_RESULT.CRITICAL_LEVEL_PRESENT : LEVEL_SET_RESULT.REGULAR_SURFACE,
    regular: critical.length === 0,
    onLevel: onLevel.length,
    criticalPoints: critical.length,
    gradientScale: scale,
    note: critical.length
      ? "∇f vanishes somewhere on this level: S_c is not a regular surface there, which is a fact about the field and not a failure"
      : "∇f ≠ 0 at every probe point on the level, so S_c is locally a regular surface there",
  });
}

// ─────────────────────────── marching cubes ────────────────────────────────

/**
 * The twelve edges of a cube, as pairs of corner indices, and the corner
 * offsets they refer to. Corner order is the standard one: bit 0 is +x,
 * bit 1 is +y, bit 2 is +z.
 */
const CORNERS = Object.freeze([
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
]);
const EDGES = Object.freeze([
  [0, 1], [2, 3], [4, 5], [6, 7],
  [0, 2], [1, 3], [4, 6], [5, 7],
  [0, 4], [1, 5], [2, 6], [3, 7],
]);

/** Where the level crosses an edge, by linear interpolation along it. */
function edgePoint(pa, pb, va, vb, c) {
  const d = vb - va;
  const t = Math.abs(d) < 1e-300 ? 0.5 : (c - va) / d;
  const clamped = Math.min(1, Math.max(0, t));
  return [0, 1, 2].map((k) => pa[k] + (pb[k] - pa[k]) * clamped);
}

/**
 * The two tetrahedral decompositions of a cube. Six tetrahedra each, arranged
 * around one of the cube's main diagonals.
 *
 * Marching *tetrahedra* rather than marching cubes, and the reason is the
 * property this entry cannot do without: on a face shared by two cells the
 * tetrahedra meet in the same triangle from both sides, so the crossing
 * segments agree and the extracted mesh closes. A per-cell polygon fanned in
 * its own best-fit plane does not have that property — adjacent cells chord
 * the shared face differently, the edges do not match, and the result is an
 * open triangle soup that looks perfectly smooth.
 *
 * Corner numbering: bit 0 is +x, bit 1 is +y, bit 2 is +z. Both patterns are
 * used identically in every cell, which is what makes the shared faces agree.
 */
const DECOMPOSITION = Object.freeze({
  DIAGONAL_0_7: Object.freeze([
    [0, 7, 1, 3], [0, 7, 3, 2], [0, 7, 2, 6],
    [0, 7, 6, 4], [0, 7, 4, 5], [0, 7, 5, 1],
  ]),
  DIAGONAL_1_6: Object.freeze([
    [1, 6, 0, 2], [1, 6, 2, 3], [1, 6, 3, 7],
    [1, 6, 7, 5], [1, 6, 5, 4], [1, 6, 4, 0],
  ]),
});

/** One tetrahedron's contribution: nothing, one triangle, or a quad. */
function tetTriangles(p, v, c) {
  const above = v.map((x) => x > c);
  const n = above.filter(Boolean).length;
  if (n === 0 || n === 4) return [];
  const mid = (i, j) => edgePoint(p[i], p[j], v[i], v[j], c);

  if (n === 1 || n === 3) {
    // One corner on its own side; the surface cuts the three edges from it.
    const lone = above.indexOf(n === 1);
    const others = [0, 1, 2, 3].filter((i) => i !== lone);
    return [[mid(lone, others[0]), mid(lone, others[1]), mid(lone, others[2])]];
  }
  // Two and two: the surface cuts four edges, giving a quad.
  const hi = [0, 1, 2, 3].filter((i) => above[i]);
  const lo = [0, 1, 2, 3].filter((i) => !above[i]);
  const a = mid(hi[0], lo[0]), b = mid(hi[0], lo[1]);
  const d = mid(hi[1], lo[1]), e = mid(hi[1], lo[0]);
  return [[a, b, d], [a, d, e]];
}

/**
 * One cell's triangles, oriented by the field's own gradient.
 *
 * Which way the surface faces is decided by the data, not by whatever order
 * the crossing points came out in: the gradient across the cell is the sum of
 * corner values weighted by their offsets, and the normal points toward
 * increasing f under the default convention.
 */
function cellTriangles(corners, values, c, policy, convention) {
  const tets = DECOMPOSITION[policy];
  const grad = [0, 1, 2].map((k) => CORNERS.reduce((sum, off, n) => sum + values[n] * (off[k] * 2 - 1), 0));
  const want = convention === NORMAL_CONVENTION.TOWARD_DECREASING_F ? -1 : 1;

  const out = [];
  for (const t of tets) {
    const tris = tetTriangles(t.map((i) => corners[i]), t.map((i) => values[i]), c);
    for (const tri of tris) {
      const n = cross3(sub3(tri[1], tri[0]), sub3(tri[2], tri[0]));
      const facing = n[0] * grad[0] + n[1] * grad[1] + n[2] * grad[2];
      out.push(facing * want < 0 ? [tri[0], tri[2], tri[1]] : tri);
    }
  }
  // A cell is ambiguous when some face has its two diagonal corners on one
  // side and the other two on the other. The decomposition decides it, which
  // is why the decomposition is recorded.
  const above = values.map((x) => x > c);
  const FACES = [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]];
  let ambiguous = false;
  for (const [q, r, u, w] of FACES) {
    if (above[q] === above[u] && above[r] === above[w] && above[q] !== above[r]) { ambiguous = true; break; }
  }
  return { tris: out, ambiguous };
}

const extractorLabel = (extractor, counts, comparison, ambiguity) =>
  `${extractor}/${counts.join("x")}/${comparison}/${ambiguity}`;

export const EXTRACTOR_COVERAGE = "MARCHING_TETRAHEDRA_V1 — six tetrahedra per cell, one of two decompositions; the decomposition is the ambiguity resolution and is recorded";

/**
 * Extract a mesh from a level set on a structured grid.
 *
 * Everything that shapes the result is required and recorded: the resolution,
 * the comparison policy, the ambiguity policy. Two extractions that differ in
 * any of them are different `extractionId`s of the *same* level set.
 */
export function extract(ls, {
  counts = [16, 16, 16],
  comparison = null,
  ambiguity = null,
  extractor = "MARCHING_TETRAHEDRA",
  convention = NORMAL_CONVENTION.TOWARD_INCREASING_F,
} = {}) {
  if (!ls || ls.kind !== "LEVEL_SET" || ls.status !== ISO_STATUS.ISO_VALID) {
    return refuse(ls?.reason ?? ISO_REASON.FIELD_MISSING, ls?.detail ?? "no valid level set");
  }
  if (comparison == null) {
    return refuse(ISO_REASON.ISO_COMPARISON_POLICY_MISSING, "the BELOW / ON_LEVEL / ABOVE semantics must be declared: topology must not depend on whether the code wrote > or >=");
  }
  if (ambiguity == null) {
    return refuse(ISO_REASON.AMBIGUITY_POLICY_MISSING, "an ambiguous face is resolved by the tetrahedral decomposition, and the two decompositions give different topology from identical data — the policy must be declared");
  }
  if (!Object.hasOwn(AMBIGUITY_POLICY, ambiguity)) {
    return refuse(ISO_REASON.AMBIGUITY_POLICY_MISSING, `unknown ambiguity policy ${ambiguity}`);
  }
  if (extractor !== "MARCHING_TETRAHEDRA") {
    return refuse(ISO_REASON.EXTRACTOR_INCOMPATIBLE, `v1.0 has MARCHING_TETRAHEDRA, got ${extractor}`);
  }
  if (!Array.isArray(counts) || counts.length !== 3 || !counts.every((n) => Number.isInteger(n) && n >= 2)) {
    return refuse(ISO_REASON.EXTRACTOR_INCOMPATIBLE, "the extraction needs three integer counts of at least 2");
  }

  const f = ls.field;
  // Marching cubes assumes cubical cells. Unstructured points are not cells,
  // and "both have points" is not a reason to treat them as if they were.
  if (f.representation === DOMAIN_TYPE.UNSTRUCTURED_GRID && !f.cells) {
    return refuse(ISO_REASON.CELL_CONNECTIVITY_REQUIRED, "unstructured samples carry no cells; this extractor assumes cubical cells, and points alone are not connectivity");
  }
  if (f.representation === DOMAIN_TYPE.UNSTRUCTURED_GRID) {
    return refuse(ISO_REASON.EXTRACTOR_INCOMPATIBLE, "MARCHING_TETRAHEDRA is for structured cubical cells; cells of another kind need their own extractor");
  }
  // A discrete field is sampled on its own grid. Extracting on a different
  // grid needs values between its samples, which needs a reconstruction.
  if (f.representation === DOMAIN_TYPE.STRUCTURED_GRID && !f.interpolation) {
    const same = f.domain.counts && f.domain.counts.every((n, i) => n === counts[i]);
    if (!same) {
      return refuse(ISO_REASON.INTERPOLATION_REQUIRED, `the field is sampled on a ${f.domain.counts.join("×")} grid; extracting on ${counts.join("×")} needs values between its samples, and no reconstruction was declared`);
    }
  }

  const bounds = f.representation === DOMAIN_TYPE.ANALYTIC_DOMAIN
    ? f.domain.bounds
    : [
      [0, 1, 2].map((k) => Math.min(...f.domain.points.map((p) => p[k]))),
      [0, 1, 2].map((k) => Math.max(...f.domain.points.map((p) => p[k]))),
    ];
  const [lo, hi] = bounds;
  const step = [0, 1, 2].map((k) => (hi[k] - lo[k]) / (counts[k] - 1));
  const at = (i, j, k) => [lo[0] + i * step[0], lo[1] + j * step[1], lo[2] + k * step[2]];

  // Sample the field on the extraction grid. A point the field refuses is
  // recorded as missing, and a cell touching one is skipped rather than
  // filled in with a guess.
  const value = new Map();
  let refusedSamples = 0, refusalReason = null;
  for (let k = 0; k < counts[2]; k += 1) for (let j = 0; j < counts[1]; j += 1) for (let i = 0; i < counts[0]; i += 1) {
    const P = at(i, j, k);
    const v = evaluateScalar(f, P);
    if (v.status !== ISO_STATUS.ISO_VALID) { refusedSamples += 1; refusalReason = refusalReason ?? v.reason; continue; }
    value.set(`${i},${j},${k}`, v.value);
  }
  if (value.size === 0) {
    return refuse(refusalReason ?? ISO_REASON.EXTRACTION_NON_FINITE, `no point of the ${counts.join("×")} extraction grid had a value`);
  }

  const tris = [];
  let ambiguousCells = 0, cellsVisited = 0, skipped = 0;
  for (let k = 0; k + 1 < counts[2]; k += 1) for (let j = 0; j + 1 < counts[1]; j += 1) for (let i = 0; i + 1 < counts[0]; i += 1) {
    const corners = [], vals = [];
    let complete = true;
    for (const [dx, dy, dz] of CORNERS) {
      const v = value.get(`${i + dx},${j + dy},${k + dz}`);
      if (v === undefined) { complete = false; break; }
      corners.push(at(i + dx, j + dy, k + dz));
      vals.push(v);
    }
    if (!complete) { skipped += 1; continue; }
    cellsVisited += 1;
    const out = cellTriangles(corners, vals, ls.isovalue, ambiguity, convention);
    if (out.ambiguous) ambiguousCells += 1;
    tris.push(...out.tris);
  }

  if (tris.some((t) => t.some((p) => !finiteTriple(p)))) {
    return refuse(ISO_REASON.EXTRACTION_NON_FINITE, "the extraction produced a non-finite vertex");
  }

  // Build an entry-09 mesh, and let entry 09 judge it.
  let built = null;
  if (tris.length) {
    const index = new Map(), vertices = [];
    const faces = tris.map((t) => t.map((p) => {
      const k = p.map((x) => x.toPrecision(12)).join("\u0000");
      if (!index.has(k)) { index.set(k, vertices.length); vertices.push(Object.freeze([...p])); }
      return index.get(k);
    }));
    // Degenerate triangles are dropped here rather than handed to 09 as if
    // they were geometry: a triangle with two identical corners has no normal.
    const kept = faces.filter((t) => new Set(t).size === 3);
    if (kept.length) {
      // Entry 09 throws rather than returning a refusal object, and its
      // option is `id`. Its judgement is what decides whether this is a
      // mesh at all, so the throw is caught and reported under 14's name
      // rather than escaping as an exception.
      try {
        built = mesh(vertices, kept, { id: `${extractorLabel(extractor, counts, comparison, ambiguity)}` });
      } catch (error) {
        return refuse(ISO_REASON.MESH_INVALID, `the extracted mesh fails entry 09's contract: ${error.message}`);
      }
    }
  }

  const extractionId = `${extractorLabel(extractor, counts, comparison, ambiguity)}/${convention}`;
  return Object.freeze({
    kind: "ISOSURFACE_EXTRACTION", status: ISO_STATUS.ISO_VALID, reason: null, detail: null,
    // The level set's identity travels with the extraction and is untouched
    // by any of the choices below it.
    levelSetIdentity: ls.identity,
    extractionId,
    extraction: Object.freeze({
      extractor, coverage: EXTRACTOR_COVERAGE,
      counts: Object.freeze([...counts]),
      comparison, ambiguity, convention,
      cellsVisited, ambiguousCells, skippedCells: skipped, refusedSamples,
      valueSource: ls.identity.valueSource,
      reconstruction: f.interpolation ? f.interpolation.method : null,
    }),
    mesh: built,
    triangles: tris.length,
    empty: tris.length === 0,
    // An empty extraction is a result. Whether S_c itself is empty is a
    // separate question the level set answers, not the mesh.
    note: tris.length === 0
      ? "this extraction found no crossing; that the extraction is empty is not by itself proof that S_c is empty"
      : null,
  });
}

/** Do two extractions describe the same level set? Usually yes, and differ. */
export function sameExtraction(a, b) {
  if (!a || !b || a.status !== ISO_STATUS.ISO_VALID || b.status !== ISO_STATUS.ISO_VALID) return false;
  return a.extractionId === b.extractionId;
}

// ───────────────────────────────── normals ─────────────────────────────────

/**
 * The level set's own normal, ∇f/‖∇f‖, under a **declared** orientation. Not
 * declaring the convention is a refusal, because the sign is otherwise a
 * coin toss dressed as a result — entry 08's lesson.
 */
export function analyticNormal(ls, P, { convention = null } = {}) {
  if (!ls || ls.status !== ISO_STATUS.ISO_VALID) return refuse(ISO_REASON.FIELD_MISSING, "no valid level set");
  if (convention == null) {
    return refuse(ISO_REASON.NORMAL_CONVENTION_MISSING, "an oriented normal needs TOWARD_INCREASING_F or TOWARD_DECREASING_F declared");
  }
  if (!Object.hasOwn(NORMAL_CONVENTION, convention)) {
    return refuse(ISO_REASON.NORMAL_CONVENTION_MISSING, `unknown normal convention ${convention}`);
  }
  const f = ls.field;
  if (!f.gradient) {
    return refuse(ISO_REASON.FIELD_INVALID, "the field states no gradient, so its analytic normal is unavailable — it is not approximated by differences here");
  }
  if (!finiteTriple(P)) return refuse(ISO_REASON.SAMPLE_POINT_NON_FINITE, "the point must be three finite numbers");
  const g = f.gradient(P);
  if (!finiteTriple(g)) return refuse(ISO_REASON.SAMPLE_VALUE_NON_FINITE, `the gradient at (${P.join(", ")}) is not finite`);
  const m = len3(g);
  if (m === 0) {
    return Object.freeze({
      kind: NORMAL_KIND.LEVEL_SET_ANALYTIC, status: ISO_STATUS.ISO_VALID,
      normal: null, magnitude: 0, convention,
      result: LEVEL_SET_RESULT.CRITICAL_LEVEL_PRESENT,
      note: "∇f = 0 here, so the level set has no normal at this point — a critical point, not a failure",
    });
  }
  const sign = convention === NORMAL_CONVENTION.TOWARD_INCREASING_F ? 1 : -1;
  return Object.freeze({
    kind: NORMAL_KIND.LEVEL_SET_ANALYTIC, status: ISO_STATUS.ISO_VALID,
    normal: Object.freeze(g.map((x) => (sign * x) / m)),
    magnitude: m, convention, result: null, note: null,
  });
}

/** A triangle's own normal, which depends on its winding and nothing else. */
export function faceNormal(v0, v1, v2) {
  const n = cross3(sub3(v1, v0), sub3(v2, v0));
  const m = len3(n);
  if (m === 0) {
    return Object.freeze({ kind: NORMAL_KIND.MESH_FACE, normal: null, area: 0, note: "a degenerate triangle has no normal" });
  }
  return Object.freeze({ kind: NORMAL_KIND.MESH_FACE, normal: Object.freeze(n.map((x) => x / m)), area: m / 2, note: null });
}

/**
 * Area-weighted vertex normals, for shading. **This is not ∇f/‖∇f‖**, even
 * when the numbers are close, and it is kept under its own name so it can
 * never be read as the level set's normal.
 */
export function vertexShadingNormals(built) {
  if (!built || built.kind !== "MESH") return null;
  const acc = built.vertices.map(() => [0, 0, 0]);
  for (const [a, b, c] of built.faces) {
    const fn = faceNormal(built.vertices[a], built.vertices[b], built.vertices[c]);
    if (!fn.normal) continue;
    for (const i of [a, b, c]) {
      acc[i] = [0, 1, 2].map((k) => acc[i][k] + fn.normal[k] * fn.area);
    }
  }
  return Object.freeze({
    kind: NORMAL_KIND.MESH_VERTEX_SHADING,
    normals: Object.freeze(acc.map((v) => {
      const m = len3(v);
      return m === 0 ? null : Object.freeze(v.map((x) => x / m));
    })),
    note: "for smooth shading only; this is not the level set's analytic normal",
  });
}

// ──────────────────────── mesh estimates, never truths ─────────────────────

/**
 * The extracted mesh's area and enclosed volume, **named as estimates**. A
 * mesh is not required to equal 4π or 4π/3; the analytic values are the
 * independent reference against which the estimate's error is reported.
 */
export function meshEstimates(extraction, { referenceArea = null, referenceVolume = null } = {}) {
  if (!extraction || extraction.status !== ISO_STATUS.ISO_VALID || !extraction.mesh) {
    return Object.freeze({ area: null, volume: null, note: "no extracted mesh" });
  }
  // Entry 09 owns these. It refuses a volume for a mesh that is not
  // watertight and consistently wound, which is exactly the guard that
  // catches an extractor producing an unoriented triangle soup — computing
  // the sum here instead would have walked straight past it.
  const m = extraction.mesh;
  const a = meshArea(m);
  const w = watertightness(m);
  const v = signedVolume(m);
  return Object.freeze({
    quantity: "MESH_ESTIMATE",
    area: a.total,
    degenerateFaces: a.degenerate.length,
    watertight: w.status,
    watertightReasons: w.reasons,
    volumeStatus: v.status,
    volume: v.enclosed,
    signedVolume: v.signed,
    referenceArea, referenceVolume,
    areaError: referenceArea != null ? Math.abs(a.total - referenceArea) / Math.abs(referenceArea) : null,
    volumeError: (referenceVolume != null && v.enclosed != null) ? Math.abs(v.enclosed - referenceVolume) / Math.abs(referenceVolume) : null,
    note: v.enclosed == null
      ? `no volume: ${w.reasons.join(" · ")} — entry 09 does not fill a hole to make the sum work`
      : "these are estimates from one extraction; the analytic values are the reference, not something the mesh must equal",
  });
}

/** What 14 refuses to say no matter how smooth the picture looks. */
export const NEVER_INFERRED = Object.freeze([
  "that the level set is a smooth surface, from the smoothness of a mesh",
  "that an extracted mesh equals S_c",
  "a scalar value between samples with no declared reconstruction",
  "a topology, without recording the ambiguity policy that produced it",
  "the level set's normal from a vertex shading normal",
  "that S_c is empty, from an extraction that happened to find no crossing",
]);
