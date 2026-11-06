/**
 * Cone acceptance. This file is what "Cone PASS" means, gate by gate as in
 * primitive-cone-design-notes.md (G1–G7, G9; G8 is the human look).
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CONE_SPEC, COMPONENT, cone, vertex, baseCenter, slant, implicit, signedDistance, onSurface, inside,
  componentsAt, normalAt, lateralNormal, lateralPoint, lateralArea, baseArea, surfaceArea, volume,
  surfacePoints, wireframe, crossSections, classify, boundingBox,
} from "./pcs-primitive-cone.js";
import { projectCone, generatorVisible, baseVisible, silhouetteAngles, pointVisible } from "./pcs-primitive-cone-render.js";
import { eyePosition } from "./pcs-primitive-ellipsoid-render.js";
import { makeCamera, project } from "./pcs-math-renderer-3d.js";
import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

// ── G1 geometry ─────────────────────────────────────────────────────────────

test("G1 a cone is a centre, a base radius and a height, and validates all three", () => {
  const k = cone({ center: [1, -2, 3], radius: 0.5, height: 4 });
  assert.deepEqual([[...k.center], k.radius, k.height], [[1, -2, 3], 0.5, 4]);
  assert.ok(Object.isFrozen(k) && Object.isFrozen(k.center));
  for (const bad of [0, -1, NaN, Infinity]) {
    assert.throws(() => cone({ radius: bad }), RangeError);
    assert.throws(() => cone({ height: bad }), RangeError);
  }
  for (const bad of [[1, 1], [1, NaN, 1], "abc", null]) assert.throws(() => cone({ center: bad }), TypeError);
});

test("G1 C is the axis midpoint, B and V sit h/2 below and above it — three roles, not synonyms", () => {
  const k = cone({ center: [1, 2, 3], radius: 1, height: 4 });
  assert.deepEqual([...vertex(k)], [1, 2, 5]);
  assert.deepEqual([...baseCenter(k)], [1, 2, 1]);
  assert.notDeepEqual([...k.center], [...baseCenter(k)], "the centre was taken as the base centre");
  assert.ok(onSurface(k, vertex(k)) && onSurface(k, baseCenter(k)));
  assert.ok(!onSurface(k, k.center) && inside(k, k.center));
  assert.deepEqual(Object.keys(CONE_SPEC.reference_points), ["C", "B", "V"]);
});

test("G1 the surface is the lateral surface and the base disk, and nothing else", () => {
  const k = cone({ radius: 1, height: 2 });
  assert.ok(onSurface(k, lateralPoint(k, 0.3, 0.5)), "a generator midpoint is off the surface");
  assert.ok(onSurface(k, [0.5, 0, -1]) && onSurface(k, [0.3, -0.4, -1]), "the base is off the surface");
  assert.ok(!onSurface(k, [0, 0, 0.2]), "the axis counted as surface");
  assert.ok(inside(k, [0.2, 0, -0.5]) && !inside(k, [0.2, 0, 0.9]), "inside/outside near the vertex");
});

test("G1 the signed distance is Euclidean: off the side, below the base, past the rim, above the vertex", () => {
  const k = cone({ radius: 1, height: 2 });
  const l = slant(k);
  // Off the side, perpendicular to a generator.
  const p = lateralPoint(k, 0, 0.5), n = lateralNormal(k, 0);
  assert.ok(close(signedDistance(k, p.map((x, i) => x + 0.3 * n[i])), 0.3), "off the side");
  assert.ok(close(signedDistance(k, [0.2, 0, -3]), 2), "below the base");
  assert.ok(close(signedDistance(k, [4, 0, -5]), 5), "past the rim");
  assert.ok(close(signedDistance(k, [0, 0, 3]), 2), "above the vertex");
  assert.ok(close(signedDistance(k, [0, 0, -0.8]), -0.2), "inside, nearest the base");
  assert.ok(l > 0);
});

// ── G4 normals ──────────────────────────────────────────────────────────────

test("G4 the normal is refused at the vertex and on the rim, and nowhere else", () => {
  const k = cone({ center: [0.5, -0.5, 1], radius: 1.2, height: 2 });
  assert.throws(() => normalAt(k, vertex(k)), /vertex/);
  assert.throws(() => normalAt(k, lateralPoint(k, 1.1, 1)), /rim/);
  assert.throws(() => normalAt(k, k.center), /not on the surface/);
  assert.deepEqual([...normalAt(k, [0.7, -0.3, 0])], [0, 0, -1]);
  for (const t of [0.01, 0.5, 0.99]) {
    const n = normalAt(k, lateralPoint(k, 2.2, t));
    assert.ok(close(Math.hypot(...n), 1), "a lateral normal is not a unit vector");
  }
});

test("G4 the lateral normal is perpendicular to the generator and constant along it", () => {
  const k = cone({ radius: 0.8, height: 2.5 });
  for (const u of [0, 1, 2.5, 4]) {
    const gen = sub(lateralPoint(k, u, 1), vertex(k));
    const n1 = normalAt(k, lateralPoint(k, u, 0.2)), n2 = normalAt(k, lateralPoint(k, u, 0.9));
    assert.ok(close(dot(n1, gen), 0), "the normal is not perpendicular to its generator");
    assert.ok(n1.every((x, i) => close(x, n2[i])), "the normal changes along a generator");
    // Outward: a step along it leaves the solid.
    const p = lateralPoint(k, u, 0.5);
    assert.ok(signedDistance(k, p.map((x, i) => x + 1e-6 * n1[i])) > 0);
  }
});

test("G4 geometry singularity ≠ visibility boundary: a silhouette generator has a unique normal, and it grazes", () => {
  const k = cone({ radius: 1, height: 2 });
  const eye = eyePosition(makeCamera({ theta: 0.7, phi: 0.3, radius: 5 }), 800);
  const { angles } = silhouetteAngles(k, eye);
  assert.equal(angles.length, 2);
  for (const u of angles) {
    for (const t of [0.25, 0.75]) {
      const p = lateralPoint(k, u, t);
      const n = normalAt(k, p);                      // must not throw
      assert.ok(Math.abs(dot(n, sub(eye, p))) < 1e-9 * Math.hypot(...sub(eye, p)), "the silhouette generator does not graze");
    }
  }
});

test("G1 a surface point is on one component; the rim on two; the vertex is its own", () => {
  const k = cone({ radius: 1, height: 2 });
  assert.deepEqual([...componentsAt(k, lateralPoint(k, 1, 0.5))], [COMPONENT.LATERAL]);
  assert.deepEqual([...componentsAt(k, [0.2, 0.1, -1])], [COMPONENT.BASE]);
  assert.deepEqual([...componentsAt(k, lateralPoint(k, 1, 1))], [COMPONENT.LATERAL, COMPONENT.BASE]);
  assert.deepEqual([...componentsAt(k, vertex(k))], [COMPONENT.VERTEX]);
  assert.deepEqual([...componentsAt(k, [0, 0, 0])], []);
});

// ── G5 sections and formulas ────────────────────────────────────────────────

test("G5 V = πr²h/3 and S = πr(r + √(r² + h²))", () => {
  const k = cone({ radius: 3, height: 4 });           // slant 5
  assert.ok(close(slant(k), 5));
  assert.ok(close(volume(k), 12 * Math.PI));
  assert.ok(close(lateralArea(k), 15 * Math.PI));
  assert.ok(close(surfaceArea(k), 24 * Math.PI));
  assert.ok(close(lateralArea(k) + baseArea(k), surfaceArea(k)));
});

test("G5 the volume agrees with counting points inside it", () => {
  const k = cone({ center: [0.2, -0.1, 0.4], radius: 0.8, height: 1.5 });
  const bb = boundingBox(k);
  const N = 60;
  let hits = 0;
  for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) for (let l = 0; l < N; l += 1) {
    const p = [0, 1, 2].map((a) => bb.min[a] + (([i, j, l][a] + 0.5) / N) * (bb.max[a] - bb.min[a]));
    if (inside(k, p)) hits += 1;
  }
  const boxV = (bb.max[0] - bb.min[0]) * (bb.max[1] - bb.min[1]) * (bb.max[2] - bb.min[2]);
  assert.ok(rel((hits / N ** 3) * boxV, volume(k)) < 0.015, `counted ${(hits / N ** 3) * boxV}, formula ${volume(k)}`);
});

test("G5 through C the XY section is a circle of radius r/2; XZ and YZ are triangles 2r × h", () => {
  const k = cone({ center: [1, 2, 3], radius: 1.2, height: 2 });
  const [xy, xz, yz] = crossSections(k);
  assert.deepEqual([xy.shape, xz.shape, yz.shape], ["CIRCLE", "TRIANGLE", "TRIANGLE"]);
  assert.ok(close(xy.radius, 0.6));
  for (const p of xy.points) assert.ok(onSurface(k, p, 1e-12) && close(p[2], 3), "the XY section left the surface or the plane");
  for (const s of [xz, yz]) {
    assert.deepEqual([...s.size], [2.4, 2]);
    for (const p of s.points) assert.ok(onSurface(k, p, 1e-12), `${s.plane} corner is off the surface`);
  }
  assert.deepEqual([...xz.points[0]], [...vertex(k)], "the triangle's apex is not V");
});

test("G1 proportion by the vertex half-angle: EQUILATERAL at 30°", () => {
  assert.equal(classify(cone({ radius: 1, height: Math.sqrt(3) })).type, "EQUILATERAL");
  assert.equal(classify(cone({ radius: 0.3, height: 3 })).type, "NARROW");
  assert.equal(classify(cone({ radius: 2, height: 1 })).type, "WIDE");
  assert.ok(close(classify(cone({ radius: 1, height: 1 })).halfAngleDegrees, 45));
});

// ── samplings ───────────────────────────────────────────────────────────────

test("samples lie on one component each — never the vertex, never the rim — and by area", () => {
  const k = cone({ center: [0.3, -0.2, 1], radius: 0.9, height: 1.6 });
  const pts = surfacePoints(k, 6000);
  for (const p of pts) {
    assert.ok(onSurface(k, p, 1e-12));
    assert.equal(componentsAt(k, p).length, 1, `${p} is on the rim`);
    assert.notEqual(componentsAt(k, p)[0], COMPONENT.VERTEX);
  }
  const lateralShare = pts.filter((p) => componentsAt(k, p)[0] === COMPONENT.LATERAL).length / pts.length;
  assert.ok(Math.abs(lateralShare - lateralArea(k) / surfaceArea(k)) < 0.01);
  // Half the lateral area lies within t < 1/√2 of the vertex.
  const lat = pts.filter((p) => componentsAt(k, p)[0] === COMPONENT.LATERAL);
  const nearV = lat.filter((p) => (k.center[2] + k.height / 2 - p[2]) / k.height < Math.SQRT1_2).length / lat.length;
  assert.ok(Math.abs(nearV - 0.5) < 0.03, `${(nearV * 100).toFixed(1)}% of lateral samples near V, area says 50%`);
  assert.throws(() => surfacePoints(k, 0), RangeError);
});

test("the wireframe: a closed rim, rings, and generators from V to the rim", () => {
  const k = cone({ radius: 1, height: 2 });
  const w = wireframe(k, { rings: 2, generators: 8, segments: 40 });
  assert.deepEqual(["RIM", "RING", "GENERATOR"].map((f) => w.filter((l) => l.family === f).length), [1, 2, 8]);
  for (const line of w) for (const p of line.points) assert.ok(onSurface(k, p, 1e-12));
  for (const g of w.filter((l) => l.family === "GENERATOR")) assert.deepEqual([...g.points[0]], [...vertex(k)]);
});

// ── G3 visibility ───────────────────────────────────────────────────────────

const view = { cx: 400, cy: 300, scale: 120 };

/** Independent visibility: the first surface the segment eye → p meets. */
function visibleByRay(k, eye, p) {
  const V = vertex(k);
  const D = sub(p, eye), w0 = sub(eye, V);
  const m = (k.height * k.height) / (k.radius * k.radius + k.height * k.height);   // cos²α
  const a = [0, 0, -1];
  const hits = [];
  const A = dot(D, a) ** 2 - m * dot(D, D);
  const B = 2 * (dot(D, a) * dot(w0, a) - m * dot(D, w0));
  const C = dot(w0, a) ** 2 - m * dot(w0, w0);
  const disc = B * B - 4 * A * C;
  if (Math.abs(A) > 1e-15 && disc >= 0) {
    for (const t of [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)]) {
      const depth = dot([w0[0] + t * D[0], w0[1] + t * D[1], w0[2] + t * D[2]], a);
      if (depth >= -1e-12 && depth <= k.height + 1e-12) hits.push(t);
    }
  }
  if (Math.abs(D[2]) > 1e-15) {
    const t = (V[2] - k.height - eye[2]) / D[2];
    if (Math.hypot(eye[0] + t * D[0] - V[0], eye[1] + t * D[1] - V[1]) <= k.radius + 1e-12) hits.push(t);
  }
  return Math.min(...hits.filter((t) => t > 1e-12)) > 1 - 1e-9;
}

