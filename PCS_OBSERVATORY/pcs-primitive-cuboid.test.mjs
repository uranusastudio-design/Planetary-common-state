/**
 * Cuboid acceptance. This file is what "Cuboid PASS" means.
 *
 * Five groups: the definition is exactly |x − cx| ≤ a/2, … and nothing more;
 * the topology is 8 vertices, 12 edges, 6 faces with outward normals, and the
 * normal is refused where it is not unique; the measures and samplings hold;
 * the projection shows the right faces — checked against ray casting, not
 * against the renderer's own rule — and its silhouette is its outline; and the
 * primitive carries no meaning of its own.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CUBOID_SPEC, cuboid, implicit, signedDistance, onSurface, inside, vertices, EDGES, FACES,
  faceCenter, faceArea, facesAt, normalAt, surfacePoints, wireframe, crossSections, classify,
  volume, surfaceArea, spaceDiagonal, boundingBox,
} from "./pcs-primitive-cuboid.js";
import { projectCuboid, faceVisible, dimensionEdges } from "./pcs-primitive-cuboid-render.js";
import { eyePosition } from "./pcs-primitive-ellipsoid-render.js";
import { makeCamera, project } from "./pcs-math-renderer-3d.js";
import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

// ── definition ──────────────────────────────────────────────────────────────

test("a cuboid is a centre and three full side lengths, and validates both", () => {
  const q = cuboid({ center: [1, -2, 3], size: [2, 0.5, 4] });
  assert.deepEqual([...q.center], [1, -2, 3]);
  assert.deepEqual([...q.size], [2, 0.5, 4]);
  assert.ok(Object.isFrozen(q) && Object.isFrozen(q.size));
  for (const bad of [[0, 1, 1], [1, -1, 1], [1, 1, 0]]) {
    assert.throws(() => cuboid({ size: bad }), RangeError, `size ${bad} was accepted`);
  }
  for (const bad of [[1, 1], [1, NaN, 1], "abc", null]) {
    assert.throws(() => cuboid({ size: bad }), TypeError);
    assert.throws(() => cuboid({ center: bad }), TypeError);
  }
});

test("the side lengths are full lengths: the faces sit at ± a/2, ± b/2, ± c/2", () => {
  const q = cuboid({ size: [4, 2, 1] });
  assert.ok(onSurface(q, [2, 0, 0]) && onSurface(q, [0, 1, 0]) && onSurface(q, [0, 0, 0.5]));
  assert.ok(!onSurface(q, [4, 0, 0]), "x = a is on the surface, so a was read as a half-length");
  assert.ok(inside(q, [1.9, 0.9, 0.4]) && !inside(q, [2.1, 0, 0]));
  assert.equal(implicit(q, [0, 0, 0]), -1, "the centre is not at −1");
});

test("the signed distance is Euclidean, inside and outside, including past a corner", () => {
  const q = cuboid({ center: [1, 1, 1], size: [2, 2, 2] });
  assert.ok(close(signedDistance(q, [1, 1, 1]), -1), "the centre is not 1 from every face");
  assert.ok(close(signedDistance(q, [4, 1, 1]), 2), "a point off a face");
  assert.ok(close(signedDistance(q, [3, 3, 1]), Math.SQRT2), "a point off an edge");
  assert.ok(close(signedDistance(q, [3, 3, 3]), Math.sqrt(3)), "a point off a vertex");
  assert.ok(close(signedDistance(q, [1.5, 1, 1]), -0.5));
});

// ── topology ────────────────────────────────────────────────────────────────

test("8 vertices, 12 edges, 6 faces, and V − E + F = 2", () => {
  const q = cuboid({ center: [0.5, -1, 2], size: [3, 2, 1] });
  const v = vertices(q);
  assert.equal(v.length, 8);
  assert.equal(new Set(v.map((p) => p.join(","))).size, 8, "two vertices coincide");
  for (const p of v) assert.equal(facesAt(q, p).length, 3, `${p} is not a corner`);
  assert.equal(EDGES.length, 12);
  assert.equal(FACES.length, 6);
  assert.equal(v.length - EDGES.length + FACES.length, 2);
});

test("every edge joins vertices that differ in one coordinate, by its own side length", () => {
  const q = cuboid({ size: [3, 2, 1] });
  const v = vertices(q);
  const length = { x: 3, y: 2, z: 1 };
  for (const e of EDGES) {
    const d = sub(v[e.b], v[e.a]);
    assert.equal(d.filter((x) => Math.abs(x) > 1e-12).length, 1, `edge ${e.a}–${e.b} is not axis-parallel`);
    assert.ok(close(Math.hypot(...d), length[e.axis]), `edge along ${e.axis} has the wrong length`);
    assert.equal(facesAt(q, [(v[e.a][0] + v[e.b][0]) / 2, (v[e.a][1] + v[e.b][1]) / 2, (v[e.a][2] + v[e.b][2]) / 2]).length, 2,
      "an edge midpoint is not on exactly two faces");
  }
  assert.deepEqual(["x", "y", "z"].map((a) => EDGES.filter((e) => e.axis === a).length), [4, 4, 4]);
});

test("every face is flat, has an outward normal, and winds counter-clockwise seen from outside", () => {
  const q = cuboid({ center: [1, 2, -1], size: [3, 2, 1] });
  const v = vertices(q);
  for (const f of FACES) {
    const pts = f.vertices.map((k) => v[k]);
    const c = faceCenter(q, f);
    for (const p of pts) assert.ok(close(dot(sub(p, c), f.normal), 0), `face ${f.id} is not flat`);
    assert.ok(dot(sub(c, q.center), f.normal) > 0, `face ${f.id}'s normal points inwards`);
    const turn = cross(sub(pts[1], pts[0]), sub(pts[2], pts[1]));
    assert.ok(dot(turn, f.normal) > 0, `face ${f.id} winds clockwise seen from outside`);
  }
  assert.deepEqual(FACES.map((f) => f.id).sort(), ["+x", "+y", "+z", "−x", "−y", "−z"].sort());
});

test("the normal is the face normal inside a face, and refused on an edge, at a vertex and off the surface", () => {
  const q = cuboid({ size: [2, 2, 2] });
  assert.deepEqual([...normalAt(q, [1, 0.3, -0.2])], [1, 0, 0]);
  assert.deepEqual([...normalAt(q, [0.1, 0.4, -1])], [0, 0, -1]);
  assert.throws(() => normalAt(q, [1, 1, 0]), /edge/);
  assert.throws(() => normalAt(q, [1, 1, 1]), /vertex/);
  assert.throws(() => normalAt(q, [0, 0, 0]), /not on the surface/);
});

test("a cube is the special case a = b = c; two equal sides make a square prism", () => {
  assert.deepEqual(classify(cuboid({ size: [2, 2, 2] })), { type: "CUBE", oddAxis: null });
  assert.deepEqual(classify(cuboid({ size: [2, 2, 5] })), { type: "SQUARE_PRISM", oddAxis: "z" });
  assert.deepEqual(classify(cuboid({ size: [2, 5, 2] })), { type: "SQUARE_PRISM", oddAxis: "y" });
  assert.deepEqual(classify(cuboid({ size: [5, 2, 2] })), { type: "SQUARE_PRISM", oddAxis: "x" });
  assert.equal(classify(cuboid({ size: [3, 2, 1] })).type, "CUBOID");
  const s = 1.7, cube = cuboid({ size: [s, s, s] });
  assert.ok(close(volume(cube), s ** 3) && close(surfaceArea(cube), 6 * s * s));
});

// ── measures ────────────────────────────────────────────────────────────────

test("V = abc, S = 2(ab + bc + ca), and the faces add up to S", () => {
  const q = cuboid({ size: [3, 2, 0.5] });
  assert.ok(close(volume(q), 3));
  assert.ok(close(surfaceArea(q), 2 * (6 + 1 + 1.5)));
  assert.ok(close(FACES.reduce((s, f) => s + faceArea(q, f), 0), surfaceArea(q)));
  assert.ok(close(spaceDiagonal(q), Math.hypot(3, 2, 0.5)));
  const v = vertices(q);
  assert.ok(close(Math.hypot(...sub(v[7], v[0])), spaceDiagonal(q)), "vertex 7 is not opposite vertex 0");
});

test("the bounding box of a cuboid is the cuboid", () => {
  const bb = boundingBox(cuboid({ center: [1, 2, 3], size: [2, 1, 4] }));
  assert.deepEqual([...bb.min], [0, 1.5, 1]);
  assert.deepEqual([...bb.max], [2, 2.5, 5]);
});

// ── samplings ───────────────────────────────────────────────────────────────

test("sampled points lie on face interiors, never on an edge", () => {
  const q = cuboid({ center: [0.3, -0.2, 1], size: [2.5, 0.4, 1.1] });
  const pts = surfacePoints(q, 800);
  assert.equal(pts.length, 800);
  for (const p of pts) {
    assert.ok(onSurface(q, p, 1e-12), `${p} is off the surface`);
    assert.equal(facesAt(q, p).length, 1, `${p} is on an edge`);
  }
  assert.equal(surfacePoints(q, 1).length, 1);
  assert.throws(() => surfacePoints(q, 0), RangeError);
});

test("the sampling is even by area: each face gets its share", () => {
  const q = cuboid({ size: [3, 1, 0.4] });
  const pts = surfacePoints(q, 6000);
  const total = surfaceArea(q);
  for (const f of FACES) {
    const share = pts.filter((p) => facesAt(q, p)[0].id === f.id).length / pts.length;
    const expected = faceArea(q, f) / total;
    assert.ok(Math.abs(share - expected) < 0.01, `face ${f.id} got ${(share * 100).toFixed(1)}%, area says ${(expected * 100).toFixed(1)}%`);
  }
});

test("the sampling is deterministic and moves with the centre", () => {
  const a = surfacePoints(cuboid({ size: [1.4, 0.6, 2.2] }), 300);
  const b = surfacePoints(cuboid({ size: [1.4, 0.6, 2.2] }), 300);
  assert.deepEqual(a.map((p) => [...p]), b.map((p) => [...p]));
  const moved = surfacePoints(cuboid({ center: [5, -3, 2], size: [1.4, 0.6, 2.2] }), 300);
  for (let i = 0; i < a.length; i += 1) assert.ok(close(moved[i][0] - a[i][0], 5) && close(moved[i][2] - a[i][2], 2));
});

test("the wireframe is the twelve edges and the sections are the three rectangles", () => {
  const q = cuboid({ center: [1, 2, 3], size: [2, 1.2, 0.8] });
  const w = wireframe(q);
  assert.equal(w.length, 12);
  for (const e of w) for (const p of e.points) assert.equal(facesAt(q, p).length, 3);
  const [xy, xz, yz] = crossSections(q);
  assert.deepEqual([xy.plane, xz.plane, yz.plane], ["XY", "XZ", "YZ"]);
  assert.deepEqual([[...xy.size], [...xz.size], [...yz.size]], [[2, 1.2], [2, 0.8], [1.2, 0.8]]);
  for (const s of [xy, xz, yz]) {
    assert.equal(s.points.length, 5, "a section is not a closed four-sided loop");
    for (const p of s.points) assert.ok(onSurface(q, p, 1e-12), `${s.plane} corner is off the surface`);
  }
  for (const p of xy.points) assert.ok(close(p[2], 3));
});

// ── projection ──────────────────────────────────────────────────────────────

const view = { cx: 400, cy: 300, scale: 120 };

/** Independent visibility: the eye sees p only if the segment eye → p enters the box at p (slab method). */
function visibleByRay(q, eye, p) {
  const dir = sub(p, eye);
  let tEnter = -Infinity, tExit = Infinity;
  for (let i = 0; i < 3; i += 1) {
    const lo = q.center[i] - q.size[i] / 2, hi = q.center[i] + q.size[i] / 2;
    if (Math.abs(dir[i]) < 1e-15) { if (eye[i] < lo || eye[i] > hi) return false; continue; }
    let t0 = (lo - eye[i]) / dir[i], t1 = (hi - eye[i]) / dir[i];
    if (t0 > t1) [t0, t1] = [t1, t0];
    tEnter = Math.max(tEnter, t0);
    tExit = Math.min(tExit, t1);
  }
  return tEnter <= tExit && tEnter > 1 - 1e-9;
}

