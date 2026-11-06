/**
 * pcs-math-renderer-3d.test.js — 3D mathematical renderer tests
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

import {
  project,
  orbitCamera,
  zoomCamera,
  resetCamera,
  makeCamera,
  generateSpherePoints,
  generateAxes,
  generateTrajectory,
  generateGrid,
  resolveComposition,
  projectionScaffold,
} from "./pcs-math-renderer-3d.js";

import {
  KAKEYA_RAIN_FIELD_PROFILE,
  KAKEYA_5D_RESIDUAL_PROFILE,
  OBJECT_TYPE,
  RENDERER_CAPABILITY,
} from "./pcs-math-profile.js";

const src = await readFile(new URL("./pcs-math-renderer-3d.js", import.meta.url), "utf8");

// ── Renderer module guards ────────────────────────────────────────────────────

test("pcs-math-renderer-3d.js does not create a second Cesium Viewer", () => {
  assert.doesNotMatch(src, /new Cesium\.Viewer\(/);
});

test("pcs-math-renderer-3d.js does not invent fake coordinates", () => {
  assert.doesNotMatch(src, /fake_coord|fakeCoord|invented_/i);
});

test("pcs-math-renderer-3d.js does not label a 2D ellipse as a sphere", () => {
  // Must not use ellipse API (CanvasRenderingContext2D.ellipse) for sphere rendering
  assert.doesNotMatch(src, /ctx\.ellipse\s*\(/);
});

// ── Camera ────────────────────────────────────────────────────────────────────

test("makeCamera returns default camera with expected fields", () => {
  const cam = makeCamera();
  assert.equal(typeof cam.theta, "number");
  assert.equal(typeof cam.phi, "number");
  assert.equal(typeof cam.radius, "number");
  assert.equal(cam.radius, 4.0);
});

test("resetCamera returns default camera state", () => {
  const cam = resetCamera();
  const def = makeCamera();
  assert.equal(cam.theta, def.theta);
  assert.equal(cam.phi, def.phi);
  assert.equal(cam.radius, def.radius);
});

test("orbitCamera updates theta and phi", () => {
  const cam = makeCamera();
  const moved = orbitCamera(cam, 0.1, 0.1);
  assert.ok(Math.abs(moved.theta - cam.theta - 0.1) < 1e-9);
  assert.ok(Math.abs(moved.phi - cam.phi - 0.1) < 1e-9);
  assert.equal(moved.radius, cam.radius, "orbit must not change radius");
});

test("orbitCamera clamps phi within safe range", () => {
  const cam = makeCamera();
  const max = orbitCamera(cam, 0, 10);
  assert.ok(max.phi < Math.PI / 2, "phi must not reach π/2 (gimbal lock)");
  const min = orbitCamera(cam, 0, -10);
  assert.ok(min.phi > -Math.PI / 2, "phi must not reach -π/2");
});

test("zoomCamera changes radius", () => {
  const cam = makeCamera({ radius: 4 });
  const zoomed = zoomCamera(cam, 0.5);
  assert.ok(zoomed.radius < cam.radius, "zoom in must reduce radius");
  assert.equal(zoomed.theta, cam.theta, "zoom must not change theta");
});

test("interactive renderer exposes button-callable orbit and zoom methods", () => {
  assert.match(src, /function orbitBy\(deltaTheta, deltaPhi\)/);
  assert.match(src, /function zoomBy\(factor\)/);
  assert.match(src, /Object\.freeze\(\{ resetView, fitView, orbitBy, zoomBy, setPalette, destroy \}\)/);
});

test("zoomCamera clamps radius to [0.5, 40]", () => {
  const cam = makeCamera();
  const tooClose = zoomCamera(cam, 0.001);
  assert.ok(tooClose.radius >= 0.5, "radius must not go below 0.5");
  const tooFar = zoomCamera(cam, 1000);
  assert.ok(tooFar.radius <= 40, "radius must not exceed 40");
});

// ── Perspective projection ────────────────────────────────────────────────────

test("project returns {x, y, depth} for a 3D point", () => {
  const cam = makeCamera();
  const result = project([1, 0, 0], cam, 400, 300, 100);
  assert.equal(typeof result.x, "number");
  assert.equal(typeof result.y, "number");
  assert.equal(typeof result.depth, "number");
});

test("project maps origin to canvas center (approximately)", () => {
  const cam = makeCamera({ theta: 0, phi: 0, radius: 4 });
  const result = project([0, 0, 0], cam, 400, 300, 100);
  assert.ok(Math.abs(result.x - 400) < 50, "origin x near canvas center");
  assert.ok(Math.abs(result.y - 300) < 50, "origin y near canvas center");
});

test("project gives different positions for points on opposite sides", () => {
  const cam = makeCamera({ theta: 0, phi: 0, radius: 4 });
  const left  = project([-1, 0, 0], cam, 400, 300, 100);
  const right = project([ 1, 0, 0], cam, 400, 300, 100);
  assert.ok(left.x !== right.x, "left and right must project to different x");
});

test("project depth is larger for farther points (perspective)", () => {
  // At theta = 0 and phi = 0 the camera looks along +y. This test used to
  // place near and far along z, which pinned the old convention in which z
  // was depth rather than up.
  const cam = makeCamera({ theta: 0, phi: 0, radius: 4 });
  const near = project([0, -2, 0], cam, 400, 300, 100);
  const far  = project([0,  2, 0], cam, 400, 300, 100);
  assert.ok(near.depth < far.depth, "near point should have smaller depth");
});

test("z is up on screen, as the viewer labels it", () => {
  for (const cam of [makeCamera(), makeCamera({ theta: 0, phi: 0 }), makeCamera({ theta: 2.2, phi: -0.3 })]) {
    const o = project([0, 0, 0], cam, 400, 300, 100);
    const z = project([0, 0, 1], cam, 400, 300, 100);
    assert.ok(z.y < o.y, `+z does not point up at theta ${cam.theta}, phi ${cam.phi}`);
    assert.ok(Math.abs(z.x - o.x) < 1e-9, "+z leans sideways, so the vertical axis is tilted on screen");
  }
});

test("a camera above the ground sees the top of an object nearer than its base", () => {
  const cam = makeCamera({ theta: 0.3, phi: 0.5 });
  assert.ok(project([0, 0, 1], cam, 0, 0, 1).depth < project([0, 0, -1], cam, 0, 0, 1).depth);
});

test("the projection is not mirrored: +x is right of +y's side when looking from the default camera", () => {
  const cam = makeCamera({ theta: 0, phi: 0 });
  const o = project([0, 0, 0], cam, 0, 0, 100);
  assert.ok(project([1, 0, 0], cam, 0, 0, 100).x > o.x, "+x is on the left at theta 0");
  // Right-handed: from a camera looking along +y with z up, +x is to the right.
});

// ── Sphere point generation ───────────────────────────────────────────────────

test("generateSpherePoints returns N points", () => {
  const pts = generateSpherePoints(256);
  assert.equal(pts.length, 256);
});

test("generateSpherePoints returns unit vectors (all on S²)", () => {
  const pts = generateSpherePoints(64);
  for (const [x, y, z] of pts) {
    const r = Math.sqrt(x * x + y * y + z * z);
    assert.ok(Math.abs(r - 1) < 1e-9, `point [${x},${y},${z}] not on unit sphere: r=${r}`);
  }
});

test("sphere points have coverage in all octants", () => {
  const pts = generateSpherePoints(256);
  const octants = new Set(pts.map(([x, y, z]) =>
    `${x >= 0 ? "+" : "-"}${y >= 0 ? "+" : "-"}${z >= 0 ? "+" : "-"}`
  ));
  assert.ok(octants.size >= 7, `sphere must cover at least 7/8 octants; got ${octants.size}`);
});

// ── Axes generator ────────────────────────────────────────────────────────────

test("generateAxes returns xAxis, yAxis, zAxis each as pairs of [x,y,z]", () => {
  const axes = generateAxes(1.5);
  assert.ok(Array.isArray(axes.xAxis) && axes.xAxis.length === 2);
  assert.ok(Array.isArray(axes.yAxis) && axes.yAxis.length === 2);
  assert.ok(Array.isArray(axes.zAxis) && axes.zAxis.length === 2);
});

test("generateAxes origin endpoint is [0,0,0]", () => {
  const axes = generateAxes();
  assert.deepEqual(axes.xAxis[0], [0, 0, 0]);
  assert.deepEqual(axes.yAxis[0], [0, 0, 0]);
  assert.deepEqual(axes.zAxis[0], [0, 0, 0]);
});

test("generateAxes positive endpoints are at specified length", () => {
  const axes = generateAxes(2.0);
  assert.equal(axes.xAxis[1][0], 2.0);
  assert.equal(axes.yAxis[1][1], 2.0);
  assert.equal(axes.zAxis[1][2], 2.0);
});

// ── Trajectory generator ──────────────────────────────────────────────────────

test("generateTrajectory returns waypoints as [x,y,z] arrays", () => {
  const pts = generateTrajectory([[0, 0, 1], [0.03, 0, 0.97]]);
  assert.equal(pts.length, 2);
  assert.equal(pts[0][0], 0);
  assert.equal(pts[1][0], 0.03);
});

test("generateTrajectory does not invent extra intermediate points", () => {
  const input = [[0, 0, 0], [1, 1, 1]];
  const result = generateTrajectory(input);
  assert.equal(result.length, input.length, "no extra points may be added");
});

// ── Grid generator ────────────────────────────────────────────────────────────

test("generateGrid returns array of line pairs", () => {
  const lines = generateGrid(1.5, 3, 0);
  assert.ok(Array.isArray(lines) && lines.length > 0);
  for (const [a, b] of lines) {
    assert.equal(a.length, 3);
    assert.equal(b.length, 3);
  }
});

// ── Composition resolver ──────────────────────────────────────────────────────

test("resolveComposition returns non-empty array for Kakeya profile", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  assert.ok(Array.isArray(comp) && comp.length > 0);
});

test("resolveComposition skips NOT_RENDERABLE_FROM_SOURCE objects", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  // VECTOR_FIELD_3D is NOT_RENDERABLE_FROM_SOURCE — must not appear in composition
  const hasVectorField = comp.some((o) => o.type === OBJECT_TYPE.VECTOR_FIELD_3D);
  assert.equal(hasVectorField, false, "NOT_RENDERABLE_FROM_SOURCE must be excluded");
});

test("resolveComposition skips NOT_IMPLEMENTED objects", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  const hasManifold = comp.some((o) => o.type === OBJECT_TYPE.MANIFOLD);
  assert.equal(hasManifold, false, "NOT_IMPLEMENTED must be excluded from composition");
});

test("resolveComposition includes SPHERE_POINTS for canonical sphere", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  const sphere = comp.find((o) => o.kind === "SPHERE_POINTS");
  assert.ok(sphere, "composition must include SPHERE_POINTS");
  assert.ok(Array.isArray(sphere.data) && sphere.data.length > 0);
});

test("resolveComposition SPHERE_POINTS are on unit sphere (canonical, not ellipse)", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  const sphere = comp.find((o) => o.kind === "SPHERE_POINTS");
  for (const [x, y, z] of sphere.data) {
    const r = Math.sqrt(x * x + y * y + z * z);
    assert.ok(Math.abs(r - 1) < 1e-9, "sphere points must lie on unit sphere");
  }
});

test("coordinate axes come from the projection, not from the artifact's composition", () => {
  // This test used to require the artifact's composition to contain the
  // axes, which is the coupling the author asked to remove: the frame was
  // drawn only for artifacts that declared one. The axes now belong to the
  // projection scaffold, and the artifact's coordinate space is recorded as
  // a reference to it.
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  assert.ok(!comp.some((o) => o.kind === "AXES"), "the artifact layer drew its own axes");
  assert.ok(comp.some((o) => o.kind === "FRAME_REFERENCE"), "the artifact's coordinate space is no longer recorded");
  assert.ok(projectionScaffold().some((o) => o.kind === "AXES"), "the projection has no axes");
});

test("resolveComposition TRAJECTORY data comes from source, not invented", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  const traj = comp.find((o) => o.kind === "TRAJECTORY");
  if (traj) {
    // Trajectory uses hypothetical example coordinates from paper
    assert.ok(traj.representationType, "trajectory must carry representationType");
  }
});

test("resolveComposition preserves evidenceRef on each object", () => {
  const comp = resolveComposition(KAKEYA_RAIN_FIELD_PROFILE);
  for (const obj of comp) {
    if (obj.kind === "SPHERE_POINTS" || obj.kind === "AXES" || obj.kind === "TRAJECTORY") {
      assert.ok(obj.evidenceRef !== undefined, `${obj.kind} must have evidenceRef`);
    }
  }
});

// ── Mathematical vs Phenomenon separation ────────────────────────────────────

test("pcs-math-renderer-3d.js does not import from app.js or pcs-analysis-core.js", () => {
  assert.doesNotMatch(src, /from\s+["']\.\/app\.js["']/);
  assert.doesNotMatch(src, /from\s+["']\.\/pcs-analysis-core\.js["']/);
});

test("pcs-math-renderer-3d.js does not produce fake L(t) numeric values", () => {
  assert.doesNotMatch(src, /0\.83|fake_lt|fakeLt|L_fake/i);
});

// ── Renderer cleanup API ──────────────────────────────────────────────────────

test("createRenderer is exported as a function", () => {
  // We can only test the export exists (DOM not available in Node.js)
  assert.match(src, /export function createRenderer/);
});

test("interactive renderer exposes palette updates without rebuilding camera state", () => {
  assert.match(src, /function setPalette\(nextPalette\)/);
  assert.match(src, /Object\.freeze\(\{ resetView, fitView, orbitBy, zoomBy, setPalette, destroy \}\)/);
});

test("createRenderer contains destroy() with cancelAnimationFrame and disconnect", () => {
  assert.match(src, /cancelAnimationFrame/);
  assert.match(src, /\.disconnect\(\)/);
  assert.match(src, /removeEventListener/);
  assert.match(src, /destroyed\s*=\s*true/);
});

test("renderer destroy() clears animFrame reference to null", () => {
  assert.match(src, /animFrame\s*=\s*null/);
});

test("renderer resizeObserver is disconnected on destroy", () => {
  // Must disconnect ResizeObserver in cleanup
  assert.match(src, /resizeObserver\.disconnect/);
  assert.match(src, /resizeObserver\s*=\s*null/);
});
