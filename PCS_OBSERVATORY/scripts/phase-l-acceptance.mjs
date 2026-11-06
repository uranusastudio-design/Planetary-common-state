/**
 * scripts/phase-l-acceptance.mjs — the Phase L end-to-end run, on a real PDF.
 *
 * This drives the same seams the browser upload path drives: the PDF is parsed
 * with the same pdf.js call and the same token geometry that
 * research-workspace-runtime.js uses, then handed to the same bridge, the same
 * figure builder and the same independent validator. A short fixture cannot
 * establish Phase L, because every failure this phase exists to catch is a
 * document-scale one: page boundaries, section drift, and prose that happens
 * to align with an equals sign.
 *
 *   node scripts/phase-l-acceptance.mjs --pdf <path> [--pdfjs <dir>] [--out <dir>]
 *
 * pdf.js is not vendored into this repository, so its location is supplied
 * rather than assumed, and the run fails loudly if it is missing.
 */
import { execFileSync } from "node:child_process";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { extractStructures } from "../pcs-math-structure-bridge.js";
import { buildStructuralScientificFiguresV1 } from "../pcs-structural-scientific-figures.js";
import { validateFigureEvidence, auditClaims, evidenceCoverage, EVIDENCE_STATE } from "../pcs-figure-evidence-validator.js";

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
};

/** Mirrors parsePdfBytes in research-workspace-runtime.js, including the y flip. */
async function parsePdf(bytes, pdfjsDir) {
  const root = resolve(pdfjsDir, "node_modules/pdfjs-dist");
  // The legacy build plus the packaged fonts and cmaps. Without them Node
  // silently drops the text items pdf.js cannot map, which cost 1,683 of the
  // document's tokens and one whole figure on the first run. A Phase L run
  // that parses less of the document than the browser does is not the
  // end-to-end check it claims to be.
  const url = pathToFileURL(resolve(root, "legacy/build/pdf.mjs")).href;
  const pdfjsLib = await import(url);
  const pdf = await pdfjsLib.getDocument({
    data: bytes, isEvalSupported: false, disableWorker: true,
    standardFontDataUrl: `${pathToFileURL(resolve(root, "standard_fonts")).href}/`,
    cMapUrl: `${pathToFileURL(resolve(root, "cmaps")).href}/`, cMapPacked: true,
  }).promise;
  const pages = [];
  const layoutTokens = [];
  for (let number = 1; number <= pdf.numPages; number += 1) {
    const page = await pdf.getPage(number);
    const content = await page.getTextContent();
    pages.push({
      page: number,
      text: content.items.map((item) => `${item.str}${item.hasEOL ? "\n" : " "}`).join("").replace(/[ \t]+\n/g, "\n"),
    });
    content.items.forEach((item) => {
      const value = String(item.str || "").trim();
      if (!value) return;
      const t = item.transform || [];
      // pdf.js y grows upward; negated so rows sort top to bottom.
      layoutTokens.push({ text: value, x: Number(t[4]) || 0, y: -(Number(t[5]) || 0), width: Number(item.width) || 0, page: number });
    });
  }
  return { pages, pageCount: pdf.numPages, layoutTokens };
}

/** Builds the graph shape buildResearchGraph hands to the figure builder. */
function graphFrom(artifact, extraction) {
  const evidence = [];
  const seen = new Set();
  for (const record of extraction.structures) {
    const page = record.provenance?.page ?? record.token_region?.page ?? null;
    const id = `e-${record.entity}-${page}`;
    if (seen.has(id)) continue;
    seen.add(id);
    evidence.push({ id, page, section: record.provenance?.section || null, originalText: record.provenance?.source_text || record.provenance?.locator || "", status: record.support_status || null });
  }
  return {
    artifact: { id: artifact.id, title: artifact.title },
    evidence,
    nodes: [],
    mathStructures: extraction.structures,
    mathRelations: extraction.relations,
    mathEntities: extraction.entities,
    mathematicalRepresentation: {
      dimensionality: { value: "UNKNOWN", evidenceIds: [] },
      mathematical_objects: extraction.structures.length ? [{ value: "MATRIX", evidenceIds: evidence.map((e) => e.id) }] : [],
      spaces: [], coordinates: [], transformations: [], equations: [],
    },
    behaviors: [],
  };
}


