/**
 * pcs-primitive-mesh.js — a triangular mesh, and the surface it is not.
 *
 *   M = (V, F),  V = {v_i} ⊂ ℝ³,  F = {(i, j, k)} ordered triples
 *
 * Entry 9 of the 3D primitive dictionary, and the one that exists to hold a
 * line: **a mesh is not a surface**. It may approximate one, but it is its
 * own discrete, combinatorial object, and nothing here assumes a unique
 * smooth surface underlies it. Edges are derived from the faces, never
 * required as input. Spec in primitive-mesh-design-notes.md.
 *
 * What the mesh owns: counts, triangle areas and the mesh area, face
 * normals, a vertex normal marked DERIVED_RENDER_NORMAL, boundary and
 * non-manifold edges, vertex links, watertightness, a signed volume when it
 * is closed and oriented, and χ = V − E + F.
 *
 * What is refused, and why:
 *   - the smooth first and second fundamental forms and K, H: a mesh has no
 *     unique smooth forms, and no density of triangles creates them;
 *   - the underlying surface: a mesh that looks like a sphere is not a
 *     sphere — only provenance may say it approximates one;
 *   - a normal on a degenerate triangle, a volume on an open or
 *     non-manifold mesh, and MANIFOLD from edge counts alone (a bow-tie
 *     vertex passes those), each refused by name.
 *
 * Degeneracy is judged against the mesh's own scale S (2A_f / S² ≤ ε), so a
 * mesh in metres and the same mesh in kilometres are classified alike.
 */

export const MESH_SPEC = Object.freeze({
  id: "3D.PRIMITIVE.MESH",
  version: "1.0",
  dimension: 3,
  dimensions: Object.freeze({ intrinsic: 2, ambient: 3, note: "a 2-dimensional simplicial representation in ℝ³ — this does not claim the input is a 2-manifold" }),
  definition: "M = (V, F) with V ⊂ ℝ³ and F ordered triangles; edges are derived from the faces",
  representations: Object.freeze(["TRIANGLE_MESH"]),
  families: Object.freeze(["TRIANGLE", "PLANE_GRID", "TETRAHEDRON", "ICOSPHERE", "TORUS_MESH", "BROKEN_MESH"]),
  invariant: "a mesh never yields smooth K or H, and never names the surface it may approximate",
  represents: null,
  is_not: Object.freeze(["Surface", "Earth", "Terrain", "Planet", "Field", "Phenomenon", "Solid"]),
});

export const FACE_STATUS = Object.freeze({
  VALID: "VALID",
  NEAR_DEGENERATE: "NEAR_DEGENERATE",          // drawable; its normal must not enter analysis
  DEGENERATE_TRIANGLE: "DEGENERATE_TRIANGLE",  // zero area: no normal
});

export const MESH_STATUS = Object.freeze({
  MANIFOLD: "MANIFOLD",
  NO_NONMANIFOLD_EDGE_DETECTED: "NO_NONMANIFOLD_EDGE_DETECTED",   // weaker than manifold, and says so
  NON_MANIFOLD: "NON_MANIFOLD",
  ORIENTATION_CONSISTENT: "ORIENTATION_CONSISTENT",
  ORIENTATION_INCONSISTENT: "ORIENTATION_INCONSISTENT",
  WATERTIGHT: "WATERTIGHT",
  NOT_WATERTIGHT: "NOT_WATERTIGHT",
  VOLUME_UNDEFINED: "VOLUME_UNDEFINED",
  NOT_DEFINED_FROM_MESH: "NOT_DEFINED_FROM_MESH",
  NOT_AVAILABLE: "NOT_AVAILABLE",
  UNKNOWN_UNDERLYING_SURFACE: "UNKNOWN_UNDERLYING_SURFACE",
  APPROXIMATES_KNOWN_SURFACE: "APPROXIMATES_KNOWN_SURFACE",
  DERIVED_RENDER_NORMAL: "DERIVED_RENDER_NORMAL",
});

export const MESH_THRESHOLDS = Object.freeze({ areaEpsilon: 1e-12, areaNear: 1e-8 });

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => Math.hypot(a[0], a[1], a[2]);
const isVec = (v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite);
const key = (a, b) => (a < b ? `${a}:${b}` : `${b}:${a}`);

