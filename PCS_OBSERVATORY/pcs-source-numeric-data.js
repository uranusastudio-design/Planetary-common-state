/** Deterministic, provenance-preserving extraction of source-defined numeric data. */
export const SOURCE_NUMERIC_DATA_SCHEMA = "pcs-source-numeric-dataset-v1";

export const DATASET_TYPE = Object.freeze({
  TIME_SERIES: "TIME_SERIES", XY_SERIES: "XY_SERIES", XYZ_SERIES: "XYZ_SERIES",
  TRAJECTORY: "TRAJECTORY", STATE_SPACE_SAMPLES: "STATE_SPACE_SAMPLES",
  PARAMETER_SPACE_SAMPLES: "PARAMETER_SPACE_SAMPLES", SCALAR_FIELD_SAMPLES: "SCALAR_FIELD_SAMPLES",
  VECTOR_FIELD_SAMPLES: "VECTOR_FIELD_SAMPLES", MATRIX: "MATRIX",
  TABULAR_NUMERIC_DATA: "TABULAR_NUMERIC_DATA", UNKNOWN: "UNKNOWN",
});

const SOURCE_TYPE_MAP = Object.freeze({
  TIME_SERIES: DATASET_TYPE.TIME_SERIES, XY_SERIES: DATASET_TYPE.XY_SERIES,
  XYZ_SERIES: DATASET_TYPE.XYZ_SERIES, TRAJECTORY: DATASET_TYPE.TRAJECTORY,
  STATE_SPACE: DATASET_TYPE.STATE_SPACE_SAMPLES, STATE_SPACE_SAMPLES: DATASET_TYPE.STATE_SPACE_SAMPLES,
  PARAMETER_SPACE: DATASET_TYPE.PARAMETER_SPACE_SAMPLES, PARAMETER_SPACE_SAMPLES: DATASET_TYPE.PARAMETER_SPACE_SAMPLES,
  SCALAR_FIELD: DATASET_TYPE.SCALAR_FIELD_SAMPLES, SCALAR_FIELD_SAMPLES: DATASET_TYPE.SCALAR_FIELD_SAMPLES,
  VECTOR_FIELD: DATASET_TYPE.VECTOR_FIELD_SAMPLES, VECTOR_FIELD_SAMPLES: DATASET_TYPE.VECTOR_FIELD_SAMPLES,
  MATRIX: DATASET_TYPE.MATRIX, TABULAR_NUMERIC_DATA: DATASET_TYPE.TABULAR_NUMERIC_DATA,
  ITERATION_CONVERGENCE: DATASET_TYPE.XY_SERIES,
});

const clean = (value) => String(value == null ? "" : value).replace(/\r/g, "").trim();
const normalize = (value) => clean(value).replace(/\s+/g, " ");
const numericPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;
const parseCell = (value) => {
  const source = clean(value);
  if (!source || /^(?:NA|N\/A|NULL|MISSING|—|-)$/i.test(source)) return null;
  return numericPattern.test(source) ? Number(source) : source;
};

function stableId(prefix, value) {
  let hash = 2166136261;
  const input = `${prefix}:${value}`;
  for (let index = 0; index < input.length; index += 1) hash = Math.imul(hash ^ input.charCodeAt(index), 16777619);
  return `${prefix}-${(hash >>> 0).toString(36)}`;
}

function pageAndSection(artifact, sourceText, fallbackPage = null) {
  const marker = normalize(sourceText).slice(0, 120);
  const page = (artifact.pages || []).find((entry) => normalize(entry.text).includes(marker))?.page || fallbackPage;
  const sourceOffset = String(artifact.text || "").indexOf(sourceText);
  const section = sourceOffset >= 0
    ? [...(artifact.sections || [])].filter((entry) => Number.isFinite(entry.offset) && entry.offset <= sourceOffset).sort((left, right) => right.offset - left.offset)[0]
    : [...(artifact.sections || [])].reverse().find((entry) => normalize(`${entry.title || ""} ${entry.text || ""}`).includes(marker.slice(0, 40)));
  return { page: page || null, section: section?.title || null };
}

function parseMetadata(lines) {
  const metadata = {};
  for (const line of lines) {
    const match = clean(line).match(/^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.+)$/);
    if (match) metadata[match[1]] = clean(match[2]);
  }
  return metadata;
}

function inferType(columns, sourceType = null) {
  const mapped = SOURCE_TYPE_MAP[String(sourceType || "").toUpperCase()];
  if (mapped) return mapped;
  const names = columns.map((name) => name.toLowerCase());
  if ((names.includes("t") || names.includes("time")) && names.includes("x") && names.includes("y")) return DATASET_TYPE.TRAJECTORY;
  if (names.includes("t") || names.includes("time")) return DATASET_TYPE.TIME_SERIES;
  if (names.includes("x") && names.includes("y") && names.includes("z")) return DATASET_TYPE.XYZ_SERIES;
  if (names.includes("x") && names.includes("y")) return DATASET_TYPE.XY_SERIES;
  return DATASET_TYPE.TABULAR_NUMERIC_DATA;
}

