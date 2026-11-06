/**
 * pcs-primitive-cylinder.js — the right circular cylinder, and nothing it could stand for.
 *
 *   (x − cx)² + (y − cy)² ≤ r²,   |z − cz| ≤ h/2
 *
 * Entry 4 of the 3D primitive dictionary. The first primitive that is curved
 * and cornered at once: a lateral surface curved in one direction and flat in
 * the other, two flat caps, and two rim circles where they meet. On the
 * lateral surface and on the caps the normal is unique; on a rim it is not,
 * and it is refused there, as on the cuboid's edges.
 *
 * Axis along z in v1.0. A tilted cylinder is a placement, and placement
 * belongs to the data.
 */

export const CYLINDER_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.CYLINDER",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 3, ambient: 3, note: "a solid region of ℝ³ with a 2-dimensional boundary" }),
  definition: "(x − cx)² + (y − cy)² ≤ r², |z − cz| ≤ h/2",
  parametric: "lateral: x = cx + r cos u · y = cy + r sin u · z = cz + t · u ∈ [0, 2π) · t ∈ [−h/2, h/2]",
  parameters: Object.freeze({
    center: "(cx, cy, cz), each finite; the midpoint of the axis",
    radius: "r, finite and greater than zero",
    height: "h, finite and greater than zero; the full length of the axis",
  }),
  axis: "z",
  components: Object.freeze({
    LATERAL: "(x − cx)² + (y − cy)² = r², |z − cz| < h/2",
    TOP_CAP: "z = cz + h/2, (x − cx)² + (y − cy)² < r²",
    BOTTOM_CAP: "z = cz − h/2, (x − cx)² + (y − cy)² < r²",
    RIMS: "the two circles z = cz ± h/2, (x − cx)² + (y − cy)² = r²",
  }),
  // The limits h → 0 (a disk) and r → 0 (a segment) are not cylinders: both
  // parameters must stay positive. They are named, not admitted.
  limits: Object.freeze({ DISK: "h → 0", SEGMENT: "r → 0" }),
  // Deliberately null. A cylinder does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

export const COMPONENT = Object.freeze({ LATERAL: "LATERAL", TOP_CAP: "TOP_CAP", BOTTOM_CAP: "BOTTOM_CAP" });

const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = (x) => Number.isFinite(x) && x > 0;

/** A validated cylinder. Throws on anything that is not one. */
export function cylinder({ center = [0, 0, 0], radius = 1, height = 2 } = {}) {
  if (!isFiniteVec(center)) throw new TypeError("cylinder center must be three finite numbers");
  if (!positive(radius)) throw new RangeError("cylinder radius must be finite and greater than zero");
  if (!positive(height)) throw new RangeError("cylinder height must be finite and greater than zero");
  return Object.freeze({ kind: "CYLINDER", center: Object.freeze([...center]), radius, height });
}

/** Distance from the axis and signed height above the centre. */
function local(k, p) {
  return { rho: Math.hypot(p[0] - k.center[0], p[1] - k.center[1]), z: p[2] - k.center[2] };
}

/** max(ρ/r, |z|/(h/2)) − 1: zero on the surface, negative inside, positive outside. */
export function implicit(k, p) {
  const { rho, z } = local(k, p);
  return Math.max(rho / k.radius, Math.abs(z) / (k.height / 2)) - 1;
}

/** Exact signed Euclidean distance to the surface. */
export function signedDistance(k, p) {
  const { rho, z } = local(k, p);
  const d0 = rho - k.radius, d1 = Math.abs(z) - k.height / 2;
  return Math.hypot(Math.max(d0, 0), Math.max(d1, 0)) + Math.min(Math.max(d0, d1), 0);
}

export function onSurface(k, p, tolerance = 1e-9) {
  return Math.abs(implicit(k, p)) <= tolerance;
}

export function inside(k, p) {
  return implicit(k, p) < 0;
}

/** Which components a surface point lies on: one inside a component, two on a rim, none off the surface. */
export function componentsAt(k, p, tolerance = 1e-9) {
  if (!onSurface(k, p, tolerance)) return Object.freeze([]);
  const { rho, z } = local(k, p);
  const out = [];
  if (Math.abs(rho / k.radius - 1) <= tolerance) out.push(COMPONENT.LATERAL);
  if (Math.abs(z / (k.height / 2) - 1) <= tolerance) out.push(COMPONENT.TOP_CAP);
  if (Math.abs(z / (k.height / 2) + 1) <= tolerance) out.push(COMPONENT.BOTTOM_CAP);
  return Object.freeze(out);
}

/**
 * Outward unit normal: horizontal and radial on the lateral surface, ±z on a
 * cap. On a rim two components meet and there is no single normal; off the
 * surface there is none. Both throw rather than choose.
 */
export function normalAt(k, p, tolerance = 1e-9) {
  const on = componentsAt(k, p, tolerance);
  if (on.length === 0) throw new RangeError("the point is not on the surface");
  if (on.length > 1) throw new RangeError("the normal is not unique on a rim");
  if (on[0] === COMPONENT.TOP_CAP) return Object.freeze([0, 0, 1]);
  if (on[0] === COMPONENT.BOTTOM_CAP) return Object.freeze([0, 0, -1]);
  const dx = p[0] - k.center[0], dy = p[1] - k.center[1];
  const n = Math.hypot(dx, dy);
  return Object.freeze([dx / n, dy / n, 0]);
}

