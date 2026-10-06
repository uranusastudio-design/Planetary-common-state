/**
 * Entry 22 — the renderer.
 *
 * The hardest tests here are the two the schematic got wrong: axes named
 * after whoever owns the projection, and a collision drawn as one mark.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PROJECTION_STATUS, PROJECTION_PROVENANCE, PROJECTION_METHOD, INTEGRITY,
  GEOMETRIC_CLAIM, projection, projectRecords, clusterClaim,
  representationIntegrity,
} from "./pcs-primitive-nd-projection.js";
import {
  PROJECTION_STYLE, AXIS_FAMILY, POINT_MARK,
  gateStripModel, axisNames, sealedStage, drawSealedStage,
  pointMarks, drawPointMarks, clickModel, clusterHulls,
  lossLines, projectionReadout, drawReadout,
  compactReadout, readoutHeight,
} from "./pcs-primitive-nd-projection-render.js";

const subset = (n, selection) => projection({
  sourceDimension: n,
  provenance: PROJECTION_PROVENANCE.PCS_SELECTED,
  method: PROJECTION_METHOD.COORDINATE_SUBSET,
  selection,
});
const loadings = (n) => [
  Array.from({ length: n }, () => 1 / Math.sqrt(n)),
  Array.from({ length: n }, (_, j) => (j % 2 ? -1 : 1) / Math.sqrt(n)),
  Array.from({ length: n }, (_, j) => (j === 0 ? 0.8 : j === 1 ? -0.6 : 0)),
];
const pca = (n) => projection({
  sourceDimension: n,
  provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
  method: PROJECTION_METHOD.PCA,
  preprocessing: "centred, unit variance",
  parameters: { components: [1, 2, 3], loadings: loadings(n), hiddenStructure: "variance beyond PC3" },
});

// A tiny recording context, so the drawing functions are exercised rather
// than merely imported.
const recorder = () => {
  const calls = [];
  const noop = (name) => (...args) => calls.push([name, ...args]);
  return {
    calls,
    save: noop("save"), restore: noop("restore"), beginPath: noop("beginPath"),
    moveTo: noop("moveTo"), lineTo: noop("lineTo"), stroke: noop("stroke"),
    fill: noop("fill"), arc: noop("arc"), ellipse: noop("ellipse"),
    strokeRect: noop("strokeRect"), fillText: noop("fillText"),
    setLineDash: noop("setLineDash"),
    set strokeStyle(v) { calls.push(["strokeStyle", v]); },
    set fillStyle(v) { calls.push(["fillStyle", v]); },
    set lineWidth(v) { calls.push(["lineWidth", v]); },
    set font(v) { calls.push(["font", v]); },
    set textAlign(v) { calls.push(["textAlign", v]); },
  };
};

// ---------------------------------------------------------------------------
// 1 · Axis names — the rule that took the schematic three rounds
// ---------------------------------------------------------------------------

test("a coordinate-subset projection's axes are the coordinates it selected", () => {
  // Not q1 q2 q3. The first display axis of a projection onto (q2, q5, q7)
  // is q2, and naming it q1 renames the source's coordinate to its slot.
  const names = axisNames(subset(9, [1, 4, 6]));
  assert.equal(names.family, AXIS_FAMILY.SOURCE_COORDINATE);
  assert.deepEqual([...names.names], ["q2", "q5", "q7"]);
  assert.equal(names.areSourceCoordinates, true);
  assert.equal(names.namedBySlot, false);
});

test("a PCA projection's axes are never called q", () => {
  const names = axisNames(pca(9));
  assert.equal(names.family, AXIS_FAMILY.PRINCIPAL_COMPONENT);
  assert.deepEqual([...names.names], ["PC1", "PC2", "PC3"]);
  assert.equal(names.areSourceCoordinates, false);
  for (const n of names.names) assert.ok(!/^q/.test(n), n);
});

test("a t-SNE projection's axes are latent and not source coordinates", () => {
  const t = projection({
    sourceDimension: 64, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE, preprocessing: "none", seed: 3,
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local only" },
  });
  const names = axisNames(t);
  assert.deepEqual([...names.names], ["z1", "z2", "z3"]);
  assert.equal(names.areSourceCoordinates, false);
});

test("a general linear map puts no source coordinate on any axis", () => {
  // The axes mix coordinates, so none of them is q-anything — the case the
  // subset rule must not be stretched to cover.
  const mixed = projection({
    sourceDimension: 4,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
    matrix: [[1, 1, 0, 0], [0, 1, 1, 0], [0, 0, 1, 1]],
  });
  const names = axisNames(mixed);
  assert.equal(names.areSourceCoordinates, false);
  assert.deepEqual([...names.names], ["z1", "z2", "z3"]);
});

test("the readout says on its face whether the axes are source coordinates", () => {
  const sub = projectionReadout(subset(9, [1, 4, 6]));
  const subAxes = sub.find((l) => l[0] === "DISPLAY AXES")[1];
  assert.match(subAxes, /q2 · q5 · q7/);
  assert.match(subAxes, /· source coordinates/);

  const derived = projectionReadout(pca(9));
  assert.match(derived.find((l) => l[0] === "DISPLAY AXES")[1], /not source coordinates/);
});

// ---------------------------------------------------------------------------
// 2 · Collisions drawn as one mark
// ---------------------------------------------------------------------------

const colliding = [
  { id: "x", coordinates: [1, 2, 3, 10] },
  { id: "y", coordinates: [1, 2, 3, 99] },
  { id: "z", coordinates: [4, 5, 6, 0] },
];

test("two records at one position are one mark, not two", () => {
  // The schematic's first round drew P(x) = P(y) as two points joined by a
  // dashed line, which says the projection separated them.
  const set = projectRecords(subset(4, [0, 1, 2]), colliding);
  const model = pointMarks(set);
  assert.equal(model.recordCount, 3);
  assert.equal(model.markCount, 2);
  assert.equal(model.recordsExceedMarks, true);

  const shared = model.marks.find((m) => m.mark === POINT_MARK.SHARED);
  assert.equal(shared.multiplicity, 2);
  assert.deepEqual([...shared.ids], ["x", "y"]);
  assert.equal(shared.identitiesKept, true);

  const single = model.marks.find((m) => m.mark === POINT_MARK.SINGLE);
  assert.deepEqual([...single.ids], ["z"]);
});

test("records and marks agree when nothing collides", () => {
  const set = projectRecords(subset(4, [0, 1, 3]), colliding);
  const model = pointMarks(set);
  assert.equal(model.markCount, 3);
  assert.equal(model.recordsExceedMarks, false);
  for (const m of model.marks) assert.equal(m.mark, POINT_MARK.SINGLE);
});

test("the shared mark is a ring and a count, never a second dot", () => {
  const set = projectRecords(subset(4, [0, 1, 2]), colliding);
  const ctx = recorder();
  const drawn = drawPointMarks(ctx, pointMarks(set), (p) => [p[0] * 10, p[1] * 10]);
  assert.equal(drawn, 2, "two marks for three records");
  const arcs = ctx.calls.filter((c) => c[0] === "arc");
  // Two filled dots plus one ring: the extra record is at the position, not
  // beside it.
  assert.equal(arcs.length, 3);
  assert.ok(ctx.calls.some((c) => c[0] === "fillText" && c[1] === "×2"));
});

test("a click returns the set and never picks one", () => {
  const set = projectRecords(subset(4, [0, 1, 2]), colliding);
  const click = clickModel(set, [1, 2, 3]);
  assert.equal(click.multiplicity, 2);
  assert.equal(click.picksOne, false);
  assert.deepEqual([...click.ids], ["x", "y"]);
  assert.match(click.lines[0][1], /the answer is the set, not one of them/);
  // No tolerance was used, so no proximity line is produced.
  assert.equal(click.lines.length, 1);
});

test("a tolerance says close in this projection and nothing more", () => {
  const set = projectRecords(subset(4, [0, 1, 2]), colliding);
  const click = clickModel(set, [1.2, 2, 3], { tolerance: 0.5 });
  assert.equal(click.multiplicity, 2);
  const proximity = click.lines.find((l) => l[0] === "PROXIMITY")[1];
  assert.match(proximity, /CLOSE IN THIS PROJECTION/);
  assert.match(proximity, /not a statement about source space/);
});

// ---------------------------------------------------------------------------
// 3 · Clusters — the mark that must not be drawn
// ---------------------------------------------------------------------------

test("a grouping nobody claimed draws no hull", () => {
  const hulls = clusterHulls(clusterClaim({ origin: null }));
  assert.equal(hulls.draw, false);
  assert.equal(hulls.hulls.length, 0);
  assert.match(hulls.line, /how the projection looks is not a cluster claim/);
});

test("a claimed clustering draws a hull, and whose claim it is rides on it", () => {
  const source = clusterHulls(clusterClaim({ origin: "SOURCE_STATED", labels: ["A", "B"] }));
  assert.equal(source.draw, true);
  assert.equal(source.asSourceClaim, true);

  const pcs = clusterHulls(clusterClaim({ origin: "PCS_COMPUTED", labels: [0, 1], method: "k-means, k=2" }));
  assert.equal(pcs.draw, true);
  assert.equal(pcs.asSourceClaim, false);
  assert.match(pcs.line, /not the source's/);
});

test("the readout carries the cluster line even when no hull is drawn", () => {
  const lines = projectionReadout(pca(9));
  assert.match(lines.find((l) => l[0] === "CLUSTERS")[1], /no clustering has been claimed/);
});

// ---------------------------------------------------------------------------
// 4 · Loss drawn as a record
// ---------------------------------------------------------------------------

test("loss is reported as rank and kernel, and the hidden values are not listed", () => {
  const lines = lossLines(subset(9, [0, 1, 2]));
  const map = Object.fromEntries(lines);
  assert.equal(map["DIRECTIONS IN THE SOURCE"], "9");
  assert.match(map["DIRECTIONS IN THIS PICTURE"], /^3/);
  assert.match(map["DIRECTIONS NOT SHOWN"], /^6 of the 9 · not on this picture at all/);
  assert.match(map["THE HIDDEN VALUES"], /not listed/);
  // And no line anywhere names q4 … q9.
  for (const [, v] of lines) assert.ok(!/q[4-9]/.test(String(v)), v);
});

test("a rank-deficient projection says the image is smaller than the frame", () => {
  const p = projection({
    sourceDimension: 4,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
    matrix: [[1, 0, 0, 0], [0, 1, 0, 0], [1, 1, 0, 0]],
  });
  assert.match(Object.fromEntries(lossLines(p))["DIRECTIONS IN THIS PICTURE"], /fewer than the 3 the frame suggests/);
});

test("an unrecorded rank is said to be unrecorded, not reported as a number", () => {
  const p = projection({
    sourceDimension: 9, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.PCA, preprocessing: "centred",
    parameters: { components: [1, 2, 3], hiddenStructure: "variance beyond PC3" },
  });
  const map = Object.fromEntries(lossLines(p));
  assert.match(map["DIRECTIONS NOT SHOWN"], /PCS did not write it down/);
  assert.ok(!("DIRECTIONS IN THIS PICTURE" in map));
});

// ---------------------------------------------------------------------------
// 5 · The two axes, kept apart in the readout
// ---------------------------------------------------------------------------

test("attribution and integrity are separate lines and are never merged", () => {
  const p = subset(9, [0, 1, 2]);
  const failing = representationIntegrity(p, { provenanceShown: false, lossShown: true });
  const lines = projectionReadout(p, { integrity: failing });
  const integrity = lines.find((l) => l[0] === "PCS'S OWN PART")[1];
  assert.match(integrity, /PCS did NOT say what it did/);
  assert.match(integrity, /this is PCS's doing, not the source's/);
  // Two rows, never one.
  assert.notEqual(lines.find((l) => l[0] === "THE SOURCE'S PART"), undefined);
});

test("an axis with nothing on it says so, and is never expressed by a missing row", () => {
  // An omitted line and an unrecorded one look identical to a reader, and
  // ABSENT ≠ INCOMPLETE is the second gate. So "nothing was refused" is a
  // stated state, not a gap where a row would be.
  const valid = projectionReadout(subset(9, [0, 1, 2]));
  const vmap = Object.fromEntries(valid);
  assert.match(vmap["THE SOURCE'S PART"], /— nothing was refused —/);
  assert.match(vmap["PCS'S OWN PART"], /PCS said what it did/);

  // And the mirror: a refusal states both too, one of them saying that
  // nothing has been represented yet.
  const refused = Object.fromEntries(projectionReadout(projection({ sourceDimension: 9 })));
  assert.equal(refused["THE SOURCE'S PART"], "SOURCE_SILENT");
  assert.match(refused["PCS'S OWN PART"], /nothing to judge yet/);

  // Every card carries both labels, whatever happened on it.
  for (const card of [valid, projectionReadout(pca(9)), projectionReadout(projection({ sourceDimension: 9 }))]) {
    const labels = card.map((l) => l[0]);
    assert.ok(labels.includes("THE SOURCE'S PART"), labels.join(","));
    assert.ok(labels.includes("PCS'S OWN PART"), labels.join(","));
  }
});

test("a refused projection reports its attribution and says integrity does not apply", () => {
  const refused = projection({ sourceDimension: 9 });
  const map = Object.fromEntries(projectionReadout(refused));
  assert.equal(map.PROJECTION, "REFUSED");
  assert.equal(map["THE SOURCE'S PART"], "SOURCE_SILENT");
  assert.match(map["PCS'S OWN PART"], /nothing to judge yet/);
});

test("a refused operation leaves the source object standing", () => {
  const p = projection({
    sourceDimension: 5,
    provenance: PROJECTION_PROVENANCE.SOURCE_DECLARED,
    method: PROJECTION_METHOD.LINEAR_MAP,
    conflictingDefinitions: ["P = (q1,q2,q3)", "P = (q3,q4,q5)"],
  });
  const map = Object.fromEntries(projectionReadout(p));
  assert.match(map["SOURCE OBJECT"], /STANDS/);
  assert.equal(gateStripModel(p).sourceObjectStands, true);
});

test("distance is not warranted unless a bound was stated", () => {
  assert.match(Object.fromEntries(projectionReadout(subset(9, [0, 1, 2])))["DISTANCE"],
    /NOT WARRANTED · screen distance is display geometry/);

  const bounded = projection({
    sourceDimension: 9, provenance: PROJECTION_PROVENANCE.PCS_SELECTED,
    method: PROJECTION_METHOD.COORDINATE_SUBSET, selection: [0, 1, 2],
    distortionBound: { epsilon: 0.05 },
  });
  assert.match(Object.fromEntries(projectionReadout(bounded))["DISTANCE"], /within the stated bound ε = 0.05/);
});

test("a high-warning method names what it does not warrant, and its seed", () => {
  const t = projection({
    sourceDimension: 64, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE, preprocessing: "none", seed: 42,
    parameters: { hyperparameters: { perplexity: 30 }, hiddenStructure: "local only" },
  });
  const map = Object.fromEntries(projectionReadout(t));
  assert.match(map["NOT WARRANTED"], /GLOBAL_DISTANCE/);
  assert.match(map["NOT WARRANTED"], /CLUSTER_SIZE/);
  assert.match(map["NOT WARRANTED"], /INTER_CLUSTER_SPACING/);
  assert.match(map["SEED"], /42 · provenance, not a detail/);

  // A subset projection is not high-warning, so it carries no such line —
  // the witness that does not fire.
  assert.equal(Object.fromEntries(projectionReadout(subset(9, [0, 1, 2])))["NOT WARRANTED"], undefined);
});

test("injectivity is reported as sample-only when nothing collides", () => {
  const set = projectRecords(subset(4, [0, 1, 3]), colliding);
  const map = Object.fromEntries(projectionReadout(subset(4, [0, 1, 3]), { projected: set }));
  assert.match(map["INJECTIVITY"], /on the observed sample set only/);
  assert.match(map["COLLISIONS"], /none among the observed samples/);

  const merged = projectRecords(subset(4, [0, 1, 2]), colliding);
  const map2 = Object.fromEntries(projectionReadout(subset(4, [0, 1, 2]), { projected: merged }));
  assert.match(map2["COLLISIONS"], /identities kept, nothing merged/);
});

// ---------------------------------------------------------------------------
// 6 · The sealed stage
// ---------------------------------------------------------------------------

test("a refused projection draws a sealed stage with nothing in it", () => {
  const stage = sealedStage(projection({ sourceDimension: 9 }));
  assert.equal(stage.sealed, true);
  assert.equal(stage.drawsGeometry, false);
  assert.equal(stage.contents.length, 0);

  const ctx = recorder();
  assert.equal(drawSealedStage(ctx, stage), true);
  // A dashed frame and a cross. No arc, no point, no geometry.
  assert.ok(ctx.calls.some((c) => c[0] === "strokeRect"));
  assert.ok(!ctx.calls.some((c) => c[0] === "arc"));
});

test("an admitted projection has no sealed stage", () => {
  assert.equal(sealedStage(subset(9, [0, 1, 2])), null);
});

test("the readout draws at any width, because here the readout is the figure", () => {
  const ctx = recorder();
  const height = drawReadout(ctx, projectionReadout(subset(9, [0, 1, 2])));
  assert.ok(height > 0);
  assert.ok(ctx.calls.filter((c) => c[0] === "fillText").length >= 10);
});

// A measuring context, because the defect below is geometric and a recorder
// that answers 10 to every measureText cannot see it.
const measuringCanvas = () => {
  const draws = [];
  let font = "";
  const ctx = {
    save() {}, restore() {},
    measureText: (t) => ({ width: String(t).length * (/600/.test(font) ? 5.6 : 5.0) }),
    fillText: (t, x, y) => draws.push({ text: String(t), x, y, bold: /600/.test(font) }),
    canvas: { width: 440, height: 320 },
    set font(v) { font = v; }, get font() { return font; },
    set fillStyle(v) {}, set textAlign(v) {},
  };
  return { ctx, draws };
};

test("a label never has its own value drawn on top of it", () => {
  // Found on the live page and by nothing else. The gutter was a constant
  // 108px and REPRESENTATION INTEGRITY is wider than that, so the verdict
  // was painted over its own label and read "INTEGRPASS" — the single most
  // important line in the entry, unreadable, with the suite green.
  const { ctx, draws } = measuringCanvas();
  drawReadout(ctx, projectionReadout(subset(9, [0, 1, 2])), { width: 440 });

  const byRow = new Map();
  for (const d of draws) {
    if (!byRow.has(d.y)) byRow.set(d.y, []);
    byRow.get(d.y).push(d);
  }
  for (const row of byRow.values()) {
    const label = row.find((d) => d.bold);
    const value = row.find((d) => !d.bold);
    if (!label || !value) continue;
    const labelEnd = label.x + label.text.length * 5.6;
    assert.ok(value.x >= labelEnd,
      `"${value.text}" starts at ${value.x}, inside "${label.text}" which ends at ${labelEnd}`);
  }
  assert.ok(draws.some((d) => d.text === "PCS'S OWN PART"), "the long label is present");
});

test("no value runs off the edge of the card", () => {
  const { ctx, draws } = measuringCanvas();
  const width = 440;
  drawReadout(ctx, projectionReadout(subset(9, [0, 1, 2])), { width });
  for (const d of draws) {
    const end = d.x + d.text.length * (d.bold ? 5.6 : 5.0);
    assert.ok(end <= width, `"${d.text}" ends at ${end}, past the card edge at ${width}`);
  }
});

test("a long value wraps rather than being cut, because a truncated loss record discloses nothing", () => {
  const { ctx, draws } = measuringCanvas();
  const lines = projectionReadout(subset(9, [0, 1, 2]));
  drawReadout(ctx, lines, { width: 300 });
  // More drawn pieces than rows: at a narrow width the values ran onto
  // continuation lines instead of being clipped.
  const values = draws.filter((d) => !d.bold);
  assert.ok(values.length > lines.length, `${values.length} value pieces for ${lines.length} lines`);
  // And nothing ends in an ellipsis.
  for (const d of draws) assert.ok(!/…|\.\.\.$/.test(d.text), d.text);
});

// ---------------------------------------------------------------------------
// 7 · Layout at widths the card actually gets
// ---------------------------------------------------------------------------

test("no line leaves the card at any width, including one too narrow for two columns", () => {
  const t = projection({
    sourceDimension: 128, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE, preprocessing: "log", seed: 42,
    parameters: { hyperparameters: { perplexity: 30 } },
  });
  for (const width of [440, 300, 240, 180]) {
    const { ctx, draws } = measuringCanvas();
    drawReadout(ctx, projectionReadout(t), { width });
    for (const d of draws) {
      const end = d.x + d.text.length * (d.bold ? 5.6 : 5.0);
      assert.ok(end <= width, `at ${width}px, "${d.text}" ends at ${end.toFixed(0)}`);
    }
  }
});

test("a token with no break in it is broken rather than allowed off the edge", () => {
  const { ctx, draws } = measuringCanvas();
  // INTER_CLUSTER_SPACING is one token and is wider than a narrow column.
  const t = projection({
    sourceDimension: 64, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE, preprocessing: "log", seed: 1,
    parameters: { hyperparameters: { perplexity: 30 } },
  });
  drawReadout(ctx, projectionReadout(t), { width: 170 });
  for (const d of draws) {
    assert.ok(d.x + d.text.length * (d.bold ? 5.6 : 5.0) <= 170, d.text);
  }
  // And the token survives across the break: its pieces still spell it.
  const joined = draws.map((d) => d.text).join("");
  assert.ok(joined.includes("INTER_CLUSTER_SPACING"), "the broken token is still all there");
});

test("the compact readout keeps the lines the entry cannot be read without", () => {
  const full = projectionReadout(pca(9));
  const compact = compactReadout(full);
  const labels = compact.map((l) => l[0]);
  assert.ok(labels.includes("PROVENANCE"));
  assert.ok(labels.includes("DISPLAY AXES"));
  assert.ok(labels.includes("PCS'S OWN PART"),
    "the verdict is the line a clipped readout would have lost");
  assert.ok(compact.length < full.length);

  // A refused projection keeps its own four.
  const refusedCompact = compactReadout(projectionReadout(projection({ sourceDimension: 9 })));
  const rl = refusedCompact.map((l) => l[0]);
  assert.ok(rl.includes("PROJECTION"));
  assert.ok(rl.includes("THE SOURCE'S PART"));
});

test("the compact readout fits where the full one does not", () => {
  const t = projection({
    sourceDimension: 128, provenance: PROJECTION_PROVENANCE.PCS_DERIVED,
    method: PROJECTION_METHOD.TSNE, preprocessing: "log", seed: 42,
    parameters: { hyperparameters: { perplexity: 30 } },
  });
  const { ctx } = measuringCanvas();
  const lines = projectionReadout(t);
  const band = 300;
  const full = readoutHeight(ctx, lines, { width: 240 });
  const compact = readoutHeight(ctx, compactReadout(lines), { width: 240 });
  assert.ok(full > band, `the full readout is ${full}px, which is why the choice exists`);
  assert.ok(compact <= band, `the compact readout is ${compact}px`);
});
