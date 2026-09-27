/**
 * Sphere acceptance. This file is what "Sphere PASS" means.
 *
 * Four groups: the definition is exactly x² + y² + z² = r² and nothing more;
 * the samplings lie on that surface and cover it evenly; the projection draws
 * the outline and hides the back correctly; and the primitive carries no
 * meaning of its own.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  SPHERE_SPEC, sphere, implicit, signedDistance, onSurface, inside, normalAt, pointAt,
  surfacePoints, wireframe, surfaceArea, volume, boundingBox,
} from "./pcs-primitive-sphere.js";
import { projectSphere } from "./pcs-primitive-sphere-render.js";
import { makeCamera, project, generateSpherePoints } from "./pcs-math-renderer-3d.js";
import {
  PRIMITIVES_3D, PRIMITIVE_STATUS, ROADMAP, primitive, currentPrimitive, orderViolations,
} from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

// ── definition ──────────────────────────────────────────────────────────────

test("the sphere is defined by a centre and a radius, and validates both", () => {
  const s = sphere({ center: [1, -2, 3], radius: 2.5 });
  assert.deepEqual([...s.center], [1, -2, 3]);
  assert.equal(s.radius, 2.5);
  assert.ok(Object.isFrozen(s) && Object.isFrozen(s.center));

  for (const bad of [0, -1, NaN, Infinity]) {
    assert.throws(() => sphere({ radius: bad }), RangeError, `radius ${bad} was accepted`);
  }
  for (const bad of [[0, 0], [0, 0, NaN], [0, Infinity, 0], "origin", null]) {
    assert.throws(() => sphere({ center: bad }), TypeError, `center ${String(bad)} was accepted`);
  }
});

test("the implicit function is x² + y² + z² − r², translated to the centre", () => {
  const s = sphere({ center: [1, 2, 3], radius: 2 });
  assert.equal(implicit(s, [3, 2, 3]), 0);
  assert.ok(implicit(s, [1, 2, 3]) < 0, "the centre is not inside");
  assert.ok(implicit(s, [10, 2, 3]) > 0);
  assert.equal(implicit(s, [1, 2, 3]), -4);
  assert.ok(close(signedDistance(s, [1, 2, 8]), 3));
  assert.ok(inside(s, [1.5, 2, 3]));
  assert.ok(!inside(s, [3, 2, 3]), "a surface point counts as inside");
});

test("the normal is the outward radial unit vector, and is refused at the centre", () => {
  const s = sphere({ center: [0, 0, 1], radius: 3 });
  const p = pointAt(s, 0.7, 1.1);
  const n = normalAt(s, p);
  assert.ok(close(Math.hypot(...n), 1));
  for (let i = 0; i < 3; i += 1) assert.ok(close(n[i], (p[i] - s.center[i]) / 3));
  assert.throws(() => normalAt(s, [0, 0, 1]), RangeError);
});

test("area, volume and bounds are the closed forms", () => {
  const s = sphere({ center: [1, 1, 1], radius: 2 });
  assert.ok(close(surfaceArea(s), 16 * Math.PI));
  assert.ok(close(volume(s), (32 / 3) * Math.PI));
  assert.deepEqual([...boundingBox(s).min], [-1, -1, -1]);
  assert.deepEqual([...boundingBox(s).max], [3, 3, 3]);
});

// ── sampling ────────────────────────────────────────────────────────────────

test("every sampled point lies on the surface", () => {
  const s = sphere({ center: [0.3, -1.2, 4], radius: 7.5 });
  for (const p of surfacePoints(s, 1000)) assert.ok(onSurface(s, p, 1e-12), `off the surface: ${p}`);
  for (const ring of wireframe(s)) for (const p of ring.points) assert.ok(onSurface(s, p, 1e-12));
});

test("the samples cover the sphere evenly, not clustered at the poles", () => {
  const s = sphere();
  const pts = surfacePoints(s, 4000);
  const octants = new Map();
  for (const [x, y, z] of pts) {
    const key = `${x >= 0}${y >= 0}${z >= 0}`;
    octants.set(key, (octants.get(key) ?? 0) + 1);
  }
  assert.equal(octants.size, 8);
  for (const count of octants.values()) {
    assert.ok(Math.abs(count - 500) < 25, `an octant holds ${count} of 4000 points`);
  }
  // Equal-area bands: a uniform sampling puts equal counts in equal z-slabs.
  const bands = [0, 0, 0, 0];
  for (const [, , z] of pts) bands[Math.min(3, Math.floor((z + 1) * 2))] += 1;
  for (const b of bands) assert.ok(Math.abs(b - 1000) < 10, `a band holds ${b}`);
});

test("a single sample is the north pole, not NaN", () => {
  // The sampler this replaces divided by n − 1.
  const [p] = surfacePoints(sphere({ center: [1, 2, 3], radius: 2 }), 1);
  assert.deepEqual([...p], [1, 2, 5]);
  assert.throws(() => surfacePoints(sphere(), 0), RangeError);
  assert.throws(() => surfacePoints(sphere(), 2.5), RangeError);
});

test("the viewer's existing sphere sampler now uses the primitive", () => {
  const legacy = generateSpherePoints(1);
  assert.ok(legacy[0].every(Number.isFinite), "the viewer's sampler still returns NaN for one point");
  const pts = generateSpherePoints(300);
  assert.equal(pts.length, 300);
  for (const p of pts) assert.ok(close(Math.hypot(...p), 1, 1e-12));
});

test("the wireframe has the rings it was asked for, each closed", () => {
  const rings = wireframe(sphere(), { latitudes: 4, longitudes: 6, segments: 32 });
  assert.equal(rings.filter((r) => r.family === "LATITUDE").length, 4);
  assert.equal(rings.filter((r) => r.family === "LONGITUDE").length, 6);
  for (const ring of rings) {
    const first = ring.points[0], last = ring.points[ring.points.length - 1];
    for (let i = 0; i < 3; i += 1) assert.ok(close(first[i], last[i], 1e-12), `${ring.family} ring is not closed`);
  }
});

test("sampling is deterministic", () => {
  const s = sphere({ center: [1, 1, 1], radius: 3 });
  assert.deepEqual(surfacePoints(s, 50), surfacePoints(s, 50));
  assert.deepEqual(wireframe(s), wireframe(s));
});

// ── projection ──────────────────────────────────────────────────────────────

const view = { cx: 300, cy: 200, scale: 80 };

test("the outline is a circle about the projected centre, of radius r times the scale", () => {
  const s = sphere({ radius: 1.2 });
  const cam = makeCamera({ theta: 0.9, phi: 0.35, radius: 4 });
  const projected = projectSphere(s, cam, view);
  const c = project(s.center, cam, view.cx, view.cy, view.scale);
  const expected = s.radius * view.scale * (800 / (800 + c.depth));
  assert.ok(Math.abs(projected.outlineRadius - expected) / expected < 0.01,
    `outline ${projected.outlineRadius.toFixed(2)} vs ${expected.toFixed(2)}`);
  // No projected surface point falls outside it.
  for (const p of surfacePoints(s, 500)) {
    const q = project(p, cam, view.cx, view.cy, view.scale);
    assert.ok(Math.hypot(q.x - projected.center.x, q.y - projected.center.y) <= projected.outlineRadius + 1e-9);
  }
});

test("roughly half of every great circle faces the camera", () => {
  const s = sphere({ radius: 1 });
  const cam = makeCamera({ theta: 0.4, phi: 0.3, radius: 5 });
  const projected = projectSphere(s, cam, { ...view, rings: { latitudes: 0, longitudes: 8, segments: 96 } });
  for (const ring of projected.rings) {
    const front = ring.segments.filter((seg) => seg.front).length;
    const share = front / ring.segments.length;
    assert.ok(share > 0.4 && share < 0.6, `a great circle is ${Math.round(share * 100)}% visible`);
  }
});

test("the renderer marks the near side visible and the far side hidden", () => {
  // An earlier version recomputed depth itself and never looked at the
  // renderer's own labels, so reversing the renderer's front test passed.
  // The labels are what gets drawn, so the labels are what is checked.
  const s = sphere({ radius: 1 });
  for (const cam of [
    makeCamera({ theta: 1.1, phi: -0.2, radius: 4 }),
    makeCamera({ theta: -2.3, phi: 0.9, radius: 6 }),
  ]) {
    const projected = projectSphere(s, cam, view);
    const segments = projected.rings.flatMap((r) => r.segments);
    const nearest = segments.reduce((m, g) => (g.depth < m.depth ? g : m));
    const farthest = segments.reduce((m, g) => (g.depth > m.depth ? g : m));
    assert.equal(nearest.front, true, "the segment nearest the camera is drawn as hidden");
    assert.equal(farthest.front, false, "the segment farthest from the camera is drawn as visible");
    for (const g of segments) {
      assert.equal(g.front, g.depth < projected.center.depth, "a segment's visibility disagrees with its depth");
    }
  }
});

test("moving the sphere moves its projection and nothing else", () => {
  const cam = makeCamera();
  const a = projectSphere(sphere({ center: [0, 0, 0], radius: 1 }), cam, view);
  const b = projectSphere(sphere({ center: [0.5, 0, 0], radius: 1 }), cam, view);
  assert.notDeepEqual(a.center, b.center);
  assert.ok(Math.abs(a.outlineRadius - b.outlineRadius) / a.outlineRadius < 0.01,
    "translation changed the apparent size by more than the projection's perspective allows");
});

// ── no meaning ──────────────────────────────────────────────────────────────

test("the primitive represents nothing by itself", () => {
  assert.equal(SPHERE_SPEC.represents, null);
  for (const word of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) {
    assert.ok(SPHERE_SPEC.is_not.includes(word));
  }
  const s = sphere();
  assert.deepEqual(Object.keys(s).sort(), ["center", "kind", "radius"],
    "the sphere object carries a field beyond its geometry");
});

test("the sphere modules carry no artifact's content", () => {
  for (const file of ["pcs-primitive-sphere.js", "pcs-primitive-sphere-render.js"]) {
    const source = readFileSync(path.join(here, file), "utf8")
      // The spec's own list of what a sphere is not is the one allowed mention.
      .replace(/is_not: Object\.freeze\(\[[^\]]*\]\)/, "");
    for (const leak of [/kakeya/i, /\brain\b/i, /raindrop/i, /atmospher/i, /direction sphere/i, /residual/i, /evidence/i]) {
      assert.doesNotMatch(source, leak, `${file} contains ${leak}`);
    }
  }
});

// ── the dictionary ──────────────────────────────────────────────────────────

test("the dictionary has the author's sixteen primitives in the author's order, sphere first", () => {
  assert.equal(PRIMITIVES_3D.length, 16);
  assert.deepEqual(PRIMITIVES_3D.map((p) => p.order), Array.from({ length: 16 }, (_, i) => i + 1));
  assert.equal(PRIMITIVES_3D[0].id, "3D.PRIMITIVE.SPHERE");
  assert.equal(PRIMITIVES_3D[1].id, "3D.PRIMITIVE.ELLIPSOID");
  assert.equal(PRIMITIVES_3D[15].id, "3D.PRIMITIVE.BOUNDARY_REGION");
  assert.equal(new Set(PRIMITIVES_3D.map((p) => p.id)).size, 16);
});

test("the sphere is frozen, and the freeze names the person who looked at it", () => {
  const s = primitive("3D.PRIMITIVE.SPHERE");
  assert.equal(s.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(s.human_visual_acceptance.by, "Alvin");
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.SPHERE");
});

test("the build order holds: one primitive open at a time, and no freeze without a human", () => {
  assert.deepEqual(orderViolations(), []);
});

test("the roadmap runs 2D, 3D primitives, nD projection, abstract representation", () => {
  assert.deepEqual(ROADMAP.map((r) => r.stage),
    ["2D_VOCABULARY", "3D_PRIMITIVE_DICTIONARY", "ND_PROJECTION", "ABSTRACT_REPRESENTATION"]);
  assert.equal(ROADMAP[0].status, "FROZEN");
});

test("every file the sphere entry names exists", () => {
  const s = primitive("3D.PRIMITIVE.SPHERE");
  for (const key of ["module", "renderer", "acceptance", "preview"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, s[key])), `${key} ${s[key]} is missing`);
  }
});
