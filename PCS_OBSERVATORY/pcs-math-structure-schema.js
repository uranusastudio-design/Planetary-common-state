/**
 * pcs-math-structure-schema.js — semantic states for extracted mathematical structure.
 *
 * Exists because the previous representation could only say UNKNOWN. That single
 * word was doing the work of at least eight different claims, and in the figure
 * generator it was not even a claim -- it was a string literal that no extraction
 * ever wrote to. The distinctions below are the point of this module:
 *
 *   a source that says "n x n"        is SYMBOLIC, not unknown
 *   a source that says nothing        is UNSPECIFIED, not a failure
 *   a parser that should have read it and did not is EXTRACTION_FAILED
 *   an operator-valued entry          is a value, not a missing number
 *
 * Nothing here infers or invents. Every state is either read from the source or
 * is an explicit admission that it was not.
 */

/** How a dimension is known. Never collapse these into "UNKNOWN". */
export const DIMENSION_KIND = Object.freeze({
  NUMERIC: "NUMERIC",                             // 2 x 2, 3 x 3
  SYMBOLIC: "SYMBOLIC",                           // n x n, m x n
  PARAMETRIC: "PARAMETRIC",                       // N(lambda) x N(lambda)
  UNSPECIFIED: "UNSPECIFIED",                     // the source genuinely does not say
  EXTRACTION_INCOMPLETE: "EXTRACTION_INCOMPLETE", // partially recovered
  EXTRACTION_FAILED: "EXTRACTION_FAILED",         // source has it, parser did not get it
});

/** What a matrix cell holds. A non-numeric entry is still an entry. */
export const ENTRY_KIND = Object.freeze({
  NUMERIC: "NUMERIC",
  SYMBOLIC: "SYMBOLIC",
  OPERATOR: "OPERATOR",
  ADJOINT_OPERATOR: "ADJOINT_OPERATOR",
  ALGEBRA_ELEMENT: "ALGEBRA_ELEMENT",
  IDENTITY: "IDENTITY",
  ZERO: "ZERO",
  EXPRESSION: "EXPRESSION",
  BLOCK: "BLOCK",
  UNSPECIFIED: "UNSPECIFIED",
  EXTRACTION_FAILED: "EXTRACTION_FAILED",
});

/** How strongly the source backs a claim. Figures may only use EXPLICIT/DERIVED. */
export const SUPPORT_STATUS = Object.freeze({
  EXPLICIT: "EXPLICIT",       // written in the paper
  DERIVED: "DERIVED",         // follows directly and safely from explicit source structure
  INFERRED: "INFERRED",       // model inference; must be labelled wherever shown
  UNSUPPORTED: "UNSUPPORTED", // no source backing; barred from source-supported figures
});

/**
 * Where a statement holds. This is what stops a theorem hypothesis being
 * promoted into a global property -- "Theorem 1. For a in Mat_n(A), assume
 * a^2 = I" does NOT mean a always squares to the identity.
 */
export const CONTEXT_SCOPE = Object.freeze({
  GLOBAL_DEFINITION: "GLOBAL_DEFINITION",
  SECTION_ASSUMPTION: "SECTION_ASSUMPTION",
  THEOREM_HYPOTHESIS: "THEOREM_HYPOTHESIS",
  PROPOSITION_HYPOTHESIS: "PROPOSITION_HYPOTHESIS",
  PROOF_LOCAL: "PROOF_LOCAL",
  DERIVED_RESULT: "DERIVED_RESULT",
});

/** Relation predicates. Typed, so downstream never re-parses a string. */
export const PREDICATE = Object.freeze({
  EQUALS: "EQUALS",
  MEMBER_OF: "MEMBER_OF",
  SUBSET_OF: "SUBSET_OF",
  MAPS_TO: "MAPS_TO",
  DIRECT_SUM: "DIRECT_SUM",
  TENSOR_PRODUCT: "TENSOR_PRODUCT",
  COMMUTATOR: "COMMUTATOR",
  ANTICOMMUTATOR: "ANTICOMMUTATOR",
  ACTS_ON: "ACTS_ON",
  DECOMPOSES_INTO: "DECOMPOSES_INTO",
  HAS_ENTRIES: "HAS_ENTRIES",
});

