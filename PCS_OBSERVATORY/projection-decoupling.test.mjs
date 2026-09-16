/**
 * The projection is infrastructure; the artifact is content.
 *
 * The author's requirement, in their words: projection geometry must be
 * artifact-agnostic. The sphere, grid, axes and camera belong to the viewer,
 * not to Kakeya or the rain field, and the artifact tells the renderer how
 * many dimensions it has rather than the other way round.
 *
 * What was coupled before this: the 3D renderer carried one paper's example
 * waypoints and gave them to every trajectory; it drew axes and a grid only
 * when an artifact declared a coordinate-space object; and its source-space
 * line knew exactly two dimension counts and silently drew nothing for the
 * rest.
 */

import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  projectionScaffold, resolveScene, resolveArtifactObjects, resolveComposition,
} from "./pcs-math-renderer-3d.js";
import { renderModeLabel } from "./pcs-math-renderer-nd.js";
import {
  makeProfile, makeMathObject, makeDimension, sourceSpaceLabel,
  OBJECT_TYPE, DIM_STATUS, KAKEYA_RAIN_FIELD_PROFILE, KAKEYA_5D_RESIDUAL_PROFILE,
} from "./pcs-math-profile.js";

const here = path.dirname(fileURLToPath(import.meta.url));

const axis = (symbol, index) => makeDimension({
  id: `t-${symbol}`, index, symbol, label: symbol, meaning: symbol, unit: "1", domain: "ℝ",
  evidenceRef: "test", sourceStatus: DIM_STATUS.SOURCE_DEFINED,
});

/** A profile that has nothing to do with Kakeya or rain. */
function unrelatedProfile({ dims = 3, objects = [], declared = dims } = {}) {
  const symbols = ["p", "q", "r", "s", "u", "w", "v"].slice(0, dims);
  return makeProfile({
    id: "unrelated-test-artifact",
    label: "Unrelated test artifact",
    geometry: { dimensionality: declared, spaces: [{ type: "EUCLIDEAN", label: "test space", dim: declared }] },
    dimensions: symbols.map(axis),
    objects,
    rendererCapability: {},
  });
}

const trajectoryObject = (geometry) => makeMathObject({
  type: OBJECT_TYPE.TRAJECTORY_3D, label: "some path", evidenceRef: "test",
  representationType: "TEST", sourceStatus: DIM_STATUS.SOURCE_DEFINED, geometry,
});

// ── the projection ──────────────────────────────────────────────────────────

test("the projection scaffold takes no artifact and is the same for every artifact", () => {
  assert.equal(projectionScaffold.length, 0, "the scaffold accepts an argument, so it can depend on one");
  const a = resolveScene(KAKEYA_RAIN_FIELD_PROFILE).scaffold;
  const b = resolveScene(unrelatedProfile()).scaffold;
  assert.deepEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
  assert.ok(a.every((o) => o.layer === "PROJECTION"));
});

test("an artifact with no coordinate-space object still gets axes and a grid", () => {
  // It used to get neither: the frame was drawn only when the artifact
  // declared one.
  const scene = resolveScene(unrelatedProfile({ objects: [] }));
  const kinds = scene.scaffold.map((o) => o.kind);
  assert.ok(kinds.includes("AXES"));
  assert.ok(kinds.includes("GRID"));
  assert.deepEqual([...scene.artifact], []);
});

test("artifact objects are never in the projection layer, and the frame is never drawn twice", () => {
  const scene = resolveScene(KAKEYA_RAIN_FIELD_PROFILE);
  assert.ok(scene.artifact.every((o) => o.layer === "ARTIFACT"));
  assert.ok(!scene.artifact.some((o) => o.kind === "AXES" || o.kind === "GRID"),
    "the artifact layer drew its own axes on top of the projection's");
  // Kept for compatibility: resolveComposition is the artifact layer.
  assert.deepEqual(resolveComposition(KAKEYA_RAIN_FIELD_PROFILE), scene.artifact);
});

// ── the artifact ────────────────────────────────────────────────────────────

test("a trajectory is drawn from the artifact's own waypoints", () => {
  const waypoints = [[0.5, -0.2, 0.1], [0.4, 0.1, 0.3], [0.2, 0.3, 0.6]];
  const { drawn } = resolveArtifactObjects(unrelatedProfile({ objects: [trajectoryObject({ waypoints })] }));
  const trajectory = drawn.find((o) => o.kind === "TRAJECTORY");
  assert.ok(trajectory);
  assert.deepEqual(trajectory.data.map((p) => [...p]), waypoints);
});

