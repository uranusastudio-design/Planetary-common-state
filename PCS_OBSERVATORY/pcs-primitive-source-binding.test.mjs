/**
 * Source → primitive binding. The test paper primitive-binding-test-paper.md
 * is the fixture: what a person uploads is what this checks, sentence by
 * sentence, including the sentences that must not produce a figure.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { bindSourcePrimitives, BINDING_STATUS, UNBOUND_REASON } from "./pcs-primitive-source-binding.js";
import { onSurface as onSphere } from "./pcs-primitive-sphere.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper.md"), "utf8");
const result = bindSourcePrimitives(paper);
const drawn = result.figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);
const refused = result.figures.filter((f) => f.status === BINDING_STATUS.UNBOUND);
const find = (primitive, pred) => drawn.find((f) => f.primitive === primitive && pred(f));

test("the test paper binds thirteen figures and refuses seven", () => {
  // Thirteen since entry 10: "the unit sphere S² bounds the unit ball" states a
  // solid ball as well as a sphere, and the ball used to be invisible.
  assert.equal(drawn.length, 13, drawn.map((f) => `${f.primitive} ${f.status}`).join("\n"));
  assert.equal(refused.length, 7, refused.map((f) => `${f.primitive} ${f.reason}`).join("\n"));
  assert.deepEqual({ ...result.counts }, {
    bound: 13,
    unbound: 7,
    byAttribution: { SOURCE_CONTRADICTION: 2, SOURCE_INCOMPLETE: 1, SOURCE_SILENT: 3, DICTIONARY_LIMIT: 1, UNATTRIBUTED: 0 },
    conservation: { classified: 7, sum: 7, holds: true },
  });
});

test("sentences 1–6: shape, parameters and centre all stated → BOUND, with exactly the stated numbers", () => {
  const s1 = find("SPHERE", (f) => f.object.radius === 1 && f.center);
  assert.equal(s1.status, BINDING_STATUS.BOUND);
  assert.deepEqual([...s1.center.value], [0, 0, 0]);
  assert.equal(s1.center.source, "ORIGIN_STATED");

  const e = find("ELLIPSOID", () => true);
  assert.deepEqual([...e.object.semiAxes], [2, 1.2, 0.8]);
  assert.deepEqual([...e.object.center], [4, 0, 0]);

  const box = find("CUBOID", (f) => f.status === BINDING_STATUS.BOUND);
  assert.deepEqual([...box.object.size], [3, 2, 1]);
  assert.deepEqual([...box.object.center], [-4, 0, 0], "the − sign of −4 was lost");

  const c1 = find("CYLINDER", (f) => f.object.radius === 1);
  assert.equal(c1.object.height, 2);
  assert.deepEqual([...c1.object.center], [0, -4, 0]);

  const c2 = find("CYLINDER", (f) => f.object.radius === 0.5);
  assert.equal(c2.object.height, 3, "高 3 was not read");
  assert.deepEqual([...c2.object.center], [0, 4, 0], "中心在 (0, 4, 0) was not read");

  const s6 = find("SPHERE", (f) => f.object.radius === 0.5);
  assert.equal(s6.parameters.radius.source, "DERIVED_FROM_DIAMETER", "直徑 1 was not halved");
  assert.deepEqual([...s6.object.center], [0, 0, 2.5]);
});

test("sentences 7–9: shape and parameters but no centre → drawn in the local frame, and marked so", () => {
  const cube = find("CUBOID", (f) => f.status === BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.deepEqual([...cube.object.size], [1.5, 1.5, 1.5]);
  assert.equal(cube.center, null, "a centre was invented");

  const unit = find("SPHERE", (f) => f.object.radius === 1 && !f.center);
  assert.equal(unit.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(unit.parameters.radius.source, "DEFINITION_UNIT");

  // Two shapes in one sentence: each reads only its own stretch.
  const small = find("SPHERE", (f) => f.object.radius === 0.3);
  assert.equal(small.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.ok(refused.some((f) => f.primitive === "CUBOID" && f.reason === UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE),
    "the cube in sentence 9 borrowed the sphere's radius");
});

test("sentences 10–13: named but not buildable → UNBOUND, each with its own reason", () => {
  const reason = (primitive) => refused.filter((f) => f.primitive === primitive).map((f) => f.reason).sort();
  assert.deepEqual(reason("CYLINDER"), [UNBOUND_REASON.INVALID_PARAMETERS, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE].sort());
  assert.deepEqual(reason("ELLIPSOID"), [UNBOUND_REASON.INCOMPLETE_PARAMETERS]);
  assert.deepEqual(reason("SPHERE"), [UNBOUND_REASON.CONFLICTING_PARAMETERS, UNBOUND_REASON.DIMENSION_MISMATCH].sort());
  for (const f of refused) {
    assert.equal(f.object, undefined, `${f.primitive} ${f.reason} still carries an object`);
    assert.ok(f.evidence.excerpt.length > 0);
  }
});

test("sentences 14–16: adjectives and look-alike words bind nothing", () => {
  const all = result.figures.map((f) => f.evidence.excerpt).join("\n");
  for (const phrase of ["roughly spherical", "atmosphere", "E = mc²"]) {
    assert.ok(!all.includes(phrase), `"${phrase}" produced a figure`);
  }
});

test("every bound figure is exactly the primitive its numbers describe", () => {
  for (const f of drawn) {
    assert.ok(Object.isFrozen(f) && Object.isFrozen(f.object));
    assert.ok(f.evidence.offset >= 0 && paper.slice(f.evidence.offset).startsWith(f.evidence.name),
      `the evidence offset for ${f.primitive} does not point at its name`);
  }
  const s1 = find("SPHERE", (f) => f.object.radius === 1 && f.center);
  assert.ok(onSphere(s1.object, [1, 0, 0]));
});

test("more sentence forms: tuples, a·b·c chains, × triples, Chinese", () => {
  const cases = [
    ["The spheroid has a = b = 2 and c = 1, centered at (0, 0, 0).", "ELLIPSOID", (f) => [...f.object.semiAxes], [2, 2, 1]],
    ["A cuboid with a = 3, b = 2, c = 0.5.", "CUBOID", (f) => [...f.object.size], [3, 2, 0.5]],
    ["一個長方體，尺寸 (2, 1, 1)。", "CUBOID", (f) => [...f.object.size], [2, 1, 1]],
    ["橢球的半軸為 (3, 2, 1)。", "ELLIPSOID", (f) => [...f.object.semiAxes], [3, 2, 1]],
    ["一個球體，半徑 r = 4 m，位於原點。", "SPHERE", (f) => [f.object.radius, f.parameters.radius.unit, ...f.center.value], [4, "m", 0, 0, 0]],
    ["A sphere with r = 2.5e-1.", "SPHERE", (f) => [f.object.radius], [0.25]],
    ["A cylinder of diameter 4 and height 1.", "CYLINDER", (f) => [f.object.radius, f.object.height], [2, 1]],
  ];
  for (const [text, primitive, pick, expected] of cases) {
    const r = bindSourcePrimitives(text);
    const f = r.figures.find((x) => x.primitive === primitive && x.status !== BINDING_STATUS.UNBOUND);
    assert.ok(f, `nothing bound from: ${text}\n${JSON.stringify(r.figures.map((x) => [x.primitive, x.status, x.reason]))}`);
    assert.deepEqual(pick(f), expected, text);
  }
});

test("a cube whose sides differ is a conflict, not a cuboid", () => {
  const r = bindSourcePrimitives("The cube has dimensions 1 × 2 × 1.");
  assert.equal(r.figures[0].status, BINDING_STATUS.UNBOUND);
  assert.equal(r.figures[0].reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
});

test("repeated mentions collapse: one figure per parameter set, one refusal per reason", () => {
  const r = bindSourcePrimitives("A sphere of radius 1. A sphere of radius 1. A sphere. Another sphere. A sphere of radius 2.");
  assert.equal(r.figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND).length, 2);
  const refusal = r.figures.find((f) => f.status === BINDING_STATUS.UNBOUND);
  assert.equal(refusal.mentions, 2);
  assert.equal(r.figures.find((f) => f.object?.radius === 1).mentions, 2);
});

test("no text, no figures", () => {
  for (const empty of ["", null, undefined, 42]) {
    const r = bindSourcePrimitives(empty);
    assert.deepEqual([r.figures.length, r.counts.bound, r.counts.unbound], [0, 0, 0]);
  }
});

test("sentences 17–20: a cone is placed only through a named reference point, never a guessed one", () => {
  const fromBase = find("CONE", (f) => f.center?.source === "DERIVED_FROM_BASE_CENTER");
  assert.deepEqual([...fromBase.center.from], [0, 0, -3], "the base centre was not kept as the source value");
  assert.deepEqual([...fromBase.object.center], [0, 0, -2], "C is not B + h/2");
  assert.equal(fromBase.status, BINDING_STATUS.BOUND);

  const fromApex = find("CONE", (f) => f.center?.source === "DERIVED_FROM_VERTEX");
  assert.deepEqual([...fromApex.object.center], [3, 3, 0.5], "頂點在 (3, 3, 1) with 高 1 did not give C = V − h/2");

  const ambiguous = find("CONE", (f) => f.status === BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(ambiguous.center, null, "a bare 'centered at' was guessed to be one of C, B, V");
  assert.equal(ambiguous.reference.status, "AMBIGUOUS_REFERENCE_POINT");
  assert.deepEqual([...ambiguous.reference.value], [5, 5, 0]);

  assert.ok(refused.some((f) => f.primitive === "CONE" && f.reason === UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE), "'light cone' was drawn");
});

test("a cone whose base centre and apex are not h apart along +z is a conflict", () => {
  const r = bindSourcePrimitives("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 5).");
  assert.equal(r.figures[0].reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
  const ok = bindSourcePrimitives("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 2).");
  assert.deepEqual([...ok.figures[0].object.center], [0, 0, 1]);
});

test("a higher-dimensional sphere is refused for the right reason, not as a missing radius", () => {
  // Found in a real 122-page paper: "homeomorphic to the three-sphere S³".
  const r = bindSourcePrimitives("The manifold is homeomorphic to the three-sphere S 3 .");
  assert.equal(r.figures.length, 1);
  const [f] = r.figures;
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  assert.equal(f.reason, UNBOUND_REASON.DIMENSION_MISMATCH);
  assert.match(f.detail, /3-dimensional in ℝ\^4/);
  assert.match(f.detail, /ND_PROJECTION_REQUIRED/);

  // S² in ℝ³ is this dictionary's sphere and still binds.
  const s2 = bindSourcePrimitives("The unit sphere S² is used for comparison.");
  assert.equal(s2.figures[0].status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(s2.figures[0].object.radius, 1);

  for (const [text, dim] of [["a four-sphere S⁴", 4], ["the hypersphere", "n"], ["一個三維球面", 3]]) {
    const [g] = bindSourcePrimitives(`${text} appears here.`).figures;
    assert.equal(g.reason, UNBOUND_REASON.DIMENSION_MISMATCH, text);
    assert.ok(g.detail.includes(`${dim}-dimensional`), `${text} → ${g.detail}`);
  }
});

test("every primitive states its intrinsic and ambient dimension", async () => {
  const specs = await Promise.all([
    ["./pcs-primitive-sphere.js", "SPHERE_SPEC", 2, 3],
    ["./pcs-primitive-ellipsoid.js", "ELLIPSOID_SPEC", 2, 3],
    ["./pcs-primitive-cuboid.js", "CUBOID_SPEC", 3, 3],
    ["./pcs-primitive-cylinder.js", "CYLINDER_SPEC", 3, 3],
    ["./pcs-primitive-cone.js", "CONE_SPEC", 3, 3],
    ["./pcs-primitive-point-cloud.js", "POINT_CLOUD_SPEC", 0, 3],
  ].map(async ([mod, name, intrinsic, ambient]) => [name, (await import(mod))[name], intrinsic, ambient]));
  for (const [name, spec, intrinsic, ambient] of specs) {
    assert.equal(spec.dimensions.intrinsic, intrinsic, `${name} intrinsic`);
    assert.equal(spec.dimensions.ambient, ambient, `${name} ambient`);
    assert.ok(spec.dimensions.note.length > 0);
  }
});

// ── 06 point cloud, 07 curve ────────────────────────────────────────────────
// These two primitives are their data. The tests below are paired, as rule 8
// requires: for every refusal there is a sentence that binds, and for every
// binding there is a sentence that must not.

const one = (text) => {
  const figs = bindSourcePrimitives(text).figures;
  assert.equal(figs.length, 1, `${figs.length} figures from: ${text}`);
  return figs[0];
};

test("a point cloud binds from a list of coordinates, and only from one", () => {
  const drawnCloud = one("A point cloud has points (0,0,0), (1,0,0), (0,1,0) and (0,0,1), in the world frame.");
  assert.equal(drawnCloud.primitive, "POINT_CLOUD");
  assert.equal(drawnCloud.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(drawnCloud.object.kind, "POINT_CLOUD");
  assert.equal(drawnCloud.object.count, 4);
  assert.deepEqual(drawnCloud.object.points[2], [0, 1, 0]);
  assert.equal(drawnCloud.frame.coordinate_system, "WORLD");

  // Same shape of sentence, no list: the cloud is reported, never invented.
  const summary = one("A point cloud of 500 samples is recorded at (0, 0, -6), with a bounding extent of 3 x 3 x 3 units.");
  assert.equal(summary.status, BINDING_STATUS.UNBOUND);
  assert.equal(summary.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.match(summary.detail, /location, not a list of points/);

  const bare = one("A point cloud is shown in Figure 2.");
  assert.equal(bare.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.match(bare.detail, /a cloud is its points/);
});

test("a cloud whose stated count disagrees with its written points is a conflict", () => {
  const conflict = one("A point cloud of 3 samples at (0,0,0), (1,0,0), (0,1,0) and (0,0,1).");
  assert.equal(conflict.reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
  assert.match(conflict.detail, /claims 3 points and writes 4/);

  // The same rule must also not fire: agreement binds.
  const agrees = one("A point cloud of 4 samples at (0,0,0), (1,0,0), (0,1,0) and (0,0,1).");
  assert.equal(agrees.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(agrees.object.count, 4);
});

test("a curve needs at least two points, in order", () => {
  const curve = one("An ordered spatial curve passes through (0,0,0), (1,0.6,0), (2,1.4,0.5) and (3,2.1,1.0), in that order.");
  assert.equal(curve.primitive, "CURVE");
  assert.equal(curve.object.kind, "CURVE");
  assert.equal(curve.object.representation, "POLYLINE");
  assert.equal(curve.object.count, 4);
  assert.equal(curve.order.by, "SOURCE_TEXT");
  assert.equal(curve.order.time, false, "written order is not a time coordinate");

  const single = one("A curve is anchored at (1,1,1) only.");
  assert.equal(single.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(single.detail, /at least two, in order/);

  const none = one("A spatial curve is discussed at length but no point on it is given.");
  assert.equal(none.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
});

test("order is recorded only when the source states it", () => {
  const stated = one("A curve passes through (0,0,0), (1,0,0) and (2,0,0), in that order.");
  assert.ok(stated.order, "an order was declared");

  const unstated = one("A polyline has vertices (0,0,0), (1,0,0) and (2,0,0).");
  assert.equal(unstated.order, null, "written order is not a declared order");
  assert.equal(unstated.object.count, 3, "the points are still bound");
});

// ── the sixteen-entry paper ─────────────────────────────────────────────────
// primitive-binding-test-paper.md covers the five shapes the binder started
// with, so it could never show what was missing. This fixture states all
// sixteen entries with enough detail to be built, and the test records how
// many of them are reachable today. When a reader is added, this number moves
// — and if it moves without the table below moving with it, the test fails.

const v3 = bindSourcePrimitives(readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8"));
const v3drawn = v3.figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);
const v3refused = v3.figures.filter((f) => f.status === BINDING_STATUS.UNBOUND);

test("the paper reaches all sixteen dictionary entries and the eight beyond them", () => {
  const reachable = [...new Set(v3drawn.map((f) => f.primitive))].sort();
  assert.deepEqual(reachable, ["ANIMATION", "CONE", "CUBOID", "CURVE", "CYLINDER", "ELLIPSOID", "FIELD_4D", "ISOSURFACE", "MESH", "ND_COORDINATES", "ND_PROJECTION", "POINT_CLOUD", "POINT_STATE_4D", "REGION", "SLICE", "SOLID", "SPHERE", "STREAMLINE", "SURFACE", "TRAJECTORY", "TRAJECTORY_4D", "VECTOR", "VECTOR_4D", "VECTOR_FIELD"].sort());
  // Seven slices bind at entry 23, including the pair the entry turns on: a
  // band whose records are all kept and a band collapsed to one value.
  // Nine animations bind at entry 24, including its own pair: a source that
  // declares its periodicity and a UI that replays.
  assert.equal(v3drawn.length, 68, v3drawn.map((f) => `${f.primitive} ${f.status}`).join("\n"));
  assert.equal(v3refused.length, 46, v3refused.map((f) => `${f.primitive} ${f.reason}`).join("\n"));
});

test("entry 24's nine animations are nine, and the figure key can tell them apart", () => {
  // Three times now a figure has gone missing because the key could not
  // distinguish two objects: a count at entry 19, a dimension at entry 23,
  // and here a 30 fps mapping the source stated against a uniform one PCS
  // chose — both UNIFORM_FRAME, and for a while one figure.
  const anims = v3drawn.filter((f) => f.primitive === "ANIMATION");
  assert.equal(anims.length, 9, anims.map((f) => `${f.object.parameter.symbol} ${f.object.frameCount} ${f.object.mapping.owner} ${f.object.loop}`).join("\n"));
  for (const f of anims) assert.equal(f.mentions, 1, "no two of the nine were folded together");

  // The pair the entry turns on, and the pair that exposed the key.
  const loops = anims.map((f) => f.object.loop);
  assert.ok(loops.includes("SOURCE_PERIODICITY"));
  assert.ok(loops.includes("UI_REPLAY"));
  const owners = anims.map((f) => f.object.mapping.owner);
  assert.ok(owners.includes("SOURCE_EVIDENCE"));
  assert.ok(owners.includes("PCS_REPRESENTATION"));

  // Not one of them is assembled. Entry 24 admits nothing itself.
  for (const f of anims) {
    assert.equal(f.object.assembled, false);
    assert.equal(f.object.framesAdmittedHere, false);
  }
});

test("an ordered list is not an animation, and the paper has a row that proves it", () => {
  const figs = bindSourcePrimitives("The vertices are listed in the order they were measured.").figures;
  assert.equal(figs.filter((f) => f.primitive === "ANIMATION").length, 0);
});

// Item 70 is the half of the sentence-break rule that must not fire. It is a
// region refused for the same reason as an earlier one, and REGION is
// mergeable, so it does not arrive as a card of its own — it raises that
// card's mention count. The refusal total therefore does not move, and the
// only visible trace on the page is the 2. Assert it, so a future change that
// silently drops one of the two mentions is caught here and not on the stage.
test("the sentence-break counter-example is recorded as a second mention", () => {
  const incomplete = v3refused.filter((f) => f.primitive === "REGION" && f.reason === UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.equal(incomplete.length, 1);
  assert.equal(incomplete[0].mentions, 2);
  assert.equal(v3.figures.filter((f) => f.attributeFromNextSentence).length, 1, "exactly one statement in the paper is read across a sentence break");
});

test("a vector is components in a declared frame, and a point is a second claim", () => {
  const bound = one("A vector a = (1, 2, 3) is applied at the point (0, 0, 0), in the world frame.");
  assert.equal(bound.status, BINDING_STATUS.BOUND);
  assert.equal(bound.object.vectorKind, "BOUND_VECTOR");
  assert.deepEqual(bound.object.point, [0, 0, 0]);

  // Same components, no point: a free vector, and the binder does not give it one.
  const free = one("A vector b = (0, 0, 4) is used throughout, in the world frame.");
  assert.equal(free.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(free.object.vectorKind, "FREE_VECTOR");
  assert.equal(free.object.point, null);

  // A frame that is declared but not realised: valid, and not drawable.
  const body = one("A vector c = (1, 1, 0) is written in the body frame.");
  assert.equal(body.object.vectorKind, "FREE_VECTOR");
  assert.equal(body.object.world, null, "an unrealised frame yields no world vector");
  assert.equal(body.declaredFrame, "BODY");
});

test("components without a declared frame are not a vector", () => {
  const noFrame = one("A vector d = (5, 0, 0) is stated with no frame at all.");
  assert.equal(noFrame.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(noFrame.detail, /components in a basis, not a vector/);

  const noComponents = one("A vector is discussed but its components are never given.");
  assert.equal(noComponents.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);

  // The rule must also not fire: a frame named makes the same numbers a vector.
  const withFrame = one("A vector d = (5, 0, 0) is written in the world frame.");
  assert.equal(withFrame.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.deepEqual(withFrame.object.components, [5, 0, 0]);
});

test("a vector field is not claimed by the vector reader", () => {
  const field = bindSourcePrimitives("A vector field is given by U(x, y, z) = (-y, x, 0) on the box -2 <= x, y, z <= 2.");
  assert.equal(field.figures.length, 1, "one figure, and it is the field");
  assert.equal(field.figures[0].primitive, "VECTOR_FIELD", "entry 12 is its own primitive, never a vector");
});

test("the paper's own front matter states no shape, and so produces no figure", () => {
  const front = readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8").split("## 1.")[0];
  assert.equal(bindSourcePrimitives(front).figures.length, 0, "commentary that names a shape is read as a statement");
});

test("a hard-wrapped list keeps every point it writes", () => {
  const wrapped = v3drawn.find((f) => f.primitive === "POINT_CLOUD");
  assert.equal(wrapped.object.count, 9, "the nine-point cloud wraps across two lines");

  // The same rule must not run past a paragraph break.
  const twoParagraphs = "A point cloud has points (0,0,0), (1,0,0)\nand (0,1,0).\n\nA sphere of radius 1 is centred at (9, 9, 9).";
  const figs = bindSourcePrimitives(twoParagraphs).figures;
  assert.equal(figs.length, 2);
  assert.equal(figs.find((f) => f.primitive === "POINT_CLOUD").object.count, 3);
  assert.deepEqual(figs.find((f) => f.primitive === "SPHERE").center.value, [9, 9, 9]);
});

test("every refusal in the sixteen-entry paper names its own reason", () => {
  const reasons = v3refused.map((f) => f.reason);
  for (const r of [
    UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE,
    UNBOUND_REASON.INCOMPLETE_PARAMETERS,
    UNBOUND_REASON.CONFLICTING_PARAMETERS,
    UNBOUND_REASON.INVALID_PARAMETERS,
    UNBOUND_REASON.DIMENSION_MISMATCH,
  ]) assert.ok(reasons.includes(r), `${r} is not demonstrated by the paper`);

  const cloudRefusals = v3refused.filter((f) => f.primitive === "POINT_CLOUD").map((f) => f.reason).sort();
  assert.deepEqual(cloudRefusals, [UNBOUND_REASON.CONFLICTING_PARAMETERS, UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE]);
});

test("a mesh needs its faces; vertices alone are a point set", () => {
  const closed = one("A triangulated mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with faces (0,2,1), (0,3,2), (0,1,3) and (1,2,3).");
  assert.equal(closed.object.kind, "MESH");
  assert.equal(closed.object.vertexCount, 4);
  assert.equal(closed.object.faceCount, 4);
  assert.equal(closed.object.edgeCount, 6);

  const noFaces = one("A mesh has vertices (0,0,0), (1,0,0) and (0,1,0), but no face list is given.");
  assert.equal(noFaces.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(noFaces.detail, /a point set, not a mesh/);

  const noVertices = one("A mesh is shown in Figure 3.");
  assert.equal(noVertices.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);

  // The mesh's own validity rule, carried through with its own message.
  const badIndex = one("A mesh has vertices (0,0,0), (1,0,0), (0,1,0) with faces (0,1,9).");
  assert.equal(badIndex.reason, UNBOUND_REASON.INVALID_PARAMETERS);
  assert.match(badIndex.detail, /indexes a vertex that does not exist/);
});

test("a prose claim of enclosure does not make a mesh watertight", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const open = one("An open mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with faces (0,2,1), (0,3,2) and (0,1,3). The source states that it encloses a solid.");
  assert.equal(open.status, BINDING_STATUS.BOUND_LOCAL_FRAME, "it binds: the lists are there");
  const line = describeParameters(open);
  assert.match(line, /watertight NOT_WATERTIGHT/, "the measurement contradicts the prose, and the measurement is what is shown");
  assert.match(line, /boundary edges 3/);

  // The same readout must say WATERTIGHT when the faces close.
  const closed = one("A triangulated mesh has vertices (0,0,0), (1,0,0), (0,1,0) and (0,0,1), with faces (0,2,1), (0,3,2), (0,1,3) and (1,2,3).");
  assert.match(describeParameters(closed), /watertight WATERTIGHT · χ = 2/);
});

test("a surface outside entry 08's families is refused by representation", () => {
  const graph = one("A surface is given by the graph z = f(x, y) = 0.4 x - 0.2 y over the square domain.");
  assert.equal(graph.reason, UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY);
  assert.match(graph.detail, /not one of entry 08's families/);
  assert.notEqual(graph.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE, "the limit is the dictionary's, not the source's");

  // The same rule must not fire for a family the dictionary does carry.
  const torus = one("A torus with major radius 2 and minor radius 0.5 is centred at (0, 0, 8).");
  assert.equal(torus.status, BINDING_STATUS.BOUND);
  assert.equal(torus.object.family, "TORUS");

  const unnamed = one("A surface appears in Figure 6.");
  assert.equal(unnamed.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);

  const halfTorus = one("A torus with major radius 2 is mentioned.");
  assert.equal(halfTorus.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(halfTorus.detail, /only the major/);
});

test("a Mobius band is not made orientable by being drawn", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const band = one("A Mobius band of radius 1 and half-width 0.3 is centred at (0, 0, -8).");
  assert.equal(band.object.family, "MOBIUS");
  const line = describeParameters(band);
  assert.match(line, /orientability NON_ORIENTABLE/);
  assert.match(line, /has a boundary/);

  // The same readout must say ORIENTABLE where the surface is.
  const torus = one("A torus with major radius 2 and minor radius 0.5 is centred at (0, 0, 8).");
  assert.match(describeParameters(torus), /orientability ORIENTABLE · closed/);
});

test("a surface with a stated centre is still shown alone, and says so", async () => {
  const { stateLabel } = await import("./pcs-primitive-scene.js");
  const torus = one("A torus with major radius 2 and minor radius 0.5 is centred at (0, 0, 8).");
  assert.equal(torus.status, BINDING_STATUS.BOUND, "the centre is stated");
  assert.equal(stateLabel(torus), "CENTRE STATED · OWN FRAME", "and it is still not merged into the shared scene");

  // A sphere with a stated centre is merged, so the label must differ.
  const sphere = one("A sphere of radius 2 is centred at (10, 0, 3).");
  assert.equal(stateLabel(sphere), "PLACED");
});

// ── whose finding a refusal is ──────────────────────────────────────────────

test("every refusal declares whose finding it is", async () => {
  const { ATTRIBUTION, attributionOf, UNBOUND_REASON: R } = await import("./pcs-primitive-source-binding.js");
  for (const f of v3refused) {
    assert.ok(f.attribution, `${f.primitive} ${f.reason} has no attribution`);
    assert.equal(f.attribution, attributionOf(f.reason));
  }
  // A reason with no declared attribution must not silently default to the
  // source's fault; it must throw and be declared.
  assert.throws(() => attributionOf("SOME_NEW_REASON"), /no attribution declared/);

  assert.equal(attributionOf(R.CONFLICTING_PARAMETERS), ATTRIBUTION.SOURCE_CONTRADICTION);
  assert.equal(attributionOf(R.INVALID_PARAMETERS), ATTRIBUTION.SOURCE_CONTRADICTION);
  assert.equal(attributionOf(R.INCOMPLETE_PARAMETERS), ATTRIBUTION.SOURCE_INCOMPLETE);
  assert.equal(attributionOf(R.PARAMETERS_NOT_IN_SOURCE), ATTRIBUTION.SOURCE_SILENT);
  assert.equal(attributionOf(R.REPRESENTATION_NOT_IN_DICTIONARY), ATTRIBUTION.DICTIONARY_LIMIT);
  assert.equal(attributionOf(R.DIMENSION_MISMATCH), ATTRIBUTION.DICTIONARY_LIMIT);
});

test("a paper that says nothing numeric is not a paper with defects", () => {
  // Nouns, not adjectives: "cylindrical" binds nothing by an older rule, and
  // this test is about what happens once a shape really is named.
  const prose = bindSourcePrimitives("The model uses a cylinder bounded by a sphere.");
  const refusals = prose.figures.filter((f) => f.status === BINDING_STATUS.UNBOUND);
  assert.ok(refusals.length > 0, "the shapes are named, so they are reported");
  for (const f of refusals) {
    assert.equal(f.attribution, "SOURCE_SILENT", `${f.primitive} was reported as a defect`);
  }
  assert.equal(prose.counts.byAttribution.SOURCE_CONTRADICTION, 0);
  assert.equal(prose.counts.byAttribution.SOURCE_INCOMPLETE, 0);

  // And the same counter must be able to report a defect when there is one.
  const broken = bindSourcePrimitives("A sphere of radius 2 and diameter 5 is centred at the origin.");
  assert.equal(broken.counts.byAttribution.SOURCE_CONTRADICTION, 1);
  assert.equal(broken.counts.byAttribution.SOURCE_SILENT, 0);
});

test("the sixteen-entry paper splits its refusals five ways", () => {
  assert.deepEqual(v3.counts.byAttribution, {
    SOURCE_CONTRADICTION: 6,
    // Entry 19's section added one source that claims a trajectory and writes
    // no states, and one that writes states and claims no progression — a
    // defect and a silence, which is the pair the entry turns on.
    // Entry 22 adds one of each, and which one is which is the point: a
    // declared 3×7 matrix with no entries is a gap in the source, and a
    // projection out of an unstated dimension is a silence. Both used to
    // land on SOURCE_CONTRADICTION, because every refusal thrown from
    // inside a builder does.
    // Entry 24 adds one: a sweep "from 300 K to 500 K in 5 equal steps" is
    // five frames or six and the source does not say which, so the gap is in
    // the source rather than in the reading.
    SOURCE_INCOMPLETE: 18,
    // Entry 23 adds one: a paper that takes a slice and never says where is
    // silent, and PCS does not choose a cut on its behalf.
    // Entry 24 adds one more, counted once for two sentences: frames named by
    // file with no order stated, and an animation that never says what varies.
    // Both are silences, and the second is the entry's own axiom at the door —
    // a binder that filled it in with time would have broken
    // ANIMATION PARAMETER ≠ TIME inside the entry that states it.
    SOURCE_SILENT: 15,
    // Back to five. It went to six when entry 20 could be read and not drawn,
    // and the renderer brought it down again. A count that only ever falls is
    // a count nobody is keeping honestly; this one moved both ways.
    // Held at five across 22, 23 and 24. Entry 24 adds none, and could not:
    // it is the last entry of the stage, so there is no later one to hand a
    // refusal to. A roadmap boundary was never an incapacity, and now there
    // is no boundary left to mistake for one.
    DICTIONARY_LIMIT: 5,
    // Rule 8: a class that never fires is as undemonstrated as one that
    // always does, so the paper carries a reading that comes up short.
    // Entry 24 adds the second: a source declaring 40 snapshots with three
    // values written out. Which side lost the other 37 is not decidable here.
    UNATTRIBUTED: 2,
  });
});

test("a short reading is not a contradiction in the source", async () => {
  const { ATTRIBUTION, UNBOUND_REASON: R } = await import("./pcs-primitive-source-binding.js");

  // Fewer read than declared: this binder truncated a wrapped list for months,
  // so it has no standing to call this the paper's fault.
  const short = one("A point cloud of 9 samples is listed as (7,0,0), (7,1,0), (7,0,1) and (7,1,1).");
  assert.equal(short.reason, R.EXTRACTION_SHORT_OF_DECLARED);
  assert.equal(short.attribution, ATTRIBUTION.UNATTRIBUTED);
  assert.match(short.detail, /neither side is blamed/);

  // More read than declared: a coordinate cannot be invented here, so the
  // extra ones were in the text and the contradiction is the source's.
  const over = one("A point cloud of 3 samples is listed as (7,0,0), (7,1,0), (7,0,1) and (7,1,1).");
  assert.equal(over.reason, R.CONFLICTING_PARAMETERS);
  assert.equal(over.attribution, ATTRIBUTION.SOURCE_CONTRADICTION);
});

test("a grid is a container; a sampled volume is its values", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const gridOnly = one("A volume is sampled on a regular grid of 8 x 8 x 8 cells with spacing 0.25 m, whose origin is (-1, -1, -1).");
  assert.equal(gridOnly.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.match(gridOnly.detail, /a grid without them is a container/);

  // The same reader binds when the source states a solid it can build.
  const ball = one("A solid ball of radius 2 is centred at (0, 0, 12).");
  assert.equal(ball.status, BINDING_STATUS.BOUND);
  assert.equal(ball.object.family, "BALL");
  assert.match(describeParameters(ball), /EXACT_ANALYTIC_VOLUME/);

  const shell = one("A spherical shell with outer radius 2 and inner radius 1 is centred at (0, 12, 0).");
  assert.equal(shell.object.family, "SHELL");

  const halfShell = one("A shell with outer radius 2 is mentioned.");
  assert.equal(halfShell.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
});

test("a field's formula is recognised, never compiled", () => {
  const rotation = one("A vector field is given by U(x, y, z) = (-y, x, 0) on the box -2 <= x, y, z <= 2.");
  assert.equal(rotation.object.kind, "VECTOR_FIELD");
  assert.equal(rotation.object.name, "RIGID_ROTATION");
  assert.equal(rotation.object.formula, "U(x, y, z) = (-y, x, 0)", "the source's own words are kept as provenance");
  const at = rotation.object.evaluator([1, 0, 0]);
  assert.ok(at[0] === 0 && at[1] === 1 && at[2] === 0, `the evaluator is this binder's, not the paper's: ${at}`);

  // A form outside the closed list is the dictionary's limit, not the
  // paper's fault, and the text is never turned into running code.
  const unknown = one("A vector field is given by U(x, y, z) = (sin x, cos y, z^2) on the box -2 <= x, y, z <= 2.");
  assert.equal(unknown.reason, UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY);
  assert.match(unknown.detail, /never compiled from the source/);

  // "with no region given" also names a region, and a bare term is reported
  // rather than drawn — the same treatment as "nilpotent cone".
  const noDomain = bindSourcePrimitives("A vector field U(x, y, z) = (-y, x, 0) is discussed, with no region given.")
    .figures.find((f) => f.primitive === "VECTOR_FIELD");
  assert.equal(noDomain.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);

  const noFormula = one("A vector field is shown in Figure 5.");
  assert.equal(noFormula.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
});

test("a function's argument list is not its value", () => {
  // "U(x, y, z)" contains the radial field's own text, and matching a form
  // against the whole sentence read the parameters as the value.
  const notRadial = one("A vector field is given by U(x, y, z) = (sin x, cos y, z^2) on the box -2 <= x, y, z <= 2.");
  assert.notEqual(notRadial.status, BINDING_STATUS.BOUND_LOCAL_FRAME);

  const radial = one("A vector field is given by U(x, y, z) = (x, y, z) on the box -1 <= x, y, z <= 1.");
  assert.equal(radial.object.name, "RADIAL");
});

// ── 13 streamline: one object defined by naming another ─────────────────────

const FIELD_SENTENCE = "A vector field is given by U(x, y, z) = (-y, x, 0) on the box -2 <= x, y, z <= 2.\n";
const withField = (sentence) => {
  const figs = bindSourcePrimitives(FIELD_SENTENCE + sentence).figures.filter((f) => f.primitive === "STREAMLINE");
  assert.equal(figs.length, 1, `${figs.length} streamlines from: ${sentence}`);
  return figs[0];
};

test("a streamline integrates the field the source named, resolved in the source", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const line = withField("A streamline of U is integrated from the seed point (1, 0, 0) with step 0.05, for at most 400 steps, using RK4.");
  assert.equal(line.object.kind, "STREAMLINE");
  assert.equal(line.object.mathematical.sourceFieldId, "RIGID_ROTATION", "the field came from another sentence");
  assert.deepEqual(line.object.mathematical.seedPoint, [1, 0, 0]);
  assert.equal(line.object.numerical.integrator, "RK4");
  assert.equal(line.object.numerical.stepSize, 0.05);
  assert.match(describeParameters(line), /RK4 · step 0\.05 · at most 400 steps/);

  // A name that resolves to nothing is not quietly integrated against
  // whichever field happens to be at hand.
  const missing = withField("A streamline of V is integrated from the seed point (1, 0, 0) with step 0.05, using RK4.");
  assert.equal(missing.reason, UNBOUND_REASON.UNRESOLVED_REFERENCE);
  assert.match(missing.detail, /is not bound anywhere in this source/);

  const unnamed = bindSourcePrimitives("A streamline appears in Figure 9.").figures[0];
  assert.equal(unnamed.reason, UNBOUND_REASON.UNRESOLVED_REFERENCE);
});

test("the integrator and the step are part of the curve, and are not chosen here", () => {
  for (const [sentence, wanted] of [
    ["A streamline of U is integrated from the seed point (1, 0, 0) with step 0.05.", /integrator the source used/],
    ["A streamline of U is integrated from the seed point (1, 0, 0), using RK4.", /step the source integrated with/],
    ["A streamline of U is integrated with step 0.05, using RK4.", /point it is seeded from/],
  ]) {
    const f = withField(sentence);
    assert.equal(f.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS, sentence);
    assert.match(f.detail, wanted);
  }
});

test("a discrete field with no declared reconstruction carries no integral curve", () => {
  const discrete = bindSourcePrimitives("A streamline is mentioned for a field that is sampled only at grid points, and no interpolation method is declared.").figures[0];
  assert.equal(discrete.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(discrete.detail, /between the samples the field says nothing/);

  // The same rule must not fire on an analytic field, which needs none.
  const analytic = withField("A streamline of U is integrated from the seed point (1, 0, 0) with step 0.05, using RK4.");
  assert.equal(analytic.object.mathematical.fieldValueSource, "ANALYTIC");
});

// ── 14 isosurface, and a chunking fault it surfaced ─────────────────────────

test("two shapes in one sentence do not share one shape's numbers", () => {
  // The comment in the binder claimed this all along and the code did not do
  // it: the second sphere's stretch began at the end of the FIRST name, so it
  // read radius 1, and the two collapsed into one figure with two mentions —
  // one object wearing another's numbers.
  const both = bindSourcePrimitives("A sphere of radius 1 is centred at (0,0,0) and a sphere of radius 2 is centred at (5,0,0).").figures;
  assert.equal(both.length, 2, both.map((f) => `${f.primitive} r=${f.object?.radius}`).join(" · "));
  assert.deepEqual(both.map((f) => f.object.radius).sort(), [1, 2]);
  assert.deepEqual(both.find((f) => f.object.radius === 2).center.value, [5, 0, 0]);

  // And a reading that needs the words BEFORE the name still works: "the unit
  // sphere" puts its radius in front, and the name must stay attached to it.
  const unit = bindSourcePrimitives("The unit sphere S2 bounds the unit ball.").figures.find((f) => f.primitive === "SPHERE");
  assert.equal(unit.object.radius, 1);
  assert.equal(unit.parameters.radius.source, "DEFINITION_UNIT");
});

test("an isosurface needs a field, an isovalue and a region", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const iso = one("An isosurface is the level set f(x, y, z) = x^2 + y^2 + z^2 at the isovalue c = 1, extracted on a grid of 20 x 20 x 20 cells over -2 <= x, y, z <= 2.");
  assert.equal(iso.object.kind, "ISOSURFACE_EXTRACTION");
  assert.ok(iso.object.mesh.faceCount > 0);
  assert.equal(iso.parameters.isovalue.value, 1);

  const noValue = one("An isosurface is the level set f(x, y, z) = x^2 + y^2 + z^2 over -2 <= x, y, z <= 2.");
  assert.equal(noValue.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(noValue.detail, /this picture's level, not the paper's/);

  const noRegion = one("An isosurface is the level set f(x, y, z) = x^2 + y^2 + z^2 at the isovalue c = 1 on a grid of 20 x 20 x 20 cells.");
  assert.match(noRegion.detail, /a grid count alone says how finely, not where/);

  const unknownForm = one("An isosurface of f(x, y, z) = sin x + cos y at the isovalue c = 0 over -2 <= x, y, z <= 2.");
  assert.equal(unknownForm.reason, UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY);

  // The policies entry 14 refuses to extract without are the picture's, and
  // the card must not let them read as the manuscript's.
  assert.match(describeParameters(iso), /declared by this picture, not by the source/);
});

test("one object named twice in a sentence is one figure", () => {
  const once = bindSourcePrimitives("An isosurface is the level set f(x, y, z) = x^2 + y^2 + z^2 at the isovalue c = 1 over -2 <= x, y, z <= 2.").figures;
  assert.equal(once.length, 1, "isosurface and level set are the same object here");

  // The rule must not fire for shapes: two spheres in one sentence stay two.
  const twice = bindSourcePrimitives("A sphere of radius 1 is centred at (0,0,0) and a sphere of radius 2 is centred at (5,0,0).").figures;
  assert.equal(twice.length, 2);
});

// ── 15 trajectory: a path in time, and a semicolon ──────────────────────────

test("a semicolon joins a statement, it does not end one", () => {
  // "r(t) = …; t is physical time in seconds" was cut in two, and the binder
  // then reported the source as stating no unit. The unit was right there.
  const joined = one("A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283 seconds, sampled at 129 instants, in the world frame; t is physical time in seconds.");
  assert.equal(joined.object.kind, "TRAJECTORY");
  assert.equal(joined.object.mathematical.time.unit, "seconds");
  assert.equal(joined.object.numerical.sampleCount, 129);

  // A full stop still ends one.
  const two = bindSourcePrimitives("A sphere of radius 1 is centred at (0,0,0). A sphere of radius 2 is centred at (5,0,0).").figures;
  assert.equal(two.length, 2);
});

test("a bare parameter is not time, and positions need a frame", () => {
  const noUnit = one("A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283, sampled at 129 instants, in the world frame.");
  assert.equal(noUnit.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(noUnit.detail, /a bare number is a curve parameter, which is entry 07/);

  const noFrame = one("A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283 seconds, sampled at 129 instants; t is physical time in seconds.");
  assert.match(noFrame.detail, /do not name any place/);

  const unknownForm = one("A trajectory is r(t) = (t, t^2, 0) for t from 0 to 1 seconds, in the world frame; t is physical time in seconds.");
  assert.equal(unknownForm.reason, UNBOUND_REASON.REPRESENTATION_NOT_IN_DICTIONARY);

  const bare = bindSourcePrimitives("A trajectory is mentioned, but no time coordinate and no unit are stated for it.").figures[0];
  assert.equal(bare.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
});

test("the closed form and its samples stay apart on the card", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const line = describeParameters(one("A trajectory is r(t) = (cos t, sin t, 0) for t from 0 to 6.283 seconds, sampled at 129 instants, in the world frame; t is physical time in seconds."));
  assert.match(line, /EQUATION_SOLVED/);
  assert.match(line, /the samples below are one representation of it/);
  assert.match(line, /frame WORLD/);
});

// ── 16 boundary / region: the relation, and the one thing never inferred ────

test("which side is the interior is read, never chosen", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const shell = one("A region is the spherical shell \u03a9 = {x : 1 < \u2016x \u2212 c\u2016 < 2} centred at c = (0, 0, 0), whose interior is declared to be the shell material.");
  assert.equal(shell.status, BINDING_STATUS.BOUND);
  assert.equal(shell.object.kind, "BOUNDARY_REGION");
  assert.equal(shell.object.interiorSide, "NEGATIVE");

  // Strict inequalities put the boundary outside the set; the source writes
  // which it means, so this is read rather than assumed.
  assert.equal(shell.object.boundaryMembership, "EXCLUDED");
  const closed = one("A region is the ball \u03a9 = {x : \u2016x \u2212 c\u2016 \u2264 2} centred at c = (0, 0, 0), whose interior is declared to be the material.");
  assert.equal(closed.object.boundaryMembership, "INCLUDED");

  // And with no declaration at all, entry 16's own words.
  const undeclared = one("A region is the spherical shell \u03a9 = {x : 1 < \u2016x \u2212 c\u2016 < 2} centred at c = (4, 0, 0).");
  assert.equal(undeclared.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(undeclared.detail, /f < 0 is a common convention rather than a universal one/);

  assert.match(describeParameters(shell), /interior side NEGATIVE · declared by the source/);
  assert.match(describeParameters(shell), /samples near ∂Ω/);
});

test("a region claims the solid and the surface that are the same set", () => {
  const one_ = bindSourcePrimitives("A region is the spherical shell \u03a9 = {x : 1 < \u2016x \u2212 c\u2016 < 2} centred at c = (0, 0, 0), whose interior is declared to be the shell material.").figures;
  assert.equal(one_.length, 1, one_.map((f) => f.primitive).join(" · "));
  assert.equal(one_[0].primitive, "REGION");

  // Without the word region, the same shell is entry 10's solid.
  const solid = bindSourcePrimitives("A spherical shell with outer radius 2 and inner radius 1 is centred at (0, 12, 0).").figures;
  assert.equal(solid[0].primitive, "SOLID");
});

test("a shell whose radii cross is a contradiction in the source", () => {
  const crossed = one("A region is the spherical shell \u03a9 = {x : 3 < \u2016x \u2212 c\u2016 < 2} centred at c = (0, 0, 0), whose interior is declared to be the shell material.");
  assert.equal(crossed.reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
  assert.equal(crossed.attribution, "SOURCE_CONTRADICTION");
});

test("a region that says it shows samples near ∂Ω has some", async () => {
  const { sampleRegion } = await import("./pcs-primitive-boundary-region-render.js");
  const shell = one("A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at c = (0, 0, 0), whose interior is declared to be the shell material.");

  // Entry 16 evaluates the display band only where ∇f is available, and with
  // no gradient every point is classified by sign alone. The card kept saying
  // "boundary shown as samples near ∂Ω" while the count was zero.
  assert.equal(typeof shell.object.gradient, "function", "no gradient means the band is never evaluated");
  const r = shell.object.ambient.characteristicLength * 1.35;
  const sampling = sampleRegion(shell.object, { window: { min: [-r, -r, -r], max: [r, r, r] }, resolution: 16 });
  assert.ok(sampling.counts.NEAR_BOUNDARY > 0, `NEAR_BOUNDARY is ${sampling.counts.NEAR_BOUNDARY}`);
  assert.ok(sampling.counts.INTERIOR > 0);

  // f must be a distance, not a square: the band is a width in f's own units,
  // and |d² − r²| near ∂Ω is far wider than the band a lattice can land in.
  const onBoundary = shell.object.evaluate([2, 0, 0]);
  assert.ok(Math.abs(onBoundary) < 1e-12, `f on ∂Ω is ${onBoundary}`);
  assert.ok(Math.abs(shell.object.evaluate([2.1, 0, 0]) - 0.1) < 1e-9, "f grows like a distance");
});

// ── 17 the 4D layer: identity before interpretation ─────────────────────────

test("a four-coordinate state binds before its fourth coordinate is understood", () => {
  const silent = one("A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated.");
  assert.equal(silent.status, BINDING_STATUS.BOUND_LOCAL_FRAME, "unknown meaning is not unknown identity");
  assert.equal(silent.object.kind, "POINT_STATE_4D");
  assert.equal(silent.object.spaceClass, "FOUR_COORDINATE_STATE");
  assert.equal(silent.object.coordinates[3].semanticRole, "UNKNOWN");

  // Names are claims. q₄ is not t, and the first three are not x, y, z.
  assert.deepEqual(silent.object.coordinates.map((c) => c.symbol), ["q1", "q2", "q3", "q4"]);
  assert.deepEqual(silent.object.coordinates.map((c) => c.semanticRole), ["UNKNOWN", "UNKNOWN", "UNKNOWN", "UNKNOWN"]);

  // And when the source does say, it is read.
  const stated = one("A four-coordinate state (1, 2, 3, 4) is recorded; the fourth coordinate is the time.");
  assert.equal(stated.object.coordinates[3].semanticRole, "TIME");
});

test("four numbers are not a four-coordinate state", () => {
  const row = bindSourcePrimitives("The matrix row (1, 2, 3, 4) appears in the table.").figures;
  assert.equal(row.filter((f) => f.primitive === "POINT_STATE_4D").length, 0, "four values alone are four values");
});

test("units do not decide identity, and an R4 claim needs them to agree", () => {
  // Entry 17's canonical heterogeneous witness: a valid state, not an ℝ⁴ point.
  const mixed = one("A four-coordinate state (1 m, 2 m, 3 m, 300 K) is recorded.");
  assert.equal(mixed.object.spaceClass, "FOUR_COORDINATE_STATE");
  assert.deepEqual(mixed.object.coordinates.map((c) => c.unit), ["m", "m", "m", "K"]);

  const claimed = one("A four-coordinate state (1 m, 2 m, 3 m, 300 K) is a point of R^4.");
  assert.equal(claimed.reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
  assert.equal(claimed.attribution, "SOURCE_CONTRADICTION");

  const homogeneous = one("A four-coordinate state (1 m, 2 m, 3 m, 4 m) is a point of R^4.");
  assert.equal(homogeneous.object.spaceClass, "EUCLIDEAN_R4_POINT");
});

test("declaring four and writing three is the source's contradiction", () => {
  const short = one("A four-coordinate state (1, 2, 3) is recorded.");
  assert.equal(short.reason, UNBOUND_REASON.CONFLICTING_PARAMETERS);
  assert.equal(short.attribution, "SOURCE_CONTRADICTION");

  // Writing none at all is only incompleteness, not a contradiction.
  const none = one("A four-coordinate state is recorded in Figure 13.");
  assert.equal(none.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.equal(none.attribution, "SOURCE_INCOMPLETE");
});

test("the projection shown is the picture's, written out as a matrix", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const state = one("A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated.");
  const rep = state.representationProjection;
  assert.equal(state.sourceProjection, null, "the source states none");
  assert.deepEqual(rep.matrix, [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]);
  assert.equal(rep.provenance, "PCS_REPRESENTATION");

  const line = describeParameters(state);
  assert.match(line, /source projection NOT STATED/);
  assert.match(line, /PCS_REPRESENTATION/);
  assert.match(line, /present, not on an axis/, "hidden is not absent");
  assert.match(line, /loss YES/);
});

// ── conservation ────────────────────────────────────────────────────────────

test("every refusal is counted exactly once, and the sum says so", async () => {
  const { attributionSplit } = await import("./pcs-primitive-source-binding.js");

  assert.equal(v3.counts.conservation.holds, true);
  assert.equal(v3.counts.conservation.classified, v3refused.length);
  assert.equal(v3.counts.conservation.sum, v3refused.length);

  // The quieter failure a schema test passes: the split survives but loses
  // entries. UI wording can change and the DOM can change; this cannot.
  const short = attributionSplit(v3refused.slice(0, 5));
  assert.equal(short.conservation.holds, true, "a smaller input is still conserved");

  const withStranger = attributionSplit([...v3refused, { attribution: "SOMETHING_NOT_DECLARED" }]);
  assert.equal(withStranger.conservation.holds, false, "an attribution outside the declared set is not silently dropped");
  assert.equal(withStranger.conservation.classified, v3refused.length + 1);
  assert.equal(withStranger.conservation.sum, v3refused.length);
});

test("the merge carries the split through, computed by one function", async () => {
  const { mergeBindings } = await import("./pcs-point-cloud-binding.js");
  const merged = mergeBindings(bindSourcePrimitives("A sphere of radius 2 and diameter 5 cannot both be true. A cylinder appears in Figure 7."), []);
  assert.ok(merged.counts.byAttribution, "the split survived the merge");
  assert.equal(merged.counts.conservation.holds, true);
  assert.equal(merged.counts.conservation.sum, merged.counts.unbound);
});

test("two states on one screen point are told apart, and told about", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const states = v3.figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object);
  assert.equal(states.length, 2);

  // (1,2,3,4) and (1 m,2 m,3 m,300 K) both land on (1,2,3) under P123.
  for (const f of states) {
    assert.ok(f.projectionCollision, `${f.object.stateId} does not know it overlaps`);
    assert.deepEqual(f.projectionCollision.position, [1, 2, 3]);
    assert.equal(f.projectionCollision.merged, false);
    assert.equal(f.projectionCollision.sharesWith.length, 1);
    assert.notEqual(f.projectionCollision.sharesWith[0], f.object.stateId, "a state does not collide with itself");
    assert.match(describeParameters(f), /NOT MERGED/);
    assert.match(describeParameters(f), /never a reason to merge them/);
  }

  // They remain two figures with two identities. Projected equality is not
  // source identity, and the binder's own de-duplication must not take them
  // for one statement said twice.
  assert.notEqual(states[0].object.stateId, states[1].object.stateId);
  assert.notDeepEqual(
    states[0].object.coordinates.map((c) => c.value),
    states[1].object.coordinates.map((c) => c.value),
  );
});

test("a state that overlaps nothing says nothing about overlapping", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const alone = one("A four-coordinate state (5, 6, 7, 8) is recorded.");
  assert.equal(alone.projectionCollision, undefined, "no collision, no claim of one");
  assert.doesNotMatch(describeParameters(alone), /NOT MERGED/);

  // Two states that differ in the shown coordinates do not collide either.
  const apart = bindSourcePrimitives(
    "A four-coordinate state (1, 2, 3, 4) is recorded.\n\nA four-coordinate state (9, 9, 9, 4) is recorded.",
  ).figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object);
  assert.equal(apart.length, 2);
  for (const f of apart) assert.equal(f.projectionCollision, undefined);
});

test("a different declared projection is a different picture and the same state", async () => {
  const { projectionAlternatives, DECLARED_PROJECTIONS, describeParameters } = await import("./pcs-primitive-scene.js");
  const f = one("A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated.");
  const before = JSON.stringify(f.object.coordinates.map((c) => [c.index, c.value, c.unit, c.semanticRole]));

  const alts = projectionAlternatives(f.object, "P123");
  assert.equal(alts.length, DECLARED_PROJECTIONS.length);
  assert.deepEqual(alts.find((a) => a.name === "P123").displays, [1, 2, 3]);
  assert.deepEqual(alts.find((a) => a.name === "P124").displays, [1, 2, 4]);
  assert.deepEqual(alts.find((a) => a.name === "P134").displays, [1, 3, 4]);
  // P234 joined the declared set for entry 18, so that q1 can be the hidden
  // coordinate too — the rule is about every coordinate, not three of them.
  assert.deepEqual(alts.find((a) => a.name === "P234").displays, [2, 3, 4]);
  assert.equal(alts.filter((a) => a.drawn).length, 1, "exactly one is the one drawn");

  // Each hides a different coordinate, and between them they cover all four:
  // there is no coordinate this dictionary can never hide, and so none the
  // rule cannot be demonstrated on.
  assert.deepEqual(alts.map((a) => a.hides).sort(), [1, 2, 3, 4]);
  assert.equal(alts.find((a) => a.name === "P124").hiddenValue, 3);

  // The point of the panel: the view changed and the source did not.
  assert.equal(JSON.stringify(f.object.coordinates.map((c) => [c.index, c.value, c.unit, c.semanticRole])), before);

  const line = describeParameters(f);
  assert.match(line, /the source state is unchanged by any of them/);
  // A matrix cut in half by the card's own separator is worse than none.
  for (const p of DECLARED_PROJECTIONS) assert.ok(!p.matrix.includes("·"), `${p.name} uses the card separator inside its matrix`);
  assert.match(line, /P124 \[1 0 0 0 \| 0 1 0 0 \| 0 0 0 1\]/);
});

// ── an attribute stated in the next sentence ────────────────────────────────

test("an anaphoric continuation is read, and anything looser is not", async () => {
  const { describeParameters } = await import("./pcs-primitive-scene.js");
  const shell = "A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at c = (0, 0, 0).";

  // "Its …" after a sentence naming exactly one region: one statement in two
  // sentences, and reading only the first reports the source as silent about
  // something it said.
  const joined = one(`${shell} Its interior is declared to be the shell material.`);
  assert.equal(joined.status, BINDING_STATUS.BOUND);
  assert.equal(joined.object.interiorSide, "NEGATIVE");
  assert.match(joined.attributeFromNextSentence, /Its interior is declared/);
  assert.match(describeParameters(joined), /read across a sentence break from/);

  // No anaphor: the next sentence is about something else and is not joined.
  const notMine = one(`${shell} The interior of some other set is declared.`);
  assert.equal(notMine.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.equal(notMine.attributeFromNextSentence, undefined);

  // Two regions in one sentence: "its" has two possible referents, so the
  // binder does not pick one. Deciding what a pronoun means is not reading.
  const ambiguous = bindSourcePrimitives(
    "A region is the spherical shell Ω = {x : 1 < ‖x − c‖ < 2} centred at c = (0,0,0) and a second region is the ball ‖x‖ ≤ 5. Its interior is declared to be the shell material.",
  ).figures.filter((f) => f.primitive === "REGION");
  for (const f of ambiguous) assert.equal(f.attributeFromNextSentence, undefined, "a pronoun with two referents is not resolved");

  // And a statement whole in one sentence still binds without any join.
  const inOne = one(`${shell.slice(0, -1)}, whose interior is declared to be the shell material.`);
  assert.equal(inOne.status, BINDING_STATUS.BOUND);
  assert.equal(inOne.attributeFromNextSentence, undefined);
});

// ---------------------------------------------------------------------------
// Entry 22 — nD → 3D Projection
//
// The binder's own temptation here is the one the entry exists to name: a
// paper that never mentioned a projection is SOURCE_SILENT, and a reader that
// manufactured one would be exactly the undisclosed PCS representation that
// fails the second axis.
// ---------------------------------------------------------------------------

const projections = (text) => bindSourcePrimitives(text).figures
  .filter((f) => f.primitive === "ND_PROJECTION");
const oneProjection = (text) => {
  const all = projections(text);
  assert.equal(all.length, 1, `expected one projection card, got ${all.length}`);
  return all[0];
};

test("a declared coordinate-subset projection is read as the source's, with its loss", async () => {
  const f = oneProjection("The 9-dimensional feature vectors are projected onto (q2, q5, q7) for display.");
  assert.equal(f.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(f.object.kind, "ND_PROJECTION");
  assert.equal(f.object.projection.provenance, "SOURCE_DECLARED");
  assert.equal(f.object.projection.method, "COORDINATE_SUBSET");
  assert.equal(f.object.projection.sourceDimension, 9);
  assert.deepEqual([...f.object.projection.selection], [1, 4, 6]);
  // rank 3, so six independent directions are invisible in this picture.
  assert.equal(f.object.projection.loss.rank, 3);
  assert.equal(f.object.projection.loss.kernelDimension, 6);
  // And nowhere does the card carry a list of the six.
  assert.equal(f.object.projection.loss.hiddenValues, undefined);
});

test("the dimension is read from the front of the sentence, not lost with the chunk", () => {
  // Matching only "projected onto" cut "9-dimensional" off the front and the
  // card then reported that it could not say what it discarded, although the
  // source had said n in the same sentence. This is entry 21's brace trap.
  const f = oneProjection("The 12-dimensional records are projected onto (q1, q2, q3).");
  assert.equal(f.object.projection.sourceDimension, 12);
  assert.equal(f.object.projection.loss.kernelDimension, 9);
});

test("two different projections of one dataset are two cards", () => {
  // The third time this class of bug appeared it was a figure key built from
  // a count. Two projections of nine dimensions share a count and are not the
  // same map, so the key carries the selection.
  const both = projections(
    "The 9-dimensional records are projected onto (q1, q2, q3). The same 9-dimensional records are also projected onto (q4, q5, q6).",
  );
  assert.equal(both.length, 2);
  assert.deepEqual(both.map((f) => f.parameters.selection.value), ["1,2,3", "4,5,6"]);
});

test("a paper that mentions no projection produces no projection", () => {
  // The binder's version of the entry's own rule. SOURCE_SILENT is not an
  // invitation to choose one quietly.
  assert.equal(projections("Let {e1, e2, e3} be a basis of V, with dim V = 3.").length, 0);
  assert.equal(projections("The dataset has 40 variables and three outliers.").length, 0);
});

test("a stated matrix shape is not a matrix, and no entries are invented", () => {
  const f = oneProjection("A 3x7 projection matrix P is applied to each of the 7-dimensional records.");
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  // Declared, incompletely. Not contradicted, and not silent either — the
  // source did say it had a projection matrix.
  assert.equal(f.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.equal(f.attribution, "SOURCE_INCOMPLETE");
  assert.match(f.detail, /a stated shape is not a matrix/);
});

test("a silence about the dimension is a silence, not a contradiction", () => {
  // Everything that throws inside build() is reported as INVALID_PARAMETERS,
  // whose attribution is SOURCE_CONTRADICTION. A source that merely never
  // stated its dimension would then be recorded as contradicting itself.
  const all = projections("The data are projected onto a plane.");
  assert.equal(all.length, 1);
  assert.equal(all[0].status, BINDING_STATUS.UNBOUND);
  assert.equal(all[0].reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.equal(all[0].attribution, "SOURCE_SILENT");
  assert.match(all[0].detail, /a count of coordinates is not a dimension/);

  // And a projection named with no method at all is a gap, not a silence:
  // the source did say it projected something.
  const noMethod = projections("The 9-dimensional data underwent dimensionality reduction.");
  assert.equal(noMethod[0].reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.equal(noMethod[0].attribution, "SOURCE_INCOMPLETE");
});

test("a t-SNE sentence is read, and its own silence fails the second axis", () => {
  const f = oneProjection(
    "We reduce the 128-dimensional embeddings with t-SNE, perplexity 30, seed 42, on log-transformed inputs.",
  );
  // The analysis is shown rather than refused — the correction to my blanket
  // t-SNE refusal.
  assert.equal(f.object.projection.method, "TSNE");
  assert.equal(f.object.projection.provenance, "PCS_DERIVED");
  assert.equal(f.object.projection.seed, 42, "the seed is provenance");
  assert.equal(f.object.projection.preprocessing, "log-transformed");
  // Attribution says nothing against the source; integrity does.
  assert.equal(f.object.integrity.verdict, "FAIL");
  assert.ok(f.object.integrity.reasons.includes("LOSS_NOT_DISCLOSED"));
  assert.equal(f.object.integrity.sourceAtFault, false);
});

test("a PCA sentence without loadings stands, and says the rank is not recorded", () => {
  const f = oneProjection("The 50-dimensional data was analysed with PCA; the first three components are shown.");
  assert.equal(f.object.projection.method, "PCA");
  assert.equal(f.object.projection.matrixRecorded, false);
  // Not nonlinear, and not a comfortable number.
  assert.equal(f.object.projection.loss.lossCharacterisation, "RANK_NOT_RECORDED");
  assert.equal(f.object.projection.loss.kernelDimension, null);
  assert.equal(f.object.integrity.verdict, "FAIL");
  assert.ok(f.object.integrity.reasons.includes("PARAMETERS_MISSING"));
});

test("a projection sentence does not also produce a coordinates card", () => {
  // One sentence, one statement. The projection card already carries the
  // dimension, and two cards would say the source wrote two things.
  const figs = bindSourcePrimitives("The 9-dimensional vectors are projected onto (q1, q2, q3).").figures;
  assert.equal(figs.filter((f) => f.primitive === "ND_PROJECTION").length, 1);
  assert.equal(figs.filter((f) => f.primitive === "ND_COORDINATES").length, 0);

  // And a basis sentence with no projection still produces the entry 21 card.
  const basis = bindSourcePrimitives("Let {e1, e2, e3} be a basis of V, with dim V = 3.").figures;
  assert.equal(basis.filter((f) => f.primitive === "ND_COORDINATES").length, 1);
});

// ---------------------------------------------------------------------------
// Entry 23 — Slice
//
// The pair this entry turns on is a prose distinction: a slab whose records
// are all kept and a slab collapsed to one value read almost alike, and only
// the collapsing words tell them apart.
// ---------------------------------------------------------------------------

const slices = (text) => bindSourcePrimitives(text).figures.filter((f) => f.primitive === "SLICE");
const oneSlice = (text) => {
  const all = slices(text);
  assert.equal(all.length, 1, `expected one slice card, got ${all.length}`);
  return all[0];
};

test("a declared cut is read with its condition", () => {
  const f = oneSlice("The 9-dimensional records are sliced at q4 = 0 for display.");
  assert.equal(f.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(f.object.kind, "SLICE");
  assert.equal(f.parameters.condition.value, "q4 = 0");
  assert.equal(f.object.slice.restrictionKind, "EXACT_SLICE");
  assert.equal(f.object.slice.thickness, 0);
  assert.equal(f.object.sourceDimension, 9);
});

test("a thickness is read, and is not read as permission to average", () => {
  // The rule the entry turns on. Keeping every record inside a band is a
  // restriction; a renderer that treats a thickness as a licence starts
  // averaging quietly, and nothing else would say so.
  const kept = oneSlice("The field is restricted to within 0.2 of q4 = 0, and every included record is kept.");
  assert.equal(kept.object.slice.thickness, 0.2);
  assert.equal(kept.object.slice.aggregates, false);
  assert.equal(kept.object.slice.restrictionKind, "THICK_RESTRICTION");
  assert.match(kept.parameters.thickness.text, /not permission to average/);
  assert.equal(kept.parameters.aggregation.value, "NONE");

  const collapsed = oneSlice("Values are averaged over the slab |q4 - 0| <= 0.2.");
  assert.equal(collapsed.object.slice.thickness, 0.2);
  assert.equal(collapsed.object.slice.aggregates, true);
  assert.equal(collapsed.object.slice.restrictionKind, "AGGREGATED_SLAB");
  assert.equal(collapsed.parameters.aggregation.value, "MEAN");
  assert.match(collapsed.parameters.aggregation.text, /a derived representation and a claim/);
});

test("two cuts of one dataset are two cards", () => {
  const both = slices("The 9-dimensional records are sliced at q4 = 0. The same records are also sliced at q4 = 3.");
  assert.equal(both.length, 2);
  assert.deepEqual(both.map((f) => f.parameters.condition.value), ["q4 = 0", "q4 = 3"]);
});

test("a slice and a projection in one sentence are two cards, in order", () => {
  // Overlapping matches are normally dropped so that two readings of the same
  // words cannot both fire. This pair is declared, because the sentence
  // reports two operations and entry 23 says their order is part of what was
  // done — a reading that kept one would lose what the sentence is evidence
  // for.
  const figs = bindSourcePrimitives(
    "The 9-dimensional records are sliced at q4 = 0 and then projected onto (q1, q2, q3).",
  ).figures;
  const slice = figs.find((f) => f.primitive === "SLICE");
  const projection = figs.find((f) => f.primitive === "ND_PROJECTION");
  assert.ok(slice, "the slice is read");
  assert.ok(projection, "the projection is read");
  assert.equal(slice.parameters.condition.value, "q4 = 0");
  assert.equal(projection.parameters.selection.value, "1,2,3");
});

test("a cut nobody located is a silence, and PCS does not choose one", () => {
  const f = oneSlice("The authors take a slice but never say where.");
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  assert.equal(f.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.equal(f.attribution, "SOURCE_SILENT");
  assert.match(f.detail, /PCS does not choose one on its behalf/);
});

test("a coordinate-free condition and a categorical one are both legal cuts", () => {
  // A slice is not hard-coded as hyperplane geometry.
  const free = oneSlice("The object is restricted to the set where F(x) = 0.");
  assert.equal(free.parameters.condition.value, "F(x) = 0");
  assert.equal(free.extra === undefined ? free.sliceConditionKind : free.sliceConditionKind, "COORDINATE_FREE");

  const categorical = oneSlice('Readings are restricted to instrument = "spectrometer".');
  assert.equal(categorical.parameters.condition.value, "instrument = spectrometer");
  assert.equal(categorical.object.slice.condition.isHyperplane, false);
});

test("a level set stays entry 14's, and is not taken for a cut", () => {
  // A level set is a restriction in the mathematics, and the dictionary
  // already has an entry for it. Claiming the phrase here took an
  // isosurface's own sentence away from the entry that holds it.
  const figs = bindSourcePrimitives(
    "An isosurface is the level set f(x, y, z) = x^2 + y^2 + z^2 at the isovalue c = 1, extracted on a grid of 20 x 20 x 20 cells over -2 <= x, y, z <= 2.",
  ).figures;
  assert.equal(figs.filter((f) => f.primitive === "SLICE").length, 0);
  assert.equal(figs.filter((f) => f.primitive === "ISOSURFACE").length, 1);
});

test("a cross-section is a cut, and a slice sentence produces no coordinates card", () => {
  const cs = oneSlice("A cross-section at t = 2 is shown.");
  assert.equal(cs.parameters.condition.value, "t = 2");

  const figs = bindSourcePrimitives("The 9-dimensional records are sliced at q4 = 0.").figures;
  assert.equal(figs.filter((f) => f.primitive === "ND_COORDINATES").length, 0);
});

// ---------------------------------------------------------------------------
// Entry 24 · time / parameter animation
//
// The entry plays what other entries admitted and admits nothing itself, so
// the binder's job here is narrower than it looks: read the three records a
// source can actually state — what varies, what orders the frames, how
// playback time maps onto the parameter — and refuse, by name, each of the
// things a source leaves out. The two axioms the reader is built to keep are
//
//     ANIMATION PARAMETER ≠ TIME
//     a file order is not a source order
//
// and each has a witness here that fires and one that does not.
// ---------------------------------------------------------------------------

const anims = (text) => bindSourcePrimitives(text).figures.filter((f) => f.primitive === "ANIMATION");
const oneAnim = (text) => {
  const all = anims(text);
  assert.equal(all.length, 1, `expected one animation card, got ${all.length}`);
  return all[0];
};

test("a declared sweep is read with its parameter, its order and its frame count", () => {
  const f = oneAnim("The 4D trajectory is animated over temperature at T = 300, 400, 500 across 3 frames.");
  assert.equal(f.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(f.object.kind, "ANIMATION");
  assert.equal(f.object.frameCount, 3);
  assert.equal(f.object.parameter.role, "TEMPERATURE");
  // The symbol the source itself wrote, not the role's default letter.
  assert.equal(f.object.parameter.symbol, "T");
  assert.equal(f.object.order.orderSource, "SOURCE_PARAMETER_VALUES");
  assert.equal(f.object.order.owner, "SOURCE_EVIDENCE");
});

test("the parameter is read, never assumed to be time", () => {
  // Fires: the sentence says "time series" and varies temperature. Reading the
  // word "time" as the parameter would break the entry's own axiom inside the
  // entry's own binder.
  const sweep = oneAnim("A time series of 3 frames is animated over temperature at T = 300, 400, 500.");
  assert.equal(sweep.object.parameter.role, "TEMPERATURE");

  // Does not fire: a source that varies time has said so, and TIME is one of
  // eleven roles rather than the default.
  const clock = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10.");
  assert.equal(clock.object.parameter.role, "TIME");
});

test("an animation with nothing varying is the source's silence, not a clock", () => {
  const f = oneAnim("An animation of 20 frames is included.");
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  assert.equal(f.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.equal(f.attribution, "SOURCE_SILENT");
  assert.match(f.detail, /does not assume it is time/);
});

test("a file order is not a source order", () => {
  const f = oneAnim("The animation has 12 snapshots over time and the frames are named frame_1.png through frame_12.png.");
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  assert.equal(f.reason, UNBOUND_REASON.PARAMETERS_NOT_IN_SOURCE);
  assert.match(f.detail, /a file order is not a source order/);

  // The same sentence with the values stated binds, so the refusal above is
  // about the missing order and not about the file names.
  const ok = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10, named frame_1.png through frame_4.png.");
  assert.equal(ok.status, BINDING_STATUS.BOUND_LOCAL_FRAME);
  assert.equal(ok.object.order.orderSource, "SOURCE_PARAMETER_VALUES");
});

test("a range swept in N steps is ambiguous and is refused by name", () => {
  // Five steps between two endpoints is five frames or six. The source does
  // not say, and picking the reading that happens to parse would put a frame
  // count on the card that nobody stated.
  const f = oneAnim("The simulation was animated over temperature from 300 K to 500 K in 5 equal steps.");
  assert.equal(f.status, BINDING_STATUS.UNBOUND);
  assert.equal(f.reason, UNBOUND_REASON.INCOMPLETE_PARAMETERS);
  assert.match(f.detail, /5 frames or 6/);

  // A range with a stated number of values is not ambiguous, and the derived
  // values are marked as derived.
  const ok = oneAnim("The simulation was animated over temperature from 300 K to 500 K at 5 values.");
  assert.equal(ok.object.frameCount, 5);
  assert.equal(ok.parameters.parameterValues.source, "DERIVED_FROM_STATED_RANGE");
  assert.deepEqual([...ok.object.parameter.values], [300, 350, 400, 450, 500]);
});

test("a declared count with fewer values read is not blamed on the source", () => {
  const f = oneAnim("The field is shown as a time series of 40 snapshots at t = 0, 1, 2.");
  assert.equal(f.reason, UNBOUND_REASON.EXTRACTION_SHORT_OF_DECLARED);
  assert.equal(f.attribution, "UNATTRIBUTED");
});

test("the playback mapping always has an owner, and PCS's ownership is disclosed", () => {
  // PCS is the one playing it, so a mapping exists whatever the source said.
  // What this entry calls an integrity failure is an *undisclosed* PCS
  // representation, so the card names PCS rather than staying quiet.
  const mine = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10.");
  assert.equal(mine.object.mapping.owner, "PCS_REPRESENTATION");
  assert.equal(mine.parameters.playbackMapping.source, "UNSTATED_IN_SOURCE");
  assert.match(mine.parameters.playbackMapping.text, /PCS plays one frame per step and this card says so/);
  assert.equal(mine.object.mapping.rateIsEvidence, false);

  // A source that states its own rate owns it.
  const theirs = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10 and is played back at 30 fps.");
  assert.equal(theirs.object.mapping.owner, "SOURCE_EVIDENCE");
  assert.equal(theirs.object.mapping.rateIsEvidence, true);
  assert.equal(theirs.object.mapping.secondsPerFrame, 1 / 30);
});

test("a declared periodicity is the source's loop and a replay word is not", () => {
  const periodic = oneAnim("A periodic time series of 4 configurations at t = 0, 1, 2, 3 is shown.");
  assert.equal(periodic.object.loop, "SOURCE_PERIODICITY");
  assert.equal(periodic.object.periodicityStated, true);

  const replay = oneAnim("The animation of 4 snapshots at t = 0, 1, 2, 3 loops when it reaches the end.");
  assert.equal(replay.object.loop, "UI_REPLAY");
  assert.equal(replay.object.periodicityStated, false);
});

test("a rate read off the playback is recorded and is not established", () => {
  const f = oneAnim("The animation of 4 snapshots at t = 0, 1, 2, 10 shows the system speeding up.");
  assert.equal(f.object.dynamicsClaimed, true);
  assert.equal(f.object.dynamicsEstablished, false);

  const quiet = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10.");
  assert.equal(quiet.object.dynamicsClaimed, false);
});

test("the binder reads an animation and does not assemble one", () => {
  // Entry 24 admits nothing itself. One sentence counting its frames is not
  // the admission of four display states, so the card carries the three
  // records and says plainly that the assembly belongs elsewhere.
  const f = oneAnim("The animation has 4 snapshots at t = 0, 1, 2, 10.");
  assert.equal(f.object.assembled, false);
  assert.equal(f.object.framesAdmittedHere, false);
  assert.match(f.object.assemblyNote, /admitted by the entry that draws them/);
});

test("one sentence that projects and then animates produces both cards", () => {
  // Entry 22's pattern carries a trailing window wide enough to cover the word
  // "animated", and an undeclared overlap is dropped — which took the
  // projection card away the first time this pair met. The pair is declared,
  // so the sentence reports both operations the source performed.
  const figs = bindSourcePrimitives(
    "The 9-dimensional vectors are projected onto (q2, q5, q7) and animated over pressure, ordered by increasing pressure, in 3 frames.",
  ).figures;
  assert.equal(figs.filter((f) => f.primitive === "ND_PROJECTION" && f.status !== BINDING_STATUS.UNBOUND).length, 1);
  assert.equal(figs.filter((f) => f.primitive === "ANIMATION" && f.status !== BINDING_STATUS.UNBOUND).length, 1);
});

test("one sentence that slices and then animates produces both cards", () => {
  const figs = bindSourcePrimitives(
    "The dataset is sliced at q4 = 0 and animated over temperature at T = 300, 400, 500 across 3 frames.",
  ).figures;
  assert.equal(figs.filter((f) => f.primitive === "SLICE" && f.status !== BINDING_STATUS.UNBOUND).length, 1);
  assert.equal(figs.filter((f) => f.primitive === "ANIMATION" && f.status !== BINDING_STATUS.UNBOUND).length, 1);
});

test("a source that never spoke of an animation gets no animation card", () => {
  // The entry's own rule enforced at the door: a paper that said nothing is
  // SOURCE_SILENT, and a binder that made an animation out of an ordered list
  // would be the undisclosed PCS representation the entry refuses.
  assert.equal(anims("The trajectory passes through (0, 0, 0), (1, 1, 1) and (2, 4, 8).").length, 0);
  assert.equal(anims("We measured the sphere of radius 2 at the origin.").length, 0);
});
