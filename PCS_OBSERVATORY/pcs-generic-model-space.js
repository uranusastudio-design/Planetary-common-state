/**
 * pcs-generic-model-space.js — Generic Model Space
 *
 * Panel hosting three view modes for loaded research artifacts:
 *
 *   STRUCTURE    — 2D research graph (nodes/edges/concepts)
 *   MATHEMATICAL — true nD mathematical renderer (3D/4D/5D)
 *   PHENOMENON   — Phenomenon Profile V2 inspector (Stage 3)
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
 *   - Phenomenon profiles are evidence-backed; UNKNOWN is never fabricated.
 */

import {
  BUILT_IN_PROFILES,
  DimensionMapping,
  canRender3D,
  canRender4D,
  canRender5D,
  insufficientDataSummary,
} from "./pcs-math-profile.js";
import {
  BUILT_IN_PHENOMENON_PROFILES,
  PHENOMENON_FAMILY,
  SOURCE_STATUS,
  buildPhenomenonProfilesV2,
  insufficientPhenomenonSummary,
} from "./pcs-phenomenon-profile.js";
import {
  BUILT_IN_BEHAVIOR_PROFILES,
  BEHAVIOR_FAMILY,
  buildDynamicBehaviorProfilesV1,
  insufficientBehaviorSummary,
} from "./pcs-dynamic-behavior-profile.js";
import { createRenderer } from "./pcs-math-renderer-3d.js";
import { createPrimitiveScene } from "./pcs-primitive-scene.js?v=ordered-curve-v1";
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
import { createIntegratedModelView } from "./pcs-integrated-visual-model-view.js";
import { createBehaviorMapView } from "./pcs-dynamic-behavior-map-view.js";
import { createPhenomenonSignatureView } from "./pcs-phenomenon-signature-view.js";
import { createFindInPcsView } from "./pcs-find-in-pcs-view.js";
import { createObservationMatchingView } from "./pcs-observation-matching-view.js";
import { createStructuralScientificFiguresView } from "./pcs-structural-scientific-figures-view.js";

// ── View mode constants ───────────────────────────────────────────────────────

const VIEW = Object.freeze({ STRUCTURE: "STRUCTURE", MATHEMATICAL: "MATHEMATICAL", PHENOMENON: "PHENOMENON", BEHAVIOR: "BEHAVIOR", INTEGRATED: "INTEGRATED", SIGNATURE: "SIGNATURE", FIND: "FIND", MATCHING: "MATCHING" });
const MODE = Object.freeze({ NORMAL: "normal", PINNED: "pinned", MAXIMIZED: "maximized" });

// ── Module state ─────────────────────────────────────────────────────────────

let shell = null;
let canvas = null;
let activeView = VIEW.MATHEMATICAL;
let shellMode = MODE.NORMAL;
let activeProfileId = null;
let activePhenomenonProfiles = null;
let activePhenomenonIdx = 0;
let activeBehaviorProfiles = null;
let activeBehaviorIdx = 0;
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
let restoreShellMode = MODE.NORMAL;
let scientificStateHandler = null;
let integratedView = null;
let behaviorMapView = null;
let signatureView = null;
let findView = null;
let matchingView = null;
let structuralFiguresView = null;
let primitiveSceneView = null;
let primitivesOpenedFor = null;
let activeProductionBehaviorId = null;

// ── Synchronized production-artifact state (Secondary consumes Primary) ────────
// Secondary renders the SAME authoritative production artifact as Primary. It
// never re-parses or re-analyzes; it forwards the persisted production `graph`.
const SYNC_CHANNEL = "pcs-generic-model-space-v1";
const IS_SECONDARY_POPOUT = new URLSearchParams(window.location.search).get("workspace") === "secondary-model-space";
let productionState = null;    // last shared scientific state from Primary
let productionMode = false;    // true when an uploaded production artifact is active
let syncChannel = null;
const SecondaryWorkspace = (typeof window !== "undefined" && window.PCSGenericModelWorkspace) || null;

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
    artifactSel.addEventListener("change", () => productionMode
      ? syncChannel?.postMessage({ type: "SELECT_ARTIFACT", source: "secondary-model-space", artifactId: artifactSel.value })
      : loadProfile(artifactSel.value));
    populateArtifactSelector(artifactSel);
  }

  // Resize observer for canvas
  if (window.ResizeObserver) {
    resizeObserver = new ResizeObserver(() => syncCanvasSize());
    resizeObserver.observe(shell);
  }

  // Subscribe to the authoritative production scientific state (same page).
  scientificStateHandler = (e) => applyProductionState(e.detail);
  window.addEventListener("pcs:scientific-state", scientificStateHandler);

  // Cross-window sync (pop-out) reuses the existing workspace channel.
  if (typeof BroadcastChannel === "function") {
    syncChannel = new BroadcastChannel(SYNC_CHANNEL);
    syncChannel.addEventListener("message", (event) => {
      const msg = event.data || {};
      if (msg.type === "SCIENTIFIC_STATE") applyProductionState(msg.payload);
    });
    if (IS_SECONDARY_POPOUT) syncChannel.postMessage({ type: "REQUEST_SCIENTIFIC_STATE", source: "secondary-popout" });
  }

  // If Primary already published an artifact before this module initialized,
  // adopt it immediately; otherwise fall back to the DEMO built-ins.
  if (window.PCSActiveArtifact && window.PCSActiveArtifact.hasProductionArtifact) {
    applyProductionState(window.PCSActiveArtifact);
  } else {
    const defaultId = Object.keys(BUILT_IN_PROFILES)[0];
    if (defaultId) loadProfile(defaultId);
  }
  configureSecondaryWorkspace();
});

// ── Production-artifact synchronization ───────────────────────────────────────

function applyProductionState(shared) {
  if (productionState?.artifactId !== shared?.artifactId) activeProductionBehaviorId = null;
  productionState = shared || null;
  const wasProduction = productionMode;
  productionMode = Boolean(shared && shared.hasProductionArtifact && shared.artifactId);

  if (productionMode) {
    // Tear down any demo renderer/controllers so they never remain authoritative.
    destroyRenderer();
    destroyNdControllers();
    if (!wasProduction) activeView = VIEW.INTEGRATED;
    // A source that states primitives opens on the drawing of them — once per
    // artifact, when its analysis first arrives. The state is announced before
    // analysis finishes, so this cannot hang on the first announcement; and
    // after it, the reader's own choice of view stands.
    const statesPrimitives = (shared.graph?.primitiveFigures?.counts?.bound || 0) > 0;
    if (statesPrimitives && primitivesOpenedFor !== shared.artifactId) {
      primitivesOpenedFor = shared.artifactId;
      integratedView?.destroy(); integratedView = null;
      activeView = VIEW.MATHEMATICAL;
      document.querySelectorAll("[data-gms-view]").forEach((btn) => btn.setAttribute("aria-pressed", String(btn.dataset.gmsView === activeView)));
    }
    reflectProductionArtifact(shared);
    renderCurrentView(null);
  } else if (wasProduction) {
    // Production artifact cleared — return to explicit DEMO fixtures.
    const defaultId = Object.keys(BUILT_IN_PROFILES)[0];
    if (defaultId) loadProfile(defaultId);
  }
}

