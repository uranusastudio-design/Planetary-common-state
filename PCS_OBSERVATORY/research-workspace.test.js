const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");

test("operational queue controls and IndexedDB persistence are wired", () => {
  for (const id of ["compare-queue-clear", "compare-queue-analyze", "research-queue-compare", "mapping-artifact"]) assert.match(html, new RegExp(`id="${id}"`));
  assert.match(runtime, /indexedDB\.open/);
  assert.match(runtime, /window\.confirm/);
  assert.doesNotMatch(runtime, /eval\s*\(/);
});

test("no embedded AI or paid model API is implemented", () => {
  assert.doesNotMatch(runtime, /api\.openai|api\.anthropic|ASK GPT|CHAT WITH AI/i);
  assert.match(html, /EXTERNAL AI CALLS: 0/);
});
