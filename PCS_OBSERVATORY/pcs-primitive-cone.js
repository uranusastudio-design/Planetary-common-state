/**
 * pcs-primitive-cone.js — the right circular cone, and nothing it could stand for.
 *
 *   B = C − (0, 0, h/2),  V = C + (0, 0, h/2)
 *   (x − cx)² + (y − cy)² ≤ ( r · (cz + h/2 − z) / h )²,   |z − cz| ≤ h/2
 *
 * Entry 5 of the 3D primitive dictionary. The first primitive with a single
 * point where the surface is not smooth: the vertex V, where every generator
 * meets. The design decisions are in primitive-cone-design-notes.md:
 *
 *   - three reference points with distinct roles, never synonyms —
 *     C the canonical centre (the axis midpoint, as for the cylinder),
 *     B the base centre, V the vertex;
 *   - the normal is refused at V and on the base rim, and nowhere else. The
 *     silhouette generators are ordinary lateral points with a unique normal:
 *     they are a visibility boundary (n·v = 0), not a singularity.
 *
 * Axis along +z in v1.0; a tilted cone is a placement, and placement belongs
 * to the data.
 */

export const CONE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.CONE",
  version: "1.0",
  dimension: 3,
  // Intrinsic dimension against ambient dimension, kept apart so that a
  // source naming a higher-dimensional object (S³ ⊂ ℝ⁴) is refused as a
  // dimension mismatch rather than as a missing parameter.
  dimensions: Object.freeze({ intrinsic: 3, ambient: 3, note: "a solid region of ℝ³ with a 2-dimensional boundary" }),
  definition: "ρ ≤ r · (h/2 − z′) / h, |z′| ≤ h/2, with ρ, z′ measured from the axis midpoint C",
  parametric: "lateral: x = cx + r t cos u · y = cy + r t sin u · z = cz + h/2 − h t · u ∈ [0, 2π) · t ∈ [0, 1]",
  parameters: Object.freeze({
    center: "C = (cx, cy, cz), the midpoint of the axis from B to V",
    radius: "r, the base radius; finite and greater than zero",
    height: "h, the axis length from B to V; finite and greater than zero",
  }),
  reference_points: Object.freeze({
    C: "canonical centre: axis midpoint",
    B: "base centre: C − (0, 0, h/2)",
    V: "vertex: C + (0, 0, h/2)",
  }),
  axis: "+z (base to vertex)",
  components: Object.freeze({
    LATERAL: "the curved surface between V and the base rim, both excluded",
    BASE: "the disk z = cz − h/2, ρ < r",
    VERTEX: "V: no single normal",
    RIM: "the base circle: no single normal",
  }),
  limits: Object.freeze({ DISK: "h → 0", SEGMENT: "r → 0" }),
  // Deliberately null. A cone does not represent anything by itself.
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]),
});

export const COMPONENT = Object.freeze({ LATERAL: "LATERAL", BASE: "BASE", VERTEX: "VERTEX" });

const isFiniteVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = (x) => Number.isFinite(x) && x > 0;

/** A validated cone. Throws on anything that is not one. */
export function cone({ center = [0, 0, 0], radius = 1, height = 2 } = {}) {
  if (!isFiniteVec(center)) throw new TypeError("cone center must be three finite numbers");
  if (!positive(radius)) throw new RangeError("cone radius must be finite and greater than zero");
  if (!positive(height)) throw new RangeError("cone height must be finite and greater than zero");
  return Object.freeze({ kind: "CONE", center: Object.freeze([...center]), radius, height });
}

/** V, the vertex. */
export const vertex = (k) => Object.freeze([k.center[0], k.center[1], k.center[2] + k.height / 2]);
/** B, the base centre. */
export const baseCenter = (k) => Object.freeze([k.center[0], k.center[1], k.center[2] - k.height / 2]);
/** The slant length ℓ = √(r² + h²), the length of every generator. */
export const slant = (k) => Math.hypot(k.radius, k.height);

/** ρ from the axis, z′ above C. */
function local(k, p) {
  return { rho: Math.hypot(p[0] - k.center[0], p[1] - k.center[1]), z: p[2] - k.center[2] };
}

