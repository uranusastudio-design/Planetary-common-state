/**
 * pcs-point-cloud-binding.js — from uploaded data to the 06 Point Cloud primitive.
 *
 *   CSV / table → column schema → coordinate binding → validation → point set
 *
 * A table is not assumed to be a point cloud. Coordinates bind only through
 * explicitly named columns — x, y, z, or the supergalactic SGX, SGY, SGZ —
 * and everything else about the data stays as it was stated:
 *
 *   - longitude / latitude without Cartesian columns → UNRESOLVED_COORDINATE_SYSTEM
 *     (angles and a length are not x, y, z without a stated frame);
 *   - x, y, z in different units → UNITS_INCONSISTENT, not drawn;
 *   - a non-finite coordinate in any row → INVALID_ROWS_PRESENT, not drawn,
 *     with the counts; exclusion is a step someone takes, never done here;
 *   - duplicates kept; row order is not used (topology NONE);
 *   - other numeric columns ride along as attributes, with no meaning.
 *
 * Ordered data becomes a 07 Curve (a POLYLINE) only when its order is
 * declared — `order_by` naming a column, in a Scientific Artifact Contract, in
 * the upload's metadata, or in the CSV's own header comment `# order_by: t`. Row order is never ordering evidence, and neither
 * is a column called index or t: without the declaration the same table is
 * a point cloud. The declared column orders the rows; ties or a non-finite
 * key are refused (ORDER_AMBIGUOUS, ORDER_VALUES_INVALID), not broken. A time
 * column stays a parameter recorded beside the geometry: a curve is not a
 * trajectory.
 *
 * A point cloud is shown in its own frame and never merged with shapes from
 * the text or with another table: the same column names do not imply the
 * same coordinate system.
 */

import { pointCloud, inspectRows } from "./pcs-primitive-point-cloud.js?v=knowledge-panel-v50-c4db0690";
import { polyline } from "./pcs-primitive-curve.js?v=knowledge-panel-v50-c4db0690";

export const POINT_CLOUD_BINDING_VERSION = "pcs-point-cloud-binding-v1";

export const CLOUD_REASON = Object.freeze({
  NO_COORDINATE_COLUMNS: "NO_COORDINATE_COLUMNS",
  UNRESOLVED_COORDINATE_SYSTEM: "UNRESOLVED_COORDINATE_SYSTEM",
  UNITS_INCONSISTENT: "UNITS_INCONSISTENT",
  INVALID_ROWS_PRESENT: "INVALID_ROWS_PRESENT",
  EMPTY: "EMPTY",
});

export const ORDER_REASON = Object.freeze({
  ORDER_NOT_DECLARED: "ORDER_NOT_DECLARED",
  ORDER_COLUMN_MISSING: "ORDER_COLUMN_MISSING",
  ORDER_ON_A_COORDINATE: "ORDER_ON_A_COORDINATE",
  ORDER_VALUES_INVALID: "ORDER_VALUES_INVALID",
  ORDER_AMBIGUOUS: "ORDER_AMBIGUOUS",
  TOO_FEW_POINTS: "TOO_FEW_POINTS",
});

/** Words that name the row order itself — never a declaration of order. */
const ROW_ORDER = /^(row|rows|row_order|roworder|file_order|line|line_number)$/i;

/** Parameter columns that read as physical time: kept as metadata, not motion. */
const TIME_NAME = /^(t|time|epoch|date|timestamp|mjd|jd)$/i;

/** Declarations written in a CSV's leading comment lines: `# key: value`. */
export function csvDirectives(text) {
  const out = {};
  for (const line of String(text || "").split(/\r?\n/)) {
    const l = line.trim();
    if (!l) continue;
    if (!l.startsWith("#")) break;
    const m = /^#\s*([A-Za-z_]+)\s*[:=]\s*(.+?)\s*$/.exec(l);
    if (m) out[m[1].toLowerCase()] = m[2];
  }
  return Object.freeze(out);
}

