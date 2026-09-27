/**
 * Cylinder acceptance. This file is what "Cylinder PASS" means.
 *
 * Five groups: the definition is exactly ρ ≤ r, |z| ≤ h/2 and nothing more;
 * the three components have the right normals and the rims refuse one; the
 * measures and samplings hold; the projection shows the right parts —
 * checked against ray casting, not the renderer's own rule — with the
 * silhouette rulings where the closed form says; and the primitive carries no
 * meaning of its own.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  CYLINDER_SPEC, COMPONENT, cylinder, implicit, signedDistance, onSurface, inside, componentsAt, normalAt,
  lateralPoint, lateralArea, capArea, surfaceArea, volume, surfacePoints, wireframe, crossSections, classify, boundingBox,
} from "./pcs-primitive-cylinder.js";
import {
  projectCylinder, lateralVisible, capVisible, silhouetteAngles, pointVisible,
} from "./pcs-primitive-cylinder-render.js";
import { eyePosition } from "./pcs-primitive-ellipsoid-render.js";
import { makeCamera, project } from "./pcs-math-renderer-3d.js";
import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
const rel = (a, b) => Math.abs(a - b) / Math.abs(b);

// ── definition ──────────────────────────────────────────────────────────────

test("a cylinder is a centre, a radius and a full height, and validates all three", () => {
  const k = cylinder({ center: [1, -2, 3], radius: 0.5, height: 4 });
  assert.deepEqual([...k.center], [1, -2, 3]);
  assert.equal(k.radius, 0.5);
  assert.equal(k.height, 4);
  assert.ok(Object.isFrozen(k) && Object.isFrozen(k.center));
  for (const bad of [0, -1, NaN, Infinity]) {
    assert.throws(() => cylinder({ radius: bad }), RangeError, `radius ${bad} was accepted`);
    assert.throws(() => cylinder({ height: bad }), RangeError, `height ${bad} was accepted`);
  }
  for (const bad of [[1, 1], [1, NaN, 1], "abc", null]) assert.throws(() => cylinder({ center: bad }), TypeError);
});

test("the height is the full axis: the caps sit at cz ± h/2, and the axis is z", () => {
  const k = cylinder({ radius: 1, height: 2 });
  assert.ok(onSurface(k, [0, 0, 1]) && onSurface(k, [0, 0, -1]), "the caps are not at ± h/2");
  assert.ok(!onSurface(k, [0, 0, 2]), "z = h is on the surface, so h was read as a half-height");
  assert.ok(onSurface(k, [1, 0, 0.3]) && onSurface(k, [0, -1, -0.9]), "the lateral surface is not at ρ = r");
  assert.ok(!onSurface(k, [0, 0, 0]) && inside(k, [0.5, 0.5, 0.5]) && !inside(k, [0.8, 0.8, 0]));
  assert.equal(implicit(k, [0, 0, 0]), -1);
});

test("the signed distance is Euclidean: off the side, off a cap, and past a rim", () => {
  const k = cylinder({ center: [1, 1, 1], radius: 1, height: 2 });
  assert.ok(close(signedDistance(k, [1, 1, 1]), -1));
  assert.ok(close(signedDistance(k, [4, 1, 1]), 2), "off the side");
  assert.ok(close(signedDistance(k, [1, 1, 5]), 3), "off a cap");
  assert.ok(close(signedDistance(k, [4, 1, 5]), Math.hypot(2, 3)), "past the rim");
  assert.ok(close(signedDistance(k, [1.5, 1, 1]), -0.5));
});

// ── components and normals ──────────────────────────────────────────────────

test("each surface point is on one component, a rim point on two", () => {
  const k = cylinder({ radius: 1, height: 2 });
  assert.deepEqual([...componentsAt(k, [1, 0, 0.2])], [COMPONENT.LATERAL]);
  assert.deepEqual([...componentsAt(k, [0.3, 0.2, 1])], [COMPONENT.TOP_CAP]);
  assert.deepEqual([...componentsAt(k, [0.3, 0.2, -1])], [COMPONENT.BOTTOM_CAP]);
  assert.deepEqual([...componentsAt(k, [0, 1, 1])], [COMPONENT.LATERAL, COMPONENT.TOP_CAP]);
  assert.deepEqual([...componentsAt(k, [0.2, 0.2, 0.2])], []);
});

test("the lateral normal is horizontal and radial; the caps are ± z; a rim refuses one", () => {
  const k = cylinder({ center: [1, 2, 3], radius: 2, height: 1 });
  const p = lateralPoint(k, 0.7, 0.3);
  const n = normalAt(k, p);
  assert.ok(close(n[0], Math.cos(0.7)) && close(n[1], Math.sin(0.7)) && n[2] === 0, `lateral normal ${n}`);
  assert.deepEqual([...normalAt(k, [1.5, 2.2, 3.5])], [0, 0, 1]);
  assert.deepEqual([...normalAt(k, [0.5, 1.8, 2.5])], [0, 0, -1]);
  assert.throws(() => normalAt(k, lateralPoint(k, 1.1, 0.5)), /rim/);
  assert.throws(() => normalAt(k, [1, 2, 3]), /not on the surface/);
});

test("the proportion is named by h against the diameter", () => {
  assert.deepEqual({ ...classify(cylinder({ radius: 1, height: 2 })) }, { type: "EQUILATERAL", aspect: 1 });
  assert.equal(classify(cylinder({ radius: 0.2, height: 3 })).type, "ELONGATED");
  assert.equal(classify(cylinder({ radius: 2, height: 0.1 })).type, "FLAT");
  // The limits are named, and refused as cylinders.
  assert.deepEqual(Object.keys(CYLINDER_SPEC.limits), ["DISK", "SEGMENT"]);
  assert.throws(() => cylinder({ height: 0 }));
  assert.throws(() => cylinder({ radius: 0 }));
});

// ── measures ────────────────────────────────────────────────────────────────

test("V = πr²h and S = 2πr² + 2πrh = 2πr(r + h)", () => {
  const k = cylinder({ radius: 1, height: 2 });
  assert.ok(close(volume(k), 2 * Math.PI), `V ${volume(k)}`);
  assert.ok(close(surfaceArea(k), 6 * Math.PI), `S ${surfaceArea(k)}`);
  const k2 = cylinder({ radius: 0.7, height: 3.1 });
  assert.ok(close(surfaceArea(k2), 2 * Math.PI * 0.7 * (0.7 + 3.1)));
  assert.ok(close(lateralArea(k2) + 2 * capArea(k2), surfaceArea(k2)));
  // Height scales the volume linearly, the radius quadratically.
  assert.ok(close(volume(cylinder({ radius: 0.7, height: 6.2 })), 2 * volume(k2)));
  assert.ok(close(volume(cylinder({ radius: 1.4, height: 3.1 })), 4 * volume(k2)));
});

test("the volume agrees with counting points inside it", () => {
  const k = cylinder({ center: [0.2, -0.1, 0.4], radius: 0.8, height: 1.5 });
  const bb = boundingBox(k);
  const N = 60;
  let hits = 0;
  for (let i = 0; i < N; i += 1) for (let j = 0; j < N; j += 1) for (let l = 0; l < N; l += 1) {
    const p = [0, 1, 2].map((a, idx) => bb.min[idx] + (([i, j, l][idx] + 0.5) / N) * (bb.max[idx] - bb.min[idx]));
    if (inside(k, p)) hits += 1;
  }
  const boxV = (bb.max[0] - bb.min[0]) * (bb.max[1] - bb.min[1]) * (bb.max[2] - bb.min[2]);
  assert.ok(rel((hits / N ** 3) * boxV, volume(k)) < 0.01, `counted ${(hits / N ** 3) * boxV}, formula ${volume(k)}`);
});

test("the bounding box is ± r across and ± h/2 along the axis", () => {
  const bb = boundingBox(cylinder({ center: [1, 2, 3], radius: 0.5, height: 4 }));
  assert.deepEqual([...bb.min], [0.5, 1.5, 1]);
  assert.deepEqual([...bb.max], [1.5, 2.5, 5]);
});

// ── samplings ───────────────────────────────────────────────────────────────

test("sampled points lie on the surface, on exactly one component, never on a rim", () => {
  const k = cylinder({ center: [0.3, -0.2, 1], radius: 0.6, height: 1.8 });
  const pts = surfacePoints(k, 800);
  assert.equal(pts.length, 800);
  for (const p of pts) {
    assert.ok(onSurface(k, p, 1e-12), `${p} is off the surface`);
    assert.equal(componentsAt(k, p).length, 1, `${p} is on a rim`);
  }
  assert.equal(surfacePoints(k, 1).length, 1);
  assert.throws(() => surfacePoints(k, 0), RangeError);
});

test("the sampling is even by area: the side and each cap get their share", () => {
  const k = cylinder({ radius: 1, height: 0.6 });
  const pts = surfacePoints(k, 6000);
  const share = (c) => pts.filter((p) => componentsAt(k, p)[0] === c).length / pts.length;
  const S = surfaceArea(k);
  assert.ok(Math.abs(share(COMPONENT.LATERAL) - lateralArea(k) / S) < 0.01);
  assert.ok(Math.abs(share(COMPONENT.TOP_CAP) - capArea(k) / S) < 0.01);
  assert.ok(Math.abs(share(COMPONENT.BOTTOM_CAP) - capArea(k) / S) < 0.01);
});

test("on a cap the sampling is even by area, not crowded at the centre", () => {
  const k = cylinder({ radius: 1, height: 0.2 });
  const cap = surfacePoints(k, 8000).filter((p) => componentsAt(k, p)[0] === COMPONENT.TOP_CAP);
  // Half the disk's area lies within r/√2.
  const inner = cap.filter((p) => Math.hypot(p[0], p[1]) < Math.SQRT1_2).length / cap.length;
  assert.ok(Math.abs(inner - 0.5) < 0.03, `${(inner * 100).toFixed(1)}% of cap samples are inside r/√2, area says 50%`);
});

test("the sampling is deterministic and moves with the centre", () => {
  const a = surfacePoints(cylinder({ radius: 0.6, height: 2 }), 300);
  const b = surfacePoints(cylinder({ radius: 0.6, height: 2 }), 300);
  assert.deepEqual(a.map((p) => [...p]), b.map((p) => [...p]));
  const moved = surfacePoints(cylinder({ center: [5, -3, 2], radius: 0.6, height: 2 }), 300);
  for (let i = 0; i < a.length; i += 1) assert.ok(close(moved[i][0] - a[i][0], 5) && close(moved[i][2] - a[i][2], 2));
});

test("the wireframe: two closed rims, rings on the side, rulings from rim to rim", () => {
  const k = cylinder({ center: [0, 1, -0.5], radius: 0.8, height: 1.6 });
  const w = wireframe(k, { rings: 2, rulings: 8, segments: 40 });
  assert.equal(w.filter((l) => l.family === "RIM").length, 2);
  assert.equal(w.filter((l) => l.family === "RING").length, 2);
  assert.equal(w.filter((l) => l.family === "RULING").length, 8);
  for (const line of w) {
    for (const p of line.points) assert.ok(onSurface(k, p, 1e-12));
    if (line.family !== "RULING") {
      const f = line.points[0], l = line.points[line.points.length - 1];
      assert.ok(close(f[0], l[0]) && close(f[1], l[1]), `${line.family} is open`);
    }
  }
  for (const r of w.filter((l) => l.family === "RIM")) for (const p of r.points) assert.equal(componentsAt(k, p).length, 2);
});

test("across the axis the section is a circle; along it, a 2r × h rectangle", () => {
  const k = cylinder({ center: [1, 2, 3], radius: 0.5, height: 2 });
  const [xy, xz, yz] = crossSections(k);
  assert.deepEqual([xy.shape, xz.shape, yz.shape], ["CIRCLE", "RECTANGLE", "RECTANGLE"]);
  for (const p of xy.points) assert.ok(close(Math.hypot(p[0] - 1, p[1] - 2), 0.5) && close(p[2], 3));
  assert.deepEqual([...xz.size], [1, 2]);
  for (const s of [xz, yz]) for (const p of s.points) assert.ok(onSurface(k, p, 1e-12), `${s.plane} corner is off the surface`);
});

// ── projection ──────────────────────────────────────────────────────────────

const view = { cx: 400, cy: 300, scale: 120 };

/** Independent visibility: the first surface the segment eye → p crosses. */
function visibleByRay(k, eye, p) {
  const d = p.map((x, i) => x - eye[i]);
  const o = eye.map((x, i) => x - k.center[i]);
  const hits = [];
  // Lateral: (ox + t dx)² + (oy + t dy)² = r², with |z| ≤ h/2 at the hit.
  const A = d[0] * d[0] + d[1] * d[1];
  const B = 2 * (o[0] * d[0] + o[1] * d[1]);
  const C = o[0] * o[0] + o[1] * o[1] - k.radius * k.radius;
  const disc = B * B - 4 * A * C;
  if (A > 1e-15 && disc >= 0) {
    for (const t of [(-B - Math.sqrt(disc)) / (2 * A), (-B + Math.sqrt(disc)) / (2 * A)]) {
      if (Math.abs(o[2] + t * d[2]) <= k.height / 2 + 1e-12) hits.push(t);
    }
  }
  // Caps: z = ± h/2, with ρ ≤ r at the hit.
  if (Math.abs(d[2]) > 1e-15) {
    for (const zc of [k.height / 2, -k.height / 2]) {
      const t = (zc - o[2]) / d[2];
      if (Math.hypot(o[0] + t * d[0], o[1] + t * d[1]) <= k.radius + 1e-12) hits.push(t);
    }
  }
  const first = Math.min(...hits.filter((t) => t > 1e-12));
  return first > 1 - 1e-9;
}

