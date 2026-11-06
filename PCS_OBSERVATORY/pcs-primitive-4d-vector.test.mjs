// Entry 18 — 4D Vector. Written against the sealed text spec, before any
// schematic exists, so that nothing here was shaped to fit a picture.
import test from "node:test";
import assert from "node:assert/strict";

const M = await import("./pcs-primitive-4d-vector.js");
const {
  VECTOR_4D_SPEC, VECTOR_4D_STATUS, VECTOR_4D_REASON, VECTOR_KIND, SIGNATURE,
  SEMANTIC_ROLE, PROVENANCE, MISSING,
  REFUSAL_LEVEL, ADMISSION_GATE, admissionTrace,
  component, vector4D, declaredMetric, metricQuantity, projectVector,
  projectedCollision, displayAnchor, displayLength, proportionalDirection,
  attributionOf, ATTRIBUTION_CLASSES,
} = M;

const stated = { stated: true, evidence: "the source calls it a vector" };
const comps = (values, units = [null, null, null, null]) =>
  values.map((v, i) => component({ index: i + 1, value: v, unit: units[i] }));
const V = (values, extra = {}) => vector4D({ components: comps(values), vectorhood: stated, ...extra });

test("four numbers are not a vector until the source says they are", () => {
  // The refusal that keeps 18 from swallowing everything with four numbers in
  // it: a tuple may be a point, a state, a parameter list or a matrix row.
  const bare = vector4D({ components: comps([1, 2, 3, 4]) });
  assert.equal(bare.status, VECTOR_4D_STATUS.VECTOR_REFUSED);
  assert.equal(bare.reason, VECTOR_4D_REASON.VECTORHOOD_NOT_ESTABLISHED);
  assert.match(bare.detail, /only the source may decide/);

  // And the half that must fire: with the source's own word, it binds.
  const v = V([1, 2, 3, 4]);
  assert.equal(v.status, VECTOR_4D_STATUS.VECTOR_VALID);
  assert.deepEqual([...v.values], [1, 2, 3, 4]);
  assert.deepEqual([...v.symbols], ["v1", "v2", "v3", "v4"]);
});

test("identity needs nothing but components and the source's word", () => {
  const v = V([1, 2, 3, 4]);
  // None of these is required for identity, and none of their absences is a
  // defect in the source.
  assert.equal(v.metric, null);
  assert.equal(v.basis, null);
  assert.equal(v.basisRelation, "NOT_STATED");
  assert.equal(v.frame, null);
  assert.deepEqual([...v.semanticRoles], Array(4).fill(SEMANTIC_ROLE.UNKNOWN));
  assert.equal(v.vectorKind, VECTOR_KIND.FREE);
});

test("a component named t is still UNKNOWN", () => {
  const v = vector4D({
    components: [
      component({ index: 1, value: 1 }), component({ index: 2, value: 2 }),
      component({ index: 3, value: 3 }), component({ index: 4, symbol: "t", value: 4 }),
    ],
    vectorhood: stated,
  });
  assert.equal(v.symbols[3], "t", "the source's own symbol is kept");
  assert.equal(v.semanticRoles[3], SEMANTIC_ROLE.UNKNOWN, "and it buys no role at all");
});

test("a declared vector missing a component is incomplete, and says which", () => {
  const v = vector4D({
    components: [
      component({ index: 1, value: 1 }), component({ index: 2, value: MISSING }),
      component({ index: 3, value: 3 }), component({ index: 4, value: MISSING }),
    ],
    vectorhood: stated,
  });
  assert.equal(v.reason, VECTOR_4D_REASON.MISSING_COMPONENT);
  assert.deepEqual([...v.missingComponents], [2, 4]);
  // The module reports the shortage and does not name its cause: whether the
  // manuscript omitted them or the reading truncated is a question about
  // evidence it has never seen. The evidence layer decides.
  assert.equal(attributionOf(v.reason), "UNATTRIBUTED");
});

