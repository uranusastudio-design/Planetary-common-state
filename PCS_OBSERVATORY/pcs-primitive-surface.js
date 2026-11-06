/**
 * pcs-primitive-surface.js — a surface in ℝ³, and nothing it could stand for.
 *
 *   PARAMETRIC_SURFACE  r(u, v) = (x, y, z),  (u, v) ∈ D ⊂ ℝ²
 *   IMPLICIT_SURFACE    F(x, y, z) = 0
 *
 * Entry 8 of the 3D primitive dictionary: a two-dimensional set in ℝ³. Two
 * representations that may describe the same set and are never merged —
 * neither stands in for the other because the pictures match. A surface is
 * not a mesh: triangles are a renderer's approximation and never appear here.
 * Spec, decisions and gates in primitive-surface-design-notes.md.
 *
 * What is refused, and why:
 *   - r_u × r_v = 0 (or ∇F = 0): no normal, no second form, no curvature;
 *   - a chart that degenerates (the sphere's poles) is PARAMETERIZATION_SINGULAR
 *     while the surface there is geometrically regular; only a family that
 *     knows its set is singular (the cone's apex) says GEOMETRIC_SINGULARITY;
 *   - a surface is declared non-orientable by one orientation-reversing loop,
 *     and never declared orientable because one loop did not reverse.
 *
 * Sign convention (spec §4–5 formulas, unchanged): n = r_u × r_v / ‖r_u × r_v‖
 * for a parametric surface and ∇F / ‖∇F‖ for an implicit one, both outward on
 * the families here; e = n·r_uu, f = n·r_uv, g = n·r_vv;
 * K = (eg − f²)/(EG − F²), H = (Eg − 2Ff + Ge)/(2(EG − F²)). Under it a sphere
 * of radius R has K = 1/R² and H = −1/R. Flipping n keeps K and flips H.
 *
 * Every threshold is judged against the surface's own scale S, so the same
 * surface in metres and in kilometres is classified the same way.
 */

export const SURFACE_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.SURFACE",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 2, ambient: 3, note: "a two-dimensional set in ℝ³, given by r(u, v) or by F(x, y, z) = 0" }),
  definition: "r(u, v) = (x, y, z) on a domain D ⊂ ℝ², or the zero set F(x, y, z) = 0 — two representations, never merged",
  representations: Object.freeze(["PARAMETRIC_SURFACE", "IMPLICIT_SURFACE"]),
  families: Object.freeze(["PLANE_PATCH", "SPHERE", "CYLINDER", "TORUS", "MOBIUS", "IMPLICIT_SPHERE", "IMPLICIT_CONE"]),
  invariant: "changing a valid parameterisation must not change the image, K or |H|; changing units must not change any classification",
  represents: null,
  is_not: Object.freeze(["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon", "Mesh", "Terrain"]),
});

export const SURFACE_STATUS = Object.freeze({
  REGULAR: "REGULAR",
  NEAR_DEGENERATE: "NEAR_DEGENERATE",      // normal given; curvature refused as numerically unreliable
  NON_REGULAR: "NON_REGULAR",              // nothing: no normal, no second form, no K or H
});

export const SINGULARITY = Object.freeze({
  PARAMETERIZATION_SINGULAR: "PARAMETERIZATION_SINGULAR",
  IMPLICIT_REGULARITY_FAILED: "IMPLICIT_REGULARITY_FAILED",
  GEOMETRIC_SINGULARITY: "GEOMETRIC_SINGULARITY",
  GEOMETRICALLY_REGULAR: "GEOMETRICALLY_REGULAR",
});

export const ORIENTABILITY = Object.freeze({
  ORIENTABLE: "ORIENTABLE",
  NON_ORIENTABLE: "NON_ORIENTABLE",
  NOT_PROVEN: "NOT_PROVEN",
});

// Engineering thresholds (spec §8), dimensionless.
export const THRESHOLDS = Object.freeze({ lengthEpsilon: 1e-9, rankEpsilon: 1e-9, nearEpsilon: 1e-6, gradientEpsilon: 1e-9, gradientNear: 1e-6 });

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = (x) => Number.isFinite(x) && x > 0;
const frozen = (v) => Object.freeze([...v]);
const centerOf = (c) => {
  const v = c ?? [0, 0, 0];
  if (!isVec(v)) throw new RangeError("center must be three finite numbers");
  return v;
};