/**
 * An order declaration from a contract or upload metadata: a column name, or
 * { by, declared_in }. Returns null when nothing usable is declared.
 */
export function orderDeclaration(raw, declaredIn) {
  const by = typeof raw === "string" ? raw : raw?.by;
  if (!by || !String(by).trim()) return null;
  return Object.freeze({ by: String(by).trim(), declared_in: raw?.declared_in || declaredIn });
}

/** Coordinate column conventions that name their frame, or leave it unstated. */
const TRIPLETS = Object.freeze([
  Object.freeze({ names: ["x", "y", "z"], frame: null }),
  Object.freeze({ names: ["sgx", "sgy", "sgz"], frame: "SUPERGALACTIC_CARTESIAN" }),
]);

/** A column header split into its name and unit: "x_cm", "x (cm)", "x[cm]" → x, cm. */
export function parseHeader(raw) {
  const h = String(raw).trim();
  let m = /^([A-Za-z][A-Za-z0-9]*)\s*[([]\s*([^)\]]+?)\s*[)\]]$/.exec(h);
  if (m) return { name: m[1].toLowerCase(), unit: m[2], raw: h };
  m = /^([A-Za-z][A-Za-z0-9]*)_(nm|um|µm|mm|cm|m|km|au|pc|kpc|mpc|ly)$/i.exec(h);
  if (m) return { name: m[1].toLowerCase(), unit: m[2], raw: h };
  return { name: h.toLowerCase(), unit: null, raw: h };
}

const cellNumber = (v) => {
  if (typeof v === "number") return v;
  const s = String(v ?? "").trim();
  if (s === "") return NaN;
  const n = Number(s.replace("−", "-"));
  return Number.isNaN(n) && /^[+-]?(inf|infinity)$/i.test(s) ? (s.startsWith("-") ? -Infinity : Infinity) : n;
};

