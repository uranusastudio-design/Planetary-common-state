/**
 * pcs-primitive-cuboid.js — the 3D cuboid, and nothing it could stand for.
 *
 *   { (x, y, z) : |x − cx| ≤ a/2, |y − cy| ≤ b/2, |z − cz| ≤ c/2 }
 *
 * Entry 3 of the 3D primitive dictionary, and the first with corners. The
 * sphere and ellipsoid are smooth: every surface point has one normal. A
 * cuboid is eight vertices, twelve edges and six flat faces, and on an edge
 * or a vertex the normal is not defined. This module says so instead of
 * picking one.
 *
 * a, b, c are full side lengths along x, y, z, not half-lengths. Axis-aligned
 * in v1.0: a rotated box is a placement, and placement belongs to the data.
 * The cube is the special case a = b = c.
 */

export const CUBOID_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.CUBOID",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 3, ambient: 3, note: "a solid region of ℝ³ with a 2-dimensional boundary" }),
  definition: "{ (x, y, z) : |x − cx| ≤ a/2, |y − cy| ≤ b/2, |z − cz| ≤ c/2 }",
  parameters: Object.freeze({
    center: "(cx, cy, cz), each finite",
    size: "(a, b, c) full side lengths along x, y, z; each finite and greater than zero",
  }),
  orientation: "axis-aligned",
  topology: Object.freeze({ vertices: 8, edges: 12, faces: 6 }),
  special_cases: Object.freeze({
    CUBE: "a = b = c",
    SQUARE_PRISM: "two equal sides, the third different",
    CUBOID: "a, b, c all different",
  }),
  // Deliberately null. A box does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const AXES = ["x", "y", "z"];

/** A validated cuboid. Throws on anything that is not one. */
export function cuboid({ center = [0, 0, 0], size = [1, 1, 1] } = {}) {
  if (!isFiniteVec(center)) throw new TypeError("cuboid center must be three finite numbers");
  if (!isFiniteVec(size)) throw new TypeError("cuboid size must be three finite numbers");
  if (size.some((s) => s <= 0)) throw new RangeError("every side length must be greater than zero");
  return Object.freeze({ kind: "CUBOID", center: Object.freeze([...center]), size: Object.freeze([...size]) });
}

const half = (q) => q.size.map((s) => s / 2);
/** Offset from the centre, each coordinate divided by its half-side. */
const toUnit = (q, p) => [0, 1, 2].map((i) => (p[i] - q.center[i]) / (q.size[i] / 2));

/**
 * The implicit function max(|u|, |v|, |w|) − 1 in half-side units: zero on the
 * surface, negative inside, positive outside. Not a distance; see signedDistance.
 */
export function implicit(q, p) {
  const u = toUnit(q, p);
  return Math.max(Math.abs(u[0]), Math.abs(u[1]), Math.abs(u[2])) - 1;
}

/** Exact signed Euclidean distance to the surface. */
export function signedDistance(q, p) {
  const h = half(q);
  const d = [0, 1, 2].map((i) => Math.abs(p[i] - q.center[i]) - h[i]);
  const outside = Math.hypot(...d.map((x) => Math.max(x, 0)));
  const insideDepth = Math.min(Math.max(d[0], d[1], d[2]), 0);
  return outside + insideDepth;
}

export function onSurface(q, p, tolerance = 1e-9) {
  return Math.abs(implicit(q, p)) <= tolerance;
}

export function inside(q, p) {
  return implicit(q, p) < 0;
}

/** The eight vertices. Vertex k has sign (−1)^(bit) per axis, bit i of k set meaning +. */
export function vertices(q) {
  const h = half(q);
  const out = [];
  for (let k = 0; k < 8; k += 1) {
    out.push(Object.freeze([0, 1, 2].map((i) => q.center[i] + ((k >> i) & 1 ? h[i] : -h[i]))));
  }
  return Object.freeze(out);
}

/** The twelve edges: pairs of vertex indices that differ in exactly one coordinate. */
export const EDGES = Object.freeze((() => {
  const out = [];
  for (let k = 0; k < 8; k += 1) {
    for (let i = 0; i < 3; i += 1) {
      const m = k | (1 << i);
      if (m !== k) out.push(Object.freeze({ a: k, b: m, axis: AXES[i] }));
    }
  }
  return out;
})());

/**
 * The six faces, each with its outward normal and its four vertices in order
 * around the face, counter-clockwise seen from outside.
 */
export const FACES = Object.freeze((() => {
  const out = [];
  for (let i = 0; i < 3; i += 1) {
    const j = (i + 1) % 3, k = (i + 2) % 3;
    for (const sign of [-1, 1]) {
      const bit = sign > 0 ? 1 << i : 0;
      // Walk the face's square in the (j, k) plane.
      const loop = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([sj, sk]) => bit | (sj << j) | (sk << k));
      if (sign < 0) loop.reverse();
      const normal = [0, 0, 0];
      normal[i] = sign;
      out.push(Object.freeze({
        id: `${sign > 0 ? "+" : "−"}${AXES[i]}`,
        axis: AXES[i], sign, normal: Object.freeze(normal), vertices: Object.freeze(loop),
      }));
    }
  }
  return out;
})());