/**
 * Parametric families: r and its first and second derivatives, the domain,
 * the scale S, and what is known about the set (boundary, compactness,
 * orientability, and the loops that generate its first homology, where the
 * orientation test runs).
 */
const PARAMETRIC = {
  PLANE_PATCH({ center, halfWidth = 1, halfHeight = 1 }) {
    if (!positive(halfWidth) || !positive(halfHeight)) throw new RangeError("a plane patch needs halfWidth > 0 and halfHeight > 0");
    const c = centerOf(center);
    return {
      domain: [[-halfWidth, halfWidth], [-halfHeight, halfHeight]],
      r: (u, v) => [c[0] + u, c[1] + v, c[2]],
      ru: () => [1, 0, 0], rv: () => [0, 1, 0],
      ruu: () => [0, 0, 0], ruv: () => [0, 0, 0], rvv: () => [0, 0, 0],
      scale: Math.max(halfWidth, halfHeight),
      topology: { hasBoundary: true, compact: true },
      orientable: true,
      loops: [],
    };
  },
  SPHERE({ center, radius = 1 }) {
    if (!positive(radius)) throw new RangeError("a sphere needs radius > 0");
    const c = centerOf(center), R = radius;
    return {
      // u = θ (polar), v = φ (azimuth): the chart degenerates at θ = 0, π.
      domain: [[0, Math.PI], [0, 2 * Math.PI]],
      r: (u, v) => [c[0] + R * Math.sin(u) * Math.cos(v), c[1] + R * Math.sin(u) * Math.sin(v), c[2] + R * Math.cos(u)],
      ru: (u, v) => [R * Math.cos(u) * Math.cos(v), R * Math.cos(u) * Math.sin(v), -R * Math.sin(u)],
      rv: (u, v) => [-R * Math.sin(u) * Math.sin(v), R * Math.sin(u) * Math.cos(v), 0],
      ruu: (u, v) => [-R * Math.sin(u) * Math.cos(v), -R * Math.sin(u) * Math.sin(v), -R * Math.cos(u)],
      ruv: (u, v) => [-R * Math.cos(u) * Math.sin(v), R * Math.cos(u) * Math.cos(v), 0],
      rvv: (u, v) => [-R * Math.sin(u) * Math.cos(v), -R * Math.sin(u) * Math.sin(v), 0],
      scale: R,
      topology: { hasBoundary: false, compact: true },
      orientable: true,
      loops: [],
    };
  },
  CYLINDER({ center, radius = 1, height = 2 }) {
    if (!positive(radius) || !positive(height)) throw new RangeError("a cylinder needs radius > 0 and height > 0");
    const c = centerOf(center), R = radius;
    return {
      // u = φ, v = z: the lateral surface only, open at both rims.
      domain: [[0, 2 * Math.PI], [-height / 2, height / 2]],
      r: (u, v) => [c[0] + R * Math.cos(u), c[1] + R * Math.sin(u), c[2] + v],
      ru: (u) => [-R * Math.sin(u), R * Math.cos(u), 0],
      rv: () => [0, 0, 1],
      ruu: (u) => [-R * Math.cos(u), -R * Math.sin(u), 0],
      ruv: () => [0, 0, 0], rvv: () => [0, 0, 0],
      scale: Math.max(R, height / 2),
      topology: { hasBoundary: true, compact: true },
      orientable: true,
      loops: [[[0, 0], [2 * Math.PI, 0]]],
    };
  },
  TORUS({ center, majorRadius = 1, minorRadius = 0.35 }) {
    if (!positive(majorRadius) || !positive(minorRadius) || minorRadius >= majorRadius) throw new RangeError("a torus needs 0 < minorRadius < majorRadius");
    const c = centerOf(center), R = majorRadius, r = minorRadius;
    const b = (v) => R + r * Math.cos(v);
    return {
      domain: [[0, 2 * Math.PI], [0, 2 * Math.PI]],
      r: (u, v) => [c[0] + b(v) * Math.cos(u), c[1] + b(v) * Math.sin(u), c[2] + r * Math.sin(v)],
      ru: (u, v) => [-b(v) * Math.sin(u), b(v) * Math.cos(u), 0],
      rv: (u, v) => [-r * Math.sin(v) * Math.cos(u), -r * Math.sin(v) * Math.sin(u), r * Math.cos(v)],
      ruu: (u, v) => [-b(v) * Math.cos(u), -b(v) * Math.sin(u), 0],
      ruv: (u, v) => [r * Math.sin(v) * Math.sin(u), -r * Math.sin(v) * Math.cos(u), 0],
      rvv: (u, v) => [-r * Math.cos(v) * Math.cos(u), -r * Math.cos(v) * Math.sin(u), -r * Math.sin(v)],
      scale: R + r,
      topology: { hasBoundary: false, compact: true },
      orientable: true,
      loops: [[[0, 0], [2 * Math.PI, 0]], [[0, 0], [0, 2 * Math.PI]]],
    };
  },
  // A strip of half-width w around the circle of radius ρ, making a half
  // turn as it goes round once: locally a normal everywhere, globally none.
  MOBIUS({ center, radius = 1, halfWidth = 0.35 }) {
    if (!positive(radius) || !positive(halfWidth) || halfWidth >= radius) throw new RangeError("a Möbius strip needs 0 < halfWidth < radius");
    const c = centerOf(center), rho = radius;
    const a = (u, v) => rho + v * Math.cos(u / 2);
    const au = (u, v) => -(v / 2) * Math.sin(u / 2);
    const av = (u) => Math.cos(u / 2);
    const auu = (u, v) => -(v / 4) * Math.cos(u / 2);
    const auv = (u) => -0.5 * Math.sin(u / 2);
    return {
      domain: [[0, 2 * Math.PI], [-halfWidth, halfWidth]],
      r: (u, v) => [c[0] + a(u, v) * Math.cos(u), c[1] + a(u, v) * Math.sin(u), c[2] + v * Math.sin(u / 2)],
      ru: (u, v) => [au(u, v) * Math.cos(u) - a(u, v) * Math.sin(u), au(u, v) * Math.sin(u) + a(u, v) * Math.cos(u), (v / 2) * Math.cos(u / 2)],
      rv: (u) => [av(u) * Math.cos(u), av(u) * Math.sin(u), Math.sin(u / 2)],
      ruu: (u, v) => [
        auu(u, v) * Math.cos(u) - 2 * au(u, v) * Math.sin(u) - a(u, v) * Math.cos(u),
        auu(u, v) * Math.sin(u) + 2 * au(u, v) * Math.cos(u) - a(u, v) * Math.sin(u),
        -(v / 4) * Math.sin(u / 2),
      ],
      ruv: (u) => [auv(u) * Math.cos(u) - av(u) * Math.sin(u), auv(u) * Math.sin(u) + av(u) * Math.cos(u), 0.5 * Math.cos(u / 2)],
      rvv: () => [0, 0, 0],
      scale: rho + halfWidth,
      topology: { hasBoundary: true, compact: true },
      orientable: null,                       // decided by the loop test, not asserted
      loops: [[[0, 0], [2 * Math.PI, 0]]],    // the centre line: the generating loop
    };
  },
};