/**
 * A triangular mesh. Faces name three distinct vertices that exist; the
 * scale is half the bounding box's diagonal, and is what degeneracy is
 * judged against.
 */
export function mesh(vertices, faces, { id = null } = {}) {
  if (!Array.isArray(vertices) || !vertices.length) throw new RangeError("a mesh needs vertices");
  if (!Array.isArray(faces) || !faces.length) throw new RangeError("a mesh needs at least one face");
  const bad = vertices.findIndex((v) => !isVec(v));
  if (bad >= 0) throw new TypeError(`vertex ${bad} is not three finite numbers`);
  faces.forEach((f, n) => {
    if (!Array.isArray(f) || f.length !== 3) throw new TypeError(`face ${n} is not a triple`);
    if (f.some((i) => !Number.isInteger(i) || i < 0 || i >= vertices.length)) throw new RangeError(`face ${n} indexes a vertex that does not exist: ${f.join(", ")}`);
    if (new Set(f).size !== 3) throw new RangeError(`face ${n} repeats a vertex: ${f.join(", ")}`);
  });
  const lo = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
  const scale = Math.max(norm(sub(hi, lo)) / 2, Number.MIN_VALUE);
  const V = Object.freeze(vertices.map((v) => Object.freeze([...v])));
  const F = Object.freeze(faces.map((f) => Object.freeze([...f])));
  return Object.freeze({
    kind: "MESH", representation: "TRIANGLE_MESH", id,
    vertices: V, faces: F, vertexCount: V.length, faceCount: F.length,
    edgeCount: edgeMap({ vertices: V, faces: F }).size, scale,
  });
}

/** Edges derived from the faces: key "i:j" → { count, directed } occurrences. */
function edgeMap(m) {
  const map = new Map();
  m.faces.forEach((f, n) => {
    for (let s = 0; s < 3; s += 1) {
      const a = f[s], b = f[(s + 1) % 3], k = key(a, b);
      const e = map.get(k) || { a: Math.min(a, b), b: Math.max(a, b), faces: [], directed: [] };
      e.faces.push(n); e.directed.push([a, b]);
      map.set(k, e);
    }
  });
  return map;
}

/** One triangle: its area, its status against the mesh's scale, and its normal where it has one. */
export function faceGeometry(m, index, thresholds = MESH_THRESHOLDS) {
  const [i, j, k] = m.faces[index];
  const c = cross(sub(m.vertices[j], m.vertices[i]), sub(m.vertices[k], m.vertices[i]));
  const twice = norm(c), area = twice / 2;
  const q = twice / (m.scale * m.scale);                         // dimensionless
  if (q <= thresholds.areaEpsilon) return Object.freeze({ index, status: FACE_STATUS.DEGENERATE_TRIANGLE, area, normal: null, q });
  const n = Object.freeze([c[0] / twice, c[1] / twice, c[2] / twice]);
  return Object.freeze({ index, status: q <= thresholds.areaNear ? FACE_STATUS.NEAR_DEGENERATE : FACE_STATUS.VALID, area, normal: n, q });
}

/** Every triangle's area, and the mesh's own area — never "the surface's area". */
export function meshArea(m, thresholds = MESH_THRESHOLDS) {
  const faces = m.faces.map((_, i) => faceGeometry(m, i, thresholds));
  return Object.freeze({
    quantity: "MESH_AREA",
    total: faces.reduce((s, f) => s + f.area, 0),
    faces: Object.freeze(faces),
    degenerate: Object.freeze(faces.filter((f) => f.status === FACE_STATUS.DEGENERATE_TRIANGLE).map((f) => f.index)),
    nearDegenerate: Object.freeze(faces.filter((f) => f.status === FACE_STATUS.NEAR_DEGENERATE).map((f) => f.index)),
  });
}

