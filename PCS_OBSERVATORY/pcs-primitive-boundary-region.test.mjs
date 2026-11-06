/**
 * pcs-primitive-boundary-region.test.mjs — entry 16's gates that a machine can run.
 *
 * Gate list from GPT's canonical text spec
 * (primitive-boundary-region-design-notes.md, §33). This file covers 16.1–16.12,
 * 16.14 and 16.18–16.24. The rest are the renderer's, and 16.27–16.30 are
 * Alvin's own eyes — the spec says in as many words that automated tests do not
 * substitute for them, and nothing here pretends otherwise.
 *
 * The canonical witnesses of §31, all hand-computable:
 *
 *   ball    Ω = {|x| < 2}         centre INTERIOR, |x| = 2 BOUNDARY, n = x/|x|
 *   shell   B_2 \ cl(B_1)         the hollow centre is EXTERIOR; the two
 *                                 outward normals at |x| = 2 and |x| = 1 oppose
 *   cuboid  |x|<1, |y|<2, |z|<3   faces have one normal, edges and corners none
 *   half    {z > 0}               unbounded; its boundary is the plane z = 0
 *   two     B(-3) ∪ B(+3)         one region, two components
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  REGION_SPEC, REGION_STATUS, REGION_REASON, MEMBERSHIP, BOUNDARY_MEMBERSHIP,
  INTERIOR_SIDE, PROVENANCE, REGULARITY, SET_OP, DEFINITION_CLASS,
  SDF_CONVENTION, NORMAL_STATUS, BOUNDARY_BAND,
  ambientSpace, dimensionalContract, implicitRegion, classifierRegion,
  meshRegion, occupancyRegion, booleanRegion, classify, contains,
  boundaryOf, outwardNormal, signedDistanceField, regionComponents,
  boundaryComponents, regularized, slice, displayThickness, buildability,
} from "./pcs-primitive-boundary-region.js";

import { mesh, MESH_STATUS, watertightness } from "./pcs-primitive-mesh.js";

const SCALES = [1e-6, 1e-3, 1, 1e3, 1e7];

const refused = (x, reason) => {
  assert.equal(x.status, REGION_STATUS.REGION_REFUSED, `expected a refusal, got ${x.status} (${x.reason ?? ""})`);
  assert.equal(x.reason, reason, `wrong reason: ${x.detail ?? ""}`);
};
const valid = (x) => {
  assert.ok(x && x.status === REGION_STATUS.REGION_VALID,
    `expected something valid, got ${x?.status} ${x?.reason ?? ""} ${x?.detail ?? ""}`);
  return x;
};
const close = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≠ ${b}`);
const closeVec = (a, b, eps = 1e-12) => a.forEach((x, i) => close(x, b[i], eps));

const M = (L = 1) => valid(ambientSpace({ frame: "WORLD", unit: "m", characteristicLength: L }));

/** Ω = {|x − c| < R}, via f = |x − c|² − R². */
const ball = (R = 2, c = [0, 0, 0], ambient = M(), name = `ball(${R})`) => implicitRegion({
  name, ambient, interiorSide: INTERIOR_SIDE.NEGATIVE,
  f: (P) => (P[0] - c[0]) ** 2 + (P[1] - c[1]) ** 2 + (P[2] - c[2]) ** 2 - R * R,
  gradient: (P) => [2 * (P[0] - c[0]), 2 * (P[1] - c[1]), 2 * (P[2] - c[2])],
  regularity: REGULARITY.SMOOTH,
});

/** A slab {|xₖ| < a}. Its gradient never vanishes, so the mid-plane is interior. */
const slab = (axis, a, ambient = M(), name = `slab${axis}(${a})`) => implicitRegion({
  name, ambient, interiorSide: INTERIOR_SIDE.NEGATIVE,
  f: (P) => Math.abs(P[axis]) - a,
  gradient: (P) => { const g = [0, 0, 0]; g[axis] = P[axis] >= 0 ? 1 : -1; return g; },
  regularity: REGULARITY.PIECEWISE_SMOOTH,
});

const cuboid = (ambient = M()) => valid(booleanRegion(SET_OP.INTERSECTION,
  valid(booleanRegion(SET_OP.INTERSECTION, valid(slab(0, 1, ambient)), valid(slab(1, 2, ambient)))),
  valid(slab(2, 3, ambient))));

/** Ω = {z > 0}: f = −z is negative exactly where z is positive. */
const halfSpace = (ambient = M()) => implicitRegion({
  name: "half-space z>0", ambient, interiorSide: INTERIOR_SIDE.NEGATIVE,
  f: (P) => -P[2], gradient: () => [0, 0, -1],
  bounded: false, regularity: REGULARITY.SMOOTH,
});

const shell = (ambient = M()) => valid(booleanRegion(SET_OP.DIFFERENCE,
  valid(ball(2, [0, 0, 0], ambient, "B2")), valid(ball(1, [0, 0, 0], ambient, "B1"))));

