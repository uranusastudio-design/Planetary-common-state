/**
 * Semantic gate (Phase 3A, shadow). Rules, witnesses, ablations, mutations.
 *
 * Every expected value below is a literal written from the rule it tests, not
 * read back from the gate. Ablation follows primitive-test-rules.md §1 in its
 * code-level sense: the SAME specimen is run with one rule switched off, and
 * the decision must change — otherwise the rule was not what decided it.
 */

import test from "node:test";
import assert from "node:assert/strict";

import { analyseSemantics } from "./semantic-core/pcs-semantic-gate.js";
import { REGISTRY, PRIMITIVES } from "./semantic-core/pcs-semantic-registry.js";
import { makeClaim, ORIGIN, CLAIM_KIND, IDENTITY_PARAMETER_ORIGINS, IDENTITY_STATUS, REPRESENTATION_STATUS, BUILDABILITY } from "./semantic-core/pcs-semantic-schema.js";
import { CORPUS } from "./semantic-core/corpus-check.mjs";
import { primitive, PRIMITIVE_STATUS } from "./pcs-primitive-registry.js";

const only = (text, opts) => { const r = analyseSemantics(text, opts); return r.decisions; };
const one = (text, pick = () => true, opts) => only(text, opts).find(pick);
const bySymbol = (s) => (d) => d.symbol === s;
const byTerm = (t) => (d) => d.terms.includes(t);

// ── schema ──────────────────────────────────────────────────────────────────

test("a claim cannot be stored looking stronger than it is", () => {
  assert.throws(() => makeClaim({ id: "x", kind: CLAIM_KIND.TYPE, origin: ORIGIN.STATED }), /span/);
  assert.throws(() => makeClaim({ id: "x", kind: CLAIM_KIND.PARAMETER, origin: ORIGIN.DERIVED, method: "M" }), /inputs/);
  assert.throws(() => makeClaim({ id: "x", kind: CLAIM_KIND.TYPE, origin: ORIGIN.MODEL_INFERENCE }), /method/);
  assert.throws(() => makeClaim({ id: "x", kind: CLAIM_KIND.TYPE, origin: ORIGIN.PCS_ASSUMPTION }), /method/);
  assert.throws(() => makeClaim({ id: "x", kind: "WORD", origin: ORIGIN.STATED, span: {} }), /kind/);
  // Positive counterpart: the same claim with what it lacked is accepted.
  assert.equal(makeClaim({ id: "x", kind: CLAIM_KIND.TYPE, origin: ORIGIN.STATED, span: { start: 0, end: 1, text: "c" } }).origin, ORIGIN.STATED);
});

test("only STATED and DERIVED values can satisfy a parameter an identity needs (D6)", () => {
  assert.deepEqual([...IDENTITY_PARAMETER_ORIGINS].sort(), ["DERIVED", "STATED"]);
});

test("Phase 3A produces no model inference at all (D10)", () => {
  for (const c of CORPUS.cases) {
    assert.ok(!analyseSemantics(c.text).claims.some((cl) => cl.origin === ORIGIN.MODEL_INFERENCE), c.id);
  }
});

// ── registry authority (D5) ───────────────────────────────────────────────────

test("the registry is frozen specification that a runtime cannot extend", () => {
  assert.ok(Object.isFrozen(REGISTRY) && Object.isFrozen(REGISTRY.geometric) && Object.isFrozen(REGISTRY.non_geometric[0]));
  assert.throws(() => { REGISTRY.non_geometric.push({ id: "X" }); }, TypeError);
  assert.equal(REGISTRY.authority, "PCS_SPECIFICATION");
  // Every Phase 3A entry was proposed by a model and awaits review.
  for (const e of [...REGISTRY.geometric, ...REGISTRY.non_geometric, REGISTRY.sphere_k, REGISTRY.manifold, ...REGISTRY.rules]) {
    assert.equal(e.review_status, "PROPOSED", e.id);
  }
});

