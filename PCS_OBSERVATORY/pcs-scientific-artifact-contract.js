/**
 * pcs-scientific-artifact-contract.js — the Workspace side of the boundary
 * with another lane (Deep Space first).
 *
 *   DEEP SPACE ── Scientific Artifact Contract ──▶ │ boundary
 *                                                  │ WORKSPACE VALIDATOR  (this file, layer 1)
 *                                                  │ SOURCE RESOLVER      (this file, layer 2)
 *                                                  │ WORKSPACE ADAPTER    → the existing CSV → Point Cloud binding
 *                                                  │ FROZEN REPRESENTATION REGISTRY → MODEL SPACE
 *
 * The other lane hands over a contract only; nothing here imports its code.
 * The contract describes data — which dataset, in which named coordinate
 * system, through which transforms, as which geometric representation — and
 * never a picture. A figure that can only say "I look like this" does not
 * pass. A contract's own `validation.status` is never trusted: every check is
 * redone here.
 *
 * Two layers, so that a correct contract whose dataset is not reachable from
 * here reads CONTRACT_VALID · SOURCE_UNAVAILABLE rather than "invalid".
 * See scientific-artifact-contract.md.
 */

import { bindTable, parseCsvTable, parseHeader, orderDeclaration } from "./pcs-point-cloud-binding.js";
import { primitive, PRIMITIVE_STATUS } from "./pcs-primitive-registry.js";

export const CONTRACT_NAME = "PCS_SCIENTIFIC_ARTIFACT";
export const SUPPORTED_CONTRACT_VERSIONS = Object.freeze(["0.1"]);

export const CONTRACT_REASON = Object.freeze({
  UNSUPPORTED_CONTRACT_VERSION: "UNSUPPORTED_CONTRACT_VERSION",
  MISSING_REQUIRED_FIELD: "MISSING_REQUIRED_FIELD",
  UNKNOWN_REPRESENTATION_TYPE: "UNKNOWN_REPRESENTATION_TYPE",
  SCIENTIFIC_LABEL_NOT_REPRESENTATION: "SCIENTIFIC_LABEL_NOT_REPRESENTATION",
  REPRESENTATION_NOT_SUPPORTED_YET: "REPRESENTATION_NOT_SUPPORTED_YET",
  DIMENSION_MISMATCH: "DIMENSION_MISMATCH",
  UNRESOLVED_COORDINATE_SYSTEM: "UNRESOLVED_COORDINATE_SYSTEM",
  AXIS_SCHEMA_MISMATCH: "AXIS_SCHEMA_MISMATCH",
  UNITS_MISSING: "UNITS_MISSING",
  UNITS_INCONSISTENT: "UNITS_INCONSISTENT",
  DATA_SOURCE_MISSING: "DATA_SOURCE_MISSING",
  IMAGE_AS_NUMERICAL_SOURCE: "IMAGE_AS_NUMERICAL_SOURCE",
  GEOMETRY_BINDING_MISSING: "GEOMETRY_BINDING_MISSING",
  GEOMETRY_BINDING_INVALID: "GEOMETRY_BINDING_INVALID",
  PROVENANCE_INCOMPLETE: "PROVENANCE_INCOMPLETE",
  UNSUPPORTED_TRANSFORM: "UNSUPPORTED_TRANSFORM",
  TRANSFORM_HISTORY_INCOMPLETE: "TRANSFORM_HISTORY_INCOMPLETE",
  // Source layer.
  DATA_SOURCE_UNRESOLVED: "DATA_SOURCE_UNRESOLVED",
  NON_NUMERIC_COORDINATES: "NON_NUMERIC_COORDINATES",
  INVALID_ROWS_PRESENT: "INVALID_ROWS_PRESENT",
  ARTIFACT_VERSION_CONFLICT: "ARTIFACT_VERSION_CONFLICT",
});

