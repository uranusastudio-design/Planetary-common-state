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

test("the printable report carries the signature and escapes what the source wrote", async () => {
  const graph = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Ocean heat <script>", text: "Methods\nE = T\nTemperature T in K." }));
  const html = Core.exportPdfDocument(graph, null, "2026-09-29");

  // The signature is Alvin's wording, and the date is stated rather than implied.
  assert.match(html, /URANUS A STUDIO/);
  assert.match(html, /planetarycommonstate\.org/);
  assert.match(html, /2026-09-29/);

  // The same refusal the other exports carry travels onto the page.
  assert.match(html, /NOT SCIENTIFICALLY VALIDATED/);
  assert.match(html, /external AI calls: 0/);

  // A title is source text, not markup: it is shown, never executed.
  assert.ok(!html.includes("<script>"), "an uploaded title must not reach the report as markup");
  assert.match(html, /Ocean heat &lt;script&gt;/);

  // A comparison that was not performed says so rather than printing a zero.
  assert.match(html, /Not performed/);
  assert.match(Core.exportPdfDocument(graph, { shared: [1, 2] }, "2026-09-29"), /Exact matches: 2/);
});
