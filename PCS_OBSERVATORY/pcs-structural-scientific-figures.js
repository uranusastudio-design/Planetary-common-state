/**
 * Evidence-gated S5 structural scientific figures.
 *
 * This module converts the production mathematical profile into figure
 * specifications. It never solves equations and never creates numeric data.
 */

import {
  DIMENSION_KIND, ENTRY_KIND, STRUCTURE_TYPE, DISPLAY_STATE, FAILURE_STAGE, SUPPORT_STATUS,
  displayDimension, displayEntries, failureTrace,
} from "./pcs-math-structure-schema.js";

export const STRUCTURAL_FIGURE_SCHEMA = "pcs-s5-structural-figure-v1";

// Structure records that render as a matrix figure.
const MATRIX_STRUCTURE_TYPES = new Set([
  STRUCTURE_TYPE.MATRIX_SPACE, STRUCTURE_TYPE.SYMBOLIC_MATRIX,
  STRUCTURE_TYPE.BLOCK_MATRIX, STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX,
  STRUCTURE_TYPE.MATRIX_MULTIPLICATION,
]);

function matrixFigureType(record) {
  switch (record.structure_type) {
    case STRUCTURE_TYPE.BLOCK_MATRIX: return "BLOCK_OPERATOR_MATRIX";
    case STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX: return "GRADING_MATRIX";
    case STRUCTURE_TYPE.MATRIX_MULTIPLICATION: return "MATRIX_OPERATION";
    case STRUCTURE_TYPE.MATRIX_SPACE: return "MATRIX_SPACE";
    default: return "SYMBOLIC_MATRIX";
  }
}

function matrixFigureTitle(record) {
  const symbol = record.entity ? `${record.entity} — ` : "";
  switch (record.structure_type) {
    case STRUCTURE_TYPE.BLOCK_MATRIX: return `${symbol}BLOCK OPERATOR MATRIX`;
    case STRUCTURE_TYPE.DIAGONAL_BLOCK_MATRIX: return `${symbol}GRADING MATRIX`;
    case STRUCTURE_TYPE.MATRIX_MULTIPLICATION: return `${symbol}MATRIX MULTIPLICATION`;
    case STRUCTURE_TYPE.MATRIX_SPACE: return `${symbol}MATRIX SPACE`;
    default: return `${symbol}SYMBOLIC MATRIX`;
  }
}

function structureEvidenceIds(record) {
  return [...new Set((record.relations || []).flatMap((rel) => rel.evidenceIds || []).filter(Boolean))];
}
export const FIGURE_STATUS = Object.freeze({
  STRUCTURAL_RENDER: "STRUCTURAL_RENDER",
  DATA_RENDER: "DATA_RENDER",
  NUMERICAL_SOLUTION: "NUMERICAL_SOLUTION",
  COMPUTE_REQUIRED: "COMPUTE_REQUIRED",
  SUPPORT_REFUSED: "SUPPORT_REFUSED",
});

/**
 * The support levels a structural figure may be built from.
 *
 * pcs-math-structure-schema.js has stated "Figures may only use
 * EXPLICIT/DERIVED" since SUPPORT_STATUS was introduced, but until now nothing
 * enforced it: support_status was written into the figure payload and the
 * record was rendered regardless of it. An INFERRED reconstruction therefore
 * produced the same figure as an EXPLICIT one, distinguished only by a field
 * the reader had to notice.
 *
 * A stated rule with no guard is a convention, not a constraint.
 */
export const FIGURE_ELIGIBLE_SUPPORT = Object.freeze(new Set([
  SUPPORT_STATUS.EXPLICIT, SUPPORT_STATUS.DERIVED,
]));

const slug = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/**
 * A structure the gate refused. The refusal is a figure of its own rather than
 * a silent omission, matching how this module already reports extraction
 * failure: absence is never disguised as absence of data.
 *
 * The payload deliberately withholds the structure content. A refusal card
 * that still rendered the dimensions and cells would be the same figure with a
 * different title, which is exactly the situation this gate exists to end.
 */
