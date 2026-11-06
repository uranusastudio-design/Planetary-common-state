/**
 * The primitive scene and its wiring into the workspace.
 *
 * The upload path is the one a person uses: the test paper goes through
 * normalizeTextArtifact and buildUnifiedProductionGraph, exactly as ANALYZE
 * runs it, and the Model Space's MATHEMATICAL view must then be available and
 * carry the figures.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { fitTransform, fitted, describeParameters } from "./pcs-primitive-scene.js";
import { bindSourcePrimitives } from "./pcs-primitive-source-binding.js";
import { sphere, boundingBox as sphereBox } from "./pcs-primitive-sphere.js";
import { cuboid, boundingBox as cuboidBox } from "./pcs-primitive-cuboid.js";
import { cylinder } from "./pcs-primitive-cylinder.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const Workspace = require("./generic-model-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const paper = readFileSync(path.join(here, "primitive-binding-test-paper.md"), "utf8");

async function analyse(text, id = "primitive-paper") {
  const artifact = await Core.normalizeTextArtifact({ id, title: "Primitive Binding Test Paper v1", text, pages: [{ page: 1, text }] });
  return buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
}

test("uploading the test paper attaches the bound primitives to the production graph", async () => {
  const graph = await analyse(paper);
  assert.deepEqual({ ...graph.primitiveFigures.counts }, {
    bound: 13,
    unbound: 7,
    byAttribution: { SOURCE_CONTRADICTION: 2, SOURCE_INCOMPLETE: 1, SOURCE_SILENT: 3, DICTIONARY_LIMIT: 1, UNATTRIBUTED: 0 },
    conservation: { classified: 7, sum: 7, holds: true },
  });
  const routes = graph.rendererCapabilities.records.filter((r) => r.renderer.startsWith("PRIMITIVE_"));
  // Twenty since entry 10: the unit ball in "the unit sphere S² bounds the
  // unit ball" is a figure of its own, and it used to be invisible.
  assert.equal(routes.length, 20);
  assert.equal(routes.filter((r) => r.status === "AVAILABLE").length, 13);
  assert.ok(routes.filter((r) => r.status !== "AVAILABLE").every((r) => r.reason), "a refused primitive has no reason on its route");
});

test("the MATHEMATICAL view opens for a paper that states primitives, even with no other mathematics", async () => {
  const graph = await analyse("A cylinder with radius 1 and height 2 is centered at (0, 0, 0).", "plain");
  assert.equal(graph.primitiveFigures.counts.bound, 1);
  assert.deepEqual(Workspace.secondaryViewAvailability("MATHEMATICAL", graph), { available: true, reason: null });
});

test("a paper with no primitives gets none, and the view falls back to its old rule", async () => {
  const graph = await analyse("We study the growth rate of a population over time. The rate is r(t) = 2t.", "none");
  assert.equal(graph.primitiveFigures.figures.length, 0);
  assert.equal(graph.rendererCapabilities.records.filter((r) => r.renderer.startsWith("PRIMITIVE_")).length, 0);
});

test("the fit is one scale and one offset, and keeps every figure inside the view", () => {
  const objects = [
    sphere({ center: [10, 0, 0], radius: 2 }),
    cuboid({ center: [-6, 4, 1], size: [2, 2, 6] }),
    cylinder({ center: [0, -8, 0], radius: 1, height: 3 }),
  ];
  const fit = fitTransform(objects, 1.3);
  const moved = objects.map((o) => fitted(o, fit.offset, fit.k));
  for (const o of moved) {
    const bb = o.kind === "SPHERE" ? sphereBox(o) : o.kind === "CUBOID" ? cuboidBox(o) : null;
    if (!bb) continue;
    for (const v of [...bb.min, ...bb.max]) assert.ok(Math.abs(v) <= 1.3 + 1e-9, `a fitted figure reaches ${v}`);
  }
  // Similarity: ratios of sizes and of distances survive.
  assert.ok(Math.abs(moved[0].radius / moved[2].radius - 2) < 1e-12);
  const d = (a, b) => Math.hypot(...a.center.map((x, i) => x - b.center[i]));
  assert.ok(Math.abs(d(moved[0], moved[1]) / d(objects[0], objects[1]) - fit.k) < 1e-12);
});

test("a figure without a stated centre never enters the shared scene", () => {
  const binding = bindSourcePrimitives(paper);
  const placed = binding.figures.filter((f) => f.status === "BOUND");
  assert.equal(placed.length, 8);
  assert.ok(placed.every((f) => f.center), "a placed figure has no centre");
  const local = binding.figures.filter((f) => f.status === "BOUND_LOCAL_FRAME");
  for (const f of local) {
    // A self-fitting primitive says "own frame"; one the scene could have
    // merged says "local frame". Both refuse to claim a place they were
    // never given, and the two wordings must not be mixed up.
    assert.match(
      describeParameters(f),
      /((centre not stated|not which point of the cone) · local frame|own frame · not merged)$/,
      `${f.primitive} said: ${describeParameters(f)}`,
    );
  }
});

test("the card text reads back the source's own numbers, units and derivations", () => {
  const [f] = bindSourcePrimitives("一個球體，直徑 3 m，中心在 (1, 2, 3)。").figures;
  assert.equal(describeParameters(f), "radius = 1.5 m (from diameter) · centre (1, 2, 3)");
});

test("the runtime rebuilds stored graphs under exactly the pipeline's version", async () => {
  // Two copies of one string: if they drift, stored papers are either never
  // rebuilt (and never gain primitives) or rebuilt on every load.
  const { PRODUCTION_PIPELINE_VERSION } = await import("./pcs-production-unification.js");
  const runtime = readFileSync(path.join(here, "research-workspace-runtime.js"), "utf8");
  const [, declared] = runtime.match(/const PRODUCTION_PIPELINE_SCHEMA = "([^"]+)"/) || [];
  assert.equal(declared, PRODUCTION_PIPELINE_VERSION);
  assert.ok(!/schema_version !== "pcs-production-/.test(runtime), "a hard-coded version is still compared somewhere");
  const graph = await analyse("A sphere of radius 1.", "versioned");
  assert.equal(graph.productionPipeline.schema_version, PRODUCTION_PIPELINE_VERSION);
});

test("ANALYZE selects the paper it just analysed, not the first stored one", () => {
  const runtime = readFileSync(path.join(here, "research-workspace-runtime.js"), "utf8");
  const body = runtime.slice(runtime.indexOf("async function analyze()"), runtime.indexOf("function compare()"));
  assert.match(body, /state\.selectedId = analysedNow\[analysedNow\.length - 1\]/);
});

test("the cone card says where its centre came from, or that the point was ambiguous", () => {
  const binding = bindSourcePrimitives(paper);
  const cones = binding.figures.filter((f) => f.primitive === "CONE" && f.status !== "UNBOUND").map(describeParameters);
  assert.ok(cones.some((t) => t.includes("centre (0, 0, -2) · derived from base centre (0, 0, -3)")), cones.join("\n"));
  assert.ok(cones.some((t) => t.includes("derived from vertex (3, 3, 1)")));
  assert.ok(cones.some((t) => t.includes("point (5, 5, 0) given, but not which point of the cone · local frame")));
});

test("a cone fits into the shared scene like every other primitive", async () => {
  const { cone } = await import("./pcs-primitive-cone.js");
  const k = cone({ center: [4, 0, 0], radius: 1, height: 2 });
  const fit = fitTransform([k, sphere({ center: [-4, 0, 0], radius: 1 })], 1.3);
  const moved = fitted(k, fit.offset, fit.k);
  assert.equal(moved.kind, "CONE");
  assert.ok(Math.abs(moved.height / moved.radius - 2) < 1e-12, "the fit changed the cone's proportions");
});

// ── every drawable figure must actually draw ────────────────────────────────

/**
 * A canvas that records which methods were called. Property reads return a
 * string so that assignments like ctx.fillStyle = … behave, and every known
 * method is a function, because a stub that returns "" for lineTo silently
 * produces the very result this test exists to catch.
 */
