import test from "node:test";
import assert from "node:assert/strict";
import { runViews, VIEWS } from "./pcs-kakeya-rain-views.js";
import { buildSketch, extractFeatures, sceneSpec } from "./pcs-mathematical-sketch.js";
import { matchPhenomenon, MATCH_STATUS } from "./pcs-phenomenon-matching.js";
import { PHENOMENON_LIBRARY, RAIN_PHENOMENA } from "./pcs-phenomenon-geometry-library.js";
import { KAKEYA_RAIN_MAPPINGS, SOURCE_A, SOURCE_B, collectionEfficiency, residualVector } from "./pcs-kakeya-rain-mapping.js";
import { PROVENANCE, MAPPING_CLASS, NOT_KNOWN, VISUAL_LEVEL, rejectUnlicensedClaim, canClaim } from "./pcs-source-classification.js";

const KAKEYA_VIEWS = ["01-unit-segment", "02-direction-family", "03-containing-region", "04-tubes", "05-tube-overlap"];
const rows = runViews();
const byId = Object.fromEntries(rows.map((r) => [r.spec.sketch_id, r]));

// ── the renderer is deterministic, not generative ───────────────────────────

test("the same scene specification always produces the same geometry", () => {
  for (const spec of VIEWS) {
    const a = buildSketch(spec), b = buildSketch(spec);
    assert.equal(JSON.stringify(a.geometry), JSON.stringify(b.geometry), `${spec.sketch_id} is not deterministic`);
  }
});

test("extraction emits a specification; only the builder makes geometry", () => {
  for (const spec of VIEWS) {
    assert.ok(!("geometry" in spec), `${spec.sketch_id} spec carries geometry`);
    assert.ok(Array.isArray(spec.objects) && spec.objects.length, "a spec must declare objects");
    assert.equal(spec.visual_level, VISUAL_LEVEL.MATHEMATICAL_SKETCH);
  }
});

test("no scene silently drops an object it cannot build", () => {
  for (const row of rows) assert.deepEqual(row.sketch.unsupported, [], `${row.spec.sketch_id} has unbuilt objects`);
  const bogus = buildSketch(sceneSpec({ sketchId: "x", space: "R2", objects: ["NOT_A_THING"] }));
  assert.deepEqual(bogus.unsupported, ["NOT_A_THING"], "an unknown object must be reported, not ignored");
});

// ── §30 TEST A: remove the phenomenon library ──────────────────────────────

test("TEST A — with no library, Kakeya geometry still renders and matching says NO_LIBRARY_MATCH", () => {
  const empty = { families: [], records: [] };
  for (const id of KAKEYA_VIEWS) {
    assert.ok(byId[id].sketch.geometry.length > 0, `${id} failed to render`);
    assert.equal(matchPhenomenon(byId[id].features, { library: empty }).status, MATCH_STATUS.NO_LIBRARY_MATCH);
  }
  assert.equal(matchPhenomenon(byId["07-stratiform"].features, { library: empty }).status, MATCH_STATUS.NO_LIBRARY_MATCH);
});

// ── §30 TEST B / C: independence of the two papers ─────────────────────────

test("TEST B — without the rain paper the analogy disappears but the geometry does not", () => {
  // Every correspondence is sourced to SOURCE B; drop it and none survives.
  const withoutB = KAKEYA_RAIN_MAPPINGS.filter((m) => m.source_reference.source_id !== SOURCE_B.source_id);
  assert.equal(withoutB.length, 0, "a mapping exists that does not cite the rain paper");
  for (const id of KAKEYA_VIEWS) assert.ok(byId[id].sketch.geometry.length > 0);
});

test("TEST C — the rain library stands without the Kakeya paper", () => {
  assert.equal(SOURCE_A.available, false);
  assert.equal(SOURCE_A.status, NOT_KNOWN.BLOCKED_MISSING_SOURCE);
  assert.equal(RAIN_PHENOMENA.length, 6, "rain records must not depend on the Kakeya paper");
  for (const record of RAIN_PHENOMENA) {
    const cites = JSON.stringify(record.source_references);
    assert.doesNotMatch(cites, /SOURCE_A|Zahl/, `${record.phenomenon_id} cites an unavailable paper`);
  }
});

// ── §30 TEST D / E: images cannot become mathematics or theorems ───────────

