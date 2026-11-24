(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.PCSResearchWorkspace = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const GRAPH_SCHEMA = "pcs-research-graph-v1";
  const EXPORT_SCHEMA = "pcs-research-export-v1";
  const PHENOMENON_SCHEMA = "pcs-phenomenon-profile-v1";
  const MATHEMATICAL_SCHEMA = "pcs-mathematical-representation-profile-v1";
  const DETECTOR_VERSION = "pcs-deterministic-v5.0-production-unified";
  const PROFILE_STATUSES = new Set(["EXPLICIT", "STRONG_PATTERN", "MIXED", "UNKNOWN", "HUMAN_REVIEW", "PROVIDER_METADATA"]);
  const STRUCTURAL_TYPES = ["definition", "lemma", "theorem", "proposition", "corollary", "proof", "conjecture", "hypothesis", "assumption"];
  const DETECTION_METHODS = new Set(["EXACT", "METADATA", "PARSER", "PATTERN_MATCH", "USER_PROVIDED", "TERM_MATCH", "POSSIBLE_MAPPING", "HUMAN_VALIDATION_REQUIRED"]);
  const MAX_GRAPH_NODES = 180;
  // <<< GENERATED renderer capabilities — do not edit by hand
  // Source: pcs-representation-binding.js + pcs-figure-pipeline.js.
  // AVAILABLE means the pipeline produced a figure when this was generated.
  // Regenerate with scripts/generate-renderer-capabilities.mjs; a test compares.
  const MATHEMATICAL_RENDERER_CAPABILITIES = Object.freeze({
    ABSTRACT_DOMAIN: "NOT_IMPLEMENTED",
    BALL: "NOT_IMPLEMENTED",
    COMPLEX_PLANE: "AVAILABLE",
    CONFIGURATION_SPACE: "NOT_IMPLEMENTED",
    CRITICAL_LINE: "AVAILABLE",
    CURVE: "AVAILABLE",
    DISTRIBUTION: "NOT_IMPLEMENTED",
    EUCLIDEAN_SPACE: "NOT_IMPLEMENTED",
    FIELD: "NOT_IMPLEMENTED",
    FUNCTION: "NOT_IMPLEMENTED",
    FUNCTION_SPACE: "NOT_IMPLEMENTED",
    GRAPH: "AVAILABLE",
    GRAPH_SPACE: "NOT_IMPLEMENTED",
    HILBERT_SPACE: "NOT_IMPLEMENTED",
    LINE: "NOT_IMPLEMENTED",
    LINE_SEGMENT: "AVAILABLE",
    LINE_SEGMENT_FAMILY: "AVAILABLE",
    MANIFOLD: "AVAILABLE",
    MANIFOLD_SPACE: "NOT_IMPLEMENTED",
    NETWORK: "AVAILABLE",
    OPERATOR: "NOT_IMPLEMENTED",
    ORBIT: "AVAILABLE",
    PARAMETER_SPACE: "NOT_IMPLEMENTED",
    PHASE_SPACE: "NOT_IMPLEMENTED",
    PLANE: "NOT_IMPLEMENTED",
    POINT: "NOT_IMPLEMENTED",
    PROBABILITY_SPACE: "NOT_IMPLEMENTED",
    REAL_LINE: "NOT_IMPLEMENTED",
    REAL_PLANE: "NOT_IMPLEMENTED",
    REAL_SPACE: "NOT_IMPLEMENTED",
    SCALAR_FIELD: "NOT_IMPLEMENTED",
    SET: "NOT_IMPLEMENTED",
    SET_GEOMETRY: "NOT_IMPLEMENTED",
    SPHERE: "NOT_IMPLEMENTED",
    STATE_SPACE: "NOT_IMPLEMENTED",
    SURFACE: "NOT_IMPLEMENTED",
    TENSOR_FIELD: "NOT_IMPLEMENTED",
    TOPOLOGY: "NOT_IMPLEMENTED",
    TRAJECTORY: "AVAILABLE",
    UNKNOWN: "NOT_IMPLEMENTED",
    VECTOR_FIELD: "AVAILABLE",
    VECTOR_SPACE: "NOT_IMPLEMENTED",
    ZERO_SET: "AVAILABLE",
  });

  // Why a representation is not implemented. A term absent from the binding
  // table reads NOT_IN_BINDING_TABLE rather than sharing a word with one that
  // was considered and has no scene.
  const MATHEMATICAL_RENDERER_REASONS = Object.freeze({
    ABSTRACT_DOMAIN: "AMBIENT_SPACE_NOT_AN_OBJECT",
    BALL: "NO_SCENE_OBJECT",
    CONFIGURATION_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    DISTRIBUTION: "REQUIRES_NUMERIC_DATA",
    EUCLIDEAN_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    FIELD: "AMBIENT_SPACE_NOT_AN_OBJECT",
    FUNCTION: "REQUIRES_NUMERIC_DATA",
    FUNCTION_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    GRAPH_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    HILBERT_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    LINE: "NO_SCENE_OBJECT",
    MANIFOLD_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    OPERATOR: "REQUIRES_NUMERIC_DATA",
    PARAMETER_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    PHASE_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    PLANE: "NO_SCENE_OBJECT",
    POINT: "NO_SCENE_OBJECT",
    PROBABILITY_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    REAL_LINE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    REAL_PLANE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    REAL_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    SCALAR_FIELD: "NO_SCENE_OBJECT",
    SET: "NO_SCENE_OBJECT",
    SET_GEOMETRY: "NO_SCENE_OBJECT",
    SPHERE: "NO_SCENE_OBJECT",
    STATE_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
    SURFACE: "NO_SCENE_OBJECT",
    TENSOR_FIELD: "NO_SCENE_OBJECT",
    TOPOLOGY: "NOT_A_GEOMETRIC_OBJECT",
    UNKNOWN: "NOT_A_GEOMETRIC_OBJECT",
    VECTOR_SPACE: "AMBIENT_SPACE_NOT_AN_OBJECT",
  });
  // >>> END GENERATED renderer capabilities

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

  // ---------------------------------------------------------------------------
  // Remote source planning. A pasted address is turned into a plan for where
  // the paper's own bytes live; the runtime fetches them and hands them to the
  // same parser an upload uses. Nothing here touches the network, so every
  // rewrite below is testable without a browser.
  // ---------------------------------------------------------------------------
  const REMOTE_LIMITS = Object.freeze({ maxPdfBytes: 40 * 1024 * 1024, maxTextBytes: 8 * 1024 * 1024, timeoutMs: 45000 });
  // Plain-text formats read as text, never executed. Proof-assistant and
  // source files are text like any other.
  const REMOTE_TEXT_EXTENSIONS = new Set(["txt", "text", "md", "markdown", "rst", "tex", "bib", "org", "adoc", "lean", "agda", "v", "thy", "hs", "ml", "py", "jl", "sage"]);
  const REMOTE_MARKDOWN_EXTENSIONS = new Set(["md", "markdown"]);

  function remoteExtension(name) {
    const match = String(name || "").toLowerCase().match(/\.([a-z0-9]+)$/);
    return match ? match[1] : "";
  }

  function filenameFromUrl(url) {
    try {
      const segments = new URL(url).pathname.split("/").filter(Boolean);
      const last = segments.length ? segments[segments.length - 1] : "";
      // Zenodo serves a file at .../files/<name>/content.
      const name = last === "content" && segments.length > 1 ? segments[segments.length - 2] : last;
      return decodeURIComponent(name) || null;
    } catch (_) { return null; }
  }

  function planRemoteSource(input) {
    const ref = classifyReference(input);
    if (ref.kind === "doi") {
      const zenodo = ref.value.match(/^10\.5281\/zenodo\.(\d+)$/i);
      if (zenodo) return { action: "zenodo", recordId: zenodo[1], doi: ref.value, ref };
      const arxiv = ref.value.match(/^10\.48550\/arxiv\.(.+)$/i);
      if (arxiv) return { action: "arxiv", id: arxiv[1], url: `https://arxiv.org/pdf/${arxiv[1]}`, doi: ref.value, ref: { kind: "arxiv", value: arxiv[1], canonicalUrl: `https://arxiv.org/abs/${arxiv[1]}` } };
      return { action: "doi", doi: ref.value, ref };
    }
    if (ref.kind === "arxiv") return { action: "arxiv", id: ref.value, url: `https://arxiv.org/pdf/${ref.value}`, ref };
    if (ref.kind !== "url") return { action: "text", ref };
    const parsed = new URL(ref.value);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (host === "zenodo.org") {
      const index = segments.findIndex((segment) => segment === "records" || segment === "record");
      const recordId = index >= 0 && /^\d+$/.test(segments[index + 1] || "") ? segments[index + 1] : null;
      if (recordId && segments[index + 2] === "files" && segments[index + 3]) {
        const name = decodeURIComponent(segments[index + 3]);
        return { action: "fetch", url: `https://zenodo.org/api/records/${recordId}/files/${encodeURIComponent(name)}/content`, filename: name, rewrittenFrom: ref.value, ref };
      }
      if (recordId) return { action: "zenodo", recordId, doi: null, ref };
    }
    if (host === "github.com" && segments.length >= 2) {
      const owner = segments[0], repo = segments[1].replace(/\.git$/i, ""), rest = segments.slice(2);
      if ((rest[0] === "blob" || rest[0] === "raw") && rest.length >= 3) {
        const url = `https://raw.githubusercontent.com/${owner}/${repo}/${rest.slice(1).join("/")}`;
        return { action: "fetch", url, filename: decodeURIComponent(rest[rest.length - 1]), rewrittenFrom: ref.value, ref };
      }
      if (rest.length === 0) {
        const base = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD`;
        return { action: "repository", owner, repo, readmeUrls: [`${base}/README.md`, `${base}/readme.md`, `${base}/README.markdown`, `${base}/README.txt`, `${base}/README`], ref };
      }
      if (rest[0] === "tree") return { action: "unsupported", reason: "GITHUB_DIRECTORY", hint: "This is a GitHub folder, not a file. Open one file in it and paste that file's address.", ref };
    }
    return { action: "fetch", url: ref.value, filename: filenameFromUrl(ref.value), rewrittenFrom: null, ref };
  }

  function startsWithBytes(head, text) {
    if (!head || head.length < text.length) return false;
    for (let i = 0; i < text.length; i += 1) if (head[i] !== text.charCodeAt(i)) return false;
    return true;
  }

  // Decide what fetched bytes are. The bytes outrank the label: a ".pdf"
  // address that returns an HTML error page is an HTML page.
  function classifyRemoteContent({ contentType, filename, head }) {
    const type = String(contentType || "").toLowerCase().split(";")[0].trim();
    const extension = remoteExtension(filename);
    const bytes = head || new Uint8Array(0);
    let offset = 0;
    while (offset < bytes.length && offset < 1024 && bytes[offset] !== 0x25 && (bytes[offset] <= 0x20 || bytes[offset] === 0xef || bytes[offset] === 0xbb || bytes[offset] === 0xbf)) offset += 1;
    if (startsWithBytes(bytes.subarray(offset), "%PDF-")) return "pdf";
    const sniff = Array.from(bytes.subarray(0, 512)).map((code) => String.fromCharCode(code)).join("").trim().toLowerCase();
    const looksHtml = sniff.startsWith("<!doctype html") || sniff.startsWith("<html") || (sniff.startsWith("<") && /<(?:head|body|script|meta)\b/.test(sniff));
    if (type === "text/html" || type === "application/xhtml+xml" || looksHtml) {
      // A Markdown or source file served as text/html by a misconfigured host
      // is still that file, unless its bytes are a web page.
      if (!looksHtml && (REMOTE_MARKDOWN_EXTENSIONS.has(extension) || REMOTE_TEXT_EXTENSIONS.has(extension))) return REMOTE_MARKDOWN_EXTENSIONS.has(extension) ? "markdown" : "text";
      return "html";
    }
    if (type === "application/pdf" || extension === "pdf") return "binary";
    if (REMOTE_MARKDOWN_EXTENSIONS.has(extension) || type === "text/markdown" || type === "text/x-markdown") return "markdown";
    if (REMOTE_TEXT_EXTENSIONS.has(extension) || type.startsWith("text/")) return "text";
    // Unlabelled bytes with no NUL in the first block are read as text.
    const probe = bytes.subarray(0, 4096);
    for (let i = 0; i < probe.length; i += 1) if (probe[i] === 0) return "binary";
    return probe.length ? "text" : "binary";
  }

  function markdownTitle(text) {
    const lines = splitLines(text);
    let index = 0;
    if ((lines[0] || "").trim() === "---") {
      for (index = 1; index < lines.length && index < 60; index += 1) {
        const line = lines[index].trim();
        if (line === "---" || line === "...") { index += 1; break; }
        const yaml = line.match(/^title\s*:\s*["']?(.+?)["']?\s*$/i);
        if (yaml) return yaml[1].trim();
      }
    }
    for (; index < lines.length && index < 200; index += 1) {
      const heading = lines[index].match(/^\s{0,3}#\s+(.+?)\s*#*\s*$/);
      if (heading) return heading[1].replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").trim() || null;
      const next = lines[index + 1] || "";
      if (lines[index].trim() && /^\s*=+\s*$/.test(next)) return lines[index].trim();
    }
    return null;
  }

  // One deterministic pick from a record's files: an English PDF, then any
  // PDF, then a readable text file. The others are reported, not dropped.
  function selectRecordFile(files) {
    const list = (Array.isArray(files) ? files : []).filter((file) => file && file.key);
    const pdfs = list.filter((file) => remoteExtension(file.key) === "pdf");
    const english = pdfs.find((file) => /english|(?:^|[^a-z])en(?:[^a-z]|$)/i.test(file.key.replace(/\.pdf$/i, "")));
    const chosen = english || pdfs[0] || list.find((file) => REMOTE_TEXT_EXTENSIONS.has(remoteExtension(file.key))) || null;
    return { file: chosen, alternatives: list.filter((file) => file !== chosen).map((file) => file.key) };
  }

  function splitLines(text) { return String(text || "").replace(/\r\n?/g, "\n").split("\n"); }

  function detectSections(text, pages) {
    const lines = splitLines(text);
    const sections = [];
    let current = null;
    let offset = 0;
    lines.forEach((raw, index) => {
      const line = raw.trim();
      const numberedHeading = /^\d+(?:\.\d+)*[.)]?\s+[A-Z][^.!?]{2,90}$/.test(line) && !/^\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}$/i.test(line);
      const heading = line.length > 1 && line.length < 100 && (
        /^(?:\d+(?:\.\d+)*[.)]?\s+)?(?:abstract|introduction|background|methods?|methodology|materials(?: and methods)?|data(?: and methods)?|results?|discussion|conclusions?|limitations?|references|bibliography|appendix|data and code availability)\s*[:.]?$/i.test(line) ||
        numberedHeading
      );
      if (heading) {
        current = { title: line, line: index + 1, offset, page: pageForOffset(text, offset, pages), text: "" };
        sections.push(current);
      } else if (current && line) current.text += `${line}\n`;
      offset += raw.length + 1;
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

  // An equation candidate is the mathematical span around a relational
  // operator, not the sentence containing it. Capturing whole sentences is what
  // put prose into the FUNCTION / EQUATION SYSTEM figure, and -- because
  // variables were harvested from equation text -- put ordinary English words
  // such as "us" and "confusion" into the variable list. Both are the same
  // defect, so both are fixed here rather than by listing words to ignore.
  const PROSE_RUN = /(?:\b[a-z]{2,}\b[ ,]+){3,}/;      // three or more consecutive words
  const MATH_CHARS = /[=+\-−×⊕⊗∈⊂∫∑√^_{}()[\]|]/g;

  function mathematicalSpan(candidate) {
    const value = String(candidate || "").trim();
    const relational = value.search(/[=∈⊂⊆≤≥≠→↦]/);
    if (relational < 0) return "";
    // Walk outwards from the operator while the tokens remain mathematical.
    const before = value.slice(0, relational).split(/\s+/);
    const after = value.slice(relational).split(/\s+/);
    // Any purely alphabetic run of two or more letters, in either case, ends
    // the mathematical span: "= 0. The" must not carry "The" into the equation.
    const isProseWord = (token) => /^[A-Za-z]{2,}[.,;:]?$/.test(token) && !/[=+\-−^_(){}[\]]/.test(token);
    const lead = [];
    for (let i = before.length - 1; i >= 0; i -= 1) { if (isProseWord(before[i])) break; lead.unshift(before[i]); }
    const tail = [];
    for (const token of after) { if (isProseWord(token)) break; tail.push(token); }
    return [...lead, ...tail].join(" ").trim();
  }

  /** Proportion of characters that are mathematical rather than prose. */
  function mathDensity(value) {
    const text = String(value || "");
    if (!text.length) return 0;
    const symbols = (text.match(MATH_CHARS) || []).length;
    const letters = (text.match(/[A-Za-z]/g) || []).length;
    return symbols / Math.max(symbols + letters, 1);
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
        const raw = (match[1] || match[0]).trim();
        // Trim the sentence down to its mathematics, then require the result to
        // actually look like an equation before accepting it.
        const value = mathematicalSpan(raw) || raw;
        if (PROSE_RUN.test(value) || mathDensity(value) < 0.12 || !/[=∈⊂⊆≤≥≠→↦]/.test(value)) continue;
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
    const found = new Map();
    // "let X be" introduces a variable; "let us", "where we", "where confusion"
    // do not. The word following the cue is only a variable if it is shaped
    // like a symbol, which is the same shape test used for operands below.
    const SYMBOL_SHAPE = /^[A-Za-zΑ-ωρλΛ](?:[0-9_][A-Za-z0-9_]*)?$/;
    const explicit = /\b(?:variable|parameter|where|let)\s+([A-Za-zΑ-ωρλΛ][A-Za-z0-9_ρλΛ]*)\b/gi;
    let match;
    while ((match = explicit.exec(source))) {
      if (!SYMBOL_SHAPE.test(match[1])) continue;
      found.set(match[1], { symbol: match[1], status: "EXPLICIT", detectionMethod: "PATTERN_MATCH", sourceKind: "EXPLICIT_VARIABLE", context: contextFor(source, match, 70) });
    }
    // A variable is an OPERAND: a token standing next to a mathematical
    // operator inside an equation. Harvesting every word from equation text is
    // what produced English words as variables, and a stop-list only hides the
    // symptom -- the next paper brings different words.
    const OPERAND = /(?:^|[\s(])([A-Za-zΑ-ωρλΛ][A-Za-z0-9_ρλΛ]{0,13})(?=\s*(?:[=+\-−×⊕⊗∈⊂∫^_)]|$))/g;
    detectEquations(source).forEach((equation) => {
      let operand;
      while ((operand = OPERAND.exec(equation.text))) {
        const symbol = operand[1];
        // A multi-letter all-lowercase run is a word, not a symbol; a symbol
        // carries a subscript, a digit, a Greek letter or is short.
        // A symbol is a single letter, optionally carrying digits or a
        // subscript ("Q", "a", "h0", "Q1"). Anything that is two or more
        // letters is a word, whatever those letters happen to spell -- which
        // is a shape test, not a list of words to exclude.
        const isSymbolShaped = SYMBOL_SHAPE.test(symbol);
        if (!isSymbolShaped || found.has(symbol)) continue;
        found.set(symbol, { symbol, status: "WEAK CANDIDATE", detectionMethod: "OPERAND_POSITION", sourceKind: "EQUATION_OPERAND", context: equation.text });
      }
    });
    (source.match(/(?:CO₂|CO2|ρ|λ|Λ|∆|Δ)/g) || []).forEach((symbol) => {
      if (!found.has(symbol)) found.set(symbol, { symbol, status: "DETECTED", detectionMethod: "PATTERN_MATCH", sourceKind: "EXPLICIT_SYMBOL" });
    });
    return Array.from(found.values()).sort((a, b) => (a.status === "EXPLICIT" ? -1 : 0) - (b.status === "EXPLICIT" ? -1 : 0)).slice(0, 80);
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

  function structuralLabel(type, number) {
    return `${type[0].toUpperCase()}${type.slice(1)}${number ? ` ${number}` : ""}`;
  }

  function detectStructuralBlocks(text, pages, sections) {
    const source = String(text || "");
    const found = [];
    const add = (type, number, index, matched, method) => {
      if (!STRUCTURAL_TYPES.includes(type) || found.some((item) => item.type === type && Math.abs(item.offset - index) < 3)) return;
      const section = [...(sections || [])].reverse().find((item) => Number.isFinite(item.offset) && item.offset <= index);
      found.push({
        type, label: structuralLabel(type, number), number: number || null, offset: index,
        textRange: { start: index, end: index + matched.length }, page: pageForOffset(source, index, pages),
        section: section ? section.title : null, context: contextFor(source, { index, 0: matched }, 130),
        detectionMethod: method, status: method === "EXACT" ? "EXPLICIT" : "STRONG_PATTERN"
      });
    };
    let cursor = 0;
    splitLines(source).forEach((raw) => {
      const leading = raw.search(/\S|$/); const line = raw.trim();
      const match = line.match(/^(Definition|Lemma|Theorem|Proposition|Corollary|Proof|Conjecture|Hypothesis|Assumption)(?:\s+(\d+(?:\.\d+)*))?(?:\s*[.:)]|\s*$)/);
      if (match) add(match[1].toLowerCase(), match[2], cursor + leading, match[0], "EXACT");
      cursor += raw.length + 1;
    });
    const numbered = /\b(Definition|Lemma|Theorem|Proposition|Corollary|Conjecture|Hypothesis|Assumption)\s+(\d+(?:\.\d+)*)(?=\s*[.:)]|\s)/g;
    let match;
    while ((match = numbered.exec(source))) add(match[1].toLowerCase(), match[2], match.index, match[0], "PATTERN_MATCH");
    const proofs = /\bProof\s*[.:](?=\s)/g;
    while ((match = proofs.exec(source))) add("proof", null, match.index, match[0], "PATTERN_MATCH");
    return found.sort((a, b) => a.offset - b.offset).slice(0, 120);
  }

  function evidenceMatch(text, pages, regex, value, status) {
    const match = regex.exec(String(text || ""));
    if (!match) return null;
    return { value, status: status || "EXPLICIT", evidence: [{ page: pageForOffset(String(text || ""), match.index, pages), originalText: contextFor(String(text || ""), match, 100), detectionMethod: status === "STRONG_PATTERN" ? "PATTERN_MATCH" : "EXACT" }] };
  }

  function evidenceMatchCapture(text, pages, regex, fallback, status) {
    const match = regex.exec(String(text || ""));
    if (!match) return null;
    return { value: String(match[1] || fallback || "UNKNOWN").replace(/\s+/g, " ").trim(), status: status || "EXPLICIT", evidence: [{ page: pageForOffset(String(text || ""), match.index, pages), originalText: contextFor(String(text || ""), match, 100), detectionMethod: status === "STRONG_PATTERN" ? "PATTERN_MATCH" : "EXACT" }] };
  }

  function profileField(value, status, evidence) {
    const safeStatus = PROFILE_STATUSES.has(status) ? status : "UNKNOWN";
    return { value: value == null || value === "" ? "UNKNOWN" : value, status: safeStatus, evidence: Array.isArray(evidence) ? evidence : [] };
  }

  function literalEvidence(text, pages, regex, value, status, offset, end) {
    const source = String(text || "");
    const regionOffset = Number.isFinite(offset) ? offset : 0;
    const regionEnd = Number.isFinite(end) ? Math.max(regionOffset, end) : source.length;
    const region = source.slice(regionOffset, regionEnd);
    const pattern = new RegExp(regex.source, regex.flags.replace("g", ""));
    const match = pattern.exec(region);
    if (!match) return null;
    const absoluteIndex = regionOffset + match.index;
    return {
      value,
      status: status || "EXPLICIT",
      evidence: [{
        page: pageForOffset(source, absoluteIndex, pages),
        originalText: contextFor(source, { index: absoluteIndex, 0: match[0] }, 115),
        detectionMethod: status === "STRONG_PATTERN" ? "PATTERN_MATCH" : "EXACT",
        textRange: { start: absoluteIndex, end: absoluteIndex + match[0].length }
      }]
    };
  }

  function mathematicalRendererCapability(representation) {
    return MATHEMATICAL_RENDERER_CAPABILITIES[String(representation || "UNKNOWN").toUpperCase()] || "NOT_IMPLEMENTED";
  }

  /**
   * Why a representation is not drawable, or null when it is.
   *
   * A term the table has never heard of reads NOT_IN_BINDING_TABLE rather
   * than sharing NOT_IMPLEMENTED's word with one that was considered. That
   * shared word is how `SET` went unnoticed: the table held SET_GEOMETRY, the
   * analyser emits SET, and the lookup answered a term it did not know.
   */
  function mathematicalRendererReason(representation) {
    const key = String(representation || "UNKNOWN").toUpperCase();
    if (MATHEMATICAL_RENDERER_CAPABILITIES[key] === "AVAILABLE") return null;
    if (!Object.prototype.hasOwnProperty.call(MATHEMATICAL_RENDERER_CAPABILITIES, key)) return "NOT_IN_BINDING_TABLE";
    return MATHEMATICAL_RENDERER_REASONS[key] || "NOT_IMPLEMENTED";
  }

  function buildMathematicalRepresentationProfile(artifact) {
    const sourceData = artifact && (artifact.text != null ? artifact.text : artifact.rawData);
    const text = typeof sourceData === "string" ? sourceData : sourceData && typeof sourceData === "object" ? JSON.stringify(sourceData) : String(sourceData || "");
    const pages = artifact && artifact.pages || null;
    const artifactId = artifact && artifact.id || "UNKNOWN";
    const lists = {
      mathematical_objects: [], spaces: [], geometry: [], quantities: [], dynamics: [], transformations: [], topology: [],
      coordinates: [], constraints: [], boundaries: [], domains: [], equations: [], domain_hints: []
    };
    const seen = Object.fromEntries(Object.keys(lists).map((key) => [key, new Set()]));
    const decorateEvidence = (items) => (items || []).map((entry) => ({ ...entry, artifactId }));
    const add = (field, value, regex, status, rationale) => {
      if (seen[field].has(value)) return null;
      const hit = literalEvidence(text, pages, regex, value, status || "EXPLICIT");
      if (!hit) return null;
      const entry = { value, status: hit.status, evidence: decorateEvidence(hit.evidence), detection_method: hit.evidence[0] && hit.evidence[0].detectionMethod, rationale: rationale || `Source explicitly supports ${value}.` };
      lists[field].push(entry); seen[field].add(value); return entry;
    };
    const addMetadataHint = (value, sourceText) => {
      if (!value || seen.domain_hints.has(value)) return;
      lists.domain_hints.push({ value, status: "PROVIDER_METADATA", evidence: [{ artifactId, page: null, section: null, originalText: sourceText, detectionMethod: "METADATA" }], detection_method: "METADATA", rationale: "Provider or user metadata is a routing hint only; document evidence remains required." });
      seen.domain_hints.add(value);
    };

    const metadata = artifact && artifact.metadata || {};
    const metadataText = [metadata.subject, metadata.category, metadata.containerTitle, ...(Array.isArray(metadata.categories) ? metadata.categories : []), ...(Array.isArray(metadata.concepts) ? metadata.concepts.map((item) => item && (item.display_name || item.name || item)) : [])].filter(Boolean).join(" · ");
    if (/math\.DG|differential geometry|geometry/i.test(metadataText)) addMetadataHint("GEOMETRY", metadataText);
    if (/physics\.flu-dyn|fluid dynamics/i.test(metadataText)) addMetadataHint("FLUID_DYNAMICS", metadataText);
    if (/astro-ph|astronomy|astrophysics/i.test(metadataText)) addMetadataHint("ASTRONOMY", metadataText);
    if (/probability|statistics|math\.PR|stat\./i.test(metadataText)) addMetadataHint("PROBABILITY_STATISTICS", metadataText);

    const objectRules = [
      ["POINT", /\b(?:point in|point on|point of|data point|fixed point|critical point)\b/i],
      ["LINE_SEGMENT", /\b(?:line segments?|unit segments?|straight segments?|rigid segments?)\b/i],
      ["LINE", /\b(?:critical line|real line|straight line|affine line|line in\s+(?:R|ℝ)\s*\^?\s*[23n])\b/i],
      ["CURVE", /\b(?:parametric|algebraic|smooth|closed|continuous|differentiable|integral) curves?\b|\bcurve\s+\w+\s*[:=]/i],
      ["PLANE", /\b(?:real|complex|Euclidean|coordinate|affine|projective) plane\b|(?:R|ℝ)\s*\^\s*2\b/i],
      ["SURFACE", /\b(?:smooth|closed|open|curved|parametric|Riemannian|two-dimensional|2D) surfaces?\b|\bsurface\s+\w+\s*[:=]/i],
      ["VOLUME", /\b(?:bounded|finite|three-dimensional|3D) volume\b|\bvolume\s+(?:of|in)\b/i],
      ["SPHERE", /\b(?:unit|round|three-dimensional|3D|n-dimensional|n-) spheres?\b|\bsphere\s+S\s*\^\s*\d+|\bS\s*\^\s*[23n]\b/i],
      ["BALL", /\b(?:open|closed|unit|Euclidean) balls?\b|\bball\s+B\s*\(/i],
      ["MANIFOLD", /\b(?:smooth|closed|open|compact|Riemannian|differentiable|topological|three-dimensional|3-) manifolds?\b/i],
      ["SET", /\b(?:Kakeya|measurable|closed|open|compact|zero|level|convex) sets?\b|\bsubset\s+of\s+(?:R|ℝ|C|ℂ)/i],
      ["GRAPH", /\bgraph\s+G\s*=|\bgraph with\s+\d*\s*(?:vertices|nodes)|\bvertices?\s+and\s+edges?\b|\badjacency (?:matrix|operator)\b/i],
      ["NETWORK", /\bnetwork\s+(?:of|with)\s+(?:nodes|vertices)|\bnetwork edges?\b/i],
      ["MATRIX", /\b(?:matrix|matrices)\s+(?:A|M|representation|form|with|of)\b|\badjacency matrix\b/i],
      ["VECTOR", /\b(?:state|residual|position|velocity|normal|tangent|eigen) vectors?\b|\bvector\s+[A-Za-z]\b/i],
      ["TENSOR", /\b(?:metric|stress|curvature|rank[- ]?\d+|second[- ]order) tensors?\b|\btensor field\b/i],
      ["FUNCTION", /\b(?:continuous|analytic|holomorphic|meromorphic|differentiable|scalar-valued|vector-valued|zeta) functions?\b|\bfunction\s+[A-Za-zζ]\s*\(/i],
      ["OPERATOR", /\b(?:linear|differential|self[- ]adjoint|bounded|unbounded|Hermitian|unitary|Hamiltonian) operators?\b|\boperator\s+[A-Za-z]\b/i],
      ["SEQUENCE", /\b(?:convergent|bounded|Cauchy|infinite|discrete) sequences?\b/i],
      ["SERIES", /\b(?:Fourier|Taylor|Laurent|power|convergent|infinite) series\b/i],
      ["DISTRIBUTION", /\b(?:probability|Gaussian|normal|statistical|sampling) distributions?\b|\bdistribution function\b/i],
      ["SCALAR_FIELD", /\bscalar fields?\b|\b(?:temperature|pressure|density) field\s+[A-Za-zρ]?\b/i],
      ["VECTOR_FIELD", /\bvector fields?\b|\bvelocity field\s+[A-Za-z]?\b|\bfield of (?:tangent|velocity) vectors\b/i],
      ["TENSOR_FIELD", /\btensor fields?\b|\b(?:stress|metric|curvature) tensor field\b/i],
      ["FIELD", /\bfield\s+(?:F|K|over\s+(?:R|ℝ|C|ℂ))\b|\bmathematical field\b/i],
      ["TRAJECTORY", /\b(?:state|solution|phase-space|reconstructed|parametric) trajectories?\b|\btrajectory\s+[A-Za-zγ]\s*[:=]/i],
      ["ORBIT", /\b(?:periodic|closed|elliptic|hyperbolic|dynamical|group) orbits?\b|\borbit\s+(?:of|under)\b/i]
    ];
    objectRules.forEach(([value, regex]) => add("mathematical_objects", value, regex, "EXPLICIT"));

    const spaceRules = [
      ["COMPLEX_PLANE", /\bcomplex plane\b|\bcomplex variable\b|\breal (?:and|&) imaginary parts?\b|\bRe\s*\([^)]*\)\s*(?:and|,)\s*Im\s*\(|ℂ/iu],
      ["REAL_LINE", /\breal line\b|ℝ\s*(?!\^)/u],
      ["REAL_PLANE", /\breal plane\b|(?:R|ℝ)\s*\^\s*2\b/iu],
      ["REAL_SPACE", /\breal (?:coordinate )?space\s+(?:R|ℝ)?\s*\^?\s*[3n]|(?:R|ℝ)\s*\^\s*(?:3|n)\b/iu],
      ["EUCLIDEAN_SPACE", /\bEuclidean space\b|\bEuclidean\s+(?:R|ℝ)\s*\^/iu],
      ["VECTOR_SPACE", /\bvector spaces?\b/i],
      ["HILBERT_SPACE", /\bHilbert spaces?\b/i],
      ["FUNCTION_SPACE", /\bfunction spaces?\b|\bspace of (?:continuous|smooth|square-integrable|holomorphic) functions\b/i],
      ["PHASE_SPACE", /\bphase spaces?\b/i],
      ["STATE_SPACE", /\bstate spaces?\b/i],
      ["PARAMETER_SPACE", /\bparameter spaces?\b/i],
      ["PROBABILITY_SPACE", /\bprobability spaces?\b/i],
      ["CONFIGURATION_SPACE", /\bconfiguration spaces?\b/i],
      ["MANIFOLD_SPACE", /\bspace (?:is|forms?) (?:a|the) (?:smooth|topological|Riemannian) manifold\b/i],
      ["GRAPH_SPACE", /\bspace of graphs\b|\bgraph space\b/i],
      ["ABSTRACT_DOMAIN", /\b(?:mathematical domain|domain of (?:a|the) (?:function|operator|equation))\b/i]
    ];
    spaceRules.forEach(([value, regex]) => add("spaces", value, regex, "EXPLICIT"));

    const geometryRules = [
      ["EUCLIDEAN", /\bEuclidean (?:geometry|metric|distance|space|plane)\b/i], ["SPHERICAL", /\bspherical (?:geometry|coordinates|surface|metric)\b/i],
      ["CURVED", /\bcurved (?:geometry|space|surface)\b/i], ["MANIFOLD", /\b(?:Riemannian|differential) geometry\b|\bmanifold geometry\b/i],
      ["TOPOLOGICAL", /\btopological (?:space|structure|property|equivalence|invariant)\b/i], ["PROJECTIVE", /\bprojective (?:geometry|space|plane|transformation)\b/i],
      ["AFFINE", /\baffine (?:geometry|space|plane|transformation)\b/i], ["DISCRETE", /\bdiscrete (?:geometry|space|structure|state)\b/i],
      ["CONTINUOUS", /\bcontinuous (?:geometry|space|domain|state)\b/i], ["PERIODIC", /\bperiodic (?:geometry|domain|boundary|structure)\b/i],
      ["LAYERED", /\blayered (?:geometry|domain|structure|surface)\b/i], ["BOUNDARY_DEFINED", /\b(?:domain|region)\s+(?:with|having)\s+(?:a\s+)?(?:defined|specified|smooth|piecewise) boundary\b/i]
    ];
    geometryRules.forEach(([value, regex]) => add("geometry", value, regex, "EXPLICIT"));

    const quantityRules = [
      ["SCALAR", /\bscalar (?:quantity|variable|value|function)\b/i], ["VECTOR", /\bvector (?:quantity|variable|value|state)\b/i],
      ["TENSOR", /\btensor (?:quantity|variable|component)\b/i], ["MATRIX", /\bmatrix (?:quantity|variable|representation)\b/i],
      ["PROBABILITY", /\bprobability (?:measure|density|value|function|distribution)\b/i], ["DENSITY", /\b(?:probability|mass|number) density\b/i],
      ["FUNCTION", /\b(?:scalar|vector)[- ]valued function\b|\bfunction\s+[A-Za-zζ]\s*\(/i], ["OPERATOR", /\b(?:linear|differential|Hermitian|unitary) operator\b/i],
      ["DISCRETE_STATE", /\bdiscrete states?\b/i], ["CONTINUOUS_STATE", /\bcontinuous states?\b/i]
    ];
    quantityRules.forEach(([value, regex]) => add("quantities", value, regex, "EXPLICIT"));
    [["temperature T", /\btemperature\s+(?:field\s+)?T\b/i], ["velocity u", /\bvelocity\s+(?:field\s+)?u\b/i], ["pressure p", /\bpressure\s+(?:field\s+)?p\b/i], ["density ρ", /\bdensity\s+(?:field\s+)?(?:ρ|rho)\b/i]].forEach(([value, regex]) => add("quantities", value, regex, "EXPLICIT", "Named quantity and symbol are explicitly paired in the source."));

    const dynamicRules = [
      ["STATIC", /\bstatic (?:model|solution|configuration|representation)\b/i], ["ITERATIVE", /\biterative (?:method|process|scheme|update)\b/i],
      ["CONTINUOUS_TIME", /\bcontinuous[- ]time (?:system|dynamics|model|evolution)\b/i], ["DISCRETE_TIME", /\bdiscrete[- ]time (?:system|dynamics|model|evolution)\b/i],
      ["EVOLUTION", /\b(?:time evolution|evolves? (?:over|in|with) time|evolution equation)\b/i], ["TRAJECTORY", /\btrajectory\s+[A-Za-zγ]\s*[:=]|\bstate trajectory\b/i],
      ["OSCILLATORY", /\boscillatory (?:solution|behavior|dynamics|motion)\b/i], ["PERIODIC", /\bperiodic (?:solution|orbit|behavior|dynamics|motion)\b/i],
      ["STOCHASTIC", /\bstochastic (?:process|dynamics|differential equation|model)\b/i], ["STEADY_STATE", /\bsteady[- ]state (?:solution|regime|condition)\b/i],
      ["TRANSIENT", /\btransient (?:solution|response|regime|dynamics)\b/i]
    ];
    dynamicRules.forEach(([value, regex]) => add("dynamics", value, regex, "EXPLICIT"));

    const transformationRules = [
      ["MAPPING", /\b(?:mapping|map)\s+(?:from|between|into|to)\b|\b[A-Za-z]\s*:\s*[^\n]{1,50}\s*(?:→|->)\s*/i], ["PROJECTION", /\bprojection\s+(?:onto|to|from|operator)\b/i],
      ["ROTATION", /\brotation\s+(?:of|by|through|matrix|operator)\b|\brotates?\s+(?:through|by|in)\b/i], ["TRANSLATION", /\btranslation\s+(?:by|of|operator|transformation)\b/i],
      ["SCALING", /\bscaling\s+(?:by|transformation|operation)\b|\brescaling\b/i], ["DEFORMATION", /\bdeformation\s+(?:of|from|through|retract)\b/i],
      ["DIFFEOMORPHISM", /\bdiffeomorphisms?\b/i], ["HOMEOMORPHISM", /\bhomeomorphisms?\b/i], ["FOURIER_TRANSFORM", /\bFourier transforms?\b/i],
      ["LAPLACE_TRANSFORM", /\bLaplace transforms?\b/i], ["COORDINATE_TRANSFORM", /\bcoordinate (?:transform|transformation|change of coordinates)\b/i],
      ["OPTIMIZATION_STEP", /\boptimization (?:step|update|iteration)\b/i], ["STATE_TRANSITION", /\bstate transitions?\b/i]
    ];
    transformationRules.forEach(([value, regex]) => add("transformations", value, regex, "EXPLICIT"));

    const topologyRules = [
      ["CONNECTED", /\bconnected (?:space|set|manifold|component)\b/i], ["SIMPLY_CONNECTED", /\bsimply connected\b/i], ["CLOSED", /\bclosed (?:set|space|manifold|surface|curve)\b/i],
      ["OPEN", /\bopen (?:set|space|manifold|surface|ball)\b/i], ["BOUNDARY", /\btopological boundary\b|\bboundary of (?:the )?(?:set|space|manifold|domain|region)\b/i],
      ["COMPACT", /\bcompact (?:simply connected |connected )?(?:set|space|manifold|surface)\b/i], ["LOOP", /\b(?:closed|fundamental) loops?\b/i], ["HOLE", /\btopological holes?\b|\bholes? in (?:the )?(?:space|surface|manifold)\b/i],
      ["CONTINUITY", /\bcontinuity of\b|\bcontinuous maps?\b/i], ["HOMEOMORPHISM", /\bhomeomorphisms?\b/i], ["TOPOLOGICAL_EQUIVALENCE", /\btopological(?:ly)? equivalent\b/i]
    ];
    topologyRules.forEach(([value, regex]) => add("topology", value, regex, "EXPLICIT"));

    const boundaryRules = [
      ["INITIAL_CONDITION", /\binitial conditions?\b/i], ["BOUNDARY_CONDITION", /\bboundary conditions?\b/i], ["PERIODIC_BOUNDARY", /\bperiodic boundary(?: conditions?)?\b/i],
      ["CLOSED_SYSTEM", /\bclosed systems?\b/i], ["OPEN_SYSTEM", /\bopen systems?\b/i], ["BOUNDED_REGION", /\bbounded (?:region|domain|set|volume)\b/i],
      ["UNBOUNDED_DOMAIN", /\bunbounded domain\b/i], ["BOUNDARY", /\bboundary of (?:the )?(?:domain|region|set|manifold)\b/i]
    ];
    boundaryRules.forEach(([value, regex]) => add("boundaries", value, regex, "EXPLICIT"));
    [["SPATIAL_DOMAIN", /\bspatial domain\b/i], ["FINITE_DOMAIN", /\bfinite domain\b/i], ["DOMAIN", /\bdomain\s+(?:Ω|Ω|D)\s*(?:⊂|=)|\bdomain of (?:the )?(?:function|operator|equation)\b/i]].forEach(([value, regex]) => add("domains", value, regex, "EXPLICIT"));
    [["CARTESIAN", /\bCartesian coordinates?\b/i], ["SPHERICAL", /\bspherical coordinates?\b/i], ["POLAR", /\bpolar coordinates?\b/i], ["COMPLEX", /\b(?:real and imaginary parts?|complex coordinates?)\b/i]].forEach(([value, regex]) => add("coordinates", value, regex, "EXPLICIT"));
    [["NORMALIZATION", /\bnormaliz(?:ed|ation)\s+(?:condition|constraint|such that|to)\b/i], ["CONSERVATION", /\bconservation (?:law|constraint|condition)\b/i], ["UNIT_LENGTH", /\bunit (?:length|segment|vector)\b/i]].forEach(([value, regex]) => add("constraints", value, regex, "EXPLICIT"));

    (artifact && artifact.equations || []).slice(0, 30).forEach((equation) => {
      const value = equation.text || String(equation);
      if (!value || seen.equations.has(value)) return;
      lists.equations.push({ value, status: equation.status === "EQUATION CANDIDATE" ? "STRONG_PATTERN" : "EXPLICIT", evidence: decorateEvidence([{ page: equation.page || null, section: equation.section || null, originalText: equation.context || value, detectionMethod: equation.detectionMethod || "PARSER" }]), detection_method: equation.detectionMethod || "PARSER", rationale: "Equation candidate retained from the parser; mathematical meaning is not inferred from symbols alone." });
      seen.equations.add(value);
    });

    let dimensionality = profileField("UNKNOWN", "UNKNOWN", []);
    const dimensions = [
      ["infinite-dimensional", /\binfinite[- ]dimensional\b/i], ["nD", /\bn[- ]dimensional\b|(?:R|ℝ)\s*\^\s*n\b/iu],
      ["3D", /\bthree[- ]dimensional\b|\b3D\b|(?:R|ℝ)\s*\^\s*3\b/iu], ["2D", /\btwo[- ]dimensional\b|\b2D\b|(?:R|ℝ)\s*\^\s*2\b/iu],
      ["1D", /\bone[- ]dimensional\b|\b1D\b/i], ["0D", /\bzero[- ]dimensional\b|\b0D\b/i]
    ];
    for (const [value, regex] of dimensions) {
      const hit = literalEvidence(text, pages, regex, value, "EXPLICIT");
      if (hit) { dimensionality = profileField(value, hit.status, decorateEvidence(hit.evidence)); break; }
    }

    const candidates = [];
    const candidateSeen = new Set();
    const addCandidate = (representation, score, sourceEntry, rationale, status) => {
      if (!sourceEntry || candidateSeen.has(representation)) return;
      candidates.push({ representation, score, status: status || sourceEntry.status, evidence: sourceEntry.evidence, detection_method: sourceEntry.detection_method, rationale, renderer_status: mathematicalRendererCapability(representation) });
      candidateSeen.add(representation);
    };
    const find = (field, value) => lists[field].find((entry) => entry.value === value);
    const lineSegment = find("mathematical_objects", "LINE_SEGMENT");
    const directionContext = literalEvidence(text, pages, /\b(?:segment|needle)[^\n.]{0,100}\b(?:every|all) directions?\b|\bdirectional presence\b/i, "DIRECTION_FAMILY", "EXPLICIT");
    if (lineSegment && directionContext) addCandidate("LINE_SEGMENT_FAMILY", 110, { ...lineSegment, evidence: [...lineSegment.evidence, ...decorateEvidence(directionContext.evidence)] }, "Explicit line segments occur across a stated family of directions; a future geometric renderer would need segment position and orientation, not research-graph edges.");
    const setEntry = find("mathematical_objects", "SET");
    const setGeometryContext = literalEvidence(text, pages, /\b(?:Kakeya|measurable) set\b[^\n.]{0,150}\b(?:direction|dimension|measure|geometry)\b|\bgeometric measure theory\b/i, "SET_GEOMETRY", "EXPLICIT");
    if (setEntry && setGeometryContext) addCandidate("SET_GEOMETRY", 106, { ...setEntry, evidence: [...setEntry.evidence, ...decorateEvidence(setGeometryContext.evidence)] }, "The source explicitly couples a mathematical set to direction, dimension, measure, or geometry.");
    const priorities = [
      ["spaces", "COMPLEX_PLANE", 108], ["mathematical_objects", "VECTOR_FIELD", 107], ["mathematical_objects", "TENSOR_FIELD", 106], ["mathematical_objects", "SCALAR_FIELD", 105],
      ["spaces", "PHASE_SPACE", 104], ["spaces", "STATE_SPACE", 103], ["mathematical_objects", "MANIFOLD", 102], ["mathematical_objects", "SPHERE", 101],
      ["spaces", "HILBERT_SPACE", 100], ["spaces", "FUNCTION_SPACE", 99], ["mathematical_objects", "SURFACE", 96], ["mathematical_objects", "CURVE", 95],
      ["mathematical_objects", "PLANE", 94], ["spaces", "REAL_PLANE", 94], ["spaces", "REAL_SPACE", 93], ["mathematical_objects", "TRAJECTORY", 92],
      ["mathematical_objects", "ORBIT", 92], ["mathematical_objects", "DISTRIBUTION", 91], ["spaces", "PROBABILITY_SPACE", 90], ["spaces", "PARAMETER_SPACE", 89],
      ["spaces", "CONFIGURATION_SPACE", 88], ["mathematical_objects", "OPERATOR", 87], ["mathematical_objects", "FUNCTION", 86], ["mathematical_objects", "GRAPH", 85],
      ["mathematical_objects", "NETWORK", 84], ["mathematical_objects", "LINE_SEGMENT", 83], ["mathematical_objects", "LINE", 82], ["mathematical_objects", "SET", 81],
      ["spaces", "VECTOR_SPACE", 80], ["spaces", "EUCLIDEAN_SPACE", 79], ["spaces", "REAL_LINE", 78], ["spaces", "ABSTRACT_DOMAIN", 60]
    ];
    priorities.forEach(([field, value, score]) => addCandidate(value, score, find(field, value), `Source evidence identifies ${value}; renderer availability is reported separately.`));
    const criticalLine = literalEvidence(text, pages, /\bcritical line\b/i, "CRITICAL_LINE", "EXPLICIT");
    if (criticalLine) addCandidate("CRITICAL_LINE", 86, { status: criticalLine.status, evidence: decorateEvidence(criticalLine.evidence), detection_method: criticalLine.evidence[0].detectionMethod }, "The source explicitly names a critical line.");
    const zeroSet = literalEvidence(text, pages, /\bzero set\b|\bzeros? (?:of|lie|lies)\b/i, "ZERO_SET", "EXPLICIT");
    if (zeroSet) addCandidate("ZERO_SET", 85, { status: zeroSet.status, evidence: decorateEvidence(zeroSet.evidence), detection_method: zeroSet.evidence[0].detectionMethod }, "The source explicitly describes mathematical zeros or a zero set.");
    if (lists.topology.length) addCandidate("TOPOLOGY", 97, lists.topology[0], "Explicit topological properties require a topology-aware future representation.", lists.topology.length > 1 ? "MIXED" : lists.topology[0].status);
    candidates.sort((a, b) => b.score - a.score || a.representation.localeCompare(b.representation));
    candidates.forEach((candidate, index) => { candidate.rank = index + 1; delete candidate.score; });

    const primary = candidates[0] || null;
    const primaryRepresentation = primary ? profileField(primary.representation, primary.status, primary.evidence) : profileField("UNKNOWN", "UNKNOWN", []);
    const evidenceRefs = [];
    const evidenceKeys = new Set();
    [...Object.values(lists).flat(), ...candidates].flatMap((entry) => entry.evidence || []).forEach((entry) => {
      const key = JSON.stringify([entry.artifactId, entry.page, entry.section, entry.originalText, entry.detectionMethod]);
      if (!evidenceKeys.has(key)) { evidenceKeys.add(key); evidenceRefs.push(entry); }
    });
    return {
      schema_version: MATHEMATICAL_SCHEMA,
      artifact_id: artifactId,
      primary_representation: primaryRepresentation,
      mathematical_objects: lists.mathematical_objects,
      spaces: lists.spaces,
      geometry: lists.geometry,
      dimensionality,
      quantities: lists.quantities,
      dynamics: lists.dynamics,
      transformations: lists.transformations,
      topology: lists.topology,
      coordinates: lists.coordinates,
      constraints: lists.constraints,
      boundaries: lists.boundaries,
      domains: lists.domains,
      equations: lists.equations,
      representation_candidates: candidates,
      domain_hints: lists.domain_hints,
      renderer_capability: mathematicalRendererCapability(primaryRepresentation.value),
      evidence_refs: evidenceRefs,
      status: primary ? primary.status : "UNKNOWN"
    };
  }

  const NAMED_PHENOMENA = [
    { id: "p-vs-np", label: "P vs NP", regex: /\bP\s*(?:versus|vs\.?|=\?)\s*NP\b/i },
    { id: "navier-stokes", label: "Navier–Stokes", regex: /\bNavier[–—-]?Stokes\b/i },
    { id: "riemann", label: "Riemann", regex: /\bRiemann(?:\s+Hypothesis|\s+zeta)?\b/i },
    { id: "yang-mills", label: "Yang–Mills", regex: /\bYang[–—-]?Mills\b/i },
    { id: "hodge", label: "Hodge", regex: /\bHodge(?:\s+Conjecture)?\b/i },
    { id: "bsd", label: "Birch–Swinnerton-Dyer", regex: /\b(?:Birch(?:\s+and\s+|[–—-])Swinnerton[–—-]Dyer|BSD)(?:\s+Conjecture)?\b/i },
    { id: "poincare", label: "Poincaré", regex: /\bPoincar[eé](?:\s+Conjecture)?\b/i }
  ];

  function phenomenonHeadingCandidates(text, descriptor) {
    const source = String(text || "");
    const candidates = [];
    let cursor = 0;
    splitLines(source).forEach((raw) => {
      const line = raw.replace(/[\u200b-\u200d\ufeff]/g, "").trim();
      if (descriptor.regex.test(line) && line.length <= 180) {
        const headingLike = /^(?:#{1,6}\s*)?(?:\d+(?:\.\d+)*[.)]?\s+)?/.test(line);
        if (headingLike) {
          const headingRank = /^(?:#{1,6}\s*)?\d+(?:\.\d+)+[.)]?\s+/.test(line) ? 20 : /^(?:#{1,6}\s*)/.test(line) ? 8 : 0;
          candidates.push({ index: cursor, line, headingRank });
        }
      }
      cursor += raw.length + 1;
    });
    return candidates;
  }

  function nextSectionOffset(text, start) {
    const source = String(text || "");
    const tail = source.slice(start + 1);
    const match = /\n[\u200b-\u200d\ufeff \t]*(?:#{1,6}[ \t]*)?(?:\d+(?:\.\d+){1,3}[.)]?[ \t]+)[^\n]{3,150}/g.exec(tail);
    return match ? start + 1 + match.index : Math.min(source.length, start + 7000);
  }

  function phenomenonSignalScore(value) {
    const source = String(value || "");
    const patterns = [/\bfluid|flow|velocity|turbulen|singularit/i, /\bsphere|manifold|topolog|geometr|surface/i, /\btemperature|pressure|density|concentration|potential|radiation/i, /\bwave|oscillat|trajectory|orbit|circulation|atmospher|ocean|Earth\b/i, /\border|disorder|randomness|transition|instability|boundary/i];
    return patterns.reduce((score, pattern) => score + (pattern.test(source) ? 1 : 0), 0);
  }

  function extractPhenomenonSegments(artifact) {
    const text = String(artifact && (artifact.text || artifact.rawData) || "");
    const named = [];
    NAMED_PHENOMENA.forEach((descriptor) => {
      const candidates = phenomenonHeadingCandidates(text, descriptor);
      let best = null;
      candidates.forEach((candidate) => {
        const end = nextSectionOffset(text, candidate.index);
        const segmentText = text.slice(candidate.index, end);
        const score = candidate.headingRank + phenomenonSignalScore(segmentText) + Math.min(3, Math.floor(segmentText.length / 900));
        if (!best || score > best.score) best = { id: descriptor.id, label: descriptor.label, offset: candidate.index, end, text: segmentText, score };
      });
      if (!best) {
        const match = descriptor.regex.exec(text);
        if (match) {
          const start = Math.max(0, match.index - 120);
          best = { id: descriptor.id, label: descriptor.label, offset: start, end: Math.min(text.length, match.index + 2400), text: text.slice(start, match.index + 2400), score: 0 };
        }
      }
      if (best) named.push(best);
    });
    if (named.length >= 2) return named.sort((a, b) => a.offset - b.offset);
    const sections = (artifact && artifact.sections || []).filter((section) => phenomenonSignalScore(`${section.title || ""}\n${section.text || ""}`) > 0).slice(0, 12).map((section, index) => ({ id: `section-${index}`, label: section.title, offset: section.offset || 0, end: (section.offset || 0) + String(section.text || "").length, text: `${section.title || ""}\n${section.text || ""}` }));
    if (sections.length) return sections;
    return phenomenonSignalScore(text) > 0 ? [{ id: "artifact-phenomenon", label: artifact.title || "Detected phenomenon", offset: 0, end: text.length, text }] : [];
  }

  function buildPhenomenonProfiles(artifact) {
    const text = String(artifact && (artifact.text || artifact.rawData) || "");
    const pages = artifact && artifact.pages || null;
    const unknown = () => profileField("UNKNOWN", "UNKNOWN", []);
    const segments = extractPhenomenonSegments(artifact);
    const profiles = [];
    const addHit = (segment, regex, value, status) => literalEvidence(text, pages, regex, value, status || "EXPLICIT", segment.offset, segment.end);
    segments.forEach((segment) => {
      const region = segment.text;
      const namedDomain = NAMED_PHENOMENA.some((descriptor) => descriptor.id === segment.id);
      const isFlow = segment.id === "navier-stokes" || (!namedDomain && /\b(?:fluid(?:\s+flow)?|flow dynamics?|smooth flow|laminar flow|turbulent flow|turbulence|velocity field|circulation|flux)\b/i.test(region));
      const hasVector = isFlow && /\b(?:velocity|vector field|directional transport|circulation|flux)\b/i.test(region);
      const isTopology = ["hodge", "poincare"].includes(segment.id) || (!namedDomain && /\b(?:three-dimensional sphere|3-sphere|sphere|manifold|topolog(?:y|ical)|closed body|local geometry|global geometry)\b/i.test(region));
      const hasLocalGlobal = /\blocal\b/i.test(region) && /\bglobal\b/i.test(region);
      const isOrderField = /\b(?:order|ordered|disorder|disordered|randomness|chaos|instability|transition zone)\b/i.test(region) && /\b(?:Riemann|state|region|field|structure)\b/i.test(region);
      const isWave = /\b(?:wave dynamics?|wave equation|oscillation|oscillatory|wavelength)\b/i.test(region);
      const isTrajectory = /\b(?:trajectory|orbital path|orbit|path through state space)\b/i.test(region);
      const isLayered = /\b(?:layered atmosphere|atmospheric layers?|shell|stratosphere|troposphere|ionosphere)\b/i.test(region);
      const scalarMatch = region.match(/\b(?:temperature|pressure|density|concentration|energy|potential|radiation|humidity|salinity)\b/gi) || [];
      const hasScalarField = scalarMatch.length > 0 && /\b(?:field|spatial|surface|global|regional|distribution|gradient|atmospher|ocean|Earth)\b/i.test(region);
      if (namedDomain && !["navier-stokes", "riemann", "hodge", "poincare"].includes(segment.id)) return;
      const earthHit = addHit(segment, /\b(?:Earth-system|terrestrial|atmospher(?:e|ic)|ocean(?:ic)?|climate|geophysical|planetary surface|Earth observations?)\b/i, "EARTH", "EXPLICIT");
      const earthMappingHit = addHit(segment, /\b(?:map(?:ped|ping)? to Earth|Earth mapping|appl(?:y|ied) to Earth)\b/i, "EARTH", "EXPLICIT");
      const empiricalHit = addHit(segment, /\b(?:observational (?:data|measurements?|data products?|flow residual)|Earth(?:-system)? observations?|measured dataset|satellite observations?|in[- ]situ measurements?|remote sensing data|monthly anomaly data product|observing system|observational uncertainty)\b/i, "EMPIRICAL", "EXPLICIT");
      const modelHit = addHit(segment, /\b(?:simulation output|model output|numerical simulation|model-derived)\b/i, "MODEL-DERIVED", "EXPLICIT");
      let type = null, renderer = null;
      if (segment.id === "navier-stokes") { type = hasVector ? "DIRECTIONAL_FLOW" : "FLUID_FLOW"; renderer = hasVector ? "VECTOR_FIELD" : "FLOW"; }
      else if (isTopology) { type = hasLocalGlobal ? "LOCAL_GLOBAL_GEOMETRY" : "TOPOLOGICAL_GEOMETRY"; renderer = "SURFACE"; }
      else if (isOrderField) { type = "ORDER_DISORDER_STATE"; renderer = "STATE_SPACE"; }
      else if (isFlow && hasVector) { type = "DIRECTIONAL_FLOW"; renderer = "VECTOR_FIELD"; }
      else if (isFlow) { type = "FLUID_FLOW"; renderer = "FLOW"; }
      else if (isLayered) { type = "LAYERED_PHYSICAL_SYSTEM"; renderer = "LAYERED_SHELL"; }
      else if (isWave) { type = "WAVE_OR_OSCILLATION"; renderer = "WAVE"; }
      else if (isTrajectory) { type = "TRAJECTORY"; renderer = "TRAJECTORY"; }
      else if (hasScalarField) { type = "SCALAR_FIELD"; renderer = earthHit ? "EARTH" : "FIELD"; }
      if (!type) return;

      const typeRegex = renderer === "FLOW" || renderer === "VECTOR_FIELD" ? /\b(?:fluid(?:\s+flow)?|flow dynamics?|smooth flow|laminar flow|turbulent flow|Navier[–—-]?Stokes|velocity|circulation|flux)\b/i
        : renderer === "SURFACE" ? /\b(?:three-dimensional sphere|3-sphere|sphere|manifold|topolog(?:y|ical)|local geometry|global (?:geometry|structure))\b/i
          : renderer === "LAYERED_SHELL" ? /\b(?:layered atmosphere|atmospheric layers?|shell|stratosphere|troposphere|ionosphere)\b/i
            : renderer === "WAVE" ? /\b(?:wave dynamics?|wave equation|oscillation|oscillatory|wavelength)\b/i
              : renderer === "TRAJECTORY" ? /\b(?:trajectory|orbital path|orbit|path through state space)\b/i
                : renderer === "STATE_SPACE" ? /\b(?:order|ordered|disorder|disordered|randomness|chaos|instability|transition zone)\b/i
                  : /\b(?:temperature|pressure|density|concentration|energy|potential|radiation|humidity|salinity)\b/i;
      const typeHit = addHit(segment, typeRegex, type, "EXPLICIT");
      if (!typeHit) return;

      let carrier = "FIELD_DOMAIN";
      let carrierEvidence = typeHit.evidence;
      if (earthHit) { carrier = "EARTH"; carrierEvidence = earthHit.evidence; }
      else if (renderer === "SURFACE") { carrier = /\bmanifold\b/i.test(region) ? "MANIFOLD" : /\bsphere\b/i.test(region) ? "SPHERE" : "SURFACE"; }
      else if (renderer === "FLOW" || renderer === "VECTOR_FIELD") carrier = "VOLUME";
      else if (renderer === "TRAJECTORY") carrier = "TRAJECTORY_SPACE";
      else if (renderer === "STATE_SPACE") carrier = "ABSTRACT_SPACE";
      else if (renderer === "LAYERED_SHELL") carrier = earthHit ? "ATMOSPHERE" : "SHELL";

      const spatial = hasLocalGlobal ? addHit(segment, /\b(?:local|global)\b/i, "LOCAL / GLOBAL", "EXPLICIT") : earthHit ? earthHit : isTopology ? typeHit : unknown();
      const geometry = renderer === "SURFACE" ? profileField(carrier === "SPHERE" ? "CLOSED SPHERICAL SURFACE" : carrier === "MANIFOLD" ? "MANIFOLD / SURFACE" : "SURFACE", "EXPLICIT", typeHit.evidence) : renderer === "LAYERED_SHELL" ? profileField("CONCENTRIC LAYERS", "STRONG_PATTERN", typeHit.evidence) : unknown();
      const fieldType = renderer === "VECTOR_FIELD" ? profileField("VECTOR", "EXPLICIT", typeHit.evidence) : (renderer === "FIELD" || renderer === "EARTH") ? profileField("SCALAR / QUALITATIVE", "STRONG_PATTERN", typeHit.evidence) : renderer === "STATE_SPACE" ? profileField("QUALITATIVE STATE FIELD", "STRONG_PATTERN", typeHit.evidence) : unknown();
      const flowType = isFlow ? profileField(hasVector ? "DIRECTIONAL FLOW" : /\bturbulen/i.test(region) && /\bsmooth|laminar/i.test(region) ? "SMOOTH → UNSTABLE / TURBULENT" : "FLOW", "EXPLICIT", typeHit.evidence) : unknown();
      const boundaryHit = addHit(segment, /\b(?:boundary|closed|simply connected|singularit(?:y|ies)|discontinuit(?:y|ies))\b/i, "EXPLICIT BOUNDARY / LIMIT", "EXPLICIT");
      const dimensionHit = addHit(segment, /\b(?:three-dimensional|3-dimensional|3D|two-dimensional|2D|four-dimensional|4D)\b/i, (region.match(/\b(?:three-dimensional|3-dimensional|3D|two-dimensional|2D|four-dimensional|4D)\b/i) || ["UNKNOWN"])[0], "EXPLICIT");
      const scaleHit = addHit(segment, /\b(?:global|planetary|Earth-system|regional|local|cellular|microscopic|macroscopic)\b/i, (region.match(/\b(?:global|planetary|Earth-system|regional|local|cellular|microscopic|macroscopic)\b/i) || ["UNKNOWN"])[0], "EXPLICIT");
      let temporal = unknown();
      const temporalHit = addHit(segment, /\b(?:transient|periodic|evolution|evolves?|trajectory|historical|forecast|for all time|finite time)\b/i, "EVOLUTION / TIME-DEPENDENT", "EXPLICIT");
      if (temporalHit) temporal = temporalHit;
      const transitionHit = addHit(segment, /\b(?:transition from [^.;\n]{3,90}|smooth[^.;\n]{0,45}(?:turbulent|singular)|order[^.;\n]{0,45}disorder|instability|deformation|topology changes?)\b/i, "SOURCE-DESCRIBED TRANSITION", "EXPLICIT");

      const variables = [];
      const variablePatterns = ["temperature", "pressure", "density", "concentration", "energy", "potential", "radiation", "humidity", "salinity", "velocity", "flux", "circulation"];
      variablePatterns.forEach((name) => {
        const hit = addHit(segment, new RegExp(`\\b${name}\\b`, "i"), name, "EXPLICIT");
        if (hit) variables.push(hit);
      });
      const representationHit = empiricalHit || modelHit || typeHit;
      const representationValue = empiricalHit ? "EMPIRICAL" : modelHit ? "MODEL-DERIVED" : "SOURCE-DESCRIBED / CONCEPTUAL";
      const declaredSpatialData = Boolean(artifact && artifact.type === "model" && artifact.parsedData && variables.length && (artifact.layers || []).length);
      const dataAvailability = declaredSpatialData
        ? profileField("SOURCE DATA DECLARED · NOT VALIDATED FOR RENDERING", "HUMAN_REVIEW", representationHit.evidence)
        : profileField("NO RENDERABLE SPATIAL DATA", "EXPLICIT", typeHit.evidence);
      const components = [];
      const addComponent = (id, label, componentType, regex) => {
        const hit = addHit(segment, regex, label, "EXPLICIT");
        if (hit) components.push({ id: `${segment.id}-${id}`, label, type: componentType, status: hit.status, evidence: hit.evidence });
      };
      if (isFlow) {
        addComponent("flow-domain", "Flow domain", "domain", /\b(?:fluid flow|flow dynamics?|Navier[–—-]?Stokes)\b/i);
        addComponent("smooth", "Smooth-flow state", "state", /\b(?:smooth|laminar) flow\b/i);
        addComponent("unstable", "Instability / singularity state", "transition", /\b(?:instability|singularit(?:y|ies)|turbulent flow|turbulence|discontinuit(?:y|ies))\b/i);
        if (hasVector) addComponent("direction", "Directional quantity", "vector", /\b(?:velocity|vector field|circulation|flux)\b/i);
      } else if (isTopology) {
        addComponent("global", "Global form", "surface", /\b(?:global (?:structure|geometry)|three-dimensional sphere|3-sphere|manifold)\b/i);
        addComponent("local", "Local structure", "region", /\blocal (?:properties|geometry|structure|patch)\b/i);
        addComponent("identity", "Topology / identity relation", "relation", /\b(?:topology determine identity|topology \(structure\)|topology changes?|deformation)\b/i);
      } else if (isOrderField) {
        addComponent("order", "Ordered state", "region", /\b(?:hidden order|ordered|order beneath)\b/i);
        addComponent("transition", "Order / disorder relation", "transition", /\b(?:randomness|chaos|relationship between apparent randomness and hidden order)\b/i);
        addComponent("disorder", "Disordered state", "region", /\b(?:disorder|disordered|chaotic)\b/i);
      } else {
        addComponent("carrier", carrier === "EARTH" ? "Earth-supported domain" : `${carrier.replace(/_/g, " ").toLowerCase()} domain`, "domain", typeRegex);
        variables.slice(0, 4).forEach((variable, index) => components.push({ id: `${segment.id}-variable-${index}`, label: variable.value, type: "observable", status: variable.status, evidence: variable.evidence }));
      }
      if (!components.length) components.push({ id: `${segment.id}-source`, label: segment.label, type: "source", status: typeHit.status, evidence: typeHit.evidence });

      profiles.push({
        schema_version: PHENOMENON_SCHEMA,
        id: `phenomenon-${segment.id}`,
        label: segment.label,
        phenomenon_type: profileField(type, typeHit.status, typeHit.evidence),
        carrier_type: profileField(carrier, carrier === "EARTH" ? earthHit.status : "STRONG_PATTERN", carrierEvidence),
        spatial_domain: spatial.value ? profileField(spatial.value, spatial.status, spatial.evidence) : spatial,
        geometry,
        field_type: fieldType,
        flow_type: flowType,
        boundary_type: boundaryHit ? profileField(boundaryHit.value, boundaryHit.status, boundaryHit.evidence) : unknown(),
        dimensionality: dimensionHit ? profileField(dimensionHit.value, dimensionHit.status, dimensionHit.evidence) : unknown(),
        scale: scaleHit ? profileField(scaleHit.value, scaleHit.status, scaleHit.evidence) : unknown(),
        temporal_behavior: temporal.value ? profileField(temporal.value, temporal.status, temporal.evidence) : temporal,
        state_transition: transitionHit ? profileField(transitionHit.value, transitionHit.status, transitionHit.evidence) : unknown(),
        observable_variables: variables.length ? profileField(variables.map((item) => item.value).join(" / "), variables.length > 1 ? "MIXED" : "EXPLICIT", variables.flatMap((item) => item.evidence)) : unknown(),
        mapping_target: earthHit || earthMappingHit ? profileField("EARTH", "EXPLICIT", (earthHit || earthMappingHit).evidence) : profileField(carrier, "STRONG_PATTERN", carrierEvidence),
        representation: profileField(representationValue, representationValue === "EMPIRICAL" || representationValue === "MODEL-DERIVED" ? "EXPLICIT" : "STRONG_PATTERN", representationHit.evidence),
        data_availability: dataAvailability,
        renderer_type: renderer,
        earth_mapping_eligible: Boolean(earthHit || earthMappingHit),
        components,
        status: typeHit.status,
        evidence_refs: Array.from(new Set([typeHit, earthHit, earthMappingHit, empiricalHit, modelHit, transitionHit].filter(Boolean).flatMap((item) => item.evidence)))
      });
    });
    const profileRank = (profile) => (profile.representation.value === "EMPIRICAL" ? 4 : profile.representation.value === "MODEL-DERIVED" ? 3 : 0) + (profile.carrier_type.value === "EARTH" ? 2 : 0) + (["EARTH", "LAYERED_SHELL"].includes(profile.renderer_type) ? 2 : 0) - (/^(?:Abstract|Introduction|\d+\. Introduction)$/i.test(profile.label) ? 3 : 0);
    return profiles.sort((a, b) => profileRank(b) - profileRank(a)).slice(0, 16);
  }

  function selectPhenomenonRenderer(profile, options) {
    if (!profile || !profile.renderer_type || profile.phenomenon_type && profile.phenomenon_type.value === "UNKNOWN") return "UNAVAILABLE";
    if (options && options.userEarthMapping && profile.earth_mapping_eligible) return "EARTH";
    return profile.renderer_type;
  }

  function isEarthMappingEligible(profile) {
    if (!profile || !profile.earth_mapping_eligible || !profile.mapping_target || profile.mapping_target.value !== "EARTH") return false;
    return Boolean((profile.mapping_target.evidenceIds || profile.mapping_target.evidence || []).length);
  }

  function buildResearchProfile(artifact) {
    const text = String(artifact.text || artifact.rawData || ""); const pages = artifact.pages || null;
    const blocks = artifact.structuralBlocks || []; const count = (type) => blocks.filter((item) => item.type === type).length;
    const blockEvidence = (types) => blocks.filter((item) => types.includes(item.type)).slice(0, 5).map((item) => ({ page: item.page, section: item.section, originalText: item.context, detectionMethod: item.detectionMethod }));
    const theoremLike = count("theorem") + count("lemma") + count("proposition") + count("corollary") + count("definition");
    let structuralStyle = profileField("UNKNOWN", "UNKNOWN", []);
    if ((theoremLike >= 2 && count("proof") >= 1) || theoremLike >= 3) structuralStyle = profileField("Mathematical-style", "EXPLICIT", blockEvidence(STRUCTURAL_TYPES));
    else if (artifact.type === "model" && (artifact.inputs || []).length && (artifact.outputs || []).length) structuralStyle = profileField("Model dependency", "EXPLICIT", [{ originalText: "Explicit model inputs and outputs", detectionMethod: "EXACT" }]);
    else {
      const physical = evidenceMatch(text, pages, /\b(observational|measurement|physical quantit(?:y|ies)|Earth-system observations?)\b/i, "Physical-model style", "STRONG_PATTERN");
      const validation = /\b(validation|prediction|results?|simulation|model)\b/i.test(text);
      if (physical && validation && (artifact.equations || []).length >= 2) structuralStyle = profileField(physical.value, physical.status, physical.evidence);
      else if ((artifact.sections || []).some((item) => item.title && /method/i.test(item.title)) && (artifact.sections || []).some((item) => /results?/i.test(item.title))) {
        structuralStyle = profileField("Research flow", "STRONG_PATTERN", (artifact.sections || []).filter((item) => /method|result/i.test(item.title)).slice(0, 4).map((item) => ({ page: item.page, section: item.title, originalText: item.title, detectionMethod: "PARSER" })));
      }
    }

    let object = evidenceMatch(text, pages, /\bRiemann zeta function\b/i, "Riemann zeta function", "EXPLICIT") || evidenceMatch(text, pages, /\bRiemann Hypothesis\b/i, "Riemann Hypothesis", "EXPLICIT");
    if (!object) {
      const match = /\b(?:The object studied here is|research object\s*:\s*|we (?:study|investigate|examine|analy[sz]e|consider))\s+(?:the\s+)?([^.;\n]{3,160})/i.exec(text);
      if (match) object = { value: match[1].replace(/\s+/g, " ").trim(), status: "EXPLICIT", evidence: [{ page: pageForOffset(text, match.index, pages), originalText: contextFor(text, match, 100), detectionMethod: "EXACT" }] };
    }

    const explicitAngle = evidenceMatchCapture(text, pages, /\bResearch angle\s*:\s*([^.;\n]{3,100})/i, "UNKNOWN", "EXPLICIT");
    const angles = [];
    const anglePatterns = {
      structural: /\bstructural (?:reduction|analysis|framework|approach|mapping|perspective|completeness)\b/i,
      dynamical: /\bdynamical (?:analysis|model|approach|system|structure)\b/i,
      statistical: /\bstatistical (?:analysis|method|model|diagnostic|scale|terms?)\b/i,
      geometrical: /\bgeometrical (?:analysis|model|approach|structure)\b/i,
      thermodynamic: /\bthermodynamic (?:analysis|model|approach|framework)\b/i,
      energetic: /\benergetic (?:analysis|model|approach|balance)\b/i,
      causal: /\bcausal (?:analysis|model|approach|inference)\b/i,
      observational: /\bobservational (?:analysis|data|study|framework|Earth-system|measurement)\b/i,
      computational: /\bcomputational (?:analysis|method|model|approach|experiment)\b/i,
      comparative: /\bcomparative (?:analysis|method|study|approach)\b/i,
      empirical: /\bempirical (?:analysis|model|state|terms?|observables?|representation)\b/i,
      theoretical: /\btheoretical (?:analysis|model|study|framework|approach)\b/i,
      predictive: /\bpredictive (?:analysis|model|study|framework|approach)\b/i,
      descriptive: /\bdescriptive (?:analysis|model|study|framework|approach)\b/i,
      mechanistic: /\bmechanistic (?:analysis|model|study|framework|approach)\b/i
    };
    Object.entries(anglePatterns).forEach(([angle, regex]) => { const hit = evidenceMatch(text, pages, regex, angle, "EXPLICIT"); if (hit) angles.push(hit); });
    const angleEvidence = angles.slice(0, 3).flatMap((item) => item.evidence);
    const researchAngle = explicitAngle ? profileField(explicitAngle.value, explicitAngle.status, explicitAngle.evidence) : angles.length ? profileField(angles.slice(0, 3).map((item) => item.value).join(" / "), angles.length > 1 ? "MIXED" : "EXPLICIT", angleEvidence) : profileField("UNKNOWN", "UNKNOWN", []);

    const methods = [];
    const explicitMethod = evidenceMatchCapture(text, pages, /\bMethodology\s*:\s*([^.;\n]{3,120})/i, "UNKNOWN", "EXPLICIT");
    const addMethod = (regex, value) => { const hit = evidenceMatch(text, pages, regex, value, "STRONG_PATTERN"); if (hit && !methods.some((item) => item.value === value)) methods.push(hit); };
    if (count("proof") || count("theorem") || count("proposition")) methods.push({ value: "theorem / proof", status: "EXPLICIT", evidence: blockEvidence(["theorem", "lemma", "proposition", "corollary", "proof"]) });
    addMethod(/\b(argument principle|analytical derivation|we derive)\b/i, "analytical derivation");
    addMethod(/\b(numerical simulations?|computational simulation)\b/i, "numerical simulation");
    addMethod(/\b(observational measurements?|measurement data|observational data)\b/i, "observational measurement");
    addMethod(/\b(statistical analysis|principal[- ]component analysis|correlation diagnostics?)\b/i, "statistical analysis");
    addMethod(/\bexperiment(?:al)?\b/i, "experiment"); addMethod(/\bremote sensing\b/i, "remote sensing");
    addMethod(/\bmodel comparison\b/i, "model comparison"); addMethod(/\bdata assimilation\b/i, "data assimilation");
    addMethod(/\bcase study\b/i, "case study"); addMethod(/\b(systematic review|literature review|review and synthesis|research synthesis)\b/i, "review / synthesis");
    const methodology = explicitMethod ? profileField(explicitMethod.value, explicitMethod.status, explicitMethod.evidence) : methods.length ? profileField(methods.map((item) => item.value).join(" / "), methods.length > 1 ? "MIXED" : methods[0].status, methods.flatMap((item) => item.evidence).slice(0, 6)) : profileField("UNKNOWN", "UNKNOWN", []);

    const modelType = structuralStyle.value === "Mathematical-style" ? null : evidenceMatchCapture(text, pages, /\b(residual[- ]state representation|state vector|physical model|statistical model|dynamical model)\b/i, "model", "EXPLICIT");
    let reasoningType = profileField("UNKNOWN", "UNKNOWN", []);
    if (blocks.length) reasoningType = profileField(Array.from(new Set(blocks.map((item) => structuralLabel(item.type)))).join(" → "), "EXPLICIT", blockEvidence(STRUCTURAL_TYPES));
    else {
      const steps = [];
      [[/\bobservations?\b/i, "Observation"], [/\b(?:methods?|analysis)\b/i, "Method"], [/\bresults?\b/i, "Result"], [/\bvalidation\b/i, "Validation"]].forEach(([regex, value]) => { const hit = evidenceMatch(text, pages, regex, value, "STRONG_PATTERN"); if (hit) steps.push(hit); });
      if (steps.length >= 3) reasoningType = profileField(steps.map((item) => item.value).join(" → "), "STRONG_PATTERN", steps.flatMap((item) => item.evidence));
    }

    const evidenceKinds = [];
    if ((artifact.equations || []).length) evidenceKinds.push({ value: "equation", evidence: (artifact.equations || []).slice(0, 2).map((item) => ({ page: item.page, originalText: item.context || item.text, detectionMethod: item.detectionMethod })) });
    if (count("proof")) evidenceKinds.push({ value: "proof", evidence: blockEvidence(["proof"]) });
    [[/\bdatasets?|data products?\b/i, "dataset"], [/\bsimulation output\b/i, "simulation output"], [/\b(?:statistical estimate|explained variance|confidence interval)\b/i, "statistical estimate"], [/\bFigure\s+\d+/i, "figure"], [/\bTable\s+\d+/i, "table"]].forEach(([regex, value]) => { const hit = evidenceMatch(text, pages, regex, value, "EXPLICIT"); if (hit) evidenceKinds.push({ value, evidence: hit.evidence }); });
    if ((artifact.references || []).length) evidenceKinds.push({ value: "citation", evidence: artifact.references.slice(0, 2).map((item) => ({ page: item.page, originalText: item.text, detectionMethod: item.detectionMethod })) });
    const evidenceType = evidenceKinds.length ? profileField(Array.from(new Set(evidenceKinds.map((item) => item.value))).join(" / "), evidenceKinds.length > 1 ? "MIXED" : "EXPLICIT", evidenceKinds.flatMap((item) => item.evidence).slice(0, 6)) : profileField("UNKNOWN", "UNKNOWN", []);

    const scale = evidenceMatchCapture(text, pages, /\b(global|Earth-system|planetary|monthly|critical line)\b/i, "UNKNOWN", "EXPLICIT") || profileField("UNKNOWN", "UNKNOWN", []);
    const temporalCharacter = evidenceMatchCapture(text, pages, /\b(time series|monthly|longitudinal|static|historical)\b/i, "UNKNOWN", "EXPLICIT") || profileField("UNKNOWN", "UNKNOWN", []);
    let validationMode = evidenceMatchCapture(text, pages, /\b(held-out one-step forecast|leave-one-domain-out|validation|robustness testing|model comparison)\b/i, "validation", "EXPLICIT");
    if (!validationMode && count("proof")) validationMode = profileField("proof-based", "EXPLICIT", blockEvidence(["proof"]));
    return {
      schema_version: "pcs-research-profile-v1",
      artifact_type: profileField(artifact.type, "EXPLICIT", [{ originalText: `${artifact.type}: ${artifact.title}`, detectionMethod: "METADATA" }]),
      structural_style: structuralStyle, research_object: object ? profileField(object.value, object.status, object.evidence) : profileField("UNKNOWN", "UNKNOWN", []),
      research_angle: researchAngle, methodology, model_type: modelType ? profileField(modelType.value, modelType.status, modelType.evidence) : profileField("UNKNOWN", "UNKNOWN", []),
      reasoning_type: reasoningType, evidence_type: evidenceType,
      scale: scale.value ? profileField(scale.value, scale.status, scale.evidence) : scale,
      temporal_character: temporalCharacter.value ? profileField(temporalCharacter.value, temporalCharacter.status, temporalCharacter.evidence) : temporalCharacter,
      validation_mode: validationMode ? profileField(validationMode.value, validationMode.status, validationMode.evidence) : profileField("UNKNOWN", "UNKNOWN", [])
    };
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


  // ── source metadata contract ───────────────────────────────────────────────
  //
  // The fields were not lost in transit. They were never in that channel: the
  // body text carried the DOI, the ORCID and the paper's own title all along,
  // and nothing was ever asked to look at it. This is that channel.
  //
  // Every field carries its own status, where it came from, and the line it was
  // read from, because "Unavailable" was doing two jobs — the source has none,
  // and nobody looked — and those must never share a word again.
  const METADATA_STATUS = Object.freeze({ PRESENT: "PRESENT", ABSENT: "ABSENT", CONFLICTING: "CONFLICTING", EXTRACTION_UNCERTAIN: "EXTRACTION_UNCERTAIN" });
  const METADATA_PROVENANCE = Object.freeze({
    SOURCE_TEXT: "SOURCE_TEXT", PDF_EMBEDDED_METADATA: "PDF_EMBEDDED_METADATA",
    EXTERNAL_METADATA: "EXTERNAL_METADATA", USER_SUPPLIED: "USER_SUPPLIED",
    FILENAME_FALLBACK: "FILENAME_FALLBACK", UNKNOWN: "UNKNOWN",
  });

  const field = (value, status, provenance, evidence, extra) => Object.assign({ value: value ?? null, status, provenance: provenance || METADATA_PROVENANCE.UNKNOWN, evidence: evidence || null }, extra || {});
  const absent = () => field(null, METADATA_STATUS.ABSENT, METADATA_PROVENANCE.SOURCE_TEXT, null);
  const headLines = (text, n = 60) => String(text || "").split("\n").slice(0, n).map((line) => line.replace(/\s+/g, " ").trim());

  // A DOI in a parenthesis that names another version is a related identifier,
  // not a rival claim. Regex alone would call the pair a contradiction and
  // report the paper as self-inconsistent for citing its own earlier release.
  function readDois(lines) {
    const found = [];
    for (const line of lines) {
      for (const match of line.matchAll(/\b(10\.\d{4,9}\/[^\s)"'<>,]+)/gi)) {
        const doi = match[1].replace(/[.,;]+$/, "");
        const related = /version\s*\d|previous|earlier|superseded|v\d\s*doi/i.test(line) && !/^doi\s*[::]/i.test(line);
        if (!found.some((entry) => entry.value === doi)) found.push({ value: doi, related, evidence: line });
      }
    }
    const primary = found.filter((entry) => !entry.related);
    const relatedIdentifiers = found.filter((entry) => entry.related).map((entry) => ({ value: entry.value, relation: "OTHER_VERSION", evidence: entry.evidence }));
    if (!found.length) return { doi: absent(), relatedIdentifiers: [] };
    if (primary.length > 1) {
      return {
        doi: field(null, METADATA_STATUS.CONFLICTING, METADATA_PROVENANCE.SOURCE_TEXT, primary.map((entry) => entry.evidence).join(" | "), { candidates: primary.map((entry) => entry.value) }),
        relatedIdentifiers,
      };
    }
    if (!primary.length) return { doi: field(null, METADATA_STATUS.EXTRACTION_UNCERTAIN, METADATA_PROVENANCE.SOURCE_TEXT, found[0].evidence, { candidates: found.map((entry) => entry.value) }), relatedIdentifiers };
    return { doi: field(primary[0].value, METADATA_STATUS.PRESENT, METADATA_PROVENANCE.SOURCE_TEXT, primary[0].evidence), relatedIdentifiers };
  }

  // The title block is the run of lines a cover page opens with, before the
  // first sentence and before the script changes. Anything less conservative
  // starts inventing titles out of abstracts.
  function readTitle(lines) {
    const block = [];
    const cjk = (line) => /[　-鿿＀-￯]/.test(line);
    for (const line of lines.slice(0, 8)) {
      if (!line) break;
      if (/[.。]$/.test(line) || line.length > 90) break;
      // A line with a sentence ending inside it is running prose, not a title.
      if (/[a-z]{3,}[.!?]\s+[A-Z]/.test(line)) break;
      if (block.length && cjk(line) !== cjk(block[0])) break;
      block.push(line);
      if (block.length >= 6) break;
    }
    if (!block.length) return absent();
    if (block.length === 1 && block[0].length < 4) return field(null, METADATA_STATUS.EXTRACTION_UNCERTAIN, METADATA_PROVENANCE.SOURCE_TEXT, block[0]);
    return field(block.join(" "), METADATA_STATUS.PRESENT, METADATA_PROVENANCE.SOURCE_TEXT, block.join(" / "));
  }

  // Names are only read where the page itself vouches for them — an ORCID or a
  // contact address on an adjacent line. A bare capitalised line is a heading
  // as often as it is a person.
  function readAuthors(lines) {
    const NAME = /^[A-Z][A-Za-z.'’-]*(?:\s+[A-Z][A-Za-z.'’-]*)*(?:\s*\/\s*[A-Z][A-Za-z.'’-]*(?:\s+[A-Z][A-Za-z.'’-]*)*)*$/;
    const anchor = lines.findIndex((line) => /\bORCID\b/i.test(line) || /[\w.+-]+@[\w-]+\.[\w.-]+/.test(line));
    if (anchor < 1) return field(null, METADATA_STATUS.EXTRACTION_UNCERTAIN, METADATA_PROVENANCE.SOURCE_TEXT, null);
    const names = [];
    for (let i = anchor - 1; i >= 0 && anchor - i <= 3; i -= 1) {
      const line = lines[i];
      if (!line) break;
      if (NAME.test(line) && line.length <= 80) names.unshift(line);
      else if (/^[一-鿿々]{2,8}$/.test(line)) names.unshift(line);
      else break;
    }
    if (!names.length) return field(null, METADATA_STATUS.EXTRACTION_UNCERTAIN, METADATA_PROVENANCE.SOURCE_TEXT, lines[anchor]);
    return field(names, METADATA_STATUS.PRESENT, METADATA_PROVENANCE.SOURCE_TEXT, names.join(" / "));
  }

  function readLabelled(lines, pattern) {
    for (const line of lines) {
      const match = line.match(pattern);
      if (match) return field(match[1], METADATA_STATUS.PRESENT, METADATA_PROVENANCE.SOURCE_TEXT, line);
    }
    return absent();
  }

  function readYear(lines) {
    const MONTHS = /(January|February|March|April|May|June|July|August|September|October|November|December)\s+((?:19|20)\d{2})/i;
    for (const line of lines) {
      const dated = line.match(MONTHS);
      if (dated) return field(dated[2], METADATA_STATUS.PRESENT, METADATA_PROVENANCE.SOURCE_TEXT, line);
    }
    // A loose four-digit number on a cover page is as likely to be a citation
    // year or a problem number as a date of publication.
    for (const line of lines) {
      const loose = line.match(/\b((?:19|20)\d{2})\b/);
      if (loose) return field(loose[1], METADATA_STATUS.EXTRACTION_UNCERTAIN, METADATA_PROVENANCE.SOURCE_TEXT, line);
    }
    return absent();
  }

  // Two readings of the same field disagreeing is a fact about the source, and
  // it is kept as one. Picking the more plausible of them would erase it.
  function reconcile(fromText, embeddedValue, provenanceOfEmbedded) {
    if (embeddedValue == null || embeddedValue === "") return fromText;
    if (fromText.status !== METADATA_STATUS.PRESENT) return field(embeddedValue, METADATA_STATUS.PRESENT, provenanceOfEmbedded, null);
    const same = String(fromText.value).trim().toLowerCase() === String(embeddedValue).trim().toLowerCase();
    if (same) return Object.assign({}, fromText, { corroboratedBy: provenanceOfEmbedded });
    return field(null, METADATA_STATUS.CONFLICTING, METADATA_PROVENANCE.SOURCE_TEXT, fromText.evidence, { candidates: [{ value: fromText.value, provenance: fromText.provenance }, { value: embeddedValue, provenance: provenanceOfEmbedded }] });
  }

  /**
   * The canonical metadata of one artifact, with every field's provenance.
   *
   * @param {{text?: string, embedded?: object, supplied?: object, filename?: string}} input
   */
  function buildSourceMetadata(input) {
    const lines = headLines(input && input.text);
    const embedded = (input && input.embedded) || {};
    const supplied = (input && input.supplied) || {};
    const filename = (input && input.filename) || null;

    const dois = readDois(lines);
    const record = {
      title: reconcile(readTitle(lines), embedded.title, METADATA_PROVENANCE.PDF_EMBEDDED_METADATA),
      authors: reconcile(readAuthors(lines), embedded.authors, METADATA_PROVENANCE.PDF_EMBEDDED_METADATA),
      doi: reconcile(dois.doi, embedded.doi, METADATA_PROVENANCE.PDF_EMBEDDED_METADATA),
      orcid: readLabelled(lines, /\bORCID:?\s*(\d{4}-\d{4}-\d{4}-\d{3}[\dX])/i),
      // A version named inside a line that cites another identifier is that
      // other release's number, not this document's.
      version: readLabelled(lines.filter((line) => !/10\.\d{4,9}\//.test(line)), /\bversion\s+(\d+(?:\.\d+)?)/i),
      year: readYear(lines),
      email: readLabelled(lines, /([\w.+-]+@[\w-]+\.[\w.-]+)/),
      relatedIdentifiers: dois.relatedIdentifiers,
    };

    // What the person typed outranks what a reader inferred, and is recorded as
    // theirs. What the filename says outranks nothing at all.
    for (const key of ["title", "authors", "doi", "year"]) {
      const given = supplied[key];
      if (given != null && given !== "") record[key] = field(given, METADATA_STATUS.PRESENT, METADATA_PROVENANCE.USER_SUPPLIED, null);
    }
    // A repository's own record (Zenodo, Crossref) fills what the text left
    // absent or contested; it never overrides what the person typed, and a
    // contested field keeps its candidates.
    const external = (input && input.external) || {};
    for (const key of ["title", "authors", "doi", "year"]) {
      const given = external[key];
      if (given == null || given === "" || record[key].status === METADATA_STATUS.PRESENT) continue;
      const contested = record[key].status === METADATA_STATUS.CONFLICTING ? { candidates: record[key].candidates } : null;
      record[key] = field(given, METADATA_STATUS.PRESENT, METADATA_PROVENANCE.EXTERNAL_METADATA, external.provider || null, contested);
    }
    if (record.title.status !== METADATA_STATUS.PRESENT && filename) {
      record.title = field(String(filename).replace(/\.[a-z0-9]+$/i, ""), METADATA_STATUS.PRESENT, METADATA_PROVENANCE.FILENAME_FALLBACK, filename);
    }
    return record;
  }

  async function normalizeTextArtifact(input) {
    const text = String(input.text || "");
    const sections = detectSections(text, input.pages);
    // One metadata channel, built before the record is, so that every reader
    // downstream sees the same fields with the same provenance.
    const metadata = buildSourceMetadata({
      text, embedded: input.embeddedMetadata, filename: input.name || null, external: input.externalMetadata || null,
      supplied: { title: input.title, authors: input.authors, doi: input.doi, year: input.year },
    });
    const artifact = {
      id: input.id || stableId("paper", input.name || input.title || text.slice(0, 80), Date.now()),
      hash: await sha256(text), type: "paper", title: metadata.title.value || "Untitled paper",
      authors: metadata.authors.value || null,
      year: metadata.year.status === METADATA_STATUS.PRESENT ? metadata.year.value : null,
      doi: metadata.doi.status === METADATA_STATUS.PRESENT ? metadata.doi.value : null,
      sourceMetadata: metadata,
      arxivId: input.arxivId || null, url: input.url || null,
      source: input.source || "USER_UPLOAD", text, pages: input.pages || null, sections,
      structuralBlocks: detectStructuralBlocks(text, input.pages, sections),
      equations: detectEquations(text, input.pages), variables: detectVariables(text), units: detectUnits(text), references: detectReferences(text, input.pages),
      metadata: input.metadata || {}, importedAt: input.importedAt || new Date().toISOString(),
      provenance: input.provenance || { method: "USER_PROVIDED", filename: input.name || null }
    };
    artifact.detectorVersion = DETECTOR_VERSION;
    artifact.researchProfile = buildResearchProfile(artifact);
    artifact.mathematicalRepresentationProfile = buildMathematicalRepresentationProfile(artifact);
    // S3 is attached once by pcs-production-unification.js during ANALYZE.
    // The legacy V1 classifier remains exported for historical fixture tests,
    // but is no longer an active production classifier.
    delete artifact.phenomenonProfiles;
    return artifact;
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
    const artifact = {
      id: input.id || stableId("model", input.name || input.title || String(raw).slice(0, 80), Date.now()), hash: await sha256(typeof raw === "string" ? raw : JSON.stringify(raw)),
      type: "model", title: input.title || input.name || "Untitled model", format,
      variables: content.variables, parameters: content.parameters, relations: content.relations, equations: content.equations,
      inputs: content.inputs, outputs: content.outputs, layers: content.layers, rawData: raw, parsedData: content.parsed || content.csv || null,
      metadata: input.metadata || {}, importedAt: input.importedAt || new Date().toISOString(),
      provenance: input.provenance || { method: "USER_PROVIDED", filename: input.name || null }
    };
    artifact.structuralBlocks = [];
    artifact.detectorVersion = DETECTOR_VERSION;
    artifact.researchProfile = buildResearchProfile(artifact);
    artifact.mathematicalRepresentationProfile = buildMathematicalRepresentationProfile(artifact);
    delete artifact.phenomenonProfiles;
    return artifact;
  }

  function enrichArtifact(artifact) {
    if (!artifact || artifact.detectorVersion === DETECTOR_VERSION) return artifact;
    if (artifact.type === "paper") {
      const text = String(artifact.text || "");
      artifact.sections = detectSections(text, artifact.pages);
      artifact.structuralBlocks = detectStructuralBlocks(text, artifact.pages, artifact.sections);
      artifact.equations = detectEquations(text, artifact.pages);
      artifact.variables = detectVariables(text);
      artifact.units = detectUnits(text);
      artifact.references = detectReferences(text, artifact.pages);
    } else if (!Array.isArray(artifact.structuralBlocks)) artifact.structuralBlocks = [];
    artifact.detectorVersion = DETECTOR_VERSION;
    artifact.researchProfile = buildResearchProfile(artifact);
    artifact.mathematicalRepresentationProfile = buildMathematicalRepresentationProfile(artifact);
    delete artifact.phenomenonProfiles;
    return artifact;
  }

  function evidenceFor(artifact, source, type, index) {
    return {
      id: stableId("evidence", `${artifact.id}:${type}:${JSON.stringify(source)}`, index), artifactId: artifact.id,
      sourceUrl: artifact.url || null, page: source.page || null, section: source.section || null, paragraph: source.paragraph || null,
      equation: type === "equation" ? (source.text || null) : null, originalText: source.originalText || source.context || source.text || source.symbol || source.unit || null,
      detectionMethod: DETECTION_METHODS.has(source.detectionMethod) ? source.detectionMethod : "PARSER", status: source.status || "DETECTED"
    };
  }

  function buildResearchGraph(artifact) {
    enrichArtifact(artifact);
    const nodes = [], edges = [], evidence = [];
    const rootId = stableId(artifact.type === "model" ? "model" : "document", artifact.id, 0);
    nodes.push({ id: rootId, type: artifact.type === "model" ? "model" : "document", label: artifact.title, artifactId: artifact.id, evidenceIds: [] });
    const add = (type, label, source, index, relation) => {
      if (!label || nodes.length >= MAX_GRAPH_NODES) return;
      const nodeId = stableId(type, `${artifact.id}:${label}`, index);
      const ev = evidenceFor(artifact, source || {}, type, index);
      evidence.push(ev);
      const node = { id: nodeId, type, label: String(label).slice(0, 180), artifactId: artifact.id, evidenceIds: [ev.id], status: source && source.status || "DETECTED" };
      if (source && (source.page || source.section || source.textRange || source.sourceKind)) node.sourceLocation = { page: source.page || null, section: source.section || null, textRange: source.textRange || null, sourceKind: source.sourceKind || null };
      nodes.push(node);
      edges.push({ id: stableId("edge", `${rootId}:${nodeId}`, index), source: rootId, target: nodeId, type: relation || "contains", evidenceIds: [ev.id] });
      return node;
    };
    (artifact.sections || []).forEach((item, i) => add(sectionNodeType(item.title), item.title, { ...item, originalText: `${item.title}${item.text ? `\n${item.text}` : ""}`, detectionMethod: "PARSER" }, i));
    (artifact.structuralBlocks || []).forEach((item, i) => add(item.type, item.label, item, i));
    (artifact.parameters || []).forEach((item, i) => add("parameter", item.symbol || item.name || JSON.stringify(item), { ...item, detectionMethod: "PARSER" }, i));
    (artifact.equations || []).forEach((item, i) => add("equation", item.text || String(item), item, i));
    (artifact.references || []).forEach((item, i) => add("reference", item.text, item, i, "references"));
    (artifact.numericDatasets || []).forEach((dataset, i) => {
      const evidenceRecord = {
        id: dataset.source_evidence_id, artifactId: artifact.id, sourceUrl: artifact.url || null,
        page: dataset.source_page || null, section: dataset.source_section || null, paragraph: null,
        equation: null, originalText: dataset.provenance?.source_text || dataset.dataset_id,
        detectionMethod: dataset.extraction_method || "PARSER", status: dataset.source_status || "UNKNOWN"
      };
      if (!evidence.some((candidate) => candidate.id === evidenceRecord.id)) evidence.push(evidenceRecord);
      if (nodes.length >= MAX_GRAPH_NODES) return;
      const nodeId = stableId("dataset", `${artifact.id}:${dataset.dataset_id}`, i);
      nodes.push({ id: nodeId, type: "dataset", label: dataset.dataset_id, artifactId: artifact.id, evidenceIds: [dataset.source_evidence_id], status: dataset.source_status, sourceLocation: { page: dataset.source_page || null, section: dataset.source_section || null, textRange: null, sourceKind: "SOURCE_NUMERIC_DATASET" } });
      edges.push({ id: stableId("edge", `${rootId}:${nodeId}`, i), source: rootId, target: nodeId, type: "contains_numeric_data", evidenceIds: [dataset.source_evidence_id] });
    });
    (artifact.inputs || []).forEach((item, i) => add("input", item.name || item.symbol || String(item), { detectionMethod: "PARSER" }, i, "input_to"));
    (artifact.outputs || []).forEach((item, i) => add("output", item.name || item.symbol || String(item), { detectionMethod: "PARSER" }, i, "output_of"));
    (artifact.relations || []).forEach((relation, i) => {
      const label = typeof relation === "string" ? relation : relation.label || relation.type || JSON.stringify(relation);
      add("unknown", label, { originalText: label, detectionMethod: "PARSER", status: "EXPLICIT RELATION" }, i, "contains");
    });
    (artifact.variables || []).forEach((item, i) => add("variable", item.symbol || item.name, item, i));
    const profile = {};
    Object.entries(artifact.researchProfile || buildResearchProfile(artifact)).forEach(([field, entry]) => {
      if (field === "schema_version") { profile[field] = entry; return; }
      const evidenceIds = (entry.evidence || []).map((source, index) => {
        const ev = evidenceFor(artifact, { ...source, status: entry.status }, `profile-${field}`, index);
        if (!evidence.some((candidate) => candidate.id === ev.id)) evidence.push(ev);
        return ev.id;
      });
      profile[field] = { value: entry.value, status: entry.status, evidenceIds };
    });
    const rawMathematical = artifact.mathematicalRepresentationProfile || buildMathematicalRepresentationProfile(artifact);
    const mathematicalRepresentation = {
      schema_version: rawMathematical.schema_version,
      artifact_id: rawMathematical.artifact_id,
      renderer_capability: rawMathematical.renderer_capability,
      status: rawMathematical.status
    };
    const mapMathematicalEvidence = (entry, field, entryIndex) => {
      const evidenceIds = (entry && entry.evidence || []).map((source, index) => {
        const ev = evidenceFor(artifact, { ...source, status: entry.status }, `mathematical-${field}-${entryIndex || 0}`, index);
        if (!evidence.some((candidate) => candidate.id === ev.id)) evidence.push(ev);
        return ev.id;
      });
      return { value: entry && entry.value || "UNKNOWN", status: entry && entry.status || "UNKNOWN", evidenceIds, detectionMethod: entry && (entry.detection_method || entry.evidence?.[0]?.detectionMethod) || null, rationale: entry && entry.rationale || null };
    };
    mathematicalRepresentation.primary_representation = mapMathematicalEvidence(rawMathematical.primary_representation, "primary-representation", 0);
    mathematicalRepresentation.dimensionality = mapMathematicalEvidence(rawMathematical.dimensionality, "dimensionality", 0);
    ["mathematical_objects", "spaces", "geometry", "quantities", "dynamics", "transformations", "topology", "coordinates", "constraints", "boundaries", "domains", "equations", "domain_hints"].forEach((field) => {
      mathematicalRepresentation[field] = (rawMathematical[field] || []).map((entry, index) => mapMathematicalEvidence(entry, field, index));
    });
    mathematicalRepresentation.representation_candidates = (rawMathematical.representation_candidates || []).map((entry, index) => ({
      ...mapMathematicalEvidence({ ...entry, value: entry.representation }, "representation-candidate", index),
      rank: entry.rank,
      representation: entry.representation,
      renderer_status: entry.renderer_status
    }));
    mathematicalRepresentation.evidenceIds = Array.from(new Set([
      ...mathematicalRepresentation.primary_representation.evidenceIds,
      ...mathematicalRepresentation.dimensionality.evidenceIds,
      ...Object.values(mathematicalRepresentation).flatMap((entry) => Array.isArray(entry) ? entry.flatMap((item) => item.evidenceIds || []) : [])
    ]));
    // S3/S4/S5 are deliberately absent from the base graph. The single
    // production unification pass attaches V2 phenomena, V1 behaviors and
    // renderer capabilities after this structural graph is built.
    const phenomena = [];
    const analysisState = determineAnalysisState(artifact, { nodes, edges, evidence });

    // Structured scientific extraction (Tier 1 relations + Tier 2 matrix layout
    // reconstruction). This ADDS to the coarse classification above -- the
    // legacy MATRIX / OPERATOR / FUNCTION tags are untouched and remain the
    // fallback. Called defensively: if the module is unavailable the pipeline
    // degrades to classification rather than failing the upload.
    let mathStructures = [], mathRelations = [], mathEntities = [], mathCoverage = null;
    try {
      const extracted = globalThis.PCSMathStructure?.extractStructures(artifact);
      if (extracted) {
        mathStructures = extracted.structures || [];
        mathRelations = extracted.relations || [];
        mathEntities = extracted.entities || [];
        mathCoverage = extracted.coverage || null;
      }
    } catch (error) {
      mathCoverage = { error: String(error && error.message || error) };
    }

    return {
      schema_version: GRAPH_SCHEMA, artifact: summarizeArtifact(artifact), nodes, edges, evidence, profile, mathematicalRepresentation, numericDatasets: artifact.numericDatasets || [], phenomena,
      mathStructures, mathRelations, mathEntities, mathCoverage,
      analysis: { method: "DETERMINISTIC", externalAiCalls: 0, state: analysisState, sourceCharacters: sourceCharacterCount(artifact), nodeLimit: MAX_GRAPH_NODES, truncated: nodes.length >= MAX_GRAPH_NODES },
      provenance: { generatedAt: new Date().toISOString(), artifactHash: artifact.hash, detectorVersion: DETECTOR_VERSION }
    };
  }

  /**
   * What the graph viewport and the two profile panels may show for a
   * selection.
   *
   * This is a decision, not a drawing, and it is here rather than in the
   * runtime so it can be tested without a DOM. The runtime used to decide it
   * inline and took an early return on the empty case, which skipped the
   * profile renderers entirely: the panels kept the previously analysed
   * artifact's fields, evidence quotes and page locators while the selector
   * showed a different artifact's name. Attributing a profile to the wrong
   * source is a worse failure than showing nothing.
   *
   * `NO_ARTIFACT` and `NOT_ANALYZED` are kept apart because the reader fixes
   * them differently: one by importing, the other by analysing. Telling
   * someone "no artifact loaded" while the artifact's name sits in the
   * selector sends them to the wrong action.
   */
  function graphPanelState(item) {
    if (!item) return { kind: "NO_ARTIFACT", profileGraph: null, artifactName: null };
    if (!item.graph) {
      return {
        kind: "NOT_ANALYZED",
        profileGraph: null,
        artifactName: item.artifact?.title || item.artifact?.name || null,
      };
    }
    return { kind: "GRAPH", profileGraph: item.graph, artifactName: item.artifact?.title || item.artifact?.name || null };
  }

  function determineAnalysisState(artifact, partialGraph) {
    const text = String(artifact && (artifact.text || artifact.rawData) || "").trim();
    const provenanceMethod = String(artifact && artifact.provenance && artifact.provenance.method || "").toUpperCase();
    if (provenanceMethod === "METADATA" || /METADATA/.test(String(artifact && artifact.source || ""))) return "METADATA_ONLY";
    if ((partialGraph.nodes || []).length <= 1) {
      if (text.length >= 1200) return "INSUFFICIENT_STRUCTURE";
      // Source text was read but is too short for structure. That is not
      // "metadata only": the content is here, there is just little of it.
      return text.length > 0 ? "SOURCE_TOO_SHORT" : "METADATA_ONLY";
    }
    return "STRUCTURE_AVAILABLE";
  }

  function sourceCharacterCount(artifact) {
    return String(artifact && (artifact.text || artifact.rawData) || "").trim().length;
  }

  // Graphs stored before SOURCE_TOO_SHORT existed carry METADATA_ONLY for a
  // short source that was in fact read. Corrected in place, so every reader
  // (badge, structure line, sync view, export) sees one state.
  function reconcileAnalysisState(graph, artifact) {
    if (!graph || !graph.analysis || !artifact) return graph;
    if (graph.analysis.state === "METADATA_ONLY") {
      const corrected = determineAnalysisState(artifact, { nodes: graph.nodes || [] });
      if (corrected === "SOURCE_TOO_SHORT") graph.analysis.state = corrected;
    }
    if (graph.analysis.state === "SOURCE_TOO_SHORT" && graph.analysis.sourceCharacters == null) graph.analysis.sourceCharacters = sourceCharacterCount(artifact);
    return graph;
  }

  function analysisStateLabel(graph) {
    const analysis = graph && graph.analysis || {};
    if (analysis.state === "METADATA_ONLY") return "METADATA ONLY";
    if (analysis.state === "SOURCE_TOO_SHORT") return analysis.sourceCharacters != null ? `SOURCE TOO SHORT · ${analysis.sourceCharacters} CHARACTERS` : "SOURCE TOO SHORT";
    if (analysis.state === "INSUFFICIENT_STRUCTURE") return "INSUFFICIENT STRUCTURE";
    return null;
  }

  function classifyResearchStructure(graph) {
    const nodes = Array.isArray(graph && graph.nodes) ? graph.nodes : [];
    const profile = graph && graph.profile || {};
    let theoremCount = 0, lemmaCount = 0, propositionCount = 0, definitionCount = 0, corollaryCount = 0, proofCount = 0, conjectureCount = 0, hypothesisCount = 0, assumptionCount = 0;
    let equationCount = 0, variableCount = 0, methodCount = 0;
    let resultCount = 0, inputCount = 0, outputCount = 0, referenceCount = 0, sectionCount = 0;
    nodes.forEach((node) => {
      if (node.type === "theorem") theoremCount++;
      if (node.type === "lemma") lemmaCount++;
      if (node.type === "proposition") propositionCount++;
      if (node.type === "definition") definitionCount++;
      if (node.type === "corollary") corollaryCount++;
      if (node.type === "proof") proofCount++;
      if (node.type === "conjecture") conjectureCount++;
      if (node.type === "hypothesis") hypothesisCount++;
      if (node.type === "assumption") assumptionCount++;
      if (node.type === "unknown") {
        const marker = String(node.label || "").match(/^(Theorem|Lemma|Proposition|Definition|Corollary|Proof|Conjecture|Hypothesis|Assumption)\b/i);
        if (marker) {
          const legacyType = marker[1].toLowerCase();
          if (legacyType === "theorem") theoremCount++;
          if (legacyType === "lemma") lemmaCount++;
          if (legacyType === "proposition") propositionCount++;
          if (legacyType === "definition") definitionCount++;
          if (legacyType === "corollary") corollaryCount++;
          if (legacyType === "proof") proofCount++;
          if (legacyType === "conjecture") conjectureCount++;
          if (legacyType === "hypothesis") hypothesisCount++;
          if (legacyType === "assumption") assumptionCount++;
        }
      }
      if (node.type === "equation") equationCount++;
      if (node.type === "variable" || node.type === "parameter") variableCount++;
      if (node.type === "method" || node.type === "validation") methodCount++;
      if (node.type === "result" || node.type === "limitation") resultCount++;
      if (node.type === "input") inputCount++;
      if (node.type === "output") outputCount++;
      if (node.type === "reference") referenceCount++;
      if (node.type === "unknown") sectionCount++;
    });
    const signals = { theoremCount, lemmaCount, propositionCount, definitionCount, corollaryCount, proofCount, conjectureCount, hypothesisCount, assumptionCount, equationCount, variableCount, methodCount, resultCount, inputCount, outputCount, referenceCount, sectionCount };
    if (graph && graph.analysis && graph.analysis.state === "METADATA_ONLY") return { type: "GENERIC_NETWORK", label: "Metadata only", status: "UNKNOWN", analysisState: "METADATA_ONLY", signals, evidenceIds: [] };
    if (graph && graph.analysis && graph.analysis.state === "SOURCE_TOO_SHORT") return { type: "GENERIC_NETWORK", label: graph.analysis.sourceCharacters != null ? `Source too short (${graph.analysis.sourceCharacters} characters)` : "Source too short", status: "UNKNOWN", analysisState: "SOURCE_TOO_SHORT", signals, evidenceIds: [] };
    if (graph && graph.analysis && graph.analysis.state === "INSUFFICIENT_STRUCTURE") return { type: "GENERIC_NETWORK", label: "Insufficient structure for visualization", status: "HUMAN_REVIEW", analysisState: "INSUFFICIENT_STRUCTURE", signals, evidenceIds: [] };
    const explicitMathCount = theoremCount + lemmaCount + propositionCount + definitionCount + corollaryCount;
    const profileMath = profile.structural_style && profile.structural_style.value === "Mathematical-style" && profile.structural_style.evidenceIds && profile.structural_style.evidenceIds.length;
    if (profileMath || (explicitMathCount >= 2 && (proofCount >= 1 || equationCount >= 2)) || explicitMathCount >= 3) {
      return { type: "MATHEMATICAL_STRUCTURE", label: "Mathematical-style", status: profileMath ? profile.structural_style.status : "STRONG_PATTERN", signals, evidenceIds: profile.structural_style && profile.structural_style.evidenceIds || [] };
    }
    const profilePhysical = profile.structural_style && profile.structural_style.value === "Physical-model style" && profile.structural_style.evidenceIds && profile.structural_style.evidenceIds.length;
    if (profilePhysical || (equationCount >= 3 && resultCount >= 1 && methodCount >= 1 && inputCount === 0 && outputCount === 0)) {
      return { type: "PHYSICAL_MODEL", label: "Physical-model style", status: profilePhysical ? profile.structural_style.status : "STRONG_PATTERN", signals, evidenceIds: profile.structural_style && profile.structural_style.evidenceIds || [] };
    }
    if (inputCount >= 1 && outputCount >= 1) {
      return { type: "MODEL_DEPENDENCY", label: "Model dependency", status: "EXPLICIT", signals, evidenceIds: profile.structural_style && profile.structural_style.evidenceIds || [] };
    }
    if (methodCount >= 1 && resultCount >= 1 && referenceCount >= 2) {
      return { type: "RESEARCH_FLOW", label: "Research flow", status: "STRONG_PATTERN", signals, evidenceIds: profile.structural_style && profile.structural_style.evidenceIds || [] };
    }
    let partialMatches = 0;
    if (theoremCount >= 1 || equationCount >= 2) partialMatches++;
    if (equationCount >= 2 && resultCount >= 1) partialMatches++;
    if ((inputCount >= 1 || outputCount >= 1) && equationCount >= 1) partialMatches++;
    if (partialMatches >= 2) {
      return { type: "MIXED_STRUCTURE", label: "Mixed", status: "HUMAN_REVIEW", signals, evidenceIds: [] };
    }
    return { type: "GENERIC_NETWORK", label: "Generic network", status: "UNKNOWN", signals, evidenceIds: [] };
  }

  function nodeVisualPriority(node) {
    if (node.type === "document" || node.type === "model" || ["theorem", "lemma", "proposition", "corollary"].includes(node.type)) return 1;
    if (["equation", "proof", "method", "result", "validation", "input", "output", "observation"].includes(node.type)) return 2;
    if (node.type === "variable" && /WEAK|CANDIDATE/i.test(node.status || "")) return 4;
    if (["variable", "parameter", "dataset", "definition", "limitation", "conjecture", "hypothesis", "assumption"].includes(node.type)) return 3;
    return 4;
  }

  function selectResearchLayout(structure) {
    if (!structure) return "Network";
    if (structure.type === "MATHEMATICAL_STRUCTURE" || structure.type === "PHYSICAL_MODEL" || structure.type === "RESEARCH_FLOW") return "FLOW";
    if (structure.type === "MODEL_DEPENDENCY") return "DEPENDENCY";
    if (structure.type === "MIXED_STRUCTURE") return "CLUSTER";
    return "Network";
  }

  async function normalizePdfPages(input) {
    const pages = Array.isArray(input.pages) ? input.pages.map((page, index) => ({ page: page.page || index + 1, text: String(page.text || "") })) : [];
    const artifact = await normalizeTextArtifact({ ...input, text: pages.map((page) => page.text).join("\n"), pages, source: input.source || "PDF UPLOAD", provenance: input.provenance || { method: "PARSER", filename: input.name || null, pageCount: pages.length } });
    // Geometry from the PDF parser, needed by Tier 2 matrix reconstruction.
    // Carried on the artifact so the graph builder can reach it later.
    if (Array.isArray(input.layoutTokens) && input.layoutTokens.length) artifact.layoutTokens = input.layoutTokens;
    return artifact;
  }

  function sectionNodeType(title) {
    const value = String(title || "").toLowerCase();
    if (/validation/.test(value)) return "validation";
    if (/method|pipeline|analysis/.test(value)) return "method";
    if (/result/.test(value)) return "result";
    if (/limitation/.test(value)) return "limitation";
    if (/data/.test(value)) return "dataset";
    if (/observation/.test(value)) return "observation";
    return "unknown";
  }

  function summarizeArtifact(artifact) {
    // sourceMetadata travels with the summary. A reader that has the fields but
    // not where they came from is exactly the reader that printed Unavailable.
    return { id: artifact.id, hash: artifact.hash, type: artifact.type, title: artifact.title, authors: artifact.authors || null, year: artifact.year || null, doi: artifact.doi || null, arxivId: artifact.arxivId || null, url: artifact.url || null, source: artifact.source || null, sourceMetadata: artifact.sourceMetadata || null, importedAt: artifact.importedAt };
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
    const profileComparisons = [];
    for (let i = 0; i < graphs.length; i += 1) for (let j = i + 1; j < graphs.length; j += 1) {
      const left = graphs[i].profile || {}, right = graphs[j].profile || {};
      const leftObject = left.research_object && left.research_object.value, rightObject = right.research_object && right.research_object.value;
      const leftAngle = left.research_angle && left.research_angle.value, rightAngle = right.research_angle && right.research_angle.value;
      const leftMethods = String(left.methodology && left.methodology.value || "").split(/\s*\/\s*/).filter((value) => value && value !== "UNKNOWN");
      const rightMethods = new Set(String(right.methodology && right.methodology.value || "").split(/\s*\/\s*/).filter((value) => value && value !== "UNKNOWN"));
      profileComparisons.push({
        leftArtifact: graphs[i].artifact.id, rightArtifact: graphs[j].artifact.id,
        commonObject: leftObject && leftObject !== "UNKNOWN" && leftObject === rightObject ? leftObject : null,
        differentAngles: leftAngle && rightAngle && leftAngle !== "UNKNOWN" && rightAngle !== "UNKNOWN" && leftAngle !== rightAngle ? { left: leftAngle, right: rightAngle } : null,
        sharedMethodologies: leftMethods.filter((value) => rightMethods.has(value)), scientificEquivalenceAsserted: false
      });
    }
    return { schema_version: "pcs-research-comparison-v1", artifacts: graphs.map((graph) => graph.artifact), pairs, shared, differences, profileComparisons, method: "EXACT STRING MATCH + EVIDENCE-BACKED PROFILE FIELDS", humanValidationRequired: true, scientificEquivalenceAsserted: false };
  }

  function createExport(graph, comparison) {
    return { schema_version: EXPORT_SCHEMA, artifact: graph.artifact, graph, mathematicalRepresentation: graph.mathematicalRepresentation || null, phenomena: graph.phenomena || [], behaviors: graph.behaviors || [], rendererCapabilities: graph.rendererCapabilities || null, comparison: comparison || null, evidence: graph.evidence, validation: { status: "NOT_SCIENTIFICALLY_VALIDATED", externalAiCalls: 0 } };
  }

  function exportMarkdown(graph, comparison) {
    const artifact = graph.artifact;
    const byType = (type) => graph.nodes.filter((node) => node.type === type).map((node) => `- ${node.label}`).join("\n") || "- Unavailable";
    const evidence = graph.evidence.slice(0, 60).map((item) => `- [${item.detectionMethod}] ${item.originalText || "(no text recorded)"}${item.page ? ` (page ${item.page})` : ""}`).join("\n") || "- Unavailable";
    return `# PCS RESEARCH CONTEXT\n\n## Artifact\n\n- Title: ${artifact.title || "Unavailable"}\n- Type: ${artifact.type}\n- Source: ${artifact.source || artifact.url || "Unavailable"}\n- Authors: ${Array.isArray(artifact.authors) ? artifact.authors.join(", ") : artifact.authors || "Unavailable"}\n- Year: ${artifact.year || "Unavailable"}\n- DOI: ${artifact.doi || "Unavailable"}\n- arXiv: ${artifact.arxivId || "Unavailable"}\n\n## Detected Variables\n\n${byType("variable")}\n\n## Equation Candidates\n\n${byType("equation")}\n\n## Explicit Relations\n\n${graph.edges.map((edge) => `- ${edge.type}: ${edge.source} → ${edge.target}`).join("\n") || "- Unavailable"}\n\n## Evidence\n\n${evidence}\n\n## Comparison\n\n${comparison ? `- Exact matches: ${comparison.shared.length}\n- Human validation required: YES` : "- Not performed"}\n\n## Validation Status\n\nNOT SCIENTIFICALLY VALIDATED. Deterministic extraction only; external AI calls: 0.\n`;
  }


  // One field of the artifact table, with its provenance attached. A value the
  // person typed, a value the document states and a value nobody has are three
  // different claims, and a signed report may not flatten them into one word.
  const PROVENANCE_PHRASE = Object.freeze({
    SOURCE_TEXT: "read from the document",
    PDF_EMBEDDED_METADATA: "from the PDF's own metadata",
    EXTERNAL_METADATA: "from an external record",
    USER_SUPPLIED: "supplied with the upload",
    FILENAME_FALLBACK: "the filename — the document states no title",
    UNKNOWN: "provenance unrecorded",
  });
  function metadataLine(record, fallback) {
    if (!record) return fallback == null || fallback === "" ? "Not stated" : String(fallback);
    const value = Array.isArray(record.value) ? record.value.join(" / ") : record.value;
    if (record.status === METADATA_STATUS.PRESENT) {
      const corroborated = record.corroboratedBy ? `, agreeing with ${PROVENANCE_PHRASE[record.corroboratedBy] || record.corroboratedBy}` : "";
      return `${value} — ${PROVENANCE_PHRASE[record.provenance] || record.provenance}${corroborated}`;
    }
    if (record.status === METADATA_STATUS.CONFLICTING) {
      const candidates = (record.candidates || []).map((c) => (typeof c === "string" ? c : `${c.value} (${PROVENANCE_PHRASE[c.provenance] || c.provenance})`));
      return `THE SOURCE GIVES TWO — ${candidates.join(" and ")} — and this report does not choose between them`;
    }
    if (record.status === METADATA_STATUS.EXTRACTION_UNCERTAIN) {
      return record.value ? `${value} — read, but not confidently enough to assert` : "Present in the document but not read reliably";
    }
    return "Not stated in the document";
  }

  // An equation candidate is whatever the parser cut out, and some cuts are
  // stumps: "F =", "= 1". Printing a stump beside a real equation in a signed
  // report invites the reader to trust both. They are kept, and kept apart.
  function partitionEquationCandidates(labels) {
    const whole = [], fragments = [];
    for (const label of labels) {
      const text = String(label).trim();
      const [left, ...rest] = text.split(/=(?!=)/);
      const complete = rest.length > 0 && left.trim().length > 0 && rest.join("=").trim().length > 0;
      (complete && text.length > 3 ? whole : fragments).push(text);
    }
    return { whole, fragments };
  }

  // The relation list is node id to node id. Printed in full it was four and a
  // half pages of "contains: document-brtcqb -> unknown-dca2jk" in an
  // eighteen-page report — true, and unreadable. The report states how many of
  // each kind there are; whoever needs the pairs takes the JSON export.
  function summariseRelations(edges) {
    const byType = new Map();
    for (const edge of edges) byType.set(edge.type, (byType.get(edge.type) || 0) + 1);
    return [...byType.entries()].sort((a, b) => b[1] - a[1]).map(([type, n]) => `${type} × ${n}`);
  }

  // What the five attribution classes mean to someone holding the paper, in
  // the two groups that matter to them: the ones they could act on, and the
  // ones that are not theirs to act on.
  const AUTHOR_ACTIONABLE = Object.freeze(["SOURCE_CONTRADICTION", "SOURCE_INCOMPLETE"]);

  function boundarySections(analysis) {
    const figures = (analysis && analysis.figures) || [];
    const drawn = figures.filter((f) => !/NOT BUILDABLE/.test(f.title));
    const refused = figures.filter((f) => /NOT BUILDABLE/.test(f.title));
    const byClass = (names) => refused.filter((f) => names.some((n) => f.title.includes(n) || (f.attribution && names.includes(f.attribution))));
    return {
      derived: drawn,
      undetermined: byClass(AUTHOR_ACTIONABLE),
      unrepresented: refused.filter((f) => /DICTIONARY_LIMIT|REPRESENTATION_NOT|NOT_IMPLEMENTED/.test(`${f.title} ${f.detail || ""}`)),
    };
  }

  /**
   * A portable research report of one analysis.
   *
   * Written for someone who has the PDF and not the Observatory: a reader who
   * should be able to say what the paper is, what was read out of it, and what
   * the reading would not claim — without running anything. The parser dump
   * that used to open the report is still here, at the back, where it serves
   * the reader who wants to audit rather than the reader who wants to know.
   */
  function exportPdfDocument(graph, comparison, signedOn, analysis, sourceText) {
    const artifact = graph.artifact;
    const date = typeof signedOn === "string" ? signedOn : new Date(signedOn || Date.now()).toISOString().slice(0, 10);
    const meta = artifact.sourceMetadata || null;
    const rows = (pairs) => pairs.filter(([, v]) => v != null && v !== "").map(([k, v]) => `<tr><th>${escapeHtml(k)}</th><td>${escapeHtml(String(v))}</td></tr>`).join("");
    // An empty detector result is "the reader found none", never "unavailable":
    // the same two-jobs word that hid the DOI for a day.
    const list = (items) => (items.length ? `<ul>${items.map((t) => `<li>${escapeHtml(t)}</li>`).join("")}</ul>` : `<p class="none">None detected by the reader</p>`);
    const labels = (type) => graph.nodes.filter((node) => node.type === type).map((node) => node.label);
    const equations = partitionEquationCandidates(labels("equation"));
    const evidence = list(graph.evidence.slice(0, 60).map((item) => `[${item.detectionMethod}] ${item.originalText || "(no text recorded)"}${item.page ? ` (page ${item.page})` : ""}`));

    const figureBlock = (f) => `<div class="fig"><h3>${escapeHtml(f.title)}</h3><p>${escapeHtml(f.detail || "")}</p>${f.excerpt ? `<blockquote>${escapeHtml(f.excerpt)}</blockquote>` : ""}${f.image ? `<figure><img src="${f.image}" alt=""><figcaption>PCS REPRESENTATION — not a source figure</figcaption></figure>` : ""}</div>`;
    const bounds = boundarySections(analysis);
    const drawn = bounds.derived;
    const refused = ((analysis && analysis.figures) || []).filter((f) => /NOT BUILDABLE/.test(f.title));

    const identity = rows([
      ["Title", metadataLine(meta && meta.title, artifact.title)],
      ["Authors", metadataLine(meta && meta.authors, artifact.authors)],
      ["Year", metadataLine(meta && meta.year, artifact.year)],
      ["Version", meta && meta.version ? metadataLine(meta.version, null) : null],
      ["DOI", metadataLine(meta && meta.doi, artifact.doi)],
      ["arXiv", artifact.arxivId || null],
      ["ORCID", meta && meta.orcid ? metadataLine(meta.orcid, null) : null],
      ["Source", artifact.source || null],
    ]);
    const secondary = rows([
      ["Contact", meta && meta.email && meta.email.value],
      ["Other identifiers", meta && meta.relatedIdentifiers && meta.relatedIdentifiers.length ? meta.relatedIdentifiers.map((r) => `${r.value} (${r.relation.toLowerCase().replace(/_/g, " ")})`).join(", ") : null],
      ["Analysed", date],
    ]);

    return `<!doctype html><html><head><meta charset="utf-8"><title>PCS ANALYSIS — ${escapeHtml(artifact.title || "Untitled")}</title><style>
@page { margin: 18mm 16mm 22mm; }
body { font: 11pt/1.55 "Helvetica Neue", Arial, "PingFang TC", "Noto Sans CJK TC", sans-serif; color: #111; margin: 0; }
h1 { font-size: 16pt; letter-spacing: .04em; margin: 0 0 1mm; }
h2 { font-size: 11pt; letter-spacing: .12em; text-transform: uppercase; margin: 8mm 0 2mm; border-bottom: .4pt solid #999; padding-bottom: 1mm; }
h3 { font-size: 10pt; margin: 0 0 1mm; }
.lead { color: #444; font-size: 9.5pt; margin: 0 0 4mm; }
table { border-collapse: collapse; width: 100%; }
th { text-align: left; width: 22%; font-weight: 600; vertical-align: top; padding: .8mm 3mm .8mm 0; }
td { padding: .8mm 0; vertical-align: top; }
ul { margin: 0; padding-left: 5mm; } li { margin: .6mm 0; }
.none { color: #666; margin: 0; }
.counts { font-family: ui-monospace, Menlo, monospace; font-size: 9.5pt; margin: 0 0 1.5mm; }
.alarm { font-family: ui-monospace, Menlo, monospace; font-size: 9.5pt; border: .8pt solid #111; padding: 2mm; }
.fig { break-inside: avoid; page-break-inside: avoid; margin: 0 0 3mm; padding-left: 3mm; border-left: 1.2pt solid #ccc; }
.fig p { margin: 0; font-size: 9.5pt; }
.fig blockquote { margin: 1mm 0 0; font-size: 9pt; color: #444; font-style: italic; }
.fig figure { margin: 2mm 0 0; }
.fig img { width: 52mm; height: auto; border: .4pt solid #ddd; display: block; }
.fig figcaption { font-size: 8pt; letter-spacing: .06em; color: #666; margin-top: 1mm; }
.appendix { color: #444; font-size: 9.5pt; margin: 8mm 0 0; }
.status { margin-top: 6mm; padding: 3mm; border: .4pt solid #111; font-size: 10pt; }
.sign { margin-top: 8mm; padding-top: 3mm; border-top: .8pt solid #111; font-size: 9.5pt; letter-spacing: .08em; break-inside: avoid; page-break-inside: avoid; }
.sign b { letter-spacing: .14em; }
.tail { break-inside: avoid; page-break-inside: avoid; }
/* A watermark, not a label. It sits behind the text on every printed page,
   faint enough to read through and dark enough to survive a photocopy, and
   it carries both marks: the studio that made the reading and the address
   the reading can be checked against. The browser's own print footer is the
   browser's; this is the document's. */
.mark { position: fixed; inset: 0; z-index: 0; pointer-events: none;
  overflow: hidden; display: flex; align-items: center; justify-content: center; }
.mark .rot { transform: rotate(-30deg); text-align: center; white-space: nowrap; }
.mark .top { font-size: 21pt; letter-spacing: .20em; font-weight: 700;
  color: rgba(17, 17, 17, .06); }
.mark .sub { margin-top: 3mm; font-size: 8.5pt; letter-spacing: .20em;
  font-weight: 400; color: rgba(17, 17, 17, .055); }
body > :not(.mark) { position: relative; z-index: 1; }
@media print { .mark span, .mark .sub { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
</style></head><body>
<div class="mark" aria-hidden="true"><div class="rot"><div class="top">URANUS A STUDIO</div><div class="sub">planetarycommonstate.org/PCS_OBSERVATORY</div></div></div>
<h1>PCS ANALYSIS</h1>
<p class="lead">A portable report of one analysis. Everything below was read from the source named here; nothing was supplied by a language model, and no external service was called.</p>

<h2>1 · Paper identity</h2><table>${identity}</table>
${secondary ? `<h2>Secondary metadata</h2><table>${secondary}</table>` : ""}

<h2>2 · Source structure</h2>
<h3>Sections</h3>${list((artifact.sections || []).map((section) => section.title).filter(Boolean))}
<h3>Variables</h3>${list(labels("variable"))}
<h3>Equations</h3>${list(equations.whole)}
${equations.fragments.length ? `<h3>Fragments the parser could not close</h3><p class="none">One side missing. Kept because they were found, listed apart because they are not equations, and never reconstructed.</p>${list(equations.fragments)}` : ""}
<h3>References</h3>${list((artifact.references || []).map((r) => r.text || r.originalText || r.value).filter(Boolean))}

<h2>3 · What PCS read as geometry</h2>
${analysis ? `<p class="counts">${escapeHtml(analysis.counts)}</p>${analysis.share ? `<p class="counts">${escapeHtml(analysis.share)}</p>` : ""}${analysis.conservation ? `<p class="alarm">${escapeHtml(analysis.conservation)}</p>` : ""}${analysis.unavailable ? `<p class="none">The figures were read; this page could not render them into the report.</p>` : ""}` : `<p class="none">This artifact was not read for geometric primitives.</p>`}
${refused.length ? `<h3>Stated, and not buildable</h3>${refused.map(figureBlock).join("")}` : ""}

<h2>4 · Representations</h2>
${drawn.length
  ? `<p class="none">Each picture below is PCS's own representation of what the sentence states. It is not a figure taken from the paper.</p>${drawn.map(figureBlock).join("")}`
  : `<p class="none">${analysis && analysis.unavailable ? "The figures were read; this page could not render them into the report." : "Nothing in this source was buildable as a geometric primitive."}</p>`}

<h2>5 · Boundaries</h2>
<h3>What the source states</h3>${list(drawn.map((f) => f.title))}
<h3>What PCS could not determine</h3>${list(bounds.undetermined.map((f) => f.title))}
<h3>What remains unrepresented by this dictionary</h3>${list(bounds.unrepresented.map((f) => f.title))}
<h3>Comparison</h3>${comparison ? `<p>Exact matches: ${comparison.shared.length} · Human validation required: YES</p>` : `<p class="none">Not performed</p>`}

<p class="appendix">Appendix — analysis audit. The reader's own record, kept for anyone who wants to check the reading rather than read it.</p>
<h2>Appendix · Evidence</h2>${evidence}
<h2>Appendix · Explicit relations</h2><p class="none">Counted by kind; the pairs themselves are node identifiers and are in the JSON export.</p>${list(summariseRelations(graph.edges))}
<div class="tail">
<p class="status">NOT SCIENTIFICALLY VALIDATED. Deterministic extraction only; external AI calls: 0.</p>
<p class="sign"><b>URANUS A STUDIO</b> · planetarycommonstate.org/PCS_OBSERVATORY<br>${escapeHtml(date)}</p>
</div>
</body></html>`;
  }

  function copyPrompt(graph, comparison) {
    return `Analyze the following PCS Research Context.\n\nDistinguish source facts from your interpretation.\nDo not assume that similar terminology means scientific equivalence.\nWhen making a claim, refer to the supplied page, section, equation, or evidence reference where available.\nDo not claim that PCS models are validated unless explicit supporting evidence is present.\n\n${exportMarkdown(graph, comparison)}`;
  }

  return { GRAPH_SCHEMA, EXPORT_SCHEMA, PHENOMENON_SCHEMA, MATHEMATICAL_SCHEMA, MATHEMATICAL_RENDERER_CAPABILITIES, MATHEMATICAL_RENDERER_REASONS, mathematicalRendererReason, DETECTOR_VERSION, MAX_GRAPH_NODES, escapeHtml, slug, sha256, googleSearchUrl, classifyReference, REMOTE_LIMITS, planRemoteSource, classifyRemoteContent, markdownTitle, selectRecordFile, filenameFromUrl, detectSections, detectEquations, detectVariables, detectUnits, detectReferences, detectStructuralBlocks, buildResearchProfile, buildMathematicalRepresentationProfile, mathematicalRendererCapability, extractPhenomenonSegments, buildPhenomenonProfiles, selectPhenomenonRenderer, isEarthMappingEligible, determineAnalysisState, reconcileAnalysisState, analysisStateLabel, graphPanelState, enrichArtifact, parseCsv, extractJsonModel, normalizeTextArtifact, normalizePdfPages, normalizeModelArtifact, buildResearchGraph, compareGraphs, buildSourceMetadata, METADATA_STATUS, METADATA_PROVENANCE, createExport, exportMarkdown, exportPdfDocument, partitionEquationCandidates, copyPrompt, classifyResearchStructure, nodeVisualPriority, selectResearchLayout };
});
