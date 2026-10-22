/**
 * pcs-primitive-volume.js — a solid region of ℝ³, and the boundary it is not.
 *
 *   Surface ≠ Mesh ≠ Solid,  and  ∂Ω ≠ Ω
 *
 * Entry 10 of the 3D primitive dictionary: a three-dimensional region
 * Ω ⊂ ℝ³. A closed watertight mesh may *represent* a solid by being its
 * boundary; it does not become one. Spec in primitive-volume-design-notes.md.
 *
 * Four representations, never silently converted:
 *   IMPLICIT_SOLID     Ω = {x : F(x) ≤ 0}        (08's surface is F = 0)
 *   VOXEL_SOLID        occupancy over finite cells, with its grid kept
 *   TETRAHEDRAL_SOLID  Ω = ⋃ T_i, cells that must not overlap
 *   B_REP_SOLID        an interior defined by a verified closed boundary
 *
 * What is refused, and why:
 *   - a boundary that is open, non-manifold, degenerate, inconsistently
 *     wound or self-intersecting: inside and outside are not defined;
 *   - a negative signed volume: that is an orientation failure
 *     (BOUNDARY_ORIENTATION_REVERSED), never a negative volume, and never
 *     quietly repaired with an absolute value;
 *   - a voxel volume passed off as the continuous one: resolution is not
 *     exactness, and 1024³ does not promote it;
 *   - overlapping tetrahedra summed as a volume: that is double counting;
 *   - mass, centre of mass and physical inertia without a stated density:
 *     geometry does not assign physics.
 */

import { mesh, meshArea, edgeReport, orientationReport, manifoldness, watertightness, signedVolume, MESH_STATUS } from "./pcs-primitive-mesh.js?v=closure-walks-offgraph-v45-ff5c8e6c";

export const VOLUME_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.VOLUME",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 3, ambient: 3, note: "a three-dimensional region of ℝ³ — its boundary is a different object of a different dimension" }),
  definition: "Ω ⊂ ℝ³, given implicitly by F ≤ 0, by voxels, by tetrahedral cells, or by a verified closed boundary",
  representations: Object.freeze(["IMPLICIT_SOLID", "VOXEL_SOLID", "TETRAHEDRAL_SOLID", "B_REP_SOLID"]),
  invariant: "volume ≥ 0 always; density, mass and physical inertia never come from geometry",
  represents: null,
  is_not: Object.freeze(["Surface", "Mesh", "Material", "Mass", "Earth", "Planet", "Phenomenon"]),
});

export const SOLID_STATUS = Object.freeze({
  SOLID_VALID: "SOLID_VALID",
  SOLID_REFUSED: "SOLID_REFUSED",
  EXACT_ANALYTIC_VOLUME: "EXACT_ANALYTIC_VOLUME",
  VOXEL_SOLID_VOLUME: "VOXEL_SOLID_VOLUME",
  CELL_SUM_VOLUME: "CELL_SUM_VOLUME",
  BOUNDARY_INTEGRAL_VOLUME: "BOUNDARY_INTEGRAL_VOLUME",
  UNDERLYING_CONTINUOUS_VOLUME_UNKNOWN: "UNDERLYING_CONTINUOUS_VOLUME_UNKNOWN",
  NOT_PROVIDED: "NOT_PROVIDED",
  NOT_DEFINED: "NOT_DEFINED",
  NO_OVERLAP_DETECTED: "NO_OVERLAP_DETECTED",     // detection, never a proof of disjointness
});

export const SOLID_REASON = Object.freeze({
  NON_CLOSED_BOUNDARY: "NON_CLOSED_BOUNDARY",
  NON_MANIFOLD_BOUNDARY: "NON_MANIFOLD_BOUNDARY",
  DEGENERATE_BOUNDARY: "DEGENERATE_BOUNDARY",
  ORIENTATION_INCONSISTENT: "ORIENTATION_INCONSISTENT",
  BOUNDARY_ORIENTATION_REVERSED: "BOUNDARY_ORIENTATION_REVERSED",
  SELF_INTERSECTING_BOUNDARY: "SELF_INTERSECTING_BOUNDARY",
  OVERLAPPING_CELLS: "OVERLAPPING_CELLS",
  ZERO_VOLUME_CELL: "ZERO_VOLUME_CELL",
  REPEATED_CELL_VERTEX: "REPEATED_CELL_VERTEX",
  EMPTY_SOLID: "EMPTY_SOLID",
  DENSITY_NOT_PROVIDED: "DENSITY_NOT_PROVIDED",
});

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const positive = (x) => Number.isFinite(x) && x > 0;
const frozen = (v) => Object.freeze([...v]);

