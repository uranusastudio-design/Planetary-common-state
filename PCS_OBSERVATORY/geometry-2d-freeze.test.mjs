/**
 * 2D vocabulary v1.0 is frozen.
 *
 * Elsewhere in this repository a test that pins literal values is treated as a
 * defect, because it breaks on legitimate change. Here the literals are the
 * thing that was decided, so they are pinned on purpose: changing the 2D
 * vocabulary is a version change, and this file is what makes it one.
 *
 * To change the vocabulary: bump VOCABULARY_2D.version, update EXPECTED below,
 * and say in the commit what changed and why.
 */

import test from "node:test";
import assert from "node:assert/strict";

import {
  VOCABULARY_2D, vocabularyFingerprint, label2d, VERB, ELEMENT, VERBS, ELEMENTS, TIER, verbsOfTier,
} from "./pcs-geometry-verbs.js";

const EXPECTED = Object.freeze({
  version: "1.0",
  fingerprint: "09ec7d47",
  elements: 8,
  core: 12,
  extended: 22,
});

test("2D v1.0 is marked frozen", () => {
  assert.equal(VOCABULARY_2D.dimension, "2D");
  assert.equal(VOCABULARY_2D.status, "FROZEN");
  assert.equal(VOCABULARY_2D.version, EXPECTED.version,
    "the version changed; update EXPECTED deliberately if the vocabulary was meant to change");
  assert.deepEqual([...VOCABULARY_2D.axes], ["x", "y"]);
});

test("the frozen lists have the agreed sizes", () => {
  assert.equal(VOCABULARY_2D.elements.length, EXPECTED.elements);
  assert.equal(VOCABULARY_2D.core_operators.length, EXPECTED.core);
  assert.equal(VOCABULARY_2D.extended_operators.length, EXPECTED.extended);
});

test("the fingerprint has not moved", () => {
  assert.equal(vocabularyFingerprint(), EXPECTED.fingerprint,
    "the frozen 2D vocabulary changed without a version bump");
});

test("the fingerprint does move when the vocabulary does", () => {
  // Without this, a fingerprint function that returned a constant would pass
  // the test above forever.
  const altered = { ...VOCABULARY_2D, extended_operators: [...VOCABULARY_2D.extended_operators, "GRADIENT"] };
  assert.notEqual(vocabularyFingerprint(altered), EXPECTED.fingerprint);
  const reordered = { ...VOCABULARY_2D, version: "1.1" };
  assert.notEqual(vocabularyFingerprint(reordered), EXPECTED.fingerprint);
});

test("the code vocabulary is exactly the frozen one", () => {
  // A verb added to VERB without touching the manifest is caught here, not by
  // the fingerprint, which only reads the manifest.
  const sorted = (xs) => [...xs].sort();
  assert.deepEqual(sorted(Object.values(ELEMENT)), sorted(VOCABULARY_2D.elements));
  assert.deepEqual(sorted(Object.keys(ELEMENTS)), sorted(VOCABULARY_2D.elements));
  assert.deepEqual(sorted(verbsOfTier(TIER.CORE)), sorted(VOCABULARY_2D.core_operators));
  assert.deepEqual(sorted(verbsOfTier(TIER.EXTENDED)), sorted(VOCABULARY_2D.extended_operators));
  assert.deepEqual(sorted(Object.values(VERB)), sorted([...VOCABULARY_2D.core_operators, ...VOCABULARY_2D.extended_operators]));
  assert.deepEqual(sorted(Object.keys(VERBS)), sorted(Object.values(VERB)));
});

test("every frozen identifier has the author's label", () => {
  for (const id of VOCABULARY_2D.elements) assert.ok(label2d(id, "element"), `${id} has no element label`);
  for (const id of [...VOCABULARY_2D.core_operators, ...VOCABULARY_2D.extended_operators]) {
    assert.ok(label2d(id, "operator"), `${id} has no operator label`);
  }
  // The four the author renamed.
  assert.equal(label2d("TRANSLATE"), "Move");
  assert.equal(label2d("BOUNDARY", "operator"), "Boundary Change");
  assert.equal(label2d("BOUNDARY", "element"), "Boundary");
  assert.equal(label2d("CURVATURE"), "Curve");
  assert.equal(label2d("DISTORTION"), "Distort");
});

test("gradient is not in the frozen vocabulary", () => {
  // It was written by the author in one composition and is held unresolved.
  // Admitting it now would be a v1.1 change, which is exactly what the freeze
  // exists to make visible.
  const all = [...VOCABULARY_2D.elements, ...VOCABULARY_2D.core_operators, ...VOCABULARY_2D.extended_operators];
  assert.ok(!all.includes("GRADIENT"));
});