const CANVAS_METHODS = new Set([
  "save", "restore", "beginPath", "closePath", "moveTo", "lineTo", "arc", "arcTo",
  "rect", "fill", "stroke", "fillRect", "strokeRect", "clearRect", "fillText",
  "strokeText", "setLineDash", "clip", "translate", "rotate", "scale",
  "setTransform", "resetTransform", "measureText", "bezierCurveTo",
  "quadraticCurveTo", "ellipse", "drawImage", "createLinearGradient",
  "createRadialGradient", "createPattern",
]);

const recordingCanvas = () => {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, k) => {
      if (k === "canvas") return { width: 84, height: 84 };
      if (CANVAS_METHODS.has(k)) return (...args) => { calls.push(k); return { addColorStop() {}, width: 10 }; };
      return "";
    },
    set: () => true,
  });
  return { ctx, calls };
};

test("every figure the page says it drew puts marks on the canvas", async () => {
  const { bindSourcePrimitives, BINDING_STATUS } = await import("./pcs-primitive-source-binding.js");
  const { drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const { readFileSync } = await import("node:fs");
  const { default: path } = await import("node:path");
  const { fileURLToPath } = await import("node:url");

  const here = path.dirname(fileURLToPath(import.meta.url));
  const v3 = readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8");
  const drawn = bindSourcePrimitives(v3).figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);
  const cam = makeCamera({});
  const MARKS = new Set(["fill", "stroke", "fillRect", "arc", "moveTo", "lineTo", "fillText"]);

  const silent = [];
  const seen = new Set();
  for (const f of drawn) {
    const { ctx, calls } = recordingCanvas();
    drawPrimitive(ctx, f.object, cam, { cx: 42, cy: 42, scale: 30 });
    if (calls.filter((c) => MARKS.has(c)).length === 0) silent.push(`${f.primitive} (${f.object.kind})`);
    seen.add(f.primitive);
  }

  // drawPrimitive switches on object.kind, which is not always the entry's
  // name: an isosurface's kind is ISOSURFACE_EXTRACTION and a region's is
  // BOUNDARY_REGION. Both once fell through to the default and drew nothing,
  // with the counts, the card text and the tests all still correct — a right
  // number beside an empty picture, found by a person looking at a thumbnail.
  assert.deepEqual(silent, [], `these figures drew nothing: ${silent.join(", ")}`);
  // Twenty-four now: the sixteen of the dictionary, the 4D state, vector,
  // trajectory and field, the nD representation record, the projection, the
  // slice and the animation. The number is asserted rather than inferred so
  // that an entry quietly dropping out of the paper is caught here too.
  //
  // Entry 24 is the reason this test exists in the form it does. Its figures
  // are the first that draw *slots* rather than states — the binder reads
  // three records and assembles nothing, because the entry admits nothing
  // itself — and a card that drew empty slots and no marks at all would look
  // exactly like a card that was correct and look nothing like one.
  assert.equal(seen.size, 24, `only ${seen.size} entries were exercised`);
  assert.ok(seen.has("VECTOR_4D"), "entry 18 draws, and is exercised by the paper");
  assert.ok(seen.has("TRAJECTORY_4D"), "entry 19 draws, and is exercised by the paper");
  assert.ok(seen.has("FIELD_4D"), "entry 20 draws, and is exercised by the paper");
  assert.ok(seen.has("ND_COORDINATES"), "entry 21 draws its record, and is exercised by the paper");
  assert.ok(seen.has("ND_PROJECTION"), "entry 22 draws, and is exercised by the paper");
  assert.ok(seen.has("SLICE"), "entry 23 draws, and is exercised by the paper");
  assert.ok(seen.has("ANIMATION"), "entry 24 draws, and is exercised by the paper");
});