const refuse = (representation, reason, detail, extra = {}) => Object.freeze({
  kind: "SOLID", representation, status: SOLID_STATUS.SOLID_REFUSED, reason, detail, ...extra,
});

// ── implicit solids ─────────────────────────────────────────────────────────

const IMPLICIT = {
  BALL({ center = [0, 0, 0], radius = 1 }) {
    if (!positive(radius) || !isVec(center)) throw new RangeError("a ball needs a finite centre and radius > 0");
    const R = radius;
    return {
      F: (p) => (dot(sub(p, center), sub(p, center)) - R * R) / (R * R),
      volume: (4 / 3) * Math.PI * R ** 3,
      centroid: frozen(center),
      bounds: Object.freeze([sub(center, [R, R, R]), add(center, [R, R, R])]),
      scale: R,
    };
  },
  CUBOID({ center = [0, 0, 0], halfSizes = [1, 0.7, 0.4] }) {
    if (!isVec(center) || !isVec(halfSizes) || halfSizes.some((h) => !positive(h))) throw new RangeError("a cuboid needs a finite centre and positive half-sizes");
    const h = halfSizes;
    return {
      F: (p) => Math.max(...[0, 1, 2].map((k) => Math.abs(p[k] - center[k]) / h[k])) - 1,
      volume: 8 * h[0] * h[1] * h[2],
      centroid: frozen(center),
      bounds: Object.freeze([sub(center, h), add(center, h)]),
      scale: Math.max(...h),
    };
  },
  // A ball with a concentric spherical cavity: legal, and not ball-shaped.
  SHELL({ center = [0, 0, 0], radius = 1, innerRadius = 0.5 }) {
    if (!positive(radius) || !positive(innerRadius) || innerRadius >= radius) throw new RangeError("a shell needs 0 < innerRadius < radius");
    const R = radius, r = innerRadius;
    return {
      F: (p) => { const d = norm(sub(p, center)); return Math.max(d - R, r - d) / R; },
      volume: (4 / 3) * Math.PI * (R ** 3 - r ** 3),
      centroid: frozen(center),
      bounds: Object.freeze([sub(center, [R, R, R]), add(center, [R, R, R])]),
      scale: R,
      cavities: 1,
    };
  },
};

/** Ω = {x : F(x) ≤ 0}. Distinct from 08's implicit surface, which is F = 0. */
export function implicitSolid(family, params = {}) {
  const make = IMPLICIT[family];
  if (!make) throw new RangeError(`unknown implicit solid family ${family}`);
  const base = make(params);
  return Object.freeze({
    kind: "SOLID", representation: "IMPLICIT_SOLID", family, params: Object.freeze({ ...params }),
    status: SOLID_STATUS.SOLID_VALID, reason: null,
    F: base.F, contains: (p) => base.F(p) <= 0,
    analyticVolume: base.volume, analyticCentroid: base.centroid,
    bounds: base.bounds, scale: base.scale,
    topology: Object.freeze({ connected_components: 1, boundary_components: 1 + (base.cavities || 0), cavities: base.cavities || 0 }),
  });
}

// ── voxel solids ────────────────────────────────────────────────────────────

/**
 * Occupancy over a grid. The grid is part of the representation: its origin,
 * cell size and counts are kept, because the volume this yields is the voxel
 * solid's own, not the volume of whatever it approximates.
 */