export const STRUCTURE_TYPE = Object.freeze({
  MATRIX_SPACE: "MATRIX_SPACE",
  SYMBOLIC_MATRIX: "SYMBOLIC_MATRIX",
  BLOCK_MATRIX: "BLOCK_MATRIX",
  DIAGONAL_BLOCK_MATRIX: "DIAGONAL_BLOCK_MATRIX",
  DIRECT_SUM: "DIRECT_SUM",
  GRADED_SPACE: "GRADED_SPACE",
  MATRIX_MULTIPLICATION: "MATRIX_MULTIPLICATION",
  OPERATOR_RELATION: "OPERATOR_RELATION",
});

/** States a viewer may see. Kept separate so no code can print a bare "UNKNOWN". */
export const DISPLAY_STATE = Object.freeze({
  NOT_SPECIFIED: "NOT SPECIFIED",
  NOT_PROVIDED: "NOT PROVIDED",
  NOT_APPLICABLE: "NOT APPLICABLE",
  EXTRACTION_INCOMPLETE: "EXTRACTION INCOMPLETE",
  EXTRACTION_FAILED: "EXTRACTION FAILED",
  UNSUPPORTED: "UNSUPPORTED",
});

const text = (value) => (typeof value === "string" ? value.trim() : "");

/**
 * Provenance for every entity, structure and relation. `sourceText` is the
 * verbatim span the claim came from, so any figure node can be traced back to
 * the page and sentence that justifies it.
 */
export function provenance({
  sourceDocument = null, page = null, section = null, equation = null,
  sourceText = "", normalizedExpression = "", extractionMethod = "PATTERN",
  confidence = null, supportStatus = SUPPORT_STATUS.EXPLICIT,
  contextScope = CONTEXT_SCOPE.GLOBAL_DEFINITION, contextRef = null,
} = {}) {
  return Object.freeze({
    source_document: sourceDocument, page, section, equation,
    source_text: text(sourceText), normalized_expression: text(normalizedExpression),
    extraction_method: extractionMethod,
    confidence: Number.isFinite(confidence) ? confidence : null,
    support_status: supportStatus,
    context_scope: contextScope,
    // Which theorem/proposition/section the scope refers to, e.g. "Theorem 1".
    context_ref: contextRef,
  });
}

/**
 * A dimension that can express "n x n" as readily as "2 x 2".
 * Deliberately never requires an integer -- that requirement is what forced
 * symbolic dimensions to be discarded.
 */
export function dimension({ kind, rows = null, columns = null, failureReason = null } = {}) {
  const side = (value) => {
    if (value === null || value === undefined) return null;
    if (typeof value === "number" && Number.isFinite(value)) return Object.freeze({ value, expression: String(value) });
    const expression = text(value);
    if (!expression) return null;
    const numeric = Number(expression);
    return Object.freeze(Number.isFinite(numeric)
      ? { value: numeric, expression }
      : { value: null, expression });
  };
  return Object.freeze({
    kind: kind || DIMENSION_KIND.UNSPECIFIED,
    rows: side(rows), columns: side(columns),
    failure_reason: failureReason,
  });
}

/** Convenience: "n x n" -> SYMBOLIC, "2 x 2" -> NUMERIC. */
export function dimensionFromPair(rows, columns) {
  const numeric = [rows, columns].every((value) => Number.isFinite(Number(value)) && text(String(value)) !== "");
  return dimension({ kind: numeric ? DIMENSION_KIND.NUMERIC : DIMENSION_KIND.SYMBOLIC, rows, columns });
}

/**
 * How the cells of a matrix are described. A schema ("a_ij") plus a domain
 * ("A") is a complete, source-supported answer -- it is not a missing value.
 */
export function entrySchema({ kind, schema = null, domain = null, cells = null, failureReason = null } = {}) {
  return Object.freeze({
    kind: kind || ENTRY_KIND.UNSPECIFIED,
    schema: text(schema) || null,   // e.g. "a_ij"
    domain: text(domain) || null,   // e.g. "A"
    // Explicit cells when the source lays them out, as [[c00, c01], [c10, c11]].
    cells: cells ? Object.freeze(cells.map((row) => Object.freeze([...row]))) : null,
    failure_reason: failureReason,
  });
}

export function entryCell({ kind, expression = "", note = null } = {}) {
  return Object.freeze({ kind: kind || ENTRY_KIND.UNSPECIFIED, expression: text(expression), note });
}

export function relation({ subject, predicate, object, operands = null, prov } = {}) {
  return Object.freeze({
    subject: text(subject), predicate, object: text(object),
    operands: operands ? Object.freeze([...operands]) : null,
    provenance: prov,
  });
}

