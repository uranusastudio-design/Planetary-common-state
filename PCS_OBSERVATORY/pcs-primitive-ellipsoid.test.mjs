/**
 * Ellipsoid acceptance. This file is what "Ellipsoid PASS" means.
 *
 * Five groups: the definition is exactly (x/a)² + (y/b)² + (z/c)² = 1 and
 * nothing more; a = b = c reproduces the frozen sphere; the samplings lie on
 * the surface and cover it by area; the projection draws the right outline and
 * hides the right half — checked against ray casting, not against the
 * renderer's own rule; and the primitive carries no meaning of its own.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ELLIPSOID_SPEC, ellipsoid, implicit, onSurface, inside, normalAt, pointAt,
  surfacePoints, wireframe, crossSections, classify, surfaceArea, volume, boundingBox,
} from "./pcs-primitive-ellipsoid.js";
import { projectEllipsoid, eyePosition, facesCamera, convexHull } from "./pcs-primitive-ellipsoid-render.js";
import { sphere, surfaceArea as sphereArea, volume as sphereVolume } from "./pcs-primitive-sphere.js";
import { makeCamera, project } from "./pcs-math-renderer-3d.js";
import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

// ── definition ──────────────────────────────────────────────────────────────

test("an ellipsoid is a centre and three semi-axes, and validates both", () => {
  const e = ellipsoid({ center: [1, -2, 3], semiAxes: [2, 0.5, 4] });
  assert.deepEqual([...e.center], [1, -2, 3]);
  assert.deepEqual([...e.semiAxes], [2, 0.5, 4]);
  assert.ok(Object.isFrozen(e) && Object.isFrozen(e.semiAxes));

  for (const bad of [[0, 1, 1], [1, -1, 1], [1, 1, 0]]) {
    assert.throws(() => ellipsoid({ semiAxes: bad }), RangeError, `semiAxes ${bad} was accepted`);
  }
  for (const bad of [[1, 1], [1, NaN, 1], "abc", null]) {
    assert.throws(() => ellipsoid({ semiAxes: bad }), TypeError, `semiAxes ${String(bad)} was accepted`);
    assert.throws(() => ellipsoid({ center: bad }), TypeError, `center ${String(bad)} was accepted`);
  }
});

test("the implicit function is the sum of three squared ratios, minus one", () => {
  const e = ellipsoid({ center: [1, 2, 3], semiAxes: [2, 3, 4] });
  assert.ok(close(implicit(e, [3, 2, 3]), 0), "the +a vertex is not on the surface");
  assert.ok(close(implicit(e, [1, 5, 3]), 0), "the +b vertex is not on the surface");
  assert.ok(close(implicit(e, [1, 2, 7]), 0), "the +c vertex is not on the surface");
  assert.equal(implicit(e, [1, 2, 3]), -1, "the centre is not at −1");
  assert.ok(inside(e, [2, 2, 3]) && !inside(e, [4, 2, 3]));
  assert.ok(!inside(e, [3, 2, 3]), "a surface point counts as inside");
});

test("each semi-axis scales only its own direction", () => {
  const e = ellipsoid({ semiAxes: [3, 1, 1] });
  assert.ok(onSurface(e, [3, 0, 0]) && onSurface(e, [0, 1, 0]) && onSurface(e, [0, 0, 1]));
  assert.ok(!onSurface(e, [1, 0, 0]), "x = 1 is on the surface, so a did not stretch x");
  assert.ok(!onSurface(e, [0, 3, 0]), "y = 3 is on the surface, so a stretched y too");
});

test("the normal is the gradient direction, not the radial one", () => {
  const e = ellipsoid({ semiAxes: [4, 1, 1] });
  const p = pointAt(e, 0.4, 1.0);
  const n = normalAt(e, p);
  assert.ok(close(Math.hypot(...n), 1), "the normal is not a unit vector");

  // A step along the normal leaves the surface; a step across it does not.
  const h = 1e-6;
  assert.ok(implicit(e, p.map((x, i) => x + h * n[i])) > 0);
  assert.ok(implicit(e, p.map((x, i) => x - h * n[i])) < 0);

  const radial = p.map((x) => x / Math.hypot(...p));
  const alignment = n.reduce((s, x, i) => s + x * radial[i], 0);
  assert.ok(alignment < 0.99, "the normal is the radial direction, which holds only for a sphere");
  assert.throws(() => normalAt(e, [...e.center]), RangeError);
});

test("a sphere is the special case a = b = c, and agrees with the frozen sphere primitive", () => {
  const r = 1.7;
  const e = ellipsoid({ center: [0.2, -1, 0.5], semiAxes: [r, r, r] });
  const s = sphere({ center: [0.2, -1, 0.5], radius: r });
  assert.equal(classify(e).type, "SPHERE");
  assert.ok(rel(volume(e), sphereVolume(s)) < 1e-12);
  assert.ok(rel(surfaceArea(e), sphereArea(s)) < 1e-9,
    `numeric area ${surfaceArea(e)} against 4πr² ${sphereArea(s)}`);
  for (const p of surfacePoints(e, 200)) {
    assert.ok(Math.abs(Math.hypot(p[0] - 0.2, p[1] + 1, p[2] - 0.5) - r) < 1e-9);
  }
});

test("the special cases are named by which axes are equal", () => {
  assert.deepEqual(classify(ellipsoid({ semiAxes: [2, 2, 1] })), { type: "OBLATE_SPHEROID", symmetryAxis: "z" });
  assert.deepEqual(classify(ellipsoid({ semiAxes: [2, 2, 5] })), { type: "PROLATE_SPHEROID", symmetryAxis: "z" });
  assert.deepEqual(classify(ellipsoid({ semiAxes: [2, 1, 2] })), { type: "OBLATE_SPHEROID", symmetryAxis: "y" });
  assert.deepEqual(classify(ellipsoid({ semiAxes: [1, 2, 2] })), { type: "OBLATE_SPHEROID", symmetryAxis: "x" });
  assert.equal(classify(ellipsoid({ semiAxes: [3, 2, 1] })).type, "TRIAXIAL");
});

// ── measures ────────────────────────────────────────────────────────────────

test("the volume is 4/3·πabc", () => {
  const e = ellipsoid({ semiAxes: [2, 1.2, 0.8] });
  assert.ok(rel(volume(e), (4 / 3) * Math.PI * 2 * 1.2 * 0.8) < 1e-12);
  // Scaling one axis scales the volume by the same factor.
  assert.ok(rel(volume(ellipsoid({ semiAxes: [4, 1.2, 0.8] })), 2 * volume(e)) < 1e-12);
});

test("the numeric surface area matches the closed forms for spheroids", () => {
  // Oblate, a = b > c: 2πa²(1 + (1 − e²)/e · atanh e), e² = 1 − c²/a².
  const a = 2, c = 0.8;
  const ec = Math.sqrt(1 - (c * c) / (a * a));
  const oblate = 2 * Math.PI * a * a * (1 + ((1 - ec * ec) / ec) * Math.atanh(ec));
  assert.ok(rel(surfaceArea(ellipsoid({ semiAxes: [a, a, c] })), oblate) < 1e-7,
    `oblate ${surfaceArea(ellipsoid({ semiAxes: [a, a, c] }))} against ${oblate}`);

  // Prolate, a = b < c: 2πa²(1 + c/(a·e) · asin e), e² = 1 − a²/c².
  const a2 = 0.9, c2 = 3;
  const ep = Math.sqrt(1 - (a2 * a2) / (c2 * c2));
  const prolate = 2 * Math.PI * a2 * a2 * (1 + (c2 / (a2 * ep)) * Math.asin(ep));
  assert.ok(rel(surfaceArea(ellipsoid({ semiAxes: [a2, a2, c2] })), prolate) < 1e-7,
    `prolate ${surfaceArea(ellipsoid({ semiAxes: [a2, a2, c2] }))} against ${prolate}`);
});

test("the numeric surface area is converged, and sits between the two bounds it must", () => {
  const e = ellipsoid({ semiAxes: [3, 1.5, 0.7] });
  const coarse = surfaceArea(e, { longitudeSamples: 64 });
  const fine = surfaceArea(e, { longitudeSamples: 512 });
  assert.ok(rel(coarse, fine) < 1e-9, `area moved by ${rel(coarse, fine)} when refined`);
  // Bracketed by the spheres on the shortest and longest semi-axis.
  assert.ok(fine > 4 * Math.PI * 0.7 ** 2 && fine < 4 * Math.PI * 3 ** 2);
});

test("the bounding box is the centre plus and minus each semi-axis", () => {
  const bb = boundingBox(ellipsoid({ center: [1, 2, 3], semiAxes: [2, 0.5, 4] }));
  assert.deepEqual([...bb.min], [-1, 1.5, -1]);
  assert.deepEqual([...bb.max], [3, 2.5, 7]);
});

// ── samplings ───────────────────────────────────────────────────────────────

test("every sampled point lies on the surface, and n = 1 is a real point", () => {
  const e = ellipsoid({ center: [0.3, -0.2, 1], semiAxes: [2.5, 0.4, 1.1] });
  const pts = surfacePoints(e, 800);
  assert.equal(pts.length, 800);
  for (const p of pts) assert.ok(onSurface(e, p, 1e-12), `${p} is off the surface`);
  const one = surfacePoints(e, 1);
  assert.equal(one.length, 1);
  assert.ok(one[0].every(Number.isFinite), "a single sample is not a point");
  assert.throws(() => surfacePoints(e, 0), RangeError);
  assert.throws(() => surfacePoints(e, 2.5), RangeError);
});

test("the sampling is even by area, not by parameter", () => {
  // A flattened ellipsoid: most of the area is on the two broad faces. Points
  // stretched from an evenly spread sphere would instead crowd the rim.
  const e = ellipsoid({ semiAxes: [1, 1, 0.2] });
  const pts = surfacePoints(e, 4000);
  const nearFace = pts.filter((p) => Math.abs(p[2]) > 0.1).length / pts.length;

  // The share of area with |z| > c/2, integrated over the same parametrisation.
  let all = 0, band = 0;
  const N = 4000;
  for (let i = 0; i < N; i += 1) {
    const v = (Math.PI * (i + 0.5)) / N;
    const dA = Math.sin(v) * Math.hypot(1 * 0.2 * Math.sin(v), 1 * 0.2 * Math.sin(v), 1 * 1 * Math.cos(v));
    all += dA;
    if (Math.abs(0.2 * Math.cos(v)) > 0.1) band += dA;
  }
  const expected = band / all;
  assert.ok(Math.abs(nearFace - expected) < 0.03,
    `${(nearFace * 100).toFixed(1)}% of samples are on the broad faces, area says ${(expected * 100).toFixed(1)}%`);
});

test("the sampling is deterministic and moves with the centre", () => {
  const axes = [1.4, 0.6, 2.2];
  const a = surfacePoints(ellipsoid({ semiAxes: axes }), 300);
  const b = surfacePoints(ellipsoid({ semiAxes: axes }), 300);
  assert.deepEqual(a.map((p) => [...p]), b.map((p) => [...p]));
  const moved = surfacePoints(ellipsoid({ center: [5, -3, 2], semiAxes: axes }), 300);
  for (let i = 0; i < a.length; i += 1) {
    assert.ok(close(moved[i][0] - a[i][0], 5) && close(moved[i][1] - a[i][1], -3) && close(moved[i][2] - a[i][2], 2));
  }
});

test("wireframe rings are closed and lie on the surface", () => {
  const e = ellipsoid({ center: [0, 1, -0.5], semiAxes: [2, 1, 0.5] });
  const rings = wireframe(e, { latitudes: 4, longitudes: 6, segments: 40 });
  assert.equal(rings.filter((r) => r.family === "LATITUDE").length, 4);
  assert.equal(rings.filter((r) => r.family === "LONGITUDE").length, 6);
  for (const ring of rings) {
    for (const p of ring.points) assert.ok(onSurface(e, p, 1e-12));
    const [first] = ring.points, last = ring.points[ring.points.length - 1];
    assert.ok(close(first[0], last[0]) && close(first[1], last[1]) && close(first[2], last[2]), `${ring.family} ring is open`);
  }
  assert.throws(() => wireframe(e, { segments: 2 }), RangeError);
});

test("the three cross-sections are the ellipses the semi-axes say they are", () => {
  const e = ellipsoid({ center: [1, 2, 3], semiAxes: [2, 1.2, 0.8] });
  const [xy, xz, yz] = crossSections(e, 64);
  assert.deepEqual([xy.plane, xz.plane, yz.plane], ["XY", "XZ", "YZ"]);
  assert.deepEqual([...xy.semiAxes], [2, 1.2]);
  assert.deepEqual([...xz.semiAxes], [2, 0.8]);
  assert.deepEqual([...yz.semiAxes], [1.2, 0.8]);
  for (const s of [xy, xz, yz]) for (const p of s.points) assert.ok(onSurface(e, p, 1e-12), `${s.plane} point is off the surface`);
  for (const p of xy.points) assert.ok(close(p[2], 3), "the XY section left the plane z = cz");
});

// ── projection ──────────────────────────────────────────────────────────────

const view = { cx: 400, cy: 300, scale: 120 };

test("the outline is the hull of the projection, with the extents the semi-axes give", () => {
  // Looking along −y with the camera level: x runs across the screen, z up.
  const cam = makeCamera({ theta: 0, phi: 0, radius: 6 });
  const e = ellipsoid({ semiAxes: [2, 0.5, 1] });
  const p = projectEllipsoid(e, cam, { ...view, rings: { latitudes: 4, longitudes: 8, segments: 48 } });
  const persp = 800 / (800 + p.center.depth);
  assert.ok(rel(p.extent.halfWidth, 2 * view.scale * persp) < 0.02,
    `half-width ${p.extent.halfWidth} against a·scale ${2 * view.scale * persp}`);
  assert.ok(rel(p.extent.halfHeight, 1 * view.scale * persp) < 0.02,
    `half-height ${p.extent.halfHeight} against c·scale ${1 * view.scale * persp}`);
  assert.ok(p.extent.circularity < 0.6, "the outline came out circular for a 2:1 ellipsoid");

  // Turned a quarter turn, b faces the screen instead.
  const side = projectEllipsoid(e, makeCamera({ theta: Math.PI / 2, phi: 0, radius: 6 }), view);
  assert.ok(rel(side.extent.halfWidth, 0.5 * view.scale * (800 / (800 + side.center.depth))) < 0.03,
    `half-width ${side.extent.halfWidth} did not follow b`);
});

test("a sphere-shaped ellipsoid projects to a round outline", () => {
  const p = projectEllipsoid(ellipsoid({ semiAxes: [1, 1, 1] }), makeCamera({ theta: 0.6, phi: 0.35, radius: 4 }), view);
  assert.ok(p.extent.circularity > 0.99, `circularity ${p.extent.circularity}`);
  assert.ok(rel(p.extent.halfWidth, view.scale * (800 / (800 + p.center.depth))) < 0.01);
});

test("the outline encloses every projected surface point", () => {
  const e = ellipsoid({ center: [0.4, -0.3, 0.2], semiAxes: [1.8, 0.4, 1.1] });
  const cam = makeCamera({ theta: 1.1, phi: 0.5, radius: 5 });
  const p = projectEllipsoid(e, cam, view);
  const hull = p.outline;
  const inside2d = (q) => hull.every((h, i) => {
    const n = hull[(i + 1) % hull.length];
    return (n.x - h.x) * (q.y - h.y) - (n.y - h.y) * (q.x - h.x) >= -1e-6;
  });
  for (const w of surfacePoints(e, 500)) {
    const q = project(w, cam, view.cx, view.cy, view.scale, 800);
    assert.ok(inside2d(q), `projected point (${q.x.toFixed(1)}, ${q.y.toFixed(1)}) falls outside the outline`);
  }
});

test("the hull is a hull: collinear padding and interior points are dropped", () => {
  const hull = convexHull([
    { x: 0, y: 0 }, { x: 10, y: 0 }, { x: 5, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }, { x: 5, y: 5 },
  ]);
  assert.equal(hull.length, 4, `hull kept ${hull.length} points`);
  for (const p of [{ x: 5, y: 5 }, { x: 5, y: 0 }]) {
    assert.ok(!hull.some((h) => h.x === p.x && h.y === p.y), `(${p.x}, ${p.y}) survived in the hull`);
  }
});

test("the renderer hides the far side, checked by ray casting and not by its own rule", () => {
  // A flattened ellipsoid seen obliquely: this is where "nearer than the
  // centre" and "facing the camera" disagree.
  const e = ellipsoid({ center: [0.2, 0.1, -0.3], semiAxes: [2.2, 1.6, 0.35] });
  const cam = makeCamera({ theta: 0.9, phi: 0.7, radius: 5 });
  const eye = eyePosition(cam, 800);

  // Independent visibility: the eye sees p only if the segment eye → p is not
  // cut by the surface first.
  const visibleByRay = (p) => {
    const o = [0, 1, 2].map((i) => (eye[i] - e.center[i]) / e.semiAxes[i]);
    const d = [0, 1, 2].map((i) => (p[i] - eye[i]) / e.semiAxes[i]);
    const A = d.reduce((s, x) => s + x * x, 0);
    const B = 2 * d.reduce((s, x, i) => s + x * o[i], 0);
    const C = o.reduce((s, x) => s + x * x, 0) - 1;
    const disc = B * B - 4 * A * C;
    if (disc <= 0) return false;
    const t = (-B - Math.sqrt(disc)) / (2 * A);   // first hit, as a fraction of eye → p
    return t > 1 - 1e-6;
  };

  let checked = 0;
  for (const p of surfacePoints(e, 400)) {
    assert.equal(facesCamera(e, p, eye), visibleByRay(p),
      `the renderer and the ray disagree at ${p.map((x) => x.toFixed(3))}`);
    checked += 1;
  }
  assert.ok(checked === 400);

  // And the depth rule the sphere uses really would have been wrong here.
  const c = project(e.center, cam, view.cx, view.cy, view.scale, 800);
  const wrong = surfacePoints(e, 400).filter((p) => {
    const q = project(p, cam, view.cx, view.cy, view.scale, 800);
    return (q.depth < c.depth) !== facesCamera(e, p, eye);
  });
  assert.ok(wrong.length > 20,
    `only ${wrong.length} points separate the depth rule from the facing rule; the test would not catch the substitution`);
});

test("about half of each great circle is visible, from any camera", () => {
  const e = ellipsoid({ semiAxes: [1.6, 1, 0.6] });
  for (const [theta, phi] of [[0.37, 0.21], [1.2, 0.6], [2.4, -0.5]]) {
    const p = projectEllipsoid(e, makeCamera({ theta, phi, radius: 4 }), { ...view, rings: { latitudes: 5, longitudes: 10, segments: 72 } });
    for (const ring of p.rings.filter((r) => r.family === "LONGITUDE")) {
      const front = ring.segments.filter((s) => s.front).length / ring.segments.length;
      assert.ok(front > 0.3 && front < 0.7,
        `at θ ${theta} a meridian is ${Math.round(front * 100)}% visible`);
    }
  }
});

test("a meridian lying along the silhouette is hidden, not half-lit", () => {
  // Looking along −y, the meridian in the xz plane is the outline itself: it
  // is edge-on, just outside the true silhouette, and none of it faces the
  // camera. This is the one case where "about half" is the wrong expectation,
  // and it is recorded rather than tuned away.
  const p = projectEllipsoid(ellipsoid({ semiAxes: [1.6, 1, 0.6] }), makeCamera({ theta: 0, phi: 0, radius: 4 }),
    { ...view, rings: { latitudes: 0, longitudes: 4, segments: 72 } });
  const fractions = p.rings.map((r) => r.segments.filter((s) => s.front).length / r.segments.length);
  // With four meridians the rings repeat: 0° and 180° trace the same circle in
  // the xz plane, 90° and 270° the same circle in the yz plane.
  assert.deepEqual([fractions[0], fractions[2]], [0, 0], "the edge-on meridian claims visible segments");
  for (const f of [fractions[1], fractions[3]]) {
    assert.ok(f > 0.3 && f < 0.7, `the meridian across the view is ${Math.round(f * 100)}% visible`);
  }
});

test("the point cloud and the sections are only computed when asked for", () => {
  const e = ellipsoid({ semiAxes: [1.5, 1, 0.7] });
  const cam = makeCamera({ theta: 0.5, phi: 0.3, radius: 4 });
  const plain = projectEllipsoid(e, cam, view);
  assert.deepEqual([plain.cloud.length, plain.sections.length], [0, 0]);
  const full = projectEllipsoid(e, cam, { ...view, cloud: 120, sections: true });
  assert.equal(full.cloud.length, 120);
  assert.deepEqual(full.sections.map((s) => s.plane), ["XY", "XZ", "YZ"]);
  assert.ok(full.cloud.some((p) => p.front) && full.cloud.some((p) => !p.front), "the cloud is all on one side");
});

test("the eye sits where the projection says it does", () => {
  // Project the computed eye position: it must land at the vanishing depth.
  for (const cam of [makeCamera({ theta: 0, phi: 0, radius: 4 }), makeCamera({ theta: 2, phi: -0.4, radius: 12 })]) {
    const eye = eyePosition(cam, 800);
    const q = project(eye, cam, view.cx, view.cy, view.scale, 800);
    assert.ok(Math.abs(q.depth + 800) < 1e-9, `the eye projects to depth ${q.depth}, not −fov`);
  }
});

// ── meaning ─────────────────────────────────────────────────────────────────

test("the ellipsoid represents nothing, and says what it is not", () => {
  assert.equal(ELLIPSOID_SPEC.represents, null);
  assert.equal(ELLIPSOID_SPEC.dimension, 3);
  assert.equal(ELLIPSOID_SPEC.orientation, "axis-aligned");
  for (const w of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) {
    assert.ok(ELLIPSOID_SPEC.is_not.includes(w), `${w} is missing from is_not`);
  }
});

test("no artifact leaks into the ellipsoid modules", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet(?!s? ])|earth)\b/i;
  for (const file of ["pcs-primitive-ellipsoid.js", "pcs-primitive-ellipsoid-render.js"]) {
    const text = readFileSync(path.join(here, file), "utf8")
      .replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"/g, "")
      .replace(/is a planet, a droplet or a covariance/g, "");
    const hit = text.split("\n").find((l) => banned.test(l));
    assert.equal(hit, undefined, `${file} mentions an artifact: ${hit}`);
  }
});

// ── registry ────────────────────────────────────────────────────────────────

test("the ellipsoid is entry 2, frozen with its known boundary recorded", () => {
  const e = primitive("3D.PRIMITIVE.ELLIPSOID");
  assert.equal(e.order, 2);
  assert.equal(e.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(e.human_visual_acceptance.by, "Alvin");
  assert.deepEqual([...e.known_boundaries], ["GRAZING_SILHOUETTE"]);
  assert.equal(primitive("3D.PRIMITIVE.SPHERE").status, PRIMITIVE_STATUS.FROZEN);
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.ELLIPSOID");
  assert.deepEqual(orderViolations(), []);
});

test("every file the ellipsoid entry names exists", () => {
  const e = primitive("3D.PRIMITIVE.ELLIPSOID");
  for (const key of ["module", "renderer", "acceptance", "preview"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, e[key])), `${key} ${e[key]} is missing`);
  }
});
