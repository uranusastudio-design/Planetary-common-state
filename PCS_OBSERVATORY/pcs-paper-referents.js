/**
 * PA-05 · Referent resolution.
 *
 * Built from `PAPER_ANALYSIS_SPEC_v0.2_2026-10-12.md` and nothing else.
 *
 * Two prohibitions, pointing opposite ways, and the stage is the space
 * between them:
 *
 *     IDENTICAL STRING ≠ IDENTICAL REFERENT
 *     DIFFERENT STRING ≠ DIFFERENT REFERENT
 *
 * A paper writes T for temperature in section 2 and for a stress tensor in
 * section 5. The same paper defines u(x, t) and then says "the velocity
 * field", meaning the one thing. Neither the matching nor the mismatching of
 * names settles anything, so nothing here merges or splits on a name.
 *
 * What does settle it, per the spec: 明確定義、指代、作用域或符號對應 — a
 * definition, an explicit reference back, a scope, or a stated symbol
 * correspondence. Each merge records which of those it stood on, and a merge
 * with none is not available.
 *
 * And the rule for when the evidence runs out:
 *
 *     若證據不足,保留兩個候選 referent 及未解決關係,不得強制合併
 *
 * So the unresolved state is a first-class record with its own id, not a
 * silence and not a guess. `PA_REFERENT_AMBIGUOUS` is PCS saying it does not
 * know — never the paper being unclear.
 */

import { PA_STATUS } from "./pcs-paper-ingestion.js";

export { PA_STATUS };

export const PAPER_REFERENTS_SPEC = Object.freeze({
  id: "PAPER_ANALYSIS",
  stage: "PA-05",
  name: "REFERENT_RESOLUTION",
  version: "0.2-PROPOSED",
  frozen_on: null,
  spec_status: "PROPOSED",
  closure_condition: "the same object across sections can be linked, and different objects are not merged by name",
  does_not_imply: Object.freeze([
    "the same symbol is the same quantity",
    "a different name is a different object",
    "an unresolved pair is a contradiction in the source",
  ]),
});

/**
 * What a merge may stand on. A name is not on the list.
 */
export const IDENTITY_GROUND = Object.freeze({
  // "We write T for the temperature." The paper said what the symbol is.
  EXPLICIT_DEFINITION: "EXPLICIT_DEFINITION",
  // "the velocity field defined above", "this quantity". A reference back.
  ANAPHORIC_REFERENCE: "ANAPHORIC_REFERENCE",
  // Section 3 declares its own notation and the two uses are inside it.
  DECLARED_SCOPE: "DECLARED_SCOPE",
  // "where u = (u₁, u₂, u₃)". A correspondence the paper states.
  SYMBOL_CORRESPONDENCE: "SYMBOL_CORRESPONDENCE",
});

export const GROUNDS = Object.freeze(Object.values(IDENTITY_GROUND));

export const LINK_STATE = Object.freeze({
  // Two mentions are one object, on a recorded ground.
  MERGED: "MERGED",
  // The paper distinguishes them.
  DISTINCT: "DISTINCT",
  // Nothing settles it. Both are kept and the relation is held open.
  UNRESOLVED: "UNRESOLVED",
});

const freeze = (o) => Object.freeze(o);

/**
 * One mention of something, as it appeared.
 *
 * A mention is not yet a referent — it is a place where a name was used.
 */
export function mention({
  documentId = null, spanId = null, surface = null, section = null,
  page = null, kindHint = null,
} = {}) {
  return freeze({
    kind: "MENTION",
    id: `${documentId ?? "doc"}#mention:${spanId ?? "?"}:${surface ?? "?"}`,
    documentId, spanId,
    // The characters as written. Deliberately called `surface`, because the
    // one thing it does not establish is identity.
    surface: typeof surface === "string" ? surface : null,
    section, page: Number.isInteger(page) ? page : null,
    // A parser's guess at what sort of thing it is. Recorded, never used to
    // merge.
    kindHint,
    // A mention with no span cannot be pointed at, so it cannot be evidence
    // of anything.
    anchored: Boolean(spanId),
  });
}