test("free and anchored are different objects, and a chosen tail says whose it is", () => {
  const free = V([1, 2, 3, 4]);
  const fixed = V([1, 2, 3, 4], { tail: [10, 0, 0, 0] });
  assert.equal(free.vectorKind, VECTOR_KIND.FREE);
  assert.equal(fixed.vectorKind, VECTOR_KIND.SOURCE_ANCHORED);

  // A free vector drawn somewhere is drawn there by us, and the record says so.
  const chosen = displayAnchor(free, [0, 0, 0, 0]);
  assert.equal(chosen.provenance, PROVENANCE.PCS_REPRESENTATION);
  assert.match(chosen.note, /the picture's choice/);

  // An anchored one is placed by the source, and its tail is not ours to move.
  const given = displayAnchor(fixed, [99, 99, 99, 99]);
  assert.equal(given.provenance, PROVENANCE.SOURCE_STATED);
  assert.deepEqual([...given.at], [10, 0, 0, 0], "a source tail is not replaced by a suggested one");
});

test("no metric, no length — and that is not a fault of the source", () => {
  const v = V([1, 2, 3, 4]);
  const q = metricQuantity(v);
  assert.equal(q.status, VECTOR_4D_STATUS.VECTOR_REFUSED);
  assert.equal(q.reason, VECTOR_4D_REASON.MISSING_METRIC);
  assert.match(q.detail, /nothing here is a defect in the source/);
  assert.equal(attributionOf(q.reason), "SOURCE_SILENT");
});

test("matching units do not make a metric", () => {
  const metres = vector4D({ components: comps([1, 2, 3, 4], ["m", "m", "m", "m"]), vectorhood: stated });
  assert.equal(metres.homogeneousUnits, true);
  assert.equal(metres.metric, null, "four metres is still four numbers until a metric is declared");
  assert.equal(metricQuantity(metres).reason, VECTOR_4D_REASON.MISSING_METRIC);
});

test("a declared metric gives a quantity, and only sometimes a norm", () => {
  const euclidean = declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  const v = V([1, 2, 2, 4], { metric: euclidean });
  const q = metricQuantity(v);
  assert.equal(q.quantity, 1 + 4 + 4 + 16);
  assert.equal(q.normAvailable, true);
  assert.equal(q.norm, 5);

  // An indefinite metric can hand back a negative quantity, which has no real
  // root. Calling it a length, or taking its absolute value first, would be
  // inventing one.
  const minkowski = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const spacelike = V([1, 2, 0, 0], { metric: minkowski });
  const timelike = V([3, 1, 0, 0], { metric: minkowski });
  assert.equal(metricQuantity(spacelike).quantity, 3);
  assert.equal(metricQuantity(spacelike).sign, "POSITIVE");
  assert.equal(metricQuantity(timelike).quantity, -8);
  assert.equal(metricQuantity(timelike).sign, "NEGATIVE");
  assert.equal(metricQuantity(timelike).norm, null);
  assert.equal(metricQuantity(timelike).normAvailable, false);
});

test("a signature that contradicts its own diagonal is a source contradiction", () => {
  const bad = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE });
  assert.equal(bad.reason, VECTOR_4D_REASON.CONFLICTING_METRIC);
  assert.equal(attributionOf(bad.reason), "SOURCE_CONTRADICTION");

  // And the half that must not fire.
  assert.equal(declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }).status, VECTOR_4D_STATUS.VECTOR_VALID);
});

test("a contradictory metric refuses the operation, not the vector", () => {
  // The components are perfectly legal, and answering a self-contradicting
  // metric with a blank frame would say the source had written illegal ones.
  const v = V([1, 2, 3, 4], { metric: { diagonal: [-1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE } });
  assert.equal(v.status, VECTOR_4D_STATUS.VECTOR_VALID, "identity survives a metric the source contradicts");
  assert.deepEqual([...v.values], [1, 2, 3, 4]);
  assert.equal(v.metricStatus, "CONTRADICTORY");
  assert.equal(v.metric, null, "no metric is built from a contradiction");

  // What stops is the layer that needed it, and it says why.
  const q = metricQuantity(v);
  assert.equal(q.status, VECTOR_4D_STATUS.VECTOR_REFUSED);
  assert.equal(q.reason, VECTOR_4D_REASON.CONFLICTING_METRIC);
  assert.equal(q.level, REFUSAL_LEVEL.OPERATION);
  assert.match(q.detail, /the components remain what the source wrote/);
  assert.equal(attributionOf(q.reason), "SOURCE_CONTRADICTION");

  // The projection never needed the metric, so it still works.
  assert.equal(projectVector(v, [1, 2, 3]).status, VECTOR_4D_STATUS.VECTOR_VALID);

  // A declared metric with no fault is still built and used.
  const fine = V([1, 2, 2, 4], { metric: declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }) });
  assert.equal(fine.metricStatus, "DECLARED");
  assert.equal(metricQuantity(fine).norm, 5);
});

