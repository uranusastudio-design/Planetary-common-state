/**
 * pcs-primitive-curve.js — a curve in ℝ³, and nothing it could stand for.
 *
 *   r(t) = (x(t), y(t), z(t)),  t ∈ [t₀, t₁]
 *
 * Entry 7 of the 3D primitive dictionary: the first with order and
 * one-dimensional continuity. `t` is a parameter, not time; a curve is not a
 * trajectory, and nothing here speaks of speed or motion. Spec and scope in
 * primitive-curve-design-notes.md.
 *
 * Two representations, never merged:
 *   ANALYTIC_CURVE  a known r(t) with r′, r″, r‴ — a small family of shapes
 *   POLYLINE        an ordered list of points joined by segments
 *
 * The Frenet frame is refused where it is not unique — T at r′ = 0, N and B
 * where κ = 0, τ where its denominator vanishes — and "vanishes" is judged
 * against the curve's own scale, never a fixed constant, so a nearly straight
 * curve switches to TORSION_UNDEFINED_NEAR_ZERO_CURVATURE instead of
 * emitting a huge τ.
 */

export const CURVE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.CURVE",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 1, ambient: 3, note: "a one-dimensional set in ℝ³, given by r(t) or by an ordered polyline" }),
  definition: "r(t) = (x(t), y(t), z(t)), t ∈ [t₀, t₁] — t is a parameter, not time",
  representations: Object.freeze(["ANALYTIC_CURVE", "POLYLINE"]),
  families: Object.freeze(["HELIX", "CIRCLE", "LINE_SEGMENT", "CUSP", "NEAR_STRAIGHT"]),
  invariant: "changing a valid parameterisation must not change the curve's image",
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon", "Trajectory"]),
});

export const FRAME_STATUS = Object.freeze({
  REGULAR: "REGULAR",
  STRAIGHT: "STRAIGHT",                                        // κ = 0: T only
  NON_REGULAR: "NON_REGULAR",                                  // r′ = 0: nothing
  TORSION_UNDEFINED_NEAR_ZERO_CURVATURE: "TORSION_UNDEFINED_NEAR_ZERO_CURVATURE",
});

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = (x) => Number.isFinite(x) && x > 0;

/** The shape families: each gives r and its first three derivatives in its own parameter s. */
const FAMILIES = {
  HELIX({ center = [0, 0, 0], radius = 1, pitch = 0.5, turns = 2 }) {
    if (!positive(radius) || !Number.isFinite(pitch) || !positive(turns)) throw new RangeError("helix needs radius > 0, a finite pitch and turns > 0");
    const b = pitch / (2 * Math.PI);
    return {
      range: [0, 2 * Math.PI * turns],
      r: (s) => [center[0] + radius * Math.cos(s), center[1] + radius * Math.sin(s), center[2] + b * s],
      d1: (s) => [-radius * Math.sin(s), radius * Math.cos(s), b],
      d2: (s) => [-radius * Math.cos(s), -radius * Math.sin(s), 0],
      d3: (s) => [radius * Math.sin(s), -radius * Math.cos(s), 0],
      scale: Math.hypot(radius, b * 2 * Math.PI * turns),
    };
  },
  CIRCLE({ center = [0, 0, 0], radius = 1 }) {
    if (!positive(radius)) throw new RangeError("circle needs radius > 0");
    return {
      range: [0, 2 * Math.PI],
      r: (s) => [center[0] + radius * Math.cos(s), center[1] + radius * Math.sin(s), center[2]],
      d1: (s) => [-radius * Math.sin(s), radius * Math.cos(s), 0],
      d2: (s) => [-radius * Math.cos(s), -radius * Math.sin(s), 0],
      d3: (s) => [radius * Math.sin(s), -radius * Math.cos(s), 0],
      scale: radius,
    };
  },
  LINE_SEGMENT({ from = [0, 0, 0], to = [1, 0, 0] }) {
    if (!isVec(from) || !isVec(to) || norm(sub(to, from)) === 0) throw new RangeError("a segment needs two distinct finite end points");
    const d = sub(to, from);
    return { range: [0, 1], r: (s) => add(from, mul(d, s)), d1: () => d, d2: () => [0, 0, 0], d3: () => [0, 0, 0], scale: norm(d) };
  },
  // The semicubical parabola a·(s², s³, 0): r′(0) = 0, a cusp — the
  // non-regular point this family exists to show.
  CUSP({ scale: a = 1 }) {
    if (!positive(a)) throw new RangeError("cusp needs scale > 0");
    return {
      range: [-1, 1],
      r: (s) => [a * s * s, a * s * s * s, 0],
      d1: (s) => [2 * a * s, 3 * a * s * s, 0],
      d2: (s) => [2 * a, 6 * a * s, 0],
      d3: () => [0, 6 * a, 0],
      scale: a,
    };
  },
  // r_ε(s) = (s, εs², ε²s³): a straight line as ε → 0.
  NEAR_STRAIGHT({ epsilon = 0.1 }) {
    if (!Number.isFinite(epsilon)) throw new RangeError("epsilon must be finite");
    const e = epsilon;
    return {
      range: [-1, 1],
      r: (s) => [s, e * s * s, e * e * s * s * s],
      d1: (s) => [1, 2 * e * s, 3 * e * e * s * s],
      d2: (s) => [0, 2 * e, 6 * e * e * s],
      d3: () => [0, 0, 6 * e * e],
      scale: 1,
    };
  },
};