// ── entry 22 on the page ───────────────────────────────────────────────────

test("the projection cards say on the page what each one discarded", async () => {
  const scene = await import("./pcs-primitive-scene.js");
  const { drawPrimitive } = scene;
  const { bindSourcePrimitives, BINDING_STATUS } = await import("./pcs-primitive-source-binding.js");
  const { default: assert2 } = await import("node:assert/strict");
  const { readFileSync } = await import("node:fs");
  const { default: path } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const here = path.dirname(fileURLToPath(import.meta.url));
  const figures = bindSourcePrimitives(readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8")).figures;
  const cards = figures.filter((f) => f.primitive === "ND_PROJECTION" && f.status !== BINDING_STATUS.UNBOUND);

  // Items 98 and 99 are two projections of one nine-dimensional dataset.
  // They share a source dimension and are not the same map; a figure key
  // built from a count would make the second a mention of the first. That
  // bug has now appeared at 19, 20 and 21, and this is where its fourth
  // form would show.
  const subsets = cards.filter((f) => f.object.projection.method === "COORDINATE_SUBSET");
  assert2.equal(subsets.length, 3, "projections of one dataset do not collapse into one card");
  assert2.deepEqual(subsets.map((f) => f.parameters.selection.value).sort(), ["1,2,3", "1,2,3", "2,5,7"]);
  // Two of the three select the same coordinates and come from sources of
  // different dimension. Same selection, different source, two cards — the
  // key is built from what distinguishes the maps, not from a count.
  const sameSelection = subsets.filter((f) => f.parameters.selection.value === "1,2,3");
  assert2.equal(new Set(sameSelection.map((f) => f.object.projection.sourceDimension)).size, 2);

  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  // recordingCanvas counts marks; this one also keeps the words, because
  // what entry 22 must not say is as important as that it drew.
  const speakingCanvas = () => {
    const calls = [];
    const texts = [];
    const ctx = new Proxy({}, {
      get: (_, k) => {
        if (k === "canvas") return { width: 84, height: 84 };
        if (k === "fillText" || k === "strokeText") {
          return (...args) => { calls.push(k); texts.push(String(args[0])); return undefined; };
        }
        if (CANVAS_METHODS.has(k)) return (...args) => { calls.push(k); return { addColorStop() {}, width: 10 }; };
        return "";
      },
      set: () => true,
    });
    return { ctx, calls, texts };
  };

  const cam = makeCamera({});
  for (const f of cards) {
    const { ctx, calls, texts } = speakingCanvas();
    drawPrimitive(ctx, f.object, cam, { cx: 150, cy: 100, scale: 60 }, { frameWidth: 420, safeTop: 0 });
    const printed = (texts || []).join(" ");
    assert2.ok(calls.length > 0, "the card draws");

    // Whatever else is on the card, no projection may list the coordinates
    // it discarded. That is the thing entry 22 exists to replace with a
    // loss record.
    assert2.ok(!/\bq(?:[4-9]|\d\d)\b/.test(printed.replace(/q[257]\b/g, "")),
      `a card listed hidden coordinates: ${printed}`);

    const proj = f.object.projection;
    if (proj.traits.dataDerived) {
      // DISPLAY AXIS ≠ SOURCE COORDINATE, on the page and not only in the
      // module. The schematic wrote q1 q2 q3 on a PCA plot whose own caption
      // denied it, twice.
      assert2.ok(!/\bq\d/.test(printed), `a data-derived card named a source coordinate: ${printed}`);
    }
  }
});

// ── one witness, from the source to the line the page shows ─────────────────

/**
 * A paper small enough to read at a glance, carrying one refusal of each
 * attribution. It goes through the real pipeline — normalizeTextArtifact and
 * buildUnifiedProductionGraph, the same calls ANALYZE makes — and then
 * through the function that builds the header's text.
 *
 * It exists because deployment continuity had been verified and information
 * continuity had not: every module was live and a field was being dropped in
 * the middle, so a number that existed in the code never reached the page.
 */
const WITNESS = [
  "A sphere of radius 2 and diameter 5 cannot both be true.",
  "An ellipsoid with a = 2 and b = 1 is mentioned without its third semi-axis.",
  "A cylinder appears in Figure 7, but its size is not given anywhere in the text.",
  "The three-sphere S3 is a manifold in R4 and is not the sphere this dictionary draws.",
  "A point cloud of 9 samples is listed as (9,0,0), (9,1,0), (9,0,1) and (9,1,1).",
].join("\n\n");

test("one of each attribution survives the whole pipeline and reaches the header", async () => {
  const { sourcePrimitiveHeadline } = await import("./pcs-primitive-scene.js");
  const graph = await analyse(WITNESS, "attribution-witness");
  const binding = graph.primitiveFigures;

  const by = binding.counts.byAttribution;
  assert.equal(by.SOURCE_CONTRADICTION, 1, "radius 2 and diameter 5");
  assert.equal(by.SOURCE_INCOMPLETE, 1, "two of three semi-axes");
  assert.ok(by.SOURCE_SILENT >= 1, "a cylinder named with no size");
  assert.equal(by.DICTIONARY_LIMIT, 1, "S³ is not this dictionary's sphere");
  assert.equal(by.UNATTRIBUTED, 1, "nine declared, four read");

  // Conservation holds across the merge, which is where the split was lost.
  assert.equal(binding.counts.conservation.holds, true);
  assert.equal(binding.counts.conservation.sum, binding.counts.unbound);

  // And the line the page shows carries every one of them, by name.
  const headline = sourcePrimitiveHeadline(binding);
  assert.match(headline.share, /1 CONTRADICTION/);
  assert.match(headline.share, /1 INCOMPLETE/);
  assert.match(headline.share, /SILENT · NOT A DEFECT/);
  assert.match(headline.share, /1 THIS DICTIONARY/);
  assert.match(headline.share, /1 NOT SETTLED/);
  assert.equal(headline.conservation, null, "nothing was lost, so nothing is announced");
});

test("a split that loses entries is announced, not absorbed", async () => {
  const { sourcePrimitiveHeadline } = await import("./pcs-primitive-scene.js");
  const graph = await analyse(WITNESS, "attribution-witness-broken");
  const binding = graph.primitiveFigures;

  // The failure this guards against: the counts survive, three of the five
  // classes do not, and the page reads as a smaller paper.
  const damaged = {
    figures: binding.figures,
    counts: {
      ...binding.counts,
      byAttribution: { ...binding.counts.byAttribution, SOURCE_SILENT: 0, DICTIONARY_LIMIT: 0 },
      conservation: { classified: binding.counts.unbound, sum: binding.counts.unbound - 2, holds: false },
    },
  };
  const headline = sourcePrimitiveHeadline(damaged);
  assert.match(headline.conservation, /ATTRIBUTION NOT CONSERVED/);
  assert.match(headline.conservation, /a fault in the reading, not in the source/);
});

test("the scene classifies figures by one key, not two", async () => {
  const scene = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives, BINDING_STATUS } = await import("./pcs-primitive-source-binding.js");
  const { readFileSync } = await import("node:fs");
  const { default: path } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const here = path.dirname(fileURLToPath(import.meta.url));
  const drawn = bindSourcePrimitives(readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8"))
    .figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);

  // Two entries have an object whose kind is not the entry's name. Every
  // classifier must read the same key, or one of them silently answers about
  // a different thing — which is how two figures came to draw nothing.
  const differing = drawn.filter((f) => f.object.kind !== f.primitive).map((f) => `${f.primitive}/${f.object.kind}`);
  assert.deepEqual([...new Set(differing)].sort(), ["ISOSURFACE/ISOSURFACE_EXTRACTION", "REGION/BOUNDARY_REGION"]);

  for (const f of drawn) {
    const byName = { ...f, object: { ...f.object, kind: f.primitive } };
    assert.equal(
      scene.isMergeable(f), scene.isMergeable(byName),
      `${f.primitive} is classified differently depending on whether its kind matches its name`,
    );
    assert.equal(scene.isDataFigure(f), scene.isDataFigure(byName));
    assert.equal(scene.isSelfFitting(f), scene.isSelfFitting(byName));
  }
});

