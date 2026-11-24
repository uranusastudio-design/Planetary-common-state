// Remote paper addresses are planned into the file that holds the paper's own
// bytes, and those bytes are classified before any parser sees them. These are
// the pure halves of URL ingest; the network half runs in the browser.
const test = require("node:test");
const assert = require("node:assert/strict");
const Core = require("./research-workspace.js");

const bytes = (text) => new Uint8Array(Buffer.from(text, "latin1"));

test("direct file addresses are fetched as they are, named by their file", () => {
  const pdf = Core.planRemoteSource("https://alpo.ge/remark.pdf");
  assert.equal(pdf.action, "fetch");
  assert.equal(pdf.url, "https://alpo.ge/remark.pdf");
  assert.equal(pdf.filename, "remark.pdf");
  assert.equal(pdf.rewrittenFrom, null);

  const md = Core.planRemoteSource("https://raw.githubusercontent.com/tamnd/riemann-lean/main/docs/STRUCTURE.md");
  assert.equal(md.action, "fetch");
  assert.equal(md.filename, "STRUCTURE.md");

  const lean = Core.planRemoteSource("https://raw.githubusercontent.com/tamnd/riemann-lean/main/lean/src/Main.lean");
  assert.equal(lean.filename, "Main.lean");
});

test("a GitHub blob page is rewritten to its raw file", () => {
  const plan = Core.planRemoteSource("https://github.com/tamnd/riemann-lean/blob/main/lean/src/Statements.lean");
  assert.equal(plan.action, "fetch");
  assert.equal(plan.url, "https://raw.githubusercontent.com/tamnd/riemann-lean/main/lean/src/Statements.lean");
  assert.equal(plan.filename, "Statements.lean");
  assert.equal(plan.rewrittenFrom, "https://github.com/tamnd/riemann-lean/blob/main/lean/src/Statements.lean");
  // Nested refs keep their path; raw resolves the same split GitHub does.
  assert.equal(Core.planRemoteSource("https://github.com/o/r/blob/release/v2/a/b.md").url, "https://raw.githubusercontent.com/o/r/release/v2/a/b.md");
  assert.equal(Core.planRemoteSource("https://github.com/o/r/raw/main/x.pdf").url, "https://raw.githubusercontent.com/o/r/main/x.pdf");
});

test("a whole repository falls back to its README; a folder is refused with a hint", () => {
  const repo = Core.planRemoteSource("https://github.com/tamnd/riemann-lean");
  assert.equal(repo.action, "repository");
  assert.equal(repo.readmeUrls[0], "https://raw.githubusercontent.com/tamnd/riemann-lean/HEAD/README.md");
  assert.equal(Core.planRemoteSource("https://github.com/tamnd/riemann-lean.git").repo, "riemann-lean");
  const folder = Core.planRemoteSource("https://github.com/tamnd/riemann-lean/tree/main/lean");
  assert.equal(folder.action, "unsupported");
  assert.match(folder.hint, /folder/i);
});

test("Zenodo DOIs and record pages resolve through the record API", () => {
  for (const input of ["https://doi.org/10.5281/zenodo.22769958", "10.5281/zenodo.22769958", "https://zenodo.org/records/22769958", "https://zenodo.org/record/22769958"]) {
    const plan = Core.planRemoteSource(input);
    assert.equal(plan.action, "zenodo", input);
    assert.equal(plan.recordId, "22769958", input);
  }
  const file = Core.planRemoteSource("https://zenodo.org/records/22769958/files/Paper%20English.pdf?download=1");
  assert.equal(file.action, "fetch");
  assert.equal(file.url, "https://zenodo.org/api/records/22769958/files/Paper%20English.pdf/content");
  assert.equal(file.filename, "Paper English.pdf");
  assert.equal(Core.filenameFromUrl(file.url), "Paper English.pdf");
});

test("arXiv identifiers and arXiv DOIs go to the PDF; other DOIs stay DOIs", () => {
  assert.deepEqual([Core.planRemoteSource("arXiv:2301.00001").action, Core.planRemoteSource("arXiv:2301.00001").url], ["arxiv", "https://arxiv.org/pdf/2301.00001"]);
  assert.equal(Core.planRemoteSource("https://arxiv.org/abs/2301.00001v2").url, "https://arxiv.org/pdf/2301.00001");
  const arxivDoi = Core.planRemoteSource("https://doi.org/10.48550/arXiv.2301.00001");
  assert.equal(arxivDoi.action, "arxiv");
  assert.equal(arxivDoi.url, "https://arxiv.org/pdf/2301.00001");
  assert.equal(Core.planRemoteSource("10.1038/nature12373").action, "doi");
  assert.equal(Core.planRemoteSource("just some notes").action, "text");
});

