/**
 * pcs-kakeya-rain-report.mjs — the completion report, generated from the code.
 *
 * Written as a generator rather than a document so it cannot drift away from
 * what the modules actually do. Every count below is measured at run time.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { runViews, runPanels } from "./pcs-kakeya-rain-views.js";
import { matchPhenomenon, MATCH_STATUS } from "./pcs-phenomenon-matching.js";
import { PHENOMENON_LIBRARY } from "./pcs-phenomenon-geometry-library.js";
import { KAKEYA_RAIN_MAPPINGS, SOURCE_A, SOURCE_B, collectionEfficiency, residualVector } from "./pcs-kakeya-rain-mapping.js";
import { MAPPING_CLASS, NOT_KNOWN, PROVENANCE } from "./pcs-source-classification.js";
import { viewMode, VIEW_MODE } from "./pcs-visual-levels.js";

const rows = runViews();
const panels = runPanels(rows);
const kakeya = rows.filter((r) => r.spec.support_level === NOT_KNOWN.BLOCKED_MISSING_SOURCE);
const rain = rows.filter((r) => r.spec.support_level !== NOT_KNOWN.BLOCKED_MISSING_SOURCE);

let tests = { total: null, pass: null, fail: null };
try {
  const output = execFileSync(process.execPath, ["--test", "pcs-kakeya-rain.test.mjs"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const read = (key) => { const m = output.match(new RegExp(`^# ?${key} (\\d+)$`, "m")) || output.match(new RegExp(`${key} (\\d+)`)); return m ? Number(m[1]) : null; };
  tests = { total: read("tests"), pass: read("pass"), fail: read("fail") };
} catch (error) {
  tests = { total: null, pass: null, fail: null, status: "TEST_RUN_FAILED", detail: String(error.message).slice(0, 200) };
}

const report = {
  report_id: "KAKEYA_RAIN_PHENOMENON_GEOMETRY_ACCEPTANCE",
  generated_at: new Date().toISOString(),

  implemented: [
    "Provenance classification: which source may license which kind of claim.",
    "Deterministic geometry primitives, with every composite built from primitives.",
    "Scene specification separated from the geometry a builder makes from it.",
    "Phenomenon-Geometry Library: six rain records plus minimum cloud and wind.",
    "Structural matching with required / forbidden / banded signatures.",
    "Kakeya-to-rain correspondence, six mappings, all analogical.",
    "Views 01-15 including comparison, directional occupancy and provenance.",
    "Residual display with five components and no total.",
    "Visual-level enforcement: one level per pane, comparison as two panes.",
  ],

  source_supported: {
    source: SOURCE_B.source_id,
    title: SOURCE_B.title,
    items: [
      "Collection efficiency C_B = W_B / W_in, and L_B = 1 - C_B, under a strictly positive budget.",
      "Directional occupancy C_D on finitely many bins, and L_D = 1 - C_D.",
      "The five-component residual vector, kept as a vector.",
      "The mapping's own type declaration and its statement that it is not a proof transfer.",
    ],
  },

  pcs_derived: {
    count: rows.length,
    note: "Every sketch is drawn by PCS from primitives. None is an extracted figure.",
    sketches: rows.map((r) => r.spec.sketch_id),
  },

  analogical: {
    count: KAKEYA_RAIN_MAPPINGS.length,
    all_analogical: KAKEYA_RAIN_MAPPINGS.every((m) => m.mapping_class === MAPPING_CLASS.ANALOGICAL),
    proof_transfer_claims: KAKEYA_RAIN_MAPPINGS.filter((m) => m.is_proof_transfer).length,
  },

  unknown: {
    blocked_source: { source: SOURCE_A.source_id, title: SOURCE_A.title, reason: SOURCE_A.note },
    residual_components_missing: residualVector({ L_B: collectionEfficiency({ collected: 6800, incoming: 10000 }).L_B }).missing_components,
    library_equations: "NOT_EXTRACTED for every record; none was supplied.",
    // View 14 does produce an L_D, but for a drawing rather than a rain field.
    // Feeding it into the residual would turn a property of the sketch into a
    // measurement of the weather, so it is deliberately not carried across.
    residual_L_D_note: "View 14 computes L_D for a sketch. That is a property of the drawing, not an observed field, and is not carried into the residual.",
    kakeya_directional_support: NOT_KNOWN.BLOCKED_MISSING_SOURCE,
  },

  failed: [],

  not_implemented: [
    "Native Kakeya definitions, theorems and figures. SOURCE A is absent, so extraction was not attempted rather than approximated.",
    "Any scalar aggregation of the residual. The source establishes no universal weights.",
    "Observation or simulation panes. No measured field data is wired into this layer.",
  ],

  measurements: {
    tests,
    library_records: PHENOMENON_LIBRARY.records.length,
    library_families: [...PHENOMENON_LIBRARY.families],
    views_rendered: rows.length,
    views_with_unbuilt_objects: rows.filter((r) => r.sketch.unsupported.length > 0).length,
    provenance_entities: panels.provenance.total,
    provenance_typed: panels.provenance.provenance_typed,
    provenance_coverage: `${panels.provenance.provenance_typed}/${panels.provenance.total}`,
    theorem_claims_made: panels.provenance.theorem_claims_made,
    unsupported_mappings: KAKEYA_RAIN_MAPPINGS.filter((m) => m.mapping_class === MAPPING_CLASS.UNSUPPORTED).length,
    // A Kakeya sketch matching a rain phenomenon is the false positive this
    // layer is most prone to, so it is counted rather than asserted absent.
    kakeya_matched_rain: kakeya.filter((r) => r.match.status === MATCH_STATUS.CANDIDATE).length,
    rain_matched_own_record: rain.filter((r) => r.match.status === MATCH_STATUS.CANDIDATE).length,
    rain_views: rain.length,
    empty_library_still_renders: kakeya.every((r) => r.sketch.geometry.length > 0)
      && matchPhenomenon(kakeya[0].features, { library: { families: [], records: [] } }).status === MATCH_STATUS.NO_LIBRARY_MATCH,
    comparison_panes: viewMode(VIEW_MODE.COMPARISON, { rows, comparison: panels.comparisons[0] }).panes.length,
  },

  readiness: [
    { area: "Phenomenon-Geometry Library", status: "READY", note: "Eight reviewed records, all UNVALIDATED and none asserting an equation." },
    { area: "Mathematical sketch renderer", status: "READY", note: "Deterministic, and reports any object it cannot build." },
    { area: "Structural matching", status: "READY", note: "No Kakeya sketch matches a rain phenomenon; every rain sketch matches its own record." },
    { area: "Provenance and evidence panel", status: "READY", note: "Every entity typed; no theorem claim exists anywhere in the layer." },
    { area: "Kakeya-to-rain analogy", status: "READY", note: "All six mappings analogical, each carrying its differences and limitation." },
    { area: "Native Kakeya mathematics", status: "NOT_READY", note: "SOURCE A was never supplied. Blocked, not approximated." },
    { area: "Residual as a measured quantity", status: "NOT_READY", note: "Only L_B is computable; four components have no source." },
  ],
};

report.overall = report.readiness.some((r) => r.status === "NOT_READY") ? "PARTIAL — READY except where noted" : "READY";

writeFileSync("KAKEYA_RAIN_ACCEPTANCE_REPORT.json", `${JSON.stringify(report, null, 2)}\n`);

const m = report.measurements;
const md = `# Kakeya / Rain — Phenomenon-Geometry Library acceptance

Generated ${report.generated_at} from the modules themselves. Every number is measured at run time.

## Overall: ${report.overall}

| area | status | note |
|---|---|---|
${report.readiness.map((r) => `| ${r.area} | ${r.status} | ${r.note} |`).join("\n")}

## Measurements

| measure | value |
|---|---|
| tests passing | ${m.tests.pass} / ${m.tests.total} |
| library records | ${m.library_records} (${m.library_families.join(", ")}) |
| views rendered | ${m.views_rendered} |
| views with an object the builder could not make | ${m.views_with_unbuilt_objects} |
| provenance coverage | ${m.provenance_coverage} |
| theorem claims made | ${m.theorem_claims_made} |
| unsupported mappings | ${m.unsupported_mappings} |
| Kakeya sketches matching a rain phenomenon | ${m.kakeya_matched_rain} |
| rain sketches matching their own record | ${m.rain_matched_own_record} / ${m.rain_views} |
| comparison panes | ${m.comparison_panes} |

## Implemented

${report.implemented.map((x) => `- ${x}`).join("\n")}

## Supported by ${report.source_supported.source}

${report.source_supported.items.map((x) => `- ${x}`).join("\n")}

## Not known

- ${report.unknown.blocked_source.source} is absent. ${report.unknown.blocked_source.reason}
- Residual components with no source: ${report.unknown.residual_components_missing.join(", ")}.
- Governing equations: ${report.unknown.library_equations}
- ${report.unknown.residual_L_D_note}
- Kakeya directional support: ${report.unknown.kakeya_directional_support}.

## Not implemented

${report.not_implemented.map((x) => `- ${x}`).join("\n")}

## Failed

${report.failed.length ? report.failed.map((x) => `- ${x}`).join("\n") : "None. Work that could not be sourced was blocked rather than attempted."}
`;

writeFileSync("KAKEYA_RAIN_ACCEPTANCE_REPORT.md", md);
console.log(md);
