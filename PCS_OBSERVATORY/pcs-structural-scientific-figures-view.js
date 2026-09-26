/* @pcs-interface admitted-representation — semantic-core decides admission (semantic-core/pcs-representation-admission.js);
 * this file draws only objects carrying an ADMITTED admission token and never decides admission itself.
 * Declared in scripts/lane-guard.mjs INTERFACES; removing this marker makes a cross-lane change foreign again. */
const NS = "http://www.w3.org/2000/svg";
const el = (name, attrs = {}) => { const node = document.createElementNS(NS, name); Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value))); return node; };
const html = (name, className, text) => { const node = document.createElement(name); if (className) node.className = className; if (text != null) node.textContent = text; return node; };
const short = (value, length = 74) => String(value || "UNKNOWN").replace(/\s+/g, " ").slice(0, length);

function svgText(svg, x, y, text, className, anchor = "start") {
  const node = el("text", { x, y, class: className, "text-anchor": anchor }); node.textContent = text; svg.append(node); return node;
}

function line(svg, x1, y1, x2, y2, className = "pcs-s5-link") { svg.append(el("line", { x1, y1, x2, y2, class: className, "marker-end": "url(#pcs-s5-arrow)" })); }
function baseSvg(label) {
  const svg = el("svg", { viewBox: "0 0 1000 590", role: "img", "aria-label": label, preserveAspectRatio: "xMidYMid meet" });
  const defs = el("defs"); const marker = el("marker", { id: "pcs-s5-arrow", viewBox: "0 0 10 10", refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }); marker.append(el("path", { d: "M 0 0 L 10 5 L 0 10 z", class: "pcs-s5-arrow" })); defs.append(marker); svg.append(defs); return svg;
}

function renderFunction(figure) {
  const svg = baseSvg("Source equation system and variable dependency graph");
  const equations = figure.payload.equations.slice(0, 7); const variables = figure.payload.variables.slice(0, 9);
  svgText(svg, 48, 48, "SOURCE EQUATIONS", "pcs-s5-heading"); svgText(svg, 620, 48, "VARIABLE DEPENDENCIES", "pcs-s5-heading");
  equations.forEach((equation, index) => {
    const y = 90 + index * 66; svg.append(el("path", { d: `M48 ${y-26} H548 V${y+24} H48 Z`, class: "pcs-s5-equation-band" }));
    svgText(svg, 66, y - 5, `E${index + 1}`, "pcs-s5-index"); svgText(svg, 112, y - 5, short(equation.text), "pcs-s5-equation");
    svgText(svg, 112, y + 15, equation.evidence_ids.length ? `EVIDENCE · ${equation.evidence_ids.join(" · ")}` : "EVIDENCE · UNAVAILABLE", "pcs-s5-meta");
  });
  variables.forEach((variable, index) => {
    const col = index % 3, row = Math.floor(index / 3), x = 675 + col * 132, y = 118 + row * 150;
    svg.append(el("circle", { cx: x, cy: y, r: 42, class: "pcs-s5-variable-node" })); svgText(svg, x, y + 5, short(variable, 10), "pcs-s5-variable", "middle");
  });
  equations.forEach((equation, index) => equation.dependencies.slice(0, 3).forEach((dependency) => {
    const variableIndex = variables.indexOf(dependency); if (variableIndex < 0) return;
    const x = 675 + (variableIndex % 3) * 132, y = 118 + Math.floor(variableIndex / 3) * 150; line(svg, 548, 90 + index * 66, x - 44, y, "pcs-s5-dependency-link");
  }));
  if (figure.payload.projection_label) svgText(svg, 620, 560, figure.payload.projection_label, "pcs-s5-warning");
  return svg;
}