test("the renderer shows the right parts, checked by ray casting and not by its own rule", () => {
  const k = cylinder({ center: [0.2, 0.1, -0.3], radius: 0.7, height: 1.8 });
  const cams = [[0.9, 0.7], [0.3, 0.2], [2.5, -0.4], [4.1, 1.2], [5.6, 0.05], [1.0, 1.52]];
  let checked = 0;
  for (const [theta, phi] of cams) {
    const eye = eyePosition(makeCamera({ theta, phi, radius: 5 }), 800);
    for (const p of surfacePoints(k, 300)) {
      assert.equal(pointVisible(k, p, eye), visibleByRay(k, eye, p),
        `at θ ${theta}, φ ${phi}: ${componentsAt(k, p)[0]} point ${p.map((x) => x.toFixed(3))} disagrees with the ray`);
      checked += 1;
    }
  }
  assert.equal(checked, cams.length * 300);
});

test("seen from above, the top cap shows and the bottom does not; level, neither cap shows", () => {
  const k = cylinder({ radius: 1, height: 2 });
  const above = projectCylinder(k, makeCamera({ theta: 0.6, phi: 0.4, radius: 5 }), view);
  assert.deepEqual({ ...above.caps }, { top: true, bottom: false });
  const below = projectCylinder(k, makeCamera({ theta: 0.6, phi: -0.4, radius: 5 }), view);
  assert.deepEqual({ ...below.caps }, { top: false, bottom: true });
  const level = projectCylinder(k, makeCamera({ theta: 0.6, phi: 0, radius: 5 }), view);
  assert.deepEqual({ ...level.caps }, { top: false, bottom: false }, "a cap seen edge-on is the visibility boundary");
});