/** Area-weighted vertex normals, marked as what they are: a rendering quantity. */
export function vertexNormals(m, thresholds = MESH_THRESHOLDS) {
  const acc = m.vertices.map(() => [0, 0, 0]);
  m.faces.forEach((f, n) => {
    const g = faceGeometry(m, n, thresholds);
    if (!g.normal || g.status !== FACE_STATUS.VALID) return;      // a degenerate face contributes nothing
    for (const i of f) for (let k = 0; k < 3; k += 1) acc[i][k] += g.normal[k] * g.area;
  });
  return Object.freeze({
    label: MESH_STATUS.DERIVED_RENDER_NORMAL,
    note: "area-weighted from face normals — not a smooth surface normal",
    normals: Object.freeze(acc.map((v) => (norm(v) > 0 ? Object.freeze([v[0] / norm(v), v[1] / norm(v), v[2] / norm(v)]) : null))),
  });
}

/** Edges by their incidence: boundary (1), interior (2), non-manifold (> 2). */
export function edgeReport(m) {
  const boundary = [], interior = [], nonManifold = [];
  for (const e of edgeMap(m).values()) {
    const row = Object.freeze({ edge: Object.freeze([e.a, e.b]), faces: Object.freeze([...e.faces]) });
    if (e.faces.length === 1) boundary.push(row);
    else if (e.faces.length === 2) interior.push(row);
    else nonManifold.push(row);
  }
  return Object.freeze({ boundary: Object.freeze(boundary), interior: Object.freeze(interior), nonManifold: Object.freeze(nonManifold), total: boundary.length + interior.length + nonManifold.length });
}

/**
 * Winding: on a consistently oriented mesh a shared edge runs one way in one
 * face and the other way in its neighbour.
 */
export function orientationReport(m) {
  const clashes = [];
  for (const e of edgeMap(m).values()) {
    if (e.faces.length !== 2) continue;
    const [p, q] = e.directed;
    if (p[0] === q[0] && p[1] === q[1]) clashes.push(Object.freeze({ edge: Object.freeze([e.a, e.b]), faces: Object.freeze([...e.faces]) }));
  }
  return Object.freeze({
    status: clashes.length ? MESH_STATUS.ORIENTATION_INCONSISTENT : MESH_STATUS.ORIENTATION_CONSISTENT,
    clashes: Object.freeze(clashes),
  });
}

/**
 * The link of each vertex: the opposite edges of its incident faces. On a
 * manifold it is one path (a boundary vertex) or one cycle (an interior
 * one); two or more pieces is a bow-tie, which edge counting alone misses.
 */
export function vertexLinks(m) {
  const around = m.vertices.map(() => []);
  m.faces.forEach((f) => { for (let s = 0; s < 3; s += 1) around[f[s]].push([f[(s + 1) % 3], f[(s + 2) % 3]]); });
  const bowTie = [], isolated = [];
  around.forEach((pairs, v) => {
    if (!pairs.length) { isolated.push(v); return; }
    const adj = new Map();
    for (const [a, b] of pairs) {
      if (!adj.has(a)) adj.set(a, new Set());
      if (!adj.has(b)) adj.set(b, new Set());
      adj.get(a).add(b); adj.get(b).add(a);
    }
    const seen = new Set(), stack = [adj.keys().next().value];
    while (stack.length) {
      const x = stack.pop();
      if (seen.has(x)) continue;
      seen.add(x);
      for (const y of adj.get(x)) if (!seen.has(y)) stack.push(y);
    }
    if (seen.size < adj.size) bowTie.push(v);
  });
  return Object.freeze({ bowTie: Object.freeze(bowTie), isolated: Object.freeze(isolated) });
}

/**
 * Manifoldness. MANIFOLD needs both: no edge with more than two faces, and
 * every vertex link in one piece. With only the first, the answer is
 * NO_NONMANIFOLD_EDGE_DETECTED — which is not manifoldness.
 */
export function manifoldness(m) {
  const e = edgeReport(m), links = vertexLinks(m);
  const reasons = [];
  if (e.nonManifold.length) reasons.push(`${e.nonManifold.length} edge(s) with more than two faces`);
  if (links.bowTie.length) reasons.push(`bow-tie vertex/vertices ${links.bowTie.join(", ")}`);
  const status = reasons.length ? MESH_STATUS.NON_MANIFOLD : MESH_STATUS.MANIFOLD;
  return Object.freeze({
    status, reasons: Object.freeze(reasons),
    boundaryEdges: e.boundary.length, nonManifoldEdges: e.nonManifold.length,
    bowTieVertices: Object.freeze([...links.bowTie]),
    // What edge counting alone would have said, kept separate so it is never mistaken for the whole check.
    edgesOnly: e.nonManifold.length ? MESH_STATUS.NON_MANIFOLD : MESH_STATUS.NO_NONMANIFOLD_EDGE_DETECTED,
  });
}