test("the renderer shows the right faces, checked by ray casting and not by its own rule", () => {
  const cams = [[0.9, 0.7], [0.3, 0.2], [2.5, -0.4], [4.1, 0.9], [5.6, 0.05]];
  const q = cuboid({ center: [0.2, 0.1, -0.3], size: [2.4, 1.2, 0.6] });
  let checked = 0;
  for (const [theta, phi] of cams) {
    const cam = makeCamera({ theta, phi, radius: 5 });
    const eye = eyePosition(cam, 800);
    const p = projectCuboid(q, cam, view);
    const shown = new Set(p.faces.filter((f) => f.visible).map((f) => f.id));
    for (const pt of surfacePoints(q, 300)) {
      const [face] = facesAt(q, pt);
      assert.equal(shown.has(face.id), visibleByRay(q, eye, pt),
        `at θ ${theta}, φ ${phi}: face ${face.id} is ${shown.has(face.id) ? "shown" : "hidden"} but the ray says otherwise`);
      checked += 1;
    }
  }
  assert.equal(checked, cams.length * 300);
});

test("a corner-on view shows three faces; a face-on view shows one", () => {
  const q = cuboid({ size: [1, 1, 1] });
  const corner = projectCuboid(q, makeCamera({ theta: 0.7, phi: 0.5, radius: 5 }), view);
  assert.equal(corner.faces.filter((f) => f.visible).length, 3);
  const kinds = (p) => ["FRONT", "SILHOUETTE", "HIDDEN"].map((k) => p.edges.filter((e) => e.kind === k).length);
  assert.deepEqual(kinds(corner), [3, 6, 3], "a corner-on cube should have 3 front, 6 silhouette and 3 hidden edges");

  const faceOn = projectCuboid(q, makeCamera({ theta: 0, phi: 0, radius: 5 }), view);
  assert.deepEqual(faceOn.faces.filter((f) => f.visible).map((f) => f.id), ["−y"], "looking along +y shows the −y face only");
  assert.deepEqual(kinds(faceOn), [0, 4, 8]);
});