/** The production modules. Fixtures may name a paper; these may not. */
const PRODUCTION_MODULES = [
  "pcs-math-relation-extraction.js", "pcs-matrix-layout-reconstruction.js",
  "pcs-math-structure-bridge.js", "pcs-math-structure-schema.js",
  "pcs-structural-scientific-figures.js", "pcs-structural-scientific-figures-view.js",
  "pcs-figure-evidence-validator.js",
];

/**
 * Counts production branches keyed on one particular document.
 *
 * Comments are stripped first: the modules explain themselves by naming the
 * paper that motivated a rule, and a comment cannot change behaviour. What is
 * counted is a literal that would make the code work on one paper only.
 */
function hardCodedPaperSpecificLogic(root) {
  const stripComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const markers = [
    /QuantumInvariants/i, /Quantum\s+Invariants/i, /The\s+Supercharge/i, /The\s+Observables/i,
    /["'`]Mat_?n\(A\)["'`]/, /["'`]γ["'`]/, /["'`]Q["'`]\s*[=:)\]]/,
    /\bpage\s*===?\s*\d+/,
  ];
  const hits = [];
  for (const file of PRODUCTION_MODULES) {
    let source;
    try { source = stripComments(readFileSync(resolve(root, file), "utf8")); } catch { continue; }
    for (const marker of markers) {
      const match = source.match(marker);
      if (match) hits.push({ file, match: match[0] });
    }
  }
  return hits;
}

/** Node prints its totals as "\u2139 pass N"; a missing count stays null, never zero. */
function summarise(output) {
  const read = (key) => {
    const m = output.match(new RegExp(`^[^\\n]*?${key} (\\d+)$`, "m"));
    return m ? Number(m[1]) : null;
  };
  return { total: read("tests"), pass: read("pass"), fail: read("fail"), ran: true };
}

/** Runs a test file and reports what actually happened, never what was hoped. */
function runTests(root, files) {
  try {
    const out = execFileSync(process.execPath, ["--test", ...files], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return summarise(out);
  } catch (error) {
    return summarise(`${error.stdout || ""}${error.stderr || ""}`);
  }
}

function markdown(report) {
  const axes = ["structure", "dimension", "entry", "relation", "provenance"];
  const dist = {};
  for (const axis of axes) {
    dist[axis] = {};
    for (const entry of report.entries) {
      const level = entry.confidence?.[axis] ?? "NONE";
      dist[axis][level] = (dist[axis][level] || 0) + 1;
    }
  }
  const levels = [...new Set(Object.values(dist).flatMap((d) => Object.keys(d)))].sort();

  return `# Phase L — End-to-End Scientific Reconstruction Acceptance

Document: **${report.document}** — ${report.pages} pages, ${report.tokens.toLocaleString()} positioned tokens.

Produced by \`scripts/phase-l-acceptance.mjs\` on the real PDF through the same
seams the browser upload path uses, then judged by an independent validator, so
the coverage figure is not the pipeline marking its own work.

## Totals

| | |
|---|---|
| Structures accepted | ${report.structures_accepted} |
| Reconstructed from layout | ${report.matrices_reconstructed} |
| Gated reconstructions | ${report.matrices_gated} |
| Relations | ${report.relations} |
| Entities | ${report.entities} |
| Figures | ${report.figures} |
| Evidence complete / partial / missing | ${report.evidence_complete} / ${report.evidence_partial} / ${report.evidence_missing} |
| Provenance coverage | ${report.provenance_coverage.coverage_percent}% |
| Claims raw / accepted / rejected | ${report.claims.raw} / ${report.claims.accepted} / ${report.claims.rejected} |
| EXPLICIT / DERIVED / INFERRED | ${report.claims.explicit} / ${report.claims.derived} / ${report.claims.inferred} |
| Claim totals reconcile | ${report.claims.reconciles} |

## Gates

| gate | value |
|---|---|
${Object.entries(report.gates).filter(([k]) => k !== "HARD_CODED_MATCHES").map(([k, v]) => `| ${k} | ${v} |`).join("\n")}

## Figures and their evidence

${report.entries.map((e) => `### ${e.entity} — ${e.structure_type}

- **State**: ${e.evidence_state} · page ${e.page ?? "—"} · ${e.section ?? "section not resolved"}
- **Method**: ${e.method ?? "—"} · support ${e.support_status ?? "—"} · conditions ${e.conditions}
${e.token_region ? `- **Token region**: page ${e.token_region.page}, x ${Math.round(e.token_region.x_min)}–${Math.round(e.token_region.x_max)}, ${e.token_region.token_count} tokens\n` : ""}- **Claims**:
${e.claims.map((c) => `  - \`${c.support}\` ${c.text} (p.${c.page})`).join("\n")}${e.failures.length ? `\n- **Unmet conditions**: ${e.failures.map((f) => f.id).join(", ")}` : ""}`).join("\n\n")}

## Confidence distribution

| Axis | ${levels.join(" | ")} |
|---|${levels.map(() => "---").join("|")}|
${axes.map((a) => `| ${a} | ${levels.map((l) => dist[a][l] || 0).join(" | ")} |`).join("\n")}
`;
}

export async function runPhaseL({ pdf, pdfjs, out = "." }) {
  if (!pdfjs) throw new Error("A pdfjs-dist directory is required; it is not vendored into this repository.");
  const bytes = new Uint8Array(readFileSync(pdf));
  const parsed = await parsePdf(bytes, pdfjs);
  const text = parsed.pages.map((p) => p.text).join("\n");
  const artifact = {
    id: basename(pdf, ".pdf").toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    title: basename(pdf), name: basename(pdf),
    text, pages: parsed.pages, layoutTokens: parsed.layoutTokens,
  };

  const extraction = extractStructures(artifact);
  const graph = graphFrom(artifact, extraction);
  const figures = buildStructuralScientificFiguresV1(graph);
  const payloads = figures.map((figure) => figure.payload).filter(Boolean);

  const validations = payloads.map((payload) => ({ payload, validation: validateFigureEvidence(payload) }));
  const coverage = evidenceCoverage(payloads);
  const claims = auditClaims(payloads);

  const root = resolve(new URL(".", import.meta.url).pathname, "..");
  const baseline = runTests(root, ["pcs-math-structure-extraction.test.mjs", "pcs-math-structure-e2e.test.mjs", "pcs-matrix-layout-reconstruction.test.mjs"]);
  const gates = runTests(root, ["pcs-figure-evidence-validator.test.mjs", "pcs-evidence-panel.test.mjs", "pcs-structural-scientific-figures.test.js", "phase-l-acceptance.test.mjs"]);
  const hardCoded = hardCodedPaperSpecificLogic(root);

  const report = {
    document: basename(pdf),
    pages: parsed.pageCount,
    tokens: parsed.layoutTokens.length,
    generated_at: new Date().toISOString(),
    structure_candidates: extraction.coverage?.matrices_reconstructed != null
      ? (extraction.coverage.matrices_reconstructed + extraction.coverage.matrices_gated)
      : extraction.structures.length,
    structures_accepted: extraction.structures.length,
    matrices_reconstructed: extraction.coverage?.matrices_reconstructed ?? 0,
    matrices_gated: extraction.coverage?.matrices_gated ?? 0,
    relations: extraction.relations.length,
    entities: extraction.entities.length,
    figures: figures.length,
    evidence_complete: validations.filter((v) => v.validation.evidence_state === EVIDENCE_STATE.COMPLETE).length,
    evidence_partial: validations.filter((v) => v.validation.evidence_state === EVIDENCE_STATE.PARTIAL).length,
    evidence_missing: validations.filter((v) => v.validation.evidence_state === EVIDENCE_STATE.MISSING).length,
    provenance_coverage: coverage,
    claims,
    gates: {
      ALL_TESTS_PASS: baseline.fail === 0 && gates.fail === 0,
      REGRESSION_BASELINE_PRESERVED: baseline.fail === 0 && baseline.pass >= 51,
      REGRESSION_BASELINE: `${baseline.pass}/${baseline.total}`,
      PHASE_L_GATE_TESTS: `${gates.pass}/${gates.total}`,
      REAL_DOCUMENT_RUN_PASS: parsed.pageCount > 1 && parsed.layoutTokens.length > 1000 && figures.length > 0,
      FIGURE_EVIDENCE_TRACEABLE: `${coverage.coverage_percent}%`,
      // A figure counted complete while a required condition is unmet.
      FALSE_COMPLETE_EVIDENCE: validations.filter((v) => v.validation.evidence_complete && v.validation.failures.length > 0).length,
      // A claim carrying no support that was nonetheless labelled EXPLICIT.
      UNSUPPORTED_EXPLICIT_CLAIMS: payloads.flatMap((p) => p.source_claims || [])
        .filter((c) => c.support === "EXPLICIT" && !c.source_text).length,
      HARD_CODED_PAPER_SPECIFIC_LOGIC: hardCoded.length,
      HARD_CODED_MATCHES: hardCoded,
      // A structure promoted with neither reconstructed cells nor a text rule.
      // A structure that reached the output with no reconstructed cells, no
      // named extraction rule and no recorded failure would be a promotion
      // resting on nothing.
      FALSE_POSITIVE_STRUCTURE_PROMOTIONS: extraction.structures
        .filter((r) => !r.entries?.cells && !r.provenance?.extraction_method && !r.failure_trace).length,
    },
    entries: validations.map(({ payload, validation }) => ({
      entity: payload.symbol ?? payload.entity ?? null,
      structure_type: payload.structure_type ?? null,
      page: payload.provenance?.page ?? payload.page ?? null,
      section: payload.provenance?.section ?? payload.section ?? null,
      method: payload.reconstruction_method ?? payload.method ?? null,
      support_status: payload.support_status ?? null,
      token_region: payload.token_region ?? null,
      confidence: payload.confidence ?? null,
      limitations: payload.limitations ?? [],
      evidence_state: validation.evidence_state,
      evidence_complete: validation.evidence_complete,
      conditions: `${validation.conditions_satisfied}/${validation.conditions_total}`,
      failures: validation.failures ?? [],
      claims: (payload.source_claims || []).map((c) => ({ text: c.claim ?? c.text ?? c.statement ?? null, support: c.support ?? null, page: c.page ?? null })),
    })),
  };

  writeFileSync(resolve(out, "PHASE_L_ACCEPTANCE_REPORT.json"), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(resolve(out, "PHASE_L_ACCEPTANCE_REPORT.md"), markdown(report));
  return { report, figures, payloads, validations, extraction, artifact, parsed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const pdfPath = arg("pdf");
  const pdfjsDir = arg("pdfjs", process.env.PCS_PDFJS_DIR);
  const outDir = arg("out", ".");
  if (!pdfPath) { console.error("--pdf <path> is required"); process.exit(2); }
  if (!pdfjsDir) { console.error("--pdfjs <dir containing pdfjs-dist> or PCS_PDFJS_DIR is required"); process.exit(2); }
  const { report } = await runPhaseL({ pdf: pdfPath, pdfjs: pdfjsDir, out: outDir });
  console.log(JSON.stringify({
    document: report.document, pages: report.pages, tokens: report.tokens,
    structures: report.structures_accepted, reconstructed: report.matrices_reconstructed,
    gated: report.matrices_gated, relations: report.relations, entities: report.entities,
    figures: report.figures,
    evidence: `${report.evidence_complete}/${report.evidence_partial}/${report.evidence_missing}`,
    coverage: report.provenance_coverage, claims: report.claims,
  }, null, 2));
}
