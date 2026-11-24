(function () {
  "use strict";
  const Core = window.PCSResearchWorkspace;
  const Workspace = window.PCSGenericModelWorkspace;
  const StructureSpace = window.PCSStructureSpace;
  if (!Core) return;

  const DB_NAME = "pcs-research-workspace";
  const STORE = "artifacts";
  const WORKSPACE_KIND = new URLSearchParams(window.location.search).get("workspace");
  const IS_POPOUT = WORKSPACE_KIND === "generic-model-space";
  const IS_SECONDARY_POPOUT = WORKSPACE_KIND === "secondary-model-space";
  const IS_SCIENTIFIC_AUTHORITY = !IS_POPOUT && !IS_SECONDARY_POPOUT;
  const WORKSPACE_CHANNEL = "pcs-generic-model-space-v1";
  const INSTANCE_ID = `gms-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const state = { items: [], selectedId: null, compareTargetId: null, comparison: null, selectedPhenomena: {}, selectedNodes: {}, userEarthMappings: {}, linkedEvidenceKeys: [], viewport: { scale: 1, x: 0, y: 0 }, structureSpace: { active: false, inspection: "ALL", camera: StructureSpace ? StructureSpace.createCamera() : null }, workspaceMode: IS_POPOUT ? "POPOUT" : "EMBEDDED", restoreWorkspaceMode: "EMBEDDED", db: null };
  const $ = (id) => document.getElementById(id);
  let workspaceChannel = null, popoutWindow = null, viewportObserver = null, resizeFrame = null, suppressWorkspaceBroadcast = false;
  let productionPipelinePromise = null;
  // Must match PRODUCTION_PIPELINE_VERSION in pcs-production-unification.js;
  // a stored graph under any other version is rebuilt.
  const PRODUCTION_PIPELINE_SCHEMA = "pcs-production-s3-s5-v27";

  function productionPipeline() {
    if (!productionPipelinePromise) productionPipelinePromise = import("./pcs-production-unification.js?v=binding-17-switcher-v2");
    return productionPipelinePromise;
  }

  // The canonical formula corpus is fetched once per session. A failure to
  // fetch is carried, not swallowed: "no corpus" and "no match" are different
  // answers, and the analysis says which one it is.
  let corpusPromise = null;
  function canonicalCorpus() {
    if (!corpusPromise) {
      corpusPromise = import("./pcs-corpus-runtime.js?v=corpus-wiring-v1")
        .then((m) => m.loadCorpusBundle({ version: "corpus-wiring-v1" }))
        .catch((error) => ({ status: "CORPUS_UNAVAILABLE", detail: String(error && error.message || error), corpus: null, records: [] }));
    }
    return corpusPromise;
  }

  async function buildUnifiedGraph(artifact) {
    const pipeline = await productionPipeline();
    const graph = pipeline.buildUnifiedProductionGraph(artifact, Core.buildResearchGraph);
    // The paper against the corpus. Attached to the graph so the analysis can
    // show it; nothing here decides whether a figure may be drawn.
    try {
      const [wiring, corpus] = await Promise.all([import("./pcs-formula-wiring.js?v=corpus-wiring-v1"), canonicalCorpus()]);
      graph.formulaAlignment = wiring.alignArtifactWithCorpus(artifact, corpus);
      graph.formulaAlignmentSummary = wiring.describeAlignment(graph.formulaAlignment);
    } catch (error) {
      graph.formulaAlignment = { status: "CORPUS_UNAVAILABLE", detail: String(error && error.message || error), relations: 0, matched: [], unmatched: [], unreadable: [], corpus: null };
      graph.formulaAlignmentSummary = `CORPUS_UNAVAILABLE · ${error && error.message || error}`;
    }
    return graph;
  }

  function openDb() {
    if (!window.indexedDB) return Promise.resolve(null);
    return new Promise((resolve) => {
      const request = indexedDB.open(DB_NAME, 1);
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE, { keyPath: "id" }); };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  }

  function tx(mode, callback) {
    if (!state.db) return Promise.resolve(null);
    return new Promise((resolve, reject) => {
      const transaction = state.db.transaction(STORE, mode);
      const result = callback(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(result && result.result);
      transaction.onerror = () => reject(transaction.error);
    });
  }

  async function persist(item) {
    try { await tx("readwrite", (store) => store.put(item)); }
    catch (_) { setStatus("Browser storage unavailable; this session remains operational.", true); }
  }

  async function loadPersisted() {
    try {
      const items = await tx("readonly", (store) => store.getAll());
      state.items = Array.isArray(items) ? items : [];
      for (const item of state.items) {
        if (item.artifact && (!item.graph || item.graph.productionPipeline?.schema_version !== PRODUCTION_PIPELINE_SCHEMA)) {
          Core.enrichArtifact?.(item.artifact);
          item.graph = await buildUnifiedGraph(item.artifact);
          item.status = "ANALYZED";
          await persist(item);
        }
      }
      state.selectedId = state.items.find((item) => item.status === "ANALYZED")?.id || state.items[0]?.id || null;
    } catch (_) { state.items = []; }
  }

  function setStatus(message, error) {
    const element = $("compare-queue-status");
    if (!element) return;
    element.textContent = message;
    element.dataset.status = error ? "error" : "ready";
  }

  function currentItem() { return state.items.find((item) => item.id === state.selectedId) || null; }
  function analyzedItems() { return state.items.filter((item) => item.graph); }
  function comparisonItems() {
    if (!state.comparison) return [];
    return (state.comparison.artifacts || []).map((artifact) => analyzedItems().find((item) => item.artifact.id === artifact.id)).filter(Boolean).slice(0, 2);
  }

  function evidenceKey(evidence) {
    if (!evidence) return "";
    return [evidence.artifactId || "", evidence.page || "", evidence.section || "", evidence.originalText || evidence.equation || ""].join("|");
  }

  function restoreEvidenceContext() {
    const item = currentItem(), graph = item?.graph; if (!graph || !state.linkedEvidenceKeys.length) return;
    const evidence = graph.evidence.find((entry) => state.linkedEvidenceKeys.includes(evidenceKey(entry))); if (!evidence) return;
    const node = graph.nodes.find((entry) => entry.evidenceIds?.includes(evidence.id)) || { label: "Synchronized evidence", type: "evidence", status: evidence.status, evidenceIds: [evidence.id] };
    renderEvidence(node, evidence, graph.artifact);
  }

  function currentPhenomenon(item) {
    const phenomena = item?.graph?.phenomena || [];
    const selected = state.selectedPhenomena[item?.id];
    return phenomena.find((profile) => (profile.phenomenon_id || profile.id) === selected) || phenomena[0] || null;
  }

  function phenomenonDisplayProfile(profile, graph) {
    if (!profile || profile.schema_version !== "pcs-phenomenon-profile-v2") return profile;
    const requirement = profile.renderer_requirements?.[0]?.renderer || "NOT_APPLICABLE";
    const rendererMap = { VECTOR_FIELD:"VECTOR_FIELD", FLOW:"FLOW", FIELD:"FIELD", SPHERE:"SPHERE", SURFACE_MANIFOLD:"SURFACE", STATE_SPACE:"STATE_SPACE", TRAJECTORY_ORBIT:"TRAJECTORY", LAYER_CROSS_SECTION:"LAYERED_SHELL", WAVE_OSCILLATION:"WAVE" };
    const capability = graph?.rendererCapabilities?.records?.find((entry) => entry.source_phenomenon_id === profile.phenomenon_id);
    const components = [profile.phenomenon_family, profile.carrier_type, profile.spatial_domain].filter((field) => field?.value && field.value !== "UNKNOWN").map((field,index) => ({ id:`${profile.phenomenon_id}-display-${index}`, label:field.value.replace(/_/g," "), type:index===0?"phenomenon":index===1?"carrier":"domain", status:field.sourceStatus||"SOURCE_DESCRIBED", evidenceIds:field.evidenceIds||profile.evidenceIds||[] }));
    return {
      id: profile.phenomenon_id, label: profile.label, schema_version: profile.schema_version,
      renderer_type: rendererMap[requirement] || "FIELD", status: profile.confidence_status || "UNKNOWN",
      phenomenon_type: profile.phenomenon_type, carrier_type: profile.carrier_type,
      spatial_domain: profile.spatial_domain, state_transition: profile.state_transition || { value:"UNKNOWN", evidenceIds:[] },
      temporal_behavior: profile.temporal_requirement || { value:"UNKNOWN", evidenceIds:[] },
      observable_variables: { value:(profile.observable_variables||[]).map((entry)=>entry.name||entry.value).filter(Boolean).join(" / ")||"UNKNOWN", evidenceIds:profile.evidenceIds||[] },
      representation: profile.representation_status || profile.source_status || { value:"UNKNOWN", evidenceIds:[] },
      data_availability: { value:capability?.status||"NOT_RENDERABLE_FROM_SOURCE", evidenceIds:capability?.evidenceIds||[] },
      components, evidenceIds:profile.evidenceIds||[], earth_mapping_eligible:false,
    };
  }

  function workspaceSnapshot() {
    if (!Workspace) return null;
    return Workspace.snapshot(state, {
      view: $("mapping-view")?.value || "Structure",
      layout: $("mapping-mode")?.value || "AUTO",
      layer: $("mapping-layer")?.value || "all"
    });
  }

  function broadcastWorkspaceState() {
    if (suppressWorkspaceBroadcast || !workspaceChannel) return;
    const payload = workspaceSnapshot();
    if (payload) workspaceChannel.postMessage({ type: "STATE", source: INSTANCE_ID, payload });
  }

  async function applyWorkspaceState(payload) {
    if (!Workspace || !payload) return;
    suppressWorkspaceBroadcast = true;
    try {
      if ((payload.selectedId && !state.items.some((item) => item.id === payload.selectedId)) || (payload.compareTargetId && !state.items.some((item) => item.id === payload.compareTargetId))) await loadPersisted();
      const merged = Workspace.mergeSnapshot(state, payload, state.items.map((item) => item.id));
      state.selectedId = merged.selectedId; state.compareTargetId = merged.compareTargetId; state.selectedPhenomena = merged.selectedPhenomena; state.selectedNodes = merged.selectedNodes; state.linkedEvidenceKeys = merged.linkedEvidenceKeys;
      if (merged.structureSpace && StructureSpace) state.structureSpace = { active: merged.structureSpace.active, inspection: merged.structureSpace.inspection, camera: StructureSpace.createCamera(merged.structureSpace.camera) };
      if ($("mapping-view") && [...$("mapping-view").options].some((option) => option.value === payload.view)) $("mapping-view").value = payload.view;
      if ($("mapping-mode") && [...$("mapping-mode").options].some((option) => option.value === payload.layout)) $("mapping-mode").value = payload.layout;
      if ($("mapping-layer") && [...$("mapping-layer").options].some((option) => option.value === payload.layer)) $("mapping-layer").value = payload.layer;
      if (payload.comparisonActive) {
        const selected = state.items.find((item) => item.id === state.selectedId)?.graph;
        const target = state.items.find((item) => item.id === state.compareTargetId)?.graph;
        state.comparison = selected && target ? Core.compareGraphs([selected, target]) : null;
      } else state.comparison = null;
      state.viewport = { scale: 1, x: 0, y: 0 };
      renderAll(); restoreEvidenceContext();
    } finally { suppressWorkspaceBroadcast = false; }
  }

  function initializeWorkspaceChannel() {
    if (!Workspace || typeof BroadcastChannel !== "function" || workspaceChannel) return;
    workspaceChannel = new BroadcastChannel(WORKSPACE_CHANNEL);
    workspaceChannel.addEventListener("message", async (event) => {
      const message = event.data || {}; if (message.source === INSTANCE_ID) return;
      if (message.type === "REQUEST_STATE" && !IS_POPOUT) { broadcastWorkspaceState(); return; }
      if (message.type === "REQUEST_SCIENTIFIC_STATE" && IS_SCIENTIFIC_AUTHORITY) { lastScientificRevision = null; emitSharedScientificState(); return; }
      if (message.type === "SELECT_ARTIFACT" && IS_SCIENTIFIC_AUTHORITY && state.items.some((item) => item.id === message.artifactId)) { state.selectedId = message.artifactId; state.compareTargetId = state.compareTargetId === state.selectedId ? null : state.compareTargetId; state.comparison = null; fitWorkspace(false); renderAll(); broadcastWorkspaceState(); return; }
      if (message.type === "SELECT_NODE" && IS_SCIENTIFIC_AUTHORITY) { const item = currentItem(), node = item?.graph?.nodes?.find((entry) => entry.id === message.nodeId); if (item && node) { state.selectedNodes[item.id] = node.id; const evidence = item.graph.evidence.find((entry) => node.evidenceIds?.includes(entry.id)); state.linkedEvidenceKeys = evidence ? [evidenceKey(evidence)] : []; renderAll(); restoreEvidenceContext(); broadcastWorkspaceState(); } return; }
      if (message.type === "SELECT_S6_COMPONENT" && IS_SCIENTIFIC_AUTHORITY) { const item=currentItem();if(!item||message.artifactId!==item.id)return;const node=(message.nodeIds||[]).map((id)=>item.graph.nodes.find((entry)=>entry.id===id)).find(Boolean);const evidence=(message.evidenceIds||[]).map((id)=>item.graph.evidence.find((entry)=>entry.id===id)).find(Boolean);if(!node&&!evidence)return;if(node)state.selectedNodes[item.id]=node.id;state.linkedEvidenceKeys=evidence?[evidenceKey(evidence)]:[];renderAll();if(evidence)renderEvidence(node||{label:message.componentLabel||"Integrated visual component",type:message.componentType||"S6 component",status:evidence.status,evidenceIds:[evidence.id]},evidence,item.graph.artifact,{"VISUAL SOURCE":message.visualSource,"RENDERER FAMILY":message.rendererFamily,"REPRESENTATION STATUS":message.representationStatus,"CONFIDENCE STATUS":message.confidenceStatus});broadcastWorkspaceState();return; }
      if (message.type === "SELECT_S4_BEHAVIOR" && IS_SCIENTIFIC_AUTHORITY) { const item=currentItem();if(!item||message.artifactId!==item.id)return;const behavior=item.graph.behaviors?.find((entry)=>entry.behavior_id===message.behaviorId);if(!behavior)return;const evidence=(behavior.evidenceIds||[]).map((id)=>item.graph.evidence.find((entry)=>entry.id===id)).find(Boolean);const node=(message.nodeIds||[]).map((id)=>item.graph.nodes.find((entry)=>entry.id===id)).find(Boolean)||item.graph.nodes.find((entry)=>(entry.evidenceIds||[]).some((id)=>behavior.evidenceIds?.includes(id)));state.linkedEvidenceKeys=evidence?[evidenceKey(evidence)]:[];if(node)state.selectedNodes[item.id]=node.id;renderAll();if(evidence)renderEvidence({label:message.behaviorFamily||"Dynamic behavior",type:"dynamic behavior",status:message.sourceStatus,evidenceIds:behavior.evidenceIds},evidence,item.graph.artifact,{"BEHAVIOR ID":behavior.behavior_id,"SOURCE PHENOMENON":behavior.source_phenomenon_id,"CONFIDENCE STATUS":behavior.confidence_status});broadcastWorkspaceState();return; }
      if (message.type === "SELECT_S7_EVIDENCE" && IS_SCIENTIFIC_AUTHORITY) { const item=currentItem();if(!item||message.artifactId!==item.id)return;const signature=item.graph.phenomenonSignature;if(!signature)return;const evidence=(message.evidenceIds||[]).map((id)=>item.graph.evidence.find((entry)=>entry.id===id&&signature.evidence_ids?.includes(id))).find(Boolean);if(!evidence)return;state.linkedEvidenceKeys=[evidenceKey(evidence)];renderAll();renderEvidence({label:"Phenomenon Signature",type:"S7 normalized signature",status:signature.status,evidenceIds:signature.evidence_ids},evidence,item.graph.artifact,{"SIGNATURE ID":signature.signature_id,"COMPLETENESS":`${signature.completeness.populated_fields}/${signature.completeness.total_fields}`,"SCHEMA":signature.schema_version});broadcastWorkspaceState();return; }
      if (message.type === "SELECT_S8_CANDIDATE" && IS_SCIENTIFIC_AUTHORITY) { const item=currentItem();if(!item||message.artifactId!==item.id)return;const candidate=item.graph.findInPcs?.candidates?.find((entry)=>entry.candidate_id===message.candidateId);if(!candidate)return;const evidence=(candidate.model_provenance.evidence_ids||[]).map((id)=>item.graph.evidence.find((entry)=>entry.id===id)).find(Boolean);state.linkedEvidenceKeys=evidence?[evidenceKey(evidence)]:[];renderAll();if(evidence)renderEvidence({label:candidate.source_provenance.dataset_label,type:"S8 candidate correspondence",status:candidate.candidate_status,evidenceIds:candidate.model_provenance.evidence_ids},evidence,item.graph.artifact,{"CANDIDATE STATUS":candidate.candidate_status,"PCS DATASET":candidate.dataset_id,"PCS SOURCE":candidate.source_id,"VALIDATION":"NOT PERFORMED"});broadcastWorkspaceState();return; }
      if (message.type === "SELECT_S9_COMPARISON" && IS_SCIENTIFIC_AUTHORITY) { const item=currentItem();if(!item||message.artifactId!==item.id)return;const match=item.graph.observationMatching;if(!match||message.matchingId!==match.matching_id)return;const evidence=(message.evidenceIds||[]).map((id)=>item.graph.evidence.find((entry)=>entry.id===id)).find(Boolean);state.linkedEvidenceKeys=evidence?[evidenceKey(evidence)]:[];renderAll();if(evidence)renderEvidence({label:message.kind||"Observation comparison",type:"S9 structured comparison",status:match.status,evidenceIds:match.model_provenance.evidence_ids},evidence,item.graph.artifact,{"MATCHING ID":match.matching_id,"OBSERVATION SOURCE":message.observationProvenance?.record_id||message.observationProvenance?.dataset_id||"UNAVAILABLE","AUTOMATIC VALIDATION":"NOT PERFORMED"});broadcastWorkspaceState();return; }
      if (message.type === "STATE") await applyWorkspaceState(message.payload);
    });
    if (IS_POPOUT) workspaceChannel.postMessage({ type: "REQUEST_STATE", source: INSTANCE_ID });
  }

  function workspaceBounds(viewport) {
    return Workspace ? Workspace.calculateCanvasBounds(viewport?.clientWidth, viewport?.clientHeight) : { width: 1000, height: 720 };
  }

  function fitWorkspace(render) {
    if (state.structureSpace.active && StructureSpace) {
      const viewport = $("mapping-viewport"), item = currentItem(), graph = item?.graph;
      if (viewport && graph) {
        const bounds = workspaceBounds(viewport), structure = Core.classifyResearchStructure?.(graph);
        const selectedLayer = $("mapping-layer")?.value || "all";
        let nodes = graph.nodes.filter((node) => selectedLayer === "all" || node.type === selectedLayer || node.id === graph.nodes[0]?.id);
        if (state.structureSpace.inspection !== "ALL" && state.selectedNodes[item.id]) {
          const hops = state.structureSpace.inspection === "2-HOP" ? 2 : 1;
          const visibleIds = StructureSpace.neighborhood(graph.edges, state.selectedNodes[item.id], hops);
          nodes = nodes.filter((node) => visibleIds.has(node.id));
        }
        const positioned = graphLayout(nodes, $("mapping-mode")?.value || "AUTO", bounds.width, bounds.height, structure);
        const projected = StructureSpace.projectNodes(positioned, bounds.width, bounds.height, state.structureSpace.camera);
        StructureSpace.fitCamera(state.structureSpace.camera, projected, bounds.width, bounds.height, 92);
      }
    } else state.viewport = { scale: 1, x: 0, y: 0 };
    if (render !== false) renderGraph();
  }

  function ensureStructureSpaceControls() {
    const toolbar = document.querySelector(".mapping-toolbar"); if (!toolbar || $("mapping-structure-space-toggle")) return;
    const toggle = document.createElement("button"); toggle.type = "button"; toggle.id = "mapping-structure-space-toggle"; toggle.className = "framework-button"; toggle.textContent = "STRUCTURE SPACE"; toggle.setAttribute("aria-pressed", "false");
    const inspect = document.createElement("select"); inspect.id = "mapping-structure-inspection"; inspect.setAttribute("aria-label", "Structure relation inspection depth");
    [["ALL","ALL"],["1-HOP","1-HOP"],["2-HOP","2-HOP"]].forEach(([label,value]) => inspect.append(new Option(label,value)));
    const label = document.createElement("label"); label.className = "structure-space-inspection-control"; const span = document.createElement("span"); span.textContent = "INSPECT"; label.append(span, inspect);
    toolbar.append(toggle, label);
    const Palette = window.PCSVisualizationPalette;
    if (Palette && !toolbar.querySelector('[data-palette-view="structure"]')) {
      const editor = Palette.createEditor("structure", { onChange: (value) => { Palette.applyStructure($("mapping-viewport"), value); renderGraph(); } });
      if (editor) toolbar.append(editor);
    }
    const panel = document.createElement("aside"); panel.id = "mapping-structure-space-safety"; panel.className = "structure-space-safety"; panel.hidden = true;
    ["STRUCTURE SPACE", "LAYOUT DEPTH — NOT SCIENTIFIC DIMENSION", "NODES = RESEARCH ELEMENTS", "EDGES = RESEARCH RELATIONS", "NODE SIZE = TYPE / TIER PRIORITY", "RELATION WEIGHT NOT YET AVAILABLE"].forEach((text) => { const line = document.createElement("span"); line.textContent = text; panel.append(line); });
    $("mapping-viewport")?.before(panel);
    toggle.addEventListener("click", () => { state.structureSpace.active = !state.structureSpace.active; if (state.structureSpace.active && StructureSpace && !state.structureSpace.camera) state.structureSpace.camera = StructureSpace.createCamera(); updateStructureSpaceControls(); fitWorkspace(true); broadcastWorkspaceState(); });
    inspect.addEventListener("change", () => { state.structureSpace.inspection = inspect.value; renderGraph(); broadcastWorkspaceState(); });
  }

  function updateStructureSpaceControls() {
    const structureView = $("mapping-view")?.value === "Structure", active = structureView && state.structureSpace.active;
    const toggle = $("mapping-structure-space-toggle"), inspect = $("mapping-structure-inspection"), safety = $("mapping-structure-space-safety");
    if (toggle) { toggle.hidden = !structureView; toggle.setAttribute("aria-pressed", String(active)); toggle.textContent = active ? "EXIT STRUCTURE SPACE" : "STRUCTURE SPACE"; }
    if (inspect) { inspect.closest("label").hidden = !active; inspect.value = state.structureSpace.inspection; inspect.disabled = !state.selectedNodes[state.selectedId]; }
    if (safety) safety.hidden = !active;
    const cameraAvailable = Boolean(structureView && currentItem()?.graph && StructureSpace);
    document.querySelectorAll("[data-mapping-camera-action]").forEach((button) => { button.disabled = !cameraAvailable; });
  }

  function operateStructureCamera(action) {
    if ($("mapping-view")?.value !== "Structure" || !currentItem()?.graph || !StructureSpace) return;
    if (!state.structureSpace.camera) state.structureSpace.camera = StructureSpace.createCamera();
    state.structureSpace.active = true;
    if (action === "orbit-left") StructureSpace.rotateCamera(state.structureSpace.camera, -20, 0);
    else if (action === "orbit-right") StructureSpace.rotateCamera(state.structureSpace.camera, 20, 0);
    else if (action === "orbit-up") StructureSpace.rotateCamera(state.structureSpace.camera, 0, -18);
    else if (action === "orbit-down") StructureSpace.rotateCamera(state.structureSpace.camera, 0, 18);
    else if (action === "zoom-in") StructureSpace.zoomCamera(state.structureSpace.camera, -1);
    else if (action === "zoom-out") StructureSpace.zoomCamera(state.structureSpace.camera, 1);
    else if (action === "reset-camera") StructureSpace.resetCamera(state.structureSpace.camera);
    updateStructureSpaceControls();
    renderGraph();
    broadcastWorkspaceState();
  }

  function updateWorkspaceControls() {
    const panel = document.querySelector(".model-mapping-panel"), mode = state.workspaceMode;
    if (!panel) return;
    panel.classList.toggle("is-pinned", mode === "PINNED");
    panel.classList.toggle("is-maximized", mode === "MAXIMIZED");
    panel.classList.toggle("is-popout-workspace", mode === "POPOUT");
    const modeLabel = $("mapping-workspace-mode"); if (modeLabel) modeLabel.textContent = mode;
    const pin = $("mapping-pin"); if (pin) { pin.textContent = mode === "PINNED" ? "UNPIN" : "PIN"; pin.setAttribute("aria-label", mode === "PINNED" ? "Unpin Generic Model Space" : "Pin Generic Model Space"); pin.hidden = IS_POPOUT; }
    const maximize = $("mapping-maximize"); if (maximize) { maximize.textContent = mode === "MAXIMIZED" ? "RESTORE" : "MAXIMIZE"; maximize.setAttribute("aria-label", mode === "MAXIMIZED" ? "Restore Generic Model Space" : "Maximize Generic Model Space"); }
    const popout = $("mapping-popout"); if (popout && IS_POPOUT) { popout.textContent = "POPOUT ACTIVE"; popout.disabled = true; }
    document.body.classList.toggle("generic-model-space-overlay-active", mode === "PINNED" || mode === "MAXIMIZED");
  }

  function setWorkspaceMode(action) {
    if (!Workspace) return;
    const before = state.items.map((item) => Workspace.scientificFingerprint(item));
    if (action === "MAXIMIZE" && state.workspaceMode !== "MAXIMIZED") state.restoreWorkspaceMode = state.workspaceMode === "PINNED" ? "PINNED" : state.workspaceMode === "POPOUT" ? "POPOUT" : "EMBEDDED";
    state.workspaceMode = Workspace.transitionWorkspace(state.workspaceMode, action, state.restoreWorkspaceMode);
    updateWorkspaceControls();
    requestAnimationFrame(() => fitWorkspace(true));
    const after = state.items.map((item) => Workspace.scientificFingerprint(item));
    if (before.some((value, index) => value !== after[index])) setStatus("VIEWPORT ERROR — scientific state changed unexpectedly.", true);
  }

  function openPopoutWorkspace() {
    if (IS_POPOUT) return;
    if (popoutWindow && !popoutWindow.closed) { popoutWindow.focus(); broadcastWorkspaceState(); return; }
    const url = new URL("./generic-model-space.html", window.location.href); url.searchParams.set("workspace", "generic-model-space");
    popoutWindow = window.open(url.href, "pcs-generic-model-space", "popup=yes,width=1440,height=900,resizable=yes,scrollbars=yes");
    if (!popoutWindow) { setStatus("POP OUT BLOCKED — allow popups for localhost.", true); return; }
    const closed = () => { popoutWindow = null; setStatus("POPOUT CLOSED — main workspace preserved."); };
    try { popoutWindow.addEventListener("beforeunload", closed, { once: true }); } catch (_) {}
    setTimeout(broadcastWorkspaceState, 500);
  }

  function configurePopoutShell() {
    if (!IS_POPOUT) return;
    const panel = document.querySelector(".model-mapping-panel"); if (!panel) return;
    document.body.classList.add("generic-model-space-popout"); document.body.append(panel);
    document.title = "Generic Model Space | PCS Observatory";
    state.workspaceMode = "POPOUT"; state.restoreWorkspaceMode = "POPOUT"; updateWorkspaceControls();
  }

  function initializeWorkspaceResize() {
    const viewport = $("mapping-viewport"); if (!viewport || typeof ResizeObserver !== "function" || viewportObserver) return;
    let previous = workspaceBounds(viewport);
    viewportObserver = new ResizeObserver(() => {
      const next = workspaceBounds(viewport); if (Math.abs(next.width - previous.width) < 2 && Math.abs(next.height - previous.height) < 2) return; previous = next;
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => { resizeFrame = null; fitWorkspace(true); });
    });
    viewportObserver.observe(viewport);
  }

  function renderQueue() {
    const list = $("compare-queue-list"), count = $("compare-queue-count");
    if (!list) return;
    count.textContent = `${state.items.length} ITEM${state.items.length === 1 ? "" : "S"}`;
    list.textContent = "";
    if (!state.items.length) {
      const empty = document.createElement("li"); empty.className = "queue-empty"; empty.textContent = "No research selected."; list.appendChild(empty);
    } else state.items.forEach((item) => {
      const li = document.createElement("li"); li.className = "research-queue-item";
      const meta = document.createElement("span"); meta.className = "queue-item-meta";
      const type = document.createElement("b"); type.textContent = item.artifact.type.toUpperCase();
      const title = document.createElement("span"); title.textContent = item.artifact.title;
      const source = document.createElement("small"); source.textContent = item.artifact.source || item.artifact.url || item.artifact.provenance?.filename || "USER INPUT";
      const status = document.createElement("em"); status.textContent = item.status;
      meta.append(type, title, source, status);
      const actions = document.createElement("span"); actions.className = "queue-item-actions";
      const open = document.createElement("button"); open.type = "button"; open.textContent = "OPEN"; open.addEventListener("click", () => { state.selectedId = item.id; fitWorkspace(false); renderAll(); broadcastWorkspaceState(); });
      const remove = document.createElement("button"); remove.type = "button"; remove.textContent = "REMOVE"; remove.addEventListener("click", () => removeItem(item.id));
      actions.append(open, remove); li.append(meta, actions); list.appendChild(li);
    });
    $("compare-queue-clear").disabled = !state.items.length;
    $("compare-queue-analyze").disabled = !state.items.some((item) => item.status === "READY" || item.status === "IMPORTED");
    $("research-queue-compare").disabled = analyzedItems().length < 2;
    $("mapping-compare").disabled = analyzedItems().length < 2;
  }

  async function removeItem(id) {
    state.items = state.items.filter((item) => item.id !== id);
    await tx("readwrite", (store) => store.delete(id)).catch(() => {});
    if (state.selectedId === id) state.selectedId = state.items[0]?.id || null;
    state.comparison = null; renderAll();
  }

  async function clearQueue() {
    if (!window.confirm("Clear all Research Queue artifacts? This cannot be undone.")) return;
    state.items = []; state.selectedId = null; state.comparison = null;
    await tx("readwrite", (store) => store.clear()).catch(() => {});
    renderAll(); setStatus("QUEUE CLEARED");
  }

  async function parsePdfBytes(bytes) {
    if (!window.pdfjsLib) throw new Error("TEXT EXTRACTION UNAVAILABLE — PDF text parser did not load. This PDF may require OCR.");
    const loadingTask = window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, disableWorker: true });
    const pdf = await Promise.race([
      loadingTask.promise,
      new Promise((_, reject) => setTimeout(() => { loadingTask.destroy(); reject(new Error("TEXT EXTRACTION UNAVAILABLE — PDF parsing timed out. This PDF may require OCR.")); }, 30000))
    ]);
    const pages = [];
    // Positioned tokens for Tier 2 matrix layout reconstruction. Linear text
    // destroys the two-dimensional layout of a displayed matrix, so the x/y of
    // each text item is the only thing that can recover its cells. pdf.js y
    // grows upward; it is negated here so rows sort top-to-bottom.
    const layoutTokens = [];
    for (let number = 1; number <= pdf.numPages; number += 1) {
      const page = await pdf.getPage(number); const content = await page.getTextContent();
      pages.push({ page: number, text: content.items.map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`).join("").replace(/[ \t]+\n/g, "\n") });
      content.items.forEach((item) => {
        const value = String(item.str || "").trim();
        if (!value) return;
        const transform = item.transform || [];
        layoutTokens.push({ text: value, x: Number(transform[4]) || 0, y: -(Number(transform[5]) || 0), width: Number(item.width) || 0, page: number });
      });
    }
    const text = pages.map((page) => page.text).join("\n");
    if (text.replace(/\s/g, "").length < 20) throw new Error("TEXT EXTRACTION UNAVAILABLE — This PDF may require OCR.");
    // The PDF's own metadata dictionary, read so that it can agree or disagree
    // with the cover page. Unread, a disagreement between the two could never
    // have been detected at all.
    let embeddedMetadata = null;
    try {
      const meta = await pdf.getMetadata();
      const info = (meta && meta.info) || {};
      const authors = String(info.Author || "").trim();
      embeddedMetadata = {
        title: String(info.Title || "").trim() || null,
        authors: authors ? authors.split(/\s*[;,]\s*/).filter(Boolean) : null,
        doi: (String(info.Subject || "").match(/\b10\.\d{4,9}\/[^\s)"']+/) || [null])[0],
      };
    } catch { embeddedMetadata = null; }
    return { pages, pageCount: pdf.numPages, layoutTokens, embeddedMetadata };
  }

  async function readPaperFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (extension === "pdf" || file.type === "application/pdf") {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { pages, pageCount, layoutTokens, embeddedMetadata } = await parsePdfBytes(bytes);
      // The filename is handed over as a filename, not as a title. It may still
      // stand in when the document states none, and then it says so.
      return Core.normalizePdfPages({ name: file.name, pages, layoutTokens, embeddedMetadata, source: "PDF UPLOAD", provenance: { method: "PARSER", filename: file.name, mimeType: file.type, pageCount } });
    }
    const text = await file.text();
    return Core.normalizeTextArtifact({ name: file.name, title: file.name.replace(/\.(txt|md|markdown)$/i, ""), text, source: extension === "md" || extension === "markdown" ? "MARKDOWN UPLOAD" : "TXT UPLOAD", provenance: { method: "USER_PROVIDED", filename: file.name, mimeType: file.type } });
  }

  async function readModelFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    return Core.normalizeModelArtifact({ name: file.name, title: file.name.replace(/\.[^.]+$/, ""), format: extension === "markdown" ? "md" : extension, rawData: await file.text(), provenance: { method: "USER_PROVIDED", filename: file.name, mimeType: file.type } });
  }

  function parseCrossref(item, doi) {
    const authors = (item.author || []).map((author) => [author.given, author.family].filter(Boolean).join(" ")).filter(Boolean);
    const date = item.published?.["date-parts"]?.[0] || item.issued?.["date-parts"]?.[0];
    return { title: item.title?.[0] || doi, authors: authors.length ? authors : null, year: date?.[0] || null, doi, url: item.URL || `https://doi.org/${doi}`, source: "CROSSREF METADATA", text: [item.title?.[0], item.abstract].filter(Boolean).join("\n\n"), metadata: { publisher: item.publisher || null, containerTitle: item["container-title"]?.[0] || null }, provenance: { method: "METADATA", provider: "Crossref", resolvedAt: new Date().toISOString() } };
  }

  async function resolveArxivMetadata(ref) {
    try {
      const response = await fetch(`https://api.openalex.org/works?search=${encodeURIComponent(ref.value)}&per-page=5`, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(String(response.status));
      const results = (await response.json()).results || [];
      const work = results.find((candidate) => JSON.stringify(candidate.ids || {}).includes(ref.value) || (candidate.locations || []).some((location) => String(location.landing_page_url || "").includes(ref.value)));
      if (!work) throw new Error("not found");
      const abstract = work.abstract_inverted_index ? Object.entries(work.abstract_inverted_index).flatMap(([word, positions]) => positions.map((position) => [position, word])).sort((a, b) => a[0] - b[0]).map((entry) => entry[1]).join(" ") : null;
      return { title: work.title || ref.value, authors: (work.authorships || []).map((entry) => entry.author?.display_name).filter(Boolean) || null, year: work.publication_year || null, doi: work.doi?.replace(/^https?:\/\/doi\.org\//, "") || null, abstract, source: "OPENALEX / arXiv METADATA", metadata: { published: work.publication_date || null, openAlexId: work.id || null }, provenance: { method: "METADATA", provider: "OpenAlex", canonicalSource: "arXiv", resolvedAt: new Date().toISOString() } };
    } catch (_) {
      try {
        const response = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(ref.value)}`);
        if (!response.ok) throw new Error(String(response.status));
        const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
        const entry = xml.querySelector("entry"); if (!entry) throw new Error("not found");
        const text = (name) => entry.querySelector(name)?.textContent?.replace(/\s+/g, " ").trim() || null;
        return { title: text("title") || ref.value, authors: Array.from(entry.querySelectorAll("author name")).map((node) => node.textContent.trim()), year: text("published")?.slice(0, 4) || null, doi: null, abstract: text("summary"), source: "arXiv METADATA", metadata: { published: text("published"), categories: Array.from(entry.querySelectorAll("category")).map((node) => node.getAttribute("term")) }, provenance: { method: "METADATA", provider: "arXiv", resolvedAt: new Date().toISOString() } };
      } catch (error) {
        return { title: `arXiv ${ref.value}`, authors: null, year: null, doi: null, abstract: null, source: "arXiv IDENTIFIER", metadata: { status: "METADATA PARTIAL", providerError: "Browser metadata request unavailable" }, provenance: { method: "USER_PROVIDED", canonicalSource: "arXiv", metadataProvidersAttempted: ["OpenAlex", "arXiv API"], resolvedAt: new Date().toISOString() } };
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Remote content. A pasted address is resolved to the paper's own bytes,
  // which then go through exactly the parser an upload uses: PDF text layer
  // through pdf.js (no eval), everything else as plain text. Nothing fetched
  // is ever executed. Size and time are capped, and a source that cannot be
  // read says so instead of being queued as an empty artifact.
  // ---------------------------------------------------------------------------
  function contentUnavailable(reason) {
    const error = new Error(`CONTENT UNAVAILABLE — ${reason}`);
    error.code = "CONTENT_UNAVAILABLE"; error.reason = reason;
    return error;
  }

  async function fetchLimited(url, { maxBytes, timeoutMs = Core.REMOTE_LIMITS.timeoutMs, accept } = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    let response;
    try {
      response = await fetch(url, { signal: controller.signal, credentials: "omit", redirect: "follow", referrerPolicy: "no-referrer", headers: accept ? { Accept: accept } : undefined });
    } catch (error) {
      clearTimeout(timer);
      if (error && error.name === "AbortError") throw contentUnavailable(`no response within ${Math.round(timeoutMs / 1000)} s (${new URL(url).hostname}).`);
      throw contentUnavailable(`${new URL(url).hostname} did not let the browser read this address (cross-origin access refused) or could not be reached.`);
    }
    if (!response.ok) { clearTimeout(timer); controller.abort(); throw contentUnavailable(`${new URL(url).hostname} answered HTTP ${response.status}.`); }
    const declared = Number(response.headers.get("content-length")) || 0;
    if (maxBytes && declared > maxBytes) { clearTimeout(timer); controller.abort(); throw contentUnavailable(`file is ${(declared / 1048576).toFixed(1)} MB; the limit is ${Math.round(maxBytes / 1048576)} MB.`); }
    try {
      const chunks = []; let total = 0;
      if (response.body && response.body.getReader) {
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          total += value.byteLength;
          if (maxBytes && total > maxBytes) { controller.abort(); throw contentUnavailable(`file exceeds the ${Math.round(maxBytes / 1048576)} MB limit.`); }
          chunks.push(value);
        }
      } else {
        const buffer = new Uint8Array(await response.arrayBuffer()); total = buffer.byteLength;
        if (maxBytes && total > maxBytes) throw contentUnavailable(`file exceeds the ${Math.round(maxBytes / 1048576)} MB limit.`);
        chunks.push(buffer);
      }
      const bytes = new Uint8Array(total); let offset = 0;
      chunks.forEach((chunk) => { bytes.set(chunk, offset); offset += chunk.byteLength; });
      return { bytes, contentType: response.headers.get("content-type") || "", finalUrl: response.url || url };
    } catch (error) {
      if (error && error.code === "CONTENT_UNAVAILABLE") throw error;
      if (error && error.name === "AbortError") throw contentUnavailable(`download did not finish within ${Math.round(timeoutMs / 1000)} s.`);
      throw contentUnavailable(`download interrupted (${error && error.message || error}).`);
    } finally { clearTimeout(timer); }
  }

  function decodeText(bytes) {
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes).replace(/^﻿/, "");
  }

  // Bytes in hand → artifact, through the upload parsers. `context` carries
  // where the bytes came from so the artifact can say so.
  async function artifactFromRemoteBytes(fetched, context) {
    const filename = context.filename || Core.filenameFromUrl(fetched.finalUrl) || null;
    const kind = Core.classifyRemoteContent({ contentType: fetched.contentType, filename, head: fetched.bytes.subarray(0, 4096) });
    const ingest = { requestedUrl: context.requestedUrl, resolvedUrl: fetched.finalUrl, rewrittenFrom: context.rewrittenFrom || null, contentType: fetched.contentType || null, bytes: fetched.bytes.byteLength, detectedAs: kind, note: context.note || null, fetchedAt: new Date().toISOString() };
    const provenanceBase = { filename, url: fetched.finalUrl, requestedUrl: context.requestedUrl, contentType: fetched.contentType || null, resolver: context.resolver || "DIRECT URL" };
    if (kind === "pdf") {
      const { pages, pageCount, layoutTokens, embeddedMetadata } = await parsePdfBytes(fetched.bytes);
      return Core.normalizePdfPages({ name: filename || "remote.pdf", externalMetadata: context.externalMetadata || null, doi: context.doi || undefined, arxivId: context.arxivId || null, url: context.landingUrl || fetched.finalUrl, pages, layoutTokens, embeddedMetadata, source: context.source || "PDF URL", metadata: { ingest }, provenance: { method: "PARSER", pageCount, ...provenanceBase } });
    }
    if (kind === "markdown" || kind === "text") {
      if (fetched.bytes.byteLength > Core.REMOTE_LIMITS.maxTextBytes) throw contentUnavailable(`text file exceeds the ${Math.round(Core.REMOTE_LIMITS.maxTextBytes / 1048576)} MB limit.`);
      const text = decodeText(fetched.bytes);
      if (!text.trim()) throw contentUnavailable("the file is empty.");
      // The same title rule as an upload — the filename — except that a
      // Markdown file that names itself in its first heading is called that.
      const title = (kind === "markdown" && Core.markdownTitle(text)) || (filename ? filename.replace(/\.(txt|md|markdown)$/i, "") : null);
      return Core.normalizeTextArtifact({ name: filename, externalMetadata: context.externalMetadata || null, title: title || undefined, doi: context.doi || undefined, url: context.landingUrl || fetched.finalUrl, text, source: context.source || (kind === "markdown" ? "MARKDOWN URL" : "TXT URL"), metadata: { ingest }, provenance: { method: "USER_PROVIDED", ...provenanceBase } });
    }
    if (kind === "html") return null; // caller decides what a web page means
    throw contentUnavailable(`the address returned a file PCS cannot read as text (${fetched.contentType || "unknown type"}). Paste a PDF, TXT, Markdown or plain-text source file.`);
  }

  function maxBytesFor(filename) {
    return /\.pdf$/i.test(filename || "") ? Core.REMOTE_LIMITS.maxPdfBytes : Math.max(Core.REMOTE_LIMITS.maxPdfBytes, Core.REMOTE_LIMITS.maxTextBytes);
  }

  async function ingestFromUrl(url, context) {
    const fetched = await fetchLimited(url, { maxBytes: maxBytesFor(context.filename) });
    const artifact = await artifactFromRemoteBytes(fetched, { requestedUrl: url, ...context });
    if (artifact) return artifact;
    // A web page. A scholarly landing page usually names its PDF; follow that
    // one link, once, and otherwise keep only what the page says about itself.
    const html = decodeText(fetched.bytes.subarray(0, 2 * 1024 * 1024));
    const doc = new DOMParser().parseFromString(html, "text/html");
    const pdfHref = doc.querySelector('meta[name="citation_pdf_url"]')?.content;
    if (pdfHref && !context.followedLanding) {
      const pdfUrl = new URL(pdfHref, fetched.finalUrl).href;
      try {
        return await ingestFromUrl(pdfUrl, { ...context, filename: Core.filenameFromUrl(pdfUrl), landingUrl: fetched.finalUrl, followedLanding: true, note: `PDF found through the page's citation_pdf_url: ${pdfUrl}` });
      } catch (error) {
        context = { ...context, landingFailure: error.reason || error.message };
      }
    }
    const title = doc.querySelector('meta[name="citation_title"]')?.content || doc.querySelector('meta[property="og:title"]')?.content || doc.title || new URL(fetched.finalUrl).hostname;
    const description = doc.querySelector('meta[name="description"]')?.content || doc.querySelector('meta[property="og:description"]')?.content || null;
    const reason = context.landingFailure
      ? `This address is a web page. Its PDF link could not be read: ${context.landingFailure}`
      : "This address is a web page, not a paper file. Only its title and description were read. Paste the PDF, TXT or Markdown file's own address to analyse the content.";
    return Core.normalizeTextArtifact({ title, url: fetched.finalUrl, source: "WEB URL", text: [title, description].filter(Boolean).join("\n\n"), metadata: { status: description ? "METADATA" : "METADATA PARTIAL", description, ingest: { requestedUrl: url, resolvedUrl: fetched.finalUrl, detectedAs: "html", warning: reason } }, provenance: { method: "METADATA", canonicalUrl: fetched.finalUrl } });
  }

  async function resolveZenodo(plan) {
    let record;
    try {
      const fetched = await fetchLimited(`https://zenodo.org/api/records/${plan.recordId}`, { maxBytes: 4 * 1024 * 1024, accept: "application/json" });
      record = JSON.parse(decodeText(fetched.bytes));
    } catch (error) {
      throw error.code === "CONTENT_UNAVAILABLE" ? contentUnavailable(`Zenodo record ${plan.recordId}: ${error.reason}`) : contentUnavailable(`Zenodo record ${plan.recordId} could not be read.`);
    }
    const { file, alternatives } = Core.selectRecordFile(record.files);
    if (!file) throw contentUnavailable(`Zenodo record ${plan.recordId} has no PDF or text file that is openly downloadable (it may be restricted or embargoed).`);
    const url = file.links?.self || file.links?.content || `https://zenodo.org/api/records/${plan.recordId}/files/${encodeURIComponent(file.key)}/content`;
    const note = alternatives.length ? `Zenodo record ${plan.recordId} has ${alternatives.length + 1} files; analysed "${file.key}". Other files: ${alternatives.join(", ")}.` : `Zenodo record ${plan.recordId}: analysed "${file.key}".`;
    const md = record.metadata || {};
    const externalMetadata = { provider: `Zenodo record ${plan.recordId}`, title: md.title || null, authors: (md.creators || []).map((creator) => creator.name).filter(Boolean), year: String(md.publication_date || "").slice(0, 4) || null };
    if (!externalMetadata.authors.length) externalMetadata.authors = null;
    return ingestFromUrl(url, { filename: file.key, externalMetadata, doi: record.doi || plan.doi, landingUrl: record.links?.self_html || record.doi_url || plan.ref.canonicalUrl, source: "ZENODO PDF", resolver: "ZENODO API", note });
  }

  async function resolveRepository(plan) {
    for (const url of plan.readmeUrls) {
      try {
        const artifact = await ingestFromUrl(url, { filename: Core.filenameFromUrl(url), source: "GITHUB README", resolver: "GITHUB REPOSITORY README", rewrittenFrom: plan.ref.value, note: `This is a whole repository. Only its README was analysed. To analyse a specific file, open it on GitHub and paste that file's address.` });
        if (artifact.type === "paper" && artifact.source !== "WEB URL") return artifact;
      } catch (_) { /* try the next README name */ }
    }
    throw contentUnavailable(`github.com/${plan.owner}/${plan.repo} is a whole repository and no readable README was found. Open one file on GitHub and paste that file's address.`);
  }

  async function metadataFallback(meta, reason) {
    const artifact = await Core.normalizeTextArtifact(meta);
    artifact.metadata = { ...(artifact.metadata || {}), ingest: { warning: `Content could not be read: ${reason} Only bibliographic metadata was imported.` } };
    return artifact;
  }

  async function resolveReference(raw) {
    const plan = Core.planRemoteSource(raw);
    const ref = plan.ref;
    if (plan.action === "zenodo") return resolveZenodo(plan);
    if (plan.action === "repository") return resolveRepository(plan);
    if (plan.action === "unsupported") throw contentUnavailable(plan.hint);
    if (plan.action === "fetch") return ingestFromUrl(plan.url, { filename: plan.filename, rewrittenFrom: plan.rewrittenFrom, note: plan.rewrittenFrom ? `GitHub page address rewritten to the raw file: ${plan.url}` : null, resolver: plan.rewrittenFrom ? "GITHUB RAW REWRITE" : "DIRECT URL" });
    if (plan.action === "doi") {
      const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(plan.doi)}`, { headers: { Accept: "application/json" } }).catch(() => null);
      if (!response || !response.ok) throw contentUnavailable(`DOI ${plan.doi} could not be resolved (Crossref ${response ? `HTTP ${response.status}` : "unreachable"}). Paste the paper's PDF address instead.`);
      const item = (await response.json()).message;
      const meta = parseCrossref(item, plan.doi);
      // Crossref sometimes lists the publisher's full-text file. Try those that
      // say they are PDF or text; most publishers refuse cross-origin reads.
      const links = (item.link || []).filter((link) => link.URL && /pdf|text\/plain|unspecified/i.test(link["content-type"] || "unspecified"));
      let lastReason = "the publisher lists no openly downloadable file.";
      for (const link of links.slice(0, 3)) {
        try {
          const artifact = await ingestFromUrl(link.URL, { filename: Core.filenameFromUrl(link.URL), doi: plan.doi, landingUrl: ref.canonicalUrl, source: "DOI FULL TEXT", resolver: "CROSSREF LINK", followedLanding: true });
          if (artifact.source !== "WEB URL") return artifact;
          lastReason = "the publisher's link leads to a web page, not the file.";
        } catch (error) { lastReason = error.reason || error.message; }
      }
      return metadataFallback(meta, lastReason);
    }
    if (plan.action === "arxiv") {
      const meta = await resolveArxivMetadata(ref);
      try {
        const fetched = await fetchLimited(plan.url, { maxBytes: Core.REMOTE_LIMITS.maxPdfBytes });
        const head = fetched.bytes.subarray(0, 8);
        if (Core.classifyRemoteContent({ contentType: fetched.contentType, filename: "x.pdf", head }) !== "pdf") throw contentUnavailable("arXiv did not return a PDF.");
        const { pages, pageCount, layoutTokens, embeddedMetadata } = await parsePdfBytes(fetched.bytes);
        return Core.normalizePdfPages({ title: meta.title, authors: meta.authors, year: meta.year, arxivId: ref.value, doi: meta.doi || plan.doi || undefined, url: ref.canonicalUrl, pages, layoutTokens, embeddedMetadata, source: "arXiv PDF (auto-fetched)", metadata: { ...(meta.metadata || {}), ingest: { requestedUrl: raw, resolvedUrl: fetched.finalUrl, detectedAs: "pdf" } }, provenance: { method: "PARSER", provider: "arXiv PDF", canonicalSource: "arXiv", pageCount, metadataProvider: meta.source, resolvedAt: new Date().toISOString() } });
      } catch (error) {
        return metadataFallback({ title: meta.title, authors: meta.authors, year: meta.year, arxivId: ref.value, doi: meta.doi, url: ref.canonicalUrl, source: meta.source, text: `${meta.title || ""}\n\nAbstract\n${meta.abstract || ""}`, metadata: meta.metadata, provenance: meta.provenance }, error.reason || error.message);
      }
    }
    if (!ref.value) throw new Error("Enter a DOI, arXiv ID, research URL, or paper file.");
    return Core.normalizeTextArtifact({ title: ref.value.slice(0, 100), text: ref.value, source: "USER PROVIDED TEXT", provenance: { method: "USER_PROVIDED" } });
  }

  async function addItem(artifact) {
    const duplicate = state.items.find((item) => item.artifact.hash === artifact.hash);
    if (duplicate) { state.selectedId = duplicate.id; setStatus("Artifact already exists in Research Queue."); renderAll(); return false; }
    const item = { id: artifact.id, artifact, status: "READY", graph: null, addedAt: new Date().toISOString() };
    state.items.push(item); state.selectedId = item.id; await persist(item); renderAll(); setStatus("READY — deterministic analysis available.");
    return true;
  }

  async function importPaper() {
    const file = $("research-paper-file").files[0], reference = $("research-paper-reference").value.trim();
    try {
      setStatus(file ? "IMPORTING / PARSING" : "DOWNLOADING / PARSING — content is read as data, never executed");
      const artifact = file ? await readPaperFile(file) : await resolveReference(reference);
      const added = await addItem(artifact);
      // addItem reports READY; a remote import also says what was read, and a
      // metadata-only import says why the content was not.
      const ingest = artifact.metadata && artifact.metadata.ingest;
      if (added && ingest && ingest.warning) setStatus(`METADATA ONLY — ${ingest.warning}`, true);
      else if (added && ingest && ingest.note) setStatus(`READY — ${ingest.note}`);
    }
    catch (error) { setStatus(error.message || "PAPER IMPORT ERROR", true); }
  }

  async function importModel() {
    const file = $("research-model-file").files[0], reference = $("research-model-reference").value.trim();
    try {
      setStatus("IMPORTING / PARSING");
      const artifact = file ? await readModelFile(file) : await Core.normalizeModelArtifact({ title: "User model description", format: "txt", rawData: reference, provenance: { method: "USER_PROVIDED" } });
      await addItem(artifact);
    } catch (error) { setStatus(error.code === "INVALID_MODEL_FILE" ? "INVALID MODEL FILE" : error.message || "MODEL IMPORT ERROR", true); }
  }

  async function analyze() {
    setStatus("ANALYZING — deterministic parser; external AI calls: 0");
    const analysedNow = [];
    for (const item of state.items) if ((!item.graph || item.graph.productionPipeline?.schema_version !== PRODUCTION_PIPELINE_SCHEMA) && item.status !== "ERROR") {
      item.status = "ANALYZED"; item.graph = await buildUnifiedGraph(item.artifact); await persist(item);
      analysedNow.push(item.id);
    }
    // Show what was just analysed — the paper the reader added last — rather
    // than whichever stored paper happens to be first in the queue.
    state.selectedId = analysedNow[analysedNow.length - 1] || state.selectedId || analyzedItems()[0]?.id; renderAll(); setStatus(`ANALYZED — ${analyzedItems().length} graph(s); external AI calls: 0`);
  }

  function compare() {
    const candidates = analyzedItems(), selected = currentItem();
    const target = candidates.find((item) => item.id === state.compareTargetId && item.id !== selected?.id) || candidates.find((item) => item.id !== selected?.id);
    const pair = [selected?.graph ? selected : null, target].filter(Boolean).slice(0, 2);
    const graphs = pair.map((item) => item.graph);
    if (graphs.length < 2) return;
    state.comparison = Core.compareGraphs(graphs); $("mapping-view").value = "Comparison"; $("mapping-mode").value = "Comparison";
    fitWorkspace(false); renderGraph(); broadcastWorkspaceState(); setStatus(`COMPARISON READY — ${state.comparison.shared.length} exact matches; human validation required.`);
  }

  function populateSelectors() {
    const artifact = $("mapping-artifact"), compareTarget = $("mapping-comparison-artifact"), layer = $("mapping-layer"), view = $("mapping-view"), time = $("mapping-time");
    artifact.textContent = "";
    if (!state.items.length) artifact.append(new Option("NO ARTIFACT", ""));
    state.items.forEach((item) => artifact.append(new Option(item.artifact.title, item.id)));
    artifact.disabled = !state.items.length; artifact.value = state.selectedId || "";
    if (compareTarget) {
      const options = analyzedItems().filter((entry) => entry.id !== state.selectedId);
      compareTarget.textContent = "";
      if (!options.length) compareTarget.append(new Option("NO SECOND ARTIFACT", ""));
      options.forEach((entry) => compareTarget.append(new Option(entry.artifact.title, entry.id)));
      if (!options.some((entry) => entry.id === state.compareTargetId)) state.compareTargetId = options[0]?.id || null;
      compareTarget.value = state.compareTargetId || ""; compareTarget.disabled = !options.length;
    }
    const item = currentItem(), types = item?.graph ? Array.from(new Set(item.graph.nodes.map((node) => node.type))) : [];
    layer.textContent = ""; layer.append(new Option("ALL AVAILABLE", "all")); types.forEach((type) => layer.append(new Option(type.toUpperCase(), type)));
    const phenomenonView = view.value === "Phenomenon";
    layer.disabled = !types.length || phenomenonView;
    $("mapping-mode").disabled = phenomenonView;
    view.querySelector('option[value="Comparison"]').disabled = analyzedItems().length < 2;
    const phenomenonSelect = $("mapping-phenomenon"), phenomena = item?.graph?.phenomena || [];
    if (phenomenonSelect) {
      phenomenonSelect.textContent = "";
      if (!phenomena.length) phenomenonSelect.append(new Option("PHENOMENON VIEW UNAVAILABLE", ""));
      phenomena.forEach((profile) => phenomenonSelect.append(new Option(profile.label, profile.phenomenon_id || profile.id)));
      const selected = currentPhenomenon(item);
      if (selected) { const selectedId=selected.phenomenon_id||selected.id;state.selectedPhenomena[item.id] = selectedId; phenomenonSelect.value = selectedId; }
      phenomenonSelect.disabled = !phenomena.length;
    }
    const phenomenon = currentPhenomenon(item), temporal = phenomenon?.temporal_requirement || phenomenon?.temporal_behavior;
    time.textContent = "";
    if (phenomenonView && temporal && temporal.value !== "UNKNOWN" && temporal.evidenceIds?.length) {
      time.append(new Option(temporal.value, temporal.value)); time.disabled = false;
    } else {
      time.append(new Option("NOT AVAILABLE FOR THIS ARTIFACT", "")); time.disabled = true;
    }
  }

  function selectAutoLayout(nodes, structure) {
    return Core.selectResearchLayout ? Core.selectResearchLayout(structure) : "Network";
  }

  function autoMeaningfulNodes(nodes) {
    const perType = new Map(), output = [];
    const limits = { equation: 24, theorem: 10, lemma: 10, proposition: 10, definition: 10, corollary: 8, proof: 12, conjecture: 8, hypothesis: 8, assumption: 8, variable: 12, parameter: 12, dataset: 8, reference: 0, unknown: 0 };
    nodes.filter((node) => (Core.nodeVisualPriority ? Core.nodeVisualPriority(node) : 4) <= 3).sort((a, b) => (Core.nodeVisualPriority ? Core.nodeVisualPriority(a) : 4) - (Core.nodeVisualPriority ? Core.nodeVisualPriority(b) : 4)).forEach((node) => {
      const count = perType.get(node.type) || 0, limit = limits[node.type] == null ? 12 : limits[node.type];
      if (count < limit && output.length < 52) { output.push(node); perType.set(node.type, count + 1); }
    });
    return output;
  }

  function graphLayout(nodes, mode, width, height, structure) {
    const center = { x: width / 2, y: height / 2 };
    const effectiveMode = mode === "AUTO" ? selectAutoLayout(nodes, structure) : mode;

    if (effectiveMode === "Network") {
      const columns = Math.max(3, Math.min(12, Math.floor((width - 80) / 105)));
      const rows = Math.max(1, Math.ceil(nodes.length / columns));
      const gapX = columns === 1 ? 0 : (width - 100) / (columns - 1), gapY = rows === 1 ? 0 : Math.min(100, (height - 100) / (rows - 1));
      return nodes.map((node, index) => ({ ...node, x: columns === 1 ? center.x : 50 + (index % columns) * gapX, y: rows === 1 ? center.y : 50 + Math.floor(index / columns) * gapY }));
    }

    if (effectiveMode === "FLOW") {
      const tierFor = (node) => {
        if (node.type === "document" || node.type === "model") return 0;
        if (["definition", "conjecture", "hypothesis", "assumption", "observation", "dataset"].includes(node.type)) return 1;
        if (["lemma", "proposition", "theorem", "corollary", "method"].includes(node.type)) return 2;
        if (["equation", "proof", "result", "validation", "limitation"].includes(node.type)) return 3;
        return 4;
      };
      const tiers = [[], [], [], [], []];
      nodes.forEach((node) => tiers[tierFor(node)].push(node));
      const tierY = [0.09, 0.25, 0.42, 0.61, 0.84].map((ratio) => height * ratio);
      const output = [];
      tiers.forEach((group, tier) => {
        const capacity = tier === 0 ? 1 : Math.min(8, Math.max(3, Math.floor((width - 80) / 90)));
        group.forEach((node, i) => {
          const row = Math.floor(i / capacity), rowStart = row * capacity, rowCount = Math.min(capacity, group.length - rowStart), column = i % capacity;
          const gap = rowCount === 1 ? 0 : Math.min(rowCount <= 4 ? 120 : 105, (width - 80) / (rowCount - 1));
          const x = rowCount === 1 ? center.x : center.x - ((rowCount - 1) * gap) / 2 + column * gap;
          output.push({ ...node, x, y: tierY[tier] + row * 65 });
        });
      });
      return output;
    }

    if (effectiveMode === "DEPENDENCY") {
      const colFor = (node) => {
        if (node.type === "input") return 0;
        if (node.type === "variable" || node.type === "parameter") return 1;
        if (node.type === "document" || node.type === "model" || node.type === "equation") return 2;
        if (node.type === "method" || node.type === "result") return 3;
        if (node.type === "output") return 4;
        return 2;
      };
      const colX = [0.08, 0.27, 0.5, 0.73, 0.92].map((ratio) => width * ratio);
      const cols = [[], [], [], [], []];
      nodes.forEach((node) => cols[colFor(node)].push(node));
      const output = [];
      cols.forEach((group, col) => {
        const count = group.length;
        group.forEach((node, i) => {
          const y = count === 1 ? center.y : center.y - ((count - 1) * 80) / 2 + i * 80;
          output.push({ ...node, x: colX[col], y });
        });
      });
      return output;
    }

    if (effectiveMode === "CLUSTER") {
      const clusterAngle = { variable: 270, equation: 30, method: 150, result: 210, reference: 330 };
      const clusterR = 220, subR = 55;
      const clusters = {};
      const rootNodes = [];
      nodes.forEach((node) => {
        if (node.type === "document" || node.type === "model") { rootNodes.push(node); return; }
        const key = clusterAngle[node.type] != null ? node.type : null;
        if (key) { if (!clusters[key]) clusters[key] = []; clusters[key].push(node); }
        else { if (!clusters._misc) clusters._misc = []; clusters._misc.push(node); }
      });
      const output = [];
      rootNodes.forEach((node) => output.push({ ...node, x: center.x, y: center.y }));
      Object.entries(clusterAngle).forEach(([type, angleDeg]) => {
        const group = clusters[type] || [];
        const rad = (angleDeg * Math.PI) / 180;
        const cx = center.x + Math.cos(rad) * clusterR;
        const cy = center.y + Math.sin(rad) * clusterR;
        group.forEach((node, i) => {
          const a = (Math.PI * 2 * i) / Math.max(1, group.length);
          const r = group.length === 1 ? 0 : subR;
          output.push({ ...node, x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
        });
      });
      (clusters._misc || []).forEach((node, i) => {
        const a = (Math.PI * 2 * i) / Math.max(1, (clusters._misc || []).length);
        output.push({ ...node, x: center.x + Math.cos(a) * (clusterR * 0.5), y: center.y + Math.sin(a) * (clusterR * 0.5) });
      });
      return output;
    }

    // Neutral Sphere (radial/orbit) — default
    const bands = { document: 0, model: 0, variable: 1, input: 1, parameter: 1, equation: 2, method: 2, unknown: 2, result: 3, output: 3, reference: 3, limitation: 3, dataset: 2 };
    const grouped = new Map(); nodes.forEach((node) => { const band = bands[node.type] ?? 2; if (!grouped.has(band)) grouped.set(band, []); grouped.get(band).push(node); });
    const output = [];
    (grouped.get(0) || []).forEach((node) => output.push({ ...node, ...center }));
    let radius = 105;
    [1, 2, 3].forEach((band) => {
      const remaining = [...(grouped.get(band) || [])];
      while (remaining.length) {
        const capacity = Math.max(8, Math.floor((Math.PI * 2 * radius) / 58));
        const ring = remaining.splice(0, capacity);
        ring.forEach((node, index) => {
          const angle = (Math.PI * 2 * index / ring.length) - Math.PI / 2;
          output.push({ ...node, x: center.x + Math.cos(angle) * radius, y: center.y + Math.sin(angle) * radius });
        });
        radius = Math.min(Math.min(width, height) * 0.455, radius + 57);
      }
      radius = Math.min(Math.min(width, height) * 0.455, radius + 24);
    });
    return output;
  }

  function graphDisplayLabel(node, typeIndex) {
    const source = String(node.label || "").replace(/\s+/g, " ").trim();
    const number = typeIndex + 1;
    if (node.type === "equation") return `Eq. ${number} candidate`;
    if (["definition", "lemma", "theorem", "proposition", "corollary", "proof", "conjecture", "hypothesis", "assumption"].includes(node.type)) return source;
    if (node.type === "reference") {
      const author = source.match(/^\s*(?:\[?\d+\]?\s*)?([A-Z][A-Za-z'’-]+)/)?.[1] || null;
      const year = source.match(/\b(?:18|19|20)\d{2}\b/)?.[0] || null;
      return author && year ? `${author} · ${year}` : year ? `Reference · ${year}` : `Reference ${number}`;
    }
    if (node.type === "variable" || node.type === "parameter" || node.type === "input" || node.type === "output") {
      return source.length <= 16 ? source : `${node.type[0].toUpperCase()}${node.type.slice(1)} ${number}`;
    }
    if (node.type === "document" || node.type === "model") return source.length > 34 ? `${source.slice(0, 33)}…` : source;
    if (source.length <= 24) return source;
    const typeName = node.type === "unknown" ? "Structure" : `${node.type[0].toUpperCase()}${node.type.slice(1)}`;
    return `${typeName} ${number}`;
  }

  function svgElement(name, attrs, text) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", name);
    Object.entries(attrs || {}).forEach(([key, value]) => element.setAttribute(key, String(value)));
    if (text != null) element.textContent = String(text);
    return element;
  }

  function phenomenonEvidenceKeys(component, graph) {
    return (component?.evidenceIds || []).map((id) => evidenceKey(graph.evidence.find((item) => item.id === id))).filter(Boolean);
  }

  function selectPhenomenonComponent(component, profile, graph, svg) {
    svg.querySelectorAll(".is-selected").forEach((element) => element.classList.remove("is-selected"));
    svg.querySelector(`[data-phenomenon-component="${CSS.escape(component.id)}"]`)?.classList.add("is-selected");
    state.linkedEvidenceKeys = phenomenonEvidenceKeys(component, graph);
    emitSharedScientificState();
    const evidence = graph.evidence.find((item) => component.evidenceIds?.includes(item.id));
    renderEvidence({ label: component.label, type: `phenomenon ${component.type}`, status: component.status, evidenceIds: component.evidenceIds }, evidence, graph.artifact);
    broadcastWorkspaceState();
  }

  function addPhenomenonComponent(svg, scene, component, graph, x, y, width) {
    const group = svgElement("g", { class: "phenomenon-component", transform: `translate(${x} ${y})`, tabindex: "0", role: "button", "aria-label": `${component.type}: ${component.label}`, "data-phenomenon-component": component.id });
    const keys = phenomenonEvidenceKeys(component, graph);
    if (state.linkedEvidenceKeys.some((key) => keys.includes(key))) group.classList.add("is-cross-linked");
    group.append(svgElement("rect", { x: -(width || 170) / 2, y: -28, width: width || 170, height: 56, rx: 7 }), svgElement("text", { y: -2, class: "phenomenon-component-label" }, component.label), svgElement("text", { y: 16, class: "phenomenon-component-status" }, `${component.status} · EVIDENCE LINKED`));
    const select = () => selectPhenomenonComponent(component, currentPhenomenon(currentItem()), graph, svg);
    group.addEventListener("click", select);
    group.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(); } });
    scene.append(group);
  }

  function drawFlowPhenomenon(svg, scene, profile) {
    const hasTransition = profile.state_transition?.value !== "UNKNOWN" || profile.components.some((component) => component.type === "transition");
    scene.append(svgElement("rect", { x: 74, y: 170, width: 852, height: 345, rx: 18, class: "phenomenon-flow-domain" }));
    if (hasTransition) scene.append(svgElement("line", { x1: 655, y1: 190, x2: 655, y2: 495, class: "phenomenon-transition-boundary" }));
    [230, 285, 340, 395, 450].forEach((y, index) => {
      const bend = index % 2 ? 14 : -14;
      const stateClass = hasTransition ? (index < 3 ? " is-smooth" : " is-unstable") : "";
      scene.append(svgElement("path", { d: `M 115 ${y} C 285 ${y + bend}, 470 ${y - bend}, 620 ${y} S 790 ${y + 70 - index * 20}, 875 ${y + (index - 2) * 18}`, class: `phenomenon-streamline${stateClass}`, "marker-end": "url(#phenomenon-arrow)" }));
    });
    if (profile.renderer_type === "VECTOR_FIELD") {
      [[210,255],[335,320],[460,410],[725,260],[800,390]].forEach(([x,y]) => scene.append(svgElement("line", { x1:x, y1:y, x2:x+54, y2:y-12, class:"phenomenon-vector", "marker-end":"url(#phenomenon-arrow)" })));
    }
    scene.append(svgElement("text", { x: 210, y: 205, class: "phenomenon-region-label" }, hasTransition ? "SOURCE-DESCRIBED SMOOTH FLOW" : "CONCEPTUAL FLOW DOMAIN"));
    if (hasTransition) scene.append(svgElement("text", { x: 700, y: 205, class: "phenomenon-region-label" }, "SOURCE-DESCRIBED INSTABILITY / LIMIT"));
  }

  function drawSurfacePhenomenon(svg, scene, profile) {
    const hasLocalGlobal = profile.components.some((component) => component.type === "surface") && profile.components.some((component) => component.type === "region");
    const hasDeformation = profile.state_transition?.value !== "UNKNOWN" && /deformation|topology change/i.test(profile.state_transition.value);
    scene.append(svgElement("ellipse", { cx: 500, cy: 345, rx: 255, ry: 205, class: "phenomenon-surface-body" }));
    [-105, -52, 0, 52, 105].forEach((offset) => scene.append(svgElement("ellipse", { cx: 500, cy: 345, rx: Math.max(70, 255 - Math.abs(offset) * 0.55), ry: Math.max(22, 205 - Math.abs(offset) * 1.45), class: "phenomenon-surface-grid", transform: `rotate(${offset / 7} 500 345)` })));
    if (hasDeformation) scene.append(svgElement("path", { d: "M335 255 C420 190 555 205 645 272 C705 318 692 407 625 458 C530 530 388 491 322 410 C280 359 291 297 335 255Z", class: "phenomenon-deformation-outline" }));
    if (hasLocalGlobal) {
      scene.append(svgElement("path", { d: "M360 280 C395 245 438 245 465 278 C485 304 475 340 440 355 C400 372 356 348 345 316Z", class: "phenomenon-local-patch" }));
      scene.append(svgElement("path", { d: "M585 372 C618 344 666 350 683 386 C697 417 668 446 628 448 C593 449 566 416 585 372Z", class: "phenomenon-local-patch" }));
    }
    scene.append(svgElement("text", { x: 500, y: 116, class: "phenomenon-region-label", "text-anchor": "middle" }, profile.carrier_type.value === "SPHERE" ? "CONCEPTUAL CLOSED SPHERICAL SURFACE" : "CONCEPTUAL GLOBAL FORM / MANIFOLD"));
    scene.append(svgElement("text", { x: 500, y: 574, class: "phenomenon-region-label", "text-anchor": "middle" }, hasLocalGlobal ? "SOURCE-DESCRIBED LOCAL / GLOBAL RELATION" : "NO SOURCE COORDINATES OR METRIC"));
  }

  function drawStateSpacePhenomenon(svg, scene, profile) {
    const types = new Set(profile.components.map((component) => component.id.split("-").pop()));
    const regions = [[85, types.has("order") ? "SOURCE-DESCRIBED ORDER" : "SCHEMATIC STATE A", "ordered"], [365, types.has("transition") ? "SOURCE-DESCRIBED RELATION" : "SCHEMATIC RELATION", "transition"], [645, types.has("disorder") ? "SOURCE-DESCRIBED DISORDER" : "SCHEMATIC STATE B", "disordered"]];
    regions.forEach(([x, label, kind]) => {
      scene.append(svgElement("rect", { x, y: 190, width: 270, height: 330, rx: 14, class: `phenomenon-state-region is-${kind}` }));
      scene.append(svgElement("text", { x: x + 135, y: 220, class: "phenomenon-region-label", "text-anchor": "middle" }, label));
    });
    [0,1,2,3,4].forEach((index) => scene.append(svgElement("path", { d: `M115 ${285 + index * 42} C170 ${260 + index * 45}, 245 ${310 + index * 36}, 325 ${280 + index * 43}`, class: "phenomenon-order-line" })));
    [[690,278],[745,315],[820,270],[870,365],[710,420],[785,455],[855,440],[670,360]].forEach(([cx,cy], index) => scene.append(svgElement("circle", { cx, cy, r: 5 + index % 3, class: "phenomenon-disorder-point" })));
    scene.append(svgElement("path", { d: "M390 455 C430 285 520 270 610 455", class: "phenomenon-transition-curve" }));
    scene.append(svgElement("text", { x:500, y:125, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL STATE RELATION · NOT PHASE-SPACE DATA"));
  }

  function drawEarthPhenomenon(svg, scene, profile) {
    scene.append(svgElement("circle", { cx: 430, cy: 350, r: 215, class: "phenomenon-earth-body" }));
    [-120,-60,0,60,120].forEach((offset) => scene.append(svgElement("ellipse", { cx:430, cy:350, rx:Math.max(35,215-Math.abs(offset)*0.95), ry:215, class:"phenomenon-earth-grid", transform:`rotate(${offset / 4} 430 350)` })));
    [-90,-45,0,45,90].forEach((offset) => scene.append(svgElement("ellipse", { cx:430, cy:350+offset, rx:Math.sqrt(Math.max(0,215*215-offset*offset)), ry:Math.max(18,42-Math.abs(offset)/4), class:"phenomenon-earth-grid" })));
    const variables = String(profile.observable_variables.value || "UNKNOWN").split(" / ").filter((value) => value !== "UNKNOWN").slice(0,5);
    variables.forEach((value,index) => { scene.append(svgElement("line", { x1:650, y1:245+index*62, x2:710, y2:245+index*62, class:"phenomenon-callout-line" })); scene.append(svgElement("text", { x:725, y:250+index*62, class:"phenomenon-variable-label" }, value.toUpperCase())); });
    scene.append(svgElement("text", { x:430, y:105, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL EARTH DOMAIN · NOT GEOGRAPHIC MAPPING"));
  }

  function drawLayeredPhenomenon(svg, scene) {
    [230,190,150,110].forEach((radius,index) => scene.append(svgElement("circle", { cx:500, cy:350, r:radius, class:`phenomenon-shell-layer layer-${index}` })));
    scene.append(svgElement("line", { x1:500, y1:120, x2:500, y2:580, class:"phenomenon-boundary-axis" }));
    scene.append(svgElement("text", { x:500, y:90, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL LAYER SCHEMATIC · COUNT NOT TO SCALE"));
  }

  function drawFieldPhenomenon(svg, scene) {
    scene.append(svgElement("rect", { x:125, y:175, width:750, height:360, rx:12, class:"phenomenon-field-domain" }));
    [0,1,2,3,4,5].forEach((index) => scene.append(svgElement("path", { d:`M165 ${235+index*48} C300 ${185+index*55}, 470 ${285+index*32}, 835 ${215+index*52}`, class:"phenomenon-contour-line" })));
    scene.append(svgElement("text", { x:500, y:125, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL FIELD · NO FABRICATED VALUES"));
  }

  function drawWavePhenomenon(svg, scene) {
    scene.append(svgElement("line", { x1:100, y1:360, x2:900, y2:360, class:"phenomenon-wave-axis" }));
    scene.append(svgElement("path", { d:"M100 360 C150 210 200 210 250 360 S350 510 400 360 S500 210 550 360 S650 510 700 360 S800 210 900 360", class:"phenomenon-wave-path" }));
    scene.append(svgElement("text", { x:500, y:125, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL WAVEFORM · NOT SOURCE PARAMETERS"));
  }

  function drawTrajectoryPhenomenon(svg, scene) {
    scene.append(svgElement("path", { d:"M130 500 C230 160 480 600 610 260 S830 135 895 345", class:"phenomenon-trajectory-path", "marker-end":"url(#phenomenon-arrow)" }));
    [[130,500],[335,345],[610,260],[895,345]].forEach(([cx,cy],index) => { scene.append(svgElement("circle", { cx, cy, r:12, class:"phenomenon-trajectory-state" })); scene.append(svgElement("text", { x:cx, y:cy+32, class:"phenomenon-region-label", "text-anchor":"middle" }, `SCHEMATIC ${index+1}`)); });
    scene.append(svgElement("text", { x:500, y:125, class:"phenomenon-region-label", "text-anchor":"middle" }, "CONCEPTUAL PATH · NOT SOURCE COORDINATES"));
  }

  function renderPhenomenonControls(item, profile) {
    const controls = $("mapping-phenomenon-controls");
    if (!controls) return;
    const isView = $("mapping-view").value === "Phenomenon";
    controls.hidden = !isView;
    if (!isView) return;
    $("mapping-phenomenon-carrier").textContent = profile?.carrier_type?.value || "UNKNOWN";
    const earthKey = profile ? `${item.id}:${profile.id}` : "";
    const userMapped = Boolean(state.userEarthMappings[earthKey]);
    $("mapping-phenomenon-representation").textContent = userMapped ? "USER-MAPPED" : profile?.representation?.value || "UNKNOWN";
    $("mapping-phenomenon-evidence").textContent = profile?.evidenceIds?.length ? `${profile.evidenceIds.length} LINK${profile.evidenceIds.length === 1 ? "" : "S"}` : "UNAVAILABLE";
    const mapButton = $("mapping-map-earth");
    const eligible = Boolean(profile && Core.isEarthMappingEligible?.(profile) && profile.carrier_type.value !== "EARTH");
    mapButton.hidden = !eligible || userMapped;
  }

  function renderPhenomenonView(viewport, item, graph) {
    const profile = phenomenonDisplayProfile(currentPhenomenon(item), graph);
    renderPhenomenonControls(item, profile);
    if (!profile) {
      const empty = document.createElement("div"); empty.className = "mapping-empty-state";
      empty.innerHTML = "<strong>PHENOMENON VIEW UNAVAILABLE</strong><p>The source does not contain enough explicit spatial, physical, field, flow, trajectory, wave, layer, or topology structure.</p><span>NO PHYSICAL REPRESENTATION WAS INVENTED</span>";
      viewport.append(empty); updatePhenomenonStatus(item, graph, null, "UNAVAILABLE"); renderResearchProfile(graph); return;
    }
    const earthKey = `${item.id}:${profile.id}`, userEarthMapping = Boolean(state.userEarthMappings[earthKey]);
    const renderer = Core.selectPhenomenonRenderer(profile, { userEarthMapping });
    const svg = svgElement("svg", { class: "phenomenon-svg", viewBox: "0 0 1000 720", role: "img", "aria-label": `${profile.label} ${renderer.toLowerCase()} phenomenon view`, "data-phenomenon-renderer": renderer });
    const defs = svgElement("defs");
    const marker = svgElement("marker", { id:"phenomenon-arrow", markerWidth:8, markerHeight:8, refX:7, refY:3, orient:"auto" }); marker.append(svgElement("path", { d:"M0,0 L0,6 L8,3 z", class:"phenomenon-arrow-head" })); defs.append(marker); svg.append(defs);
    const scene = svgElement("g", { class: "phenomenon-scene" }); svg.append(scene);
    scene.append(svgElement("text", { x:50, y:55, class:"phenomenon-title" }, `${profile.label} · ${renderer.replace(/_/g," ")}`));
    scene.append(svgElement("text", { x:50, y:82, class:"phenomenon-subtitle" }, `CONCEPTUAL SCHEMATIC · SOURCE STATUS: ${userEarthMapping ? "USER-MAPPED" : profile.representation.value} · ${profile.status} · NOT VERIFIED FACT`));
    if (renderer === "FLOW" || renderer === "VECTOR_FIELD") drawFlowPhenomenon(svg, scene, profile);
    else if (renderer === "SURFACE" || renderer === "SPHERE") drawSurfacePhenomenon(svg, scene, profile);
    else if (renderer === "STATE_SPACE") drawStateSpacePhenomenon(svg, scene, profile);
    else if (renderer === "EARTH") drawEarthPhenomenon(svg, scene, profile);
    else if (renderer === "LAYERED_SHELL") drawLayeredPhenomenon(svg, scene);
    else if (renderer === "FIELD") drawFieldPhenomenon(svg, scene);
    else if (renderer === "WAVE") drawWavePhenomenon(svg, scene);
    else if (renderer === "TRAJECTORY") drawTrajectoryPhenomenon(svg, scene);
    else drawFieldPhenomenon(svg, scene);
    const positions = profile.components.length <= 3 ? [[220,625],[500,625],[780,625]] : [[150,610],[385,610],[620,610],[850,610]];
    profile.components.slice(0,4).forEach((component,index) => addPhenomenonComponent(svg, scene, component, graph, positions[index]?.[0] || 500, positions[index]?.[1] || 625, profile.components.length <= 3 ? 210 : 190));
    scene.append(svgElement("text", { x:950, y:690, class:"phenomenon-data-status", "text-anchor":"end" }, profile.data_availability.value));
    viewport.append(svg); updatePhenomenonStatus(item, graph, profile, renderer); renderResearchProfile(graph);
  }

  function updatePhenomenonStatus(item, graph, profile, renderer) {
    const label = $("mapping-state-label"), badge = $("mapping-structure-badge"), summary = $("mapping-graph-summary");
    label.textContent = profile ? "PHENOMENON" : "PHENOMENON UNAVAILABLE"; label.className = profile ? "status-pill status-cyan" : "status-pill status-muted";
    if (profile) {
      badge.hidden = false; badge.textContent = `PHENOMENON: ${profile.label} · ${profile.phenomenon_type.value} · ${profile.status}`;
      summary.textContent = `${renderer.replace(/_/g," ")} · carrier: ${profile.carrier_type.value} · ${profile.representation.value} · ${profile.data_availability.value} · ${profile.evidenceIds.length} evidence links`;
    } else {
      badge.hidden = false; badge.textContent = "PHENOMENON VIEW UNAVAILABLE · UNKNOWN";
      summary.textContent = `${graph.nodes.length} structural nodes remain available · no defensible phenomenon renderer selected`;
    }
  }

  function renderGraph() {
    const viewport = $("mapping-viewport"), item = currentItem(), graph = item?.graph;
    const Palette = window.PCSVisualizationPalette;
    if (Palette) Palette.applyStructure(viewport, Palette.load("structure"));
    const cameraPad = $("mapping-camera-pad");
    const structureOrbitActive = state.structureSpace.active && $("mapping-view")?.value === "Structure";
    updateStructureSpaceControls();
    if ($("mapping-view").value !== "Phenomenon") $("mapping-phenomenon-controls").hidden = true;
    viewport.textContent = "";
    if (cameraPad) viewport.append(cameraPad);
    viewport.dataset.graphState = graph ? (state.comparison && $("mapping-view").value === "Comparison" ? "comparison" : item.artifact.type) : "empty";
    const panelState = Core.graphPanelState(item);
    if (panelState.kind !== "GRAPH") {
      const empty = document.createElement("div"); empty.className = "mapping-empty-state";
      empty.innerHTML = panelState.kind === "NOT_ANALYZED"
        ? `<strong>NOT ANALYZED</strong><p>${Core.escapeHtml(panelState.artifactName || "This artifact")} is in the queue but has not been analyzed, so it has no research graph and no profile.</p><span>NO VALIDATED SPATIAL MAPPING</span>`
        : "<strong>NO ARTIFACT LOADED</strong><p>Import and analyze a paper or model to render its PCS Research Graph.</p><span>NO VALIDATED SPATIAL MAPPING</span>";
      viewport.append(empty); updateGraphStatus(null);
      // Every other exit from this function renders the two profile panels.
      // This one used to return without them, so the panels kept the last
      // analyzed artifact's content — its fields, its evidence quotes and its
      // page locators — under the newly selected artifact's name. A profile
      // attributed to the wrong source is worse than an empty one, and it was
      // reachable by selecting any queued-but-unanalyzed artifact.
      renderResearchProfile(panelState.profileGraph);
      renderMathematicalProfile(panelState.profileGraph);
      return;
    }
    if ($("mapping-view").value === "Phenomenon") { renderPhenomenonView(viewport, item, graph); return; }
    const canvas = workspaceBounds(viewport), canvasWidth = canvas.width, canvasHeight = canvas.height;
    if (graph.analysis?.state === "METADATA_ONLY" || graph.analysis?.state === "INSUFFICIENT_STRUCTURE") {
      const empty = document.createElement("div"); empty.className = "mapping-empty-state";
      const metadataOnly = graph.analysis.state === "METADATA_ONLY";
      // Short source text also lands in METADATA_ONLY. Its content was read,
      // so the panel must not say that only metadata exists.
      const sourceChars = String(item.artifact.text || "").trim().length;
      const contentRead = metadataOnly && sourceChars > 0 && String(item.artifact.provenance?.method || "").toUpperCase() !== "METADATA" && !/METADATA/.test(String(item.artifact.source || ""));
      empty.innerHTML = `<strong>${contentRead ? "SOURCE TOO SHORT FOR A STRUCTURE" : metadataOnly ? "METADATA ONLY" : "INSUFFICIENT STRUCTURE FOR VISUALIZATION"}</strong><p>${contentRead ? `The source text was read (${sourceChars} characters) but is too short for defensible structural nodes. No artificial graph was generated.` : metadataOnly ? (item.artifact.metadata?.ingest?.warning ? Core.escapeHtml(item.artifact.metadata.ingest.warning) : "Only bibliographic metadata is available. Import the paper text or PDF to build a research structure.") : "Source text exists, but no defensible structural nodes were extracted. No artificial graph was generated."}</p><span>EXTERNAL AI CALLS: 0</span>`;
      viewport.append(empty);
      const structure = Core.classifyResearchStructure(graph);
      updateGraphStatus({ graph, visibleNodes: graph.nodes.length, visibleEdges: graph.edges.length, item, structure, autoViewActive: false, totalNodeCount: graph.nodes.length });
      renderResearchProfile(graph); return;
    }
    const selectedLayer = $("mapping-layer").value || "all", mode = $("mapping-mode").value;
    const isComparisonMode = state.comparison && $("mapping-view").value === "Comparison";
    const structure = (!isComparisonMode && Core.classifyResearchStructure && item.graph) ? Core.classifyResearchStructure(item.graph) : null;
    let nodes = graph.nodes.filter((node) => selectedLayer === "all" || node.type === selectedLayer || node.id === graph.nodes[0].id);
    let edges = graph.edges.filter((edge) => nodes.some((node) => node.id === edge.source) && nodes.some((node) => node.id === edge.target));
    let totalNodeCount = graph.nodes.length;
    let autoFilteredCount = nodes.length;
    let autoViewActive = false;
    if (mode === "AUTO" && !isComparisonMode && !structureOrbitActive && totalNodeCount >= 20) {
      autoViewActive = true;
      nodes = autoMeaningfulNodes(nodes);
      edges = edges.filter((edge) => nodes.some((n) => n.id === edge.source) && nodes.some((n) => n.id === edge.target));
      autoFilteredCount = nodes.length;
    }
    if (structureOrbitActive && !isComparisonMode && state.selectedNodes[item.id] && state.structureSpace.inspection !== "ALL" && StructureSpace) {
      const hops = state.structureSpace.inspection === "2-HOP" ? 2 : 1;
      const visibleIds = StructureSpace.neighborhood(graph.edges, state.selectedNodes[item.id], hops);
      nodes = nodes.filter((node) => visibleIds.has(node.id));
      edges = edges.filter((edge) => visibleIds.has(edge.source) && visibleIds.has(edge.target));
      autoFilteredCount = nodes.length;
    }
    if (isComparisonMode) {
      const allGraphs = comparisonItems().map((entry) => entry.graph);
      const allNodes = [], allEdges = [];
      const regions = Workspace ? Workspace.comparisonRegions(canvasWidth, canvasHeight) : [{ x: 0, width: canvasWidth / 2 - 20, height: canvasHeight }, { x: canvasWidth / 2 + 20, width: canvasWidth / 2 - 20, height: canvasHeight }];
      allGraphs.forEach((g, gi) => {
        const structure_g = Core.classifyResearchStructure ? Core.classifyResearchStructure(g) : null;
        const comparisonLayout = mode === "Comparison" ? "AUTO" : mode;
        const visible = autoMeaningfulNodes(g.nodes).slice(0, 35);
        const region = regions[gi] || regions[0];
        const positioned_g = graphLayout(visible.length ? visible : g.nodes.slice(0, 35), comparisonLayout, region.width, region.height, structure_g);
        positioned_g.forEach((n) => allNodes.push({ ...n, x: n.x + region.x }));
        allEdges.push(...g.edges.slice(0, 34));
      });
      nodes = allNodes; edges = allEdges;
      totalNodeCount = allGraphs.reduce((sum, candidate) => sum + candidate.nodes.length, 0);
      autoFilteredCount = nodes.length;
      state.comparison.shared.forEach((match, index) => edges.push({ id: `comparison-${index}`, source: match.leftNode, target: match.rightNode, type: "EXACT MATCH", comparison: true }));
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.classList.add("research-graph-svg"); svg.setAttribute("viewBox", `0 0 ${canvasWidth} ${canvasHeight}`); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `${item.artifact.type} research graph`); svg.dataset.canvasWidth = String(canvasWidth); svg.dataset.canvasHeight = String(canvasHeight);
    const effectiveLayout = mode === "AUTO" ? selectAutoLayout(nodes, structure) : mode;
    const directionalRelations = new Set(["depends_on", "derived_from", "measures", "input_to", "output_of", "supports", "proves"]);
    const useArrows = edges.some((edge) => directionalRelations.has(edge.type));
    if (useArrows) {
      const defs = document.createElementNS(svg.namespaceURI, "defs");
      const marker = document.createElementNS(svg.namespaceURI, "marker");
      marker.setAttribute("id", "pcs-arrow"); marker.setAttribute("markerWidth", "8"); marker.setAttribute("markerHeight", "8"); marker.setAttribute("refX", "7"); marker.setAttribute("refY", "3"); marker.setAttribute("orient", "auto");
      const path = document.createElementNS(svg.namespaceURI, "path"); path.setAttribute("d", "M0,0 L0,6 L8,3 z"); path.setAttribute("fill", Palette ? Palette.hexToRgba(Palette.load("structure").edge, 0.6) : "rgba(123,195,239,0.6)");
      marker.append(path); defs.append(marker); svg.append(defs);
    }
    const scene = document.createElementNS(svg.namespaceURI, "g"); scene.setAttribute("transform", structureOrbitActive ? "translate(0 0) scale(1)" : `translate(${state.viewport.x} ${state.viewport.y}) scale(${state.viewport.scale})`); svg.append(scene);
    let positioned = isComparisonMode ? nodes : graphLayout(nodes, mode, canvasWidth, canvasHeight, structure);
    if (structureOrbitActive && !isComparisonMode && StructureSpace) positioned = StructureSpace.projectNodes(positioned, canvasWidth, canvasHeight, state.structureSpace.camera).sort((a, b) => a.layoutDepth - b.layoutDepth);
    const byId = new Map(positioned.map((node) => [node.id, node]));
    edges.forEach((edge) => {
      const a = byId.get(edge.source), b = byId.get(edge.target); if (!a || !b) return;
      const line = document.createElementNS(svg.namespaceURI, "line"); line.setAttribute("x1", a.x); line.setAttribute("y1", a.y); line.setAttribute("x2", b.x); line.setAttribute("y2", b.y);
      line.dataset.source = edge.source; line.dataset.target = edge.target; line.classList.add("research-graph-edge");
      if (edge.comparison) line.classList.add("is-comparison");
      if (useArrows && !edge.comparison && directionalRelations.has(edge.type)) { line.classList.add(effectiveLayout === "FLOW" ? "is-flow" : "is-dependency"); line.setAttribute("marker-end", "url(#pcs-arrow)"); }
      scene.append(line);
    });
    const typeCounts = new Map();
    const showAllLabels = totalNodeCount < 25;
    positioned.forEach((node) => {
      const typeIndex = typeCounts.get(node.type) || 0; typeCounts.set(node.type, typeIndex + 1);
      const isRoot = node.type === "document" || node.type === "model";
      const tier = Core.nodeVisualPriority ? Core.nodeVisualPriority(node) : 4;
      const showLabel = isRoot || node.type === "equation" || node.type === "method" || node.type === "result" || node.type === "limitation" || ((node.type === "variable" || node.type === "parameter" || node.type === "input" || node.type === "output") && typeIndex < 10) || ((node.type === "reference" || node.type === "unknown" || node.type === "dataset") && typeIndex < 6);
      const comparisonLabel = isRoot || tier <= 1 || ["observation", "dataset", "method", "validation", "result", "proof"].includes(node.type) || (node.type === "equation" && typeIndex < 1);
      const effectiveLabelVisible = isComparisonMode ? comparisonLabel : (mode === "AUTO" && !showAllLabels) ? (tier <= 2) : showLabel;
      const group = document.createElementNS(svg.namespaceURI, "g"); group.classList.add("research-graph-node", `node-${node.type}`, `node-tier-${tier}`); if (effectiveLabelVisible) group.classList.add("is-label-visible"); if (state.selectedNodes[item.id] === node.id) group.classList.add("is-selected"); group.dataset.nodeId = node.id; group.setAttribute("transform", `translate(${node.x} ${node.y})${structureOrbitActive ? ` scale(${Math.max(0.72, Math.min(1.22, node.perspective || 1))})` : ""}`); group.setAttribute("tabindex", "0"); group.setAttribute("role", "button"); group.setAttribute("aria-label", `${node.type}: ${node.label}`);
      const nodeEvidenceKeys = (node.evidenceIds || []).map((id) => evidenceKey(graph.evidence.find((entry) => entry.id === id))).filter(Boolean);
      if (state.linkedEvidenceKeys.some((key) => nodeEvidenceKeys.includes(key))) group.classList.add("is-cross-linked");
      let r, labelY;
      if (isComparisonMode) {
        r = isRoot ? 38 : node.type === "equation" ? 25 : node.type === "variable" || node.type === "parameter" ? 23 : 21;
      } else {
        r = tier === 1 ? 40 : tier === 2 ? 28 : tier === 3 ? 22 : 16;
      }
      labelY = r + 17;
      const circle = document.createElementNS(svg.namespaceURI, "circle"); circle.setAttribute("r", String(r));
      const label = document.createElementNS(svg.namespaceURI, "text"); label.setAttribute("y", String(labelY));
      const displayLabel = graphDisplayLabel(node, typeIndex); label.textContent = isComparisonMode && isRoot && displayLabel.length > 22 ? `${displayLabel.slice(0, 21)}…` : displayLabel;
      const title = document.createElementNS(svg.namespaceURI, "title"); title.textContent = `${node.type}: ${node.label}`;
      group.append(circle, label, title); const select = () => selectNode(node, graph, svg); group.addEventListener("click", select); group.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") select(); }); scene.append(group);
    });
    let dragging = false, last = null;
    svg.addEventListener("wheel", (event) => { event.preventDefault(); if (structureOrbitActive && StructureSpace) StructureSpace.zoomCamera(state.structureSpace.camera, event.deltaY); else state.viewport.scale = Math.max(0.5, Math.min(2.5, state.viewport.scale * (event.deltaY > 0 ? 0.9 : 1.1))); renderGraph(); broadcastWorkspaceState(); }, { passive: false });
    svg.addEventListener("pointerdown", (event) => {
      if (event.target.closest(".research-graph-node")) return; dragging = true; last = { x: event.clientX, y: event.clientY };
      if (structureOrbitActive && StructureSpace) {
        const orbitMove = (moveEvent) => { if (!dragging) return; const dx = moveEvent.clientX - last.x, dy = moveEvent.clientY - last.y; last = { x: moveEvent.clientX, y: moveEvent.clientY }; if (moveEvent.shiftKey) StructureSpace.panCamera(state.structureSpace.camera, dx, dy); else StructureSpace.rotateCamera(state.structureSpace.camera, dx, dy); renderGraph(); };
        const orbitEnd = () => { dragging = false; window.removeEventListener("pointermove", orbitMove); broadcastWorkspaceState(); };
        window.addEventListener("pointermove", orbitMove); window.addEventListener("pointerup", orbitEnd, { once: true });
      } else svg.setPointerCapture(event.pointerId);
    });
    svg.addEventListener("pointermove", (event) => { if (!dragging || structureOrbitActive) return; const dx = event.clientX - last.x, dy = event.clientY - last.y; last = { x: event.clientX, y: event.clientY }; state.viewport.x += dx; state.viewport.y += dy; scene.setAttribute("transform", `translate(${state.viewport.x} ${state.viewport.y}) scale(${state.viewport.scale})`); });
    svg.addEventListener("pointerup", () => { dragging = false; broadcastWorkspaceState(); }); viewport.append(svg);
    const selectedNode = graph.nodes.find((node) => node.id === state.selectedNodes[item.id]);
    if (selectedNode && svg.querySelector(`[data-node-id="${CSS.escape(selectedNode.id)}"]`)) {
      svg.classList.add("has-selection");
      svg.querySelectorAll(`line[data-source="${CSS.escape(selectedNode.id)}"],line[data-target="${CSS.escape(selectedNode.id)}"]`).forEach((line) => { line.classList.add("is-related"); const other = line.dataset.source === selectedNode.id ? line.dataset.target : line.dataset.source; svg.querySelector(`[data-node-id="${CSS.escape(other)}"]`)?.classList.add("is-related"); });
    }
    updateGraphStatus({ graph, visibleNodes: autoFilteredCount, visibleEdges: edges.length, item, structure, autoViewActive, totalNodeCount }); renderResearchProfile(graph);
  }

  function renderResearchProfile(graph) {
    const panel = $("mapping-research-profile"), list = panel?.querySelector("dl");
    if (!panel || !list) return;
    const comparison = state.comparison && $("mapping-view").value === "Comparison";
    const graphs = comparison ? comparisonItems().map((item) => item.graph) : [graph];
    panel.hidden = !graphs.some((candidate) => candidate?.profile); list.textContent = "";
    if (panel.hidden) { renderMathematicalProfile(graph); return; }
    const labels = { structural_style: "STRUCTURE", research_object: "RESEARCH OBJECT", research_angle: "RESEARCH ANGLE", methodology: "METHODOLOGY", model_type: "MODEL TYPE", reasoning_type: "REASONING", evidence_type: "EVIDENCE TYPE", scale: "SCALE", temporal_character: "TEMPORAL", validation_mode: "VALIDATION" };
    graphs.forEach((candidate) => {
      if (!candidate?.profile) return;
      if (comparison) {
        const artifact = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
        dt.textContent = "ARTIFACT"; dd.textContent = candidate.artifact.title; artifact.className = "research-profile-artifact"; artifact.append(dt, dd); list.append(artifact);
      }
      Object.entries(labels).forEach(([field, label]) => {
        const entry = candidate.profile[field]; if (!entry || (comparison && !["structural_style", "research_object", "research_angle", "methodology"].includes(field))) return;
        const wrapper = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"), status = document.createElement("span"), evidence = document.createElement("small");
        dt.textContent = label; dd.textContent = entry.value || "UNKNOWN"; status.textContent = entry.status || "UNKNOWN"; status.className = "research-profile-status";
        const source = candidate.evidence.find((item) => entry.evidenceIds?.includes(item.id));
        evidence.textContent = source ? `Evidence: ${source.originalText || "source marker"}${source.page ? ` · page ${source.page}` : ""}` : "Evidence: unavailable";
        wrapper.append(dt, dd, status, evidence); list.append(wrapper);
      });
    });
    renderMathematicalProfile(graph);
  }

  // Each render bumps this. A figure request that comes back after a newer
  // one started is discarded, whatever selection it was for.
  let pipelineFigureToken = 0;

  /**
   * Draws the sketches the figure pipeline can produce for the selected paper.
   *
   * The pipeline is loaded on demand and runs asynchronously, so the reader
   * can change the selection before it finishes. A result is therefore drawn
   * only if it is still the newest request and still for the selected
   * artifact. Without that check this panel would repeat the defect the
   * profile panels had: one paper's figures under another paper's name, which
   * is worse here than there, because a picture is read as evidence faster
   * than a table is.
   */
  function renderPipelineFigures(graph) {
    const host = $("mapping-pipeline-figures");
    if (!host) return;
    const token = ++pipelineFigureToken;
    const requestedId = state.selectedId;
    const comparison = state.comparison && $("mapping-view")?.value === "Comparison";
    host.textContent = "";
    host.hidden = true;
    // Nothing to draw, or two artifacts on screen whose figures would need to
    // be told apart: clear rather than guess.
    if (!graph?.mathematicalRepresentation || comparison) return;

    import("./pcs-figure-pipeline.js").then(({ figuresForProfile }) => {
      if (token !== pipelineFigureToken || state.selectedId !== requestedId) return;
      const result = figuresForProfile(graph.mathematicalRepresentation, { limit: 6 });
      if (!result.total) return;

      const heading = document.createElement("div");
      heading.className = "pipeline-figures-heading";
      heading.innerHTML = `<strong>SKETCH PIPELINE</strong><span>${result.drawnCount} of ${result.total} detected representations can be drawn</span>`;
      host.append(heading);

      const grid = document.createElement("div");
      grid.className = "pipeline-figures-grid";
      for (const figure of result.figures) {
        const cell = document.createElement("figure");
        cell.className = "pipeline-figure";
        cell.dataset.representation = figure.representation;
        // The SVG is produced by our own renderer from our own geometry; it
        // contains no source text, and its caption states that no source
        // authorises it as a figure of anything.
        cell.innerHTML = `${figure.svg}<figcaption>#${figure.rank ?? "-"} ${Core.escapeHtml(figure.representation)}</figcaption>`;
        grid.append(cell);
      }
      host.append(grid);

      // What was left out is part of what the panel says.
      const lines = [];
      if (result.notShown.length) lines.push(`Also drawable, not shown: ${result.notShown.join(", ")}`);
      if (result.withheld.length) {
        lines.push(`Not drawn: ${result.withheld.map((w) => `${w.representation} (${w.reason})`).join(", ")}`);
      }
      if (lines.length) {
        const note = document.createElement("p");
        note.className = "pipeline-figures-withheld";
        note.textContent = lines.join(" · ");
        host.append(note);
      }
      host.hidden = false;
    }).catch((error) => {
      if (token !== pipelineFigureToken) return;
      host.hidden = false;
      host.textContent = `SKETCH PIPELINE UNAVAILABLE: ${error?.message || error}`;
    });
  }

  function renderMathematicalProfile(graph) {
    const panel = $("mapping-mathematical-profile"), list = panel?.querySelector("dl"), statusLabel = $("mapping-mathematical-status");
    if (!panel || !list) return;
    const comparison = state.comparison && $("mapping-view").value === "Comparison";
    const graphs = comparison ? comparisonItems().map((item) => item.graph) : [graph];
    panel.hidden = !graphs.some((candidate) => candidate?.mathematicalRepresentation); list.textContent = "";
    // Before the early return, so that hiding the panel also clears and
    // invalidates any figures still loading for the previous selection.
    renderPipelineFigures(comparison ? null : graph);
    if (panel.hidden) return;
    const renderEntry = (candidate, label, entries, extraClass) => {
      const values = (Array.isArray(entries) ? entries : [entries]).filter(Boolean);
      if (!values.length) return;
      const wrapper = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd");
      if (extraClass) wrapper.className = extraClass;
      dt.textContent = label;
      values.forEach((entry, index) => {
        const value = entry.representation || entry.value || "UNKNOWN";
        const button = document.createElement("button"); button.type = "button"; button.className = "mathematical-profile-value"; button.textContent = value;
        button.title = entry.evidenceIds?.length ? `Inspect source evidence for ${value}` : `No source evidence available for ${value}`;
        button.setAttribute("aria-label", button.title); button.disabled = !entry.evidenceIds?.length;
        if (entry.evidenceIds?.length) button.addEventListener("click", () => {
          const evidence = candidate.evidence.find((item) => entry.evidenceIds.includes(item.id));
          state.linkedEvidenceKeys = evidence ? [evidenceKey(evidence)] : [];
          renderEvidence({ label: value, type: "mathematical representation", status: entry.status, evidenceIds: entry.evidenceIds }, evidence, candidate.artifact);
          document.querySelectorAll(".mathematical-profile-value.is-selected").forEach((element) => element.classList.remove("is-selected")); button.classList.add("is-selected");
          broadcastWorkspaceState();
        });
        dd.append(button);
        if (index < values.length - 1) dd.append(document.createTextNode(" · "));
      });
      const meta = document.createElement("small");
      const first = values[0]; meta.textContent = `${first.status || "UNKNOWN"}${first.rationale ? ` · ${first.rationale}` : ""}`;
      wrapper.append(dt, dd, meta); list.append(wrapper);
    };
    graphs.forEach((candidate) => {
      const profile = candidate?.mathematicalRepresentation; if (!profile) return;
      if (comparison) renderEntry(candidate, "ARTIFACT", [{ value: candidate.artifact.title, status: "IDENTITY", evidenceIds: [] }], "mathematical-profile-artifact");
      renderEntry(candidate, "PRIMARY", profile.primary_representation, "mathematical-profile-primary");
      renderEntry(candidate, "OBJECTS", profile.mathematical_objects?.slice(0, 8));
      renderEntry(candidate, "SPACE", profile.spaces?.slice(0, 5));
      renderEntry(candidate, "DIMENSION", profile.dimensionality);
      renderEntry(candidate, "DYNAMICS", profile.dynamics?.slice(0, 5));
      renderEntry(candidate, "TOPOLOGY", profile.topology?.slice(0, 5));
      renderEntry(candidate, "SECONDARY", profile.representation_candidates?.slice(1, 5));
      renderEntry(candidate, "DOMAIN HINT", profile.domain_hints?.slice(0, 3));
      // The status line carries why, not just whether. "NOT_IMPLEMENTED" alone
      // put a missing scene, a space that is not an object and a term nobody
      // declared behind one word, and a reader could not tell which they had.
      const rendererReason = Core.mathematicalRendererReason
        ? Core.mathematicalRendererReason(profile.primary_representation?.value)
        : null;
      renderEntry(candidate, "RENDERER", [{
        value: profile.renderer_capability || "NOT_IMPLEMENTED",
        status: rendererReason || "CAPABILITY REGISTRY",
        evidenceIds: [],
      }], "mathematical-profile-renderer");
    });
    const currentProfile = graphs[0]?.mathematicalRepresentation;
    if (statusLabel) statusLabel.textContent = currentProfile?.status || "UNKNOWN";
  }

  function selectNode(node, graph, svg, shouldBroadcast) {
    svg.querySelectorAll(".is-selected,.is-related").forEach((element) => element.classList.remove("is-selected", "is-related"));
    svg.classList.add("has-selection");
    svg.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`)?.classList.add("is-selected");
    svg.querySelectorAll(`line[data-source="${CSS.escape(node.id)}"],line[data-target="${CSS.escape(node.id)}"]`).forEach((line) => { line.classList.add("is-related"); const other = line.dataset.source === node.id ? line.dataset.target : line.dataset.source; svg.querySelector(`[data-node-id="${CSS.escape(other)}"]`)?.classList.add("is-related"); });
    const evidence = graph.evidence.find((item) => node.evidenceIds?.includes(item.id));
    const selectedItem = state.items.find((item) => item.artifact.id === node.artifactId) || currentItem(); if (selectedItem) state.selectedNodes[selectedItem.id] = node.id;
    state.linkedEvidenceKeys = evidence ? [evidenceKey(evidence)] : [];
    renderEvidence(node, evidence, graph.artifact);
    updateStructureSpaceControls();
    if (state.structureSpace.active && state.structureSpace.inspection !== "ALL") renderGraph();
    if (shouldBroadcast !== false) broadcastWorkspaceState();
    emitSharedScientificState();
  }

  function renderEvidence(node, evidence, artifact, provenance = null) {
    const inspector = $("research-evidence-inspector"); inspector.hidden = false;
    const values = { SOURCE: evidence?.sourceUrl || artifact.source || null, ARTIFACT: artifact.title, PAGE: evidence?.page, SECTION: evidence?.section, EQUATION: evidence?.equation, "ORIGINAL TEXT": evidence?.originalText, "DETECTION METHOD": evidence?.detectionMethod, STATUS: evidence?.status || node.status, ...(provenance || {}) };
    inspector.querySelector("dl").textContent = "";
    Object.entries(values).forEach(([key, value]) => { const wrapper = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = key; dd.textContent = value == null || value === "" ? "UNAVAILABLE" : Array.isArray(value) ? value.join(", ") : String(value); wrapper.append(dt, dd); inspector.querySelector("dl").append(wrapper); });
  }

  function updateGraphStatus(data) {
    const label = $("mapping-state-label"), summary = $("mapping-graph-summary");
    const badge = $("mapping-structure-badge");
    if (!data) {
      label.textContent = "NO ARTIFACT"; label.className = "status-pill status-muted";
      summary.textContent = "Structural visualization · not physical scale";
      if (badge) { badge.hidden = true; badge.textContent = ""; }
      const profile = $("mapping-research-profile"); if (profile) profile.hidden = true;
      const mathematical = $("mapping-mathematical-profile"); if (mathematical) mathematical.hidden = true;
      return;
    }
    const comparison = state.comparison && $("mapping-view").value === "Comparison";
    label.textContent = comparison ? "COMPARISON" : data.graph.analysis?.state === "METADATA_ONLY" ? "METADATA ONLY" : data.graph.analysis?.state === "INSUFFICIENT_STRUCTURE" ? "INSUFFICIENT STRUCTURE" : `${data.item.artifact.type.toUpperCase()} LOADED`;
    label.className = "status-pill status-cyan";
    const visibleNodes = data.visibleNodes, totalNodes = data.totalNodeCount || data.graph.nodes.length;
    let autoViewPart = "";
    if (data.autoViewActive) autoViewPart = ` · AUTO VIEW: showing ${visibleNodes}/${totalNodes} nodes`;
    summary.textContent = comparison ? `COMPARISON VIEW: showing ${visibleNodes}/${totalNodes} nodes · each artifact retains its evidence-backed structure · STRUCTURAL VISUALIZATION — NOT PHYSICAL SCALE` : `${data.graph.nodes.length} nodes · ${data.graph.edges.length} relations · ${data.graph.evidence.length} evidence links${autoViewPart} · STRUCTURAL VISUALIZATION — NOT PHYSICAL SCALE`;
    if (badge) {
      if (data.structure && !comparison) {
        const autoLabel = data.autoViewActive ? " · AUTO VIEW" : "";
        badge.textContent = `STRUCTURE: ${data.structure.label} · ${data.structure.status || "UNKNOWN"}${autoLabel}`;
        badge.hidden = false;
      } else {
        badge.hidden = true; badge.textContent = "";
      }
    }
  }

  function renderExport() {
    const item = currentItem(), panel = $("research-export-panel"); panel.hidden = !item?.graph;
    if (item?.graph) $("research-export-status").textContent = `READY · ${item.graph.nodes.length} nodes · deterministic context`;
  }

  // ── Shared scientific-state bridge (authoritative → Secondary consumers) ──────
  //
  // Additive: exposes the SINGLE authoritative production artifact + selection so
  // same-page consumers (Secondary model space) and pop-out windows can render
  // the SAME analysis. It never re-parses or re-analyzes — it forwards the
  // already-persisted production `graph`. Camera/view state is NOT included here.
  const SCIENTIFIC_STATE_TYPE = "SCIENTIFIC_STATE";
  let lastScientificRevision = null;

  function buildSharedScientificState() {
    const item = currentItem();
    const graph = item?.graph || null;
    return {
      schema_version: "pcs-shared-scientific-state-v1",
      artifactId: state.selectedId || null,
      compareTargetId: state.compareTargetId || null,
      selectedNodeId: item ? (state.selectedNodes[item.id] || null) : null,
      selectedPhenomenonId: item ? (state.selectedPhenomena[item.id] || null) : null,
      linkedEvidenceKeys: [...(state.linkedEvidenceKeys || [])],
      artifact: graph?.artifact || (item?.artifact ? { id: item.artifact.id, title: item.artifact.title } : null),
      graph,
      availableArtifacts: state.items.map((entry) => ({ id: entry.id, title: entry.artifact?.title || entry.id, status: entry.status })),
      hasProductionArtifact: Boolean(item),
    };
  }

  function scientificRevision(shared) {
    return JSON.stringify([
      shared.artifactId, shared.compareTargetId, shared.selectedNodeId,
      shared.selectedPhenomenonId, shared.linkedEvidenceKeys,
      shared.graph ? shared.graph.artifact?.id : null,
    ]);
  }

  function emitSharedScientificState() {
    if (!IS_SCIENTIFIC_AUTHORITY) return; // pop-outs consume; they never become scientific authorities
    const shared = buildSharedScientificState();
    const rev = scientificRevision(shared);
    if (rev === lastScientificRevision) return; // only emit on real scientific change
    lastScientificRevision = rev;
    try { window.PCSActiveArtifact = shared; } catch (_) {}
    try { window.dispatchEvent(new CustomEvent("pcs:scientific-state", { detail: shared })); } catch (_) {}
    // Reuse the existing workspace channel for cross-window (pop-out) delivery.
    if (workspaceChannel) {
      try { workspaceChannel.postMessage({ type: SCIENTIFIC_STATE_TYPE, source: INSTANCE_ID, payload: shared }); } catch (_) {}
    }
  }

  function renderAll() {
    renderQueue(); populateSelectors(); renderGraph(); renderExport(); emitSharedScientificState();
    document.dispatchEvent(new CustomEvent("pcs:research-artifacts-changed", { detail: { items: state.items } }));
  }

  function download(name, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url; link.download = name; link.hidden = true;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }


  // The cards on the stage and the report on paper read one function, published
  // by the module that draws them. When it is absent — an artifact that was
  // never read for primitives — the report says so rather than printing an
  // empty section that looks like a source with no geometry in it.
  function primitiveAnalysis(graph) {
    const binding = graph?.primitiveFigures;
    if (!binding?.figures?.length) return null;
    // A source that was read and a page that cannot render the reading are two
    // different facts, and the report must not print the first when it means
    // the second.
    if (!window.PCSPrimitiveReport) return { counts: "SOURCE PRIMITIVES — READING NOT AVAILABLE ON THIS PAGE", share: null, conservation: null, figures: [], unavailable: true };
    // The report draws its own pictures, off screen, at print resolution.
    const createCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    try { return window.PCSPrimitiveReport(binding, { createCanvas }); } catch { return { counts: "SOURCE PRIMITIVES — READING FAILED TO RENDER", share: null, conservation: null, figures: [], unavailable: true }; }
  }

  // The print window is the PDF writer. Nothing is loaded from a CDN on this
  // page, so there is no PDF library to call; the browser's print pipeline also
  // lays out CJK titles correctly, which a hand-rolled writer would not.
  function printDocument(html, suggestedName) {
    const status = $("research-export-status");
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;";
    document.body.appendChild(frame);
    frame.onload = () => {
      try {
        frame.contentDocument.title = suggestedName.replace(/\.pdf$/, "");
        frame.contentWindow.focus();
        frame.contentWindow.print();
        if (status) status.textContent = "PDF — SAVE FROM THE PRINT DIALOG";
      } catch {
        if (status) status.textContent = "PDF UNAVAILABLE — use MARKDOWN or JSON";
      }
      setTimeout(() => frame.remove(), 60000);
    };
    frame.srcdoc = html;
  }

  function exportAction(kind) {
    const item = currentItem(); if (!item?.graph) return;
    const markdown = Core.exportMarkdown(item.graph, state.comparison), base = `pcs-research-context-${Core.slug(item.artifact.title)}`;
    if (kind === "copy") navigator.clipboard.writeText(Core.copyPrompt(item.graph, state.comparison)).then(() => $("research-export-status").textContent = "COPIED FOR AI").catch(() => $("research-export-status").textContent = "COPY UNAVAILABLE — use downloads");
    if (kind === "markdown") { download(`${base}.md`, "text/markdown", markdown); $("research-export-status").textContent = "MARKDOWN DOWNLOADED"; }
    if (kind === "json") { download(`${base}.json`, "application/json", JSON.stringify(Core.createExport(item.graph, state.comparison), null, 2)); $("research-export-status").textContent = "JSON DOWNLOADED"; }
    if (kind === "pdf") printDocument(Core.exportPdfDocument(item.graph, state.comparison, undefined, primitiveAnalysis(item.graph), item.artifact?.text), `pcs-analysis-${Core.slug(item.artifact.title)}.pdf`);
  }

  function bind() {
    document.querySelector('[data-queue-reference="paper"]')?.addEventListener("click", importPaper);
    document.querySelector('[data-queue-reference="model"]')?.addEventListener("click", importModel);
    $("external-research-search")?.addEventListener("click", () => { const query = $("external-research-query").value.trim(); if (query) window.open(Core.googleSearchUrl(query), "_blank", "noopener,noreferrer"); });
    $("external-research-query")?.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); $("external-research-search").click(); } });
    $("compare-queue-clear")?.addEventListener("click", clearQueue); $("compare-queue-analyze")?.addEventListener("click", analyze); $("research-queue-compare")?.addEventListener("click", compare); $("mapping-compare")?.addEventListener("click", compare);
    $("mapping-artifact")?.addEventListener("change", (event) => { state.selectedId = event.target.value; if (state.compareTargetId === state.selectedId) state.compareTargetId = null; state.comparison = null; fitWorkspace(false); renderAll(); broadcastWorkspaceState(); });
    $("mapping-comparison-artifact")?.addEventListener("change", (event) => { state.compareTargetId = event.target.value || null; state.comparison = null; fitWorkspace(false); renderGraph(); broadcastWorkspaceState(); });
    $("mapping-view")?.addEventListener("change", () => { fitWorkspace(false); renderAll(); broadcastWorkspaceState(); });
    ["mapping-mode", "mapping-layer"].forEach((id) => $(id)?.addEventListener("change", () => { fitWorkspace(false); renderGraph(); broadcastWorkspaceState(); }));
    $("mapping-phenomenon")?.addEventListener("change", (event) => { const item = currentItem(); if (item) { state.selectedPhenomena[item.id] = event.target.value; state.linkedEvidenceKeys = []; fitWorkspace(false); renderAll(); broadcastWorkspaceState(); } });
    $("mapping-map-earth")?.addEventListener("click", () => { const item = currentItem(), rawProfile = currentPhenomenon(item), profile = phenomenonDisplayProfile(rawProfile, item?.graph); if (!item || !profile || !Core.isEarthMappingEligible?.(profile)) return; state.userEarthMappings[`${item.id}:${profile.id}`] = true; renderAll(); });
    $("mapping-reset")?.addEventListener("click", () => { if (state.structureSpace.active && StructureSpace) { StructureSpace.resetCamera(state.structureSpace.camera); state.structureSpace.inspection = "ALL"; } else state.viewport = { scale: 1, x: 0, y: 0 }; $("mapping-layer").value = "all"; renderGraph(); broadcastWorkspaceState(); });
    $("mapping-fit")?.addEventListener("click", () => fitWorkspace(true));
    $("mapping-pin")?.addEventListener("click", () => setWorkspaceMode("PIN"));
    $("mapping-popout")?.addEventListener("click", openPopoutWorkspace);
    $("mapping-maximize")?.addEventListener("click", () => setWorkspaceMode(state.workspaceMode === "MAXIMIZED" ? "RESTORE" : "MAXIMIZE"));
    document.querySelectorAll("[data-mapping-camera-action]").forEach((button) => button.addEventListener("click", () => operateStructureCamera(button.dataset.mappingCameraAction)));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape" && state.workspaceMode === "MAXIMIZED") { event.preventDefault(); setWorkspaceMode("RESTORE"); } });
    document.querySelectorAll("[data-research-export]").forEach((button) => button.addEventListener("click", () => exportAction(button.dataset.researchExport)));
  }

  async function init() {
    state.db = await openDb(); await loadPersisted(); configurePopoutShell(); ensureStructureSpaceControls(); bind(); initializeWorkspaceChannel(); updateWorkspaceControls(); updateStructureSpaceControls(); renderAll(); initializeWorkspaceResize();
    if (state.items.length) setStatus(`RESTORED — ${state.items.length} persisted artifact(s).`);
    window.addEventListener("beforeunload", () => { viewportObserver?.disconnect(); viewportObserver = null; if (resizeFrame) cancelAnimationFrame(resizeFrame); workspaceChannel?.close(); workspaceChannel = null; }, { once: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
  window.PCSResearchRuntime = { state, analyze, compare, renderAll, fitWorkspace, setWorkspaceMode, openPopoutWorkspace, workspaceSnapshot, applyWorkspaceState };
})();