function unitsFor(columns, metadata) {
  return Object.freeze(Object.fromEntries(columns.map((name) => {
    const temporal = /^(?:t|time)$/i.test(name) ? metadata.time_unit : null;
    const position = /^(?:x|y|z)$/i.test(name) ? metadata.position_unit : null;
    const iteration = /^(?:n|iteration)$/i.test(name) ? metadata.iteration_unit : null;
    const namedValue = metadata.value_name === name ? metadata.value_unit : null;
    return [name, metadata[`${name}_unit`] || temporal || position || iteration || namedValue || metadata.unit || null];
  })));
}

function independentVariable(type, columns, metadata) {
  if (metadata.independent_variable && columns.includes(metadata.independent_variable)) return metadata.independent_variable;
  if ([DATASET_TYPE.TIME_SERIES, DATASET_TYPE.TRAJECTORY].includes(type)) return columns.find((name) => /^(?:t|time)$/i.test(name)) || null;
  if ([DATASET_TYPE.XY_SERIES, DATASET_TYPE.XYZ_SERIES].includes(type)) return columns.find((name) => /^x$/i.test(name)) || columns[0] || null;
  return null;
}

function makeDataset({ artifact, id, sourceType, columns, rows, sourceText, method, metadata = {}, fallbackPage = null, malformedRows = [] }) {
  const location = pageAndSection(artifact, sourceText, fallbackPage);
  const type = inferType(columns, sourceType);
  const units = unitsFor(columns, metadata);
  const evidenceId = stableId("evidence", `${artifact.id}:numeric:${id}:${sourceText}`);
  const valid = columns.length >= 2 && rows.length > 0 && malformedRows.length === 0;
  return Object.freeze({
    schema_version: SOURCE_NUMERIC_DATA_SCHEMA,
    dataset_id: id,
    artifact_id: artifact.id,
    source_page: location.page,
    source_section: location.section,
    source_evidence_id: evidenceId,
    dataset_type: type,
    source_dataset_type: sourceType || "UNKNOWN",
    variables: Object.freeze(columns.map((name) => Object.freeze({ name, unit: units[name], role: name === independentVariable(type, columns, metadata) ? "INDEPENDENT" : "DEPENDENT" }))),
    independent_variable: independentVariable(type, columns, metadata),
    values: Object.freeze(rows.map((row) => Object.freeze({ ...row }))),
    units,
    coordinate_system: metadata.coordinate_system || "UNKNOWN",
    spatial_support: metadata.spatial_support || metadata.spatial_domain || "UNKNOWN",
    temporal_support: Object.freeze({ time: metadata.time ?? null, unit: metadata.time_unit || null, range: metadata.temporal_support || null }),
    uncertainty: Object.freeze({}),
    provenance: Object.freeze({ artifact_id: artifact.id, page: location.page, section: location.section, evidence_id: evidenceId, source_text: sourceText, table_reference: metadata.table_reference || null, extraction_method: method }),
    extraction_method: method,
    source_status: valid ? "SOURCE_DEFINED" : "MALFORMED",
    malformed_rows: Object.freeze([...malformedRows]),
  });
}

function parseRows(lines, columns) {
  const rows = [], malformedRows = [];
  for (const raw of lines) {
    const line = clean(raw);
    if (!line || /^PCS_/.test(line) || /^[A-Za-z][A-Za-z0-9_]*\s*:/.test(line)) continue;
    const cells = line.split(",").map(parseCell);
    if (cells.length !== columns.length) { malformedRows.push(line); continue; }
    rows.push(Object.fromEntries(columns.map((name, index) => [name, cells[index]])));
  }
  return { rows, malformedRows };
}

function parseDatasetBlocks(artifact) {
  const datasets = [];
  const regex = /PCS_DATASET_BEGIN([\s\S]*?)PCS_DATASET_END/g;
  let match;
  while ((match = regex.exec(String(artifact.text || "")))) {
    const sourceText = `PCS_DATASET_BEGIN${match[1]}PCS_DATASET_END`;
    const lines = match[1].split("\n");
    const metadata = parseMetadata(lines);
    const columns = clean(metadata.columns).split(",").map(clean).filter(Boolean);
    const columnLine = lines.findIndex((line) => /^\s*columns\s*:/i.test(line));
    const parsed = parseRows(columnLine >= 0 ? lines.slice(columnLine + 1) : [], columns);
    const id = metadata.dataset_id || stableId("dataset", `${artifact.id}:${sourceText}`);
    datasets.push(makeDataset({ artifact, id, sourceType: metadata.type, columns, rows: parsed.rows, sourceText, method: "PCS_EXPLICIT_DATASET_BLOCK_V1", metadata, malformedRows: parsed.malformedRows }));
  }
  return datasets;
}