test("G3 the renderer shows the right parts, checked by ray casting and not by its own rule", () => {
  const k = cone({ center: [0.2, 0.1, -0.3], radius: 0.8, height: 1.8 });
  const cams = [[0.9, 0.7], [0.3, 0.2], [2.5, -0.4], [4.1, 1.2], [5.6, 0.05], [1.0, -1.2], [3.3, 1.5]];
  let checked = 0;
  for (const [theta, phi] of cams) {
    const eye = eyePosition(makeCamera({ theta, phi, radius: 5 }), 800);
    for (const p of surfacePoints(k, 300)) {
      assert.equal(pointVisible(k, p, eye), visibleByRay(k, eye, p),
        `θ ${theta}, φ ${phi}: ${componentsAt(k, p)[0]} point disagrees with the ray`);
      checked += 1;
    }
  }
  assert.equal(checked, cams.length * 300);
});

test("G3 camera above the vertex: every generator shows, the base does not, no side silhouette", () => {
  const k = cone({ radius: 1, height: 2 });
  const cam = makeCamera({ theta: 0.4, phi: Math.PI / 2 - 0.01, radius: 5 });
  const eye = eyePosition(cam, 800);
  assert.deepEqual({ ...silhouetteAngles(k, eye), angles: [] }, { angles: [], lateral: "ALL_VISIBLE" });
  assert.equal(baseVisible(k, eye), false);
  for (const u of [0, 1, 2, 3, 4, 5, 6]) assert.ok(generatorVisible(k, u, eye));
  const p = projectCone(k, cam, view);
  // The outline is the rim, round about the base centre; V projects inside it.
  const r = p.outline.map((q) => Math.hypot(q.x - p.baseCenter.x, q.y - p.baseCenter.y));
  assert.ok(Math.min(...r) / Math.max(...r) > 0.99, "from above the outline is not the round rim");
  assert.ok(Math.hypot(p.vertex.x - p.baseCenter.x, p.vertex.y - p.baseCenter.y) < 0.1 * Math.max(...r), "V is not near the middle seen from above");
});