test("fetched bytes are classified by what they are, not what they are called", () => {
  assert.equal(Core.classifyRemoteContent({ contentType: "application/octet-stream", filename: "paper.pdf", head: bytes("%PDF-1.7\n") }), "pdf");
  assert.equal(Core.classifyRemoteContent({ contentType: "application/pdf", filename: "download", head: bytes("\n%PDF-1.4") }), "pdf");
  // A .pdf address that answers with an HTML error page is a web page.
  assert.equal(Core.classifyRemoteContent({ contentType: "text/html", filename: "paper.pdf", head: bytes("<!DOCTYPE html><html><head>") }), "html");
  assert.equal(Core.classifyRemoteContent({ contentType: "text/plain; charset=utf-8", filename: "STRUCTURE.md", head: bytes("# Structure\n") }), "markdown");
  assert.equal(Core.classifyRemoteContent({ contentType: "text/plain; charset=utf-8", filename: "Main.lean", head: bytes("import Mathlib\n") }), "text");
  assert.equal(Core.classifyRemoteContent({ contentType: "application/octet-stream", filename: "Main.lean", head: bytes("theorem x : True := trivial") }), "text");
  assert.equal(Core.classifyRemoteContent({ contentType: "application/octet-stream", filename: "blob", head: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0]) }), "binary");
  assert.equal(Core.classifyRemoteContent({ contentType: "application/pdf", filename: "x.pdf", head: bytes("not a pdf") }), "binary");
});

test("Markdown names itself by its first heading or front matter", () => {
  assert.equal(Core.markdownTitle("Intro line\n\n# Riemann Hypothesis Structure\n\n## Files"), "Riemann Hypothesis Structure");
  assert.equal(Core.markdownTitle("---\ntitle: \"Front Matter Title\"\n---\n# Heading"), "Front Matter Title");
  assert.equal(Core.markdownTitle("Setext Title\n============\n\nBody"), "Setext Title");
  assert.equal(Core.markdownTitle("# [Linked](https://x) *Title*"), "Linked Title");
  assert.equal(Core.markdownTitle("no heading here"), null);
});

test("a record's file is chosen deterministically and the rest are reported", () => {
  const files = [
    { key: "Paper Mandarin Chinese.pdf" },
    { key: "Paper English.pdf" },
    { key: "data.zip" },
  ];
  const picked = Core.selectRecordFile(files);
  assert.equal(picked.file.key, "Paper English.pdf");
  assert.deepEqual(picked.alternatives, ["Paper Mandarin Chinese.pdf", "data.zip"]);
  assert.equal(Core.selectRecordFile([{ key: "a.zip" }, { key: "notes.md" }]).file.key, "notes.md");
  assert.equal(Core.selectRecordFile([{ key: "a.zip" }]).file, null);
  // "Enhanced" is not English.
  assert.equal(Core.selectRecordFile([{ key: "Enhanced methods.pdf" }, { key: "paper_en.pdf" }]).file.key, "paper_en.pdf");
});

