/**
 * pcs-figure-evidence-validator.js — acceptance validator for figure evidence.
 *
 * Deliberately independent of the UI and of the extraction modules: it takes a
 * figure payload and decides whether the evidence behind it is complete. That
 * separation is the point. Whether a panel rendered without error says nothing
 * about whether the claim it displayed can be traced to a source, and the
 * previous coverage number was computed by the same code that produced the
 * figures, so it could only ever agree with itself.
 *
 * A figure is COMPLETE only if every condition below holds. Any one missing
 * makes it PARTIAL; nothing traceable at all makes it MISSING.
 */

export const EVIDENCE_STATE = Object.freeze({
  COMPLETE: "COMPLETE",
  PARTIAL: "PARTIAL",
  MISSING: "MISSING",
});

export const SUPPORT = Object.freeze({
  EXPLICIT: "EXPLICIT",   // stated by the source text or a formula
  DERIVED: "DERIVED",     // obtained from source data by a stated transformation
  INFERRED: "INFERRED",   // model inference or an incomplete reconstruction
  UNSUPPORTED: "UNSUPPORTED",
});

const present = (value) => value !== null && value !== undefined && value !== "";

/**
 * The eight conditions. Each returns null when satisfied, or the reason it is
 * not -- so a failure always says which requirement it missed.
 */
const CONDITIONS = [
  {
    id: "SOURCE_PAGE",
    check: (f) => (present(f.page) ? null : "no source page"),
  },
  {
    id: "SOURCE_CLAIM",
    check: (f) => (Array.isArray(f.source_claims) && f.source_claims.length ? null : "no source claim"),
  },
  {
    id: "CLAIM_SUPPORT_STATUS",
    check: (f) => {
      const claims = f.source_claims || [];
      const bad = claims.filter((claim) => !Object.values(SUPPORT).includes(claim.support));
      return bad.length ? `${bad.length} claim(s) without a valid support_status` : null;
    },
  },
  {
    id: "RECONSTRUCTION_METHOD",
    check: (f) => (present(f.reconstruction_method) && present(f.detection_method)
      ? null : "no reconstruction or detection method"),
  },
  {
    id: "LOCATABLE_PROVENANCE",
    check: (f) => {
      // Locatable means a reader can find it: a page plus either the sentence
      // it came from or a named section/equation.
      const locator = present(f.source_text) || present(f.section) || present(f.equation)
        || (f.source_claims || []).some((claim) => present(claim.source_text));
      return locator ? null : "provenance cannot be located in the document";
    },
  },
  {
    id: "GEOMETRY_EVIDENCE",
    check: (f) => {
      // If the cells came from page geometry, that geometry has to be kept.
      if (f.reconstruction_method !== "LAYOUT_RECONSTRUCTION") return null;
      const region = f.token_region;
      if (!region) return "geometry reconstruction without a token region";
      if (!present(region.page)) return "token region without a page";
      if (!(Number(region.token_count) > 0)) return "token region covering no tokens";
      if (!(Number(region.x_max) > Number(region.x_min))) return "token region has no horizontal extent";
      return null;
    },
  },
  {
    id: "NO_PHANTOM_CLAIM",
    check: (f) => {
      // A figure may not rest on a claim that carries no support at all.
      const phantom = (f.source_claims || []).filter((claim) => claim.support === SUPPORT.UNSUPPORTED && !present(claim.source_text));
      return phantom.length ? `${phantom.length} unsupported claim(s) with no source` : null;
    },
  },
  {
    id: "RELATION_LABELLED",
    check: (f) => {
      // Whatever the figure asserts must be labelled as stated or as derived.
      if (!present(f.support_status)) return "figure has no support_status";
      if (!Object.values(SUPPORT).includes(f.support_status)) return `invalid support_status ${f.support_status}`;
      return null;
    },
  },
];

/** Validates one figure payload. Never throws. */
export function validateFigureEvidence(payload) {
  const figure = payload || {};
  const failures = CONDITIONS
    .map((condition) => ({ id: condition.id, reason: condition.check(figure) }))
    .filter((result) => result.reason !== null);

  const satisfied = CONDITIONS.length - failures.length;
  // Some conditions pass vacuously on an empty payload (there are no claims to
  // be malformed, no geometry to be missing), so counting satisfied conditions
  // would rate a figure with nothing at all as PARTIAL. MISSING is decided by
  // whether anything traceable exists.
  const anythingTraceable = present(figure.page)
    || (Array.isArray(figure.source_claims) && figure.source_claims.length > 0)
    || present(figure.source_text) || present(figure.section)
    || present(figure.detection_method) || present(figure.reconstruction_method);
  const state = failures.length === 0 ? EVIDENCE_STATE.COMPLETE
    : anythingTraceable ? EVIDENCE_STATE.PARTIAL
      : EVIDENCE_STATE.MISSING;

  return Object.freeze({
    figure_id: figure.figure_id || null,
    entity: figure.symbol || null,
    evidence_state: state,
    evidence_complete: state === EVIDENCE_STATE.COMPLETE,
    conditions_satisfied: satisfied,
    conditions_total: CONDITIONS.length,
    failures: Object.freeze(failures.map((f) => Object.freeze({ ...f }))),
  });
}

/**
 * Claim accounting. `accepted` must equal explicit + derived + inferred, so a
 * claim cannot go missing between the extractor and the report.
 */
export function auditClaims(payloads) {
  const claims = (payloads || []).flatMap((payload) => payload?.source_claims || []);
  const count = (support) => claims.filter((claim) => claim.support === support).length;
  const explicit = count(SUPPORT.EXPLICIT), derived = count(SUPPORT.DERIVED);
  const inferred = count(SUPPORT.INFERRED), unsupported = count(SUPPORT.UNSUPPORTED);
  const accepted = explicit + derived + inferred;
  return Object.freeze({
    raw: claims.length, accepted, explicit, derived, inferred,
    rejected: unsupported,
    // Every claim must land in exactly one bucket.
    reconciles: accepted + unsupported === claims.length,
  });
}

/** Coverage across a set of figures, computed only from validator verdicts. */
export function evidenceCoverage(payloads) {
  const results = (payloads || []).map(validateFigureEvidence);
  const complete = results.filter((r) => r.evidence_state === EVIDENCE_STATE.COMPLETE).length;
  const partial = results.filter((r) => r.evidence_state === EVIDENCE_STATE.PARTIAL).length;
  const missing = results.filter((r) => r.evidence_state === EVIDENCE_STATE.MISSING).length;
  return Object.freeze({
    figures: results.length, complete, partial, missing,
    coverage_percent: results.length ? Math.round((complete / results.length) * 100) : 0,
    results: Object.freeze(results),
  });
}

/**
 * A scientific claim and the decision to draw it a particular way are separate
 * things. A DERIVED representation must never pull an EXPLICIT source claim
 * down with it.
 */
export function separateClaimFromRepresentation(payload) {
  const claims = payload?.source_claims || [];
  const representation = claims.filter((claim) => /grid|drawn|render|represent/i.test(claim.claim || ""));
  const scientific = claims.filter((claim) => !representation.includes(claim));
  return Object.freeze({
    scientific_claims: Object.freeze(scientific),
    representation_claims: Object.freeze(representation),
    scientific_support: scientific.some((c) => c.support === SUPPORT.EXPLICIT) ? SUPPORT.EXPLICIT
      : scientific.some((c) => c.support === SUPPORT.DERIVED) ? SUPPORT.DERIVED : null,
    representation_support: representation.length ? representation[0].support : null,
  });
}