/** Watertight: closed, manifold, consistently oriented, and no degenerate face in the closure. */
export function watertightness(m, thresholds = MESH_THRESHOLDS) {
  const e = edgeReport(m), man = manifoldness(m), o = orientationReport(m), a = meshArea(m, thresholds);
  const reasons = [];
  if (e.boundary.length) reasons.push(`${e.boundary.length} boundary edge(s)`);
  if (e.nonManifold.length) reasons.push(`${e.nonManifold.length} non-manifold edge(s)`);
  if (man.status !== MESH_STATUS.MANIFOLD) reasons.push(...man.reasons);
  if (o.status !== MESH_STATUS.ORIENTATION_CONSISTENT) reasons.push(`${o.clashes.length} edge(s) with inconsistent winding`);
  if (a.degenerate.length) reasons.push(`${a.degenerate.length} degenerate face(s)`);
  return Object.freeze({ status: reasons.length ? MESH_STATUS.NOT_WATERTIGHT : MESH_STATUS.WATERTIGHT, reasons: Object.freeze(reasons) });
}

/**
 * The signed volume, for a watertight oriented mesh only. Flipping every
 * winding negates it; an open or non-manifold mesh gets VOLUME_UNDEFINED,
 * and no hole is ever filled to make the sum work.
 */
export function signedVolume(m, thresholds = MESH_THRESHOLDS) {
  const w = watertightness(m, thresholds);
  if (w.status !== MESH_STATUS.WATERTIGHT) return Object.freeze({ status: MESH_STATUS.VOLUME_UNDEFINED, reasons: w.reasons, signed: null, enclosed: null });
  let six = 0;
  for (const [i, j, k] of m.faces) six += dot(m.vertices[i], cross(m.vertices[j], m.vertices[k]));
  const signed = six / 6;
  return Object.freeze({ status: "VOLUME_DEFINED", reasons: Object.freeze([]), signed, enclosed: Math.abs(signed) });
}

/** χ = V − E + F, from the unique counts. Genus is not inferred here. */
export function eulerCharacteristic(m) {
  return Object.freeze({
    V: m.vertexCount, E: m.edgeCount, F: m.faceCount,
    chi: m.vertexCount - m.edgeCount + m.faceCount,
    note: "genus is not inferred from χ without manifold, closed, connected and orientable already established",
  });
}

/**
 * The smooth quantities of entry 8, refused by name. They are not missing
 * data to be filled in later by a denser mesh: a mesh has no unique smooth
 * first or second fundamental form.
 */
export function smoothQuantities() {
  return Object.freeze({
    firstFundamentalForm: MESH_STATUS.NOT_AVAILABLE,
    secondFundamentalForm: MESH_STATUS.NOT_AVAILABLE,
    smooth_K: MESH_STATUS.NOT_DEFINED_FROM_MESH,
    smooth_H: MESH_STATUS.NOT_DEFINED_FROM_MESH,
    note: "a discrete estimate would need its own name, estimator, neighbourhood, weighting and assumptions, and never these fields",
  });
}

/**
 * What surface, if any, this mesh approximates. Only provenance may say; the
 * shape of the mesh never does, however dense it is.
 */
export function underlyingSurface(m, provenance = null) {
  const named = provenance && (provenance.source_surface || provenance.SOURCE_SURFACE);
  if (!named) return Object.freeze({ status: MESH_STATUS.UNKNOWN_UNDERLYING_SURFACE, surface: null, note: "no provenance names a surface; appearance is not evidence" });
  return Object.freeze({ status: MESH_STATUS.APPROXIMATES_KNOWN_SURFACE, surface: String(named), note: "stated by provenance — the mesh approximates it; it is not proof the mesh is that surface" });
}

// ── families ────────────────────────────────────────────────────────────────

const scaled = (v, k) => v.map((x) => x * k);