export function entity({ symbol, type, subtypes = [], properties = {}, prov } = {}) {
  return Object.freeze({
    symbol: text(symbol), type, subtypes: Object.freeze([...subtypes]),
    properties: Object.freeze({ ...properties }), provenance: prov,
  });
}

/** Per-figure confidence, split so a partial entry cannot mask a solid structure. */
export const CONFIDENCE = Object.freeze({ HIGH: "HIGH", PARTIAL: "PARTIAL", LOW: "LOW", NONE: "NONE" });

export function structure({
  structureType, entitySymbol, dimension: dim = null, entries = null, relations = [],
  prov, failureTrace = null, sourceClaims = null, confidence = null, limitation = null, tokenRegion = null,
} = {}) {
  return Object.freeze({
    structure_type: structureType, entity: text(entitySymbol),
    dimension: dim, entries, relations: Object.freeze([...relations]),
    provenance: prov,
    // Each source claim kept separately: merging them yields a summary that
    // cannot be traced back to the sentence justifying any one part.
    source_claims: sourceClaims ? Object.freeze(sourceClaims.map((claim) => Object.freeze({ ...claim }))) : null,
    // Split confidences, so a partially recovered entry never downgrades a
    // structure and dimension that were read cleanly.
    confidence: Object.freeze({
      structure: confidence?.structure || CONFIDENCE.NONE,
      dimension: confidence?.dimension || CONFIDENCE.NONE,
      entry: confidence?.entry || CONFIDENCE.NONE,
      relation: confidence?.relation || CONFIDENCE.NONE,
      provenance: confidence?.provenance || CONFIDENCE.NONE,
    }),
    // A known, stated shortcoming of this record -- shown, not rounded away.
    limitation,
    // Exact glyph region, so provenance reaches past the page number.
    token_region: tokenRegion ? Object.freeze({ ...tokenRegion }) : null,
    // Populated whenever any part of this record is incomplete or failed, so
    // "why does it not know?" is always answerable.
    failure_trace: failureTrace,
  });
}

/**
 * The only sanctioned way to turn an incomplete state into viewer-facing text.
 * There is no branch that yields "UNKNOWN": callers must pass a real state.
 */
export function displayDimension(dim) {
  if (!dim) return DISPLAY_STATE.NOT_SPECIFIED;
  switch (dim.kind) {
    case DIMENSION_KIND.NUMERIC:
    case DIMENSION_KIND.SYMBOLIC:
    case DIMENSION_KIND.PARAMETRIC: {
      const rows = dim.rows?.expression, columns = dim.columns?.expression;
      return rows && columns ? `${rows} × ${columns}` : DISPLAY_STATE.EXTRACTION_INCOMPLETE;
    }
    case DIMENSION_KIND.EXTRACTION_INCOMPLETE: return DISPLAY_STATE.EXTRACTION_INCOMPLETE;
    case DIMENSION_KIND.EXTRACTION_FAILED: return DISPLAY_STATE.EXTRACTION_FAILED;
    default: return DISPLAY_STATE.NOT_SPECIFIED;
  }
}

export function displayEntries(entries) {
  if (!entries) return DISPLAY_STATE.NOT_SPECIFIED;
  if (entries.kind === ENTRY_KIND.EXTRACTION_FAILED) return DISPLAY_STATE.EXTRACTION_FAILED;
  if (entries.kind === ENTRY_KIND.UNSPECIFIED && !entries.schema && !entries.cells) return DISPLAY_STATE.NOT_SPECIFIED;
  if (entries.schema && entries.domain) return `${entries.schema} ∈ ${entries.domain}`;
  if (entries.schema) return entries.schema;
  if (entries.cells) return "SOURCE-LAID-OUT CELLS";
  return DISPLAY_STATE.EXTRACTION_INCOMPLETE;
}

/** Records why something is not known, at the stage where it became unknown. */
export function failureTrace({ entity: subject, stage, reason, page = null, equation = null, detail = null } = {}) {
  return Object.freeze({ entity: text(subject), stage, reason, source_page: page, source_equation: equation, detail });
}

export const FAILURE_STAGE = Object.freeze({
  TEXT_EXTRACTION: "TEXT_EXTRACTION",
  RELATION_PARSE: "RELATION_PARSE",
  ENTITY_LINKING: "ENTITY_LINKING",
  STRUCTURE_EXTRACTION: "STRUCTURE_EXTRACTION",
  MATRIX_LAYOUT_RECONSTRUCTION: "MATRIX_LAYOUT_RECONSTRUCTION",
  FIGURE_GENERATION: "FIGURE_GENERATION",
});
