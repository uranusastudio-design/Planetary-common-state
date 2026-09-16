const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

async function normalized(title, text, extra = {}) {
  return Core.normalizeTextArtifact({ id: extra.id || `paper-${title.toLowerCase().replace(/\W+/g, "-")}`, title, text, pages: extra.pages, metadata: extra.metadata || {}, provenance: extra.provenance || { method: "PARSER" } });
}

async function profile(title, text, extra) {
  return (await normalized(title, text, extra)).mathematicalRepresentationProfile;
}

const values = (entries) => entries.map((entry) => entry.value);

test("MathematicalRepresentationProfile schema and UNKNOWN fallback are deterministic", async () => {
  const result = await profile("General qualitative study", "Methods\nInterviews were coded and compared.\nResults\nParticipants described several themes.");
  assert.equal(result.schema_version, "pcs-mathematical-representation-profile-v1");
  assert.equal(result.primary_representation.value, "UNKNOWN");
  assert.equal(result.primary_representation.status, "UNKNOWN");
  assert.equal(result.representation_candidates.length, 0);
  assert.equal(result.renderer_capability, "NOT_IMPLEMENTED");
});

test("complex-plane detection requires explicit complex structure and rejects symbol z alone", async () => {
  const explicit = await profile("Complex analysis", "Let z be a complex variable on the complex plane. Its real and imaginary parts are Re(z) and Im(z). The holomorphic function f(z) has zeros on a critical line.");
  assert.equal(explicit.primary_representation.value, "COMPLEX_PLANE");
  assert.ok(values(explicit.spaces).includes("COMPLEX_PLANE"));
  assert.ok(explicit.primary_representation.evidence.every((entry) => entry.artifactId === explicit.artifact_id));
  const symbolOnly = await profile("Symbol only", "Let z = x + y. Methods and results are discussed without a mathematical domain.");
  assert.notEqual(symbolOnly.primary_representation.value, "COMPLEX_PLANE");
});

test("sphere and manifold detection retain explicit dimension without using screen dimension", async () => {
  const result = await profile("Topology", "We study a closed three-dimensional manifold and compare it with the unit sphere S^3 through a homeomorphism.");
  assert.ok(values(result.mathematical_objects).includes("MANIFOLD"));
  assert.ok(values(result.mathematical_objects).includes("SPHERE"));
  assert.equal(result.dimensionality.value, "3D");
  assert.ok(values(result.transformations).includes("HOMEOMORPHISM"));
});

test("line segment, curve, plane, and surface remain distinct objects", async () => {
  const result = await profile("Geometry inventory", "A unit line segment lies in the real plane R^2. A smooth curve intersects a closed surface. The source distinguishes every object explicitly.");
  for (const value of ["LINE_SEGMENT", "CURVE", "PLANE", "SURFACE"]) assert.ok(values(result.mathematical_objects).includes(value), value);
  assert.equal(result.dimensionality.value, "2D");
});

test("vector-field detection requires field context and preserves named quantities", async () => {
  const result = await profile("Flow equations", "On a bounded region, the velocity field u is a vector field. The pressure field p is a scalar field. Boundary conditions are specified.");
  assert.ok(values(result.mathematical_objects).includes("VECTOR_FIELD"));
  assert.ok(values(result.mathematical_objects).includes("SCALAR_FIELD"));
  assert.ok(values(result.quantities).includes("velocity u"));
  assert.ok(values(result.quantities).includes("pressure p"));
  const weak = await profile("Vector mention", "The word vector appears in an overview, and field appears in a journal title.");
  assert.notEqual(weak.primary_representation.value, "VECTOR_FIELD");
});

test("tensor field, matrix, vector, function, and operator inventory stays evidence backed", async () => {
  const result = await profile("Operator model", "A self-adjoint operator H acts on a Hilbert space. A state vector and a metric tensor field are represented by a matrix M. The analytic function f(z) is also considered.");
  for (const value of ["OPERATOR", "VECTOR", "TENSOR_FIELD", "MATRIX", "FUNCTION"]) assert.ok(values(result.mathematical_objects).includes(value), value);
  assert.ok(values(result.spaces).includes("HILBERT_SPACE"));
});

test("phase space and state space are not inferred from a generic state word", async () => {
  const result = await profile("Dynamical spaces", "A phase space contains each state trajectory. A separate continuous state space is used for estimation.");
  assert.ok(values(result.spaces).includes("PHASE_SPACE"));
  assert.ok(values(result.spaces).includes("STATE_SPACE"));
  const generic = await profile("Policy state", "The current state of policy is reviewed through interviews.");
  assert.ok(!values(generic.spaces).includes("STATE_SPACE"));
});

test("distribution and probability space are detected only from mathematical phrases", async () => {
  const result = await profile("Probability", "On a probability space, a Gaussian distribution defines a probability density.");
  assert.ok(values(result.mathematical_objects).includes("DISTRIBUTION"));
  assert.ok(values(result.spaces).includes("PROBABILITY_SPACE"));
  assert.ok(values(result.quantities).includes("PROBABILITY"));
});

test("trajectory and explicit time evolution are detected while symbol t alone proves nothing", async () => {
  const result = await profile("Dynamics", "The state trajectory γ := x(s) follows continuous-time dynamics and time evolution toward a steady-state solution.");
  assert.ok(values(result.mathematical_objects).includes("TRAJECTORY"));
  assert.ok(values(result.dynamics).includes("CONTINUOUS_TIME"));
  assert.ok(values(result.dynamics).includes("EVOLUTION"));
  const tOnly = await profile("Parameter", "Let t = 2. The parameter is used in a static table.");
  assert.ok(!values(tOnly.dynamics).includes("EVOLUTION"));
});

