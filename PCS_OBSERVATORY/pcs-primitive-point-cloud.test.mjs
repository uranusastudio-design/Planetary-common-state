/**
 * Point Cloud acceptance, gate by gate as in primitive-point-cloud-design-notes.md.
 * Core invariant: a rendered point has area; a mathematical point does not.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import * as PC from "./pcs-primitive-point-cloud.js";
import {
  POINT_CLOUD_SPEC, INPUT_STATUS, PointCloudInputError, inspectRows, pointCloud, uniquePositionCount,
  centroid, boundingBox, covariance, principalAxes, covarianceEllipsoid, projectToPlane,
} from "./pcs-primitive-point-cloud.js";
import { projectPointCloud, markerColors, viewTransform } from "./pcs-primitive-point-cloud-render.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";
import { PRIMITIVE_STATUS, primitive, currentPrimitive, orderViolations } from "./pcs-primitive-registry.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const close = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;

/** A deterministic anisotropic blob, rotated so no axis is a coordinate axis. */
function blob(n = 400, scales = [3, 1.5, 0.5]) {
  const out = [];
  let s = 12345;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const g = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  const a = 0.6, b = 0.3;
  for (let i = 0; i < n; i += 1) {
    const [x, y, z] = [g() * scales[0], g() * scales[1], g() * scales[2]];
    const x1 = x * Math.cos(a) - y * Math.sin(a), y1 = x * Math.sin(a) + y * Math.cos(a);
    const y2 = y1 * Math.cos(b) - z * Math.sin(b), z2 = y1 * Math.sin(b) + z * Math.cos(b);
    out.push([x1 + 1, y2 - 2, z2 + 0.5]);
  }
  return out;
}

// ── G1 input ────────────────────────────────────────────────────────────────

test("G1 a point cloud is N rows of three finite numbers; anything else is refused", () => {
  const pc = pointCloud([[0, 0, 0], [1, 2, 3]]);
  assert.equal(pc.count, 2);
  assert.ok(Object.isFrozen(pc) && Object.isFrozen(pc.points) && Object.isFrozen(pc.points[0]));
  assert.throws(() => pointCloud("abc"), TypeError);
  assert.throws(() => pointCloud([[1, 2]]), TypeError);
  assert.throws(() => pointCloud([[1, "2", 3]]), TypeError);
  assert.throws(() => pointCloud([]), (e) => e instanceof PointCloudInputError && e.status === INPUT_STATUS.EMPTY);
});

test("G1 non-finite rows are counted and refused, and excluded only when asked, with their indices kept", () => {
  const rows = [[0, 0, 0], [1, NaN, 0], [2, 2, 2], [Infinity, 0, 0], [3, 3, 3]];
  const seen = inspectRows(rows);
  assert.deepEqual([seen.total, seen.valid, [...seen.invalidRows]], [5, 3, [1, 3]]);
  assert.throws(() => pointCloud(rows), (e) => e.status === INPUT_STATUS.INVALID_ROWS_PRESENT && e.validCount === 3 && e.invalidRows.join() === "1,3");
  const pc = pointCloud(rows, { excludeInvalid: true });
  assert.equal(pc.count, 3);
  assert.deepEqual([...pc.excludedRows], [1, 3]);
  assert.deepEqual([...pc.sourceRows], [0, 2, 4]);
  assert.throws(() => pointCloud([[NaN, 0, 0]], { excludeInvalid: true }), (e) => e.status === INPUT_STATUS.EMPTY);
});

// ── G2 identity ─────────────────────────────────────────────────────────────

test("G2 duplicates never disappear: rows ≠ unique positions", () => {
  const pc = pointCloud([[1, 1, 1], [1, 1, 1], [1, 1, 1], [2, 0, 0]]);
  assert.equal(pc.count, 4);
  assert.equal(uniquePositionCount(pc), 2);
  // Duplicates weigh in the statistics as the separate observations they are.
  assert.deepEqual([...centroid(pc)], [1.25, 0.75, 0.75]);
  const cam = makeCamera({ theta: 0.5, phi: 0.3, radius: 4 });
  assert.equal(projectPointCloud(pc, cam, { cx: 0, cy: 0, scale: 100 }).markers.length, 4, "a duplicate lost its marker");
});