test("a missing metric stops the length, not the vector", () => {
  const v = V([1, 2, 3, 4]);
  const q = metricQuantity(v);
  assert.equal(q.level, REFUSAL_LEVEL.OPERATION, "the geometry stands; only the talk of length stops");
  assert.equal(v.metricStatus, "NOT_DECLARED");
  assert.equal(projectVector(v, [1, 2, 3]).status, VECTOR_4D_STATUS.VECTOR_VALID);
});

test("the projected vector is labelled P(V), never V", () => {
  const v = V([1, 2, 3, 4], { label: "V" });
  const p = projectVector(v, [1, 2, 3]);
  assert.equal(p.label, "P123(V)");
  assert.equal(p.projection, "P123");
  assert.deepEqual([...p.components3], [1, 2, 3]);
  assert.deepEqual([...p.sourceComponents], [1, 2, 3, 4], "the source travels with the picture");
  assert.deepEqual(p.hiddenComponents.map((c) => c.symbol), ["v4"]);
  assert.equal(p.matrix, "[1 0 0 0 | 0 1 0 0 | 0 0 1 0]");
  assert.equal(p.provenance, PROVENANCE.PCS_REPRESENTATION);
});

test("without a metric the report does not even say the length changed", () => {
  const v = V([1, 2, 3, 4]);
  const p = projectVector(v, [1, 2, 3]);
  assert.equal(p.lengthComparable, false);
  assert.match(p.lengthNote, /cannot be compared by length/);
  assert.match(p.lengthNote, /the component representation/);

  // With a metric there is something to compare, and the claim is still only
  // that the projection does not in general preserve it.
  const withMetric = V([1, 2, 3, 4], { metric: declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }) });
  const q = projectVector(withMetric, [1, 2, 3]);
  assert.equal(q.lengthComparable, true);
  assert.match(q.lengthNote, /does not in general preserve/);
});

test("a projection selects three of four, and says which one it hides", () => {
  const v = V([1, 2, 3, 4]);
  assert.deepEqual([...projectVector(v, [1, 2, 4]).hides], [3]);
  assert.equal(projectVector(v, [1, 2]).reason, VECTOR_4D_REASON.PROJECTION_DIMENSION_MISMATCH);
  assert.equal(projectVector(v, [1, 1, 2]).reason, VECTOR_4D_REASON.INVALID_PROJECTION);
  assert.equal(projectVector(v, [1, 2, 5]).reason, VECTOR_4D_REASON.INVALID_PROJECTION);
});

test("two vectors drawn as one arrow are not one vector", () => {
  const a = projectVector(V([1, 2, 3, 4]), [1, 2, 3]);
  const b = projectVector(V([1, 2, 3, 9]), [1, 2, 3]);
  const collision = projectedCollision(a, b);
  assert.equal(collision.collides, true);
  assert.equal(collision.sameSourceVector, false);
  assert.equal(collision.merged, false);
  assert.match(collision.note, /never a reason to merge them/);

  // Two that do not coincide carry no note claiming they do.
  const c = projectVector(V([9, 9, 9, 9]), [1, 2, 3]);
  assert.equal(projectedCollision(a, c).collides, false);
  assert.equal(projectedCollision(a, c).note, null);
});

