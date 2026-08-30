import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
const core = await readFile(new URL("./pcs-analysis-core.js", import.meta.url), "utf8");

// UI structure
test("PCS Analysis Core panel exists in HTML", () => {
  assert.match(html, /PCS ANALYSIS CORE/);
  assert.match(html, /pcs-core-title/);
});

test("Monitoring Scale controls are preserved", () => {
  assert.match(html, /id="monitoring-scale-controls"/);
  assert.match(html, /id="monitoring-scale-status"/);
  assert.match(html, /id="observatory-mode-status"/);
  assert.match(html, /data-observatory-mode="planet"/);
});

test("Seven PCS domain nodes exist", () => {
  for (const domain of ["atmosphere", "ocean", "land", "cryosphere", "biosphere", "human_activity", "space"]) {
    assert.match(html, new RegExp(`data-domain="${domain}"`), `missing domain: ${domain}`);
    assert.match(html, new RegExp(`id="pcs-domain-status-${domain}"`), `missing status el: ${domain}`);
  }
});

test("Domain nodes are keyboard accessible buttons with aria-label", () => {
  assert.match(html, /id="domain-node-atmosphere".*aria-label/s);
  assert.match(html, /<button[^>]+class="pcs-domain-node"[^>]+data-domain="atmosphere"/);
});

test("PCS pipeline steps exist for all stages", () => {
  for (const id of ["pipeline-observations", "pipeline-st", "pipeline-rt", "pipeline-lambda", "pipeline-lvec", "pipeline-lt"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing pipeline: ${id}`);
  }
});

test("Selected observation panel exists with correct fields", () => {
  assert.match(html, /id="pcs-selected-panel"/);
  for (const id of ["pcs-sel-domain", "pcs-sel-variable", "pcs-sel-source", "pcs-sel-residual", "pcs-sel-lt"]) {
    assert.match(html, new RegExp(`id="${id}"`), `missing field: ${id}`);
  }
});

test("Default state message exists", () => {
  assert.match(html, /id="pcs-global-state-msg"/);
  assert.match(html, /GLOBAL OBSERVATION STATE/);
});

// Scientific integrity
test("pcs-analysis-core.js does not generate fake L(t) numeric values", () => {
  assert.doesNotMatch(core, /pipeline\.lt\s*=\s*["'`]0\.\d+["'`]/);
  assert.doesNotMatch(core, /PIPELINE\.lt\s*=\s*["'`]0\.\d+/);
  assert.doesNotMatch(core, /fake_lt|fakeLt|fake_residual|fakeResidual/i);
});

test("pcs-analysis-core.js does not produce danger scores or risk values", () => {
  assert.doesNotMatch(core, /danger_score|risk_score|severity_score|collapse_percent|tipping_percent/i);
  assert.doesNotMatch(core, /riskIndex|dangerScore|severityScore/i);
});

test("pcs-analysis-core.js does not build a second Cesium Viewer", () => {
  assert.equal((core.match(/new Cesium\.Viewer\(/g) || []).length, 0);
});

test("app.js still has exactly one Cesium Viewer", () => {
  assert.equal((app.match(/new Cesium\.Viewer\(/g) || []).length, 1);
});

test("app.js dispatches pcs:domain-readiness CustomEvent", () => {
  assert.match(app, /pcs:domain-readiness/);
  assert.match(app, /CustomEvent/);
});

test("pcs-analysis-core.js treats prototype engine state as NOT VALIDATED, not numeric", () => {
  assert.match(core, /NOT VALIDATED/);
  assert.doesNotMatch(core, /S_demo|0\.83|pcs_state\.value/);
});

// Interaction
test("clear selection button exists", () => {
  assert.match(html, /id="pcs-clear-selection"/);
});

test("clearPCSSelection function exists in core", () => {
  assert.match(core, /clearPCSSelection/);
});