test("attributes ride along one per point, survive exclusion aligned, and carry no meaning", () => {
  const rows = [[0, 0, 0], [NaN, 0, 0], [1, 1, 1]];
  const pc = pointCloud(rows, { excludeInvalid: true, attributes: { temperature: [10, 20, 30], label: ["a", "b", "c"] } });
  assert.deepEqual([...pc.attributes.temperature], [10, 30]);
  assert.deepEqual([...pc.attributes.label], ["a", "c"]);
  assert.equal(POINT_CLOUD_SPEC.represents, null, "an attribute named temperature gave the cloud a meaning");
  assert.throws(() => pointCloud([[0, 0, 0], [1, 1, 1]], { attributes: { v: [1] } }), TypeError);
});

// ── G3 degeneracy ───────────────────────────────────────────────────────────

test("G3 rank 0, 1, 2 and 3 all build and draw; none is refused", () => {
  const cases = [
    [[[1, 2, 3]], 0],
    [[[1, 1, 1], [1, 1, 1], [1, 1, 1]], 0],
    [[[0, 0, 0], [1, 1, 1], [2, 2, 2], [5, 5, 5]], 1],
    [[[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [3, 2, 0]], 2],
    [blob(200), 3],
  ];
  const cam = makeCamera({ theta: 0.5, phi: 0.3, radius: 4 });
  for (const [rows, rank] of cases) {
    const pc = pointCloud(rows);
    assert.equal(principalAxes(pc).rank, rank, `expected rank ${rank} for ${rows.length} rows`);
    const p = projectPointCloud(pc, cam, { cx: 400, cy: 300, scale: 120, overlays: { box: true, axes: true, ellipsoid: true, centroid: true } });
    assert.equal(p.markers.length, rows.length);
    for (const m of p.markers) assert.ok(Number.isFinite(m.x) && Number.isFinite(m.y), `rank ${rank} drew a non-finite marker`);
  }
});

test("G3 a rotated plane is still rank 2 — rank is measured, not read off the coordinates", () => {
  const n = [1, 2, 2].map((x) => x / 3);
  const u = [2, -1, 0].map((x) => x / Math.sqrt(5));
  const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
  const rows = [];
  for (let i = 0; i < 50; i += 1) { const a = Math.sin(i * 1.7) * 3, b = Math.cos(i * 2.3) * 2; rows.push([0, 1, 2].map((k) => 5 + a * u[k] + b * v[k])); }
  assert.equal(principalAxes(pointCloud(rows)).rank, 2);
});

// ── G4 no surface ───────────────────────────────────────────────────────────

test("G4 no surface: the module offers no normal, inside, volume or surface area", () => {
  for (const name of ["normalAt", "inside", "onSurface", "volume", "surfaceArea", "signedDistance", "implicit"]) {
    assert.equal(PC[name], undefined, `the point cloud exports ${name}`);
  }
  assert.equal(POINT_CLOUD_SPEC.has_surface, false);
  const pc = pointCloud(blob(50));
  assert.equal("normals" in pc, false, "the cloud carries per-point normals");
});

// ── G5 projection ───────────────────────────────────────────────────────────

test("G5 XY, XZ and YZ are orthographic projections of the raw coordinates", () => {
  const rows = [[1, 2, 3], [-4, 5, -6], [7, -8, 9]];
  const pc = pointCloud(rows);
  assert.deepEqual(projectToPlane(pc, "XY").map((p) => [...p]), [[1, 2], [-4, 5], [7, -8]]);
  assert.deepEqual(projectToPlane(pc, "XZ").map((p) => [...p]), [[1, 3], [-4, -6], [7, 9]]);
  assert.deepEqual(projectToPlane(pc, "YZ").map((p) => [...p]), [[2, 3], [5, -6], [-8, 9]]);
  assert.throws(() => projectToPlane(pc, "XW"), RangeError);
});

// ── G6 statistics against an independent reference ─────────────────────────

/** Eigenvalues of a symmetric 3×3 matrix by the closed-form trigonometric solution of its cubic. */
function referenceEigenvalues(A) {
  const p1 = A[0][1] ** 2 + A[0][2] ** 2 + A[1][2] ** 2;
  const q = (A[0][0] + A[1][1] + A[2][2]) / 3;
  const p2 = (A[0][0] - q) ** 2 + (A[1][1] - q) ** 2 + (A[2][2] - q) ** 2 + 2 * p1;
  const p = Math.sqrt(p2 / 6);
  if (p === 0) return [q, q, q];
  const B = A.map((row, i) => row.map((x, j) => (x - (i === j ? q : 0)) / p));
  const det = B[0][0] * (B[1][1] * B[2][2] - B[1][2] * B[2][1]) - B[0][1] * (B[1][0] * B[2][2] - B[1][2] * B[2][0]) + B[0][2] * (B[1][0] * B[2][1] - B[1][1] * B[2][0]);
  const r = Math.max(-1, Math.min(1, det / 2));
  const phi = Math.acos(r) / 3;
  const e1 = q + 2 * p * Math.cos(phi), e3 = q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
  return [e1, 3 * q - e1 - e3, e3];
}

test("G6 centroid, bounds, covariance and eigenvalues match an independent computation", () => {
  const rows = blob(500);
  const pc = pointCloud(rows);
  const N = rows.length;
  const mean = [0, 1, 2].map((k) => rows.reduce((s, r) => s + r[k], 0) / N);
  assert.ok(centroid(pc).every((x, k) => close(x, mean[k], 1e-12)));
  const bb = boundingBox(pc);
  assert.ok([0, 1, 2].every((k) => bb.min[k] === Math.min(...rows.map((r) => r[k])) && bb.max[k] === Math.max(...rows.map((r) => r[k]))));
  // Covariance the other way round: E[x xᵀ] − E[x] E[x]ᵀ.
  const ref = [0, 1, 2].map((i) => [0, 1, 2].map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0) / N - mean[i] * mean[j]));
  const cov = covariance(pc);
  for (let i = 0; i < 3; i += 1) for (let j = 0; j < 3; j += 1) assert.ok(close(cov[i][j], ref[i][j], 1e-9), `Σ[${i}][${j}]`);
  const lam = principalAxes(pc).eigenvalues, lamRef = referenceEigenvalues(ref);
  for (let i = 0; i < 3; i += 1) assert.ok(close(lam[i], lamRef[i], 1e-9), `λ${i} ${lam[i]} against ${lamRef[i]}`);
  // And each unique axis is an eigenvector: Σ v = λ v.
  for (const a of principalAxes(pc).axes) {
    const Sv = [0, 1, 2].map((i) => cov[i].reduce((s, x, j) => s + x * a.direction[j], 0));
    assert.ok(Sv.every((x, i) => close(x, a.value * a.direction[i], 1e-9)));
  }
});