/**
 * Geometric representations a contract may name, with the dimensions the
 * dictionary gives them, and the primitive that draws them. Only a frozen
 * primitive makes a representation SUPPORTED.
 */
export const REPRESENTATIONS = Object.freeze({
  POINT_CLOUD: Object.freeze({ intrinsic: 0, ambient: 3, primitive: "3D.PRIMITIVE.POINT_CLOUD" }),
  CURVE: Object.freeze({ intrinsic: 1, ambient: 3, primitive: "3D.PRIMITIVE.CURVE" }),
  SURFACE: Object.freeze({ intrinsic: 2, ambient: 3, primitive: "3D.PRIMITIVE.SURFACE" }),
  VECTOR_FIELD: Object.freeze({ intrinsic: 3, ambient: 3, primitive: "3D.PRIMITIVE.VECTOR_FIELD" }),
  STREAMLINES: Object.freeze({ intrinsic: 1, ambient: 3, primitive: "3D.PRIMITIVE.STREAMLINE_TUBE" }),
  BOUNDARY_REGION: Object.freeze({ intrinsic: 3, ambient: 3, primitive: "3D.PRIMITIVE.BOUNDARY_REGION" }),
  ND_PROJECTION: Object.freeze({ intrinsic: null, ambient: null, primitive: null }),
});

/** Words that name what a thing is, not how it is drawn. */
const SCIENTIFIC_LABEL = /COSMIC|WEB|GALAX|STAR|PLANET|EARTH|RAIN|CLOUD_OF|FILAMENT|VOID|CLUSTER|HALO|STORM|OCEAN|FIELD_OF|VORTEX/i;

/** Named Cartesian frames, and the axis names each requires. */
export const COORDINATE_SYSTEMS = Object.freeze({
  SUPERGALACTIC_CARTESIAN: Object.freeze(["SGX", "SGY", "SGZ"]),
  GALACTIC_CARTESIAN: Object.freeze(["GX", "GY", "GZ"]),
  ICRF_CARTESIAN: Object.freeze(["X", "Y", "Z"]),
  EQUATORIAL_CARTESIAN: Object.freeze(["X", "Y", "Z"]),
});
/** A simulation or instrument frame must be named: SIMULATION_FRAME:<name>. */
const NAMED_FRAME = /^(SIMULATION_FRAME|INSTRUMENT_FRAME):[A-Za-z0-9_.-]+$/;

/** Transforms the Workspace can reproduce. v0.1 reproduces none but identity. */
export const REPRODUCIBLE_TRANSFORMS = Object.freeze(["IDENTITY"]);

const IMAGE = /^(IMAGE|FIGURE|RASTER|SCREENSHOT)$|^(PNG|JPE?G|GIF|WEBP|TIFF?|PDF|SVG)$/i;
const PLACEHOLDER = /_REQUIRED$|^TODO|^TBD$|^UNKNOWN$/i;
const has = (v) => v !== undefined && v !== null && v !== "";
const get = (o, p) => p.split(".").reduce((x, k) => (x == null ? undefined : x[k]), o);

const REQUIRED = Object.freeze([
  "contract", "contract_version", "artifact_id", "artifact_version",
  "representation.type", "representation.dimensions.intrinsic", "representation.dimensions.ambient",
  "coordinates.system", "coordinates.axes", "coordinates.units",
  "data_source.kind", "data_source.format",
  "geometry_binding",
  "provenance.producer", "provenance.source_reference",
]);

