/**
 * Evidence-gated S5 structural scientific figures.
 *
 * This module converts the production mathematical profile into figure
 * specifications. It never solves equations and never creates numeric data.
 */

export const STRUCTURAL_FIGURE_SCHEMA = "pcs-s5-structural-figure-v1";
export const FIGURE_STATUS = Object.freeze({
  STRUCTURAL_RENDER: "STRUCTURAL_RENDER",
  DATA_RENDER: "DATA_RENDER",
  NUMERICAL_SOLUTION: "NUMERICAL_SOLUTION",
  COMPUTE_REQUIRED: "COMPUTE_REQUIRED",
});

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
    figure_id: `${graph.artifact.id}-s5-${type.toLowerCase().replace(/_/g, "-")}`,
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

  if (objectSet.has("MATRIX")) {
    const matrixEntry = (math.mathematical_objects || []).find((entry) => entry.value === "MATRIX");
    const ids = matrixEntry?.evidenceIds || [];
    const source = referencedEvidence(graph, ids).map((entry) => entry.excerpt).join(" ");
    const symbolMatch = source.match(/\b([A-Za-zρ])\s*\(\s*([A-Za-z])\s*,\s*([A-Za-z])\s*\)/);
    figures.push(makeFigure(graph, "MATRIX_TRANSFORMATION", "MATRIX / TRANSFORMATION", {
      symbol: symbolMatch?.[1] || "MATRIX",
      row_variable: symbolMatch?.[2] || "UNKNOWN",
      column_variable: symbolMatch?.[3] || "UNKNOWN",
      dimensions: "UNKNOWN",
      entries: "SOURCE VALUES NOT EXTRACTED",
      transformations: values(math.transformations),
      source_relation: source || "SOURCE-SUPPORTED MATRIX STRUCTURE",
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
