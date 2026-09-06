/**
 * pcs-phenomenon-geometry-library.js
 *
 * Not an image database. It stores what a phenomenon structurally IS once its
 * appearance is removed: which geometric primitives it reduces to, which
 * physical quantities belong to it, which of those are observable, and what is
 * still unknown.
 *
 * It grows one reviewed phenomenon at a time. Nothing here is auto-generated,
 * and every field that is not known says so rather than being filled in.
 */
import { PRIMITIVE, COMPOSITE } from "./pcs-geometry-primitives.js";
import { NOT_KNOWN, PROVENANCE } from "./pcs-source-classification.js";

const U = NOT_KNOWN.UNKNOWN;

export const PHENOMENON_STATUS = Object.freeze({
  DRAFT: "DRAFT", REVIEWED: "REVIEWED", VALIDATED: "VALIDATED",
});

/** Separates what a number IS from where it came from. */
export const QUANTITY_ROLE = Object.freeze({
  MODEL_VARIABLE: "MODEL_VARIABLE",
  OBSERVABLE: "OBSERVABLE",
  DERIVED_QUANTITY: "DERIVED_QUANTITY",
  SIMULATED_VALUE: "SIMULATED_VALUE",
  MEASURED_VALUE: "MEASURED_VALUE",
});

export function phenomenon(record) {
  const required = [
    "phenomenon_id", "name_zh", "name_en", "physical_class", "description",
    "visible_structure", "geometry_primitives", "spatial_structure", "temporal_structure",
    "trajectory_behavior", "vector_field_behavior", "boundaries",
    "variables", "observables", "known_equations", "data_requirements",
    "source_references", "confidence", "status", "limitations", "validation_status",
  ];
  const filled = { common_name: null, initial_conditions: U, boundary_conditions: U, reference_images: [] };
  for (const key of required) filled[key] = record[key] === undefined ? U : record[key];
  return Object.freeze({ ...filled, ...record });
}

// ── minimum cloud and wind, built only as far as Rain Field needs ───────────

export const CLOUD_MINIMUM = phenomenon({
  phenomenon_id: "CLOUD-000", name_zh: "雲（最小模型）", name_en: "Cloud (minimum model)",
  physical_class: "CONDENSED_WATER_REGION",
  description: "A bounded region of condensed water or ice, carried by the flow. Only the structure Rain Field depends on is modelled.",
  visible_structure: ["bounded region", "base and top boundary", "horizontal motion"],
  geometry_primitives: [PRIMITIVE.REGION, PRIMITIVE.BOUNDARY, PRIMITIVE.VECTOR],
  spatial_structure: "region with an upper and lower boundary; horizontal extent not fixed",
  temporal_structure: "grows and dissipates; timescale not modelled here",
  trajectory_behavior: "the region is advected; individual parcels are not tracked",
  vector_field_behavior: "carried by the ambient wind field",
  boundaries: ["cloud base", "cloud top"],
  variables: ["height", "thickness", "horizontal extent", "phase (water/ice)"],
  observables: ["cloud base height", "cloud cover"],
  known_equations: NOT_KNOWN.NOT_EXTRACTED,
  data_requirements: ["ceilometer or satellite cloud product"],
  source_references: [{ provenance: PROVENANCE.PHYSICAL_MODEL_REFERENCE, note: "supplied convective and cyclone schematic diagrams" }],
  confidence: "LOW", status: PHENOMENON_STATUS.DRAFT,
  limitations: ["Not a cloud taxonomy. Microphysics, radiation and phase change are all out of scope."],
  validation_status: "UNVALIDATED",
});