export function voxelSolid({ origin = [0, 0, 0], cell = [0.1, 0.1, 0.1], counts = [10, 10, 10], occupied, source = null }) {
  if (!isVec(origin) || !isVec(cell) || cell.some((c) => !positive(c))) throw new RangeError("a voxel grid needs a finite origin and positive cell sizes");
  if (!Array.isArray(counts) || counts.length !== 3 || counts.some((n) => !Number.isInteger(n) || n <= 0)) throw new RangeError("counts must be three positive integers");
  const centreOf = (i, j, k) => [origin[0] + (i + 0.5) * cell[0], origin[1] + (j + 0.5) * cell[1], origin[2] + (k + 0.5) * cell[2]];
  const cells = [];
  for (let i = 0; i < counts[0]; i += 1) for (let j = 0; j < counts[1]; j += 1) for (let k = 0; k < counts[2]; k += 1) {
    if (occupied(centreOf(i, j, k), [i, j, k])) cells.push(Object.freeze([i, j, k]));
  }
  const cellVolume = cell[0] * cell[1] * cell[2];
  return Object.freeze({
    kind: "SOLID", representation: "VOXEL_SOLID",
    status: cells.length ? SOLID_STATUS.SOLID_VALID : SOLID_STATUS.SOLID_REFUSED,
    reason: cells.length ? null : SOLID_REASON.EMPTY_SOLID,
    grid: Object.freeze({ origin: frozen(origin), cell: frozen(cell), counts: frozen(counts), cellVolume }),
    cells: Object.freeze(cells), centreOf,
    // Where the occupancy came from, if anything said so. Without it the
    // continuous volume this may approximate is simply not available.
    source: source ? Object.freeze({ ...source }) : null,
    scale: Math.max(...counts.map((n, k) => (n * cell[k]) / 2)),
  });
}

/** Voxelise an implicit solid — an approximation, and labelled as one. */
export function voxelize(solid, { counts = [24, 24, 24], pad = 1.02 } = {}) {
  if (solid.representation !== "IMPLICIT_SOLID") throw new TypeError("only an implicit solid can be voxelised here");
  const [lo, hi] = solid.bounds;
  const size = [0, 1, 2].map((k) => ((hi[k] - lo[k]) * pad) / counts[k]);
  const origin = [0, 1, 2].map((k) => (lo[k] + hi[k]) / 2 - (size[k] * counts[k]) / 2);
  return voxelSolid({ origin, cell: size, counts, occupied: (p) => solid.contains(p), source: { approximates: `${solid.family} (implicit)`, kind: "APPROXIMATION" } });
}

// ── tetrahedral solids ──────────────────────────────────────────────────────

const tetVolume = (a, b, c, d) => dot(sub(b, a), cross(sub(c, a), sub(d, a))) / 6;

/** Barycentric containment, used only to detect overlapping cells. */
function insideTet(p, [a, b, c, d]) {
  const v = tetVolume(a, b, c, d);
  if (Math.abs(v) < 1e-15) return false;
  const s = [tetVolume(p, b, c, d), tetVolume(a, p, c, d), tetVolume(a, b, p, d), tetVolume(a, b, c, p)].map((x) => x / v);
  return s.every((x) => x > 1e-9);
}

/**
 * Ω = ⋃ T_i. Cells must have four distinct vertices and a volume that is not
 * near zero, and must not overlap — a sum over overlapping cells is double
 * counting. Overlap is *detected* (each cell's centroid against every other),
 * never proven absent: the status says which.
 */