/** Layer 1: is the contract, on its own, a coherent description of data? */
export function validateContract(contract) {
  const reasons = [];
  const fail = (code, detail) => reasons.push(Object.freeze({ code, detail }));
  const c = contract || {};

  if (c.contract !== CONTRACT_NAME || !SUPPORTED_CONTRACT_VERSIONS.includes(String(c.contract_version))) {
    fail(CONTRACT_REASON.UNSUPPORTED_CONTRACT_VERSION, `${c.contract ?? "?"} ${c.contract_version ?? "?"}`);
  }
  for (const path of REQUIRED) if (!has(get(c, path))) fail(CONTRACT_REASON.MISSING_REQUIRED_FIELD, path);
  if (!has(c.data_source?.id) && !has(c.data_source?.uri)) fail(CONTRACT_REASON.MISSING_REQUIRED_FIELD, "data_source.id or data_source.uri");

  const type = String(c.representation?.type || "");
  const rep = REPRESENTATIONS[type];
  if (type && !rep) {
    fail(SCIENTIFIC_LABEL.test(type) ? CONTRACT_REASON.SCIENTIFIC_LABEL_NOT_REPRESENTATION : CONTRACT_REASON.UNKNOWN_REPRESENTATION_TYPE, type);
  }
  if (rep) {
    const d = c.representation?.dimensions || {};
    if (rep.intrinsic !== null && (d.intrinsic !== rep.intrinsic || d.ambient !== rep.ambient)) {
      fail(CONTRACT_REASON.DIMENSION_MISMATCH, `${type} is ${rep.intrinsic} in ${rep.ambient}; contract says ${d.intrinsic} in ${d.ambient}`);
    }
    const p = rep.primitive && primitive(rep.primitive);
    if (!p || p.status !== PRIMITIVE_STATUS.FROZEN) fail(CONTRACT_REASON.REPRESENTATION_NOT_SUPPORTED_YET, `${type} has no frozen primitive yet`);
  }

  const system = String(c.coordinates?.system || "");
  const axes = (c.coordinates?.axes || []).map(String);
  if (system && !COORDINATE_SYSTEMS[system] && !NAMED_FRAME.test(system)) fail(CONTRACT_REASON.UNRESOLVED_COORDINATE_SYSTEM, system);
  if (COORDINATE_SYSTEMS[system]) {
    const want = COORDINATE_SYSTEMS[system];
    if (axes.length !== 3 || !want.every((a, i) => a.toUpperCase() === (axes[i] || "").toUpperCase())) {
      fail(CONTRACT_REASON.AXIS_SCHEMA_MISMATCH, `${system} needs axes ${want.join(", ")}; contract names ${axes.join(", ") || "none"}`);
    }
  }
  const units = c.coordinates?.units;
  if (Array.isArray(units)) {
    if (units.length !== 3 || units.some((u) => !has(u))) fail(CONTRACT_REASON.UNITS_MISSING, JSON.stringify(units));
    else if (new Set(units.map((u) => String(u).toLowerCase())).size > 1) fail(CONTRACT_REASON.UNITS_INCONSISTENT, units.join(", "));
  }

  if (IMAGE.test(String(c.data_source?.kind || "")) || IMAGE.test(String(c.data_source?.format || ""))) {
    fail(CONTRACT_REASON.IMAGE_AS_NUMERICAL_SOURCE, `${c.data_source.kind} / ${c.data_source.format} — a picture can show, not supply, the numbers`);
  }
  if (!c.data_source) fail(CONTRACT_REASON.DATA_SOURCE_MISSING, "no data_source");

  const g = c.geometry_binding;
  if (g && (!has(g.x) || !has(g.y) || !has(g.z))) fail(CONTRACT_REASON.GEOMETRY_BINDING_MISSING, "x, y and z must each name a column");
  if (g && type === "POINT_CLOUD" && g.topology && g.topology !== "NONE") fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, `a point cloud has topology NONE, not ${g.topology}`);
  if (g && type === "POINT_CLOUD" && has(g.order_by)) fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, "a point cloud has no order; a declared order makes it a CURVE");
  // A curve's order must be declared, by naming the column that carries it —
  // row order is never evidence, and ordering by a coordinate is a view.
  if (g && type === "CURVE") {
    if (g.topology !== "ORDERED") fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, `a curve has topology ORDERED, not ${g.topology ?? "unstated"}`);
    if (!has(g.order_by)) fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, "a curve needs order_by naming the column that orders its points");
    else if (/^(row|rows|row_order|roworder|file_order|line|line_number)$/i.test(String(g.order_by))) fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, `order_by "${g.order_by}" is the row order, which is never ordering evidence`);
    else if ([g.x, g.y, g.z].some((col) => has(col) && String(col).toUpperCase() === String(g.order_by).toUpperCase())) fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, `order_by "${g.order_by}" is a coordinate`);
  }
  if (g && axes.length === 3 && [g.x, g.y, g.z].some((col, i) => has(col) && String(col).toUpperCase() !== axes[i].toUpperCase())) {
    fail(CONTRACT_REASON.GEOMETRY_BINDING_INVALID, `binding ${[g.x, g.y, g.z].join(", ")} does not follow the axes ${axes.join(", ")}`);
  }

  for (const k of ["producer", "source_reference", "dataset_version"]) {
    const v = c.provenance?.[k];
    if (has(v) && PLACEHOLDER.test(String(v))) fail(CONTRACT_REASON.PROVENANCE_INCOMPLETE, `provenance.${k} is a placeholder: ${v}`);
  }
  for (const t of c.transforms || []) {
    if (!has(t?.kind)) fail(CONTRACT_REASON.TRANSFORM_HISTORY_INCOMPLETE, "a transform without a kind");
    else if (!REPRODUCIBLE_TRANSFORMS.includes(String(t.kind).toUpperCase())) fail(CONTRACT_REASON.UNSUPPORTED_TRANSFORM, String(t.kind));
  }
  if (c.data_source?.transformed === true && !(c.transforms || []).length) {
    fail(CONTRACT_REASON.TRANSFORM_HISTORY_INCOMPLETE, "the source is marked transformed but no transform is listed");
  }

  return Object.freeze({
    layer: "CONTRACT",
    status: reasons.length ? "CONTRACT_INVALID" : "CONTRACT_VALID",
    reasons: Object.freeze(reasons),
    // Whatever the contract says about itself is recorded and ignored.
    claimed_validation: c.validation?.status ?? null,
  });
}

