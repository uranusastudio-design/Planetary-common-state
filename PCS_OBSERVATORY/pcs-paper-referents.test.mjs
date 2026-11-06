/**
 * PA-05 · Referent resolution.
 *
 * The two prohibitions point opposite ways, so each needs a witness in both
 * directions: the same name that is two things, and two names that are one.
 */
import test from "node:test";
import assert from "node:assert/strict";

import {
  PAPER_REFERENTS_SPEC, IDENTITY_GROUND, GROUNDS, LINK_STATE, PA_STATUS,
  mention, identityEvidence, link, referentRecord, resolveReferents,
} from "./pcs-paper-referents.js";

const m = (surface, spanId, section, page) => mention({ documentId: "d", surface, spanId, section, page });

// ---------------------------------------------------------------------------
// 1 · The same string is not the same thing
// ---------------------------------------------------------------------------

test("T in section 2 and T in section 5 are not merged by being T", () => {
  const temp = m("T", "s:p2:1", "2 Thermodynamics", 2);
  const stress = m("T", "s:p9:4", "5 Stress", 9);
  const l = link(temp, stress, { documentId: "d" });

  assert.equal(l.state, LINK_STATE.UNRESOLVED);
  assert.equal(l.sameSurface, true);
  assert.equal(l.paStatus, PA_STATUS.PA_REFERENT_AMBIGUOUS);
  assert.match(l.line, /nothing says they are the same quantity · kept apart/);

  // Both mentions survive — the relation is what is left open, not the
  // objects.
  assert.equal(l.mentions.length, 2);
  assert.notEqual(l.mentions[0], l.mentions[1]);

  // And a referent cannot be built out of them by asserting it.
  const forced = referentRecord({ documentId: "d", mentions: [temp, stress] });
  assert.equal(forced.kind, "REFERENT_REFUSED");
  assert.equal(forced.reason, "NO_IDENTITY_GROUND");
  assert.match(forced.line, /a shared name is not a ground/);

  // Does not fire: the paper distinguishing them is recorded as that.
  const told = link(temp, stress, { documentId: "d", distinguishedBy: "s:p9:3 · 'here T denotes the stress tensor'" });
  assert.equal(told.state, LINK_STATE.DISTINCT);
  assert.equal(told.paStatus, null);
});

// ---------------------------------------------------------------------------
// 2 · A different string is not a different thing
// ---------------------------------------------------------------------------

test("u(x, t) and 'the velocity field' are one object when the paper says so", () => {
  const defined = m("u(x, t)", "s:p3:1", "2 Method", 3);
  const referred = m("the velocity field", "s:p3:2", "2 Method", 3);
  const ev = identityEvidence({
    ground: IDENTITY_GROUND.EXPLICIT_DEFINITION,
    spanId: "s:p3:1", text: "We define u(x, t) as the velocity field.",
  });
  assert.equal(ev.sufficient, true);

  const l = link(defined, referred, { documentId: "d", evidence: ev });
  assert.equal(l.state, LINK_STATE.MERGED);
  assert.equal(l.paStatus, null);
  assert.match(l.line, /one object under two mentions/);

  const r = referentRecord({ documentId: "d", mentions: [defined, referred], grounds: [ev] });
  assert.equal(r.kind, "REFERENT_RECORD");
  assert.equal(r.writtenSeveralWays, true);
  assert.deepEqual([...r.surfaces], ["u(x, t)", "the velocity field"]);
  assert.equal(r.grounds.length, 1);
  assert.equal(r.labelIsNotIdentity, true);

  // Does not fire: two different names with nothing joining them stay apart.
  const unrelated = link(defined, m("ρ", "s:p8:2", "4 Results", 8), { documentId: "d" });
  assert.equal(unrelated.state, LINK_STATE.UNRESOLVED);
  assert.equal(unrelated.sameSurface, false);
  assert.match(unrelated.line, /both kept, relation open/);
});

test("all four grounds are usable, and nothing else is", () => {
  for (const g of GROUNDS) {
    assert.equal(identityEvidence({ ground: g, spanId: "s:1" }).sufficient, true, `${g} is a ground`);
  }
  assert.equal(GROUNDS.length, 4);

  // A ground with nothing to point at is not a ground.
  assert.equal(identityEvidence({ ground: IDENTITY_GROUND.EXPLICIT_DEFINITION }).sufficient, false);
  // And a name is not on the list at all.
  assert.equal(identityEvidence({ ground: "SAME_SURFACE", spanId: "s:1" }).sufficient, false);
  assert.match(identityEvidence({ ground: "SAME_SURFACE", spanId: "s:1" }).line, /a name is not a ground/);
});

// ---------------------------------------------------------------------------
// 3 · Leaving a relation open is the right answer, not a failure
// ---------------------------------------------------------------------------

test("unresolved pairs do not block the stage, and groundless merges do", () => {
  const a = m("T", "s:1");
  const b = m("T", "s:2");
  const c = m("u", "s:3");
  const d = m("the velocity", "s:4");
  const ev = identityEvidence({ ground: IDENTITY_GROUND.ANAPHORIC_REFERENCE, spanId: "s:4" });

  const ok = resolveReferents({
    documentId: "d",
    referents: [referentRecord({ documentId: "d", mentions: [c, d], grounds: [ev] })],
    links: [link(a, b, { documentId: "d" }), link(c, d, { documentId: "d", evidence: ev })],
  });
  assert.equal(ok.counts.unresolved, 1);
  assert.equal(ok.counts.merged, 1);
  assert.equal(ok.closureMet, true, "an open relation is the correct outcome");
  assert.equal(ok.unresolvedIsNotFailure, true);
  assert.match(ok.closureReason, /1 relation\(s\) left open/);

  // Fires: a merge that claims a ground it does not have.
  const bad = resolveReferents({
    documentId: "d",
    links: [freeze_merge(a, b)],
  });
  assert.equal(bad.closureMet, false);
  assert.match(bad.closureReason, /have no ground/);

  function freeze_merge(x, y) {
    // A link hand-built to look merged without evidence — the shape a future
    // caller might produce by accident.
    return Object.freeze({
      kind: "REFERENT_LINK", id: "forced", mentions: Object.freeze([x.id, y.id]),
      state: LINK_STATE.MERGED, evidence: null, distinguishedBy: null, paStatus: null, line: "forced",
    });
  }
});