test("a trajectory without source geometry is withheld, not drawn from another paper", () => {
  // Before the split, this object would have been drawn through
  // (0,0,1) → (0.03,0,0.97): the Kakeya paper's raindrop, under an unrelated
  // artifact's name.
  const { drawn, withheld } = resolveArtifactObjects(unrelatedProfile({ objects: [trajectoryObject(null)] }));
  assert.ok(!drawn.some((o) => o.kind === "TRAJECTORY"));
  assert.deepEqual(withheld.map((w) => w.reason), ["NO_SOURCE_GEOMETRY"]);
});

test("Kakeya's example waypoints live in Kakeya's profile", () => {
  const trajectory = KAKEYA_RAIN_FIELD_PROFILE.objects.find((o) => o.type === OBJECT_TYPE.TRAJECTORY_3D);
  assert.deepEqual(trajectory.geometry.waypoints.map((p) => [...p]), [[0, 0, 1.0], [0.03, 0, 0.97]]);
  assert.match(trajectory.geometry.normalisation, /10 m/);
});

test("the renderers carry no artifact's content", () => {
  // A source assertion, and the right kind: the property is that these files
  // contain no paper's data, so the files are what is checked.
  for (const file of ["pcs-math-renderer-3d.js", "pcs-math-renderer-nd.js"]) {
    const source = readFileSync(path.join(here, file), "utf8");
    for (const leak of [/kakeya/i, /\brain\b/i, /raindrop/i, /atmospher/i, /0\.97/, /Ch\.1/, /residual/i]) {
      assert.doesNotMatch(source, leak, `${file} contains artifact content matching ${leak}`);
    }
  }
});

// ── dimensions come from the artifact ───────────────────────────────────────

test("the source-space line follows whatever dimensionality the artifact declares", () => {
  assert.equal(sourceSpaceLabel(unrelatedProfile({ dims: 3 })), "3D SOURCE SPACE");
  assert.equal(sourceSpaceLabel(unrelatedProfile({ dims: 4 })), "4D SOURCE SPACE — 3D PROJECTION");
  assert.equal(sourceSpaceLabel(unrelatedProfile({ dims: 5 })), "5D SOURCE SPACE — 3D PROJECTION");
  // Six had no case at all before, and drew nothing.
  assert.equal(sourceSpaceLabel(unrelatedProfile({ dims: 6 })), "6D SOURCE SPACE — 3D PROJECTION");
  assert.equal(sourceSpaceLabel(unrelatedProfile({ dims: 2 })), null);
});

test("a declared dimensionality that disagrees with the defined axes is shown as a mismatch", () => {
  // The Kakeya rain profile was exactly this — declared 5, four axes — and
  // the line was omitted without a word.
  const label = sourceSpaceLabel(unrelatedProfile({ dims: 4, declared: 5 }));
  assert.match(label, /MISMATCH/);
  assert.match(label, /declared 5D/);
  assert.match(label, /4 axes/);
});

test("both renderers give the same source-space answer", () => {
  for (const profile of [KAKEYA_RAIN_FIELD_PROFILE, KAKEYA_5D_RESIDUAL_PROFILE, unrelatedProfile({ dims: 6 })]) {
    const shared = sourceSpaceLabel(profile);
    const nd = renderModeLabel(profile);
    if (shared && shared !== "3D SOURCE SPACE") assert.equal(nd, shared, `${profile.id}: the two renderers disagree`);
  }
  assert.equal(renderModeLabel(KAKEYA_RAIN_FIELD_PROFILE), "4D SOURCE SPACE — 3D PROJECTION");
  assert.equal(renderModeLabel(KAKEYA_5D_RESIDUAL_PROFILE), "5D SOURCE SPACE — 3D PROJECTION");
});

test("the 3D HUD uses the shared decision rather than its own", () => {
  const source = readFileSync(path.join(here, "pcs-math-renderer-3d.js"), "utf8");
  assert.match(source, /const sourceSpace = sourceSpaceLabel\(profile\);/);
  assert.doesNotMatch(source, /"[45]D SOURCE SPACE — 3D PROJECTION"/,
    "the 3D renderer has hard-coded a dimension count again");
});
