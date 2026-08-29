(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSPapersModelsRegistry = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const PAPER_SCHEMA = "pcs-paper-registry-record-v1";
  const MODEL_SCHEMA = "pcs-model-registry-record-v1";
  const REGISTRY_SCHEMA = "pcs-papers-models-registry-v1";
  const PERSISTENCE_SCOPE = "LOCAL";
  const MODEL_STATUSES = new Set(["USER_SUBMITTED", "SOURCE_EXTRACTED", "STRUCTURED", "CANONICAL_CANDIDATE", "VERIFIED_CANONICAL"]);

  function stableId(prefix, value) {
    let hash = 2166136261;
    const input = `${prefix}:${String(value || "UNKNOWN")}`;
    for (let index = 0; index < input.length; index += 1) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
    return `${prefix}-${(hash >>> 0).toString(36)}`;
  }

  function unique(values) { return [...new Set((values || []).filter((value) => value != null && value !== ""))]; }
  function known(value) { return value == null || value === "" ? null : value; }
  function evidenceById(graph) { return new Map((graph?.evidence || []).map((entry) => [entry.id, entry])); }

  function rendererCompatibility(graph, evidenceIds) {
    const evidence = new Set(evidenceIds || []);
    const compatible = (graph?.rendererCapabilities?.records || []).filter((entry) =>
      ["AVAILABLE", "CANONICAL", "PROTOTYPE"].includes(entry.status) &&
      (entry.evidenceIds || []).some((id) => evidence.has(id))
    ).map((entry) => entry.renderer);
    return unique(compatible);
  }

  function extractPaperModels(item, paperId) {
    const graph = item?.graph;
    if (!graph || item?.artifact?.type !== "paper") return [];
    const equationNodes = (graph.nodes || []).filter((node) => node.type === "equation" && node.evidenceIds?.length);
    if (!equationNodes.length) return [];
    const evidenceMap = evidenceById(graph);
    const equationEvidenceIds = unique(equationNodes.flatMap((node) => node.evidenceIds || [])).filter((id) => evidenceMap.has(id));
    if (!equationEvidenceIds.length) return [];
    const mathematicalEvidenceIds = unique(graph.mathematicalRepresentation?.evidenceIds || []).filter((id) => evidenceMap.has(id));
    const sourceEvidenceIds = unique([...equationEvidenceIds, ...mathematicalEvidenceIds]);
    const firstEvidence = equationEvidenceIds.map((id) => evidenceMap.get(id)).find(Boolean);
    const variables = (graph.nodes || []).filter((node) => ["variable", "parameter"].includes(node.type) && ["EXPLICIT", "DETECTED"].includes(node.status) && node.evidenceIds?.length).map((node) => ({ name: node.label, kind: node.type, evidence_ids: [...node.evidenceIds] }));
    const units = (item.artifact.units || []).map((entry) => known(entry.unit)).filter(Boolean);
    const representation = graph.mathematicalRepresentation || {};
    const mathematicalObjects = (representation.mathematical_objects || []).filter((entry) => entry.evidenceIds?.length).map((entry) => entry.value);
    const spaces = (representation.spaces || []).filter((entry) => entry.evidenceIds?.length).map((entry) => entry.value);
    const behaviors = unique((graph.behaviors || []).filter((entry) => entry.evidenceIds?.length).map((entry) => entry.behavior_family?.value));
    const sourceSection = firstEvidence?.section || null;
    const name = sourceSection ? `${item.artifact.title} — ${sourceSection}` : `${item.artifact.title} — source equation model`;
    const status = equationNodes.length > 1 || mathematicalObjects.length || spaces.length ? "STRUCTURED" : "SOURCE_EXTRACTED";
    return [{
      schema_version: MODEL_SCHEMA,
      model_id: stableId("model", `${item.artifact.hash}:${equationNodes.map((node) => node.label).join(":")}`),
      paper_id: paperId,
      artifact_id: item.artifact.id,
      name,
      source_section: sourceSection,
      source_equation_ids: equationNodes.map((node) => node.id),
      variables,
      units,
      mathematical_objects: unique(mathematicalObjects),
      spaces: unique(spaces),
      dimensionality: known(representation.dimensionality?.value),
      behaviors,
      renderer_compatibility: rendererCompatibility(graph, sourceEvidenceIds),
      source_evidence_ids: sourceEvidenceIds,
      provenance: { artifact_id: item.artifact.id, paper_id: paperId, source_fingerprint: item.artifact.hash, evidence_ids: sourceEvidenceIds, extraction_method: "DETERMINISTIC_EQUATION_GRAPH_PROJECTION" },
      status: MODEL_STATUSES.has(status) ? status : "SOURCE_EXTRACTED",
      version: 1
    }];
  }

  function paperStatus(graph) {
    return {
      s1: graph ? "AVAILABLE" : "NOT_ANALYZED",
      s2: graph ? "AVAILABLE" : "NOT_ANALYZED",
      s3: graph?.phenomena ? "AVAILABLE" : "NOT_ANALYZED",
      s4: graph?.behaviors ? "AVAILABLE" : "NOT_ANALYZED",
      s5: graph?.s5ScientificFigures ? "AVAILABLE" : "NOT_ANALYZED",
      s6: graph?.integratedVisualModel?.status || "NOT_ANALYZED",
      s7: graph?.phenomenonSignature?.status || "NOT_ANALYZED",
      s8: graph?.findInPcs?.status || "NOT_ANALYZED",
      s9: graph?.observationMatching?.status || "NOT_ANALYZED"
    };
  }

  function buildPaperRecord(item, modelCount) {
    const artifact = item.artifact, graph = item.graph;
    const paperId = stableId("paper", artifact.hash || artifact.id);
    return {
      schema_version: PAPER_SCHEMA,
      paper_id: paperId,
      artifact_id: artifact.id,
      title: artifact.title || "UNKNOWN",
      authors: Array.isArray(artifact.authors) && artifact.authors.length ? [...artifact.authors] : null,
      doi: known(artifact.doi),
      source_type: artifact.source || "UNKNOWN",
      source_filename: known(artifact.provenance?.filename),
      source_fingerprint: artifact.hash || null,
      uploaded_at: artifact.importedAt || item.addedAt || null,
      analyzed_at: graph?.provenance?.generatedAt || null,
      analysis_status: item.status || "UNKNOWN",
      s1_s9_status: paperStatus(graph),
      numeric_dataset_count: graph?.numericDatasets?.length || 0,
      figure_count: graph?.s5ScientificFigures?.length || 0,
      model_count: modelCount || 0,
      provenance: { artifact_id: artifact.id, source_fingerprint: artifact.hash || null, source: artifact.source || null, filename: artifact.provenance?.filename || null, persistence_scope: PERSISTENCE_SCOPE },
      version: 1
    };
  }

  function buildRegistry(items) {
    const paperMap = new Map(), modelMap = new Map();
    for (const item of Array.isArray(items) ? items : []) {
      if (!item?.artifact || item.artifact.type !== "paper") continue;
      const paperId = stableId("paper", item.artifact.hash || item.artifact.id);
      const paperModels = extractPaperModels(item, paperId);
      const candidate = buildPaperRecord(item, paperModels.length);
      const previous = paperMap.get(paperId);
      if (!previous || (previous.analysis_status !== "ANALYZED" && candidate.analysis_status === "ANALYZED") || String(candidate.analyzed_at || "") > String(previous.analyzed_at || "")) paperMap.set(paperId, candidate);
      paperModels.forEach((model) => { if (!modelMap.has(model.model_id)) modelMap.set(model.model_id, model); });
    }
    const papers = [...paperMap.values()], models = [...modelMap.values()];
    papers.forEach((paper) => { paper.model_count = models.filter((model) => model.paper_id === paper.paper_id).length; });
    return { schema_version: REGISTRY_SCHEMA, persistence_scope: PERSISTENCE_SCOPE, storage: "pcs-research-workspace/artifacts", papers, models, scientific_content_copied: false, external_ai_calls: 0 };
  }

  function connectUi() {
    if (typeof document === "undefined") return null;
    const paperSelect = document.getElementById("pcs-paper-selector");
    const modelSelect = document.getElementById("pcs-model-selector");
    const paperDetail = document.getElementById("pcs-paper-registry-detail");
    const modelDetail = document.getElementById("pcs-model-registry-detail");
    const connection = document.getElementById("pcs-registry-connection-state");
    if (!paperSelect || !modelSelect) return null;
    let registry = buildRegistry([]), selectedPaperId = "", selectedModelId = "";

    const renderDetails = () => {
      const paper = registry.papers.find((entry) => entry.paper_id === paperSelect.value);
      const model = registry.models.find((entry) => entry.model_id === modelSelect.value);
      paperDetail.textContent = paper ? `TITLE: ${paper.title} · STATUS: ${paper.analysis_status} · ARTIFACT: ${paper.artifact_id} · MODELS: ${paper.model_count}` : "No registered paper selected.";
      modelDetail.textContent = model ? `MODEL: ${model.name} · SOURCE PAPER: ${registry.papers.find((entry) => entry.paper_id === model.paper_id)?.title || "UNKNOWN"} · STATUS: ${model.status} · RENDERER: ${model.renderer_compatibility.join(", ") || "UNKNOWN"}` : "No source-supported model registered for this paper.";
    };
    const render = (items) => {
      registry = buildRegistry(items);
      paperSelect.textContent = "";
      if (!registry.papers.length) paperSelect.append(new Option("NO REGISTERED PAPERS", ""));
      registry.papers.forEach((paper) => paperSelect.append(new Option(paper.title, paper.paper_id)));
      paperSelect.disabled = !registry.papers.length;
      paperSelect.value = registry.papers.some((paper) => paper.paper_id === selectedPaperId) ? selectedPaperId : registry.papers[0]?.paper_id || "";
      selectedPaperId = paperSelect.value;
      const paperModels = registry.models.filter((model) => model.paper_id === selectedPaperId);
      modelSelect.textContent = "";
      if (!paperModels.length) modelSelect.append(new Option("NO SOURCE-SUPPORTED MODELS", ""));
      paperModels.forEach((model) => modelSelect.append(new Option(model.name, model.model_id)));
      modelSelect.disabled = !paperModels.length;
      modelSelect.value = paperModels.some((model) => model.model_id === selectedModelId) ? selectedModelId : paperModels[0]?.model_id || "";
      selectedModelId = modelSelect.value;
      connection.textContent = `LOCAL · INDEXEDDB · CONNECTED · ${registry.papers.length} PAPER${registry.papers.length === 1 ? "" : "S"} · ${registry.models.length} MODEL${registry.models.length === 1 ? "" : "S"}`;
      connection.dataset.scope = PERSISTENCE_SCOPE;
      renderDetails();
      return registry;
    };
    paperSelect.addEventListener("change", () => {
      selectedPaperId = paperSelect.value; selectedModelId = "";
      const paper = registry.papers.find((entry) => entry.paper_id === selectedPaperId);
      const runtime = globalThis.PCSResearchRuntime;
      if (paper && runtime?.state?.items?.some((item) => item.id === paper.artifact_id)) { runtime.state.selectedId = paper.artifact_id; runtime.renderAll(); }
      else render(runtime?.state?.items || []);
    });
    modelSelect.addEventListener("change", () => { selectedModelId = modelSelect.value; renderDetails(); });
    document.addEventListener("pcs:research-artifacts-changed", (event) => render(event.detail?.items || []));
    render(globalThis.PCSResearchRuntime?.state?.items || []);
    return { render, getRegistry: () => registry };
  }

  const controller = typeof document !== "undefined" ? connectUi() : null;
  return Object.freeze({ PAPER_SCHEMA, MODEL_SCHEMA, REGISTRY_SCHEMA, PERSISTENCE_SCOPE, MODEL_STATUSES, stableId, buildPaperRecord, extractPaperModels, buildRegistry, controller });
});
