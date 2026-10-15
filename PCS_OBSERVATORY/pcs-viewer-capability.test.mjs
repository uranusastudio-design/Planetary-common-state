/**
 * PA-09E · the playback capability inventory.
 *
 * EP-03, EP-09, EP-10 and EP-11 of the evolution contract. The inventory
 * exists so that a shared controller never has to look at a page and guess —
 * and the witness that matters most is the one proving a point cloud's three
 * sliders do not add up to a clock.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

import {
  VIEWER_CAPABILITY_SPEC, PARAM_ROLE, ORDER_KIND, PLAYBACK_LEVEL, NO_PLAYBACK_REASON,
  VIEWER_CAPABILITY, capability, playbackOffer, capabilityAudit,
} from "./pcs-viewer-capability.js";

const here = new URL(".", import.meta.url);
const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");

// ---------------------------------------------------------------------------
// The inventory is about the real pages
// ---------------------------------------------------------------------------

test("every declared viewer exists, and every slider it declares is really there", () => {
  const pages = readdirSync(here).filter((f) => /^primitive-.*\.html$/.test(f));
  assert.equal(Object.keys(VIEWER_CAPABILITY).length, pages.length,
    "the inventory and the viewer pages are not the same set");

  const drift = [];
  for (const [entry, cap] of Object.entries(VIEWER_CAPABILITY)) {
    const body = read(cap.page);
    const real = [...body.matchAll(/<input[^>]*type="range"[^>]*>/g)]
      .map((m) => (m[0].match(/id="([^"]+)"/) || [])[1]).filter(Boolean).sort();
    const declared = cap.params.map((p) => p.id).sort();
    if (real.join(",") !== declared.join(",")) {
      drift.push(`${entry}: page has [${real}], inventory declares [${declared}]`);
    }
    // A sweepable parameter has to be one of the entry's own controls.
    for (const s of cap.sweepable) {
      assert.ok(declared.includes(s), `${entry} offers to sweep ${s}, which it does not have`);
    }
  }
  assert.deepEqual(drift, [], "the inventory and the pages have drifted apart");
});

// ---------------------------------------------------------------------------
// EP-03, EP-09 · the point cloud, which is the whole reason for the grading
// ---------------------------------------------------------------------------

test("EP-03, EP-09 · three sliders on a point cloud do not add up to a clock", () => {
  const cap = capability("POINT_CLOUD");
  assert.equal(cap.params.length, 3);
  // Fires: every one of them is about the picture.
  assert.deepEqual(cap.params.map((p) => p.role), Array(3).fill(PARAM_ROLE.DISPLAY_SETTING));
  assert.equal(cap.order, ORDER_KIND.NONE);
  assert.equal(cap.level, PLAYBACK_LEVEL.LEVEL_0_NONE);
  assert.deepEqual([...cap.sweepable], []);

  const offer = playbackOffer("POINT_CLOUD");
  assert.equal(offer.offered, false);
  assert.equal(offer.reason, NO_PLAYBACK_REASON.NO_INTRINSIC_ORDER);
  assert.match(offer.line, /animating it would invent one/);

  // Does not fire: the isosurface's isovalue is a real mathematical sweep.
  const iso = playbackOffer("ISOSURFACE");
  assert.equal(iso.offered, true);
  assert.deepEqual([...iso.sweepable], ["iso"]);
  assert.equal(iso.label, "SPECIMEN PARAMETER SWEEP");
});

// ---------------------------------------------------------------------------
// EP-10 · a gap in PCS is not silence in a paper
// ---------------------------------------------------------------------------

test("EP-10 · 'we have not built it' and 'the entry has no order' are two sentences", () => {
  const notBuilt = playbackOffer("VECTOR_FIELD");
  const noOrder = playbackOffer("POINT_CLOUD");

  assert.equal(notBuilt.reason, NO_PLAYBACK_REASON.PLAYBACK_NOT_IMPLEMENTED);
  assert.equal(noOrder.reason, NO_PLAYBACK_REASON.NO_INTRINSIC_ORDER);
  assert.notEqual(notBuilt.reason, noOrder.reason);

  // Fires on both: neither is ever a statement about a source.
  for (const o of [notBuilt, noOrder]) {
    assert.equal(o.offered, false);
    assert.equal(o.aboutTheSource, false);
    assert.equal(o.isSourceSilent, false);
  }
});

// ---------------------------------------------------------------------------
// EP-11 · the controller consults the manifest, never the page
// ---------------------------------------------------------------------------

test("EP-11 · an entry with no declared capability gets nothing, not a guess", () => {
  const unknown = playbackOffer("HYPERTORUS");
  assert.equal(unknown.offered, false);
  assert.equal(unknown.reason, "NOT_IN_CAPABILITY_MANIFEST");
  assert.match(unknown.line, /nothing is offered on a guess/);

  // And slider count never implies playback: the entries with the most
  // sliders are not the ones with a clock.
  const audit = capabilityAudit();
  assert.equal(audit.sliders, 55);
  assert.equal(audit.byRole.TIME_PARAMETER, 1);
  assert.deepEqual([...audit.withClock], ["TRAJECTORY"]);
  const cuboid = capability("CUBOID");
  assert.equal(cuboid.params.length, 6, "the cuboid has the most sliders");
  assert.equal(cuboid.order, ORDER_KIND.NONE, "and no order whatsoever");
});

// ---------------------------------------------------------------------------
// EP-01, EP-06 · an order is not a time, and a rate is not a speed
// ---------------------------------------------------------------------------

test("EP-01 · a path parameter is swept as a path parameter", () => {
  const curve = playbackOffer("CURVE");
  assert.equal(curve.offered, true);
  assert.equal(curve.label, "PARAMETRIC PATH PLAYBACK");
  assert.notEqual(curve.label, "SOURCE STATE PLAYBACK");
  assert.equal(curve.timeAxis, false);
  assert.equal(curve.physicalTimeClaimed, false);
  assert.match(curve.note, /does not show anything moving at a speed/);
});

test("the one viewer with a clock still calls its rate a display control", () => {
  const cap = capability("TRAJECTORY");
  assert.equal(cap.order, ORDER_KIND.SOURCE_TIME);
  const byId = Object.fromEntries(cap.params.map((p) => [p.id, p.role]));
  assert.equal(byId.marker, PARAM_ROLE.TIME_PARAMETER);
  // Fires: playback rate is not a clock and not a speed.
  assert.equal(byId.playback, PARAM_ROLE.DISPLAY_SETTING);
  assert.match(cap.params.find((p) => p.id === "playback").note, /not a physical speed/);

  // In specimen mode even this one is a sweep, not source evolution.
  assert.equal(playbackOffer("TRAJECTORY").label, "SPECIMEN PARAMETER SWEEP");
  assert.equal(playbackOffer("TRAJECTORY").sourceEvolutionClaimed, false);
  // Source state playback needs the mode as well as the clock.
  assert.equal(playbackOffer("TRAJECTORY", { mode: "SOURCE_BOUND" }).label, "SOURCE STATE PLAYBACK");
});

test("no source parameter exists yet, because nothing is bound", () => {
  const audit = capabilityAudit();
  assert.equal(audit.byRole.SOURCE_PARAMETER, 0);
  // The judgement calls are named rather than quietly decided.
  assert.ok(audit.rulingNeeded.length > 0);
  assert.equal(VIEWER_CAPABILITY_SPEC.spec_status, "PROPOSED");
  assert.equal(VIEWER_CAPABILITY_SPEC.frozen_on, null);
});