test("the drawn length declares which layer it belongs to", () => {
  const v = V([1, 2, 3, 4]);
  const plain = displayLength(v, 2.5);
  assert.deepEqual([...plain.declaration], ["NO METRIC ESTABLISHED", "DISPLAY LENGTH ONLY", "NO SOURCE NORM CLAIMED"]);
  assert.equal(plain.metricEstablished, false);
  // Scaling for visibility changes the picture and not the vector.
  assert.deepEqual([...plain.sourceValues], [1, 2, 3, 4]);
  assert.deepEqual([...v.values], [1, 2, 3, 4]);

  const measured = displayLength(V([1, 2, 2, 4], { metric: declaredMetric({ diagonal: [1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE }) }), 1);
  assert.match(measured.declaration[0], /SOURCE METRIC QUANTITY/);
  assert.match(measured.declaration.join(" "), /norm = 5/);
});

test("direction is proportionality, not an angle", () => {
  const a = V([1, 2, 3, 4]);
  const b = V([2, 4, 6, 8]);
  const same = proportionalDirection(a, b);
  assert.equal(same.proportional, true);
  assert.equal(same.ratio, 2);
  assert.match(same.note, /an angle would need a metric/);

  assert.equal(proportionalDirection(a, V([1, 0, 0, 0])).proportional, false);
  assert.equal(proportionalDirection(a, V([0, 0, 0, 0])).proportional, false, "a zero vector has no direction");
});

test("every refusal is classified, and an unclassified one throws", () => {
  for (const reason of Object.keys(VECTOR_4D_REASON)) {
    assert.ok(ATTRIBUTION_CLASSES.includes(attributionOf(reason)), `${reason} has no class`);
  }
  // Missing a metric is never the source's fault, and a bare tuple is nobody's
  // until more is known.
  assert.equal(attributionOf(VECTOR_4D_REASON.MISSING_METRIC), "SOURCE_SILENT");
  assert.equal(attributionOf(VECTOR_4D_REASON.VECTORHOOD_NOT_ESTABLISHED), "UNATTRIBUTED");
  assert.equal(attributionOf(VECTOR_4D_REASON.REPRESENTATION_NOT_IMPLEMENTED), "DICTIONARY_LIMIT");

  // An operation that wants a basis may not rewrite the source's silence into
  // the source's incompleteness. The binder records the silence; whether an
  // operation can proceed is the operation's own question.
  assert.equal(attributionOf(VECTOR_4D_REASON.MISSING_BASIS), "SOURCE_SILENT");
  assert.throws(() => attributionOf("SOMETHING_NOBODY_CLASSIFIED"), /classify it rather than letting it fall to the source/);
});

test("the entry says what it is not, and records who froze it", () => {
  assert.equal(VECTOR_4D_SPEC.ordinal, 18);
  // Alvin accepted the walk on 2026-10-04 and said 凍結. The version moved
  // because he said so, and the date is kept here so a later reader can find
  // the acceptance record rather than take the word FROZEN on trust.
  assert.match(VECTOR_4D_SPEC.version, /FROZEN/, "only Alvin freezes an entry");
  assert.equal(VECTOR_4D_SPEC.frozen_on, "2026-10-04");
  for (const claim of ["metric", "signature", "norm", "four_velocity", "time_as_fourth_component", "movement"]) {
    assert.ok(VECTOR_4D_SPEC.does_not_imply.includes(claim), `${claim} must be disclaimed`);
  }
  assert.ok(VECTOR_4D_SPEC.is_not.includes("4D Point / State"), "the same tuple is not the same object");
});


test("three refusals that draw nothing are still three different pictures", () => {
  // The ruling: covered of their words, a grey box saying NO GEOMETRY DRAWN is
  // one visual state, not three. The difference is not a colour — it is how
  // far the evidence got, and each refusal carries the structure that shows it.
  const bare = vector4D({ components: comps([1, 2, 3, 4]) });
  const partial = vector4D({
    components: [component({ index: 1, value: 1 }), component({ index: 2, value: 2 }), component({ index: 3, value: 3 }), component({ index: 4, value: MISSING })],
    vectorhood: stated,
  });
  const none = vector4D({ components: [], vectorhood: stated });

  assert.equal(bare.gate, ADMISSION_GATE.IDENTITY);
  assert.equal(partial.gate, ADMISSION_GATE.COMPLETENESS);
  assert.equal(none.gate, ADMISSION_GATE.DATA_PRESENCE);
  assert.equal(new Set([bare.gate, partial.gate, none.gate]).size, 3);

  // A bare tuple is missing nothing: all four values are there, and what is
  // absent is the evidence for calling them a vector. The picture keeps them.
  assert.deepEqual([...bare.sourceRecord], [1, 2, 3, 4]);
  assert.equal(bare.slots, undefined, "there are no component slots before an identity");

  // A short record shows which slot is empty, not merely that one is.
  assert.deepEqual(partial.slots.map((s) => s.present), [true, true, true, false]);
  assert.deepEqual([...partial.missingComponents], [4]);

  // An absent record is empty rather than holed, and says the identity stands.
  assert.equal(none.identityEstablished, true);
  assert.equal(none.componentRecord, "ABSENT");
  assert.deepEqual([...none.slots], []);
});

test("the trace says where the reading stopped, and whether anything may be drawn", () => {
  const good = V([1, 2, 3, 4]);
  const bare = vector4D({ components: comps([1, 2, 3, 4]) });

  // Before the representation gate there is nothing to draw.
  for (const refusal of [bare, vector4D({ components: [], vectorhood: stated })]) {
    const t = admissionTrace(refusal);
    assert.equal(t.geometryAdmitted, false);
    assert.equal(t.steps.find((s) => s.stoppedHere).gate, refusal.gate);
    assert.ok(t.steps.filter((s) => s.passed).length < t.steps.length);
  }

  // After it, the geometry stands and only the derived layer is missing. This
  // is the contrast the two levels of refusal exist for.
  const noMetric = admissionTrace(metricQuantity(good));
  assert.equal(noMetric.stoppedAt, ADMISSION_GATE.DERIVED_OPERATION);
  assert.equal(noMetric.geometryAdmitted, true, "the arrow remains when a derived operation is refused");
  assert.equal(noMetric.level, REFUSAL_LEVEL.OPERATION);
  assert.equal(noMetric.attribution, "SOURCE_SILENT");

  // An admitted vector stopped nowhere.
  const whole = admissionTrace(good);
  assert.equal(whole.stoppedAt, null);
  assert.equal(whole.geometryAdmitted, true);
  assert.equal(whole.attribution, null);
});

test("the canonical null witness is null, and its projection is not", () => {
  // The schematic's first witness, V = (1,2,0,1), gave g(V,V) = 4 under
  // diag(-1,1,1,1) and so proved nothing. This one was chosen over (1,1,0,0)
  // because its projected arrow is plainly non-degenerate: a reader cannot
  // mistake "null" for "its projection happened to come out simple".
  const minkowski = declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE });
  const nullVector = V([3, 1, 2, 2], { metric: minkowski });
  const q = metricQuantity(nullVector);
  assert.equal(q.quantity, 0);
  assert.equal(q.sign, "ZERO");
  assert.deepEqual([...nullVector.values], [3, 1, 2, 2], "a null vector is not a zero vector");

  const p = projectVector(nullVector, [1, 2, 3]);
  assert.deepEqual([...p.components3], [3, 1, 2]);
  assert.ok(p.components3.some((v) => v !== 0), "the arrow may not collapse because g(V,V) is zero");

  // And the witness the schematic used proves nothing at all.
  assert.equal(metricQuantity(V([1, 2, 0, 1], { metric: minkowski })).quantity, 4);

  // A real zero vector is the one whose projection degenerates.
  const zero = V([0, 0, 0, 0], { metric: minkowski });
  assert.equal(metricQuantity(zero).quantity, 0);
  assert.deepEqual([...projectVector(zero, [1, 2, 3]).components3], [0, 0, 0]);
});