/**
 * Implicit families, each written in a dimensionless form F̃ = F / S^d so the
 * gradient test is scale-free: F̃, ∇F̃, the Hessian of F̃, and the points of
 * the set known to be geometrically singular.
 */
const IMPLICIT = {
  IMPLICIT_SPHERE({ center, radius = 1 }) {
    if (!positive(radius)) throw new RangeError("a sphere needs radius > 0");
    const c = centerOf(center), R = radius, R2 = R * R;
    return {
      F: (p) => (dot(sub(p, c), sub(p, c)) - R2) / R2,
      grad: (p) => mul(sub(p, c), 2 / R2),
      hess: () => [[2 / R2, 0, 0], [0, 2 / R2, 0], [0, 0, 2 / R2]],
      scale: R,
      topology: { hasBoundary: false, compact: true },
      orientable: true,
      geometricSingularAt: () => false,
      // For drawing only: points of the set, so the renderer has something to trace.
      trace: (s, t) => [c[0] + R * Math.sin(s) * Math.cos(t), c[1] + R * Math.sin(s) * Math.sin(t), c[2] + R * Math.cos(s)],
      traceDomain: [[0, Math.PI], [0, 2 * Math.PI]],
    };
  },
  // x² + y² − z² = 0 about an apex: a double cone. The set is unbounded; a
  // renderer draws it inside |z| ≤ height, which does not change the set.
  IMPLICIT_CONE({ center, height = 1 }) {
    if (!positive(height)) throw new RangeError("a cone needs height > 0");
    const c = centerOf(center), h = height, h2 = h * h;
    return {
      F: (p) => { const d = sub(p, c); return (d[0] * d[0] + d[1] * d[1] - d[2] * d[2]) / h2; },
      grad: (p) => { const d = sub(p, c); return [2 * d[0] / h2, 2 * d[1] / h2, -2 * d[2] / h2]; },
      hess: () => [[2 / h2, 0, 0], [0, 2 / h2, 0], [0, 0, -2 / h2]],
      scale: h,
      topology: { hasBoundary: false, compact: false },
      orientable: null,
      geometricSingularAt: (p) => norm(sub(p, c)) <= THRESHOLDS.gradientEpsilon * h,
      trace: (s, t) => [c[0] + s * Math.cos(t), c[1] + s * Math.sin(t), c[2] + s],
      traceDomain: [[-h, h], [0, 2 * Math.PI]],
    };
  },
};