/** The lateral point at angle u and height t above the centre. */
export function lateralPoint(k, u, t) {
  return Object.freeze([k.center[0] + k.radius * Math.cos(u), k.center[1] + k.radius * Math.sin(u), k.center[2] + t]);
}

export const lateralArea = (k) => 2 * Math.PI * k.radius * k.height;
export const capArea = (k) => Math.PI * k.radius * k.radius;
export const surfaceArea = (k) => lateralArea(k) + 2 * capArea(k);
export const volume = (k) => Math.PI * k.radius * k.radius * k.height;

function radicalInverse(i, base) {
  let f = 1, r = 0;
  for (let m = i; m > 0; m = Math.floor(m / base)) { f /= base; r += f * (m % base); }
  return r;
}

/**
 * n points spread over the surface by area: a component is chosen in
 * proportion to its area, then a point placed uniformly on it — on a cap by
 * radius r·√s, so the disk is not crowded at its centre. Halton sequences make
 * it deterministic. No sample lands on a rim.
 */
export function surfacePoints(k, n = 256) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("sample count must be a positive integer");
  const total = surfaceArea(k);
  const lateralShare = lateralArea(k) / total;
  const capShare = capArea(k) / total;
  const out = [];
  for (let m = 1; out.length < n; m += 1) {
    const pick = radicalInverse(m, 2), s = radicalInverse(m, 3), t = radicalInverse(m, 5);
    if (s === 0 || t === 0) continue;
    const u = 2 * Math.PI * t;
    if (pick < lateralShare) {
      out.push(lateralPoint(k, u, (s - 0.5) * k.height));
    } else {
      const top = pick < lateralShare + capShare;
      const rr = k.radius * Math.sqrt(s);
      out.push(Object.freeze([
        k.center[0] + rr * Math.cos(u),
        k.center[1] + rr * Math.sin(u),
        k.center[2] + (top ? 1 : -1) * (k.height / 2),
      ]));
    }
  }
  return Object.freeze(out);
}

/**
 * The wireframe: the two rims, intermediate rings on the lateral surface, and
 * vertical rulings. Rings are closed polylines; rulings are segments.
 */
export function wireframe(k, { rings = 3, rulings = 12, segments = 64 } = {}) {
  if (rings < 0 || rulings < 0 || segments < 3) throw new RangeError("invalid wireframe resolution");
  const half = k.height / 2;
  const circle = (t) => {
    const pts = [];
    for (let i = 0; i <= segments; i += 1) pts.push(lateralPoint(k, (2 * Math.PI * i) / segments, t));
    return Object.freeze(pts);
  };
  const out = [
    Object.freeze({ family: "RIM", position: "TOP", points: circle(half) }),
    Object.freeze({ family: "RIM", position: "BOTTOM", points: circle(-half) }),
  ];
  for (let i = 1; i <= rings; i += 1) {
    const t = -half + (k.height * i) / (rings + 1);
    out.push(Object.freeze({ family: "RING", height: t, points: circle(t) }));
  }
  for (let j = 0; j < rulings; j += 1) {
    const u = (2 * Math.PI * j) / rulings;
    out.push(Object.freeze({ family: "RULING", angle: u, points: Object.freeze([lateralPoint(k, u, -half), lateralPoint(k, u, half)]) }));
  }
  return Object.freeze(out);
}

/**
 * The three coordinate cross-sections through the centre: across the axis a
 * circle of radius r, along it a 2r × h rectangle.
 */
export function crossSections(k, segments = 96) {
  const [cx, cy, cz] = k.center;
  const r = k.radius, h = k.height;
  const circle = [];
  for (let i = 0; i <= segments; i += 1) {
    const u = (2 * Math.PI * i) / segments;
    circle.push(Object.freeze([cx + r * Math.cos(u), cy + r * Math.sin(u), cz]));
  }
  const rect = (map) => Object.freeze([[-1, -1], [1, -1], [1, 1], [-1, 1], [-1, -1]].map(([s, t]) => Object.freeze(map(s * r, (t * h) / 2))));
  return Object.freeze([
    Object.freeze({ plane: "XY", shape: "CIRCLE", size: Object.freeze([2 * r, 2 * r]), points: Object.freeze(circle) }),
    Object.freeze({ plane: "XZ", shape: "RECTANGLE", size: Object.freeze([2 * r, h]), points: rect((s, t) => [cx + s, cy, cz + t]) }),
    Object.freeze({ plane: "YZ", shape: "RECTANGLE", size: Object.freeze([2 * r, h]), points: rect((s, t) => [cx, cy + s, cz + t]) }),
  ]);
}

/**
 * Proportion, by h against the diameter 2r: EQUILATERAL when they are equal
 * (the cylinder fits a cube), ELONGATED when taller, FLAT when shorter.
 */
export function classify(k, tolerance = 1e-9) {
  const aspect = k.height / (2 * k.radius);
  const type = Math.abs(aspect - 1) <= tolerance ? "EQUILATERAL" : aspect > 1 ? "ELONGATED" : "FLAT";
  return Object.freeze({ type, aspect });
}

export function boundingBox(k) {
  const [cx, cy, cz] = k.center;
  const r = k.radius, h2 = k.height / 2;
  return Object.freeze({ min: Object.freeze([cx - r, cy - r, cz - h2]), max: Object.freeze([cx + r, cy + r, cz + h2]) });
}
