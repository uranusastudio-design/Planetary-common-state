/**
 * pcs-generic-model-space.js — Generic Model Space
 *
 * Panel hosting three view modes for loaded research artifacts:
 *
 *   STRUCTURE   — 2D research graph (nodes/edges/concepts)
 *   MATHEMATICAL — true nD mathematical renderer (3D/4D/5D)
 *   PHENOMENON  — phenomenon view (future work; prototype placeholder)
 *
 * Workspace infrastructure reused:
 *   PIN, MAXIMIZE (embedded full-screen), POP OUT (new window)
 *   Each mode triggers renderer cleanup + re-init on resize.
 *
 * Scientific integrity:
 *   - Mathematical view is always separate from Structure view.
 *   - Phenomenon view does not share math canvas.
 *   - Renderer is destroyed on artifact/mode change before re-creation.
 *   - No coordinates are invented; profile drives all geometry decisions.
 */

import {
  BUILT_IN_PROFILES,
  DimensionMapping,
  canRender3D,
  canRender4D,
  canRender5D,
  insufficientDataSummary,
} from "./pcs-math-profile.js";
import { createRenderer } from "./pcs-math-renderer-3d.js";
import {
  createD4Controller,
  createD5Controller,
  buildDimensionMappingUI,
  buildD4UI,
  buildD5UI,
  renderModeLabel,
  d4Label,
  d5Label,
} from "./pcs-math-renderer-nd.js";

// ── View mode constants ───────────────────────────────────────────────────────

const VIEW = Object.freeze({ STRUCTURE: "STRUCTURE", MATHEMATICAL: "MATHEMATICAL", PHENOMENON: "PHENOMENON" });
const MODE = Object.freeze({ NORMAL: "normal", PINNED: "pinned", MAXIMIZED: "maximized" });

// ── Module state ─────────────────────────────────────────────────────────────

let shell = null;
let canvas = null;
let activeView = VIEW.MATHEMATICAL;
let shellMode = MODE.NORMAL;
let activeProfileId = null;
let renderer3D = null;
let d4Controller = null;
let d5Controller = null;
let d4UIDispose = null;
let d5UIDispose = null;
let dimMappingDispose = null;
let resizeObserver = null;
let popoutWindow = null;
let escHandler = null;
let previousBodyOverflow = "";

// ── Initialization ────────────────────────────────────────────────────────────

document.addEventListener("DOMContentLoaded", () => {
  shell = document.getElementById("pcs-gms-shell");
  canvas = document.getElementById("pcs-gms-canvas");
  if (!shell || !canvas) return;

  // View tab buttons
  document.querySelectorAll("[data-gms-view]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.gmsView));
  });

  // Window mode buttons
  document.querySelectorAll("[data-gms-action]").forEach((btn) => {
    btn.addEventListener("click", () => handleAction(btn.dataset.gmsAction));
  });

  // Artifact selector
  const artifactSel = document.getElementById("pcs-gms-artifact-select");
  if (artifactSel) {
    artifactSel.addEventListener("change", () => loadProfile(artifactSel.value));
    populateArtifactSelector(artifactSel);
  }

  // Resize observer for canvas
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => syncCanvasSize());
    resizeObserver.observe(shell);
  }

  // Load default artifact
  const defaultId = Object.keys(BUILT_IN_PROFILES)[0];
  if (defaultId) loadProfile(defaultId);
});

// Cleanup on page hide
window.addEventListener("pagehide", () => { destroyRenderer(); }, { once: true });

// ── Artifact loading ──────────────────────────────────────────────────────────

function populateArtifactSelector(sel) {
  sel.replaceChildren();
  for (const [id, profile] of Object.entries(BUILT_IN_PROFILES)) {
    const opt = document.createElement("option");
    opt.value = id;
    opt.textContent = profile.label;
    sel.append(opt);
  }
}

function loadProfile(profileId) {
  const profile = BUILT_IN_PROFILES[profileId];
  if (!profile) return;
  if (activeProfileId === profileId) return;

  destroyRenderer();
  activeProfileId = profileId;

  updateInfoPanel(profile);
  renderCurrentView(profile);
}

// ── View switching ────────────────────────────────────────────────────────────

function switchView(view) {
  if (!(view in VIEW)) return;
  activeView = view;
  document.querySelectorAll("[data-gms-view]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.gmsView === view));
  });
  const profile = BUILT_IN_PROFILES[activeProfileId];
  if (profile) renderCurrentView(profile);
}