function reflectProductionArtifact(shared) {
  const sel = document.getElementById("pcs-gms-artifact-select");
  if (sel) {
    const label = shared.artifact?.title || shared.artifactId;
    sel.replaceChildren();
    const available = shared.availableArtifacts?.length ? shared.availableArtifacts : [{ id: shared.artifactId, title: label }];
    available.forEach((entry) => { const opt = document.createElement("option"); opt.value = entry.id; opt.textContent = entry.title; sel.append(opt); });
    sel.value = shared.artifactId;
  }
  const graph = shared.graph;
  setTextById("pcs-gms-artifact-label", shared.artifact?.title || shared.artifactId || "—");
  setTextById("pcs-gms-artifact-dim", graph?.mathematicalRepresentation?.dimensionality?.value || "—");
  setTextById("pcs-gms-artifact-spaces", (graph?.mathematicalRepresentation?.spaces || []).map((s) => s.value).join("; ") || "—");
  setTextById("pcs-gms-artifact-objects", `${graph?.nodes?.length || 0} node(s) · ${graph?.edges?.length || 0} relation(s)`);
}

// Cleanup on page hide
window.addEventListener("pagehide", () => { destroyRenderer(); integratedView?.destroy(); integratedView=null; behaviorMapView?.destroy(); behaviorMapView=null; signatureView?.destroy(); signatureView=null; findView?.destroy(); findView=null; resizeObserver?.disconnect(); syncChannel?.close(); if (scientificStateHandler) window.removeEventListener("pcs:scientific-state", scientificStateHandler); }, { once: true });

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
  activePhenomenonIdx = 0;
  activeBehaviorIdx = 0;

  // Load phenomenon profiles: prefer built-in, fallback to detection
  activePhenomenonProfiles = BUILT_IN_PHENOMENON_PROFILES[profileId]
    || buildPhenomenonProfilesV2({ id: profileId, title: profile.label, text: profile.label });

  // Stage 4: derive dynamic behavior from the SAME S3 phenomenon identity.
  // Prefer curated built-ins; otherwise consume the S3 profiles just built
  // (never a parallel re-parse of the paper).
  activeBehaviorProfiles = BUILT_IN_BEHAVIOR_PROFILES[profileId]
    || buildDynamicBehaviorProfilesV1({ id: profileId, title: profile.label, text: profile.label }, activePhenomenonProfiles);
  // Phase 3B: built-in profiles are PCS_INTERNAL representations (PATH C), never a source's geometry.
  setTextById("pcs-gms-mode-tag", "PCS_INTERNAL · AUTHOR-BUILT DEMO · NOT ASSERTED BY ANY SOURCE");

  updateInfoPanel(profile);
  renderCurrentView(profile);
}

// ── View switching ────────────────────────────────────────────────────────────

function switchView(view) {
  if (!(view in VIEW)) return;
  if (view !== VIEW.INTEGRATED) { integratedView?.destroy(); integratedView = null; }
  if (view !== VIEW.BEHAVIOR) { behaviorMapView?.destroy(); behaviorMapView = null; }
  if (view !== VIEW.SIGNATURE) { signatureView?.destroy(); signatureView = null; }
  if (view !== VIEW.FIND) { findView?.destroy(); findView = null; }
  if (view !== VIEW.MATCHING) { matchingView?.destroy(); matchingView = null; }
  activeView = view;
  document.querySelectorAll("[data-gms-view]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.gmsView === view));
  });
  const profile = BUILT_IN_PROFILES[activeProfileId];
  if (productionMode || profile) renderCurrentView(profile || null);
}

function renderCurrentView(profile) {
  destroyNdControllers();

  const structPanel = document.getElementById("pcs-gms-structure-panel");
  const mathPanel = document.getElementById("pcs-gms-math-panel");
  const phenPanel = document.getElementById("pcs-gms-phenomenon-panel");
  const behPanel = document.getElementById("pcs-gms-behavior-panel");
  const integratedPanel = document.getElementById("pcs-gms-integrated-panel");
  const signaturePanel = document.getElementById("pcs-gms-signature-panel");
  const findPanel = document.getElementById("pcs-gms-find-panel");
  const matchingPanel = document.getElementById("pcs-gms-matching-panel");

  if (structPanel) structPanel.hidden = activeView !== VIEW.STRUCTURE;
  if (mathPanel) mathPanel.hidden = activeView !== VIEW.MATHEMATICAL;
  if (phenPanel) phenPanel.hidden = activeView !== VIEW.PHENOMENON;
  if (behPanel) behPanel.hidden = activeView !== VIEW.BEHAVIOR;
  if (integratedPanel) integratedPanel.hidden = activeView !== VIEW.INTEGRATED;
  if (signaturePanel) signaturePanel.hidden = activeView !== VIEW.SIGNATURE;
  if (findPanel) findPanel.hidden = activeView !== VIEW.FIND;
  if (matchingPanel) matchingPanel.hidden = activeView !== VIEW.MATCHING;

  if (productionMode) {
    renderProductionView();
  } else if (activeView === VIEW.MATHEMATICAL) {
    renderMathView(profile);
  } else if (activeView === VIEW.STRUCTURE) {
    renderStructureView(profile);
  } else if (activeView === VIEW.PHENOMENON) {
    renderPhenomenonView();
  } else if (activeView === VIEW.BEHAVIOR) {
    renderBehaviorView();
  } else if (activeView === VIEW.INTEGRATED) {
    renderProductionUnavailable(VIEW.INTEGRATED, "INTEGRATED MODEL REQUIRES A PRODUCTION ARTIFACT");
  } else if (activeView === VIEW.SIGNATURE) {
    renderProductionUnavailable(VIEW.SIGNATURE, "PHENOMENON SIGNATURE REQUIRES A PRODUCTION ARTIFACT");
  } else if (activeView === VIEW.FIND) {
    renderProductionUnavailable(VIEW.FIND, "FIND IN PCS REQUIRES A PRODUCTION S7 SIGNATURE");
  } else if (activeView === VIEW.MATCHING) {
    renderProductionUnavailable(VIEW.MATCHING, "OBSERVATION MATCHING REQUIRES A PRODUCTION S8 RESULT");
  }
}

