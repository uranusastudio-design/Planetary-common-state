/**
 * Phase 3B — representation authority cutover, tested on the PRODUCTION graph.
 *
 *   NO ADMISSION → NO DRAW
 *
 * Every A/B here builds the real production graph twice: at checkpoint 0 (the pre-cutover pipeline,
 * reproduced for comparison only) and as production builds it (every cutover). The assertions read what
 * the hosts draw — graph.primitiveFigures with admission tokens, the renderer profile, the census the
 * pages use — not semantic-core output alone.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

import "./pcs-math-structure-bridge.js";
import { buildUnifiedProductionGraph } from "./pcs-production-unification.js";
import { canRender3D } from "./pcs-math-profile.js";
import { isAdmitted, posedCamera } from "./pcs-primitive-scene.js";
import { project } from "./pcs-math-renderer-3d.js";
import { census } from "./semantic-core/cutover-census.mjs";
import { INPUTS } from "./semantic-core/cutover-inputs.mjs";
import { runCheckpoints } from "./semantic-core/cutover-checkpoints.mjs";
import { rotationFromZ } from "./semantic-core/pcs-representation-admission.js";
import { runSemanticShadow } from "./semantic-core/pcs-semantic-shadow.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");
const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8");

async function graphOf(text, checkpoint) {
  const artifact = await Core.normalizeTextArtifact({ id: "cutover", title: "cutover", text, pages: [{ page: 1, text }] });
  return buildUnifiedProductionGraph(artifact, Core.buildResearchGraph, checkpoint === undefined ? undefined : { cutoverCheckpoint: checkpoint });
}
const drawn = (g) => g.primitiveFigures.figures.filter((f) => f.status !== "UNBOUND" && isAdmitted(f));
const profileDraws = (g) => canRender3D(g.mathematicalRendererProfile) && g.mathematicalRendererProfile.admission?.status === "ADMITTED";

// ── the six production A/B witnesses (§15) ───────────────────────────────────

test("A: nilpotent cone — OLD drew 05 Cone; NEW draws no 05 Cone identity", async () => {
  const text = "The nilpotent cone has dimension 2 and r = 3 and h = 4.";
  const old = await graphOf(text, 0), now = await graphOf(text);
  assert.ok(old.primitiveFigures.figures.some((f) => f.primitive === "CONE" && f.status !== "UNBOUND"), "the pre-cutover pipeline drew a cone");
  assert.deepEqual(drawn(now), []);
  const card = now.primitiveFigures.figures[0];
  assert.deepEqual([card.primitive, card.status, card.reason, card.admission.status], ["ALG.NILPOTENT_CONE", "UNBOUND", "SEMANTIC_TYPE_MISMATCH", "DENIED"]);
  assert.deepEqual(census(now).P03, [], "the refusal fell through to the profile renderer");
});

test("B: S^3 — OLD fell through to the canonical 01 Sphere; NEW draws no 01 Sphere anywhere", async () => {
  const text = "The manifold is homeomorphic to the three-sphere S^3.";
  const old = await graphOf(text, 0), now = await graphOf(text);
  assert.deepEqual(census(old).P03, ["SPHERE"], "the pre-cutover fallthrough is reproduced");
  assert.deepEqual(census(now), { ...census(now), P01: [], P03: [] });
  assert.equal(profileDraws(now), false);
  assert.ok(!now.mathematicalRendererProfile.objects.some((o) => o.type === "SPHERE"));
  assert.ok(!now.integratedVisualModel.components.some((c) => /SPHERE/.test(c.source_concept || c.concept || c.label || "")), "S6 composed the refused sphere");
});

test("C: sphere of radius 1 m — OLD figure, NEW figure (01 Sphere identity admitted)", async () => {
  const old = await graphOf("A sphere of radius 1 m.", 0), now = await graphOf("A sphere of radius 1 m.");
  assert.equal(drawn(old).length, 1);
  const [f] = drawn(now);
  assert.deepEqual([f.primitive, f.object.radius, f.parameters.radius.unit, f.admission.binding, f.admission.source_class], ["SPHERE", 1, "m", "IDENTITY", "SOURCE_TEXT"]);
});

test("C′: 1 m and 1 km are two objects, both admitted", async () => {
  const now = await graphOf("A sphere of radius 1 m. A sphere of radius 1 km.");
  assert.deepEqual(drawn(now).map((f) => f.parameters.radius.unit), ["m", "km"]);
  assert.notEqual(drawn(now)[0].admission.entry_id, drawn(now)[1].admission.entry_id);
});

test("D: right circular cone with radius and height — OLD figure, NEW figure (05 Cone identity admitted)", async () => {
  const text = "A right circular cone has radius 3 cm and height 4 cm.";
  const old = await graphOf(text, 0), now = await graphOf(text);
  assert.equal(drawn(old).length, 1);
  const [f] = drawn(now);
  assert.deepEqual([f.primitive, f.object.radius, f.object.height, f.admission.binding], ["CONE", 3, 4, "IDENTITY"]);
});

test("E: a +x cone — OLD rejected for +z; NEW admitted, buildable, placed with a rotation", async () => {
  const text = "A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0).";
  const old = await graphOf(text, 0), now = await graphOf(text);
  assert.deepEqual(old.primitiveFigures.figures.map((f) => [f.status, f.reason]), [["UNBOUND", "CONFLICTING_PARAMETERS"]]);
  const [f] = drawn(now);
  assert.deepEqual([f.primitive, f.status, f.placement, f.object.radius, f.object.height], ["CONE", "BOUND", "ROTATION_REQUIRED", 1, 2]);
  assert.deepEqual(f.center.value, [1, 0, 0], "the centre is the axis midpoint between the stated base and apex");
  const R = f.pose.rotation;
  assert.deepEqual([R[0][2], R[1][2], R[2][2]].map((x) => Math.round(x * 1e12) / 1e12), [1, 0, 0], "the pose takes canonical +z to the source axis +x");
  // The primitive itself is untouched: still the canonical 05 Cone, only drawn rotated.
  assert.equal(f.object.kind, "CONE");
});

test("F: 球體 — OLD bound 01 Sphere; NEW has no 01 Sphere identity (a solid B³, not implemented)", async () => {
  const text = "一個球體，直徑 1，中心在 (0, 0, 2.5)。";
  const old = await graphOf(text, 0), now = await graphOf(text);
  assert.ok(drawn(old).some((f) => f.primitive === "SPHERE"), "the pre-cutover pipeline bound 球體 as 01 Sphere");
  assert.deepEqual(drawn(now), []);
  assert.deepEqual(now.primitiveFigures.figures.map((f) => [f.primitive, f.reason]), [["GEOM.BALL", "REPRESENTATION_NOT_IMPLEMENTED"]]);
  assert.equal(census(now).P03.length, 0);
});

// ── the mandatory cutover witnesses (§3) ─────────────────────────────────────

const NEGATIVE = [
  ["nilpotent cone", "The nilpotent cone of the Lie algebra has radius 2 and height 3."],
  ["light cone", "Consider the light cone at the event, with h = 1 and radius 2."],
  ["Hilbert cube", "The Hilbert cube has side 1."],
  ["cylinder set", "A cylinder set in the path space with radius 2 and height 3."],
  ["S^3", "The manifold is homeomorphic to the three-sphere S^3."],
  ["unit sphere without context", "The theorem explicitly concerns a unit sphere and its surface topology."],
  ["球體", "一個球體，半徑 1。"],
  ["UNKNOWN object", "A toroidal cone of radius 2 and height 3."],
];

for (const [name, text] of NEGATIVE) {
  test(`negative witness: ${name} authorizes no identity primitive in production`, async () => {
    const g = await graphOf(text);
    assert.equal(drawn(g).filter((f) => f.admission.binding === "IDENTITY").length, 0, `${name} was drawn as an identity`);
    assert.deepEqual(census(g).P03, [], `${name} fell through to the canonical profile renderer`);
    assert.ok(g.representationAdmission.entries.filter((e) => e.producer_id === "P01-SOURCE-PRIMITIVE").every((e) => e.admission === "DENIED" || e.binding !== "IDENTITY"));
  });
}

// ── identity vs buildability, and terminal denial ────────────────────────────

test("identity ≠ buildability: a cylinder of radius −1 keeps its identity and is never constructed", async () => {
  const g = await graphOf("A cylinder of radius -1 and height 2.");
  const [card] = g.primitiveFigures.figures;
  assert.deepEqual([card.status, card.reason, card.refusal, card.admission.binding, card.admission.status], ["UNBOUND", "INVALID_PARAMETERS", "NOT_BUILDABLE", "IDENTITY", "DENIED"]);
  assert.equal(card.object, undefined, "a primitive was constructed for a non-buildable identity");
  const e = g.representationAdmission.entries.find((x) => x.producer_id === "P01-SOURCE-PRIMITIVE");
  assert.deepEqual([e.semantic.sense, e.buildability], ["GEOM.CYLINDER", "NOT_BUILDABLE"]);
});

test("a denied identity may still reach the screen through an explicit REPRESENTATION_BIND, and says so", async () => {
  const g = await graphOf("Let X be homeomorphic to S^2.");
  const [f] = drawn(g);
  assert.deepEqual([f.primitive, f.admission.binding, f.admission.rule], ["SPHERE", "REPRESENTATION", "REP.TOPOLOGICAL_S2.ROUND_REPRESENTATIVE"]);
  assert.ok(f.representation.losses.length > 0 && f.representation.does_not_assert.includes("a radius"), "the representation does not disclose what it loses");
});

// ── renderer contract: no bypass ─────────────────────────────────────────────

test("renderer contract: the scene draws only ADMITTED tokens; the profile host requires an admitted profile", () => {
  assert.equal(isAdmitted({ status: "BOUND" }), false, "a figure with no token must not be drawable");
  assert.equal(isAdmitted({ status: "BOUND", admission: { status: "DENIED", entry_id: "x" } }), false);
  assert.equal(isAdmitted({ status: "BOUND", admission: { status: "ADMITTED", entry_id: "P01#r1" } }), true);
  const scene = read("pcs-primitive-scene.js");
  assert.match(scene, /const drawable = figures\.filter\(\(f\) => f\.status !== "UNBOUND" && isAdmitted\(f\)\)/);
  assert.match(read("pcs-generic-model-space.js"), /canRender3D\(rendererProfile\) && rendererProfile\.admission\?\.status==="ADMITTED"/);
  assert.match(read("research-workspace-runtime.js"), /admission\[figure\.representation\]\?\.status === "ADMITTED"/);
  assert.match(read("pcs-structural-scientific-figures-view.js"), /f\.admission\?\.status === "ADMITTED"/);
});

test("renderer contract: no silent FIELD fallback for an unlicensed phenomenon schematic", () => {
  const runtime = read("research-workspace-runtime.js");
  assert.match(runtime, /renderer_type: profile\.admission \? \(profile\.schematic_renderer \|\| null\)/);
  assert.match(runtime, /REPRESENTATION_NOT_IMPLEMENTED · NOTHING WAS DRAWN IN ITS PLACE/);
});

test("placement: the posed camera draws exactly the rotated canonical primitive", () => {
  let worst = 0;
  for (let t = 0; t < 100; t += 1) {
    const cam = { theta: t * 0.37, phi: Math.sin(t) * 1.2, radius: 4 };
    const u = [Math.cos(t), Math.sin(t * 1.3), Math.cos(t * 0.7)]; const n = Math.hypot(...u);
    const R = rotationFromZ(u.map((x) => x / n));
    const { cam: c2, roll } = posedCamera(cam, R);
    const p = [Math.sin(t), Math.cos(t * 2), 0.3];
    const a = project(R.map((r) => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]), cam, 100, 80, 50);
    const b = project(p, c2, 100, 80, 50);
    const dx = b.x - 100, dy = b.y - 80, g = -roll;
    worst = Math.max(worst, Math.abs(a.x - (100 + dx * Math.cos(g) - dy * Math.sin(g))), Math.abs(a.y - (80 + dx * Math.sin(g) + dy * Math.cos(g))), Math.abs(a.depth - b.depth));
  }
  assert.ok(worst < 1e-9, `posed projection error ${worst}`);
});

// ── every drawn candidate is admitted; production has no checkpoint left in it ─

test("NO ADMISSION → NO DRAW: every candidate a host draws has an ADMITTED entry, across the whole input set", async () => {
  for (const [id, text] of INPUTS) {
    const g = await graphOf(text);
    const a = g.representationAdmission;
    assert.equal(a.canonical, true, id);
    assert.equal(a.cutover_checkpoint, 7, id);
    assert.ok(!a.entries.some((e) => e.binding === "LEGACY_PRE_CUTOVER"), `${id}: a legacy pass-through reached production`);
    const byId = new Map(a.entries.map((e) => [e.entry_id, e]));
    for (const f of drawn(g)) assert.equal(byId.get(f.admission.entry_id)?.admission, "ADMITTED", `${id}: ${f.primitive} drawn without an admitted entry`);
    for (const p of g.phenomena) assert.ok(["ADMITTED", "NOT_A_CANDIDATE"].includes(byId.get(p.admission?.entry_id)?.admission), `${id}: phenomenon without admission`);
    for (const f of g.structuralScientificFigures) assert.ok(f.render_status === "SUPPORT_REFUSED" || byId.get(f.admission?.entry_id)?.admission === "ADMITTED", `${id}: S5 figure without admission`);
    for (const f of g.dataScientificFigures) assert.equal(byId.get(f.admission?.entry_id)?.admission, "ADMITTED", `${id}: data figure without admission`);
    if (profileDraws(g)) assert.ok(g.mathematicalRendererProfile.objects.filter((o) => o.sourceStatus === "CANONICAL").every((o) => byId.get(o.admission?.entry_id)?.admission === "ADMITTED"));
    for (const [term, tok] of Object.entries(a.sketches || {})) if (tok.status === "ADMITTED") assert.equal(byId.get(tok.entry_id)?.rule, tok.rule, `${id}: sketch ${term}`);
  }
});

test("the three source classes stay distinct in the canonical result", async () => {
  const g = await graphOf("A sphere of radius 1 m.\n\nx,y,z\n0,0,0\n1,1,1\n2,0,1");
  const a = g.representationAdmission;
  const cls = (p) => new Set(a.entries.filter((e) => e.producer_id === p).map((e) => e.source_class));
  assert.deepEqual([...cls("P01-SOURCE-PRIMITIVE")], ["SOURCE_TEXT"]);
  assert.deepEqual([...cls("P02-DECLARED-DATA-PRIMITIVE")], ["DECLARED_DATA"]);
  assert.deepEqual([...cls("P15-CAPABILITY-LABELS")], ["PCS_INTERNAL"]);
  for (const e of a.entries.filter((x) => x.source_class !== "SOURCE_TEXT")) assert.equal(e.semantic, null, `${e.entry_id} carries a source-text semantic claim`);
  const cloud = drawn(g).find((f) => f.primitive === "POINT_CLOUD");
  assert.deepEqual([cloud.admission.source_class, cloud.admission.binding], ["DECLARED_DATA", "DECLARATION"]);
});

test("production never passes the test-only checkpoint, and the canonical result is separate from the shadow", async () => {
  const runtime = read("research-workspace-runtime.js");
  assert.doesNotMatch(runtime, /cutoverCheckpoint/);
  const g = await graphOf("A sphere of radius 1 m.");
  const artifact = await Core.normalizeTextArtifact({ id: "cutover", title: "cutover", text: "A sphere of radius 1 m.", pages: [{ page: 1, text: "A sphere of radius 1 m." }] });
  const shadow = runSemanticShadow({ artifact, graph: g });
  assert.equal(shadow.canonical, false);
  assert.deepEqual([...shadow.status_flags], ["DIAGNOSTIC", "NON_CANONICAL", "SHADOW_MODE"]);
  assert.equal(g.representationAdmission.canonical, true);
  assert.notEqual(g.representationAdmission.schema_version, shadow.schema);
  const exported = Core.createExport({ ...g, semanticShadow: shadow });
  assert.equal(exported.representationAdmission, g.representationAdmission);
  assert.match(Core.exportMarkdown(g), /## Representation Admission/);
});

// ── the ordered cutover: each step changes only its own producers ────────────

test("cutover sequence: every checkpoint changes only its target producers (or their declared dependents)", async () => {
  const { steps } = await runCheckpoints();
  for (const s of steps) assert.deepEqual(s.unrelated, [], `CUTOVER-${s.cutover} changed unrelated producers: ${s.unrelated.join(", ")}`);
  // Checkpoint 1 alone reproduces the Phase 2 fallthrough (refusals reach P03); checkpoint 2 closes it for good.
  const after1 = steps[0].totals_after.P03, after2 = steps[1].totals_after.P03, final = steps[6].totals_after.P03;
  assert.ok(after1 > steps[0].totals_before.P03, "checkpoint 1 was expected to expose the fallthrough");
  assert.ok(after2 < after1 && final === 0, "the fallthrough is not closed");
  // Positive controls survive every checkpoint.
  for (const s of steps) assert.ok(s.totals_after.P01 > 0);
});

test("checkpoint 0 is a faithful pre-cutover baseline: its census equals the one recorded from the v4 pipeline", async () => {
  const recorded = JSON.parse(read("semantic-core/cutover-baseline-v4.json"));
  const { stages } = await runCheckpoints();
  assert.deepEqual(Object.keys(stages[0]).sort(), Object.keys(recorded).sort());
  for (const [id, c] of Object.entries(stages[0])) assert.deepEqual(c, recorded[id], id);
});

test("no buildability → no construction, in every renderer: a sphere with conflicting radii authorizes no canonical sphere", async () => {
  const g = await graphOf("A round sphere S of radius 1. S has radius 2.");
  assert.deepEqual(drawn(g), []);
  assert.equal(g.primitiveFigures.figures[0].reason, "CONFLICTING_PARAMETERS");
  assert.deepEqual(census(g).P03, [], "the canonical profile renderer constructed a sphere the primitive path refused to build");
  assert.equal(profileDraws(g), false);
});

test("3B final — SURFACE ≠ SOLID in production: surfaces draw, solids have no primitive and never become 01 Sphere / 02 Ellipsoid", async () => {
  const cases = [
    ["A sphere of radius 1.", "SPHERE"], ["一個球面，半徑 1。", "SPHERE"],
    ["An ellipsoid with semi-axes (2, 1, 1) is centered at (0, 0, 0).", "ELLIPSOID"], ["一個橢球面，半軸為 (3, 2, 1)。", "ELLIPSOID"],
    ["A solid cylinder of radius 1 and height 2.", "CYLINDER"],
  ];
  for (const [text, primitive] of cases) assert.deepEqual(drawn(await graphOf(text)).map((f) => f.primitive), [primitive], text);
  const solids = [
    ["A solid sphere of radius 1.", "GEOM.BALL"], ["A ball of radius 1.", "GEOM.BALL"], ["一個球體，半徑 1。", "GEOM.BALL"],
    ["A solid ellipsoid with semi-axes (2, 1, 1).", "GEOM.SOLID_ELLIPSOID"], ["一個橢球體，半軸為 (3, 2, 1)。", "GEOM.SOLID_ELLIPSOID"],
    ["A solid spheroid with a = b = 2 and c = 1, centered at (0, 0, 0).", "GEOM.SOLID_ELLIPSOID"],
  ];
  for (const [text, sense] of solids) {
    const g = await graphOf(text);
    assert.deepEqual(drawn(g), [], text);
    assert.deepEqual(g.primitiveFigures.figures.map((f) => [f.primitive, f.reason]), [[sense, "REPRESENTATION_NOT_IMPLEMENTED"]], text);
    assert.deepEqual(census(g).P03, [], `${text}: fell through to the canonical profile`);
  }
});