function renderMatrix(figure) {
  const p = figure.payload, svg = baseSvg("Source-supported matrix structure");
  // Presentation only. Every value below is read from the payload; this
  // function infers no dimension, entry, symbol or type. Semantic decisions
  // belong to structure extraction, which is why the old fixed 4x4 grid of "?"
  // is gone -- it was inventing a shape the source never stated.
  const heading = p.failure_trace ? "MATRIX STRUCTURE — EXTRACTION FAILED" : "SOURCE-SUPPORTED MATRIX STRUCTURE";
  svgText(svg, 50, 52, heading, p.failure_trace ? "pcs-s5-warning" : "pcs-s5-heading");
  svgText(svg, 260, 112, p.symbol || "STRUCTURE NOT IDENTIFIED", "pcs-s5-matrix-title", "middle");

  if (Array.isArray(p.cells) && p.cells.length) drawExactCells(svg, p.cells);
  else if (p.entry_schema) drawSymbolicMatrix(svg, p);
  else drawStateOnly(svg, p);

  // Relation / transformation panel.
  line(svg, 470, 290, 620, 290);
  svg.append(el("rect", { x: 630, y: 225, width: 300, height: 150, rx: 4, class: "pcs-s5-transform" }));
  svgText(svg, 780, 262, "SOURCE RELATION", "pcs-s5-heading", "middle");
  svgText(svg, 780, 296, short(p.source_relation || (p.transformations || []).join(" · ") || "NOT SPECIFIED", 38), "pcs-s5-equation", "middle");
  if (p.support_status) svgText(svg, 780, 324, `SUPPORT · ${p.support_status}`, "pcs-s5-meta", "middle");
  if (p.context_ref) svgText(svg, 780, 348, `SCOPE · ${p.context_scope} (${p.context_ref})`, "pcs-s5-meta", "middle");
  else if (p.context_scope) svgText(svg, 780, 348, `SCOPE · ${p.context_scope}`, "pcs-s5-meta", "middle");
  svgText(svg, 780, 366, "NO MATRIX ENTRIES INVENTED", "pcs-s5-warning", "middle");

  svgText(svg, 50, 492, `DIMENSIONS · ${p.dimensions}`, "pcs-s5-meta");
  if (p.dimension_kind) svgText(svg, 50, 516, `DIMENSION TYPE · ${p.dimension_kind}`, "pcs-s5-meta");
  svgText(svg, 50, 540, `ENTRIES · ${p.entry_schema && p.entry_domain ? `${p.entry_schema} ∈ ${p.entry_domain}` : p.entries}`, "pcs-s5-meta");
  // Any incomplete state must say why, and where it failed.
  if (p.failure_trace) {
    svgText(svg, 50, 566, `FAILURE · ${p.failure_trace.stage} / ${p.failure_trace.reason}`, "pcs-s5-warning");
    const where = [p.failure_trace.source_page ? `page ${p.failure_trace.source_page}` : null, p.failure_trace.source_equation].filter(Boolean).join(" · ");
    if (where) svgText(svg, 50, 588, `SOURCE · ${where}`, "pcs-s5-meta");
  }
  return svg;
}

/** Exact cells recovered from the page layout, at their true size. */
function drawExactCells(svg, cells) {
  const rows = cells.length, cols = cells[0].length;
  const cellW = Math.min(120, 340 / cols), cellH = Math.min(70, 260 / rows);
  const x0 = 250 - (cols * cellW) / 2, y0 = 290 - (rows * cellH) / 2;
  svg.append(el("path", { d: `M${x0 - 14} ${y0 - 10} H${x0 - 30} V${y0 + rows * cellH + 10} H${x0 - 14} M${x0 + cols * cellW + 14} ${y0 - 10} H${x0 + cols * cellW + 30} V${y0 + rows * cellH + 10} H${x0 + cols * cellW + 14}`, class: "pcs-s5-bracket" }));
  cells.forEach((row, r) => row.forEach((cell, c) => {
    const x = x0 + c * cellW + cellW / 2, y = y0 + r * cellH + cellH / 2;
    svg.append(el("rect", { x: x - cellW / 2 + 4, y: y - cellH / 2 + 4, width: cellW - 8, height: cellH - 8, class: "pcs-s5-matrix-cell" }));
    svgText(svg, x, y + 5, cell.expression || "", "pcs-s5-matrix-entry", "middle");
  }));
}

/**
 * A symbolic matrix drawn with an ellipsis, because the source states n x n and
 * n is not a number. Deliberately does not pretend n = 4: the last row and
 * column carry the symbolic index.
 */
