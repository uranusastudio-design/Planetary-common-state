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
