/**
 * Entry 21 — the renderer.
 *
 * Two debts are paid here and both are tested: dependence is drawn rather
 * than captioned, and declining is drawn differently from failing.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  DIMENSION_SOURCE, VERIFICATION, INDEX_POSITION, OBJECT_TYPE, ND_REASON,
  dimension, coordinateRecord, basis, chart, representedObject, projectionRequest,
} from "./pcs-primitive-nd-coordinates.js";
import {
  CLAIM_MARK, claimMarkOf, basisSketch, representationReadout,
  refusalGlyph, gateStripModel, GATE_SEQUENCE,
} from "./pcs-primitive-nd-coordinates-render.js";

const coords = (values, extra = {}) => coordinateRecord({
  values, coordinatehood: { stated: true }, ...extra,
});
const headingOf = (lines, h) => (lines.find((l) => l[0] === h) || [])[1];

// ---------------------------------------------------------------------------
// 1 · Dependence is drawn, not captioned
// ---------------------------------------------------------------------------

test("a dependent basis is drawn collinear and an independent one is not", () => {
  const good = basis({ vectors: [[1, 0], [0, 1]], basishood: { stated: true } });
  const bad = basis({ vectors: [[1, 0], [2, 0]], basishood: { stated: true } });

  assert.equal(basisSketch(good).collinear, false);
  assert.equal(basisSketch(bad).collinear, true);
  // The schematic drew these two the same and told them apart in the caption.
  // The evidence admits the distinction, so the picture owes it.
  assert.match(basisSketch(bad).note, /may not be left to the caption/);
  assert.notEqual(basisSketch(good).mark, basisSketch(bad).mark);
});

test("a claim PCS could not check is a third mark, not the second", () => {
  const unverifiable = basis({ basishood: { stated: true }, declaredSize: 3 });
  assert.equal(claimMarkOf(unverifiable), CLAIM_MARK.UNVERIFIABLE);

  const s = basisSketch(unverifiable);
  assert.equal(s.stroke, "DASHED");
  assert.equal(s.queried, true);
  assert.equal(s.collinear, null, "PCS does not know where they point");

  // Three marks for three states, and the two easily conflated are furthest
  // apart: a source that is wrong, and a check that could not be run.
  const marks = new Set([
    claimMarkOf(basis({ vectors: [[1, 0], [0, 1]], basishood: { stated: true } })),
    claimMarkOf(basis({ vectors: [[1, 0], [2, 0]], basishood: { stated: true } })),
    claimMarkOf(unverifiable),
  ]);
  assert.equal(marks.size, 3);
});

// ---------------------------------------------------------------------------
// 2 · Declining and failing are different glyphs
// ---------------------------------------------------------------------------

test("declining to project is a crossed eye; being unable is a question mark", () => {
  const boundary = refusalGlyph(projectionRequest());
  assert.equal(boundary.glyph, "CROSSED_EYE");
  assert.equal(boundary.means, "DELIBERATE");
  assert.equal(boundary.countsAgainstDictionary, false);
  assert.match(boundary.line, /boundary, not an inability/);

  const incapable = refusalGlyph(coordinateRecord({ values: [1, 2] }));
  assert.equal(incapable.glyph, "QUESTION");
  assert.equal(incapable.countsAgainstDictionary, true);

  assert.notEqual(boundary.glyph, incapable.glyph);
});

// ---------------------------------------------------------------------------
// 3 · The record is the picture
// ---------------------------------------------------------------------------

test("the readout carries the rule the schematic lost", () => {
  const lines = representationReadout(coords([1, 2, 3]));
  // The subtitle in the agreed figure lost its negation in a regeneration.
  // This line is where that debt is paid.
  assert.match(headingOf(lines, "PROJECTION"), /NO nD-AS-3D GEOMETRY/);
  assert.match(headingOf(lines, "THIS IS"), /REPRESENTATION RECORD/);
});

test("an unknown dimension says so rather than being left out", () => {
  const unknown = representationReadout(coords([1, 2, 3]));
  assert.match(headingOf(unknown, "DIMENSION"), /UNKNOWN · the numbers were counted/);

  const derived = representationReadout(coords([1, 2, 3], {
    dimension: dimension({ from: DIMENSION_SOURCE.DERIVED_FROM_BASIS, basisSize: 3 }),
  }));
  assert.match(headingOf(derived, "DIMENSION"), /n = 3 · derived, not counted/);
});

test("no basis is an ordinary state and says so", () => {
  assert.match(headingOf(representationReadout(coords([1, 2])), "BASIS"),
    /ordinary state/);

  const withBasis = representationReadout(coords([1, 2]), {
    basis: basis({ vectors: [[1, 0], [0, 1]], basishood: { stated: true } }),
  });
  assert.match(headingOf(withBasis, "PCS VERIFICATION"), /independent and spanning/);
  assert.match(headingOf(withBasis, "ORTHONORMAL"), /a basis is not an orthonormal basis/);
});

test("a contradicted basis keeps its claim in the readout", () => {
  const lines = representationReadout(coords([1, 2]), {
    basis: basis({ vectors: [[1, 0], [2, 0]], basishood: { stated: true } }),
  });
  assert.equal(headingOf(lines, "BASIS CLAIM"), "stated by the source");
  assert.match(headingOf(lines, "PCS VERIFICATION"), /kept beside the contradiction/);
});

test("a check that could not be run is not reported as the source's failing", () => {
  const lines = representationReadout(coords([1, 2]), {
    basis: basis({ basishood: { stated: true }, declaredSize: 2 }),
  });
  assert.match(headingOf(lines, "PCS VERIFICATION"), /not the source's failing/);
});

test("a chart's domain and singular set are in the record", () => {
  const lines = representationReadout(coords([1, 2, 3]), {
    chart: chart({ name: "spherical", singularAt: [[0, 0, 0]] }),
  });
  assert.match(headingOf(lines, "CHART DOMAIN"), /global coverage is not assumed/);
  assert.match(headingOf(lines, "COORDINATE SINGULARITY"), /the chart fails there and the object does not/);
});

test("several representations of one object are said to be one object", () => {
  const lines = representationReadout(coords([1, 1]), {
    object: representedObject({
      objectId: "v", sameObjectStated: true,
      representations: [{ basisId: "B", components: [1, 1] }, { basisId: "B'", components: [2, 0] }],
    }),
  });
  assert.match(headingOf(lines, "REPRESENTATIONS"), /different components are not different objects/);
});

test("an unnamed system and an unspecified index say so rather than nothing", () => {
  const lines = representationReadout(coords([1, 2]));
  assert.equal(headingOf(lines, "SYSTEM"), "NOT NAMED");
  assert.equal(headingOf(lines, "INDEX POSITION"), "UNSPECIFIED");
  assert.equal(headingOf(lines, "OBJECT TYPE"), "UNKNOWN");

  const named = representationReadout(coords([1, 2, 3], {
    systemName: "spherical", indexPosition: INDEX_POSITION.UPPER, objectType: OBJECT_TYPE.VECTOR,
  }));
  assert.match(headingOf(named, "SYSTEM"), /convention NOT STATED/);
  assert.match(headingOf(named, "INDEX POSITION"), /recorded, not exercised/);
});

// ---------------------------------------------------------------------------
// 4 · The gate strip, and a record passing REPRESENTATION
// ---------------------------------------------------------------------------

test("a record passes REPRESENTATION even with no geometry anywhere", () => {
  const strip = gateStripModel(coords([1, 2, 3]));
  assert.equal(strip.marks.length, GATE_SEQUENCE.length);
  assert.deepEqual(strip.marks.map((m) => m.state),
    ["PASSED", "PASSED", "PASSED", "PASSED", "NOT_REACHED"]);
  assert.equal(strip.recordAdmitted, true, "nothing drawn is not nothing admitted");

  const refused = gateStripModel(coordinateRecord({ values: [1, 2] }));
  assert.equal(refused.marks[0].state, "STOPPED");
  assert.equal(new Set(strip.marks.filter((m) => m.state === "PASSED").map((m) => m.state)).size, 1);
});
