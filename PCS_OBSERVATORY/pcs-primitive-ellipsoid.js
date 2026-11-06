/**
 * pcs-primitive-ellipsoid.js — the 3D ellipsoid, and nothing it could stand for.
 *
 *   (x − cx)²/a² + (y − cy)²/b² + (z − cz)²/c² = 1
 *
 * Entry 2 of the 3D primitive dictionary. The sphere's single radius is
 * released into three semi-axes, one per coordinate direction, so this is the
 * first primitive that scales x, y and z independently. Axis-aligned only in
 * v1.0: a rotated ellipsoid is a placement, and placement belongs to the data.
 *
 * Like the sphere it has no label and no meaning. Whether a flattened
 * ellipsoid is a planet, a droplet or a covariance is decided by the data that
 * places it.
 */

export const ELLIPSOID_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.ELLIPSOID",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 2, ambient: 3, note: "the surface (x/a)² + (y/b)² + (z/c)² = 1 in ℝ³" }),
  equation: "(x − cx)²/a² + (y − cy)²/b² + (z − cz)²/c² = 1",
  parametric: "x = cx + a sin v cos u · y = cy + b sin v sin u · z = cz + c cos v · u ∈ [0, 2π) · v ∈ [0, π]",
  parameters: Object.freeze({
    center: "(cx, cy, cz), each finite",
    semiAxes: "(a, b, c) along x, y, z; each finite and greater than zero",
  }),
  orientation: "axis-aligned",
  special_cases: Object.freeze({
    SPHERE: "a = b = c",
    OBLATE_SPHEROID: "two equal semi-axes, the third shorter",
    PROLATE_SPHEROID: "two equal semi-axes, the third longer",
    TRIAXIAL: "a, b, c all different",
  }),
  // Deliberately null. An ellipsoid does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

const EPS = 1e-9;
const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);

/** A validated ellipsoid. Throws on anything that is not one. */
export function ellipsoid({ center = [0, 0, 0], semiAxes = [1, 1, 1] } = {}) {
  if (!isFiniteVec(center)) throw new TypeError("ellipsoid center must be three finite numbers");
  if (!isFiniteVec(semiAxes)) throw new TypeError("ellipsoid semiAxes must be three finite numbers");
  if (semiAxes.some((s) => s <= 0)) throw new RangeError("every semi-axis must be greater than zero");
  return Object.freeze({ kind: "ELLIPSOID", center: Object.freeze([...center]), semiAxes: Object.freeze([...semiAxes]) });
}

/** The point in the unit-sphere frame: ((x − cx)/a, (y − cy)/b, (z − cz)/c). */
const toUnit = (e, p) => [0, 1, 2].map((i) => (p[i] - e.center[i]) / e.semiAxes[i]);

/** The implicit function: zero on the surface, negative inside, positive outside. */
export function implicit(e, p) {
  const [u, v, w] = toUnit(e, p);
  return u * u + v * v + w * w - 1;
}

/** Whether a point lies on the surface, to a relative tolerance. */
export function onSurface(e, p, tolerance = 1e-9) {
  return Math.abs(implicit(e, p)) <= tolerance;
}

/** Whether a point is strictly inside. */
export function inside(e, p) {
  return implicit(e, p) < 0;
}

/**
 * Outward unit normal: the normalised gradient of the implicit function,
 * ((x − cx)/a², (y − cy)/b², (z − cz)/c²). Not the radial direction unless the
 * ellipsoid is a sphere. Undefined at the centre, so it throws there.
 */
export function normalAt(e, p) {
  const g = [0, 1, 2].map((i) => (p[i] - e.center[i]) / (e.semiAxes[i] * e.semiAxes[i]));
  const n = Math.hypot(...g);
  if (n < EPS) throw new RangeError("the normal is undefined at the centre");
  return Object.freeze(g.map((x) => x / n));
}

/** The surface point at longitude u and colatitude v. z is the polar axis. */
export function pointAt(e, u, v) {
  const [cx, cy, cz] = e.center;
  const [a, b, c] = e.semiAxes;
  return Object.freeze([
    cx + a * Math.sin(v) * Math.cos(u),
    cy + b * Math.sin(v) * Math.sin(u),
    cz + c * Math.cos(v),
  ]);
}

// Radical inverse in a prime base: a deterministic, well-spread sequence.
function radicalInverse(i, base) {
  let f = 1, r = 0;
  for (let k = i; k > 0; k = Math.floor(k / base)) { f /= base; r += f * (k % base); }
  return r;
}

/**
 * n points spread evenly over the surface by area.
 *
 * Stretching evenly spread sphere points would crowd them where the surface
 * is compressed, so each unit-sphere direction d is kept with probability
 * proportional to the area the stretch gives it,
 *   √((bc·dx)² + (ac·dy)² + (ab·dz)²) / max(bc, ac, ab).
 * The candidates and the acceptance draws both come from Halton sequences, so
 * the result is deterministic.
 */
export function surfacePoints(e, n = 256) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("sample count must be a positive integer");
  const [a, b, c] = e.semiAxes;
  const [cx, cy, cz] = e.center;
  const wmax = Math.max(b * c, a * c, a * b);
  const out = [];
  for (let i = 1; out.length < n; i += 1) {
    const z = 1 - 2 * radicalInverse(i, 2);
    const phi = 2 * Math.PI * radicalInverse(i, 3);
    const ring = Math.sqrt(Math.max(0, 1 - z * z));
    const d = [ring * Math.cos(phi), ring * Math.sin(phi), z];
    const w = Math.hypot(b * c * d[0], a * c * d[1], a * b * d[2]) / wmax;
    if (radicalInverse(i, 5) < w) out.push(Object.freeze([cx + a * d[0], cy + b * d[1], cz + c * d[2]]));
  }
  return Object.freeze(out);
}

