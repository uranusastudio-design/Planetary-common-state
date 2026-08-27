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
      nodes: item.graph.nodes,
      edges: item.graph.edges,
      evidence: item.graph.evidence
    });
  }

  return { WORKSPACE_SCHEMA, MODES, transitionWorkspace, calculateCanvasBounds, comparisonRegions, snapshot, mergeSnapshot, scientificFingerprint };
});