test("every sense and rule names only frozen primitives and registered rules", () => {
  const ruleIds = new Set(REGISTRY.rules.map((r) => r.id));
  for (const s of [...REGISTRY.non_geometric, REGISTRY.sphere_k, REGISTRY.manifold]) for (const r of s.rules || []) assert.ok(ruleIds.has(r), `${s.id} → ${r}`);
  for (const [key, p] of Object.entries(PRIMITIVES)) assert.equal(primitive(p.id)?.status, PRIMITIVE_STATUS.FROZEN, key);
});

// ── the Phase 3A A/B witnesses ────────────────────────────────────────────────

test("A/B 1: a right circular cone binds with source-backed parameters; the nilpotent cone does not", () => {
  const a = one("A right circular cone has radius 3 cm and height 4 cm.");
  assert.equal(a.semantic.sense, "GEOM.CONE");
  assert.equal(a.identity.status, "DIRECT_BIND");
  assert.equal(a.identity.primitive, "3D.PRIMITIVE.CONE");
  assert.deepEqual(a.buildability.parameters_used.map((p) => [p.name, p.value, p.unit_text, p.origin]).sort(),
    [["height", 4, "cm", "STATED"], ["radius", 3, "cm", "STATED"]]);

  const b = one("The nilpotent cone has r = 3 and h = 4.");
  assert.deepEqual(b.terms, ["nilpotent cone"]);
  assert.equal(b.semantic.sense, "ALG.NILPOTENT_CONE");
  assert.equal(b.identity.status, "NOT_BOUND");
  assert.equal(b.identity.primitive, null);
  assert.equal(b.buildability.status, "NOT_EVALUATED", "a non-geometric object is never asked for a radius");
  assert.ok(b.parameters.every((p) => p.origin !== "STATED"), "r = 3 is a symbol, and r means radius only by convention");
});

test("A/B 2: 1 m and 1 km are two facts on two objects", () => {
  const [m, km] = only("A sphere of radius 1 m. A sphere of radius 1 km.");
  assert.notEqual(m.referent_id, km.referent_id);
  assert.deepEqual([m.parameters[0].value, m.parameters[0].unit_text], [1, "m"]);
  assert.deepEqual([km.parameters[0].value, km.parameters[0].unit_text], [1, "km"]);
  for (const [text, unit, norm] of [["A sphere of radius 1 AU.", "AU", "au"], ["A sphere of radius 1 pc.", "pc", "pc"]]) {
    const p = one(text).parameters[0];
    assert.deepEqual([p.value, p.unit_text, p.unit], [1, unit, norm], text);
  }
});

test("A/B 3: a resolved referent is not reinterpreted by a later bare 'cone'; a stated geometric cone is", () => {
  const a = only("Let C be the nilpotent cone. The cone C has radius 2.");
  assert.equal(a.length, 1, "the second mention is the same object, by its symbol");
  assert.equal(a[0].mentions.length, 2);
  assert.equal(a[0].semantic.sense, "ALG.NILPOTENT_CONE");
  assert.equal(a[0].semantic.basis, "SOURCE_DEFINITION");
  assert.equal(a[0].identity.status, "NOT_BOUND");

  const b = one("A geometric cone C has radius 2.", bySymbol("C"));
  assert.equal(b.semantic.sense, "GEOM.CONE");
  assert.equal(b.identity.status, "DIRECT_BIND");
  assert.deepEqual(b.buildability.reasons, ["MISSING_PARAMETER"], "no height was stated");
});

// ── scope and polarity (D4), §7 of the brief ─────────────────────────────────

