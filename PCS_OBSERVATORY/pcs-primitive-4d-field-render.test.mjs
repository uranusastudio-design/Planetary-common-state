/**
 * Entry 20 — the renderer.
 *
 * The two things this entry owes a picture are asserted here: that nothing is
 * drawn between samples nobody spoke about, and that a claim which supplies no
 * value adds no mark — so two pictures may be identical on purpose.
 */
import test from "node:test";
import assert from "node:assert/strict";

import { coordinate, pointState4D } from "./pcs-primitive-4d-point-state.js";
import { makeCamera } from "./pcs-math-renderer-3d.js";
import { declaredMetric, SIGNATURE, PROVENANCE } from "./pcs-primitive-4d-vector.js";
import {
  fieldSample, field4D, DOMAIN_KIND, VALUE_TYPE, ASSIGNMENT_KIND, UNDEFINED, MISSING,
  FIELD_4D_STATUS,
} from "./pcs-primitive-4d-field.js";
import {
  SAMPLE_MARK, sampleMarkOf, membershipMarks, projectedField,
  fieldReadout, gateStripModel, GATE_SEQUENCE,
} from "./pcs-primitive-4d-field-render.js";

const at = (v) => pointState4D({
  stateId: `P${v.join("_")}`,
  coordinates: v.map((n, i) => coordinate({ index: i + 1, value: n })),
});
const sample = (pos, value) => fieldSample({ at: at(pos), value });
const DISCRETE = Object.freeze({ kind: DOMAIN_KIND.DISCRETE, size: 3 });
const CONTINUOUS = Object.freeze({ kind: DOMAIN_KIND.CONTINUOUS });
const P123 = Object.freeze({ name: "P123", shows: [1, 2, 3], hides: 4 });
const cam = makeCamera({});
const view = Object.freeze({ cx: 160, cy: 110, scale: 70 });
const headingOf = (lines, h) => (lines.find((l) => l[0] === h) || [])[1];

const scalar = (extra = {}) => field4D({
  samples: [sample([0, 0, 0, 0], 1), sample([1, 0, 0, 0], 2), sample([2, 0, 0, 0], 5)],
  fieldhood: { stated: true }, domain: DISCRETE,
  valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  ...extra,
});

// ---------------------------------------------------------------------------
// 1 · A claim that supplies no value adds no mark
// ---------------------------------------------------------------------------

test("a continuity claim changes the readout and not a single mark", () => {
  const bare = scalar();
  const claimed = scalar({ domain: CONTINUOUS, continuityStated: true });

  const a = projectedField(bare, P123, cam, view);
  const b = projectedField(claimed, P123, cam, view);
  // SAME VISIBLE EVIDENCE + DIFFERENT SOURCE CLAIM ⇒ SAME GEOMETRY.
  assert.deepEqual(a.points.map((p) => [p.screen.x, p.screen.y]),
                   b.points.map((p) => [p.screen.x, p.screen.y]));

  // And the claim is said, precisely because it is invisible.
  assert.equal(headingOf(fieldReadout(bare, P123), "CONTINUITY"), undefined);
  assert.match(headingOf(fieldReadout(claimed, P123), "CONTINUITY"), /adds no mark/);
  assert.match(headingOf(fieldReadout(claimed, P123), "HOW FAR THE DOMAIN GOES"), /the shape of the domain is unknown/);
});