function makeRefusalFigure(graph, record, ids) {
  const support = record.provenance?.support_status || null;
  const reason = support
    ? `SUPPORT_STATUS_${support}_NOT_FIGURE_ELIGIBLE`
    : "SUPPORT_STATUS_ABSENT";
  const evidence = referencedEvidence(graph, ids);
  return Object.freeze({
    schema_version: STRUCTURAL_FIGURE_SCHEMA,
    artifact_id: graph.artifact.id,
    figure_id: `${graph.artifact.id}-s5-support-refused${record.entity ? `-${slug(record.entity)}` : ""}`,
    figure_type: "SUPPORT_REFUSED",
    title: `${record.entity ? `${record.entity} — ` : ""}NOT RENDERED (${support || "NO SUPPORT STATUS"})`,
    render_status: FIGURE_STATUS.SUPPORT_REFUSED,
    data_render_status: "UNAVAILABLE",
    numerical_solution_status: "NOT_REQUESTED",
    payload: Object.freeze({
      symbol: record.entity || null,
      structure_type: record.structure_type || null,
      support_status: support,
      context_scope: record.provenance?.context_scope || null,
      context_ref: record.provenance?.context_ref || null,
      refusal_reason: reason,
      eligible_support: Object.freeze([...FIGURE_ELIGIBLE_SUPPORT]),
      // Withheld on purpose, and named so the omission is legible.
      withheld: Object.freeze([
        "dimension", "dimensions", "dimension_kind", "entry_schema", "entry_domain",
        "entry_kind", "cells", "entries", "source_relation", "transformations",
      ]),
      failure_trace: failureTrace({
        entity: record.entity || "structure",
        stage: FAILURE_STAGE.FIGURE_GENERATION,
        reason,
        page: evidence[0]?.page || null,
        equation: evidence[0]?.equation || null,
        detail: "A structural figure may be built only from EXPLICIT or DERIVED support. The record is preserved; only the figure is withheld.",
      }),
    }),
    evidence_ids: Object.freeze([...new Set(ids)]),
    provenance: Object.freeze(evidence),
  });
}

const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();
const values = (entries) => (entries || []).map((entry) => clean(entry.value)).filter(Boolean);
const evidenceIds = (entries) => [...new Set((entries || []).flatMap((entry) => entry.evidenceIds || []).filter(Boolean))];

function sourceVariables(graph) {
  return [...new Set((graph.nodes || [])
    .filter((node) => ["variable", "parameter"].includes(node.type))
    .map((node) => clean(node.label))
    .filter((label) => label && label.length <= 32))];
}

function equationRecord(entry, index, knownVariables) {
  const text = clean(entry.value);
  const lhs = clean(text.split("=")[0]).replace(/^[({\[\s]+|[)}\]\s]+$/g, "");
  const dependencies = knownVariables.filter((symbol) => symbol !== lhs && new RegExp(`(^|[^A-Za-z0-9_])${symbol.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^A-Za-z0-9_]|$)`).test(text));
  return {
    id: `equation-${index + 1}`,
    text,
    lhs: lhs && lhs.length <= 20 ? lhs : null,
    dependencies,
    evidence_ids: [...(entry.evidenceIds || [])],
  };
}

function referencedEvidence(graph, ids) {
  const wanted = new Set(ids);
  return (graph.evidence || []).filter((entry) => wanted.has(entry.id)).map((entry) => ({
    id: entry.id,
    page: entry.page || null,
    section: entry.section || null,
    equation: entry.equation || null,
    excerpt: clean(entry.originalText),
    source_status: entry.status || "UNKNOWN",
  }));
}

function makeFigure(graph, type, title, payload, ids, numericalStatus = FIGURE_STATUS.COMPUTE_REQUIRED) {
  return Object.freeze({
    schema_version: STRUCTURAL_FIGURE_SCHEMA,
    artifact_id: graph.artifact.id,
    figure_id: `${graph.artifact.id}-s5-${type.toLowerCase().replace(/_/g, "-")}${payload?.symbol ? `-${String(payload.symbol).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}` : ""}`,
    figure_type: type,
    title,
    render_status: FIGURE_STATUS.STRUCTURAL_RENDER,
    data_render_status: "UNAVAILABLE",
    numerical_solution_status: numericalStatus,
    payload: Object.freeze(payload),
    evidence_ids: Object.freeze([...new Set(ids)]),
    provenance: Object.freeze(referencedEvidence(graph, ids)),
  });
}

