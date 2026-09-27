/**
 * Mesh acceptance, gate by gate as in primitive-mesh-design-notes.md (G1–G17).
 * The line under test throughout: a mesh is not a surface.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  MESH_SPEC, FACE_STATUS, MESH_STATUS, MESH_THRESHOLDS,
  mesh, meshFamily, faceGeometry, meshArea, vertexNormals, edgeReport,
  orientationReport, vertexLinks, manifoldness, watertightness, signedVolume,
  eulerCharacteristic, smoothQuantities, underlyingSurface,
} from "./pcs-primitive-mesh.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const scaleBy = (m, k) => mesh(m.vertices.map((v) => v.map((x) => x * k)), m.faces.map((f) => [...f]));

test("G1 a face may not index a vertex that does not exist", () => {
  assert.throws(() => mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 3]]), /does not exist/);
  assert.throws(() => mesh([[0, 0, 0]], []), /at least one face/);
  assert.throws(() => mesh([[0, 0, 0], [1, 0, 0], [0, 1, "x"]], [[0, 1, 2]]), TypeError);
});

test("G2 a face names three distinct vertices", () => {
  assert.throws(() => mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 1]]), /repeats a vertex/);
  assert.throws(() => mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1]]), TypeError);
});

test("G3 + G4 a zero-area triangle is classified and given no normal", () => {
  const collinear = mesh([[0, 0, 0], [1, 0, 0], [2, 0, 0], [0, 1, 0]], [[0, 1, 2], [0, 1, 3]]);
  const flat = faceGeometry(collinear, 0);
  assert.equal(flat.status, FACE_STATUS.DEGENERATE_TRIANGLE);
  assert.equal(flat.normal, null, "a degenerate triangle was given a normal");
  assert.equal(flat.area, 0);
  assert.equal(faceGeometry(collinear, 1).status, FACE_STATUS.VALID);
  const broken = meshFamily("BROKEN_MESH"), a = meshArea(broken);
  assert.equal(a.degenerate.length, 1);
  assert.equal(a.nearDegenerate.length, 1, "the sliver should be near-degenerate, not valid");
});

test("G5 vertex normals are labelled as a derived rendering quantity", () => {
  const vn = vertexNormals(meshFamily("ICOSPHERE"));
  assert.equal(vn.label, MESH_STATUS.DERIVED_RENDER_NORMAL);
  assert.match(vn.note, /not a smooth surface normal/);
  const ico = meshFamily("ICOSPHERE", { radius: 2 });
  vertexNormals(ico).normals.forEach((n, i) => {
    if (!n) return;
    const r = ico.vertices[i], len = Math.hypot(...r);
    assert.ok(n.every((x, k) => Math.abs(x - r[k] / len) < 0.05), "a sphere's derived normals should point outward");
  });
});

test("G6 flipping a winding flips the face normal", () => {
  const up = mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 1, 2]]);
  const down = mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[0, 2, 1]]);
  const a = faceGeometry(up, 0).normal, b = faceGeometry(down, 0).normal;
  assert.deepEqual([...a], [0, 0, 1]);
  assert.ok(b.every((x, k) => close(x, -a[k])));
  assert.equal(faceGeometry(up, 0).area, faceGeometry(down, 0).area, "area must not depend on winding");
});

test("G7 inconsistent winding between neighbours is caught", () => {
  const good = meshFamily("TETRAHEDRON");
  assert.equal(orientationReport(good).status, MESH_STATUS.ORIENTATION_CONSISTENT);
  const flipped = mesh(good.vertices.map((v) => [...v]), good.faces.map((f, i) => (i === 2 ? [f[0], f[2], f[1]] : [...f])));
  const r = orientationReport(flipped);
  assert.equal(r.status, MESH_STATUS.ORIENTATION_INCONSISTENT, "a flipped triangle went unnoticed");
  assert.ok(r.clashes.length >= 2);
  assert.equal(orientationReport(meshFamily("BROKEN_MESH")).status, MESH_STATUS.ORIENTATION_INCONSISTENT);
});

test("G8 boundary edges are found", () => {
  const e = edgeReport(meshFamily("TRIANGLE"));
  assert.equal(e.boundary.length, 3);
  assert.equal(e.interior.length, 0);
  assert.equal(edgeReport(meshFamily("PLANE_GRID", { n: 3 })).boundary.length, 12);
  assert.equal(edgeReport(meshFamily("TETRAHEDRON")).boundary.length, 0);
  assert.equal(edgeReport(meshFamily("TORUS_MESH")).boundary.length, 0);
});

test("G9 an edge with three faces is non-manifold", () => {
  const fan = mesh([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1]], [[0, 1, 2], [0, 3, 1], [0, 1, 4]]);
  const e = edgeReport(fan);
  assert.equal(e.nonManifold.length, 1);
  assert.deepEqual([...e.nonManifold[0].edge], [0, 1]);
  assert.equal(manifoldness(fan).status, MESH_STATUS.NON_MANIFOLD);
  assert.equal(manifoldness(meshFamily("BROKEN_MESH")).nonManifoldEdges, 1);
});

test("G10 a bow-tie vertex is caught by the vertex link, which edge counts miss", () => {
  // Two triangles meeting at one vertex only: every edge has one face.
  const bow = mesh([[0, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 0, 0], [-1, -1, 0]], [[0, 1, 2], [0, 3, 4]]);
  assert.equal(edgeReport(bow).nonManifold.length, 0, "edge counting alone cannot see a bow-tie");
  assert.deepEqual([...vertexLinks(bow).bowTie], [0]);
  const man = manifoldness(bow);
  assert.equal(man.status, MESH_STATUS.NON_MANIFOLD);
  assert.equal(man.edgesOnly, MESH_STATUS.NO_NONMANIFOLD_EDGE_DETECTED, "the weaker edge-only answer must stay separate and weaker");
  assert.match(man.reasons.join(" "), /bow-tie/);
  assert.deepEqual([...manifoldness(meshFamily("BROKEN_MESH")).bowTieVertices], [1]);
});

test("G11 watertight is never judged by 'it looks closed'", () => {
  for (const f of ["TETRAHEDRON", "ICOSPHERE", "TORUS_MESH"]) assert.equal(watertightness(meshFamily(f)).status, MESH_STATUS.WATERTIGHT, f);
  for (const f of ["TRIANGLE", "PLANE_GRID", "BROKEN_MESH"]) assert.equal(watertightness(meshFamily(f)).status, MESH_STATUS.NOT_WATERTIGHT, f);
  // Closed by edge count, but non-manifold and wrongly wound: still not watertight.
  const t = meshFamily("TETRAHEDRON");
  const wrong = mesh(t.vertices.map((v) => [...v]), t.faces.map((f, i) => (i === 0 ? [f[0], f[2], f[1]] : [...f])));
  assert.equal(edgeReport(wrong).boundary.length, 0, "this specimen is closed by edge count");
  const w = watertightness(wrong);
  assert.equal(w.status, MESH_STATUS.NOT_WATERTIGHT);
  assert.match(w.reasons.join(" "), /winding/);
  // Closed, manifold and consistently wound, but one face is flat: not watertight either.
  const flat = mesh([[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 0, 0]], [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]]);
  assert.equal(edgeReport(flat).boundary.length, 0);
  assert.equal(manifoldness(flat).status, MESH_STATUS.MANIFOLD);
  assert.equal(orientationReport(flat).status, MESH_STATUS.ORIENTATION_CONSISTENT);
  assert.equal(meshArea(flat).degenerate.length, 1);
  const wf = watertightness(flat);
  assert.equal(wf.status, MESH_STATUS.NOT_WATERTIGHT, "a degenerate face in the closure was ignored");
  assert.match(wf.reasons.join(" "), /degenerate/);
  assert.equal(signedVolume(flat).status, MESH_STATUS.VOLUME_UNDEFINED);
});

test("G12 volume only for an oriented watertight manifold mesh, and it flips with the winding", () => {
  const t = meshFamily("TETRAHEDRON");
  const v = signedVolume(t);
  assert.ok(close(v.signed, 8 / (9 * Math.sqrt(3))), `tetrahedron volume ${v.signed}`);
  assert.equal(v.enclosed, Math.abs(v.signed));
  const inside = mesh(t.vertices.map((x) => [...x]), t.faces.map(([a, b, c]) => [a, c, b]));
  assert.ok(close(signedVolume(inside).signed, -v.signed), "reversing every winding must negate the signed volume");
  for (const f of ["TRIANGLE", "PLANE_GRID", "BROKEN_MESH"]) {
    const r = signedVolume(meshFamily(f));
    assert.equal(r.status, MESH_STATUS.VOLUME_UNDEFINED, f);
    assert.equal(r.signed, null);
    assert.ok(r.reasons.length, "a refusal must say why");
  }
  // An icosphere's volume rises towards the sphere's as it is subdivided, and stays below it.
  const volumes = [0, 1, 2].map((s) => signedVolume(meshFamily("ICOSPHERE", { subdivisions: s })).signed);
  const ball = (4 / 3) * Math.PI;
  assert.ok(volumes[0] < volumes[1] && volumes[1] < volumes[2] && volumes[2] < ball, volumes.join(", "));
});

test("G13 χ = V − E + F from the unique counts", () => {
  assert.equal(eulerCharacteristic(meshFamily("TETRAHEDRON")).chi, 2);
  assert.equal(eulerCharacteristic(meshFamily("ICOSPHERE", { subdivisions: 2 })).chi, 2);
  assert.equal(eulerCharacteristic(meshFamily("TORUS_MESH")).chi, 0);
  assert.equal(eulerCharacteristic(meshFamily("TRIANGLE")).chi, 1);
  assert.equal(eulerCharacteristic(meshFamily("PLANE_GRID")).chi, 1);
  const e = eulerCharacteristic(meshFamily("TORUS_MESH"));
  assert.equal(e.V - e.E + e.F, e.chi);
  assert.match(e.note, /genus is not inferred/);
  assert.equal("genus" in e, false, "genus was inferred from χ");
});

test("G14 subdividing for the screen makes a different mesh, and leaves the first alone", () => {
  const coarse = meshFamily("ICOSPHERE", { subdivisions: 1 });
  const before = { ...eulerCharacteristic(coarse), area: meshArea(coarse).total };
  const fine = meshFamily("ICOSPHERE", { subdivisions: 2 });
  assert.ok(fine.faceCount > coarse.faceCount);
  assert.deepEqual({ ...eulerCharacteristic(coarse), area: meshArea(coarse).total }, before);
  assert.ok(meshArea(fine).total > before.area, "a denser tessellation of a sphere has more area, and is still mesh area");
  assert.equal(meshArea(fine).quantity, "MESH_AREA");
});

test("G15 the smooth quantities of entry 8 are refused by name, at any density", () => {
  const q = smoothQuantities();
  assert.equal(q.smooth_K, MESH_STATUS.NOT_DEFINED_FROM_MESH);
  assert.equal(q.smooth_H, MESH_STATUS.NOT_DEFINED_FROM_MESH);
  assert.equal(q.firstFundamentalForm, MESH_STATUS.NOT_AVAILABLE);
  assert.equal(q.secondFundamentalForm, MESH_STATUS.NOT_AVAILABLE);
  for (const s of [0, 1, 2]) {
    const m = meshFamily("ICOSPHERE", { subdivisions: s });
    for (const bad of ["K", "H", "firstFundamentalForm", "secondFundamentalForm", "curvature"]) assert.equal(bad in m, false, `a mesh carried ${bad}`);
    assert.deepEqual(smoothQuantities(m), q, "density must not change the refusal");
  }
});

test("G16 the underlying surface is never guessed from appearance", () => {
  const ball = meshFamily("ICOSPHERE", { subdivisions: 2, radius: 3 });
  const guess = underlyingSurface(ball);
  assert.equal(guess.status, MESH_STATUS.UNKNOWN_UNDERLYING_SURFACE);
  assert.equal(guess.surface, null);
  const stated = underlyingSurface(ball, { source_surface: "SPHERE(R=3)" });
  assert.equal(stated.status, MESH_STATUS.APPROXIMATES_KNOWN_SURFACE);
  assert.equal(stated.surface, "SPHERE(R=3)");
  assert.match(stated.note, /not proof/);
  assert.ok(MESH_SPEC.is_not.includes("Surface"));
  assert.equal(MESH_SPEC.represents, null);
});

test("G17 degeneracy classification is the same at every scale", () => {
  const broken = meshFamily("BROKEN_MESH");
  const reference = meshArea(broken);
  for (const k of [1e-6, 1e-3, 1, 1e3, 1e7]) {
    const scaled = scaleBy(broken, k), a = meshArea(scaled);
    assert.deepEqual([...a.degenerate], [...reference.degenerate], `degenerate set changed at scale ${k}`);
    assert.deepEqual([...a.nearDegenerate], [...reference.nearDegenerate], `near-degenerate set changed at scale ${k}`);
    assert.equal(manifoldness(scaled).status, MESH_STATUS.NON_MANIFOLD);
    assert.ok(close(a.total / (k * k), reference.total), "area should scale as k²");
  }
});

test("the mesh's dimensions claim a representation, not that the input is a manifold", () => {
  assert.equal(MESH_SPEC.dimensions.intrinsic, 2);
  assert.equal(MESH_SPEC.dimensions.ambient, 3);
  assert.match(MESH_SPEC.dimensions.note, /does not claim/);
  assert.deepEqual([...MESH_SPEC.families], ["TRIANGLE", "PLANE_GRID", "TETRAHEDRON", "ICOSPHERE", "TORUS_MESH", "BROKEN_MESH"]);
});

import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

test("the mesh is entry 9, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.MESH");
  assert.equal(k.order, 9);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("MESH_IS_NOT_SURFACE"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.MESH");
  assert.deepEqual(orderViolations(), []);
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), key);
});