/**
 * The ground a merge stands on, with the span that supports it.
 */
export function identityEvidence({ ground = null, spanId = null, text = null } = {}) {
  const valid = GROUNDS.includes(ground) && Boolean(spanId);
  return freeze({
    kind: "IDENTITY_EVIDENCE",
    ground: valid ? ground : null,
    spanId: valid ? spanId : null,
    text: typeof text === "string" ? text : null,
    sufficient: valid,
    line: valid
      ? `identity rests on ${ground}, pointed at ${spanId}`
      : "no ground, or no span to point at · a name is not a ground",
  });
}

/**
 * Link two mentions, or decline to.
 *
 * The default is to decline. Merging needs a ground; separating needs the
 * paper to have distinguished them; and everything else stays open.
 */
export function link(a, b, { evidence = null, distinguishedBy = null, documentId = null } = {}) {
  const pair = freeze([a && a.id, b && b.id]);
  if (distinguishedBy) {
    return freeze({
      kind: "REFERENT_LINK",
      id: `${documentId ?? "doc"}#link:${pair.join("|")}`,
      mentions: pair, state: LINK_STATE.DISTINCT,
      evidence: null, distinguishedBy,
      paStatus: null,
      line: "the paper distinguishes these two",
    });
  }
  const ev = evidence && evidence.kind === "IDENTITY_EVIDENCE" ? evidence : identityEvidence(evidence ?? {});

  // W05 · two scopes, one surface. Section 2 writes T for a temperature and
  // section 5 writes T for a stress tensor. They are spelled the same, and a
  // ground established inside one section says nothing about the other.
  //
  //     SAME SURFACE + DIFFERENT SCOPE ⇒ NOT MERGEABLE
  //
  // A ground that crosses the boundary — an explicit definition, or a
  // correspondence the paper states — may still join them, but a
  // DECLARED_SCOPE or ANAPHORIC_REFERENCE ground cannot: both of those are
  // local by construction, and reaching outside the scope they were read in
  // is exactly the pollution this refuses.
  const scopeOf = (m) => (m && m.section) ?? null;
  const localGround = ev.ground === IDENTITY_GROUND.DECLARED_SCOPE
    || ev.ground === IDENTITY_GROUND.ANAPHORIC_REFERENCE;
  if (ev.sufficient && localGround && a && b && scopeOf(a) !== scopeOf(b)) {
    return freeze({
      kind: "REFERENT_LINK",
      id: `${documentId ?? "doc"}#link:${pair.join("|")}`,
      mentions: pair, state: LINK_STATE.UNRESOLVED,
      evidence: ev, distinguishedBy: null,
      paStatus: PA_STATUS.PA_REFERENT_AMBIGUOUS,
      sameSurface: Boolean(a.surface === b.surface),
      crossScope: freeze({ from: scopeOf(a), to: scopeOf(b), ground: ev.ground }),
      line: `${ev.ground} was read inside ${scopeOf(a) ?? "an unnamed scope"} and these mentions sit in different scopes`
        + ` · a local ground does not reach across · kept apart`,
    });
  }

  if (!ev.sufficient) {
    // Both mentions survive. The relation between them is the thing left
    // open, and it has a record of its own.
    return freeze({
      kind: "REFERENT_LINK",
      id: `${documentId ?? "doc"}#link:${pair.join("|")}`,
      mentions: pair, state: LINK_STATE.UNRESOLVED,
      evidence: ev, distinguishedBy: null,
      paStatus: PA_STATUS.PA_REFERENT_AMBIGUOUS,
      sameSurface: Boolean(a && b && a.surface === b.surface),
      line: a && b && a.surface === b.surface
        ? `both are written "${a.surface}" and nothing says they are the same quantity · kept apart`
        : "nothing links these two, and nothing separates them · both kept, relation open",
    });
  }
  return freeze({
    kind: "REFERENT_LINK",
    id: `${documentId ?? "doc"}#link:${pair.join("|")}`,
    mentions: pair, state: LINK_STATE.MERGED,
    evidence: ev, distinguishedBy: null,
    paStatus: null,
    crossScope: a && b && scopeOf(a) !== scopeOf(b)
      ? freeze({ from: scopeOf(a), to: scopeOf(b), ground: ev.ground })
      : null,
    line: `one object under two mentions · ${ev.line}`,
  });
}