/** Build only figures supported by the existing production graph. */
export function buildStructuralScientificFiguresV1(graph) {
  const math = graph?.mathematicalRepresentation;
  if (!graph?.artifact?.id || !math) return Object.freeze([]);
  const objectSet = new Set(values(math.mathematical_objects).map((value) => value.toUpperCase()));
  const spaceSet = new Set(values(math.spaces).map((value) => value.toUpperCase()));
  const equations = (math.equations || []).filter((entry) => clean(entry.value) && entry.value !== "UNKNOWN").slice(0, 12);
  const variables = sourceVariables(graph);
  const figures = [];

  if (objectSet.has("FUNCTION") || equations.length) {
    const records = equations.map((entry, index) => equationRecord(entry, index, variables));
    const ids = [...new Set([...evidenceIds(equations), ...evidenceIds(math.mathematical_objects.filter((entry) => entry.value === "FUNCTION"))])];
    figures.push(makeFigure(graph, "FUNCTION_EQUATION_SYSTEM", "FUNCTION / EQUATION SYSTEM", {
      equations: records,
      variables,
      parameters: [...new Set((graph.nodes || []).filter((node) => node.type === "parameter").map((node) => clean(node.label)).filter(Boolean))],
      projection_label: String(math.dimensionality?.value || "UNKNOWN").toUpperCase() === "ND" ? "PROJECTED REPRESENTATION OF SOURCE VARIABLE DEPENDENCIES" : null,
    }, ids));
  }

  // Matrix figures come from extracted structure records, one figure per
  // distinct entity. Previously this block used .find() to take a single
  // "MATRIX" tag and then hardcoded dimensions:"UNKNOWN" and
  // entries:"SOURCE VALUES NOT EXTRACTED" -- neither was ever derived from
  // anything, so a paper stating "n x n matrices with matrix elements in A"
  // still rendered as UNKNOWN, and four distinct matrices (Q, gamma, H, a)
  // collapsed into one figure.
  const matrixStructures = (graph.mathStructures || []).filter((record) => MATRIX_STRUCTURE_TYPES.has(record.structure_type));
  for (const record of matrixStructures) {
    // The gate. A record whose support the source does not back is reported as
    // refused, not rendered and not dropped.
    if (!FIGURE_ELIGIBLE_SUPPORT.has(record.provenance?.support_status)) {
      figures.push(makeRefusalFigure(graph, record, structureEvidenceIds(record)));
      continue;
    }
    figures.push(makeFigure(graph, matrixFigureType(record), matrixFigureTitle(record), {
      symbol: record.entity,
      structure_type: record.structure_type,
      // Every field below reflects what extraction actually found. There is no
      // literal fallback: an absent dimension reports NOT SPECIFIED, and a
      // dimension the parser should have read but did not reports
      // EXTRACTION FAILED, with a trace saying where it failed.
      dimension: record.dimension || null,
      dimensions: displayDimension(record.dimension),
      dimension_kind: record.dimension?.kind || DIMENSION_KIND.UNSPECIFIED,
      entry_schema: record.entries?.schema || null,
      entry_domain: record.entries?.domain || null,
      entry_kind: record.entries?.kind || ENTRY_KIND.UNSPECIFIED,
      cells: record.entries?.cells || null,
      entries: displayEntries(record.entries),
      support_status: record.provenance?.support_status || null,
      context_scope: record.provenance?.context_scope || null,
      context_ref: record.provenance?.context_ref || null,
      source_relation: record.provenance?.normalized_expression || record.provenance?.source_text || null,
      failure_trace: record.failure_trace || null,
      // Phase K provenance: every figure answers what it is, where it came
      // from, how it was extracted, how confident we are, and which parts are
      // stated by the source versus derived by us.
      source_document: record.provenance?.source_document || null,
      page: record.provenance?.page ?? null,
      section: record.provenance?.section || null,
      equation: record.provenance?.equation || null,
      source_text: record.provenance?.source_text || null,
      normalized_expression: record.provenance?.normalized_expression || null,
      detection_method: record.provenance?.extraction_method || null,
      reconstruction_method: record.token_region ? "LAYOUT_RECONSTRUCTION" : "TEXT_RULE",
      numeric_confidence: record.provenance?.confidence ?? null,
      confidence: record.confidence || null,
      source_claims: record.source_claims || null,
      token_region: record.token_region || null,
      limitation: record.limitation || null,
      transformations: values(math.transformations),
    }, structureEvidenceIds(record)));
  }

  // The classifier tagged the paper as containing a matrix but structure
  // extraction produced nothing for it. That is a real extraction failure and
  // is reported as one -- not disguised as an absence of data in the source.
  if (objectSet.has("MATRIX") && !matrixStructures.length) {
    const matrixEntry = (math.mathematical_objects || []).find((entry) => entry.value === "MATRIX");
    const ids = matrixEntry?.evidenceIds || [];
    const evidence = referencedEvidence(graph, ids);
    figures.push(makeFigure(graph, "MATRIX_TRANSFORMATION", "MATRIX / TRANSFORMATION", {
      symbol: null,
      structure_type: null,
      dimension: null,
      dimensions: DISPLAY_STATE.EXTRACTION_FAILED,
      dimension_kind: DIMENSION_KIND.EXTRACTION_FAILED,
      entry_schema: null, entry_domain: null,
      entry_kind: ENTRY_KIND.EXTRACTION_FAILED,
      entries: DISPLAY_STATE.EXTRACTION_FAILED,
      support_status: null,
      source_relation: evidence.map((entry) => entry.excerpt).join(" ") || null,
      failure_trace: failureTrace({
        entity: "matrix", stage: FAILURE_STAGE.STRUCTURE_EXTRACTION,
        reason: "CLASSIFIER_TAGGED_MATRIX_BUT_NO_STRUCTURE_RECORD",
        page: evidence[0]?.page || null, equation: evidence[0]?.equation || null,
        detail: "The document was classified as containing a matrix, but no dimension, entry schema or cell layout could be recovered from the cited evidence.",
      }),
      transformations: values(math.transformations),
    }, ids));
  }

  const explicitAxes = values(math.coordinates);
  if (objectSet.has("PLANE") || explicitAxes.length || spaceSet.has("REAL_PLANE") || spaceSet.has("COMPLEX_PLANE")) {
    const ids = [...evidenceIds(math.coordinates), ...evidenceIds(math.spaces.filter((entry) => /PLANE/.test(entry.value)))];
    figures.push(makeFigure(graph, "MATHEMATICAL_PLANE", "MATHEMATICAL PLANE / AXES", {
      axes: explicitAxes.length ? explicitAxes : variables.slice(0, 2),
      source_space: values(math.spaces),
      dimensionality: math.dimensionality?.value || "UNKNOWN",
      projection_label: "PROJECTED REPRESENTATION",
    }, ids, "NOT_REQUESTED"));
  }

  if (["PHASE_SPACE", "STATE_SPACE", "PARAMETER_SPACE"].some((space) => spaceSet.has(space))) {
    const sourceSpaces = (math.spaces || []).filter((entry) => ["PHASE_SPACE", "STATE_SPACE", "PARAMETER_SPACE"].includes(entry.value));
    figures.push(makeFigure(graph, "STATE_PHASE_SPACE", "STATE / PHASE SPACE", {
      spaces: values(sourceSpaces),
      axes: variables.slice(0, 5),
      trajectories: "UNAVAILABLE — NO SOURCE NUMERIC TRAJECTORY SAMPLES",
      projection_label: "PROJECTED STRUCTURAL REPRESENTATION",
    }, evidenceIds(sourceSpaces)));
  }

  const supportedBehaviors = (graph.behaviors || []).filter((behavior) => ["ITERATION", "CONVERGENCE", "TRANSITION", "DECAY", "OSCILLATION"].includes(behavior.behavior_family?.value));
  if (supportedBehaviors.length) {
    const ids = [...new Set(supportedBehaviors.flatMap((behavior) => behavior.evidenceIds || []))];
    figures.push(makeFigure(graph, "ITERATION_CONVERGENCE", "ITERATION / CONVERGENCE STRUCTURE", {
      steps: supportedBehaviors.map((behavior, index) => ({
        id: behavior.behavior_id,
        label: behavior.behavior_family.value,
        operator: behavior.driver?.value && behavior.driver.value !== "UNKNOWN" ? behavior.driver.value : "SOURCE RELATION",
        order: index,
        evidence_ids: behavior.evidenceIds || [],
      })),
      interpolation: "NONE",
      physical_motion: false,
    }, ids));
  }

  return Object.freeze(figures);
}