function parseExplicitArrays(artifact, occupiedText) {
  const datasets = [];
  for (const page of artifact.pages || [{ page: null, text: artifact.text || "" }]) {
    let text = String(page.text || "");
    for (const block of occupiedText) text = text.replace(block, "");
    const assignments = [];
    const regex = /^\s*([A-Za-z][A-Za-z0-9_]*)\s*=\s*\[([^\]]+)\]\s*$/gm;
    let match;
    while ((match = regex.exec(text))) {
      const values = match[2].split(",").map(parseCell);
      if (values.length >= 2 && values.every((value) => typeof value === "number" || value === null)) assignments.push({ name: match[1], values, source: match[0] });
    }
    if (assignments.length < 2 || !assignments.every((entry) => entry.values.length === assignments[0].values.length)) continue;
    const columns = assignments.map((entry) => entry.name);
    const rows = assignments[0].values.map((_, rowIndex) => Object.fromEntries(assignments.map((entry) => [entry.name, entry.values[rowIndex]])));
    const sourceText = assignments.map((entry) => entry.source).join("\n");
    datasets.push(makeDataset({ artifact, id: stableId("array-dataset", `${artifact.id}:${page.page}:${sourceText}`), columns, rows, sourceText, method: "EXPLICIT_NUMERIC_ARRAY_V1", fallbackPage: page.page }));
  }
  return datasets;
}

function parsePlainTables(artifact, occupiedText) {
  const datasets = [];
  for (const page of artifact.pages || [{ page: null, text: artifact.text || "" }]) {
    let text = String(page.text || "");
    for (const block of occupiedText) text = text.replace(block, "");
    const lines = text.split("\n");
    for (let index = 0; index < lines.length - 2; index += 1) {
      const header = clean(lines[index]);
      if (!/^[A-Za-z][A-Za-z0-9_]*(?:\s*,\s*[A-Za-z][A-Za-z0-9_]*)+$/.test(header)) continue;
      const columns = header.split(",").map(clean);
      const rowLines = [];
      for (let rowIndex = index + 1; rowIndex < lines.length; rowIndex += 1) {
        const line = clean(lines[rowIndex]);
        if (!line || !line.includes(",")) break;
        rowLines.push(line);
      }
      const parsed = parseRows(rowLines, columns);
      if (parsed.rows.length < 2) continue;
      const sourceText = [header, ...rowLines].join("\n");
      datasets.push(makeDataset({ artifact, id: stableId("table-dataset", `${artifact.id}:${page.page}:${sourceText}`), columns, rows: parsed.rows, sourceText, method: "EXPLICIT_NUMERIC_TABLE_V1", fallbackPage: page.page, malformedRows: parsed.malformedRows }));
      index += rowLines.length;
    }
  }
  return datasets;
}

function applyUncertainty(artifact, datasets) {
  const byId = new Map(datasets.map((dataset) => [dataset.dataset_id, dataset]));
  const regex = /PCS_UNCERTAINTY_BEGIN([\s\S]*?)PCS_UNCERTAINTY_END/g;
  let match;
  while ((match = regex.exec(String(artifact.text || "")))) {
    let activeId = null;
    for (const raw of match[1].split("\n")) {
      const pair = clean(raw).match(/^([A-Za-z][A-Za-z0-9_]*)\s*:\s*(.+)$/);
      if (!pair) continue;
      if (pair[1] === "dataset_id") { activeId = pair[2]; continue; }
      const dataset = byId.get(activeId);
      if (!dataset) continue;
      const uncertainty = { ...dataset.uncertainty };
      if (pair[1] === "uncertainty_type") uncertainty.type = pair[2];
      else {
        const valueMatch = pair[2].match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(.*)$/);
        uncertainty[pair[1]] = valueMatch ? { value: Number(valueMatch[1]), unit: clean(valueMatch[2]) || null } : { value: null, unit: null, source_text: pair[2] };
      }
      const replacement = Object.freeze({ ...dataset, uncertainty: Object.freeze(uncertainty) });
      byId.set(activeId, replacement);
    }
  }
  return datasets.map((dataset) => byId.get(dataset.dataset_id) || dataset);
}

export function extractSourceNumericDatasets(artifact) {
  if (!artifact?.id) return Object.freeze([]);
  const blockTexts = [];
  String(artifact.text || "").replace(/PCS_DATASET_BEGIN[\s\S]*?PCS_DATASET_END/g, (block) => { blockTexts.push(block); return block; });
  const datasets = [...parseDatasetBlocks(artifact), ...parseExplicitArrays(artifact, blockTexts), ...parsePlainTables(artifact, blockTexts)];
  const unique = [...new Map(datasets.map((dataset) => [dataset.dataset_id, dataset])).values()];
  return Object.freeze(applyUncertainty(artifact, unique));
}

if (typeof window !== "undefined") window.PCSSourceNumericData = Object.freeze({ SOURCE_NUMERIC_DATA_SCHEMA, DATASET_TYPE, extractSourceNumericDatasets });
