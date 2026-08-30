const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

test("comparison reports exact terms and makes no false equivalence", async () => {
  const a = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "A", text: "Methods\nE = T\nvariable Residual" }));
  const b = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "B", text: "Methods\nQ = T\nvariable Dissipation" }));
  const comparison = Core.compareGraphs([a, b]);
  assert.ok(comparison.shared.some((match) => match.term === "t" && match.matchType === "EXACT MATCH"));
  assert.equal(comparison.scientificEquivalenceAsserted, false);
  assert.ok(!comparison.shared.some((match) => /residual|dissipation/.test(match.term)));
  assert.equal(comparison.humanValidationRequired, true);
});
