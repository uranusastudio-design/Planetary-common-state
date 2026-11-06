/**
 * Surface acceptance, gate by gate as in primitive-surface-design-notes.md
 * (§9 gates G1–G15 and the three invariants I1–I3 added before 08 opened).
 * Sign convention (A): n = r_u × r_v, outward; sphere H = −1/R.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  SURFACE_SPEC, SURFACE_STATUS, SINGULARITY, ORIENTABILITY, THRESHOLDS,
  parametricSurface, implicitSurface, parametricAt, implicitAt,
  loopReversesOrientation, orientabilityFromLoops, orientability, isoLines,
} from "./pcs-primitive-surface.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const grid = (s, n = 7) => {
  const [[a, b], [c, d]] = s.domain, out = [];
  for (let i = 1; i < n; i += 1) for (let j = 1; j < n; j += 1) out.push([a + ((b - a) * i) / n, c + ((d - c) * j) / n]);
  return out;
};

test("G1 two representations, never merged: each evaluator refuses the other kind", () => {
  const p = parametricSurface("SPHERE", { radius: 2 });
  const q = implicitSurface("IMPLICIT_SPHERE", { radius: 2 });
  assert.equal(p.representation, "PARAMETRIC_SURFACE");
  assert.equal(q.representation, "IMPLICIT_SURFACE");
  assert.throws(() => implicitAt(p, [0, 0, 2]), TypeError);
  assert.throws(() => parametricAt(q, 0.5, 0.5), TypeError);
  assert.throws(() => parametricSurface("IMPLICIT_CONE"), /implicit family/);
  assert.throws(() => implicitSurface("TORUS"), /parametric family/);
});

test("G2 dimensions fixed at 2 in 3; the surface represents nothing", () => {
  assert.equal(SURFACE_SPEC.dimensions.intrinsic, 2);
  assert.equal(SURFACE_SPEC.dimensions.ambient, 3);
  assert.equal(SURFACE_SPEC.represents, null);
  assert.ok(SURFACE_SPEC.is_not.includes("Mesh"), "Surface ≡ Mesh must be refused by name");
  assert.deepEqual([...SURFACE_SPEC.families], ["PLANE_PATCH", "SPHERE", "CYLINDER", "TORUS", "MOBIUS", "IMPLICIT_SPHERE", "IMPLICIT_CONE"]);
});

test("G3 + I3 the sphere's pole: no normal, PARAMETERIZATION_SINGULAR, and geometrically regular", () => {
  const s = parametricSurface("SPHERE", { radius: 2 });
  for (const theta of [0, Math.PI]) {
    const r = parametricAt(s, theta, 1.1);
    assert.equal(r.status, SURFACE_STATUS.NON_REGULAR);
    assert.equal(r.reason, SINGULARITY.PARAMETERIZATION_SINGULAR);
    assert.equal(r.geometry, SINGULARITY.GEOMETRICALLY_REGULAR, "a chart's degeneracy was reported as the surface's");
    assert.equal(r.normal, null, "a false normal at r_u × r_v = 0");
    assert.equal(r.secondForm, null);
    assert.equal(r.K, null);
    assert.equal(r.H, null);
  }
});

test("G4 + I3 the implicit cone's apex: ∇F = 0, no normal, GEOMETRIC_SINGULARITY", () => {
  const s = implicitSurface("IMPLICIT_CONE", { center: [1, 2, 3], height: 2 });
  const r = implicitAt(s, [1, 2, 3]);
  assert.equal(r.status, SURFACE_STATUS.NON_REGULAR);
  assert.equal(r.reason, SINGULARITY.IMPLICIT_REGULARITY_FAILED);
  assert.equal(r.geometry, SINGULARITY.GEOMETRIC_SINGULARITY);
  assert.equal(r.normal, null);
  const side = implicitAt(s, [1 + 0.8, 2, 3 + 0.8]);
  assert.equal(side.status, SURFACE_STATUS.REGULAR);
  assert.equal(side.geometry, SINGULARITY.GEOMETRICALLY_REGULAR);
  assert.throws(() => implicitAt(s, [1, 2, 4]), /not on the surface/);
});

test("G5 a parameterisation singularity is never declared geometric, on any parametric family", () => {
  for (const f of ["PLANE_PATCH", "SPHERE", "CYLINDER", "TORUS", "MOBIUS"]) {
    const s = parametricSurface(f);
    for (const [u, v] of [...grid(s), [s.domain[0][0], s.domain[1][0]]]) {
      assert.notEqual(parametricAt(s, u, v).geometry, SINGULARITY.GEOMETRIC_SINGULARITY, `${f} at (${u}, ${v})`);
    }
  }
});

test("G6 EG − F² = ‖r_u × r_v‖², checked independently everywhere", () => {
  for (const f of ["PLANE_PATCH", "SPHERE", "CYLINDER", "TORUS", "MOBIUS"]) {
    const s = parametricSurface(f);
    for (const [u, v] of grid(s)) {
      const { E, Fuv, G } = parametricAt(s, u, v).firstForm;
      const ru = s.ru(u, v), rv = s.rv(u, v);
      const c = [ru[1] * rv[2] - ru[2] * rv[1], ru[2] * rv[0] - ru[0] * rv[2], ru[0] * rv[1] - ru[1] * rv[0]];
      assert.ok(close(E * G - Fuv * Fuv, c[0] ** 2 + c[1] ** 2 + c[2] ** 2, 1e-12), `${f} at (${u}, ${v})`);
    }
  }
});

test("G6b the analytic derivatives match finite differences (catches a wrong r_u, r_uu or r_uv)", () => {
  const h = 1e-5;
  for (const f of ["SPHERE", "CYLINDER", "TORUS", "MOBIUS"]) {
    const s = parametricSurface(f);
    for (const [u, v] of grid(s, 4)) {
      const fd = (g, du, dv) => g(u + du, v + dv).map((x, k) => (x - g(u - du, v - dv)[k]) / (2 * Math.hypot(du, dv)));
      const pairs = [[s.r, h, 0, s.ru], [s.r, 0, h, s.rv], [s.ru, h, 0, s.ruu], [s.ru, 0, h, s.ruv], [s.rv, 0, h, s.rvv]];
      for (const [g, du, dv, want] of pairs) {
        const got = fd(g, du, dv), exact = want(u, v);
        assert.ok(got.every((x, k) => Math.abs(x - exact[k]) < 1e-6), `${f} derivative at (${u}, ${v})`);
      }
    }
  }
});

test("G7 first and second forms are separate records, and the second is withheld when regularity fails", () => {
  const s = parametricSurface("TORUS");
  const r = parametricAt(s, 0.7, 1.9);
  assert.deepEqual(Object.keys(r.firstForm), ["E", "Fuv", "G"]);
  assert.deepEqual(Object.keys(r.secondForm), ["e", "fuv", "g"]);
  const pole = parametricAt(parametricSurface("SPHERE"), 0, 0);
  assert.ok(pole.firstForm, "the first form is metric data and exists at the pole");
  assert.equal(pole.secondForm, null);
});

test("G8 analytic references under convention (A): plane 0, 0; sphere 1/R², −1/R; cylinder 0, −1/(2R)", () => {
  const R = 2.5;
  for (const [u, v] of grid(parametricSurface("PLANE_PATCH"))) {
    const r = parametricAt(parametricSurface("PLANE_PATCH"), u, v);
    assert.equal(r.K, 0); assert.equal(r.H, 0);
  }
  for (const [u, v] of grid(parametricSurface("SPHERE", { radius: R }))) {
    const r = parametricAt(parametricSurface("SPHERE", { radius: R }), u, v);
    assert.ok(close(r.K, 1 / R ** 2), `sphere K ${r.K}`);
    assert.ok(close(r.H, -1 / R), `sphere H ${r.H}`);
  }
  for (const [u, v] of grid(parametricSurface("CYLINDER", { radius: R }))) {
    const r = parametricAt(parametricSurface("CYLINDER", { radius: R }), u, v);
    assert.ok(close(r.K, 0)); assert.ok(close(r.H, -1 / (2 * R)), `cylinder H ${r.H}`);
  }
  // The torus: K = cos v / (r(R + r cos v)), H = −(R + 2r cos v)/(2r(R + r cos v)) — both signs of K.
  const T = parametricSurface("TORUS", { majorRadius: 2, minorRadius: 0.5 });
  const signs = new Set();
  for (const [u, v] of grid(T)) {
    const r = parametricAt(T, u, v), b = 2 + 0.5 * Math.cos(v);
    assert.ok(close(r.K, Math.cos(v) / (0.5 * b)));
    assert.ok(close(r.H, -(2 + Math.cos(v)) / (2 * 0.5 * b)));
    signs.add(Math.sign(r.K));
  }
  assert.ok(signs.has(1) && signs.has(-1), "the torus should show both signs of K");
});

test("G9 flipping the normal keeps K and flips H (an orientation-reversing reparameterisation)", () => {
  const base = parametricSurface("TORUS");
  const flip = parametricSurface("TORUS", {}, { reparam: { f: (s) => 2 * Math.PI - s, df: () => -1, d2f: () => 0, range: [0, 2 * Math.PI] } });
  for (const [u, v] of grid(base)) {
    const a = parametricAt(base, u, v), b = parametricAt(flip, 2 * Math.PI - u, v);
    assert.ok(close(b.normal[0], -a.normal[0]) && close(b.normal[2], -a.normal[2]), "the normal did not flip");
    assert.ok(close(b.K, a.K), "K changed sign with the normal");
    assert.ok(close(b.H, -a.H), "H did not flip with the normal");
    assert.ok(close(b.secondForm.e, -a.secondForm.e));
  }
});

test("G10 boundary and compactness are two separate flags", () => {
  const flags = (s) => [s.topology.hasBoundary, s.topology.compact];
  assert.deepEqual(flags(parametricSurface("SPHERE")), [false, true]);
  assert.deepEqual(flags(parametricSurface("TORUS")), [false, true]);
  assert.deepEqual(flags(parametricSurface("PLANE_PATCH")), [true, true]);
  assert.deepEqual(flags(parametricSurface("CYLINDER")), [true, true]);
  assert.deepEqual(flags(parametricSurface("MOBIUS")), [true, true]);
  assert.deepEqual(flags(implicitSurface("IMPLICIT_SPHERE")), [false, true]);
  assert.deepEqual(flags(implicitSurface("IMPLICIT_CONE")), [false, false], "the zero set of x² + y² − z² is unbounded");
  assert.equal("closed" in parametricSurface("SPHERE").topology, false, "a single vague closed flag came back");
});

test("G11 + I2 Möbius: a normal exists at every point, and the centre loop proves non-orientability", () => {
  const m = parametricSurface("MOBIUS");
  for (const [u, v] of grid(m)) assert.equal(parametricAt(m, u, v).status, SURFACE_STATUS.REGULAR);
  const loop = loopReversesOrientation(m, [[0, 0], [2 * Math.PI, 0]]);
  assert.equal(loop.reverses, true);
  assert.ok(close(loop.endDotStart, -1, 1e-6));
  assert.equal(orientability(m).status, ORIENTABILITY.NON_ORIENTABLE);
});

test("I2 the loop test is one-way: no reversal never proves orientability", () => {
  const c = parametricSurface("CYLINDER");
  assert.equal(loopReversesOrientation(c, [[0, 0], [2 * Math.PI, 0]]).reverses, false);
  assert.equal(orientabilityFromLoops(c, c.loops).status, ORIENTABILITY.NOT_PROVEN, "a non-reversing loop was taken as proof");
  assert.equal(orientabilityFromLoops(parametricSurface("MOBIUS"), []).status, ORIENTABILITY.NOT_PROVEN);
  // Only a known result may say ORIENTABLE, and it says where that came from.
  const t = orientability(parametricSurface("TORUS"));
  assert.equal(t.status, ORIENTABILITY.ORIENTABLE);
  assert.match(t.evidence, /^KNOWN_FAMILY/);
  assert.equal(orientability(implicitSurface("IMPLICIT_CONE")).status, ORIENTABILITY.NOT_PROVEN);
  assert.throws(() => loopReversesOrientation(c, [[0, 0], [Math.PI, 0]]), /does not close/);
});

test("G13 reparameterising keeps the image, K and H (orientation-preserving)", () => {
  const base = parametricSurface("SPHERE", { radius: 1.5 });
  const rep = parametricSurface("SPHERE", { radius: 1.5 }, { reparam: { f: (s) => Math.PI * s * s, df: (s) => 2 * Math.PI * s, d2f: () => 2 * Math.PI, range: [0, 1] } });
  for (const [s, v] of grid(rep)) {
    const a = parametricAt(rep, s, v), b = parametricAt(base, Math.PI * s * s, v);
    assert.ok(a.point.every((x, k) => close(x, b.point[k])), "the image moved");
    assert.ok(close(a.K, b.K), `K ${a.K} vs ${b.K}`);
    assert.ok(close(a.H, b.H), `H ${a.H} vs ${b.H}`);
  }
});

test("G14 a change of units keeps every classification; K·S² and H·S are invariant", () => {
  for (const k of [1e-6, 1e-3, 1, 1e3, 1e7]) {                         // µm … km … 10⁴ km
    const s = parametricSurface("SPHERE", { radius: 2 * k });
    assert.equal(parametricAt(s, 0, 1).status, SURFACE_STATUS.NON_REGULAR, `pole at scale ${k}`);
    assert.equal(parametricAt(s, 1e-8, 1).status, SURFACE_STATUS.REGULAR, `near the pole at scale ${k}`);
    const r = parametricAt(s, 1, 1);
    assert.ok(close(r.K * (2 * k) ** 2, 1)); assert.ok(close(r.H * 2 * k, -1));
    const cone = implicitSurface("IMPLICIT_CONE", { height: k });
    assert.equal(implicitAt(cone, [0, 0, 0]).status, SURFACE_STATUS.NON_REGULAR);
    assert.equal(implicitAt(cone, [0.3 * k, 0, 0.3 * k]).status, SURFACE_STATUS.REGULAR, `cone side at scale ${k}`);
  }
});

test("I1 the same sphere in two representations: the same K and H, and neither rewritten into the other", () => {
  const R = 1.7, c = [0.5, -1, 2];
  const p = parametricSurface("SPHERE", { center: c, radius: R });
  const q = implicitSurface("IMPLICIT_SPHERE", { center: c, radius: R });
  for (const [u, v] of grid(p)) {
    const a = parametricAt(p, u, v), b = implicitAt(q, [...a.point]);
    assert.ok(close(a.K, b.K), `K ${a.K} vs ${b.K}`);
    assert.ok(close(a.H, b.H), `H ${a.H} vs ${b.H}`);
    assert.ok(a.normal.every((x, k) => close(x, b.normal[k])));
  }
  assert.equal(p.representation, "PARAMETRIC_SURFACE");
  assert.equal(q.representation, "IMPLICIT_SURFACE");
  assert.equal(typeof q.r, "undefined", "the implicit sphere was given a parameterisation");
  assert.equal(typeof p.F, "undefined", "the parametric sphere was given an equation");
});

test("G14b near-degenerate charts give a normal but withhold curvature", () => {
  const c = implicitSurface("IMPLICIT_CONE");
  const near = implicitAt(c, [1e-7, 0, 1e-7], { ...THRESHOLDS, gradientNear: 1e-3 });
  assert.equal(near.status, SURFACE_STATUS.NEAR_DEGENERATE);
  assert.ok(near.normal);
  assert.equal(near.K, null); assert.equal(near.H, null);
});

test("G12 drawing lines are sampled from the surface and never feed back into it", () => {
  const s = parametricSurface("TORUS");
  const before = parametricAt(s, 0.4, 0.9);
  const coarse = isoLines(s, { u: 4, v: 4, samples: 8 }), fine = isoLines(s, { u: 40, v: 40, samples: 256 });
  assert.equal(coarse.length, 10); assert.equal(fine.length, 82);
  assert.deepEqual(parametricAt(s, 0.4, 0.9), before);
  for (const line of fine.slice(0, 3)) for (const p of line.points) assert.ok(Number.isFinite(p[0]));
  const cone = implicitSurface("IMPLICIT_CONE");
  for (const line of isoLines(cone, { u: 4, v: 4, samples: 8 })) for (const p of line.points) assert.ok(Math.abs(cone.F(p)) < 1e-12, "a traced point is off the set");
});

test("G15 v1.0 has no self-intersecting family; nothing is judged singular from a picture", () => {
  // Recorded, not exercised: the families were chosen without self-intersection
  // (no Klein bottle). Singularity comes only from r_u × r_v, ∇F, or a family's known set.
  assert.ok(!SURFACE_SPEC.families.includes("KLEIN_BOTTLE"));
});

import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

test("the surface is entry 8, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.SURFACE");
  assert.equal(k.order, 8);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("ORIENTABILITY_ONE_WAY_PROOF"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.SURFACE");
  assert.deepEqual(orderViolations(), []);
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), key);
});