test("TEST D — a rain phenomenon reference cannot license a theorem or equation claim", () => {
  for (const kind of ["THEOREM", "EQUATION", "DEFINITION"]) {
    assert.ok(rejectUnlicensedClaim({ provenanceType: PROVENANCE.PHENOMENON_REFERENCE, claimKind: kind }),
      `a phenomenon reference was allowed to claim ${kind}`);
  }
  assert.equal(canClaim(PROVENANCE.PHENOMENON_REFERENCE, "GEOMETRY"), true, "it may still license geometry");
});

test("TEST E — a Kakeya reference image yields primitives but never theorem provenance", () => {
  assert.equal(canClaim(PROVENANCE.REFERENCE_GEOMETRY, "GEOMETRY"), true);
  assert.equal(canClaim(PROVENANCE.REFERENCE_GEOMETRY, "THEOREM"), false);
  const rejection = rejectUnlicensedClaim({ provenanceType: PROVENANCE.REFERENCE_GEOMETRY, claimKind: "THEOREM" });
  assert.match(rejection, /only PAPER_EVIDENCE/);
  // And the Kakeya sketches say so themselves.
  for (const id of KAKEYA_VIEWS) {
    assert.equal(byId[id].spec.support_level, NOT_KNOWN.BLOCKED_MISSING_SOURCE);
    assert.match(byId[id].spec.limitation, /SOURCE A absent/);
  }
});

// ── §30 TEST F: an unfamiliar structure ────────────────────────────────────

test("TEST F — an unfamiliar structure returns NO_LIBRARY_MATCH, which is a valid result", () => {
  const alien = { TRAJECTORY_SET: 0, DIRECTIONAL_SPREAD: 0, BOUNDED_REGION: false, VECTOR_FIELD: false,
    OVERLAP: 0, COLLECTION_BOUNDARY: false, ROTATION: false, VERTICAL_FLOW: false, HORIZONTAL_EXTENT: 0, TIME_DEPENDENCE: false };
  const result = matchPhenomenon(alien);
  assert.equal(result.status, MATCH_STATUS.NO_LIBRARY_MATCH);
  assert.ok(result.reason);
});

// ── matching quality ───────────────────────────────────────────────────────

test("a Kakeya sketch never matches a rain phenomenon", () => {
  for (const id of KAKEYA_VIEWS) {
    assert.equal(byId[id].match.status, MATCH_STATUS.NO_LIBRARY_MATCH, `${id} matched a rain phenomenon`);
  }
});

test("each rain sketch matches its own record", () => {
  const expected = {
    "06-drizzle": "RAIN-001", "07-stratiform": "RAIN-002", "08-convective-shower": "RAIN-003",
    "09-afternoon-thunderstorm": "RAIN-004", "10-typhoon-rain": "RAIN-005", "11-extreme-heavy-rain": "RAIN-006",
  };
  for (const [id, want] of Object.entries(expected)) {
    const top = byId[id].match.candidates[0];
    assert.ok(top, `${id} produced no candidate`);
    assert.equal(top.phenomenon_candidate, want, `${id} matched ${top.phenomenon_candidate}`);
  }
});

test("a match is always returned as a candidate with its differences attached", () => {
  for (const row of rows) {
    for (const candidate of row.match.candidates) {
      assert.equal(candidate.status, MATCH_STATUS.CANDIDATE);
      assert.equal(candidate.mapping_class, MAPPING_CLASS.STRUCTURAL_SIMILARITY);
      assert.ok(candidate.why_not_equivalent, "a candidate must say why it is not an identity");
      assert.ok(candidate.physical_difference && candidate.mathematical_difference);
    }
  }
});

// ── §12 / §24 / §26 the analogy stays an analogy ───────────────────────────

test("every Kakeya-to-rain mapping is ANALOGICAL and declares it is not proof transfer", () => {
  assert.ok(KAKEYA_RAIN_MAPPINGS.length >= 6);
  for (const m of KAKEYA_RAIN_MAPPINGS) {
    assert.equal(m.mapping_class, MAPPING_CLASS.ANALOGICAL, `${m.mapping_id} claims more than analogy`);
    assert.equal(m.is_proof_transfer, false);
    assert.ok(m.mathematical_difference && m.physical_difference && m.limitation,
      `${m.mapping_id} omits a difference or limitation`);
    assert.ok(m.source_reference.locator, `${m.mapping_id} has no source locator`);
  }
});

