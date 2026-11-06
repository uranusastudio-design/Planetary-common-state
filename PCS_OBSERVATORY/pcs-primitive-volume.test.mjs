/**
 * Volume / Solid acceptance, gate by gate as in primitive-volume-design-notes.md
 * (G1–G16). Each refusal has a single-fault specimen: valid in every other
 * respect, broken in exactly one, and the exact reason must come back.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  VOLUME_SPEC, SOLID_STATUS, SOLID_REASON,
  implicitSolid, voxelSolid, voxelize, tetrahedralSolid, bRepSolid,
  volume, underlyingContinuousVolume, centroid, massProperties,
  unitDensityGeometricSecondMoment, provenanceClaims,
  boundarySelfIntersections, tetCube, interpenetratingBoundary, shellBoundary,
} from "./pcs-primitive-volume.js";
import { mesh, meshFamily, MESH_STATUS, watertightness, manifoldness, orientationReport } from "./pcs-primitive-mesh.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const tet = () => meshFamily("TETRAHEDRON");
const rewound = (m, fn) => mesh(m.vertices.map((v) => [...v]), m.faces.map((f, i) => fn(f, i)));

test("G1 + G2 four representations, each named, and dimensions 3 in 3", () => {
  assert.deepEqual([...VOLUME_SPEC.representations], ["IMPLICIT_SOLID", "VOXEL_SOLID", "TETRAHEDRAL_SOLID", "B_REP_SOLID"]);
  assert.equal(VOLUME_SPEC.dimensions.intrinsic, 3);
  assert.equal(VOLUME_SPEC.dimensions.ambient, 3);
  assert.equal(VOLUME_SPEC.represents, null);
  for (const w of ["Surface", "Mesh", "Mass", "Material"]) assert.ok(VOLUME_SPEC.is_not.includes(w), w);
  const kinds = [implicitSolid("BALL"), voxelize(implicitSolid("BALL"), { counts: [8, 8, 8] }), tetCube(), bRepSolid(tet())];
  assert.deepEqual(kinds.map((s) => s.representation), [...VOLUME_SPEC.representations]);
  assert.deepEqual(kinds.map((s) => volume(s).quantity), [
    SOLID_STATUS.EXACT_ANALYTIC_VOLUME, SOLID_STATUS.VOXEL_SOLID_VOLUME, SOLID_STATUS.CELL_SUM_VOLUME, SOLID_STATUS.BOUNDARY_INTEGRAL_VOLUME,
  ], "each representation's volume must be named by how it was obtained");
});

test("G3 F ≤ 0 is the solid; F = 0 is entry 8's surface", () => {
  const ball = implicitSolid("BALL", { radius: 2 });
  assert.equal(ball.contains([0, 0, 0]), true, "the centre is in the solid but not on the surface");
  assert.equal(ball.contains([0, 0, 2]), true, "the boundary belongs to the closed region");
  assert.equal(ball.contains([0, 0, 2.001]), false);
  assert.equal("r" in ball, false, "a solid was given a surface parameterisation");
});

test("G4 analytic volumes against independent formulas", () => {
  assert.ok(close(volume(implicitSolid("BALL", { radius: 2 })).value, (4 / 3) * Math.PI * 8));
  assert.ok(close(volume(implicitSolid("CUBOID", { halfSizes: [1, 2, 3] })).value, 48));
  assert.ok(close(volume(implicitSolid("SHELL", { radius: 1, innerRadius: 0.5 })).value, (4 / 3) * Math.PI * (1 - 0.125)));
  assert.ok(close(volume(tetCube({ size: 2 })).value, 8), "six tetrahedra should fill the cube exactly");
  assert.ok(close(volume(bRepSolid(tet())).value, 8 / (9 * Math.sqrt(3))));
});

test("G5 + G6 geometric centroid is not a centre of mass, and without density there is no mass", () => {
  const ball = implicitSolid("BALL", { center: [1, 2, 3], radius: 1 });
  const c = centroid(ball);
  assert.equal(c.quantity, "GEOMETRIC_CENTROID");
  assert.deepEqual([...c.value], [1, 2, 3]);
  assert.match(c.note, /not a centre of mass/);
  const bare = massProperties(ball);
  assert.equal(bare.density, SOLID_STATUS.NOT_PROVIDED);
  assert.equal(bare.mass, SOLID_STATUS.NOT_DEFINED);
  assert.equal(bare.physical_inertia, SOLID_STATUS.NOT_DEFINED);
  assert.equal(bare.reason, SOLID_REASON.DENSITY_NOT_PROVIDED);
  const stated = massProperties(ball, 2);
  assert.ok(close(stated.mass, 2 * (4 / 3) * Math.PI));
  assert.equal(stated.physical_inertia, SOLID_STATUS.NOT_DEFINED, "v1.0 must not emit a physical inertia tensor");
  const moment = unitDensityGeometricSecondMoment(voxelize(ball, { counts: [12, 12, 12] }));
  assert.equal(moment.density, 1);
  assert.match(moment.note, /never a physical inertia/);
  assert.equal(moment.value.length, 3);
});

test("G7 a B-rep needs a closed, manifold, non-degenerate, consistently wound boundary — one fault each", () => {
  const good = tet();
  assert.equal(bRepSolid(good).status, SOLID_STATUS.SOLID_VALID);
  // Open: drop one face, everything else untouched.
  const open = mesh(good.vertices.map((v) => [...v]), good.faces.slice(1).map((f) => [...f]));
  assert.equal(bRepSolid(open).reason, SOLID_REASON.NON_CLOSED_BOUNDARY);
  // Inconsistent winding: flip exactly one face.
  const flipped = rewound(good, (f, i) => (i === 2 ? [f[0], f[2], f[1]] : [...f]));
  assert.equal(bRepSolid(flipped).reason, SOLID_REASON.ORIENTATION_INCONSISTENT);
  // Degenerate face only: closed, manifold and wound consistently.
  const flat = mesh([[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, 0]], [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]);
  assert.equal(manifoldness(flat).status, MESH_STATUS.MANIFOLD);
  assert.equal(orientationReport(flat).status, MESH_STATUS.ORIENTATION_CONSISTENT);
  assert.equal(bRepSolid(flat).reason, SOLID_REASON.DEGENERATE_BOUNDARY);
  // Non-manifold only.
  assert.equal(bRepSolid(meshFamily("BROKEN_MESH")).status, SOLID_STATUS.SOLID_REFUSED);
  assert.throws(() => bRepSolid({ kind: "SOLID" }), TypeError);
});

test("G8 a self-intersecting boundary is refused, and that check is what catches it", () => {
  const b = interpenetratingBoundary();
  // Valid in every other respect: this is the single fault.
  assert.equal(watertightness(b).status, MESH_STATUS.WATERTIGHT);
  assert.equal(manifoldness(b).status, MESH_STATUS.MANIFOLD);
  assert.equal(orientationReport(b).status, MESH_STATUS.ORIENTATION_CONSISTENT);
  assert.ok(boundarySelfIntersections(b).length > 0);
  const s = bRepSolid(b);
  assert.equal(s.status, SOLID_STATUS.SOLID_REFUSED);
  assert.equal(s.reason, SOLID_REASON.SELF_INTERSECTING_BOUNDARY);
  assert.match(s.detail, /inside and outside are not defined/);
  assert.equal(bRepSolid(b, { checkSelfIntersection: false }).status, SOLID_STATUS.SOLID_VALID, "without the check it would have passed — so the check is doing the work");
  // And a boundary that merely touches is not an intersection.
  assert.equal(boundarySelfIntersections(tet()).length, 0);
  assert.equal(boundarySelfIntersections(meshFamily("TORUS_MESH")).length, 0);
});

test("G9 a negative signed volume is an orientation failure, never abs(volume)", () => {
  const inside = rewound(tet(), ([a, b, c]) => [a, c, b]);
  const s = bRepSolid(inside);
  assert.equal(s.status, SOLID_STATUS.SOLID_REFUSED);
  assert.equal(s.reason, SOLID_REASON.BOUNDARY_ORIENTATION_REVERSED);
  assert.ok(s.signed < 0);
  assert.match(s.detail, /not a negative volume/);
  assert.equal(volume(s).value, null, "a refused solid has no volume at all");
  assert.equal(volume(s).quantity, SOLID_STATUS.NOT_DEFINED);
});

test("G10 + G11 a voxel volume is exactly the voxel solid's, and never the continuous one", () => {
  const ball = implicitSolid("BALL", { radius: 1 });
  const coarse = voxelize(ball, { counts: [8, 8, 8] }), fine = voxelize(ball, { counts: [40, 40, 40] });
  for (const v of [coarse, fine]) {
    const q = volume(v);
    assert.equal(q.quantity, SOLID_STATUS.VOXEL_SOLID_VOLUME);
    assert.equal(q.of, "this voxel solid, exactly");
    assert.ok(close(q.value, v.cells.length * v.grid.cellVolume));
    assert.ok(q.resolution && q.cellVolume > 0, "the resolution must travel with the number");
    assert.equal(underlyingContinuousVolume(v).quantity, SOLID_STATUS.UNDERLYING_CONTINUOUS_VOLUME_UNKNOWN);
    assert.equal(underlyingContinuousVolume(v).value, null);
  }
  // Denser is closer, and still not the same quantity.
  const err = (v) => Math.abs(volume(v).value - ball.analyticVolume);
  assert.ok(err(fine) < err(coarse));
  const stated = underlyingContinuousVolume(fine, ball);
  assert.equal(stated.quantity, "UNDERLYING_CONTINUOUS_VOLUME");
  assert.ok(close(stated.value, ball.analyticVolume));
  assert.match(stated.note, /stated by the source, not measured/);
  assert.throws(() => underlyingContinuousVolume(ball), TypeError);
  const empty = voxelSolid({ counts: [4, 4, 4], occupied: () => false });
  assert.equal(empty.reason, SOLID_REASON.EMPTY_SOLID);
});

test("G12 + G13 tetrahedral cells: zero volume and overlap are each refused", () => {
  const V = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0.2, 0.2, 0.2]];
  assert.equal(tetrahedralSolid(V, [[0, 1, 2, 3]]).status, SOLID_STATUS.SOLID_VALID);
  const flat = tetrahedralSolid([[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]], [[0, 1, 2, 3]]);
  assert.equal(flat.reason, SOLID_REASON.ZERO_VOLUME_CELL);
  // The same cell twice: each is fine on its own, and summing them double counts.
  const twice = tetrahedralSolid(V, [[0, 1, 2, 3], [0, 1, 2, 3]]);
  assert.equal(twice.reason, SOLID_REASON.OVERLAPPING_CELLS);
  // A cell nested inside another.
  const nested = tetrahedralSolid([...V, [0.1, 0.1, 0.1], [0.3, 0.05, 0.05], [0.05, 0.3, 0.05], [0.05, 0.05, 0.3]], [[0, 1, 2, 3], [5, 6, 7, 8]]);
  assert.equal(nested.reason, SOLID_REASON.OVERLAPPING_CELLS);
  assert.equal(tetrahedralSolid(V, [[0, 1, 2, 2]]).reason, SOLID_REASON.REPEATED_CELL_VERTEX);
  assert.throws(() => tetrahedralSolid(V, [[0, 1, 2, 9]]), RangeError);
  // Detection is never dressed up as a proof.
  const cube = tetCube();
  assert.equal(cube.overlapCheck, SOLID_STATUS.NO_OVERLAP_DETECTED);
  assert.match(cube.overlapCheckNote, /not a proof/);
});

test("G14 cavities, handles and several components are legal solids", () => {
  const shell = bRepSolid(shellBoundary(meshFamily("ICOSPHERE", { subdivisions: 1, radius: 1 }), meshFamily("ICOSPHERE", { subdivisions: 1, radius: 0.5 })));
  assert.equal(shell.status, SOLID_STATUS.SOLID_VALID, "a hollow solid is not invalid");
  assert.equal(shell.topology.cavities, 1);
  assert.equal(shell.topology.connected_components, 1);
  assert.equal(shell.topology.boundary_components, 2);
  const outer = volume(bRepSolid(meshFamily("ICOSPHERE", { subdivisions: 1, radius: 1 }))).value;
  const inner = volume(bRepSolid(meshFamily("ICOSPHERE", { subdivisions: 1, radius: 0.5 }))).value;
  assert.ok(close(volume(shell).value, outer - inner), "the cavity must be subtracted, not filled");
  const torus = bRepSolid(meshFamily("TORUS_MESH"));
  assert.equal(torus.status, SOLID_STATUS.SOLID_VALID, "a solid with a handle is not invalid");
  assert.equal(torus.topology.cavities, 0);
  // Two separate balls, far apart: one solid, two components.
  const a = meshFamily("ICOSPHERE", { subdivisions: 0, radius: 0.5 });
  const shifted = mesh(a.vertices.map((v) => [v[0] + 5, v[1], v[2]]), a.faces.map((f) => [...f]));
  const pair = mesh([...a.vertices.map((v) => [...v]), ...shifted.vertices.map((v) => [...v])],
    [...a.faces.map((f) => [...f]), ...shifted.faces.map((f) => f.map((i) => i + a.vertexCount))]);
  const two = bRepSolid(pair);
  assert.equal(two.status, SOLID_STATUS.SOLID_VALID);
  assert.equal(two.topology.connected_components, 2);
  assert.equal(two.topology.cavities, 0);
});

test("G15 classification and volume behave across scales 1e-6 … 1e7", () => {
  for (const k of [1e-6, 1e-3, 1, 1e3, 1e7]) {
    const ball = implicitSolid("BALL", { radius: k });
    assert.ok(close(volume(ball).value / k ** 3, (4 / 3) * Math.PI));
    const t = tet();
    const scaled = mesh(t.vertices.map((v) => v.map((x) => x * k)), t.faces.map((f) => [...f]));
    const s = bRepSolid(scaled);
    assert.equal(s.status, SOLID_STATUS.SOLID_VALID, `tetrahedron at scale ${k}`);
    assert.ok(close(volume(s).value / k ** 3, 8 / (9 * Math.sqrt(3))), `volume at scale ${k}`);
    const reversed = bRepSolid(rewound(scaled, ([a, b, c]) => [a, c, b]));
    assert.equal(reversed.reason, SOLID_REASON.BOUNDARY_ORIENTATION_REVERSED, `reversal at scale ${k}`);
    const flatCell = tetrahedralSolid([[0, 0, 0], [k, 0, 0], [2 * k, 0, 0], [0, k, 0]], [[0, 1, 2, 3]]);
    assert.equal(flatCell.reason, SOLID_REASON.ZERO_VOLUME_CELL, `flat cell at scale ${k}`);
    // A small but perfectly good cell stays valid: smallness is not degeneracy.
    const small = tetrahedralSolid(t.vertices.map((v) => v.map((x) => x * k)), [[0, 1, 2, 3]]);
    assert.equal(small.status, SOLID_STATUS.SOLID_VALID, `a valid cell was called degenerate at scale ${k}`);
    assert.ok(close(small.totalVolume / k ** 3, 8 / (9 * Math.sqrt(3))), `cell volume at scale ${k}`);
  }
});

test("G16 nothing about material or shape is inferred from the geometry", () => {
  const ball = voxelize(implicitSolid("BALL", { radius: 1 }), { counts: [24, 24, 24] });
  const blind = provenanceClaims(ball);
  assert.equal(blind.underlying_shape, "UNKNOWN_UNDERLYING_SHAPE");
  assert.equal(blind.material, SOLID_STATUS.NOT_PROVIDED);
  assert.equal(blind.density, SOLID_STATUS.NOT_PROVIDED);
  assert.match(blind.note, /appearance is not evidence/);
  const stated = provenanceClaims(ball, { source_shape: "BALL(R=1)", material: "ice", density: 917 });
  assert.equal(stated.underlying_shape, "BALL(R=1)");
  assert.equal(stated.material, "ice");
  assert.equal(stated.density, 917);
});

import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

test("the solid is entry 10, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.VOLUME");
  assert.equal(k.order, 10);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("SOLID_IS_NOT_ITS_BOUNDARY"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.VOLUME");
  assert.deepEqual(orderViolations(), []);
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), key);
});
