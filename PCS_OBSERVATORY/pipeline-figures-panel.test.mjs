/**
 * The figure panel in the Research Workspace.
 *
 * The decision of what to draw is tested directly. The runtime that puts it on
 * the page is not executed by any test here, so its one correctness-critical
 * line — the check that a late result is still for the selected artifact — is
 * pinned by source. That check was verified in a browser by removing it: with
 * two papers switched in one tick, the panel showed eight figures under two
 * headings, four of them belonging to the paper no longer selected.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { figuresForProfile, traceRepresentation, STAGE } from "./pcs-figure-pipeline.js";
import { BINDING } from "./pcs-representation-binding.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const runtime = readFileSync(path.join(here, "research-workspace-runtime.js"), "utf8");
const html = readFileSync(path.join(here, "index.html"), "utf8");

const profileOf = (...entries) => ({
  artifact_id: "test-artifact",
  representation_candidates: entries.map(([representation, rank]) => ({ representation, rank, status: "EXPLICIT" })),
});

test("figures are ordered by the analyser's rank", () => {
  const result = figuresForProfile(profileOf(["ORBIT", 7], ["VECTOR_FIELD", 1], ["CURVE", 3]));
  assert.deepEqual(result.figures.map((f) => f.representation), ["VECTOR_FIELD", "CURVE", "ORBIT"]);
});

test("the cap hides figures and says which", () => {
  const result = figuresForProfile(
    profileOf(["VECTOR_FIELD", 1], ["MANIFOLD", 2], ["CURVE", 3]),
    { limit: 2 },
  );
  assert.equal(result.figures.length, 2);
  assert.deepEqual(result.notShown, ["CURVE"],
    "a drawable figure was dropped by the cap without being named");
});

test("withheld representations are never capped", () => {
  const result = figuresForProfile(
    profileOf(["HILBERT_SPACE", 1], ["TOPOLOGY", 2], ["SET", 3], ["OPERATOR", 4], ["FUNCTION", 5]),
    { limit: 1 },
  );
  assert.equal(result.figures.length, 0);
  assert.equal(result.withheld.length, 5,
    "what the panel leaves out is part of what it says, so it cannot be truncated");
  for (const entry of result.withheld) assert.ok(entry.reason, `${entry.representation} is withheld without a reason`);
});

test("the default cap shows the critical line for a paper that ranks it ninth", () => {
  // A cap of four hid it: the figure whose whole discipline is marking no
  // zero was the one a reader never saw.
  const result = figuresForProfile(profileOf(
    ["VECTOR_FIELD", 1], ["MANIFOLD", 3], ["CURVE", 6], ["ORBIT", 7], ["CRITICAL_LINE", 9], ["ZERO_SET", 11],
  ));
  assert.ok(result.figures.some((f) => f.representation === "CRITICAL_LINE"));
  assert.deepEqual(result.notShown, []);
});

test("an empty profile yields nothing and withholds nothing", () => {
  const result = figuresForProfile({ representation_candidates: [] });
  assert.equal(result.total, 0);
  assert.deepEqual(result.figures, []);
  assert.deepEqual(result.withheld, []);
});

test("a binding's parameters reach the scene", () => {
  assert.equal(BINDING.VECTOR_FIELD.parameters.seed_edge, "left");
  const trace = traceRepresentation("VECTOR_FIELD");
  assert.equal(trace.stage, STAGE.DRAWN);
  // Seeded up the left edge, every streamline starts at the same x and at a
  // different height. Seeded along the top — the scene's own default — every
  // one starts at nearly the same height and they leave the plate as one smear
  // in a corner, which is how the rank-one figure of the author's paper first
  // looked on the page.
  //
  // An earlier version of this test measured the total horizontal span, and a
  // mutation that dropped the binding's parameters passed it: top-edge seeds
  // are spread across the full width too. What distinguishes the two is where
  // each line starts, so that is what is measured.
  const starts = [...trace.svg.matchAll(/<polyline points="([^"]+)"/g)]
    .map((m) => m[1].split(" ")[0].split(",").map(Number));
  assert.ok(starts.length > 3, "too few streamlines to judge their seeding");
  const xs = starts.map(([x]) => x);
  const ys = starts.map(([, y]) => y);
  const spread = (values) => Math.max(...values) - Math.min(...values);
  assert.ok(spread(xs) < 2, `streamlines start at different x (${spread(xs).toFixed(1)}px), so they were not seeded on an edge`);
  assert.ok(spread(ys) > 150, `streamlines start within ${spread(ys).toFixed(1)}px of each other vertically, which is the corner smear`);
});

test("a caller's parameters override the binding's", () => {
  const trace = traceRepresentation("VECTOR_FIELD", { parameters: { streamline_count: 2 } });
  assert.equal((trace.svg.match(/<polyline /g) || []).length, 2);
});

// ── the page ────────────────────────────────────────────────────────────────

test("the page has a place for the figures inside the representation panel", () => {
  const panelStart = html.indexOf('id="mapping-mathematical-profile"');
  const panelEnd = html.indexOf("</section>", panelStart);
  const panel = html.slice(panelStart, panelEnd);
  assert.match(panel, /id="mapping-pipeline-figures"/,
    "the figure host is outside the panel, so hiding the panel would leave figures showing");
  assert.match(panel, /id="mapping-pipeline-figures"[^>]*\bhidden\b/, "the host is visible before anything is drawn");
});

test("a late figure result is discarded unless it is still for the selected artifact", () => {
  const start = runtime.indexOf("function renderPipelineFigures(graph)");
  const body = runtime.slice(start, runtime.indexOf("function renderMathematicalProfile(graph)", start));
  assert.ok(start > 0 && body.length > 0, "renderPipelineFigures could not be located");

  const then = body.indexOf(".then(");
  const guard = body.search(/if \(token !== pipelineFigureToken \|\| state\.selectedId !== requestedId\) return;/);
  const use = body.indexOf("figuresForProfile(graph");
  assert.ok(guard > then, "the staleness check is missing from the asynchronous callback");
  assert.ok(guard < use, "the staleness check runs after the figures are computed, too late to prevent drawing them");

  // The token and selection are captured before the asynchronous boundary.
  assert.ok(body.indexOf("const token = ++pipelineFigureToken;") < then);
  assert.ok(body.indexOf("const requestedId = state.selectedId;") < then);
});

test("figures are cleared before the panel can return early", () => {
  const start = runtime.indexOf("function renderMathematicalProfile(graph)");
  const body = runtime.slice(start, start + 1200);
  const call = body.indexOf("renderPipelineFigures(");
  const early = body.indexOf("if (panel.hidden) return;");
  assert.ok(call > 0, "the representation panel never draws the figures");
  assert.ok(call < early,
    "the figures are drawn after the early return, so hiding the panel leaves the last paper's figures in place");
});

test("comparison mode draws no figures rather than drawing one artifact's", () => {
  const start = runtime.indexOf("function renderPipelineFigures(graph)");
  const body = runtime.slice(start, start + 1600);
  assert.match(body, /if \(!graph\?\.mathematicalRepresentation \|\| comparison\) return;/);
});