function drawSymbolicMatrix(svg, p) {
  const schema = String(p.entry_schema || "a_ij").replace(/_.*$/, "");
  const rowSym = p.dimension?.rows?.expression || "n", colSym = p.dimension?.columns?.expression || "n";
  const grid = [
    [`${schema}11`, `${schema}12`, "⋯", `${schema}1${colSym}`],
    [`${schema}21`, `${schema}22`, "⋯", `${schema}2${colSym}`],
    ["⋮", "⋮", "⋱", "⋮"],
    [`${schema}${rowSym}1`, `${schema}${rowSym}2`, "⋯", `${schema}${rowSym}${colSym}`],
  ];
  svg.append(el("path", { d: "M92 150 H70 V430 H92 M428 150 H450 V430 H428", class: "pcs-s5-bracket" }));
  grid.forEach((row, r) => row.forEach((text, c) => {
    const x = 130 + c * 88, y = 195 + r * 67;
    if (!/[⋯⋮⋱]/.test(text)) svg.append(el("rect", { x: x - 30, y: y - 25, width: 60, height: 46, class: "pcs-s5-matrix-cell" }));
    svgText(svg, x, y + 4, text, "pcs-s5-matrix-entry", "middle");
  }));
}

/** No cells and no entry schema: state the structure without drawing a grid. */
function drawStateOnly(svg, p) {
  svg.append(el("rect", { x: 70, y: 170, width: 380, height: 240, rx: 6, class: "pcs-s5-transform" }));
  svgText(svg, 260, 230, p.structure_type || "STRUCTURE", "pcs-s5-heading", "middle");
  svgText(svg, 260, 275, p.dimensions, "pcs-s5-matrix-title", "middle");
  svgText(svg, 260, 320, p.entry_domain ? `entries in ${p.entry_domain}` : p.entries, "pcs-s5-meta", "middle");
  if (p.failure_trace) svgText(svg, 260, 360, "NOT RECONSTRUCTED", "pcs-s5-warning", "middle");
}

/** Relation view for matrix operations -- not forced into a grid. */
function renderMatrixOperation(figure) {
  const p = figure.payload, svg = baseSvg("Source-supported matrix operation");
  svgText(svg, 50, 52, "SOURCE-SUPPORTED MATRIX OPERATION", "pcs-s5-heading");
  svg.append(el("rect", { x: 120, y: 190, width: 760, height: 170, rx: 6, class: "pcs-s5-transform" }));
  svgText(svg, 500, 250, p.symbol || "OPERATION", "pcs-s5-matrix-title", "middle");
  svgText(svg, 500, 305, short(p.source_relation || "NOT SPECIFIED", 60), "pcs-s5-equation", "middle");
  if (p.support_status) svgText(svg, 500, 340, `SUPPORT · ${p.support_status}`, "pcs-s5-meta", "middle");
  svgText(svg, 50, 470, `DIMENSIONS · ${p.dimensions}`, "pcs-s5-meta");
  svgText(svg, 50, 496, `ENTRIES · ${p.entries}`, "pcs-s5-meta");
  return svg;
}

function renderPlane(figure) {
  const svg = baseSvg("Projected mathematical axes without numeric data"); const axes = figure.payload.axes;
  line(svg, 170, 460, 850, 460, "pcs-s5-axis"); line(svg, 170, 460, 170, 95, "pcs-s5-axis");
  svgText(svg, 850, 490, axes[0] || "SOURCE AXIS 1", "pcs-s5-axis-label", "end"); svgText(svg, 145, 100, axes[1] || "SOURCE AXIS 2", "pcs-s5-axis-label", "end");
  svgText(svg, 500, 55, figure.payload.projection_label, "pcs-s5-warning", "middle"); svgText(svg, 500, 540, "NO POINTS OR CURVES — SOURCE NUMERIC VALUES UNAVAILABLE", "pcs-s5-meta", "middle"); return svg;
}

function renderState(figure) {
  const svg = renderPlane({ payload: { axes: figure.payload.axes, projection_label: figure.payload.projection_label } });
  svgText(svg, 500, 82, figure.payload.spaces.join(" · "), "pcs-s5-heading", "middle"); svgText(svg, 500, 565, figure.payload.trajectories, "pcs-s5-warning", "middle"); return svg;
}

function renderIteration(figure) {
  const svg = baseSvg("Source-supported iteration and convergence structure"); const steps = figure.payload.steps.slice(0, 6);
  steps.forEach((step, index) => { const x = 95 + index * 150; svg.append(el("circle", { cx: x, cy: 280, r: 54, class: "pcs-s5-state-node" })); svgText(svg, x, 276, `STATE ${index}`, "pcs-s5-meta", "middle"); svgText(svg, x, 301, short(step.label, 13), "pcs-s5-variable", "middle"); if (index < steps.length - 1) { line(svg, x + 57, 280, x + 92, 280); svgText(svg, x + 75, 250, short(step.operator, 16), "pcs-s5-meta", "middle"); } });
  svgText(svg, 500, 78, "SOURCE-SUPPORTED BEHAVIOR RELATIONS", "pcs-s5-heading", "middle"); svgText(svg, 500, 510, "DISCRETE STRUCTURAL SEQUENCE · NO INTERPOLATED PHYSICAL PATH", "pcs-s5-warning", "middle"); return svg;
}

