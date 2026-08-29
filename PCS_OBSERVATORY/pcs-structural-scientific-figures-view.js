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
  const p = figure.payload, svg = baseSvg("Source-supported symbolic matrix structure");
  svgText(svg, 50, 52, "SOURCE-SUPPORTED MATRIX STRUCTURE", "pcs-s5-heading");
  svgText(svg, 260, 118, `${p.symbol}(${p.row_variable}, ${p.column_variable})`, "pcs-s5-matrix-title", "middle");
  svg.append(el("path", { d: "M92 150 H70 V430 H92 M428 150 H450 V430 H428", class: "pcs-s5-bracket" }));
  for (let row = 0; row < 4; row += 1) for (let col = 0; col < 4; col += 1) {
    const x = 130 + col * 88, y = 195 + row * 67; svg.append(el("rect", { x: x - 30, y: y - 25, width: 60, height: 46, class: "pcs-s5-matrix-cell" }));
    svgText(svg, x, y + 4, p.symbol === "MATRIX" ? "?" : `${p.symbol}(${p.row_variable}${row+1},${p.column_variable}${col+1})`, "pcs-s5-matrix-entry", "middle");
  }
  line(svg, 470, 290, 620, 290); svg.append(el("rect", { x: 630, y: 225, width: 300, height: 130, rx: 4, class: "pcs-s5-transform" }));
  svgText(svg, 780, 268, "TRANSFORMATION / RELATION", "pcs-s5-heading", "middle"); svgText(svg, 780, 305, short(p.transformations.join(" · ") || "SOURCE RELATION", 38), "pcs-s5-equation", "middle");
  svgText(svg, 780, 330, "NO MATRIX ENTRIES INVENTED", "pcs-s5-warning", "middle");
  svgText(svg, 50, 492, `DIMENSIONS · ${p.dimensions}`, "pcs-s5-meta"); svgText(svg, 50, 520, `ENTRIES · ${p.entries}`, "pcs-s5-meta");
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
  if (figure.figure_type === "MATRIX_TRANSFORMATION") return renderMatrix(figure);
  if (figure.figure_type === "MATHEMATICAL_PLANE") return renderPlane(figure);
  if (figure.figure_type === "STATE_PHASE_SPACE") return renderState(figure);
  return renderIteration(figure);
}

export function createStructuralScientificFiguresView(container, figures, options = {}) {
  container.replaceChildren(); const root = html("section", "pcs-s5-structural-view"); root.setAttribute("aria-label", "S5 structural scientific figures");
  const header = html("header", "pcs-s5-structural-header"); header.append(html("strong", "", "S5 SCIENTIFIC FIGURES"), html("span", "", "SOURCE-SUPPORTED · STRUCTURAL AND DATA RENDERING KEPT DISTINCT"));
  const tabs = html("div", "pcs-s5-figure-tabs"); tabs.setAttribute("role", "tablist"); const stage = html("div", "pcs-s5-figure-stage"); const provenance = html("aside", "pcs-s5-figure-provenance"); provenance.setAttribute("aria-label", "Figure evidence and provenance"); root.append(header, tabs, stage, provenance); container.append(root);
  let active = 0;
  const render = () => {
    const figure = figures[active]; stage.replaceChildren(figureSvg(figure)); provenance.replaceChildren();
    const status = html("div", "pcs-s5-status-row"); [figure.render_status, `DATA_RENDER · ${figure.data_render_status}`, `NUMERICAL_SOLUTION · ${figure.numerical_solution_status}`].forEach((value) => status.append(html("span", "", value))); provenance.append(status);
    provenance.append(html("h3", "", "EVIDENCE / PROVENANCE"));
    figure.provenance.slice(0, 8).forEach((entry) => { const button = html("button", "pcs-s5-evidence", `P.${entry.page || "?"} · ${short(entry.excerpt, 180)}`); button.type = "button"; button.addEventListener("click", () => options.onSelectEvidence?.(entry)); provenance.append(button); });
    if (!figure.provenance.length) provenance.append(html("p", "pcs-s5-warning", "SOURCE EVIDENCE RECORD UNAVAILABLE"));
    [...tabs.children].forEach((tab, index) => { tab.setAttribute("aria-selected", String(index === active)); tab.tabIndex = index === active ? 0 : -1; });
  };
  figures.forEach((figure, index) => { const button = html("button", "pcs-s5-figure-tab", (figure.dataset_id || figure.figure_type).replace(/_/g, " ")); button.type = "button"; button.dataset.figureId = figure.figure_id; button.dataset.datasetId = figure.dataset_id || ""; button.dataset.renderStatus = figure.render_status; button.setAttribute("role", "tab"); button.addEventListener("click", () => { active = index; render(); }); tabs.append(button); });
  render();
  return Object.freeze({ destroy() { container.replaceChildren(); } });
}
