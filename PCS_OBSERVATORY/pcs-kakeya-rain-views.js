import { sceneSpec, buildSketch, extractFeatures } from "./pcs-mathematical-sketch.js";
import { matchPhenomenon } from "./pcs-phenomenon-matching.js";
import { PROVENANCE, NOT_KNOWN } from "./pcs-source-classification.js";
import { directionCoverage, structuralComparison, provenancePanel, residualPanel } from "./pcs-kakeya-rain-panels.js";
import { residualVector, collectionEfficiency } from "./pcs-kakeya-rain-mapping.js";
const K = (id, objects, parameters = {}) => sceneSpec({
  sketchId: id, space: "R2", objects, parameters,
  provenanceType: PROVENANCE.PCS_DERIVED_SKETCH,
  supportLevel: NOT_KNOWN.BLOCKED_MISSING_SOURCE,
  limitation: "Geometry drawn from primitives and supplied reference images. SOURCE A absent: no theorem or definition provenance.",
});
const R = (id, objects, parameters = {}) => sceneSpec({
  sketchId: id, space: "R2", objects, parameters,
  provenanceType: PROVENANCE.PCS_DERIVED_SKETCH, supportLevel: "PHYSICAL_MODEL_REFERENCE",
  limitation: "Structure only. No rate, size or duration is asserted.",
});
export const VIEWS = [
  K("01-unit-segment", ["COORDINATE_SYSTEM", "UNIT_SEGMENT"]),
  K("02-direction-family", ["COORDINATE_SYSTEM", "DIRECTION_FAMILY"], { direction_count: 12 }),
  K("03-containing-region", ["COORDINATE_SYSTEM", "DIRECTION_FAMILY", "CONTAINING_REGION"], { direction_count: 12 }),
  K("04-tubes", ["COORDINATE_SYSTEM", "TUBES"], { direction_count: 10, thickness: 0.05 }),
  K("05-tube-overlap", ["COORDINATE_SYSTEM", "TUBES", "OVERLAP"], { direction_count: 10, thickness: 0.05 }),
  R("06-drizzle", ["TRAJECTORIES", "GROUND_BOUNDARY"], { trajectory_count: 18, direction_spread: 0.25, mean_tilt: 0.35, seed: 11 }),
  R("07-stratiform", ["CONTAINING_REGION", "TRAJECTORIES", "GROUND_BOUNDARY"], { trajectory_count: 70, direction_spread: 0.12, width: 1, seed: 22 }),
  R("08-convective-shower", ["CONTAINING_REGION", "TRAJECTORIES", "GROUND_BOUNDARY"], { trajectory_count: 60, direction_spread: 0.1, width: 0.25, seed: 33 }),
  R("09-afternoon-thunderstorm", ["CLOUD_REGION", "UPDRAFT", "DOWNDRAFT", "TRAJECTORIES", "OUTFLOW", "GROUND_BOUNDARY"], { trajectory_count: 40, direction_spread: 0.2, width: 0.3, time_dependent: true, seed: 44 }),
  R("10-typhoon-rain", ["RAIN_BANDS", "VECTOR_FIELD_STREAMLINES", "TRAJECTORIES"], { rotational: true, streamline_count: 8, band_count: 4, trajectory_count: 90, direction_spread: 0.9, time_dependent: true, seed: 55 }),
  R("11-extreme-heavy-rain", ["TRAJECTORIES", "RECEIVING_REGION", "GROUND_BOUNDARY"], { trajectory_count: 140, direction_spread: 0.15, width: 1, seed: 66 }),
  R("13-receiving-basin", ["TRAJECTORIES", "RECEIVING_REGION", "GROUND_BOUNDARY"], { trajectory_count: 60, direction_spread: 0.3, basin_half_width: 0.35, seed: 77 }),
];
export function runViews() {
  return VIEWS.map((spec) => {
    const sketch = buildSketch(spec);
    const features = extractFeatures(sketch);
    return { spec, sketch, features, match: matchPhenomenon(features) };
  });
}

/**
 * The three views that report on the sketches rather than adding geometry,
 * plus the residual display. They are derived from the rendered views, so they
 * cannot disagree with what was drawn.
 */
export function runPanels(rows = runViews()) {
  const by = Object.fromEntries(rows.map((r) => [r.spec.sketch_id, r]));
  const budget = collectionEfficiency({ collected: 6800, incoming: 10000 });
  return Object.freeze({
    // View 14 is measured on the Kakeya direction family and on a rain field,
    // so the difference between a designed direction set and an observed one
    // is visible rather than argued.
    directional: Object.freeze([
      directionCoverage(by["02-direction-family"].sketch),
      directionCoverage(by["04-tubes"].sketch),
      directionCoverage(by["07-stratiform"].sketch),
      directionCoverage(by["10-typhoon-rain"].sketch),
    ]),
    comparisons: Object.freeze([
      structuralComparison(by["05-tube-overlap"], by["10-typhoon-rain"]),
      structuralComparison(by["03-containing-region"], by["13-receiving-basin"]),
    ]),
    provenance: provenancePanel({ rows }),
    residual: residualPanel(residualVector({ L_B: budget.L_B })),
  });
}
