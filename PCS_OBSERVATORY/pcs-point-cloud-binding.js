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
 *   - duplicates kept; row order is not used (topology NONE — an ordered
 *     binding arrives with 07 Curve);
 *   - other numeric columns ride along as attributes, with no meaning.
 *
 * A point cloud is shown in its own frame and never merged with shapes from
 * the text or with another table: the same column names do not imply the
 * same coordinate system.
 */

import { pointCloud, inspectRows } from "./pcs-primitive-point-cloud.js";

export const POINT_CLOUD_BINDING_VERSION = "pcs-point-cloud-binding-v1";

export const CLOUD_REASON = Object.freeze({
  NO_COORDINATE_COLUMNS: "NO_COORDINATE_COLUMNS",
  UNRESOLVED_COORDINATE_SYSTEM: "UNRESOLVED_COORDINATE_SYSTEM",
  UNITS_INCONSISTENT: "UNITS_INCONSISTENT",
  INVALID_ROWS_PRESENT: "INVALID_ROWS_PRESENT",
  EMPTY: "EMPTY",
});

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
export function bindTable({ id, columns, rows, source, unitsByName = {}, statedFrame = null, excerpt = "" }) {
  const names = columns.map((c) => c.name);
  const base = { primitive: "POINT_CLOUD", evidence: Object.freeze({ excerpt, offset: 0, name: source }), mentions: 1, id };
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

/**
 * Bind every point cloud an artifact carries: its uploaded CSV, if it is
 * one, and each table dataset whose columns name coordinates.
 */
export function bindPointClouds(artifact, numericDatasets = []) {
  const figures = [];
  if (artifact && String(artifact.format || "").toLowerCase() === "csv" && typeof artifact.rawData === "string") {
    const table = parseCsvTable(artifact.rawData);
    if (table) {
      figures.push(bindTable({
        id: "cloud-upload", columns: table.columns, rows: table.rows,
        source: artifact.title || "uploaded CSV",
        excerpt: [artifact.rawData.split(/\r?\n/)[0], `${table.rows.length} data rows`].join(" · "),
        statedFrame: artifact.metadata?.coordinate_system || null,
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
export function mergeBindings(textBinding, cloudFigures) {
  const figures = [...(textBinding?.figures || []), ...cloudFigures].map((f, i) => Object.freeze({ ...f, id: `primitive-${i + 1}` }));
  return Object.freeze({
    schema_version: textBinding?.schema_version || "pcs-primitive-source-binding-v1",
    point_cloud_binding: POINT_CLOUD_BINDING_VERSION,
    figures: Object.freeze(figures),
    counts: Object.freeze({
      bound: figures.filter((f) => f.status !== "UNBOUND").length,
      unbound: figures.filter((f) => f.status === "UNBOUND").length,
    }),
  });
}
