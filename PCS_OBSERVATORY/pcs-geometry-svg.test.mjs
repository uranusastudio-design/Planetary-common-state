/**
 * What the SVG renderer is allowed to do, and what it must refuse.
 *
 * The assertions that matter are not the shape ones. They are: that a figure
 * cannot be produced without the sentence saying what it does not establish;
 * that an object the renderer cannot express is reported rather than dropped;
 * and that a composite is drawn through its primitives instead of acquiring a
 * routine of its own.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { point, segment, tube, region, overlap, PRIMITIVE, COMPOSITE } from "./pcs-geometry-primitives.js";
import { sceneSpec, buildSketch } from "./pcs-mathematical-sketch.js";
import { renderSketchSvg, rendererCoverage, UNRENDERABLE, PALETTE } from "./pcs-geometry-svg.js";
import { PROVENANCE, NOT_KNOWN } from "./pcs-source-classification.js";
import { runViews } from "./pcs-kakeya-rain-views.js";

const LIMITATION = "Structure only. No rate, size or duration is asserted.";

/** A sketch assembled by hand, so a single geometry object can be put under test. */
const handSketch = (geometry, overrides = {}) => ({
  spec: {
    sketch_id: "test-sketch",
    provenance_type: PROVENANCE.PCS_DERIVED_SKETCH,
    support_level: NOT_KNOWN.UNSUPPORTED,
    limitation: LIMITATION,
    ...overrides,
  },
  geometry,
});

test("a sketch that cannot state its limitation is not drawn at all", () => {
  assert.throws(
    () => renderSketchSvg(handSketch([point(0, 0)], { limitation: null })),
    /limitation/,
    "a figure without its own negative claim must not be produced",
  );
});

test("a sketch without a support level is not drawn at all", () => {
  assert.throws(
    () => renderSketchSvg(handSketch([point(0, 0)], { support_level: null })),
    /support level/,
  );
});

test("the limitation reaches the figure verbatim", () => {
  const { svg } = renderSketchSvg(handSketch([point(0, 0)]));
  // Wrapping may break the sentence across lines, so every word must survive
  // rather than the sentence as one string.
  for (const word of LIMITATION.replace(/[.]/g, "").split(/\s+/)) {
    assert.ok(svg.includes(word), `the caption dropped "${word}"`);
  }
  assert.ok(svg.includes(PROVENANCE.PCS_DERIVED_SKETCH), "provenance is absent from the figure");
  assert.ok(svg.includes(NOT_KNOWN.UNSUPPORTED), "support level is absent from the figure");
});

test("an object the renderer has no rule for is reported and marked, never dropped", () => {
  const unknown = Object.freeze({ kind: "SPHERE" });
  const { svg, drawn, refused, complete } = renderSketchSvg(handSketch([point(0, 0), unknown]));

  assert.deepEqual(drawn, [PRIMITIVE.POINT]);
  assert.deepEqual(refused, ["SPHERE"]);
  assert.equal(complete, false, "a figure missing an object must not report itself complete");
  assert.match(svg, /data-refused="SPHERE"/, "the refusal is not visible in the figure");
  assert.match(svg, /NOT DRAWN: SPHERE/, "the caption does not name what it could not draw");
});

test("an object with no kind at all is still accounted for", () => {
  const { refused, svg } = renderSketchSvg(handSketch([Object.freeze({})]));
  assert.deepEqual(refused, [UNRENDERABLE]);
  assert.match(svg, /data-refused="UNRENDERABLE"/);
});

test("every geometry object is either drawn or refused", () => {
  for (const view of runViews()) {
    const { drawn, refused } = renderSketchSvg(view.sketch);
    assert.equal(
      drawn.length + refused.length,
      view.sketch.geometry.length,
      `${view.spec.sketch_id}: ${view.sketch.geometry.length - drawn.length - refused.length} object(s) vanished`,
    );
  }
});

