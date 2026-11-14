// The Earth PCS State card reads HOLD, as L(t) does in the residual panel: the
// inputs are connected, but no scalar operator is calibrated (2026-11-11).
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const app = await readFile(new URL("./app.js", import.meta.url), "utf8");

test("the Earth PCS State card says HOLD and why, and shows no number", () => {
  const earth = app.match(/if \(config\.id === "earth"\) \{[\s\S]*?return;\n  \}/)?.[0] || "";
  assert.match(earth, /updateText\(selectors\.currentState, "HOLD"\)/);
  assert.match(earth, /F_theta is not calibrated/);
  assert.match(earth, /Same status as L\(t\) in the residual panel/);
  const render = app.match(/function renderState\(state, source, fallbackToGlobal = false\) \{[\s\S]*?displayCoverage/)?.[0] || "";
  assert.match(render, /updateText\(selectors\.currentState, "HOLD"\)/);
  assert.doesNotMatch(app, /component definitions, normalization, weights, and validation method are not scientifically configured/);
});
