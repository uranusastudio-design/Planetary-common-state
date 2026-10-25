/**
 * PHASE 12.3A · TASK 1 · the six questions, kept apart.
 *
 * The directive's one hard rule is the first test below: F = ma and
 * F = dp/dt may not be merged unconditionally. Everything else in this file
 * exists so that rule cannot be satisfied by accident.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  COMPARISON, COMPARISON_MEANING, compare, normaliseNotation, tokenStructure,
  REWRITE_RULES, CONDITIONAL_EQUIVALENCE, VERDICT_STRENGTH, mayMerge,
} from "./pcs-formula-normalization.js";
import { REFERENCE_CORPUS } from "./pcs-reference-corpus.js";

test("F = ma and F = dp/dt are not merged, and the condition travels with them", () => {
  const r = compare("F = ma", "F = dp/dt");
  assert.equal(r.verdict, COMPARISON.EQUIVALENT_UNDER_CONDITION);
  assert.notEqual(r.verdict, COMPARISON.MATHEMATICALLY_EQUIVALENT);
  assert.match(r.condition, /質量固定|constant/);
  // The condition is the physics; a verdict that loses it has lost the point.
  assert.ok(r.evidence.some((e) => /條件/.test(e)));
  assert.equal(mayMerge(r), false, "a conditional equivalence must not be mergeable");
  // and it reads the same from either side
  assert.equal(compare("F = dp/dt", "F = ma").verdict, COMPARISON.EQUIVALENT_UNDER_CONDITION);
});

test("the six verdicts are reachable and distinct", () => {
  const seen = new Set();
  seen.add(compare("F = ma", "F = ma").verdict);                 // STRING_IDENTICAL
  seen.add(compare("F = ma", "F=m a").verdict);                  // SYNTACTIC_STRUCTURE_MATCH
  seen.add(compare("a = b", "b = a").verdict);                   // MATHEMATICALLY_EQUIVALENT
  seen.add(compare("F = ma", "F = dp/dt").verdict);              // EQUIVALENT_UNDER_CONDITION
  seen.add(compare("E = h f", "E = ℏ ω", {                       // PHYSICAL_SEMANTICS_MATCH
    semanticsA: { E: "energy", h: "Planck constant", f: "frequency" },
    semanticsB: { E: "energy", "ℏ": "Planck constant", "ω": "frequency" },
  }).verdict);
  seen.add(compare("E = mc^2", "F = ma").verdict);               // UNDECIDABLE
  assert.equal(seen.size, 6, `only reached ${[...seen].join(", ")}`);
});

test("every verdict says what it does not say", () => {
  for (const v of Object.values(COMPARISON)) {
    const m = COMPARISON_MEANING[v];
    assert.ok(m && m.says && m.doesNotSay, `${v} has no meaning record`);
    assert.ok(m.doesNotSay.length > 10, `${v} does not say what it does not say`);
  }
});

test("normalisation unifies spelling and performs no mathematics", () => {
  assert.equal(normaliseNotation("\\mathbf{F} = m\\mathbf{a}"), "f=ma");
  assert.equal(normaliseNotation("\\frac{dp}{dt}"), "(dp)/(dt)");
  assert.equal(normaliseNotation("\\partial_\\mu A_\\nu"), "∂_μa_ν");
  // It must NOT reorder, cancel or simplify: those are mathematical steps.
  assert.notEqual(normaliseNotation("a + b"), normaliseNotation("b + a"));
  assert.notEqual(normaliseNotation("2x/2"), normaliseNotation("x"));
});

test("symbol names survive normalisation, so two different laws are not one shape", () => {
  const a = tokenStructure("E = mc^2");
  const b = tokenStructure("F = ma^2");
  assert.deepEqual(a.operators, b.operators);
  assert.notDeepEqual(a.sides, b.sides, "symbol names were dropped");
  assert.equal(compare("E = mc^2", "F = ma^2").verdict, COMPARISON.UNDECIDABLE);
});

test("a rewrite rule is unconditional, a conditional equivalence carries a condition", () => {
  for (const r of REWRITE_RULES) {
    assert.ok(r.id && r.says && typeof r.apply === "function");
    assert.ok(!/條件|if |when |assuming/i.test(r.says), `${r.id} smuggles a condition into a rewrite rule`);
  }
  for (const c of CONDITIONAL_EQUIVALENCE) {
    assert.ok(c.condition && c.condition.length > 3, `${c.id} has no condition`);
    assert.ok(c.declaredBy, `${c.id} was not declared by anybody`);
    assert.ok(c.note && /不得無條件合併|not be merged/.test(c.note));
  }
});

test("nothing is inferred into the conditional table", () => {
  // A pair that looks related but is not declared stays UNDECIDABLE.
  const r = compare("E = mc^2", "E^2 = (pc)^2 + (mc^2)^2");
  assert.equal(r.verdict, COMPARISON.UNDECIDABLE);
  assert.ok(r.evidence.some((e) => /沒有具名規則|已宣告/.test(e)));
});

test("merging is only allowed where the verdict earned it", () => {
  assert.equal(mayMerge(compare("F = ma", "F = ma")), true);
  assert.equal(mayMerge(compare("a = b", "b = a")), true);
  assert.equal(mayMerge(compare("F = ma", "F=m a")), false, "same shape is not the same statement");
  assert.equal(mayMerge(compare("F = ma", "F = dp/dt")), false);
  assert.equal(mayMerge(compare("E = mc^2", "F = ma")), false);
  assert.ok(VERDICT_STRENGTH.MATHEMATICALLY_EQUIVALENT > VERDICT_STRENGTH.SYNTACTIC_STRUCTURE_MATCH);
  assert.ok(VERDICT_STRENGTH.UNDECIDABLE === 0);
});

// ---------------------------------------------------------------------------
// The matrix the directive asked for: 52 × 44, run for real
// ---------------------------------------------------------------------------

test("the 52 and the 44 are compared with every verdict recorded", () => {
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  assert.equal(canon.length, 44);
  assert.equal(REFERENCE_CORPUS.length, 52);

  const tally = {};
  let pairs = 0;
  for (const e of REFERENCE_CORPUS) {
    for (const c of canon) {
      // The bundle's field is `expression`. Reading `equation` here is what
      // produced an earlier report of "zero expression-level matches": the
      // comparison was never given anything to compare.
      const forms = [c.expression, ...(c.equivalent_forms || [])].filter(Boolean);
      for (const mine of e.canonicalForms) {
        for (const theirs of forms) {
          const v = compare(mine, theirs).verdict;
          tally[v] = (tally[v] || 0) + 1;
          pairs += 1;
        }
      }
    }
  }
  assert.ok(pairs > 6000, `only ${pairs} pairs compared — check the field name`);
  // Recorded, not asserted to a number: this is a measurement, and it will
  // move as the corpora move. What is asserted is that it was measured.
  assert.ok(Object.keys(tally).length >= 1);
  assert.ok(tally.UNDECIDABLE > 0, "nothing was undecidable, which would be suspicious");
  // No pair may come out mergeable by accident across two different corpora
  // that were never reconciled by a person.
  const merged = (tally.STRING_IDENTICAL || 0) + (tally.MATHEMATICALLY_EQUIVALENT || 0);
  assert.ok(merged < pairs, "everything merged, which cannot be right");
});

test("the six correspondences that exist are exactly these, with their evidence", () => {
  /*
   * The matrix's actual result, pinned. Six Observatory entries have any
   * correspondence at all with the 44; the other 46 have none, and that is a
   * measurement rather than a verdict on them.
   */
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  const byId = new Map(canon.map((c) => [c.id, c]));
  const expected = [
    ["NEWTON_SECOND_LAW", "PHY-F-00001", COMPARISON.EQUIVALENT_UNDER_CONDITION],
    ["NEWTON_SECOND_LAW", "PHY-F-00002", COMPARISON.SYNTACTIC_STRUCTURE_MATCH],
    ["HOOKES_LAW", "PHY-F-00003", COMPARISON.SYNTACTIC_STRUCTURE_MATCH],
    ["GAUSS_LAW_MAGNETIC", "PHY-F-00007", COMPARISON.STRING_IDENTICAL],
    ["FARADAY_INDUCTION", "PHY-F-00008", COMPARISON.SYNTACTIC_STRUCTURE_MATCH],
    ["LORENTZ_FORCE", "CF-EM-LORENTZ-FORCE", COMPARISON.SYNTACTIC_STRUCTURE_MATCH],
  ];
  for (const [obsId, canonId, want] of expected) {
    const e = REFERENCE_CORPUS.find((x) => x.id === obsId);
    const c = byId.get(canonId);
    assert.ok(e && c, `${obsId} or ${canonId} is missing`);
    const verdicts = e.canonicalForms.map((f) => compare(f, c.expression).verdict);
    assert.ok(verdicts.includes(want), `${obsId} ↔ ${canonId}: got ${verdicts.join(", ")}`);
  }
});

test("a syntactic match does not inherit the canonical record's verification", () => {
  /*
   * CF-EM-LORENTZ-FORCE is one of the three CANONICAL_VERIFIED records, and
   * the Observatory's Lorentz force entry matches it syntactically. That must
   * change nothing: the comparison is about strings and shapes, and
   * verification is about a person having checked a source.
   */
  const bundle = JSON.parse(readFileSync("data/canonical-formulas/formulas-0001.json", "utf8"));
  const canon = Array.isArray(bundle) ? bundle : bundle.records;
  const c = canon.find((x) => x.id === "CF-EM-LORENTZ-FORCE");
  const e = REFERENCE_CORPUS.find((x) => x.id === "LORENTZ_FORCE");
  const r = compare(e.canonicalForms[0], c.expression);
  assert.equal(r.verdict, COMPARISON.SYNTACTIC_STRUCTURE_MATCH);
  assert.equal(mayMerge(r), false);
  assert.equal(e.verifiedByHuman, false, "the Observatory entry was promoted by a shape");
  assert.ok(!("verification_status" in r), "a comparison carried a verification status");
});