test("the 4D card passes entry 17's own checks, including the machine half of 17.43 and 17.44", async () => {
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const R = await import("./pcs-primitive-4d-point-state-render.js");
  const state = bindSourcePrimitives(
    "A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated.",
  ).figures[0].object;

  // The scene declares the selection [1, 2, 3], not the equivalent general
  // matrix. Both are legal, and only the selection lets the readout say which
  // coordinate each axis carries and which is hidden — a general linear map
  // mixes them, so entry 17 answers null rather than guessing, and the gate
  // would have nothing to check.
  const projected = R.projectStates([state], [1, 2, 3], R.camera3D({}), { cx: 42, cy: 42, scale: 15 });
  assert.equal(projected.status, "STATE_VALID");
  const readout = R.stateReadout(state, projected);

  assert.equal(R.axesAreAttributed(readout), true, "17.43 and 17.44, the half a machine can check");
  assert.deepEqual(readout.representation.axes, ["q1 (role UNKNOWN)", "q2 (role UNKNOWN)", "q3 (role UNKNOWN)"]);
  assert.deepEqual(readout.representation.hidden, [4], "the hidden coordinate is named, not dropped");
  assert.equal(R.projectionAndCameraDistinguished(readout), true, "the camera is not the 4D projection");
  assert.equal(R.readoutIsTruthfullyFormatted(readout), true);

  // A general matrix is refused the attribution rather than given a guess.
  const { linearProjection } = await import("./pcs-primitive-4d-point-state.js");
  const general = R.projectStates([state], linearProjection([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]), R.camera3D({}), { cx: 42, cy: 42, scale: 15 });
  assert.equal(R.axesAreAttributed(R.stateReadout(state, general)), false, "a mixing map has no per-axis answer, and none is invented");
});

