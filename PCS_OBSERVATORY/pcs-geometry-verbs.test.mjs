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
} from "./pcs-geometry-verbs.js";
import { sharedStructure, PHENOMENON_VIEWS } from "./pcs-phenomenon-views.js";

test("there are twelve verbs, and each states what it does not assert", () => {
  const names = Object.values(VERB);
  assert.equal(names.length, 12);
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
  // At the noun layer both are lines with directions. The verb layer
  // separates them completely, which is the clearest evidence that the two
  // layers are measuring different things.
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
  const report = discriminate(sharedStructure());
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
    "nothing is reported indistinguishable; if that became true the compositions gained resolution and this should be revisited");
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