/**
 * A parametric surface. `reparam`, optional, is a monotone map u = f(s) with
 * its first two derivatives and its own s-range; the surface is then
 * r(f(s), v). It exists to show that parameterisation is not geometry.
 */
export function parametricSurface(family, params = {}, { reparam = null } = {}) {
  const make = PARAMETRIC[family];
  if (!make) throw new RangeError(IMPLICIT[family] ? `${family} is an implicit family; use implicitSurface` : `unknown parametric family ${family}`);
  const base = make(params);
  let fn = base, domain = base.domain;
  if (reparam) {
    const { f, df, d2f, range } = reparam;
    if (!range || !(range[1] > range[0])) throw new RangeError("a reparameterisation needs its own range");
    fn = {
      r: (s, v) => base.r(f(s), v),
      ru: (s, v) => mul(base.ru(f(s), v), df(s)),
      rv: (s, v) => base.rv(f(s), v),
      ruu: (s, v) => add(mul(base.ruu(f(s), v), df(s) ** 2), mul(base.ru(f(s), v), d2f(s))),
      ruv: (s, v) => mul(base.ruv(f(s), v), df(s)),
      rvv: (s, v) => base.rvv(f(s), v),
    };
    domain = [range, base.domain[1]];
  }
  return Object.freeze({
    kind: "SURFACE", representation: "PARAMETRIC_SURFACE", family, params: Object.freeze({ ...params }),
    domain: Object.freeze(domain.map(frozen)), scale: base.scale,
    topology: Object.freeze({ ...base.topology }),
    knownOrientable: base.orientable,
    loops: Object.freeze(base.loops.map((l) => Object.freeze(l.map(frozen)))),
    reparameterised: !!reparam,
    r: fn.r, ru: fn.ru, rv: fn.rv, ruu: fn.ruu, ruv: fn.ruv, rvv: fn.rvv,
  });
}

/** An implicit surface F(x, y, z) = 0. */
export function implicitSurface(family, params = {}) {
  const make = IMPLICIT[family];
  if (!make) throw new RangeError(PARAMETRIC[family] ? `${family} is a parametric family; use parametricSurface` : `unknown implicit family ${family}`);
  const base = make(params);
  return Object.freeze({
    kind: "SURFACE", representation: "IMPLICIT_SURFACE", family, params: Object.freeze({ ...params }),
    scale: base.scale, topology: Object.freeze({ ...base.topology }), knownOrientable: base.orientable,
    F: base.F, grad: base.grad, hess: base.hess, geometricSingularAt: base.geometricSingularAt,
    trace: base.trace, traceDomain: Object.freeze(base.traceDomain.map(frozen)),
  });
}

const refused = (status, reason, geometry, point, extra = {}) => Object.freeze({
  status, reason, geometry, point: frozen(point), normal: null, firstForm: null, secondForm: null, K: null, H: null, ...extra,
});

/**
 * Differential geometry of a parametric surface at (u, v). Regularity is
 * judged on dimensionless quantities: ‖r_u‖ and ‖r_v‖ against S over the
 * domain's span, then q = ‖r_u × r_v‖ / (‖r_u‖ ‖r_v‖) = |sin θ|.
 */