function renderCurrentView(profile) {
  destroyNdControllers();

  const structPanel = document.getElementById("pcs-gms-structure-panel");
  const mathPanel = document.getElementById("pcs-gms-math-panel");
  const phenPanel = document.getElementById("pcs-gms-phenomenon-panel");

  if (structPanel) structPanel.hidden = activeView !== VIEW.STRUCTURE;
  if (mathPanel) mathPanel.hidden = activeView !== VIEW.MATHEMATICAL;
  if (phenPanel) phenPanel.hidden = activeView !== VIEW.PHENOMENON;

  if (activeView === VIEW.MATHEMATICAL) {
    renderMathView(profile);
  } else if (activeView === VIEW.STRUCTURE) {
    renderStructureView(profile);
  }
  // PHENOMENON: leave existing prototype content unchanged
}

// ── Mathematical view ─────────────────────────────────────────────────────────

function renderMathView(profile) {
  if (!canvas) return;

  destroyRenderer();
  syncCanvasSize();

  const insufficient = insufficientDataSummary(profile);
  updateMathStatusBar(profile, insufficient);

  if (!insufficient) {
    try {
      renderer3D = createRenderer(canvas, profile);
    } catch (e) {
      showMathError(e.message);
      return;
    }
  }

  // Build nD controls
  const mapping = new DimensionMapping(profile);
  buildNdControls(profile, mapping);
}

function buildNdControls(profile, mapping) {
  const controlZone = document.getElementById("pcs-gms-nd-controls");
  if (!controlZone) return;
  controlZone.replaceChildren();

  // Dimension mapping panel (always shown when ≥3 dims)
  if (mapping.dimensions.length >= 3) {
    const { el, dispose } = buildDimensionMappingUI(mapping, {
      onAxisChange: () => { if (renderer3D) { /* re-render triggered by RAF */ } },
      onEncodingChange: () => { if (renderer3D) { /* re-render triggered by RAF */ } },
    });
    if (el) { controlZone.append(el); dimMappingDispose = dispose; }
  }

  // D4 controls
  if (canRender4D(profile)) {
    const d4Dim = profile.dimensions[3];
    d4Controller = createD4Controller(d4Dim);
    const { el, dispose } = buildD4UI(d4Controller, () => {});
    if (el) { controlZone.append(el); d4UIDispose = dispose; }
  } else if (profile.dimensions.length < 4) {
    const note = document.createElement("p");
    note.className = "pcs-gms-nd-note";
    note.textContent = "D4: source does not define a fourth dimension";
    controlZone.append(note);
  }

  // D5 controls
  if (canRender5D(profile)) {
    const d5Dim = profile.dimensions[4];
    d5Controller = createD5Controller(d5Dim);
    const { el, dispose } = buildD5UI(d5Controller, () => {});
    if (el) { controlZone.append(el); d5UIDispose = dispose; }
  }

  // Label
  const modeTag = document.getElementById("pcs-gms-mode-tag");
  if (modeTag) modeTag.textContent = renderModeLabel(profile);

  const d4tag = document.getElementById("pcs-gms-d4-tag");
  if (d4tag) d4tag.textContent = d4Label(mapping) ?? "D4: not defined";

  const d5tag = document.getElementById("pcs-gms-d5-tag");
  if (d5tag) d5tag.textContent = d5Label(mapping) ?? "D5: not defined";
}

// ── Structure view (placeholder for research graph) ───────────────────────────

function renderStructureView(profile) {
  const panel = document.getElementById("pcs-gms-structure-panel");
  if (!panel) return;
  const info = panel.querySelector(".pcs-gms-struct-info");
  if (info) {
    info.innerHTML = `
      <p class="pcs-gms-struct-note">STRUCTURE VIEW — 2D Research Graph</p>
      <p class="pcs-gms-struct-note">Artifact: <strong>${escHtml(profile.label)}</strong></p>
      <p class="pcs-gms-struct-note">Geometry: ${profile.geometry.dimensionality}D — ${profile.objects.length} mathematical object(s)</p>
      <p class="pcs-gms-struct-note pcs-gms-struct-pending">Graph renderer: NOT YET IMPLEMENTED — use MATHEMATICAL view.</p>
    `;
  }
}

// ── Info panel ────────────────────────────────────────────────────────────────

function updateInfoPanel(profile) {
  setTextById("pcs-gms-artifact-label", profile.label);
  setTextById("pcs-gms-artifact-dim", `${profile.geometry.dimensionality}D`);
  setTextById("pcs-gms-artifact-spaces",
    profile.geometry.spaces.map((s) => s.label).join("; ") || "—");
  setTextById("pcs-gms-artifact-objects",
    profile.objects.map((o) => o.label).join("; ") || "—");
  // Surface each object's evidenceRef so evidence chain is accessible from the panel
  const evidenceLines = profile.objects
    .filter((o) => o.evidenceRef)
    .map((o) => `${o.label}: ${o.evidenceRef}`)
    .join("\n");
  const evidenceEl = document.getElementById("pcs-gms-evidence-refs");
  if (evidenceEl) evidenceEl.title = evidenceLines;
}

