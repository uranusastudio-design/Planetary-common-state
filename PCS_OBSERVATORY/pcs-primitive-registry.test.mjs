/**
 * The registry is where a freeze is recorded, and the record is the claim.
 * These tests hold the shape of that claim rather than the geometry.
 */

import test from "node:test";
import assert from "node:assert/strict";

test("17 is recorded frozen in the 4D layer, not among the sixteen", async () => {
  const { REPRESENTATION_LAYER_4D, PRIMITIVES_3D, PRIMITIVE_STATUS, currentPrimitive, orderViolations } =
    await import("./pcs-primitive-registry.js");

  assert.equal(PRIMITIVES_3D.length, 16, "the dictionary's sixteen stay sixteen");
  assert.equal(currentPrimitive(), null, "adding 17 must not reopen a finished list");
  assert.deepEqual(orderViolations(), []);

  const [seventeen] = REPRESENTATION_LAYER_4D;
  assert.equal(seventeen.order, 17);
  assert.equal(seventeen.status, PRIMITIVE_STATUS.FROZEN);
  assert.equal(seventeen.version, "1.0");
  assert.ok(seventeen.human_visual_acceptance, "a freeze without a recorded human acceptance is not a freeze");
});

test("17's acceptance record says how each human gate was accepted", async () => {
  const { REPRESENTATION_LAYER_4D } = await import("./pcs-primitive-registry.js");
  const a = REPRESENTATION_LAYER_4D[0].human_visual_acceptance;

  // §58: the human-only gates must stay distinguishable in the provenance. A
  // blanket pass recorded as eight individual walks would lose exactly that.
  assert.equal(a.gates["17.43"], "WALKED_TOGETHER_PASS");
  assert.match(a.gates["17.44"], /NO_INDIVIDUAL_VERDICT/);
  assert.match(a.gates["17.45-17.50"], /BLANKET_PASS/);
  assert.equal(a.general_acceptance.by, "Alvin");
  assert.equal(a.general_acceptance.date, "2026-09-28");
  // Closed by general acceptance, and the record still says 17.44 never had
  // a walk of its own. A freeze is allowed to be closed this way; it is not
  // allowed to be written as something tidier than it was.
  assert.match(a.general_acceptance.note, /no individual verdict of its own/);
  assert.match(a.gates["17.44"], /NO_INDIVIDUAL_VERDICT/);
  assert.equal(a.by, "Alvin", "only the author's own words freeze an entry");
});