const DATA_FIGURE_TYPES = Object.freeze({
  TIME_SERIES: "DATA_TIME_SERIES", XY_SERIES: "DATA_XY_SERIES", XYZ_SERIES: "DATA_XYZ_SERIES",
  TRAJECTORY: "DATA_TRAJECTORY", STATE_SPACE_SAMPLES: "DATA_STATE_SPACE",
  PARAMETER_SPACE_SAMPLES: "DATA_PARAMETER_SPACE", SCALAR_FIELD_SAMPLES: "DATA_SCALAR_FIELD",
  VECTOR_FIELD_SAMPLES: "DATA_VECTOR_FIELD", MATRIX: "DATA_MATRIX", TABULAR_NUMERIC_DATA: "DATA_TABLE",
});

function numericDatasetFigure(graph, dataset) {
  const type = DATA_FIGURE_TYPES[dataset.dataset_type];
  if (!type || dataset.source_status !== "SOURCE_DEFINED" || !dataset.values?.length || !dataset.source_evidence_id) return null;
  const evidence = graph.evidence?.find((entry) => entry.id === dataset.source_evidence_id);
  const provenance = evidence ? [{
    id: evidence.id, page: evidence.page || dataset.source_page || null,
    section: evidence.section || dataset.source_section || null, equation: null,
    excerpt: clean(evidence.originalText || dataset.provenance?.source_text),
    source_status: evidence.status || dataset.source_status,
  }] : [];
  if (!provenance.length) return null;
  return Object.freeze({
    schema_version: "pcs-s5-data-render-bridge-v1",
    artifact_id: graph.artifact.id,
    dataset_id: dataset.dataset_id,
    figure_id: `${graph.artifact.id}-s5-data-${dataset.dataset_id}`,
    figure_type: type,
    title: `${dataset.dataset_type.replace(/_/g, " ")} · ${dataset.dataset_id}`,
    render_status: FIGURE_STATUS.DATA_RENDER,
    data_render_status: "AVAILABLE",
    numerical_solution_status: "NOT_REQUESTED",
    payload: Object.freeze({
      variables: dataset.variables,
      independent_variable: dataset.independent_variable,
      values: dataset.values,
      units: dataset.units,
      coordinate_system: dataset.coordinate_system,
      spatial_support: dataset.spatial_support,
      temporal_support: dataset.temporal_support,
      uncertainty: dataset.uncertainty,
      interpolation: "NONE",
      smoothing: "NONE",
    }),
    evidence_ids: Object.freeze([dataset.source_evidence_id]),
    provenance: Object.freeze(provenance),
  });
}

/** Build DATA_RENDER figures only from valid source numeric datasets. */
export function buildDataScientificFiguresV1(graph) {
  if (!graph?.artifact?.id) return Object.freeze([]);
  return Object.freeze((graph.numericDatasets || []).map((dataset) => numericDatasetFigure(graph, dataset)).filter(Boolean));
}

if (typeof window !== "undefined") window.PCSStructuralScientificFigures = Object.freeze({ buildStructuralScientificFiguresV1, buildDataScientificFiguresV1, STRUCTURAL_FIGURE_SCHEMA, FIGURE_STATUS });
