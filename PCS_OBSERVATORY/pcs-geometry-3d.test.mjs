/**
 * The 3D vocabulary draft, and what stands between it and a freeze.
 *
 * Nothing here decides the open questions. The tests hold that they are
 * reported: a composite described as a composite is flagged, a 2D operator
 * with no 3D counterpart is listed, and a draft with blockers cannot be
 * frozen.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  STATUS, DIMENSION_LADDER, OUT_OF_SCOPE, KIND, ELEMENTS_3D, OPERATORS_3D, COMPOSITION_3D,
  element3d, operator3d, compositeCandidates, liftReport, undeclared3d, compositionsSpellingOut,
  freezeBlockers, canFreeze3d,
} from "./pcs-geometry-3d.js";
import { VOCABULARY_2D, VERB, ELEMENT } from "./pcs-geometry-verbs.js";

test("the ladder runs 2D, 3D, 3D+t, 4D source to 3D projection, and stops", () => {
  assert.deepEqual(DIMENSION_LADDER.map((s) => s.stage), ["2D", "3D", "3D+t", "4D_SOURCE_TO_3D_PROJECTION"]);
  assert.ok(OUT_OF_SCOPE.includes("D5"));
  assert.ok(!DIMENSION_LADDER.some((s) => /D5|5D/.test(s.stage)), "a D5 stage was added to the ladder");
});

test("the ladder agrees with the frozen 2D manifest", () => {
  const twoD = DIMENSION_LADDER[0];
  assert.equal(twoD.status, VOCABULARY_2D.status);
  assert.equal(twoD.version, VOCABULARY_2D.version);
});

test("no stage starts before the one before it is frozen", () => {
  for (let i = 1; i < DIMENSION_LADDER.length; i += 1) {
    const previous = DIMENSION_LADDER[i - 1];
    const current = DIMENSION_LADDER[i];
    if (current.status !== STATUS.NOT_STARTED) {
      assert.equal(previous.status, STATUS.FROZEN,
        `${current.stage} is ${current.status} while ${previous.stage} is ${previous.status}`);
    }
  }
});

test("z is vertical in 3D, as the viewer maps it", () => {
  assert.equal(DIMENSION_LADDER[1].axis_semantics.z, "vertical");
});

test("the draft has the author's twelve elements and twenty-four operators", () => {
  assert.equal(ELEMENTS_3D.length, 12);
  assert.equal(OPERATORS_3D.length, 24);
  assert.equal(DIMENSION_LADDER[1].status, STATUS.DRAFT);
});

test("3D identifiers cannot collide with 2D ones", () => {
  const twoD = new Set([...Object.values(VERB), ...Object.values(ELEMENT)]);
  for (const term of [...ELEMENTS_3D, ...OPERATORS_3D]) {
    assert.match(term.id, /^3D\./, `${term.id} is not namespaced`);
    assert.ok(!twoD.has(term.id), `${term.id} is also a 2D identifier`);
  }
  const ids = [...ELEMENTS_3D, ...OPERATORS_3D].map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length, "a 3D identifier is declared twice");
});

test("every lift names a real frozen 2D term", () => {
  const elements2d = new Set(VOCABULARY_2D.elements);
  const operators2d = new Set([...VOCABULARY_2D.core_operators, ...VOCABULARY_2D.extended_operators]);
  for (const e of ELEMENTS_3D) for (const l of e.lifts_from_2d) assert.ok(elements2d.has(l), `${e.id} lifts from unknown ${l}`);
  for (const o of OPERATORS_3D) for (const l of o.lifts_from_2d) assert.ok(operators2d.has(l), `${o.id} lifts from unknown ${l}`);
});

test("depth and orientation are properties, not drawable objects", () => {
  // The same distinction TOPOLOGY needed in 2D: a property qualifies a
  // drawing and cannot be drawn on its own.
  assert.equal(element3d("3D.DEPTH").kind, KIND.PROPERTY);
  assert.equal(element3d("3D.ORIENTATION").kind, KIND.PROPERTY);
  assert.equal(element3d("3D.VOLUME").kind, KIND.OBJECT);
});

test("depth's two senses are recorded, because one moves with the viewer and one does not", () => {
  assert.match(element3d("3D.DEPTH").ambiguity, /viewer/);
  assert.match(element3d("3D.DEPTH").ambiguity, /sea level/);
});

test("pitch, yaw and roll need a body frame; rise and sink need a vertical axis", () => {
  for (const id of ["3D.PITCH", "3D.YAW", "3D.ROLL"]) {
    assert.equal(operator3d(id).requires_frame, "BODY");
    assert.equal(operator3d(id).specialises, "3D.ROTATE");
  }
  assert.equal(operator3d("3D.RISE_SINK").requires_frame, "VERTICAL_AXIS");
});

test("the author's own combinations are reported as composite candidates", () => {
  const byId = Object.fromEntries(compositeCandidates().map((c) => [c.id, c]));
  assert.equal(byId["3D.HELICAL"].verdict, "REMOVABLE_AS_COMPOSITE",
    "the author described a helix as rotation plus advance; that is a combination");
  assert.equal(byId["3D.VORTEX"].verdict, "REMOVABLE_AS_COMPOSITE");
  // An orbit needs a periodic operator, and 3D has none yet.
  assert.equal(byId["3D.ORBIT"].verdict, "COMPOSITE_BUT_PARTS_UNDECLARED");
  assert.deepEqual([...byId["3D.ORBIT"].missing_parts], ["3D.PERIODIC"]);
});

test("the 3D typhoon is exactly VORTEX spelled out", () => {
  assert.ok(compositionsSpellingOut().some((r) => r.name === "typhoon-3d" && r.spells_out === "3D.VORTEX"));
});

test("lifting splits some 2D terms into several 3D ones", () => {
  const report = liftReport(VOCABULARY_2D);
  const split = Object.fromEntries(report.split_on_lift.map((s) => [s.id, s.into]));
  assert.ok(split.ROTATE.includes("3D.PITCH"), "2D rotation no longer splits into body rotations");
  assert.ok(split.BOUNDARY.includes("3D.SHELL") && split.BOUNDARY.includes("3D.SURFACE"));
  assert.deepEqual([...split.SCALE].sort(), ["3D.CONTRACT", "3D.EXPAND"]);
});

test("frozen 2D operators with no 3D counterpart are listed, not assumed to carry over", () => {
  const report = liftReport(VOCABULARY_2D);
  for (const id of ["GENERATE", "BRANCH", "OSCILLATE", "DIFFUSE"]) {
    assert.ok(report.unlifted_operators.includes(id), `${id} is not reported as unlifted`);
  }
  // PERIODIC is lifted, but only as part of ORBIT's description, and ORBIT
  // cannot be written as a 3D composition because 3D has no periodic operator.
  assert.deepEqual([...report.operators.PERIODIC], ["3D.ORBIT"]);
  assert.ok(report.new_in_3d.includes("3D.PLANE"));
});

test("3D compositions cite only declared 3D terms, and hold the rest", () => {
  assert.deepEqual(undeclared3d(), []);
  const cloud = COMPOSITION_3D["cloud-3d"];
  const held = cloud.unresolved_terms.map((t) => t.term);
  assert.ok(held.includes("Particle distribution"));
  assert.ok(held.includes("Internal flow"));
});

test("the draft cannot be frozen while blockers remain, and each blocker names its subject", () => {
  const blockers = freezeBlockers(VOCABULARY_2D);
  assert.ok(blockers.length > 0);
  assert.equal(canFreeze3d(VOCABULARY_2D), false);
  const kinds = new Set(blockers.map((b) => b.kind));
  for (const kind of [
    "COMPOSITE_OPERATOR", "NEAR_DUPLICATE", "TWO_IN_ONE_SLOT", "AMBIGUOUS_ELEMENT",
    "UNLIFTED_2D_OPERATORS", "UNRESOLVED_TERM", "PENDING_FAMILY",
  ]) {
    assert.ok(kinds.has(kind), `no ${kind} blocker reported`);
  }
  for (const b of blockers) assert.ok(b.subject && b.detail, "a blocker without a subject or detail cannot be acted on");
  assert.ok(blockers.some((b) => b.kind === "PENDING_FAMILY" && /torus/.test(b.detail)),
    "the announced sphere/curvature/topology family is not held open");
});

test("3D may be marked frozen only when nothing blocks the freeze", () => {
  // A rule rather than a literal: the status and the blocker list must agree,
  // so marking the draft FROZEN while blockers remain fails here whatever the
  // blockers happen to be.
  const threeD = DIMENSION_LADDER.find((s) => s.stage === "3D");
  if (threeD.status === STATUS.FROZEN) {
    assert.deepEqual(freezeBlockers(VOCABULARY_2D), [],
      "3D is marked frozen with open freeze blockers");
  }
});
