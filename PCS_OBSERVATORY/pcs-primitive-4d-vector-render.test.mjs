// Entry 18's renderer, against the rules that were agreed before it existed.
import test from "node:test";
import assert from "node:assert/strict";

const R = await import("./pcs-primitive-4d-vector-render.js");
const M = await import("./pcs-primitive-4d-vector.js");
const { ADMISSION_GATE, VECTOR_KIND, MISSING, component, vector4D, declaredMetric, SIGNATURE } = M;

const stated = { stated: true };
const C = (i, v, unit = null) => component({ index: i, value: v, unit });
const V = (vals, extra = {}) => vector4D({ components: vals.map((v, i) => C(i + 1, v)), vectorhood: stated, ...extra });
const P123 = { name: "P123", shows: [1, 2, 3], hides: 4 };

const recorder = () => {
  const calls = [];
  const ctx = new Proxy({}, {
    get: (_, k) => {
      if (k === "fillText") return (t, x, y) => calls.push({ op: "text", t: String(t), x, y });
      if (k === "strokeRect") return (...a) => calls.push({ op: "strokeRect", a });
      if (k === "setLineDash") return (p) => calls.push({ op: "dash", p: (p || []).join(",") });
      if (k === "arc") return (x, y) => calls.push({ op: "arc", x, y });
      if (k === "measureText") return () => ({ width: 10 });
      if (k === "canvas") return undefined;
      return () => calls.push({ op: String(k) });
    },
    set: () => true,
  });
  return { ctx, calls };
};

test("the strip says which gate stopped, in position and in colour both", () => {
  const d1 = vector4D({ components: [C(1, 1), C(2, 2), C(3, 3), C(4, 4)] });
  const d3 = vector4D({ components: [], vectorhood: stated });
  const d2 = vector4D({ components: [C(1, 1), C(2, 2), C(3, 3), C(4, MISSING)], vectorhood: stated });

  const states = (r) => R.gateStripModel(r).marks.map((m) => m.state);
  assert.deepEqual(states(d1), ["STOPPED", "NOT_REACHED", "NOT_REACHED", "NOT_REACHED", "NOT_REACHED"]);
  assert.deepEqual(states(d3), ["PASSED", "STOPPED", "NOT_REACHED", "NOT_REACHED", "NOT_REACHED"]);
  assert.deepEqual(states(d2), ["PASSED", "PASSED", "STOPPED", "NOT_REACHED", "NOT_REACHED"]);

  // The gates are in dependency order: presence is asked before completeness.
  assert.deepEqual(R.GATE_SEQUENCE.map((g) => g.gate), [
    ADMISSION_GATE.IDENTITY, ADMISSION_GATE.DATA_PRESENCE, ADMISSION_GATE.COMPLETENESS,
    ADMISSION_GATE.REPRESENTATION, ADMISSION_GATE.DERIVED_OPERATION,
  ]);

  // Colour repeats the position, it does not replace it: each mark is drawn
  // with its initial inside, so a grey print or a reader who cannot separate
  // red from blue still has the fact.
  const { ctx, calls } = recorder();
  R.drawGateStrip(ctx, R.gateStripModel(d2));
  const letters = calls.filter((c) => c.op === "text" && c.t.length === 1).map((c) => c.t);
  assert.deepEqual(letters, ["I", "D", "C", "R", "O"]);
});

test("a tuple nobody called a vector is not drawn as a component record", () => {
  // The defect the schematic had: four boxes in a row ARE a picture of a
  // four-component record, and the panel existed to withhold exactly that.
  const d1 = vector4D({ components: [C(1, 1), C(2, 2), C(3, 3), C(4, 4)] });
  const token = R.evidenceToken(d1);
  assert.equal(token.form, "SOURCE_RECORD");
  assert.equal(token.text, "( 1, 2, 3, 4 )");
  assert.equal(token.slots, undefined, "no slots before the schema is admitted");
  assert.match(token.note, /has not been admitted/);

  const { ctx, calls } = recorder();
  R.drawEvidenceToken(ctx, token, { cx: 100, cy: 100 });
  assert.equal(calls.filter((c) => c.op === "strokeRect").length, 1, "one undivided record, not four boxes");
});

