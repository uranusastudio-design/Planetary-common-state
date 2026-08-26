(function () {
  "use strict";
  const Core = window.PCSResearchWorkspace;
  if (!Core) return;

  const DB_NAME = "pcs-research-workspace";
  const STORE = "artifacts";
  const state = { items: [], selectedId: null, comparison: null, viewport: { scale: 1, x: 0, y: 0 }, db: null };
  const $ = (id) => document.getElementById(id);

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
      const open = document.createElement("button"); open.type = "button"; open.textContent = "OPEN"; open.addEventListener("click", () => { state.selectedId = item.id; renderAll(); });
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

  async function readPaperFile(file) {
    const extension = file.name.split(".").pop().toLowerCase();
    if (extension === "pdf" || file.type === "application/pdf") {
      if (!window.pdfjsLib) throw new Error("TEXT EXTRACTION UNAVAILABLE — PDF text parser did not load. This PDF may require OCR.");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const loadingTask = window.pdfjsLib.getDocument({ data: bytes, isEvalSupported: false, disableWorker: true });
      const pdf = await Promise.race([
        loadingTask.promise,
        new Promise((_, reject) => setTimeout(() => { loadingTask.destroy(); reject(new Error("TEXT EXTRACTION UNAVAILABLE — PDF parsing timed out. This PDF may require OCR.")); }, 30000))
      ]);
      const pages = [];
      for (let number = 1; number <= pdf.numPages; number += 1) {
        const page = await pdf.getPage(number); const content = await page.getTextContent();
        pages.push({ page: number, text: content.items.map((item) => item.str).join(" ") });
      }
      const text = pages.map((page) => page.text).join("\n");
      if (text.replace(/\s/g, "").length < 20) throw new Error("TEXT EXTRACTION UNAVAILABLE — This PDF may require OCR.");
      return Core.normalizeTextArtifact({ name: file.name, title: file.name.replace(/\.pdf$/i, ""), text, pages, source: "PDF UPLOAD", provenance: { method: "PARSER", filename: file.name, mimeType: file.type, pageCount: pdf.numPages } });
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

  async function resolveReference(raw) {
    const ref = Core.classifyReference(raw);
    if (ref.kind === "doi") {
      const response = await fetch(`https://api.crossref.org/works/${encodeURIComponent(ref.value)}`, { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`DOI METADATA UNAVAILABLE (${response.status})`);
      return Core.normalizeTextArtifact(parseCrossref((await response.json()).message, ref.value));
    }
    if (ref.kind === "arxiv") {
      try {
        const response = await fetch(`https://api.openalex.org/works?search=${encodeURIComponent(ref.value)}&per-page=5`, { headers: { Accept: "application/json" } });
        if (!response.ok) throw new Error(String(response.status));
        const results = (await response.json()).results || [];
        const work = results.find((candidate) => JSON.stringify(candidate.ids || {}).includes(ref.value) || (candidate.locations || []).some((location) => String(location.landing_page_url || "").includes(ref.value)));
        if (!work) throw new Error("not found");
        const abstract = work.abstract_inverted_index ? Object.entries(work.abstract_inverted_index).flatMap(([word, positions]) => positions.map((position) => [position, word])).sort((a, b) => a[0] - b[0]).map((entry) => entry[1]).join(" ") : null;
        return Core.normalizeTextArtifact({ title: work.title || ref.value, authors: (work.authorships || []).map((entry) => entry.author?.display_name).filter(Boolean) || null, year: work.publication_year || null, arxivId: ref.value, doi: work.doi?.replace(/^https?:\/\/doi\.org\//, "") || null, url: ref.canonicalUrl, source: "OPENALEX / arXiv METADATA", text: `${work.title || ""}\n\nAbstract\n${abstract || ""}`, metadata: { published: work.publication_date || null, openAlexId: work.id || null }, provenance: { method: "METADATA", provider: "OpenAlex", canonicalSource: "arXiv", resolvedAt: new Date().toISOString() } });
      } catch (_) {
        try {
          const response = await fetch(`https://export.arxiv.org/api/query?id_list=${encodeURIComponent(ref.value)}`);
          if (!response.ok) throw new Error(String(response.status));
          const xml = new DOMParser().parseFromString(await response.text(), "application/xml");
          const entry = xml.querySelector("entry"); if (!entry) throw new Error("not found");
          const text = (name) => entry.querySelector(name)?.textContent?.replace(/\s+/g, " ").trim() || null;
          return Core.normalizeTextArtifact({ title: text("title") || ref.value, authors: Array.from(entry.querySelectorAll("author name")).map((node) => node.textContent.trim()), year: text("published")?.slice(0, 4) || null, arxivId: ref.value, url: ref.canonicalUrl, source: "arXiv METADATA", text: `${text("title") || ""}\n\nAbstract\n${text("summary") || ""}`, metadata: { published: text("published"), categories: Array.from(entry.querySelectorAll("category")).map((node) => node.getAttribute("term")) }, provenance: { method: "METADATA", provider: "arXiv", resolvedAt: new Date().toISOString() } });
        } catch (error) {
          return Core.normalizeTextArtifact({ title: `arXiv ${ref.value}`, authors: null, year: null, arxivId: ref.value, url: ref.canonicalUrl, source: "arXiv IDENTIFIER", text: `arXiv identifier: ${ref.value}`, metadata: { status: "METADATA PARTIAL", providerError: "Browser metadata request unavailable" }, provenance: { method: "USER_PROVIDED", canonicalSource: "arXiv", metadataProvidersAttempted: ["OpenAlex", "arXiv API"], resolvedAt: new Date().toISOString() } });
        }
      }
    }
    if (ref.kind === "url") {
      let title = new URL(ref.value).hostname, description = null, status = "METADATA PARTIAL";
      try {
        const response = await fetch(ref.value); const html = await response.text(); const doc = new DOMParser().parseFromString(html, "text/html");
        title = doc.querySelector('meta[name="citation_title"]')?.content || doc.querySelector('meta[property="og:title"]')?.content || doc.title || title;
        description = doc.querySelector('meta[name="description"]')?.content || doc.querySelector('meta[property="og:description"]')?.content || null;
        status = description ? "METADATA" : status;
      } catch (_) {}
      return Core.normalizeTextArtifact({ title, url: ref.value, source: "WEB URL", text: [title, description].filter(Boolean).join("\n\n"), metadata: { status, description }, provenance: { method: "METADATA", canonicalUrl: ref.canonicalUrl } });
    }
    if (!ref.value) throw new Error("Enter a DOI, arXiv ID, research URL, or paper file.");
    return Core.normalizeTextArtifact({ title: ref.value.slice(0, 100), text: ref.value, source: "USER PROVIDED TEXT", provenance: { method: "USER_PROVIDED" } });
  }

  async function addItem(artifact) {
    const duplicate = state.items.find((item) => item.artifact.hash === artifact.hash);
    if (duplicate) { state.selectedId = duplicate.id; setStatus("Artifact already exists in Research Queue."); renderAll(); return; }
    const item = { id: artifact.id, artifact, status: "READY", graph: null, addedAt: new Date().toISOString() };
    state.items.push(item); state.selectedId = item.id; await persist(item); renderAll(); setStatus("READY — deterministic analysis available.");
  }

  async function importPaper() {
    const file = $("research-paper-file").files[0], reference = $("research-paper-reference").value.trim();
    try { setStatus("IMPORTING / PARSING"); await addItem(file ? await readPaperFile(file) : await resolveReference(reference)); }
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
    for (const item of state.items) if (!item.graph && item.status !== "ERROR") {
      item.status = "ANALYZED"; item.graph = Core.buildResearchGraph(item.artifact); await persist(item);
    }
    state.selectedId = analyzedItems()[0]?.id || state.selectedId; renderAll(); setStatus(`ANALYZED — ${analyzedItems().length} graph(s); external AI calls: 0`);
  }

  function compare() {
    const graphs = analyzedItems().map((item) => item.graph);
    if (graphs.length < 2) return;
    state.comparison = Core.compareGraphs(graphs); $("mapping-view").value = "Comparison"; $("mapping-mode").value = "Comparison";
    renderGraph(); setStatus(`COMPARISON READY — ${state.comparison.shared.length} exact matches; human validation required.`);
  }

  function populateSelectors() {
    const artifact = $("mapping-artifact"), layer = $("mapping-layer"), view = $("mapping-view"), time = $("mapping-time");
    artifact.textContent = "";
    if (!state.items.length) artifact.append(new Option("NO ARTIFACT", ""));
    state.items.forEach((item) => artifact.append(new Option(item.artifact.title, item.id)));
    artifact.disabled = !state.items.length; artifact.value = state.selectedId || "";
    const item = currentItem(), types = item?.graph ? Array.from(new Set(item.graph.nodes.map((node) => node.type))) : [];
    layer.textContent = ""; layer.append(new Option("ALL AVAILABLE", "all")); types.forEach((type) => layer.append(new Option(type.toUpperCase(), type)));
    layer.disabled = !types.length;
    view.querySelector('option[value="Comparison"]').disabled = analyzedItems().length < 2;
    time.textContent = ""; time.append(new Option("NOT AVAILABLE FOR THIS ARTIFACT", "")); time.disabled = true;
  }

  function graphLayout(nodes, mode, width, height) {
    const center = { x: width / 2, y: height / 2 };
    if (mode === "Network") return nodes.map((node, index) => ({ ...node, x: 80 + (index % 8) * ((width - 160) / 7), y: 70 + Math.floor(index / 8) * 90 }));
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

  function renderGraph() {
    const viewport = $("mapping-viewport"), item = currentItem(), graph = item?.graph;
    viewport.textContent = ""; viewport.dataset.graphState = graph ? (state.comparison && $("mapping-view").value === "Comparison" ? "comparison" : item.artifact.type) : "empty";
    if (!graph) {
      const empty = document.createElement("div"); empty.className = "mapping-empty-state"; empty.innerHTML = "<strong>NO ARTIFACT LOADED</strong><p>Import and analyze a paper or model to render its PCS Research Graph.</p><span>NO VALIDATED SPATIAL MAPPING</span>"; viewport.append(empty); updateGraphStatus(null); return;
    }
    const selectedLayer = $("mapping-layer").value || "all", mode = $("mapping-mode").value;
    let nodes = graph.nodes.filter((node) => selectedLayer === "all" || node.type === selectedLayer || node.id === graph.nodes[0].id);
    let edges = graph.edges.filter((edge) => nodes.some((node) => node.id === edge.source) && nodes.some((node) => node.id === edge.target));
    if (state.comparison && $("mapping-view").value === "Comparison") {
      const allGraphs = analyzedItems().map((entry) => entry.graph); nodes = allGraphs.flatMap((g) => g.nodes.slice(0, 35)); edges = allGraphs.flatMap((g) => g.edges.slice(0, 34));
      state.comparison.shared.forEach((match, index) => edges.push({ id: `comparison-${index}`, source: match.leftNode, target: match.rightNode, type: "EXACT MATCH", comparison: true }));
    }
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"); svg.classList.add("research-graph-svg"); svg.setAttribute("viewBox", "0 0 1000 720"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", `${item.artifact.type} research graph`);
    const scene = document.createElementNS(svg.namespaceURI, "g"); scene.setAttribute("transform", `translate(${state.viewport.x} ${state.viewport.y}) scale(${state.viewport.scale})`); svg.append(scene);
    const positioned = graphLayout(nodes, mode, 1000, 720), byId = new Map(positioned.map((node) => [node.id, node]));
    edges.forEach((edge) => { const a = byId.get(edge.source), b = byId.get(edge.target); if (!a || !b) return; const line = document.createElementNS(svg.namespaceURI, "line"); line.setAttribute("x1", a.x); line.setAttribute("y1", a.y); line.setAttribute("x2", b.x); line.setAttribute("y2", b.y); line.dataset.source = edge.source; line.dataset.target = edge.target; line.classList.add("research-graph-edge"); if (edge.comparison) line.classList.add("is-comparison"); scene.append(line); });
    const typeCounts = new Map();
    positioned.forEach((node) => {
      const typeIndex = typeCounts.get(node.type) || 0; typeCounts.set(node.type, typeIndex + 1);
      const isRoot = node.type === "document" || node.type === "model";
      const showLabel = isRoot || node.type === "equation" || node.type === "method" || node.type === "result" || node.type === "limitation" || ((node.type === "variable" || node.type === "parameter" || node.type === "input" || node.type === "output") && typeIndex < 10) || ((node.type === "reference" || node.type === "unknown" || node.type === "dataset") && typeIndex < 6);
      const group = document.createElementNS(svg.namespaceURI, "g"); group.classList.add("research-graph-node", `node-${node.type}`); if (showLabel) group.classList.add("is-label-visible"); group.dataset.nodeId = node.id; group.setAttribute("transform", `translate(${node.x} ${node.y})`); group.setAttribute("tabindex", "0"); group.setAttribute("role", "button"); group.setAttribute("aria-label", `${node.type}: ${node.label}`);
      const circle = document.createElementNS(svg.namespaceURI, "circle"); circle.setAttribute("r", isRoot ? "38" : node.type === "equation" ? "25" : node.type === "variable" || node.type === "parameter" ? "23" : "21");
      const label = document.createElementNS(svg.namespaceURI, "text"); label.setAttribute("y", isRoot ? "57" : node.type === "equation" ? "43" : "39"); label.textContent = graphDisplayLabel(node, typeIndex);
      const title = document.createElementNS(svg.namespaceURI, "title"); title.textContent = `${node.type}: ${node.label}`;
      group.append(circle, label, title); const select = () => selectNode(node, graph, svg); group.addEventListener("click", select); group.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") select(); }); scene.append(group);
    });
    let dragging = false, last = null;
    svg.addEventListener("wheel", (event) => { event.preventDefault(); state.viewport.scale = Math.max(0.5, Math.min(2.5, state.viewport.scale * (event.deltaY > 0 ? 0.9 : 1.1))); renderGraph(); }, { passive: false });
    svg.addEventListener("pointerdown", (event) => { if (event.target.closest(".research-graph-node")) return; dragging = true; last = { x: event.clientX, y: event.clientY }; svg.setPointerCapture(event.pointerId); });
    svg.addEventListener("pointermove", (event) => { if (!dragging) return; state.viewport.x += event.clientX - last.x; state.viewport.y += event.clientY - last.y; last = { x: event.clientX, y: event.clientY }; scene.setAttribute("transform", `translate(${state.viewport.x} ${state.viewport.y}) scale(${state.viewport.scale})`); });
    svg.addEventListener("pointerup", () => { dragging = false; }); viewport.append(svg); updateGraphStatus({ graph, visibleNodes: nodes.length, visibleEdges: edges.length, item });
  }

  function selectNode(node, graph, svg) {
    svg.querySelectorAll(".is-selected,.is-related").forEach((element) => element.classList.remove("is-selected", "is-related"));
    svg.classList.add("has-selection");
    svg.querySelector(`[data-node-id="${CSS.escape(node.id)}"]`)?.classList.add("is-selected");
    svg.querySelectorAll(`line[data-source="${CSS.escape(node.id)}"],line[data-target="${CSS.escape(node.id)}"]`).forEach((line) => { line.classList.add("is-related"); const other = line.dataset.source === node.id ? line.dataset.target : line.dataset.source; svg.querySelector(`[data-node-id="${CSS.escape(other)}"]`)?.classList.add("is-related"); });
    const evidence = graph.evidence.find((item) => node.evidenceIds?.includes(item.id)); renderEvidence(node, evidence, graph.artifact);
  }

  function renderEvidence(node, evidence, artifact) {
    const inspector = $("research-evidence-inspector"); inspector.hidden = false;
    const values = { SOURCE: evidence?.sourceUrl || artifact.source || null, ARTIFACT: artifact.title, PAGE: evidence?.page, SECTION: evidence?.section, EQUATION: evidence?.equation, "ORIGINAL TEXT": evidence?.originalText, "DETECTION METHOD": evidence?.detectionMethod, STATUS: evidence?.status || node.status };
    inspector.querySelector("dl").textContent = "";
    Object.entries(values).forEach(([key, value]) => { const wrapper = document.createElement("div"), dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = key; dd.textContent = value == null || value === "" ? "UNAVAILABLE" : Array.isArray(value) ? value.join(", ") : String(value); wrapper.append(dt, dd); inspector.querySelector("dl").append(wrapper); });
  }

  function updateGraphStatus(data) {
    const label = $("mapping-state-label"), summary = $("mapping-graph-summary");
    if (!data) { label.textContent = "NO ARTIFACT"; label.className = "status-pill status-muted"; summary.textContent = "Structural visualization · not physical scale"; return; }
    const comparison = state.comparison && $("mapping-view").value === "Comparison";
    label.textContent = comparison ? "COMPARISON" : `${data.item.artifact.type.toUpperCase()} LOADED`;
    label.className = "status-pill status-cyan";
    summary.textContent = `${data.graph.nodes.length} nodes · ${data.graph.edges.length} relations · ${data.graph.evidence.length} evidence links · showing ${data.visibleNodes}/${data.visibleEdges} · STRUCTURAL VISUALIZATION — NOT PHYSICAL SCALE`;
  }

  function renderExport() {
    const item = currentItem(), panel = $("research-export-panel"); panel.hidden = !item?.graph;
    if (item?.graph) $("research-export-status").textContent = `READY · ${item.graph.nodes.length} nodes · deterministic context`;
  }

  function renderAll() { renderQueue(); populateSelectors(); renderGraph(); renderExport(); }

  function download(name, type, content) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const link = document.createElement("a");
    link.href = url; link.download = name; link.hidden = true;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportAction(kind) {
    const item = currentItem(); if (!item?.graph) return;
    const markdown = Core.exportMarkdown(item.graph, state.comparison), base = `pcs-research-context-${Core.slug(item.artifact.title)}`;
    if (kind === "copy") navigator.clipboard.writeText(Core.copyPrompt(item.graph, state.comparison)).then(() => $("research-export-status").textContent = "COPIED FOR AI").catch(() => $("research-export-status").textContent = "COPY UNAVAILABLE — use downloads");
    if (kind === "markdown") { download(`${base}.md`, "text/markdown", markdown); $("research-export-status").textContent = "MARKDOWN DOWNLOADED"; }
    if (kind === "json") { download(`${base}.json`, "application/json", JSON.stringify(Core.createExport(item.graph, state.comparison), null, 2)); $("research-export-status").textContent = "JSON DOWNLOADED"; }
  }

  function bind() {
    document.querySelector('[data-queue-reference="paper"]')?.addEventListener("click", importPaper);
    document.querySelector('[data-queue-reference="model"]')?.addEventListener("click", importModel);
    $("external-research-search")?.addEventListener("click", () => { const query = $("external-research-query").value.trim(); if (query) window.open(Core.googleSearchUrl(query), "_blank", "noopener,noreferrer"); });
    $("external-research-query")?.addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); $("external-research-search").click(); } });
    $("compare-queue-clear")?.addEventListener("click", clearQueue); $("compare-queue-analyze")?.addEventListener("click", analyze); $("research-queue-compare")?.addEventListener("click", compare); $("mapping-compare")?.addEventListener("click", compare);
    $("mapping-artifact")?.addEventListener("change", (event) => { state.selectedId = event.target.value; state.comparison = null; renderAll(); });
    ["mapping-view", "mapping-mode", "mapping-layer"].forEach((id) => $(id)?.addEventListener("change", renderGraph));
    $("mapping-reset")?.addEventListener("click", () => { state.viewport = { scale: 1, x: 0, y: 0 }; $("mapping-layer").value = "all"; renderGraph(); });
    document.querySelectorAll("[data-research-export]").forEach((button) => button.addEventListener("click", () => exportAction(button.dataset.researchExport)));
  }

  async function init() { state.db = await openDb(); await loadPersisted(); bind(); renderAll(); if (state.items.length) setStatus(`RESTORED — ${state.items.length} persisted artifact(s).`); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true }); else init();
  window.PCSResearchRuntime = { state, analyze, compare, renderAll };
})();
