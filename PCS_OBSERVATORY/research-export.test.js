const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

test("Markdown, JSON, and copy context share the real graph", async () => {
  const graph = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Climate evidence", text: "Methods\nE = T\nTemperature T in K.", doi: "10.1234/example" }));
  const exported = Core.createExport(graph);
  const markdown = Core.exportMarkdown(graph);
  const prompt = Core.copyPrompt(graph);
  assert.equal(exported.schema_version, "pcs-research-export-v1");
  assert.equal(exported.graph, graph);
  assert.match(markdown, /Climate evidence/);
  assert.match(markdown, /E = T/);
  assert.match(prompt, /Do not assume that similar terminology means scientific equivalence/);
});