test("the silhouette edges are the outline", () => {
  const q = cuboid({ center: [0.4, -0.3, 0.2], size: [1.8, 0.7, 1.1] });
  for (const [theta, phi] of [[0.7, 0.5], [2.2, -0.3], [0, 0]]) {
    const p = projectCuboid(q, makeCamera({ theta, phi, radius: 5 }), view);
    const silhouette = p.edges.filter((e) => e.kind === "SILHOUETTE");
    assert.equal(p.outline.length, silhouette.length, `θ ${theta}: hull has ${p.outline.length} corners, silhouette ${silhouette.length} edges`);
    const ends = new Set(silhouette.flatMap((e) => [e.a, e.b]));
    for (const h of p.outline) {
      const k = p.vertices.findIndex((v) => close(v.x, h.x) && close(v.y, h.y));
      assert.ok(ends.has(k), `outline corner ${k} is not on a silhouette edge`);
    }
  }
});

test("the projected edges have the side lengths the parameters give, seen face-on", () => {
  const q = cuboid({ size: [2, 0.6, 1] });
  const p = projectCuboid(q, makeCamera({ theta: 0, phi: 0, radius: 6 }), view);
  const front = p.faces.find((f) => f.visible);
  const xs = front.points.map((v) => v.x), ys = front.points.map((v) => v.y);
  const persp = 800 / (800 + front.depth);
  assert.ok(close(Math.max(...xs) - Math.min(...xs), 2 * view.scale * persp, 1e-6), "width is not a");
  assert.ok(close(Math.max(...ys) - Math.min(...ys), 1 * view.scale * persp, 1e-6), "height is not c");
});