test("the silhouette rulings sit where the lateral surface turns away", () => {
  const k = cylinder({ center: [0.3, -0.2, 0], radius: 0.8, height: 1.6 });
  const eye = eyePosition(makeCamera({ theta: 1.3, phi: 0.3, radius: 5 }), 800);
  const sil = silhouetteAngles(k, eye);
  assert.equal(sil.length, 2);
  for (const u of sil) {
    // Exactly grazing: n·(eye − p) = 0.
    const p = lateralPoint(k, u, 0);
    const g = Math.cos(u) * (eye[0] - p[0]) + Math.sin(u) * (eye[1] - p[1]);
    assert.ok(Math.abs(g) < 1e-9, `the silhouette at ${u} is not grazing (${g})`);
    // Just either side, one visible and one not.
    assert.notEqual(lateralVisible(k, u - 1e-4, eye), lateralVisible(k, u + 1e-4, eye));
  }
});

test("the outline is bounded by the silhouettes and the rims, with the extents r and h give", () => {
  const k = cylinder({ radius: 1, height: 2 });
  const p = projectCylinder(k, makeCamera({ theta: 0, phi: 0, radius: 6 }), view);
  const persp = 800 / (800 + p.center.depth);
  const xs = p.outline.map((q) => q.x), ys = p.outline.map((q) => q.y);
  // Level and side-on the outline is the 2r × h rectangle, up to perspective.
  assert.ok(rel((Math.max(...xs) - Math.min(...xs)) / 2, view.scale * persp) < 0.01, "half-width is not r");
  assert.ok(rel((Math.max(...ys) - Math.min(...ys)) / 2, 1 * view.scale * persp) < 0.01, "half-height is not h/2");
  // Every projected surface point is inside the outline.
  const hull = p.outline;
  for (const w of surfacePoints(k, 400)) {
    const q = project(w, makeCamera({ theta: 0, phi: 0, radius: 6 }), view.cx, view.cy, view.scale, 800);
    const ok = hull.every((h, i) => {
      const n = hull[(i + 1) % hull.length];
      return (n.x - h.x) * (q.y - h.y) - (n.y - h.y) * (q.x - h.x) >= -1e-6;
    });
    assert.ok(ok, "a projected surface point is outside the outline");
  }
});