function renderProductionView() {
  destroyRenderer();
  setCameraControlsAvailable(false);
  const graph = productionState?.graph;
  const availability = SecondaryWorkspace?.secondaryViewAvailability(activeView, graph) || { available: false, reason: "PRODUCTION VIEW UNAVAILABLE" };
  const controls = document.getElementById("pcs-gms-nd-controls");
  if (controls) { controls.replaceChildren(); const note = document.createElement("p"); note.className = "pcs-gms-nd-note"; note.textContent = "PRODUCTION ANALYSIS · SHARED SCIENTIFIC STATE · LOCAL VIEW"; controls.append(note); }
  setTextById("pcs-gms-mode-tag", "PRODUCTION · SYNCHRONIZED"); setTextById("pcs-gms-d4-tag", "D4: source-defined only"); setTextById("pcs-gms-d5-tag", "D5: source-defined only");
  if (!availability.available) { renderProductionUnavailable(activeView, availability.reason); return; }
  if (activeView === VIEW.STRUCTURE) renderProductionStructure(graph);
  else if (activeView === VIEW.MATHEMATICAL) renderProductionMathematical(graph);
  else if (activeView === VIEW.PHENOMENON) renderProductionPhenomena(graph.phenomena, graph.evidence);
  else if (activeView === VIEW.BEHAVIOR) renderProductionBehaviors(graph.behaviors, graph.evidence);
  else if (activeView === VIEW.INTEGRATED) renderProductionIntegrated(graph);
  else if (activeView === VIEW.SIGNATURE) renderProductionSignature(graph);
  else if (activeView === VIEW.FIND) renderProductionFind(graph);
  else if (activeView === VIEW.MATCHING) renderProductionMatching(graph);
}