test("collection efficiency follows the source definition and refuses an undefined budget", () => {
  // The source's own illustrative example: W_B = 6,800 of 10,000.
  const c = collectionEfficiency({ collected: 6800, incoming: 10000 });
  assert.equal(c.C_B, 0.68);
  assert.equal(Number(c.L_B.toFixed(2)), 0.32);
  assert.equal(c.not_a_kakeya_dimension, true);
  const undefinedBudget = collectionEfficiency({ collected: 5, incoming: 0 });
  assert.equal(undefinedBudget.C_B, null);
  assert.equal(undefinedBudget.status, NOT_KNOWN.UNKNOWN);
});

test("the residual stays a vector and forms no universal scalar law", () => {
  const r = residualVector({ L_B: 0.32 });
  assert.equal(r.representation, "VECTOR");
  assert.equal(r.scalar, null);
  assert.equal(r.scalar_status, "NOT_PROVIDED");
  assert.equal(r.is_tipping_distance, false, "these components must not be called a tipping distance");
  assert.deepEqual(r.missing_components, ["L_D", "L_F", "L_S", "L_I"]);
});

// ── library discipline ─────────────────────────────────────────────────────

test("the library holds only the reviewed rain set plus minimum cloud and wind", () => {
  assert.deepEqual([...PHENOMENON_LIBRARY.families].sort(), ["CLOUD", "RAIN", "WIND"]);
  assert.equal(PHENOMENON_LIBRARY.records.length, 8, "the library grew beyond the allowed set");
  const ids = PHENOMENON_LIBRARY.records.map((r) => r.phenomenon_id);
  for (const forbidden of ["SNOW", "DUST", "SPRAY", "TRAFFIC", "PLASMA", "OCEAN"]) {
    assert.ok(!ids.some((id) => id.includes(forbidden)), `the library auto-expanded into ${forbidden}`);
  }
});

test("no phenomenon record asserts an equation or a measurement it was not given", () => {
  for (const record of PHENOMENON_LIBRARY.records) {
    assert.equal(record.known_equations, NOT_KNOWN.NOT_EXTRACTED, `${record.phenomenon_id} asserts equations`);
    assert.equal(record.validation_status, "UNVALIDATED");
    assert.ok(record.limitations.length, `${record.phenomenon_id} states no limitation`);
  }
});

test("a regional common name does not become its own physical class", () => {
  const shower = RAIN_PHENOMENA.find((r) => r.phenomenon_id === "RAIN-003");
  assert.equal(shower.common_name, "西北雨");
  assert.equal(shower.physical_class, "PRECIPITATION");
  assert.ok(shower.limitations.some((l) => /regional common name/i.test(l)));
});

test("extreme rain does not infer flooding", () => {
  const extreme = RAIN_PHENOMENA.find((r) => r.phenomenon_id === "RAIN-006");
  assert.ok(extreme.limitations.some((l) => /Flooding is NOT inferred/i.test(l)));
  const ids = PHENOMENON_LIBRARY.records.map((r) => r.phenomenon_id);
  assert.ok(!ids.some((id) => /FLOOD/i.test(id)), "a flooding phenomenon was invented");
});

// ── views 12 / 14 / 15 and the residual display ─────────────────────────────

import { runPanels } from "./pcs-kakeya-rain-views.js";
import { directionCoverage, pathMultiplicity, binIndex, structuralComparison } from "./pcs-kakeya-rain-panels.js";

const panels = runPanels(rows);

test("view 14 — an exactly aligned direction family occupies every bin at its own resolution", () => {
  // Regression: pi*i/n evaluates a hair below the bin boundary in floating
  // point, which silently merged three of twelve directions.
  const family = directionCoverage(byId["02-direction-family"].sketch, { bins: 12 });
  assert.equal(family.directions_measured, 12);
  assert.equal(family.covered_bins, 12);
  assert.equal(family.C_D, 1);
  assert.equal(binIndex(Math.PI * 2 / 12, 12), 2);
});

test("view 14 — coverage never exceeds the bound the resolution allows", () => {
  for (const bins of [4, 12, 37, 180]) {
    for (const id of ["02-direction-family", "04-tubes", "07-stratiform", "10-typhoon-rain"]) {
      const c = directionCoverage(byId[id].sketch, { bins });
      assert.ok(c.C_D <= c.coverage_upper_bound + 1e-12, `${id} at ${bins} bins exceeds its own bound`);
      assert.ok(c.C_D >= 0 && c.C_D <= 1);
    }
  }
});