test("limits are finite and the runtime has no unbounded remote read", () => {
  assert.ok(Core.REMOTE_LIMITS.maxPdfBytes > 0 && Core.REMOTE_LIMITS.maxPdfBytes <= 64 * 1024 * 1024);
  assert.ok(Core.REMOTE_LIMITS.maxTextBytes > 0 && Core.REMOTE_LIMITS.maxTextBytes <= Core.REMOTE_LIMITS.maxPdfBytes);
  assert.ok(Core.REMOTE_LIMITS.timeoutMs > 0 && Core.REMOTE_LIMITS.timeoutMs <= 120000);
  const runtime = require("node:fs").readFileSync(require("node:path").join(__dirname, "research-workspace-runtime.js"), "utf8");
  const body = runtime.slice(runtime.indexOf("async function resolveReference(raw)"), runtime.indexOf("async function addItem("));
  // Every content download in the resolver goes through fetchLimited; only the
  // small metadata APIs (Crossref) use fetch directly.
  const rawFetches = body.match(/\bfetch\(`[^`]*`/g) || [];
  assert.deepEqual(rawFetches.map((call) => call.includes("api.crossref.org")), rawFetches.map(() => true));
  assert.doesNotMatch(runtime, /\beval\(|new Function\(/);
});

test("an opening paragraph is not read as a title; the filename stands in", async () => {
  const prose = "The Riemann Hypothesis is the classic problem in number theory. It asks for\noptimal control on the count of prime numbers of a given size. Its shadows\nhave guided mathematicians for 150 years.";
  const artifact = await Core.normalizeTextArtifact({ name: "remark.pdf", text: prose, source: "PDF URL" });
  assert.equal(artifact.title, "remark");
  assert.equal(artifact.sourceMetadata.title.provenance, Core.METADATA_PROVENANCE.FILENAME_FALLBACK);
  // Abbreviations inside a real title do not trip the rule.
  const titled = await Core.normalizeTextArtifact({ text: "Notes on Dr. Riemann and St. Petersburg\n\nBody text follows here.", source: "TXT URL" });
  assert.equal(titled.title, "Notes on Dr. Riemann and St. Petersburg");
});

test("a repository record fills a contested title but never overrides what the person typed", async () => {
  const text = "THE COMPLETE CONQUEST\nVERSION 3.0\n\nBody.";
  const contested = await Core.normalizeTextArtifact({ name: "paper.pdf", text, embeddedMetadata: { title: "Something Else" }, externalMetadata: { provider: "Zenodo record 1", title: "The Complete Conquest — Version 3.0" } });
  assert.equal(contested.title, "The Complete Conquest — Version 3.0");
  assert.equal(contested.sourceMetadata.title.provenance, Core.METADATA_PROVENANCE.EXTERNAL_METADATA);
  assert.equal(contested.sourceMetadata.title.candidates.length, 2);
  const typed = await Core.normalizeTextArtifact({ name: "paper.pdf", title: "Typed", text, externalMetadata: { title: "Record" } });
  assert.equal(typed.title, "Typed");
  const agreed = await Core.normalizeTextArtifact({ name: "paper.pdf", text, externalMetadata: { title: "Record" } });
  assert.equal(agreed.title, "THE COMPLETE CONQUEST VERSION 3.0");
});

test("a short source that was read is SOURCE_TOO_SHORT everywhere, never METADATA ONLY", async () => {
  const text = "import Mathlib\n\ntheorem example_true : True := trivial\n";
  const short = await Core.normalizeTextArtifact({ name: "Main.lean", title: "Main.lean", text, source: "TXT URL", provenance: { method: "USER_PROVIDED" } });
  const graph = Core.buildResearchGraph(short);
  assert.equal(graph.analysis.state, "SOURCE_TOO_SHORT");
  assert.equal(graph.analysis.sourceCharacters, text.trim().length);
  assert.equal(Core.analysisStateLabel(graph), `SOURCE TOO SHORT · ${text.trim().length} CHARACTERS`);
  const structure = Core.classifyResearchStructure(graph);
  assert.equal(structure.analysisState, "SOURCE_TOO_SHORT");
  assert.equal(structure.label, `Source too short (${text.trim().length} characters)`);
  assert.doesNotMatch(`${Core.analysisStateLabel(graph)} ${structure.label}`, /metadata/i);
  assert.equal(Core.createExport(graph).graph.analysis.state, "SOURCE_TOO_SHORT");

  // Real bibliographic metadata keeps its label.
  const metadata = await Core.normalizeTextArtifact({ title: "T", text: "T", source: "CROSSREF METADATA", provenance: { method: "METADATA" } });
  const metadataGraph = Core.buildResearchGraph(metadata);
  assert.equal(Core.analysisStateLabel(metadataGraph), "METADATA ONLY");
  assert.equal(Core.classifyResearchStructure(metadataGraph).label, "Metadata only");
  // So does an empty source.
  const empty = await Core.normalizeTextArtifact({ title: "Empty", text: "", source: "TXT UPLOAD" });
  assert.equal(Core.buildResearchGraph(empty).analysis.state, "METADATA_ONLY");
});

test("a graph stored before SOURCE_TOO_SHORT existed is corrected on load", async () => {
  const text = "short but real source text";
  const artifact = await Core.normalizeTextArtifact({ name: "x.txt", text, source: "TXT UPLOAD", provenance: { method: "USER_PROVIDED" } });
  const stored = Core.buildResearchGraph(artifact);
  stored.analysis.state = "METADATA_ONLY"; delete stored.analysis.sourceCharacters;
  Core.reconcileAnalysisState(stored, artifact);
  assert.equal(stored.analysis.state, "SOURCE_TOO_SHORT");
  assert.equal(stored.analysis.sourceCharacters, text.length);
  const metadata = await Core.normalizeTextArtifact({ title: "T", text: "T", source: "CROSSREF METADATA", provenance: { method: "METADATA" } });
  const metadataGraph = Core.buildResearchGraph(metadata);
  Core.reconcileAnalysisState(metadataGraph, metadata);
  assert.equal(metadataGraph.analysis.state, "METADATA_ONLY");
});

test("the runtime takes its badge and empty-state wording from the analysis state", () => {
  const runtime = require("node:fs").readFileSync(require("node:path").join(__dirname, "research-workspace-runtime.js"), "utf8");
  assert.match(runtime, /Core\.analysisStateLabel\(data\.graph\)/);
  assert.match(runtime, /Core\.reconcileAnalysisState\(graph, artifact\)/);
  assert.match(runtime, /Core\.reconcileAnalysisState\(item\.graph, item\.artifact\)/);
});