test("the five §7 sentences behave differently, and each keeps what the source says", () => {
  const asserted = one("A cone K has radius 2 m.", bySymbol("K"));
  const supposed = one("Suppose K is a cone with radius 2 m.", bySymbol("K"));
  const negated = one("K is not a cone.", bySymbol("K"));
  const nilpotent = one("The nilpotent cone K has radius 2.", bySymbol("K"));
  const carried = one("Let C be the nilpotent cone. The cone C has radius 2.", bySymbol("C"));

  // Corrected D1 (3A.1): an ordinary cone with a stated radius is identity-eligible; no height, so not buildable.
  assert.deepEqual([asserted.scope, asserted.semantic.status, asserted.identity.status, asserted.buildability.reasons],
    ["ASSERTED", "KNOWN", "DIRECT_BIND", ["MISSING_PARAMETER"]]);
  assert.equal(supposed.scope, "SUPPOSITION");
  assert.ok(supposed.identity.reasons.includes("SCOPE_NOT_ASSERTED"));
  assert.deepEqual([negated.semantic.status, negated.identity.reasons], ["UNKNOWN", ["SCOPE_NOT_ASSERTED"]]);
  assert.equal(negated.mentions[0].polarity, "NEGATED");
  assert.deepEqual([nilpotent.semantic.sense, nilpotent.identity.reasons], ["ALG.NILPOTENT_CONE", ["SEMANTIC_TYPE_MISMATCH"]]);
  assert.deepEqual([carried.semantic.sense, carried.semantic.basis], ["ALG.NILPOTENT_CONE", "SOURCE_DEFINITION"]);
  // Nothing was discarded: the radius of the supposed cone is still recorded, as a supposition.
  assert.deepEqual(supposed.parameters.map((p) => [p.name, p.value, p.unit_text, p.scope]), [["radius", 2, "m", "SUPPOSITION"]]);
  for (const d of [supposed, negated, nilpotent, carried]) assert.equal(d.identity.status, "NOT_BOUND");
});

test("single-defect scope pair: the same geometric cone binds asserted, not supposed, not negated", () => {
  const cone = "K is a right circular cone with radius 2 m and height 3 m.";
  assert.equal(one(cone, bySymbol("K")).identity.status, "DIRECT_BIND");
  assert.deepEqual(one(`Suppose ${cone}`, bySymbol("K")).identity.reasons, ["SCOPE_NOT_ASSERTED"]);
  assert.deepEqual(one(cone.replace("is a", "is not a"), bySymbol("K")).identity.reasons, ["SCOPE_NOT_ASSERTED"]);
});

// ── D8: orientation ─────────────────────────────────────────────────────────

test("a +x cone is a geometric cone, buildable, and needs a rotation — the +z of 05 Cone is not evidence", () => {
  const d = one("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0).");
  assert.equal(d.semantic.sense, "GEOM.CONE");
  assert.equal(d.identity.status, "DIRECT_BIND");
  assert.equal(d.buildability.status, "BUILDABLE");
  assert.equal(d.placement.status, "ROTATION_REQUIRED");
  assert.deepEqual(d.placement.source_axis, [1, 0, 0]);
  assert.deepEqual(d.placement.canonical_axis, [0, 0, 1]);
  // Counterpart along +z: placed as is.
  assert.equal(one("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 2).").placement.status, "PLACED");
  // A real conflict still triggers: apex 5 away, height 2.
  assert.deepEqual(one("A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 5).").buildability.reasons, ["CONFLICTING_PARAMETERS"]);
});

// ── ablation: each rule, one specimen, switched off ─────────────────────────