test("choosing a projection changes the picture and not the state", async () => {
  const { drawPrimitive, DECLARED_PROJECTIONS } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { makeCamera } = await import("./pcs-math-renderer-3d.js");
  const state = bindSourcePrimitives("A four-coordinate state (1, 2, 3, 4) is recorded.").figures[0].object;
  const before = JSON.stringify(state.coordinates.map((c) => [c.index, c.value, c.unit, c.semanticRole]));
  const cam = makeCamera({});

  const where = [];
  for (const d of DECLARED_PROJECTIONS) {
    const { ctx, calls } = recordingCanvas();
    let at = null;
    const spy = new Proxy(ctx, { get: (t, k) => (k === "arc" ? (x, y, ...rest) => { at = [Math.round(x), Math.round(y)]; return t.arc(x, y, ...rest); } : t[k]) });
    drawPrimitive(spy, state, cam, { cx: 42, cy: 42, scale: 30 }, { projection: d.name });
    assert.ok(calls.filter((c) => c === "fill" || c === "arc").length > 0, `${d.name} drew nothing`);
    where.push(at);
  }

  // One picture per declared projection, and no two alike: a switch that
  // redrew the same point would be demonstrating nothing.
  assert.equal(where.length, DECLARED_PROJECTIONS.length);
  assert.equal(new Set(where.map((w) => JSON.stringify(w))).size, DECLARED_PROJECTIONS.length, `the projections drew at ${JSON.stringify(where)}`);

  // Every coordinate can be the hidden one. With P234 absent, q1 never could,
  // and "the hidden one follows the projection" was unreachable for a quarter
  // of the coordinates it speaks about.
  assert.deepEqual(DECLARED_PROJECTIONS.map((d) => d.hides).sort(), [1, 2, 3, 4]);

  // And the state is the same object afterwards. This is the whole claim of
  // the panel: the view is a choice, the source is not.
  assert.equal(JSON.stringify(state.coordinates.map((c) => [c.index, c.value, c.unit, c.semanticRole])), before);

  // An unknown name falls back rather than drawing nothing at all.
  const { ctx, calls } = recordingCanvas();
  drawPrimitive(ctx, state, cam, { cx: 42, cy: 42, scale: 30 }, { projection: "P999" });
  assert.ok(calls.filter((c) => c === "fill" || c === "arc").length > 0);
});

test("the projection buttons belong to a 4D state, and to no other selection", async () => {
  // The control was synchronised when the selection changed and not when the
  // scene was built, so on a freshly analysed paper it stood open offering a
  // choice about a figure nobody had selected. Found by looking at the page.
  // The DOM could not answer this in a test, so the decision is a function.
  const { projectionControlVisible } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives, BINDING_STATUS } = await import("./pcs-primitive-source-binding.js");
  const { readFileSync } = await import("node:fs");
  const { default: path } = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const here = path.dirname(fileURLToPath(import.meta.url));
  const drawn = bindSourcePrimitives(readFileSync(path.join(here, "primitive-binding-test-paper-v3.md"), "utf8"))
    .figures.filter((f) => f.status !== BINDING_STATUS.UNBOUND);

  // Nothing selected, and the ALL view, are the same answer: not shown.
  assert.equal(projectionControlVisible(null), false);
  assert.equal(projectionControlVisible(undefined), false);

  const fourD = drawn.filter((f) => f.primitive === "POINT_STATE_4D");
  assert.ok(fourD.length >= 1);
  for (const f of fourD) assert.equal(projectionControlVisible(f), true);
  for (const f of drawn.filter((f) => f.primitive !== "POINT_STATE_4D")) {
    assert.equal(projectionControlVisible(f), false, `${f.primitive} offered a 4D projection control`);
  }
});

test("the report a card prints and the card itself read one function", async () => {
  const { primitiveReport, describeParameters, stateLabel } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const binding = bindSourcePrimitives("A sphere of radius 2 is centred at (0, 0, 0). A cylinder appears in Figure 7, but its size is not given anywhere in the text.");
  const report = primitiveReport(binding);

  assert.match(report.counts, /SOURCE PRIMITIVES \d+ DRAWN/);
  assert.equal(report.figures.length, binding.figures.length);

  const drawn = binding.figures.find((f) => f.status !== "UNBOUND");
  const row = report.figures[binding.figures.indexOf(drawn)];
  assert.equal(row.title, `#${binding.figures.indexOf(drawn) + 1} ${drawn.primitive} · ${stateLabel(drawn)}`);
  assert.equal(row.detail, describeParameters(drawn), "the paper and the card must not describe the same figure differently");

  const refused = binding.figures.find((f) => f.status === "UNBOUND");
  assert.match(report.figures[binding.figures.indexOf(refused)].title, /NOT BUILDABLE · [A-Z_]+$/);

  // No binding at all is not the same as a source with no geometry in it.
  assert.equal(primitiveReport(null).figures.length, 0);
});

test("a report figure carries its own picture, or nothing at all", async () => {
  const { primitiveReport } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const binding = bindSourcePrimitives("A sphere of radius 2 is centred at (0, 0, 0). A cylinder appears in Figure 7, but its size is not given anywhere in the text.");

  // Without a way to make a canvas — a report built outside a browser — every
  // figure says so by carrying no picture, rather than by carrying a caption
  // for a drawing that does not exist.
  for (const row of primitiveReport(binding).figures) assert.equal(row.image, null);

  // With one, a drawable figure gets a picture and a refused figure does not:
  // there is nothing to draw for a shape the source never finished stating.
  const calls = [];
  const createCanvas = (w, h) => ({
    width: w, height: h,
    getContext: () => new Proxy({}, { get: (_, key) => (key === "canvas" ? undefined : (...args) => { calls.push(String(key)); return key === "measureText" ? { width: 0 } : undefined; }) }),
    toDataURL: () => "data:image/png;base64,STUB",
  });
  const drawn = primitiveReport(binding, { createCanvas });
  const bound = binding.figures.findIndex((f) => f.status !== "UNBOUND");
  const refused = binding.figures.findIndex((f) => f.status === "UNBOUND");
  assert.equal(drawn.figures[bound].image, "data:image/png;base64,STUB");
  assert.equal(drawn.figures[refused].image, null);
  assert.ok(calls.length > 0, "the figure was actually drawn, not merely asked for");
});