function updateMathStatusBar(profile, insufficient) {
  const bar = document.getElementById("pcs-gms-math-status");
  if (!bar) return;
  if (insufficient) {
    bar.textContent = insufficient;
    bar.dataset.status = "insufficient";
  } else {
    bar.textContent = `${renderModeLabel(profile)} — ${profile.label}`;
    bar.dataset.status = "ok";
  }
}

function showMathError(msg) {
  const bar = document.getElementById("pcs-gms-math-status");
  if (bar) { bar.textContent = `RENDERER ERROR: ${msg}`; bar.dataset.status = "error"; }
}

// ── Window mode (PIN / MAXIMIZE / POPOUT / RESTORE) ──────────────────────────

function handleAction(action) {
  if (action === "pin")      setMode(MODE.PINNED);
  else if (action === "maximize") setMode(MODE.MAXIMIZED);
  else if (action === "restore")  setMode(MODE.NORMAL);
  else if (action === "popout")   openPopout();
  else if (action === "reset-camera" && renderer3D)  renderer3D.resetView();
  else if (action === "fit-camera" && renderer3D)     renderer3D.fitView();
}

function setMode(nextMode) {
  if (!shell || !(nextMode in MODE)) return;
  shellMode = nextMode;
  shell.dataset.gmsMode = nextMode;

  if (nextMode === MODE.MAXIMIZED) {
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    escHandler = (e) => { if (e.key === "Escape") setMode(MODE.NORMAL); };
    document.addEventListener("keydown", escHandler);
  } else {
    document.body.style.overflow = previousBodyOverflow;
    if (escHandler) { document.removeEventListener("keydown", escHandler); escHandler = null; }
  }

  updateModeButtons();
  syncCanvasSize();
}

function updateModeButtons() {
  document.querySelectorAll("[data-gms-action]").forEach((btn) => {
    const action = btn.dataset.gmsAction;
    btn.hidden = (action === "pin"      && shellMode !== MODE.NORMAL)
              || (action === "restore"  && shellMode === MODE.NORMAL)
              || (action === "maximize" && shellMode === MODE.MAXIMIZED);
    if (action === "pin") btn.setAttribute("aria-pressed", String(shellMode === MODE.PINNED));
    if (action === "maximize") btn.setAttribute("aria-pressed", String(shellMode === MODE.MAXIMIZED));
  });
}

function openPopout() {
  if (popoutWindow && !popoutWindow.closed) { popoutWindow.focus(); return; }
  const profile = BUILT_IN_PROFILES[activeProfileId];
  if (!profile) return;
  const w = window.open("", "pcs-gms-popout",
    "width=760,height=560,menubar=no,toolbar=no,location=no,status=no");
  if (!w) return;
  popoutWindow = w;
  w.document.write(`<!doctype html><html><head><title>${escHtml(profile.label)} — Mathematical View</title>
  <style>body{margin:0;background:#030712;color:#fff;font-family:monospace;}
  canvas{width:100%;height:100%;display:block;}
  .info{position:fixed;top:8px;left:8px;font-size:9px;color:rgba(255,255,255,0.4);pointer-events:none;}</style>
  </head><body>
  <canvas id="popout-canvas" width="760" height="520"></canvas>
  <div class="info">POPOUT — ${escHtml(profile.label)} — MATHEMATICAL VIEW<br>Drag to orbit · Scroll to zoom</div>
  </body></html>`);
  w.document.close();
  w.addEventListener("load", () => {
    const c = w.document.getElementById("popout-canvas");
    if (!c) return;
    try {
      const r = createRenderer(c, profile);
      w.addEventListener("unload", () => { r.destroy(); popoutWindow = null; });
    } catch {}
  });
}

// ── Cleanup ───────────────────────────────────────────────────────────────────

function destroyRenderer() {
  if (renderer3D) { renderer3D.destroy(); renderer3D = null; }
}

function destroyNdControllers() {
  if (d4UIDispose)      { d4UIDispose(); d4UIDispose = null; }
  if (d5UIDispose)      { d5UIDispose(); d5UIDispose = null; }
  if (dimMappingDispose){ dimMappingDispose(); dimMappingDispose = null; }
  if (d4Controller)     { d4Controller.destroy(); d4Controller = null; }
  if (d5Controller)     { d5Controller.destroy(); d5Controller = null; }
}

// ── Canvas resize ─────────────────────────────────────────────────────────────

function syncCanvasSize() {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;
  const dpr = window.devicePixelRatio || 1;
  const w = Math.round(rect.width * dpr);
  const h = Math.round(rect.height * dpr);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function setTextById(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text ?? "—";
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ── Public API ────────────────────────────────────────────────────────────────

window.PCSGenericModelSpace = Object.freeze({
  loadProfile,
  switchView,
  setMode,
});
