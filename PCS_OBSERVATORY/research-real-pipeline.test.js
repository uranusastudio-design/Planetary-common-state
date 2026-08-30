const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

const riemannPages = [
  { page: 1, text: `A Structural Reduction of the Riemann Hypothesis to Critical-Line Completeness
Abstract
This paper proposes a structural reduction framework for the Riemann Hypothesis. The Riemann zeta function is the research object.
1. Mathematical Setting
D(T) = N(T) - N0(T)` },
  { page: 5, text: `Proposition 1. The functional equation and conjugation symmetry do not by themselves exclude an off-line quartet.
Proof. For nonzero epsilon, the polynomial remains even with real coefficients.
Proposition 2. RH holds if and only if D(T) = 0 for every T > 0.
Proof. If RH holds, every nontrivial zero lies on the critical line.
References
[1] Riemann, B. On the Number of Primes Less Than a Given Magnitude, 1859.` }
];

const physicsPages = [
  { page: 1, text: `A Dimensionless Multivariate Residual-State Representation for Selected Earth-System Observations
Abstract
This paper develops an observational Earth-system state representation. The object studied here is the evaluated empirical residual vector.
1. Introduction
Four monthly coordinates are constructed from observational data products.
R(t) = (R_T(t), R_C(t), R_S(t), R_F(t)).` },
  { page: 6, text: `4. Data pipeline and reproducibility
5. Validation design
Principal-component analysis and held-out one-step forecast baselines are used.
6. Results
R_i(t) = [x_i(t) - x_i,ref] / s_i
10. Limitations
References
[1] NASA GISS Surface Temperature Analysis data product.` }
];

async function throughPipeline(title, pages) {
  const artifact = await Core.normalizePdfPages({ title, name: `${title}.pdf`, pages, provenance: { method: "PARSER", filename: `${title}.pdf`, pageCount: pages.length } });
  const graph = Core.buildResearchGraph(artifact);
  const structure = Core.classifyResearchStructure(graph);
  const layout = Core.selectResearchLayout(structure);
  return { artifact, graph, structure, layout };
}

test("real-like Riemann PDF pages survive parser → artifact → graph → profile → classifier → layout", async () => {
  const result = await throughPipeline("Riemann structural reduction", riemannPages);
  assert.equal(result.artifact.structuralBlocks.filter((item) => item.type === "proposition").length, 2);
  assert.equal(result.artifact.structuralBlocks.filter((item) => item.type === "proof").length, 2);
  assert.equal(result.graph.profile.structural_style.value, "Mathematical-style");
  assert.ok(result.graph.profile.structural_style.evidenceIds.length >= 2);
  assert.equal(result.structure.type, "MATHEMATICAL_STRUCTURE");
  assert.equal(result.layout, "FLOW");
  const visibleNodes = result.graph.nodes.filter((node) => Core.nodeVisualPriority(node) <= 3);
  assert.ok(visibleNodes.length >= 5);
  assert.ok(result.graph.edges.slice(0, 5).every((edge) => edge.evidenceIds.length && result.graph.evidence.some((item) => edge.evidenceIds.includes(item.id))));
});

test("real-like physics PDF pages produce evidence-backed physical profile and flow", async () => {
  const result = await throughPipeline("Earth residual state", physicsPages);
  assert.equal(result.graph.profile.research_object.value, "evaluated empirical residual vector");
  assert.notEqual(result.graph.profile.methodology.value, "UNKNOWN");
  assert.ok(result.graph.profile.methodology.evidenceIds.length);
  assert.equal(result.structure.type, "PHYSICAL_MODEL");
  assert.equal(result.layout, "FLOW");
});

test("metadata-only and text-without-structure states remain truthful", async () => {
  const metadata = await Core.normalizeTextArtifact({ title: "Metadata title", text: "Metadata title", source: "CROSSREF METADATA", provenance: { method: "METADATA" } });
  const metadataGraph = Core.buildResearchGraph(metadata);
  assert.equal(metadataGraph.analysis.state, "METADATA_ONLY");
  assert.equal(Core.classifyResearchStructure(metadataGraph).label, "Metadata only");
  const unstructured = await Core.normalizeTextArtifact({ title: "Long source", text: "ordinary prose ".repeat(200), source: "PDF UPLOAD", provenance: { method: "PARSER" } });
  assert.equal(Core.buildResearchGraph(unstructured).analysis.state, "INSUFFICIENT_STRUCTURE");
});

test("profile comparison separates object, angle, and method without asserting equivalence", async () => {
  const make = async (title, object, angle, method) => Core.buildResearchGraph(await Core.normalizeTextArtifact({ title, text: `Research object: ${object}.\nResearch angle: ${angle}.\nMethodology: ${method}.\nMethods\nResults\nReferences\n[1] Source, 2026.\n[2] Evidence, 2025.` }));
  const atmosphereA = await make("Atmosphere A", "Atmosphere", "Radiative balance", "statistical analysis");
  const atmosphereB = await make("Atmosphere B", "Atmosphere", "Circulation dynamics", "numerical simulation");
  const sameObject = Core.compareGraphs([atmosphereA, atmosphereB]).profileComparisons[0];
  assert.equal(sameObject.commonObject, "Atmosphere");
  assert.deepEqual(sameObject.differentAngles, { left: "Radiative balance", right: "Circulation dynamics" });
  const climate = await make("Climate", "Climate", "Observational", "statistical analysis");
  const astronomy = await make("Astronomy", "Astronomy", "Observational", "statistical analysis");
  const sharedMethod = Core.compareGraphs([climate, astronomy]).profileComparisons[0];
  assert.equal(sharedMethod.commonObject, null);
  assert.deepEqual(sharedMethod.sharedMethodologies, ["statistical analysis"]);
  assert.equal(sharedMethod.scientificEquivalenceAsserted, false);
});