/** A plain CSV with a header row, as { columns, rows } — no type guessing beyond numbers. */
export function parseCsvTable(text) {
  const lines = String(text || "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  if (lines.length < 2) return null;
  const columns = lines[0].split(",").map(parseHeader);
  const rows = lines.slice(1).map((l) => l.split(",").map((c) => c.trim()));
  return { columns, rows };
}

/**
 * Bind one table. `columns` are parsed headers; `rows` are arrays of cells in
 * column order. `unitsByName` overrides units stated elsewhere (a dataset's
 * metadata). Returns a figure in the binding's shape.
 */
export function bindTable({ id, columns, rows, source, unitsByName = {}, statedFrame = null, excerpt = "", order = null }) {
  const names = columns.map((c) => c.name);
  const base = { primitive: order ? "CURVE" : "POINT_CLOUD", evidence: Object.freeze({ excerpt, offset: 0, name: source }), mentions: 1, id };
  const triplet = TRIPLETS.find((t) => t.names.every((n) => names.includes(n)));
  if (!triplet) {
    const geographic = names.some((n) => /^(lon|lng|longitude)$/.test(n)) && names.some((n) => /^(lat|latitude)$/.test(n));
    return Object.freeze({
      ...base, status: "UNBOUND",
      reason: geographic ? CLOUD_REASON.UNRESOLVED_COORDINATE_SYSTEM : CLOUD_REASON.NO_COORDINATE_COLUMNS,
      detail: geographic
        ? "longitude / latitude are angles, not Cartesian x, y, z — no reference frame is stated"
        : `no columns named x, y, z (found: ${columns.map((c) => c.raw).join(", ")})`,
    });
  }
  const idx = triplet.names.map((n) => names.indexOf(n));
  const units = idx.map((i) => unitsByName[names[i]] ?? columns[i].unit ?? null);
  const stated = units.filter((u) => u != null);
  if (stated.length && (stated.length < 3 || new Set(stated.map((u) => u.toLowerCase())).size > 1)) {
    return Object.freeze({
      ...base, status: "UNBOUND", reason: CLOUD_REASON.UNITS_INCONSISTENT,
      detail: `coordinate units differ: ${triplet.names.map((n, k) => `${n} ${units[k] ?? "unstated"}`).join(", ")}`,
    });
  }
  const points = rows.map((r) => idx.map((i) => cellNumber(r[i])));
  const seen = inspectRows(points);
  if (seen.total === 0) return Object.freeze({ ...base, status: "UNBOUND", reason: CLOUD_REASON.EMPTY, detail: "no data rows" });
  if (seen.invalidRows.length) {
    return Object.freeze({
      ...base, status: "UNBOUND", reason: CLOUD_REASON.INVALID_ROWS_PRESENT,
      detail: `${seen.valid} valid / ${seen.invalidRows.length} with a non-finite coordinate (rows ${seen.invalidRows.slice(0, 8).map((r) => r + 1).join(", ")}${seen.invalidRows.length > 8 ? ", …" : ""})`,
      invalidRows: seen.invalidRows,
    });
  }
  if (order) return bindOrdered({ base, columns, rows, points, idx, triplet, stated, statedFrame, order });
  const attributes = {};
  columns.forEach((c, i) => {
    if (idx.includes(i)) return;
    const values = rows.map((r) => cellNumber(r[i]));
    attributes[c.name] = values.every(Number.isFinite) ? values : rows.map((r) => r[i] ?? null);
  });
  const object = pointCloud(points, { attributes: Object.keys(attributes).length ? attributes : null });
  return Object.freeze({
    ...base,
    status: "BOUND_LOCAL_FRAME",
    reason: null,
    object,
    frame: Object.freeze({
      coordinate_system: statedFrame || triplet.frame || "UNSTATED",
      units: stated.length ? stated[0] : null,
      columns: Object.freeze(triplet.names.map((n, k) => columns[idx[k]].raw)),
      topology: "NONE — row order not used",
    }),
    parameters: Object.freeze({}),
  });
}

/** The ordered branch of bindTable: a declared key orders the rows into a POLYLINE. */
function bindOrdered({ base, columns, rows, points, idx, triplet, stated, statedFrame, order }) {
  const refuse = (reason, detail) => Object.freeze({ ...base, status: "UNBOUND", reason, detail });
  if (ROW_ORDER.test(order.by)) return refuse(ORDER_REASON.ORDER_NOT_DECLARED, `"${order.by}" names the row order, which is never ordering evidence`);
  const k = columns.findIndex((c) => c.name === order.by.toLowerCase() || c.raw.toLowerCase() === order.by.toLowerCase());
  if (k < 0) return refuse(ORDER_REASON.ORDER_COLUMN_MISSING, `order_by "${order.by}" is not a column (found: ${columns.map((c) => c.raw).join(", ")})`);
  if (idx.includes(k)) return refuse(ORDER_REASON.ORDER_ON_A_COORDINATE, `order_by "${order.by}" is one of the coordinates; ordering by a coordinate is a choice of view, not a declared order`);
  const keys = rows.map((r) => cellNumber(r[k]));
  const bad = keys.map((v, i) => (Number.isFinite(v) ? -1 : i)).filter((i) => i >= 0);
  if (bad.length) return refuse(ORDER_REASON.ORDER_VALUES_INVALID, `${bad.length} row(s) with a non-finite ${columns[k].raw} (rows ${bad.slice(0, 8).map((r) => r + 1).join(", ")}${bad.length > 8 ? ", …" : ""})`);
  const sequence = keys.map((v, i) => i).sort((a, b) => keys[a] - keys[b]);
  const tie = sequence.findIndex((r, j) => j > 0 && keys[r] === keys[sequence[j - 1]]);
  if (tie > 0) return refuse(ORDER_REASON.ORDER_AMBIGUOUS, `rows ${sequence[tie - 1] + 1} and ${sequence[tie] + 1} share ${columns[k].raw} = ${keys[sequence[tie]]}; the order between them is not declared`);
  if (sequence.length < 2) return refuse(ORDER_REASON.TOO_FEW_POINTS, "a curve needs at least two ordered points");
  const object = polyline(sequence.map((r) => points[r]));
  const param = columns[k];
  return Object.freeze({
    ...base,
    status: "BOUND_LOCAL_FRAME",
    reason: null,
    object,
    frame: Object.freeze({
      coordinate_system: statedFrame || triplet.frame || "UNSTATED",
      units: stated.length ? stated[0] : null,
      columns: Object.freeze(triplet.names.map((n, j) => columns[idx[j]].raw)),
      topology: `ORDERED by ${param.raw} (declared in ${order.declared_in})`,
    }),
    order: Object.freeze({
      by: param.raw,
      declared_in: order.declared_in,
      unit: param.unit,
      range: Object.freeze([keys[sequence[0]], keys[sequence.at(-1)]]),
      // A time column is recorded as what it is; the curve still means nothing.
      time: TIME_NAME.test(param.name),
    }),
    parameters: Object.freeze({}),
  });
}

/**
 * Bind every point cloud an artifact carries: its uploaded CSV, if it is
 * one, and each table dataset whose columns name coordinates.
 */
export function bindPointClouds(artifact, numericDatasets = []) {
  const figures = [];
  if (artifact && String(artifact.format || "").toLowerCase() === "csv" && typeof artifact.rawData === "string") {
    const table = parseCsvTable(artifact.rawData);
    if (table) {
      const order = orderDeclaration(artifact.metadata?.order_by, "UPLOAD_METADATA") || orderDeclaration(csvDirectives(artifact.rawData).order_by, "CSV_HEADER");
      figures.push(bindTable({
        id: order ? "curve-upload" : "cloud-upload", columns: table.columns, rows: table.rows,
        source: artifact.title || "uploaded CSV",
        excerpt: [artifact.rawData.split(/\r?\n/)[0], `${table.rows.length} data rows`, order ? `order_by ${order.by}` : null].filter(Boolean).join(" · "),
        statedFrame: artifact.metadata?.coordinate_system || null,
        order,
      }));
    }
  }
  for (const ds of numericDatasets || []) {
    if (ds.source_status !== "SOURCE_DEFINED") continue;
    const cols = (ds.variables || []).map((v) => ({ ...parseHeader(v.name), unit: v.unit ?? parseHeader(v.name).unit }));
    const names = cols.map((c) => c.name);
    if (!TRIPLETS.some((t) => t.names.every((n) => names.includes(n)))) continue;   // not a coordinate table; nothing to report
    figures.push(bindTable({
      id: `cloud-${ds.dataset_id}`,
      columns: cols,
      rows: ds.values.map((row) => (ds.variables || []).map((v) => row[v.name])),
      source: ds.provenance?.table_reference || ds.dataset_id,
      excerpt: String(ds.provenance?.source_text || "").split("\n").slice(0, 2).join(" · "),
      statedFrame: ds.coordinate_system && ds.coordinate_system !== "UNKNOWN" ? ds.coordinate_system : null,
    }));
  }
  return Object.freeze(figures);
}

/** Merge point-cloud figures into the text binding, renumbering ids and counts. */
import { attributionSplit } from "./pcs-primitive-source-binding.js?v=knowledge-panel-v50-c4db0690";

export function mergeBindings(textBinding, cloudFigures) {
  const figures = [...(textBinding?.figures || []), ...cloudFigures].map((f, i) => Object.freeze({ ...f, id: `primitive-${i + 1}` }));
  return Object.freeze({
    schema_version: textBinding?.schema_version || "pcs-primitive-source-binding-v1",
    point_cloud_binding: POINT_CLOUD_BINDING_VERSION,
    figures: Object.freeze(figures),
    counts: Object.freeze({
      bound: figures.filter((f) => f.status !== "UNBOUND").length,
      unbound: figures.filter((f) => f.status === "UNBOUND").length,
      // Recomputed through the one function that computes it, rather than a
      // second copy of the same arithmetic: cloud figures join after the
      // text's split was taken, and the copy that used to live here dropped
      // it altogether.
      ...attributionSplit(figures),
    }),
  });
}