export function tetrahedralSolid(vertices, cells, { epsilon = 1e-9 } = {}) {
  if (!Array.isArray(vertices) || vertices.some((v) => !isVec(v))) throw new TypeError("vertices must be three finite numbers each");
  if (!Array.isArray(cells) || !cells.length) throw new RangeError("a tetrahedral solid needs at least one cell");
  const scale = (() => {
    const lo = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k])));
    const hi = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
    return Math.max(norm(sub(hi, lo)) / 2, Number.MIN_VALUE);
  })();
  for (const [n, c] of cells.entries()) {
    if (!Array.isArray(c) || c.length !== 4) throw new TypeError(`cell ${n} is not four indices`);
    if (c.some((i) => !Number.isInteger(i) || i < 0 || i >= vertices.length)) throw new RangeError(`cell ${n} indexes a vertex that does not exist`);
    if (new Set(c).size !== 4) return refuse("TETRAHEDRAL_SOLID", SOLID_REASON.REPEATED_CELL_VERTEX, `cell ${n} repeats a vertex`);
  }
  const corners = (c) => c.map((i) => vertices[i]);
  const volumes = cells.map((c) => tetVolume(...corners(c)));
  const flat = volumes.findIndex((v) => Math.abs(v) / scale ** 3 <= epsilon);
  if (flat >= 0) return refuse("TETRAHEDRAL_SOLID", SOLID_REASON.ZERO_VOLUME_CELL, `cell ${flat} has volume ${volumes[flat]}`);
  const centroidOf = (c) => mul(corners(c).reduce(add, [0, 0, 0]), 1 / 4);
  for (let i = 0; i < cells.length; i += 1) {
    const p = centroidOf(cells[i]);
    for (let j = 0; j < cells.length; j += 1) {
      if (i === j) continue;
      if (insideTet(p, corners(cells[j]))) return refuse("TETRAHEDRAL_SOLID", SOLID_REASON.OVERLAPPING_CELLS, `cell ${i}'s centroid lies inside cell ${j}`);
    }
  }
  const total = volumes.reduce((s, v) => s + Math.abs(v), 0);
  const centroid = cells.reduce((acc, c, i) => add(acc, mul(centroidOf(c), Math.abs(volumes[i]))), [0, 0, 0]);
  return Object.freeze({
    kind: "SOLID", representation: "TETRAHEDRAL_SOLID", status: SOLID_STATUS.SOLID_VALID, reason: null,
    vertices: Object.freeze(vertices.map(frozen)), cells: Object.freeze(cells.map(frozen)),
    cellVolumes: Object.freeze(volumes.map(Math.abs)), totalVolume: total,
    centroid: frozen(mul(centroid, 1 / total)),
    overlapCheck: SOLID_STATUS.NO_OVERLAP_DETECTED,
    overlapCheckNote: "centroid containment only — detection, not a proof that the cells are disjoint",
    scale,
  });
}

// ── boundary representation ─────────────────────────────────────────────────

/** Segment against triangle (Möller–Trumbore), used for self-intersection. */
function segmentHitsTriangle(p, q, [a, b, c]) {
  const d = sub(q, p), e1 = sub(b, a), e2 = sub(c, a);
  const h = cross(d, e2), det = dot(e1, h);
  if (Math.abs(det) < 1e-14) return false;
  const f = 1 / det, s = sub(p, a);
  const u = f * dot(s, h);
  if (u < 1e-9 || u > 1 - 1e-9) return false;
  const qv = cross(s, e1);
  const v = f * dot(d, qv);
  if (v < 1e-9 || u + v > 1 - 1e-9) return false;
  const t = f * dot(e2, qv);
  return t > 1e-9 && t < 1 - 1e-9;
}

/** Triangles that cross each other, ignoring pairs that share a vertex. */
export function boundarySelfIntersections(m, { limit = 4 } = {}) {
  const hits = [];
  const P = (f) => f.map((i) => m.vertices[i]);
  for (let i = 0; i < m.faces.length && hits.length < limit; i += 1) {
    for (let j = i + 1; j < m.faces.length && hits.length < limit; j += 1) {
      const fi = m.faces[i], fj = m.faces[j];
      if (fi.some((v) => fj.includes(v))) continue;                  // adjacent faces touch by design
      const A = P(fi), B = P(fj);
      const crossed = [[A[0], A[1]], [A[1], A[2]], [A[2], A[0]]].some(([p, q]) => segmentHitsTriangle(p, q, B))
        || [[B[0], B[1]], [B[1], B[2]], [B[2], B[0]]].some(([p, q]) => segmentHitsTriangle(p, q, A));
      if (crossed) hits.push(Object.freeze([i, j]));
    }
  }
  return Object.freeze(hits);
}