test("presence is asked before completeness, and how far each refusal got differs", () => {
  // A record must exist before it can be asked whether it is whole. My own
  // order had completeness first and the schematic's gate bar agreed with it;
  // two readings agreeing is not verification, and the dependency settled it.
  const d1 = vector4D({ components: comps([1, 2, 3, 4]) });
  const d3 = vector4D({ components: [], vectorhood: stated });
  const d2 = vector4D({
    components: [component({ index: 1, value: 1 }), component({ index: 2, value: 2 }), component({ index: 3, value: 3 }), component({ index: 4, value: MISSING })],
    vectorhood: stated,
  });

  const passed = (r) => admissionTrace(r).steps.filter((s) => s.passed).map((s) => s.gate);
  assert.deepEqual(passed(d1), []);
  assert.deepEqual(passed(d3), [ADMISSION_GATE.IDENTITY]);
  assert.deepEqual(passed(d2), [ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE]);

  // Which is the thing a picture draws: not three identical blanks, but three
  // different distances travelled before the reading stopped.
  assert.equal(new Set([passed(d1).length, passed(d3).length, passed(d2).length]).size, 3);

  // ABSENT is not INCOMPLETE. Flattening the two would save one gate here and
  // cost the same split again in entries 19 to 21.
  assert.notEqual(d3.gate, d2.gate);
});