// ── G7 PCA degeneracy ───────────────────────────────────────────────────────

test("G7 repeated eigenvalues claim no unique axis; distinct ones do", () => {
  // The eight corners of a cube: Σ is a multiple of the identity.
  const cube = [];
  for (let k = 0; k < 8; k += 1) cube.push([0, 1, 2].map((i) => ((k >> i) & 1 ? 1 : -1)));
  const pa = principalAxes(pointCloud(cube));
  assert.equal(pa.rank, 3);
  assert.ok(pa.axes.every((a) => a.multiplicity === 3 && !a.unique && a.direction === null), "a cube's corners were given a principal axis");

  // A square in a plane: two equal eigenvalues, one zero.
  const square = pointCloud([[1, 1, 0], [1, -1, 0], [-1, 1, 0], [-1, -1, 0]]);
  const ps = principalAxes(square);
  assert.equal(ps.rank, 2);
  assert.deepEqual(ps.axes.map((a) => a.unique), [false, false, true]);
  assert.ok(ps.axes[2].direction.every((x, i) => close(Math.abs(x), [0, 0, 1][i], 1e-12)), "the zero-variance axis is not the plane normal");

  const general = principalAxes(pointCloud(blob(300)));
  assert.ok(general.axes.every((a) => a.unique && a.direction), "a general cloud lost a principal axis");

  // The covariance ellipsoid is well defined even when its axes are not.
  const el = covarianceEllipsoid(pointCloud(cube), 1);
  assert.ok(el.derived && el.semiAxes.every((s) => close(s, 1, 1e-12)));
  assert.deepEqual([...el.axesUnique], [false, false, false]);
});

// ── G8 render separation and G9 camera ──────────────────────────────────────

test("G8 point size, opacity and colour leave the coordinates untouched", () => {
  const rows = blob(120);
  const pc = pointCloud(rows, { attributes: { v: rows.map((r) => r[2]), cls: rows.map((_, i) => (i % 3 ? "a" : "b")) } });
  const cam = makeCamera({ theta: 0.9, phi: 0.4, radius: 4 });
  const view = { cx: 400, cy: 300, scale: 120 };
  const small = projectPointCloud(pc, cam, { ...view, pointSize: 1 });
  const big = projectPointCloud(pc, cam, { ...view, pointSize: 12, colorBy: "v" });
  const byIndex = (p) => [...p.markers].sort((a, b) => a.index - b.index).map((m) => [m.x, m.y]);
  assert.deepEqual(byIndex(small), byIndex(big), "marker size or colour moved a point");
  assert.deepEqual(pc.points.map((p) => [...p]), rows, "drawing changed the raw coordinates");
  assert.equal(new Set(markerColors(pc, "cls")).size, 2);
  assert.equal(markerColors(pc, "missing"), null);
});