/**
 * Layer 2: does the dataset exist, and does it hold what the contract says?
 * `resolve(dataSource)` returns the CSV text or null; the Workspace passes its
 * own resolver, tests pass fixtures. Draws through the existing Point Cloud
 * binding — no second implementation.
 */
export function resolveSource(contract, resolve) {
  const text = typeof resolve === "function" ? resolve(contract.data_source) : null;
  if (text == null) {
    return Object.freeze({ layer: "SOURCE", status: "SOURCE_UNAVAILABLE", reasons: Object.freeze([Object.freeze({ code: CONTRACT_REASON.DATA_SOURCE_UNRESOLVED, detail: contract.data_source?.uri || contract.data_source?.id })]), figure: null });
  }
  const table = parseCsvTable(text);
  const g = contract.geometry_binding;
  const names = table ? table.columns.map((col) => col.raw.toUpperCase()) : [];
  const ordered = contract.representation?.type === "CURVE";
  const missing = [g.x, g.y, g.z, ...(ordered ? [g.order_by] : [])].filter((col) => !names.includes(String(col).toUpperCase()));
  if (!table || missing.length) {
    return Object.freeze({ layer: "SOURCE", status: "SOURCE_MISMATCH", reasons: Object.freeze([Object.freeze({ code: CONTRACT_REASON.GEOMETRY_BINDING_INVALID, detail: `columns not in the dataset: ${missing.join(", ") || "no table"}` })]), figure: null });
  }
  // Rename the bound columns to the axes the point-cloud binder recognises,
  // carrying the contract's units and frame; everything else stays as stated.
  const axisOf = { [String(g.x).toUpperCase()]: "sgx", [String(g.y).toUpperCase()]: "sgy", [String(g.z).toUpperCase()]: "sgz" };
  const toXYZ = contract.coordinates.system === "SUPERGALACTIC_CARTESIAN" ? axisOf : { [String(g.x).toUpperCase()]: "x", [String(g.y).toUpperCase()]: "y", [String(g.z).toUpperCase()]: "z" };
  const columns = table.columns.map((col) => (toXYZ[col.raw.toUpperCase()] ? { ...parseHeader(toXYZ[col.raw.toUpperCase()]), raw: col.raw } : col));
  const unitsByName = Object.fromEntries(Object.values(toXYZ).map((n, i) => [n, contract.coordinates.units[i]]));
  const nonNumeric = table.rows.findIndex((r) => [g.x, g.y, g.z].some((col) => {
    const v = r[names.indexOf(String(col).toUpperCase())];
    return v !== "" && v != null && Number.isNaN(Number(v)) && !/^(nan|[+-]?inf(inity)?)$/i.test(v);
  }));
  if (nonNumeric >= 0) {
    return Object.freeze({ layer: "SOURCE", status: "SOURCE_MISMATCH", reasons: Object.freeze([Object.freeze({ code: CONTRACT_REASON.NON_NUMERIC_COORDINATES, detail: `row ${nonNumeric + 1}` })]), figure: null });
  }
  const figure = bindTable({
    id: `contract-${contract.artifact_id}`,
    columns, rows: table.rows, unitsByName,
    source: `${contract.title || contract.artifact_id} · ${contract.artifact_id}@${contract.artifact_version}`,
    statedFrame: contract.coordinates.system,
    excerpt: `Scientific Artifact Contract ${contract.contract_version} · ${contract.provenance.producer} · ${contract.provenance.source_reference}`,
    order: ordered ? orderDeclaration(g.order_by, "CONTRACT") : null,
  });
  const ok = figure.status !== "UNBOUND";
  return Object.freeze({
    layer: "SOURCE",
    status: ok ? "SOURCE_RESOLVED" : "SOURCE_MISMATCH",
    reasons: Object.freeze(ok ? [] : [Object.freeze({ code: figure.reason === "INVALID_ROWS_PRESENT" ? CONTRACT_REASON.INVALID_ROWS_PRESENT : String(figure.reason).startsWith("ORDER_") || figure.reason === "TOO_FEW_POINTS" ? CONTRACT_REASON.GEOMETRY_BINDING_INVALID : figure.reason, detail: figure.reason === "INVALID_ROWS_PRESENT" ? figure.detail : `${figure.reason} · ${figure.detail}` })]),
    figure: Object.freeze({ ...figure, contract: Object.freeze({ artifact_id: contract.artifact_id, artifact_version: contract.artifact_version, producer: contract.provenance.producer }) }),
  });
}

/**
 * The same id and version must mean the same content. `ledger` is a Map of
 * "id@version" → content hash, kept by the caller.
 */
export function checkVersion(ledger, contract, contentHash) {
  const key = `${contract.artifact_id}@${contract.artifact_version}`;
  const seen = ledger.get(key);
  if (seen && seen !== contentHash) return Object.freeze({ code: CONTRACT_REASON.ARTIFACT_VERSION_CONFLICT, detail: key });
  ledger.set(key, contentHash);
  return null;
}

/** Both layers. A contract is admitted only when both pass. */
export function admitArtifact(contract, resolve) {
  const contractResult = validateContract(contract);
  const sourceResult = contractResult.status === "CONTRACT_VALID" ? resolveSource(contract, resolve) : null;
  return Object.freeze({
    admitted: contractResult.status === "CONTRACT_VALID" && sourceResult?.status === "SOURCE_RESOLVED",
    contract: contractResult,
    source: sourceResult,
    figure: sourceResult?.figure && sourceResult.status === "SOURCE_RESOLVED" ? sourceResult.figure : null,
  });
}
