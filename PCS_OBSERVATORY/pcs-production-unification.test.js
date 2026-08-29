import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  CAPABILITY_STATUS,
  PRODUCTION_PIPELINE_VERSION,
  adaptProductionMathematicalRepresentation,
  buildUnifiedProductionGraph,
  routeRendererCapabilities,
} from "./pcs-production-unification.js";
import { canRender3D } from "./pcs-math-profile.js";
import { resolveComposition } from "./pcs-math-renderer-3d.js";
import { hasNonPhysicalMotionViolation } from "./pcs-dynamic-behavior-profile.js";

const require = createRequire(import.meta.url);
const Core = require("./research-workspace.js");

async function productionGraph(id, title, text) {
  const artifact = await Core.normalizeTextArtifact({ id, title, text, pages: [{ page: 1, text }] });
  return { artifact, graph: buildUnifiedProductionGraph(artifact, Core.buildResearchGraph) };
}

test("normal production analysis attaches S3 V2, S4 V1 and S5 once", async () => {
  const { graph } = await productionGraph("flow-prod", "Measured flow", "We measured velocity flow through a volume over time. Pressure values change and converge.");
  assert.ok(graph.phenomena.length > 0);
  assert.ok(graph.phenomena.every((entry) => entry.schema_version === "pcs-phenomenon-profile-v2"));
  assert.ok(graph.behaviors.length > 0);
  assert.ok(graph.behaviors.every((entry) => entry.schema_version === "pcs-dynamic-behavior-profile-v1"));
  assert.equal(graph.productionPipeline.schema_version, PRODUCTION_PIPELINE_VERSION);
  assert.deepEqual([graph.productionPipeline.s3Runs, graph.productionPipeline.s4Runs, graph.productionPipeline.s5AdapterRuns], [1, 1, 1]);
  assert.ok(graph.rendererCapabilities.records.length > 0);
  assert.equal(graph.integratedVisualModel.schema_version,"pcs-integrated-visual-model-v1");
  assert.equal(graph.phenomenonSignature.schema_version,"pcs-phenomenon-signature-v1");
  assert.equal(graph.findInPcs.schema_version,"pcs-find-in-pcs-v1");
  assert.equal(graph.observationMatching.schema_version,"pcs-observation-matching-v1");
});

test("production semantic records use graph evidence IDs, never free-floating refs", async () => {
  const { artifact, graph } = await productionGraph("evidence-prod", "Diffusion", "Concentration diffusion evolves over time in a material volume.");
  const ids = new Set(graph.evidence.map((entry) => entry.id));
  for (const profile of [...graph.phenomena, ...graph.behaviors]) {
    assert.equal(profile.artifact_id, artifact.id);
    assert.equal("evidence_refs" in profile, false);
    assert.ok(profile.evidenceIds.every((id) => ids.has(id)));
    profile.evidenceIds.forEach((id) => assert.equal(graph.evidence.find((entry) => entry.id === id).artifactId, artifact.id));
    profile.evidenceIds.forEach((id) => assert.equal(graph.evidence.find((entry) => entry.id === id).page, 1));
  }
});

test("S3 identity is preserved into linked S4 profiles", async () => {
  const { graph } = await productionGraph("linked-prod", "Oscillation", "The amplitude oscillates periodically with time and approaches equilibrium.");
  const phenomenonIds = new Set(graph.phenomena.map((entry) => entry.phenomenon_id));
  graph.behaviors.filter((entry) => entry.source_phenomenon_id).forEach((entry) => assert.ok(phenomenonIds.has(entry.source_phenomenon_id)));
});

test("unknown production artifact remains unavailable without renderer fabrication", async () => {
  const { graph } = await productionGraph("negative-prod", "Meeting agenda", "Welcome. Introductions. Lunch arrangements. Closing remarks.");
  assert.equal(graph.phenomena[0].phenomenon_family.value, "PHENOMENON_UNAVAILABLE");
  assert.equal(graph.behaviors[0].behavior_family.value, "UNKNOWN");
  assert.equal(graph.rendererCapabilities.records.filter((entry) => entry.family !== "STRUCTURE").every((entry) => entry.status !== CAPABILITY_STATUS.AVAILABLE), true);
});

test("quantum iteration remains abstract and never becomes physical motion", async () => {
  const text = "Quantum states in Hilbert space evolve by repeated convolution. The iteration converges to an invariant distribution under an operator transformation.";
  const { graph } = await productionGraph("quantum-prod", "Quantum convolution", text);
  assert.equal(hasNonPhysicalMotionViolation(graph.behaviors), false);
  assert.equal(JSON.stringify(graph).match(/PARTICLE_SYSTEM|PHYSICAL_TRAJECTORY|PHYSICAL_ROTATION/g), null);
  assert.ok(graph.behaviors.some((entry) => ["ITERATION", "CONVERGENCE"].includes(entry.behavior_family.value)));
});