/** A closed tetrahedron, wound outward. */
const TETRA_V = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
const TETRA_F = [[0, 2, 1], [0, 3, 2], [0, 1, 3], [1, 2, 3]];
const tetra = () => mesh(TETRA_V.map((v) => [...v]), TETRA_F.map((f) => [...f]), { id: "TETRA" });

// ===========================================================================
// 16.1–16.4 — identity gates
// ===========================================================================

test("16.1 region identity and boundary identity are two objects", () => {
  const b = valid(ball());
  const bnd = boundaryOf(b);
  assert.equal(b.kind, "BOUNDARY_REGION");
  assert.equal(bnd.kind, "REGION_BOUNDARY");
  assert.equal(bnd.ofRegion, b.name);
  assert.equal(bnd.intrinsicDimension, 2);
  assert.equal(b.regionDimension, 3);
  assert.match(bnd.note, /not the region's fill/);
});

test("16.1 the spec says what a region is not", () => {
  assert.equal(REGION_SPEC.id, "3D.PRIMITIVE.BOUNDARY_REGION");
  assert.equal(REGION_SPEC.represents, null);
  for (const w of ["Surface", "Mesh", "Volume", "Solid", "Material", "Territory"]) {
    assert.ok(REGION_SPEC.is_not.includes(w), w);
  }
  assert.ok(REGION_SPEC.not_implemented.includes("GEOPOLITICAL_BOUNDARY"));
  assert.ok(REGION_SPEC.not_implemented.includes("HIGHER_DIMENSIONAL_REGION"));
});

test("16.2 [NC] a level set is not a region until a side is declared", () => {
  // Everything else about this call is complete: f, ∇f, ambient, name.
  refused(implicitRegion({
    name: "sphere |x| = 2", ambient: M(),
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
    gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]],
  }), REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE);
});

test("16.2 [demonstrability] declaring the side is the only difference", () => {
  const args = {
    name: "sphere |x| = 2", ambient: M(),
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
    gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]],
  };
  refused(implicitRegion(args), REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE);
  valid(implicitRegion({ ...args, interiorSide: INTERIOR_SIDE.NEGATIVE }));
  valid(implicitRegion({ ...args, interiorSide: INTERIOR_SIDE.POSITIVE }));
});

test("16.2 [NC] the declared side decides membership, and the two disagree", () => {
  const args = {
    name: "s", ambient: M(),
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
    gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]],
  };
  const inside = valid(implicitRegion({ ...args, interiorSide: INTERIOR_SIDE.NEGATIVE }));
  const outside = valid(implicitRegion({ ...args, interiorSide: INTERIOR_SIDE.POSITIVE }));
  assert.equal(classify(inside, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(outside, [0, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(inside, [5, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(outside, [5, 0, 0]).membership, MEMBERSHIP.INTERIOR);
});

test("16.3 an occupancy mask is a representation, not the region's identity", () => {
  const g = { origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] };
  const r = valid(occupancyRegion({ name: "mask", ambient: M(), grid: g, mask: [1, 1, 1, 1, 0, 0, 0, 0] }));
  assert.equal(r.provenance, PROVENANCE.SAMPLED_APPROXIMATION);
  assert.equal(r.definitionClass, DEFINITION_CLASS.OCCUPANCY_MASK);
  assert.equal(r.regularity, REGULARITY.DISCRETE);
});

test("16.3 [NC] an occupancy mask claims nothing between its samples", () => {
  const g = { origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] };
  const r = valid(occupancyRegion({ name: "mask", ambient: M(), grid: g, mask: [1, 1, 1, 1, 0, 0, 0, 0] }));
  assert.equal(classify(r, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR);      // an occupied sample
  assert.equal(classify(r, [0, 0, 1]).membership, MEMBERSHIP.EXTERIOR);      // an empty sample
  const between = classify(r, [0.5, 0, 0]);                                  // not a sample
  assert.equal(between.membership, MEMBERSHIP.UNKNOWN);
  assert.equal(between.reason, REGION_REASON.INSUFFICIENT_EVIDENCE);
});

test("16.3 [demonstrability] a declared reconstruction answers between samples", () => {
  const g = { origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] };
  const base = { name: "mask", ambient: M(), grid: g, mask: [1, 1, 1, 1, 0, 0, 0, 0] };
  assert.equal(classify(valid(occupancyRegion(base)), [0.5, 0, 0]).membership, MEMBERSHIP.UNKNOWN);
  const withRecon = valid(occupancyRegion({ ...base, reconstruction: (P) => (P[2] < 0.5 ? 1 : 0) }));
  assert.equal(classify(withRecon, [0.5, 0, 0]).membership, MEMBERSHIP.INTERIOR);
});

test("16.4 [NC] open, closed and unspecified boundary membership are three answers", () => {
  const args = {
    name: "b", ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
    gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]],
  };
  const open = valid(implicitRegion({ ...args, boundaryMembership: BOUNDARY_MEMBERSHIP.EXCLUDED }));
  const closed = valid(implicitRegion({ ...args, boundaryMembership: BOUNDARY_MEMBERSHIP.INCLUDED }));
  const quiet = valid(implicitRegion(args));

  const onBoundary = [2, 0, 0];
  assert.equal(classify(open, onBoundary).membership, MEMBERSHIP.BOUNDARY);
  assert.equal(contains(open, onBoundary).contained, false);
  assert.equal(contains(closed, onBoundary).contained, true);
  // Not a coin toss: the source did not say, so neither does this.
  assert.equal(contains(quiet, onBoundary).contained, null);
  assert.equal(contains(quiet, onBoundary).reason, BOUNDARY_MEMBERSHIP.UNSPECIFIED);
  assert.equal(quiet.boundaryMembership, BOUNDARY_MEMBERSHIP.UNSPECIFIED);
});

