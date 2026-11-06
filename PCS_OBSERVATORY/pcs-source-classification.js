/**
 * pcs-source-classification.js — provenance classes for the phenomenon layer.
 *
 * A reference image, a paper, a physical diagram and a PCS-drawn sketch are
 * four different kinds of thing, and the whole point of this layer is that they
 * never merge. A picture of a Kakeya construction can show how to draw one; it
 * cannot establish a theorem. A rain diagram can suggest which structures
 * matter; it is not an observation.
 */

export const PROVENANCE = Object.freeze({
  PAPER_EVIDENCE: "PAPER_EVIDENCE",                       // stated in a source paper
  REFERENCE_GEOMETRY: "REFERENCE_GEOMETRY",               // a picture of a construction
  PHYSICAL_MODEL_REFERENCE: "PHYSICAL_MODEL_REFERENCE",   // a textbook/physical diagram
  PHENOMENON_REFERENCE: "PHENOMENON_REFERENCE",           // a depiction of a phenomenon
  PCS_DERIVED_SKETCH: "PCS_DERIVED_SKETCH",               // drawn by PCS from primitives
  PCS_ANALOGY: "PCS_ANALOGY",                             // a stated correspondence
  SIMULATION: "SIMULATION",
  OBSERVATION: "OBSERVATION",
  UNKNOWN: "UNKNOWN",
});

/** How strongly a mapping between layers is claimed. Default is the weakest useful one. */
export const MAPPING_CLASS = Object.freeze({
  EXACT_DEFINITIONAL: "EXACT_DEFINITIONAL",
  STRUCTURAL_SIMILARITY: "STRUCTURAL_SIMILARITY",
  ANALOGICAL: "ANALOGICAL",
  APPROXIMATE: "APPROXIMATE",
  HYPOTHETICAL: "HYPOTHETICAL",
  UNSUPPORTED: "UNSUPPORTED",
});

/** Which rung of the ladder a visual sits on. These never collapse into one another. */
export const VISUAL_LEVEL = Object.freeze({
  REFERENCE_IMAGE: 1,
  MATHEMATICAL_SKETCH: 2,
  PHYSICAL_MODEL: 3,
  OBSERVATION_OR_SIMULATION: 4,
});

/** A value that is genuinely not known, kept distinct from a value that failed. */
export const NOT_KNOWN = Object.freeze({
  UNKNOWN: "UNKNOWN",
  NOT_EXTRACTED: "NOT_EXTRACTED",
  UNSUPPORTED: "UNSUPPORTED",
  BLOCKED_MISSING_SOURCE: "BLOCKED_MISSING_SOURCE",
});

/**
 * Whether a number was actually measured.
 *
 * A zero and a blank are different findings, and a renderer that cannot tell
 * them apart will draw both as an empty bar. MEASURED_ZERO means the
 * measurement ran and found nothing. NOT_MEASURED means it never ran, usually
 * because the inputs it needs are absent, and it carries a null value rather
 * than a zero so no arithmetic can quietly absorb it.
 */
export const MEASUREMENT = Object.freeze({
  MEASURED_VALUE: "MEASURED_VALUE",
  MEASURED_ZERO: "MEASURED_ZERO",
  NOT_MEASURED: "NOT_MEASURED",
});

/**
 * The convention every feature in this layer follows: null is the absence of a
 * measurement, and a number is always a real result. Booleans are always
 * determinable, so they are never NOT_MEASURED.
 */
export function measurementStatus(value) {
  if (value === null || value === undefined) return MEASUREMENT.NOT_MEASURED;
  if (typeof value === "boolean") return value ? MEASUREMENT.MEASURED_VALUE : MEASUREMENT.MEASURED_ZERO;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return MEASUREMENT.NOT_MEASURED;
    return value === 0 ? MEASUREMENT.MEASURED_ZERO : MEASUREMENT.MEASURED_VALUE;
  }
  return MEASUREMENT.MEASURED_VALUE;
}

/**
 * Only a paper may license a claim about what a theorem says. A reference image
 * can license how to draw something, never what is true.
 */
const CLAIM_LICENCE = Object.freeze({
  [PROVENANCE.PAPER_EVIDENCE]: Object.freeze(["DEFINITION", "THEOREM", "EQUATION", "GEOMETRY"]),
  [PROVENANCE.REFERENCE_GEOMETRY]: Object.freeze(["GEOMETRY"]),
  [PROVENANCE.PHYSICAL_MODEL_REFERENCE]: Object.freeze(["GEOMETRY", "STRUCTURE"]),
  [PROVENANCE.PHENOMENON_REFERENCE]: Object.freeze(["GEOMETRY", "STRUCTURE"]),
  [PROVENANCE.PCS_DERIVED_SKETCH]: Object.freeze(["GEOMETRY"]),
  [PROVENANCE.PCS_ANALOGY]: Object.freeze(["CORRESPONDENCE"]),
  [PROVENANCE.SIMULATION]: Object.freeze(["SIMULATED_VALUE"]),
  [PROVENANCE.OBSERVATION]: Object.freeze(["MEASURED_VALUE"]),
  [PROVENANCE.UNKNOWN]: Object.freeze([]),
});

/** Would this source license this kind of claim? */
export function canClaim(provenanceType, claimKind) {
  return (CLAIM_LICENCE[provenanceType] || []).includes(claimKind);
}

/**
 * Guard for the rule that matters most here: a theorem or equation claim may
 * only rest on paper evidence. Returns null when allowed, or the reason not.
 */
export function rejectUnlicensedClaim({ provenanceType, claimKind }) {
  if (canClaim(provenanceType, claimKind)) return null;
  if (claimKind === "THEOREM" || claimKind === "EQUATION") {
    return `${provenanceType} cannot establish a ${claimKind} claim; only PAPER_EVIDENCE can.`;
  }
  return `${provenanceType} does not license a ${claimKind} claim.`;
}

export function sourceRecord({
  sourceId, provenanceType, title = null, locator = null, note = null,
  visualLevel = null, available = true,
} = {}) {
  return Object.freeze({
    source_id: sourceId,
    provenance_type: provenanceType,
    title, locator, note,
    visual_level: visualLevel,
    // A source that is named but not present must say so, rather than being
    // silently treated as if it had been read.
    available,
  });
}