function productionPanel(view) { return document.getElementById(view === VIEW.MATHEMATICAL ? "pcs-gms-math-panel" : view === VIEW.STRUCTURE ? "pcs-gms-structure-panel" : view === VIEW.PHENOMENON ? "pcs-gms-phenomenon-panel" : view === VIEW.BEHAVIOR ? "pcs-gms-behavior-panel" : view === VIEW.SIGNATURE ? "pcs-gms-signature-panel" : view === VIEW.FIND ? "pcs-gms-find-panel" : view === VIEW.MATCHING ? "pcs-gms-matching-panel" : "pcs-gms-integrated-panel"); }
function renderProductionUnavailable(view, reason) {
  const panel = productionPanel(view); if (!panel) return;
  if (view === VIEW.MATHEMATICAL) { panel.classList.remove("is-production-math", "has-primitive-stage"); panel.querySelector(".pcs-gms-production-math")?.remove(); setTextById("pcs-gms-math-status", `${view} UNAVAILABLE FOR THIS PRODUCTION ARTIFACT · ${reason}`); canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height); }
  else panel.innerHTML = `<div class="pcs-gms-production-unavailable"><strong>${escHtml(view)} UNAVAILABLE FOR THIS PRODUCTION ARTIFACT</strong><p>${escHtml(reason)}</p><span>NO DEMO FALLBACK · NO SECOND ANALYSIS</span></div>`;
}
function renderProductionStructure(graph) {
  const info = document.querySelector("#pcs-gms-structure-panel .pcs-gms-struct-info"); if (!info) return; info.replaceChildren();
  const heading = document.createElement("p"); heading.className = "pcs-gms-struct-note"; heading.textContent = `STRUCTURE VIEW · ${graph.nodes.length} RESEARCH ELEMENTS · ${graph.edges.length} RELATIONS`; info.append(heading);
  const list = document.createElement("div"); list.className = "pcs-gms-production-node-list";
  graph.nodes.slice(0, 80).forEach((node) => { const button=document.createElement("button");button.type="button";button.className="pcs-gms-production-node";button.dataset.selected=String(node.id===productionState?.selectedNodeId);button.textContent=`${node.type || "ELEMENT"} · ${node.label}`;button.addEventListener("click",()=>syncChannel?.postMessage({type:"SELECT_NODE",source:"secondary-model-space",nodeId:node.id}));list.append(button); }); info.append(list);
}
function profileValue(value) { return value == null ? "UNKNOWN" : Array.isArray(value) ? value.map(profileValue).join(" · ") : typeof value === "object" ? (value.value ?? value.label ?? value.type ?? value.name ?? value.symbol ?? value.renderer ?? value.description ?? "UNKNOWN") : String(value); }
function renderDefinitionList(panel, rows) { panel.replaceChildren(); const dl=document.createElement("dl");dl.className="pcs-gms-production-profile";rows.forEach(([key,value])=>{const wrap=document.createElement("div"),dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=key;dd.textContent=profileValue(value);wrap.append(dt,dd);dl.append(wrap);});panel.append(dl); }
function renderProductionMathematical(graph) {
  const panel=productionPanel(VIEW.MATHEMATICAL);if(!panel)return;
  panel.classList.add("is-production-math");
  const profile=graph.mathematicalRepresentation, rendererProfile=graph.mathematicalRendererProfile;
  canvas?.getContext("2d")?.clearRect(0,0,canvas.width,canvas.height);
  let inspector=panel.querySelector(".pcs-gms-production-math");if(!inspector){inspector=document.createElement("div");inspector.className="pcs-gms-production-math";panel.prepend(inspector);}
  renderDefinitionList(inspector,[["PRIMARY",profile.primary_representation],["OBJECTS",profile.mathematical_objects],["SPACES",profile.spaces],["DIMENSIONALITY",profile.dimensionality],["DYNAMICS",profile.dynamics],["CANDIDATES",profile.representation_candidates],["ROUTING",graph.rendererCapabilities?.records?.filter((entry)=>entry.family==="MATHEMATICAL"&&!String(entry.renderer).startsWith("PRIMITIVE_"))||[]],["SOURCE PRIMITIVES",graph.primitiveFigures?.figures?.length?`${graph.primitiveFigures.counts.bound} DRAWN · ${graph.primitiveFigures.counts.unbound} NOT DRAWN`:"NONE STATED"],["ADMISSION",admissionSummary(graph)]]);
  structuralFiguresView?.destroy();structuralFiguresView=null;
  let structuralHost=panel.querySelector(".pcs-s5-structural-host");
  // Primitives the source states with their parameters take the stage: they
  // are the most specific geometry the source gives, and the profile
  // renderer would otherwise draw a generic shape for the bare word.
  primitiveSceneView?.destroy();primitiveSceneView=null;
  panel.querySelectorAll(".pcs-primitive-scene-host").forEach((el)=>el.remove());
  panel.classList.remove("has-primitive-stage");
  const primitives=graph.primitiveFigures;
  if(primitives?.figures?.length){
    const drawn=(primitives.counts?.bound||0)>0;
    const primitiveHost=document.createElement("div");
    primitiveHost.className=`pcs-primitive-scene-host${drawn?" is-stage":""}`;
    if(drawn)panel.append(primitiveHost);else inspector.append(primitiveHost);
    primitiveSceneView=createPrimitiveScene(primitiveHost,primitives,{cardsHost:drawn?inspector:null});
    panel.classList.toggle("has-primitive-stage",drawn);
    if(drawn){
      structuralHost?.remove();canvas.hidden=true;
      setCameraControlsAvailable(true);
      setTextById("pcs-gms-math-status",`SOURCE PRIMITIVES · ${primitives.counts.bound} DRAWN FROM SOURCE PARAMETERS · ${primitives.counts.unbound} NOT DRAWN`);
      return;
    }
  }
  const s5Figures=graph.s5ScientificFigures||graph.structuralScientificFigures||[];
  if(s5Figures.length){
    if(!structuralHost){structuralHost=document.createElement("div");structuralHost.className="pcs-s5-structural-host";panel.append(structuralHost);}
    canvas.hidden=true;
    structuralFiguresView=createStructuralScientificFiguresView(structuralHost,s5Figures,{onSelectEvidence:(entry)=>syncChannel?.postMessage({type:"SELECT_S5_EVIDENCE",source:"secondary-model-space",artifactId:graph.artifact.id,evidenceIds:[entry.id]})});
    const structuralCount=(graph.structuralScientificFigures||[]).length,dataCount=(graph.dataScientificFigures||[]).length;
    setTextById("pcs-gms-math-status",`S5 · STRUCTURAL_RENDER ${structuralCount} · DATA_RENDER ${dataCount} · SOURCE-SUPPORTED ONLY`);
  } else if (rendererProfile && canRender3D(rendererProfile) && rendererProfile.admission?.status==="ADMITTED") {
    // Phase 3B: the profile renderer draws only a profile the admission boundary admitted. A refused
    // canonical object (e.g. S^3) was removed from the profile before it got here: no fallthrough.
    structuralHost?.remove();canvas.hidden=false;
    syncCanvasSize();
    renderer3D=createRenderer(canvas,rendererProfile,{palette:window.PCSVisualizationPalette?.load("mathematical")||{}});
    setCameraControlsAvailable(true);
    const mapping=new DimensionMapping(rendererProfile);buildNdControls(rendererProfile,mapping);
    setTextById("pcs-gms-math-status","PRODUCTION MATHEMATICAL PROFILE · RENDERER ADAPTER ACTIVE");
  } else {
    structuralHost?.remove();canvas.hidden=false;
    setTextById("pcs-gms-math-status",rendererProfile?.insufficientDataMessage||`PRODUCTION MATHEMATICAL PROFILE · NOTHING ADMITTED FOR DRAWING${deniedReasons(graph)}`);
  }
}
/** The admission result as factual text: what was admitted, what was not, and why (never "ERROR"). */
function admissionSummary(graph){
  const a=graph.representationAdmission;if(!a)return "NO ADMISSION RECORD (graph built before Phase 3B)";
  const denied=a.entries.filter((e)=>e.admission==="DENIED"&&["P01-SOURCE-PRIMITIVE","P03-CANONICAL-PROFILE-3D"].includes(e.producer_id));
  return `${a.counts.admitted} ADMITTED · ${a.counts.denied} NOT ADMITTED${denied.length?` · ${denied.map((e)=>`${(e.object?.terms||[e.object?.type||e.candidate_id]).join("/")}: ${e.reason}`).join(" · ")}`:""}`;
}
function deniedReasons(graph){
  const d=(graph.representationAdmission?.entries||[]).filter((e)=>e.admission==="DENIED"&&e.producer_id==="P03-CANONICAL-PROFILE-3D");
  return d.length?` · ${d.map((e)=>`${e.object?.type}: ${e.reason}`).join(" · ")}`:"";
}
function evidenceText(ids,evidence){return(ids||[]).map(id=>(evidence||[]).find(e=>e.id===id)?.originalText||id);}
function renderProductionPhenomena(phenomena,evidence) { const panel=productionPanel(VIEW.PHENOMENON);if(!panel)return;renderDefinitionList(panel,(phenomena||[]).flatMap((p,i)=>[[`PHENOMENON ${i+1}`,p.label||p.phenomenon_id],["FAMILY",p.phenomenon_family],["TYPE",p.phenomenon_type],["CARRIER",p.carrier_type],["SPATIAL DOMAIN",p.spatial_domain],["QUANTITIES",p.quantities],["OBSERVABLE VARIABLES",p.observable_variables],["RENDERER REQUIREMENTS",p.renderer_requirements],["SOURCE STATUS",p.source_status],["EVIDENCE",evidenceText(p.evidenceIds,evidence)]])); }
function renderProductionBehaviors(behaviors,evidence) {
  const panel=productionPanel(VIEW.BEHAVIOR);if(!panel)return;
  behaviorMapView?.destroy();behaviorMapView=null;panel.replaceChildren();
  const profiles=(behaviors||[]).filter((b)=>!(b.behavior_family?.value==="UNKNOWN"&&b.status==="UNAVAILABLE"));
  if(!profiles.length){renderBehaviorUnavailable(panel,"DYNAMIC BEHAVIOR UNAVAILABLE — NO SOURCE SIGNAL");return;}
  const workspace=document.createElement("div");workspace.className="pcs-beh-workspace";
  const map=document.createElement("div");map.className="pcs-beh-workspace-map";
  const inspector=document.createElement("aside");inspector.className="pcs-beh-workspace-inspector";inspector.setAttribute("aria-label","Evidence-backed behavior inspector");workspace.append(map,inspector);panel.append(workspace);
  const show=(behavior)=>{activeProductionBehaviorId=behavior.behavior_id;inspector.replaceChildren();renderBehaviorInspector(inspector,behavior,evidence);};
  const select=(behavior)=>{show(behavior);syncChannel?.postMessage({type:"SELECT_S4_BEHAVIOR",source:"secondary-model-space",artifactId:productionState.graph.artifact.id,behaviorId:behavior.behavior_id,behaviorFamily:behavior.behavior_family?.value,nodeIds:behavior.source_structure_node_ids||[],phenomenonId:behavior.source_phenomenon_id,evidenceIds:behavior.evidenceIds||[],confidenceStatus:behavior.confidence_status,sourceStatus:behavior.source_status?.value});};
  const selected=profiles.find((behavior)=>behavior.behavior_id===activeProductionBehaviorId)||profiles[0];
  behaviorMapView=createBehaviorMapView(map,profiles,{selectedBehaviorId:selected.behavior_id,onSelectBehavior:select});show(selected);
}
function renderProductionIntegrated(graph) {
  const panel=productionPanel(VIEW.INTEGRATED);if(!panel)return;
  integratedView?.destroy();integratedView=null;
  integratedView=createIntegratedModelView(panel,graph.integratedVisualModel,{selectedNodeId:productionState?.selectedNodeId,onSelectComponent:(component)=>syncChannel?.postMessage({type:"SELECT_S6_COMPONENT",source:"secondary-model-space",artifactId:graph.artifact.id,componentId:component.component_id,componentLabel:component.label,componentType:component.component_type||component.type,nodeIds:component.source_structure_node_ids,evidenceIds:component.evidence_ids,visualSource:component.visual_source,rendererFamily:component.renderer_family,representationStatus:component.representation_status,confidenceStatus:component.confidence_status})});
  setTextById("pcs-gms-mode-tag",`S6 · ${graph.integratedVisualModel?.representation_mode||"UNAVAILABLE"}`);
}
function renderProductionSignature(graph) {
  const panel=productionPanel(VIEW.SIGNATURE);if(!panel)return;
  signatureView?.destroy();signatureView=null;
  signatureView=createPhenomenonSignatureView(panel,graph.phenomenonSignature,graph.evidence,{onSelectEvidence:(entry)=>syncChannel?.postMessage({type:"SELECT_S7_EVIDENCE",source:"secondary-model-space",artifactId:graph.artifact.id,evidenceIds:[entry.id]})});
  setTextById("pcs-gms-mode-tag",`S7 · ${graph.phenomenonSignature?.status||"UNAVAILABLE"}`);
}
function renderProductionFind(graph) {
  const panel=productionPanel(VIEW.FIND);if(!panel)return;
  findView?.destroy();findView=null;
  findView=createFindInPcsView(panel,graph.findInPcs,{onSelectCandidate:(candidate)=>syncChannel?.postMessage({type:"SELECT_S8_CANDIDATE",source:"secondary-model-space",artifactId:graph.artifact.id,candidateId:candidate.candidate_id,datasetId:candidate.dataset_id,sourceId:candidate.source_id,candidateStatus:candidate.candidate_status}),onOpenMatching:()=>switchView(VIEW.MATCHING)});
  setTextById("pcs-gms-mode-tag",`S8 · ${graph.findInPcs?.status||"SEARCH UNAVAILABLE"}`);
}
function renderProductionMatching(graph) {
  const panel=productionPanel(VIEW.MATCHING);if(!panel)return;
  matchingView?.destroy();matchingView=null;
  matchingView=createObservationMatchingView(panel,graph.observationMatching,{onSelectComparison:(entry)=>syncChannel?.postMessage({type:"SELECT_S9_COMPARISON",source:"secondary-model-space",artifactId:graph.artifact.id,matchingId:graph.observationMatching.matching_id,kind:entry.kind,evidenceIds:entry.modelEvidenceIds,observationProvenance:entry.observationProvenance})});
  setTextById("pcs-gms-mode-tag",`S9 · ${graph.observationMatching?.status||"NOT_APPLICABLE"}`);
}