test("dimension labels go on a visible edge along each axis", () => {
  const q = cuboid({ size: [1.6, 1, 0.6] });
  const p = projectCuboid(q, makeCamera({ theta: 0.6, phi: 0.35, radius: 4 }), view);
  const d = dimensionEdges(p);
  for (const axis of ["x", "y", "z"]) {
    assert.ok(d[axis], `no edge chosen for ${axis}`);
    assert.equal(d[axis].axis, axis);
    assert.notEqual(d[axis].kind, "HIDDEN", `the ${axis} label sits on a hidden edge`);
  }
});

test("the point cloud and the sections are only computed when asked for", () => {
  const q = cuboid({ size: [1.5, 1, 0.7] });
  const cam = makeCamera({ theta: 0.5, phi: 0.3, radius: 4 });
  const plain = projectCuboid(q, cam, view);
  assert.deepEqual([plain.cloud.length, plain.sections.length], [0, 0]);
  const full = projectCuboid(q, cam, { ...view, cloud: 200, sections: true });
  assert.equal(full.cloud.length, 200);
  assert.ok(full.cloud.some((c) => c.front) && full.cloud.some((c) => !c.front));
  assert.deepEqual(full.sections.map((s) => s.plane), ["XY", "XZ", "YZ"]);
});

test("the face rule agrees with the projection's own depth for a far camera", () => {
  // With the eye far away, a visible face is one whose centre is nearer than
  // the box centre. A check that the eye sits on the right side.
  const q = cuboid({ size: [1, 1, 1] });
  const cam = makeCamera({ theta: 1.1, phi: 0.4, radius: 4 });
  const eye = eyePosition(cam, 800);
  const c = project(q.center, cam, 0, 0, 1, 800);
  for (const f of FACES) {
    const fc = project(faceCenter(q, f), cam, 0, 0, 1, 800);
    assert.equal(faceVisible(q, f, eye), fc.depth < c.depth, `face ${f.id}`);
  }
});