test("slots appear only once the source has established the schema", () => {
  const d2 = vector4D({ components: [C(1, 1), C(2, 2), C(3, 3), C(4, MISSING)], vectorhood: stated });
  const token = R.evidenceToken(d2);
  assert.equal(token.form, "COMPONENT_SLOTS");
  assert.deepEqual(token.slots.map((s) => s.text), ["1", "2", "3", "?"]);

  const { ctx, calls } = recorder();
  R.drawEvidenceToken(ctx, token, { cx: 100, cy: 100 });
  assert.equal(calls.filter((c) => c.op === "strokeRect").length, 4);
  // The empty slot is dashed: a place the schema promised and the source did
  // not fill is not a value of nothing.
  assert.ok(calls.some((c) => c.op === "dash" && c.p.length > 0));

  // An absent record is an empty set, not a row of blank slots — blanks would
  // imply slots that were never established either.
  const d3 = vector4D({ components: [], vectorhood: stated });
  assert.equal(R.evidenceToken(d3).form, "EMPTY_SET");
  assert.equal(R.evidenceToken(d3).text, "∅");
});

test("the arrow is drawn from the projected components, and its length is a display scale", () => {
  const cam = { kind: "CAMERA_3D", status: "STATE_VALID", theta: 0.6, phi: 0.35, radius: 4 };
  const view = { cx: 200, cy: 200, scale: 120 };
  const free = V([1, 2, 3, 4]);
  const a = R.projectedArrow(free, P123, cam, view);
  assert.deepEqual([...a.components3], [1, 2, 3]);
  assert.deepEqual([...a.tail3], [0, 0, 0]);
  assert.equal(a.anchorProvenance, "PCS_REPRESENTATION", "a free vector's tail is the picture's choice");

  // An anchored vector keeps the source's tail.
  const fixed = V([1, 1, 1, 1], { tail: [5, 0, 0, 0] });
  const b = R.projectedArrow(fixed, P123, cam, view);
  assert.deepEqual([...b.tail3], [5, 0, 0]);
  assert.deepEqual([...b.head3], [6, 1, 1]);
  assert.equal(b.anchorProvenance, "SOURCE_STATED");

  // A null vector still has an arrow: g(V,V) = 0 is not V = 0.
  const nullV = V([3, 1, 2, 2], { metric: declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE }) });
  const n = R.projectedArrow(nullV, P123, cam, view);
  assert.ok(n.components3.some((v) => v !== 0));
  assert.notEqual(n.tailAt.x === n.headAt.x && n.tailAt.y === n.headAt.y, true, "the arrow may not collapse");
});

test("the readout names both vectors, follows the projection, and never claims a norm it lacks", () => {
  const free = V([1, 2, 3, 4]);
  const lines = Object.fromEntries(R.vectorReadout(free, P123));
  assert.match(lines["SOURCE VECTOR (4D)"], /\(1, 2, 3, 4\)/);
  assert.match(lines["DISPLAYED VECTOR (3D)"], /P123\(V\) = \(1, 2, 3\)/);
  assert.match(lines["HIDDEN COMPONENT"], /v4 = 4 · not shown on an axis/);
  assert.equal(lines["METRIC"], "NOT ESTABLISHED");
  assert.equal(lines["SOURCE NORM"], "NOT CLAIMED");
  assert.equal(lines["ARROW LENGTH"], "DISPLAY SCALE ONLY");

  // The hidden one follows the projection; it is not fixed at the fourth.
  const under124 = Object.fromEntries(R.vectorReadout(free, { name: "P124", shows: [1, 2, 4], hides: 3 }));
  assert.match(under124["HIDDEN COMPONENT"], /v3 = 3/);

  // A declared metric gives a quantity; an indefinite one may give no norm.
  const timelike = V([3, 1, 0, 0], { metric: declaredMetric({ diagonal: [-1, 1, 1, 1], signature: SIGNATURE.INDEFINITE }) });
  const t = Object.fromEntries(R.vectorReadout(timelike, P123));
  assert.match(t["METRIC QUANTITY"], /g\(V,V\) = -8/);
  assert.match(t["NORM"], /no real norm/);
  assert.ok(!/LENGTH = -8|2i/.test(JSON.stringify(t)), "a metric quantity is never printed as a length");
  assert.equal(t["ARROW LENGTH"], "DISPLAY SCALE ONLY", "the arrow is a display scale even when a metric exists");

  // A contradictory metric stops the derived layer and leaves the rest.
  const broken = V([1, 2, 3, 4], { metric: { diagonal: [-1, 1, 1, 1], signature: SIGNATURE.POSITIVE_DEFINITE } });
  const b = Object.fromEntries(R.vectorReadout(broken, P123));
  assert.match(b["METRIC"], /contradicts itself/);
  assert.equal(b["NORM"], "NOT COMPUTED");
  assert.match(b["DISPLAYED VECTOR (3D)"], /\(1, 2, 3\)/, "the geometry stands");
});