// ── Mathematical view ─────────────────────────────────────────────────────────

function renderMathView(profile) {
  if (!canvas) return;
  productionPanel(VIEW.MATHEMATICAL)?.classList.remove("is-production-math", "has-primitive-stage");

  destroyRenderer();
  setCameraControlsAvailable(false);
  syncCanvasSize();

  const insufficient = insufficientDataSummary(profile);
  updateMathStatusBar(profile, insufficient);

  if (!insufficient) {
    try {
      renderer3D = createRenderer(canvas, profile, { palette: window.PCSVisualizationPalette?.load("mathematical") || {} });
      setCameraControlsAvailable(true);
    } catch (e) {
      showMathError(e.message);
      return;
    }
  }

  // Build nD controls
  const mapping = new DimensionMapping(profile);
  buildNdControls(profile, mapping);
}

function setCameraControlsAvailable(available) {
  const controls = shell?.querySelector(".pcs-gms-camera-pad");
  if (controls) controls.hidden = !available;
}

function buildNdControls(profile, mapping) {
  const controlZone = document.getElementById("pcs-gms-nd-controls");
  if (!controlZone) return;
  controlZone.replaceChildren();

  const Palette = window.PCSVisualizationPalette;
  if (Palette) {
    const editor = Palette.createEditor("mathematical", { onChange: (value) => renderer3D?.setPalette(value) });
    if (editor) controlZone.append(editor);
  }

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

// ── Phenomenon view (V2 inspector) ───────────────────────────────────────────

function renderPhenomenonView() {
  const panel = document.getElementById("pcs-gms-phenomenon-panel");
  if (!panel) return;
  panel.replaceChildren();

  const profiles = activePhenomenonProfiles;
  const insufficient = insufficientPhenomenonSummary(profiles);
  if (insufficient) {
    renderPhenomenonUnavailable(panel, insufficient);
    return;
  }

  const displayProfiles = profiles.filter(
    (p) => p.phenomenon_family.value !== PHENOMENON_FAMILY.PHENOMENON_UNAVAILABLE
  );
  if (displayProfiles.length === 0) {
    renderPhenomenonUnavailable(panel, "PHENOMENON UNAVAILABLE — NO SOURCE SIGNAL");
    return;
  }

  // Multi-phenomenon tabs when >1 detected
  if (displayProfiles.length > 1) {
    const tabBar = document.createElement("div");
    tabBar.className = "pcs-phen-tabs";
    displayProfiles.forEach((ph, idx) => {
      const btn = document.createElement("button");
      btn.className = "pcs-phen-tab";
      btn.textContent = ph.phenomenon_family.value.replace(/_/g, " ");
      btn.setAttribute("aria-pressed", String(idx === activePhenomenonIdx));
      btn.addEventListener("click", () => {
        activePhenomenonIdx = idx;
        renderPhenomenonView();
      });
      tabBar.append(btn);
    });
    panel.append(tabBar);
  }

  const ph = displayProfiles[Math.min(activePhenomenonIdx, displayProfiles.length - 1)];
  renderPhenomenonInspector(panel, ph);
}

function renderPhenomenonUnavailable(panel, message) {
  const div = document.createElement("div");
  div.className = "pcs-phen-unavailable";
  const code = document.createElement("div");
  code.className = "pcs-phen-unavailable-code";
  code.textContent = "PHENOMENON UNAVAILABLE";
  const reason = document.createElement("div");
  reason.className = "pcs-phen-unavailable-reason";
  reason.textContent = message;
  div.append(code, reason);
  panel.append(div);
}

function renderPhenomenonInspector(panel, ph) {
  const wrap = document.createElement("div");
  wrap.className = "pcs-phen-inspector";

  // Header
  const header = document.createElement("div");
  header.className = "pcs-phen-header";
  const badge = document.createElement("span");
  badge.className = "pcs-phen-family-badge";
  badge.dataset.family = ph.phenomenon_family.value;
  badge.textContent = ph.phenomenon_family.value.replace(/_/g, " ");
  const label = document.createElement("span");
  label.className = "pcs-phen-label";
  label.textContent = ph.label;
  header.append(badge, label);
  wrap.append(header);

  // Core fields
  const fields = [
    ["PHENOMENON",     ph.phenomenon_family.value, ph.phenomenon_family.sourceStatus],
    ["CARRIER",        ph.carrier_type.value,      ph.carrier_type.sourceStatus],
    ["SPATIAL DOMAIN", ph.spatial_domain.value,    ph.spatial_domain.sourceStatus],
    ["TEMPORAL",       ph.temporal_requirement.value, ph.temporal_requirement.sourceStatus],
    ["SOURCE STATUS",  ph.source_status.value,     ph.source_status.sourceStatus],
    ["REPRESENTATION", ph.representation_status.value, ph.representation_status.sourceStatus],
    ...(ph.scale ? [["SCALE", ph.scale.value, ph.scale.sourceStatus]] : []),
    ...(ph.mathematical_basis ? [["MATH BASIS", ph.mathematical_basis, SOURCE_STATUS.UNKNOWN]] : []),
  ];
  const grid = document.createElement("div");
  grid.className = "pcs-phen-fields";
  fields.forEach(([key, val, status]) => {
    const k = document.createElement("div");
    k.className = "pcs-phen-key";
    k.textContent = key;
    const v = document.createElement("div");
    v.className = "pcs-phen-val";
    v.dataset.status = status || SOURCE_STATUS.UNKNOWN;
    v.textContent = val || "UNKNOWN";
    grid.append(k, v);
  });
  wrap.append(grid);

  // Quantities
  if (ph.quantities && ph.quantities.length > 0) {
    const sec = document.createElement("div");
    sec.className = "pcs-phen-section";
    sec.textContent = "QUANTITIES";
    wrap.append(sec);
    const ul = document.createElement("ul");
    ul.className = "pcs-phen-qty-list";
    ph.quantities.forEach((q) => {
      const li = document.createElement("li");
      li.className = "pcs-phen-qty-item";
      const sym = document.createElement("span");
      sym.className = "pcs-phen-qty-sym";
      sym.textContent = q.symbol;
      const meaning = document.createElement("span");
      meaning.className = "pcs-phen-qty-meaning";
      meaning.textContent = q.meaning;
      const unit = document.createElement("span");
      unit.className = "pcs-phen-qty-unit";
      unit.textContent = q.unit ? `[${q.unit}]` : "";
      li.append(sym, meaning, unit);
      if (q.evidenceRef) {
        const ev = document.createElement("span");
        ev.className = "pcs-phen-qty-evidence";
        ev.textContent = q.evidenceRef.slice(0, 40);
        ev.title = q.evidenceRef;
        li.append(ev);
      }
      ul.append(li);
    });
    wrap.append(ul);
  }

  // Observable variables
  if (ph.observable_variables && ph.observable_variables.length > 0) {
    const sec = document.createElement("div");
    sec.className = "pcs-phen-section";
    sec.textContent = "OBSERVABLE VARIABLES (REQUIREMENTS)";
    wrap.append(sec);
    const ul = document.createElement("ul");
    ul.className = "pcs-phen-obs-list";
    ph.observable_variables.forEach((ov) => {
      const li = document.createElement("li");
      li.className = "pcs-phen-obs-item";
      const req = document.createElement("span");
      req.className = "pcs-phen-obs-req";
      req.dataset.required = String(ov.required);
      req.textContent = ov.required ? "REQ" : "OPT";
      const name = document.createElement("span");
      name.className = "pcs-phen-obs-name";
      name.textContent = ov.name;
      const desc = document.createElement("span");
      desc.className = "pcs-phen-obs-desc";
      desc.textContent = ov.description;
      li.append(req, name, desc);
      ul.append(li);
    });
    wrap.append(ul);
  }

  // Renderer requirements
  if (ph.renderer_requirements && ph.renderer_requirements.length > 0) {
    const sec = document.createElement("div");
    sec.className = "pcs-phen-section";
    sec.textContent = "RENDERER REQUIREMENTS (NOT YET IMPLEMENTED)";
    wrap.append(sec);
    ph.renderer_requirements.forEach((rr) => {
      const div = document.createElement("div");
      div.className = "pcs-phen-renderer";
      const name = document.createElement("div");
      name.className = "pcs-phen-renderer-name";
      name.textContent = rr.renderer;
      const inputs = document.createElement("div");
      inputs.className = "pcs-phen-renderer-inputs";
      inputs.textContent = `REQ: ${rr.requiredInputs.join(", ") || "—"}  OPT: ${rr.optionalInputs.join(", ") || "—"}`;
      div.append(name, inputs);
      wrap.append(div);
    });
  }

  // Evidence
  if (ph.evidence_refs && ph.evidence_refs.length > 0) {
    const sec = document.createElement("div");
    sec.className = "pcs-phen-section";
    sec.textContent = "EVIDENCE";
    wrap.append(sec);
    const ul = document.createElement("ul");
    ul.className = "pcs-phen-evidence-list";
    ph.evidence_refs.forEach((ref) => {
      const li = document.createElement("li");
      li.className = "pcs-phen-evidence-item";
      li.textContent = ref;
      li.title = ref;
      ul.append(li);
    });
    wrap.append(ul);
  }

  // Confidence footer
  const conf = document.createElement("div");
  conf.className = "pcs-phen-confidence";
  conf.textContent = ph.confidence_status;
  wrap.append(conf);

  panel.append(wrap);
}

// ── Behavior view (Stage 4 semantic inspector) ───────────────────────────────
//
// Read-only. No animation canvas, no decorative motion — S4 describes behavior;
// S5/S6 decide how it is drawn.

function renderBehaviorView() {
  const panel = document.getElementById("pcs-gms-behavior-panel");
  if (!panel) return;
  panel.replaceChildren();

  const profiles = activeBehaviorProfiles;
  const insufficient = insufficientBehaviorSummary(profiles);
  if (insufficient) {
    renderBehaviorUnavailable(panel, insufficient);
    return;
  }

  const displayProfiles = profiles.filter(
    (b) => !(b.behavior_family.value === BEHAVIOR_FAMILY.UNKNOWN && b.status === "UNAVAILABLE")
  );
  if (displayProfiles.length === 0) {
    renderBehaviorUnavailable(panel, "DYNAMIC BEHAVIOR UNAVAILABLE — NO SOURCE SIGNAL");
    return;
  }

  if (displayProfiles.length > 1) {
    const tabBar = document.createElement("div");
    tabBar.className = "pcs-beh-tabs";
    displayProfiles.forEach((b, idx) => {
      const btn = document.createElement("button");
      btn.className = "pcs-beh-tab";
      btn.textContent = b.behavior_family.value.replace(/_/g, " ");
      btn.setAttribute("aria-pressed", String(idx === activeBehaviorIdx));
      btn.addEventListener("click", () => { activeBehaviorIdx = idx; renderBehaviorView(); });
      tabBar.append(btn);
    });
    panel.append(tabBar);
  }

  const b = displayProfiles[Math.min(activeBehaviorIdx, displayProfiles.length - 1)];
  renderBehaviorInspector(panel, b);
}

function renderBehaviorUnavailable(panel, message) {
  const div = document.createElement("div");
  div.className = "pcs-beh-unavailable";
  const code = document.createElement("div");
  code.className = "pcs-beh-unavailable-code";
  code.textContent = "DYNAMIC BEHAVIOR UNAVAILABLE";
  const reason = document.createElement("div");
  reason.className = "pcs-beh-unavailable-reason";
  reason.textContent = message;
  div.append(code, reason);
  panel.append(div);
}

function behSection(wrap, title) {
  const sec = document.createElement("div");
  sec.className = "pcs-beh-section";
  sec.textContent = title;
  wrap.append(sec);
}

function renderBehaviorInspector(panel, b, productionEvidence = null) {
  const wrap = document.createElement("div");
  wrap.className = "pcs-beh-inspector";

  // Header
  const header = document.createElement("div");
  header.className = "pcs-beh-header";
  const badge = document.createElement("span");
  badge.className = "pcs-beh-family-badge";
  badge.textContent = b.behavior_family.value.replace(/_/g, " ");
  const label = document.createElement("span");
  label.className = "pcs-beh-label";
  label.textContent = b.behavior_type ? b.behavior_type.value : b.status;
  header.append(badge, label);
  wrap.append(header);

  // Core fields
  const status = b.source_status.value;
  const fields = [
    ["BEHAVIOR",       b.behavior_family.value],
    ["DYNAMIC DOMAIN", b.dynamic_domain.value],
    ["TEMPORAL MODE",  b.temporal_mode.join(", ") || "UNKNOWN"],
    ["DIRECTION",      b.directionality.value],
    ...(b.trajectory_kind ? [["TRAJECTORY KIND", b.trajectory_kind]] : []),
    ...(b.rotation_kind ? [["ROTATION KIND", b.rotation_kind]] : []),
    ...(b.periodicity ? [["PERIODICITY", b.periodicity.value]] : []),
    ...(b.convergence_target ? [["CONVERGENCE", b.convergence_target]] : []),
    ["SOURCE STATUS",  status],
  ];
  const grid = document.createElement("div");
  grid.className = "pcs-beh-fields";
  fields.forEach(([key, val]) => {
    const k = document.createElement("div");
    k.className = "pcs-beh-key";
    k.textContent = key;
    const v = document.createElement("div");
    v.className = "pcs-beh-val";
    v.dataset.status = status;
    v.textContent = val || "UNKNOWN";
    grid.append(k, v);
  });
  wrap.append(grid);

  // State change
  if (b.state_transition && (b.state_transition.from_state || b.state_transition.trigger)) {
    behSection(wrap, "STATE CHANGE");
    const div = document.createElement("div");
    div.className = "pcs-beh-chain";
    const st = b.state_transition;
    div.textContent = st.from_state
      ? `${st.from_state} → ${st.to_state || "?"}${st.reversibility !== "UNKNOWN" ? ` (${st.reversibility})` : ""}`
      : `trigger: ${st.trigger}${st.condition ? ` — ${st.condition}` : ""}`;
    wrap.append(div);
  }

  // Behavior chain
  if (b.behavior_chain && b.behavior_chain.length > 0) {
    behSection(wrap, "BEHAVIOR CHAIN");
    const div = document.createElement("div");
    div.className = "pcs-beh-chain";
    div.textContent = b.behavior_chain.join("  →  ");
    wrap.append(div);
  }

  // Driver / response
  if (b.driver) {
    behSection(wrap, "DRIVER / RESPONSE");
    const div = document.createElement("div");
    div.className = "pcs-beh-chain";
    div.textContent = `${b.driver.driver} → ${b.driver.response}  [${b.driver.relation}]`;
    wrap.append(div);
  }

  // Observable requirements
  if (b.observable_requirements && b.observable_requirements.length > 0) {
    behSection(wrap, "OBSERVABLE REQUIREMENTS");
    const ul = document.createElement("ul");
    ul.className = "pcs-beh-list";
    b.observable_requirements.forEach((o) => {
      const li = document.createElement("li");
      li.className = "pcs-beh-item";
      const req = document.createElement("span");
      req.className = "pcs-beh-tag pcs-beh-obs-req";
      req.dataset.required = String(o.required);
      req.textContent = o.required ? "REQ" : "OPT";
      const name = document.createElement("span");
      name.textContent = `${o.name} — ${o.description}`;
      li.append(req, name);
      ul.append(li);
    });
    wrap.append(ul);
  }

  // Motion requirements (requirements only — not implemented)
  if (b.renderer_motion_requirements && b.renderer_motion_requirements.length > 0) {
    behSection(wrap, "MOTION REQUIREMENTS (NOT YET IMPLEMENTED)");
    const ul = document.createElement("ul");
    ul.className = "pcs-beh-list";
    b.renderer_motion_requirements.forEach((m) => {
      const li = document.createElement("li");
      li.className = "pcs-beh-item";
      const tag = document.createElement("span");
      tag.className = "pcs-beh-tag";
      tag.textContent = m;
      li.append(tag);
      ul.append(li);
    });
    wrap.append(ul);
  }

  // Evidence
  if (b.evidence_refs && b.evidence_refs.length > 0) {
    behSection(wrap, "EVIDENCE");
    const ul = document.createElement("ul");
    ul.className = "pcs-beh-list";
    b.evidence_refs.forEach((ref) => {
      const li = document.createElement("li");
      li.className = "pcs-beh-item pcs-beh-evidence-item";
      li.textContent = ref;
      li.title = ref;
      ul.append(li);
    });
    wrap.append(ul);
  }

  if (productionEvidence && b.evidenceIds?.length) {
    behSection(wrap, "EVIDENCE-BACKED CONTEXT");
    const ul=document.createElement("ul");ul.className="pcs-beh-list";
    b.evidenceIds.forEach((id)=>{const evidence=productionEvidence.find((entry)=>entry.id===id);if(!evidence)return;const li=document.createElement("li");li.className="pcs-beh-item pcs-beh-evidence-item";li.textContent=`${evidence.page?`PAGE ${evidence.page} · `:""}${evidence.originalText||evidence.equation||id}`;li.title=evidence.originalText||id;ul.append(li);});wrap.append(ul);
  }

  // Confidence footer
  const conf = document.createElement("div");
  conf.className = "pcs-beh-confidence";
  conf.textContent = b.confidence_status;
  wrap.append(conf);

  panel.append(wrap);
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
  if (action === "pin")      setMode(shellMode === MODE.PINNED ? MODE.NORMAL : MODE.PINNED);
  else if (action === "maximize") { if (shellMode !== MODE.MAXIMIZED) restoreShellMode = shellMode; setMode(MODE.MAXIMIZED); }
  else if (action === "restore")  setMode(shellMode === MODE.MAXIMIZED ? restoreShellMode : MODE.NORMAL);
  else if (action === "popout")   openPopout();
  else if (primitiveSceneView?.hasStage && /^(reset-camera|fit-camera|orbit-|zoom-)/.test(action)) {
    if (action === "reset-camera" || action === "fit-camera") primitiveSceneView.resetView();
    else if (action === "orbit-left")  primitiveSceneView.orbitBy(-0.16, 0);
    else if (action === "orbit-right") primitiveSceneView.orbitBy(0.16, 0);
    else if (action === "orbit-up")    primitiveSceneView.orbitBy(0, -0.14);
    else if (action === "orbit-down")  primitiveSceneView.orbitBy(0, 0.14);
    else if (action === "zoom-in")     primitiveSceneView.zoomBy(1.22);
    else if (action === "zoom-out")    primitiveSceneView.zoomBy(0.82);
  }
  else if (action === "reset-camera" && renderer3D)  renderer3D.resetView();
  else if (action === "fit-camera" && renderer3D)     renderer3D.fitView();
  else if (action === "orbit-left" && renderer3D)     renderer3D.orbitBy(-0.16, 0);
  else if (action === "orbit-right" && renderer3D)    renderer3D.orbitBy(0.16, 0);
  else if (action === "orbit-up" && renderer3D)       renderer3D.orbitBy(0, -0.14);
  else if (action === "orbit-down" && renderer3D)     renderer3D.orbitBy(0, 0.14);
  else if (action === "zoom-in" && renderer3D)        renderer3D.zoomBy(0.82);
  else if (action === "zoom-out" && renderer3D)       renderer3D.zoomBy(1.22);
}

function setMode(nextMode) {
  if (!shell || !Object.values(MODE).includes(nextMode)) return;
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
    btn.hidden = (action === "pin"      && shellMode === MODE.MAXIMIZED)
              || (action === "restore"  && shellMode !== MODE.MAXIMIZED)
              || (action === "maximize" && shellMode === MODE.MAXIMIZED);
    if (action === "pin") { btn.setAttribute("aria-pressed", String(shellMode === MODE.PINNED)); btn.textContent = shellMode === MODE.PINNED ? "Unpin" : "Pin"; }
    if (action === "maximize") btn.setAttribute("aria-pressed", String(shellMode === MODE.MAXIMIZED));
  });
}