/** Distance from q to the segment a–b, in the (ρ, z′) half-plane. */
function segmentDistance(q, a, b) {
  const d = [b[0] - a[0], b[1] - a[1]];
  const t = Math.max(0, Math.min(1, ((q[0] - a[0]) * d[0] + (q[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1])));
  return Math.hypot(q[0] - (a[0] + t * d[0]), q[1] - (a[1] + t * d[1]));
}

/**
 * Exact signed Euclidean distance to the surface. In the half-plane of ρ and
 * z′ the solid is the triangle V, B, rim; its surface is the slanted edge
 * (the lateral surface) and the bottom edge (the base). The axis edge is the
 * axis of revolution, not surface.
 */
export function signedDistance(k, p) {
  const { rho, z } = local(k, p);
  const h2 = k.height / 2;
  const q = [rho, z];
  const V = [0, h2], R = [k.radius, -h2], B = [0, -h2];
  const d = Math.min(segmentDistance(q, V, R), segmentDistance(q, B, R));
  const insideSolid = z >= -h2 && z <= h2 && rho <= k.radius * (h2 - z) / k.height;
  return insideSolid ? -d : d;
}

/** Zero on the surface, negative inside, positive outside: the signed distance in units of max(r, h). */
export function implicit(k, p) {
  return signedDistance(k, p) / Math.max(k.radius, k.height);
}

export function onSurface(k, p, tolerance = 1e-9) {
  return Math.abs(implicit(k, p)) <= tolerance;
}

export function inside(k, p) {
  return signedDistance(k, p) < 0;
}

/**
 * What a surface point lies on: [VERTEX] at V; [LATERAL, BASE] on the rim;
 * one component elsewhere on the surface; none off it.
 */
export function componentsAt(k, p, tolerance = 1e-9) {
  if (!onSurface(k, p, tolerance)) return Object.freeze([]);
  const scale = Math.max(k.radius, k.height);
  const V = vertex(k);
  if (Math.hypot(p[0] - V[0], p[1] - V[1], p[2] - V[2]) <= tolerance * scale) return Object.freeze([COMPONENT.VERTEX]);
  const { rho, z } = local(k, p);
  const onBase = Math.abs(z + k.height / 2) <= tolerance * scale && rho <= k.radius * (1 + tolerance);
  const onLateral = Math.abs(rho - k.radius * (k.height / 2 - z) / k.height) * k.height / slant(k) <= tolerance * scale;
  const out = [];
  if (onLateral) out.push(COMPONENT.LATERAL);
  if (onBase) out.push(COMPONENT.BASE);
  return Object.freeze(out);
}

/**
 * Outward unit normal. On the lateral surface at bearing u it is
 * (h cos u, h sin u, r) / ℓ — the same all along a generator; on the base it
 * is −z. At the vertex and on the rim there is no single normal, and off the
 * surface none: all three throw rather than choose.
 */
export function normalAt(k, p, tolerance = 1e-9) {
  const on = componentsAt(k, p, tolerance);
  if (on.length === 0) throw new RangeError("the point is not on the surface");
  if (on[0] === COMPONENT.VERTEX) throw new RangeError("the normal is not unique at the vertex");
  if (on.length > 1) throw new RangeError("the normal is not unique on the base rim");
  if (on[0] === COMPONENT.BASE) return Object.freeze([0, 0, -1]);
  return lateralNormal(k, Math.atan2(p[1] - k.center[1], p[0] - k.center[0]));
}

/** The lateral normal along the generator at bearing u. */
export function lateralNormal(k, u) {
  const l = slant(k);
  return Object.freeze([k.height * Math.cos(u) / l, k.height * Math.sin(u) / l, k.radius / l]);
}

/** The lateral point at bearing u, a fraction t of the way from V (t = 0) to the rim (t = 1). */
export function lateralPoint(k, u, t) {
  return Object.freeze([
    k.center[0] + k.radius * t * Math.cos(u),
    k.center[1] + k.radius * t * Math.sin(u),
    k.center[2] + k.height / 2 - k.height * t,
  ]);
}

export const lateralArea = (k) => Math.PI * k.radius * slant(k);
export const baseArea = (k) => Math.PI * k.radius * k.radius;
export const surfaceArea = (k) => lateralArea(k) + baseArea(k);
export const volume = (k) => (Math.PI * k.radius * k.radius * k.height) / 3;

function radicalInverse(i, base) {
  let f = 1, r = 0;
  for (let m = i; m > 0; m = Math.floor(m / base)) { f /= base; r += f * (m % base); }
  return r;
}

/**
 * n points spread over the surface by area. The lateral surface's area grows
 * linearly from the vertex, so t = √s places points evenly by area rather
 * than crowding them at V; the base uses r·√s likewise. Halton sequences make
 * it deterministic, and no sample lands on V or the rim.
 */
export function surfacePoints(k, n = 256) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError("sample count must be a positive integer");
  const lateralShare = lateralArea(k) / surfaceArea(k);
  const out = [];
  for (let m = 1; out.length < n; m += 1) {
    const pick = radicalInverse(m, 2), s = radicalInverse(m, 3), w = radicalInverse(m, 5);
    if (s === 0 || w === 0) continue;
    const u = 2 * Math.PI * w;
    if (pick < lateralShare) out.push(lateralPoint(k, u, Math.sqrt(s)));
    else {
      const rr = k.radius * Math.sqrt(s);
      out.push(Object.freeze([k.center[0] + rr * Math.cos(u), k.center[1] + rr * Math.sin(u), k.center[2] - k.height / 2]));
    }
  }
  return Object.freeze(out);
}