test("G9 the camera changes the projection only; statistics do not depend on the view", () => {
  const pc = pointCloud(blob(200));
  const before = JSON.stringify([centroid(pc), covariance(pc), principalAxes(pc)]);
  for (const [theta, phi] of [[0, 0], [1.2, 0.8], [3, -0.6]]) projectPointCloud(pc, makeCamera({ theta, phi, radius: 4 }), { cx: 0, cy: 0, scale: 50, overlays: { axes: true } });
  assert.equal(JSON.stringify([centroid(pc), covariance(pc), principalAxes(pc)]), before);
  // The view transform is one offset and one scale; it is not stored on the cloud.
  const t = viewTransform(pc);
  assert.ok(t.k > 0 && t.offset.length === 3 && !("transform" in pc));
});

test("markers are painted far to near, so a nearer marker covers a farther one", () => {
  const pc = pointCloud(blob(80));
  const p = projectPointCloud(pc, makeCamera({ theta: 0.4, phi: 0.3, radius: 4 }), { cx: 0, cy: 0, scale: 100 });
  for (let i = 1; i < p.markers.length; i += 1) assert.ok(p.markers[i - 1].depth >= p.markers[i].depth);
});

test("a principal axis is drawn only when it is unique", () => {
  const cube = [];
  for (let k = 0; k < 8; k += 1) cube.push([0, 1, 2].map((i) => ((k >> i) & 1 ? 1 : -1)));
  const p = projectPointCloud(pointCloud(cube), makeCamera({ theta: 0.4, phi: 0.3, radius: 4 }), { cx: 0, cy: 0, scale: 100, overlays: { axes: true } });
  assert.ok(p.overlays.axes.every((a) => a.segment === null), "an axis was drawn for a cloud with no unique axis");
  const g = projectPointCloud(pointCloud(blob(200)), makeCamera({ theta: 0.4, phi: 0.3, radius: 4 }), { cx: 0, cy: 0, scale: 100, overlays: { axes: true } });
  assert.ok(g.overlays.axes.every((a) => a.segment));
});

// ── meaning and registry ────────────────────────────────────────────────────

test("the point cloud represents nothing, and says what it is not", () => {
  assert.equal(POINT_CLOUD_SPEC.represents, null);
  assert.equal(POINT_CLOUD_SPEC.invariant, "a rendered point has area; a mathematical point does not");
  for (const w of ["Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"]) assert.ok(POINT_CLOUD_SPEC.is_not.includes(w));
});

test("no artifact leaks into the point cloud modules", () => {
  const banned = /\b(kakeya|raindrop|atmospher|residual|evidence|planet|earth|lidar|galax|star|particle|droplet)\w*/i;
  for (const file of ["pcs-primitive-point-cloud.js", "pcs-primitive-point-cloud-render.js"]) {
    const text = readFileSync(path.join(here, file), "utf8").replace(/"Earth", "Rain", "Kakeya", "Planet", "Field", "Phenomenon"/g, "");
    const hit = text.split("\n").find((l) => banned.test(l));
    assert.equal(hit, undefined, `${file} mentions an artifact: ${hit}`);
  }
});

test("the point cloud is entry 6, frozen with its boundary policy recorded", () => {
  const k = primitive("3D.PRIMITIVE.POINT_CLOUD");
  assert.equal(k.order, 6);
  assert.equal(k.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(k.human_visual_acceptance.by, "Alvin");
  assert.ok(k.known_boundaries.includes("PCA_AXIS_NOT_UNIQUE"));
  // A frozen entry is never the one currently open. With all sixteen
  // frozen there is nothing open at all, and currentPrimitive() is null —
  // which satisfies this more strongly than any other id would.
  assert.ok(currentPrimitive() === null || currentPrimitive().id !== "3D.PRIMITIVE.POINT_CLOUD");
  assert.deepEqual(orderViolations(), []);
});

test("every file the point cloud entry names exists", () => {
  const k = primitive("3D.PRIMITIVE.POINT_CLOUD");
  for (const key of ["module", "renderer", "acceptance", "preview", "design_notes"]) {
    assert.doesNotThrow(() => readFileSync(path.join(here, k[key])), `${key} ${k[key]} is missing`);
  }
});