/**
 * An analytic curve. `reparam`, optional, is a monotone map s = f(u) with its
 * first three derivatives; the curve is then r(f(u)) on the u-range given. It
 * exists to show that parameterisation is not geometry.
 */
export function analyticCurve(family, params = {}, { reparam = null } = {}) {
  const make = FAMILIES[family];
  if (!make) throw new RangeError(`unknown curve family ${family}`);
  const base = make(params);
  let fn = base, range = base.range;
  if (reparam) {
    const { f, df, d2f, d3f, range: ur } = reparam;
    if (!ur || !(ur[1] > ur[0])) throw new RangeError("a reparameterisation needs its own range");
    // Chain rule for r(f(u)) up to the third derivative.
    fn = {
      r: (u) => base.r(f(u)),
      d1: (u) => mul(base.d1(f(u)), df(u)),
      d2: (u) => add(mul(base.d2(f(u)), df(u) ** 2), mul(base.d1(f(u)), d2f(u))),
      d3: (u) => add(add(mul(base.d3(f(u)), df(u) ** 3), mul(base.d2(f(u)), 3 * df(u) * d2f(u))), mul(base.d1(f(u)), d3f(u))),
      scale: base.scale,
    };
    range = ur;
  }
  return Object.freeze({
    kind: "CURVE", representation: "ANALYTIC_CURVE", family, params: Object.freeze({ ...params }),
    range: Object.freeze([...range]), scale: base.scale,
    r: fn.r, d1: fn.d1, d2: fn.d2, d3: fn.d3,
  });
}

/**
 * An ordered polyline. The order is the order given — never sorted, never
 * inferred. Rows must be three finite numbers; fewer than two points is not
 * a curve.
 */
export function polyline(points) {
  if (!Array.isArray(points) || points.length < 2) throw new RangeError("a polyline needs at least two points");
  const bad = points.findIndex((p) => !isVec(p));
  if (bad >= 0) throw new TypeError(`point ${bad} is not three finite numbers`);
  const pts = Object.freeze(points.map((p) => Object.freeze([...p])));
  const lo = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  return Object.freeze({ kind: "CURVE", representation: "POLYLINE", points: pts, count: pts.length, scale: Math.max(norm(sub(hi, lo)) / 2, Number.MIN_VALUE) });
}

// Gauss–Legendre, 16 nodes, on [−1, 1].
const GL = (() => {
  const n = 16, nodes = [], weights = [];
  for (let i = 0; i < n; i += 1) {
    let x = Math.cos((Math.PI * (i + 0.75)) / (n + 0.5)), dp = 0;
    for (let it = 0; it < 100; it += 1) {
      let p0 = 1, p1 = x;
      for (let k = 2; k <= n; k += 1) [p0, p1] = [p1, ((2 * k - 1) * x * p1 - (k - 1) * p0) / k];
      dp = (n * (x * p1 - p0)) / (x * x - 1);
      const dx = p1 / dp; x -= dx;
      if (Math.abs(dx) < 1e-15) break;
    }
    nodes.push(x); weights.push(2 / ((1 - x * x) * dp * dp));
  }
  return { nodes, weights };
})();

/** L = ∫ ‖r′(t)‖ dt, composite Gauss–Legendre. For an analytic curve only. */
export function arcLengthAnalytic(c, { panels = 64 } = {}) {
  if (c.representation !== "ANALYTIC_CURVE") throw new TypeError("analytic arc length needs an analytic curve; a polyline has its own sum");
  const [a, b] = c.range, h = (b - a) / panels;
  let L = 0;
  for (let p = 0; p < panels; p += 1) {
    const m = a + (p + 0.5) * h;
    for (let i = 0; i < GL.nodes.length; i += 1) L += GL.weights[i] * norm(c.d1(m + (GL.nodes[i] * h) / 2)) * (h / 2);
  }
  return L;
}

/** L_P = Σ ‖p_{i+1} − p_i‖. For a polyline only. */
export function arcLengthPolyline(c) {
  if (c.representation !== "POLYLINE") throw new TypeError("a polyline sum needs a polyline; an analytic curve has its own integral");
  let L = 0;
  for (let i = 1; i < c.count; i += 1) L += norm(sub(c.points[i], c.points[i - 1]));
  return L;
}