/** Latitude and longitude rings of the parametrisation, each a closed polyline. */
export function wireframe(e, { latitudes = 5, longitudes = 8, segments = 64 } = {}) {
  if (latitudes < 0 || longitudes < 0 || segments < 3) throw new RangeError("invalid wireframe resolution");
  const rings = [];
  for (let i = 1; i <= latitudes; i += 1) {
    const v = (Math.PI * i) / (latitudes + 1);
    const pts = [];
    for (let k = 0; k <= segments; k += 1) pts.push(pointAt(e, (2 * Math.PI * k) / segments, v));
    rings.push(Object.freeze({ family: "LATITUDE", colatitude: v, points: Object.freeze(pts) }));
  }
  for (let j = 0; j < longitudes; j += 1) {
    const u = (2 * Math.PI * j) / longitudes;
    const pts = [];
    for (let k = 0; k <= segments; k += 1) {
      const t = (2 * Math.PI * k) / segments;
      pts.push(pointAt(e, t <= Math.PI ? u : u + Math.PI, t <= Math.PI ? t : 2 * Math.PI - t));
    }
    rings.push(Object.freeze({ family: "LONGITUDE", longitude: u, points: Object.freeze(pts) }));
  }
  return Object.freeze(rings);
}

/**
 * The three coordinate cross-sections through the centre. Each is an ellipse
 * whose semi-axes are two of (a, b, c).
 */
export function crossSections(e, segments = 96) {
  const [cx, cy, cz] = e.center;
  const [a, b, c] = e.semiAxes;
  const ellipse = (plane, axes, r1, r2, map) => {
    const pts = [];
    for (let k = 0; k <= segments; k += 1) {
      const t = (2 * Math.PI * k) / segments;
      pts.push(Object.freeze(map(r1 * Math.cos(t), r2 * Math.sin(t))));
    }
    return Object.freeze({ plane, axes: Object.freeze(axes), semiAxes: Object.freeze([r1, r2]), points: Object.freeze(pts) });
  };
  return Object.freeze([
    ellipse("XY", ["x", "y"], a, b, (s, t) => [cx + s, cy + t, cz]),
    ellipse("XZ", ["x", "z"], a, c, (s, t) => [cx + s, cy, cz + t]),
    ellipse("YZ", ["y", "z"], b, c, (s, t) => [cx, cy + s, cz + t]),
  ]);
}

/** Which special case this is, and its axis of symmetry when it has one. */
export function classify(e, tolerance = 1e-9) {
  const [a, b, c] = e.semiAxes;
  const eq = (p, q) => Math.abs(p - q) <= tolerance * Math.max(p, q);
  if (eq(a, b) && eq(b, c)) return Object.freeze({ type: "SPHERE", symmetryAxis: null });
  const pairs = [[a, b, c, "z"], [a, c, b, "y"], [b, c, a, "x"]];
  for (const [p, q, odd, axis] of pairs) {
    if (eq(p, q)) return Object.freeze({ type: odd < p ? "OBLATE_SPHEROID" : "PROLATE_SPHEROID", symmetryAxis: axis });
  }
  return Object.freeze({ type: "TRIAXIAL", symmetryAxis: null });
}

export const volume = (e) => (4 / 3) * Math.PI * e.semiAxes[0] * e.semiAxes[1] * e.semiAxes[2];

// Gauss–Legendre nodes and weights on [−1, 1], by Newton iteration.
function gaussLegendre(n) {
  const nodes = [], weights = [];
  for (let i = 0; i < n; i += 1) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5));
    let dp = 0;
    for (let it = 0; it < 100; it += 1) {
      let p0 = 1, p1 = x;
      for (let k = 2; k <= n; k += 1) [p0, p1] = [p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k];
      dp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp;
      x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    nodes.push(x);
    weights.push(2 / ((1 - x * x) * dp * dp));
  }
  return { nodes, weights };
}
const GL = gaussLegendre(64);

/**
 * Surface area. There is no elementary closed form for a triaxial ellipsoid,
 * so this integrates |∂u × ∂v| over the parametrisation: Gauss–Legendre in the
 * colatitude and the trapezoid rule, exact for periodic integrands, in the
 * longitude. Checked against the closed forms for the sphere and spheroids.
 */
export function surfaceArea(e, { longitudeSamples = 128 } = {}) {
  const [a, b, c] = e.semiAxes;
  let total = 0;
  for (let i = 0; i < GL.nodes.length; i += 1) {
    const v = (Math.PI / 2) * (GL.nodes[i] + 1);
    const sv = Math.sin(v), cv = Math.cos(v);
    let ring = 0;
    for (let k = 0; k < longitudeSamples; k += 1) {
      const u = (2 * Math.PI * k) / longitudeSamples;
      const cu = Math.cos(u), su = Math.sin(u);
      ring += sv * Math.sqrt((b * c * sv * cu) ** 2 + (a * c * sv * su) ** 2 + (a * b * cv) ** 2);
    }
    total += GL.weights[i] * ring * ((2 * Math.PI) / longitudeSamples);
  }
  return total * (Math.PI / 2);
}

export function boundingBox(e) {
  const lo = e.center.map((x, i) => x - e.semiAxes[i]);
  const hi = e.center.map((x, i) => x + e.semiAxes[i]);
  return Object.freeze({ min: Object.freeze(lo), max: Object.freeze(hi) });
}
