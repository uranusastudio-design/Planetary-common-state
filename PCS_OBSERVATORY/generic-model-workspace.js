(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSGenericModelWorkspace = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const WORKSPACE_SCHEMA = "pcs-generic-model-workspace-v1";
  const MODES = Object.freeze({ EMBEDDED: "EMBEDDED", PINNED: "PINNED", POPOUT: "POPOUT", MAXIMIZED: "MAXIMIZED" });

  function transitionWorkspace(mode, action, restoreMode) {
    const current = Object.values(MODES).includes(mode) ? mode : MODES.EMBEDDED;
    if (action === "PIN") return current === MODES.PINNED ? MODES.EMBEDDED : MODES.PINNED;
    if (action === "MAXIMIZE") return MODES.MAXIMIZED;
    if (action === "RESTORE") return restoreMode === MODES.PINNED ? MODES.PINNED : restoreMode === MODES.POPOUT ? MODES.POPOUT : MODES.EMBEDDED;
    if (action === "POPOUT") return MODES.POPOUT;
    return current;
  }

  function calculateCanvasBounds(width, height) {
    const safeWidth = Number.isFinite(width) && width > 0 ? width : 1000;
    const safeHeight = Number.isFinite(height) && height > 0 ? height : 720;
    return { width: Math.max(340, Math.round(safeWidth)), height: Math.max(360, Math.round(safeHeight)) };
  }

  function comparisonRegions(width, height) {
    const bounds = calculateCanvasBounds(width, height);
    const gap = Math.max(20, Math.min(48, Math.round(bounds.width * 0.03)));
    const regionWidth = Math.max(300, (bounds.width - gap) / 2);
    return [
      { x: 0, y: 0, width: regionWidth, height: bounds.height },
      { x: regionWidth + gap, y: 0, width: regionWidth, height: bounds.height }
    ];
  }

  function snapshot(state, controls) {
    return {
      schema_version: WORKSPACE_SCHEMA,
      selectedId: state.selectedId || null,
      compareTargetId: state.compareTargetId || null,
      selectedPhenomena: { ...(state.selectedPhenomena || {}) },
      selectedNodes: { ...(state.selectedNodes || {}) },
      linkedEvidenceKeys: [...(state.linkedEvidenceKeys || [])],
      structureSpace: state.structureSpace ? {
        active: Boolean(state.structureSpace.active),
        inspection: state.structureSpace.inspection || "ALL",
        camera: { ...(state.structureSpace.camera || {}) }
      } : null,
      view: controls.view || "Structure",
      layout: controls.layout || "AUTO",
      layer: controls.layer || "all",
      comparisonActive: Boolean(state.comparison),
      sourceMode: state.workspaceMode || MODES.EMBEDDED
    };
  }

  function mergeSnapshot(state, incoming, knownArtifactIds) {
    if (!incoming || incoming.schema_version !== WORKSPACE_SCHEMA) return { ...state };
    const known = new Set(knownArtifactIds || []);
    return {
      ...state,
      selectedId: !incoming.selectedId || known.has(incoming.selectedId) ? incoming.selectedId : state.selectedId,
      compareTargetId: !incoming.compareTargetId || known.has(incoming.compareTargetId) ? incoming.compareTargetId : state.compareTargetId,
      selectedPhenomena: { ...(state.selectedPhenomena || {}), ...(incoming.selectedPhenomena || {}) },
      selectedNodes: { ...(state.selectedNodes || {}), ...(incoming.selectedNodes || {}) },
      linkedEvidenceKeys: Array.isArray(incoming.linkedEvidenceKeys) ? [...incoming.linkedEvidenceKeys] : [...(state.linkedEvidenceKeys || [])],
      structureSpace: incoming.structureSpace ? {
        active: Boolean(incoming.structureSpace.active),
        inspection: ["ALL", "1-HOP", "2-HOP"].includes(incoming.structureSpace.inspection) ? incoming.structureSpace.inspection : "ALL",
        camera: { ...(incoming.structureSpace.camera || {}) }
      } : state.structureSpace
    };
  }

  function scientificFingerprint(item) {
    if (!item || !item.graph) return null;
    return JSON.stringify({
      artifactId: item.artifact && item.artifact.id,
      researchProfile: item.graph.profile,
      mathematicalRepresentation: item.graph.mathematicalRepresentation,
      phenomena: item.graph.phenomena,
      behaviors: item.graph.behaviors,
      rendererCapabilities: item.graph.rendererCapabilities,
      integratedVisualModel: item.graph.integratedVisualModel,
      phenomenonSignature: item.graph.phenomenonSignature,
      findInPcs: item.graph.findInPcs,
      observationMatching: item.graph.observationMatching,
      nodes: item.graph.nodes,
      edges: item.graph.edges,
      evidence: item.graph.evidence
    });
  }

  // ── Secondary synchronized-view logic ────────────────────────────────────────
  //
  // The Secondary model space consumes the SAME authoritative production artifact
  // as Primary. It renders production analysis only — never demo/built-in data for
  // a real uploaded artifact. S3/S4/S5 are never re-computed inside Secondary.

  const SECONDARY_MODE = Object.freeze({ PRODUCTION: "PRODUCTION", DEMO: "DEMO" });

  function deriveSecondaryMode(shared) {
    return shared && shared.hasProductionArtifact && shared.artifactId
      ? SECONDARY_MODE.PRODUCTION : SECONDARY_MODE.DEMO;
  }

  // What each Secondary view can show for the current production artifact.
  // graph = production research graph (nodes/edges/evidence/profile/
  // mathematicalRepresentation/phenomena). Returns { available, reason }.
  function secondaryViewAvailability(view, graph) {
    if (!graph) return { available: false, reason: "NO ACTIVE ARTIFACT" };
    switch (view) {
      case "STRUCTURE":
        return (graph.nodes && graph.nodes.length)
          ? { available: true, reason: null }
          : { available: false, reason: "NO RESEARCH STRUCTURE IN ARTIFACT" };
      case "MATHEMATICAL": {
        const mr = graph.mathematicalRepresentation;
        const hasPrimary = mr && mr.primary_representation && mr.primary_representation.value && mr.primary_representation.value !== "UNKNOWN";
        const hasObjects = mr && ((mr.mathematical_objects || []).length || (mr.representation_candidates || []).length);
        // Primitives the source states with parameters are drawable on their
        // own, whether or not a mathematical representation was detected.
        const hasPrimitives = graph.primitiveFigures && (graph.primitiveFigures.figures || []).length > 0;
        return (hasPrimary || hasObjects || hasPrimitives)
          ? { available: true, reason: null }
          : { available: false, reason: "NO MATHEMATICAL REPRESENTATION IN ARTIFACT" };
      }
      case "PHENOMENON":
        return (graph.phenomena && graph.phenomena.length)
          ? { available: true, reason: null, schema: "pcs-phenomenon-profile-v2" }
          : { available: false, reason: "NO PHENOMENON PROFILE IN ARTIFACT" };
      case "BEHAVIOR":
        return (graph.behaviors && graph.behaviors.length)
          ? { available: true, reason: null, schema: "pcs-dynamic-behavior-profile-v1" }
          : { available: false, reason: "NO DYNAMIC BEHAVIOR PROFILE IN ARTIFACT" };
      case "INTEGRATED":
        return graph.integratedVisualModel
          ? { available: true, reason: null, schema: "pcs-integrated-visual-model-v1", status: graph.integratedVisualModel.status }
          : { available: false, reason: "NO INTEGRATED VISUAL MODEL IN ARTIFACT" };
      case "SIGNATURE":
        return graph.phenomenonSignature
          ? { available: true, reason: null, schema: "pcs-phenomenon-signature-v1", status: graph.phenomenonSignature.status }
          : { available: false, reason: "NO PHENOMENON SIGNATURE IN ARTIFACT" };
      case "FIND":
        return graph.findInPcs
          ? { available: true, reason: null, schema: "pcs-find-in-pcs-v1", status: graph.findInPcs.status }
          : { available: false, reason: "NO FIND IN PCS RESULT FOR ARTIFACT" };
      case "MATCHING":
        return graph.observationMatching
          ? { available: true, reason: null, schema: "pcs-observation-matching-v1", status: graph.observationMatching.status }
          : { available: false, reason: "NO OBSERVATION MATCHING RESULT FOR ARTIFACT" };
      default:
        return { available: false, reason: "UNKNOWN VIEW" };
    }
  }

  return { WORKSPACE_SCHEMA, MODES, SECONDARY_MODE, transitionWorkspace, calculateCanvasBounds, comparisonRegions, snapshot, mergeSnapshot, scientificFingerprint, deriveSecondaryMode, secondaryViewAvailability };
});