/**
 * The Frenet frame at parameter t, with the refusals.
 *
 * Thresholds are relative to the curve's scale S and parameter span Δ:
 *   ‖r′‖ ≤ ε · S/Δ          → NON_REGULAR (no T, N, B, κ, τ)
 *   κ · S ≤ ε_κ             → STRAIGHT (T only; κ = 0; τ undefined)
 *   κ · S ≤ ε_τ (> ε_κ)     → TORSION_UNDEFINED_NEAR_ZERO_CURVATURE
 * so a curve drawn in metres and the same curve in kilometres get the same
 * answer.
 */
export function frenetAt(c, t, { epsilon = 1e-9, kappaEpsilon = 1e-9, torsionEpsilon = 1e-6 } = {}) {
  if (c.representation !== "ANALYTIC_CURVE") throw new TypeError("a polyline has no smooth Frenet frame; use polylineTangents");
  const d1 = c.d1(t), d2 = c.d2(t), d3 = c.d3(t);
  const span = c.range[1] - c.range[0];
  const v = norm(d1);
  if (v <= epsilon * (c.scale / span)) {
    return Object.freeze({ status: FRAME_STATUS.NON_REGULAR, T: null, N: null, B: null, kappa: null, tau: null });
  }
  const T = mul(d1, 1 / v);
  const cr = cross(d1, d2), cn = norm(cr);
  const kappa = cn / (v * v * v);
  if (kappa * c.scale <= kappaEpsilon) {
    return Object.freeze({ status: FRAME_STATUS.STRAIGHT, T: Object.freeze(T), N: null, B: null, kappa: 0, tau: null });
  }
  const B = mul(cr, 1 / cn);
  const N = cross(B, T);
  if (kappa * c.scale <= torsionEpsilon) {
    return Object.freeze({ status: FRAME_STATUS.TORSION_UNDEFINED_NEAR_ZERO_CURVATURE, T: Object.freeze(T), N: Object.freeze(N), B: Object.freeze(B), kappa, tau: null });
  }
  const tau = dot(cr, d3) / (cn * cn);
  return Object.freeze({ status: FRAME_STATUS.REGULAR, T: Object.freeze(T), N: Object.freeze(N), B: Object.freeze(B), kappa, tau });
}

/**
 * A polyline's tangents: one direction per segment, and at each interior
 * vertex the left and right directions, which may differ. No smooth κ, N or
 * B is claimed for any of them.
 */
export function polylineTangents(c) {
  if (c.representation !== "POLYLINE") throw new TypeError("needs a polyline");
  const segs = [];
  for (let i = 1; i < c.count; i += 1) {
    const d = sub(c.points[i], c.points[i - 1]), n = norm(d);
    segs.push(n > 0 ? Object.freeze(mul(d, 1 / n)) : null);            // a zero-length segment has no direction
  }
  const vertices = [];
  for (let i = 1; i + 1 < c.count; i += 1) vertices.push(Object.freeze({ index: i, left: segs[i - 1], right: segs[i], smoothFrame: null }));
  return Object.freeze({ segments: Object.freeze(segs), vertices: Object.freeze(vertices) });
}

/** Sample an analytic curve at n + 1 evenly spaced parameters (for drawing only). */
export function sample(c, n = 200) {
  if (c.representation === "POLYLINE") return c.points;
  const [a, b] = c.range, out = [];
  for (let i = 0; i <= n; i += 1) out.push(Object.freeze(c.r(a + ((b - a) * i) / n)));
  return Object.freeze(out);
}

/**
 * Closure: CLOSED_POSITIONALLY when the ends coincide (relative to scale);
 * SMOOTHLY_CLOSED when, for an analytic curve, the unit tangents also agree.
 */
export function closure(c, { tolerance = 1e-9 } = {}) {
  const ends = c.representation === "POLYLINE"
    ? [c.points[0], c.points[c.count - 1]]
    : [c.r(c.range[0]), c.r(c.range[1])];
  const positional = norm(sub(ends[0], ends[1])) <= tolerance * c.scale;
  if (!positional) return "OPEN";
  if (c.representation === "POLYLINE") return "CLOSED_POSITIONALLY";
  const t0 = c.d1(c.range[0]), t1 = c.d1(c.range[1]);
  const smooth = norm(t0) > 0 && norm(t1) > 0 && norm(sub(mul(t0, 1 / norm(t0)), mul(t1, 1 / norm(t1)))) <= 1e-6;
  return smooth ? "SMOOTHLY_CLOSED" : "CLOSED_POSITIONALLY";
}

/**
 * Self-intersections of a polyline: vertex positions repeated at
 * non-adjacent indices (the closing point of a closed polyline excepted).
 * They are reported and kept — one position, two places on the curve.
 */
export function polylineSelfIntersections(c, { tolerance = 1e-9 } = {}) {
  const out = [];
  const tol = tolerance * c.scale;
  for (let i = 0; i < c.count; i += 1) {
    for (let j = i + 2; j < c.count; j += 1) {
      if (i === 0 && j === c.count - 1) continue;
      if (norm(sub(c.points[i], c.points[j])) <= tol) out.push(Object.freeze([i, j]));
    }
  }
  return Object.freeze(out);
}