function numericColumns(figure) {
  return (figure.payload.variables || []).map((entry) => entry.name).filter((name) => figure.payload.values.some((row) => typeof row[name] === "number" && Number.isFinite(row[name])));
}
function scale(values, start, end) {
  const finite = values.filter((value) => typeof value === "number" && Number.isFinite(value));
  const min = Math.min(...finite), max = Math.max(...finite), span = max - min || 1;
  return (value) => start + ((value - min) / span) * (end - start);
}
function dataPoint(svg, x, y, figure, className = "pcs-s5-data-point", radius = 5) {
  svg.append(el("circle", { cx: x, cy: y, r: radius, class: className, "data-source-evidence-id": figure.evidence_ids[0] }));
}
function dataAxes(svg, xLabel, yLabel) {
  line(svg, 105, 500, 925, 500, "pcs-s5-axis"); line(svg, 105, 500, 105, 80, "pcs-s5-axis");
  svgText(svg, 925, 535, xLabel, "pcs-s5-axis-label", "end"); svgText(svg, 80, 85, yLabel, "pcs-s5-axis-label", "end");
}
function renderSeriesData(figure, forcedAxes = null) {
  const svg = baseSvg(figure.title); const columns = numericColumns(figure);
  const xName = forcedAxes?.[0] || figure.payload.independent_variable || columns[0];
  const yNames = forcedAxes?.slice(1) || columns.filter((name) => name !== xName).slice(0, 4);
  const rows = figure.payload.values.filter((row) => typeof row[xName] === "number");
  dataAxes(svg, `${xName} [${figure.payload.units[xName] || "UNKNOWN"}]`, yNames.map((name) => `${name} [${figure.payload.units[name] || "UNKNOWN"}]`).join(" · "));
  const sx = scale(rows.map((row) => row[xName]), 125, 900);
  const allY = rows.flatMap((row) => yNames.map((name) => row[name])).filter((value) => typeof value === "number");
  const sy = scale(allY, 475, 105); const colors = ["series-a", "series-b", "series-c", "series-d"];
  yNames.forEach((name, seriesIndex) => {
    const points = rows.filter((row) => typeof row[name] === "number").map((row) => [sx(row[xName]), sy(row[name])]);
    if (points.length > 1) svg.append(el("polyline", { points: points.map((point) => point.join(",")).join(" "), class: `pcs-s5-data-line ${colors[seriesIndex]}`, fill: "none", "data-source-evidence-id": figure.evidence_ids[0] }));
    points.forEach(([x, y]) => dataPoint(svg, x, y, figure, `pcs-s5-data-point ${colors[seriesIndex]}`));
    svgText(svg, 135 + seriesIndex * 190, 62, name, `pcs-s5-data-legend ${colors[seriesIndex]}`);
  });
  svgText(svg, 500, 565, "SOURCE SAMPLES · INTERPOLATION NONE · SMOOTHING NONE", "pcs-s5-warning", "middle"); return svg;
}
function renderTrajectoryData(figure) {
  const columns = numericColumns(figure), x = columns.find((name) => /^x$/i.test(name)) || columns[0], y = columns.find((name) => /^y$/i.test(name)) || columns[1];
  return renderSeriesData(figure, [x, y]);
}
function renderScalarFieldData(figure) {
  const svg = baseSvg(figure.title), columns = numericColumns(figure);
  const x = columns.find((name) => /^x$/i.test(name)) || columns[0], y = columns.find((name) => /^y$/i.test(name)) || columns[1], value = columns.find((name) => ![x, y].includes(name)) || columns[2];
  const rows = figure.payload.values.filter((row) => [row[x], row[y], row[value]].every(Number.isFinite));
  dataAxes(svg, `${x} [${figure.payload.units[x] || "UNKNOWN"}]`, `${y} [${figure.payload.units[y] || "UNKNOWN"}]`);
  const sx = scale(rows.map((row) => row[x]), 145, 875), sy = scale(rows.map((row) => row[y]), 465, 115), values = rows.map((row) => row[value]), min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  rows.forEach((row) => { const ratio = (row[value] - min) / span; const node = el("circle", { cx: sx(row[x]), cy: sy(row[y]), r: 18, class: "pcs-s5-scalar-sample", fill: `hsl(${210 - ratio * 180} 80% ${38 + ratio * 22}%)`, "data-source-evidence-id": figure.evidence_ids[0] }); node.append(el("title")); node.firstChild.textContent = `${x}=${row[x]}, ${y}=${row[y]}, ${value}=${row[value]}`; svg.append(node); });
  svgText(svg, 500, 65, `${value} · SOURCE SAMPLES ONLY · NO GRID INTERPOLATION`, "pcs-s5-heading", "middle"); return svg;
}
function renderVectorFieldData(figure) {
  const svg = baseSvg(figure.title), columns = numericColumns(figure);
  const x = columns.find((name) => /^x$/i.test(name)) || columns[0], y = columns.find((name) => /^y$/i.test(name)) || columns[1];
  const vectorColumns = columns.filter((name) => ![x, y].includes(name)), u = vectorColumns[0], v = vectorColumns[1];
  const rows = figure.payload.values.filter((row) => [row[x], row[y], row[u], row[v]].every(Number.isFinite));
  dataAxes(svg, `${x} [${figure.payload.units[x] || "UNKNOWN"}]`, `${y} [${figure.payload.units[y] || "UNKNOWN"}]`);
  const sx = scale(rows.map((row) => row[x]), 165, 835), sy = scale(rows.map((row) => row[y]), 450, 120), magnitude = Math.max(...rows.map((row) => Math.hypot(row[u], row[v]))) || 1;
  rows.forEach((row) => { const px = sx(row[x]), py = sy(row[y]), factor = 46 / magnitude; svg.append(el("line", { x1: px, y1: py, x2: px + row[u] * factor, y2: py - row[v] * factor, class: "pcs-s5-vector-sample", "marker-end": "url(#pcs-s5-arrow)", "data-source-evidence-id": figure.evidence_ids[0] })); dataPoint(svg, px, py, figure, "pcs-s5-vector-origin", 3); });
  svgText(svg, 500, 65, `${u}, ${v} · SOURCE-SUPPORTED COORDINATES · NO INTERPOLATION`, "pcs-s5-heading", "middle"); return svg;
}

