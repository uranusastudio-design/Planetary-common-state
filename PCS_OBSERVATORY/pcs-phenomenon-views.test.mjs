/**
 * Natural phenomena reduced to line families.
 *
 * The assertion that carries this file is that a shared rule is a claim about
 * shape and stops there. Lightning, a river network and leaf venation are
 * drawn by one rule, and the grouping says they are the same figure — not that
 * they branch for the same reason. Every other correspondence in this project
 * that turned out to be false was false at exactly that step.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { PHENOMENON_VIEWS, RULE, runPhenomenonViews, sharedStructure } from "./pcs-phenomenon-views.js";
import { renderSketchSvg } from "./pcs-geometry-svg.js";
import { COMPOSITE, PRIMITIVE, closedOrbit, branching, converging, periodicWave, point } from "./pcs-geometry-primitives.js";

test("every phenomenon view draws completely", () => {
  for (const view of runPhenomenonViews()) {
    const { refused, complete } = renderSketchSvg(view.sketch);
    assert.deepEqual(refused, [], `${view.id} (${view.name_zh}) could not be drawn: ${refused.join(", ")}`);
    assert.equal(complete, true);
  }
});

test("every view declares a rule from the vocabulary", () => {
  const rules = new Set(Object.values(RULE));
  for (const view of PHENOMENON_VIEWS) {
    assert.ok(rules.has(view.rule), `${view.id} declares an unknown rule ${view.rule}`);
    assert.ok(view.name_zh, `${view.id} has no Chinese name`);
  }
});

test("a shared rule claims shape and refuses mechanism", () => {
  const groups = sharedStructure();
  // Membership is pinned by the branching-family test below. What is pinned
  // here is the claim itself, for every family: adding a member must not be
  // able to widen what the grouping asserts.
  for (const group of groups) {
    assert.equal(group.claim, "same geometric rule");
    assert.match(group.does_not_claim, /mechanism/);
    assert.match(group.does_not_claim, /equivalence/);
  }
});

test("a rule with one member does not report a shared structure", () => {
  for (const group of sharedStructure()) {
    assert.equal(group.shares_structure, group.members.length > 1,
      `${group.rule} reports shares_structure ${group.shares_structure} with ${group.members.length} member(s)`);
  }
});

test("phenomena in the same family differ by parameters, not by figure", () => {
  const views = runPhenomenonViews();
  const rain = views.find((v) => v.id === "rain");
  const snow = views.find((v) => v.id === "snow");

  assert.equal(rain.rule, snow.rule);
  assert.deepEqual(rain.spec.objects, snow.spec.objects,
    "rain and snow claim one rule but are built from different scenes");
  assert.notDeepEqual(rain.spec.parameters, snow.spec.parameters,
    "rain and snow are the same figure with the same parameters, so they are not two phenomena");
});

test("a current is a directed flow and a cyclone has a centre", () => {
  const views = runPhenomenonViews();
  const current = views.find((v) => v.id === "ocean-current");
  const cyclone = views.find((v) => v.id === "cyclone");

  assert.notEqual(current.rule, cyclone.rule,
    "a current drawn by the cyclone's rule claims a centre it does not have");
  assert.ok(cyclone.sketch.geometry.some((o) => o.kind === PRIMITIVE.POINT),
    "the cyclone has no centre drawn, which is the one thing distinguishing it from a current");
  assert.ok(!current.sketch.geometry.some((o) => o.kind === PRIMITIVE.POINT));
});

// ── the line families themselves ────────────────────────────────────────────

test("a closed orbit actually closes", () => {
  const orbit = closedOrbit({ rx: 0.5, ry: 0.3 });
  const pts = orbit.core.points;
  assert.equal(orbit.closed, true);
  assert.equal(pts[0], pts[pts.length - 1],
    "the orbit's endpoints only nearly coincide, so it asserts a recurrence it does not have");
});

test("branching is built from segments and reports its terminals", () => {
  const tree = branching({ origin: point(0, -0.9), angle: Math.PI / 2, length: 0.4 }, { depth: 4, seed: 1 });
  assert.deepEqual(tree.built_from, [PRIMITIVE.SEGMENT]);
  assert.equal(tree.kind, COMPOSITE.BRANCHING);
  // A binary tree of depth d has 2^d - 1 segments and 2^(d-1) terminals.
  assert.equal(tree.count, 2 ** 4 - 1);
  assert.equal(tree.terminal_count, 2 ** 3);
});

test("branching is deterministic for a seed and different across seeds", () => {
  const root = { origin: point(0, -0.9), angle: Math.PI / 2, length: 0.4 };
  const a = branching(root, { seed: 11 });
  const b = branching(root, { seed: 11 });
  const c = branching(root, { seed: 12 });
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  assert.notDeepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(c)));
});

test("convergence records its direction, because inflow and outflow draw alike", () => {
  const sources = [point(-0.8, 0.9), point(0, 0.9), point(0.8, 0.9)];
  const inflow = converging(sources, point(0, -0.9));
  const collection = converging(sources, point(0, -0.9), { direction: "COLLECTION" });

  assert.equal(inflow.direction, "INFLOW");
  assert.equal(collection.direction, "COLLECTION");
  // The geometry is identical; only the recorded direction separates them,
  // which is why it may not be left implicit.
  assert.deepEqual(
    inflow.members.map((m) => m.points.length),
    collection.members.map((m) => m.points.length),
  );
});

test("a periodic wave reports the wavelength it was drawn at", () => {
  const wave = periodicWave({ amplitude: 0.2, wavelength: 0.5, x0: -1, x1: 1 });
  assert.equal(wave.amplitude, 0.2);
  assert.equal(wave.wavelength, 0.5);
  assert.equal(wave.cycles, 4);
  assert.deepEqual(wave.built_from, [PRIMITIVE.CURVE]);
});

test("a tsunami and an ocean wave are the same rule at different wavelengths", () => {
  const views = runPhenomenonViews();
  const wave = views.find((v) => v.id === "ocean-wave");
  const tsunami = views.find((v) => v.id === "tsunami");
  assert.equal(wave.rule, tsunami.rule);

  const w = wave.sketch.geometry.find((o) => o.kind === COMPOSITE.PERIODIC_WAVE);
  const t = tsunami.sketch.geometry.find((o) => o.kind === COMPOSITE.PERIODIC_WAVE);
  assert.ok(t.wavelength > w.wavelength * 3,
    "the tsunami's wavelength is not distinguishably longer, which is the only structural claim it makes");
  assert.ok(t.amplitude < w.amplitude,
    "the tsunami's amplitude is not smaller, which is the other half of that claim");
});

// ── the families added with the phenomenon dictionary ──────────────────────

test("an expanding front keeps its source separate from its fronts", () => {
  const views = runPhenomenonViews();
  const quake = views.find((v) => v.id === "earthquake");
  const front = quake.sketch.geometry.find((o) => o.kind === COMPOSITE.WAVEFRONT);
  const source = quake.sketch.geometry.find((o) => o.kind === PRIMITIVE.POINT);

  assert.ok(front, "no wavefront was built");
  assert.ok(source, "the source is not drawn, so the fronts have no located origin");
  // Radii increase outward: a front series that did not would not be expanding.
  const radii = front.members.map((m) => m.radius);
  assert.deepEqual(radii, [...radii].sort((a, b) => a - b));
});

test("a particle cloud states its distribution rather than implying a density", () => {
  const dust = runPhenomenonViews().find((v) => v.id === "dust");
  const cloud = dust.sketch.geometry.find((o) => o.kind === COMPOSITE.PARTICLE_CLOUD);
  assert.equal(cloud.distribution, "ISOTROPIC_GAUSSIAN");
  assert.equal(cloud.members.length, cloud.count);
  assert.deepEqual(cloud.built_from, [PRIMITIVE.POINT]);
});

test("a boundary series records its time order, because retreat and advance draw alike", () => {
  const glacier = runPhenomenonViews().find((v) => v.id === "glacier");
  const series = glacier.sketch.geometry.find((o) => o.kind === COMPOSITE.BOUNDARY_SERIES);
  assert.equal(series.order, "EARLIEST_FIRST");
  assert.ok(series.count > 1, "a single boundary shows no change at all");
});

test("blood vessels join the branching family the dictionary names", () => {
  const branchingGroup = sharedStructure().find((g) => g.rule === RULE.BRANCHING_LINES);
  assert.deepEqual([...branchingGroup.members].sort(),
    ["blood-vessels", "leaf-venation", "lightning", "river-network"]);
  assert.match(branchingGroup.does_not_claim, /mechanism/);
});

test("every rule in the vocabulary is used by at least one view", () => {
  const used = new Set(PHENOMENON_VIEWS.map((v) => v.rule));
  const declared = Object.values(RULE);
  const unused = declared.filter((r) => !used.has(r));
  assert.deepEqual(unused, [],
    "a rule nobody draws is a vocabulary entry pretending to be a capability");
});