const ABLATIONS = [
  { rule: "FULL_PHRASE_SENSE", text: "The nilpotent cone with base centered at (0, 0, 0) and apex at (0, 0, 2) has radius 1 and height 2.",
    on: (d) => d.identity.status === "NOT_BOUND", off: (d) => d.identity.status === "DIRECT_BIND" },
  { rule: "GEOMETRIC_CONTEXT", text: "The sphere has property P.",
    on: (d) => d.identity.reasons.includes("INSUFFICIENT_EVIDENCE"), off: (d) => d.identity.status === "DIRECT_BIND" },
  { rule: "COMPATIBLE_PARAMETER", text: "A sphere of radius 1 m.",
    on: (d) => d.identity.status === "DIRECT_BIND", off: (d) => d.identity.reasons.includes("INSUFFICIENT_EVIDENCE") },
  { rule: "REFERENT_OVERRIDE", text: "Let C be the nilpotent cone. The cone C with base centered at (0, 0, 0) and apex at (0, 0, 2) has radius 1 and height 2.",
    pick: bySymbol("C"), on: (d) => d.semantic.sense === "ALG.NILPOTENT_CONE", off: (d) => d.identity.status === "DIRECT_BIND" },
  { rule: "SCOPE", text: "Suppose K is a right circular cone with radius 2 m and height 3 m.", pick: bySymbol("K"),
    on: (d) => d.identity.reasons.includes("SCOPE_NOT_ASSERTED"), off: (d) => d.identity.status === "DIRECT_BIND" },
  { rule: "SCOPE", text: "K is not a right circular cone with radius 2 m and height 3 m.", pick: bySymbol("K"),
    on: (d) => d.identity.status === "NOT_BOUND", off: (d) => d.identity.status === "DIRECT_BIND" },
  { rule: "DIMENSION", text: "The manifold is homeomorphic to the three-sphere S^3.", pick: byTerm("three-sphere"),
    on: (d) => d.identity.reasons.includes("DIMENSION_MISMATCH") && d.representation.status === "NOT_BOUND",
    off: (d) => !d.identity.reasons.includes("DIMENSION_MISMATCH") && d.representation.status === "REPRESENTATION_BIND" },
  { rule: "RULE_CONTRADICTION", text: "Let M be a compact manifold with nontrivial fundamental group; M is not simply connected.", pick: bySymbol("M"),
    on: (d) => d.representation.reasons.includes("REPRESENTATION_CONTRADICTS_SOURCE"),
    off: (d) => !d.representation.reasons.includes("REPRESENTATION_CONTRADICTS_SOURCE") },
  { rule: "UNIT_IN_COMPARISON", text: "A right circular cylinder with radius 1 m and height 2 cm.",
    on: (d) => d.buildability.reasons.includes("UNIT_INCONSISTENT"), off: (d) => d.buildability.status === "BUILDABLE" },
  { rule: "ORIENTATION_SEPARATION", text: "A cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (2, 0, 0).",
    on: (d) => d.buildability.status === "BUILDABLE", off: (d) => d.buildability.reasons.includes("CONFLICTING_PARAMETERS") },
  { rule: "PARAMETER_ATTACHMENT", text: "A right circular cone appears in the figure, and radius 3 and height 4 are listed in the table.",
    on: (d) => d.buildability.reasons.includes("MISSING_PARAMETER"), off: (d) => d.buildability.status === "BUILDABLE" },
];

for (const a of ABLATIONS) {
  test(`ablation ${a.rule}: the same specimen decides differently with the rule switched off`, () => {
    // ORIENTATION_SEPARATION is ablated by turning the old behaviour ON, so its name is used as the switch.
    const on = one(a.text, a.pick ?? (() => true));
    const off = one(a.text, a.pick ?? (() => true), { ablate: [a.rule] });
    assert.ok(a.on(on), `${a.rule} on: ${JSON.stringify([on.semantic, on.identity.reasons, on.representation.reasons, on.buildability.reasons])}`);
    assert.ok(a.off(off), `${a.rule} off: ${JSON.stringify([off.semantic, off.identity.reasons, off.representation.reasons, off.buildability.reasons])}`);
  });
}

test("ablation MENTION_IS_OBJECT: value-based merging would collapse 1 m and 1 km into one object", () => {
  assert.equal(only("A sphere of radius 1 m. A sphere of radius 1 km.").length, 2);
  assert.equal(only("A sphere of radius 1 m. A sphere of radius 1 km.", { ablate: ["MENTION_IS_OBJECT"] }).length, 1,
    "the old dedup ignored units; separation is what keeps them apart");
});

// ── the safety does not come from the non-geometric entries ─────────────────

test("with every non-geometric sense removed from the registry, nothing specialised binds; it becomes UNKNOWN", () => {
  const bare = { ...REGISTRY, non_geometric: [] };
  const cases = ["The nilpotent cone has dimension 2 and r = 3 and h = 4.", "Consider the light cone at the event, with h = 1 and radius 2.",
    "The Hilbert cube has side 1.", "A cylinder set in the path space with r = 2 and h = 3.", "The Riemann sphere of radius 1 centered at (0, 0, 0).",
    "The celestial sphere of radius 1.", "The cube of x equals 8, where x has side 2."];
  for (const text of cases) {
    const d = one(text, (x) => x.terms.some((t) => t !== "cube" && t !== "sphere"), { registry: bare }) ?? one(text, () => true, { registry: bare });
    assert.equal(d.identity.status, "NOT_BOUND", text);
    assert.equal(d.semantic.status, "UNKNOWN", text);
    assert.notEqual(d.representation.status, "REPRESENTATION_BIND", `${text}: a representation needs a registered rule (D3)`);
  }
});