test("looking down the axis there is no side silhouette and the outline is the rim", () => {
  const k = cylinder({ radius: 1, height: 1 });
  const cam = makeCamera({ theta: 0, phi: Math.PI / 2 - 1e-6, radius: 5 });
  const eye = eyePosition(cam, 800);
  assert.equal(silhouetteAngles(k, eye).length, 0);
  const p = projectCylinder(k, cam, view);
  assert.deepEqual({ ...p.caps }, { top: true, bottom: false });
  const side = p.lines.filter((l) => l.family === "RULING").flatMap((l) => l.segments);
  assert.ok(side.every((s) => !s.front), "a ruling is visible looking straight down the barrel");
  const r = p.outline.map((q) => Math.hypot(q.x - p.topCenter.x, q.y - p.topCenter.y));
  assert.ok(Math.min(...r) / Math.max(...r) > 0.99, "the outline is not the round top rim");
});

test("a rim is hidden only where both the side and its cap are hidden", () => {
  const k = cylinder({ radius: 1, height: 2 });
  const cam = makeCamera({ theta: 0.8, phi: 0.5, radius: 5 });
  const p = projectCylinder(k, cam, { ...view, rings: { rings: 0, rulings: 0, segments: 72 } });
  const top = p.lines.find((l) => l.position === "TOP"), bottom = p.lines.find((l) => l.position === "BOTTOM");
  assert.ok(top.segments.every((s) => s.front), "part of the top rim is hidden though the top cap is visible");
  const hidden = bottom.segments.filter((s) => !s.front).length / bottom.segments.length;
  assert.ok(hidden > 0.35 && hidden < 0.65, `${Math.round(hidden * 100)}% of the bottom rim is hidden`);
});