test("a 4D state is drawn with labelled axes, and a collided pair says so on the picture", async () => {
  const { drawPrimitive, companionsOf } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  // Two states that differ only in q4: under P123 they land on one position.
  const binding = bindSourcePrimitives(
    "A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated. A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.",
  );
  const states = binding.figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object);
  assert.equal(states.length, 2, binding.figures.map((f) => `${f.primitive} ${f.status}`).join("\n"));

  const texts = [];
  const ctx = new Proxy({}, {
    get: (_, key) => {
      if (key === "fillText") return (t) => texts.push(String(t));
      if (key === "measureText") return () => ({ width: 10 });
      if (key === "canvas") return undefined;
      if (typeof key === "string" && /^(font|fillStyle|strokeStyle|lineWidth|globalAlpha|lineCap|lineJoin|textAlign|textBaseline|setLineDash)$/.test(key)) return key === "setLineDash" ? () => {} : "";
      return () => {};
    },
    set: () => true,
  });
  const view = { cx: 200, cy: 200, scale: 120 };

  // Drawn alone: the axes carry coordinate names, never x/y/z, and no badge
  // claims a collision the picture is not showing.
  drawPrimitive(ctx, states[0].object, camera3D({}), view, {});
  const alone = texts.join(" | ");
  assert.match(alone, /q1/); assert.match(alone, /q2/); assert.match(alone, /q3/);
  assert.ok(!/\bx\b|\by\b|\bz\b/.test(alone), `an axis must not be labelled x, y or z: ${alone}`);
  assert.ok(!/states · /.test(alone), "a badge appeared over a state drawn by itself");

  // Drawn with the state it lands on: the badge counts both, and says there is
  // one position — projected equality is not source identity.
  texts.length = 0;
  const companions = companionsOf(binding.figures, states[0]);
  assert.equal(companions.length, 1, "the binder recorded no collision for a pair that has one");
  drawPrimitive(ctx, states[0].object, camera3D({}), view, { collidesWith: companions });
  assert.match(texts.join(" | "), /2 states · 1 position/);
});

test("the hidden coordinate is in the viewport, and never becomes a direction", async () => {
  const { drawPrimitive, drawHiddenCoordinateReadout } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  const figure = bindSourcePrimitives("A four-coordinate state (1 m, 2 m, 3 m, 300 K) is recorded.").figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);
  assert.ok(figure, "the sentence states a four-coordinate state");

  // 17.V1 — the value is legible without the card beside it.
  const wide = drawHiddenCoordinateReadout({ save() {}, restore() {}, fillText() {} }, figure.object, 4, {}, { width: 600 });
  assert.deepEqual([...wide], ["HIDDEN COORDINATE", "q4 = 300 K", "(not shown on an axis)"]);
  assert.match(wide.join(" "), /not shown on an axis/, "the reader is told why it is not among the axes");

  // A card thumbnail has no room for a panel; it still carries the value.
  const small = drawHiddenCoordinateReadout({ save() {}, restore() {}, fillText() {} }, figure.object, 4, {}, { width: 168 });
  assert.equal(small.length, 1);
  assert.match(small[0], /q4 = 300 K · hidden/);

  // 17.V2 — three axes, and no fourth. The drawn text is the whole of what a
  // reader can see, so it is the whole of what this asserts.
  const texts = [];
  const ctx = new Proxy({}, {
    get: (_, k) => {
      if (k === "fillText") return (t) => texts.push(String(t));
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "canvas") return undefined;
      return () => {};
    },
    set: () => true,
  });
  drawPrimitive(ctx, figure.object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, {});
  const axisLabels = texts.filter((t) => /^q\d/.test(t) && /role/.test(t));
  assert.equal(axisLabels.length, 3, `exactly three axes carry coordinates: ${texts.join(" | ")}`);
  assert.ok(!axisLabels.some((t) => t.startsWith("q4")), "q4 must never label an axis");
  assert.ok(texts.some((t) => /q4 = 300 K/.test(t)), "q4's value is in the viewport");

  // Under P124 the hidden one is q3, and the readout follows the projection
  // rather than naming the fourth coordinate by habit.
  texts.length = 0;
  drawPrimitive(ctx, figure.object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, { projection: "P124" });
  assert.ok(texts.some((t) => /q3 = 3 m/.test(t)), `P124 hides q3: ${texts.join(" | ")}`);
  assert.ok(!texts.some((t) => /q4 = 300 K · hidden|HIDDEN COORDINATE[\s\S]*q4/.test(t)), "q4 is shown under P124 and is not the hidden one");
});

