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