/** The wireframe: the base rim, rings across the lateral surface, generators from V to the rim. */
export function wireframe(k, { rings = 2, generators = 12, segments = 64 } = {}) {
  if (rings < 0 || generators < 0 || segments < 3) throw new RangeError("invalid wireframe resolution");
  const circle = (t) => {
    const pts = [];
    for (let i = 0; i <= segments; i += 1) pts.push(lateralPoint(k, (2 * Math.PI * i) / segments, t));
    return Object.freeze(pts);
  };
  const out = [Object.freeze({ family: "RIM", position: "BASE", points: circle(1) })];
  for (let i = 1; i <= rings; i += 1) {
    const t = i / (rings + 1);
    out.push(Object.freeze({ family: "RING", t, points: circle(t) }));
  }
  for (let j = 0; j < generators; j += 1) {
    const u = (2 * Math.PI * j) / generators;
    out.push(Object.freeze({ family: "GENERATOR", angle: u, points: Object.freeze([vertex(k), lateralPoint(k, u, 1)]) }));
  }
  return Object.freeze(out);
}

/**
 * The three coordinate cross-sections through C: across the axis a circle of
 * radius r(1/2 − z′/h) = r/2 at z′ = 0; along it, the triangle V, rim, rim
 * with base 2r and height h.
 */
export function crossSections(k, segments = 96) {
  const [cx, cy, cz] = k.center;
  const r = k.radius, h = k.height;
  const rc = r / 2;
  const circle = [];
  for (let i = 0; i <= segments; i += 1) {
    const u = (2 * Math.PI * i) / segments;
    circle.push(Object.freeze([cx + rc * Math.cos(u), cy + rc * Math.sin(u), cz]));
  }
  const triangle = (map) => Object.freeze([[0, h / 2], [-r, -h / 2], [r, -h / 2], [0, h / 2]].map(([s, t]) => Object.freeze(map(s, t))));
  return Object.freeze([
    Object.freeze({ plane: "XY", shape: "CIRCLE", radius: rc, size: Object.freeze([2 * rc, 2 * rc]), points: Object.freeze(circle) }),
    Object.freeze({ plane: "XZ", shape: "TRIANGLE", size: Object.freeze([2 * r, h]), points: triangle((s, t) => [cx + s, cy, cz + t]) }),
    Object.freeze({ plane: "YZ", shape: "TRIANGLE", size: Object.freeze([2 * r, h]), points: triangle((s, t) => [cx, cy + s, cz + t]) }),
  ]);
}

/**
 * Proportion by the half-angle at the vertex, α = atan(r/h). EQUILATERAL when
 * the axial section is an equilateral triangle (α = 30°, h = √3 r); NARROW
 * below, WIDE above.
 */
export function classify(k, tolerance = 1e-9) {
  const halfAngle = Math.atan2(k.radius, k.height);
  const target = Math.PI / 6;
  const type = Math.abs(halfAngle - target) <= tolerance ? "EQUILATERAL" : halfAngle < target ? "NARROW" : "WIDE";
  return Object.freeze({ type, halfAngleDegrees: (halfAngle * 180) / Math.PI });
}

export function boundingBox(k) {
  const [cx, cy, cz] = k.center;
  const r = k.radius, h2 = k.height / 2;
  return Object.freeze({ min: Object.freeze([cx - r, cy - r, cz - h2]), max: Object.freeze([cx + r, cy + r, cz + h2]) });
}
