const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const runtime = fs.readFileSync(path.join(__dirname, "research-workspace-runtime.js"), "utf8");
const css = fs.readFileSync(path.join(__dirname, "style.css"), "utf8");

test("Generic Model Space supports real graph modes, selectors, evidence and reset", () => {
  assert.match(html, /Neutral Sphere/); assert.match(html, /Network/); assert.match(html, /Comparison/);
  assert.match(html, /EVIDENCE INSPECTOR/); assert.match(html, /STRUCTURAL VISUALIZATION/i);
  assert.match(runtime, /pointerdown/); assert.match(runtime, /wheel/); assert.match(runtime, /selectNode/);
  assert.match(runtime, /state\.viewport = \{ scale: 1, x: 0, y: 0 \}/);
});

test("graph readability uses concise visual labels without changing graph data", () => {
  assert.match(runtime, /function graphDisplayLabel\(node, typeIndex\)/);
  assert.match(runtime, /Eq\. \$\{number\} candidate/);
  assert.match(runtime, /title\.textContent = `\$\{node\.type\}: \$\{node\.label\}`/);
  assert.doesNotMatch(runtime, /node\.label\.slice\(0, 27\)/);
  assert.match(css, /\.research-graph-node text\s*\{[^}]*fill:\s*#f4fbff;[^}]*font-size:\s*13px/s);
  assert.match(css, /\.research-graph-edge\s*\{[^}]*rgba\(123, 195, 239, 0\.62\)[^}]*stroke-width:\s*1\.8/s);
  assert.match(css, /\.research-graph-node\.is-selected circle\s*\{[^}]*stroke:\s*#fff;[^}]*stroke-width:\s*4\.5/s);
  assert.match(css, /\.research-graph-svg\.has-selection \.research-graph-edge:not\(\.is-related\)/);
  assert.match(runtime, /const showLabel = isRoot \|\| node\.type === "equation"/);
  assert.match(runtime, /const capacity = Math\.max\(8, Math\.floor\(\(Math\.PI \* 2 \* radius\) \/ 58\)\)/);
  assert.match(css, /\.research-graph-node\.is-label-visible text/);
});
