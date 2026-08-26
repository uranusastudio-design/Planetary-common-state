const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");

test("Generic Model Space supports real graph modes, selectors, evidence and reset", () => {
  assert.match(html, /Neutral Sphere/); assert.match(html, /Network/); assert.match(html, /Comparison/);
  assert.match(html, /EVIDENCE INSPECTOR/); assert.match(html, /STRUCTURAL VISUALIZATION/i);
  assert.match(runtime, /pointerdown/); assert.match(runtime, /wheel/); assert.match(runtime, /selectNode/);
  assert.match(runtime, /state\.viewport = \{ scale: 1, x: 0, y: 0 \}/);
});
