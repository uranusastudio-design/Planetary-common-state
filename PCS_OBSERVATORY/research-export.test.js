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
  const html = Core.exportPdfDocument(graph, null, "2026-09-29", {
    counts: "SOURCE PRIMITIVES 2 DRAWN · 0 PLACED · 1 NOT BUILDABLE",
    share: "OF THOSE 1 INCOMPLETE",
    conservation: null,
    figures: [{ title: "#1 SPHERE · PLACED", detail: "radius = 2 · centre (0, 0, 0)", excerpt: "A sphere of radius 2." }],
  });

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

test("the report leads with the analysis and keeps the graph as an appendix", async () => {
  const graph = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Shell study", text: "Methods\nF =\nE = m c ^ 2\nTemperature T in K." }));
  const analysed = Core.exportPdfDocument(graph, null, "2026-09-29", { counts: "SOURCE PRIMITIVES 1 DRAWN · 0 PLACED · 0 NOT BUILDABLE", share: null, conservation: null, figures: [{ title: "#1 REGION · CENTRE STATED", detail: "interior side NEGATIVE", excerpt: null }] });

  // The analysis comes before the graph it was read from, not after it.
  assert.ok(analysed.indexOf("Source Primitives") < analysed.indexOf("Appendix · Detected Variables"));
  assert.match(analysed, /#1 REGION · CENTRE STATED/);

  // A stump is not printed beside an equation as though it were one.
  const split = Core.partitionEquationCandidates(["E = m c ^ 2", "F =", "= 1", "\u03c9 = \u2207 \u00d7 u"]);
  assert.deepEqual(split.whole, ["E = m c ^ 2", "\u03c9 = \u2207 \u00d7 u"]);
  assert.deepEqual(split.fragments, ["F =", "= 1"]);
  const stumped = Core.exportPdfDocument(graph, null, "2026-09-29", null).replace("</body>", "");
  assert.ok(!/Incomplete Fragments/.test(stumped) || /kept because they were found/.test(stumped));

  // Relations are counted, not enumerated: the pairs are node ids.
  assert.match(analysed, /contains × \d+/);
  assert.ok(!/unknown-/.test(analysed), "node identifiers do not belong in a signed report");

  // An artifact never read for primitives says so instead of showing nothing.
  assert.match(Core.exportPdfDocument(graph, null, "2026-09-29", null), /was not read for geometric primitives/);
});

test("a page that cannot render the reading does not report the source as empty", () => {
  const graph = { artifact: { title: "t", type: "paper" }, nodes: [], edges: [], evidence: [] };
  const unavailable = Core.exportPdfDocument(graph, null, "2026-09-29", { counts: "SOURCE PRIMITIVES — READING NOT AVAILABLE ON THIS PAGE", share: null, conservation: null, figures: [], unavailable: true });
  assert.match(unavailable, /could not render them into the report/);
  assert.ok(!/No figure was read from this source/.test(unavailable), "a rendering limit must not be reported as a silent source");

  const genuinelyEmpty = Core.exportPdfDocument(graph, null, "2026-09-29", { counts: "SOURCE PRIMITIVES 0 DRAWN · 0 PLACED · 0 NOT BUILDABLE", share: null, conservation: null, figures: [] });
  assert.match(genuinelyEmpty, /No figure was read from this source/);
});

test("a missing DOI says whether anyone looked", async () => {
  const withDoi = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Paper", text: "Methods\nE = T\nPublished as 10.1234/example.2026 and arXiv:2401.01234." }));
  const found = Core.exportPdfDocument(withDoi, null, "2026-09-29", null);
  assert.match(found, /10\.1234\/example\.2026 — read from the document/);
  assert.match(found, /2401\.01234 — read from the document/);

  const supplied = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Paper", text: "Methods\nE = T.", doi: "10.9999/typed.in" }));
  assert.match(Core.exportPdfDocument(supplied, null, "2026-09-29", null), /10\.9999\/typed\.in — supplied with the upload/);

  const neither = Core.buildResearchGraph(await Core.normalizeTextArtifact({ title: "Paper", text: "Methods\nE = T." }));
  const html = Core.exportPdfDocument(neither, null, "2026-09-29", null);
  assert.match(html, /Not supplied, and none found in the document/);
  assert.ok(!/Unavailable/.test(html), "a report must not say a thing is unavailable when nobody looked for it");
});