/**
 * The object a set of merged mentions refers to.
 *
 * Its identity is the set of mentions and the grounds that joined them, so a
 * referent cannot exist without saying why its parts are one thing.
 */
export function referentRecord({ documentId = null, mentions = [], grounds = [], label = null } = {}) {
  const ms = (Array.isArray(mentions) ? mentions : []).filter((m) => m && m.kind === "MENTION");
  const gs = (Array.isArray(grounds) ? grounds : []).filter((g) => g && g.kind === "IDENTITY_EVIDENCE" && g.sufficient);
  if (ms.length > 1 && gs.length === 0) {
    return freeze({
      kind: "REFERENT_REFUSED",
      paStatus: PA_STATUS.PA_REFERENT_AMBIGUOUS,
      reason: "NO_IDENTITY_GROUND",
      line: "two mentions were given as one object with nothing joining them · a shared name is not a ground",
    });
  }
  const surfaces = [...new Set(ms.map((m) => m.surface).filter(Boolean))];
  return freeze({
    kind: "REFERENT_RECORD",
    id: `${documentId ?? "doc"}#referent:${ms.map((m) => m.id).sort().join("|")}`,
    documentId,
    mentions: freeze(ms),
    // Every ground that was used, so a reader can check each one.
    grounds: freeze(gs),
    surfaces: freeze(surfaces),
    // A referent written two ways is normal and worth seeing.
    writtenSeveralWays: surfaces.length > 1,
    // The label PCS shows. Never a reason to merge anything later.
    label: label ?? surfaces[0] ?? null,
    labelIsNotIdentity: true,
    // The three things resolving an identity does not settle.
    defined: false,
    admitted: false,
    drawable: false,
  });
}

/**
 * PA-05's output.
 */
export function resolveReferents({ documentId = null, referents = [], links = [] } = {}) {
  const rs = (Array.isArray(referents) ? referents : []).filter((r) => r && r.kind === "REFERENT_RECORD");
  const refused = (Array.isArray(referents) ? referents : []).filter((r) => r && r.kind === "REFERENT_REFUSED");
  const ls = (Array.isArray(links) ? links : []).filter((l) => l && l.kind === "REFERENT_LINK");
  const unresolved = ls.filter((l) => l.state === LINK_STATE.UNRESOLVED);
  const merged = ls.filter((l) => l.state === LINK_STATE.MERGED);
  const groundless = merged.filter((l) => !l.evidence || !l.evidence.sufficient);
  return freeze({
    kind: "REFERENTS_RECORD",
    stage: "PA-05",
    documentId,
    referents: freeze(rs),
    refused: freeze(refused),
    links: freeze(ls),
    counts: freeze({
      referents: rs.length,
      merged: merged.length,
      distinct: ls.filter((l) => l.state === LINK_STATE.DISTINCT).length,
      unresolved: unresolved.length,
      refused: refused.length,
      writtenSeveralWays: rs.filter((r) => r.writtenSeveralWays).length,
    }),
    // The stage closes on no merge being groundless. Unresolved pairs do not
    // block it — leaving a relation open is the correct outcome, not a
    // failure, and treating it as one is what pushes a system into guessing.
    closureMet: groundless.length === 0,
    closureReason: groundless.length === 0
      ? `${merged.length} merge(s), each on a recorded ground; ${unresolved.length} relation(s) left open`
      : `${groundless.length} merge(s) have no ground`,
    unresolvedIsNotFailure: true,
    line: "which mentions are one object has been settled where the paper settles it · and left open where it does not",
  });
}
