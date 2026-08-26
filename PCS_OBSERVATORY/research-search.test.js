const test = require("node:test");
const assert = require("node:assert/strict");
const { googleSearchUrl, classifyReference } = require("./research-workspace.js");

test("Google Web Search uses encoded standard search, never Scholar", () => {
  const url = googleSearchUrl("Lorenz available potential energy atmosphere");
  assert.equal(url, "https://www.google.com/search?q=Lorenz%20available%20potential%20energy%20atmosphere");
  assert.doesNotMatch(url, /scholar/i);
});

test("DOI, arXiv, and web references classify deterministically", () => {
  assert.equal(classifyReference("https://doi.org/10.1038/nphys1170").kind, "doi");
  assert.equal(classifyReference("arXiv:2401.12345").kind, "arxiv");
  assert.equal(classifyReference("https://www.nasa.gov/research/").kind, "url");
});
