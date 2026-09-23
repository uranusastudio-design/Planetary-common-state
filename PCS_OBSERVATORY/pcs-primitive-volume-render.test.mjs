/**
 * The solid renderer: a region drawn as filled, a boundary drawn beside it,
 * and a cut that is a way of looking, not a change to the solid (G16).
 */

import test from "node:test";
import assert from "node:assert/strict";

import { implicitSolid, voxelize, tetCube, bRepSolid, volume, interpenetratingBoundary } from "./pcs-primitive-volume.js";
import { projectSolid, drawSolid, interiorTest } from "./pcs-primitive-volume-render.js";
import { meshFamily } from "./pcs-primitive-mesh.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const cam = makeCamera({ theta: 0.6, phi: 0.4 });
const view = { cx: 200, cy: 200, scale: 120 };
const recorder = () => {
  const calls = {};
  const ctx = new Proxy({}, { get: (_, k) => (typeof k === "string" && /^[a-z]/.test(k) ? () => { calls[k] = (calls[k] || 0) + 1; } : undefined), set: () => true });
  return { ctx, calls };
};

test("each representation answers 'inside?' itself, and the answers agree on one ball", () => {
  const ball = implicitSolid("BALL", { radius: 1 });
  const tests = [interiorTest(ball), interiorTest(voxelize(ball, { counts: [40, 40, 40] })), interiorTest(bRepSolid(meshFamily("ICOSPHERE", { subdivisions: 2, radius: 1 })))];
  for (const p of [[0, 0, 0], [0.5, 0.2, 0.1], [0.9, 0, 0], [2, 0, 0], [0, 1.4, 0]]) {
    const said = tests.map((f) => f(p));
    assert.ok(said.every((x) => x === said[0]), `disagreement at ${p.join(", ")}: ${said.join(", ")}`);
  }
});

test("a solid is drawn filled: interior samples, not a shell", () => {
  const p = projectSolid(implicitSolid("BALL", { radius: 1 }), cam, { ...view, samples: 12 });
  assert.ok(p.sampled > 500, `only ${p.sampled} interior samples`);
  assert.equal(p.shown, p.sampled, "nothing is hidden without a cut");
  for (let i = 1; i < p.points.length; i += 1) assert.ok(p.points[i - 1].depth >= p.points[i].depth, "samples are painted far to near");
  assert.ok(p.lines.length > 0, "the bounding box of an implicit solid is drawn beside its interior");
  assert.ok(p.centroid);
});

test("G16 a cut hides samples and changes nothing about the solid", () => {
  const solid = implicitSolid("BALL", { radius: 1 });
  const before = volume(solid).value;
  const whole = projectSolid(solid, cam, { ...view, samples: 12 });
  const halved = projectSolid(solid, cam, { ...view, samples: 12, cut: { axis: 2, at: 0 } });
  assert.equal(halved.sampled, whole.sampled, "the cut must not change what the solid is");
  assert.ok(halved.shown < whole.shown && halved.shown > 0);
  assert.equal(halved.cutPlane.hidden, whole.sampled - halved.shown);
  assert.equal(volume(solid).value, before, "the reported volume must not come from what is visible");
  const { ctx } = recorder();
  drawSolid(ctx, halved);
  assert.equal(volume(solid).value, before);
});

test("a refused solid draws nothing and says why", () => {
  const refused = bRepSolid(interpenetratingBoundary());
  const p = projectSolid(refused, cam, view);
  assert.equal(p.refused, true);
  assert.equal(p.points.length, 0);
  assert.equal(p.lines.length, 0);
  assert.ok(p.reason);
  const { ctx, calls } = recorder();
  drawSolid(ctx, p);
  assert.deepEqual(calls, {}, "a refused solid must not be painted at all");
});

test("the boundary is drawn as lines, and the interior as points — never the same thing", () => {
  const brep = bRepSolid(meshFamily("TETRAHEDRON"));
  const p = projectSolid(brep, cam, { ...view, samples: 10 });
  assert.equal(p.lines.length, 6, "a tetrahedron's six edges");
  assert.ok(p.points.length > 0);
  const noBoundary = projectSolid(brep, cam, { ...view, samples: 10, boundary: false });
  assert.equal(noBoundary.lines.length, 0);
  assert.equal(noBoundary.points.length, p.points.length, "hiding the boundary does not change the interior");
});

test("every representation can be drawn, and drawing paints points and lines", () => {
  const ball = implicitSolid("BALL", { radius: 1 });
  for (const s of [ball, voxelize(ball, { counts: [10, 10, 10] }), tetCube(), bRepSolid(meshFamily("ICOSPHERE", { subdivisions: 1 }))]) {
    const p = projectSolid(s, cam, { ...view, samples: 9 });
    assert.ok(p.points.length > 0, `${s.representation} drew no interior`);
    const { ctx, calls } = recorder();
    drawSolid(ctx, p);
    assert.ok(calls.fill >= p.points.length, `${s.representation} painted no samples`);
  }
});