test("UNKNOWN stays UNKNOWN even with every other kind of support present", () => {
  const d = one("A Lorentz cone of radius 1 and height 2 with base centered at (0, 0, 0) and apex at (0, 0, 2) in R^3.");
  assert.equal(d.semantic.status, "UNKNOWN");
  assert.deepEqual(d.identity.reasons, ["UNKNOWN"]);
  assert.equal(d.identity.primitive, null);
  assert.equal(d.buildability.status, "NOT_EVALUATED");
});

test("D7: 'unit sphere' needs an ambient space; the same phrase with ℝ³ stated binds", () => {
  assert.deepEqual(one("The unit sphere is used for comparison.").identity.reasons, ["INSUFFICIENT_EVIDENCE"]);
  const d = one("The unit sphere in R^3 is used for comparison.");
  assert.equal(d.identity.status, "DIRECT_BIND");
  assert.deepEqual(d.buildability.parameters_used.map((p) => [p.name, p.value, p.origin, p.method]), [["radius", 1, "DERIVED", "UNIT_MODIFIER"]]);
});

// ── invariants over the whole corpus ──────────────────────────────────────────

test("identity and representation never share a status and are never both bound", () => {
  for (const c of CORPUS.cases) {
    for (const d of analyseSemantics(c.text).decisions) {
      assert.ok(Object.values(IDENTITY_STATUS).includes(d.identity.status), c.id);
      assert.ok(Object.values(REPRESENTATION_STATUS).includes(d.representation.status), c.id);
      assert.ok(!(d.identity.status === "DIRECT_BIND" && d.representation.status === "REPRESENTATION_BIND"), c.id);
      if (d.identity.status === "DIRECT_BIND") assert.equal(d.representation.status, "NOT_EVALUATED", c.id);
    }
  }
});

test("buildability is never evaluated before something was admitted", () => {
  for (const c of CORPUS.cases) {
    for (const d of analyseSemantics(c.text).decisions) {
      const admitted = d.identity.status === "DIRECT_BIND" || d.representation.status === "REPRESENTATION_BIND";
      if (!admitted) assert.equal(d.buildability.status, BUILDABILITY.NOT_EVALUATED, `${c.id} ${d.terms}`);
      if (d.buildability.status !== BUILDABILITY.BUILDABLE) assert.equal(d.placement.status, "NOT_EVALUATED", `${c.id} ${d.terms}`);
    }
  }
});

test("a DIRECT_BIND always rests on STATED or DERIVED parameters, never on an assumption", () => {
  for (const c of CORPUS.cases) {
    for (const d of analyseSemantics(c.text).decisions) {
      if (d.identity.status !== "DIRECT_BIND") continue;
      for (const p of d.buildability.parameters_used) assert.ok(["STATED", "DERIVED"].includes(p.origin), `${c.id} ${p.name} ${p.origin}`);
    }
  }
});

test("the gate is deterministic", () => {
  for (const c of CORPUS.cases.slice(0, 20)) assert.deepEqual(analyseSemantics(c.text), analyseSemantics(c.text), c.id);
});

// ── Phase 3A.1: corrected D1 ─────────────────────────────────────────────────

