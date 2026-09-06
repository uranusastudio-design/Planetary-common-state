/**
 * pcs-phenomenon-matching.js — structural matching against the library.
 *
 * The question is never "what image looks similar". It is "which reviewed
 * phenomenon shares these structural geometric properties". Matching returns
 * candidates with their differences attached; it never returns an identity, and
 * an empty library or an unfamiliar structure yields NO_LIBRARY_MATCH, which is
 * a valid result rather than a failure to hide.
 */
import { PHENOMENON_LIBRARY } from "./pcs-phenomenon-geometry-library.js";
import { MAPPING_CLASS, NOT_KNOWN } from "./pcs-source-classification.js";

export const MATCH_STATUS = Object.freeze({
  CANDIDATE: "CANDIDATE",
  NO_LIBRARY_MATCH: "NO_LIBRARY_MATCH",
  UNKNOWN: "UNKNOWN",
});

/**
 * Structural signatures. Geometry only -- no appearance, no rates, no thresholds.
 *
 * Each signature separates three things, because conflating them produced two
 * classes of false positive. `required` are structures the phenomenon must
 * show. `forbidden` are structures that rule it out. `band` constrains how much
 * of a structure there is, as a range rather than a minimum.
 *
 * Scoring an absent structure as evidence FOR a match is what let a Kakeya
 * sketch containing no trajectories at all match drizzle: every "must not have"
 * was trivially satisfied. Absence now disqualifies but never scores.
 */
const SIGNATURES = Object.freeze({
  // Drizzle is distinguished by sparseness, not by spread: the record says the
  // paths are wind-sensitive, which makes spread variable rather than diagnostic.
  "RAIN-001": { required: ["TRAJECTORY_SET"], forbidden: ["VERTICAL_FLOW", "ROTATION"], band: { TRAJECTORY_SET: [1, 29] } },
  "RAIN-002": { required: ["TRAJECTORY_SET", "BOUNDED_REGION"], forbidden: ["VERTICAL_FLOW", "ROTATION"], band: { TRAJECTORY_SET: [30, 89], HORIZONTAL_EXTENT: [1.0, 99] }, spread: "narrow" },
  "RAIN-003": { required: ["TRAJECTORY_SET", "BOUNDED_REGION"], forbidden: ["VERTICAL_FLOW", "ROTATION"], band: { TRAJECTORY_SET: [30, 89], HORIZONTAL_EXTENT: [0, 0.999] }, spread: "narrow" },
  "RAIN-004": { required: ["TRAJECTORY_SET", "VERTICAL_FLOW"], forbidden: ["ROTATION"], band: { TRAJECTORY_SET: [1, 200] } },
  "RAIN-005": { required: ["TRAJECTORY_SET", "ROTATION", "VECTOR_FIELD"], forbidden: [], band: { TRAJECTORY_SET: [1, 400] } },
  "RAIN-006": { required: ["TRAJECTORY_SET", "COLLECTION_BOUNDARY"], forbidden: ["ROTATION", "VERTICAL_FLOW"], band: { TRAJECTORY_SET: [90, 10000] } },
});

const truthy = (value) => (typeof value === "number" ? value > 0 : Boolean(value));

/**
 * A candidate qualifies only if every required structure is present, no
 * forbidden structure is present, and any banded count falls in range.
 * Strength reflects how specific the satisfied signature is, so a loose
 * signature cannot outrank a precise one.
 */
function scoreSignature(features, signature) {
  const matched = [], unmatched = [];
  for (const key of signature.required) {
    (truthy(features[key]) ? matched : unmatched).push(key);
  }
  if (unmatched.length) return { qualifies: false, matched, unmatched, strength: 0 };

  for (const key of signature.forbidden) {
    if (truthy(features[key])) return { qualifies: false, matched, unmatched: [`unexpected ${key}`], strength: 0 };
  }
  for (const [key, [lo, hi]] of Object.entries(signature.band || {})) {
    const value = features[key];
    if (!(value >= lo && value <= hi)) {
      return { qualifies: false, matched, unmatched: [`${key}=${value} outside ${lo}..${hi}`], strength: 0 };
    }
  }
  if (signature.spread) {
    const narrow = features.DIRECTIONAL_SPREAD <= 0.6;
    if ((signature.spread === "narrow") !== narrow) {
      return { qualifies: false, matched, unmatched: [`DIRECTIONAL_SPREAD=${features.DIRECTIONAL_SPREAD} is not ${signature.spread}`], strength: 0 };
    }
    matched.push("DIRECTIONAL_SPREAD");
  }
  const specificity = signature.required.length + Object.keys(signature.band || {}).length + (signature.spread ? 1 : 0);
  return { qualifies: true, matched, unmatched, strength: Math.min(1, specificity / 5) };
}

export function matchPhenomenon(features, { library = PHENOMENON_LIBRARY } = {}) {
  if (!library || !library.records || library.records.length === 0) {
    return Object.freeze({
      status: MATCH_STATUS.NO_LIBRARY_MATCH, candidates: Object.freeze([]),
      reason: "The phenomenon library is empty; there is nothing to match against.",
    });
  }

  const candidates = [];
  for (const record of library.records) {
    const signature = SIGNATURES[record.phenomenon_id];
    if (!signature) continue;
    const { qualifies, matched, unmatched, strength } = scoreSignature(features, signature);
    if (!qualifies) continue;
    candidates.push(Object.freeze({
      phenomenon_candidate: record.phenomenon_id,
      name_en: record.name_en, name_zh: record.name_zh,
      matched_features: Object.freeze(matched),
      unmatched_features: Object.freeze(unmatched),
      match_strength: Number(strength.toFixed(3)),
      // A match is structural. These three fields keep that visible.
      physical_difference: "A shared geometry does not transfer the phenomenon's physics; no dynamics were compared.",
      mathematical_difference: "The sketch is a deterministic reduction; the phenomenon record is not a solved model.",
      missing_variables: Object.freeze(record.variables === NOT_KNOWN.UNKNOWN ? [] : record.variables),
      missing_physics: Object.freeze([record.known_equations === NOT_KNOWN.NOT_EXTRACTED ? "no governing equations extracted" : null].filter(Boolean)),
      missing_data: Object.freeze(record.data_requirements === NOT_KNOWN.UNKNOWN ? [] : record.data_requirements),
      mapping_class: MAPPING_CLASS.STRUCTURAL_SIMILARITY,
      status: MATCH_STATUS.CANDIDATE,
      why_matched: `Shares ${matched.join(", ")} with the reviewed record.`,
      why_not_equivalent: "Structural similarity only. No physical variable, equation or measurement was compared.",
    }));
  }

  candidates.sort((a, b) => b.match_strength - a.match_strength);
  if (!candidates.length) {
    return Object.freeze({
      status: MATCH_STATUS.NO_LIBRARY_MATCH, candidates: Object.freeze([]),
      reason: "No reviewed phenomenon shares enough structural features with this sketch.",
    });
  }
  return Object.freeze({ status: MATCH_STATUS.CANDIDATE, candidates: Object.freeze(candidates) });
}
