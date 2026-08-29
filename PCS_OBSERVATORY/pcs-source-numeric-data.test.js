import test from "node:test";
import assert from "node:assert/strict";
import { DATASET_TYPE, extractSourceNumericDatasets } from "./pcs-source-numeric-data.js";
import { buildDataScientificFiguresV1 } from "./pcs-structural-scientific-figures.js";

function artifact(text, extra = {}) {
  return { id: extra.id || "numeric-paper", title: "Numeric paper", text, pages: extra.pages || [{ page: 4, text }], sections: extra.sections || [{ title: "3. Numeric Data", page: 4, text }] };
}

function block({ id = "series", type = "TIME_SERIES", metadata = "time_unit: s\ny_unit: m", columns = "t,y", rows = "0,1\n1,2" } = {}) {
  return `PCS_DATASET_BEGIN\ndataset_id: ${id}\ntype: ${type}\n${metadata}\ncolumns: ${columns}\n${rows}\nPCS_DATASET_END`;
}

test("explicit arrays preserve actual values as a deterministic trajectory", () => {
  const datasets = extractSourceNumericDatasets(artifact("t = [0,1,2,3]\nx = [0.0,0.8,1.4,1.7]\ny = [0.0,0.6,0.9,0.7]"));
  assert.equal(datasets.length, 1);
  assert.equal(datasets[0].dataset_type, DATASET_TYPE.TRAJECTORY);
  assert.deepEqual(datasets[0].values[2], { t: 2, x: 1.4, y: 0.9 });
  assert.equal(datasets[0].extraction_method, "EXPLICIT_NUMERIC_ARRAY_V1");
});

test("plain numeric table becomes XY source data with page provenance", () => {
  const datasets = extractSourceNumericDatasets(artifact("x,y\n-1,2\n0,3\n1,5"));
  assert.equal(datasets.length, 1);
  assert.equal(datasets[0].dataset_type, DATASET_TYPE.XY_SERIES);
  assert.equal(datasets[0].source_page, 4);
  assert.ok(datasets[0].source_evidence_id);
  assert.match(datasets[0].provenance.source_text, /x,y/);
});

test("source block maps time series, units, independent variable and provenance", () => {
  const [dataset] = extractSourceNumericDatasets(artifact(block()));
  assert.equal(dataset.dataset_type, DATASET_TYPE.TIME_SERIES);
  assert.equal(dataset.independent_variable, "t");
  assert.deepEqual(dataset.units, { t: "s", y: "m" });
  assert.equal(dataset.source_status, "SOURCE_DEFINED");
  assert.equal(dataset.provenance.evidence_id, dataset.source_evidence_id);
});

test("dataset section uses source offset rather than the last heading on the same page", () => {
  const source = block({ id: "first" });
  const text = `3.1 First Data\n${source}\n3.2 Second Data\nNo values here.`;
  const [dataset] = extractSourceNumericDatasets(artifact(text, { sections: [
    { title: "3.1 First Data", page: 4, offset: 0, text: source },
    { title: "3.2 Second Data", page: 4, offset: text.indexOf("3.2"), text: "No values here." },
  ] }));
  assert.equal(dataset.source_section, "3.1 First Data");
});

test("trajectory, state, parameter, scalar and vector sample types remain distinct", () => {
  const text = [
    block({ id: "tr", type: "TRAJECTORY", metadata: "coordinate_system: CARTESIAN_2D", columns: "t,x,y" }),
    block({ id: "state", type: "STATE_SPACE", columns: "state_id,K,D", rows: "S0,1,.3\nS1,.8,.2" }),
    block({ id: "parameter", type: "PARAMETER_SPACE", columns: "case_id,A,response", rows: "P1,.5,.8\nP2,1,.5" }),
    block({ id: "scalar", type: "SCALAR_FIELD", columns: "x,y,omega", rows: "0,0,2\n1,0,1" }),
    block({ id: "vector", type: "VECTOR_FIELD", columns: "x,y,u,v", rows: "0,0,0,1\n1,0,0,.5" }),
  ].join("\n");
  assert.deepEqual(extractSourceNumericDatasets(artifact(text)).map((dataset) => dataset.dataset_type), [
    DATASET_TYPE.TRAJECTORY, DATASET_TYPE.STATE_SPACE_SAMPLES, DATASET_TYPE.PARAMETER_SPACE_SAMPLES,
    DATASET_TYPE.SCALAR_FIELD_SAMPLES, DATASET_TYPE.VECTOR_FIELD_SAMPLES,
  ]);
});

test("missing values remain null and are never zero-filled", () => {
  const [dataset] = extractSourceNumericDatasets(artifact(block({ rows: "0,1\n1,NA\n2," })));
  assert.equal(dataset.values[1].y, null);
  assert.equal(dataset.values[2].y, null);
  assert.notEqual(dataset.values[1].y, 0);
});

test("source uncertainty is attached without inventing absent uncertainty", () => {
  const text = `${block({ id: "series" })}\nPCS_UNCERTAINTY_BEGIN\ndataset_id: series\nuncertainty_type: BENCHMARK_TOLERANCE\ny_uncertainty: 0.005 m\nPCS_UNCERTAINTY_END`;
  const [dataset] = extractSourceNumericDatasets(artifact(text));
  assert.deepEqual(dataset.uncertainty.y_uncertainty, { value: 0.005, unit: "m" });
  assert.equal(dataset.uncertainty.type, "BENCHMARK_TOLERANCE");
  assert.equal(dataset.uncertainty.x_uncertainty, undefined);
});

test("malformed source table is retained as malformed but cannot become DATA_RENDER", () => {
  const [dataset] = extractSourceNumericDatasets(artifact(block({ rows: "0,1\n1,2,3" })));
  assert.equal(dataset.source_status, "MALFORMED");
  const graph = { artifact: { id: "numeric-paper" }, numericDatasets: [dataset], evidence: [{ id: dataset.source_evidence_id, page: 4, originalText: dataset.provenance.source_text, status: dataset.source_status }] };
  assert.deepEqual(buildDataScientificFiguresV1(graph), []);
});

test("semantic-only trajectory text creates no numeric trajectory dataset", () => {
  const datasets = extractSourceNumericDatasets(artifact("The source-defined trajectory follows the state space, but no coordinates are supplied."));
  assert.deepEqual(datasets, []);
});

test("valid dataset produces DATA_RENDER with point-level source evidence and no interpolation", () => {
  const [dataset] = extractSourceNumericDatasets(artifact(block({ id: "trajectory", type: "TRAJECTORY", columns: "t,x,y", rows: "0,0,0\n1,.5,.8" })));
  const graph = { artifact: { id: "numeric-paper" }, numericDatasets: [dataset], evidence: [{ id: dataset.source_evidence_id, page: 4, section: "3. Numeric Data", originalText: dataset.provenance.source_text, status: dataset.source_status }] };
  const [figure] = buildDataScientificFiguresV1(graph);
  assert.equal(figure.render_status, "DATA_RENDER");
  assert.equal(figure.data_render_status, "AVAILABLE");
  assert.equal(figure.payload.interpolation, "NONE");
  assert.deepEqual(figure.evidence_ids, [dataset.source_evidence_id]);
  assert.equal(figure.payload.values[1].y, 0.8);
});