test("a collision is resolved in the readout, never by moving the points apart", async () => {
  const { drawPrimitive, companionsOf } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D, projectStates } = await import("./pcs-primitive-4d-point-state-render.js");

  const binding = bindSourcePrimitives(
    "A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated. A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.",
  );
  const states = binding.figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object);
  const together = [states[0].object, ...companionsOf(binding.figures, states[0])];

  // The geometry itself: one position for two states. If a later change nudges
  // them apart to make the picture readable, the picture starts asserting that
  // the two projections differ, and they do not.
  const projected = projectStates(together, [1, 2, 3], camera3D({}), { cx: 200, cy: 200, scale: 120 });
  const [a, b] = projected.points;
  assert.equal(a.at.x, b.at.x, "the two states must share a screen position");
  assert.equal(a.at.y, b.at.y);

  const texts = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "fillText" ? (t) => texts.push(String(t)) : k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? undefined : () => {}), set: () => true });
  drawPrimitive(ctx, states[0].object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, { collidesWith: companionsOf(binding.figures, states[0]) });
  const shown = texts.join(" | ");
  assert.match(shown, /STATES AT THIS POSITION \(2\)/);
  assert.match(shown, /A : \(1, 2, 3, 4\) · q4 = 4/);
  assert.match(shown, /B : \(1, 2, 3, 9\) · q4 = 9/);
  assert.match(shown, /2 states · 1 position/);
});

test("colour encoding is off until asked for, and says what it is when it is on", async () => {
  const { drawPrimitive, encodingLegendLines } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  const figure = bindSourcePrimitives("A four-coordinate state (1 m, 2 m, 3 m, 300 K) is recorded.").figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);
  const q4 = figure.object.coordinates.find((c) => c.index === 4);

  const texts = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "fillText" ? (t) => texts.push(String(t)) : k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? undefined : () => {}), set: () => true });

  // 17.V3 — nothing about q4 reaches the picture by default.
  drawPrimitive(ctx, figure.object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, {});
  assert.ok(!texts.some((t) => /ENCODING/.test(t)), "an unasked-for encoding appeared");

  // 17.V4 — asked for, it names the coordinate, the channel, the unit, the
  // role the source left unstated, and whose mapping it is.
  texts.length = 0;
  drawPrimitive(ctx, figure.object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, { encodeHidden: true });
  const legend = texts.join(" | ");
  assert.match(legend, /q4 ENCODING \(COLOUR\)/);
  assert.match(legend, /Unit: K/);
  assert.match(legend, /Semantic role: UNKNOWN/);
  assert.match(legend, /Encoding: PCS REPRESENTATION/);
  assert.ok(!/TEMPERATURE|temperature/.test(legend), "a unit of K must not become a semantic role");

  // One state has no range. A gradient between two ends would invent one.
  assert.match(encodingLegendLines(q4, [figure.object]).join(" | "), /value: 300 K · no range implied/);

  // Two states do have one, and it is theirs rather than a rounded invention.
  const pair = bindSourcePrimitives("A four-coordinate state (1, 2, 3, 4) is recorded, but what the fourth coordinate means is never stated. A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.").figures.filter((f) => f.primitive === "POINT_STATE_4D" && f.object).map((f) => f.object);
  assert.match(encodingLegendLines(pair[0].coordinates.find((c) => c.index === 4), pair).join(" | "), /4 ─ 9/);
});

test("the intuition layer is off by default, and leaves nothing behind when off", async () => {
  const { drawPrimitive, drawIntuitionLayer } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  const figure = bindSourcePrimitives("A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.").figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);
  const record = () => {
    const calls = [];
    const ctx = new Proxy({}, {
      get: (_, k) => {
        if (k === "fillText") return (t) => calls.push(`text:${t}`);
        if (k === "measureText") return () => ({ width: 10 });
        if (k === "canvas") return undefined;
        if (k === "stroke") return () => calls.push("stroke");
        if (k === "setLineDash") return (pattern) => calls.push(`dash:${(pattern || []).join(",")}`);
        return () => {};
      },
      set: () => true,
    });
    return { ctx, calls };
  };
  const view = { cx: 200, cy: 200, scale: 120 };

  const off = record();
  drawPrimitive(off.ctx, figure.object, camera3D({}), view, {});
  const on = record();
  drawPrimitive(on.ctx, figure.object, camera3D({}), view, { intuition: true });

  // Off: not one stroke, not one word of it.
  assert.ok(!off.calls.some((c) => /INTUITION|projection cue/.test(c)), "the aid drew itself without being asked");
  assert.ok(on.calls.filter((c) => c === "stroke").length > off.calls.filter((c) => c === "stroke").length + 20, "the tesseract's edges were not drawn");

  // On: it says what it is, in the three lines the spec fixes, and the cue is
  // never called an axis.
  const label = drawIntuitionLayer({ save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, setLineDash() {}, fillText() {} }, camera3D({}), view, { hiddenSymbol: "q4" });
  assert.deepEqual([...label].slice(1), ["4D INTUITION AID", "PCS REPRESENTATION", "NOT A LITERAL FOURTH SPATIAL AXIS"]);
  assert.match(label[0], /q4 projection cue · not a spatial axis/);
  assert.ok(!label.some((l) => /^q4 axis|fourth axis/i.test(l)), "the cue must never be named an axis");

  // The aid is dashed, which is the difference a reader is asked to see
  // between the exact representation and the help.
  assert.ok(on.calls.some((c) => /^dash:\d/.test(c)), "the aid must be drawn in a different stroke from the source geometry");

  // 17.V3 again, under the aid: the point does not move because the aid is on.
  const positions = [];
  const spy = (opts) => {
    const ctx = new Proxy({}, { get: (_, k) => (k === "arc" ? (x, y) => positions.push(`${Math.round(x)},${Math.round(y)}`) : k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? undefined : () => {}), set: () => true });
    drawPrimitive(ctx, figure.object, camera3D({}), view, opts);
  };
  spy({});
  const withoutAid = positions.join(" ");
  positions.length = 0;
  spy({ intuition: true });
  assert.equal(positions.join(" "), withoutAid, "an aid that moves the point is drawing a different state");
});