test("3A.1 core witnesses A–F", () => {
  const a = one("A sphere of radius 1 m.");
  assert.deepEqual([a.semantic.sense, a.identity.status], ["GEOM.SPHERE", "DIRECT_BIND"], "A");
  assert.deepEqual(a.parameters.map((p) => [p.name, p.value, p.unit_text, p.origin]), [["radius", 1, "m", "STATED"]], "A keeps 1 m");

  const pair = only("A sphere of radius 1 m. A sphere of radius 1 km.");
  const b = one("A sphere of radius 1 km.");
  assert.equal(pair.length, 2, "B is a separate referent by default");
  assert.deepEqual([b.semantic.sense, b.identity.status, b.parameters[0].unit_text], ["GEOM.SPHERE", "DIRECT_BIND", "km"], "B");

  const c = one("The nilpotent cone has r = 3 and h = 4.");
  assert.deepEqual([c.semantic.sense, c.identity.status, c.identity.primitive], ["ALG.NILPOTENT_CONE", "NOT_BOUND", null], "C");

  const d = only("Let C be the nilpotent cone. The cone C has radius 2.");
  assert.deepEqual([d.length, d[0].semantic.sense, d[0].identity.status], [1, "ALG.NILPOTENT_CONE", "NOT_BOUND"], "D");

  const e = one("A right circular cone has radius 3 cm and height 4 cm.");
  assert.deepEqual([e.semantic.sense, e.identity.status, e.buildability.status], ["GEOM.CONE", "DIRECT_BIND", "BUILDABLE"], "E");

  const f = one("The manifold is homeomorphic to the three-sphere S^3.", byTerm("three-sphere"));
  assert.equal(f.identity.status, "NOT_BOUND", "F");
  assert.notEqual(f.identity.primitive, "3D.PRIMITIVE.SPHERE", "F: never 01 Sphere");
  assert.ok(f.identity.reasons.includes("DIMENSION_MISMATCH"));
});

test("3A.1 precedence: resolved referent > specialised semantics > ordinary shape + parameter > bare term", () => {
  // Each line differs from the next in one piece of evidence.
  assert.equal(one("The sphere has property P.").identity.reasons[0], "INSUFFICIENT_EVIDENCE", "bare term");
  assert.equal(one("A sphere of radius 2.").identity.status, "DIRECT_BIND", "ordinary + parameter");
  assert.equal(one("The celestial sphere of radius 2.").identity.status, "NOT_BOUND", "specialised beats ordinary");
  assert.equal(one("Let S be the celestial sphere. The sphere S has radius 2.", bySymbol("S")).semantic.sense, "ASTRO.CELESTIAL_SPHERE", "resolved referent beats ordinary");
});

test("3A.1: what does not count as a stated parameter relation", () => {
  assert.deepEqual(one("A sphere with r = 2.").identity.reasons, ["INSUFFICIENT_EVIDENCE"], "a symbol read by convention");
  assert.deepEqual(one("A sphere with radius r = 2.").identity.status, "DIRECT_BIND", "counterpart: the named parameter");
  assert.deepEqual(one("The unit sphere is used for comparison.").identity.reasons, ["INSUFFICIENT_EVIDENCE"], "'unit' (D7)");
  assert.equal(one("A sphere of radius 2 and diameter 5 cannot both be true.").identity.status, "NOT_BOUND", "negated parameters");
  // Units are not the evidence: the same sentence without a unit binds the same way.
  assert.equal(one("A sphere of radius 1.").identity.status, one("A sphere of radius 1 m.").identity.status);
});

// Phase 3A.1 read "is not a valid solid" as a D4 denial of the geometric reading. HUMAN_DECISION_3A2_IDENTITY_BUILDABILITY_SPLIT
// replaced that: validity is a buildability fact. The 3A.1 assertion (identity NOT_BOUND, SCOPE_NOT_ASSERTED) is superseded.
test("3A.2 (supersedes the 3A.1 D4-denial test): a validity denial keeps identity and refuses buildability", () => {
  const denied = one("A cylinder of radius 1 and height 2 is not a valid solid.");
  assert.equal(denied.identity.status, "DIRECT_BIND");
  assert.deepEqual([denied.buildability.status, denied.buildability.reasons], ["NOT_BUILDABLE", ["VALIDITY_DENIED_BY_SOURCE"]]);
  // Counterpart: a predicate with no identity or validity target has no effect.
  assert.equal(one("A cylinder of radius 1 and height 2 is not a good example.").buildability.status, "BUILDABLE");
});