export const WIND_MINIMUM = phenomenon({
  phenomenon_id: "WIND-000", name_zh: "風（最小模型）", name_en: "Wind (minimum model)",
  physical_class: "VECTOR_FIELD",
  description: "The ambient velocity field that carries cloud regions and deflects falling drops.",
  visible_structure: ["arrows", "streamlines", "convergence and divergence"],
  geometry_primitives: [PRIMITIVE.VECTOR, PRIMITIVE.VECTOR_FIELD, COMPOSITE.STREAMLINE],
  spatial_structure: "v(x,y,z,t) over the domain",
  temporal_structure: "time dependent",
  trajectory_behavior: "streamlines are integral curves of the field",
  vector_field_behavior: "supports shear, convergence, divergence and rotation",
  boundaries: ["surface", "domain edge"],
  variables: ["direction", "magnitude", "shear", "convergence", "divergence", "rotation"],
  observables: ["surface wind speed", "surface wind direction"],
  known_equations: NOT_KNOWN.NOT_EXTRACTED,
  data_requirements: ["anemometer or reanalysis wind field"],
  source_references: [{ provenance: PROVENANCE.PHYSICAL_MODEL_REFERENCE, note: "supplied streamline and circulation diagrams" }],
  confidence: "LOW", status: PHENOMENON_STATUS.DRAFT,
  limitations: ["No atmospheric dynamics. The field is prescribed, not solved."],
  validation_status: "UNVALIDATED",
});

// ── six reviewed rain phenomena ─────────────────────────────────────────────
// Structure only. No rates, sizes or durations are asserted: those are
// measurements, and none were supplied.

const rainCommon = {
  physical_class: "PRECIPITATION",
  geometry_primitives: [PRIMITIVE.POINT, PRIMITIVE.TRAJECTORY, PRIMITIVE.VECTOR_FIELD, PRIMITIVE.REGION, PRIMITIVE.BOUNDARY],
  known_equations: NOT_KNOWN.NOT_EXTRACTED,
  data_requirements: ["rain gauge or radar reflectivity", "surface wind", "time base"],
  confidence: "LOW",
  status: PHENOMENON_STATUS.REVIEWED,
  validation_status: "UNVALIDATED",
  source_references: [{ provenance: PROVENANCE.PHYSICAL_MODEL_REFERENCE, note: "supplied convective, cyclone and droplet-force diagrams" }],
};