function renderDataFigure(figure) {
  if (figure.figure_type === "DATA_VECTOR_FIELD") return renderVectorFieldData(figure);
  if (figure.figure_type === "DATA_SCALAR_FIELD") return renderScalarFieldData(figure);
  if (figure.figure_type === "DATA_TRAJECTORY" || figure.figure_type === "DATA_STATE_SPACE" || figure.figure_type === "DATA_PARAMETER_SPACE" || figure.figure_type === "DATA_XY_SERIES" || figure.figure_type === "DATA_XYZ_SERIES") return renderTrajectoryData(figure);
  return renderSeriesData(figure);
}

function figureSvg(figure) {
  if (figure.render_status === "DATA_RENDER") return renderDataFigure(figure);
  if (figure.figure_type === "FUNCTION_EQUATION_SYSTEM") return renderFunction(figure);
  if (figure.figure_type === "MATRIX_OPERATION") return renderMatrixOperation(figure);
  if (["MATRIX_TRANSFORMATION", "SYMBOLIC_MATRIX", "BLOCK_OPERATOR_MATRIX", "GRADING_MATRIX", "MATRIX_SPACE"].includes(figure.figure_type)) return renderMatrix(figure);
  if (figure.figure_type === "MATHEMATICAL_PLANE") return renderPlane(figure);
  if (figure.figure_type === "STATE_PHASE_SPACE") return renderState(figure);
  return renderIteration(figure);
}

