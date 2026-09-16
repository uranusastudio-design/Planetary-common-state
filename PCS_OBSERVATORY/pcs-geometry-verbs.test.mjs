/**
 * The verb layer, and the three things it is not allowed to conclude.
 *
 * A sharper similarity is more tempting, not less, so every assertion here is
 * about a refusal: a shared composition is not a shared mechanism, a
 * frame-dependent phenomenon may not be compared without a frame, and a
 * grouping that cannot separate its members says so rather than implying they
 * are the same.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  VERB, VERBS, COMPOSITION, compositionOf, framesOf, framedSiblings, compare, usedBy, unusedVerbs, discriminate,
  TIER, tierOf, verbsOfTier, ELEMENT, ELEMENTS, undeclaredTerms, missingWitnesses, unresolvedTerms,
  extendedTierResolution,
} from "./pcs-geometry-verbs.js";
import { sharedStructure, PHENOMENON_VIEWS } from "./pcs-phenomenon-views.js";

test("twelve core verbs and twenty-two extended, each stating what it does not assert", () => {
  const names = Object.values(VERB);
  assert.equal(verbsOfTier(TIER.CORE).length, 12);
  assert.equal(verbsOfTier(TIER.EXTENDED).length, 22);
  assert.equal(names.length, 34);
  for (const name of names) {
    const verb = VERBS[name];
    assert.ok(verb, `${name} has no entry`);
    assert.ok(verb.zh, `${name} has no Chinese name`);
    assert.ok(verb.symbol, `${name} has no symbol`);
    assert.ok(verb.asserts && verb.asserts.length > 10, `${name} does not say what it asserts`);
    assert.ok(verb.does_not_assert && verb.does_not_assert.length > 10,
      `${name} does not say what it declines to assert, which is the half that keeps it honest`);
  }
});

test("no verb is declared and left unused", () => {
  assert.deepEqual(unusedVerbs(), [],
    "a verb nobody composes with is a vocabulary entry pretending to be a capability");
});

test("every drawn phenomenon has a composition", () => {
  const missing = PHENOMENON_VIEWS.map((v) => v.id).filter((id) => !compositionOf(id));
  assert.deepEqual(missing, [],
    "these phenomena can be drawn but the verb layer has nothing to say about them");
});

test("a comparison always carries what it does not establish", () => {
  const result = compare("lightning", "river-network");
  assert.ok(result.shared.includes(VERB.BRANCH));
  assert.match(result.does_not_establish, /mechanism/);
  assert.match(result.does_not_establish, /fracture/,
    "the refusal names the case that motivates it, so it cannot be read as boilerplate");
  assert.equal(result.claim, "the same geometric actions appear in both");
});

test("the branching family shares BRANCH and little else", () => {
  // The noun layer puts these four together. If the verb layer agreed
  // completely, it would be adding nothing.
  const pairs = [
    ["lightning", "river-network"],
    ["lightning", "leaf-venation"],
    ["river-network", "blood-vessels"],
  ];
  for (const [a, b] of pairs) {
    const result = compare(a, b);
    assert.ok(result.shared.includes(VERB.BRANCH), `${a} and ${b} do not share BRANCH`);
    assert.ok(result.similarity < 1,
      `${a} and ${b} are identical at the verb layer, so it separates nothing here`);
  }
});

test("Kakeya and rain share no verb at all", () => {
  // The drawn rain figure is lines with directions, which invites grouping it
  // with Kakeya. The verb layer separates them completely.
  const result = compare("kakeya", "rain");
  assert.deepEqual(result.shared, []);
  assert.equal(result.similarity, 0);
  assert.equal(COMPOSITION.kakeya.is_phenomenon, false,
    "Kakeya is recorded as a construction; calling it a phenomenon would give it a mechanism to share");
});

test("a frame-dependent phenomenon cannot be compared without naming a frame", () => {
  assert.ok(framesOf("meteor-shower").length > 1);
  assert.throws(() => compare("meteor-shower", "rain"), /frame/,
    "a comparison silently picked one observer's view of a two-frame event");

  // With a frame named, it proceeds.
  const result = compare("meteor-shower", "rain", { frameA: "EXTERNAL" });
  assert.equal(result.frameA, "EXTERNAL");
  assert.ok(result.shared.length > 0);

  assert.throws(() => compare("meteor-shower", "rain", { frameA: "NOT_A_FRAME" }), /no frame/);
});

test("the radiant is recorded as a perspective effect, not a source", () => {
  const ground = COMPOSITION["meteor-shower"].frames.OBSERVER_GROUND;
  assert.match(ground.geometry, /radiant/);
  assert.match(ground.note, /not a source/,
    "the radiant is recorded without the warning that it is not where the meteors come from");
});

test("a frame-independent phenomenon declares no frames", () => {
  assert.deepEqual(framesOf("rain"), []);
});

test("usedBy is consistent with the compositions", () => {
  for (const verb of Object.values(VERB)) {
    for (const name of usedBy(verb)) {
      assert.ok(COMPOSITION[name].verbs.includes(verb), `${name} is listed under ${verb} and does not use it`);
    }
  }
});

test("comparing something unrecorded fails rather than returning an empty overlap", () => {
  assert.throws(() => compare("rain", "not-a-phenomenon"), /no composition recorded/);
});

// ── the two layers against each other ──────────────────────────────────────

test("the verb layer separates families the noun layer grouped", () => {
  const report = discriminate(sharedStructure());
  assert.ok(report.rows.length > 0, "no family had two comparable members");
  assert.ok(report.over_grouped.length > 0,
    "the verb layer separates nothing the noun layer grouped, so it adds no discrimination");
  assert.match(report.does_not_establish, /different mechanisms/,
    "the discrimination report reads as a mechanism claim");
});

test("a family whose members the verbs cannot separate is reported, not hidden", () => {
  // This test used to require at least one indistinguishable family at the
  // full vocabulary, with a note that if that ever stopped being true the
  // compositions had gained resolution and it should be revisited. The
  // extended tier did exactly that for glacier and sea ice, so the requirement
  // now sits at the core tier, where the two remain inseparable, and the
  // resolution is asserted in its own test below.
  const report = discriminate(sharedStructure(), { tiers: [TIER.CORE] });
  for (const row of report.rows) {
    assert.equal(row.indistinguishable, row.min === 1 && row.max === 1,
      `${row.rule} misreports whether its members are distinguishable`);
    if (row.indistinguishable) {
      // Currently glacier and sea-ice. Keeping this visible is the point: it
      // is either a real sameness at this resolution or a composition too
      // coarse to tell them apart, and both need someone to look.
      assert.ok(row.members.length > 1);
    }
  }
  assert.ok(report.indistinguishable.length > 0,
    "nothing is indistinguishable even at the core tier; the core compositions gained resolution and the tier comparison below should be revisited");
});

test("the reporting threshold travels with the result", () => {
  const strict = discriminate(sharedStructure(), { threshold: 0.9 });
  const loose = discriminate(sharedStructure(), { threshold: 0.1 });
  assert.equal(strict.threshold, 0.9);
  assert.equal(loose.threshold, 0.1);
  assert.ok(strict.over_grouped.length > loose.over_grouped.length,
    "the threshold does not affect the result, so it is decorative");
});

test("two renderings of one event are not comparable as two events", () => {
  assert.deepEqual(framedSiblings("meteor-shower-external"), ["meteor-shower-radiant"]);
  assert.deepEqual(framedSiblings("meteor-shower-radiant"), ["meteor-shower-external"]);
  assert.deepEqual(framedSiblings("rain"), [], "rain is not a framed rendering of anything");

  assert.throws(
    () => compare("meteor-shower-external", "meteor-shower-radiant"),
    /the observer, not the world/,
    "two frames of one event compared as though the difference were physical",
  );
  // Against a different event it works, and the frame is on the record.
  const result = compare("meteor-shower-external", "rain");
  assert.ok(result.shared.includes(VERB.TRANSLATE));
});

test("both frame renderings carry the same verbs, because the event is one event", () => {
  const external = compositionOf("meteor-shower-external");
  const radiant = compositionOf("meteor-shower-radiant");
  assert.deepEqual(external.verbs, radiant.verbs,
    "the two frames disagree about what the event does, which would make the frame physical");
  assert.equal(external.same_event_as, radiant.same_event_as);
  assert.notEqual(external.frame, radiant.frame);
});

// ── the extended tier ──────────────────────────────────────────────────────

test("every verb has a tier and every element is one of the eight", () => {
  for (const v of Object.values(VERB)) assert.ok(tierOf(v), `${v} has no tier`);
  assert.equal(tierOf("NOT_A_VERB"), null);
  assert.deepEqual(Object.keys(ELEMENTS).sort(), Object.values(ELEMENT).sort());
  assert.equal(Object.keys(ELEMENTS).length, 8);
});

test("no composition uses a term the vocabulary does not declare", () => {
  assert.deepEqual(undeclaredTerms(), [],
    "a composition cites a word nobody defined, so nothing holds it to a meaning");
});

test("a term the author wrote and the vocabulary lacks is held, not dropped or invented", () => {
  const held = unresolvedTerms();
  const gradient = held.find((t) => t.name === "shock-wave");
  assert.ok(gradient, "the shock wave's 梯度 was silently dropped");
  assert.equal(gradient.term, "梯度");
  // Held means held: it is not smuggled into either layer.
  const shock = compositionOf("shock-wave");
  assert.ok(!shock.verbs.includes("GRADIENT"));
  assert.ok(!(shock.elements ?? []).includes("GRADIENT"));
});

test("a mechanism-laden verb carries the geometry that is its only witness", () => {
  const laden = Object.entries(VERBS).filter(([, r]) => r.mechanism_laden);
  assert.ok(laden.length > 0);
  for (const [name, record] of laden) {
    assert.ok(record.geometric_witness?.length, `${name} names a mechanism and no visible witness`);
    for (const w of record.geometric_witness) {
      assert.equal(tierOf(w), TIER.CORE,
        `${name}'s witness ${w} is not a core verb, so the witness is itself a claim`);
    }
  }
  // ATTRACT is the clearest case: convergence on a body is visible, a force is not.
  assert.deepEqual([...VERBS.ATTRACT.geometric_witness], ["CONVERGE"]);
  assert.match(VERBS.ATTRACT.does_not_assert, /force/);
});

test("no composition uses a mechanism-laden verb without its witness", () => {
  assert.deepEqual(missingWitnesses(), [],
    "a phenomenon asserts a mechanism and its composition contains nothing a figure could show for it");
});

test("the extended tier separates what the core tier could not, and says what that is not", () => {
  const result = extendedTierResolution(sharedStructure());
  assert.ok(result.core_indistinguishable.includes("RETREATING_BOUNDARY"));
  assert.ok(result.resolved_by_extended.includes("RETREATING_BOUNDARY"),
    "the extended verbs add nothing that separates glacier from sea ice");
  assert.match(result.does_not_establish, /physically/);

  const core = compare("glacier", "sea-ice", { tiers: [TIER.CORE] });
  const full = compare("glacier", "sea-ice");
  assert.equal(core.similarity, 1);
  assert.ok(full.similarity < 1);
  assert.deepEqual([...full.only_a], ["ERODE"]);
  assert.deepEqual([...full.only_b], ["FRACTURE"]);
});

test("elements are compared beside verbs and never pooled with them", () => {
  // BOUNDARY is both an element and a verb. River records it in both layers;
  // a comparison that pooled them would count one word as two agreements.
  const river = compositionOf("river");
  assert.ok(river.elements.includes("BOUNDARY"));
  assert.ok(river.verbs.includes("BOUNDARY"));

  const result = compare("river", "cyclone");
  assert.ok(result.shared_elements.includes("BOUNDARY"));
  assert.ok(result.shared.includes("BOUNDARY"));
  assert.equal(result.elements_recorded, true);
  // similarity is over verbs alone
  const verbsA = new Set(river.verbs), verbsB = new Set(compositionOf("cyclone").verbs);
  const union = new Set([...verbsA, ...verbsB]).size;
  assert.equal(result.similarity, result.shared.length / union);
});

test("Kakeya and rain share no element either, by the author's own element lists", () => {
  // An earlier comment here said the two are both lines with directions at
  // the noun layer. That was a reading of the drawn rain figure, not a
  // measurement. The author's composition gives rain a point and a
  // trajectory, and Kakeya a line, a direction and a region: no overlap.
  const result = compare("kakeya", "rain");
  assert.deepEqual([...result.shared_elements], []);
  assert.deepEqual([...result.shared], []);
});