test("mathematical adapter does not manufacture axes from nD metadata", async () => {
  const { artifact, graph } = await productionGraph("nd-prod", "State model", "An n-dimensional state space contains an operator and a distribution.");
  const profile = adaptProductionMathematicalRepresentation(graph.mathematicalRepresentation, artifact);
  assert.equal(profile.dimensions.length, 0);
  assert.equal(profile.insufficientDataMessage, null, "source-defined state space has a structural render path without geometric axes");
  assert.ok(graph.structuralScientificFigures.some((figure) => figure.figure_type === "STATE_PHASE_SPACE"));
});

test("canonical sphere adapter is labeled canonical rather than source coordinates", async () => {
  const { artifact, graph } = await productionGraph("sphere-prod", "Sphere theorem", "The theorem explicitly concerns a unit sphere and its surface topology.");
  const profile = adaptProductionMathematicalRepresentation(graph.mathematicalRepresentation, artifact);
  const sphere = profile.objects.find((entry) => entry.type === "SPHERE");
  assert.ok(sphere);
  assert.equal(sphere.sourceStatus, "CANONICAL");
  assert.match(sphere.representationType, /CANONICAL/);
});

test("production canonical sphere reaches the existing visible renderer without inventing source dimensionality", async () => {
  const { artifact, graph } = await productionGraph("sphere-render-prod", "Sphere theorem", "The theorem explicitly concerns a unit sphere and its surface topology.");
  const profile = adaptProductionMathematicalRepresentation(graph.mathematicalRepresentation, artifact);
  assert.equal(profile.geometry.dimensionality, 0, "unknown source dimensionality must remain unknown");
  assert.equal(profile.dimensions.length, 3);
  assert.ok(profile.dimensions.every((dimension) => dimension.sourceStatus === "CANONICAL"));
  assert.equal(canRender3D(profile), true, "canonical sphere must pass the production renderer mount gate");
  assert.ok(resolveComposition(profile).some((entry) => entry.kind === "SPHERE_POINTS"));
});

test("canonical ball is not advertised as renderable when no ball adapter exists", async () => {
  const { artifact, graph } = await productionGraph("ball-render-prod", "Ball theorem", "The theorem concerns a closed unit ball and its boundary.");
  const profile = adaptProductionMathematicalRepresentation(graph.mathematicalRepresentation, artifact);
  const route = routeRendererCapabilities(graph, profile).records.find((entry) => entry.renderer === "BALL");
  assert.equal(profile.dimensions.length, 0);
  assert.equal(canRender3D(profile), false);
  assert.equal(route.status, "NOT_RENDERABLE_FROM_SOURCE");
});

test("source-figure readiness is empty and does not invent figure records", async () => {
  const { graph } = await productionGraph("figure-prod", "Figure reference", "Figure 1 shows a measured temperature field.");
  assert.equal(graph.sourceFigures.status, "NOT_EXTRACTED");
  assert.deepEqual(graph.sourceFigures.figures, []);
});

test("source numeric data survives artifact state into S5 DATA_RENDER with provenance", async () => {
  const text = "PCS_DATASET_BEGIN\ndataset_id: trajectory_source\ntype: TRAJECTORY\ncoordinate_system: CARTESIAN_2D\ntime_unit: s\nposition_unit: m\ncolumns: t,x,y\n0,0,0\n1,.5,.8\nPCS_DATASET_END";
  const { artifact, graph } = await productionGraph("numeric-prod", "Numeric trajectory", text);
  assert.equal(artifact.numericDatasets.length, 1);
  assert.equal(graph.numericDatasets[0].values[1].y, 0.8);
  assert.equal(graph.sourceFigures.status, "DATA_RENDER_AVAILABLE");
  assert.equal(graph.dataScientificFigures[0].render_status, "DATA_RENDER");
  assert.equal(graph.dataScientificFigures[0].payload.interpolation, "NONE");
  const evidenceId = graph.numericDatasets[0].source_evidence_id;
  assert.ok(graph.evidence.some((entry) => entry.id === evidenceId && entry.page === 1));
  assert.ok(graph.nodes.some((node) => node.type === "dataset" && node.evidenceIds.includes(evidenceId)));
  assert.ok(graph.integratedVisualModel.source_figure_bindings.some((entry) => entry.dataset_id === "trajectory_source"));
  assert.equal(graph.productionPipeline.externalAiCalls, 0);
});

test("semantic trajectory without samples remains non-numeric and cannot become DATA_RENDER", async () => {
  const { graph } = await productionGraph("semantic-trajectory", "Trajectory semantics", "The trajectory passes through state space, but no coordinates or numeric samples are supplied.");
  assert.deepEqual(graph.numericDatasets, []);
  assert.deepEqual(graph.dataScientificFigures, []);
  assert.equal(graph.sourceFigures.status, "NOT_EXTRACTED");
});
