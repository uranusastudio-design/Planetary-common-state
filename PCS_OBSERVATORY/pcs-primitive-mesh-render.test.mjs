/**
 * The mesh renderer: faces back to front, defects visible by colour, and
 * drawing that never changes the mesh (gate G14).
 */

import test from "node:test";
import assert from "node:assert/strict";

import { meshFamily, mesh, meshArea, eulerCharacteristic, FACE_STATUS } from "./pcs-primitive-mesh.js";
import { projectMesh, drawMesh } from "./pcs-primitive-mesh-render.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const cam = makeCamera({ theta: 0.6, phi: 0.4 });
const view = { cx: 200, cy: 200, scale: 120 };
const recorder = () => {
  const calls = {};
  const ctx = new Proxy({}, { get: (_, k) => (typeof k === "string" && /^[a-z]/.test(k) ? () => { calls[k] = (calls[k] || 0) + 1; } : undefined), set: () => true });
  return { ctx, calls };
};

test("faces are painted back to front", () => {
  const p = projectMesh(meshFamily("ICOSPHERE"), cam, view);
  for (let i = 1; i < p.faces.length; i += 1) assert.ok(p.faces[i - 1].depth >= p.faces[i].depth);
});

test("edges are separated by kind, so a defect is visible as itself", () => {
  const kinds = (m) => projectMesh(m, cam, view).edges.reduce((acc, e) => ({ ...acc, [e.kind]: (acc[e.kind] || 0) + 1 }), {});
  assert.equal(kinds(meshFamily("TETRAHEDRON")).boundary, undefined);
  assert.equal(kinds(meshFamily("TRIANGLE")).boundary, 3);
  const broken = kinds(meshFamily("BROKEN_MESH"));
  assert.equal(broken.nonManifold, 1);
  assert.ok(broken.boundary > 0);
  assert.ok(broken.clash >= 1, "a winding clash should be drawn as itself");
});

test("a degenerate triangle gets no shading and is marked; a bow-tie vertex is ringed", () => {
  const p = projectMesh(meshFamily("BROKEN_MESH"), cam, view);
  const dead = p.faces.filter((f) => f.status === FACE_STATUS.DEGENERATE_TRIANGLE);
  assert.equal(dead.length, 1);
  assert.equal(dead[0].shade, null, "a degenerate face was shaded as if it had a normal");
  assert.equal(dead[0].normalTip, null);
  assert.equal(p.marks.filter((m) => m.kind === "degenerate").length, 1);
  assert.equal(p.marks.filter((m) => m.kind === "bowTie").length, 1);
});

test("normals are drawn only when asked, and the derived ones keep their own kind", () => {
  const plain = projectMesh(meshFamily("TETRAHEDRON"), cam, view);
  assert.equal(plain.glyphs.length, 0);
  const both = projectMesh(meshFamily("TETRAHEDRON"), cam, { ...view, faceNormals: true, derivedNormals: true });
  assert.equal(both.glyphs.filter((g) => g.kind === "faceNormal").length, 4);
  assert.equal(both.glyphs.filter((g) => g.kind === "vertexNormal").length, 4);
});

test("G14 shading, light and density never change the mesh", () => {
  const m = meshFamily("ICOSPHERE", { subdivisions: 1 });
  const before = { chi: eulerCharacteristic(m).chi, area: meshArea(m).total, faces: m.faceCount };
  const a = projectMesh(m, cam, { ...view, light: [1, 0, 0] });
  const b = projectMesh(m, cam, { ...view, light: [0, 0, 1], faceNormals: true });
  const { ctx } = recorder();
  drawMesh(ctx, a); drawMesh(ctx, b, undefined, { fill: false });
  assert.deepEqual({ chi: eulerCharacteristic(m).chi, area: meshArea(m).total, faces: m.faceCount }, before);
  assert.notDeepEqual(a.faces.map((f) => f.shade), b.faces.map((f) => f.shade), "the light should change the shading");
  assert.deepEqual(a.faces.map((f) => f.index), b.faces.map((f) => f.index), "and nothing else");
});

test("drawing a mesh fills its faces and strokes its edges", () => {
  const { ctx, calls } = recorder();
  const t = meshFamily("TETRAHEDRON");
  drawMesh(ctx, projectMesh(t, cam, view));
  assert.equal(calls.fill, 4);
  assert.equal(calls.stroke, 6, "six edges");
  const empty = recorder();
  drawMesh(empty.ctx, projectMesh(t, cam, view), undefined, { fill: false });
  assert.equal(empty.calls.fill, undefined);
});

test("the projection fits the mesh to the view and leaves its coordinates alone", () => {
  const m = meshFamily("TORUS_MESH");
  const before = m.vertices.map((v) => [...v]);
  const p = projectMesh(m, cam, view);
  assert.ok(p.transform.k > 0);
  assert.deepEqual(m.vertices.map((v) => [...v]), before);
});