function openPopout() {
  if (popoutWindow && !popoutWindow.closed) { popoutWindow.focus(); return; }
  if (productionMode) {
    const url = new URL(window.location.href); url.searchParams.set("workspace", "secondary-model-space");
    popoutWindow = window.open(url.href, "pcs-secondary-model-space", "popup=yes,width=1200,height=820,resizable=yes,scrollbars=yes");
    setTimeout(() => syncChannel?.postMessage({ type: "REQUEST_SCIENTIFIC_STATE", source: "secondary-model-space" }), 400); return;
  }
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

function configureSecondaryWorkspace() {
  const section = shell?.closest("section.dashboard-layout"), primaryPanel = document.querySelector(".model-mapping-panel");
  if (section) section.classList.add("secondary-model-space-section");
  if (section && primaryPanel && !IS_SECONDARY_POPOUT) primaryPanel.after(section);
  if (shell && !shell.querySelector(".pcs-gms-sync-label")) { const label=document.createElement("div");label.className="pcs-gms-sync-label";label.innerHTML="<strong>SYNCHRONIZED ANALYSIS VIEW</strong><span>SAME ARTIFACT · INDEPENDENT VIEW</span>";shell.prepend(label); }
  if (IS_SECONDARY_POPOUT && shell) { document.body.classList.add("pcs-secondary-popout"); document.body.replaceChildren(shell); shellMode=MODE.NORMAL; shell.dataset.gmsMode="normal"; }
}

// ── Cleanup ───────────────────────────────────────────────────────────────────

function destroyRenderer() {
  if (renderer3D) { renderer3D.destroy(); renderer3D = null; }
  if (primitiveSceneView) { primitiveSceneView.destroy(); primitiveSceneView = null; }
  if (structuralFiguresView) { structuralFiguresView.destroy(); structuralFiguresView = null; }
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
  applyProductionState,
});