export const RAIN_PHENOMENA = Object.freeze([
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-001", name_zh: "毛毛雨", name_en: "Drizzle",
    description: "Sparse, small drops with low fall speed, strongly deflected by wind.",
    visible_structure: ["sparse points", "near-vertical but wind-tilted paths", "no sharp edge"],
    spatial_structure: "diffuse, low concentration, no strong localisation",
    temporal_structure: "persistent, slowly varying",
    trajectory_behavior: "short, weakly varying paths with a downward bias and wind-sensitive horizontal displacement",
    vector_field_behavior: "trajectory direction dominated by the horizontal wind relative to fall speed",
    boundaries: ["cloud base", "ground"],
    variables: ["drop fall speed", "horizontal wind", "drop concentration"],
    observables: ["accumulation at a gauge", "visibility"],
    limitations: ["Drop size and rate are measurements; none supplied, so none asserted."],
  }),
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-002", name_zh: "層狀（穩定性）降雨", name_en: "Stratiform rain",
    description: "Wide, comparatively uniform rain from layered cloud, without strong local cells.",
    visible_structure: ["broad region", "evenly distributed paths", "soft boundary"],
    spatial_structure: "broad region, persistent coverage, low localisation",
    temporal_structure: "long lived, slowly varying",
    trajectory_behavior: "distributed trajectories with similar direction across the domain",
    vector_field_behavior: "weak vertical motion; largely uniform horizontal advection",
    boundaries: ["cloud base", "region edge", "ground"],
    variables: ["horizontal wind", "fall speed", "areal coverage"],
    observables: ["areal accumulation", "radar coverage"],
    limitations: ["Uniformity is structural, not quantitative. No rate is claimed."],
  }),
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-003", name_zh: "西北雨（局部強對流降雨）", name_en: "Local convective shower",
    common_name: "西北雨",
    description: "A small, intense, short-lived rain region from a single convective cell.",
    // The colloquial name is recorded, but the physical class is the convective
    // one; a regional word does not make a separate atmospheric category.
    visible_structure: ["small dense region", "sharp edge", "clear surroundings"],
    spatial_structure: "strongly localised, limited domain",
    temporal_structure: "short lived",
    trajectory_behavior: "dense trajectories inside a narrow footprint",
    vector_field_behavior: "depends on a vertical flow within the cell",
    boundaries: ["cell edge", "cloud base", "ground"],
    variables: ["cell width", "updraft", "downdraft", "horizontal wind"],
    observables: ["gauge accumulation", "radar cell footprint"],
    limitations: [
      "'西北雨' is a regional common name recorded under COMMON_NAME; the physical class is the same convective shower.",
      "Cell size and duration are measurements; none supplied.",
    ],
  }),
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-004", name_zh: "午後雷陣雨", name_en: "Afternoon thunderstorm",
    description: "A convective storm with paired updraft and downdraft, surface outflow and a gust front.",
    visible_structure: ["cloud region", "updraft", "downdraft", "rain shaft", "spreading outflow"],
    geometry_primitives: [PRIMITIVE.REGION, PRIMITIVE.BOUNDARY, PRIMITIVE.VECTOR, PRIMITIVE.TRAJECTORY, PRIMITIVE.VECTOR_FIELD],
    spatial_structure: "localised cell with vertical structure and a surface outflow boundary",
    temporal_structure: "grows, matures and decays within a few hours",
    trajectory_behavior: "rain falls through the downdraft; outflow spreads horizontally at the surface",
    vector_field_behavior: "convergence at the surface into the updraft; divergence beneath the downdraft",
    boundaries: ["cloud base", "gust front", "inflow/outflow boundary", "ground"],
    variables: ["updraft", "downdraft", "outflow speed", "convergence", "divergence"],
    observables: ["gauge accumulation", "surface wind shift", "pressure jump"],
    limitations: [
      "Structure is taken from supplied schematic diagrams, which are physical model references, not observations.",
      "Electrification is not modelled despite the name.",
    ],
  }),
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-005", name_zh: "颱風雨", name_en: "Typhoon rain",
    description: "Rain organised into bands around a rotating circulation.",
    visible_structure: ["spiral bands", "eyewall region", "eye", "rotational flow"],
    geometry_primitives: [PRIMITIVE.REGION, PRIMITIVE.CURVE, PRIMITIVE.VECTOR_FIELD, PRIMITIVE.TRAJECTORY],
    spatial_structure: "large domain, banded rain regions arranged around a centre",
    temporal_structure: "long lived, bands rotate and evolve",
    trajectory_behavior: "dense trajectories with a strong horizontal component set by the rotating flow",
    vector_field_behavior: "rotational background field",
    boundaries: ["band edges", "eyewall", "ground"],
    variables: ["rotation rate", "band spacing", "radial position"],
    observables: ["gauge accumulation", "radar band structure"],
    limitations: [
      "Not a tropical cyclone simulation. Only the band and rotation structure is represented.",
      "Intensity, radius and translation speed are measurements; none supplied.",
    ],
  }),
  phenomenon({
    ...rainCommon,
    phenomenon_id: "RAIN-006", name_zh: "暴雨（極端強降雨）", name_en: "Extreme heavy rain",
    description: "A very dense trajectory field delivering a large water flux to a receiving domain.",
    visible_structure: ["very dense paths", "large incoming flux", "stressed receiving boundary"],
    spatial_structure: "dense over the receiving domain; extent varies",
    temporal_structure: "may be short and intense or prolonged",
    trajectory_behavior: "very dense trajectory field; a large fraction arrives within the collection window",
    vector_field_behavior: "varies with the parent system; not fixed by this record",
    boundaries: ["receiving domain boundary", "ground"],
    variables: ["incoming water flux", "collection capacity", "overflow"],
    observables: ["gauge accumulation", "basin inflow"],
    limitations: [
      "Flooding is NOT inferred from this record. Inundation is a separate phenomenon with its own hydrology.",
      "'Extreme' is not thresholded here; a threshold requires a climatology that was not supplied.",
    ],
  }),
]);

export const PHENOMENON_LIBRARY = Object.freeze({
  families: Object.freeze(["CLOUD", "WIND", "RAIN"]),
  records: Object.freeze([CLOUD_MINIMUM, WIND_MINIMUM, ...RAIN_PHENOMENA]),
});

export function findPhenomenon(id, library = PHENOMENON_LIBRARY) {
  return library.records.find((r) => r.phenomenon_id === id) || null;
}