/** The signed volume each boundary component encloses: + bounds material, − a cavity. */
function componentVolumes(m) {
  const parent = m.faces.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const e = edgeReport(m);
  for (const row of [...e.interior, ...e.nonManifold]) for (let i = 1; i < row.faces.length; i += 1) { const ra = find(row.faces[0]), rb = find(row.faces[i]); if (ra !== rb) parent[ra] = rb; }
  const sums = new Map();
  m.faces.forEach(([i, j, k], n) => {
    const r = find(n), six = dot(m.vertices[i], cross(m.vertices[j], m.vertices[k]));
    sums.set(r, (sums.get(r) || 0) + six / 6);
  });
  return [...sums.values()];
}

/** Connected components of the faces, by shared edges: boundary components. */
function boundaryComponents(m) {
  const parent = m.faces.map((_, i) => i);
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; };
  for (const e of [...edgeReport(m).interior, ...edgeReport(m).nonManifold]) for (let i = 1; i < e.faces.length; i += 1) union(e.faces[0], e.faces[i]);
  return new Set(m.faces.map((_, i) => find(i))).size;
}

/**
 * A solid defined by its boundary. The boundary must be closed, watertight,
 * manifold, consistently oriented, non-degenerate and free of
 * self-intersections; a negative signed volume is an orientation failure,
 * reported as such and never repaired with an absolute value.
 */
export function bRepSolid(boundary, { checkSelfIntersection = true } = {}) {
  if (!boundary || boundary.kind !== "MESH") throw new TypeError("a B-rep solid is built from a mesh boundary");
  const e = edgeReport(boundary), man = manifoldness(boundary), o = orientationReport(boundary), a = meshArea(boundary);
  if (e.boundary.length) return refuse("B_REP_SOLID", SOLID_REASON.NON_CLOSED_BOUNDARY, `${e.boundary.length} boundary edge(s)`);
  if (man.status !== MESH_STATUS.MANIFOLD) return refuse("B_REP_SOLID", SOLID_REASON.NON_MANIFOLD_BOUNDARY, man.reasons.join(" · "));
  if (a.degenerate.length) return refuse("B_REP_SOLID", SOLID_REASON.DEGENERATE_BOUNDARY, `${a.degenerate.length} degenerate face(s)`);
  if (o.status !== MESH_STATUS.ORIENTATION_CONSISTENT) return refuse("B_REP_SOLID", SOLID_REASON.ORIENTATION_INCONSISTENT, `${o.clashes.length} edge(s) wound the same way`);
  if (checkSelfIntersection) {
    const hits = boundarySelfIntersections(boundary);
    if (hits.length) return refuse("B_REP_SOLID", SOLID_REASON.SELF_INTERSECTING_BOUNDARY, `faces ${hits.map((h) => h.join("×")).join(", ")} cross — inside and outside are not defined`);
  }
  const v = signedVolume(boundary);
  if (v.status !== "VOLUME_DEFINED") return refuse("B_REP_SOLID", SOLID_REASON.NON_CLOSED_BOUNDARY, v.reasons.join(" · "));
  if (v.signed < 0) return refuse("B_REP_SOLID", SOLID_REASON.BOUNDARY_ORIENTATION_REVERSED, `signed boundary integral ${v.signed} < 0 — the boundary's outward orientation is reversed, not a negative volume`, { signed: v.signed });
  // Centroid by the divergence theorem over the closed boundary.
  let cx = [0, 0, 0];
  for (const [i, j, k] of boundary.faces) {
    const A = boundary.vertices[i], B = boundary.vertices[j], C = boundary.vertices[k];
    const n = cross(sub(B, A), sub(C, A));
    for (let d = 0; d < 3; d += 1) {
      const s = [A[d] + B[d], B[d] + C[d], C[d] + A[d]].reduce((acc, x) => acc + x * x, 0);
      cx[d] += (n[d] * s) / 24;
    }
  }
  // Each boundary component is read by its own signed volume: outward-facing
  // pieces bound material, inward-facing ones bound cavities. No homology.
  const parts = componentVolumes(boundary);
  const outer = parts.filter((x) => x > 0).length, cavities = parts.filter((x) => x < 0).length;
  return Object.freeze({
    kind: "SOLID", representation: "B_REP_SOLID", status: SOLID_STATUS.SOLID_VALID, reason: null,
    boundary, volume: v.signed, centroid: frozen(mul(cx, 1 / v.signed)), scale: boundary.scale,
    topology: Object.freeze({
      connected_components: outer, boundary_components: parts.length, cavities,
      note: "components read from each boundary piece's own signed volume; v1.0 computes no homology",
    }),
  });
}