// ===========================================================================
// 16.5–16.8 — membership gates, on the canonical examples
// ===========================================================================

test("16.5 [NC] ball: centre interior, |x| = 2 boundary, beyond exterior", () => {
  const b = valid(ball(2));
  assert.equal(classify(b, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(b, [2, 0, 0]).membership, MEMBERSHIP.BOUNDARY);
  assert.equal(classify(b, [0, -2, 0]).membership, MEMBERSHIP.BOUNDARY);
  assert.equal(classify(b, [3, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(b, [1.999, 0, 0]).membership, MEMBERSHIP.INTERIOR);
});

test("16.5 [NC] ball: the outward normal at (2,0,0) is (1,0,0)", () => {
  const n = valid(outwardNormal(valid(ball(2)), [2, 0, 0]));
  assert.equal(n.normalStatus, NORMAL_STATUS.UNIQUE);
  closeVec(n.normal, [1, 0, 0]);
  assert.equal(n.fromCamera, false);
  assert.equal(n.basis, "REGION_RELATION");
});

test("16.5 [NC] a ball translated far from the origin classifies identically", () => {
  const c = [1e3, -5e2, 7e2];
  const b = valid(ball(2, c));
  assert.equal(classify(b, c).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(b, [c[0] + 2, c[1], c[2]]).membership, MEMBERSHIP.BOUNDARY);
  assert.equal(classify(b, [c[0] + 3, c[1], c[2]]).membership, MEMBERSHIP.EXTERIOR);
  closeVec(valid(outwardNormal(b, [c[0] + 2, c[1], c[2]])).normal, [1, 0, 0]);
});

test("16.5 [NC] half-space: unbounded, and its boundary is the plane z = 0", () => {
  const h = valid(halfSpace());
  assert.equal(h.bounded, false);
  assert.equal(classify(h, [0, 0, 1]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(h, [0, 0, 0]).membership, MEMBERSHIP.BOUNDARY);
  assert.equal(classify(h, [0, 0, -1]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(h, [1e6, -1e6, 1]).membership, MEMBERSHIP.INTERIOR);
  // Hand-computed: the interior is z > 0, so n_out points down.
  closeVec(valid(outwardNormal(h, [3, 4, 0])).normal, [0, 0, -1]);
});

test("16.6 [NC] UNKNOWN is preserved where the data really cannot decide", () => {
  // A source classifier may answer UNKNOWN itself, and that answer survives.
  const chi = valid(classifierRegion({
    name: "chi", ambient: M(),
    classify: (P) => (P[0] > 1 ? MEMBERSHIP.EXTERIOR : P[0] < -1 ? MEMBERSHIP.INTERIOR : MEMBERSHIP.UNKNOWN),
  }));
  assert.equal(classify(chi, [0, 0, 0]).membership, MEMBERSHIP.UNKNOWN);
  assert.equal(classify(chi, [2, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(chi, [-2, 0, 0]).membership, MEMBERSHIP.INTERIOR);

  // And a predicate that is not finite at the point has nothing to report.
  const broken = valid(implicitRegion({
    name: "broken", ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
    f: () => NaN, gradient: () => [1, 0, 0],
  }));
  const c = classify(broken, [0, 0, 0]);
  assert.equal(c.membership, MEMBERSHIP.UNKNOWN);
  assert.equal(c.reason, REGION_REASON.INSUFFICIENT_EVIDENCE);
});

test("16.6 [NC] the side never needed the gradient; only the band did", () => {
  // Without ∇f the side is still definite, and the record says the boundary
  // band was not checked rather than pretending it was.
  const noGrad = valid(implicitRegion({
    name: "no-gradient", ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
  }));
  const c = classify(noGrad, [1.5, 0, 0]);
  assert.equal(c.membership, MEMBERSHIP.INTERIOR);
  assert.equal(c.bandEvaluated, false);
  assert.equal(c.basis, "PREDICATE_SIGN_WITHOUT_GRADIENT");

  // At the ball's centre ∇f vanishes. The sign is still definite, and the
  // record says so — an interior point is not made uncertain by sitting at a
  // critical point of the function that defines it.
  const withGrad = valid(ball(2));
  const centre = classify(withGrad, [0, 0, 0]);
  assert.equal(centre.membership, MEMBERSHIP.INTERIOR);
  assert.equal(centre.bandEvaluated, false);
  assert.equal(centre.basis, "PREDICATE_SIGN_AT_CRITICAL_POINT");
});

test("16.6 [demonstrability] the band is evaluated only where ∇f allows it", () => {
  const args = {
    name: "b", ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
    f: (P) => P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4,
  };
  // A point 1e-12 inside the sphere: within the band, and only the gradient
  // can show it.
  const near = [2 - 1e-12, 0, 0];
  const blind = classify(valid(implicitRegion(args)), near);
  assert.equal(blind.membership, MEMBERSHIP.INTERIOR);
  assert.equal(blind.bandEvaluated, false);

  const seeing = classify(valid(implicitRegion({ ...args, gradient: (P) => [2 * P[0], 2 * P[1], 2 * P[2]] })), near);
  assert.equal(seeing.membership, MEMBERSHIP.BOUNDARY);
  assert.equal(seeing.bandEvaluated, true);
  assert.ok(seeing.distance <= seeing.band);
});

test("16.7 [NC] a shell's cavity is EXTERIOR, not interior", () => {
  const s = shell();
  assert.equal(classify(s, [0, 0, 0]).membership, MEMBERSHIP.EXTERIOR, "the hollow centre");
  assert.equal(classify(s, [0.5, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(s, [1.5, 0, 0]).membership, MEMBERSHIP.INTERIOR, "the shell material");
  assert.equal(classify(s, [1, 0, 0]).membership, MEMBERSHIP.BOUNDARY, "the inner boundary");
  assert.equal(classify(s, [2, 0, 0]).membership, MEMBERSHIP.BOUNDARY, "the outer boundary");
  assert.equal(classify(s, [3, 0, 0]).membership, MEMBERSHIP.EXTERIOR, "outside everything");
});

test("16.8 [NC] two disjoint balls are one region with two components", () => {
  const A = valid(ball(1, [-3, 0, 0], M(), "left"));
  const B = valid(ball(1, [3, 0, 0], M(), "right"));
  const two = valid(booleanRegion(SET_OP.UNION, A, B));
  assert.equal(classify(two, [-3, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(two, [3, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(two, [0, 0, 0]).membership, MEMBERSHIP.EXTERIOR, "the gap between them");

  const comp = regionComponents(two, { disjointnessVerified: true });
  assert.equal(comp.known, true);
  assert.equal(comp.count, 2);
  assert.deepEqual([...comp.components], ["left", "right"]);
});

test("16.8 the component count of an arbitrary region is refused, not guessed", () => {
  const c = regionComponents(valid(ball()));
  assert.equal(c.known, false);
  assert.equal(c.count, null);
  assert.equal(c.reason, REGION_REASON.INSUFFICIENT_EVIDENCE);
  // And a union whose disjointness was never verified is not counted either.
  const overlapping = valid(booleanRegion(SET_OP.UNION, valid(ball(2, [0, 0, 0], M(), "a")), valid(ball(2, [1, 0, 0], M(), "b"))));
  assert.equal(regionComponents(overlapping).known, false);
});

// ===========================================================================
// 16.9–16.12 — boundary gates
// ===========================================================================

test("16.9 [NC] a shell has two boundary components", () => {
  const c = boundaryComponents(shell());
  assert.equal(c.known, true);
  assert.equal(c.count, 2);
  assert.equal(c.basis, "CONSTRUCTION");
});

test("16.9 one region does not imply one boundary component", () => {
  const c = boundaryComponents(valid(ball()));
  assert.equal(c.known, false);
  assert.equal(c.reason, REGION_REASON.INSUFFICIENT_EVIDENCE);
  assert.match(c.note, /not assumed/);
});

test("16.10 [NC] the shell's inner and outer outward normals oppose", () => {
  const s = shell();
  const outer = valid(outwardNormal(s, [2, 0, 0]));
  const inner = valid(outwardNormal(s, [1, 0, 0]));
  assert.equal(outer.normalStatus, NORMAL_STATUS.UNIQUE);
  assert.equal(inner.normalStatus, NORMAL_STATUS.UNIQUE);
  closeVec(outer.normal, [1, 0, 0]);          // away from the centre
  closeVec(inner.normal, [-1, 0, 0]);         // into the cavity
  close(outer.normal[0] * inner.normal[0] + outer.normal[1] * inner.normal[1] + outer.normal[2] * inner.normal[2], -1);
});

test("16.11 [NC] a cuboid's faces have a normal; its edges and corners do not, and are not errors", () => {
  const c = cuboid();
  // A face centre.
  assert.equal(classify(c, [1, 0, 0]).membership, MEMBERSHIP.BOUNDARY);
  const face = valid(outwardNormal(c, [1, 0, 0]));
  assert.equal(face.normalStatus, NORMAL_STATUS.UNIQUE);
  closeVec(face.normal, [1, 0, 0]);

  // An edge, and a corner: on the boundary, with no single normal.
  for (const P of [[1, 2, 0], [1, 2, 3]]) {
    assert.equal(classify(c, P).membership, MEMBERSHIP.BOUNDARY, `${P} should be boundary`);
    const n = valid(outwardNormal(c, P));
    assert.equal(n.normalStatus, NORMAL_STATUS.NOT_UNIQUE_PIECEWISE_EDGE);
    assert.equal(n.normal, null);
    assert.equal(n.unique, false);
    assert.match(n.note, /not an error/);
  }
  assert.equal(c.regularity, REGULARITY.PIECEWISE_SMOOTH);
});

test("16.11 an edge is never reported as a rejection", () => {
  const n = valid(outwardNormal(cuboid(), [1, 2, 0]));
  assert.notEqual(n.status, REGION_STATUS.REGION_REFUSED);
  for (const code of Object.values(REGION_REASON)) {
    assert.notEqual(n.normalStatus, code, `${code} leaked into a normal status`);
  }
});

test("16.11 the cuboid's interior and exterior are still right", () => {
  const c = cuboid();
  assert.equal(classify(c, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(c, [0.9, 1.9, 2.9]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(c, [1.1, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(c, [0, 0, 3.1]).membership, MEMBERSHIP.EXTERIOR);
});

test("16.12 [NC] a watertight mesh encloses; one with a face removed does not", () => {
  const closed = tetra();
  assert.equal(watertightness(closed).status, MESH_STATUS.WATERTIGHT);
  const region = valid(meshRegion({ name: "tetra", ambient: M(), mesh: closed }));
  assert.equal(region.definitionClass, DEFINITION_CLASS.MESH_BOUNDARY);
  close(region.enclosedVolume, 1 / 6);                       // hand-computed

  const open = mesh(TETRA_V.map((v) => [...v]), TETRA_F.slice(0, 3).map((f) => [...f]), { id: "TETRA_OPEN" });
  refused(meshRegion({ name: "tetra-open", ambient: M(), mesh: open }), REGION_REASON.OPEN_BOUNDARY_CANNOT_ENCLOSE);
});

test("16.12 [NC] one flipped winding is INCONSISTENT_ORIENTATION, a different fault", () => {
  const faces = TETRA_F.map((f) => [...f]);
  faces[3] = [faces[3][0], faces[3][2], faces[3][1]];        // one face reversed
  const flipped = mesh(TETRA_V.map((v) => [...v]), faces, { id: "TETRA_FLIPPED" });
  refused(meshRegion({ name: "tetra-flipped", ambient: M(), mesh: flipped }), REGION_REASON.INCONSISTENT_ORIENTATION);
});

test("16.12 [NC] mesh membership: inside, on a face, and outside", () => {
  const r = valid(meshRegion({ name: "tetra", ambient: M(), mesh: tetra() }));
  assert.equal(classify(r, [0.1, 0.1, 0.1]).membership, MEMBERSHIP.INTERIOR);
  assert.equal(classify(r, [2, 2, 2]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(r, [0.2, 0.2, 0]).membership, MEMBERSHIP.BOUNDARY);   // on the z = 0 face
});

// ===========================================================================
// 16.14 — display thickness
// ===========================================================================

test("16.14 a displayed thickness is not geometry and not physical", () => {
  const t = valid(displayThickness(valid(ball()), 0.05));
  assert.equal(t.isGeometry, false);
  assert.equal(t.isPhysicalThickness, false);
  assert.match(t.set, /d\(x, ∂Ω\)/);
  assert.match(t.note, /ideal locus/);
  refused(displayThickness(valid(ball()), 0), REGION_REASON.INVALID_PARAMETER);
  refused(displayThickness(valid(ball()), -1), REGION_REASON.INVALID_PARAMETER);
});

test("16.14 the boundary's own record carries no thickness", () => {
  const bnd = boundaryOf(valid(ball()));
  assert.equal(bnd.thickness, undefined);
  assert.equal(bnd.intrinsicDimension, 2);
});

// ===========================================================================
// 16.18–16.20 — provenance and status
// ===========================================================================

test("16.18 [NC] a derived boundary is not source-stated, however deterministic", () => {
  const b = valid(ball());
  assert.equal(b.provenance, PROVENANCE.STATED_REGION);
  assert.equal(boundaryOf(b).provenance, PROVENANCE.DERIVED_BOUNDARY);

  const m = valid(meshRegion({ name: "tetra", ambient: M(), mesh: tetra() }));
  assert.equal(m.provenance, PROVENANCE.STATED_BOUNDARY);
  assert.equal(boundaryOf(m).provenance, PROVENANCE.STATED_BOUNDARY);
});

test("16.18 a Boolean result is a derived region", () => {
  const s = shell();
  assert.equal(s.provenance, PROVENANCE.DERIVED_REGION);
  assert.equal(boundaryOf(s).provenance, PROVENANCE.DERIVED_BOUNDARY);
});

test("16.18 derived views are labelled and do not replace the source", () => {
  const b = valid(ball());
  const reg = valid(regularized(b));
  assert.equal(reg.provenance, PROVENANCE.DERIVED_REGION);
  assert.equal(reg.replacesSource, false);

  const sl = valid(slice(b, { normal: [0, 0, 2], offset: 0 }));
  assert.equal(sl.derived, true);
  assert.equal(sl.mutatesSource, false);
  assert.equal(sl.inPlaneBoundaryEqualsBoundaryIntersection, null, "no stronger claim than was computed");
  closeVec(sl.plane.normal, [0, 0, 1]);                      // normalised
});

test("16.19 [NC] four different failures get four different codes", () => {
  const seen = new Map();
  const record = (label, result) => seen.set(label, result.reason);

  const open = mesh(TETRA_V.map((v) => [...v]), TETRA_F.slice(0, 3).map((f) => [...f]), { id: "O" });
  record("open mesh", meshRegion({ name: "x", ambient: M(), mesh: open }));
  record("no side declared", implicitRegion({
    name: "x", ambient: M(), f: (P) => P[0], gradient: () => [1, 0, 0],
  }));
  record("region and boundary disagree", meshRegion({
    name: "x", ambient: M(),
    // A closed but degenerate "mesh": watertight in form, enclosing nothing.
    mesh: mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2], [0, 2, 1]], { id: "FLAT" }),
  }));
  record("valid identity, no path", booleanRegion(SET_OP.UNION,
    valid(ball()), valid(classifierRegion({ name: "χ", ambient: M(), classify: () => MEMBERSHIP.UNKNOWN }))));

  assert.equal(seen.get("open mesh"), REGION_REASON.OPEN_BOUNDARY_CANNOT_ENCLOSE);
  assert.equal(seen.get("no side declared"), REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE);
  assert.equal(seen.get("region and boundary disagree"), REGION_REASON.REGION_BOUNDARY_MISMATCH);
  assert.equal(seen.get("valid identity, no path"), REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED);
  assert.equal(new Set(seen.values()).size, 4, "two different failures shared one message");
});

test("16.19 the detail names the actual cause, not a fixed sentence", () => {
  const open = mesh(TETRA_V.map((v) => [...v]), TETRA_F.slice(0, 3).map((f) => [...f]), { id: "O" });
  const a = meshRegion({ name: "x", ambient: M(), mesh: open });
  const b = implicitRegion({ name: "x", ambient: M(), f: (P) => P[0], gradient: () => [1, 0, 0] });
  assert.notEqual(a.detail, b.detail);
  assert.match(a.detail, /boundary edge/);
  assert.match(b.detail, /which side is the interior/);
});

test("16.20 [NC] REPRESENTATION_NOT_IMPLEMENTED preserves the identity", () => {
  const χ = valid(classifierRegion({ name: "χ", ambient: M(), classify: () => MEMBERSHIP.INTERIOR }));
  // The region itself is valid and answers membership.
  assert.equal(χ.status, REGION_STATUS.REGION_VALID);
  assert.equal(classify(χ, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR);
  // Only this one representation path is unavailable.
  const n = valid(outwardNormal(χ, [0, 0, 0]));
  assert.equal(n.normalStatus, NORMAL_STATUS.NOT_AVAILABLE_FOR_REPRESENTATION);
  const build = buildability(χ);
  assert.equal(build.buildable, true);
  assert.equal(build.identityPreserved, true);
  refused(signedDistanceField(χ), REGION_REASON.REPRESENTATION_NOT_IMPLEMENTED);
});

// ===========================================================================
// 16.21 — scale mutation
// ===========================================================================

test("16.21 [NC] classification survives rescaling from 1e-6 to 1e7", () => {
  for (const s of SCALES) {
    const b = valid(ball(2 * s, [0, 0, 0], M(s), `ball@${s}`));
    assert.equal(classify(b, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR, `scale ${s}`);
    assert.equal(classify(b, [2 * s, 0, 0]).membership, MEMBERSHIP.BOUNDARY, `scale ${s}`);
    assert.equal(classify(b, [3 * s, 0, 0]).membership, MEMBERSHIP.EXTERIOR, `scale ${s}`);
    closeVec(valid(outwardNormal(b, [2 * s, 0, 0])).normal, [1, 0, 0]);
  }
});

test("16.21 [NC] rescaling f alone does not move its zero set or the classification", () => {
  for (const k of [1e-8, 1, 1e8]) {
    const b = valid(implicitRegion({
      name: `k=${k}`, ambient: M(), interiorSide: INTERIOR_SIDE.NEGATIVE,
      f: (P) => k * (P[0] ** 2 + P[1] ** 2 + P[2] ** 2 - 4),
      gradient: (P) => [2 * k * P[0], 2 * k * P[1], 2 * k * P[2]],
    }));
    assert.equal(classify(b, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR, `k ${k}`);
    assert.equal(classify(b, [2, 0, 0]).membership, MEMBERSHIP.BOUNDARY, `k ${k}`);
    assert.equal(classify(b, [3, 0, 0]).membership, MEMBERSHIP.EXTERIOR, `k ${k}`);
  }
});

test("16.21 [NC] the shell's cavity stays exterior at every scale", () => {
  for (const s of SCALES) {
    const a = M(s);
    const sh = valid(booleanRegion(SET_OP.DIFFERENCE,
      valid(ball(2 * s, [0, 0, 0], a, "outer")), valid(ball(1 * s, [0, 0, 0], a, "inner"))));
    assert.equal(classify(sh, [0, 0, 0]).membership, MEMBERSHIP.EXTERIOR, `scale ${s}`);
    assert.equal(classify(sh, [1.5 * s, 0, 0]).membership, MEMBERSHIP.INTERIOR, `scale ${s}`);
    closeVec(valid(outwardNormal(sh, [1 * s, 0, 0])).normal, [-1, 0, 0]);
  }
});

test("16.21 the tolerance is reported as a ratio and as a length", () => {
  const c = classify(valid(ball(2, [0, 0, 0], M(1e3))), [0, 0, 0]);
  assert.equal(c.band, BOUNDARY_BAND * 1e3);
  assert.notEqual(c.band, BOUNDARY_BAND);
});

// ===========================================================================
// 16.22 — Boolean boundaries are derived, not concatenated
// ===========================================================================

test("16.22 [NC] the seam inside a union is not on the union's boundary", () => {
  // Two overlapping balls of radius 2 at ∓1. The point (1,0,0) is on ∂A —
  // |(1,0,0) − (−1,0,0)| = 2 — and strictly inside B, so it is not on ∂(A∪B).
  const A = valid(ball(2, [-1, 0, 0], M(), "A"));
  const B = valid(ball(2, [1, 0, 0], M(), "B"));
  assert.equal(classify(A, [1, 0, 0]).membership, MEMBERSHIP.BOUNDARY, "on A's own boundary");
  assert.equal(classify(B, [1, 0, 0]).membership, MEMBERSHIP.INTERIOR, "strictly inside B");

  const U = valid(booleanRegion(SET_OP.UNION, A, B));
  assert.equal(classify(U, [1, 0, 0]).membership, MEMBERSHIP.INTERIOR,
    "the seam disappeared from the union's boundary");
  assert.equal(classify(U, [3, 0, 0]).membership, MEMBERSHIP.BOUNDARY, "the outer boundary survives");
  assert.equal(classify(U, [-3, 0, 0]).membership, MEMBERSHIP.BOUNDARY);
});

test("16.22 [NC] intersection and difference agree with the sets they name", () => {
  const A = valid(ball(2, [-1, 0, 0], M(), "A"));
  const B = valid(ball(2, [1, 0, 0], M(), "B"));

  const I = valid(booleanRegion(SET_OP.INTERSECTION, A, B));
  assert.equal(classify(I, [0, 0, 0]).membership, MEMBERSHIP.INTERIOR, "in both");
  assert.equal(classify(I, [-2.5, 0, 0]).membership, MEMBERSHIP.EXTERIOR, "in A only");

  const D = valid(booleanRegion(SET_OP.DIFFERENCE, A, B));
  assert.equal(classify(D, [-2.5, 0, 0]).membership, MEMBERSHIP.INTERIOR, "in A and not B");
  assert.equal(classify(D, [0, 0, 0]).membership, MEMBERSHIP.EXTERIOR, "in both, so not in A \\ B");

  const C = valid(booleanRegion(SET_OP.COMPLEMENT, A));
  assert.equal(C.bounded, false);
  assert.equal(classify(C, [-1, 0, 0]).membership, MEMBERSHIP.EXTERIOR);
  assert.equal(classify(C, [10, 0, 0]).membership, MEMBERSHIP.INTERIOR);
});

test("16.22 regions in two frames are not combined", () => {
  const a = valid(ambientSpace({ frame: "WORLD", unit: "m" }));
  const b = valid(ambientSpace({ frame: "CAMERA", unit: "m" }));
  refused(booleanRegion(SET_OP.UNION, valid(ball(1, [0, 0, 0], a, "A")), valid(ball(1, [0, 0, 0], b, "B"))),
    REGION_REASON.FRAME_MISMATCH);
});

// ===========================================================================
// 16.23, 16.24 — single-defect specimens and guard ablation
// ===========================================================================

test("16.23 [NC] each guard has a control and a one-defect specimen", () => {
  const A = M();
  const control = { name: "control", ambient: A, interiorSide: INTERIOR_SIDE.NEGATIVE, f: (P) => P[0], gradient: () => [1, 0, 0] };
  valid(implicitRegion(control));

  refused(implicitRegion({ ...control, f: null }), REGION_REASON.MISSING_REGION_DEFINITION);
  refused(implicitRegion({ ...control, name: "  " }), REGION_REASON.MISSING_REGION_DEFINITION);
  refused(implicitRegion({ ...control, interiorSide: null }), REGION_REASON.AMBIGUOUS_INSIDE_OUTSIDE);
  refused(implicitRegion({ ...control, interiorSide: "SIDEWAYS" }), REGION_REASON.INVALID_PARAMETER);
  refused(implicitRegion({ ...control, boundaryMembership: "MAYBE" }), REGION_REASON.INVALID_PARAMETER);
  refused(implicitRegion({ ...control, regularity: "LUMPY" }), REGION_REASON.INVALID_PARAMETER);
  refused(implicitRegion({ ...control, ambient: null }), REGION_REASON.FRAME_MISMATCH);

  refused(ambientSpace({ frame: "WORLD", dimension: 2 }), REGION_REASON.DIMENSION_MISMATCH);
  refused(ambientSpace({ frame: null }), REGION_REASON.FRAME_MISMATCH);
  refused(ambientSpace({ frame: "WORLD", characteristicLength: 0 }), REGION_REASON.INVALID_PARAMETER);

  const g = { origin: [0, 0, 0], spacing: [1, 1, 1], counts: [2, 2, 2] };
  valid(occupancyRegion({ name: "m", ambient: A, grid: g, mask: new Array(8).fill(1) }));
  refused(occupancyRegion({ name: "m", ambient: A, grid: g, mask: new Array(7).fill(1) }), REGION_REASON.INVALID_PARAMETER);
  refused(occupancyRegion({ name: "m", ambient: A, grid: g, mask: null }), REGION_REASON.MISSING_REGION_DEFINITION);

  refused(booleanRegion("SMUSH", valid(ball()), valid(ball())), REGION_REASON.INVALID_PARAMETER);
  refused(booleanRegion(SET_OP.UNION, valid(ball()), null), REGION_REASON.MISSING_REGION_DEFINITION);
});

test("16.24 [ablation] each guard is the only thing standing between the pair", () => {
  // Watertightness: same vertices, same winding, one face fewer.
  const closed = tetra();
  const open = mesh(TETRA_V.map((v) => [...v]), TETRA_F.slice(0, 3).map((f) => [...f]), { id: "O" });
  assert.equal(meshRegion({ name: "x", ambient: M(), mesh: closed }).status, REGION_STATUS.REGION_VALID);
  assert.equal(meshRegion({ name: "x", ambient: M(), mesh: open }).status, REGION_STATUS.REGION_REFUSED);

  // The side declaration: same f, same ∇f, same ambient, same name.
  const args = { name: "x", ambient: M(), f: (P) => P[0], gradient: () => [1, 0, 0] };
  assert.equal(implicitRegion(args).status, REGION_STATUS.REGION_REFUSED);
  assert.equal(implicitRegion({ ...args, interiorSide: INTERIOR_SIDE.NEGATIVE }).status, REGION_STATUS.REGION_VALID);

  // The frame: same geometry on both sides.
  const w = valid(ambientSpace({ frame: "WORLD", unit: "m" }));
  const cam = valid(ambientSpace({ frame: "CAMERA", unit: "m" }));
  assert.equal(booleanRegion(SET_OP.UNION, valid(ball(1, [0, 0, 0], w, "A")), valid(ball(1, [0, 0, 0], w, "B"))).status, REGION_STATUS.REGION_VALID);
  assert.equal(booleanRegion(SET_OP.UNION, valid(ball(1, [0, 0, 0], w, "A")), valid(ball(1, [0, 0, 0], cam, "B"))).status, REGION_STATUS.REGION_REFUSED);
});

test("16.23 every refusal code is distinct and none collides with a membership state", () => {
  const codes = Object.values(REGION_REASON);
  assert.equal(codes.length, 13);
  assert.equal(new Set(codes).size, 13);
  for (const s of Object.values(MEMBERSHIP)) {
    if (s === MEMBERSHIP.UNKNOWN) continue;                  // UNKNOWN is deliberately in both vocabularies
    assert.ok(!codes.includes(s), `${s} is both a state and a refusal`);
  }
});

// ===========================================================================
// The dimensional contract, and the signed-distance representation
// ===========================================================================

test("[NC] the dimensional contract is (3, 3, 2), in three fields", () => {
  const d = dimensionalContract(valid(ball()));
  assert.deepEqual([...d.tuple], [3, 3, 2]);
  assert.equal(d.ambient_dimension, 3);
  assert.equal(d.region_intrinsic_dimension, 3);
  assert.equal(d.boundary_intrinsic_dimension, 2);
});

test("a signed-distance field stores its convention and is not the region", () => {
  const b = valid(ball(2));
  const neg = valid(signedDistanceField(b, { convention: SDF_CONVENTION.NEGATIVE_INSIDE }));
  const pos = valid(signedDistanceField(b, { convention: SDF_CONVENTION.POSITIVE_INSIDE }));
  assert.equal(neg.isTheRegion, false);
  assert.equal(neg.provenance, PROVENANCE.PCS_REPRESENTATION);
  // Hand-computed: at (1,0,0), f = 1 − 4 = −3 and ‖∇f‖ = 2, so d ≈ −1.5.
  close(neg.evaluate([1, 0, 0]), -1.5);
  close(pos.evaluate([1, 0, 0]), 1.5);
  close(neg.evaluate([2, 0, 0]), 0);
  refused(signedDistanceField(b, { convention: "INSIDE_IS_BLUE" }), REGION_REASON.INVALID_PARAMETER);
});