test("view 14 — a finite direction count is never the Kakeya condition", () => {
  for (const c of panels.directional) {
    assert.equal(c.kakeya_directional_support, NOT_KNOWN.BLOCKED_MISSING_SOURCE);
    assert.equal(c.source_reference.source_id, SOURCE_B.source_id);
  }
  // A designed family reaches full occupancy at its own resolution and must not
  // be reported as covering all directions.
  const fine = directionCoverage(byId["02-direction-family"].sketch, { bins: 360 });
  assert.ok(fine.C_D < 0.05, "a twelve-direction family looked like broad coverage");
});

test("view 12 — concentration is measured on both sides, so a zero means zero", () => {
  // Regression: only tube sketches carry a built OVERLAP object, so comparing
  // the feature alone displayed unmeasured rain concentration as absent.
  for (const c of panels.comparisons) {
    assert.notEqual(c.concentration.left.status, MEASUREMENT.NOT_MEASURED);
    assert.notEqual(c.concentration.right.status, MEASUREMENT.NOT_MEASURED);
    assert.ok(c.concentration.right.incident_cells > 0, "rain concentration went unmeasured again");
  }
  const empty = pathMultiplicity([]);
  assert.equal(empty.paths, 0);
  // Superseded assertion: this used to require max_multiplicity === 0 for an
  // empty geometry, which is the very conflation TEST G and TEST H now forbid.
  assert.equal(empty.max_multiplicity, null);
  assert.equal(empty.status, MEASUREMENT.NOT_MEASURED);
});

test("view 12 — a side-by-side never becomes an equivalence", () => {
  for (const c of panels.comparisons) {
    assert.equal(c.is_equivalence, false);
    assert.equal(c.is_proof_transfer, false);
    assert.equal(c.mapping_class, MAPPING_CLASS.ANALOGICAL);
    assert.ok(c.not_equivalent_because.length >= 1);
    assert.ok(c.differing_features.length >= 1, "two sketches shared every feature, which needs checking");
  }
  // Comparing a Kakeya sketch with itself must still not claim equivalence.
  const self = structuralComparison(byId["04-tubes"], byId["04-tubes"]);
  assert.equal(self.is_equivalence, false);
});

test("view 15 — every entity carries a provenance type and no theorem is claimed", () => {
  const p = panels.provenance;
  assert.equal(p.provenance_typed, p.total, "an entity reached the panel with no provenance");
  assert.ok(p.total >= 20);
  assert.equal(p.theorem_claims_made, 0);
  assert.deepEqual(p.theorem_licensed_entities, ["SOURCE_B"], "something other than a paper may claim a theorem");
  assert.ok(p.blocked_entities.includes("SOURCE_A"));
  for (const entry of p.entries) {
    if (entry.entity_kind === "SKETCH" || entry.entity_kind === "PHENOMENON") {
      assert.ok(!entry.licensed_claims.includes("THEOREM"), `${entry.entity_id} may claim a theorem`);
    }
  }
});

test("view 15 — an entity with no source is listed as such, not hidden", () => {
  const kakeya = panels.provenance.entries.filter((e) => e.entity_kind === "SKETCH" && e.source_id === null);
  assert.ok(kakeya.length > 0, "the panel showed no gaps, which would mean it is hiding them");
  for (const entry of kakeya) assert.ok(entry.limitation, `${entry.entity_id} has no source and states no limitation`);
});

test("the residual draws a missing component as missing, never as zero", () => {
  const r = panels.residual;
  const known = r.components.filter((c) => c.status === "KNOWN");
  assert.equal(known.length, 1);
  assert.equal(known[0].component, "L_B");
  assert.equal(Number(known[0].value.toFixed(2)), 0.32);
  for (const c of r.components.filter((x) => x.status !== "KNOWN")) {
    assert.equal(c.value, null, `${c.component} was given a value it does not have`);
    assert.equal(c.render, "ABSENT_SLOT", `${c.component} would be drawn as a zero bar`);
  }
  assert.equal(r.total, null);
  assert.equal(r.is_tipping_distance, false);
  assert.ok(r.total_reason);
});

// ── §27 / §28 visual levels and view modes ─────────────────────────────────

import { pane, viewMode, levelOf, VIEW_MODE, LEVEL_NAME } from "./pcs-visual-levels.js";