test("a tube is drawn through the segment rule, not a routine of its own", () => {
  const core = segment(point(-0.5, 0), point(0.5, 0));
  const asSegment = renderSketchSvg(handSketch([core]));
  const asTube = renderSketchSvg(handSketch([tube(core, 0.05)]));

  const lines = (svg) => (svg.match(/<line /g) || []).length;
  assert.equal(lines(asTube.svg), lines(asSegment.svg),
    "the tube produced a different element than its own core segment");
  // The radius is the only difference, and it reaches the drawing as a width.
  assert.match(asTube.svg, /stroke-width="(?!1\.4")/, "the tube's radius did not become a stroke width");
});

test("overlap draws the incidences and not the tubes it counted over", () => {
  const core = (dy) => segment(point(-0.5, 0), point(0.5, dy));
  const tubes = [tube(core(0), 0.05), tube(core(0.4), 0.05), tube(core(-0.4), 0.05)];
  const ov = overlap(tubes, { cell: 0.05 });
  const { svg } = renderSketchSvg(handSketch([ov]));

  // Counted by the incidence fill rather than by every rect on the plate, so
  // the paper, the clip rectangle and a refusal marker cannot be mistaken for
  // measured incidences.
  const rects = (svg.match(new RegExp(`<rect [^>]*fill="${PALETTE.incidence}"`, "g")) || []).length;
  const incident = ov.cells.filter((c) => c.multiplicity > 1).length;
  assert.ok(incident > 0, "the fixture produced no incidences to draw");
  assert.equal(rects, incident,
    "the overlap drew cells of multiplicity one, which are the tubes themselves");
});

test("the same sketch always produces the same bytes", () => {
  const view = runViews().find((v) => v.spec.sketch_id === "10-typhoon-rain");
  const a = renderSketchSvg(view.sketch).svg;
  const b = renderSketchSvg(view.sketch).svg;
  assert.equal(a, b, "a figure that cannot be reproduced cannot be checked");
});

test("direction carries an arrowhead; a plain segment does not", () => {
  const plain = renderSketchSvg(handSketch([segment(point(0, 0), point(0.5, 0))]));
  const directed = renderSketchSvg(handSketch([segment(point(0, 0), point(0.5, 0), { direction: 0 })]));
  const heads = (svg) => (svg.match(/<polygon /g) || []).length;
  assert.equal(heads(plain.svg), 0, "an undirected segment was given a direction it does not have");
  assert.equal(heads(directed.svg), 1);
});

test("geometry cannot spill into the caption band", () => {
  const { svg } = renderSketchSvg(handSketch([region([point(-9, -9), point(9, -9), point(9, 9), point(-9, 9)])]));
  assert.match(svg, /<clipPath id="plate">/);
  assert.match(svg, /<g clip-path="url\(#plate\)">/);
});

test("renderer coverage is computed from the rules, and reports what is missing", () => {
  const coverage = rendererCoverage();
  const declared = new Set([...Object.values(PRIMITIVE), ...Object.values(COMPOSITE)]);

  assert.equal(coverage.declared, declared.size);
  assert.equal(coverage.supported + coverage.unsupported.length, coverage.declared);
  assert.ok(coverage.supported > 0);
  // The point of the number is that it is honest while it is still short.
  // Whichever way it moves, it must move because a rule was added or removed.
  for (const kind of coverage.unsupported) {
    assert.ok(declared.has(kind), `${kind} is reported unsupported but is not a declared kind`);
  }
});

test("the twelve library views all render without a refusal", () => {
  const views = runViews();
  assert.equal(views.length, 12, "the view list changed; the figure inventory should change with it");
  for (const view of views) {
    const { refused, complete } = renderSketchSvg(view.sketch);
    assert.deepEqual(refused, [], `${view.spec.sketch_id} could not be drawn completely`);
    assert.equal(complete, true);
  }
});

test("a spec that reached the renderer without being built is rejected", () => {
  const spec = sceneSpec({
    sketchId: "unbuilt", space: "R2", objects: ["UNIT_SEGMENT"],
    supportLevel: NOT_KNOWN.UNSUPPORTED, limitation: LIMITATION,
  });
  assert.throws(() => renderSketchSvg(spec), /built sketch/);
  // and the built form of the same spec renders
  assert.ok(renderSketchSvg(buildSketch(spec)).svg.startsWith("<svg"));
});