test("the readouts stay clear of the caption that sits over the picture", async () => {
  const { drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  const figure = bindSourcePrimitives("A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.").figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);

  // The stage's caption is an overlay. Entry 17's is long enough to cover the
  // whole frame, and it did: the drawing was underneath it, which is the same
  // as not being drawn. The stage now hands down where the caption ends.
  const placed = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "fillText" ? (t, x, y) => placed.push([String(t), Math.round(y)]) : k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? undefined : () => {}), set: () => true });
  const safeTop = 220;
  drawPrimitive(ctx, figure.object, camera3D({}), { cx: 300, cy: 220 + (600 - 220) / 2, scale: 150 }, { safeTop, frameHeight: 600 });

  const above = placed.filter(([, y]) => y < safeTop);
  assert.deepEqual(above, [], `nothing may be written under the caption: ${JSON.stringify(above)}`);
  assert.ok(placed.some(([t]) => /HIDDEN COORDINATE/.test(t)), "the hidden coordinate is still shown");
  assert.ok(placed.every(([, y]) => y <= 600), "nothing is written past the bottom of the frame");
});

test("a four-coordinate state is not drawn on top of a generic x, y, z frame", async () => {
  const { drawsOwnFrame, drawPrimitive } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");
  const { camera3D } = await import("./pcs-primitive-4d-point-state-render.js");

  const binding = bindSourcePrimitives("A sphere of radius 2 is centred at (0, 0, 0). A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.");
  const sphere = binding.figures.find((f) => f.primitive === "SPHERE");
  const state = binding.figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);

  // The stage's own frame is right for a sphere and wrong for a state: those
  // three axes carry q1 q2 q3 under a declared projection, and the generic
  // frame labels them x, y and z on top of the figure that forbids it.
  assert.equal(drawsOwnFrame(sphere), false);
  assert.equal(drawsOwnFrame(state), true);

  // And the figure really does draw a frame of its own, so skipping the
  // generic one does not leave it without axes.
  const texts = [];
  const ctx = new Proxy({}, { get: (_, k) => (k === "fillText" ? (t) => texts.push(String(t)) : k === "measureText" ? () => ({ width: 10 }) : k === "canvas" ? undefined : () => {}), set: () => true });
  drawPrimitive(ctx, state.object, camera3D({}), { cx: 200, cy: 200, scale: 120 }, {});
  assert.equal(texts.filter((t) => /^q[123] \(role/.test(t)).length, 3);
});

test("the caption folds its long reading away and never truncates it", async () => {
  const { captionParts, DECLARED_PROJECTIONS, describeParameters, stateLabel } = await import("./pcs-primitive-scene.js");
  const { bindSourcePrimitives } = await import("./pcs-primitive-source-binding.js");

  const figure = bindSourcePrimitives("A four-coordinate state (1, 2, 3, 9) is recorded, but what the fourth coordinate means is never stated.").figures.find((f) => f.primitive === "POINT_STATE_4D" && f.object);
  const parts = captionParts({ ...figure, number: 19 }, describeParameters, stateLabel, DECLARED_PROJECTIONS[0]);

  // What stays visible is short: what this is, and what it is drawn under.
  assert.equal(parts.head, `#19 POINT_STATE_4D · ${stateLabel(figure)}`);
  assert.match(parts.now, /DRAWN UNDER P123 .* SHOWS q1 q2 q3 · HIDES q4 · THE SOURCE STATE IS UNCHANGED/);
  assert.ok(parts.head.length < 60, "the visible headline must stay short");

  // What is folded is the whole reading, character for character. A caption
  // that shortens what it hides is a caption that lies about the figure.
  assert.equal(parts.detail, describeParameters(figure));
  assert.ok(parts.detail.length > 200, "entry 17's reading is the long one this was built for");

  // A figure with no declared projection has no "drawn under" line to show.
  const sphere = bindSourcePrimitives("A sphere of radius 2 is centred at (0, 0, 0).").figures.find((f) => f.primitive === "SPHERE");
  assert.equal(captionParts({ ...sphere, number: 1 }, describeParameters, stateLabel, null).now, null);
});

test("the colour switch is named after the coordinate it would colour", async () => {
  const { encodeButtonLabel, DECLARED_PROJECTIONS } = await import("./pcs-primitive-scene.js");

  // Fixed at q4 the label was false under two of the three declared
  // projections, and false about a name — which is the claim entry 17 is most
  // careful with.
  assert.equal(encodeButtonLabel("P123"), "COLOUR q4");
  assert.equal(encodeButtonLabel("P124"), "COLOUR q3");
  assert.equal(encodeButtonLabel("P134"), "COLOUR q2");

  // Every declared projection has a label, and it always names the hidden one.
  for (const d of DECLARED_PROJECTIONS) assert.equal(encodeButtonLabel(d.name), `COLOUR q${d.hides}`);

  // An unknown name falls back to the default projection rather than inventing
  // a coordinate.
  assert.equal(encodeButtonLabel("nonsense"), `COLOUR q${DECLARED_PROJECTIONS[0].hides}`);
});
