/**
 * pcs-phenomenon-views.js — natural phenomena as line families.
 *
 * The Kakeya and rain views were built one phenomenon at a time, each with its
 * own scene. That does not scale, and worse, it hides the thing worth seeing:
 * most of these phenomena are the same few rules over the same primitives.
 *
 *   rain        many descending lines
 *   wind        many lines carrying a vector
 *   river       many lines that converge
 *   lightning   one line that branches
 *   wave        one line, periodically deformed
 *   cyclone     a rotating vector field about a centre
 *   cloud       a region held by a boundary
 *
 * Each view below names the rule it uses. Two phenomena drawn by the same rule
 * therefore share a structure by construction rather than by assertion, which
 * is what makes the comparison checkable — and it stays a statement about
 * geometry: lightning and a river network branch alike, and that says nothing
 * about why either branches.
 *
 * Every view carries what it does not establish, because the renderer will not
 * draw one that does not.
 */

import { sceneSpec, buildSketch } from "./pcs-mathematical-sketch.js";
import { PROVENANCE } from "./pcs-source-classification.js";

/** The rule a view is drawn by. Shared rule means shared structure. */
export const RULE = Object.freeze({
  DESCENDING_LINES: "DESCENDING_LINES",
  VECTORED_LINES: "VECTORED_LINES",
  CONVERGING_LINES: "CONVERGING_LINES",
  BRANCHING_LINES: "BRANCHING_LINES",
  PERIODIC_LINE: "PERIODIC_LINE",
  ROTATING_FIELD: "ROTATING_FIELD",
  BOUNDED_REGION: "BOUNDED_REGION",
  CLOSED_ORBIT: "CLOSED_ORBIT",
  EXPANDING_FRONT: "EXPANDING_FRONT",
  PARTICLE_SCATTER: "PARTICLE_SCATTER",
  RISING_COLUMN: "RISING_COLUMN",
  RETREATING_BOUNDARY: "RETREATING_BOUNDARY",
  RIDGE_AND_DIVIDE: "RIDGE_AND_DIVIDE",
  PARALLEL_TRACKS: "PARALLEL_TRACKS",
  APPARENT_RADIANT: "APPARENT_RADIANT",
  SHEARED_FLOW: "SHEARED_FLOW",
  COMPRESSING_FRONT: "COMPRESSING_FRONT",
  STRETCHING: "STRETCHING",
  FRACTURING: "FRACTURING",
  NUCLEATING_GROWTH: "NUCLEATING_GROWTH",
});

const LIMITATION =
  "Structure only. No rate, size, duration or mechanism is asserted, and nothing here is a measurement.";

const view = (id, nameZh, rule, objects, parameters = {}) => Object.freeze({
  id, name_zh: nameZh, rule,
  spec: sceneSpec({
    sketchId: id, space: "R2", objects, parameters,
    provenanceType: PROVENANCE.PHENOMENON_REFERENCE,
    supportLevel: "PHENOMENON_STRUCTURE_REFERENCE",
    limitation: LIMITATION,
  }),
});