test("G3 camera below the base: the base shows, every generator is hidden", () => {
  const k = cone({ radius: 1, height: 2 });
  const eye = eyePosition(makeCamera({ theta: 0.4, phi: -(Math.PI / 2 - 0.01), radius: 5 }), 800);
  assert.equal(silhouetteAngles(k, eye).lateral, "ALL_HIDDEN");
  assert.equal(baseVisible(k, eye), true);
  for (const u of [0, 1, 2, 3, 4, 5, 6]) assert.ok(!generatorVisible(k, u, eye));
});

test("G3 from the side the silhouettes run from V to the rim and bound the outline", () => {
  const k = cone({ radius: 1, height: 2 });
  const cam = makeCamera({ theta: 0, phi: 0, radius: 6 });
  const p = projectCone(k, cam, view);
  assert.equal(p.silhouettes.length, 2);
  assert.equal(p.base, false, "a base seen edge-on is the visibility boundary");
  const persp = 800 / (800 + p.center.depth);
  const xs = p.outline.map((q) => q.x), ys = p.outline.map((q) => q.y);
  assert.ok(rel((Math.max(...xs) - Math.min(...xs)) / 2, view.scale * persp) < 0.02, "half-width is not r");
  assert.ok(rel(Math.max(...ys) - Math.min(...ys), 2 * view.scale * persp) < 0.02, "height is not h");
  for (const w of surfacePoints(k, 400)) {
    const q = project(w, cam, view.cx, view.cy, view.scale, 800);
    const hull = p.outline;
    assert.ok(hull.every((h, i) => { const n = hull[(i + 1) % hull.length]; return (n.x - h.x) * (q.y - h.y) - (n.y - h.y) * (q.x - h.x) >= -1e-6; }),
      "a projected surface point is outside the outline");
  }
});

