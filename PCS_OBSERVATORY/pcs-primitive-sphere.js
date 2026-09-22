/**
 * pcs-primitive-sphere.js — the 3D sphere, and nothing it could stand for.
 *
 *   (x − cx)² + (y − cy)² + (z − cz)² = r²
 *
 * This is the first entry of the 3D primitive dictionary. It is pure geometry:
 * a centre, a radius, the implicit surface they define, and the samplings a
 * renderer needs. It has no label, no meaning and no source record, and it
 * knows no artifact. What a sphere drawn on screen stands for is decided by
 * the data that places it, never here — the
 * projection renderer once carried one paper's example data, and a primitive
 * that knows what it represents is the same defect one layer down.
 *
 * Everything returned is deterministic and frozen, so a figure can be checked
 * against the parameters that produced it.
 */

export const SPHERE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.SPHERE",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 2, ambient: 3, note: "the surface x² + y² + z² = r² in ℝ³" }),
  equation: "(x − cx)² + (y − cy)² + (z − cz)² = r²",
  parameters: Object.freeze({
    center: "(cx, cy, cz), each finite",
    radius: "r, finite and greater than zero",
  }),
  // Deliberately null. A sphere does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

const EPS = 1e-9;
const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** A validated sphere. Throws on anything that is not a sphere. */
export function sphere({ center = [0, 0, 0], radius = 1 } = {}) {
  if (!isFiniteVec(center)) throw new TypeError("sphere center must be three finite numbers");
  if (!Number.isFinite(radius) || radius <= 0) throw new RangeError("sphere radius must be finite and greater than zero");
  return Object.freeze({ kind: "SPHERE", center: Object.freeze([...center]), radius });
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (v) => Math.hypot(v[0], v[1], v[2]);

/** The implicit function: zero on the surface, negative inside, positive outside. */
export function implicit(s, p) {
  const d = sub(p, s.center);
  return d[0] * d[0] + d[1] * d[1] + d[2] * d[2] - s.radius * s.radius;
}

/** Signed distance from the surface. */
export function signedDistance(s, p) {
  return len(sub(p, s.center)) - s.radius;
}

/** Whether a point lies on the surface, to a tolerance relative to the radius. */
export function onSurface(s, p, tolerance = 1e-9) {
  return Math.abs(signedDistance(s, p)) <= tolerance * Math.max(1, s.radius);
}

/** Whether a point is strictly inside. */
export function inside(s, p) {
  return signedDistance(s, p) < 0;
}

/** Outward unit normal at a surface point. Undefined at the centre, so it throws there. */
export function normalAt(s, p) {
  const d = sub(p, s.center);
  const n = len(d);
  if (n < EPS) throw new RangeError("the normal is undefined at the centre");
  return Object.freeze([d[0] / n, d[1] / n, d[2] / n]);
}

/**
 * The surface point at longitude u ∈ [0, 2π) and colatitude v ∈ [0, π]:
 * c + r (sin v cos u, sin v sin u, cos v). z is the polar axis.
 */
export function pointAt(s, u, v) {
  const [cx, cy, cz] = s.center;
  const r = s.radius;
  return Object.freeze([
    cx + r * Math.sin(v) * Math.cos(u),
    cy + r * Math.sin(v) * Math.sin(u),
    cz + r * Math.cos(v),
  ]);
}

/**
 * n points spread evenly over the surface (Fibonacci lattice).
 *
 * n = 1 returns the north pole. The sampler this replaces divided by n − 1 and
 * returned a point made of NaN for a single sample.
 */
export function surfacePoints(s, n = 256) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("sample count must be a positive integer");
  const golden = Math.PI * (3 - Math.sqrt(5));
  const [cx, cy, cz] = s.center;
  const r = s.radius;
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const z = n === 1 ? 1 : 1 - (2 * i) / (n - 1);
    const ring = Math.sqrt(Math.max(0, 1 - z * z));
    const theta = golden * i;
    out.push(Object.freeze([cx + r * ring * Math.cos(theta), cy + r * ring * Math.sin(theta), cz + r * z]));
  }
  return Object.freeze(out);
}

/**
 * Latitude and longitude rings, each a closed polyline on the surface.
 *
 * Latitudes exclude the poles, where a ring degenerates to a point.
 */
export function wireframe(s, { latitudes = 5, longitudes = 8, segments = 64 } = {}) {
  if (latitudes < 0 || longitudes < 0 || segments < 3) throw new RangeError("invalid wireframe resolution");
  const rings = [];
  for (let i = 1; i <= latitudes; i += 1) {
    const v = (Math.PI * i) / (latitudes + 1);
    const pts = [];
    for (let k = 0; k <= segments; k += 1) pts.push(pointAt(s, (2 * Math.PI * k) / segments, v));
    rings.push(Object.freeze({ family: "LATITUDE", colatitude: v, points: Object.freeze(pts) }));
  }
  for (let j = 0; j < longitudes; j += 1) {
    const u = (2 * Math.PI * j) / longitudes;
    const pts = [];
    // A full meridian circle through both poles.
    for (let k = 0; k <= segments; k += 1) {
      const t = (2 * Math.PI * k) / segments;
      pts.push(pointAt(s, t <= Math.PI ? u : u + Math.PI, t <= Math.PI ? t : 2 * Math.PI - t));
    }
    rings.push(Object.freeze({ family: "LONGITUDE", longitude: u, points: Object.freeze(pts) }));
  }
  return Object.freeze(rings);
}

export const surfaceArea = (s) => 4 * Math.PI * s.radius * s.radius;
export const volume = (s) => (4 / 3) * Math.PI * s.radius ** 3;

export function boundingBox(s) {
  const [cx, cy, cz] = s.center;
  const r = s.radius;
  return Object.freeze({ min: Object.freeze([cx - r, cy - r, cz - r]), max: Object.freeze([cx + r, cy + r, cz + r]) });
}
