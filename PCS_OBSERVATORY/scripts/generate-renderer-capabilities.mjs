/**
 * Regenerates the renderer capability table in research-workspace.js from the
 * thing that actually draws.
 *
 * The table was hand-maintained, and a hand-maintained capability claim can be
 * wrong in both directions: it reported NOT_IMPLEMENTED for representations
 * the pipeline draws, and it would have reported AVAILABLE for one that had
 * stopped drawing. Neither is discoverable by reading it.
 *
 * It is generated rather than computed at load time because Core is a plain
 * script in the page and the pipeline is ESM; a build artifact plus a test
 * that regenerates and compares is honest, whereas a second hand-written copy
 * is the defect again. `--check` is that test's entry point.
 *
 *   node PCS_OBSERVATORY/scripts/generate-renderer-capabilities.mjs [--check]
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const TARGET = join(here, "../research-workspace.js");
const BEGIN = "  // <<< GENERATED renderer capabilities — do not edit by hand";
const END = "  // >>> END GENERATED renderer capabilities";

const { BINDING, UNBOUND_REASON } = await import(join(here, "../pcs-representation-binding.js"));
const { traceRepresentation, STAGE } = await import(join(here, "../pcs-figure-pipeline.js"));

/**
 * One row per term the binding table knows. AVAILABLE means the pipeline
 * actually produced a figure for it just now, not that someone believed it
 * would.
 */
export function computeCapabilities() {
  const capabilities = {};
  const reasons = {};
  for (const term of Object.keys(BINDING).sort()) {
    const trace = traceRepresentation(term);
    // A term another renderer draws is available, and it is the binding table
    // that says so — not a list of exceptions maintained here, which would be
    // the hand-written table coming back under a new name.
    const elsewhere = BINDING[term].reason === UNBOUND_REASON.DRAWN_BY_ANOTHER_RENDERER;
    capabilities[term] = trace.stage === STAGE.DRAWN || elsewhere ? "AVAILABLE" : "NOT_IMPLEMENTED";
    if (capabilities[term] !== "AVAILABLE") reasons[term] = trace.reason;
  }
  return { capabilities, reasons };
}

function render({ capabilities, reasons }) {
  const entries = (object) => Object.keys(object).sort()
    .map((key) => `    ${key}: ${JSON.stringify(object[key])},`).join("\n");
  return [
    BEGIN,
    "  // Source: pcs-representation-binding.js + pcs-figure-pipeline.js.",
    "  // AVAILABLE means the pipeline produced a figure when this was generated.",
    "  // Regenerate with scripts/generate-renderer-capabilities.mjs; a test compares.",
    "  const MATHEMATICAL_RENDERER_CAPABILITIES = Object.freeze({",
    entries(capabilities),
    "  });",
    "",
    "  // Why a representation is not implemented. A term absent from the binding",
    "  // table reads NOT_IN_BINDING_TABLE rather than sharing a word with one that",
    "  // was considered and has no scene.",
    "  const MATHEMATICAL_RENDERER_REASONS = Object.freeze({",
    entries(reasons),
    "  });",
    END,
  ].join("\n");
}

// Importing this module must not run it. The drift test imports
// `computeCapabilities`, and a module that regenerates a file and calls
// process.exit at import time takes the test process down with it — which is
// how the first run of that test reported one passing case out of nine.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const computed = computeCapabilities();
  const block = render(computed);
  const source = readFileSync(TARGET, "utf8");
  const start = source.indexOf(BEGIN);
  const stop = source.indexOf(END);

  if (start < 0 || stop < 0) {
    console.error(`markers not found in ${TARGET}; add the BEGIN/END pair around the table first`);
    process.exit(2);
  }

  const current = source.slice(start, stop + END.length);
  const check = process.argv.includes("--check");

  if (current === block) {
    console.log(`renderer capabilities are current (${Object.keys(computed.capabilities).length} terms, ` +
      `${Object.values(computed.capabilities).filter((v) => v === "AVAILABLE").length} available)`);
    process.exit(0);
  }

  if (check) {
    console.error("renderer capability table has drifted from what the pipeline draws.");
    console.error("Run: node PCS_OBSERVATORY/scripts/generate-renderer-capabilities.mjs");
    process.exit(1);
  }

  writeFileSync(TARGET, source.slice(0, start) + block + source.slice(stop + END.length));
  console.log(`regenerated: ${Object.keys(computed.capabilities).length} terms, ` +
    `${Object.values(computed.capabilities).filter((v) => v === "AVAILABLE").length} available`);

}