// ── quantities ──────────────────────────────────────────────────────────────

/**
 * The solid's volume, named by how it was obtained. A voxel solid's volume is
 * exactly that voxel solid's; what it approximates is a different quantity,
 * and needs provenance.
 */
export function volume(solid) {
  if (solid.status === SOLID_STATUS.SOLID_REFUSED) return Object.freeze({ quantity: SOLID_STATUS.NOT_DEFINED, value: null, reason: solid.reason, detail: solid.detail });
  switch (solid.representation) {
    case "IMPLICIT_SOLID": return Object.freeze({ quantity: SOLID_STATUS.EXACT_ANALYTIC_VOLUME, value: solid.analyticVolume, of: `${solid.family} (analytic)` });
    case "VOXEL_SOLID": return Object.freeze({
      quantity: SOLID_STATUS.VOXEL_SOLID_VOLUME, value: solid.cells.length * solid.grid.cellVolume,
      of: "this voxel solid, exactly", resolution: solid.grid.counts, cellVolume: solid.grid.cellVolume,
    });
    case "TETRAHEDRAL_SOLID": return Object.freeze({ quantity: SOLID_STATUS.CELL_SUM_VOLUME, value: solid.totalVolume, of: `${solid.cells.length} non-overlapping cells`, overlapCheck: solid.overlapCheck });
    case "B_REP_SOLID": return Object.freeze({ quantity: SOLID_STATUS.BOUNDARY_INTEGRAL_VOLUME, value: solid.volume, of: "the enclosed region of a verified closed boundary" });
    default: throw new RangeError(`unknown representation ${solid.representation}`);
  }
}

/**
 * What a voxel solid approximates: available only when provenance says what
 * it was built from and that source can state its own volume.
 */
export function underlyingContinuousVolume(solid, reference = null) {
  if (solid.representation !== "VOXEL_SOLID") throw new TypeError("only a voxel solid approximates something else here");
  if (!reference || reference.representation !== "IMPLICIT_SOLID" || !solid.source) {
    return Object.freeze({ quantity: SOLID_STATUS.UNDERLYING_CONTINUOUS_VOLUME_UNKNOWN, value: null, note: "resolution is not exactness; without provenance and a source that states its own volume, this is not available" });
  }
  return Object.freeze({ quantity: "UNDERLYING_CONTINUOUS_VOLUME", value: reference.analyticVolume, from: solid.source.approximates, note: "stated by the source, not measured from the voxels" });
}

/** The geometric (volume) centroid — a uniform measure, never a centre of mass. */
export function centroid(solid) {
  if (solid.status === SOLID_STATUS.SOLID_REFUSED) return Object.freeze({ quantity: SOLID_STATUS.NOT_DEFINED, value: null, reason: solid.reason });
  const value = solid.representation === "IMPLICIT_SOLID" ? solid.analyticCentroid
    : solid.representation === "VOXEL_SOLID" ? (() => {
      const s = solid.cells.reduce((acc, [i, j, k]) => add(acc, solid.centreOf(i, j, k)), [0, 0, 0]);
      return frozen(mul(s, 1 / solid.cells.length));
    })()
    : solid.centroid;
  return Object.freeze({ quantity: "GEOMETRIC_CENTROID", value, note: "uniform measure over the region — not a centre of mass" });
}

/**
 * Mass, centre of mass and inertia need a density; without one they are not
 * missing numbers but undefined quantities.
 */