// ── meaning ─────────────────────────────────────────────────────────────────

test("the cuboid represents nothing, and says what it is not", () => {
  assert.equal(CUBOID_SPEC.represents, null);
  assert.equal(CUBOID_SPEC.dimension, 3);
  assert.equal(CUBOID_SPEC.orientation, "axis-aligned");
  assert.deepEqual({ ...CUBOID_SPEC.topology }, { vertices: 8, edges: 12, faces: 6 });
  for (const w of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) assert.ok(CUBOID_SPEC.is_not.includes(w));
});

test("no artifact leaks into the cuboid modules", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet|earth|voxel|building)\b/i;
  for (const file of ["pcs-primitive-cuboid.js", "pcs-primitive-cuboid-render.js"]) {
    const text = readFileSync(path.join(here, file), "utf8")
      .replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"/g, "");
    const hit = text.split("\n").find((l) => banned.test(l));
    assert.equal(hit, undefined, `${file} mentions an artifact: ${hit}`);
  }
});

// ── registry ────────────────────────────────────────────────────────────────

test("the cuboid is entry 3, frozen with its boundary policy recorded", () => {
  const q = primitive("3D.PRIMITIVE.CUBOID");
  assert.equal(q.order, 3);
  assert.equal(q.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(q.human_visual_acceptance.by, "Alvin");
  assert.deepEqual([...q.known_boundaries], ["EDGE_NORMAL_NOT_UNIQUE", "VERTEX_NORMAL_NOT_UNIQUE", "GRAZING_FACE"]);
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.CUBOID");
  assert.deepEqual(orderViolations(), []);
});

test("every file the cuboid entry names exists", () => {
  const q = primitive("3D.PRIMITIVE.CUBOID");
  for (const key of ["module", "renderer", "acceptance", "preview"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, q[key])), `${key} ${q[key]} is missing`);
  }
});
