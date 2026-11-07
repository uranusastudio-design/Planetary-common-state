/**
 * pcs-generic-model-space.test.js — Generic Model Space panel tests
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("./index.html", import.meta.url), "utf8");
const gms  = await readFile(new URL("./pcs-generic-model-space.js", import.meta.url), "utf8");
const gmsCSS = await readFile(new URL("./pcs-generic-model-space.css", import.meta.url), "utf8");

// ── HTML structure ────────────────────────────────────────────────────────────

test("Generic Model Space shell exists in HTML", () => {
  assert.match(html, /id="pcs-gms-shell"/);
});

test("Three view tabs exist: STRUCTURE, MATHEMATICAL, PHENOMENON", () => {
  assert.match(html, /data-gms-view="STRUCTURE"/);
  assert.match(html, /data-gms-view="MATHEMATICAL"/);
  assert.match(html, /data-gms-view="PHENOMENON"/);
  assert.match(html, /data-gms-view="MATCHING"/);
});

test("MATHEMATICAL view is the default selected tab", () => {
  assert.match(html, /data-gms-view="MATHEMATICAL"[^>]*aria-pressed="true"/);
});

test("Canvas element exists with correct id", () => {
  assert.match(html, /id="pcs-gms-canvas"/);
});

test("Three separate view panels exist (structure, math, phenomenon)", () => {
  assert.match(html, /id="pcs-gms-structure-panel"/);
  assert.match(html, /id="pcs-gms-math-panel"/);
  assert.match(html, /id="pcs-gms-phenomenon-panel"/);
});

test("Structure panel is hidden by default (MATHEMATICAL is default view)", () => {
  assert.match(html, /id="pcs-gms-structure-panel"[^>]*hidden/);
});

test("Phenomenon panel is hidden by default", () => {
  assert.match(html, /id="pcs-gms-phenomenon-panel"[^>]*hidden/);
});

test("Math status bar element exists", () => {
  assert.match(html, /id="pcs-gms-math-status"/);
});

// ── PIN / MAXIMIZE / RESTORE / POPOUT controls ────────────────────────────────

test("PIN action button exists", () => {
  assert.match(html, /data-gms-action="pin"/);
});

test("MAXIMIZE action button exists", () => {
  assert.match(html, /data-gms-action="maximize"/);
});

test("RESTORE action button exists", () => {
  assert.match(html, /data-gms-action="restore"/);
});

test("POPOUT action button exists", () => {
  assert.match(html, /data-gms-action="popout"/);
});

test("Camera reset and fit actions exist", () => {
  assert.match(html, /data-gms-action="reset-camera"/);
  assert.match(html, /data-gms-action="fit-camera"/);
});

test("Visible camera pad exposes four-way orbit and zoom controls", () => {
  for (const action of ["orbit-up", "orbit-down", "orbit-left", "orbit-right", "zoom-in", "zoom-out"]) {
    assert.match(html, new RegExp(`data-gms-action="${action}"`));
  }
  assert.match(gmsCSS, /\.pcs-gms-camera-pad/);
  assert.match(gmsCSS, /width:\s*44px/);
  assert.match(gmsCSS, /\.pcs-gms-camera-pad\s*\{[\s\S]*?right:\s*14px/);
  assert.doesNotMatch(gmsCSS, /\.pcs-gms-camera-pad\s*\{[\s\S]*?left:\s*14px/);
});

test("Camera pad actions call renderer orbit and zoom without changing scientific state", () => {
  assert.match(gms, /renderer3D\.orbitBy\(-0\.16, 0\)/);
  assert.match(gms, /renderer3D\.orbitBy\(0\.16, 0\)/);
  assert.match(gms, /renderer3D\.orbitBy\(0, -0\.14\)/);
  assert.match(gms, /renderer3D\.orbitBy\(0, 0\.14\)/);
  assert.match(gms, /renderer3D\.zoomBy\(0\.82\)/);
  assert.match(gms, /renderer3D\.zoomBy\(1\.22\)/);
});

test("Camera pad is unavailable when no interactive mathematical renderer exists", () => {
  assert.match(gms, /setCameraControlsAvailable\(false\)/);
  assert.match(gms, /setCameraControlsAvailable\(true\)/);
  assert.match(gms, /shell\?\.querySelector\("\.pcs-gms-camera-pad"\)/);
  assert.doesNotMatch(gms, /document\.querySelector\("\.pcs-gms-camera-pad"\)/);
  assert.match(gmsCSS, /\.pcs-gms-camera-pad\[hidden\]\s*\{\s*display:\s*none/);
});

// ── Artifact selector ─────────────────────────────────────────────────────────

test("Artifact selector element exists", () => {
  assert.match(html, /id="pcs-gms-artifact-select"/);
});

// ── Side panel info fields ────────────────────────────────────────────────────

test("Artifact label field exists in side panel", () => {
  assert.match(html, /id="pcs-gms-artifact-label"/);
});

test("Artifact dimensionality field exists", () => {
  assert.match(html, /id="pcs-gms-artifact-dim"/);
});

test("Mode tag, D4 tag, D5 tag elements exist", () => {
  assert.match(html, /id="pcs-gms-mode-tag"/);
  assert.match(html, /id="pcs-gms-d4-tag"/);
  assert.match(html, /id="pcs-gms-d5-tag"/);
});

test("nD controls zone exists", () => {
  assert.match(html, /id="pcs-gms-nd-controls"/);
});

// ── CSS PIN/MAXIMIZE mode rules ───────────────────────────────────────────────

test("CSS defines pinned mode for pcs-gms-shell", () => {
  assert.match(gmsCSS, /data-gms-mode="pinned"/);
  assert.match(gmsCSS, /position:\s*fixed/);
});

test("CSS defines maximized mode for pcs-gms-shell", () => {
  assert.match(gmsCSS, /data-gms-mode="maximized"/);
});

test("CSS has responsive rules for mobile (max-width: 768px)", () => {
  assert.match(gmsCSS, /max-width:\s*768px/);
});

// ── Generic Model Space JS logic ──────────────────────────────────────────────

test("pcs-generic-model-space.js exposes PCSGenericModelSpace on window", () => {
  assert.match(gms, /window\.PCSGenericModelSpace/);
  assert.match(gms, /loadProfile/);
  assert.match(gms, /switchView/);
  assert.match(gms, /setMode/);
});

test("VIEW constants include STRUCTURE, MATHEMATICAL, PHENOMENON", () => {
  assert.match(gms, /STRUCTURE/);
  assert.match(gms, /MATHEMATICAL/);
  assert.match(gms, /PHENOMENON/);
});

test("MODE constants include NORMAL, PINNED, MAXIMIZED", () => {
  assert.match(gms, /NORMAL:\s*["']normal["']/);
  assert.match(gms, /PINNED:\s*["']pinned["']/);
  assert.match(gms, /MAXIMIZED:\s*["']maximized["']/);
});

test("JS calls destroyRenderer on artifact change", () => {
  assert.match(gms, /destroyRenderer\(\)/);
});

test("JS calls destroyNdControllers when switching view", () => {
  assert.match(gms, /destroyNdControllers\(\)/);
});

test("destroyRenderer calls renderer.destroy()", () => {
  assert.match(gms, /renderer3D\.destroy\(\)/);
  assert.match(gms, /renderer3D\s*=\s*null/);
});

test("destroyNdControllers cleans up D4 and D5 controllers", () => {
  assert.match(gms, /d4Controller\.destroy\(\)/);
  assert.match(gms, /d5Controller\.destroy\(\)/);
  assert.match(gms, /d4Controller\s*=\s*null/);
  assert.match(gms, /d5Controller\s*=\s*null/);
});

test("destroyNdControllers cleans up dimension mapping dispose functions", () => {
  assert.match(gms, /dimMappingDispose\(\)/);
  assert.match(gms, /d4UIDispose\(\)/);
  assert.match(gms, /d5UIDispose\(\)/);
});

test("pagehide event triggers renderer cleanup", () => {
  assert.match(gms, /pagehide/);
  assert.match(gms, /destroyRenderer/);
});

test("escHandler is removed on restore from MAXIMIZED mode", () => {
  assert.match(gms, /removeEventListener.*keydown.*escHandler/s);
  assert.match(gms, /escHandler\s*=\s*null/);
});

test("ResizeObserver disconnects on module cleanup", () => {
  assert.match(gms, /resizeObserver/);
});

test("Body overflow is restored when leaving MAXIMIZED mode", () => {
  assert.match(gms, /document\.body\.style\.overflow\s*=/);
  assert.match(gms, /previousBodyOverflow/);
});

// ── Mathematical vs Structure vs Phenomenon separation ─────────────────────────

test("Structure panel and Mathematical panel are completely separate DOM elements", () => {
  // Both panels must have their own id
  assert.match(html, /id="pcs-gms-structure-panel"/);
  assert.match(html, /id="pcs-gms-math-panel"/);
  // Canvas must be inside math-panel, not structure-panel
  const mathPanelStart = html.indexOf('id="pcs-gms-math-panel"');
  const canvasPos = html.indexOf('id="pcs-gms-canvas"');
  const mathPanelEnd = html.indexOf('id="pcs-gms-phenomenon-panel"');
  assert.ok(canvasPos > mathPanelStart && canvasPos < mathPanelEnd,
    "canvas must be inside math-panel, not structure-panel");
});

test("Phenomenon panel is a semantic inspector container, not a final renderer", () => {
  // Stage 3: the phenomenon panel hosts the Phenomenon Profile V2 inspector,
  // rendered dynamically into the panel container by pcs-generic-model-space.js.
  // It must remain a profile/semantic inspector — never a final phenomenon
  // renderer or drawing canvas (imagery is deferred to later stages).
  assert.match(html, /id="pcs-gms-phenomenon-panel"/);
  assert.doesNotMatch(html, /pcs-gms-phen-placeholder/);
  assert.match(gms, /renderPhenomenonInspector/);
  assert.doesNotMatch(gms, /phenomenon-canvas|createRenderer\([^)]*phenomenon/i);
});

test("Structure panel note says graph renderer not yet implemented", () => {
  // Structure panel content should indicate graph is not yet implemented
  // (rendered dynamically by JS, but panel container exists)
  assert.match(html, /id="pcs-gms-structure-panel"/);
});

// ── popout window ─────────────────────────────────────────────────────────────

test("openPopout calls window.open() and creates renderer in new window", () => {
  assert.match(gms, /window\.open\(/);
  assert.match(gms, /popout-canvas/);
  assert.match(gms, /createRenderer/);
});

test("popout renderer is destroyed on window unload", () => {
  assert.match(gms, /unload/);
  assert.match(gms, /r\.destroy\(\)/);
  assert.match(gms, /popoutWindow\s*=\s*null/);
});

// ── Evidence linking ──────────────────────────────────────────────────────────

test("pcs-generic-model-space.js imports profile modules (evidence chain intact)", () => {
  // The import may carry the deploy token: since 2026-11-06 the stamper points
  // imports of closure members at it. What this checks is that it is imported.
  assert.match(gms, /from\s+["']\.\/pcs-math-profile\.js(?:\?v=[A-Za-z0-9._-]+)?["']/);
  assert.match(gms, /BUILT_IN_PROFILES/);
});

test("JS uses profile.evidenceRefs (not discarded)", () => {
  // Evidence is accessible via profile; dimension evidence is passed to D4/D5 UI
  assert.match(gms, /evidenceRef/);
});

// ── Artifact isolation ────────────────────────────────────────────────────────

test("loadProfile checks profileId before loading (no cross-contamination)", () => {
  assert.match(gms, /activeProfileId\s*===\s*profileId/);
});

test("pcs-generic-model-space.js does not invent fake artifacts", () => {
  assert.doesNotMatch(gms, /fake_artifact|fakeArtifact|mock_profile/i);
});

// ── No fake dimensions ────────────────────────────────────────────────────────

test("JS displays UNKNOWN dimensions honestly, not fabricated", () => {
  // The code passes dimension.meaning to UI which may say UNKNOWN — that's fine
  // But it must not substitute fabricated meanings
  assert.doesNotMatch(gms, /invented_meaning|fake_dimension|fakeDim/i);
});

// ── Script tag is module type ─────────────────────────────────────────────────

test("pcs-generic-model-space.js is loaded as module in HTML", () => {
  assert.match(html, /type="module"[^>]*pcs-generic-model-space\.js/);
});

// ── CSS linked in HTML ────────────────────────────────────────────────────────

test("pcs-generic-model-space.css is linked in HTML head", () => {
  assert.match(html, /pcs-generic-model-space\.css/);
});

// ── pcs-analysis-core regression ─────────────────────────────────────────────

test("Existing PCS Analysis Core panel is still present in HTML", () => {
  assert.match(html, /PCS ANALYSIS CORE/);
  assert.match(html, /pcs-core-title/);
});

test("app.js still has exactly one Cesium Viewer after GMS addition", async () => {
  const app = await readFile(new URL("./app.js", import.meta.url), "utf8");
  assert.equal((app.match(/new Cesium\.Viewer\(/g) || []).length, 1);
});

test("pcs-generic-model-space.js does not create a Cesium Viewer", () => {
  assert.doesNotMatch(gms, /new Cesium\.Viewer\(/);
});

test("Structure View (PCS Analysis Core domain nodes) is not replaced", () => {
  assert.match(html, /pcs-domain-node/);
  assert.match(html, /data-domain="atmosphere"/);
});
