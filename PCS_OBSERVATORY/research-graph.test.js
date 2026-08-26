const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

test("paper and model produce pcs-research-graph-v1 with evidence", async () => {
  const paper = await Core.normalizeTextArtifact({ title: "Paper", text: "Methods\nE = T + P\nTemperature T in K.", url: "https://example.test/paper" });
  const graph = Core.buildResearchGraph(paper);
  assert.equal(graph.schema_version, "pcs-research-graph-v1");
  assert.ok(graph.nodes.some((node) => node.type === "equation"));
  assert.ok(graph.edges.every((edge) => edge.type === "contains" || edge.type === "references"));
  assert.ok(graph.evidence.some((item) => item.sourceUrl === "https://example.test/paper"));
  assert.equal(graph.analysis.externalAiCalls, 0);
});