export function parametricAt(s, u, v, thresholds = THRESHOLDS) {
  if (s.representation !== "PARAMETRIC_SURFACE") throw new TypeError("an implicit surface has no (u, v); use implicitAt");
  const p = s.r(u, v), ru = s.ru(u, v), rv = s.rv(u, v);
  const su = s.domain[0][1] - s.domain[0][0], sv = s.domain[1][1] - s.domain[1][0];
  const nu = norm(ru), nv = norm(rv);
  const E = dot(ru, ru), Fuv = dot(ru, rv), G = dot(rv, rv);
  const firstForm = Object.freeze({ E, Fuv, G });
  // The chart's degeneracy says nothing about the set: these families are smooth embeddings.
  const geometry = SINGULARITY.GEOMETRICALLY_REGULAR;
  if (nu <= thresholds.lengthEpsilon * (s.scale / su) || nv <= thresholds.lengthEpsilon * (s.scale / sv)) {
    return refused(SURFACE_STATUS.NON_REGULAR, SINGULARITY.PARAMETERIZATION_SINGULAR, geometry, p, { firstForm, q: 0 });
  }
  const c = cross(ru, rv), cn = norm(c), q = cn / (nu * nv);
  if (q <= thresholds.rankEpsilon) return refused(SURFACE_STATUS.NON_REGULAR, SINGULARITY.PARAMETERIZATION_SINGULAR, geometry, p, { firstForm, q });
  const n = mul(c, 1 / cn);
  if (q <= thresholds.nearEpsilon) {
    return Object.freeze({ status: SURFACE_STATUS.NEAR_DEGENERATE, reason: null, geometry, point: frozen(p), normal: frozen(n), firstForm, secondForm: null, K: null, H: null, q });
  }
  const e = dot(n, s.ruu(u, v)), fuv = dot(n, s.ruv(u, v)), g = dot(n, s.rvv(u, v));
  const W = E * G - Fuv * Fuv;
  return Object.freeze({
    status: SURFACE_STATUS.REGULAR, reason: null, geometry, point: frozen(p), normal: frozen(n),
    firstForm, secondForm: Object.freeze({ e, fuv, g }),
    K: (e * g - fuv * fuv) / W,
    H: (E * g - 2 * Fuv * fuv + G * e) / (2 * W),
    q,
  });
}

/**
 * Differential geometry of an implicit surface at a point of it. ∇F̃ is
 * judged as ‖∇F̃‖·S; K and H from the gradient and Hessian (Goldman 2005):
 *   K = −det[[Hess, ∇F], [∇Fᵀ, 0]] / ‖∇F‖⁴
 *   H = (∇F·Hess·∇F − ‖∇F‖² tr Hess) / (2‖∇F‖³)
 * which agree with the parametric formulas under n = ∇F / ‖∇F‖.
 */
export function implicitAt(s, point, thresholds = THRESHOLDS) {
  if (s.representation !== "IMPLICIT_SURFACE") throw new TypeError("a parametric surface is evaluated at (u, v); use parametricAt");
  if (!isVec(point)) throw new TypeError("a point is three finite numbers");
  if (Math.abs(s.F(point)) > 1e-7) throw new RangeError("the point is not on the surface");
  const geometry = s.geometricSingularAt(point) ? SINGULARITY.GEOMETRIC_SINGULARITY : SINGULARITY.GEOMETRICALLY_REGULAR;
  const gr = s.grad(point), gn = norm(gr), level = gn * s.scale;
  if (level <= thresholds.gradientEpsilon) return refused(SURFACE_STATUS.NON_REGULAR, SINGULARITY.IMPLICIT_REGULARITY_FAILED, geometry, point, { gradient: level });
  const n = mul(gr, 1 / gn);
  if (level <= thresholds.gradientNear) {
    return Object.freeze({ status: SURFACE_STATUS.NEAR_DEGENERATE, reason: null, geometry, point: frozen(point), normal: frozen(n), firstForm: null, secondForm: null, K: null, H: null, gradient: level });
  }
  const Hm = s.hess(point);
  const Hg = [0, 1, 2].map((i) => dot(Hm[i], gr));
  const tr = Hm[0][0] + Hm[1][1] + Hm[2][2];
  // −det of the bordered Hessian = ∇Fᵀ adj(Hess) ∇F.
  const adj = [
    [Hm[1][1] * Hm[2][2] - Hm[1][2] * Hm[2][1], Hm[0][2] * Hm[2][1] - Hm[0][1] * Hm[2][2], Hm[0][1] * Hm[1][2] - Hm[0][2] * Hm[1][1]],
    [Hm[1][2] * Hm[2][0] - Hm[1][0] * Hm[2][2], Hm[0][0] * Hm[2][2] - Hm[0][2] * Hm[2][0], Hm[0][2] * Hm[1][0] - Hm[0][0] * Hm[1][2]],
    [Hm[1][0] * Hm[2][1] - Hm[1][1] * Hm[2][0], Hm[0][1] * Hm[2][0] - Hm[0][0] * Hm[2][1], Hm[0][0] * Hm[1][1] - Hm[0][1] * Hm[1][0]],
  ];
  const K = dot(gr, [0, 1, 2].map((i) => dot(adj[i], gr))) / gn ** 4;
  const H = (dot(gr, Hg) - gn * gn * tr) / (2 * gn ** 3);
  return Object.freeze({ status: SURFACE_STATUS.REGULAR, reason: null, geometry, point: frozen(point), normal: frozen(n), firstForm: null, secondForm: null, K, H, gradient: level });
}

