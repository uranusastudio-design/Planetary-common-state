/**
 * The fixed semantic regression corpus, run against the shadow gate.
 *
 * The expectations live in semantic-core/fixtures/semantic-corpus-v1.json. They
 * were written by hand and committed before any classifier code existed
 * (commit 519323e). This file only compares; it never produces an expectation.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { CORPUS, checkCase } from "./semantic-core/corpus-check.mjs";

for (const c of CORPUS.cases) {
  test(`${c.id} ${c.text}`, () => {
    const { failures } = checkCase(c);
    assert.deepEqual(failures, [], `${c.id}\n${failures.join("\n")}`);
  });
}

test("the corpus holds the 48 architecture cases and every phrase the brief names", () => {
  const ids = CORPUS.cases.map((c) => c.id);
  for (let i = 1; i <= 48; i += 1) assert.ok(ids.includes(`SC-${String(i).padStart(2, "0")}`), `SC-${i} missing`);
  const texts = CORPUS.cases.map((c) => c.text).join("\n");
  for (const phrase of ["nilpotent cone", "light cone", "convex cone", "tangent cone", "Hilbert cube", "cube of x", "cylinder set",
    "Riemann sphere", "celestial sphere", "S^2", "S^3", "S^n", "radius 1 m", "radius 1 km", "radius 1 AU", "radius 1 pc",
    "Let C be the nilpotent cone", "Suppose K", "K is not a cone", "apex at (2, 0, 0)", "right circular cone"]) {
    assert.ok(texts.includes(phrase), `no corpus case contains "${phrase}"`);
  }
});

test("the checker is not lax: a wrong expectation is reported, field by field", () => {
  // Each mutation changes one expected value in a case that passes. If the
  // checker ignored that field, the mutated case would pass too.
  const base = CORPUS.cases.find((c) => c.id === "SC-14");
  const mutate = (fn) => { const copy = structuredClone(base); fn(copy.expect.referents[0]); return checkCase(copy).failures; };
  assert.ok(mutate((r) => { r.semantic_status = "AMBIGUOUS"; }).length > 0, "semantic_status is not checked");
  assert.ok(mutate((r) => { r.sense = "GEOM.SPHERE"; }).length > 0, "sense is not checked");
  assert.ok(mutate((r) => { r.identity.status = "NOT_BOUND"; }).length > 0, "identity.status is not checked");
  assert.ok(mutate((r) => { r.identity.primitive = "3D.PRIMITIVE.SPHERE"; }).length > 0, "identity.primitive is not checked");
  assert.ok(mutate((r) => { r.buildability.status = "NOT_BUILDABLE"; }).length > 0, "buildability is not checked");
  assert.ok(mutate((r) => { r.placement = "LOCAL_FRAME"; }).length > 0, "placement is not checked");
  assert.ok(mutate((r) => { r.parameters[0].value = 2; }).length > 0, "parameter value is not checked");
  assert.ok(mutate((r) => { r.parameters[0].origin = "DERIVED"; }).length > 0, "parameter origin is not checked");
  assert.ok(mutate((r) => { r.parameters[0].unit_text = "km"; }).length > 0, "parameter unit is not checked");
  assert.ok(mutate((r) => { r.match = { term: "no such term" }; }).length > 0, "a missing referent is not reported");

  const reasons = structuredClone(CORPUS.cases.find((c) => c.id === "SC-01"));
  reasons.expect.referents[0].identity.reasons = ["DIMENSION_MISMATCH"];
  assert.ok(checkCase(reasons).failures.length > 0, "identity.reasons is not checked");

  const count = structuredClone(CORPUS.cases.find((c) => c.id === "SC-18"));
  count.expect.referent_count = 1;
  assert.ok(checkCase(count).failures.length > 0, "referent_count is not checked");

  const forbid = structuredClone(CORPUS.cases.find((c) => c.id === "SC-14"));
  forbid.expect.no_direct_bind = true;
  assert.ok(checkCase(forbid).failures.length > 0, "no_direct_bind is not checked");
});

test("the fixture's own amendment log is the only place an expectation may have moved", () => {
  // SC-29's match key was corrected (the outcome was not). Anything else must be recorded the same way.
  assert.deepEqual(CORPUS.amendments.map((a) => a.case), ["SC-29"]);
  assert.equal(CORPUS.amendments[0].field, "match only");
});