export function createStructuralScientificFiguresView(container, inputFigures, options = {}) {
  // Phase 3B contract: only figures the admission boundary admitted are drawn. A SUPPORT_REFUSED card is
  // itself a refusal (it carries no structure content) and is still shown as one.
  const figures = (inputFigures || []).filter((f) => f.render_status === "SUPPORT_REFUSED" || f.admission?.status === "ADMITTED");
  container.replaceChildren();
  if (!figures.length) {
    const empty = html("section", "pcs-s5-structural-view"); empty.append(html("strong", "", "S5 SCIENTIFIC FIGURES"), html("span", "", "NO FIGURE ADMITTED FOR DRAWING"));
    container.append(empty); return { destroy() { container.replaceChildren(); } };
  } const root = html("section", "pcs-s5-structural-view"); root.setAttribute("aria-label", "S5 structural scientific figures");
  const header = html("header", "pcs-s5-structural-header"); header.append(html("strong", "", "S5 SCIENTIFIC FIGURES"), html("span", "", "SOURCE-SUPPORTED · STRUCTURAL AND DATA RENDERING KEPT DISTINCT"));
  const tabs = html("div", "pcs-s5-figure-tabs"); tabs.setAttribute("role", "tablist"); const stage = html("div", "pcs-s5-figure-stage"); const provenance = html("aside", "pcs-s5-figure-provenance"); provenance.setAttribute("aria-label", "Figure evidence and provenance"); root.append(header, tabs, stage, provenance); container.append(root);
  let active = 0;
  const render = () => {
    const figure = figures[active]; stage.replaceChildren(figureSvg(figure)); provenance.replaceChildren();
    const status = html("div", "pcs-s5-status-row"); [figure.render_status, `DATA_RENDER · ${figure.data_render_status}`, `NUMERICAL_SOLUTION · ${figure.numerical_solution_status}`].forEach((value) => status.append(html("span", "", value))); provenance.append(status);
    provenance.append(html("h3", "", "EVIDENCE / PROVENANCE"));
    figure.provenance.slice(0, 8).forEach((entry) => { const button = html("button", "pcs-s5-evidence", `P.${entry.page || "?"} · ${short(entry.excerpt, 180)}`); button.type = "button"; button.addEventListener("click", () => options.onSelectEvidence?.(entry)); provenance.append(button); });
    // Structure figures carry provenance in the payload rather than in the
    // graph's evidence list, so the panel is built from that too. Only a figure
    // with neither is genuinely without an evidence record.
    const pv = figure.payload || {};
    const rows = [
      ["SOURCE", pv.source_document], ["PAGE", pv.page], ["SECTION", pv.section],
      ["EQUATION", pv.equation], ["SUPPORT", pv.support_status],
      ["EXTRACTION METHOD", pv.detection_method], ["RECONSTRUCTION", pv.reconstruction_method],
      ["SCOPE", pv.context_ref ? `${pv.context_scope} (${pv.context_ref})` : pv.context_scope],
    ].filter(([, value]) => value !== null && value !== undefined && value !== "");
    if (rows.length) {
      const list = html("dl", "pcs-s5-provenance-grid");
      rows.forEach(([label, value]) => { list.append(html("dt", "", label), html("dd", "", String(value))); });
      if (pv.confidence) {
        Object.entries(pv.confidence).filter(([, level]) => level && level !== "NONE")
          .forEach(([key, level]) => list.append(html("dt", "", `${key.toUpperCase()} CONFIDENCE`), html("dd", "", level)));
      }
      provenance.append(list);
    }
    if (pv.source_claims?.length) {
      provenance.append(html("h3", "", "SOURCE CLAIMS"));
      pv.source_claims.forEach((claim) => provenance.append(
        html("p", claim.support === "EXPLICIT" ? "pcs-s5-meta" : "pcs-s5-warning",
          `${claim.support} · ${claim.claim}${claim.page ? ` (p.${claim.page})` : ""}`)));
    }
    if (pv.limitation) provenance.append(html("p", "pcs-s5-warning", `LIMITATION · ${pv.limitation}`));
    if (!figure.provenance.length && !rows.length) provenance.append(html("p", "pcs-s5-warning", "SOURCE EVIDENCE RECORD UNAVAILABLE"));
    [...tabs.children].forEach((tab, index) => { tab.setAttribute("aria-selected", String(index === active)); tab.tabIndex = index === active ? 0 : -1; });
  };
  figures.forEach((figure, index) => { const button = html("button", "pcs-s5-figure-tab", (figure.dataset_id || figure.figure_type).replace(/_/g, " ")); button.type = "button"; button.dataset.figureId = figure.figure_id; button.dataset.datasetId = figure.dataset_id || ""; button.dataset.renderStatus = figure.render_status; button.setAttribute("role", "tab"); button.addEventListener("click", () => { active = index; render(); }); tabs.append(button); });
  render();
  return Object.freeze({ destroy() { container.replaceChildren(); } });
}