test("a pane holding two visual levels is refused, not annotated", () => {
  const sketch = byId["04-tubes"].spec;
  const photo = { entity_id: "reference-photo", provenance_type: PROVENANCE.PHENOMENON_REFERENCE };
  const mixed = pane({ paneId: "bad", entities: [sketch, photo] });
  assert.equal(mixed.renderable, false);
  assert.equal(mixed.status, "MIXED_VISUAL_LEVELS");
  assert.deepEqual([...mixed.levels].sort(), ["MATHEMATICAL_SKETCH", "REFERENCE_IMAGE"]);
});

test("an object with no declarable level cannot be drawn", () => {
  const orphan = { entity_id: "orphan", provenance_type: PROVENANCE.UNKNOWN };
  const result = pane({ paneId: "orphan", entities: [orphan] });
  assert.equal(result.renderable, false);
  assert.deepEqual(result.offending, ["orphan"]);
  assert.equal(levelOf(orphan), null);
});

test("every rendered pane names its level and what that level does not establish", () => {
  for (const mode of [VIEW_MODE.MATHEMATICS, VIEW_MODE.PHENOMENON]) {
    for (const p of viewMode(mode, { rows }).panes) {
      assert.equal(p.renderable, true, `${mode} produced an unrenderable pane`);
      assert.equal(p.visual_level, VISUAL_LEVEL.MATHEMATICAL_SKETCH);
      assert.equal(p.level_name, LEVEL_NAME[VISUAL_LEVEL.MATHEMATICAL_SKETCH]);
      assert.match(p.level_caption, /not a measurement and not a proof/i);
      assert.ok(p.entities.length > 0);
    }
  }
});

test("comparison is two panes and can never be overlaid into one", () => {
  const view = viewMode(VIEW_MODE.COMPARISON, { rows, comparison: panels.comparisons[0] });
  assert.equal(view.panes.length, 2);
  assert.equal(view.overlay_allowed, false);
  assert.equal(view.relation.is_equivalence, false);
  assert.equal(view.relation.is_proof_transfer, false);
  for (const p of view.panes) assert.equal(p.renderable, true);
  // The Kakeya pane must still say its support is blocked.
  assert.match(view.panes[0].caption, /BLOCKED_MISSING_SOURCE/);
});

test("the evidence mode draws no geometry", () => {
  const view = viewMode(VIEW_MODE.EVIDENCE, { rows, provenance: panels.provenance });
  assert.deepEqual(view.panes, []);
  assert.equal(view.table.theorem_claims_made, 0);
});

// ── semantic correction: measurement status and comparison classes ──────────

import { classifyFeature, COMPARISON } from "./pcs-kakeya-rain-panels.js";

const present = (value) => (typeof value === "boolean" ? value : Number(value) > 0);
import { MEASUREMENT, measurementStatus } from "./pcs-source-classification.js";
import { point, segment, trajectory, trajectorySet } from "./pcs-geometry-primitives.js";

test("TEST G — a feature nobody measured is never rendered as a zero", () => {
  // The tube sketch builds an OVERLAP object; the rain sketch never does. The
  // comparison used to print that as OVERLAP(L=10, R=0), which reads as "rain
  // has no concentration" when the truth is that nothing measured it.
  const comparison = panels.comparisons[0];
  const overlap = comparison.features.find((f) => f.feature === "OVERLAP");
  assert.ok(overlap, "OVERLAP left the comparison entirely");
  assert.equal(overlap.right, null, "an unmeasured feature carried a number");
  assert.notEqual(overlap.right, 0);
  assert.equal(overlap.right_status, MEASUREMENT.NOT_MEASURED);
  assert.equal(overlap.comparison, COMPARISON.NOT_COMPARABLE);

  // And it is filed as neither a similarity nor a difference.
  for (const bucket of ["shared_features", "same_absent_features", "differing_features"]) {
    assert.ok(!comparison[bucket].some((f) => f.feature === "OVERLAP"), `OVERLAP appeared in ${bucket}`);
  }

  // No feature anywhere may hold a zero it did not measure.
  for (const c of panels.comparisons) {
    for (const f of c.features) {
      if (f.left_status === MEASUREMENT.NOT_MEASURED) assert.equal(f.left, null, `${f.feature} left`);
      if (f.right_status === MEASUREMENT.NOT_MEASURED) assert.equal(f.right, null, `${f.feature} right`);
    }
  }
});