/** The six v1.0 specimens, each carrying one test role. */
export const MESH_FAMILIES = Object.freeze({
  TRIANGLE({ size = 1 } = {}) {
    return mesh([[0, 0, 0], [size, 0, 0], [0, size, 0]], [[0, 1, 2]], { id: "TRIANGLE" });
  },
  PLANE_GRID({ n = 3, size = 1 } = {}) {
    const V = [], F = [];
    for (let i = 0; i <= n; i += 1) for (let j = 0; j <= n; j += 1) V.push([(i / n - 0.5) * 2 * size, (j / n - 0.5) * 2 * size, 0]);
    const at = (i, j) => i * (n + 1) + j;
    for (let i = 0; i < n; i += 1) for (let j = 0; j < n; j += 1) { F.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)]); F.push([at(i, j), at(i + 1, j + 1), at(i, j + 1)]); }
    return mesh(V, F, { id: "PLANE_GRID" });
  },
  TETRAHEDRON({ size = 1 } = {}) {
    const V = [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]].map((v) => scaled(v, size / Math.sqrt(3)));
    // Outward winding: each face seen from outside runs counter-clockwise.
    return mesh(V, [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]], { id: "TETRAHEDRON" });
  },
  ICOSPHERE({ radius = 1, subdivisions = 1 } = {}) {
    const t = (1 + Math.sqrt(5)) / 2;
    let V = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
    let F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
      [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (let s = 0; s < subdivisions; s += 1) {
      const mid = new Map(), out = [];
      const middle = (a, b) => {
        const k = key(a, b);
        if (mid.has(k)) return mid.get(k);
        V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2, (V[a][2] + V[b][2]) / 2]);
        mid.set(k, V.length - 1);
        return V.length - 1;
      };
      for (const [a, b, c] of F) {
        const ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
        out.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
      }
      F = out;
    }
    V = V.map((v) => scaled(v, radius / norm(v)));
    return mesh(V, F, { id: "ICOSPHERE" });
  },
  TORUS_MESH({ majorRadius = 1, minorRadius = 0.35, u = 12, v = 8 } = {}) {
    const V = [], F = [];
    for (let i = 0; i < u; i += 1) for (let j = 0; j < v; j += 1) {
      const a = (2 * Math.PI * i) / u, b = (2 * Math.PI * j) / v, r = majorRadius + minorRadius * Math.cos(b);
      V.push([r * Math.cos(a), r * Math.sin(a), minorRadius * Math.sin(b)]);
    }
    const at = (i, j) => (i % u) * v + (j % v);
    for (let i = 0; i < u; i += 1) for (let j = 0; j < v; j += 1) {
      F.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)]);
      F.push([at(i, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
    return mesh(V, F, { id: "TORUS_MESH" });
  },
  /**
   * Every defect at once, on purpose: a hole, a flipped winding, a
   * degenerate triangle, an edge with three faces, and a bow-tie vertex.
   */
  BROKEN_MESH() {
    const V = [
      [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0],       // 0–3 a square
      [0.5, 0.5, 0.8],                                   // 4 apex over it
      [2, 0, 0], [2, 1, 0],                              // 5, 6 a wing sharing edge 1–2
      [3, 0, 0], [4, 0, 0], [3.5, 1, 0],                 // 7–9 a separate triangle meeting at the bow-tie
      [1, 0, 0.0000000001],                              // 10 a hair away from vertex 1: a degenerate sliver
    ];
    const F = [
      [0, 1, 4], [1, 2, 4],                              // two faces of the pyramid
      [2, 3, 4],                                         // the fourth side is missing: a hole
      [0, 4, 3],
      [1, 5, 2], [5, 6, 2],                              // the wing: edge 1–2 now has three faces
      [2, 1, 10],                                        // a near-zero-area sliver on the same edge
      [1, 7, 8], [1, 8, 9],                              // vertex 1 is also the tip of a separate fan: bow-tie
      [0, 1, 2],                                         // wound the same way as [0, 1, 4] along edge 0–1: a winding clash
    ];
    return mesh(V, F, { id: "BROKEN_MESH" });
  },
});

/** Build a family by name. */
export function meshFamily(name, params = {}) {
  const make = MESH_FAMILIES[name];
  if (!make) throw new RangeError(`unknown mesh family ${name}`);
  return make(params);
}
