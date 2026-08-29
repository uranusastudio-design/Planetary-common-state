const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Registry = require("./pcs-papers-models-registry.js");

function item(options = {}) {
  const equation = options.equation !== false;
  const artifact = {
    id: options.artifactId || "paper-artifact-1", hash: options.hash || "abc123", type: "paper", title: options.title || "Evidence Paper",
    authors: null, doi: null, source: "PDF UPLOAD", importedAt: "2026-08-29T00:00:00.000Z",
    provenance: { filename: "evidence.pdf", method: "PARSER" }, units: equation ? [{ unit: "m/s" }] : []
  };
  const evidence = equation ? [{ id: "ev-equation", artifactId: artifact.id, page: 3, section: "Methods", equation: "v = dx/dt", originalText: "v = dx/dt", detectionMethod: "PATTERN_MATCH" }] : [];
  const nodes = [{ id: "doc-1", type: "document", label: artifact.title, artifactId: artifact.id, evidenceIds: [] }];
  if (equation) nodes.push({ id: "eq-1", type: "equation", label: "v = dx/dt", artifactId: artifact.id, evidenceIds: ["ev-equation"] });
  if (equation) nodes.push({ id: "var-v", type: "variable", label: "v", artifactId: artifact.id, evidenceIds: ["ev-equation"], status: "EXPLICIT" });
  return {
    id: artifact.id, artifact, status: "ANALYZED", addedAt: artifact.importedAt,
    graph: {
      artifact: { id: artifact.id, title: artifact.title }, nodes, evidence, numericDatasets: [], s5ScientificFigures: [], phenomena: [], behaviors: [],
      mathematicalRepresentation: { dimensionality: { value: "1D", evidenceIds: equation ? ["ev-equation"] : [] }, mathematical_objects: equation ? [{ value: "FUNCTION", evidenceIds: ["ev-equation"] }] : [], spaces: [], evidenceIds: equation ? ["ev-equation"] : [] },
      rendererCapabilities: { records: equation ? [{ renderer: "FUNCTION", status: "AVAILABLE", evidenceIds: ["ev-equation"] }] : [] },
      integratedVisualModel: { status: "PARTIAL" }, phenomenonSignature: { status: "PARTIAL" }, findInPcs: { status: "NOT_APPLICABLE" }, observationMatching: { status: "NOT_APPLICABLE" },
      provenance: { generatedAt: "2026-08-29T00:01:00.000Z" }
    }
  };
}

test("paper registry record uses actual metadata and local persistence scope", () => {
  const registry = Registry.buildRegistry([item()]);
  assert.equal(registry.persistence_scope, "LOCAL");
  assert.equal(registry.storage, "pcs-research-workspace/artifacts");
  assert.equal(registry.papers.length, 1);
  assert.equal(registry.papers[0].artifact_id, "paper-artifact-1");
  assert.equal(registry.papers[0].authors, null);
  assert.equal(registry.papers[0].doi, null);
  assert.equal(registry.papers[0].provenance.persistence_scope, "LOCAL");
});

test("source equation produces traceable non-canonical model", () => {
  const registry = Registry.buildRegistry([item()]);
  const model = registry.models[0];
  assert.equal(model.status, "STRUCTURED");
  assert.notEqual(model.status, "VERIFIED_CANONICAL");
  assert.deepEqual(model.source_equation_ids, ["eq-1"]);
  assert.ok(model.source_evidence_ids.includes("ev-equation"));
  assert.equal(model.provenance.artifact_id, "paper-artifact-1");
  assert.deepEqual(model.renderer_compatibility, ["FUNCTION"]);
  assert.deepEqual(model.variables.map((entry) => entry.name), ["v"]);
});

test("keyword-only prose never creates a model", () => {
  const noModel = item({ equation: false, title: "Trajectory field matrix model prose" });
  const registry = Registry.buildRegistry([noModel]);
  assert.equal(registry.papers.length, 1);
  assert.equal(registry.papers[0].model_count, 0);
  assert.deepEqual(registry.models, []);
});

test("same source fingerprint has stable paper and model identities", () => {
  const firstItem = item({ artifactId: "upload-a" });
  const secondItem = item({ artifactId: "upload-b" });
  secondItem.graph.nodes.find((node) => node.type === "equation").id = "different-equation-node-id";
  const first = Registry.buildRegistry([firstItem]);
  const second = Registry.buildRegistry([secondItem]);
  assert.equal(first.papers[0].paper_id, second.papers[0].paper_id);
  assert.equal(first.models[0].model_id, second.models[0].model_id);
});

test("duplicate persisted source fingerprints collapse to one registry paper", () => {
  const registry = Registry.buildRegistry([item({ artifactId: "upload-a" }), item({ artifactId: "upload-b" })]);
  assert.equal(registry.papers.length, 1);
  assert.equal(registry.models.length, 1);
});

test("registry is a reference projection and does not copy scientific graph state", () => {
  const registry = Registry.buildRegistry([item()]);
  assert.equal(registry.scientific_content_copied, false);
  assert.equal("graph" in registry.papers[0], false);
  assert.equal("numericDatasets" in registry.papers[0], false);
  assert.equal("s5ScientificFigures" in registry.models[0], false);
  assert.equal(registry.external_ai_calls, 0);
});

test("existing UI and runtime are connected without another persistence store", () => {
  const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
  assert.match(html, /pcs-papers-models-registry\.js/);
  assert.doesNotMatch(html, /REGISTRY NOT CONNECTED/);
  assert.match(runtime, /pcs:research-artifacts-changed/);
  assert.doesNotMatch(fs.readFileSync(__filename, "utf8"), /indexedDB\.open/);
});