test("the point cloud and the sections are only computed when asked for", () => {
  const k = cylinder({ radius: 0.7, height: 1.4 });
  const cam = makeCamera({ theta: 0.5, phi: 0.3, radius: 4 });
  const plain = projectCylinder(k, cam, view);
  assert.deepEqual([plain.cloud.length, plain.sections.length], [0, 0]);
  const full = projectCylinder(k, cam, { ...view, cloud: 200, sections: true });
  assert.equal(full.cloud.length, 200);
  assert.ok(full.cloud.some((c) => c.front) && full.cloud.some((c) => !c.front));
  assert.deepEqual(full.sections.map((s) => s.shape), ["CIRCLE", "RECTANGLE", "RECTANGLE"]);
});

// ── meaning ─────────────────────────────────────────────────────────────────

test("the cylinder represents nothing, and says what it is not", () => {
  assert.equal(CYLINDER_SPEC.represents, null);
  assert.equal(CYLINDER_SPEC.dimension, 3);
  assert.equal(CYLINDER_SPEC.axis, "z");
  for (const w of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) assert.ok(CYLINDER_SPEC.is_not.includes(w));
});

test("no artifact leaks into the cylinder modules", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet|earth|pipe|tube|column|tree|trunk|vortex)\b/i;
  for (const file of ["pcs-primitive-cylinder.js", "pcs-primitive-cylinder-render.js"]) {
    const text = readFileSync(path.join(here, file), "utf8")
      .replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"/g, "");
    const hit = text.split("\n").find((l) => banned.test(l));
    assert.equal(hit, undefined, `${file} mentions an artifact: ${hit}`);
  }
});

// ── registry ────────────────────────────────────────────────────────────────

test("the cylinder is entry 4, frozen with its boundaries recorded", () => {
  const k = primitive("3D.PRIMITIVE.CYLINDER");
  assert.equal(k.order, 4);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.deepEqual([...k.known_boundaries], ["RIM_NORMAL_NOT_UNIQUE", "GRAZING_CAP", "DEGENERATE_LIMITS_REFUSED"]);
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.CYLINDER");
  assert.deepEqual(orderViolations(), []);
});

test("every file the cylinder entry names exists", () => {
  const k = primitive("3D.PRIMITIVE.CYLINDER");
  for (const key of ["module", "renderer", "acceptance", "preview"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), `${key} ${k[key]} is missing`);
  }
});