export const PHENOMENON_VIEWS = Object.freeze([
  // ── lines that fall ──────────────────────────────────────────────────────
  view("rain", "雨", RULE.DESCENDING_LINES,
    ["TRAJECTORIES", "GROUND_BOUNDARY"],
    { trajectory_count: 26, direction_spread: 0.12, mean_tilt: 0.32, width: 1, seed: 101 }),
  view("snow", "雪", RULE.DESCENDING_LINES,
    // The same rule as rain, with a wider spread and a shorter fall: the
    // difference between them is parameters, not a different figure.
    ["TRAJECTORIES", "GROUND_BOUNDARY"],
    { trajectory_count: 34, direction_spread: 0.7, mean_tilt: 0.04, width: 1, steps: 8, seed: 202 }),

  // ── lines that carry a vector ────────────────────────────────────────────
  view("wind", "風", RULE.VECTORED_LINES,
    ["VECTOR_FIELD_STREAMLINES"],
    { streamline_count: 11, shear: true, seed_edge: "left", streamline_steps: 110, streamline_dt: 0.045 }),
  view("ocean-current", "洋流", RULE.VECTORED_LINES,
    // A directed current, not a gyre. Drawing it rotational put it under the
    // cyclone's rule, which is a different structural claim: a current has a
    // direction, a gyre has a centre.
    ["VECTOR_FIELD_STREAMLINES"],
    { streamline_count: 9, shear: true, seed_edge: "left", streamline_steps: 120, streamline_dt: 0.038 }),

  // ── lines that converge ──────────────────────────────────────────────────
  view("river", "河流", RULE.CONVERGING_LINES,
    ["CONVERGING_LINES", "GROUND_BOUNDARY"],
    { source_count: 7, sink_y: -0.95 }),
  view("watershed", "分水嶺", RULE.CONVERGING_LINES,
    // The same figure read in the other direction. The direction is recorded
    // rather than left to the reader, because inflow and outflow are opposite
    // physical claims drawn identically.
    ["CONVERGING_LINES"],
    { source_count: 9, flow_direction: "COLLECTION", sink_y: -0.6 }),

  // ── lines that branch ────────────────────────────────────────────────────
  view("lightning", "閃電", RULE.BRANCHING_LINES,
    ["BRANCHING_LINES", "GROUND_BOUNDARY"],
    { branch_depth: 5, branch_spread: 0.42, branch_ratio: 0.68, root_length: 0.42, seed: 303 }),
  view("river-network", "河網", RULE.BRANCHING_LINES,
    ["BRANCHING_LINES"],
    { branch_depth: 5, branch_spread: 0.6, branch_ratio: 0.74, root_angle: Math.PI / 2, root_y: -0.95, root_length: 0.4, seed: 404 }),
  view("leaf-venation", "葉脈", RULE.BRANCHING_LINES,
    ["BRANCHING_LINES"],
    { branch_depth: 6, branch_spread: 0.36, branch_ratio: 0.78, root_angle: Math.PI / 2, root_y: -0.95, root_length: 0.3, seed: 505 }),

  // ── one line, periodically deformed ──────────────────────────────────────
  view("ocean-wave", "海浪", RULE.PERIODIC_LINE,
    ["PERIODIC_WAVE"],
    { amplitude: 0.24, wavelength: 0.75 }),
  view("tsunami", "海嘯", RULE.PERIODIC_LINE,
    // Long wavelength, small amplitude: the structural difference from an
    // ocean wave, and the only one this figure is entitled to show.
    ["PERIODIC_WAVE", "GROUND_BOUNDARY"],
    { amplitude: 0.07, wavelength: 2.6 }),

  // ── a field that rotates about a centre ──────────────────────────────────
  view("cyclone", "颱風／氣旋", RULE.ROTATING_FIELD,
    ["ROTATIONAL_FIELD", "FIELD_CENTER"],
    { streamline_count: 12, inflow: 0.16 }),
  view("tornado", "龍捲風", RULE.ROTATING_FIELD,
    ["ROTATIONAL_FIELD", "FIELD_CENTER", "GROUND_BOUNDARY"],
    { streamline_count: 10, inflow: 0.45 }),

  // ── a region held by a boundary ──────────────────────────────────────────
  view("cloud", "雲", RULE.BOUNDED_REGION,
    ["LOBED_REGION"],
    { lobe_count: 7, lobe_radius: 0.58, lobe_depth: 0.14, lobe_aspect: 1.5, lobe_role: "cloud" }),
  view("wildfire", "野火", RULE.BOUNDED_REGION,
    // A burnt extent and the front advancing out of it. The boundary is the
    // claim; the arrows only say which way it moves, not how fast.
    ["LOBED_REGION", "GROUND_BOUNDARY"],
    { lobe_count: 9, lobe_radius: 0.5, lobe_depth: 0.2, lobe_aspect: 1.2, lobe_y: -0.1, lobe_role: "burnt_extent" }),

  // ── a trajectory that closes ─────────────────────────────────────────────
  view("orbit", "軌道", RULE.CLOSED_ORBIT,
    ["COORDINATE_SYSTEM", "CLOSED_ORBIT"],
    { orbit_rx: 0.68, orbit_ry: 0.34, orbit_rotation: 0.35 }),

  // ── fronts expanding from a source ───────────────────────────────────────
  view("earthquake", "地震", RULE.EXPANDING_FRONT,
    ["POINT_SOURCE", "WAVEFRONT"],
    { source_x: -0.15, source_y: 0.1, front_count: 6, front_first: 0.16, front_step: 0.15 }),
  view("tsunami-propagation", "海嘯傳播", RULE.EXPANDING_FRONT,
    // The same figure as an earthquake's fronts. That is the point: the
    // shared shape is why one is used to forecast the other, and the figure
    // carries no claim that the mechanism is shared.
    ["POINT_SOURCE", "WAVEFRONT", "GROUND_BOUNDARY"],
    { source_x: -0.6, source_y: 0.5, front_count: 5, front_first: 0.3, front_step: 0.24, front_arc: Math.PI, front_start: -1.0 }),

  // ── discrete bodies with a spread ────────────────────────────────────────
  view("dust", "沙塵", RULE.PARTICLE_SCATTER,
    ["PARTICLE_CLOUD", "GROUND_BOUNDARY"],
    { particle_count: 160, particle_spread: 1.0, particle_elongation: 1.8, cloud_y: -0.15, seed: 707 }),
  view("spray", "浪花／飛沫", RULE.PARTICLE_SCATTER,
    ["PARTICLE_CLOUD", "PERIODIC_WAVE"],
    { particle_count: 70, particle_spread: 0.45, particle_elongation: 1.1, cloud_y: 0.35, seed: 808, amplitude: 0.18, wavelength: 0.9, baseline: -0.25 }),

  // ── a column that rises and widens ───────────────────────────────────────
  view("volcanic-plume", "火山煙柱", RULE.RISING_COLUMN,
    ["RISING_PLUME", "GROUND_BOUNDARY"],
    { plume_count: 26, plume_spread: 0.8, vent_half_width: 0.05, seed: 909 }),

  // ── a boundary observed at successive times ──────────────────────────────
  view("glacier", "冰川退縮", RULE.RETREATING_BOUNDARY,
    ["RETREATING_BOUNDARY"],
    { retreat_steps: 4, retreat_rate: 0.18, retreat_radius: 0.75 }),
  view("sea-ice", "海冰", RULE.RETREATING_BOUNDARY,
    ["RETREATING_BOUNDARY"],
    { retreat_steps: 5, retreat_rate: 0.13, retreat_radius: 0.8 }),

  // ── a crest and the slopes that divide at it ─────────────────────────────
  view("mountain-ridge", "山脈脊線", RULE.RIDGE_AND_DIVIDE,
    ["RIDGE_LINE", "GROUND_BOUNDARY"],
    { ridge_height: 0.5, ridge_width: 0.45, slope_count: 9 }),

  // ── one event, two frames ────────────────────────────────────────────────
  // Both of these are the same meteor shower. Neither is the real one, and
  // the pair is kept because the difference between them is an artefact of
  // where the observer stands — the failure mode this whole layer is built to
  // make visible.
  view("meteor-shower-external", "流星雨（外部視角）", RULE.PARALLEL_TRACKS,
    ["TRAJECTORIES", "GROUND_BOUNDARY"],
    { trajectory_count: 14, direction_spread: 0.02, mean_tilt: 0.55, width: 1, seed: 1111 }),
  view("meteor-shower-radiant", "流星雨（地面觀測者視角）", RULE.APPARENT_RADIANT,
    ["RADIANT_LINES"],
    { radiant_count: 14, radiant_x: 0.05, radiant_y: 0.35 }),

  // ── the extended tier, drawn ─────────────────────────────────────────────
  view("wind-shear", "風切", RULE.SHEARED_FLOW,
    ["SHEAR_PROFILE"], { shear_rows: 6, shear_cols: 4 }),
  view("shock-wave", "激波", RULE.COMPRESSING_FRONT,
    ["COMPRESSION_FRONT"], { front_x: 0.15, sparse_count: 16, dense_count: 80, seed: 21 }),
  view("material-deformation", "拉伸", RULE.STRETCHING,
    ["STRETCH_PAIR"], { stretch_before: 0.5, stretch_after: 1.6 }),
  view("rock-fracture", "岩石破裂", RULE.FRACTURING,
    // Same branching as lightning. A different rule, because FRACTURING
    // records a connected thing coming apart, which lightning does not.
    ["FRACTURE_TRACE"], { branch_depth: 3, seed: 31 }),
  view("frost", "結霜", RULE.NUCLEATING_GROWTH,
    ["NUCLEATION_GROWTH"], { scatter_count: 34, growth_depth: 3, seed: 41 }),

  // ── branching, again ─────────────────────────────────────────────────────
  view("blood-vessels", "血管", RULE.BRANCHING_LINES,
    // The dictionary names lightning, river networks and vessels as one
    // branching geometry. Recording the third member is what makes that
    // claim checkable rather than a remark.
    ["BRANCHING_LINES"],
    { branch_depth: 6, branch_spread: 0.45, branch_ratio: 0.76, root_angle: Math.PI / 2, root_y: -0.95, root_length: 0.34, seed: 1010 }),
]);

export function runPhenomenonViews() {
  return PHENOMENON_VIEWS.map((entry) => ({ ...entry, sketch: buildSketch(entry.spec) }));
}

/**
 * Phenomena grouped by the rule that draws them.
 *
 * A group is a structural claim and only that: these figures are the same
 * shape. Whether the shapes are the same for the same reason is a separate
 * question with separate evidence, and this function does not answer it.
 */
export function sharedStructure() {
  const groups = new Map();
  for (const entry of PHENOMENON_VIEWS) {
    if (!groups.has(entry.rule)) groups.set(entry.rule, []);
    groups.get(entry.rule).push(entry.id);
  }
  return Object.freeze([...groups.entries()]
    .map(([rule, members]) => Object.freeze({
      rule,
      members: Object.freeze(members),
      shares_structure: members.length > 1,
      claim: "same geometric rule",
      does_not_claim: "same mechanism, same cause, or any physical equivalence",
    }))
    .sort((a, b) => b.members.length - a.members.length || a.rule.localeCompare(b.rule)));
}