/** The centre of a face, in world coordinates. */
export function faceCenter(q, face) {
  const i = AXES.indexOf(face.axis);
  const c = [...q.center];
  c[i] += face.sign * (q.size[i] / 2);
  return Object.freeze(c);
}

export function faceArea(q, face) {
  const i = AXES.indexOf(face.axis);
  return q.size[(i + 1) % 3] * q.size[(i + 2) % 3];
}

/**
 * Which faces a surface point lies on: one for a face interior, two on an
 * edge, three at a vertex, none off the surface.
 */
export function facesAt(q, p, tolerance = 1e-9) {
  if (!onSurface(q, p, tolerance)) return Object.freeze([]);
  const u = toUnit(q, p);
  return Object.freeze(FACES.filter((f) => {
    const i = AXES.indexOf(f.axis);
    return Math.abs(u[i] - f.sign) <= tolerance;
  }));
}

/**
 * Outward unit normal on a face interior. On an edge or a vertex there is no
 * single normal, and off the surface there is none; both throw rather than
 * choose.
 */
export function normalAt(q, p, tolerance = 1e-9) {
  const on = facesAt(q, p, tolerance);
  if (on.length === 0) throw new RangeError("the point is not on the surface");
  if (on.length > 1) throw new RangeError(`the normal is not unique on ${on.length === 2 ? "an edge" : "a vertex"}`);
  return on[0].normal;
}

function radicalInverse(i, base) {
  let f = 1, r = 0;
  for (let k = i; k > 0; k = Math.floor(k / base)) { f /= base; r += f * (k % base); }
  return r;
}

/**
 * n points spread over the surface by area: a face is chosen in proportion to
 * its area and a point placed on it, both from Halton sequences, so the result
 * is deterministic. Points land on face interiors, never exactly on an edge.
 */
export function surfacePoints(q, n = 256) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("sample count must be a positive integer");
  const areas = FACES.map((f) => faceArea(q, f));
  const total = areas.reduce((s, x) => s + x, 0);
  const cumulative = [];
  areas.reduce((s, x, i) => (cumulative[i] = s + x / total), 0);
  const out = [];
  for (let m = 1; out.length < n; m += 1) {
    const pick = radicalInverse(m, 2);
    const fi = cumulative.findIndex((c) => pick < c);
    const face = FACES[fi === -1 ? FACES.length - 1 : fi];
    const i = AXES.indexOf(face.axis), j = (i + 1) % 3, k = (i + 2) % 3;
    const p = [...faceCenter(q, face)];
    // Kept strictly inside the face so no sample is an edge point.
    const s = radicalInverse(m, 3), t = radicalInverse(m, 5);
    if (s === 0 || t === 0) continue;
    p[j] += (s - 0.5) * q.size[j];
    p[k] += (t - 0.5) * q.size[k];
    out.push(Object.freeze(p));
  }
  return Object.freeze(out);
}

/** The twelve edges as world-space segments. */
export function wireframe(q) {
  const v = vertices(q);
  return Object.freeze(EDGES.map((e) => Object.freeze({ axis: e.axis, a: e.a, b: e.b, points: Object.freeze([v[e.a], v[e.b]]) })));
}

/** The three coordinate cross-sections through the centre: rectangles. */
export function crossSections(q) {
  const [cx, cy, cz] = q.center;
  const [a, b, c] = q.size;
  const rect = (plane, axes, w, h, map) => Object.freeze({
    plane, axes: Object.freeze(axes), size: Object.freeze([w, h]),
    points: Object.freeze([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, t]) => Object.freeze(map((s * w) / 2, (t * h) / 2)))),
  });
  return Object.freeze([
    rect("XY", ["x", "y"], a, b, (s, t) => [cx + s, cy + t, cz]),
    rect("XZ", ["x", "z"], a, c, (s, t) => [cx + s, cy, cz + t]),
    rect("YZ", ["y", "z"], b, c, (s, t) => [cx, cy + s, cz + t]),
  ]);
}

/** Which special case this is, and the axis of the odd side for a square prism. */
export function classify(q, tolerance = 1e-9) {
  const [a, b, c] = q.size;
  const eq = (p, r) => Math.abs(p - r) <= tolerance * Math.max(p, r);
  if (eq(a, b) && eq(b, c)) return Object.freeze({ type: "CUBE", oddAxis: null });
  if (eq(a, b)) return Object.freeze({ type: "SQUARE_PRISM", oddAxis: "z" });
  if (eq(a, c)) return Object.freeze({ type: "SQUARE_PRISM", oddAxis: "y" });
  if (eq(b, c)) return Object.freeze({ type: "SQUARE_PRISM", oddAxis: "x" });
  return Object.freeze({ type: "CUBOID", oddAxis: null });
}

export const volume = (q) => q.size[0] * q.size[1] * q.size[2];
export const surfaceArea = (q) => {
  const [a, b, c] = q.size;
  return 2 * (a * b + b * c + c * a);
};
export const spaceDiagonal = (q) => Math.hypot(...q.size);

export function boundingBox(q) {
  const v = vertices(q);
  return Object.freeze({ min: v[0], max: v[7] });
}