test("topology and transformations retain explicit source terms", async () => {
  const result = await profile("Topological mapping", "A compact simply connected manifold has a boundary. A diffeomorphism maps it to a topologically equivalent space, followed by a Fourier transform and coordinate transformation.");
  assert.ok(values(result.topology).includes("SIMPLY_CONNECTED"));
  assert.ok(values(result.topology).includes("COMPACT"));
  assert.ok(values(result.transformations).includes("DIFFEOMORPHISM"));
  assert.ok(values(result.transformations).includes("FOURIER_TRANSFORM"));
  assert.ok(values(result.transformations).includes("COORDINATE_TRANSFORM"));
});

test("boundary and domain conditions are retained independently", async () => {
  const result = await profile("Boundary model", "On a bounded region with periodic boundary conditions, the initial condition is specified. A second equation is posed on an unbounded domain.");
  for (const value of ["INITIAL_CONDITION", "BOUNDARY_CONDITION", "PERIODIC_BOUNDARY", "BOUNDED_REGION", "UNBOUNDED_DOMAIN"]) assert.ok(values(result.boundaries).includes(value), value);
});

test("Kakeya-style evidence ranks a geometric line-segment family without a special renderer", async () => {
  const result = await profile("Directional sets", "The Kakeya set is a measurable set studied through geometric measure theory. It contains a unit line segment in every direction inside the real plane R^2. Rotation of each segment changes its direction and coverage.");
  assert.equal(result.primary_representation.value, "LINE_SEGMENT_FAMILY");
  assert.ok(result.representation_candidates.some((entry) => entry.representation === "SET_GEOMETRY"));
  assert.match(result.representation_candidates[0].rationale, /position and orientation/i);
  // The renderer status is whatever the registry says, and the point of the
  // assertion is that the profile and the registry agree. Pinning the literal
  // made this test fail the day the family became drawable, for no defect.
  assert.equal(
    result.representation_candidates[0].renderer_status,
    Core.mathematicalRendererCapability(result.representation_candidates[0].representation),
    "the profile reports a renderer status the capability registry does not",
  );
});

test("artifact identity and evidence isolation survive the production graph mapping", async () => {
  const left = await normalized("Left", "The complex plane contains an analytic function.", { id: "artifact-left" });
  const right = await normalized("Right", "A vector field is defined on a bounded region.", { id: "artifact-right" });
  const leftGraph = Core.buildResearchGraph(left), rightGraph = Core.buildResearchGraph(right);
  assert.equal(leftGraph.mathematicalRepresentation.artifact_id, "artifact-left");
  assert.equal(rightGraph.mathematicalRepresentation.artifact_id, "artifact-right");
  assert.ok(leftGraph.mathematicalRepresentation.evidenceIds.every((id) => leftGraph.evidence.some((entry) => entry.id === id && entry.artifactId === "artifact-left")));
  assert.ok(!leftGraph.evidence.some((entry) => entry.artifactId === "artifact-right"));
});

test("renderer capability registry never promotes a representation nothing can draw", () => {
  // This used to list five representations and require NOT_IMPLEMENTED for
  // each. Four of them draw now, so the list was pinning a fact rather than
  // the rule it was written for: a capability may not be claimed without
  // something behind it, and a reason must say what is missing.
  assert.equal(Core.mathematicalRendererCapability("NETWORK"), "AVAILABLE");
  assert.equal(Core.mathematicalRendererReason("NETWORK"), null);

  // SPHERE still has no scene object. It is the case the original list was
  // guarding, and it is checked through the reason rather than the literal.
  assert.equal(Core.mathematicalRendererCapability("SPHERE"), "NOT_IMPLEMENTED");
  assert.equal(Core.mathematicalRendererReason("SPHERE"), "NO_SCENE_OBJECT");

  for (const [term, status] of Object.entries(Core.MATHEMATICAL_RENDERER_CAPABILITIES)) {
    if (status === "AVAILABLE") {
      assert.equal(Core.mathematicalRendererReason(term), null, `${term} is available and still carries a reason`);
    } else {
      assert.ok(Core.mathematicalRendererReason(term), `${term} is unimplemented without saying what is missing`);
    }
  }
});

test("provider domain hints do not override absent document evidence", async () => {
  const result = await profile("Metadata routed", "A qualitative review of institutional practices.", { metadata: { categories: ["math.DG", "geometry"] } });
  assert.equal(result.domain_hints[0].value, "GEOMETRY");
  assert.equal(result.domain_hints[0].status, "PROVIDER_METADATA");
  assert.equal(result.primary_representation.value, "UNKNOWN");
});

test("parsed artifact flows through ResearchProfile, Research Graph, and MathematicalRepresentationProfile", async () => {
  const artifact = await Core.normalizePdfPages({ id: "pipeline-paper", title: "Pipeline paper", pages: [{ page: 2, text: "Methods\nWe study a vector field on a bounded region with boundary conditions.\nResult\nThe state trajectory follows continuous-time dynamics." }], provenance: { method: "PARSER", filename: "pipeline.pdf" } });
  assert.ok(artifact.researchProfile);
  assert.ok(artifact.mathematicalRepresentationProfile);
  const graph = Core.buildResearchGraph(artifact);
  assert.equal(graph.mathematicalRepresentation.primary_representation.value, "VECTOR_FIELD");
  assert.ok(graph.mathematicalRepresentation.primary_representation.evidenceIds.length);
  assert.equal(graph.mathematicalRepresentation.primary_representation.detectionMethod, "EXACT");
  assert.ok(graph.mathematicalRepresentation.primary_representation.evidenceIds.every((id) => graph.evidence.some((entry) => entry.id === id && entry.page === 2)));
});