test("TEST H — a measurement that ran and found nothing reports MEASURED_ZERO", () => {
  // Two parallel segments far apart: paths exist, so concentration really is
  // measured, and it really is zero.
  const apart = [
    segment(point(-1, -1), point(1, -1)),
    segment(point(-1, 0.9), point(1, 0.9)),
  ];
  const measuredZero = pathMultiplicity(apart);
  assert.equal(measuredZero.paths, 2);
  assert.equal(measuredZero.status, MEASUREMENT.MEASURED_ZERO);
  assert.equal(measuredZero.incident_cells, 0, "a real zero must stay a zero");
  assert.notEqual(measuredZero.status, MEASUREMENT.NOT_MEASURED, "a real zero was mistaken for absence");

  // Crossing paths give a positive measurement, so the three states are distinct.
  const crossing = [
    segment(point(-1, -1), point(1, 1)),
    segment(point(-1, 1), point(1, -1)),
  ];
  assert.equal(pathMultiplicity(crossing).status, MEASUREMENT.MEASURED_VALUE);
  assert.equal(pathMultiplicity([]).status, MEASUREMENT.NOT_MEASURED);

  // The vocabulary itself keeps zero and blank apart.
  assert.equal(measurementStatus(0), MEASUREMENT.MEASURED_ZERO);
  assert.equal(measurementStatus(null), MEASUREMENT.NOT_MEASURED);
  assert.equal(measurementStatus(false), MEASUREMENT.MEASURED_ZERO);
  assert.equal(measurementStatus(3), MEASUREMENT.MEASURED_VALUE);
});

test("TEST I — a feature absent on both sides is agreement, not a difference", () => {
  assert.equal(classifyFeature("F", false, false).comparison, COMPARISON.SAME_ABSENT);
  assert.equal(classifyFeature("F", 0, 0).comparison, COMPARISON.SAME_ABSENT);
  for (const c of panels.comparisons) {
    for (const f of c.differing_features) {
      assert.ok(present(f.left) || present(f.right), `${f.feature} is absent on both sides yet filed as differing`);
    }
    // The pairs that prompted this: all three were absent on both sides.
    for (const name of ["BOUNDED_REGION", "COLLECTION_BOUNDARY", "VERTICAL_FLOW"]) {
      const row = c.features.find((f) => f.feature === name);
      if (row && !present(row.left) && !present(row.right)) {
        assert.equal(row.comparison, COMPARISON.SAME_ABSENT, `${name} in ${c.left_sketch}`);
      }
    }
  }
});

test("TEST J — present on the left and absent on the right is a difference", () => {
  assert.equal(classifyFeature("F", true, false).comparison, COMPARISON.DIFFERENT);
  assert.equal(classifyFeature("F", 5, 0).comparison, COMPARISON.DIFFERENT);
  const found = panels.comparisons.flatMap((c) => c.features)
    .filter((f) => present(f.left) && !present(f.right) && f.right_status !== MEASUREMENT.NOT_MEASURED);
  for (const f of found) assert.equal(f.comparison, COMPARISON.DIFFERENT, f.feature);
});

test("TEST K — absent on the left and present on the right is a difference", () => {
  assert.equal(classifyFeature("F", false, true).comparison, COMPARISON.DIFFERENT);
  assert.equal(classifyFeature("F", 0, 5).comparison, COMPARISON.DIFFERENT);
  const found = panels.comparisons.flatMap((c) => c.features)
    .filter((f) => !present(f.left) && present(f.right) && f.left_status !== MEASUREMENT.NOT_MEASURED);
  assert.ok(found.length > 0, "no false/true pair occurred, so this rule went untested");
  for (const f of found) assert.equal(f.comparison, COMPARISON.DIFFERENT, f.feature);
});

test("every feature lands in exactly one comparison class", () => {
  for (const c of panels.comparisons) {
    const buckets = ["shared_features", "same_absent_features", "differing_features", "not_comparable_features"];
    const total = buckets.reduce((n, b) => n + c[b].length, 0);
    assert.equal(total, c.features.length, `${c.left_sketch}: features were dropped or double-counted`);
    const names = buckets.flatMap((b) => c[b].map((f) => f.feature));
    assert.equal(new Set(names).size, names.length, "a feature appeared in two buckets");
  }
});