test("an unresolved relation is PCS not knowing, never the paper contradicting itself", () => {
  const l = link(m("T", "s:1"), m("T", "s:2"), { documentId: "d" });
  assert.equal(l.paStatus, PA_STATUS.PA_REFERENT_AMBIGUOUS);
  // The five source attributions are a different namespace and none of them
  // appears here.
  assert.ok(!String(l.paStatus).startsWith("SOURCE_"));
  assert.ok(PAPER_REFERENTS_SPEC.does_not_imply.includes("an unresolved pair is a contradiction in the source"));
});

// ---------------------------------------------------------------------------
// 4 · What resolving an identity does not settle
// ---------------------------------------------------------------------------

test("a referent is not thereby defined, admitted or drawable", () => {
  const a = m("u", "s:1");
  const b = m("the velocity field", "s:2");
  const r = referentRecord({
    documentId: "d", mentions: [a, b],
    grounds: [identityEvidence({ ground: IDENTITY_GROUND.SYMBOL_CORRESPONDENCE, spanId: "s:2" })],
  });
  assert.equal(r.defined, false);
  assert.equal(r.admitted, false);
  assert.equal(r.drawable, false);
  assert.equal(PAPER_REFERENTS_SPEC.frozen_on, null);

  // A single mention needs no ground — there is nothing to join.
  const alone = referentRecord({ documentId: "d", mentions: [a] });
  assert.equal(alone.kind, "REFERENT_RECORD");
  assert.equal(alone.writtenSeveralWays, false);
});

test("a mention with no span cannot be evidence of anything", () => {
  const floating = mention({ documentId: "d", surface: "T" });
  assert.equal(floating.anchored, false);
  assert.equal(floating.spanId, null);
  // Its kind hint is kept and does nothing.
  const hinted = mention({ documentId: "d", surface: "T", spanId: "s:1", kindHint: "SCALAR" });
  assert.equal(hinted.kindHint, "SCALAR");
  assert.equal(hinted.anchored, true);
});

// ---------------------------------------------------------------------------
// W05 · a ground read inside one scope does not reach into another
// ---------------------------------------------------------------------------

test("two sections each write T, and a local ground cannot join them", () => {
  const temperature = mention({ documentId: "d", spanId: "s:p2:1", surface: "T", section: "2. Thermodynamics", page: 2 });
  const tensor = mention({ documentId: "d", spanId: "s:p9:4", surface: "T", section: "5. Elasticity", page: 9 });
  const sameSection = mention({ documentId: "d", spanId: "s:p2:7", surface: "T", section: "2. Thermodynamics", page: 2 });

  // Fires: a DECLARED_SCOPE ground is local by construction, and these two
  // mentions are not in the same scope. Identical spelling does not carry it.
  const across = link(temperature, tensor, {
    documentId: "d",
    evidence: identityEvidence({ ground: IDENTITY_GROUND.DECLARED_SCOPE, spanId: "s:p2:0", text: "In this section T denotes the temperature." }),
  });
  assert.equal(across.state, LINK_STATE.UNRESOLVED);
  assert.equal(across.paStatus, PA_STATUS.PA_REFERENT_AMBIGUOUS);
  assert.equal(across.sameSurface, true);
  assert.deepEqual(across.crossScope, { from: "2. Thermodynamics", to: "5. Elasticity", ground: IDENTITY_GROUND.DECLARED_SCOPE });
  assert.match(across.line, /a local ground does not reach across/);

  // Fires too: anaphora is just as local. "the quantity defined above" means
  // above in this section.
  const anaphor = link(temperature, tensor, {
    documentId: "d",
    evidence: identityEvidence({ ground: IDENTITY_GROUND.ANAPHORIC_REFERENCE, spanId: "s:p2:3", text: "the quantity defined above" }),
  });
  assert.equal(anaphor.state, LINK_STATE.UNRESOLVED);

  // Does not fire: the same local ground, inside one scope, still merges.
  const within = link(temperature, sameSection, {
    documentId: "d",
    evidence: identityEvidence({ ground: IDENTITY_GROUND.DECLARED_SCOPE, spanId: "s:p2:0" }),
  });
  assert.equal(within.state, LINK_STATE.MERGED);
  assert.equal(within.crossScope, null);

  // Does not fire: a ground that the paper states across the boundary — an
  // explicit definition — may join two scopes, and the crossing is recorded.
  const stated = link(temperature, tensor, {
    documentId: "d",
    evidence: identityEvidence({ ground: IDENTITY_GROUND.EXPLICIT_DEFINITION, spanId: "s:p9:0", text: "T is the temperature of Section 2 throughout." }),
  });
  assert.equal(stated.state, LINK_STATE.MERGED);
  assert.equal(stated.crossScope.from, "2. Thermodynamics");
  assert.equal(stated.crossScope.ground, IDENTITY_GROUND.EXPLICIT_DEFINITION);
});
