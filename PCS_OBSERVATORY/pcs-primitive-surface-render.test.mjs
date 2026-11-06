/**
 * The surface renderer: what it marks, what it refuses to draw, and that
 * drawing never changes the geometry (gate G12).
 */

import test from "node:test";
import assert from "node:assert/strict";

import { parametricSurface, implicitSurface, parametricAt, SINGULARITY } from "./pcs-primitive-surface.js";
import { projectSurface, drawSurface } from "./pcs-primitive-surface-render.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";

const cam = makeCamera({ theta: 0.6, phi: 0.35 });
const view = { cx: 200, cy: 200, scale: 120 };
const recorder = () => {
  const calls = {};
  const ctx = new Proxy({}, { get: (_, k) => (typeof k === "string" && /^[a-z]/.test(k) ? () => { calls[k] = (calls[k] || 0) + 1; } : undefined), set: () => true });
  return { ctx, calls };
};

test("the sphere's poles are marked as the chart's refusal, not the surface's", () => {
  const p = projectSurface(parametricSurface("SPHERE"), cam, view);
  assert.equal(p.marks.length, 2);
  for (const m of p.marks) {
    assert.equal(m.reason, SINGULARITY.PARAMETERIZATION_SINGULAR);
    assert.equal(m.geometry, SINGULARITY.GEOMETRICALLY_REGULAR);
  }
});

test("the same sphere given implicitly has no refusal at its poles", () => {
  assert.equal(projectSurface(implicitSurface("IMPLICIT_SPHERE"), cam, view).marks.length, 0);
});

test("the cone's apex is marked once, as a geometric singularity", () => {
  const p = projectSurface(implicitSurface("IMPLICIT_CONE"), cam, view);
  assert.equal(p.marks.length, 1);
  assert.equal(p.marks[0].geometry, SINGULARITY.GEOMETRIC_SINGULARITY);
  assert.equal(p.marks[0].reason, SINGULARITY.IMPLICIT_REGULARITY_FAILED);
});

test("normals are drawn only where the surface gives one", () => {
  for (const s of [parametricSurface("SPHERE"), parametricSurface("TORUS"), implicitSurface("IMPLICIT_CONE")]) {
    const p = projectSurface(s, cam, { ...view, normals: 5 });
    assert.ok(p.normals.length > 0 && p.normals.length <= 25);
    for (const a of p.normals) assert.ok(Number.isFinite(a.tip.x) && Number.isFinite(a.tip.y));
  }
  assert.equal(projectSurface(parametricSurface("TORUS"), cam, view).normals.length, 0, "normals appeared without being asked for");
});

test("on the Möbius strip the carried normal comes back reversed, and only there", () => {
  const m = projectSurface(parametricSurface("MOBIUS"), cam, { ...view, loop: true });
  assert.ok(m.reversal);
  assert.ok(Math.abs(m.reversal.endDotStart + 1) < 1e-6);
  assert.ok(m.reversal.glyphs[0].start && m.reversal.glyphs.at(-1).end);
  for (const f of ["SPHERE", "CYLINDER", "TORUS"]) assert.equal(projectSurface(parametricSurface(f), cam, { ...view, loop: true }).reversal, null, f);
});

test("G12 line density, fitting and drawing leave the geometry unchanged", () => {
  const s = parametricSurface("TORUS", { majorRadius: 3, minorRadius: 1 });
  const before = parametricAt(s, 0.4, 0.9);
  const coarse = projectSurface(s, cam, { ...view, lines: { u: 4, v: 4, samples: 8 } });
  const fine = projectSurface(s, cam, { ...view, lines: { u: 40, v: 40, samples: 128 }, normals: 6, loop: true });
  assert.ok(fine.segments.length > coarse.segments.length);
  const { ctx } = recorder();
  drawSurface(ctx, fine);
  assert.deepEqual(parametricAt(s, 0.4, 0.9), before);
});

test("segments are painted far to near", () => {
  const p = projectSurface(parametricSurface("SPHERE"), cam, view);
  for (let i = 1; i < p.segments.length; i += 1) assert.ok(p.segments[i - 1].depth >= p.segments[i].depth);
});

test("a geometric singularity is drawn with a cross, a chart's refusal without", () => {
  const cone = recorder(), sphere = recorder();
  drawSurface(cone.ctx, projectSurface(implicitSurface("IMPLICIT_CONE"), cam, { ...view, lines: { u: 1, v: 1, samples: 1 } }));
  drawSurface(sphere.ctx, projectSurface(parametricSurface("SPHERE"), cam, { ...view, lines: { u: 1, v: 1, samples: 1 } }));
  assert.equal(cone.calls.arc, 1);
  assert.equal(sphere.calls.arc, 2);
  // Four one-segment lines each; a ring is an arc with no moveTo; the cross adds two strokes.
  assert.equal(cone.calls.moveTo - 4, 2, "the cone's apex lost its cross");
  assert.equal(sphere.calls.moveTo - 4, 0, "a pole was drawn as a geometric singularity");
});