/**
 * Carry the normal along a closed loop in the parameter domain, choosing at
 * each step the sign continuous with the last, and compare the end with the
 * start at the same point. `loop` is [[u0, v0], [u1, v1]]: a straight path
 * whose ends are the same point of the surface.
 */
export function loopReversesOrientation(s, loop, steps = 720) {
  if (s.representation !== "PARAMETRIC_SURFACE") throw new TypeError("the loop test runs in a parameter domain");
  const [[u0, v0], [u1, v1]] = loop;
  if (norm(sub(s.r(u0, v0), s.r(u1, v1))) > 1e-9 * s.scale) throw new RangeError("the loop does not close on the surface");
  const at = (t) => { const u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t; const c = cross(s.ru(u, v), s.rv(u, v)); return mul(c, 1 / norm(c)); };
  const start = at(0);
  let n = start;
  for (let i = 1; i <= steps; i += 1) {
    const next = at(i / steps);
    n = dot(next, n) < 0 ? mul(next, -1) : next;
  }
  return Object.freeze({ reverses: dot(n, start) < 0, endDotStart: dot(n, start) });
}

/**
 * Orientability from loops: one reversing loop proves NON_ORIENTABLE; no
 * reversal on the loops tried proves nothing (NOT_PROVEN). No general
 * topology solver in v1.0.
 */
export function orientabilityFromLoops(s, loops) {
  for (const loop of loops) {
    const r = loopReversesOrientation(s, loop);
    if (r.reverses) return Object.freeze({ status: ORIENTABILITY.NON_ORIENTABLE, evidence: `normal carried round the loop comes back reversed (n_end · n_start = ${r.endDotStart.toFixed(6)})`, loop });
  }
  return Object.freeze({ status: ORIENTABILITY.NOT_PROVEN, evidence: `no reversal on ${loops.length} loop(s) — not a proof of orientability`, loop: null });
}

/**
 * A surface's orientability: the loop test on its generating loops, or, for
 * a family whose orientability is a known theorem, that fact with its source.
 */
export function orientability(s) {
  if (s.representation === "PARAMETRIC_SURFACE" && s.loops.length) {
    const r = orientabilityFromLoops(s, s.loops);
    if (r.status === ORIENTABILITY.NON_ORIENTABLE) return r;
  }
  if (s.knownOrientable === true) return Object.freeze({ status: ORIENTABILITY.ORIENTABLE, evidence: `KNOWN_FAMILY: ${s.family} is orientable`, loop: null });
  return Object.freeze({ status: ORIENTABILITY.NOT_PROVEN, evidence: "no reversing loop found and no known result", loop: null });
}

/** Grid lines of a parametric surface (or an implicit one's trace), for drawing only. */
export function isoLines(s, { u = 12, v = 12, samples = 64 } = {}) {
  const map = s.representation === "PARAMETRIC_SURFACE" ? s.r : s.trace;
  const [[a, b], [c, d]] = s.representation === "PARAMETRIC_SURFACE" ? s.domain : s.traceDomain;
  const lines = [];
  for (let i = 0; i <= u; i += 1) {
    const uu = a + ((b - a) * i) / u, line = [];
    for (let j = 0; j <= samples; j += 1) line.push(frozen(map(uu, c + ((d - c) * j) / samples)));
    lines.push(Object.freeze({ family: "u", value: uu, points: Object.freeze(line) }));
  }
  for (let i = 0; i <= v; i += 1) {
    const vv = c + ((d - c) * i) / v, line = [];
    for (let j = 0; j <= samples; j += 1) line.push(frozen(map(a + ((b - a) * j) / samples, vv)));
    lines.push(Object.freeze({ family: "v", value: vv, points: Object.freeze(line) }));
  }
  return Object.freeze(lines);
}