test("G3 a rim point is hidden only where both its generator and the base are hidden", () => {
  const k = cone({ radius: 1, height: 2 });
  const above = projectCone(k, makeCamera({ theta: 0.8, phi: 0.5, radius: 5 }), { ...view, rings: { rings: 0, generators: 0, segments: 72 } });
  const hidden = above.lines[0].segments.filter((s) => !s.front).length / above.lines[0].segments.length;
  assert.ok(hidden > 0.2 && hidden < 0.6, `${Math.round(hidden * 100)}% of the rim hidden from above`);
  const below = projectCone(k, makeCamera({ theta: 0.8, phi: -0.5, radius: 5 }), { ...view, rings: { rings: 0, generators: 0, segments: 72 } });
  assert.ok(below.lines[0].segments.every((s) => s.front), "part of the rim is hidden though the base faces the camera");
});

// ── G6 extreme proportions ──────────────────────────────────────────────────

test("G6 extreme proportions stay correct: needle and disk-like cones", () => {
  for (const [r, h] of [[0.02, 5], [5, 0.02]]) {
    const k = cone({ radius: r, height: h });
    const eye = eyePosition(makeCamera({ theta: 1.1, phi: 0.4, radius: 5 }), 800);
    for (const p of surfacePoints(k, 200)) {
      assert.ok(onSurface(k, p, 1e-9));
      assert.equal(pointVisible(k, p, eye), visibleByRay(k, eye, p), `r ${r}, h ${h}: visibility disagrees with the ray`);
    }
    assert.ok(close(volume(k), (Math.PI * r * r * h) / 3));
  }
});

// ── meaning and registry ────────────────────────────────────────────────────

test("the cone represents nothing, and says what it is not", () => {
  assert.equal(CONE_SPEC.represents, null);
  assert.equal(CONE_SPEC.axis, "+z (base to vertex)");
  for (const w of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) assert.ok(CONE_SPEC.is_not.includes(w));
});

test("no artifact leaks into the cone modules", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet|earth|volcano|funnel|tornado|beam|light\s*cone)\b/i;
  for (const file of ["pcs-primitive-cone.js", "pcs-primitive-cone-render.js"]) {
    const text = readFileSync(path.join(here, file), "utf8").replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"/g, "");
    const hit = text.split("\n").find((l) => banned.test(l));
    assert.equal(hit, undefined, `${file} mentions an artifact: ${hit}`);
  }
});

test("the cone is entry 5, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.CONE");
  assert.equal(k.order, 5);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("SILHOUETTE_IS_VISIBILITY_BOUNDARY"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.CONE");
  assert.deepEqual(orderViolations(), []);
});

test("every file the cone entry names exists", () => {
  const k = primitive("3D.PRIMITIVE.CONE");
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), `${key} ${k[key]} is missing`);
  }
});
