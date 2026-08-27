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
  assert.match(css, /\.research-graph-node text\s*\{[^}]*fill:\s*var\(--pcs-structure-label,\s*#f4fbff\);[^}]*font-size:\s*13px/s);
  assert.match(css, /\.research-graph-edge\s*\{[^}]*rgba\(123, 195, 239, 0\.62\)[^}]*stroke-width:\s*1\.8/s);
  assert.match(css, /\.research-graph-node\.is-selected circle\s*\{[^}]*stroke:\s*#fff;[^}]*stroke-width:\s*4\.5/s);
  assert.match(css, /\.research-graph-svg\.has-selection \.research-graph-edge:not\(\.is-related\)/);
  assert.match(runtime, /const showLabel = isRoot \|\| node\.type === "equation"/);
  assert.match(runtime, /const capacity = Math\.max\(8, Math\.floor\(\(Math\.PI \* 2 \* radius\) \/ 58\)\)/);
  assert.match(css, /\.research-graph-node\.is-label-visible text/);
});

test("ResearchStructureClassifier is exported and deterministic", () => {
  const ws = require("./research-workspace.js");
  assert.strictEqual(typeof ws.classifyResearchStructure, "function");
  const mathGraph = {
    nodes: [
      { id: "r", type: "document", label: "Test" },
      { id: "t1", type: "unknown", label: "Theorem 1" },
      { id: "t2", type: "unknown", label: "Lemma 2" },
      { id: "e1", type: "equation", label: "a = b" },
      { id: "e2", type: "equation", label: "x + y = z" },
      { id: "e3", type: "equation", label: "p = q" },
    ],
    edges: []
  };
  const result = ws.classifyResearchStructure(mathGraph);
  assert.strictEqual(result.type, "MATHEMATICAL_STRUCTURE");
  assert.strictEqual(result.label, "Mathematical-style");
});

test("ResearchStructureClassifier detects MODEL_DEPENDENCY", () => {
  const ws = require("./research-workspace.js");
  const modelGraph = {
    nodes: [
      { id: "r", type: "model", label: "Test model" },
      { id: "i1", type: "input", label: "Temperature" },
      { id: "i2", type: "input", label: "Pressure" },
      { id: "o1", type: "output", label: "Prediction" },
      { id: "o2", type: "output", label: "Result" },
    ],
    edges: []
  };
  const result = ws.classifyResearchStructure(modelGraph);
  assert.strictEqual(result.type, "MODEL_DEPENDENCY");
});

test("ResearchStructureClassifier falls back to GENERIC_NETWORK safely", () => {
  const ws = require("./research-workspace.js");
  const minGraph = { nodes: [{ id: "r", type: "document", label: "Stub" }], edges: [] };
  const result = ws.classifyResearchStructure(minGraph);
  assert.strictEqual(result.type, "GENERIC_NETWORK");
});

test("nodeVisualPriority is exported and returns 1-4", () => {
  const ws = require("./research-workspace.js");
  assert.strictEqual(typeof ws.nodeVisualPriority, "function");
  assert.strictEqual(ws.nodeVisualPriority({ type: "document", label: "X" }), 1);
  assert.strictEqual(ws.nodeVisualPriority({ type: "equation", label: "X" }), 2);
  assert.strictEqual(ws.nodeVisualPriority({ type: "variable", label: "X" }), 3);
  assert.strictEqual(ws.nodeVisualPriority({ type: "reference", label: "X" }), 4);
});

test("AUTO layout option exists in HTML and runtime supports it", () => {
  assert.match(html, /value="AUTO"/);
  assert.match(runtime, /AUTO/);
  assert.match(runtime, /selectAutoLayout/);
});

test("FLOW layout option exists", () => {
  assert.match(html, /value="FLOW"/);
  assert.match(runtime, /FLOW/);
});

test("DEPENDENCY layout option exists", () => {
  assert.match(html, /value="DEPENDENCY"/);
  assert.match(runtime, /DEPENDENCY/);
});

test("structure badge element exists in HTML", () => {
  assert.match(html, /mapping-structure-badge/);
});

test("AUTO VIEW showing N/total visible in status", () => {
  assert.match(runtime, /AUTO VIEW/i);
  assert.match(runtime, /visibleNodes.*totalNode|autoViewPart.*showing/si);
});

test("node tier classes are applied in renderGraph", () => {
  assert.match(runtime, /node-tier-/);
  assert.match(runtime, /nodeVisualPriority/);
});

test("comparison preserves both artifact structures", () => {
  assert.match(html, /mapping-comparison-artifact/);
  assert.match(runtime, /allGraphs/);
  assert.match(runtime, /comparisonItems/);
  assert.match(runtime, /classifyResearchStructure|structure/);
});
