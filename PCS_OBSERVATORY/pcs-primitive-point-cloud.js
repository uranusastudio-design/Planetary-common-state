/**
 * pcs-primitive-point-cloud.js — a finite set of positions, and nothing it could stand for.
 *
 *   P = { p_i },  i = 1…N,  p_i = (x_i, y_i, z_i) ∈ ℝ³
 *
 * Entry 6 of the 3D primitive dictionary, and the first that is not a solid.
 * Entries 1–5 have a boundary; a point cloud has positions only — no
 * surface, no inside or outside, no volume, no normal. This module
 * deliberately exports none of those. See primitive-point-cloud-design-notes.md.
 *
 * What it does provide is statistics of the positions: centroid, bounds,
 * covariance, principal axes, rank. They are derived, and said to be. When
 * eigenvalues coincide the principal directions in that eigenspace are not
 * unique, and none is claimed — the same rule as a normal refused where it is
 * not unique.
 *
 * Points may carry attributes (a value, a label). They are data a renderer
 * may colour by; an attribute named after a physical quantity gives the
 * primitive no physical meaning.
 */

export const POINT_CLOUD_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.POINT_CLOUD",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 0, ambient: 3, note: "points: 0-dimensional samples in ℝ³; the set may span rank 0–3" }),
  definition: "P = { p_i }, i = 1…N, p_i = (x_i, y_i, z_i) ∈ ℝ³ — positions only",
  parameters: Object.freeze({
    points: "N rows of three finite numbers, N ≥ 1; duplicates kept",
    attributes: "optional named columns, one entry per point; data, not meaning",
  }),
  has_surface: false,
  statistics: Object.freeze(["centroid", "bounds", "covariance (population, 1/N)", "principal axes", "rank"]),
  rank_cases: Object.freeze({ 0: "a single position", 1: "collinear", 2: "coplanar", 3: "general" }),
  invariant: "a rendered point has area; a mathematical point does not",
  // Deliberately null. A point cloud does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

export const INPUT_STATUS = Object.freeze({
  EMPTY: "EMPTY",
  INVALID_ROWS_PRESENT: "INVALID_ROWS_PRESENT",
});

/** Raised when rows hold non-finite coordinates and exclusion was not asked for. */
export class PointCloudInputError extends Error {
  constructor(status, detail) {
    super(`${status}: ${detail.message}`);
    this.name = "PointCloudInputError";
    this.status = status;
    this.invalidRows = detail.invalidRows || [];
    this.validCount = detail.validCount ?? 0;
  }
}

/**
 * Look at rows without building anything: how many there are, which are
 * valid, which hold a non-finite coordinate. Rows that are not three numbers
 * at all are malformed, and make the input unusable rather than excludable.
 */
export function inspectRows(rows) {
  if (!Array.isArray(rows)) throw new TypeError("points must be an array of [x, y, z] rows");
  const invalid = [], malformed = [];
  rows.forEach((row, i) => {
    if (!Array.isArray(row) || row.length !== 3 || row.some((v) => typeof v !== "number")) malformed.push(i);
    else if (!row.every(Number.isFinite)) invalid.push(i);
  });
  return Object.freeze({
    total: rows.length,
    valid: rows.length - invalid.length - malformed.length,
    invalidRows: Object.freeze(invalid),
    malformedRows: Object.freeze(malformed),
  });
}

/**
 * A validated point cloud.
 *
 * Non-finite rows are refused unless `excludeInvalid` is set, and then their
 * indices are kept on the result: excluding them is a step someone takes,
 * never something the parser does quietly. Duplicate positions are kept.
 */
export function pointCloud(rows, { attributes = null, excludeInvalid = false } = {}) {
  const seen = inspectRows(rows);
  if (seen.malformedRows.length) throw new TypeError(`rows ${seen.malformedRows.slice(0, 5).join(", ")} are not three numbers`);
  if (seen.invalidRows.length && !excludeInvalid) {
    throw new PointCloudInputError(INPUT_STATUS.INVALID_ROWS_PRESENT, {
      message: `${seen.valid} valid, ${seen.invalidRows.length} with a non-finite coordinate`,
      invalidRows: seen.invalidRows, validCount: seen.valid,
    });
  }
  const excluded = new Set(seen.invalidRows);
  const keep = rows.map((_, i) => i).filter((i) => !excluded.has(i));
  if (keep.length === 0) throw new PointCloudInputError(INPUT_STATUS.EMPTY, { message: "no points", validCount: 0 });

  let attrs = null;
  if (attributes) {
    attrs = {};
    for (const [name, values] of Object.entries(attributes)) {
      if (!Array.isArray(values) || values.length !== rows.length) {
        throw new TypeError(`attribute ${name} must have one entry per row (${rows.length})`);
      }
      attrs[name] = Object.freeze(keep.map((i) => values[i]));
    }
    attrs = Object.freeze(attrs);
  }

  return Object.freeze({
    kind: "POINT_CLOUD",
    points: Object.freeze(keep.map((i) => Object.freeze([...rows[i]]))),
    count: keep.length,
    sourceRows: Object.freeze(keep),
    excludedRows: Object.freeze([...seen.invalidRows]),
    attributes: attrs,
  });
}

/** Distinct positions — which is not the number of points. */
export function uniquePositionCount(pc) {
  return new Set(pc.points.map((p) => p.join(","))).size;
}

