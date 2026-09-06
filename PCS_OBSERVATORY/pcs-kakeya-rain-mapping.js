/**
 * pcs-kakeya-rain-mapping.js — the Kakeya → rain-field correspondence.
 *
 * Every entry here is sourced from the Kakeya–Rain paper (SOURCE B), which
 * states its own discipline: the mapping is "an analogy with measurable
 * correspondences, not an isomorphism and not a proof transfer", written as a
 * type declaration M_KR : (Kakeya concepts) -> (rain-field observables). The
 * default mapping class is therefore ANALOGICAL, and nothing in this file may
 * raise it without an explicit statement in the source.
 *
 * SOURCE A (Wang/Zahl) is NOT present on this machine. No entry below claims
 * theorem provenance, and the native-mathematics side is marked accordingly.
 */
import { MAPPING_CLASS, PROVENANCE, NOT_KNOWN } from "./pcs-source-classification.js";

export const SOURCE_A = Object.freeze({
  source_id: "SOURCE_A",
  title: "Wang / Zahl — Kakeya set conjecture in three dimensions",
  provenance_type: PROVENANCE.PAPER_EVIDENCE,
  available: false,
  // Everything that would depend on it is blocked rather than approximated.
  status: NOT_KNOWN.BLOCKED_MISSING_SOURCE,
  note: "Not supplied. Native Kakeya definitions, theorems and figures cannot be extracted, and no claim in this module rests on it.",
});

export const SOURCE_B = Object.freeze({
  source_id: "SOURCE_B",
  title: "Kakeya and the Rain-Field Analogy: Direction, Collection, and Residual in a Phenomenological Field",
  author: "Alvin Lin / Chun-Hung Lin",
  provenance_type: PROVENANCE.PAPER_EVIDENCE,
  available: true, pages: 39,
});

function mapping({ id, mathObject, phenomenonObject, sharedFeature, mathDifference, physicalDifference, mappingClass = MAPPING_CLASS.ANALOGICAL, confidence = "LOW", limitation, sourceLocator }) {
  return Object.freeze({
    mapping_id: id,
    source_math_object: mathObject,
    target_phenomenon_object: phenomenonObject,
    shared_geometric_feature: sharedFeature,
    mathematical_difference: mathDifference,
    physical_difference: physicalDifference,
    mapping_class: mappingClass,
    confidence, limitation,
    source_reference: { source_id: SOURCE_B.source_id, locator: sourceLocator },
    // Stated explicitly on every row so it cannot be lost in a summary.
    is_proof_transfer: false,
  });
}

