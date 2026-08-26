(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSResearchWorkspace = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const GRAPH_SCHEMA = "pcs-research-graph-v1";
  const EXPORT_SCHEMA = "pcs-research-export-v1";
  const DETECTION_METHODS = new Set(["EXACT", "METADATA", "PARSER", "PATTERN_MATCH", "USER_PROVIDED", "TERM_MATCH", "POSSIBLE_MAPPING", "HUMAN_VALIDATION_REQUIRED"]);
  const MAX_GRAPH_NODES = 180;

  function slug(value) {
    return String(value || "artifact").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || "artifact";
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
  }

  function stableId(prefix, value, index) {
    let hash = 2166136261;
    const input = `${prefix}:${value}:${index || 0}`;
    for (let i = 0; i < input.length; i += 1) hash = Math.imul(hash ^ input.charCodeAt(i), 16777619);
    return `${prefix}-${(hash >>> 0).toString(36)}`;
  }

  async function sha256(text) {
    const source = String(text || "");
    if (globalThis.crypto && globalThis.crypto.subtle && typeof TextEncoder !== "undefined") {
      const bytes = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(source));
      return Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, "0")).join("");
    }
    return stableId("hash", source, source.length);
  }

  function googleSearchUrl(query) {
    return `https://www.google.com/search?q=${encodeURIComponent(String(query || "").trim())}`;
  }

  function classifyReference(input) {
    const value = String(input || "").trim();
    const doiMatch = value.match(/(?:https?:\/\/(?:dx\.)?doi\.org\/)?(10\.\d{4,9}\/[-._;()/:A-Z0-9]+)/i);
    if (doiMatch) return { kind: "doi", value: doiMatch[1].replace(/[.,;]+$/, ""), canonicalUrl: `https://doi.org/${doiMatch[1]}` };
    const arxivMatch = value.match(/(?:arxiv\s*:\s*|arxiv\.org\/(?:abs|pdf)\/)?([a-z-]+(?:\.[A-Z]{2})?\/\d{7}|\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?/i);
    if (arxivMatch && (/arxiv/i.test(value) || /^\d{4}\.\d{4,5}(?:v\d+)?$/i.test(value))) {
      return { kind: "arxiv", value: arxivMatch[1], canonicalUrl: `https://arxiv.org/abs/${arxivMatch[1]}` };
    }
    try {
      const parsed = new URL(value);
      if (/^https?:$/.test(parsed.protocol)) return { kind: "url", value: parsed.href, canonicalUrl: parsed.href };
    } catch (_) {}
    return { kind: "text", value, canonicalUrl: null };
  }

  function splitLines(text) { return String(text || "").replace(/\r\n?/g, "\n").split("\n"); }

  function detectSections(text, pages) {
    const lines = splitLines(text);
    const sections = [];
    let current = null;
    lines.forEach((raw, index) => {
      const line = raw.trim();
      const heading = line.length > 1 && line.length < 100 && (
        /^(?:\d+(?:\.\d+)*[.)]?\s+)?(?:abstract|introduction|background|methods?|methodology|materials|data|results?|discussion|conclusions?|limitations?|references|bibliography|appendix)\b/i.test(line) ||
        (/^[A-Z][A-Z\s\d:&/()-]{3,70}$/.test(line) && /[A-Z]/.test(line))
      );
      if (heading) {
        current = { title: line, line: index + 1, page: pageForOffset(text, text.indexOf(raw), pages), text: "" };
        sections.push(current);
      } else if (current && line) current.text += `${line}\n`;
    });
    return sections.slice(0, 60);
  }

  function pageForOffset(text, offset, pages) {
    if (!Array.isArray(pages) || !pages.length) return null;
    let cursor = 0;
    for (const page of pages) {
      cursor += String(page.text || "").length + 1;
      if (offset <= cursor) return page.page || null;
    }
    return null;
  }

  function contextFor(text, match, radius) {
    const start = Math.max(0, match.index - (radius || 90));
    const end = Math.min(text.length, match.index + match[0].length + (radius || 90));
    return text.slice(start, end).replace(/\s+/g, " ").trim();
  }

  function detectEquations(text, pages) {
    const source = String(text || "");
    const candidates = [];
    const patterns = [
      /(?:^|\n)[ \t]*([A-Za-zΑ-ω∂∆∇][A-Za-z0-9Α-ω∂∆∇_{}()[\],.' \t+*/^·−-]{0,90}=[ \t]*[^=\n]{1,140})/g,
      /(?:∂|∆|∇)[^\n]{0,120}/g
    ];
    patterns.forEach((pattern) => {
      let match;
      while ((match = pattern.exec(source)) && candidates.length < 60) {
        const value = (match[1] || match[0]).trim();
        if (!candidates.some((item) => item.text === value)) candidates.push({
          text: value,
          page: pageForOffset(source, match.index, pages),
          context: contextFor(source, match, 100),
          detectionMethod: "PATTERN_MATCH",
          status: "EQUATION CANDIDATE"
        });
      }
    });
    return candidates;
  }

  function detectVariables(text) {
    const source = String(text || "");
    const found = new Set();
    const explicit = /\b(?:variable|parameter|where|let)\s+([A-Za-zΑ-ωρλΛ][A-Za-z0-9_ρλΛ]*)\b/gi;
    let match;
    while ((match = explicit.exec(source))) found.add(match[1]);
    const equationSymbols = detectEquations(source).flatMap((equation) => equation.text.match(/\b[A-Za-zρλΛ][A-Za-z0-9_ρλΛ]*\b/g) || []);
    const stop = new Set(["and", "the", "where", "for", "with", "from", "sin", "cos", "exp", "log"]);
    equationSymbols.forEach((symbol) => { if (!stop.has(symbol.toLowerCase()) && symbol.length <= 14) found.add(symbol); });
    (source.match(/(?:CO₂|CO2|ρ|λ|Λ|∆|Δ)/g) || []).forEach((symbol) => found.add(symbol));
    return Array.from(found).slice(0, 80).map((symbol) => ({ symbol, status: "DETECTED", detectionMethod: "PATTERN_MATCH" }));
  }

  function detectUnits(text) {
    const pattern = /(?:\b(?:K|Pa|hPa|kPa|ppm|ppb|kg|g|m|km|s|hr|day|yr|Hz|W|J|N|mol|°C|mm|cm)\b|W\s*\/\s*m(?:²|2)|m\s*\/\s*s(?:²|2)?|kg\s*\/\s*m(?:²|2|³|3))/g;
    return Array.from(new Set(String(text || "").match(pattern) || [])).slice(0, 50).map((unit) => ({ unit, status: "DETECTED", detectionMethod: "PATTERN_MATCH" }));
  }

  function detectReferences(text, pages) {
    const lines = splitLines(text);
    const start = lines.findIndex((line) => /^\s*(references|bibliography)\s*$/i.test(line));
    if (start < 0) return [];
    return lines.slice(start + 1).map((line, index) => ({ line: line.trim(), lineNumber: start + index + 2 })).filter((item) => /^\s*(?:\[?\d+\]?|[A-Z][A-Za-z'’-]+,?\s+[A-Z])/.test(item.line) && item.line.length > 15).slice(0, 100).map((item) => ({
      text: item.line,
      page: pageForOffset(String(text || ""), String(text || "").indexOf(item.line), pages),
      detectionMethod: "PARSER"
    }));
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], field = "", quoted = false;
    const source = String(text || "");
    for (let i = 0; i <= source.length; i += 1) {
      const char = source[i] || "\n";
      if (char === '"' && quoted && source[i + 1] === '"') { field += '"'; i += 1; }
      else if (char === '"') quoted = !quoted;
      else if (char === "," && !quoted) { row.push(field); field = ""; }
      else if (char === "\n" && !quoted) { row.push(field); if (row.some((cell) => cell.trim())) rows.push(row); row = []; field = ""; }
      else field += char;
    }
    const headers = (rows.shift() || []).map((value) => value.trim());
    const records = rows.map((values) => Object.fromEntries(headers.map((header, index) => [header, values[index] == null ? "" : values[index].trim()])));
    const columns = headers.map((name) => {
      const values = records.map((record) => record[name]).filter((value) => value !== "");
      const numeric = values.length > 0 && values.every((value) => Number.isFinite(Number(value)));
      const unitMatch = name.match(/(?:\[([^\]]+)\]|\(([^)]+)\))\s*$/);
      return { name, type: numeric ? "numeric" : "text", unit: unitMatch ? (unitMatch[1] || unitMatch[2]) : null };
    });
    return { headers, rows: records, columns };
  }

  function extractJsonModel(value) {
    let parsed;
    try { parsed = typeof value === "string" ? JSON.parse(value) : value; }
    catch (error) { const invalid = new Error("INVALID MODEL FILE"); invalid.code = "INVALID_MODEL_FILE"; throw invalid; }
    if (!parsed || typeof parsed !== "object") { const invalid = new Error("INVALID MODEL FILE"); invalid.code = "INVALID_MODEL_FILE"; throw invalid; }
    const list = (candidate) => Array.isArray(candidate) ? candidate : candidate && typeof candidate === "object" ? Object.keys(candidate) : [];
    return {
      parsed,
      variables: list(parsed.variables).map((item) => typeof item === "string" ? { symbol: item } : item),
      parameters: list(parsed.parameters).map((item) => typeof item === "string" ? { symbol: item } : item),
      relations: list(parsed.relations || parsed.relationships || parsed.edges),
      equations: list(parsed.equations).map((item) => typeof item === "string" ? { text: item } : item),
      inputs: list(parsed.inputs), outputs: list(parsed.outputs), layers: list(parsed.layers)
    };
  }

  async function normalizeTextArtifact(input) {
    const text = String(input.text || "");
    return {
      id: input.id || stableId("paper", input.name || input.title || text.slice(0, 80), Date.now()),
      hash: await sha256(text), type: "paper", title: input.title || input.name || "Untitled paper", authors: input.authors || null,
      year: input.year || null, doi: input.doi || null, arxivId: input.arxivId || null, url: input.url || null,
      source: input.source || "USER_UPLOAD", text, pages: input.pages || null, sections: detectSections(text, input.pages),
      equations: detectEquations(text, input.pages), variables: detectVariables(text), units: detectUnits(text), references: detectReferences(text, input.pages),
      metadata: input.metadata || {}, importedAt: input.importedAt || new Date().toISOString(),
      provenance: input.provenance || { method: "USER_PROVIDED", filename: input.name || null }
    };
  }

  async function normalizeModelArtifact(input) {
    const format = String(input.format || "txt").toLowerCase();
    const raw = input.rawData == null ? "" : input.rawData;
    let content = { variables: [], parameters: [], relations: [], equations: [], inputs: [], outputs: [], layers: [] };
    if (format === "json") content = extractJsonModel(raw);
    else if (format === "csv") {
      const csv = parseCsv(raw);
      content = { ...content, csv, variables: csv.columns.map((column) => ({ symbol: column.name, type: column.type, unit: column.unit })) };
    } else {
      content.variables = detectVariables(raw);
      content.equations = detectEquations(raw);
    }
    return {
      id: input.id || stableId("model", input.name || input.title || String(raw).slice(0, 80), Date.now()), hash: await sha256(typeof raw === "string" ? raw : JSON.stringify(raw)),
      type: "model", title: input.title || input.name || "Untitled model", format,
      variables: content.variables, parameters: content.parameters, relations: content.relations, equations: content.equations,
      inputs: content.inputs, outputs: content.outputs, layers: content.layers, rawData: raw, parsedData: content.parsed || content.csv || null,
      metadata: input.metadata || {}, importedAt: input.importedAt || new Date().toISOString(),
      provenance: input.provenance || { method: "USER_PROVIDED", filename: input.name || null }
    };
  }

  function evidenceFor(artifact, source, type, index) {
    return {
      id: stableId("evidence", `${artifact.id}:${type}:${JSON.stringify(source)}`, index), artifactId: artifact.id,
      sourceUrl: artifact.url || null, page: source.page || null, section: source.section || null, paragraph: source.paragraph || null,
      equation: type === "equation" ? (source.text || null) : null, originalText: source.context || source.text || source.symbol || source.unit || null,
      detectionMethod: DETECTION_METHODS.has(source.detectionMethod) ? source.detectionMethod : "PARSER", status: source.status || "DETECTED"
    };
  }

  function buildResearchGraph(artifact) {
    const nodes = [], edges = [], evidence = [];
    const rootId = stableId(artifact.type === "model" ? "model" : "document", artifact.id, 0);
    nodes.push({ id: rootId, type: artifact.type === "model" ? "model" : "document", label: artifact.title, artifactId: artifact.id, evidenceIds: [] });
    const add = (type, label, source, index, relation) => {
      if (!label || nodes.length >= MAX_GRAPH_NODES) return;
      const nodeId = stableId(type, `${artifact.id}:${label}`, index);
      const ev = evidenceFor(artifact, source || {}, type, index);
      evidence.push(ev);
      nodes.push({ id: nodeId, type, label: String(label).slice(0, 180), artifactId: artifact.id, evidenceIds: [ev.id], status: source && source.status || "DETECTED" });
      edges.push({ id: stableId("edge", `${rootId}:${nodeId}`, index), source: rootId, target: nodeId, type: relation || "contains", evidenceIds: [ev.id] });
    };
    (artifact.sections || []).forEach((item, i) => add(sectionNodeType(item.title), item.title, { ...item, detectionMethod: "PARSER" }, i));
    (artifact.variables || []).forEach((item, i) => add("variable", item.symbol || item.name, item, i));
    (artifact.parameters || []).forEach((item, i) => add("parameter", item.symbol || item.name || JSON.stringify(item), { ...item, detectionMethod: "PARSER" }, i));
    (artifact.equations || []).forEach((item, i) => add("equation", item.text || String(item), item, i));
    (artifact.references || []).forEach((item, i) => add("reference", item.text, item, i, "references"));
    (artifact.inputs || []).forEach((item, i) => add("input", item.name || item.symbol || String(item), { detectionMethod: "PARSER" }, i, "input_to"));
    (artifact.outputs || []).forEach((item, i) => add("output", item.name || item.symbol || String(item), { detectionMethod: "PARSER" }, i, "output_of"));
    (artifact.relations || []).forEach((relation, i) => {
      const label = typeof relation === "string" ? relation : relation.label || relation.type || JSON.stringify(relation);
      add("unknown", label, { originalText: label, detectionMethod: "PARSER", status: "EXPLICIT RELATION" }, i, "contains");
    });
    return {
      schema_version: GRAPH_SCHEMA, artifact: summarizeArtifact(artifact), nodes, edges, evidence,
      analysis: { method: "DETERMINISTIC", externalAiCalls: 0, nodeLimit: MAX_GRAPH_NODES, truncated: nodes.length >= MAX_GRAPH_NODES },
      provenance: { generatedAt: new Date().toISOString(), artifactHash: artifact.hash, detectorVersion: "pcs-deterministic-v1" }
    };
  }

  function classifyResearchStructure(graph) {
    const nodes = Array.isArray(graph && graph.nodes) ? graph.nodes : [];
    const THEOREM_RE = /theorem|lemma|proposition|corollary|definition|proof/i;
    let theoremCount = 0, equationCount = 0, variableCount = 0, methodCount = 0;
    let resultCount = 0, inputCount = 0, outputCount = 0, referenceCount = 0, sectionCount = 0;
    nodes.forEach((node) => {
      if (node.type === "unknown" && THEOREM_RE.test(node.label)) theoremCount++;
      if (node.type === "equation") equationCount++;
      if (node.type === "variable" || node.type === "parameter") variableCount++;
      if (node.type === "method") methodCount++;
      if (node.type === "result" || node.type === "limitation") resultCount++;
      if (node.type === "input") inputCount++;
      if (node.type === "output") outputCount++;
      if (node.type === "reference") referenceCount++;
      if (node.type === "unknown") sectionCount++;
    });
    const signals = { theoremCount, equationCount, variableCount, methodCount, resultCount, inputCount, outputCount, referenceCount, sectionCount };
    if (theoremCount >= 2 || (theoremCount >= 1 && equationCount >= 2)) {
      return { type: "MATHEMATICAL_STRUCTURE", label: "Mathematical-style", confidence: "HIGH", signals };
    }
    if (equationCount >= 3 && resultCount >= 1 && methodCount >= 1 && inputCount === 0 && outputCount === 0) {
      return { type: "PHYSICAL_MODEL", label: "Physical-model", confidence: resultCount >= 2 ? "HIGH" : "MEDIUM", signals };
    }
    if (inputCount >= 1 && outputCount >= 1) {
      return { type: "MODEL_DEPENDENCY", label: "Model dependency", confidence: (inputCount >= 2 && outputCount >= 2) ? "HIGH" : "MEDIUM", signals };
    }
    if (methodCount >= 1 && resultCount >= 1 && referenceCount >= 2) {
      return { type: "RESEARCH_FLOW", label: "Research flow", confidence: "MEDIUM", signals };
    }
    let partialMatches = 0;
    if (theoremCount >= 1 || equationCount >= 2) partialMatches++;
    if (equationCount >= 2 && resultCount >= 1) partialMatches++;
    if ((inputCount >= 1 || outputCount >= 1) && equationCount >= 1) partialMatches++;
    if (partialMatches >= 2) {
      return { type: "MIXED_STRUCTURE", label: "Mixed", confidence: "LOW", signals };
    }
    return { type: "GENERIC_NETWORK", label: "Generic network", confidence: "LOW", signals };
  }

  function nodeVisualPriority(node) {
    const TIER1_RE = /theorem|lemma|proposition|research question/i;
    if (node.type === "document" || node.type === "model" || TIER1_RE.test(node.label || "")) return 1;
    if (node.type === "equation" || node.type === "method" || node.type === "result" || node.type === "input" || node.type === "output") return 2;
    if (node.type === "variable" || node.type === "parameter" || node.type === "dataset" || node.type === "definition" || node.type === "limitation") return 3;
    return 4;
  }

  function sectionNodeType(title) {
    const value = String(title || "").toLowerCase();
    if (/method/.test(value)) return "method";
    if (/result/.test(value)) return "result";
    if (/limitation/.test(value)) return "limitation";
    if (/data/.test(value)) return "dataset";
    return "unknown";
  }

  function summarizeArtifact(artifact) {
    return { id: artifact.id, hash: artifact.hash, type: artifact.type, title: artifact.title, authors: artifact.authors || null, year: artifact.year || null, doi: artifact.doi || null, arxivId: artifact.arxivId || null, url: artifact.url || null, source: artifact.source || null, importedAt: artifact.importedAt };
  }

  function normalizedTerms(graph) {
    const map = new Map();
    graph.nodes.forEach((node) => {
      const key = node.label.toLowerCase().trim();
      if (key.length > 1 || node.type === "variable" || node.type === "parameter" || node.type === "input" || node.type === "output") map.set(key, node);
    });
    return map;
  }

  function compareGraphs(graphs) {
    const pairs = [], shared = [], differences = [];
    for (let i = 0; i < graphs.length; i += 1) for (let j = i + 1; j < graphs.length; j += 1) {
      const left = normalizedTerms(graphs[i]), right = normalizedTerms(graphs[j]);
      const matches = [];
      left.forEach((node, term) => { if (right.has(term)) matches.push({ term, matchType: "EXACT MATCH", leftNode: node.id, rightNode: right.get(term).id }); });
      const leftOnly = Array.from(left.keys()).filter((term) => !right.has(term));
      const rightOnly = Array.from(right.keys()).filter((term) => !left.has(term));
      pairs.push({ leftArtifact: graphs[i].artifact.id, rightArtifact: graphs[j].artifact.id, matches, leftOnly, rightOnly, scientificEquivalenceAsserted: false });
      shared.push(...matches);
      differences.push(...leftOnly.map((term) => ({ artifactId: graphs[i].artifact.id, term })), ...rightOnly.map((term) => ({ artifactId: graphs[j].artifact.id, term })));
    }
    return { schema_version: "pcs-research-comparison-v1", artifacts: graphs.map((graph) => graph.artifact), pairs, shared, differences, method: "EXACT STRING MATCH", humanValidationRequired: true, scientificEquivalenceAsserted: false };
  }

  function createExport(graph, comparison) {
    return { schema_version: EXPORT_SCHEMA, artifact: graph.artifact, graph, comparison: comparison || null, evidence: graph.evidence, validation: { status: "NOT_SCIENTIFICALLY_VALIDATED", externalAiCalls: 0 } };
  }

  function exportMarkdown(graph, comparison) {
    const artifact = graph.artifact;
    const byType = (type) => graph.nodes.filter((node) => node.type === type).map((node) => `- ${node.label}`).join("\n") || "- Unavailable";
    const evidence = graph.evidence.slice(0, 60).map((item) => `- [${item.detectionMethod}] ${item.originalText || "Unavailable"}${item.page ? ` (page ${item.page})` : ""}`).join("\n") || "- Unavailable";
    return `# PCS RESEARCH CONTEXT\n\n## Artifact\n\n- Title: ${artifact.title || "Unavailable"}\n- Type: ${artifact.type}\n- Source: ${artifact.source || artifact.url || "Unavailable"}\n- Authors: ${Array.isArray(artifact.authors) ? artifact.authors.join(", ") : artifact.authors || "Unavailable"}\n- Year: ${artifact.year || "Unavailable"}\n- DOI: ${artifact.doi || "Unavailable"}\n- arXiv: ${artifact.arxivId || "Unavailable"}\n\n## Detected Variables\n\n${byType("variable")}\n\n## Equation Candidates\n\n${byType("equation")}\n\n## Explicit Relations\n\n${graph.edges.map((edge) => `- ${edge.type}: ${edge.source} → ${edge.target}`).join("\n") || "- Unavailable"}\n\n## Evidence\n\n${evidence}\n\n## Comparison\n\n${comparison ? `- Exact matches: ${comparison.shared.length}\n- Human validation required: YES` : "- Not performed"}\n\n## Validation Status\n\nNOT SCIENTIFICALLY VALIDATED. Deterministic extraction only; external AI calls: 0.\n`;
  }

  function copyPrompt(graph, comparison) {
    return `Analyze the following PCS Research Context.\n\nDistinguish source facts from your interpretation.\nDo not assume that similar terminology means scientific equivalence.\nWhen making a claim, refer to the supplied page, section, equation, or evidence reference where available.\nDo not claim that PCS models are validated unless explicit supporting evidence is present.\n\n${exportMarkdown(graph, comparison)}`;
  }

  return { GRAPH_SCHEMA, EXPORT_SCHEMA, MAX_GRAPH_NODES, escapeHtml, slug, sha256, googleSearchUrl, classifyReference, detectSections, detectEquations, detectVariables, detectUnits, detectReferences, parseCsv, extractJsonModel, normalizeTextArtifact, normalizeModelArtifact, buildResearchGraph, compareGraphs, createExport, exportMarkdown, copyPrompt, classifyResearchStructure, nodeVisualPriority };
});