export function centroid(pc) {
  const s = [0, 0, 0];
  for (const p of pc.points) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }
  return Object.freeze(s.map((x) => x / pc.count));
}

export function boundingBox(pc) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of pc.points) for (let i = 0; i < 3; i += 1) { min[i] = Math.min(min[i], p[i]); max[i] = Math.max(max[i], p[i]); }
  return Object.freeze({ min: Object.freeze(min), max: Object.freeze(max) });
}

/** Population covariance, Σ = (1/N) Σ (p − C)(p − C)ᵀ, as a 3 × 3 array. */
export function covariance(pc) {
  const c = centroid(pc);
  const m = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const p of pc.points) {
    const d = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) m[i][j] += d[i] * d[j];
  }
  return Object.freeze(m.map((row) => Object.freeze(row.map((x) => x / pc.count))));
}

/** Eigen-decomposition of a symmetric 3 × 3 matrix by cyclic Jacobi rotations. */
export function symmetricEigen(matrix) {
  const a = matrix.map((r) => [...r]);
  const v = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  for (let sweep = 0; sweep < 64; sweep += 1) {
    const off = Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]);
    if (off < 1e-300) break;
    for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
      if (Math.abs(a[p][q]) < 1e-300) continue;
      const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
      const t = Math.sign(theta || 1) / (Math.abs(theta) + Math.sqrt(theta * theta + 1));
      const c = 1 / Math.sqrt(t * t + 1), s = t * c;
      for (let k = 0; k < 3; k += 1) {
        const akp = a[k][p], akq = a[k][q];
        a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq;
      }
      for (let k = 0; k < 3; k += 1) {
        const apk = a[p][k], aqk = a[q][k];
        a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk;
      }
      for (let k = 0; k < 3; k += 1) {
        const vkp = v[k][p], vkq = v[k][q];
        v[k][p] = c * vkp - s * vkq; v[k][q] = s * vkp + c * vkq;
      }
    }
  }
  const pairs = [0, 1, 2].map((i) => ({ value: a[i][i], vector: [v[0][i], v[1][i], v[2][i]] }));
  pairs.sort((x, y) => y.value - x.value);
  return pairs;
}

/** The size scale of the cloud: half the bounding-box diagonal (0 for a single position). */
export function extent(pc) {
  const bb = boundingBox(pc);
  return Math.hypot(bb.max[0] - bb.min[0], bb.max[1] - bb.min[1], bb.max[2] - bb.min[2]) / 2;
}

/**
 * Principal axes and rank.
 *
 * An eigenvalue counts as zero below `tolerance · extent²`; two count as
 * equal when they differ by less than `tolerance · extent²`. Within a group
 * of equal eigenvalues the directions are not unique: each axis in the group
 * reports `direction: null` and the group's dimension, never an arbitrary
 * vector chosen by the solver.
 */
export function principalAxes(pc, { tolerance = 1e-9 } = {}) {
  const e = extent(pc);
  const eps = tolerance * Math.max(e * e, Number.MIN_VALUE);
  const eig = symmetricEigen(covariance(pc)).map((x) => ({ ...x, value: Math.abs(x.value) < eps ? 0 : x.value }));
  const rank = eig.filter((x) => x.value > eps).length;
  const groups = eig.map((x) => eig.filter((y) => Math.abs(y.value - x.value) <= eps).length);
  const axes = eig.map((x, i) => Object.freeze({
    value: x.value,
    multiplicity: groups[i],
    unique: groups[i] === 1,
    direction: groups[i] === 1 ? Object.freeze(normalizeSign(x.vector)) : null,
  }));
  return Object.freeze({ rank, eigenvalues: Object.freeze(eig.map((x) => x.value)), axes: Object.freeze(axes), basis: Object.freeze(eig.map((x) => Object.freeze(x.vector))) });
}

/** A direction's sign is arbitrary; fix it so the largest component is positive. */
function normalizeSign(v) {
  const i = [0, 1, 2].reduce((b, k) => (Math.abs(v[k]) > Math.abs(v[b]) ? k : b), 0);
  return v[i] < 0 ? v.map((x) => -x) : [...v];
}

/**
 * The covariance ellipsoid at k standard deviations: centre C, semi-axes
 * k·√λ along an orthonormal eigenbasis. The ellipsoid is unique even when its
 * axes are not (a sphere has no preferred axes); `axesUnique` says which.
 * It is statistics of the positions, not a surface of the cloud.
 */
export function covarianceEllipsoid(pc, k = 1) {
  const pa = principalAxes(pc);
  return Object.freeze({
    kind: "COVARIANCE_ELLIPSOID",
    derived: true,
    center: centroid(pc),
    semiAxes: Object.freeze(pa.eigenvalues.map((l) => k * Math.sqrt(l))),
    basis: pa.basis,
    axesUnique: Object.freeze(pa.axes.map((a) => a.unique)),
    sigmas: k,
  });
}

/** Orthographic projection of the raw positions onto a coordinate plane. */
export function projectToPlane(pc, plane) {
  const idx = { XY: [0, 1], XZ: [0, 2], YZ: [1, 2] }[plane];
  if (!idx) throw new RangeError(`unknown plane ${plane}`);
  return Object.freeze(pc.points.map((p) => Object.freeze([p[idx[0]], p[idx[1]]])));
}