export const KAKEYA_RAIN_MAPPINGS = Object.freeze([
  mapping({
    id: "MKR-001", mathObject: "UNIT_LINE_SEGMENT", phenomenonObject: "FINITE_TIME_RAIN_TRAJECTORY",
    sharedFeature: "a one-dimensional oriented path carrying a single direction",
    mathDifference: "the segment is exact, straight and of unit length; a trajectory is curved and of arbitrary finite duration",
    physicalDifference: "a trajectory has mass, drag and a fall speed; a segment has none",
    limitation: "Length normalisation is a modelling choice, not a physical identity.",
    sourceLocator: "type declaration M_KR; visual and local mapping",
  }),
  mapping({
    id: "MKR-002", mathObject: "DIRECTION", phenomenonObject: "LOCAL_TRAJECTORY_DIRECTION",
    sharedFeature: "a unit direction attached to a path",
    mathDifference: "Kakeya directions range over all of the sphere or circle; observed directions are finite in number",
    physicalDifference: "the local direction is set by wind and fall speed and changes along the path",
    limitation: "u_i(t) is defined pointwise along a trajectory; a Kakeya direction is fixed for its segment.",
    sourceLocator: "atmospheric traces ⇝ directional occupancy",
  }),
  mapping({
    id: "MKR-003", mathObject: "DIRECTION_FAMILY", phenomenonObject: "FINITE_RESOLUTION_DIRECTIONAL_SUPPORT",
    sharedFeature: "coverage of a set of directions by a collection of paths",
    mathDifference: "the Kakeya condition asks for every direction; observation resolves finitely many bins",
    physicalDifference: "directional occupancy is limited by instrument resolution and sampling window",
    limitation: "Finite resolution means directional coverage is never 'all directions'; C_D is defined on bins.",
    sourceLocator: "directional occupancy; C_D(α), L_D = 1 - C_D",
  }),
  mapping({
    id: "MKR-004", mathObject: "TUBE", phenomenonObject: "TRAJECTORY_CORRIDOR",
    sharedFeature: "a thickened neighbourhood of a one-dimensional path",
    mathDifference: "the tube radius delta is a analytic parameter; a corridor width comes from spread and resolution",
    physicalDifference: "a corridor reflects dispersion of real drops, not a chosen neighbourhood",
    limitation: "Tube thickness and observational blur are different quantities that happen to share a geometry.",
    sourceLocator: "delta-neighbourhood discussion",
  }),
  mapping({
    id: "MKR-005", mathObject: "BOUNDED_SET", phenomenonObject: "OBSERVATION_OR_RECEIVING_DOMAIN",
    sharedFeature: "a bounded region within which the structure is assessed",
    mathDifference: "the Kakeya set is the object of study; the receiving domain is a measurement boundary",
    physicalDifference: "the basin has a physical catchment and routing; a bounded set does not",
    limitation: "The domain must be fixed before any residual is compared.",
    sourceLocator: "collection domain B; boundaries fixed before residuals are compared",
  }),
  mapping({
    id: "MKR-006", mathObject: "OVERLAP", phenomenonObject: "TRAJECTORY_CONCENTRATION_REGION",
    sharedFeature: "multiplicity where several thickened paths intersect",
    mathDifference: "Kakeya overlap bounds are about measure and dimension; concentration is about arrival rate",
    physicalDifference: "concentration produces locally intense rainfall; overlap multiplicity produces no physical effect",
    limitation: "High multiplicity is not by itself a claim about rainfall intensity.",
    sourceLocator: "incidence and overlap discussion",
  }),
]);

/**
 * Collection efficiency, exactly as SOURCE B defines it:
 *   C_B(T) = W_B(T) / W_in([0,T]),  L_B(T) = 1 - C_B(T),  provided W_in > 0.
 * Returns null rather than a number when the budget is undefined.
 */
export function collectionEfficiency({ collected, incoming }) {
  if (!(Number(incoming) > 0)) {
    return Object.freeze({
      C_B: null, L_B: null,
      status: NOT_KNOWN.UNKNOWN,
      reason: "W_in must be strictly positive; the source states the ratio only under a closed, nonnegative budget.",
    });
  }
  const C = Number(collected) / Number(incoming);
  return Object.freeze({
    C_B: C, L_B: 1 - C,
    status: "COMPUTED",
    role: "DERIVED_QUANTITY",
    source_reference: { source_id: SOURCE_B.source_id, locator: "C_B(T) = W_B(T)/W_in([0,T]), L_B = 1 - C_B" },
    // Guards against the specific confusion the source warns about.
    not_a_kakeya_dimension: true,
  });
}

/**
 * The five-component residual, kept as a vector. The source declines to claim
 * the components are uniquely identifiable or that their weights are
 * universal, so no scalar aggregation is provided here.
 */
export function residualVector({ L_D = null, L_F = null, L_B = null, L_S = null, L_I = null } = {}) {
  const components = { L_D, L_F, L_B, L_S, L_I };
  const known = Object.entries(components).filter(([, v]) => Number.isFinite(v));
  return Object.freeze({
    representation: "VECTOR",
    components: Object.freeze(components),
    known_components: known.length,
    missing_components: Object.freeze(Object.entries(components).filter(([, v]) => !Number.isFinite(v)).map(([k]) => k)),
    scalar: null,
    scalar_status: "NOT_PROVIDED",
    scalar_reason: "The source does not establish that the five classes are uniquely identifiable or that their weights are universal, so no universal scalar law is formed.",
    is_tipping_distance: false,
    source_reference: { source_id: SOURCE_B.source_id, locator: "five normalized residual components" },
  });
}