test("the D1 corrections are exactly the recorded ones, each with its old and new expectation", () => {
  assert.deepEqual(CORPUS.d1_corrections.map((c) => c.case), ["SC-16", "SC-17", "SC-18", "SC-26", "SC-44", "W-C1", "W-S1"]);
  for (const { case: id } of CORPUS.d1_corrections) {
    const c = CORPUS.cases.find((x) => x.id === id);
    const h = c.history.at(-1);
    assert.equal(h.decision, "HUMAN_DECISION_D1_CORRECTION");
    assert.ok(h.old_expectation && h.new_expectation && h.reason);
    assert.deepEqual(h.new_expectation, c.expect, `${id}: the current expectation is the recorded new one`);
    assert.notDeepEqual(h.old_expectation, h.new_expectation);
  }
  // No other case carries a history entry — except the Phase 3A.2 corrections, which are listed on their own.
  assert.deepEqual(CORPUS.cases.filter((c) => c.history).map((c) => c.id).sort(),
    [...CORPUS.d1_corrections.map((c) => c.case), ...CORPUS.phase_3a2_corrections.map((c) => c.case), ...CORPUS.phase_3b_corrections.map((c) => c.case), ...CORPUS.phase_3b_final_corrections.map((c) => c.case)].sort());
});

test("3A.2: SC-40 is the only 3A.2 correction, and its history keeps the 3A.1 expectation", () => {
  assert.deepEqual(CORPUS.phase_3a2_corrections, [{ case: "SC-40", decision: "HUMAN_DECISION_3A2_IDENTITY_BUILDABILITY_SPLIT" }]);
  const c = CORPUS.cases.find((x) => x.id === "SC-40");
  const h = c.history.at(-1);
  assert.equal(h.decision, "HUMAN_DECISION_3A2_IDENTITY_BUILDABILITY_SPLIT");
  assert.equal(h.old_expectation.no_direct_bind, true, "the 3A.1 expectation (identity refused) is kept, not rewritten");
  assert.match(h.previous_interpretation, /D4/);
  assert.deepEqual(h.new_expectation, c.expect);
});

test("3B: SC-42 is the only 3B correction, recorded under decision E with its old expectation kept", () => {
  assert.deepEqual(CORPUS.phase_3b_corrections, [{ case: "SC-42", decision: "HUMAN_DECISION_3B_E_SPHERE_SURFACE_VS_SOLID" }]);
  const h = CORPUS.cases.find((x) => x.id === "SC-42").history.at(-1);
  assert.equal(h.old_expectation.referents[0].sense, "GEOM.SPHERE");
  assert.equal(h.new_expectation.referents[0].sense, "GEOM.BALL");
});

test("3B final: SURFACE ≠ SOLID corrections are exactly the recorded ones, each with a -SURFACE companion", () => {
  const ids = CORPUS.phase_3b_final_corrections.map((c) => c.case);
  assert.deepEqual(ids, ["W-C2", "W-UN1", "W-REF-02", "W-REF-03", "W-3A2-SYM-04", "W-3A2-SYM-07", "W-3A2-SYM-08"]);
  for (const id of ids) {
    const c = CORPUS.cases.find((x) => x.id === id), h = c.history.at(-1);
    assert.equal(h.decision, "HUMAN_DECISION_3B_FINAL_SURFACE_NE_SOLID");
    assert.deepEqual(h.new_expectation, c.expect);
    const companion = CORPUS.cases.find((x) => x.id === `${id}-SURFACE`);
    assert.ok(companion && companion.text.includes("round sphere"), `${id} lost the rule it tested`);
  }
});

test("3B final: ablation SURFACE_SOLID restores the pre-fix reading — the guard is the rule", () => {
  const on = one("A solid sphere of radius 1."), off = one("A solid sphere of radius 1.", () => true, { ablate: ["SURFACE_SOLID"] });
  assert.deepEqual([on.semantic.sense, on.identity.status, on.dimension.carrier], ["GEOM.BALL", "NOT_BOUND", "SOLID"]);
  assert.deepEqual([off.semantic.sense, off.identity.status], ["GEOM.SPHERE", "DIRECT_BIND"]);
});