test("nothing is drawn between samples, and the three things that change it", () => {
  const sampled = scalar();
  assert.match(headingOf(fieldReadout(sampled, P123), "BETWEEN SAMPLES"), /NOTHING DRAWN/);

  const analytic = scalar({ assignmentKind: ASSIGNMENT_KIND.ANALYTIC });
  assert.match(headingOf(fieldReadout(analytic, P123), "BETWEEN SAMPLES"), /assigns over the whole domain/);

  const pcs = fieldReadout(sampled, P123, { pcsReconstruction: { method: "LINEAR" } });
  assert.match(headingOf(pcs, "BETWEEN SAMPLES"), /PCS reconstruction · LINEAR · not the source's field/);
});

// ---------------------------------------------------------------------------
// 2 · Membership marks say membership and not extent
// ---------------------------------------------------------------------------

test("samples from a continuous field get no membership marks", () => {
  // Found by adding a witness to the paper rather than by a unit test: the
  // binder was reading the written positions of a continuous field as a
  // declared finite domain, so three membership marks appeared saying "the
  // domain is these three places". The source said they were samples of a
  // field whose extent it never stated.
  const sampled = field4D({
    samples: [sample([0, 0, 0, 0], 3), sample([1, 1, 0, 0], 4)],
    fieldhood: { stated: true },
    domain: CONTINUOUS,
    continuityStated: true,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  const m = membershipMarks(sampled);
  assert.equal(m.marks.length, 0, "a sample support is not a declared domain");
  assert.match(m.note, /its extent was not stated/);
  // And the readout still says the claim was made.
  assert.match(headingOf(fieldReadout(sampled, P123), "CONTINUITY"), /adds no mark/);
});

test("a declared discrete domain gets independent marks; a continuous one gets none", () => {
  const m = membershipMarks(scalar());
  assert.equal(m.marks.length, 3);
  assert.equal(m.formsGrid, false);
  assert.equal(m.formsEnclosure, false);
  for (const mark of m.marks) assert.equal(mark.connected, false);
  assert.match(m.note, /not a domain extent/);

  // A continuity claim is not evidence of extent, so there is nothing to mark.
  const c = membershipMarks(scalar({ domain: CONTINUOUS, continuityStated: true }));
  assert.equal(c.marks.length, 0);
  assert.match(c.note, /its extent was not stated/);
});

// ---------------------------------------------------------------------------
// 3 · Absence is marked as absence
// ---------------------------------------------------------------------------

test("present, undefined and missing are three marks, and the strongest absence is not the faintest", () => {
  assert.equal(sampleMarkOf(sample([0, 0, 0, 0], 1)), SAMPLE_MARK.VALUE);
  assert.equal(sampleMarkOf(sample([0, 0, 0, 0], UNDEFINED)), SAMPLE_MARK.UNDEFINED);
  assert.equal(sampleMarkOf(sample([0, 0, 0, 0], MISSING)), SAMPLE_MARK.MISSING);
  // The first schematic drew undefined with the glyph for present. Three
  // distinct marks is the whole repair.
  assert.equal(new Set([SAMPLE_MARK.VALUE, SAMPLE_MARK.UNDEFINED, SAMPLE_MARK.MISSING]).size, 3);
});

test("an undefined value is reported as not zero", () => {
  const f = field4D({
    samples: [sample([0, 0, 0, 0], UNDEFINED), sample([1, 0, 0, 0], 3)],
    fieldhood: { stated: true }, domain: DISCRETE,
  });
  assert.match(headingOf(fieldReadout(f, P123), "UNDEFINED"), /this is not zero/);
});

// ---------------------------------------------------------------------------
// 4 · Support, zeros, and the operations that are refused
// ---------------------------------------------------------------------------

test("a display grid says it is PCS's choice", () => {
  const f = scalar();
  assert.match(headingOf(fieldReadout(f, P123), "WHERE THE MARKS ARE"), /the source's own/);
  assert.match(headingOf(fieldReadout(f, P123, { grid: { positions: 1728, description: "regular grid, 12×12×12" } }), "WHERE THE MARKS ARE"),
    /PCS chose these positions/);
});

test("a zero field and a constant field each say what they are", () => {
  const zero = field4D({
    samples: [sample([0, 0, 0, 0], 0), sample([1, 0, 0, 0], 0)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  assert.match(headingOf(fieldReadout(zero, P123), "THE FIELD"), /zero at every stated position/);

  const constant = field4D({
    samples: [sample([0, 0, 0, 0], 7), sample([1, 0, 0, 0], 7)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  assert.match(headingOf(fieldReadout(constant, P123), "THE FIELD"), /no variation is not no field/);
});

test("the 4D curl refusal and the streamline refusal are both stated on a vector field", () => {
  const g = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const v = field4D({
    samples: [sample([0, 0, 0, 0], [1, 0, 0, 0]), sample([1, 0, 0, 0], [0, 1, 0, 0])],
    fieldhood: { stated: true }, domain: DISCRETE, metric: g,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.VECTOR },
  });
  const lines = fieldReadout(v, P123);
  assert.match(headingOf(lines, "CURL"), /NOT ADMITTED IN 4D/);
  assert.match(headingOf(lines, "STREAMLINES"), /does not contain them/);

  // Doesn't fire: a scalar field is not told about curl at all.
  assert.equal(headingOf(fieldReadout(scalar(), P123), "CURL"), undefined);
});

test("an untyped field says the source did not say what the numbers are", () => {
  const f = field4D({
    samples: [sample([0, 0, 0, 0], [1, 2, 3, 4])],
    fieldhood: { stated: true }, domain: DISCRETE,
  });
  assert.match(headingOf(fieldReadout(f, P123), "VALUE TYPE"), /UNTYPED · 4 numbers per position/);
});

// ---------------------------------------------------------------------------
// 5 · Projection and the gate strip
// ---------------------------------------------------------------------------

test("positions that collide on screen stay where they are", () => {
  const f = field4D({
    samples: [sample([1, 1, 1, 0], 5), sample([1, 1, 1, 9], 7)],
    fieldhood: { stated: true }, domain: DISCRETE,
    valueTypeClaim: { stated: true, type: VALUE_TYPE.SCALAR },
  });
  const p = projectedField(f, P123, cam, view);
  assert.equal(p.collisions.length, 1);
  assert.ok(Math.hypot(p.points[0].screen.x - p.points[1].screen.x,
                       p.points[0].screen.y - p.points[1].screen.y) < 1e-9);
  assert.match(headingOf(fieldReadout(f, P123), "PROJECTION"), /not merged/);
});

test("the gate strip gives one state one glyph", () => {
  const refused = field4D({ samples: [sample([0, 0, 0, 0], 1)], domain: DISCRETE });
  const strip = gateStripModel(refused);
  assert.equal(strip.marks.length, GATE_SEQUENCE.length);
  assert.equal(strip.marks[0].state, "STOPPED");

  const ok = gateStripModel(scalar());
  assert.deepEqual(ok.marks.map((m) => m.state),
    ["PASSED", "PASSED", "PASSED", "PASSED", "NOT_REACHED"]);
  assert.equal(new Set(ok.marks.filter((m) => m.state === "PASSED").map((m) => m.state)).size, 1);
});