export function massProperties(solid, density = null) {
  const v = volume(solid);
  if (v.value == null) return Object.freeze({ mass: SOLID_STATUS.NOT_DEFINED, centre_of_mass: SOLID_STATUS.NOT_DEFINED, physical_inertia: SOLID_STATUS.NOT_DEFINED, reason: v.reason ?? SOLID_REASON.EMPTY_SOLID });
  if (density == null) {
    return Object.freeze({
      density: SOLID_STATUS.NOT_PROVIDED, mass: SOLID_STATUS.NOT_DEFINED,
      centre_of_mass: SOLID_STATUS.NOT_DEFINED, physical_inertia: SOLID_STATUS.NOT_DEFINED,
      reason: SOLID_REASON.DENSITY_NOT_PROVIDED, note: "geometry does not assign physics",
    });
  }
  if (!positive(density)) throw new RangeError("a uniform density must be a positive number");
  return Object.freeze({
    density, mass: density * v.value,
    centre_of_mass: centroid(solid).value, note: "uniform density stated by the source; the centre of mass coincides with the geometric centroid only because the density is uniform",
    physical_inertia: SOLID_STATUS.NOT_DEFINED, inertia_note: "not in v1.0; a unit-density second moment would be reported under its own name",
  });
}

/** A purely geometric second moment, under its own name, with ρ = 1 written out. */
export function unitDensityGeometricSecondMoment(solid) {
  if (solid.representation !== "VOXEL_SOLID") {
    return Object.freeze({ quantity: "UNIT_DENSITY_GEOMETRIC_SECOND_MOMENT", value: null, note: "v1.0 computes this only for a voxel solid, by summing its cells; it is never a physical inertia tensor" });
  }
  const c = centroid(solid).value, dV = solid.grid.cellVolume;
  const M = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (const [i, j, k] of solid.cells) {
    const r = sub(solid.centreOf(i, j, k), c), rr = dot(r, r);
    for (let a = 0; a < 3; a += 1) for (let b = 0; b < 3; b += 1) M[a][b] += ((a === b ? rr : 0) - r[a] * r[b]) * dV;
  }
  return Object.freeze({ quantity: "UNIT_DENSITY_GEOMETRIC_SECOND_MOMENT", density: 1, value: Object.freeze(M.map(frozen)), note: "ρ = 1 by assumption — a geometric quantity, never a physical inertia tensor" });
}

/** What this solid is made of, or was cut from: only provenance may say. */
export function provenanceClaims(solid, provenance = null) {
  const named = provenance || {};
  return Object.freeze({
    underlying_shape: named.source_shape ? String(named.source_shape) : "UNKNOWN_UNDERLYING_SHAPE",
    material: named.material ? String(named.material) : SOLID_STATUS.NOT_PROVIDED,
    density: named.density != null ? named.density : SOLID_STATUS.NOT_PROVIDED,
    note: "appearance is not evidence; geometry assigns no material, mass, temperature or pressure",
  });
}

// ── specimens ───────────────────────────────────────────────────────────────

/** A cube split into six tetrahedra that fill it exactly and do not overlap. */
export function tetCube({ size = 1, center = [0, 0, 0] } = {}) {
  const h = size / 2;
  const V = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
    .map((v) => add(center, mul(v, h)));
  const cells = [[0, 1, 2, 6], [0, 2, 3, 6], [0, 3, 7, 6], [0, 7, 4, 6], [0, 4, 5, 6], [0, 5, 1, 6]];
  return tetrahedralSolid(V, cells);
}

/**
 * Two tetrahedra that overlap in space, as one closed boundary: each piece is
 * closed, manifold, consistently wound and non-degenerate, so the only thing
 * wrong is that the boundary crosses itself — a single-fault specimen.
 */
export function interpenetratingBoundary({ size = 1, offset = [0.6, 0.2, 0.1] } = {}) {
  const base = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => mul(v, size / Math.sqrt(3)));
  const faces = [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]];
  const V = [...base, ...base.map((v) => add(v, offset))];
  const F = [...faces.map((f) => [...f]), ...faces.map((f) => f.map((i) => i + 4))];
  return mesh(V, F, { id: "INTERPENETRATING" });
}

/** A hollow ball's boundary: an outer sphere plus an inward-facing inner one. */
export function shellBoundary(outer, inner) {
  const V = [...outer.vertices.map((v) => [...v]), ...inner.vertices.map((v) => [...v])];
  const n = outer.vertices.length;
  const F = [...outer.faces.map((f) => [...f]), ...inner.faces.map(([a, b, c]) => [a + n, c + n, b + n])];
  return mesh(V, F, { id: "SHELL_BOUNDARY" });
}
